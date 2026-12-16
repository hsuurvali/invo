"""Poll an authenticated accounting adapter. Only complete, source-timestamped balances count."""

import logging
import os
import time
from urllib.parse import quote

import httpx

from db import secret

logger = logging.getLogger(__name__)


def refresh(api, source):
    after = ""
    while True:
        response = api.get("/v1/open", params={"after": after})
        response.raise_for_status()
        numbers = response.json()
        for number in numbers:
            try:
                reply = source.get("invoices/" + quote(number, safe="") + "/receipts")
                reply.raise_for_status()
                result = reply.json()
                if (
                    result["number"] != number
                    or result["currency"] != "EUR"
                    or result["complete"] is not True
                ):
                    raise ValueError("unconfirmed balance")
                api.put(
                    f"/v1/invoices/{number}/receipts",
                    json={
                        "received_cents": result["received_cents"],
                        "as_of": result["as_of"],
                    },
                ).raise_for_status()
            except (KeyError, ValueError, TypeError, httpx.HTTPError):
                logger.warning("Balance unavailable or rejected")
        if len(numbers) < 100:
            return
        after = numbers[-1]


if __name__ == "__main__":
    base = os.environ["ACCOUNTING_URL"]
    if httpx.URL(base).scheme != "https":
        raise SystemExit("Accounting adapter requires HTTPS")
    with (
        httpx.Client(
            base_url="http://api:8000",
            trust_env=False,
            headers={"Authorization": "Bearer " + secret("receipts_key")},
        ) as api,
        httpx.Client(
            base_url=base,
            trust_env=False,
            headers={"Authorization": "Bearer " + secret("accounting_key")},
        ) as source,
    ):
        while True:
            try:
                refresh(api, source)
            except httpx.HTTPError:
                logger.warning("Invoice list unavailable")
            time.sleep(300)
