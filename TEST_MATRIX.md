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
| M7 | 15 | Five Python tests, frontend unit check, production typecheck and build, Ruff fatal checks, two public Playwright viewport runs passed. Offline reload, online recovery, keyboard account creation, chat, pick and score checked. | Pass for listed checks |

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

G1 verified across two workers on one EC2 machine. G2 verified on live stored innings. Offline scorecard passed Playwright reload. Speech recognition and page-open wicket notifications are implemented. Physical microphone use, browser OS permission prompts, background push and screen-reader device testing are unverified. The app has no closed-browser push subscription. The measured sample leaves provider outages, large global crowds, full-day free-tier usage, DNS continuity and cloud credit expiry open.
