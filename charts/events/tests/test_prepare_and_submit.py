import json
import re
import threading
import urllib.error
import urllib.request
from collections.abc import Iterator
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Self

import prepare_and_submit
import pytest

ALLOWED_CALLER = "system:serviceaccount:events:trigger-sensor"
SERVICE_TOKEN = "prepare-and-submit-token"
TOKENS = {
    "sensor-token": ALLOWED_CALLER,
    "workflow-token": "system:serviceaccount:cm12345-1:argo-workflow",
}
WORKFLOWS_PATH = re.compile(r"/apis/argoproj.io/v1alpha1/namespaces/([^/]+)/workflows")


class FakeUpstream:
    def __init__(self) -> None:
        self.prepare_status = 200
        self.submit_status = 201
        self.token_review_status = 201
        self.prepared: list[dict] = []
        self.submitted: list[tuple[str, dict]] = []
        self.authorizations: list[str] = []
        upstream = self

        class Handler(BaseHTTPRequestHandler):
            def do_POST(self) -> None:
                body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                upstream.authorizations.append(self.headers["Authorization"])
                status, reply = upstream.handle(self.path, body)
                data = json.dumps(reply).encode()
                self.send_response(status)
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

            def log_message(self, *_args: object, **_kwargs: object) -> None:
                pass

        self._server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.url = f"http://127.0.0.1:{self._server.server_port}"

    def handle(self, path: str, body: dict) -> tuple[int, dict]:
        if path == "/prepare":
            self.prepared.append(body)
            return self.prepare_status, {}
        if path == "/apis/authentication.k8s.io/v1/tokenreviews":
            username = TOKENS.get(body["spec"]["token"])
            review = {"authenticated": True, "user": {"username": username}}
            return self.token_review_status, {
                "status": review if username else {"authenticated": False}
            }
        if workflows := WORKFLOWS_PATH.fullmatch(path):
            self.submitted.append((workflows.group(1), body))
            return self.submit_status, body
        return 404, {}

    def __enter__(self) -> Self:
        threading.Thread(target=self._server.serve_forever, daemon=True).start()
        return self

    def __exit__(self, *_exc: object) -> None:
        self._server.shutdown()
        self._server.server_close()


@pytest.fixture
def upstream() -> Iterator[FakeUpstream]:
    with FakeUpstream() as upstream:
        yield upstream


