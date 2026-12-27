"""Opt-in integration tests with a private, randomly named PostgreSQL schema per test."""

import asyncio
import os
import secrets
from pathlib import Path

import asyncpg
from fastapi import HTTPException
import pytest
import pytest_asyncio

pytestmark = [
    pytest.mark.asyncio,
    pytest.mark.skipif(
        "TEST_DATABASE_URL" not in os.environ,
        reason="requires disposable PostgreSQL test schema",
    ),
]


@pytest_asyncio.fixture
async def demo(monkeypatch):
    monkeypatch.setenv("JWT_SECRET", secrets.token_hex(40))
    import server

    url = os.environ["TEST_DATABASE_URL"]
    schema = "demo_test_" + secrets.token_hex(10)
    db = await asyncpg.connect(url)
    await db.execute("create schema " + schema)
    try:
        await db.execute("set search_path to " + schema)
        await db.execute(Path("schema.sql").read_text())
        async with asyncpg.create_pool(
            url,
            init=server.configure,
            min_size=1,
            max_size=8,
            server_settings={"search_path": schema},
        ) as pool:
            monkeypatch.setattr(server, "pool", pool, raising=False)
            monkeypatch.setattr(server, "ai_slots", asyncio.Semaphore(3))
            sent = []

            async def record(e):
                sent.append(e)

            monkeypatch.setattr(server, "notify", record)
            await pool.execute(
                "insert into matches(id,state) values('demo',$1)", server.start()
            )
            uid = await db.fetchval(
                "insert into fans(email,name,pw) values('abc@example.invalid','Fan','unused') returning id"
            )
            yield server, dict(id=uid, name="Fan"), sent
    finally:
        await db.execute("drop schema " + schema + " cascade")
        await db.close()


async def test_locked_over_and_claims(demo, monkeypatch):
    server, fan, sent = demo
    # This scenario requires at least one fully scored over.
    monkeypatch.setattr(server, "draw", lambda last: 1)
    body = server.Pick(innings=1, over=1, bucket="0-5")
    accepted = await asyncio.gather(
        *(server.predict(body, fan) for _ in range(6)), return_exceptions=True
    )
    assert sum(isinstance(r, dict) for r in accepted) == 1
    assert [e.status_code for e in accepted if isinstance(e, HTTPException)] == [
        409
    ] * 5
    ticks = await asyncio.gather(*(server.tick() for _ in range(8)))
    assert sum(bool(t) for t in ticks) == 1
    with pytest.raises(HTTPException) as locked:
        await server.predict(body, fan)
    assert locked.value.status_code == 409
    for _ in range(14):
        await server.tick(True)
    over_end = next(
        e for e in sent if e["type"] == "ball" and e["over"] == 1 and e["complete"]
    )
    assert (
        await server.pool.fetchval("select points from picks")
        == over_end["awards"][body.bucket]
    )
    assert [e["seq"] for e in sent if e["type"] == "ball"] == list(range(1, 16))
    awards = [e for e in sent if e["type"] == "leaderboard"]
    assert [e["seq"] for e in awards] == [6, 12]
    assert awards[0]["leaders"] == awards[1]["leaders"] == await server.leaderboard()


async def test_no_side_effects_before_approval(demo, monkeypatch):
    server, fan, sent = demo

    async def unavailable(*args):
        raise HTTPException(503, "Timeout")

    monkeypatch.setattr(server.ai, "generate", unavailable)
    with pytest.raises(HTTPException) as err:
        await server.chat(server.Chat(text="Hello"), fan)
    assert err.value.status_code == 503 and sent == []
    assert await server.pool.fetchval("select count(*) from messages") == 0

    async def safe(*args):
        await asyncio.sleep(0.05)
        return "SAFE"

    monkeypatch.setattr(server.ai, "generate", safe)
    results = await asyncio.gather(
        *(server.chat(server.Chat(text="Good play!"), fan) for _ in range(9)),
        return_exceptions=True,
    )
    assert [e.status_code for e in results if isinstance(e, HTTPException)] == [429] * 4
    assert len(sent) == await server.pool.fetchval("select count(*) from messages") == 5


async def test_failed_commentary_does_not_block_replay(demo, monkeypatch):
    server, fan, sent = demo
    original = await server.tick(True)
    in_flight = asyncio.Event()
    release = asyncio.Event()

    async def stall(*args):
        in_flight.set()
        await release.wait()
        raise HTTPException(503, "Timeout")

    monkeypatch.setattr(server.ai, "generate", stall)
    job = asyncio.create_task(server.ai.comment(server.pool, server.notify))
    try:
        await asyncio.wait_for(in_flight.wait(), 3)
        async with asyncio.timeout(1):
            await server.tick(True)
            await server.tick(True)
            assert [r["seq"] for r in await server.replay(0, 3)] == [1, 2, 3]
        assert [e["seq"] for e in sent if e["type"] == "ball"] == [1, 2, 3]
        release.set()
        async with asyncio.timeout(3):
            while not await server.pool.fetchval(
                "select attempts from balls where seq=1"
            ):
                await asyncio.sleep(0.02)
        assert await server.pool.fetchval("select count(line) from balls") == 0

        async def recovered(*args):
            return server.ai.commentary_options(original)[0] + "!"

        monkeypatch.setattr(server.ai, "generate", recovered)
        await server.pool.execute("update balls set retry=now() where seq=1")
        async with asyncio.timeout(4):
            while not await server.pool.fetchval("select line from balls where seq=1"):
                await asyncio.sleep(0.05)
        assert any(e["type"] == "commentary" and e["seq"] == 1 for e in sent)
    finally:
        job.cancel()
        await asyncio.gather(job, return_exceptions=True)


