import json
import re
import threading
import urllib.error
import urllib.parse
import urllib.request
from collections.abc import Iterator
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Self

import prepare_and_submit
import pytest

ALLOWED_CALLER = "system:serviceaccount:events:trigger-sensor"
OIDC_ISSUER = "https://identity.diamond.ac.uk/realms/dls"
SERVICE_TOKEN = "prepare-and-submit-token"
TOKENS = {
    "sensor-token": ALLOWED_CALLER,
    "workflow-token": "system:serviceaccount:cm12345-1:argo-workflow",
}
TRIGGER_UID = "6f1c2b9e-4a7d-4e2b-9c1a-3d5e7f9a1b2c"
EVENT_ID = "2853e1a41edb4ab683365e73c24eac98"
TRIGGER_PATH = re.compile(
    r"/apis/workflows.diamond.ac.uk/v1alpha1/namespaces/([^/]+)/triggers/([^/]+)"
)
WORKFLOWS_PATH = re.compile(r"/apis/argoproj.io/v1alpha1/namespaces/([^/]+)/workflows")
IMPERSONATE_USER = "impersonate-user"
IMPERSONATE_EXTRA = "impersonate-extra-"


def trigger_resource(
    *,
    namespace: str = "cm12345-1",
    name: str = "visr-trigger",
    uid: str = TRIGGER_UID,
    labels: dict[str, str] | None = None,
) -> dict:
    return {
        "apiVersion": "workflows.diamond.ac.uk/v1alpha1",
        "kind": "Trigger",
        "metadata": {
            "name": name,
            "namespace": namespace,
            "uid": uid,
            "labels": {
                "workflows.diamond.ac.uk/posixuid": "1234",
                "workflows.diamond.ac.uk/creator": "c0ffee00-sub",
                "workflows.diamond.ac.uk/creator-fedid": "abc12345",
                "workflows.diamond.ac.uk/creator-preferred-username": "jane",
            }
            if labels is None
            else labels,
        },
        "spec": {
            "enabled": True,
            "eventName": "b01-1-message",
            "workflow": {"template": "visr-reconstruction", "parameters": []},
        },
    }


def impersonated_identity(headers: dict[str, str]) -> dict | None:
    if IMPERSONATE_USER not in headers:
        return None
    return {
        "user": headers[IMPERSONATE_USER],
        "extra": {
            urllib.parse.unquote(key.removeprefix(IMPERSONATE_EXTRA)): [value]
            for key, value in headers.items()
            if key.startswith(IMPERSONATE_EXTRA)
        },
    }


