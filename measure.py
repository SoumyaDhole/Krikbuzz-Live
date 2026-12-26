from datetime import datetime
import asyncio, asyncpg, json
from ai import EVENTS
from score import points


async def run():
    db = await asyncpg.connect(database="krikbuzz")
    size = await db.fetchval("select pg_total_relation_size('balls')")
    items = await db.fetch("select data,line from balls order by seq")
    cutoff = len(items) - 10
    times = []
    totals = {}
    settled = {}
    for n, row in enumerate(items, 1):
        b = json.loads(row["data"])
        assert b["seq"] == n
        times.append(datetime.fromisoformat(b["at"]))
        if not row["line"]:
            assert n > cutoff
        else:
            player, phrase = row["line"].split(" • ")
            assert player == b["player"]
            expected = EVENTS[str(b["event"])].lower()
            assert phrase.lower().strip(" .!") in [expected, expected + " added"]
        key = (b["cycle"], b["innings"], b["over"])
        totals[key] = totals.get(key, 0) + b["added"]
        if b["complete"]:
            settled[key] = totals[key]
    count = 0
    for row in await db.fetch("select * from picks"):
        key = row["cycle"], row["innings"], row["over_no"]
        if key in settled:
            assert row["points"] == points(row["bucket"], settled[key])
            count += 1
        else:
            assert row["points"] is None
    print(
        "scored correctly",
        count,
        "contiguous",
        len(items),
        "sample verified lines",
        cutoff,
        "pending",
        sum(not r["line"] for r in items),
        "bytes per row",
        size / len(items),
    )
    print(
        "intervals above 3s including maintenance",
        [
            (i + 2, (b - a).total_seconds())
            for i, (a, b) in enumerate(zip(times, times[1:]))
            if (b - a).total_seconds() > 3
        ][:10],
    )
    for row in await db.fetch(
        """select kind,ok,count(*),sum(input) as prompt,sum(output) as completion,avg(ms)::int as latency,round(sum(coalesce(neurons,input*.001542+output*.010158))::numeric,3) estimated,round(sum(neurons)::numeric,3) metered,count(neurons) samples from usage_log group by kind,ok"""
    ):
        print(dict(row))
    await db.close()


if __name__ == "__main__":
    asyncio.run(run())
