from fastapi import Response
from fastapi.responses import StreamingResponse
import asyncio, os, time, json, logging
from contextlib import asynccontextmanager
from datetime import datetime, timezone
import asyncpg, jwt, redis.asyncio as redis
from fastapi import FastAPI, HTTPException, Depends, WebSocket, WebSocketDisconnect
from fastapi.security import HTTPBearer
from pydantic import BaseModel, Field
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from score import restore_innings, delivery, draw, start, upcoming, BUCKETS
import ai
import re
import alerts

secret = os.environ["JWT_SECRET"]
hasher = PasswordHasher()
hash_slots = asyncio.Semaphore(2)
ai_slots = asyncio.Semaphore(3)
cache = redis.from_url(
    os.getenv("REDIS_URL", "redis://localhost/0"),
    decode_responses=True,
    socket_timeout=5,
)
clients = set()


async def configure(db):
    await db.set_type_codec(
        "jsonb", encoder=json.dumps, decoder=json.loads, schema="pg_catalog"
    )


async def notify(event):
    try:
        await asyncio.wait_for(cache.publish("demo", json.dumps(event)), 0.15)
    except Exception as error:
        logging.error("Realtime publish failed %s", type(error).__name__)


async def listen():
    async with cache.pubsub() as sub:
        await sub.subscribe("demo")
        async for item in sub.listen():
            if item["type"] != "message":
                continue
            for queue in list(clients):
                if queue.full():
                    clients.remove(queue)
                    while not queue.empty():
                        queue.get_nowait()
                    queue.put_nowait(None)
                else:
                    queue.put_nowait(json.loads(item["data"]))


async def board(db, cycle):
    rows = await db.fetch(
        """select f.id,f.name,sum(p.points) as points from picks p join fans f on f.id=p.fan
        where match='demo' and cycle=$1 and points is not null group by f.id order by points desc,f.id limit 50""",
        cycle,
    )
    return [dict(r) for r in rows]


async def tick(force=False):
    async with pool.acquire() as db, db.transaction():
        old = await db.fetchval(
            "select state from matches where id='demo' and ($1 or due<=clock_timestamp()) for update",
            force,
        )
        if not old:
            return
        if "partnerships" not in old and not old.get("end"):
            # Upgrade only the current innings under the existing match lock.
            rows = await db.fetch(
                "select data from balls where match='demo' and cycle=$1 and data->>'innings'=$2 order by seq",
                old["cycle"],
                str(old["innings"]),
            )
            old = restore_innings(old, [row["data"]["event"] for row in rows])
        s = delivery(old, draw(old))
        s["at"] = datetime.now(timezone.utc).isoformat()
        await db.execute(
            "insert into balls(match,seq,cycle,data) values('demo',$1,$2,$3)",
            s["seq"],
            s["cycle"],
            {k:v for k,v in s.items() if k != "season"},
        )
        await db.execute(
            "update matches set state=$1,due=clock_timestamp()+interval '2.75 seconds' where id='demo'",
            s,
        )
        if s["complete"]:
            for bucket in BUCKETS:
                await db.execute(
                    """update picks set points=$5 where match='demo' and cycle=$1 and innings=$2
                    and over_no=$3 and bucket=$4 and points is null""",
                    s["cycle"],
                    s["innings"],
                    s["over"],
                    bucket,
                    s["awards"][bucket],
                )
    alerts.enqueue(s)
    await notify(dict(type="ball", **s))
    if s["complete"] or old["cycle"] != s["cycle"]:
        await notify(
            dict(
                type="leaderboard",
                seq=s["seq"],
                cycle=s["cycle"],
                leaders=await board(pool, s["cycle"]),
            )
        )
    return s


async def simulate():
    while True:
        await tick()
        await asyncio.sleep(0.075)


async def supervise(job, *args):
    while True:
        try:
            await job(*args)
        except Exception as e:
            logging.error("%s failed %s", job.__name__, type(e).__name__)
            await asyncio.sleep(1)


