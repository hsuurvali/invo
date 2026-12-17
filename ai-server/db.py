import hashlib
import os
import secrets
from pathlib import Path

import psycopg
from psycopg.rows import dict_row


def secret(name):
    return (Path(os.getenv("SECRET_DIR", "/run/secrets")) / name).read_text().strip()


def connect():
    if os.getenv("DATABASE_URL"):
        return psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row)
    return psycopg.connect(
        host="db",
        dbname="invo",
        user="invo",
        password=secret("db_password"),
        row_factory=dict_row,
    )


def digest(key):
    return hashlib.sha256(key.encode()).hexdigest()


def audit(db, user, number, action):
    db.execute(
        "INSERT INTO audit(tenant,actor,number,action) VALUES (%s,%s,%s,%s)",
        (user["tenant"], user["actor"], number, action),
    )


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("operation", choices=["init", "issue", "revoke"])
    parser.add_argument("--company")
    parser.add_argument("--actor")
    parser.add_argument("--scope", choices=["billing", "receipts", "read", "lab", "member", "owner", "admin"])
    args = parser.parse_args()
    with connect() as db:
        if args.operation == "init":
            db.execute(Path(__file__).with_name("schema.sql").read_text())
        else:
            if not all([args.company, args.actor, args.scope]) or any(
                c in args.company for c in "\r\n"
            ):
                parser.error("Provide company, actor and scope")
            params = (args.company, args.actor, args.scope)
            if args.operation == "issue":
                key = secrets.token_urlsafe(36)
                db.execute(
                    "INSERT INTO tenants(name) VALUES(%s) ON CONFLICT DO NOTHING",
                    (args.company,),
                )
                db.execute(
                    "INSERT INTO credentials(tenant,actor,scope,digest) SELECT id,%s,%s,%s FROM tenants WHERE name=%s",
                    (args.actor, args.scope, digest(key), args.company),
                )
                db.commit()
                print(key)
            else:
                print(
                    db.execute(
                        "UPDATE credentials SET enabled=false WHERE tenant=(SELECT id FROM tenants WHERE name=%s) AND actor=%s AND scope=%s",
                        params,
                    ).rowcount
                )
