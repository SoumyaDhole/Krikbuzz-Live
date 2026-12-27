# Krikbuzz Live | 27 December 2026 IST

## Championship handover / 27 December 2026 IST

Production runs [aa1cd24](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/aa1cd2455f864bcc1df5529a762beddb30683ab7) on the existing EC2 address. Both [checks](https://github.com/SoumyaDhole/Krikbuzz-Live/actions/runs/52142236212) and [branch CI](https://github.com/SoumyaDhole/Krikbuzz-Live/actions/runs/52142236428) passed. The following main commit records the handover. Earlier preview and fixed-team entries are historical. [Acceptance](TEST_MATRIX.md) | [Checklist](REPORT.md) | [Rehearsal](WALKTHROUGH.md)

Started from a clean checkout at f99ea9d, matching remote main. The latest branch already included the earlier work. SSH with strict host-key checking, API, private backup and PostgreSQL tests succeeded. Shipped league and commentary server code first. Switched nginx after browser inspection, then verified and released the private ranks, moments and improved AI. Static assets were staged before atomic HTML replacement. Confirmed final asset hashes and line-ending-normalized ai.py, score.py and server.py against the application. No schema migration. Season one began at cycle 427. Fixture 427 to 428 changed opponents. All earlier results and picks remain stored.

### Recovery

Private folder ~/champ19/backup on the operator host holds the prior live and static trees and db.dump. pre-final.dump was taken before the subsequent rank and highlights release. Both dumps could be read through pg_restore. A full restore drill is outstanding. ~/champ19/rollback holds compatible first league modules. ~/champ19/prequota holds the preceding commentary version.

1. Preserve the current cursor and a fresh private dump. For browser failures restore index.html and sw.js together from backup/static by atomic renames. Both sets of hashed assets remain installed.
2. For server recovery use the league-compatible Python set in rollback with an earlier compatible client. Retain the schedule-aware scorer. The original two-team scorer can assign incorrect names to an active league match. Avoid any in-place database restore or history truncation.
3. Stage modules together under the existing service account. Use HUP on the main uvicorn supervisor. Check both worker connections, health, delivery progression, cohort replay, cards and AI backlog. A separate isolated database is required to rehearse full restore.

The AWS session expired. Credit coverage through January remains open. The local recovery timer and daily public probe remain enabled. The owner handles the signed-in portal, submission and personal walkthrough.

### Monitoring snapshot

The last provider sample measured 27.1439 neurons across 157 ball requests during 118 deliveries. This includes provider retries. The local ledger protects a conservative reservation. Use measure.py from the host staging tree for the upgraded phrase checks. Sustained retries can consume interactive headroom. Current account totals require owner dashboard access. The AWS CLI returned an expired session. The first backups and snapshots remain private. The deployment did not change instance type, IP, domain, hosted model or paid services.

## Earlier checkpoints

The following sections describe prior builds. Use the championship section above for current release decisions.

## Release checkpoint · 27 December, 21:19 IST

[Live](https://krikbuzz.13-233-154-255.sslip.io/) | [Public application 2ec2a3a](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/2ec2a3ae82e208c8785f14ed56650ff472cc2d6b) | [Checks](https://github.com/SoumyaDhole/Krikbuzz-Live/actions/runs/52132920107) | [Acceptance record](TEST_MATRIX.md)

This checkpoint supersedes the preview and SSH blockers below. All pending branch tips are ancestors of the release. Staged the tested Python files and Vite build, installed versioned assets, restarted krik once, checked the archive and progression, then replaced the worker script and HTML via atomic renames. No database migration. Public main fast-forwarded from f31b5d2. The documentation commit follows the application.

The private operator directory ~/release-final19/backup holds a PostgreSQL custom dump, live source and nginx static tree. Verified the dump by streaming pg_restore to /dev/null. A complete restore rehearsal remains open. For rollback pre-stage the previous ai.py, score.py and server.py from backup/live, validate against the newest innings, restore the three modules together and restart krik. Verify health and progression, then restore backup/static/sw.js and index.html via same-directory renames. Keep both asset sets and the production database. Check replay from the last cursor and the health timer. A later upgrade must rebuild any intervening legacy innings state from ordered events.

Review the signed-in deadline immediately. Public rules and entrant blueprint differ. Billing runway and device checks remain open. Keep the continuous two-team demo. A league requires durable fixture identities across replay, predictions and historical cards. Participant review and submission pending.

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


## Round 4 / 27 December 2026 IST

[Candidate 6507b14](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/6507b148e4232403331043af104f8110d5dea791) on round4-scorecards passed PostgreSQL CI. Production application remains the Round 3 release per the operator checkpoint. The first strict SSH session verified the running service and two source hashes. Subsequent port 22 connections timed out while HTTPS and WSS continued. AWS CLI reports an expired session. Confirm the project URLs and authorized SSH connectivity before release. See TEST_MATRIX.md for the public checks and candidate fixture run.

Resume from the branch. Check origin/main for drift, confirm running hashes, take a private backup of server.py, HTML and static assets and verify a database dump before rolling out. No migration. Start the API before switching the entry page. Compare both completed innings to ordered replay and run the seven browser cases including the new archive case. Verify cadence, UTC usage, worker health and 50-client replay. For rollback restore the previous entry page and server from the release backup, keeping all committed deliveries. No production changes or submission in round 4.


## Round 10 / 27 December 2026 IST

Resumed the Round 4 working tree. No intervening round checkpoints were present. Main was f31b5d2. Branch round10-commentary contains the scorecard candidate and [commentary recovery](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/b405e6c30fda06fd180294cdbf3346c00a87545a). [CI passed](https://github.com/SoumyaDhole/Krikbuzz-Live/actions/runs/52080298937). See TEST_MATRIX.md for browser fixtures, public load, API and grounding evidence. Public service advanced through 14737. Last recorded deployment 177bf3cfd65add53c777cd7d016eda768ff5d713. Port 22 timed out on repeated checks. AWS CLI had no active identity. No production writes beyond authorized synthetic fan tests. No rollout or submission.

Resume with pinned SSH and the owner's AWS billing session. Follow the Round 4 backup and rollback steps, including the matching server and client. Run all eight Playwright cases on an integrated build, compare archived totals to replay and check ledger, workers, health and latency. Recheck the signed-in deadline and entry state personally.

## Round 11 / 27 December 2026 IST

Read the blueprint and prior checkpoints. Public [demo](https://krikbuzz.13-233-154-255.sslip.io/) healthy. Last recorded deployed application [177bf3cfd65add53c777cd7d016eda768ff5d713](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/177bf3cfd65add53c777cd7d016eda768ff5d713). The archive probe returned 404 for completed match 252. Remote main still f31b5d2. [Candidate](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/1ec4dc3031c0fe629e748665700721a0eff437ef) on round11-reconnect includes the Round 4 and 10 work. [Application CI](https://github.com/SoumyaDhole/Krikbuzz-Live/actions/runs/52081958651) passed, including 27 Python tests. [Operator checks](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/01de91c668a02ba0428295d5e9f45437afae9866) extend the snapshot probe and tie audit. See TEST_MATRIX.md for evidence.

SSH to the project IPv4 timed out on port 22, including the pinned host check. The existing AWS CLI session expired. The host ledger, backups, live hashes and billing need operator access. No deployment, service restart, schema changes or competition submission. Authorized synthetic fan activity used the existing public app. The daily monitor and local recovery timer have prior evidence. Confirm scheduled runs and worker health after access returns.

For resumption check the pinned project host, upstream branch and active hashes. Follow the Round 4 private backup and rollback instructions for server.py, ai.py and matching static files. Deploy the API before changing the entry page. Verify archive cards, Last match result, live moderation, ledger, nine integrated browser cases and ordered public replay. Preserve the PostgreSQL log across rollback. No season migration. Check the signed-in event deadline before release.

[Candidate operator CI](https://github.com/SoumyaDhole/Krikbuzz-Live/actions/runs/52082714345) passed with PostgreSQL, 28 Python tests in 2.38 s, eight frontend tests and production build. The [manual public check](https://github.com/SoumyaDhole/Krikbuzz-Live/actions/runs/52082728042) passed with ordered replay 15181 through 15183 at 08:40 UTC. The previous manual run 52082692150 exercised the original probe.

## Round 12 / 27 December 2026 IST

[Public match](https://krikbuzz.13-233-154-255.sslip.io/) / [Repository](https://github.com/SoumyaDhole/Krikbuzz-Live) / [Recorded deployment](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/177bf3cfd65add53c777cd7d016eda768ff5d713) / [Round 12 candidate](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/da7c1b977fcbc63c3283d6de58ff3ae42b26a4cd) / [Application checks](https://github.com/SoumyaDhole/Krikbuzz-Live/actions/runs/52085105620) / [Manual public probe](https://github.com/SoumyaDhole/Krikbuzz-Live/actions/runs/52085292630)

Started at 619d463. Candidate branch round12-fair-play includes the pending Rounds 4, 10 and 11 and the new score, Ask and prediction changes. Remote main was f31b5d2. [Evidence](TEST_MATRIX.md) records PostgreSQL, Windows TLS and browser runs. GitHub checks and the manually dispatched availability workflow passed. Public HTML and health succeeded. The last recorded deployment remains 177bf3cfd65add53c777cd7d016eda768ff5d713. Public match detail returned 404. Host access, backup, hashes and daily usage remain blocked by SSH timeout and expired AWS login. No change to infrastructure, production release or submission. Public synthetic test accounts, picks and approved QA chat were created.

Resume with the authorized operator session and strict host pin. Check service hashes and database revision, take a private verified dump and preserve server and static files before any switch. Candidate changes since the live checkpoint affect server.py, score.py, ai.py and the built static tree. Keep old assets, switch both workers to the same build and verify the API before switching the entry page. Recheck the simulation, receipts, replay, archived cards, award cursors, browser suite, ledger and Redis on the host. Roll back code and entry page together if needed. Keep committed historical balls and use their stored events for replay. No new schema. Confirm the event window and participant entry on the signed-in portal. Defer the league until fixture identity can survive squad changes and season rollover.

## Round 13 / 27 December 2026 IST

[Match](https://krikbuzz.13-233-154-255.sslip.io/) / [GitHub](https://github.com/SoumyaDhole/Krikbuzz-Live) / [Last recorded release](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/177bf3cfd65add53c777cd7d016eda768ff5d713) / [Candidate](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/da14e86da03853a5bb0e776b69a3f8f1c7223d93) / [Checks](https://github.com/SoumyaDhole/Krikbuzz-Live/actions/runs/52086643105)

Resumed 122f089 on round13-stalled-feed. Remote main f31b5d2. Candidate da14e86 includes Rounds 4 and 10 through 12. Its browser detects a silent delivery socket, disconnects stale callbacks and checks for score progress. [Test evidence](TEST_MATRIX.md) includes public load, replay, authentication and hosted answers plus candidate CI and browser results. Daily availability schedule on main covers January. Scheduled execution and continuity still need observation.

SSH to the designated project IP timed out on port 22 under strict host verification. AWS STS found no active credentials. Public health and delivery progression passed. Public archive still returned 404. Production hashes, backup and current quota ledger require access. Production remains at the last operator checkpoint pending verification. No deployment, restart, infrastructure edit or contest submission.

Resume with the pinned project host and owner billing session. Follow Round 12 backup and rollback instructions. Publish hashed assets first, confirm the matching API on both workers, then switch HTML and sw.js together. Check offline cache v4 and the archive against the actual installed API. Retain old hashed assets for the previous worker. Preserve committed history. Confirm participant deadline in the signed-in task.


## Round 14 / 27 December 2026 IST

[Live match](https://krikbuzz.13-233-154-255.sslip.io/) / [Repository](https://github.com/SoumyaDhole/Krikbuzz-Live) / [Last recorded deployment](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/177bf3cfd65add53c777cd7d016eda768ff5d713) / [Candidate](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/d3bd054f82fd36ef37c72481cf819ca87509c421) / [Passing CI](https://github.com/SoumyaDhole/Krikbuzz-Live/actions/runs/52088416238)

Resumed 3dda2ef and confirmed upstream main f31b5d2. The round14-partnerships branch includes Rounds 4 and 10 through 13. It adds delivery-derived partnerships, zero-ball partners and the best partnership question. [Evidence](TEST_MATRIX.md) covers 33 PostgreSQL-backed suite passes, ten frontend checks, both browser harnesses and the public timing sample. GitHub CLI returned 403. The public Actions run page displayed Success for d3bd054. Public health returned 200 and all settled lines in the audit matched. The production archive returned 404. Public state at 16286 lacked partnerships and overEnds. Last deployment reference comes from the Round 3 record.

Two strict SSH attempts timed out. AWS STS lacked credentials. Restore pinned access for release and check the owner session for billing. Recheck remote main, hashes, disk, UTC quota and service timer. Back up the database privately, verify its contents and retain existing code, worker, HTML and hashed assets. Review changes since 177bf3c together. Start the matching API workers before switching the HTML and service worker. The locked upgrade replays the active innings only. Verify the advancement and absence of gaps, the current pair, awards, both cards in a new completed match, hosted commentary and Redis worker split. Use the previous files together for rollback and retain all stored deliveries. No new schema revision.

The current daily public workflow is configured through January 31. On-host monitors, AWS runway and provider ledger need verification. SSH, a controlled restart and live release remain open. Competition review, portal deadline, submission and the personal walkthrough belong to the entrant.
