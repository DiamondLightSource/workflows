"""Prepare a visit namespace and submit an Argo Workflow for event-triggered runs."""
import json
import os
import ssl
import sys
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

PREPARE_URL = os.environ.get(
    "PREPARE_URL",
    "http://sessionspaces-controller-api.kube-system.svc:8081/prepare",
)
KUBE_TOKEN_FILE = os.environ.get(
    "KUBE_TOKEN_FILE", "/var/run/secrets/kubernetes.io/serviceaccount/token"
)
KUBE_CA_FILE = os.environ.get(
    "KUBE_CA_FILE", "/var/run/secrets/kubernetes.io/serviceaccount/ca.crt"
)
KUBE_API = os.environ.get("KUBE_API", "https://kubernetes.default.svc")
# /prepare may block until the SessionSpace reports Ready, which can take up
# to the API's 120 s preparation timeout.
REQUEST_TIMEOUT = int(os.environ.get("REQUEST_TIMEOUT", "150"))
PORT = int(os.environ.get("PORT", "80"))
CALLER_TOKEN_HEADER = "X-Prepare-And-Submit-Token"
DIAMOND_WORKFLOWS_SUBDOMAIN = "workflows.diamond.ac.uk"
FEDID_EXTRA = f"{DIAMOND_WORKFLOWS_SUBDOMAIN}/fedid"
POSIXUID_EXTRA = f"{DIAMOND_WORKFLOWS_SUBDOMAIN}/posixuid"


@dataclass(frozen=True)
class TriggerReference:
    namespace: str
    name: str
    uid: str

    def __str__(self) -> str:
        return f"{self.namespace}/{self.name}"


def _token(path):
    with open(path, encoding="utf-8") as handle:
        value = handle.read().strip()
    if not value:
        raise RuntimeError(f"token file {path} is empty")
    return value


def _prepare(namespace, token):
    """Call /prepare for the visit, returning the HTTP status code."""
    request = urllib.request.Request(
        PREPARE_URL,
        data=json.dumps({"namespace": namespace}).encode(),
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=REQUEST_TIMEOUT) as response:
            return response.status
    except urllib.error.HTTPError as error:
        return error.code


def _kube(
    method: str,
    path: str,
    token: str,
    body: dict[str, Any] | None = None,
    headers: dict[str, str] | None = None,
) -> tuple[int, dict[str, Any]]:
    """Call the Kubernetes API, returning the status code and decoded body."""
    context = (
        ssl.create_default_context(cafile=KUBE_CA_FILE)
        if KUBE_API.startswith("https")
        else None
    )
    request = urllib.request.Request(
        f"{KUBE_API}{path}",
        data=None if body is None else json.dumps(body).encode(),
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            **(headers or {}),
        },
        method=method,
    )
    try:
        with urllib.request.urlopen(request, timeout=REQUEST_TIMEOUT, context=context) as response:
            return response.status, json.load(response)
    except urllib.error.HTTPError as error:
        try:
            return error.code, json.load(error)
        except ValueError:
            return error.code, {}


def _authenticated_username(caller_token: str, token: str) -> str | None:
    """Return the username Kubernetes authenticates caller_token as, or None."""
    status, review = _kube(
        "POST",
        "/apis/authentication.k8s.io/v1/tokenreviews",
        token,
        {
            "apiVersion": "authentication.k8s.io/v1",
            "kind": "TokenReview",
            "spec": {"token": caller_token},
        },
    )
    if status != 201:
        raise RuntimeError(f"TokenReview returned status {status}")
    review_status = review.get("status", {})
    if not review_status.get("authenticated"):
        return None
    return review_status.get("user", {}).get("username")


def _trigger(reference: TriggerReference, token: str) -> dict[str, Any] | None:
    """Return the referenced Trigger, or None if it no longer exists."""
    status, trigger = _kube(
        "GET",
        f"/apis/{DIAMOND_WORKFLOWS_SUBDOMAIN}/v1alpha1/namespaces/{reference.namespace}/triggers/{reference.name}",
        token,
    )
    if status == 404:
        return None
    if status != 200:
        raise RuntimeError(f"getting trigger {reference} returned status {status}")
    return trigger


def _impersonation_headers(
    reference: TriggerReference, labels: dict[str, str], oidc_issuer: str
) -> dict[str, str]:
    """Return headers impersonating the identity the vCluster gives the Trigger's creator."""
    posixuid = labels.get(f"{DIAMOND_WORKFLOWS_SUBDOMAIN}/posixuid")
    fedid = labels.get(f"{DIAMOND_WORKFLOWS_SUBDOMAIN}/creator-fedid")
    client_id = labels.get(f"{DIAMOND_WORKFLOWS_SUBDOMAIN}/creator-client-id")
    if posixuid and fedid:
        return _impersonate(f"oidc:{fedid}", {FEDID_EXTRA: fedid, POSIXUID_EXTRA: posixuid})
    if posixuid and client_id:
        return _impersonate(f"oidc:{oidc_issuer}/{client_id}", {POSIXUID_EXTRA: posixuid})
    raise RuntimeError(
        f"trigger {reference} needs a posixuid label and a creator-fedid or "
        "creator-client-id label"
    )


