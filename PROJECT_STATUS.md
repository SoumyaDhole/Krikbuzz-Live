# Krikbuzz Live | 27 December 2026 IST

Read Krikbuzz_Live_Codex_Blueprint.md before resuming. Participant leads and owns the work. Codex authored the implementation, operated the EC2 deployment, reviewed code and ran the checks. Copilot CLI unavailable. Participant review, personal walkthrough and competition submission are reserved for the entrant.

- Confirmed empty main, authenticated GitHub from the Windows user profile and created the public repo. AWS CLI session expired. SSH worked.
- Installed PostgreSQL, Redis and nginx on the designated instance. Database and cache listen locally. Added a Let's Encrypt certificate, two ASGI workers, supervised boot and a timer for stale-score recovery.
- Deployed scoring, replay, prediction settlement, auth, AI, chat and React. First batch commentary probe invented events. Switched to one validated generation per delivery. First tool prompt refused every supported question. Revised routing passed five live comparisons with PostgreSQL.
- Verified HTTPS, public WSS, simultaneous clients, reconnects and service restart. Checked admin authorization using a short-lived test identity removed in the same script. All five unit checks passed locally. Browser checks caught a chat-to-Ask race. Disabled question chips while a request is outstanding and both viewport runs passed again.
- Added provider-reported usage metering and checked the live recap for three distinct plays. Offline reload and reconnect verified. Check TEST_MATRIX.md for samples and limits.

Monitoring uses systemd locally and scheduled public checks through 31 January. Verify the AWS credit expiry and current balance in billing once the profile is refreshed. No competition submission.


Final verification. Deployed 378a97de08e47e78cc52dba7bc194a62b9a82799. 50-client sample maximum 106 ms. Redis worker split confirmed with OS sockets. Live leaderboard agreed with REST. All first 451 lines committed at sample. Host checks active. AWS CLI remains expired. Report and draft in REPORT.md.
