"""Prepare a visit namespace and submit an Argo Workflow for event-triggered runs."""
import json
import os
import re
import ssl
import sys
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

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


def _kube_post(path, body, token):
    """POST to the Kubernetes API, returning the status code and decoded body."""
    context = (
        ssl.create_default_context(cafile=KUBE_CA_FILE)
        if KUBE_API.startswith("https")
        else None
    )
    request = urllib.request.Request(
        f"{KUBE_API}{path}",
        data=json.dumps(body).encode(),
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=REQUEST_TIMEOUT, context=context) as response:
            return response.status, json.load(response)
    except urllib.error.HTTPError as error:
        return error.code, {}


def _authenticated_username(caller_token, token):
    """Return the username Kubernetes authenticates caller_token as, or None."""
    status, review = _kube_post(
        "/apis/authentication.k8s.io/v1/tokenreviews",
        {
            "apiVersion": "authentication.k8s.io/v1",
            "kind": "TokenReview",
            "spec": {"token": caller_token},
        },
        token,
    )
    if status != 201:
        raise RuntimeError(f"TokenReview returned status {status}")
    review_status = review.get("status", {})
    if not review_status.get("authenticated"):
        return None
    return review_status.get("user", {}).get("username")


def _submit(namespace, template, event_id, posixuid, sub, creator, parameters, token):
    """Submit the Workflow via the Kubernetes API, returning the status code."""
    body = {
        "apiVersion": "argoproj.io/v1alpha1",
        "kind": "Workflow",
        "metadata": {
            "generateName": f"{template}-event-",
            "labels": {
                "workflows.diamond.ac.uk/triggeruid": posixuid or "",
                "workflows.diamond.ac.uk/creator": sub,
                "workflows.diamond.ac.uk/creator-name": creator,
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
    status, _ = _kube_post(
        f"/apis/argoproj.io/v1alpha1/namespaces/{namespace}/workflows", body, token
    )
    return status


class Handler(BaseHTTPRequestHandler):
    allowed_caller: str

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

    def _handle(self, payload):
        namespace = str(payload.get("namespace") or "")
        if not namespace:
            self._reply(400, {"error": "missing namespace"})
            return

        prepared = False
        token = _token(KUBE_TOKEN_FILE)
        if "ks10000" in namespace:
            self.log_message("preparation prevented for test namespace %s; submitting", namespace)
        else:
            status = _prepare(namespace, token)
            if status == 400:
                # Not a real ISPyB session: nothing to prepare or submit.
                self.log_message("no ISPyB session for %s; skipping", namespace)
                self._reply(
                    200,
                    {"prepared": prepared, "skipped": True, "reason": "not an ISPyB session"},
                )
                return
            if status == 403:
                self.log_message(
                    "prepare denied for %s (status 403); skipping", namespace
                )
                self._reply(
                    200,
                    {"prepared": prepared, "skipped": True, "reason": "prepare denied"},
                )
                return
            if status != 200:
                # Transient or unknown failure: fail the trigger so it is retried.
                self._reply(
                    502, {"prepared": prepared, "error": f"prepare returned status {status}"}
                )
                return
            prepared = True

        submitted = _submit(
            namespace,
            str(payload.get("template") or ""),
            str(payload.get("eventId") or ""),
            str(payload.get("posixuid") or ""),
            str(payload.get("sub") or ""),
            str(payload.get("creator") or "Unknown"),
            payload.get("parameters") or [],
            token,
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
        self.log_message(
            "workflow submit failed for %s: status %s", namespace, submitted
        )
        self._reply(
            502,
            {"prepared": prepared, "submitted": False, "error": f"submit returned {submitted}"},
        )

    def _reply(self, code, body):
        data = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, format, *args):  # noqa: A002 - stdlib hook, keep signatures
        sys.stderr.write(f"[{self.log_date_time_string()}] {format % args}\n")


def main():
    Handler.allowed_caller = os.environ["ALLOWED_CALLER"]
    server = ThreadingHTTPServer(("", PORT), Handler)
    server.daemon_threads = True
    server.serve_forever()


if __name__ == "__main__":
    main()