async def test_subscription_limit_and_opt_out(demo, monkeypatch):
    server, fan, _ = demo
    from alerts import subscribe, Endpoint
    from test_alerts import record

    monkeypatch.setattr(server.alerts, "signer", lambda: True)
    from pathlib import Path

    version = Path("migrations/versions/alerts.py")
    import runpy

    migration = runpy.run_path(str(version))
    commands = []
    monkeypatch.setattr(migration["op"], "execute", commands.append)
    migration["upgrade"]()
    for sql in commands:
        await server.pool.execute(sql)
    sub = record()
    await subscribe(server.pool, fan["id"], sub)
    await subscribe(server.pool, fan["id"], sub)
    assert await server.pool.fetchval("select count(*) from wicket_alerts") == 1
    sub.endpoint += "2"
    await subscribe(server.pool, fan["id"], sub)
    sub.endpoint += "3"
    with pytest.raises(HTTPException) as full:
        await subscribe(server.pool, fan["id"], sub)
    assert full.value.status_code == 429
    await server.remove_alerts(Endpoint(endpoint=sub.endpoint[:-1]))
    assert await server.pool.fetchval("select count(*) from wicket_alerts") == 1


async def test_rollup_caps_parallel_requests_and_separates_days(demo, monkeypatch):
    server, _, _ = demo
    import runpy

    migration = runpy.run_path("migrations/versions/ai_daily.py")
    commands = []
    monkeypatch.setattr(migration["op"], "execute", commands.append)
    migration["upgrade"]()
    db = server.pool
    monkeypatch.setattr(server.ai, "meter", db)
    await db.execute("alter table usage_log add column neurons double precision")
    await db.execute(
        "insert into usage_log(at,kind,neurons) values(clock_timestamp()-interval '1 day','ball',8500),(clock_timestamp(),'ask',2798)"
    )
    async with db.acquire() as conn, conn.transaction():
        for sql in commands:
            await conn.execute(sql)
    monkeypatch.setenv("CLOUDFLARE_ACCOUNT_ID", "fixture")
    monkeypatch.setenv("CLOUDFLARE_MODEL", "fixture")
    monkeypatch.setenv("CLOUDFLARE_API_TOKEN", "fixture")

    async def timeout(*args, **kwargs):
        raise TimeoutError()

    monkeypatch.setattr(server.ai.httpx.AsyncClient, "post", timeout)
    errors = await asyncio.gather(
        *(server.ai.generate("chat", "hi") for _ in range(6)), return_exceptions=True
    )
    assert all(e.status_code == 503 for e in errors)
    assert await db.fetchval("select count(*) from usage_log where kind='chat'") == 1
    # Room for commentary is independent of the interactive allowance.
    with pytest.raises(HTTPException):
        await server.ai.generate("ball", "test")
    await db.execute(
        "update usage_log set neurons=0.13,input=50,output=4,ok=true where kind='ball' and ok=false"
    )
    today = await db.fetchrow("select * from ai_daily order by day desc limit 1")
    assert today["interactive"] == pytest.approx(2798 + 512 * 0.001542 + 64 * 0.010158)
    assert today["total"] == pytest.approx(today["interactive"] + 0.13)
    assert await db.fetchval("select total from ai_daily order by day limit 1") == 8500
    await db.execute(
        "insert into usage_log(at,kind,neurons) values(clock_timestamp(),'ball',6000)"
    )
    with pytest.raises(HTTPException, match="Daily AI budget"):
        await server.ai.generate("ball", "test")


async def test_upgrade_in_progress_innings(demo):
    server, _, _ = demo
    first = await server.tick(True)
    legacy = {
        k: first[k]
        for k in server.start()
        if k not in ("partnerships", "falls", "wides", "noBalls", "freeHit")
    }
    legacy["end"] = False
    await server.pool.execute("update matches set state=$1 where id='demo'", legacy)
    second = await server.tick(True)
    assert second["seq"] == 2
    assert second["partnerships"] == server.delivery(first, second["event"])["partnerships"]
    assert second["falls"] == server.delivery(first, second["event"])["falls"]
    assert sum(t["runs"] for t in second["bowling"].values()) == second["runs"]
    assert sum(t["balls"] for t in second["bowling"].values()) == second["legal"]
    assert second["batting"] == server.delivery(first, second["event"])["batting"]
    assert (await server.replay(0, 2))[0]["batting"] == first["batting"]


