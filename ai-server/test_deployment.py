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
