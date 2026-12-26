"""Web Push subscriptions for the single simulated game."""

import asyncio
import base64
from datetime import datetime, timezone
import functools
import json
import logging
import os
import re

from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat
from fastapi import HTTPException
from py_vapid import Vapid
from pywebpush import WebPushException, webpush
from pydantic import BaseModel, Field

# Approved browser push authorities only, with redirects disabled.
PROVIDER = re.compile(
    r"https://(?:fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com)/[a-zA-Z0-9_./~:=-]+"
)


class Endpoint(BaseModel):
    endpoint: str = Field(min_length=16, max_length=1500)


class Subscription(Endpoint):
    keys: dict[str, str]

    def validate_push(self):
        if not PROVIDER.fullmatch(self.endpoint) or ".." in self.endpoint:
            raise HTTPException(422, "Unsupported browser push service")
        try:

            def decode(key):
                if not re.fullmatch(r"[\w-]{20,90}={0,2}", key, re.ASCII):
                    raise ValueError()
                return base64.urlsafe_b64decode(key + "===")

            if (
                set(self.keys) != {"auth", "p256dh"}
                or len(decode(self.keys["auth"])) != 16
            ):
                raise ValueError()
            ec.EllipticCurvePublicKey.from_encoded_point(
                ec.SECP256R1(), decode(self.keys["p256dh"])
            )
        except (ValueError, KeyError):
            raise HTTPException(422, "Invalid subscription keys") from None


@functools.lru_cache(maxsize=1)
def signer():
    path = os.getenv("VAPID_FILE")
    if not path:
        raise HTTPException(503, "Push unavailable")
    return Vapid.from_file(path)


def public_key():
    key = signer().public_key.public_bytes(
        Encoding.X962, PublicFormat.UncompressedPoint
    )
    return base64.urlsafe_b64encode(key).decode().rstrip("=")


async def subscribe(pool, fan, record):
    record.validate_push()
    signer()
    async with pool.acquire() as db, db.transaction():
        await db.execute("select id from fans where id=$1 for update", fan)
        await db.execute("delete from wicket_alerts where expires<=now()")
        if (
            await db.fetchval(
                "select count(*) from wicket_alerts where fan=$1 and endpoint<>$2",
                fan,
                record.endpoint,
            )
            >= 2
        ):
            raise HTTPException(429, "Two alert devices per fan")
        await db.execute(
            """insert into wicket_alerts values($1,$2,$3,least(now()+interval '36 days',timestamptz '2027-01-31 18:29:59+00'))
        on conflict(endpoint) do update set keys=excluded.keys,fan=excluded.fan,expires=excluded.expires""",
            record.endpoint,
            fan,
            record.keys,
        )


def send(endpoint, keys, payload):
    import requests

    class Direct(requests.Session):
        def post(self, *args, **kwargs):
            return super().post(*args, **kwargs, allow_redirects=False)

    try:
        with Direct() as session:
            result = webpush(
                subscription_info={"endpoint": endpoint, "keys": keys},
                data=payload,
                vapid_private_key=signer(),
                vapid_claims={"sub": os.environ["VAPID_SUBJECT"].rstrip("/")},
                ttl=20,
                timeout=4,
                requests_session=session,
            )
            return result.status_code
    except WebPushException as err:
        return err.response.status_code if err.response is not None else 0
    except requests.RequestException:
        return 0


# Only the process that committed this wicket enqueues it. Never hold the
# simulator transaction open for network delivery. Discard expired alerts.
events = asyncio.Queue(8)


def enqueue(ball):
    if ball["event"] == "W" and os.getenv("VAPID_FILE") and not events.full():
        events.put_nowait(ball)


async def dispatch(pool):
    while True:
        ball = await events.get()
        payload = json.dumps(
            dict(
                seq=ball["seq"],
                team=ball["team"],
                player=ball["player"],
                runs=ball["runs"],
                wickets=ball["wickets"],
            )
        )
        rows = await pool.fetch(
            "select endpoint,keys from wicket_alerts where expires>now()"
        )
        for row in rows:
            if (
                datetime.now(timezone.utc) - datetime.fromisoformat(ball["at"])
            ).total_seconds() > 20:
                break
            status = await asyncio.to_thread(
                send, row["endpoint"], row["keys"], payload
            )
            if status in [404, 410]:
                await pool.execute(
                    "delete from wicket_alerts where endpoint=$1", row["endpoint"]
                )
            elif not 200 <= status < 300:
                logging.warning("Wicket push returned %s", status)
