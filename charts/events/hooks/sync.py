from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import os
import re
from typing import TypedDict, NotRequired, Literal, Any
from pydantic import BaseModel, ValidationError

# When enabled, triggers submit their workflow through the prepare-and-submit
# service, which prepares the visit namespace first. Set via the chart's
# `prepareService.enabled` value.
USE_PREPARE_SERVICE = os.environ.get("PREPARE_SERVICE_ENABLED", "") == "true"
PREPARE_SERVICE_URL = os.environ.get("PREPARE_SERVICE_URL", "")
PREPARE_SERVICE_CALLER_TOKEN_SECRET = os.environ.get("PREPARE_SERVICE_CALLER_TOKEN_SECRET", "")

'''
The body of the POST request to /sync
'''
class SyncRequest(TypedDict):
  controller: dict
  parent: dict
  children: dict[str, dict]
  related: dict[str, dict]
  finalizing: bool

'''
The response expected from the sync hook
'''
class SyncResponse(TypedDict):
  status: dict
  children: list[dict]
  resyncAfterSeconds: NotRequired[float]

'''
The body of the POST request to /customize
'''
class CustomizeRequest(TypedDict):
  controller: dict
  parent: dict

"""
A JSON object representing the desired resource description. A list of these
constitutes the response expected from the customize hook
"""
class ResourceRule(TypedDict):
  apiVersion: str
  resource: str
  labelSelector: NotRequired[dict[str, dict | list[dict]]]
  namespaceSelector: NotRequired[dict[str, dict | list[dict]]]
  namespace: NotRequired[str]
  names: NotRequired[list[str]]


class WorkflowParameter(BaseModel):
  name: str
  path: str | None = None
  default: str | None = None

class RetryBehaviour(BaseModel):
  numRetries: int
  alertSlackChannelId: str | None = None

class TriggerFilter(BaseModel):
  path: str
  values: list[str]

class TriggerWorkflow(BaseModel):
  template: str
  triggerOnMessageType: Literal["start", "stop"] | None = None
  filters: list[TriggerFilter] | None = None
  parameters: list[WorkflowParameter]
  retryBehaviour: RetryBehaviour | None = None


class TriggerSpec(BaseModel):
  enabled: bool
  eventName: str
  workflow: TriggerWorkflow


class TriggerMetadata(BaseModel):
  name: str
  namespace: str
  labels: dict[str, str]


class Trigger(BaseModel):
  apiVersion: str
  kind: str
  metadata: TriggerMetadata
  spec: TriggerSpec


