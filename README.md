# Krikbuzz Live

[Open the public match](https://krikbuzz.13-233-154-255.sslip.io/) · [Health](https://krikbuzz.13-233-154-255.sslip.io/api/health) · [Acceptance evidence](TEST_MATRIX.md) · [Walkthrough](WALKTHROUGH.md)

An always-running simulated cricket match. Watch without an account. Use Sign in → Create account with a unique email, a public display name and a password of 8–128 characters. Use a new disposable fan for evaluation. Email verification is outside this demo. No shared credential is needed. Scores and public chat are visible to all visitors.

## Demo

Pune Kites face Goa Tide in two five-over innings. A new cycle starts after a result. Sequence numbers continue across cycles. Pick the **next** over before it starts. Exact predictions earn 10 points, adjacent predictions earn 3, others earn 0. Settlement requires a complete over. Extras count. See [simulation rules](DECISIONS.md).

Open Commentary for generated lines, Fan chat for moderated messages, or Ask AI for the five supported queries and the latest completed innings recap. Audio input depends on browser speech support. The offline view shows a saved score and time.

## Browser features

The current innings batting table shows runs from the bat, legal balls faced and dismissal status. Use Tab to focus the delivery feed. Disconnect for a few deliveries and restore the network to watch the browser repair its sequence from REST before resuming native WebSockets. Save this site as an app on supported platforms for the offline scorecard. The timestamp identifies the saved copy.

For wicket alerts, sign in, select Wicket alerts and grant notification permission. **Push on** indicates a browser subscription. **Tab alerts on** indicates the browser could not register with a push provider. Keep that tab open. Press the same button to opt out. Voice requires a supported speech recognition API and microphone permission, and may use the browser's cloud recognition service.

## Reproduce

Use Python 3.12, Node 22, PostgreSQL and Redis. Run from the project root. Existing hosts use the peer-authenticated ubuntu role. For development create a separate local role and database owned by your OS user. Create a private environment outside Git using .env.example. Set a high-entropy JWT secret and the Cloudflare values. Use UTC on the database. Export these variables into the application environment.

~~~sh
uv venv --python 3.12
source .venv/bin/activate
uv pip install -r requirements.txt
alembic upgrade head
npm ci
npm run build
uvicorn server:app --host 127.0.0.1 --port 8311 --workers 2
~~~

Serve dist through nginx using nginx.conf as the production example. Adjust hostname, certificate paths, upstream and static root for your host. Use HTTPS and WSS on the same origin. The server requires PostgreSQL, Redis and JWT_SECRET. Real model credentials are required for AI. The score clock is independent of AI.

### Optional Web Push deployment

Run the following once in a new installation. The service account needs read access to the key.

~~~sh
umask 077
python - <<'PY'
from pathlib import Path
from py_vapid import Vapid
path=Path.home()/'.config'/'krikbuzz-live'/'webpush.pem'
path.parent.mkdir(parents=True,exist_ok=True)
if not path.exists():
    k=Vapid()
    k.generate_keys()
    k.save_key(str(path))
PY
~~~

Set VAPID_FILE to the private PEM path outside this repository. Set VAPID_SUBJECT to the HTTPS service origin. Use the same signing identity on both workers. Bounds, delivery lifecycle and the measured browser limitation are in DECISIONS.md and TEST_MATRIX.md.

## API

All match routes below use the prefix `/api/matches/demo`. Public signup always assigns a fan role. Supply the returned token as `Authorization: Bearer <token>` to access fan operations. Tokens expire after 24 hours. Sample requests below use disposable example values.

| Method and route | Data or response |
|---|---|
| GET /api/health | {"status":"ok"} while the score is fresh |
| POST /api/auth/signup | {"name":"Demo fan","email":"fan@example.invalid","password":"choose-a-unique-value"} returns token and user |
| POST /api/auth/login | email and password return token and user |
| GET /api/matches | Array with demo, current state, upcoming triple, last 30 deliveries and chat |
| GET /balls?since=100 | {"balls":[...]} inclusive of all committed records from 101 to the snapshot high-water mark |
| POST /predictions | {"innings":1,"over":2,"bucket":"6-10"} with optional cycle to reject stale pages. Buckets 0-5, 6-10 and 11+. Duplicate or locked returns 409. |
| GET /leaderboard | Top 50 by cycle points, fan ID breaks ties |
| POST /chat | {"text":"Nice play!"} up to 180 characters. Abuse 422, sixth accepted-message attempt within 10 seconds 429, unavailable moderation 503 |
| POST /ask | {"question":"Score"} returns {"answer":"..."}. Also supports top scorer, wickets, run rate and last ball. |
| GET /summary | Authenticated recap with summary and highlights |
| POST /simulate | Admin bearer only. Advances one delivery. |

GET /alerts returns a public application key. POST /alerts registers the signed-in browser subscription using endpoint and keys. POST /alerts/remove opts out by private endpoint. Keep subscription URLs private.

Native `/ws?matchId=demo&since=100` returns JSON with type ball and seq 101 onwards. Read runs, wickets, innings, over, overs, legal, rate, event, player and cycle. Extras are wd and nb. W denotes a wicket. A line can be pending. Commentary updates attach by seq. Chat uses message id. Leaderboard carries leaders. Only balls move the cursor.

## Checks

~~~sh
# With TEST_DATABASE_URL set, tests include isolated PostgreSQL schema checks.
python -m pytest -q
npm test
npm run build
export LIVE_URL=https://krikbuzz.13-233-154-255.sslip.io
python load_test.py
~~~

For authorized integration runs, verify.py and npm run e2e create synthetic fan records, picks and chat. Install the Playwright Chromium binary if missing. Run audit_live.py and measure.py on the host with local database access. admin_check.py is a controlled host-only check. It creates a short-lived admin identity, authorizes one delivery, then removes the disposable identity. Keep service environment files private. A reviewer can demonstrate fan denial from any new fan session.

## Ownership

The participant directed the product and supplied the requirements, existing infrastructure and provider choice. Codex generated the implementation, deployment configuration, tests and documentation, and operated this release. The participant reviews the source and handles the walkthrough and submission personally. See [architecture](ARCHITECTURE.md), [checkpoint log](PROJECT_STATUS.md) and [delivery report](REPORT.md).
