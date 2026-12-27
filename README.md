# Krikbuzz Live

[Open the public match](https://krikbuzz.13-233-154-255.sslip.io/) · [Health](https://krikbuzz.13-233-154-255.sslip.io/api/health) · [Acceptance evidence](TEST_MATRIX.md) · [Walkthrough](WALKTHROUGH.md)

## Five-over league / public build aa1cd24

[Release](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/aa1cd2455f864bcc1df5529a762beddb30683ab7) | [Production report](REPORT.md) | [Test record](TEST_MATRIX.md) | [Personal walkthrough](WALKTHROUGH.md)

- Open **Live** for the batting side, chase, pair, bowler, partnership, over strip and newest delivery. Commentary can arrive after the score. Listen live starts spoken updates. Stop audio cancels them. Reading a single line also requires a user action.
- Open **Scorecard** for boundaries and wickets, over comparisons, partnerships, dismissals, batting and bowling. During a chase you can return to the first innings. Open **Results** for the last five fixtures. **League** shows the season draw, squads and a results-derived table. Earlier games retain the names logged at the time.
- In **Predict**, check the match and innings before entering the next over. **Ranks** gives your personal match position and public top 50. Six squads play fifteen games per season. Fan rankings reset at the next fixture. The team table lasts for the season.
- Open **Chat** for moderated conversation. Simulated reactions are labelled. Demo accounts and messages from QA are test traffic. In **Ask AI**, try Batting pair, League table, Next match, or “Match 427 result”. **Recap** opens the innings highlights tool. Sign in and select Innings recap to request the latest completed innings.
- All match activity is simulated. The server keeps one active match ID, demo, across all fixtures. The schedule is stored at the first delivery of each new season. The six-player rosters use five wickets per innings. Win earns two table points, tie one each and loss zero. Ties in points sort by wins then name.

### Additional read routes

Under /api/matches/demo, GET /league returns the current saved schedule and points table. GET /moments/{cycle} returns committed boundaries and wickets in sequence order. GET /results/{cycle} returns both completed innings. GET /my-rank requires a fan token and returns cycle, rank and points. An unsettled fan receives null rank. Existing evaluator routes are described below.

An always-running simulated cricket match. Watch without an account. Use Sign in → Create account with a unique email, a public display name and a password of 8–128 characters. Use a new disposable fan for evaluation. Email verification is outside this demo. No shared credential is needed. Scores and public chat are visible to all visitors.

## Match centre

Six fictional sides play one five-over fixture at a time. Every team has six players and five wickets. Follow SIMULATED CRICKET and the match number above the score. The ball marker shows the over and the number of legal deliveries. The innings target includes the extra run needed to win.

## Demo

Follow a five-over simulation in match demo. The two sides play one innings each and the next match follows automatically. The score strip shows the batting pair and bowler for the next delivery. A chase adds the target, remaining balls and required rate. Open First innings scorecard during the chase to compare both cards.

Pick a total for the match, innings and over printed above the three buttons. A wide or no-ball locks the pick. Exact earns 10 points, a neighbouring range earns 3 and the other range earns 0. A short final over is unscored. In the score, 2.4 overs means two complete overs plus four legal balls. Sign back in to recover recent picks on another device. Recent picks show up to two outcomes. A settled over outside the 30-delivery feed shows stored points. An over that never starts earns no points. The leaderboard resets each match.

Read the over strip for the running over total. A no-ball gives a free hit until the next legal ball unless the innings ends. Open Batting to check extras or expand Fall of wickets to see each dismissal, score and over. A second card is available during the chase. The simulation has five wickets per side and no run-outs.

Open Recent results below the leaderboard for the last five completed games. The first figure is the first innings total. The second shows chase runs and wickets lost. Live batters show runs (legal balls), and the bowler shows wickets/runs conceded. This simulation uses a single penalty run for each wide or no-ball.

## Browser features

In Commentary, select the read button to hear a completed line, or stop playback at any time. If a line is missing across more than twelve seconds of match time, its row indicates delay. In Ask AI, try Score, Wickets or Last ball. Try the partnership button and a player name followed by stats for an innings-specific answer. These answers are labelled Scorecard. The spoken answer button is optional. Fan chat shows local time beside the display name. The posted confirmation follows server approval. A rejected message stays in the input for editing.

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
| GET /results | Up to five finished simulated matches in descending order, including the winning margin where applicable |
| GET /my-picks | Bearer required. Returns up to four recent picks for the signed-in fan across the previous, current and upcoming matches. Responses are private and excluded from caching. |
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


## Completed matches

In this build, open Recent results and select View scorecards under a completed match. Both innings show team totals and stored player figures. Close the disclosure to continue following the live score. Only opened matches request data. Archived cards need connectivity on first access.

GET /api/matches/demo/results/{cycle} takes the positive match number in Recent results. It returns an array of two final delivery snapshots in innings order. An unfinished or unknown match returns 404.


## Commentary recovery

Commentary includes the match number on deliveries from the previous game. When a line stays delayed, the live client checks for saved commentary automatically. A fan can keep reading or switch tabs while the score moves on.

## Predictions, chat and recent results

Read the current over strip for legal balls and the prediction panel for the upcoming match, innings and over. A wide or no-ball can leave a new over at zero legal balls while already closing entry. A correct range earns 10 points, a neighbouring range earns 3 and the remaining choice earns zero.

Open Fan chat after reconnecting to refresh the last 40 approved messages. In Ask AI, sign in and choose Last match result. The answer gives the completed match number, both scores and the recorded result. Tied top scorers share the lead.

## Over totals and rankings

Open **Over by over** above the batting table for the runs and wickets in each over and the total after it. A partial row shows legal balls out of six. Archived innings recorded before this feature can lack the breakdown. In Ask AI, try Extras, Boundaries and, during a chase, Chase. Scorecard replies use committed figures. Sign in before choosing an upcoming range. Leaderboard movement compares the latest two top-50 updates for the same match. An unfinished over has no award.


## Connection status

A twelve-second gap in score deliveries changes Live to Reconnecting even when fan messages keep arriving. The saved score shows the last delivery time. Predictions pause while the client checks the missing sequence. Live returns after a new delivery or a successful catch-up following that stall. See [browser verification](TEST_MATRIX.md).


## Partnerships

Open **Partnerships** above Batting to see each pair's runs and legal balls. The team gets a run on a wide or no-ball. Neither advances the ball count. A dismissal closes the stand and identifies the departing batter and the bowler. A partner who never faced a delivery appears with zero balls. During a chase, open the first innings card to compare pairs.

Sign in and select **Ask AI > Best partnership** to see every pair tied for the highest runs in the current innings. The server reads the stored scorecard directly. Older completed cards can lack partnership history.
