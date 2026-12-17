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
import orchestration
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
            for setting in ("MODEL_URL", "AGENT_EXECUTION", "AGENT_POOL_LIMITS", "AGENT_ROUTES"):
                monkeypatch.delenv(setting, raising=False)
            monkeypatch.delenv("MAIL_MODE", raising=False)
            monkeypatch.setattr(api, "cache", fakeredis.FakeRedis())
            with connect() as db:
                db.execute(Path(__file__).with_name("schema.sql").read_text())
                for company in ("A", "B"):
                    tenant = db.execute(
                        "INSERT INTO tenants(name) VALUES(%s) RETURNING id", (company,)
                    ).fetchone()["id"]
                    for scope in ("billing", "receipts", "read", "lab", "member", "admin", "owner"):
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

def test_platform(client, monkeypatch):
    base = "/v1/platform/"
    owner, member, admin = map(headers, ("Aowner", "Amember", "Badmin"))
    login = client.post(base + "login", headers=owner)
    session = headers(login.json()["token"])
    assert client.get(base + "me", headers=session).json()["scope"] == "owner"
    client.post(base + "logout", headers=session)
    assert client.get(base + "me", headers=session).status_code == 401
    assert client.get(base + "me").status_code == 403
    plan = {"product": "office", "tier": "core"}
    price = dict(plan, monthly_cents=795, monthly_tasks=1)
    assert client.put(base + "price", json=price, headers=owner).status_code == 403
    assert client.put(base + "price", json=price, headers=admin).is_success
    assert price in client.get(base + "plans").json()
    assert client.post(base + "request", json=plan, headers=member).status_code == 403
    for product in ("office", "finance"):
        assert client.post(base + "request", json=dict(plan, product=product), headers=owner).is_success
        request = client.get(base + "me", headers=admin).json()["requests"][0]
        request.pop("name")
        assert client.post(base + "activate", json=request, headers=admin).is_success
    assert len(client.get(base + "me", headers=owner).json()["subscriptions"]) == 2
    body = {"product": "office", "prompt": "Prepare a draft"}
    assert client.post(base + "draft", json=body, headers=member).status_code == 422
    monkeypatch.setenv("AGENT_ROUTES", '{"office":{"model":"test","url":"http://invalid.local"}}')
    def propose():
        return client.post(base + "draft", json=body, headers=member).json()["id"]
    task = propose()
    assert not client.get(base + "me", headers=headers("Bowner")).json()["tasks"]
    assert client.post(base + "approve/" + task, headers=member).status_code == 403
    assert client.post(base + "approve/" + task, headers=headers("Bowner")).status_code == 409
    def unavailable(*args, **kwargs):
        raise api.httpx.ConnectError("offline")
    monkeypatch.setattr(api.httpx, "post", unavailable)
    assert client.post(base + "approve/" + task, headers=owner).status_code == 502
    state = client.get(base + "me", headers=owner).json()
    assert state["tasks"][0]["state"] == "failed"
    assert client.post(base + "approve/" + task, headers=owner).status_code == 409
    assert client.post(base + "approve/" + propose(), headers=owner).status_code == 429
    assert client.post(base + "cancel", json=plan, headers=owner).is_success
    assert client.post(base + "draft", json=body, headers=member).status_code == 409

def test_family_approval(client, monkeypatch):
    base = "/v1/platform/"
    owner, member, admin = map(headers, ("Aowner", "Amember", "Badmin"))
    policy = {"band": "10-12", "enabled": True}
    plan = {"product": "kids", "tier": "core"}
    assert client.put(base + "learning", json=policy, headers=owner).status_code == 409
    tenant = client.get(base + "me", headers=owner).json()["tenant"]
    assert client.post(base + "request", json=plan, headers=owner).is_success
    assert client.post(base + "activate", json=dict(plan, tenant=tenant), headers=admin).is_success
    assert not client.get(base + "me", headers=member).json()["learning"]["enabled"]
    assert client.put(base + "learning", json=policy, headers=member).status_code == 403
    assert client.put(base + "learning", json=policy, headers=owner).is_success
    assert client.get(base + "me", headers=member).json()["learning"] == policy
    monkeypatch.setenv("AGENT_ROUTES", '{"kids":{"model":"test","url":"http://invalid.local"}}')
    body = {"product": "kids", "prompt": "not permitted"}
    assert client.post(base + "draft", json=body, headers=owner).status_code == 422
    assert client.post(base + "cancel", json=plan, headers=owner).is_success
    assert client.get(base + "me", headers=member).json()["learning"] is None

PLATFORM = "/v1/platform/"
OWNER, MEMBER, ADMIN = map(headers, ("Aowner", "Amember", "Badmin"))
ROUTES = '{"office":{"model":"draft","url":"http://vllm:8000/v1/chat/completions","key":"private","pool":"gpu","max_tokens":123}}'


