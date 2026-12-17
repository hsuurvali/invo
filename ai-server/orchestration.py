"""Durable, single-dispatch, owner-approved text inference."""
import os
import time

import httpx
import psycopg
from fastapi import HTTPException

from db import audit, connect
from model_router import capacity, generate, route

# Reserve quota on approval, including queued jobs. Use started for pre-upgrade rows.
USAGE = """SELECT s.product,s.tier,s.state,s.requested_tier,p.monthly_tasks,p.monthly_cents,
    count(*) FILTER (WHERE coalesce(t.approved_at,t.started) >= date_trunc('month',now(),'UTC')) AS used,
    coalesce(sum(t.tokens) FILTER (WHERE coalesce(t.approved_at,t.started) >= date_trunc('month',now(),'UTC')),0) AS tokens,
    count(*) FILTER (WHERE t.state='pending') AS pending,
    count(*) FILTER (WHERE t.state='queued') AS queued,
    count(*) FILTER (WHERE t.state='running') AS running,
    count(*) FILTER (WHERE t.state IN ('failed','unknown')
        AND coalesce(t.approved_at,t.started) >= date_trunc('month',now(),'UTC')) AS errors
    FROM subscriptions s JOIN packages p USING(product,tier)
    LEFT JOIN agent_tasks t ON t.tenant=s.tenant AND t.product=s.product
      AND (t.state IN ('pending','queued','running')
        OR coalesce(t.approved_at,t.started) >= date_trunc('month',now(),'UTC'))
    WHERE s.tenant=%s GROUP BY s.tenant,s.product,p.product,p.tier ORDER BY s.product"""


def reserve_slot(db, pool):
    # The short lock protects the count and transition, never a network request.
    db.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", ("agent:" + pool,))
    busy = db.execute(
        "SELECT count(*) n FROM agent_tasks WHERE state='running' AND pool=%s", (pool,)
    ).fetchone()["n"]
    return busy < capacity(pool)


def approve_task(user, task):
    tenant = user["tenant"]
    queued = os.getenv("AGENT_EXECUTION") == "queue"
    with connect() as db:
        subscription = db.execute("""SELECT s.product FROM subscriptions s
            JOIN agent_tasks t USING(tenant,product) WHERE s.tenant=%s AND t.id=%s
            AND s.state='active' FOR UPDATE OF s""", (tenant, task)).fetchone()
        row = db.execute("""SELECT * FROM agent_tasks WHERE tenant=%s AND id=%s
            AND state='pending' FOR UPDATE""", (tenant, task)).fetchone()
        if not subscription or not row:
            raise HTTPException(409)
        product = row["product"]
        target = route(product)
        if not target or target.binding(product, row["prompt"]) != row["binding"]:
            raise HTTPException(409)
        usage = next(x for x in db.execute(USAGE, (tenant,)) if x["product"] == product)
        if usage["used"] >= usage["monthly_tasks"]:
            raise HTTPException(429)
        if not queued and not reserve_slot(db, target.pool):
            raise HTTPException(429)
        db.execute("""UPDATE agent_tasks SET approved_by=%s,approved_at=now(),
            state=%s,started=CASE WHEN %s THEN NULL ELSE now() END WHERE id=%s""",
            (user["actor"], "queued" if queued else "running", queued, task))
        audit(db, user, str(task), "approved for inference")
    if queued:
        return {"id": task, "state": "queued"}
    if not execute(row, target):
        raise HTTPException(502)
    return {"id": task, "state": "returned"}


def execute(row, target):
    text = tokens = failure = None
    try:
        text, tokens = generate(target, row["product"], row["prompt"])
    except httpx.TimeoutException:
        failure = "timeout"
    except httpx.HTTPError:
        failure = "provider_unavailable"
    except (ValueError, KeyError, IndexError, TypeError, AttributeError):
        failure = "invalid_response"
    with connect() as db:
        changed = db.execute("""UPDATE agent_tasks SET result=%s,tokens=%s,state=%s,
            failure=%s,finished=now() WHERE id=%s AND state='running'""",
            (text, tokens, "failed" if failure else "returned", failure, row["id"]))
        return bool(changed.rowcount and not failure)


def process():
    with connect() as db:
        # Never replay a possibly transmitted request after worker loss.
        db.execute("""UPDATE agent_tasks SET state='unknown',finished=now(),failure='interrupted'
            WHERE state='running' AND started < now() - interval '5 minutes'""")
        pools = db.execute("""SELECT pool FROM agent_tasks WHERE state='queued'
            GROUP BY pool ORDER BY min(approved_at),pool""").fetchall()
    for entry in pools:
        with connect() as db:
            row = db.execute("""SELECT t.* FROM agent_tasks t JOIN subscriptions s
                USING(tenant,product) WHERE t.state='queued' AND t.pool=%s AND s.state='active'
                ORDER BY t.approved_at,t.id LIMIT 1 FOR UPDATE OF s,t SKIP LOCKED""",
                (entry["pool"],)).fetchone()
            if not row:
                continue
            target = route(row["product"])
            if not target or target.binding(row["product"], row["prompt"]) != row["binding"]:
                db.execute("""UPDATE agent_tasks SET state='failed',finished=now(),
                    failure='route_changed' WHERE id=%s""", (row["id"],))
                return True
            if not reserve_slot(db, target.pool):
                continue
            db.execute("UPDATE agent_tasks SET state='running',started=now() WHERE id=%s",
                       (row["id"],))
        execute(row, target)
        return True
    return False


if __name__ == "__main__":
    while True:
        try:
            if not process():
                time.sleep(2)
        except psycopg.OperationalError:
            time.sleep(5)
