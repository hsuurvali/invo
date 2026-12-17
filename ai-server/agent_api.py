"""Tenant-scoped agent drafts. No bank, mail, tax or tool execution privileges."""
import json
import os
from typing import Literal
from uuid import UUID

import httpx
from fastapi import Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from db import audit, connect

# CPU/GPU allocation is chosen at the model gateway by selecting a deployment.
PROFILES = {
    "office": ("Write an office document or draft a reply.", 900),
    "finance": ("Draft a finance note. Never claim to submit, pay or verify accounts.", 700),
    "marketing": ("Draft marketing copy for human review.", 1200),
    "sales": ("Draft an order summary or customer response.", 800),
    "advanced": ("Help with research, reasoning and programming.", 3000),
    "enterprise": ("Prepare a proposed business workflow for review.", 2000),
}


def route(product):
    # Kids stays closed until a dedicated parental policy and moderation service exist.
    if product not in PROFILES:
        return None
    try:
        config = json.loads(os.getenv("AGENT_ROUTES") or "{}")[product]
        if config["url"].startswith(("https://", "http://")) and config["model"]:
            return config
    except (ValueError, KeyError, TypeError, AttributeError):
        pass
    return None


class Change(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    product: str = Field(max_length=32)
    tier: Literal["core", "pro"]


class Price(Change):
    monthly_cents: int | None = Field(strict=True, ge=0, le=100000000)
    monthly_tasks: int = Field(strict=True, ge=1, le=1000000)


class Activation(Change):
    tenant: UUID


class LearningPolicy(BaseModel):
    band: Literal["6-9", "10-12", "13-17"]
    enabled: bool = Field(strict=True)


class Draft(BaseModel):
    product: str = Field(max_length=32)
    prompt: str = Field(min_length=1, max_length=4000)


def require(row):
    if not row:
        raise HTTPException(409)
    return row


USAGE = """SELECT s.product,s.tier,s.state,p.monthly_tasks,
    count(t.started) AS used,coalesce(sum(t.tokens),0) AS tokens
    FROM subscriptions s JOIN packages p USING(product,tier)
    LEFT JOIN agent_tasks t ON t.tenant=s.tenant AND t.product=s.product
      AND t.started >= date_trunc('month',now(),'UTC')
    WHERE s.tenant=%s GROUP BY s.product,s.tier,s.state,p.monthly_tasks"""


def mount(app, authorize):
    admin = Depends(authorize("admin"))
    owner = Depends(authorize("owner"))
    staff = Depends(authorize("owner", "member"))

    @app.get("/v1/platform/plans")
    def plans():
        with connect() as db:
            return db.execute("SELECT * FROM packages ORDER BY product,tier").fetchall()

    @app.get("/v1/platform/me")
    def me(user=Depends(authorize("admin", "owner", "member"))):
        with connect() as db:
            if user["scope"] == "admin":
                return {**user, "requests": db.execute(
                    """SELECT tenant,name,product,tier FROM subscriptions s
                    JOIN tenants t ON t.id=s.tenant WHERE state='requested'"""
                ).fetchall()}
            tenant = (user["tenant"],)
            subscriptions = db.execute(USAGE, tenant).fetchall()
            for item in subscriptions:
                config = route(item["product"])
                item["deployment"] = config["model"] if config else None
            tasks = db.execute(
                """SELECT id,product,actor,prompt,state,model,result,created,tokens
                FROM agent_tasks WHERE tenant=%s
                ORDER BY (state='pending') DESC, created DESC LIMIT 100""", tenant
            ).fetchall()
            invoices = []
            if user["scope"] == "owner" and any(s["product"] == "finance" and s["state"] == "active" for s in subscriptions):
                invoices = db.execute(
                    """SELECT number,due,total,paid,checked,paused FROM invoices
                    WHERE tenant=%s ORDER BY scheduled DESC LIMIT 50""", tenant
                ).fetchall()
            learning = None
            if any(s["product"] == "kids" and s["state"] == "active" for s in subscriptions):
                learning = db.execute(
                    "SELECT band,enabled FROM learning_policy WHERE tenant=%s", tenant
                ).fetchone() or {"band": "6-9", "enabled": False}
            return {**user, "subscriptions": subscriptions, "tasks": tasks,
                    "invoices": invoices, "learning": learning}

    @app.put("/v1/platform/learning")
    def learning(body: LearningPolicy, user=owner):
        with connect() as db:
            require(db.execute("""SELECT 1 FROM subscriptions WHERE tenant=%s
                AND product='kids' AND state='active' FOR UPDATE""", (user["tenant"],)).fetchone())
            db.execute("""INSERT INTO learning_policy VALUES(%s,%s,%s)
                ON CONFLICT(tenant) DO UPDATE SET band=excluded.band,enabled=excluded.enabled""",
                (user["tenant"], body.band, body.enabled))
            audit(db, user, "kids", "learning enabled" if body.enabled else "learning disabled")

    @app.put("/v1/platform/price")
    def price(body: Price, user=admin):
        with connect() as db:
            require(db.execute(
                """UPDATE packages SET monthly_cents=%s,monthly_tasks=%s
                WHERE product=%s AND tier=%s""",
                (body.monthly_cents, body.monthly_tasks, body.product, body.tier),
            ).rowcount)
            audit(db, user, body.product, "price:" + body.model_dump_json())

    @app.post("/v1/platform/request")
    def request(body: Change, user=owner):
        with connect() as db:
            require(db.execute(
                """INSERT INTO subscriptions SELECT %s,product,tier,'requested'
                FROM packages WHERE product=%s AND tier=%s
                ON CONFLICT (tenant,product) DO UPDATE SET tier=excluded.tier,state='requested'
                WHERE subscriptions.state <> 'active'""",
                (user["tenant"], body.product, body.tier),
            ).rowcount)
            audit(db, user, body.product, "request:" + body.tier)

    @app.post("/v1/platform/activate")
    def activate(body: Activation, user=admin):
        with connect() as db:
            require(db.execute(
                """UPDATE subscriptions SET state='active' WHERE tenant=%s AND product=%s
                AND tier=%s AND state='requested'""", (body.tenant, body.product, body.tier),
            ).rowcount)
            audit(db, user, body.product, f"manual access:{body.tenant}:{body.tier}")

    @app.post("/v1/platform/cancel")
    def cancel(body: Change, user=owner):
        with connect() as db:
            key = (user["tenant"], body.product)
            require(db.execute(
                """UPDATE subscriptions SET state='cancelled' WHERE tenant=%s
                AND product=%s AND tier=%s AND state<>'cancelled'""", (*key, body.tier),
            ).rowcount)
            db.execute("""UPDATE agent_tasks SET state='rejected'
                WHERE tenant=%s AND product=%s AND state='pending'""", key)
            if body.product == "kids":
                db.execute("DELETE FROM learning_policy WHERE tenant=%s", (user["tenant"],))
            audit(db, user, body.product, "cancel:" + body.tier)

    @app.post("/v1/platform/draft")
    def draft(body: Draft, user=staff):
        if not route(body.product) or not body.prompt.strip():
            raise HTTPException(422)
        with connect() as db:
            require(db.execute("""SELECT 1 FROM subscriptions WHERE tenant=%s
                AND product=%s AND state='active' FOR UPDATE""",
                (user["tenant"], body.product)).fetchone())
            task = db.execute("""INSERT INTO agent_tasks(tenant,actor,product,prompt,state)
                VALUES (%s,%s,%s,%s,'pending') RETURNING id""",
                (user["tenant"], user["actor"], body.product, body.prompt)).fetchone()
            audit(db, user, str(task["id"]), "proposed")
            return task

    @app.post("/v1/platform/reject/{task}")
    def reject(task: UUID, user=owner):
        with connect() as db:
            require(db.execute("""UPDATE agent_tasks SET state='rejected'
                WHERE tenant=%s AND id=%s AND state='pending'""",
                (user["tenant"], task)).rowcount)
            audit(db, user, str(task), "rejected")

    @app.post("/v1/platform/approve/{task}")
    def approve(task: UUID, user=owner):
        tenant = user["tenant"]
        with connect() as db:
            # Lock the subscription before counting attempts, including concurrent runs.
            row = require(db.execute("""SELECT t.product,t.prompt FROM agent_tasks t
                JOIN subscriptions s USING(tenant,product) WHERE t.tenant=%s AND t.id=%s
                AND s.state='active' AND t.state='pending' FOR UPDATE OF s,t""",
                (tenant, task)).fetchone())
            product = row["product"]
            config = require(route(product))
            usage = next(x for x in db.execute(USAGE, (tenant,)) if x["product"] == product)
            if usage["used"] >= usage["monthly_tasks"]:
                raise HTTPException(429)
            db.execute("""UPDATE agent_tasks SET state='running',started=now(),model=%s
                WHERE id=%s""", (config["model"], task))
            audit(db, user, str(task), "approved for inference")
        instruction, limit = PROFILES[product]
        headers = {}
        if config.get("key"):
            headers["Authorization"] = "Bearer " + config["key"]
        try:
            response = httpx.post(config["url"], headers=headers, timeout=20, json={
                "model": config["model"], "max_tokens": limit, "messages": [
                    {"role": "system", "content": instruction + " Text only. You cannot take external actions."},
                    {"role": "user", "content": row["prompt"]},
                ]})
            data = response.raise_for_status().json()
            text = data["choices"][0]["message"]["content"]
            if not isinstance(text, str) or not text.strip() or len(text) > 40000 or "\x00" in text:
                raise ValueError()
            tokens = (data.get("usage") or {}).get("total_tokens")
            if type(tokens) is not int or not 0 <= tokens < 2**31:
                tokens = None
        except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError, AttributeError):
            text, tokens = None, None
        with connect() as db:
            db.execute("""UPDATE agent_tasks SET result=%s,tokens=%s,state=%s
                WHERE tenant=%s AND id=%s AND state='running'""",
                (text, tokens, "returned" if text else "failed", tenant, task))
        if not text:
            raise HTTPException(502)
