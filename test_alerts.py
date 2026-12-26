import asyncio
import base64
from types import SimpleNamespace
import pytest
import requests
from fastapi import HTTPException
import alerts
from py_vapid import Vapid


def record():
    key = Vapid()
    key.generate_keys()
    public = key.public_key.public_bytes(
        alerts.Encoding.X962, alerts.PublicFormat.UncompressedPoint
    )
    return alerts.Subscription(
        endpoint="https://fcm.googleapis.com/fcm/send/test-only",
        keys=dict(
            auth=base64.urlsafe_b64encode(bytes(range(16))).decode(),
            p256dh=base64.urlsafe_b64encode(public).decode(),
        ),
    )


def test_limit_subscription_hosts():
    sub = record()
    sub.validate_push()
    sub.endpoint = "https://example.invalid/no"
    with pytest.raises(HTTPException):
        sub.validate_push()
    sub = record()
    sub.keys["auth"] = "short"
    with pytest.raises(HTTPException):
        sub.validate_push()


def test_signed_delivery_transport(monkeypatch, tmp_path):
    # Use the real library and an in-memory HTTP transport. No external recipient.
    monkeypatch.setenv("VAPID_SUBJECT", "https://example.invalid/")
    file = tmp_path / "test.pem"
    key = Vapid()
    key.generate_keys()
    key.save_key(str(file))
    monkeypatch.setenv("VAPID_FILE", str(file))
    alerts.signer.cache_clear()
    calls = []

    def receiver(self, url, **kwargs):
        calls.append((url, kwargs))
        return SimpleNamespace(status_code=201, text="", headers={})

    monkeypatch.setattr(requests.Session, "post", receiver)
    sub = record()
    try:
        assert alerts.send(sub.endpoint, sub.keys, "Wicket test") == 201
        assert len(calls) == 1
        url, params = calls[0]
        assert url == sub.endpoint and not params["allow_redirects"]
        assert b"Wicket test" not in params["data"]
        assert any(k.lower() == "authorization" for k in params["headers"])
    finally:
        alerts.signer.cache_clear()


@pytest.mark.asyncio
async def test_remove_expired_subscription(monkeypatch):
    import datetime

    class DB:
        removed = []

        async def fetch(self, *args):
            return [dict(endpoint="expired", keys={}), dict(endpoint="active", keys={})]

        async def execute(self, sql, endpoint):
            self.removed.append(endpoint)

    db = DB()
    monkeypatch.setattr(alerts, "events", asyncio.Queue(8))
    monkeypatch.setenv("VAPID_FILE", "test")
    done = asyncio.Event()
    loop = asyncio.get_running_loop()

    def dispatch(endpoint, *args):
        if endpoint == "expired":
            return 410
        loop.call_soon_threadsafe(done.set)
        return 201

    monkeypatch.setattr(alerts, "send", dispatch)
    alerts.enqueue(dict(event=1))
    assert alerts.events.empty()
    alerts.enqueue(
        dict(
            seq=25,
            at=datetime.datetime.now(datetime.UTC).isoformat(),
            team="Demo",
            player="Fan",
            event="W",
            runs=15,
            wickets=1,
        )
    )
    job = asyncio.create_task(alerts.dispatch(db))
    try:
        await asyncio.wait_for(done.wait(), 2)
        assert db.removed == ["expired"]
    finally:
        job.cancel()
        await asyncio.gather(job, return_exceptions=True)
