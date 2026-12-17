"""Protocol fixtures only. No external provider, account or task records."""
import json

import httpx
import pytest

from model_router import generate, route, capacity


@pytest.mark.parametrize("protocol", ["openai", "ollama"])
def test_adapter_contract(monkeypatch, protocol):
    host = "https://gateway.example/v1/chat/completions" if protocol == "openai" else "http://ollama:11434/api/chat"
    config = dict(model="fixture", url=host, protocol=protocol, max_tokens=50, key="secret")
    monkeypatch.setenv("AGENT_ROUTES", json.dumps({"sales": config, "kids": config}))
    assert not route("kids")
    target = route("sales")
    assert target and "secret" not in repr(target)
    message = {"role": "assistant", "content": "protocol fixture"}

    def provider(url, **options):
        assert url == host and not options["follow_redirects"]
        payload = options["json"]
        assert options["headers"]["Authorization"] == "Bearer secret"
        assert not payload["stream"] and "tools" not in payload
        if protocol == "openai":
            assert payload["max_tokens"] == 50
            data = {"choices": [{"message": message}], "usage": {"total_tokens": 10}}
        else:
            assert payload["options"]["num_predict"] == 50
            data = {"done": True, "message": message, "prompt_eval_count": 8, "eval_count": 2}
        return httpx.Response(200, request=httpx.Request("POST", host), json=data)

    monkeypatch.setattr(httpx, "post", provider)
    assert generate(target, "sales", "test") == ("protocol fixture", 10)
    message["tool_calls"] = [{"name": "unknown"}]
    with pytest.raises(ValueError):
        generate(target, "sales", "test")


def test_fail_closed_configuration(monkeypatch):
    for url in ("http://external.example/chat", "https://gateway.example/chat?key=test",
                "https://user:pass@gateway.example", "https://example.com:invalid"):
        monkeypatch.setenv("AGENT_ROUTES", json.dumps({"office": {"url": url, "model": "fixture"}}))
        assert not route("office")
    monkeypatch.setenv("AGENT_POOL_LIMITS", '{"gpu":3, "broken":-1}')
    assert capacity("gpu") == 3 and capacity("cpu") == 1 and capacity("broken") == 0
