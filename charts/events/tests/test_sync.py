import json
import threading
import urllib.error
import urllib.request
from collections.abc import Iterator
from http.server import HTTPServer

import pytest
import sync

TRIGGERS = "Trigger.workflows.diamond.ac.uk/v1alpha1"
PREPARE_SERVICE_URL = "http://sessionspaces-prepare.events.svc/prepare-and-submit"
CALLER_TOKEN_SECRET = "prepare-and-submit-caller-token"


@pytest.fixture
def controller(monkeypatch: pytest.MonkeyPatch) -> Iterator[str]:
    monkeypatch.setattr(sync.Controller, "log_message", lambda *_a: None)
    server = HTTPServer(("127.0.0.1", 0), sync.Controller)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{server.server_port}"
    server.shutdown()
    server.server_close()


@pytest.fixture
def argo_workflow_mode(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(sync, "USE_PREPARE_SERVICE", False)


@pytest.fixture
def prepare_service_mode(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(sync, "USE_PREPARE_SERVICE", True)
    monkeypatch.setattr(sync, "PREPARE_SERVICE_URL", PREPARE_SERVICE_URL)
    monkeypatch.setattr(
        sync, "PREPARE_SERVICE_CALLER_TOKEN_SECRET", CALLER_TOKEN_SECRET
    )


def post(controller: str, path: str, body: dict) -> tuple[int, dict]:
    request = urllib.request.Request(
        f"{controller}{path}",
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            return response.status, json.load(response)
    except urllib.error.HTTPError as error:
        return error.code, json.load(error)


def event_source(spec: dict | None = None) -> dict:
    return {
        "apiVersion": "argoproj.io/v1alpha1",
        "kind": "EventSource",
        "metadata": {
            "name": "b01-1",
            "namespace": "events",
            "labels": {"workflows.diamond.ac.uk/beamline": "b01-1"},
        },
        "spec": {"generic": {"b01-1-message": {}}} if spec is None else spec,
    }


def trigger(
    *,
    name: str = "visr-trigger",
    namespace: str = "events",
    labels: dict[str, str] | None = None,
    enabled: bool = True,
    **workflow: object,
) -> dict:
    return {
        "apiVersion": "workflows.diamond.ac.uk/v1alpha1",
        "kind": "Trigger",
        "metadata": {
            "name": name,
            "namespace": namespace,
            "labels": {
                "workflows.diamond.ac.uk/source": "message-bus",
                "workflows.diamond.ac.uk/beamline": "b01-1",
                "workflows.diamond.ac.uk/posixuid": "1234",
                "workflows.diamond.ac.uk/creator": "abc12345",
                "workflows.diamond.ac.uk/creator-fedid": "abc12345",
                "workflows.diamond.ac.uk/creator-preferred-username": "jane",
            }
            if labels is None
            else labels,
        },
        "spec": {
            "enabled": enabled,
            "eventName": "b01-1-message",
            "workflow": {
                "template": "visr-reconstruction",
                "parameters": [
                    {"name": "input-file-name", "path": "doc.scan_file"},
                    {"name": "data-collection-dir", "default": "/dls/b01-1/data"},
                ],
                **workflow,
            },
        },
    }


def sync_sensor(controller: str, *triggers: dict) -> tuple[dict, dict]:
    status, response = post(
        controller,
        "/sync",
        {
            "controller": {},
            "parent": event_source(),
            "children": {},
            "related": {TRIGGERS: {t["metadata"]["name"]: t for t in triggers}},
            "finalizing": False,
        },
    )
    assert status == 200
    return response["status"], response["children"]


def sensor_of(controller: str, *triggers: dict) -> dict:
    _, [sensor] = sync_sensor(controller, *triggers)
    return sensor


def dependency_of(controller: str, single_trigger: dict) -> dict:
    [dependency] = sensor_of(controller, single_trigger)["spec"]["dependencies"]
    return dependency


def trigger_of(controller: str, single_trigger: dict) -> dict:
    [sensor_trigger] = sensor_of(controller, single_trigger)["spec"]["triggers"]
    return sensor_trigger


def sources(node: object) -> list[dict]:
    if isinstance(node, list):
        return [src for item in node for src in sources(item)]
    if isinstance(node, dict):
        own = [node["src"]] if "src" in node else []
        return own + [src for value in node.values() for src in sources(value)]
    return []


def test_customize_selects_message_bus_triggers_for_beamline(controller: str) -> None:
    status, body = post(controller, "/customize", {"parent": event_source()})

    assert status == 200
    assert body == {
        "relatedResources": [
            {
                "apiVersion": "workflows.diamond.ac.uk/v1alpha1",
                "resource": "triggers",
                "labelSelector": {
                    "matchExpressions": [
                        {
                            "key": "workflows.diamond.ac.uk/source",
                            "operator": "In",
                            "values": ["message-bus"],
                        },
                        {
                            "key": "workflows.diamond.ac.uk/event-source",
                            "operator": "DoesNotExist",
                        },
                    ],
                    "matchLabels": {"workflows.diamond.ac.uk/beamline": "b01-1"},
                },
            }
        ]
    }


@pytest.mark.parametrize(
    "parent",
    [
        {"metadata": {"name": "b01-1"}, "spec": {"generic": {}}},
        event_source(spec={}),
    ],
    ids=["no-beamline", "no-source"],
)
def test_customize_selects_nothing_for_incomplete_event_source(
    controller: str, parent: dict
) -> None:
    assert post(controller, "/customize", {"parent": parent}) == (
        200,
        {"relatedResources": []},
    )


def test_unknown_hook_is_not_found(controller: str) -> None:
    assert post(controller, "/finalize", {}) == (
        404,
        {"error": "404", "endpoint": "/finalize"},
    )


def test_sensor_has_one_dependency_and_trigger_per_trigger(controller: str) -> None:
    status, [sensor] = sync_sensor(
        controller, trigger(name="first"), trigger(name="second")
    )

    assert status == {"triggers": 2}
    assert sensor["apiVersion"] == "argoproj.io/v1alpha1"
    assert sensor["kind"] == "Sensor"
    assert sensor["metadata"] == {"name": "b01-1"}
    assert sensor["spec"]["template"] == {"serviceAccountName": "operate-workflow-sa"}
    assert [d["name"] for d in sensor["spec"]["dependencies"]] == ["first", "second"]
    assert [t["template"]["conditions"] for t in sensor["spec"]["triggers"]] == [
        "first",
        "second",
    ]


def test_event_source_without_triggers_has_empty_sensor(controller: str) -> None:
    status, [sensor] = sync_sensor(controller)

    assert status == {"triggers": 0}
    assert sensor["spec"]["dependencies"] == sensor["spec"]["triggers"] == []


def test_disabled_trigger_is_left_out_of_sensor(controller: str) -> None:
    status, [sensor] = sync_sensor(controller, trigger(enabled=False))

    assert status == {"triggers": 0}
    assert sensor["spec"]["dependencies"] == sensor["spec"]["triggers"] == []


def test_dependency_listens_to_event_source(controller: str) -> None:
    dependency = dependency_of(controller, trigger())

    assert dependency == {
        "name": "visr-trigger",
        "eventSourceName": "b01-1",
        "eventName": "b01-1-message",
    }


def test_message_bus_trigger_filters_on_message_type(controller: str) -> None:
    dependency = dependency_of(controller, trigger(triggerOnMessageType="stop"))

    assert dependency["filters"]["data"] == [
        {"path": "body.name", "type": "string", "value": ["stop"]}
    ]


def test_message_type_is_ignored_for_other_sources(controller: str) -> None:
    labels = {"workflows.diamond.ac.uk/source": "webhook"}

    dependency = dependency_of(
        controller, trigger(labels=labels, triggerOnMessageType="stop")
    )

    assert "filters" not in dependency


def test_trigger_filters_match_message_body(controller: str) -> None:
    dependency = dependency_of(
        controller,
        trigger(filters=[{"path": "doc.exit_status", "values": ["success"]}]),
    )

    assert dependency["filters"]["data"] == [
        {"path": "body.doc.exit_status", "type": "string", "value": ["success"]}
    ]


def test_visit_trigger_only_fires_for_its_own_session(controller: str) -> None:
    dependency = dependency_of(controller, trigger(namespace="cm12345-1"))

    assert dependency["filters"]["exprLogicalOperator"] == "or"
    assert dependency["filters"]["exprs"] == [
        {
            "expr": 'visit == "cm12345-1"',
            "fields": [
                {"name": "visit", "path": "body.namespace"},
            ],
        },
        {
            "expr": r'visit =~ "(^|/)cm12345\\-1/?$"',
            "fields": [
                {"name": "visit", "path": "body.visitDirectory"},
            ],
        },
    ]


def test_retries_failed_submissions(controller: str) -> None:
    sensor_trigger = trigger_of(controller, trigger(retryBehaviour={"numRetries": 3}))

    assert sensor_trigger["retryStrategy"] == {"steps": 3}
    assert "dlqTrigger" not in sensor_trigger


def test_zero_retries_has_no_retry_strategy(controller: str) -> None:
    sensor_trigger = trigger_of(controller, trigger(retryBehaviour={"numRetries": 0}))

    assert "retryStrategy" not in sensor_trigger


def test_failed_submissions_alert_slack_channel(controller: str) -> None:
    sensor_trigger = trigger_of(
        controller,
        trigger(retryBehaviour={"numRetries": 0, "alertSlackChannelId": "C123"}),
    )

    assert sensor_trigger["atLeastOnce"] is True
    dlq = sensor_trigger["dlqTrigger"]
    assert dlq["atLeastOnce"] is True
    assert dlq["template"]["name"] == "dlq-visr-trigger"
    assert dlq["template"]["slack"]["channel"] == "C123"
    assert dlq["template"]["slack"]["slackToken"] == {
        "key": "token",
        "name": "slack-bot-token",
    }
    assert "visr-reconstruction" in dlq["template"]["slack"]["message"]


@pytest.mark.parametrize(
    "invalid",
    [
        {"spec": {"enabled": True}},
        trigger(filters=[{"path": "doc.exit_status"}]),
    ],
    ids=["missing-fields", "crd-valid-filter-without-values"],
)
def test_invalid_trigger_reports_error(controller: str, invalid: dict) -> None:
    invalid.setdefault("metadata", {"name": "invalid"})

    status, _ = sync_sensor(controller, invalid)

    assert status == {"error": 500}


@pytest.mark.usefixtures("argo_workflow_mode")
def test_argo_workflow_trigger_submits_workflow_into_event_session(
    controller: str,
) -> None:
    sensor_trigger = trigger_of(controller, trigger())

    assert set(sensor_trigger) == {"template"}
    template = sensor_trigger["template"]
    assert template["name"] == template["conditions"] == "visr-trigger"
    assert template["argoWorkflow"]["operation"] == "submit"
    assert template["argoWorkflow"]["source"]["resource"] == {
        "apiVersion": "argoproj.io/v1alpha1",
        "kind": "Workflow",
        "metadata": {
            "generateName": "visr-reconstruction-event-",
            "labels": {"workflows.diamond.ac.uk/triggeruid": "1234"},
        },
        "spec": {
            "serviceAccountName": "argo-workflow",
            "workflowTemplateRef": {
                "name": "visr-reconstruction",
                "clusterScope": True,
            },
            "arguments": {
                "parameters": [
                    {"name": "input-file-name", "value": ""},
                    {"name": "data-collection-dir", "value": ""},
                ]
            },
        },
    }
    assert template["argoWorkflow"]["parameters"] == [
        {
            "src": {
                "dependencyName": "visr-trigger",
                "dataTemplate": "{{ .Input.body.namespace }}",
            },
            "dest": "metadata.namespace",
        },
        {
            "src": {"dependencyName": "visr-trigger", "dataKey": "body.doc.scan_file"},
            "dest": 'spec.arguments.parameters.#(name=="input-file-name").value',
        },
        {
            "src": {"dependencyName": "visr-trigger", "value": "/dls/b01-1/data"},
            "dest": 'spec.arguments.parameters.#(name=="data-collection-dir").value',
        },
    ]


@pytest.mark.usefixtures("prepare_service_mode")
def test_prepare_service_trigger_posts_event_to_prepare_and_submit(
    controller: str,
) -> None:
    sensor_trigger = trigger_of(controller, trigger())

    assert sensor_trigger["policy"] == {"status": {"allow": [200]}}
    template = sensor_trigger["template"]
    assert template["name"] == template["conditions"] == "visr-trigger"
    assert "argoWorkflow" not in template
    http = template["http"]
    assert http["url"] == PREPARE_SERVICE_URL
    assert http["method"] == "POST"
    assert http["timeout"] == 150
    assert http["secureHeaders"] == [
        {
            "name": "X-Prepare-And-Submit-Token",
            "valueFrom": {
                "secretKeyRef": {"name": CALLER_TOKEN_SECRET, "key": "token"}
            },
        }
    ]


@pytest.mark.usefixtures("prepare_service_mode")
def test_prepare_service_payload_describes_workflow(controller: str) -> None:
    payload = trigger_of(controller, trigger())["template"]["http"]["payload"]

    assert {p["dest"]: p["src"] for p in payload} == {
        "namespace": {
            "dependencyName": "visr-trigger",
            "dataTemplate": "{{ .Input.body.namespace }}",
        },
        "eventId": {"dependencyName": "visr-trigger", "contextKey": "id"},
        "template": {"dependencyName": "visr-trigger", "value": "visr-reconstruction"},
        "posixuid": {"dependencyName": "visr-trigger", "value": "1234"},
        "parameters.0.name": {
            "dependencyName": "visr-trigger",
            "value": "input-file-name",
        },
        "parameters.0.value": {
            "dependencyName": "visr-trigger",
            "dataKey": "body.doc.scan_file",
        },
        "parameters.1.name": {
            "dependencyName": "visr-trigger",
            "value": "data-collection-dir",
        },
        "parameters.1.value": {
            "dependencyName": "visr-trigger",
            "value": "/dls/b01-1/data",
        },
        "sub": {"dependencyName": "visr-trigger", "value": "abc12345"},
        "creator": {"dependencyName": "visr-trigger", "value": "jane"},
    }


@pytest.mark.usefixtures("prepare_service_mode")
@pytest.mark.parametrize(
    ("creator_labels", "creator"),
    [
        ({"workflows.diamond.ac.uk/creator-fedid": "abc12345"}, "abc12345"),
        ({}, "Unknown"),
    ],
    ids=["fedid", "unknown"],
)
def test_prepare_service_creator_falls_back(
    controller: str, creator_labels: dict[str, str], creator: str
) -> None:
    labels = {"workflows.diamond.ac.uk/source": "message-bus", **creator_labels}

    payload = trigger_of(controller, trigger(labels=labels))["template"]["http"][
        "payload"
    ]

    destinations = {p["dest"]: p["src"] for p in payload}
    assert destinations["creator"]["value"] == creator
    assert "posixuid" not in destinations
    assert "sub" not in destinations


@pytest.mark.parametrize("mode", ["argo_workflow_mode", "prepare_service_mode"])
def test_every_parameter_source_names_its_dependency(
    controller: str, request: pytest.FixtureRequest, mode: str
) -> None:
    request.getfixturevalue(mode)

    sensor_trigger = trigger_of(controller, trigger())

    assert sources(sensor_trigger)
    assert {src["dependencyName"] for src in sources(sensor_trigger)} == {
        "visr-trigger"
    }
