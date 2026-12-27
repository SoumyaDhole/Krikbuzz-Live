# Decisions

- Keep one simulated game, demo, across cycles. Each innings allows five overs, five wickets, six batters. Wides and no-balls add one extra with no legal delivery. No free hit, byes, DLS or bowlers. Strike rotates on odd bat runs and at over end. A chase stops at target. The next delivery starts the next innings or game. Sequence continues.
- The row holding the state is also the clock. A service restart produces one due delivery then resumes normal cadence. Administrative simulation forces one delivery and moves the due time.
- Predict the next unopened over. One-based innings and overs. Incomplete final overs earn no points. The next innings becomes predictable during the final scheduled over. Early chase completion can leave unplayed picks unscored. A fresh game starts a new board.
- Use asyncpg for live transactions and SQLAlchemy with Alembic for deployment migrations. Keep the instance small with two workers. Each worker can open 12 application and 3 meter connections. One worker owns each locked tick or job.
- Render React text nodes. Fan names are public. A signed token contains the database ID and expiration. Read the role from the database every time. Use local peer auth and leave secrets under the service account.
- Keep an AI job in every delivery. Bound model wording by rejecting any phrase outside the event vocabulary. Optimize for correct facts and a small token budget. This limits stylistic variety. Recaps ask the model to rank three stored highlights. Ask routes normalized questions, then formats verified data. All unsupported prompts are refused.
- Use standard browser speech recognition where available and opt-in wicket notifications while the page is running. A service worker caches the public shell. Only the recent score feed is cached for offline display.


## Follow-up checks

The score snapshot persists each current innings batting card. Wides and no-balls are team extras. A wicket is a legal delivery with no bat runs. The scoring transition copies the previous card and creates a fresh entry for the current batter. The first upgraded tick rebuilds legacy cards from current-innings records. measure.py independently groups delivery facts by cycle, innings and player, then checks each stored card and totals. Older raw deliveries remain available.

In-page notifications supplement service-worker push when the browser cannot register. Subscription storage is restricted to two devices per fan. Delivery runs in a bounded, best-effort queue after the simulator commits. Expired records are ignored and unreachable endpoints returning 404 or 410 are removed. An alert older than 20 seconds is discarded. A process restart can lose queued alerts. Live delivery replay remains authoritative. Conversation data and auth headers stay out of notifications. The app sends subscription data only to allowlisted browser services. Server notification records expire by the end of January IST.

## Budget transactions

Workers share a transaction-scoped advisory lock while checking and reserving provider capacity. Each attempt has an identity in usage_log. A charged column selects reported neurons or the fallback input/output estimate. Alembic revision ai_daily backfills daily totals in UTC and installs the transaction trigger. Every ledger insert and successful settlement adjusts the same UTC row. The API reads the daily key instead of re-summing historical requests. A timeout leaves the failed reservation intact. To audit the ledger, compare ai_daily.total with sum(charged) and ai_daily.interactive with sum(charged) filtered on non-ball rows for each UTC day. The ledger is append/settle only. Any future retention migration must preserve those totals.

## Round 1 scoring scope

Each fielding side now uses five distinct bowlers in roster order for five overs. Simulated wickets are credited to the bowler. The strike rate card uses legal balls under the existing simplified extras model. The live cards and the previous innings fit a single match timeline. A tournament requires durable scheduling and per-team result and prediction identities across cycles. Defer that migration until a separate upgrade and rollback rehearsal can preserve demo history and leaderboard settlement.
