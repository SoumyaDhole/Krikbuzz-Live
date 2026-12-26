# Krikbuzz Live | 27 December 2026 IST

Read Krikbuzz_Live_Codex_Blueprint.md before resuming. Participant leads and owns the work. Codex authored the implementation, operated the EC2 deployment, reviewed code and ran the checks. Copilot CLI unavailable. Participant review, personal walkthrough and competition submission are reserved for the entrant.

- Confirmed empty main, authenticated GitHub from the Windows user profile and created the public repo. AWS CLI session expired. SSH worked.
- Installed PostgreSQL, Redis and nginx on the designated instance. Database and cache listen locally. Added a Let's Encrypt certificate, two ASGI workers, supervised boot and a timer for stale-score recovery.
- Deployed scoring, replay, prediction settlement, auth, AI, chat and React. First batch commentary probe invented events. Switched to one validated generation per delivery. First tool prompt refused every supported question. Revised routing passed five live comparisons with PostgreSQL.
- Verified HTTPS, public WSS, simultaneous clients, reconnects and service restart. Checked admin authorization using a short-lived test identity removed in the same script. All five unit checks passed locally. Browser checks caught a chat-to-Ask race. Disabled question chips while a request is outstanding and both viewport runs passed again.
- Added provider-reported usage metering and checked the live recap for three distinct plays. Offline reload and reconnect verified. Check TEST_MATRIX.md for samples and limits.

Monitoring uses systemd locally and scheduled public checks through 31 January. Verify the AWS credit expiry and current balance in billing once the profile is refreshed. No competition submission.


Initial verification. Deployed 378a97de08e47e78cc52dba7bc194a62b9a82799. 50-client sample maximum 106 ms. Redis worker split confirmed with OS sockets. Live leaderboard agreed with REST. All first 451 lines committed at sample. Host checks active. AWS CLI remains expired. Report and draft in REPORT.md.

## Follow-up, 27 December IST

- Independently confirmed EC2 class and region. AWS credentials remain expired.
- Added persisted batting cards, bounded Redis publication, explicit socket high-water replay, HTTP browser catch-up, isolated PostgreSQL contract tests, VAPID Web Push and an installable scorecard manifest. Alembic revision alerts is live. Browser summary now includes bearer credentials. The opt-in push API is live, provider enrollment unavailable in headless Chromium, tab fallback and synthetic service worker delivery tested.
- On EC2 13 Python tests passed. All five live Playwright flows passed. The initial external raw-clock timing attempt failed the lower bound. The calibrated external rerun passed with 50 simultaneous clients and ten reconnects. See TEST_MATRIX.md. UTC heartbeat, systemd service and daily checks active. Waiting on AWS login for current balance and expiry evidence.

Deployed release c825abad0e676358dc5ae5d1bdd2946de3f98ea6. Service, health timer, PostgreSQL, Redis and TLS proxy active. 985 contiguous deliveries, zero pending at snapshot, 357 batting cards and 17 settled picks checked, 691 metered ball calls. The Ask and recap live browser flow passed. Physical device push transport and actual speech remain device-dependent. Current AWS account credit amount and date require an AWS session. No competition entry was submitted.

## Daily AI ledger update

- Applied revision ai_daily on the demo, deployed the usage gate and reconciled the billable usage and interactive subtotals against the source records. Both matched. Fresh model-generated lines committed after restart. 14/14 server checks passed in isolated schemas on the project database.
- Observed all 1,075 stored deliveries had valid commentary, 447 batting records and 17 settled picks matched independent delivery aggregation. Latest deployment incurred a 3.191 s maintenance interval. Public health returned ok. User profile authentication is still expired on AWS. Monitoring and service recovery remain active.

Deployed application revision ee041192f28e87825844b72ea217248ee04baaf4. See migrations/versions/ai_daily.py, DECISIONS.md and TEST_MATRIX.md for the daily counter and reconciliation evidence.
