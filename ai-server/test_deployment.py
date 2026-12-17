from pathlib import Path

import yaml


def test_private_ports_and_opt_in_delivery():
    services = yaml.safe_load(Path(__file__).with_name("compose.yaml").read_text())[
        "services"
    ]
    for name, service in services.items():
        assert service.get("network_mode") != "host"
        for port in service.get("ports", []):
            assert name in {"proxy", "grafana", "kuma"}
            assert port.startswith("127.0.0.1:")
    assert services["mail"]["profiles"] == ["send"]
    assert services["mail"]["environment"]["MAIL_MODE"] == "${MAIL_MODE:-off}"
    assert "smtp_password" not in services["api"]["secrets"]
    assert services["api"]["networks"] == ["core"]
    assert "db_password" not in services["sync"]["secrets"]

def test_worker_build_context():
    root = Path(__file__).parent
    allow = (root / ".dockerignore").read_text().splitlines()
    for line in (root / "Dockerfile").read_text().splitlines():
        if line.startswith("COPY "):
            for name in line.split()[1:-1]:
                assert (root / name).is_file()
                assert "!" + name in allow, f"Missing from Docker context: {name}"
    services = yaml.safe_load((root / "compose.yaml").read_text())["services"]
    assert services["api"]["environment"]["AGENT_EXECUTION"] == "queue"
    assert services["inference"]["networks"] == ["core"]
    assert services["inference"]["secrets"] == ["db_password"]
    assert services["inference"]["environment"]["AGENT_ROUTES"] == services["api"]["environment"]["AGENT_ROUTES"]
