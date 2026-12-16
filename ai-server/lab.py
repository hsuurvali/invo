"""Private synthetic benchmarks. No customer data or external tools."""

import os
import time

import httpx
from prometheus_client import Counter

from db import connect

tokens = Counter("invo_tokens", "Generated tokens in lab")
PROMPTS = {
    "chat": "Nimeta kolm viisi tööpäeva planeerimiseks.",
    "document": "Tee kahe lausega kokkuvõte. "
    + "Tarnija tõi esmaspäeval lattu kolm lauda. Teisipäeval viidi üks laud kontorisse. "
    * 40,
    "agent": "Koosta kontori koosoleku ettevalmistamiseks kolm ülesannet.",
}


def generate(prompt):
    response = httpx.post(
        os.environ["MODEL_URL"] + "/chat/completions",
        json={
            "model": os.environ["MODEL_NAME"],
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0,
            "max_tokens": 128,
        },
        timeout=90,
        trust_env=False,
    )
    response.raise_for_status()
    data = response.json()
    tokens.inc(data["usage"]["completion_tokens"])
    return data["choices"][0]["message"]["content"]


def run_next():
    with connect() as db:
        item = db.execute(
            "SELECT id FROM jobs WHERE state='queued' ORDER BY created FOR UPDATE SKIP LOCKED LIMIT 1"
        ).fetchone()
        if not item:
            return False
        try:
            plan = generate(PROMPTS["agent"])
            generate("Kontrolli ja paranda seda plaani: " + plan)
            state = "done"
        except (KeyError, IndexError, ValueError, TypeError, httpx.HTTPError):
            state = "error"
        db.execute("UPDATE jobs SET state=%s WHERE id=%s", (state, item["id"]))
        return True


if __name__ == "__main__":
    from prometheus_client import start_http_server

    start_http_server(9101)
    while True:
        if not run_next():
            time.sleep(0.5)