class FakeUpstream:
    def __init__(self) -> None:
        self.triggers = {("cm12345-1", "visr-trigger"): trigger_resource()}
        self.trigger_status: int | None = None
        self.prepare_status = 200
        self.submit_status = 201
        self.submit_error_body: bytes | None = None
        self.token_review_status = 201
        self.prepared: list[dict] = []
        self.submitted: list[tuple[str, dict, dict | None]] = []
        self.requests: list[tuple[str, str, dict | None]] = []
        upstream = self

        class Handler(BaseHTTPRequestHandler):
            def do_GET(self) -> None:
                self._record()
                self._respond(upstream.handle_get(self.path))

            def do_POST(self) -> None:
                body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                identity = self._record()
                self._respond(upstream.handle_post(self.path, body, identity))

            def _record(self) -> dict | None:
                headers = {key.lower(): value for key, value in self.headers.items()}
                identity = impersonated_identity(headers)
                upstream.requests.append(
                    (self.path, headers["authorization"], identity)
                )
                return identity

            def _respond(self, result: tuple[int, dict | bytes]) -> None:
                status, reply = result
                data = reply if isinstance(reply, bytes) else json.dumps(reply).encode()
                self.send_response(status)
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

            def log_message(self, *_args: object, **_kwargs: object) -> None:
                pass

        self._server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.url = f"http://127.0.0.1:{self._server.server_port}"

    def handle_get(self, path: str) -> tuple[int, dict]:
        if trigger := TRIGGER_PATH.fullmatch(path):
            if self.trigger_status is not None:
                return self.trigger_status, {}
            found = self.triggers.get((trigger.group(1), trigger.group(2)))
            return (200, found) if found else (404, {})
        return 404, {}

    def handle_post(
        self, path: str, body: dict, identity: dict | None
    ) -> tuple[int, dict | bytes]:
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
            self.submitted.append((workflows.group(1), body, identity))
            if self.submit_status in (201, 409):
                return self.submit_status, body
            if self.submit_error_body is not None:
                return self.submit_status, self.submit_error_body
            return self.submit_status, {
                "kind": "Status",
                "message": f"workflows are refused with status {self.submit_status}",
            }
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
    monkeypatch.setattr(
        prepare_and_submit.Handler, "oidc_issuer", OIDC_ISSUER, raising=False
    )
    monkeypatch.setattr(prepare_and_submit.Handler, "log_message", lambda *_a: None)
    server = ThreadingHTTPServer(("127.0.0.1", 0), prepare_and_submit.Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{server.server_port}"
    server.shutdown()
    server.server_close()


def event(**overrides: object) -> dict:
    return {
        "trigger": {
            "namespace": "cm12345-1",
            "name": "visr-trigger",
            "uid": TRIGGER_UID,
        },
        "eventId": EVENT_ID,
        "namespace": "cm12345-1",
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


def skipped(reason: str) -> dict:
    return {"prepared": False, "skipped": True, "reason": reason}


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


@pytest.mark.parametrize(
    "malformed",
    [
        {"eventId": None},
        {"trigger": None},
        {"trigger": {"namespace": "cm12345-1", "name": "visr-trigger"}},
    ],
    ids=["no-event-id", "no-trigger", "trigger-without-uid"],
)
def test_malformed_payload_fails_trigger(
    service: str, upstream: FakeUpstream, malformed: dict
) -> None:
    payload = {
        key: value
        for key, value in {**event(), **malformed}.items()
        if value is not None
    }

    status, body = post(service, payload)

    assert status == 502
    assert body["submitted"] is False
    assert upstream.prepared == upstream.submitted == []


def test_event_prepares_namespace_then_submits_workflow(
    service: str, upstream: FakeUpstream
) -> None:
    status, body = post(service, event())

    assert status == 200
    assert body == {"prepared": True, "submitted": True, "alreadyExists": False}
    assert upstream.prepared == [{"namespace": "cm12345-1"}]
    assert [namespace for namespace, _, _ in upstream.submitted] == ["cm12345-1"]


@pytest.mark.parametrize(
    ("triggers", "reason"),
    [
        ({}, "trigger no longer exists"),
        (
            {("cm12345-1", "visr-trigger"): trigger_resource(uid="a-newer-trigger")},
            "trigger has been replaced",
        ),
    ],
    ids=["deleted", "replaced"],
)
def test_event_for_deleted_or_replaced_trigger_is_skipped(
    service: str, upstream: FakeUpstream, triggers: dict, reason: str
) -> None:
    upstream.triggers = triggers

    status, body = post(service, event())

    assert status == 200
    assert body == skipped(reason)
    assert upstream.prepared == upstream.submitted == []


def test_failed_trigger_lookup_fails_trigger_for_retry(
    service: str, upstream: FakeUpstream
) -> None:
    upstream.trigger_status = 500

    status, body = post(service, event())

    assert status == 502
    assert body["submitted"] is False
    assert upstream.prepared == upstream.submitted == []


def test_events_namespace_trigger_submits_to_event_visit(
    service: str, upstream: FakeUpstream
) -> None:
    upstream.triggers = {
        ("events", "visr-trigger"): trigger_resource(namespace="events")
    }
    reference = {"namespace": "events", "name": "visr-trigger", "uid": TRIGGER_UID}

    status, _ = post(service, event(trigger=reference, namespace="cm99999-1"))

    assert status == 200
    assert [namespace for namespace, _, _ in upstream.submitted] == ["cm99999-1"]


def test_workflow_is_created_as_trigger_creator(
    service: str, upstream: FakeUpstream
) -> None:
    post(service, event())

    [(_, _, identity)] = upstream.submitted
    assert identity == {
        "user": "oidc:abc12345",
        "extra": {
            "workflows.diamond.ac.uk/fedid": ["abc12345"],
            "workflows.diamond.ac.uk/posixuid": ["1234"],
        },
    }


def test_service_account_creator_is_named_by_issuer_and_client_id(
    service: str, upstream: FakeUpstream
) -> None:
    upstream.triggers = {
        ("cm12345-1", "visr-trigger"): trigger_resource(
            labels={
                "workflows.diamond.ac.uk/creator-client-id": "k6Operator",
                "workflows.diamond.ac.uk/posixuid": "36055",
            }
        )
    }

    status, _ = post(service, event())

    assert status == 200
    [(_, _, identity)] = upstream.submitted
    assert identity == {
        "user": f"oidc:{OIDC_ISSUER}/k6Operator",
        "extra": {"workflows.diamond.ac.uk/posixuid": ["36055"]},
    }


@pytest.mark.parametrize(
    "labels",
    [
        {"workflows.diamond.ac.uk/posixuid": "1234"},
        {"workflows.diamond.ac.uk/creator-fedid": "abc12345"},
        {"workflows.diamond.ac.uk/creator-client-id": "k6Operator"},
    ],
    ids=["no-creator", "fedid-without-posixuid", "client-id-without-posixuid"],
)
def test_trigger_without_creator_identity_fails_trigger(
    service: str, upstream: FakeUpstream, labels: dict[str, str]
) -> None:
    upstream.triggers = {("cm12345-1", "visr-trigger"): trigger_resource(labels=labels)}

    status, body = post(service, event())

    assert status == 502
    assert body["submitted"] is False
    assert upstream.prepared == upstream.submitted == []


def test_test_visit_namespace_is_submitted_without_preparing(
    service: str, upstream: FakeUpstream
) -> None:
    upstream.triggers = {
        ("ks10000-2", "visr-trigger"): trigger_resource(namespace="ks10000-2")
    }
    reference = {"namespace": "ks10000-2", "name": "visr-trigger", "uid": TRIGGER_UID}

    status, body = post(service, event(trigger=reference, namespace="ks10000-2"))

    assert status == 200
    assert body == {"prepared": False, "submitted": True, "alreadyExists": False}
    assert upstream.prepared == []
    assert [namespace for namespace, _, _ in upstream.submitted] == ["ks10000-2"]


def test_non_ispyb_visit_is_skipped(service: str, upstream: FakeUpstream) -> None:
    upstream.prepare_status = 400

    status, body = post(service, event())

    assert status == 200
    assert body == skipped("not an ISPyB session")
    assert upstream.submitted == []


@pytest.mark.parametrize("prepare_status", [403, 500, 503, 504])
def test_failed_prepare_fails_trigger_for_retry(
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


def test_service_account_token_is_used_and_only_create_impersonates(
    service: str, upstream: FakeUpstream
) -> None:
    post(service, event())

    assert {authorization for _, authorization, _ in upstream.requests} == {
        f"Bearer {SERVICE_TOKEN}"
    }
    assert [
        path for path, _, identity in upstream.requests if identity is not None
    ] == ["/apis/argoproj.io/v1alpha1/namespaces/cm12345-1/workflows"]


def test_submitted_workflow_runs_trigger_template_with_provenance(
    service: str, upstream: FakeUpstream
) -> None:
    post(service, event())

    [(_, workflow, _)] = upstream.submitted
    assert workflow == {
        "apiVersion": "argoproj.io/v1alpha1",
        "kind": "Workflow",
        "metadata": {
            "generateName": "visr-reconstruction-event-",
            "labels": {
                "workflows.diamond.ac.uk/trigger-namespace": "cm12345-1",
                "workflows.diamond.ac.uk/trigger-uid": TRIGGER_UID,
                "workflows.argoproj.io/creator-preferred-username": "jane",
            },
            "annotations": {
                "workflows.diamond.ac.uk/trigger-name": "visr-trigger",
                "workflows.diamond.ac.uk/event-id": EVENT_ID,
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


def test_trigger_without_username_gives_workflow_only_trigger_labels(
    service: str, upstream: FakeUpstream
) -> None:
    upstream.triggers = {
        ("cm12345-1", "visr-trigger"): trigger_resource(
            labels={
                "workflows.diamond.ac.uk/creator-fedid": "abc12345",
                "workflows.diamond.ac.uk/posixuid": "1234",
            }
        )
    }

    post(service, event())

    [(_, workflow, _)] = upstream.submitted
    assert workflow["metadata"]["labels"] == {
        "workflows.diamond.ac.uk/trigger-namespace": "cm12345-1",
        "workflows.diamond.ac.uk/trigger-uid": TRIGGER_UID,
    }


def test_trigger_name_too_long_for_a_label_is_recorded(
    service: str, upstream: FakeUpstream
) -> None:
    name = "visr-reconstruction-with-a-very-long-template-name-for-testing-abcde"
    upstream.triggers = {("cm12345-1", name): trigger_resource(name=name)}

    post(
        service,
        event(trigger={"namespace": "cm12345-1", "name": name, "uid": TRIGGER_UID}),
    )

    [(_, workflow, _)] = upstream.submitted
    assert all(len(value) <= 63 for value in workflow["metadata"]["labels"].values())
    assert (
        workflow["metadata"]["annotations"]["workflows.diamond.ac.uk/trigger-name"]
        == name
    )


def test_parameter_without_value_is_submitted_empty(
    service: str, upstream: FakeUpstream
) -> None:
    post(service, event(parameters=[{"name": "data-collection-dir"}]))

    [(_, workflow, _)] = upstream.submitted
    assert workflow["spec"]["arguments"]["parameters"] == [
        {"name": "data-collection-dir", "value": ""}
    ]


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
        "error": (
            f"submit returned {submit_status}: "
            f"workflows are refused with status {submit_status}"
        ),
    }


def test_failed_submit_without_readable_status_reports_status_code(
    service: str, upstream: FakeUpstream
) -> None:
    upstream.submit_status = 503
    upstream.submit_error_body = b"<html>proxy error \xff</html>"

    status, body = post(service, event())

    assert status == 502
    assert body["error"] == "submit returned 503: <missing message>"


def test_empty_service_token_fails_request(
    service: str, upstream: FakeUpstream, service_token: Path
) -> None:
    service_token.write_text("\n")

    status, body = post(service, event())

    assert status == 502
    assert body["submitted"] is False
    assert upstream.submitted == []