def activate_product(client, product="office"):
    plan = {"product": product, "tier": "core"}
    tenant = client.get(PLATFORM + "me", headers=OWNER).json()["tenant"]
    assert client.post(PLATFORM + "request", json=plan, headers=OWNER).is_success
    assert client.post(PLATFORM + "activate", json=dict(plan, tenant=tenant), headers=ADMIN).is_success
    return tenant


def propose(client, prompt="Draft an agenda"):
    return client.post(PLATFORM + "draft", json={"product": "office", "prompt": prompt},
                       headers=MEMBER).json()["id"]


def test_finance_alias_and_owner_records(client):
    finance = "/v1/finance/invoices"
    assert client.post(finance, json=DATA, headers=OWNER).status_code == 403
    assert client.post(finance, json=DATA).status_code == 201
    assert client.post(URL, json=DATA).status_code == 409
    assert snapshot(client, 4000).is_success
    assert client.get(finance + "/INV-1").json()["balance_cents"] == 120000
    assert client.get(finance + "/INV-1", headers=headers("Bread")).status_code == 404
    assert not client.get(PLATFORM + "me", headers=OWNER).json()["invoices"]
    activate_product(client, "finance")
    with connect() as db:
        db.execute("""INSERT INTO deliveries(tenant,number,stage,state)
                      SELECT tenant,number,0,'review' FROM invoices""")
        db.execute(Path(__file__).with_name("schema.sql").read_text())
    row = client.get(PLATFORM + "me", headers=OWNER).json()["invoices"][0]
    assert row["paid"] == 4000 and row["deliveries"][0]["state"] == "review"
    assert "recipient" not in row and "pdf" not in row
    assert not client.get(PLATFORM + "me", headers=MEMBER).json()["invoices"]


def test_tier_review_without_access_gap(client):
    tenant = activate_product(client)
    plan = {"product": "office", "tier": "pro"}
    review = dict(plan, tenant=tenant)
    for action in ("decline", "activate"):
        assert client.post(PLATFORM + "request", headers=OWNER, json=plan).is_success
        sub = client.get(PLATFORM + "me", headers=OWNER).json()["subscriptions"][0]
        assert (sub["state"], sub["tier"], sub["requested_tier"]) == ("active", "core", "pro")
        assert client.post(PLATFORM + action, headers=OWNER, json=review).status_code == 403
        assert client.post(PLATFORM + action, headers=ADMIN, json=review).is_success
        assert client.post(PLATFORM + action, headers=ADMIN, json=review).status_code == 409
    sub = client.get(PLATFORM + "me", headers=OWNER).json()["subscriptions"][0]
    assert sub["tier"] == "pro" and sub["requested_tier"] is None


def test_queue_reservations_and_single_dispatch(client, monkeypatch):
    activate_product(client)
    monkeypatch.setenv("AGENT_EXECUTION", "queue")
    monkeypatch.setenv("AGENT_ROUTES", ROUTES)
    price = dict(product="office", tier="core", monthly_cents=None, monthly_tasks=1)
    assert client.put(PLATFORM + "price", json=price, headers=ADMIN).is_success
    ids = [propose(client), propose(client)]
    assert not orchestration.process()
    with ThreadPoolExecutor(2) as pool:
        results = list(pool.map(lambda task: client.post(PLATFORM + "approve/" + task,
                                                        headers=OWNER).status_code, ids))
    assert sorted(results) == [200, 429]
    state = client.get(PLATFORM + "me", headers=OWNER)
    assert "private" not in state.text and "binding" not in state.text
    sub = state.json()["subscriptions"][0]
    assert sub["queued"] == sub["used"] == sub["pending"] == 1
    assert sub["pool"] == "gpu" and sub["max_tokens"] == 123
    calls = []

    def invalid(url, **options):
        calls.append(options["json"])
        return api.httpx.Response(200, request=api.httpx.Request("POST", url),
                                  json={"choices": [{"message": {"content": " "}}]})

    monkeypatch.setattr(api.httpx, "post", invalid)
    with ThreadPoolExecutor(2) as pool:
        list(pool.map(lambda _: orchestration.process(), range(2)))
    assert len(calls) == 1 and calls[0]["max_tokens"] == 123
    state = client.get(PLATFORM + "me", headers=OWNER).json()
    task = next(t for t in state["tasks"] if t["state"] == "failed")
    assert task["approved_by"] == "user" and task["finished"] and not task["result"]
    assert task["failure"] == "invalid_response" and state["subscriptions"][0]["errors"] == 1


