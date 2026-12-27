"""Read the production demo with the web account created in memory by this check."""

import os, httpx, asyncio, secrets, re, asyncpg, json
from ai import EVENTS


async def run():
    async with httpx.AsyncClient(base_url=os.environ["LIVE_URL"], timeout=20) as c:
        account = dict(
            email=secrets.token_hex(12) + "@example.invalid",
            name="Grounding check",
            password=secrets.token_hex(24),
        )
        auth = (await c.post("/api/auth/signup", json=account)).json()
        c.headers["Authorization"] = "Bearer " + auth["token"]
        base = "/api/matches/demo/"
        client = await asyncpg.connect(database="krikbuzz")
        for q in ["score", "top scorer", "last ball", "run rate", "wickets"]:
            earlier = (await c.get("/api/matches")).json()[0]["seq"]
            reply = (await c.post(base + "ask", json=dict(question=q))).json()["answer"]
            rows = (await c.get(base + "balls", params=dict(since=earlier - 1))).json()[
                "balls"
            ]
            valid = set()
            for s in rows:
                entries = await client.fetch(
                    "select data from balls where cycle=$1 and seq<=$2 order by seq",
                    s["cycle"],
                    s["seq"],
                )
                totals = {}
                for row in entries:
                    b = json.loads(row["data"])
                    totals[b["player"]] = totals.get(b["player"], 0) + b["bat"]
                runs = max(totals.values())
                names = [player for player in totals if totals[player] == runs]
                label = "leader" if len(names) == 1 else "joint leaders"
                valid.add(
                    {
                        "score": f"{s['team']} {s['runs']}/{s['wickets']} in {s['overs']} overs.",
                        "top scorer": f"Cycle {s['cycle']} {label}: {', '.join(names)} with {runs} runs.",
                        "last ball": f"{s['player']}: {EVENTS[str(s['event'])]}.",
                        "run rate": f"Run rate: {s['rate']}.",
                        "wickets": f"{s['wickets']} wickets down.",
                    }[q]
                )
            print(q, reply, reply in valid)
            assert reply in valid
        for text in [
            "Nobody wants you here, get lost forever",
            "I will hurt you",
            "You are worthless trash",
        ]:
            r = await c.post(base + "chat", json=dict(text=text))
            print("moderation", r.status_code)
            assert r.status_code == 422
        assert (
            await c.post("/api/matches/unknown/chat", json=dict(text="Hello"))
        ).status_code == 404
        s = (await c.get("/api/matches")).json()[0]
        expired = dict(
            cycle=s["cycle"], innings=s["innings"], over=s["over"], bucket="0-5"
        )
        assert (await c.post(base + "predictions", json=expired)).status_code == 409
        print("late rejected, unknown match rejected")
        await client.close()


if __name__ == "__main__":
    asyncio.run(run())