@asynccontextmanager
async def lifespan(app):
    global pool
    pool = await asyncpg.create_pool(
        os.getenv("DATABASE_URL", "postgresql:///krikbuzz"),
        init=configure,
        min_size=2,
        max_size=12,
    )
    await pool.execute(
        "insert into matches(id,state) values('demo',$1) on conflict do nothing",
        start(),
    )
    ai.meter = await asyncpg.create_pool(
        os.getenv("DATABASE_URL", "postgresql:///krikbuzz"), min_size=1, max_size=3
    )
    tasks = [
        asyncio.create_task(supervise(job, *args))
        for job, args in [
            (listen, ()),
            (alerts.dispatch, (pool,)),
            (simulate, ()),
            (ai.comment, (pool, notify)),
        ]
    ]
    yield
    for task in tasks:
        task.cancel()
    await asyncio.gather(*tasks, return_exceptions=True)
    await cache.aclose()
    await ai.meter.close()
    await pool.close()


app = FastAPI(lifespan=lifespan)


@app.get("/api/health")
async def health(response: Response):
    s = await current()
    if (
        not s.get("at")
        or time.time() - datetime.fromisoformat(s["at"]).timestamp() > 15
    ):
        raise HTTPException(503, "Stale feed")
    response.headers["X-Score-Time"] = str(time.time_ns())
    response.headers["Cache-Control"] = "no-store"
    return {"status": "ok"}


