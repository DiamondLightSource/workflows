import contextlib
import itertools
import socket
import threading


def _encode(command: str, headers: dict[str, str], body: str = "") -> bytes:
    lines = [command, *(f"{key}:{value}" for key, value in headers.items())]
    return ("\n".join(lines) + "\n\n" + body).encode() + b"\x00"


def _decode(frame: bytes) -> tuple[str, dict[str, str]]:
    head, _, _ = frame.decode().partition("\n\n")
    command, *lines = head.split("\n")
    return command, dict(line.split(":", 1) for line in lines)


class FakeStompBroker:
    def __init__(self) -> None:
        self.port = 0
        self.subscribed = threading.Event()
        self._subscriptions: dict[socket.socket, tuple[str, str]] = {}
        self._clients: set[socket.socket] = set()
        self._lock = threading.Lock()
        self._clients_changed = threading.Condition(self._lock)
        self._message_ids = itertools.count()
        self._server: socket.socket | None = None
        self._accepting: threading.Thread | None = None

    def start(self) -> None:
        self._server = socket.create_server(("127.0.0.1", self.port))
        self.port = self._server.getsockname()[1]
        self._accepting = threading.Thread(
            target=self._accept, args=(self._server,), daemon=True
        )
        self._accepting.start()

    def stop(self) -> None:
        self.subscribed.clear()
        if self._server and self._accepting:
            self._server.shutdown(socket.SHUT_RDWR)
            self._server.close()
            self._accepting.join()
            self._server = None
        with self._lock:
            clients, self._clients = self._clients, set()
            self._subscriptions.clear()
        for client in clients:
            with contextlib.suppress(OSError):
                client.shutdown(socket.SHUT_RDWR)

    def send(self, body: str) -> None:
        with self._lock:
            subscriptions = list(self._subscriptions.items())
        for client, (subscription, destination) in subscriptions:
            client.sendall(
                _encode(
                    "MESSAGE",
                    {
                        "destination": destination,
                        "subscription": subscription,
                        "message-id": str(next(self._message_ids)),
                        "content-type": "application/json",
                    },
                    body,
                )
            )

    def wait_for_no_clients(self, timeout: float) -> bool:
        with self._clients_changed:
            return self._clients_changed.wait_for(lambda: not self._clients, timeout)

    def _accept(self, server: socket.socket) -> None:
        while True:
            try:
                client, _ = server.accept()
            except OSError:
                return
            with self._lock:
                self._clients.add(client)
            threading.Thread(target=self._serve, args=(client,), daemon=True).start()

    def _serve(self, client: socket.socket) -> None:
        buffer = b""
        while chunk := self._receive(client):
            buffer += chunk
            *frames, buffer = buffer.split(b"\x00")
            for frame in frames:
                if frame.strip(b"\r\n"):
                    self._handle(client, *_decode(frame.lstrip(b"\r\n")))
        with self._clients_changed:
            self._clients.discard(client)
            self._subscriptions.pop(client, None)
            self._clients_changed.notify_all()
        client.close()

    @staticmethod
    def _receive(client: socket.socket) -> bytes:
        try:
            return client.recv(4096)
        except OSError:
            return b""

    def _handle(
        self, client: socket.socket, command: str, headers: dict[str, str]
    ) -> None:
        if command in {"CONNECT", "STOMP"}:
            client.sendall(
                _encode("CONNECTED", {"version": "1.2", "heart-beat": "0,0"})
            )
        elif command == "SUBSCRIBE":
            with self._lock:
                self._subscriptions[client] = (headers["id"], headers["destination"])
            self.subscribed.set()
        elif command == "DISCONNECT" and "receipt" in headers:
            with contextlib.suppress(OSError):
                client.sendall(_encode("RECEIPT", {"receipt-id": headers["receipt"]}))
