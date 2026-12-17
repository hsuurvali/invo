"""Allowlisted model deployments. No user-supplied endpoints or tool calls."""
import ipaddress
import json
import os
from typing import Literal
from urllib.parse import urlsplit

import httpx
from pydantic import BaseModel, ConfigDict, Field

from db import digest


PROFILES = {
    "office": ("Write an office document or draft a reply.", 900),
    "finance": ("Draft a finance note. Never claim to submit, pay or verify accounts.", 700),
    "marketing": ("Draft marketing copy for human review.", 1200),
    "sales": ("Draft an order summary or customer response.", 800),
    "advanced": ("Help with research, reasoning and programming.", 3000),
    "enterprise": ("Prepare a proposed business workflow for review.", 2000),
}


class Deployment(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    url: str
    model: str = Field(min_length=1, max_length=128)
    protocol: Literal["openai", "ollama"] = "openai"
    pool: str = Field(default="default", pattern=r"^[a-zA-Z0-9_-]{1,48}$")
    max_tokens: int = Field(ge=1, le=8192)
    timeout: int = Field(default=20, ge=1, le=90)
    key: str | None = Field(default=None, repr=False, exclude=True)

    @property
    def destination(self):
        return urlsplit(self.url).hostname

    def binding(self, product, prompt):
        # Rotating a credential does not change the destination or approved input.
        return digest(json.dumps([product, prompt, PROFILES[product], self.model_dump()],
                                 sort_keys=True))


def route(product):
    if product not in PROFILES:  # Kids has deliberately no inference path.
        return None
    try:
        config = json.loads(os.getenv("AGENT_ROUTES") or "{}")[product]
        config.setdefault("max_tokens", PROFILES[product][1])
        target = Deployment(**config)
        url = urlsplit(target.url)
        if (url.scheme not in ("http", "https") or not url.hostname or url.username
                or url.password or url.query or url.fragment or not target.model.strip()
                or "\\" in target.url or any(c.isspace() for c in target.url)):
            return None
        if url.port == 0:
            return None
        if url.scheme == "http":
            try:
                internal = ipaddress.ip_address(url.hostname).is_private
            except ValueError:
                internal = "." not in url.hostname or url.hostname.endswith((".local", ".internal"))
            if not internal:
                return None
        return target
    except (ValueError, KeyError, TypeError, AttributeError):
        return None


def capacity(pool):
    try:
        limit = json.loads(os.getenv("AGENT_POOL_LIMITS") or "{}").get(pool, 1)
        if type(limit) is int and 1 <= limit <= 256:
            return limit
    except (ValueError, AttributeError):
        pass
    return 0


def generate(target, product, prompt):
    payload = {"model": target.model, "stream": False, "messages": [
        {"role": "system", "content": PROFILES[product][0] +
         " Text only. You cannot take external actions."},
        {"role": "user", "content": prompt},
    ]}
    native = target.protocol == "ollama"
    if native:
        payload["options"] = {"num_predict": target.max_tokens}
    else:
        payload["max_tokens"] = target.max_tokens
    headers = {"Authorization": "Bearer " + target.key} if target.key else {}
    response = httpx.post(target.url, json=payload, headers=headers,
                          timeout=target.timeout, follow_redirects=False, trust_env=False)
    data = response.raise_for_status().json()
    if data.get("error"):
        raise ValueError()
    if native:
        if data.get("done") is not True:
            raise ValueError()
        message = data["message"]
        counts = [data.get("prompt_eval_count"), data.get("eval_count")]
        tokens = sum(counts) if all(type(n) is int and n >= 0 for n in counts) else None
    else:
        choice = data["choices"][0]
        if choice.get("finish_reason") not in (None, "stop", "length"):
            raise ValueError()
        message = choice["message"]
        tokens = (data.get("usage") or {}).get("total_tokens")
    text = message["content"]
    if (message.get("tool_calls") or message.get("function_call")
            or not isinstance(text, str) or not text.strip() or len(text) > 40000 or "\x00" in text):
        raise ValueError()
    text.encode("utf-8")
    if type(tokens) is not int or not 0 <= tokens < 2**31:
        tokens = None
    return text, tokens