def _impersonate(user: str, extra: dict[str, str]) -> dict[str, str]:
    return {
        "Impersonate-User": user,
        **{
            f"Impersonate-Extra-{urllib.parse.quote(key, safe='')}": value
            for key, value in extra.items()
        },
    }


def _provenance_labels(metadata: dict[str, Any]) -> dict[str, str]:
    preferred_username = metadata.get("labels", {}).get(
        f"{DIAMOND_WORKFLOWS_SUBDOMAIN}/creator-preferred-username"
    )
    return {
        f"{DIAMOND_WORKFLOWS_SUBDOMAIN}/trigger-namespace": metadata["namespace"],
        f"{DIAMOND_WORKFLOWS_SUBDOMAIN}/trigger-uid": metadata["uid"],
        **(
            {"workflows.argoproj.io/creator-preferred-username": preferred_username}
            if preferred_username
            else {}
        ),
    }


def _workflow(
    trigger: dict[str, Any], event_id: str, parameters: list[dict[str, str]]
) -> dict[str, Any]:
    template = trigger["spec"]["workflow"]["template"]
    return {
        "apiVersion": "argoproj.io/v1alpha1",
        "kind": "Workflow",
        "metadata": {
            "generateName": f"{template}-event-",
            "labels": _provenance_labels(trigger["metadata"]),
            "annotations": {
                f"{DIAMOND_WORKFLOWS_SUBDOMAIN}/trigger-name": trigger["metadata"]["name"],
                f"{DIAMOND_WORKFLOWS_SUBDOMAIN}/event-id": event_id,
            },
        },
        "spec": {
            "serviceAccountName": "argo-workflow",
            "workflowTemplateRef": {"name": template, "clusterScope": True},
            "arguments": {
                "parameters": [
                    {"name": parameter["name"], "value": parameter.get("value", "")}
                    for parameter in parameters
                ]
            },
        },
    }


class Handler(BaseHTTPRequestHandler):
    allowed_caller: str
    oidc_issuer: str

    def do_POST(self):
        try:
            if not self._caller_is_allowed():
                return
            length = int(self.headers.get("Content-Length", 0))
            payload = json.loads(self.rfile.read(length) or b"{}")
            self._handle(payload)
        except Exception as error:  # noqa: BLE001 - respond to the sensor
            self.log_message("failed: %s", error)
            self._reply(502, {"prepared": False, "submitted": False, "error": str(error)})

    def _caller_is_allowed(self):
        caller_token = self.headers.get(CALLER_TOKEN_HEADER)
        if not caller_token:
            self._reply(401, {"error": f"missing {CALLER_TOKEN_HEADER} header"})
            return False
        caller = _authenticated_username(caller_token, _token(KUBE_TOKEN_FILE))
        if caller != self.allowed_caller:
            self.log_message("rejected caller %s", caller or "<unauthenticated>")
            self._reply(403, {"error": "caller is not allowed"})
            return False
        return True

    def _handle(self, payload: dict[str, Any]) -> None:
        namespace = str(payload.get("namespace") or "")
        if not namespace:
            self._reply(400, {"error": "missing namespace"})
            return
        event_id = payload["eventId"]
        reference = TriggerReference(**payload["trigger"])

        token = _token(KUBE_TOKEN_FILE)
        trigger = _trigger(reference, token)
        if trigger is None:
            self._skip(reference, "trigger no longer exists")
            return
        if trigger["metadata"]["uid"] != reference.uid:
            self._skip(reference, "trigger has been replaced")
            return
        impersonation = _impersonation_headers(
            reference, trigger["metadata"].get("labels", {}), self.oidc_issuer
        )

        prepared = False
        if "ks10000" in namespace:
            self.log_message("preparation prevented for test namespace %s; submitting", namespace)
        else:
            status = _prepare(namespace, token)
            if status == 400:
                self._skip(reference, "not an ISPyB session")
                return
            if status != 200:
                self._reply(
                    502, {"prepared": prepared, "error": f"prepare returned status {status}"}
                )
                return
            prepared = True

        submitted, reply = _kube(
            "POST",
            f"/apis/argoproj.io/v1alpha1/namespaces/{namespace}/workflows",
            token,
            _workflow(trigger, event_id, payload.get("parameters") or []),
            impersonation,
        )
        if submitted in (201, 409):
            self._reply(
                200,
                {
                    "prepared": prepared,
                    "submitted": True,
                    "alreadyExists": submitted == 409,
                },
            )
            return
        error = f"submit returned {submitted}: {reply.get('message', '<missing message>')}"
        self.log_message("workflow submit for trigger %s failed: %s", reference, error)
        self._reply(502, {"prepared": prepared, "submitted": False, "error": error})

    def _skip(self, reference: TriggerReference, reason: str) -> None:
        self.log_message("skipping event for trigger %s: %s", reference, reason)
        self._reply(200, {"prepared": False, "skipped": True, "reason": reason})

    def _reply(self, code, body):
        data = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, format, *args):  # noqa: A002 - stdlib hook, keep signatures
        sys.stderr.write(f"[{self.log_date_time_string()}] {format % args}\n")


def main() -> None:
    Handler.allowed_caller = os.environ["ALLOWED_CALLER"]
    Handler.oidc_issuer = os.environ["OIDC_ISSUER"]
    server = ThreadingHTTPServer(("", PORT), Handler)
    server.daemon_threads = True
    server.serve_forever()


if __name__ == "__main__":
    main()
