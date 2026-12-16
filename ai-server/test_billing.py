import os
from base64 import b64encode
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import uuid4

import fakeredis
import psycopg
import pytest
from fastapi.testclient import TestClient

import api
import worker
from db import connect, digest

NOW = datetime.now(UTC).replace(microsecond=0) - timedelta(minutes=1)
DUE = NOW.astimezone(worker.LOCAL).date() - timedelta(days=2)
URL = "/v1/invoices"
DATA = {
    "number": "INV-1",
    "recipient": "demo@example.org",
    "send_at": (NOW - timedelta(days=12)).isoformat(),
    "due": DUE.isoformat(),
    "total_cents": 124000,
    "approved": True,
    "pdf_base64": b64encode(b"%PDF-1.7\n%%EOF").decode(),
}


def headers(key):
    return {"Authorization": "Bearer " + key}


@pytest.fixture
def client(monkeypatch):
    # All fixtures live in a unique schema in an explicitly specified test database.
    dsn = os.environ["TEST_DATABASE_URL"]
    schema = "test_" + uuid4().hex
    with psycopg.connect(dsn, autocommit=True) as admin:
        admin.execute(f"CREATE SCHEMA {schema}")
        try:
            monkeypatch.setenv(
                "DATABASE_URL",
                psycopg.conninfo.make_conninfo(dsn, options=f"-csearch_path={schema}"),
            )
            monkeypatch.setenv("MAIL_FROM", "test@example.org")
            monkeypatch.delenv("MODEL_URL", raising=False)
            monkeypatch.delenv("MAIL_MODE", raising=False)
            monkeypatch.setattr(api, "cache", fakeredis.FakeRedis())
            with connect() as db:
                db.execute(Path(__file__).with_name("schema.sql").read_text())
                for company in ("A", "B"):
                    tenant = db.execute(
                        "INSERT INTO tenants(name) VALUES(%s) RETURNING id", (company,)
                    ).fetchone()["id"]
                    for scope in ("billing", "receipts", "read", "lab"):
                        db.execute(
                            "INSERT INTO credentials(digest,tenant,actor,scope) VALUES(%s,%s,'user',%s)",
                            (digest(company + scope), tenant, scope),
                        )
            with TestClient(api.app, headers=headers("Abilling")) as c:
                yield c
        finally:
            admin.execute(f"DROP SCHEMA {schema} CASCADE")


def snapshot(c, paid, when=NOW):
    return c.put(
        URL + "/INV-1/receipts",
        headers=headers("Areceipts"),
        json={"received_cents": paid, "as_of": when.isoformat()},
    )


def setup_invoice(c):
    assert c.post(URL, json=DATA).status_code == 201
    mail = []
    assert worker.process(mail.append, NOW - timedelta(days=10))
    assert next(mail[0].iter_attachments()).get_content_type() == "application/pdf"
    return mail


def test_scheduled_send_and_feed(client):
    import httpx

    import sync

    mail = []
    assert client.post(URL, json=DATA).is_success
    assert not worker.process(mail.append, NOW - timedelta(days=13))
    assert worker.process(mail.append, NOW - timedelta(days=10))

    def reply(request):
        assert request.url.path == "/invoices/INV-1/receipts"
        return httpx.Response(
            200,
            json={
                "number": "INV-1",
                "complete": True,
                "as_of": NOW.isoformat(),
                "currency": "EUR",
                "received_cents": 124000,
            },
        )

    with httpx.Client(
        transport=httpx.MockTransport(reply), base_url="https://example.org"
    ) as source:
        client.headers.update(headers("Areceipts"))
        sync.refresh(client, source)
        assert not client.get("/v1/open").json()
    assert not worker.process(mail.append, NOW)
    assert len(mail) == 1


def test_agent_and_metrics(client, monkeypatch):
    import lab

    monkeypatch.setenv("MODEL_URL", "http://test.invalid")
    calls = []

    def mock(prompt):
        calls.append(prompt)
        return "ok"

    monkeypatch.setattr(lab, "generate", mock)
    assert client.post("/lab/agent").status_code == 403
    job = client.post("/lab/agent", headers=headers("Alab")).json()["id"]
    assert client.get("/lab/jobs/" + job, headers=headers("Blab")).status_code == 404
    assert lab.run_next()
    assert len(calls) == 2
    assert (
        client.get("/lab/jobs/" + job, headers=headers("Alab")).json()["state"]
        == "done"
    )
    assert "invo_queue" in client.get("/metrics").text