class Controller(BaseHTTPRequestHandler):
  def sync(self, parent: dict, related: dict) -> SyncResponse:

    triggers = []
    dependencies = []
    sourceTriggers: dict[str, dict] = related.get("Trigger.workflows.diamond.ac.uk/v1alpha1", {})
    eventSourceName: str | None = parent.get("metadata", {}).get("name")
    labels: dict = parent.get("metadata", {}).get("labels", {})
    beamline: str | None = labels.get("workflows.diamond.ac.uk/beamline")

    errored_triggers = []
    for dlsTrigger in sourceTriggers.values():
      trigger = {}
      try:
        trigger = Trigger(**dlsTrigger)
      except ValidationError:
        errored_triggers.append(trigger)
        continue
      if not trigger.spec.enabled:
        continue
      name: str | None = trigger.metadata.name
      namespace: str | None = trigger.metadata.namespace

      labels = trigger.metadata.labels
      source_type: str | None = labels.get("workflows.diamond.ac.uk/source")
      uid: str | None = labels.get("workflows.diamond.ac.uk/posixuid")
      sub: str | None = labels.get("workflows.diamond.ac.uk/creator")
      creatorName: str = (
        labels.get("workflows.diamond.ac.uk/creator-preferred-username")
        or labels.get("workflows.diamond.ac.uk/creator-fedid")
        or "Unknown"
      )
      workflow = trigger.spec.workflow
      template = workflow.template
      eventName = trigger.spec.eventName
      retryBehaviour = workflow.retryBehaviour


      dependency: dict[str, Any] = {
        "name": name,
        "eventSourceName": eventSourceName,
        "eventName": eventName,
      }

      dataFilters: list[dict[str, Any]] = []

      if workflow.triggerOnMessageType and source_type == "message-bus":
        dataFilters.append({
            "path": "body.name",
            "type": "string",
            "value": [workflow.triggerOnMessageType],
          })
      if workflow.filters:
        for filter in workflow.filters:
          dataFilters.append({
            "path": "body." + filter.path,
            "type": "string",
            "value": filter.values
          })

      if namespace != "events":
        visit_regex = f"(^|/){re.escape(namespace)}/?$"
        dependency["filters"] = {
          "exprLogicalOperator": "or",
          "exprs": [
            {
              "expr": f'visit == {json.dumps(namespace)}',
              "fields": [
                {"name": "visit", "path": "body.namespace"},
              ],
            },
            {
              "expr": f'visit =~ {json.dumps(visit_regex)}',
              "fields": [
                {"name": "visit", "path": "body.visitDirectory"},
              ],
            },
          ],
        }

      if dataFilters:
        filters = dependency.get("filters")
        if not isinstance(filters, dict):
            filters = {}
            dependency["filters"] = filters

        filters["data"] = dataFilters

      if dataFilters and namespace != "events":
        dependency["filtersLogicalOperator"] = "and"

      dependencies.append(dependency)

      visitSource = '{{ .Input.body.namespace }}'

      sensorParams = [{
          "src": {
            "dependencyName": name,
            "dataTemplate": visitSource
          },
          "dest": "metadata.namespace"
        }]
      templateArgs = []
      for userParam in workflow.parameters:
        param_name: str = userParam.name
        src = {"dependencyName": name}
        if userParam.path:
          src.update({"dataKey": "body." + userParam.path})
        if userParam.default:
          src.update({"value": userParam.default})
        sensorParams.append({
          "src": src,
          "dest": f"spec.arguments.parameters.#(name==\"{param_name}\").value"
        })

        templateArgs.append({"name": param_name, "value": ""})

      triggerTemplate: dict[str, Any] = {
        "template": {
                "name": name,
                "conditions": name,
                "argoWorkflow": {
                  "parameters": sensorParams,
                  "operation": "submit",
                  "source": {
                    "resource": {
                      "apiVersion": "argoproj.io/v1alpha1",
                      "kind": "Workflow",
                      "metadata": {
                        "generateName": f"{template}-event-",
                        "labels": {
                            "workflows.diamond.ac.uk/triggeruid": uid,
                          }
                      },
                      "spec": {
                        "serviceAccountName": "argo-workflow",
                        "workflowTemplateRef": {
                          "name": template,
                          "clusterScope": True
                        },
                        "arguments": {
                          "parameters": templateArgs
                        },
                      },
                    }
                  }
                }
              }}

      if USE_PREPARE_SERVICE:
        payload = [
          {
            "src": {
              "dependencyName": name,
              "dataTemplate": visitSource
            },
            "dest": "namespace"
          },
          {
            "src": {"dependencyName": name, "contextKey": "id"},
            "dest": "eventId"
          },
          {"src": {"dependencyName": name, "value": template}, "dest": "template"},
        ]
        if uid:
          payload.append({"src": {"dependencyName": name, "value": uid}, "dest": "posixuid"})
        for index, userParam in enumerate(workflow.parameters):
          src = {"dependencyName": name}
          if userParam.path:
            src.update({"dataKey": "body." + userParam.path})
          if userParam.default:
            src.update({"value": userParam.default})
          payload.append(
            {"src": {"dependencyName": name, "value": userParam.name}, "dest": f"parameters.{index}.name"}
          )
          payload.append({"src": src, "dest": f"parameters.{index}.value"})

        if sub:
          payload.append({"src": {"dependencyName": name, "value": sub}, "dest": "sub"})

        payload.append({"src": {"dependencyName": name, "value": creatorName}, "dest": "creator"})

        triggerTemplate = {
          "template": {
            "name": name,
            "conditions": name,
            "http": {
              "url": PREPARE_SERVICE_URL,
              "method": "POST",
              # /prepare may block until the namespace is Ready (up to 120 s).
              "timeout": 150,
              "payload": payload,
              "secureHeaders": [{
                "name": "X-Prepare-And-Submit-Token",
                "valueFrom": {
                  "secretKeyRef": {"name": PREPARE_SERVICE_CALLER_TOKEN_SECRET, "key": "token"}
                },
              }],
            },
          },
          "policy": {"status": {"allow": [200]}},
        }

      if retryBehaviour and retryBehaviour.numRetries > 0:
        triggerTemplate.update({"retryStrategy": {"steps": retryBehaviour.numRetries}})

      if retryBehaviour and retryBehaviour.alertSlackChannelId:
        triggerTemplate.update({"atLeastOnce": True})
        dlqTrigger = {"template": {
            "name": f"dlq-{name}",
            "slack": {
              "slackToken": {
                  "key": "token",
                  "name": "slack-bot-token"
              },
              "channel": retryBehaviour.alertSlackChannelId,
              "message":
                (f":rotating_light: *Trigger {name} has failed to submit a workflow from template {template}*.\n"
                 "Please check that the workflow template name and parameters are correct in the trigger template. "
                 "Assistance and downtime information is available from the <#C08NYJSGMFD> channel") # links to the workflows channel
            }
          },
          "atLeastOnce": True,
        }
        triggerTemplate.update({"dlqTrigger": dlqTrigger})


      triggers.append({**triggerTemplate})

    if errored_triggers:
      print(f"ERROR: Unable to parse {len(errored_triggers)} trigger(s)")
      return {"status": {"error": 500}, "children": []}

    sensor = {
      "apiVersion": "argoproj.io/v1alpha1",
      "kind": "Sensor",
      "metadata": {
        "name": f"{eventSourceName}"
      },
      "spec": {
        "template":
          {"serviceAccountName": "operate-workflow-sa"},
        "dependencies": dependencies,
        "triggers": triggers
      }
    }

    desired_children = [sensor]

    desired_status = {
      "triggers": len(triggers)
    }

    return {"status": desired_status, "children": desired_children}

  def customize(self, parent: dict) -> list[ResourceRule]:

    beamline: str | None = parent.get("metadata", {}).get("labels", {}).get("workflows.diamond.ac.uk/beamline")
    eventSource: str | None = parent.get("metadata", {}).get("labels", {}).get("workflows.diamond.ac.uk/event-source")
    sourceTypes: list[str] = list(parent.get("spec", {}).keys())

    if not sourceTypes or not beamline:
      return []

    sourceTypes = ["message-bus" if x == "generic" else x for x in sourceTypes]

    match_expressions = [{
      "key": "workflows.diamond.ac.uk/source",
      "operator": "In",
      "values": sourceTypes
    }]

    # The original EventSource must not select triggers belonging
    # to a separately labelled EventSource, such as i15-1-gda.
    if not eventSource:
      match_expressions.append({
        "key": "workflows.diamond.ac.uk/event-source",
        "operator": "DoesNotExist"
      })

    return [{
      "apiVersion": "workflows.diamond.ac.uk/v1alpha1",
      "resource": "triggers",
      "labelSelector": {
        "matchExpressions": match_expressions,
        "matchLabels": {
          "workflows.diamond.ac.uk/beamline": beamline,
          **({"workflows.diamond.ac.uk/event-source": eventSource} if eventSource else {})
        }
      }
    }]
  def do_POST(self):
    if self.path == '/sync':
      observed: SyncRequest = json.loads(self.rfile.read(int(self.headers.get("content-length", 0))))
      desired = self.sync(
        observed.get("parent", {}),
        observed.get("related", {})
      )
      self.send_response(200)
      self.send_header("Content-type", "application/json")
      self.end_headers()
      self.wfile.write(json.dumps(desired).encode())

    elif self.path == '/customize':
      request: CustomizeRequest = json.loads(self.rfile.read(int(self.headers.get('content-length', 0))))
      related = self.customize(request.get("parent", {}))
      self.send_response(200)
      self.send_header("Content-type", "application/json")
      self.end_headers()
      self.wfile.write(json.dumps({"relatedResources": related}).encode())

    else:
      self.send_response(404)
      self.send_header("Content-type", "application/json")
      self.end_headers()
      error_msg = {
        "error": "404",
        "endpoint": self.path
      }
      self.wfile.write(json.dumps(error_msg).encode("utf-8"))

if __name__ == "__main__":
  HTTPServer(("", 80), Controller).serve_forever()
