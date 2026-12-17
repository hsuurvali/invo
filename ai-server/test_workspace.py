"""Optional end-to-end check using the local Next.js production build."""
import os
import secrets
import subprocess
import threading
import time
from pathlib import Path

import httpx
import pytest
import uvicorn

import api
from db import connect, digest
from test_billing import client, ROUTES  # noqa: F401


@pytest.mark.skipif(os.getenv("TEST_WORKSPACE") != "1", reason="requires npm run build")
def test_signed_in_workspace(client, monkeypatch):
    root = Path(__file__).resolve().parents[1]
    monkeypatch.setenv("AGENT_EXECUTION", "queue")
    monkeypatch.setenv("AGENT_ROUTES", ROUTES)
    keys = {scope: secrets.token_urlsafe(36) for scope in ("owner", "admin", "member")}
    with connect() as db:
        for scope, key in keys.items():
            db.execute("UPDATE credentials SET digest=%s WHERE digest=%s",
                       (digest(key), digest("A" + scope)))
    origin = "http://127.0.0.1:3189"
    server = uvicorn.Server(uvicorn.Config(api.app, host="127.0.0.1", port=8191, log_level="error"))
    thread = threading.Thread(target=server.run, daemon=True)
    thread.start()
    web = subprocess.Popen(
        ["node", "node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3189"],
        cwd=root, env={**os.environ, "AGENT_SERVICE_URL": "http://127.0.0.1:8191"},
    )
    try:
        with httpx.Client(base_url=origin, headers={"origin": origin}, trust_env=False) as browser:
            time.sleep(2)
            for _ in range(10):
                try:
                    if server.started and browser.get("/login").status_code == 200:
                        break
                except (httpx.ConnectError, httpx.ConnectTimeout):
                    pass
                time.sleep(0.1)

            else:
                pytest.fail("Workspace servers did not start")

            def submit(action, **fields):
                res = browser.post("/workspace", data=dict(action=action, **fields))
                assert res.status_code == 303 and "error" not in res.headers["location"]

            assert browser.post("/workspace", data={"action": "logout"},
                                headers={"origin": "https://invalid.example"}).status_code == 403
            submit("login", key=keys["owner"])
            assert "agent_session" in browser.cookies
            submit("request", package="office/core")
            submit("logout")
            submit("login", key=keys["admin"])
            assert "Grant access" in browser.get("/admin").text
            with connect() as db:
                tenant = str(db.execute("SELECT id FROM tenants WHERE name='A'").fetchone()["id"])
            submit("activate", product="office", tier="core", tenant=tenant)
            submit("logout")
            submit("login", key=keys["member"])
            submit("draft", product="office", prompt="Prepare a test agenda")
            html = browser.get("/dashboard").text
            assert "Prepare a test agenda" in html and "Approve model request" not in html
            submit("logout")
            submit("login", key=keys["owner"])
            assert "Kinnita mudelipäring" in browser.get("/et/dashboard").text
            with connect() as db:
                task = str(db.execute("SELECT id FROM agent_tasks").fetchone()["id"])
            submit("approve", task=task)
            assert "Remove from queue" in browser.get("/dashboard").text
            submit("reject", task=task)
            assert "Rejected" in browser.get("/dashboard").text
            submit("logout")
            assert "Prepare a test agenda" not in browser.get("/dashboard").text
    finally:
        web.terminate()
        web.wait(timeout=10)
        server.should_exit = True
        thread.join(timeout=10)
