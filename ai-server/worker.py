"""One durable reservation per invoice and stage. Never replay ambiguous SMTP accepts."""

import logging
import os
import smtplib
import ssl
import time
from datetime import UTC, datetime, timedelta
from email.message import EmailMessage
from zoneinfo import ZoneInfo

import httpx

from db import audit, connect, secret

LOCAL = ZoneInfo("Europe/Tallinn")
FRESH = timedelta(minutes=15)


def money(cents):
    return f"{cents // 100},{cents % 100:02d} €"


def wording(stage, partial):
    options = {
        "gentle": "Palume tasuda arve jäägi",
        "direct": "Palun tasuge veel tasumata summa",
    }
    default = "gentle" if stage == 1 else "direct"
    if not os.getenv("MODEL_URL"):
        return options[default]
    try:
        # A fixed classification task. No invoice, date, recipient or amount leaves the service.
        prompt = f"Return one word, gentle or direct, for reminder {1 if stage == 1 else 2}, partial payment: {partial}."
        result = httpx.post(
            os.environ["MODEL_URL"] + "/chat/completions",
            json={
                "model": os.environ["MODEL_NAME"],
                "max_tokens": 5,
                "temperature": 0,
                "messages": [{"role": "user", "content": prompt}],
            },
            timeout=3,
            trust_env=False,
        )
        result.raise_for_status()
        tag = result.json()["choices"][0]["message"]["content"].strip().lower()
        return options.get(tag, options[default])
    except (
        httpx.HTTPError,
        KeyError,
        AttributeError,
        ValueError,
        TypeError,
        IndexError,
    ):
        return options[default]


def compose(row, stage, message_id):
    msg = EmailMessage()
    msg["From"] = os.environ["MAIL_FROM"]
    msg["To"] = row["recipient"]
    msg["Message-ID"] = f"<{message_id}@{os.environ['MAIL_FROM'].split('@')[-1]}>"
    number = row["number"]
    due = row["due"].strftime("%d.%m.%Y")
    if stage == 0:
        msg["Subject"] = f"{row['name']} · Arve {number}"
        body = f"Kirjale on lisatud arve {number} summas {money(row['total'])}. Maksetähtaeg on {due}."
    else:
        msg["Subject"] = f"{row['name']} · Arve {number} maksemeeldetuletus"
        thanks = "Aitäh osalise makse eest! " if row["paid"] else ""
        phrase = wording(stage, row["paid"] > 0)
        body = (
            f"{thanks}Arve {number} maksetähtaeg oli {due}. "
            f"{phrase} {money(row['total'] - row['paid'])}. Kui olete juba tasunud, võite seda teadet eirata."
        )
    msg.set_content(f"Tere!\n\n{body}\n\nHeade soovidega\n{row['name']}")
    if stage == 0:
        msg.add_attachment(
            row["pdf"], maintype="application", subtype="pdf", filename=f"{number}.pdf"
        )
    return msg


def smtp(msg):
    if os.getenv("MAIL_MODE") != "live":
        raise RuntimeError("Sending disabled")
    with smtplib.SMTP_SSL(
        os.environ["SMTP_HOST"], 465, timeout=15, context=ssl.create_default_context()
    ) as client:
        client.login(os.environ["SMTP_USER"], secret("smtp_password"))
        client.send_message(msg)


# A missed window advances to the latest relevant step. Never send a backlog in bulk.
CANDIDATE = """
WITH clock AS (SELECT %s::timestamptz AS ts)
SELECT i.tenant,i.number, next.stage
FROM invoices i CROSS JOIN clock
CROSS JOIN LATERAL (
    SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM deliveries d WHERE
        (d.tenant,d.number)=(i.tenant,i.number) AND d.stage=0 AND d.state='accepted') THEN 0
        WHEN (clock.ts AT TIME ZONE 'Europe/Tallinn')::date-i.due>=7 THEN 7 ELSE 1 END AS stage
) AS next
WHERE NOT i.paused AND i.scheduled<=clock.ts AND i.paid<i.total
AND (next.stage=0 OR (
    i.due < (clock.ts AT TIME ZONE 'Europe/Tallinn')::date AND
    i.checked BETWEEN clock.ts-interval '15 minutes' AND clock.ts))
AND NOT EXISTS (SELECT 1 FROM deliveries d WHERE (d.tenant,d.number)=(i.tenant,i.number)
    AND (d.state IN ('claimed','review') OR (d.state='accepted' AND
    (d.stage>=next.stage OR d.updated > clock.ts-interval '24 hours'))))
ORDER BY i.scheduled LIMIT 1 FOR UPDATE OF i SKIP LOCKED
"""


def process(deliver=smtp, now=None):
    instant = now or datetime.now(UTC)
    with connect() as db:
        item = db.execute(CANDIDATE, (instant,)).fetchone()
        if not item:
            return False
        key = (item["tenant"], item["number"], item["stage"])
        claim = db.execute(
            """INSERT INTO deliveries(tenant,number,stage,state) VALUES (%s,%s,%s,'claimed')
           ON CONFLICT(tenant,number,stage) DO UPDATE SET state='claimed',message_id=gen_random_uuid(),updated=now()
           WHERE deliveries.state='cancelled' RETURNING message_id""",
            key,
        ).fetchone()
        if not claim:
            return False
    # The committed claim survives a crash. Lock again to include a concurrent payment.
    with connect() as db:
        row = db.execute(
            """SELECT i.*,t.name FROM invoices i JOIN tenants t ON t.id=i.tenant
                  WHERE tenant=%s AND number=%s FOR UPDATE OF i""",
            key[:2],
        ).fetchone()
        check_at = now or datetime.now(UTC)
        allowed = not row["paused"] and row["paid"] < row["total"]
        if item["stage"]:
            allowed = (
                allowed
                and row["checked"]
                and timedelta(0) <= check_at - row["checked"] <= FRESH
            )
        state = "cancelled"
        if allowed:
            try:
                msg = compose(row, item["stage"], claim["message_id"])
                if (
                    not item["stage"]
                    or (now or datetime.now(UTC)) - row["checked"] <= FRESH
                ):
                    deliver(msg)
                    state = "accepted"
            except Exception as exc:
                logging.error("Delivery needs review: %s", type(exc).__name__)
                state = "review"
        db.execute(
            """UPDATE deliveries SET state=%s,updated=%s
               WHERE tenant=%s AND number=%s AND stage=%s""",
            (state, now or datetime.now(UTC), *key),
        )
        audit(
            db,
            {"tenant": item["tenant"], "actor": "worker"},
            item["number"],
            f"{item['stage']}:{state}",
        )
    return True


if __name__ == "__main__":
    if os.getenv("MAIL_MODE") != "live":
        raise SystemExit("Delivery is disabled. See README.")
    for name in ("MAIL_FROM", "SMTP_HOST", "SMTP_USER"):
        if not os.getenv(name):
            raise SystemExit(f"Missing {name}")
    if not secret("smtp_password"):
        raise SystemExit("No password")
    while True:
        if not process():
            time.sleep(20)
