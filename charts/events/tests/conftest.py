import importlib.util
import sys
from pathlib import Path
from types import ModuleType

import pytest
import yaml
from grpc_tools import protoc

CHART = Path(__file__).parent.parent
GENERIC_SERVERS = CHART / "generic-servers"

sys.path[:0] = [str(GENERIC_SERVERS), str(CHART / "hooks")]


def _generic_proto() -> str:
    manifests = (CHART / "templates" / "stomp-server.yaml").read_text().split("\n---\n")
    config_map = next(
        yaml.safe_load(manifest)
        for manifest in manifests
        if "name: generic-proto" in manifest
    )
    return config_map["data"]["generic.proto"]


@pytest.fixture(scope="session")
def stomp_server(tmp_path_factory: pytest.TempPathFactory) -> ModuleType:
    protos = tmp_path_factory.mktemp("protos")
    (protos / "generic.proto").write_text(_generic_proto())
    exit_code = protoc.main(
        [
            "protoc",
            f"-I{protos}",
            f"--python_out={protos}",
            f"--grpc_python_out={protos}",
            str(protos / "generic.proto"),
        ]
    )
    assert exit_code == 0
    sys.path.insert(0, str(protos))

    spec = importlib.util.spec_from_file_location(
        "stomp_server", GENERIC_SERVERS / "stomp-server.py"
    )
    assert spec
    assert spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module
