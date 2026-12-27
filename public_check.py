"""Low-traffic HTTPS probe. No accounts, secrets or model requests."""

import json
import os
import time
from urllib.request import urlopen


def read(path):
    with urlopen(os.environ["LIVE_URL"].rstrip("/") + path, timeout=8) as response:
        return json.load(response)


def check():
    if read("/api/health") != {"status": "ok"}:
        raise RuntimeError("Unexpected health response")
    match = next(m for m in read("/api/matches") if m["id"] == "demo")
    cursor = match["seq"]
    time.sleep(6)
    events = read(f"/api/matches/demo/balls?since={cursor}")["balls"]
    if not events:
        raise RuntimeError(f"No new delivery after #{cursor}")
    for expected, ball in enumerate(events, cursor + 1):
        if ball.get("type") != "ball" or ball.get("seq") != expected:
            raise RuntimeError(f"Broken replay at #{expected}")
    print(f"Healthy demo, ordered replay from #{cursor + 1} to #{events[-1]['seq']}")


if __name__ == "__main__":
    check()
