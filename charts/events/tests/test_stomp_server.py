import json
import logging
import queue
import threading
from collections.abc import Iterator
from types import ModuleType
from typing import Never

import pytest
import stomp.exception
from stomp_broker import FakeStompBroker

TIMEOUT = 10


class FakeContext:
    def __init__(self) -> None:
        self.active = True

    def is_active(self) -> bool:
        return self.active


class EventStream:
    def __init__(self, stomp_server: ModuleType, config: bytes) -> None:
        self.context = FakeContext()
        self.ended = threading.Event()
        self._events: queue.Queue = queue.Queue()
        request = stomp_server.generic_pb2.EventSource(name="b01-1", config=config)
        self._events_source = stomp_server.StompEventServicer().StartEventSource(
            request, self.context
        )
        threading.Thread(target=self._consume, daemon=True).start()

    def _consume(self) -> None:
        try:
            for event in self._events_source:
                self._events.put(event)
        finally:
            self.ended.set()

    def next_message(self) -> dict:
        event = self._events.get(timeout=TIMEOUT)
        assert event.name == "workflow-trigger"
        return json.loads(event.payload)

    def close(self) -> None:
        self.context.active = False
        self.ended.wait(TIMEOUT)


class FailedConnectionAttempts(logging.Handler):
    def __init__(self, port: int, count: int) -> None:
        super().__init__()
        self._prefix = f"could not connect to host 127.0.0.1, port {port}:"
        self._remaining = count
        self.reached = threading.Event()

    def emit(self, record: logging.LogRecord) -> None:
        if record.getMessage().startswith(self._prefix):
            self._remaining -= 1
            if self._remaining <= 0:
                self.reached.set()


def stomp_config(port: int, **overrides: str) -> bytes:
    config = {
        "destination": "/topic/public.worker.event",
        "host": "127.0.0.1",
        "password": "guest",
        "port": port,
        "user": "guest",
        **overrides,
    }
    return "".join(f"{key}: {value}\n" for key, value in config.items()).encode()


def start_message(uid: str = "run-1", **doc: str) -> dict:
    return {"name": "start", "doc": {"uid": uid, **doc}}


def stop_message(run_start: str = "run-1", **doc: str) -> dict:
    return {"name": "stop", "doc": {"run_start": run_start, **doc}}


@pytest.fixture
def broker() -> Iterator[FakeStompBroker]:
    broker = FakeStompBroker()
    broker.start()
    yield broker
    broker.stop()


@pytest.fixture
def stream(stomp_server: ModuleType, broker: FakeStompBroker) -> Iterator[EventStream]:
    stream = EventStream(stomp_server, stomp_config(broker.port))
    assert broker.subscribed.wait(TIMEOUT)
    yield stream
    stream.close()


def test_parse_config_reads_event_source_config(stomp_server: ModuleType) -> None:
    config = stomp_server.parse_config(stomp_config(61613, ack="client"))

    assert config == stomp_server.EventSourceConfig(
        user="guest",
        password="guest",
        host="127.0.0.1",
        port=61613,
        destination="/topic/public.worker.event",
        ack="client",
    )


def test_parse_config_defaults_ack_to_auto(stomp_server: ModuleType) -> None:
    assert stomp_server.parse_config(stomp_config(61613)).ack == "auto"


@pytest.mark.parametrize(
    "config",
    [b"", b"host: 127.0.0.1\n", b"not a config", stomp_config(61613, ack="never")],
)
def test_parse_config_rejects_invalid_config(
    stomp_server: ModuleType, config: bytes
) -> None:
    assert stomp_server.parse_config(config) is None


def test_start_message_is_forwarded(
    broker: FakeStompBroker, stream: EventStream
) -> None:
    broker.send(json.dumps(start_message(scan_file="scan.nxs")))

    assert stream.next_message() == start_message(scan_file="scan.nxs")


def test_stop_message_is_merged_with_its_start_message(
    broker: FakeStompBroker, stream: EventStream
) -> None:
    broker.send(json.dumps(start_message(scan_file="scan.nxs", plan="count")))
    stream.next_message()

    broker.send(json.dumps(stop_message(exit_status="success", plan="stopped")))

    assert stream.next_message() == {
        "name": "stop",
        "doc": {
            "uid": "run-1",
            "run_start": "run-1",
            "scan_file": "scan.nxs",
            "exit_status": "success",
            "plan": "stopped",
        },
    }


def test_stop_message_without_start_message_is_forwarded_unmerged(
    broker: FakeStompBroker, stream: EventStream
) -> None:
    broker.send(json.dumps(stop_message(run_start="unknown-run")))

    assert stream.next_message() == stop_message(run_start="unknown-run")


def test_unsupported_message_types_are_dropped(
    broker: FakeStompBroker, stream: EventStream
) -> None:
    broker.send(json.dumps({"name": "descriptor", "doc": {}}))
    broker.send(json.dumps(start_message()))

    assert stream.next_message() == start_message()


def test_reconnection_failure_does_not_escape_disconnect_callback(
    stomp_server: ModuleType,
) -> None:
    class UnreachableBroker:
        def connect(self, **_kwargs: object) -> Never:
            raise stomp.exception.ConnectFailedException

    listener = stomp_server._StompListener(
        queue.SimpleQueue(),
        UnreachableBroker(),
        stomp_server.parse_config(stomp_config(61613)),
    )

    listener.on_disconnected()


def test_events_resume_after_broker_outage_outlasting_three_connection_attempts(
    broker: FakeStompBroker, stream: EventStream
) -> None:
    failed_attempts = FailedConnectionAttempts(broker.port, count=3)
    logging.getLogger("stomp.py").addHandler(failed_attempts)
    try:
        broker.stop()
        assert failed_attempts.reached.wait(TIMEOUT)
        broker.start()
    finally:
        logging.getLogger("stomp.py").removeHandler(failed_attempts)

    assert broker.subscribed.wait(TIMEOUT)
    broker.send(json.dumps(start_message()))
    assert stream.next_message() == start_message()


def test_closing_stream_disconnects_from_broker(
    broker: FakeStompBroker, stream: EventStream
) -> None:
    stream.close()

    assert stream.ended.is_set()
    assert broker.wait_for_no_clients(TIMEOUT)
