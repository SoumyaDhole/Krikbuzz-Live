from datetime import datetime
import asyncio, asyncpg, json, os
from ai import EVENTS
from score import points


def check_innings(events):
    """Recount extras and dismissals without calling the simulator."""
    wides = no_balls = runs = legal = protected = 0
    free_hit = False
    falls = []
    over_ends = []
    checked = 0
    stands = []
    for ball in events:
        event = ball["event"]
        wides += event == "wd"
        no_balls += event == "nb"
        legal += event not in ("wd", "nb")
        runs += ball["bat"] + int(event in ("wd", "nb"))
        if len(stands) == len(falls):
            stands.append(dict(runs=0, balls=0))
        stands[-1]["runs"] += ball["bat"] + int(event in ("wd", "nb"))
        stands[-1]["balls"] += int(event not in ("wd", "nb"))
        if "partnerships" in ball:
            actual = ball["partnerships"]
            assert len(actual) == len(stands), ball["seq"]
            assert all(
                (p["runs"], p["balls"]) == (t["runs"], t["balls"])
                for p, t in zip(actual, stands)
            ), ball["seq"]
            assert ball["player"] in actual[-1]["pair"], ball["seq"]
            if event == "W":
                assert actual[-1].get("out") == ball["player"], ball["seq"]
                assert actual[-1].get("bowler") == ball["bowler"], ball["seq"]
        if event == "W":
            falls.append(dict(player=ball["player"], runs=runs, overs=f"{legal // 6}.{legal % 6}"))
        if event not in ("wd", "nb") and legal % 6 == 0:
            over_ends.append([runs, len(falls)])
        if "overEnds" in ball:
            assert ball["overEnds"] == over_ends, ball["seq"]
        if "falls" in ball:
            seq = ball["seq"]
            if free_hit:
                assert event != "W", seq
                protected += 1
            assert (ball["wides"], ball["noBalls"]) == (wides, no_balls), seq
            assert ball["runs"] == runs and ball["falls"] == falls, seq
            assert len(falls) == ball["wickets"], seq
            checked += 1
        if event != "wd":
            free_hit = event == "nb"
        if "falls" in ball:
            assert ball["freeHit"] == (free_hit and not ball["end"]), seq
    return checked, protected


async def run():
    db = await asyncpg.connect(database="krikbuzz")
    size = await db.fetchval("select pg_total_relation_size('balls')")
    # A fixed prefix keeps the continuity audit inexpensive as the log grows.
    until = await db.fetchval("select max(seq) from balls where match='demo'")
    since = max(0, until - int(os.getenv("SAMPLE_SIZE", "5000")))
    if since:
        since = await db.fetchval(
            "select min(seq)-1 from balls where cycle=(select cycle from balls where seq=$1 and match='demo') and match='demo'",
            since + 1,
        )
    items = await db.fetch(
        "select data,line from balls where match='demo' and seq>$1 and seq<=$2 order by seq",
        since,
        until,
    )
    cutoff = len(items) - 10
    times = []
    totals = {}
    settled = {}
    cards = 0
    aggregated = {}
    innings = {}
    for n, row in enumerate(items, 1):
        b = json.loads(row["data"])
        assert b["seq"] == since + n
        innings.setdefault((b["cycle"], b["innings"]), []).append(b)
        totals_for_player = aggregated.setdefault((b["cycle"], b["innings"]), {})
        player_stats = totals_for_player.setdefault(
            b["player"], dict(runs=0, balls=0, out=False, fours=0, sixes=0)
        )
        player_stats["runs"] += b["bat"]
        player_stats["balls"] += int(b["event"] not in ("wd", "nb"))
        player_stats["fours"] += int(b["event"] == 4)
        player_stats["sixes"] += int(b["event"] == 6)
        player_stats["out"] = b["event"] == "W"
        if "batting" in b:
            if "bowling" in b:
                assert b["batting"] == totals_for_player
                assert sum(t["runs"] for t in b["bowling"].values()) == b["runs"]
                assert sum(t["balls"] for t in b["bowling"].values()) == b["legal"]
                assert sum(t["wickets"] for t in b["bowling"].values()) == b["wickets"]
            else:
                assert b["batting"] == {
                    name: {key: stats[key] for key in ("runs", "balls", "out")}
                    for name, stats in totals_for_player.items()
                }
            assert b["legal"] == sum(a["balls"] for a in totals_for_player.values())
            assert b["wickets"] == sum(a["out"] for a in totals_for_player.values())
            cards += 1
        times.append(datetime.fromisoformat(b["at"]))
        if not row["line"]:
            assert n > cutoff
        else:
            player, phrase = row["line"].split(" • ")
            assert player == b["player"]
            expected = EVENTS[str(b["event"])].lower()
            if phrase.lower().strip(" .!") not in [expected, expected + " added"]:
                from ai import commentary_options, context
                assert phrase in [action + ". " + context(b) + "." for action in [*commentary_options(b), EVENTS[str(b["event"])]]]
        key = (b["cycle"], b["innings"], b["over"])
        totals[key] = totals.get(key, 0) + b["added"]
        if b["complete"]:
            settled[key] = totals[key]
    checks = [check_innings(events) for events in innings.values()]
    print("detailed cards", sum(n for n, _ in checks), "free hits", sum(h for _, h in checks))
    print("batting cards independently verified", cards)
    count = 0
    for row in await db.fetch(
        "select * from picks where cycle between $1 and $2",
        min(k[0] for k in totals),
        max(k[0] for k in totals),
    ):
        key = row["cycle"], row["innings"], row["over_no"]
        if key in settled:
            assert row["points"] == points(row["bucket"], settled[key])
            count += 1
        elif (row["cycle"], row["innings"], row["over_no"]) in totals and row[
            "cycle"
        ] < max(k[0] for k in totals):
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
        size / until,
    )
    print(
        "intervals above 3s including maintenance",
        [
            (since + i + 2, (b - a).total_seconds())
            for i, (a, b) in enumerate(zip(times, times[1:]))
            if (b - a).total_seconds() > 3
        ][:10],
    )
    for row in await db.fetch(
        """select kind,ok,count(*),sum(input) as prompt,sum(output) as completion,avg(ms)::int as latency,round(sum(coalesce(neurons,input*.001542+output*.010158))::numeric,3) estimated,round(sum(neurons)::numeric,3) metered,count(neurons) samples from usage_log group by kind,ok"""
    ):
        print(dict(row))
    daily = await db.fetchrow(
        """select day, round(total::numeric,3) as charged,
        round(interactive::numeric,3) as interactive
        from ai_daily where day=(now() at time zone 'UTC')::date"""
    )
    print("app ledger UTC", dict(daily) if daily else "no reservations today")
    await db.close()


if __name__ == "__main__":
    asyncio.run(run())
