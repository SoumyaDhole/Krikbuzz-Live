# Live acceptance record

27 December 2026 IST. Samples on the deployed public HTTPS/WSS service. Counts below identify individual test windows. Test accounts are synthetic. See the blueprint for the actual rubric. Only the competition assigns points.

| Area | Available | Evidence | Verdict |
|---|---:|---|---|
| M1 | 10 | verify.py checked signup with an injected admin role, failed and successful login and fan simulation denial. admin_check.py confirmed the authorized route, delivery 263. | Pass |
| M2 | 12 | Score tests cover wides, no balls, zero legal balls, strike changes, wickets, legal overs and cycles. REST and SQL showed continuous sequence across service restarts. | Pass with maintenance exception |
| M3 | 20 | 50 simultaneous clients, 250 initial live receipts, 10 reconnects and ordered REST comparison. See timings below. | Pass in measured window |
| M4 | 15 | Three simultaneous identical picks returned 200, 409, 409. Invalid bucket 422 and late over 409. Recomputed 12 completed picks from deliveries with zero mismatches. Watched a 10-point socket update and confirmed the same entry via REST. | Pass |
| M5 | 10 | Six concurrent attempts from one fan returned five 200 and one 429. Separate live socket received all five IDs. Insult and three further abuse samples returned 422. Unknown match 404. Moderation timeout unit test refused publication. | Pass for sampled cases |
| M6 | 18 | Real hosted commentary, chat, Ask and highlights. All first 407 balls got validated lines. All five supported tools agreed with stored data in audit_live.py. Injection and weather requests refused. | Pass for sampled cases |
| M7 | 15 | Initial five Python tests, frontend unit check, production typecheck and build, Ruff fatal checks, two public Playwright viewport runs passed. Offline reload, online recovery, keyboard account creation, chat, pick and score checked. | Pass for listed checks |

## Repeatable timing measurements

Run load_test.py on the EC2 host against the public hostname. The client follows public DNS, TLS, nginx and WSS. The application stamps UTC immediately before delivery insert. Receipt uses the same host clock after decoding. This includes transaction work before publication. These measurements exclude geographic last-mile latency. The endpoint was also exercised separately from Windows.

- Latest 50 × 5 sample had median 38.8 ms and max 105.8 ms. The 40 uninterrupted clients had 520 samples across 13 deliveries with median 19.5 ms and max 105.5 ms.
- Ten sockets closed after delivery five, waited nine seconds and resumed with the last sequence. Every client reached the thirteenth delivery without an unexpected seq. REST agreed. Longest adjacent delivery interval in the sample was 2.826 seconds.
- A separate 20-socket check showed 15 and 5 established connections on different worker PIDs via ss. All received seq 413. Redis reported two subscribers.
- Service restart after 295 returned 296 and 297 on the first replay after startup. A wider window included a 3.029 second maintenance interval. Availability across full OS reboot, Redis outages and regional failures has not been load-tested.

## Inference and quality

Workers AI returned 15.3163 neurons for 118 measured commentary calls. At 2.75 seconds per delivery that projects to about 4,078 neurons per 24 hours. This projection covers successful commentary only. Mean measured time over 406 successful ball calls was 862 ms. There were five failed ball reservations in that sample. PostgreSQL had 406 lines at seq 407 and the final line arrived later. At seq 451, 451 lines were complete. The API usage ledger estimates calls that predated neuron capture or failed. At that snapshot the combined accounted amount was approximately 78 neurons including interactive work. Startup probes and other account activity are separate.

The first batch model experiment invented events. Single-ball generation now checks the player and allowed event wording. measure.py checked each settled line against its own record, replay continuity and pick settlement. The first Ask prompt failed routing. The revised fixed tool vocabulary passed all five checks. The moderator still relies on a probabilistic classifier plus local checks. False positives and missed abuse remain possible. Only supported English prompts resolve. Recap is constrained to a stored summary and three ranked highlights. First recap duplicated one play, then selection was revised and verified with three distinct sequence numbers.

## Bonus and limits