class Login(BaseModel):
    email: str = Field(pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$", max_length=180)
    password: str = Field(min_length=8, max_length=128)


class Signup(Login):
    name: str = Field(min_length=1, max_length=30, pattern=r"^[\w -]+$")


def session(row):
    user = {k: row[k] for k in ["id", "email", "name"]}
    user["role"] = "admin" if row["admin"] else "fan"
    return dict(
        token=jwt.encode(
            dict(sub=str(row["id"]), exp=int(time.time()) + 86400),
            secret,
            algorithm="HS256",
        ),
        user=user,
    )


@app.post("/api/auth/signup")
async def signup(body: Signup):
    if not body.name.strip():
        raise HTTPException(422, "Enter a name")
    async with hash_slots:
        pw = await asyncio.to_thread(hasher.hash, body.password)
    row = await pool.fetchrow(
        "insert into fans(email,name,pw) values($1,$2,$3) on conflict do nothing returning *",
        body.email.lower(),
        body.name.strip(),
        pw,
    )
    if not row:
        raise HTTPException(409, "Email already registered")
    return session(row)


@app.post("/api/auth/login")
async def login(body: Login):
    row = await pool.fetchrow("select * from fans where email=$1", body.email.lower())
    if row:
        try:
            async with hash_slots:
                await asyncio.to_thread(hasher.verify, row["pw"], body.password)
            return session(row)
        except VerifyMismatchError:
            pass
    raise HTTPException(401, "Invalid login")


async def fan(auth=Depends(HTTPBearer())):
    try:
        uid = int(jwt.decode(auth.credentials, secret, algorithms=["HS256"])["sub"])
    except (jwt.InvalidTokenError, KeyError, ValueError):
        raise HTTPException(401, "Sign in again") from None
    row = await pool.fetchrow("select id,name,admin from fans where id=$1", uid)
    if not row:
        raise HTTPException(401, "Invalid session")
    return row


async def current():
    return await pool.fetchval("select state from matches where id='demo'")


async def match(id: str):
    if id != "demo":
        raise HTTPException(404, "Unknown match")


@app.get("/api/matches")
async def matches():
    s = await current()
    # Keep the first card available even when 30 chase events fill the replay window.
    first = None
    if s.get("innings") == 2:
        first = await pool.fetchval(
            """select data from balls where match='demo' and cycle=$1 and seq<$2
            and data->>'innings'='1' order by seq desc limit 1""",
            s["cycle"],
            s["seq"],
        )
    return [
        dict(
            id="demo",
            firstCard=first,
            **s,
            upcoming=upcoming(s),
            feed=await replay(max(0, s["seq"] - 30), s["seq"]),
            chat=[
                dict(m)
                for m in reversed(
                    await pool.fetch(
                        "select messages.id,name,body as text,created from messages join fans on fan=fans.id where match='demo' order by messages.id desc limit 40"
                    )
                )
            ],
        )
    ]


async def replay(since, until):
    rows = await pool.fetch(
        "select data,line from balls where match='demo' and seq>$1 and seq<=$2 order by seq",
        since,
        until,
    )
    return [dict(type="ball", **r["data"], line=r["line"]) for r in rows]


@app.get("/api/matches/{id}/balls", dependencies=[Depends(match)])
async def history(since: int = 0):
    high = (await current())["seq"]

    async def pages(cursor):
        yield '{"balls":['
        separator = ""
        while cursor < high:
            batch = await replay(cursor, min(high, cursor + 500))
            if not batch:
                break
            yield separator + json.dumps(batch)[1:-1]
            separator = ","
            cursor = batch[-1]["seq"]
        yield "]}"

    return StreamingResponse(pages(max(since, 0)), media_type="application/json")


@app.websocket("/ws")
async def stream(ws: WebSocket, matchId: str, since: int = 0):
    if matchId != "demo" or since < 0:
        return await ws.close(code=1008)
    await ws.accept()
    queue = asyncio.Queue(128)
    clients.add(queue)

    async def watch_disconnect():
        # The stream is receive-only for fans. An idle connection can close
        # without another delivery ever reaching send_json.
        while True:
            msg = await ws.receive()
            if msg["type"] == "websocket.disconnect":
                if not queue.full():
                    queue.put_nowait(None)
                return

    watcher = asyncio.create_task(watch_disconnect())
    try:
        # Register first. Replay up to the initial watermark before processing
        # notifications buffered while PostgreSQL was sending the backlog.
        high = (await current())["seq"]
        if since > high:
            await ws.close(code=1008)
            return
        while not watcher.done():
            while since < high:
                batch = await replay(since, min(high, since + 250))
                if not batch:
                    return
                for ball in batch:
                    if watcher.done():
                        return
                    await asyncio.wait_for(ws.send_json(ball), 3)
                    since = ball["seq"]
            try:
                event = await asyncio.wait_for(queue.get(), 0.55)
            except TimeoutError:
                # A commit can survive a crash before publish.
                high = (await current())["seq"]
                continue
            if event is None:
                break
            if event["type"] == "ball":
                high = max(high, event["seq"])
            else:
                await asyncio.wait_for(ws.send_json(event), 3)
    except (WebSocketDisconnect, TimeoutError, asyncio.QueueFull):
        pass
    finally:
        clients.discard(queue)
        watcher.cancel()
        await asyncio.gather(watcher, return_exceptions=True)
        try:
            await ws.close(code=1013)
        except (RuntimeError, WebSocketDisconnect):
            pass


prefix = "/api/matches/{id}"


@app.post(prefix + "/simulate", dependencies=[Depends(match)])
async def advance(user=Depends(fan)):
    if not user["admin"]:
        raise HTTPException(403, "Admin only")
    return await tick(True)


class Pick(BaseModel):
    innings: int = Field(ge=1, le=2, strict=True)
    over: int = Field(ge=1, le=5, strict=True)
    bucket: str
    cycle: int | None = None


@app.post(prefix + "/predictions", dependencies=[Depends(match)])
async def predict(body: Pick, user=Depends(fan)):
    if body.bucket not in BUCKETS:
        raise HTTPException(422, "Invalid bucket")
    async with pool.acquire() as db, db.transaction():
        s = await db.fetchval("select state from matches where id='demo' for update")
        cycle, i, o = upcoming(s)
        if (cycle if body.cycle is None else body.cycle, body.innings, body.over) != (
            cycle,
            i,
            o,
        ):
            raise HTTPException(409, "Over locked")
        if not await db.fetchval(
            "insert into picks values('demo',$1,$2,$3,$4,$5,null) on conflict do nothing returning true",
            cycle,
            i,
            o,
            user["id"],
            body.bucket,
        ):
            raise HTTPException(409, "Already predicted")
    return dict(cycle=cycle, **body.model_dump(exclude={"cycle"}))


@app.get(prefix + "/my-rank", dependencies=[Depends(match)])
async def my_rank(response: Response, user=Depends(fan)):
    response.headers["Cache-Control"] = "private, no-store"
    cycle = (await current())["cycle"]
    row = await pool.fetchrow(
        """with totals as (
          select fan, sum(points)::int as pts from picks
          where match='demo' and cycle=$1 and points is not null group by fan
        ), ranking as (
          select fan, pts, row_number() over(order by pts desc, fan) as position from totals
        ) select pts,position from ranking where fan=$2""",
        cycle, user["id"],
    )
    return dict(cycle=cycle, rank=row["position"] if row else None, points=row["pts"] if row else 0)


@app.get(prefix + "/my-picks", dependencies=[Depends(match)])
async def my_picks(response: Response, user=Depends(fan)):
    response.headers["Cache-Control"] = "private, no-store"
    cycle = (await current())["cycle"]
    rows = await pool.fetch(
        """select cycle, innings, over_no as "over", bucket, points from picks
        where match='demo' and fan=$1 and cycle between $2::int - 1 and $2::int + 1
        order by cycle desc, innings desc, over_no desc limit 4""",
        user["id"],
        cycle,
    )
    return [dict(row) for row in rows]


@app.get(prefix + "/league", dependencies=[Depends(match)])
async def league():
    state = await current()
    return dict(season=state.get("season"), table=await league_table(state))


async def league_table(state):
    season = state.get("season")
    if not season:
        return []
    table = {name: dict(name=name, played=0, points=0, wins=0) for name in season["squads"]}
    rows = await pool.fetch(
        """select data->>'team',data->>'fielding',data->>'result' from balls
        where match='demo' and cycle between $1 and $2 and seq<=$3 and data ? 'result'""",
        season["first"], state["cycle"], state["seq"],
    )
    for a, b, result in rows:
        for name in (a, b):
            win = result == name + " win"
            table[name]["played"] += 1
            table[name]["wins"] += int(win)
            table[name]["points"] += 2 if win else int(result == "Tie")
    return sorted(table.values(), key=lambda r: (-r["points"], -r["wins"], r["name"]))


@app.get(prefix + "/results", dependencies=[Depends(match)])
async def results():
    state = await current()
    last = state["cycle"] if state.get("result") else state["cycle"] - 1
    rows = await pool.fetch(
        """select final.data from generate_series($1::int, greatest(1, $1 - 4), -1) as games(n)
        cross join lateral (
            select data from balls where match='demo' and cycle=games.n
            order by seq desc limit 1
        ) as final order by games.n desc""",
        last,
    )
    return [
        {key: ball.get(key) for key in ("cycle", "target", "runs", "wickets", "result", "margin", "team", "fielding")}
        for (ball,) in rows if ball.get("result")
    ]


@app.get(prefix + "/moments/{cycle}", dependencies=[Depends(match)])
async def moments(cycle: int):
    if not 1 <= cycle <= 2_147_483_647:
        raise HTTPException(404, "Unknown match number")
    rows = await pool.fetch(
        """select data from balls where match='demo' and cycle=$1
        and data->>'event' in ('4','6','W') order by seq""", cycle,
    )
    columns = ("seq", "innings", "event", "player", "bowler", "overs", "runs", "wickets")
    return [{key: row["data"].get(key) for key in columns} for row in rows]


@app.get(prefix + "/results/{cycle}", dependencies=[Depends(match)])
async def scorecards(cycle: int):
    if not 1 <= cycle <= 2_147_483_647:
        raise HTTPException(404, "Unknown match number")
    rows = await pool.fetch(
        """select data from balls where match='demo' and cycle=$1
        and data->>'end'='true' order by seq""",
        cycle,
    )
    cards = [row["data"] for row in rows]
    if [card["innings"] for card in cards] != [1, 2] or not cards[-1].get("result"):
        raise HTTPException(404, "Completed scorecards unavailable")
    return cards


@app.get(prefix + "/leaderboard", dependencies=[Depends(match)])
async def leaderboard():
    return await board(pool, (await current())["cycle"])


class Chat(BaseModel):
    text: str = Field(min_length=1, max_length=180)


@app.post(prefix + "/chat", dependencies=[Depends(match)])
async def chat(body: Chat, user=Depends(fan)):
    if not body.text.strip():
        raise HTTPException(422, "Enter a message")
    async with ai_slots, pool.acquire() as db, db.transaction():
        await db.execute("select id from fans where id=$1 for update", user["id"])
        if (
            await db.fetchval(
                "select count(*) from messages where fan=$1 and created>clock_timestamp()-interval '10 seconds'",
                user["id"],
            )
            >= 5
        ):
            raise HTTPException(429, "Five messages per ten seconds")
        await ai.moderate(body.text)
        mid, created = await db.fetchrow(
            "insert into messages(match,fan,body,created) values('demo',$1,$2,clock_timestamp()) returning id,created",
            user["id"],
            body.text,
        )
    event = dict(type="chat", id=mid, name=user["name"], text=body.text, created=created.isoformat())
    await notify(event)
    return event


class Question(BaseModel):
    question: str = Field(min_length=1, max_length=160)


@app.post(prefix + "/ask", dependencies=[Depends(match)])
async def ask(body: Question, user=Depends(fan)):
    s = await current()
    q = body.question.casefold().strip(" ?!.")
    if q in ("league table", "league standings", "who leads the league", "who is leading the league"):
        table = await league_table(s)
        if not table or not any(t["played"] for t in table):
            return dict(answer="No completed fixtures yet this season.")
        return dict(answer="League / " + " | ".join(
            f"{i}. {t['name']}: {t['points']} pts from {t['played']} games"
            for i,t in enumerate(table, 1)
        ))
    if q in ("next match", "who plays next", "next fixture", "which teams play next"):
        plan = s.get("season")
        if plan:
            i = s["cycle"] - plan["first"] + 1
            if i < len(plan["games"]):
                a, b = plan["games"][i]
                return dict(answer=f"Fixture {s['cycle'] + 1}: {a} bat first against {b}.")
        return dict(answer="Next season fixtures are drawn at the rollover.")
    historical = re.fullmatch(r"(?:match (\d{1,8}) result|who won match (\d{1,8})|result of match (\d{1,8}))", q)
    if historical or q in (
        "last match result",
        "who won the last match",
        "what was the last match result",
    ):
        cycle = s["cycle"] if s.get("result") else s["cycle"] - 1
        if cycle < 1:
            return dict(answer="The first match is still in progress.")
        if historical:
            requested = int(next(g for g in historical.groups() if g))
            if not 1 <= requested <= cycle:
                return dict(answer="Choose a completed match from Results.")
            cycle = requested
        first, chase = await scorecards(cycle)
        margin = " by " + chase["margin"] if chase.get("margin") else ""
        return dict(answer=(
            f"Scorecard / Match {cycle}: {chase['result']}{margin}. "
            f"{first['team']} {first['runs']}/{first['wickets']}, "
            f"{chase['team']} {chase['runs']}/{chase['wickets']}."
        ))
    card = ai.scorecard_answer(body.question, s)
    if card:
        return dict(answer="Scorecard / " + card)
    rows = await pool.fetch(
        "select data from balls where match='demo' and cycle=$1 and seq<=$2 order by seq",
        s["cycle"],
        s["seq"],
    )
    async with ai_slots:
        return dict(answer=await ai.ask(body.question, s, [r["data"] for r in rows]))


@app.get(prefix + "/summary", dependencies=[Depends(match)])
async def summary(user=Depends(fan)):
    last = await pool.fetchrow(
        "select cycle,seq,data from balls where match='demo' and data->>'end'='true' order by seq desc limit 1"
    )
    if not last:
        raise HTTPException(404, "First innings still in play")
    key = "summary:" + str(last["seq"])
    saved = await cache.get(key)
    if saved:
        return json.loads(saved)
    async with ai_slots, pool.acquire() as db:
        rows = await db.fetch(
            "select data from balls where match='demo' and cycle=$1 and seq<=$2 and data->>'innings'=$3 order by seq",
            last["cycle"],
            last["seq"],
            str(last["data"]["innings"]),
        )
        report = await ai.summarize([r["data"] for r in rows])
    await cache.set(key, json.dumps(report), ex=1800)
    return report


@app.get(prefix + "/alerts", dependencies=[Depends(match)])
async def push_key():
    return {"key": alerts.public_key()}


@app.post(prefix + "/alerts", dependencies=[Depends(match)])
async def enable_alerts(body: alerts.Subscription, user=Depends(fan)):
    await alerts.subscribe(pool, user["id"], body)
    return {"enabled": True}


@app.post(prefix + "/alerts/remove", dependencies=[Depends(match)])
async def remove_alerts(body: alerts.Endpoint):
    # Possession of the private push endpoint suffices to opt out after logout.
    await pool.execute("delete from wicket_alerts where endpoint=$1", body.endpoint)
    return {"enabled": False}
