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

## Round 1 / 27 December 2026 IST

Deployed [application 3b6e542](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/3b6e5427033a7cb2eeb52cff6cb293ded37a3576). Verified GitHub checks and public health. Host file comparison matched the staged build. The release directory under the project operator home is release-3b6e542 with private pre-release database and code backups. No schema change. Roll back assets and Python together, preserving committed delivery history. The old service does not update bowling fields. Reconstruct the active innings from events before upgrading again after an old-code rollback.

Read [TEST_MATRIX.md](TEST_MATRIX.md) for the local and public runs. PostgreSQL tests passed twice, the two-worker deployment resumed at 9401, 50-client check passed and all five public browser cases passed. One rollout interval exceeded three seconds. A disposable test database was removed. Billing runway, physical push and microphone validation remain open. Preserve the stable match ID and sequence when considering season support. No submission. Check the portal deadline before further release work.

Final round sample at sequence 9502. All 102 post-switch deliveries had lines, maximum consecutive interval after the first upgraded delivery was 2.8153 seconds and the service showed zero logged application errors during that window. AI ledger 719.058 total and 3.130 interactive UTC. The local archive, host source and nginx entry page were compared before handover. Restore from the raw deliveries if a legacy upgrade ever disagrees with the committed innings. Run the audit in the service environment and confirm provider activity and AWS credit expiry before any new tournament migration.

The operator profile passed a strict SSH host check and GitHub authentication. The AWS CLI returned NoCredentials. No AWS billing detail was accessible in this round. At 9536 all commentary was present and 102 post-release player and event correlations passed. The narrative report and checks live in a separate documentation revision. Application commit 3b6e542 is the deployment reference.

## Round 2 / 27 December IST

Active application [ec16cc9](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/ec16cc9e9bb5b2071d0f451be7a05a0ec9b39efc). The parent added two read routes, restored picks, current figures, recent results and chat times. The second release merged approved replies with broadcasts and history, added posting feedback and tested independent fans. Both application checks passed on GitHub. The public build matched the uploaded files. All 24 PostgreSQL tests, five frontend tests and five final browser cases passed. Final 50-client WSS and HTTP sequence check passed with ten reconnects. See the test matrix for actual bounds, failed setup attempts and billing limits.

The private round2 directory on the designated host holds the pre-release dump, original backend and both prior HTML versions. Restore the prior entry page with its retained assets for a frontend rollback. Restore the prior server alongside the older entry only if reverting the API, then restart the project service and compare sequence and health. No schema migration on production. The disposable database was empty after testing and removed. Last continuity window 9781 through 9907, zero intervals above three seconds. All lines through 9916 subsequently present. AWS session expired. Local recovery timer active. Confirm owner billing and signed-in competition status. The entrant handles submission and the personal walkthrough.

## Round 3 / 27 December 2026 IST

Application [177bf3c](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/177bf3c) is live. [baa89c2](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/baa89c2) adds the operator audit and external check. See the latest acceptance matrix and delivery report. Read the blueprint and this file before resuming. No new schema. The database and prior server, score engine, HTML and service worker were backed up privately in the operator's round3 directory. To revert, restore the two Python files together and restart the app service, then switch back to the prior entry page and worker with the retained assets. Keep the event log. Restoring the dump would lose intervening commits. Compare the latest seq and live health after any change.

First upgraded event 10160. The free hit, extras and fall of wickets passed independent recounts. A disposable database was removed after the tests. Keep the two-team demo until team identities can be versioned across replay, picks and historical scorecards. The public check ran manually on GitHub. Confirm future scheduled runs and verify billing in the owner's account. The participant handles deadline verification, personal walkthrough and submission.
