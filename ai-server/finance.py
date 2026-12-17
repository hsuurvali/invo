"""AI FINANCE AGENT. Machine permissions remain separate from workspace roles."""
from base64 import b64decode
from datetime import UTC, date, datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    StrictBool,
    StrictInt,
)

from db import audit, connect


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


def mount(app, authorize):
    router = APIRouter()

    @router.post("/invoices", status_code=201)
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

    @router.get("/invoices/{number}")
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

    @router.put("/invoices/{number}/receipts")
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

    @router.put("/invoices/{number}/pause")
    def pause(number: str, paused: bool = True, user=Depends(authorize("billing"))):
        with connect() as db:
            locked(db, user, number)
            db.execute(
                "UPDATE invoices SET paused=%s WHERE tenant=%s AND number=%s",
                (paused, user["tenant"], number),
            )
            audit(db, user, number, "paused" if paused else "resumed")
        return {"paused": paused}

    @router.get("/open")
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

    app.include_router(router, prefix="/v1/finance", tags=["AI FINANCE AGENT"])
    app.include_router(router, prefix="/v1", include_in_schema=False)


def recent_invoices(db, tenant):
    return db.execute(
        """SELECT i.number,i.due,i.total,i.paid,i.checked,i.paused,i.scheduled,
           coalesce((SELECT json_agg(json_build_object(
               'stage',stage,'state',state,'updated',updated) ORDER BY stage)
             FROM deliveries d WHERE d.tenant=i.tenant AND d.number=i.number), '[]') deliveries
           FROM invoices i WHERE i.tenant=%s ORDER BY scheduled DESC,number LIMIT 50""",
        (tenant,),
    ).fetchall()