async def test_upgrade_round_three_stand_without_rewriting_history(demo, monkeypatch):
    server, fan, _ = demo
    stream = iter(["wd", 1, "W", 4])
    monkeypatch.setattr(server, "draw", lambda last: next(stream))
    for _ in range(3):
        state = await server.tick(True)
    legacy = state.copy()
    del legacy["partnerships"]
    del legacy["overEnds"]
    await server.pool.execute("update matches set state=$1 where id='demo'", legacy)
    await server.pool.execute("update balls set data=$1 where seq=3", legacy)
    after = await server.tick(True)
    assert after["partnerships"] == server.delivery(state, 4)["partnerships"]
    assert "partnerships" not in (await server.replay(2, 3))[0]
    answer = await server.ask(server.Question(question="Best partnership"), fan)
    assert "Best partnership: 4 runs" in answer["answer"]


async def test_first_card_in_chase(demo):
    server, _, _ = demo
    previous = await server.tick(True)
    while not previous["end"]:
        previous = await server.tick(True)
    chase = await server.tick(True)
    m = (await server.matches())[0]
    assert m["firstCard"] == previous
    assert m["seq"] == chase["seq"]
    assert m["target"] == previous["runs"] + 1


async def test_private_picks_and_completed_results(demo, monkeypatch):
    server, fan, sent = demo
    # This scenario requires at least one fully scored over.
    monkeypatch.setattr(server, "draw", lambda last: 1)
    await server.predict(server.Pick(innings=1, over=1, bucket="6-10"), fan)
    response = server.Response()
    assert await server.my_picks(response, {"id":fan["id"]+1}) == []
    assert response.headers["Cache-Control"] == "private, no-store"
    assert (await server.my_picks(response, fan))[0]["points"] is None
    assert await server.results() == []
    question = server.Question(question="Who won the last match?")
    assert "still in progress" in (await server.ask(question, fan))["answer"]
    with pytest.raises(HTTPException) as missing:
        await server.scorecards(1)
    assert missing.value.status_code == 404
    for _ in range(100):
        ball = await server.tick(True)
        if ball.get("result"):
            break
    assert ball.get("result")
    first_over = next(e for e in sent if e["type"]=="ball" and e["complete"])
    assert await server.my_picks(response, fan) == [
        dict(cycle=1, innings=1, over=1, bucket="6-10", points=first_over["awards"]["6-10"])
    ]
    saved_rank = await server.my_rank(response, fan)
    assert saved_rank == dict(cycle=1, rank=1, points=first_over["awards"]["6-10"])
    result = (await server.results())[0]
    assert result["result"] == ball["result"]
    assert result["runs"] == ball["runs"]
    answer = (await server.ask(question, fan))["answer"]
    assert f"Match 1: {ball['result']}" in answer
    assert f"{ball['team']} {ball['runs']}/{ball['wickets']}" in answer
    await server.tick(True)
    assert (await server.ask(question, fan))["answer"] == answer
    assert await server.my_rank(response, fan) == dict(cycle=2, rank=None, points=0)
    assert (await server.ask(server.Question(question="Who won match 1?"), fan))["answer"] == answer
    assert "completed" in (await server.ask(server.Question(question="Who won match 2?"), fan))["answer"]
    assert await server.results() == [result]
    first, chase = await server.scorecards(1)
    terminal = next(e for e in sent if e["type"] == "ball" and e["end"])
    assert first == {key: value for key, value in terminal.items() if key != "type"}
    assert chase == ball
    assert first["runs"] + 1 == chase["target"]
    with pytest.raises(HTTPException) as active:
        await server.scorecards(2)
    assert active.value.status_code == 404

    schedule = await server.league()
    assert len(schedule["season"]["games"]) == 15
    assert sum(row["played"] for row in schedule["table"]) == 0
    for _ in range(110):
        ending = await server.tick(True)
        if ending.get("result"):
            break
    assert ending.get("result")
    moments = await server.moments(2)
    assert [r["seq"] for r in moments] == [
        e["seq"] for e in sent if e["type"]=="ball" and e["cycle"]==2 and e["event"] in (4,6,"W")
    ]
    season = await server.league()
    assert sum(t["points"] for t in season["table"]) == 2
    assert sum(t["played"] for t in season["table"]) == 2
    if ending["result"] != "Tie":
        assert ending["result"] == season["table"][0]["name"] + " win"
    for phrase in ("League table", "Next match"):
        response = await server.ask(server.Question(question=phrase), fan)
        assert any(t["name"] in response["answer"] for t in season["table"])


async def test_key_moments_are_ordered_and_match_scoped(demo,monkeypatch):
    server, _, _ = demo
    events = iter([4,1,0,"W",6])
    monkeypatch.setattr(server,"draw",lambda state:next(events))
    for _ in range(5):
        await server.tick(True)
    rows = await server.moments(1)
    assert [(b["seq"], b["event"], b["runs"]) for b in rows] == [(1,4,4),(4,"W",5),(5,6,11)]
    assert await server.moments(2)==[]