@pytest.fixture
def service_token(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    token_file = tmp_path / "token"
    token_file.write_text(f"{SERVICE_TOKEN}\n")
    monkeypatch.setattr(prepare_and_submit, "KUBE_TOKEN_FILE", str(token_file))
    return token_file


@pytest.fixture
def service(
    upstream: FakeUpstream, service_token: Path, monkeypatch: pytest.MonkeyPatch
) -> Iterator[str]:
    monkeypatch.setattr(prepare_and_submit, "PREPARE_URL", f"{upstream.url}/prepare")
    monkeypatch.setattr(prepare_and_submit, "KUBE_API", upstream.url)
    monkeypatch.setattr(
        prepare_and_submit.Handler, "allowed_caller", ALLOWED_CALLER, raising=False
    )
    monkeypatch.setattr(prepare_and_submit.Handler, "log_message", lambda *_a: None)
    server = ThreadingHTTPServer(("127.0.0.1", 0), prepare_and_submit.Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{server.server_port}"
    server.shutdown()
    server.server_close()


def event(**overrides: object) -> dict:
    return {
        "namespace": "cm12345-1",
        "template": "visr-reconstruction",
        "eventId": "2853e1a41edb4ab683365e73c24eac98",
        "posixuid": "1234",
        "sub": "abc12345",
        "creator": "Jane Scientist",
        "parameters": [{"name": "input-file-name", "value": "scan.nxs"}],
        **overrides,
    }


def post(
    service: str, payload: dict, token: str | None = "sensor-token"
) -> tuple[int, dict]:
    headers = {"Content-Type": "application/json"}
    if token is not None:
        headers[prepare_and_submit.CALLER_TOKEN_HEADER] = token
    request = urllib.request.Request(
        service, data=json.dumps(payload).encode(), headers=headers, method="POST"
    )
    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            return response.status, json.load(response)
    except urllib.error.HTTPError as error:
        return error.code, json.load(error)


def test_request_without_caller_token_is_unauthorized(
    service: str, upstream: FakeUpstream
) -> None:
    status, body = post(service, event(), token=None)

    assert status == 401
    assert body == {"error": "missing X-Prepare-And-Submit-Token header"}
    assert upstream.prepared == upstream.submitted == []


@pytest.mark.parametrize("token", ["not-a-real-token", "workflow-token"])
def test_request_from_other_caller_is_forbidden(
    service: str, upstream: FakeUpstream, token: str
) -> None:
    status, body = post(service, event(), token=token)

    assert status == 403
    assert body == {"error": "caller is not allowed"}
    assert upstream.prepared == upstream.submitted == []


def test_token_review_uses_service_account_token(
    service: str, upstream: FakeUpstream
) -> None:
    post(service, event())

    assert set(upstream.authorizations) == {f"Bearer {SERVICE_TOKEN}"}


def test_failed_token_review_fails_request_without_submitting(
    service: str, upstream: FakeUpstream
) -> None:
    upstream.token_review_status = 500

    status, body = post(service, event())

    assert status == 502
    assert body["submitted"] is False
    assert upstream.prepared == upstream.submitted == []


def test_missing_namespace_is_bad_request(service: str, upstream: FakeUpstream) -> None:
    status, body = post(service, event(namespace=""))

    assert status == 400
    assert body == {"error": "missing namespace"}
    assert upstream.submitted == []


def test_event_prepares_namespace_then_submits_workflow(
    service: str, upstream: FakeUpstream
) -> None:
    status, body = post(service, event())

    assert status == 200
    assert body == {"prepared": True, "submitted": True, "alreadyExists": False}
    assert upstream.prepared == [{"namespace": "cm12345-1"}]
    assert [namespace for namespace, _ in upstream.submitted] == ["cm12345-1"]


def test_submitted_workflow_runs_cluster_template_as_creator(
    service: str, upstream: FakeUpstream
) -> None:
    post(service, event())

    [(_, workflow)] = upstream.submitted
    assert workflow == {
        "apiVersion": "argoproj.io/v1alpha1",
        "kind": "Workflow",
        "metadata": {
            "generateName": "visr-reconstruction-event-",
            "labels": {
                "workflows.diamond.ac.uk/triggeruid": "1234",
                "workflows.diamond.ac.uk/creator": "abc12345",
                "workflows.diamond.ac.uk/creator-name": "Jane Scientist",
            },
        },
        "spec": {
            "serviceAccountName": "argo-workflow",
            "workflowTemplateRef": {
                "name": "visr-reconstruction",
                "clusterScope": True,
            },
            "arguments": {
                "parameters": [{"name": "input-file-name", "value": "scan.nxs"}]
            },
        },
    }


def test_parameter_without_value_is_submitted_empty(
    service: str, upstream: FakeUpstream
) -> None:
    post(service, event(parameters=[{"name": "data-collection-dir"}]))

    [(_, workflow)] = upstream.submitted
    assert workflow["spec"]["arguments"]["parameters"] == [
        {"name": "data-collection-dir", "value": ""}
    ]


def test_test_visit_namespace_is_submitted_without_preparing(
    service: str, upstream: FakeUpstream
) -> None:
    status, body = post(service, event(namespace="ks10000-2"))

    assert status == 200
    assert body == {"prepared": False, "submitted": True, "alreadyExists": False}
    assert upstream.prepared == []
    assert [namespace for namespace, _ in upstream.submitted] == ["ks10000-2"]


@pytest.mark.parametrize(
    ("prepare_status", "reason"),
    [(400, "not an ISPyB session"), (403, "prepare denied")],
)
def test_unpreparable_visit_is_skipped(
    service: str, upstream: FakeUpstream, prepare_status: int, reason: str
) -> None:
    upstream.prepare_status = prepare_status

    status, body = post(service, event())

    assert status == 200
    assert body == {"prepared": False, "skipped": True, "reason": reason}
    assert upstream.submitted == []


@pytest.mark.parametrize("prepare_status", [500, 503, 504])
def test_transient_prepare_failure_fails_trigger_for_retry(
    service: str, upstream: FakeUpstream, prepare_status: int
) -> None:
    upstream.prepare_status = prepare_status

    status, body = post(service, event())

    assert status == 502
    assert body == {
        "prepared": False,
        "error": f"prepare returned status {prepare_status}",
    }
    assert upstream.submitted == []


def test_unreachable_prepare_api_fails_trigger_for_retry(
    service: str, upstream: FakeUpstream, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(prepare_and_submit, "PREPARE_URL", "http://127.0.0.1:1/prepare")

    status, body = post(service, event())

    assert status == 502
    assert body["submitted"] is False
    assert upstream.submitted == []


def test_existing_workflow_counts_as_submitted(
    service: str, upstream: FakeUpstream
) -> None:
    upstream.submit_status = 409

    status, body = post(service, event())

    assert status == 200
    assert body == {"prepared": True, "submitted": True, "alreadyExists": True}


@pytest.mark.parametrize("submit_status", [400, 403, 500])
def test_failed_submit_fails_trigger(
    service: str, upstream: FakeUpstream, submit_status: int
) -> None:
    upstream.submit_status = submit_status

    status, body = post(service, event())

    assert status == 502
    assert body == {
        "prepared": True,
        "submitted": False,
        "error": f"submit returned {submit_status}",
    }


def test_empty_service_token_fails_request(
    service: str, upstream: FakeUpstream, service_token: Path
) -> None:
    service_token.write_text("\n")

    status, body = post(service, event())

    assert status == 502
    assert body["submitted"] is False
    assert upstream.submitted == []
