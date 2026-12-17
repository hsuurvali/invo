import os
import time
import secrets
from uuid import UUID

import httpx
from fastapi import Depends, FastAPI, HTTPException, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from prometheus_client import (
    CONTENT_TYPE_LATEST,
    Counter,
    Gauge,
    Histogram,
    generate_latest,
)
from redis import Redis

import finance
import lab
from agent_api import mount
from db import connect, digest

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
bearer = HTTPBearer()
cache = Redis.from_url(os.getenv("REDIS_URL", "redis://redis:6379"), socket_timeout=2)
requests = Counter("invo_requests", "HTTP responses", ["status"])
latency = Histogram("invo_seconds", "HTTP seconds")
pending = Gauge("invo_queue", "Delivery jobs", ["state"])
activity = Gauge("ai_agent_tasks", "Current text inference tasks", ["product", "state"])
active = Gauge("invo_active", "Distinct authenticated actors in five minutes")


@app.middleware("http")
async def observe(request, call_next):
    with latency.time():
        try:
            response = await call_next(request)
        except Exception:
            requests.labels("500").inc()
            raise
    requests.labels(str(response.status_code)).inc()
    return response


@app.exception_handler(RequestValidationError)
async def invalid(request, error):
    return JSONResponse(status_code=422, content={"detail": "Invalid request"})


def authorize(*scopes):
    def identify(auth: HTTPAuthorizationCredentials = Depends(bearer)):
        key = digest(auth.credentials)
        if auth.credentials.startswith("session."):
            stored = cache.get("session:" + key)
            if not stored:
                raise HTTPException(401)
            key = stored.decode()
        with connect() as db:
            user = db.execute(
                "SELECT actor,tenant,scope FROM credentials WHERE digest=%s AND enabled",
                (key,),
            ).fetchone()
        if not user:
            raise HTTPException(401)
        if user["scope"] not in scopes:
            raise HTTPException(403)
        now = int(time.time())
        bucket = f"quota:{key}:{now // 60}"
        n = cache.pipeline().incr(bucket).expire(bucket, 120).execute()[0]
        if n > int(os.getenv("RPM", "120")):
            raise HTTPException(429)
        actor = digest(str(user["tenant"]) + ":" + user["actor"])
        cache.pipeline().zadd("active", {actor: now}).zremrangebyscore(
            "active", 0, now - 300
        ).execute()
        return user

    return identify


@app.post("/v1/platform/login")
def login(auth: HTTPAuthorizationCredentials = Depends(bearer),
          user=Depends(authorize("admin", "owner", "member"))):
    if auth.credentials.startswith("session."):
        raise HTTPException(401)
    token = "session." + secrets.token_urlsafe(36)
    cache.setex("session:" + digest(token), 3600, digest(auth.credentials))
    return {"token": token}


@app.post("/v1/platform/logout")
def logout(auth: HTTPAuthorizationCredentials = Depends(bearer)):
    cache.delete("session:" + digest(auth.credentials))


mount(app, authorize)
finance.mount(app, authorize)


@app.post("/lab/{scenario}")
def benchmark(scenario: str, user=Depends(authorize("lab"))):
    if not os.getenv("MODEL_URL") or scenario not in lab.PROMPTS:
        raise HTTPException(404)
    if scenario == "agent":
        with connect() as db:
            return db.execute(
                "INSERT INTO jobs(tenant) VALUES(%s) RETURNING id", (user["tenant"],)
            ).fetchone()
    try:
        return {"text": lab.generate(lab.PROMPTS[scenario])}
    except (httpx.HTTPError, ValueError, IndexError, KeyError, TypeError):
        raise HTTPException(503)


@app.get("/lab/jobs/{job}")
def progress(job: UUID, user=Depends(authorize("lab"))):
    with connect() as db:
        row = db.execute(
            "SELECT state FROM jobs WHERE id=%s AND tenant=%s", (job, user["tenant"])
        ).fetchone()
        if not row:
            raise HTTPException(404)
        return row


@app.get("/health")
def health():
    with connect() as db:
        db.execute("SELECT 1 FROM tenants LIMIT 1")
    return {"ok": cache.ping()}


@app.get("/metrics")
def metrics():
    active.set(cache.zcount("active", int(time.time()) - 300, "+inf"))
    with connect() as db:
        for row in db.execute("""SELECT p.product,v.state,count(t.id) n FROM
                (SELECT DISTINCT product FROM packages) p
                CROSS JOIN (VALUES ('pending'),('queued'),('running'),('unknown'),('failed')) v(state)
                LEFT JOIN agent_tasks t ON t.product=p.product AND t.state=v.state
                GROUP BY p.product,v.state"""):
            activity.labels(row["product"], row["state"]).set(row["n"])
        pending.labels("agents").set(
            db.execute(
                "SELECT count(*) AS n FROM jobs WHERE state='queued'"
            ).fetchone()["n"]
        )
        for state in ("review", "claimed"):
            pending.labels(state).set(
                db.execute(
                    "SELECT count(*) AS n FROM deliveries WHERE state=%s", (state,)
                ).fetchone()["n"]
            )
    return Response(generate_latest(), headers={"Content-Type": CONTENT_TYPE_LATEST})
