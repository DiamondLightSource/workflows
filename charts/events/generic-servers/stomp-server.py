import generic_pb2
import generic_pb2_grpc
import stomp
import grpc
import logging
import stomp.utils
import queue
import json
import os
import threading
from concurrent import futures
from pydantic import BaseModel, ConfigDict
from typing import Literal
from deepmerge import conservative_merger
from expiringdict import ExpiringDict


class EventSourceConfig(BaseModel):
    model_config = ConfigDict(validate_assignment=True)

    user: str
    password: str
    host: str
    port: int
    destination: str
    ack: Literal["auto", "client", "client-individual"] = "auto"


def parse_config(config: bytes) -> EventSourceConfig | None:
    try:
        decoded_config = config.decode()
        config_entries = decoded_config.strip().split("\n")
        config_dict = dict(entry.split(": ") for entry in config_entries)
        return EventSourceConfig.model_validate(config_dict)
    except:
        logging.error("Unable to parse EventSource config")
        return


def _build_event(payload: str) -> generic_pb2.Event:
    return generic_pb2.Event(name="workflow-trigger", payload=payload.encode())


def connect_and_subscribe(conn: stomp.Connection, config: EventSourceConfig):
    conn.connect(
        login=config.user,
        passcode=config.password,
        wait=True,
        headers={"host": "/"},
    )
    conn.subscribe(
        destination=config.destination, id="workflows-trigger", ack=config.ack
    )


class ConnectionManager:
    def __init__(self):
        self.connection: stomp.Connection | None = None
        self.queue = queue.SimpleQueue()
        self._close_lock = threading.Lock()
        self._listener: _StompListener | None = None

    def create_connection(self, request: generic_pb2.EventSource) -> None:
        config = parse_config(request.config)

        if not config:
            logging.error("No config supplied")
            return
        logging.debug("Using config: %s", config)
        conn = stomp.Connection(
            [(config.host, config.port)],
            heartbeats=(10000, 10000),
            reconnect_attempts_max=-1,  # Unlimited retries
            reconnect_sleep_initial=1.0,  # 1 second
            reconnect_sleep_increase=1.0,  # +100% sleep each retry...
            reconnect_sleep_max=60 * 60,  # ...up to a 1 hour maximum sleep
        )
        listener = _StompListener(self.queue, conn, config)
        conn.set_listener("", listener)
        self.connection = conn
        self._listener = listener
        try:
            connect_and_subscribe(conn, config)
        except Exception:
            self.close()
            raise

    def get_queue(self) -> queue.SimpleQueue:
        return self.queue

    def get_connection(self) -> stomp.Connection | None:
        return self.connection

    def close(self) -> None:
        with self._close_lock:
            if self._listener:
                self._listener.stop()
            conn, self.connection = self.connection, None
            if conn:
                try:
                    if conn.is_connected():
                        conn.disconnect()
                except:
                    logging.exception("Error while disconnecting from broker")


class _StompListener(stomp.ConnectionListener):
    def __init__(self, q, conn, config):
        self.q: queue.SimpleQueue = q
        self.conn = conn
        self.config: EventSourceConfig = config
        self.start_messages = ExpiringDict(100, 60**2 * 24)  # One day expiry
        self._closing = threading.Event()

    def stop(self) -> None:
        self._closing.set()

    def _add_start_message(self, message: dict) -> None:
        uid: str | None = message.get("doc", {}).get("uid")
        if uid:
            self.start_messages[uid] = message
        else:
            logging.warning(
                "%s: The uid field is missing from this 'start' message",
                self.config.host,
            )

    def _merge_stop_with_start(self, stop_message: dict) -> dict:
        uid: str | None = stop_message.get("doc", {}).get("run_start")
        if uid:
            start_message = self.start_messages.pop(uid, None)
            if not start_message:
                logging.error(
                    f"{self.config.host}: Unable to find start message with uid {uid}"
                )
            else:
                return conservative_merger.merge(stop_message, start_message)
        logging.error(
            "%s: The run_start field is missing from the 'stop' message",
            self.config.host,
        )
        return stop_message

    def on_connected(self, frame: stomp.utils.Frame) -> None:
        logging.info("%s: Connected to STOMP broker", self.config.host)

    def on_disconnected(self):
        if self._closing.is_set():
            logging.info(
                "%s: Disconnected from broker (closed by client)", self.config.host
            )
            return
        logging.warning(
            "%s: Disconnected from broker. Attempting reconnection...", self.config.host
        )
        try:
            connect_and_subscribe(self.conn, self.config)
        except Exception:
            logging.exception("Reconnection failed")

    def on_error(self, frame: stomp.utils.Frame) -> None:
        logging.error("%s: Broker error: %s", self.config.host, frame.body)

    def on_message(self, frame: stomp.utils.Frame) -> None:
        logging.debug("%s: Message received: %s", self.config.host, frame.body)
        if isinstance(frame.body, str):
            messageJson = json.loads(frame.body)
            message_status = messageJson.get("status")
            message_type = messageJson.get("name")

            if message_status == "STARTED":
                self.q.put(frame.body)
            elif message_type == "start":
                self._add_start_message(messageJson)
                self.q.put(frame.body)
            elif message_type == "stop":
                matched_message = self._merge_stop_with_start(messageJson)
                if matched_message:
                    self.q.put(json.dumps(matched_message))
            else:
                logging.debug(
                    f"{self.config.host}: Unsupported message type: {message_type or message_status}"
                )

    def on_heartbeat(self) -> None:
        logging.debug("%s: Hearbeat received", self.config.host)


class StompEventServicer(generic_pb2_grpc.EventingServicer):
    def StartEventSource(self, request: generic_pb2.EventSource, context):
        conn_manager = ConnectionManager()
        conn_manager.create_connection(request)
        msg_queue = conn_manager.get_queue()
        try:
            while context.is_active():
                try:
                    msg = msg_queue.get(timeout=1)
                except queue.Empty:
                    continue

                yield _build_event(msg)
        finally:
            conn_manager.close()


def serve():
    port = "50051"
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=10))
    generic_pb2_grpc.add_EventingServicer_to_server(StompEventServicer(), server)
    server.add_insecure_port("[::]:" + port)
    server.start()
    logging.info("Server started, listening on " + port)
    server.wait_for_termination()


if __name__ == "__main__":
    LOG_LEVEL = os.environ.get("LOGLEVEL", "INFO").upper()
    logging.basicConfig(
        level=LOG_LEVEL, format="%(asctime)s %(levelname)s %(name)s - %(message)s"
    )
    serve()
