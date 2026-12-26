"""Run only on the host with local peer auth. The disposable fan has no known password."""

import asyncio, os, secrets, time
import asyncpg, jwt, httpx
from argon2 import PasswordHasher


async def main():
    db = await asyncpg.connect(os.getenv("DATABASE_URL", "postgresql:///krikbuzz"))
    # The token remains in memory and expires in 30 seconds.
    uid = await db.fetchval(
        "insert into fans(email,name,pw,admin) values($1,'API check',$2,true) returning id",
        secrets.token_hex(16) + "@example.invalid",
        PasswordHasher().hash(secrets.token_hex(40)),
    )
    try:
        token = jwt.encode(
            dict(sub=str(uid), exp=int(time.time()) + 30),
            os.environ["JWT_SECRET"],
            algorithm="HS256",
        )
        async with httpx.AsyncClient(base_url=os.environ["LIVE_URL"]) as c:
            path = "/api/matches/demo/"
            before = (await c.get("/api/matches")).json()[0]["seq"]
            response = await c.post(
                path + "simulate", headers={"Authorization": "Bearer " + token}
            )
            assert response.status_code == 200 and response.json()["seq"] > before
            print("authorized delivery", response.json()["seq"])
    finally:
        await db.execute("delete from fans where id=$1", uid)
        await db.close()


if __name__ == "__main__":
    asyncio.run(main())