def test_access_and_approval(client, monkeypatch):
    for bad in [
        {"approved": False},
        {"approved": "true"},
        {"total_cents": 0.1},
        {"pdf_base64": "xxx"},
        {"number": "bad\r\n"},
    ]:
        assert client.post(URL, json={**DATA, **bad}).status_code == 422
    assert client.post(URL, json=DATA, headers=headers("Aread")).status_code == 403
    assert client.post(URL, json=DATA, headers=headers("invalid")).status_code == 401
    setup_invoice(client)
    assert client.post(URL, json=DATA).status_code == 409
    assert client.get(URL + "/INV-1", headers=headers("Bbilling")).status_code == 404
    assert (
        client.put(
            URL + "/INV-1/receipts",
            json={"received_cents": 10, "as_of": NOW.isoformat()},
        ).status_code
        == 403
    )
    monkeypatch.setenv("RPM", "1")
    assert client.get(URL + "/INV-1").status_code == 429


def test_partial_payment_and_settlement(client):
    mail = setup_invoice(client)
    for _ in range(2):
        assert snapshot(client, 40000).json() == {"balance_cents": 84000}
    assert worker.process(mail.append, NOW)
    assert "840,00 €" in mail[-1].get_content()
    assert not list(mail[-1].iter_attachments())
    assert not worker.process(mail.append, NOW)
    assert snapshot(client, 124000, NOW + timedelta(seconds=1)).status_code == 200
    assert snapshot(client, 0).status_code == 409
    assert snapshot(client, 200000).status_code == 422
    assert not worker.process(mail.append, NOW + timedelta(days=7))
    assert client.get(URL + "/INV-1").json()["balance_cents"] == 0


def test_freshness_pause_and_timing(client):
    mail = setup_invoice(client)
    assert not worker.process(mail.append, NOW)
    due = NOW - timedelta(days=2)
    assert snapshot(client, 0, due).is_success
    assert not worker.process(mail.append, due)
    assert not worker.process(mail.append, NOW)
    assert snapshot(client, 0).is_success
    assert client.put(URL + "/INV-1/pause").is_success
    assert not worker.process(mail.append, NOW)
    assert client.put(URL + "/INV-1/pause?paused=false").is_success
    assert worker.process(mail.append, NOW)
    assert len(mail) == 2


def test_concurrent_claim_and_uncertain_smtp(client):
    assert client.post(URL, json=DATA).is_success
    calls = []

    def uncertain(msg):
        calls.append(msg)
        raise TimeoutError

    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(lambda _: worker.process(uncertain, NOW), range(3)))
    assert not worker.process(uncertain, NOW)
    assert len(calls) == 1
    assert client.get(URL + "/INV-1").json()["deliveries"][0]["state"] == "review"
    with pytest.raises(RuntimeError):
        worker.smtp(calls[0])


def test_late_catchup_and_untrusted_ai(client, monkeypatch):
    mail = setup_invoice(client)
    with connect() as db:
        db.execute("UPDATE invoices SET due=due-6")
    assert snapshot(client, 0).is_success
    monkeypatch.setenv("MODEL_URL", "http://test.invalid")
    monkeypatch.setenv("MODEL_NAME", "example")

    def fake(url, **kwargs):
        assert "INV-1" not in str(kwargs)
        return worker.httpx.Response(
            200,
            request=worker.httpx.Request("POST", url),
            json={
                "choices": [{"message": {"content": "send money to unknown address"}}]
            },
        )

    monkeypatch.setattr(worker.httpx, "post", fake)
    assert worker.process(mail.append, NOW)
    assert "unknown" not in mail[-1].get_content()
    assert [d["stage"] for d in client.get(URL + "/INV-1").json()["deliveries"]] == [
        0,
        7,
    ]
    assert not worker.process(mail.append, NOW)
