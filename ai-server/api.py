import os
import time
import secrets
from base64 import b64decode
from datetime import UTC, date, datetime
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
from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    StrictBool,
    StrictInt,
)
from redis import Redis

import lab
from agent_api import mount
from db import audit, connect, digest

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
bearer = HTTPBearer()
cache = Redis.from_url(os.getenv("REDIS_URL", "redis://redis:6379"), socket_timeout=2)
requests = Counter("invo_requests", "HTTP responses", ["status"])
latency = Histogram("invo_seconds", "HTTP seconds")
pending = Gauge("invo_queue", "Delivery jobs", ["state"])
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


class Invoice(BaseModel):
    model_config = ConfigDict(extra="forbid")
    number: str = Field(pattern=r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,62}$")
    recipient: EmailStr
    total_cents: StrictInt = Field(gt=0, le=10**12)
    due: date
    send_at: AwareDatetime
    pdf_base64: str = Field(max_length=4000000)
    approved: StrictBool


class Snapshot(BaseModel):
    model_config = ConfigDict(extra="forbid")
    received_cents: StrictInt = Field(ge=0, le=10**12)
    as_of: AwareDatetime


def locked(db, user, number):
    row = db.execute(
        "SELECT total,paid,checked,due,scheduled,paused FROM invoices WHERE tenant=%s AND number=%s FOR UPDATE",
        (user["tenant"], number),
    ).fetchone()
    if not row:
        raise HTTPException(404)
    return row


@app.post("/v1/invoices", status_code=201)
def create(body: Invoice, user=Depends(authorize("billing"))):
    from zoneinfo import ZoneInfo

    if (
        not body.approved
        or body.send_at.astimezone(ZoneInfo("Europe/Tallinn")).date() > body.due
    ):
        raise HTTPException(422)
    try:
        pdf = b64decode(body.pdf_base64, validate=True)
    except ValueError:
        raise HTTPException(422)
    if not pdf.startswith(b"%PDF-") or not pdf.rstrip().endswith(b"%%EOF"):
        raise HTTPException(422)
    with connect() as db:
        result = db.execute(
            """INSERT INTO invoices(tenant,number,recipient,total,due,scheduled,pdf)
            VALUES(%s,%s,%s,%s,%s,%s,%s) ON CONFLICT DO NOTHING""",
            (
                user["tenant"],
                body.number,
                body.recipient,
                body.total_cents,
                body.due,
                body.send_at,
                pdf,
            ),
        )
        if not result.rowcount:
            raise HTTPException(409)
        audit(db, user, body.number, "approved")
    return {"number": body.number}


@app.get("/v1/invoices/{number}")
def status(number: str, user=Depends(authorize("read", "billing"))):
    with connect() as db:
        row = locked(db, user, number)
        row["balance_cents"] = row["total"] - row["paid"]
        row["deliveries"] = db.execute(
            "SELECT stage,state,updated FROM deliveries WHERE tenant=%s AND number=%s ORDER BY stage",
            (user["tenant"], number),
        ).fetchall()
        audit(db, user, number, "view")
        return row


@app.put("/v1/invoices/{number}/receipts")
def reconcile(number: str, body: Snapshot, user=Depends(authorize("receipts"))):
    with connect() as db:
        row = locked(db, user, number)
        paid = body.received_cents
        if body.as_of > datetime.now(UTC) or paid > row["total"]:
            raise HTTPException(422)
        if row["checked"] and (
            body.as_of < row["checked"]
            or paid < row["paid"]
            or (body.as_of == row["checked"] and paid != row["paid"])
        ):
            raise HTTPException(409)
        db.execute(
            "UPDATE invoices SET checked=%s,paid=%s WHERE tenant=%s AND number=%s",
            (body.as_of, paid, user["tenant"], number),
        )
        if paid != row["paid"]:
            audit(db, user, number, "payment")
        return {"balance_cents": row["total"] - paid}


@app.put("/v1/invoices/{number}/pause")
def pause(number: str, paused: bool = True, user=Depends(authorize("billing"))):
    with connect() as db:
        locked(db, user, number)
        db.execute(
            "UPDATE invoices SET paused=%s WHERE tenant=%s AND number=%s",
            (paused, user["tenant"], number),
        )
        audit(db, user, number, "paused" if paused else "resumed")
    return {"paused": paused}


@app.get("/v1/open")
def outstanding(after: str = "", user=Depends(authorize("receipts"))):
    with connect() as db:
        return [
            r["number"]
            for r in db.execute(
                """SELECT number FROM invoices WHERE tenant=%s AND number>%s AND paid<total
            AND NOT paused ORDER BY number LIMIT 100""",
                (user["tenant"], after),
            )
        ]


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
