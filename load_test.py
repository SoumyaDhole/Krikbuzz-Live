import time
import asyncio, datetime, json, statistics, os
import websockets, httpx

url = os.environ["LIVE_URL"]
ws_url = url.replace("https:", "wss:") + "/ws?matchId=demo&since="


async def receive(ws):
    while True:
        event = json.loads(await asyncio.wait_for(ws.recv(), 12))
        if event["type"] == "ball":
            return event


async def sync(client):
    """Bound server UTC minus client monotonic time using HTTPS round trips."""
    samples = []
    for _ in range(5):
        begin = time.perf_counter()
        r = await client.get("/api/health")
        end = time.perf_counter()
        r.raise_for_status()
        server = int(r.headers["X-Score-Time"]) / 1e9
        samples.append((server - end, server - begin))
    return min(samples, key=lambda bounds: bounds[1] - bounds[0])


async def main():
    async with httpx.AsyncClient(base_url=url) as client:
        before = await sync(client)
        path = "/api/matches/demo/balls?since="
        start = (await client.get("/api/matches")).json()[0]["seq"]
        sockets = await asyncio.gather(
            *(websockets.connect(ws_url + str(start), proxy=None) for i in range(50))
        )
        anchor = (await client.get("/api/matches")).json()[0]["seq"]

        async def watch(i, ws):
            seq = start
            times = []
            while seq < anchor + 13:
                b = await receive(ws)
                assert b["seq"] == seq + 1
                seq += 1
                if seq > anchor:
                    times.append(
                        time.perf_counter()
                        - datetime.datetime.fromisoformat(b["at"]).timestamp()
                    )
                if seq == anchor + 11 and i < 10:
                    recovered = (await client.get(path + str(anchor + 5))).json()[
                        "balls"
                    ]
                    assert [b["seq"] for b in recovered[:6]] == list(
                        range(anchor + 6, anchor + 12)
                    )
                if seq == anchor + 5 and i < 10:
                    await ws.close()
                    await asyncio.sleep(9)
                    ws = await websockets.connect(ws_url + str(seq), proxy=None)
            await ws.close()
            return times

        values = await asyncio.gather(*(watch(i, w) for i, w in enumerate(sockets)))
        after = await sync(client)
        low = min(before[0], after[0])
        high = max(before[1], after[1])
        print("clock envelope ms", round(1000 * (high - low), 2))
        for subset, length in [(values, 5), (values[10:], 13)]:
            upper = [delta + high for samples in subset for delta in samples[:length]]
            print(
                len(subset),
                len(upper),
                "upper median ms",
                round(1000 * statistics.median(upper), 2),
                "upper max ms",
                round(1000 * max(upper), 2),
            )
            assert 0 <= min(upper) and max(upper) < 1
        balls = (await client.get(path + str(anchor))).json()["balls"]
        assert [b["seq"] for b in balls] == list(
            range(anchor + 1, balls[-1]["seq"] + 1)
        )
        print(
            "replay",
            len(balls),
            "max interval",
            max(
                (
                    datetime.datetime.fromisoformat(b["at"])
                    - datetime.datetime.fromisoformat(a["at"])
                ).total_seconds()
                for a, b in zip(balls, balls[1:])
            ),
        )
        print("pending", sum(not b["line"] for b in balls))


if __name__ == "__main__":
    asyncio.run(main())
