"""Low-traffic HTTPS probe. No accounts, secrets or model requests."""

import json
import os
import time
from urllib.request import urlopen


def read(path):
    with urlopen(os.environ["LIVE_URL"].rstrip("/") + path, timeout=8) as response:
        return json.load(response)


def check_snapshot(match):
    """Check settled commentary and totals without a DB login or inference."""
    rows = match["feed"]
    if not rows or rows[-1]["seq"] != match["seq"]:
        raise RuntimeError("Feed and match cursor disagree")
    first = match["seq"] - len(rows) + 1
    for expected, ball in enumerate(rows, first):
        if ball["seq"] != expected:
            raise RuntimeError(f"Snapshot gap at #{expected}")
        if expected <= match["seq"] - 10 and not (ball.get("line") or "").strip():
            raise RuntimeError(f"Commentary still pending at #{expected}")
        bat = sum(row["runs"] for row in ball["batting"].values())
        bowlers = ball["bowling"].values()
        if (
            bat + ball["wides"] + ball["noBalls"] != ball["runs"]
            or sum(row["runs"] for row in bowlers) != ball["runs"]
            or sum(row["balls"] for row in bowlers) != ball["legal"]
            or sum(row["wickets"] for row in bowlers) != ball["wickets"]
        ):
            raise RuntimeError(f"Scorecard totals disagree at #{expected}")


def check():
    if read("/api/health") != {"status": "ok"}:
        raise RuntimeError("Unexpected health response")
    match = next(m for m in read("/api/matches") if m["id"] == "demo")
    cursor = match["seq"]
    check_snapshot(match)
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
