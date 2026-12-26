import asyncio, datetime, json, sys, statistics, os
import websockets, httpx

url = os.environ["LIVE_URL"]
ws_url = url.replace("https:", "wss:") + "/ws?matchId=demo&since="


async def receive(ws):
    while True:
        event = json.loads(await asyncio.wait_for(ws.recv(), 12))
        if event["type"] == "ball":
            return event


async def main():
    async with httpx.AsyncClient(base_url=url) as client:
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
                        datetime.datetime.now(datetime.UTC).timestamp()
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
        for dataset in [values, values[10:]]:
            latency = [
                v for group in dataset for v in group[: 5 if len(dataset) == 50 else 13]
            ]
            print(
                len(dataset),
                len(latency),
                "median",
                statistics.median(latency),
                "max",
                max(latency),
            )
            assert min(latency) >= 0 and max(latency) < 1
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
