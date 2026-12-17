"""Tenant-scoped agent drafts. No bank, mail, tax or tool execution privileges."""
from typing import Literal
from uuid import UUID

from fastapi import Depends, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field

from db import audit, connect
from finance import recent_invoices
from model_router import route
from orchestration import approve_task, USAGE


class Change(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    product: str = Field(max_length=32)
    tier: Literal["core", "pro"]


class Bundle(BaseModel):
    model_config = ConfigDict(extra="forbid")
    plans: list[Change] = Field(min_length=1, max_length=7)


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


def mount(app, authorize):
    admin = Depends(authorize("admin"))
    owner = Depends(authorize("owner"))
    staff = Depends(authorize("owner", "member"))

    @app.get("/v1/platform/plans")
    def plans():
        with connect() as db:
            return db.execute("SELECT * FROM packages ORDER BY product,tier").fetchall()

    @app.get("/v1/platform/me")
    def me(page: int = Query(1, ge=1, le=1000000), user=Depends(authorize("admin", "owner", "member"))):
        with connect() as db:
            if user["scope"] == "admin":
                return {**user, "requests": db.execute(
                    """SELECT tenant,name,product,coalesce(requested_tier,tier) AS tier FROM subscriptions s
                    JOIN tenants t ON t.id=s.tenant WHERE state='requested' OR requested_tier IS NOT NULL"""
                ).fetchall()}
            tenant = (user["tenant"],)
            subscriptions = db.execute(USAGE, tenant).fetchall()
            for item in subscriptions:
                config = route(item["product"])
                item["deployment"] = config.model if config else None
                item["pool"] = config.pool if config else None
                item["max_tokens"] = config.max_tokens if config else None
            tasks = db.execute(
                """SELECT id,product,actor,prompt,state,model,result,created,tokens,destination,
                    approved_by,approved_at,started,finished,failure,binding
                FROM agent_tasks WHERE tenant=%s
                ORDER BY created DESC,id DESC LIMIT 21 OFFSET %s""", (*tenant, (page-1)*20)
            ).fetchall()
            for task in tasks:
                binding = task.pop("binding")
                config = route(task["product"])
                task["approvable"] = bool(task["state"] == "pending" and config
                    and binding == config.binding(task["product"], task["prompt"]))
            invoices = []
            if user["scope"] == "owner" and any(s["product"] == "finance" and s["state"] == "active" for s in subscriptions):
                invoices = recent_invoices(db, user["tenant"])
            learning = None
            if any(s["product"] == "kids" and s["state"] == "active" for s in subscriptions):
                learning = db.execute(
                    "SELECT band,enabled FROM learning_policy WHERE tenant=%s", tenant
                ).fetchone() or {"band": "6-9", "enabled": False}
            return {**user, "subscriptions": subscriptions, "tasks": tasks[:20], "has_more": len(tasks)>20,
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

    def request_plans(plans, user):
        if len({item.product for item in plans}) != len(plans):
            raise HTTPException(422)
        # One transaction and a stable lock order across overlapping requests.
        with connect() as db:
            for body in sorted(plans, key=lambda item: item.product):
                require(db.execute(
                    """INSERT INTO subscriptions(tenant,product,tier,state) SELECT %s,product,tier,'requested'
                    FROM packages WHERE product=%s AND tier=%s
                    ON CONFLICT (tenant,product) DO UPDATE SET
                      tier=CASE WHEN subscriptions.state='active' THEN subscriptions.tier ELSE excluded.tier END,
                      requested_tier=CASE WHEN subscriptions.state='active' THEN excluded.tier END,
                      state=CASE WHEN subscriptions.state='active' THEN 'active' ELSE 'requested' END
                    WHERE subscriptions.state <> 'active' OR subscriptions.tier<>excluded.tier""",
                    (user["tenant"], body.product, body.tier),
                ).rowcount)
                audit(db, user, body.product, "request:" + body.tier)

    @app.post("/v1/platform/request")
    def request(body: Change, user=owner):
        request_plans([body], user)

    @app.post("/v1/platform/bundle")
    def bundle(body: Bundle, user=owner):
        request_plans(body.plans, user)

    @app.post("/v1/platform/activate")
    def activate(body: Activation, user=admin):
        with connect() as db:
            require(db.execute(
                """UPDATE subscriptions SET state='active',tier=coalesce(requested_tier,tier),
                requested_tier=NULL WHERE tenant=%s AND product=%s
                AND coalesce(requested_tier,tier)=%s AND (state='requested' OR requested_tier IS NOT NULL)""", (body.tenant, body.product, body.tier),
            ).rowcount)
            audit(db, user, body.product, f"manual access:{body.tenant}:{body.tier}")

    @app.post("/v1/platform/decline")
    def decline(body: Activation, user=admin):
        with connect() as db:
            require(db.execute("""UPDATE subscriptions SET requested_tier=NULL,
                state=CASE WHEN state='requested' THEN 'cancelled' ELSE state END
                WHERE tenant=%s AND product=%s AND coalesce(requested_tier,tier)=%s
                AND (state='requested' OR requested_tier IS NOT NULL)""",
                (body.tenant, body.product, body.tier)).rowcount)
            audit(db, user, body.product, f"declined:{body.tenant}:{body.tier}")

    @app.post("/v1/platform/cancel")
    def cancel(body: Change, user=owner):
        with connect() as db:
            key = (user["tenant"], body.product)
            require(db.execute(
                """UPDATE subscriptions SET state='cancelled',requested_tier=NULL WHERE tenant=%s
                AND product=%s AND tier=%s AND state<>'cancelled'""", (*key, body.tier),
            ).rowcount)
            db.execute("""UPDATE agent_tasks SET state='rejected',finished=now()
                WHERE tenant=%s AND product=%s AND state IN ('pending','queued')""", key)
            if body.product == "kids":
                db.execute("DELETE FROM learning_policy WHERE tenant=%s", (user["tenant"],))
            audit(db, user, body.product, "cancel:" + body.tier)

    @app.post("/v1/platform/draft")
    def draft(body: Draft, user=staff):
        target = route(body.product)
        if not target or not body.prompt.strip() or "\x00" in body.prompt:
            raise HTTPException(422)
        with connect() as db:
            require(db.execute("""SELECT 1 FROM subscriptions WHERE tenant=%s
                AND product=%s AND state='active' FOR UPDATE""",
                (user["tenant"], body.product)).fetchone())
            task = db.execute("""INSERT INTO agent_tasks(tenant,actor,product,prompt,state,
                model,destination,pool,binding)
                VALUES (%s,%s,%s,%s,'pending',%s,%s,%s,%s) RETURNING id""",
                (user["tenant"], user["actor"], body.product, body.prompt,
                 target.model, target.destination, target.pool,
                 target.binding(body.product, body.prompt))).fetchone()
            audit(db, user, str(task["id"]), "proposed")
            return task

    @app.post("/v1/platform/reject/{task}")
    def reject(task: UUID, user=owner):
        with connect() as db:
            require(db.execute("""UPDATE agent_tasks SET state='rejected',finished=now()
                WHERE tenant=%s AND id=%s AND state IN ('pending','queued')""",
                (user["tenant"], task)).rowcount)
            audit(db, user, str(task), "rejected")

    @app.post("/v1/platform/approve/{task}")
    def approve(task: UUID, user=owner):
        return approve_task(user, task)