G1 verified across two workers on one EC2 machine. G2 verified on live stored innings. Offline scorecard passed Playwright reload. Web Push uses a private VAPID key retained on EC2 and allowlisted delivery providers. The headless browser selected tab-only alerts. A synthetic Chromium push invoked the production service worker and the test observed the requested notification title, score text and tag. Provider-to-personal-device receipt, OS display while closed and physical microphone capture remain unverified. Browser speech was tested with synthetic recognition input and the actual Ask endpoint. Large global crowds, provider outages, full-day free usage, DNS continuity and credit expiration remain open.

## Verification after deployment updates

- 13 Python checks on PostgreSQL. These include two competing ticks plus further concurrent callers, prediction locking, unapproved moderation rollback, 9 concurrent submissions producing 5 approvals and 4 limits, and delayed AI failure with recovery. Only isolated test schemas were created. The 1-second timeout around two committed deliveries plus replay succeeded with the provider stub still blocked. The first delivery was retried after failure and the generated line was linked to the original seq.
- Verified PostgreSQL records 1 through 837 and checked 209 batting snapshots, each independently reconstructed from all preceding deliveries of its innings. At that sample 837 lines were stored and 15 settled picks agreed with raw totals. The software rollout included an interval of 3.507 seconds. Two maintenance intervals above three seconds were observed across this larger sample.
- The live summary test first reproduced HTTP 401. The React GET helper had dropped the authorization header. After changing the header builder, login, voice-to-score and the recap with three stored plays passed. Keyboard signup and wrong-password recovery passed. The mobile and desktop tests, in-place offline replay, keyboard flow and synthetic push request passed together in a five-case Chromium run.
- The new replay test turns off network access for 8.9 seconds without reloading. It requires the actual REST replay and checks sequence coverage, ordering, uniqueness and live recovery. Reconnection after an offline page reload also passed.
- Latest EC2 sample on the batting-card version showed 250 deliveries to all 50 sockets in the first five events, with a maximum of 36.2 ms. Forty clients maintained a 13-delivery window with a 46.6 ms maximum. Play continued at a maximum interval of 2.802 s in that window.
- First external timing attempt used raw client UTC and returned a negative sample. The updated public load_test.py brackets EC2 UTC via five HTTPS health requests before and after the run. It compares the narrowest round trip from each group to the client monotonic clock. The maximum possible offset across both bounds is applied to every receipt. This assumes stable clocks between probes. Health JSON is unchanged. The server responds with a separate X-Score-Time nanosecond header.
- From Windows via the deployed public hostname the clock envelope measured 25.24 ms. For 50 sockets the upper median was 60.14 ms and upper maximum 95.97 ms over 250 observations. Across 520 observations for the 40 uninterrupted sockets the upper maximum was 613.26 ms. Ten clients replayed after nine seconds offline. REST and sockets agreed. Longest interval was 2.823 s. The last delivery was pending at that snapshot.
- Provider usage at the later sample recorded 81.3637 neurons for 627 commentary calls. About 4,077 per day at configured cadence. Retry, chat, summary, Ask and other account workloads add to this.

## AI budget concurrency, 27 December IST

The complete PostgreSQL run passed 14/14 after adding a quota regression. With 2,798 interactive neurons consumed, six parallel advisory-locked reservations permitted exactly one new chat attempt. The five other attempts stopped at the budget check. Timed-out transport retained the reservation. Commentary remained eligible. Reconciliation replaced the estimate with 0.13, the previous day stayed separate, and the total ceiling refused another attempt.

EC2 EXPLAIN ANALYZE showed the old query reading 1,192 usage rows in 0.965 ms, 22 buffer hits. The new UTC key read used the primary index in 0.017 ms with 2 hits. These are two individual warm database observations. Reservation writes also maintain the rollup. After migration both total and interactive counters agreed with a full ledger sum to seven decimal places.

The live sample at seq 1,075 had complete commentary, no pending line, 447 independently verified batting cards and 17 correctly settled picks. Cadence records included another 3.191 s service restart interval.

After deploying ai_daily, the calibrated same-host public WSS test measured 36.75 ms upper maximum with all 50 clients active. The 40 uninterrupted clients saw at most 46.45 ms across 520 live receipts. HTTP replay matched. The longest adjacent delivery interval was 2.819 s. Two deliveries were initially pending. A follow-up SQL count confirmed 1,107 complete lines for sequences 1 through 1,107. The provider returned 105.8396 neurons across 816 fully metered commentary calls.