def test_bound_approval_and_queue_cancellation(client, monkeypatch):
    activate_product(client)
    monkeypatch.setenv("AGENT_EXECUTION", "queue")
    monkeypatch.setenv("AGENT_ROUTES", ROUTES)
    monkeypatch.setattr(api.httpx, "post", lambda *a, **k: pytest.fail("unexpected dispatch"))
    first, second = propose(client), propose(client)
    assert client.post(PLATFORM + "approve/" + first, headers=OWNER).is_success
    monkeypatch.setenv("AGENT_ROUTES", ROUTES.replace("vllm", "other"))
    assert client.post(PLATFORM + "approve/" + second, headers=OWNER).status_code == 409
    assert orchestration.process()
    state = client.get(PLATFORM + "me", headers=OWNER).json()
    assert not any(t["approvable"] for t in state["tasks"])
    assert any(t["failure"] == "route_changed" for t in state["tasks"])
    for action in ("reject", "cancel"):
        task = propose(client)
        assert client.post(PLATFORM + "approve/" + task, headers=OWNER).is_success
        if action == "reject":
            assert client.post(PLATFORM + "reject/" + task, headers=MEMBER).status_code == 403
            assert client.post(PLATFORM + "reject/" + task, headers=OWNER).is_success
        else:
            assert client.post(PLATFORM + "cancel", headers=OWNER,
                               json={"product": "office", "tier": "core"}).is_success
        assert not orchestration.process()


def test_shared_capacity_history_and_no_retry(client, monkeypatch):
    tenant = activate_product(client)
    monkeypatch.setenv("AGENT_EXECUTION", "queue")
    monkeypatch.setenv("AGENT_ROUTES", ROUTES)
    with connect() as db:
        db.execute("""INSERT INTO agent_tasks(tenant,product,actor,prompt,state,created)
            SELECT %s,'office','user','legacy','pending',now()-n*interval '1 day'
            FROM generate_series(1,20) AS series(n)""", (tenant,))
        db.execute("""INSERT INTO agent_tasks(tenant,product,actor,prompt,state,pool,started)
            VALUES(%s,'office','user','previous','running','gpu',now())""", (tenant,))
    task = propose(client)
    assert client.post(PLATFORM + "approve/" + task, headers=OWNER).is_success
    assert not orchestration.process()
    with connect() as db:
        db.execute("UPDATE agent_tasks SET started=now()-interval '6 minutes' WHERE state='running'")
    monkeypatch.setattr(api.httpx, "post", lambda *a, **k: (_ for _ in ()).throw(api.httpx.ReadTimeout("timeout")))
    assert orchestration.process()
    assert not orchestration.process()
    page = client.get(PLATFORM + "me", headers=OWNER).json()
    assert len(page["tasks"]) == 20 and page["has_more"]
    assert {t["state"] for t in page["tasks"]} == {"failed", "unknown", "pending"}
    older = client.get(PLATFORM + "me?page=2", headers=OWNER).json()
    assert len(older["tasks"]) == 2 and not older["has_more"]
    assert not any(t["approvable"] for t in older["tasks"])
    assert client.get(PLATFORM + "me?page=0", headers=OWNER).status_code == 422

def test_multi_product_request_is_atomic_and_tenant_scoped(client):
    endpoint = PLATFORM + "bundle"
    office = {"product": "office", "tier": "core"}
    finance = {"product": "finance", "tier": "pro"}
    bundle = {"plans": [office, finance]}
    for actor in (MEMBER, ADMIN, headers("Abilling")):
        assert client.post(endpoint, json=bundle, headers=actor).status_code == 403
    for invalid in ([], [office, dict(office, tier="pro")], [office] * 8):
        assert client.post(endpoint, headers=OWNER, json={"plans": invalid}).status_code == 422
    invalid = {"plans": [office, dict(finance, product="zzz")]}
    assert client.post(endpoint, headers=OWNER, json=invalid).status_code == 409
    assert client.get(PLATFORM + "me", headers=OWNER).json()["subscriptions"] == []
    assert client.post(endpoint, headers=OWNER, json=bundle).is_success
    assert client.get(PLATFORM + "me", headers=headers("Bowner")).json()["subscriptions"] == []
    state = client.get(PLATFORM + "me", headers=OWNER).json()
    assert len(state["subscriptions"]) == 2
    assert all(s["state"] == "requested" for s in state["subscriptions"])
    for item in bundle["plans"]:
        assert client.post(PLATFORM + "activate", headers=ADMIN,
                           json=dict(item, tenant=state["tenant"])).is_success
    assert client.post(PLATFORM + "cancel", headers=OWNER, json=finance).is_success
    subs = client.get(PLATFORM + "me", headers=OWNER).json()["subscriptions"]
    assert {s["product"]: s["state"] for s in subs} == {"office": "active", "finance": "cancelled"}


def test_per_product_catalog_and_price_isolation(client):
    def catalog():
        return {(p["product"], p["tier"]): p for p in client.get(PLATFORM + "plans").json()}

    before = catalog()
    assert len(before) == 14 and all(p["monthly_cents"] is None for p in before.values())
    key = ("finance", "core")
    update = dict(before[key], monthly_cents=0, monthly_tasks=15)
    assert client.put(PLATFORM + "price", json=update, headers=MEMBER).status_code == 403
    for cents in (0, 1599, None):
        update["monthly_cents"] = cents
        assert client.put(PLATFORM + "price", json=update, headers=ADMIN).is_success
        assert catalog() == {**before, key: update}
    for invalid in (-1, 0.1, 100000001):
        assert client.put(PLATFORM + "price", json=dict(update, monthly_cents=invalid),
                          headers=ADMIN).status_code == 422
