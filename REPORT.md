# Krikbuzz Live delivery

[Live match](https://krikbuzz.13-233-154-255.sslip.io/) · [Public GitHub](https://github.com/SoumyaDhole/Krikbuzz-Live) · [Evidence](TEST_MATRIX.md) · [Rehearsal](WALKTHROUGH.md)

## Championship handover / 27 December 2026 IST

[Live match](https://krikbuzz.13-233-154-255.sslip.io/) | [Public repository](https://github.com/SoumyaDhole/Krikbuzz-Live) | [Application aa1cd24](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/aa1cd2455f864bcc1df5529a762beddb30683ab7) | [CI passed](https://github.com/SoumyaDhole/Krikbuzz-Live/actions/runs/52142236212)

The deployed application is **aa1cd2455f864bcc1df5529a762beddb30683ab7**. The documentation-only handover follows this commit on main. The [championship evidence table](TEST_MATRIX.md) records M1 through M7, both enhancements, all three bonus paths, failed attempts and corrections. This release supersedes the earlier release and preview entries below.

### Three lines for submission

Follow six fictional teams through a live five-over league with ball-by-ball scores, player cards and a table built from results.<br>
Predict the next over, see your rank and chat with fans under AI moderation.<br>
Listen to delivery updates, ask about stored match facts and replay three AI-ranked innings highlights.

### What changed for fans

At 390 px the old interface put predictions above the first commentary row. The new home gives priority to the score, batting pair, bowler and over strip, followed by commentary. A compact sticky score keeps the match visible in other sections. Choose League for the draw, actual points or squads. Choose Scorecard for innings, partnerships, a boundary and wicket timeline, bowling economy and chase comparisons. The dark interface uses original club initials, a cricket-ball illustration and legible status text alongside color. Tap Chat for human conversation and a separately labelled simulated reaction. Audio starts on request.

The one demo cursor now serves one automatic six-team round robin at a time. Each side faces the other five once. The fifteen fixtures renew automatically. The table uses points, wins and name. The first row represents the leading club during the season. Playoffs, net run rate and a separate final are deferred. Replay, archive identity and one active simulation were prioritized.

Commentary is hosted, tightly constrained generation. For selected events the model chooses between two verified cricket phrases. Other deliveries and retries use a supplied phrase. Code checks the clause against that event, computes the live situation and adds it to the line. Language can repeat. Ask accepts supported phrasings, league and historical questions, with exact scorecard routes and model-based intent routing. Arbitrary open-ended chat with the model is outside the product. The recap tool asks the model to rank three verified moments. Fan messages require hosted moderation.

### Release measurements

- **Integrity**. The database snapshot showed 26,075 sequences without gaps. All 118 lines in the final fixed sample had resolved by follow-up. Public replay, fan login, duplicate picks, chat, abusive content rejection, highlights, question routing and archive checks ran against the live domain.
- **Throughput**. Fifty external clients all received the same five samples with maximum upper delay 310.15 ms. Forty stayed for thirteen deliveries with a 319.63 ms upper maximum. Ten reconnected. Two earlier server switches introduced isolated 3.97 s and 3.29 s gaps. The last reload crossed 25957 to 25958 in 2.78 s.
- **Presentation**. The final build passed 13 browser cases, 38 PostgreSQL-backed Python tests, 12 frontend tests, production bundling and CI. Cases included 320 to 1280 CSS px, service-worker offline reload and deterministic browser stubs for hardware paths. The [matrix](TEST_MATRIX.md) identifies the fixtures and real calls. No marks have been assigned.
- **Device limits**. Web Push has opt-in plumbing and simulated worker delivery. Chromium selected tab alerts. Physical installation, lock-screen receipt, microphone capture and real audio playback still need device checks.

### Capacity through 31 January

At the release check the existing host had 26 GiB free storage and 1,151 MiB available RAM. nginx, PostgreSQL, Redis, krik, the watchdog and certificate timer were active. TLS expiry was 26 March 2027. Two workers share the same VM and failure domain. The daily public probe is configured through January. A local timer checks the service every minute. The private backup and rollback steps are in [operator status](PROJECT_STATUS.md).

The owner reported USD 121.21. The AWS CLI session had expired. Current credit eligibility, expiry, monthly totals, EBS and network charges and other account workloads remain unverified. Keeping the instance and address running through 31 January requires a valid funding window. Existing capacity was reused.

The UTC app ledger showed 3,065.489 neurons charged and 50.165 interactive on 27 December. The latest sample had 157 ball attempts consuming 27.1439 metered neurons for 118 deliveries. At 2.75 seconds per event that rate projects to about 7,230 neurons per day. The app reserves up to 8,800 overall and 2,800 interactive within that ceiling, leaving around 1,570 available for other calls at the sampled rate. The sample is short. Retries, unsupported responses and demand vary. A provider outage or full ledger can postpone lines until retry or reset. Monitor the daily ledger, missing lines older than ten deliveries and provider totals. [Cloudflare pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)

### Personal submission checklist

1. Confirm the deadline and eligibility in the signed-in task immediately. [Official public rules](https://acciojob.com/aiopen/rules) list 26 December at 11:59 PM. The supplied blueprint lists 27 December. An extension could only be confirmed from the participant account.
2. Check the live link and public repo in private browsing. Watch two score changes, open the league and match 427, log in and review one grounded answer. Review [technical ownership](README.md) and source personally.
3. Confirm the allowed entry window before posting the links and three lines. Save the receipt. The participant alone submits. Confirm the invitation and timer in the portal. Rehearse the [personal walkthrough](WALKTHROUGH.md) before opening the single attempt.
4. Keep the host and IP active through January 31. Check credit limits, certificate renewal, availability workflow, sequence advance, AI usage and backups. Physical push, speech and device installation need an opted-in test device.

## Earlier checkpoints

The following sections describe prior builds. Use the championship section above for current release decisions.

## Production handover · 27 December 2026

[Application 2ec2a3a](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/2ec2a3ae82e208c8785f14ed56650ff472cc2d6b) is live. The [final acceptance matrix](TEST_MATRIX.md) and [operator checkpoint](PROJECT_STATUS.md) supersede the earlier previews. CI passed. Public HTTPS, archived scorecards, two-way fan chat, hosted moderation, score questions, highlights and restart continuity passed. Fifty simultaneous sockets received 250 measured deliveries with a worst upper bound of 295.57 ms.

### Three lines for the entrant

Follow simulated five-over cricket with live player cards, partnerships and ball-by-ball commentary.<br>
Predict the next over, earn points and chat with fans under AI moderation.<br>
Ask about stored scores, revisit both innings and review AI-ranked highlights.

### Capacity and limits

At the release audit the host had 26 GiB free disk and 1,185 MiB available RAM. Service automatic restart, local health timer, PostgreSQL, nginx, Redis and certificate renewal were active. Certificate expiry 26 March 2027. Public monitoring is scheduled through January. One host remains a single point of failure. Review missed checks and AWS credit eligibility, expiry and billing through 31 January. USD 121.21 is owner-reported. Future uptime and zero charges require continued monitoring.

At delivery 24433 the UTC app ledger showed 2,741.046 estimated neurons including 43.177 interactive against the supplied 10,000/day. The gate caps reservations at 8,800 overall and 2,800 interactive. Using 3,129.776 metered across 24,139 measured ball calls and 31,419 deliveries/day gives about 4,074 neurons/day for one successful call per delivery. Retries, provider changes and other account workloads can change headroom. The ledger includes estimates when usage is missing. Verify account totals separately.

### Personal checklist

1. Check the signed-in task immediately. [AccioJob rules](https://acciojob.com/aiopen/rules) list 26 December 11:59 PM. The supplied blueprint says 27 December. Only the participant can verify any extension.
2. Open both links in private browsing, check public main and watch the score change. Review the source and AI contribution disclosure. Use a fresh fan and review the description before submitting personally if eligible.
3. Save the portal receipt, confirm the walkthrough invitation and timer, test camera and microphone and rehearse [the demonstration](WALKTHROUGH.md). The published format allows one attempt of 15–20 minutes.
4. Keep the host and IP active through January 31. Check the health workflow, certificate, credit runway and AI backlog. Physical speech, installation and remote device push remain unverified. The simulation cycles two squads.

Earlier deployed application commit [ee041192](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/ee041192f28e87825844b72ea217248ee04baaf4). The current release is listed in the handover below. The participant owns review, the personal walkthrough and competition submission.

## Through 31 January 2027

The existing Ubuntu instance runs PostgreSQL, Redis, nginx, two app workers and a systemd freshness timer. The timer checks locally every minute and requests a restart after three failed probes. Public read-only monitoring is scheduled daily through January 31. TLS renewal is enabled. The current certificate extends past January. Domain resolution depends on the public IPv4 address continuing to point here. Stopping the instance could change the address. The two workers share one failure domain.

At 2.75 seconds per ball the upper estimate is about 31,419 rows/day or 1.13 million over 36 days. At 451 rows, the delivery relation with indexes used 425,984 bytes and the usage ledger 163,840 bytes. Linear projection for those two relations is about 1.38 GiB. The root volume had 26 GiB free. Chat growth, WAL, index bloat, logs and other applications are additional. The host had roughly 1.2 GiB available RAM at a spot check.

Last supplied AWS credit balance was $101.37. The AWS CLI session expired. Instance metadata confirmed the existing t3.small in ap-south-1. Credit applicability, expiry, plan, taxes, competing charges, overage controls and available balance could not be independently established. Illustratively at $0.0224 per hour in Mumbai for a t3.small plus $0.005 per hour for one public IPv4, 864 hours cost about $23.67 before disk, tax, data, CPU surcharges or other usage. See [instance price reference](https://cloud-credits.org/prices/ec2/t3-small/ap-south-1) and [AWS VPC pricing](https://aws.amazon.com/vpc/pricing/). Existing resources remain running. No new paid services were ordered.

See [Cloudflare Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) for daily allowance and token conversion. Current rates are used as fallback meter estimates. The ledger gates attempts and reserves budget before inference. Measured usage is a sample. Frequent failures, other applications sharing quota or traffic beyond the local limits can delay commentary and temporarily reject AI features. No paid overage was enabled.

## Later usage snapshot

After the batting-card and push deployment PostgreSQL held commentary for all first 985 deliveries. Independent validation checked the 357 persisted batting cards and 17 settled predictions. The provider returned 89.6721 neurons across 691 metered commentary calls, about 4,077 per day at 2.75 s. Metered chat, Ask and summary calls used another 7.9823 neurons in that sample. The rate projection assumes similar token lengths and excludes retries and user traffic. The full-day allowance and AWS billing session still require verification. No background push was sent to an evaluation device.

## Quota audit

After Alembic revision ai_daily the server checks one calendar-day row per attempt. The source usage log remains intact. Live reconciliation found zero difference to seven decimals for both total and interactive estimates. One independent check through seq 1,075 found 1,075 commentary lines committed and verified 447 batting cards. All 14 Python checks passed against isolated PostgreSQL schemas, including concurrent reservations and timeout recovery.

## Additional verification

An independent Windows client used public WSS and HTTPS clock bounds for 50 simultaneous clients. The highest observed upper delay across live samples was 613.26 ms. Every sequence matched through reconnects. A release restart caused a 3.507 second interval. Voice routing and the wicket notification handler passed with simulated browser inputs. A real push-provider round trip to a physical device and microphone capture remain unverified. See TEST_MATRIX.md for the revised test runs.

## Operations

Check the API health and score timestamp, systemctl status krik, journalctl -u krik, PostgreSQL free space and commentary coverage via measure.py. If an application update is needed, copy reviewed Python files and built dist to the dedicated live directory. Activate the project virtual environment, apply alembic upgrade head, install dist to the nginx root and restart krik. Compare /balls?since= with the previous sequence. Keep environment files, database access and SSH material on the host or authorized administrator machine. The private JWT signing key stays outside the repo.

## Release and handover / 27 December 2026 IST

**The Round 1 release was 3b6e542.** The short draft below describes features demonstrated on the public URL.

> Follow a continuous simulated five-over match with two innings cards and replay after connection loss.<br>
> Predict the next over, join moderated chat and ask for a grounded score or player figures.<br>
> Hosted AI generates delivery lines and ranks three highlights. The public test exercised 50 simultaneous fans.

[Application 3b6e542](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/3b6e5427033a7cb2eeb52cff6cb293ded37a3576) reached [the public match](https://krikbuzz.13-233-154-255.sslip.io/) after CI and 23 isolated PostgreSQL tests on EC2. The repository and public health check were accessible. The post-release 50-client network sample had 395.70 ms maximum upper delay. The maintenance interval was 3.088581 seconds. [Round evidence](TEST_MATRIX.md) distinguishes local, hosted and earlier tests.

One five-over simulation runs under demo. Both innings cards, chase requirements, winning margins, recent picks, player stats, optional spoken text and idle socket cleanup shipped. The league remains deferred because a season-aware change would affect cycle-scoped scoring, leaderboard resets and replay. Ask supports a constrained set of English questions. Summary text comes from a stored score and the model orders the three plays. The service reports pending or delayed commentary when no generated line has arrived.

At sequence 9502 the 102 post-switch deliveries had zero missing lines. PostgreSQL showed eight successful Ask, eight successful moderation, one successful summary and 102 successful commentary inferences during that release window. The UTC ledger for 27 December showed 719.058 total neurons, 3.130 interactive. A three-hour sample of 3866 metered delivery calls projected about 4073 neurons per day at 2.75 seconds. The local ceilings are 8800 total and 2800 interactive. The running model configuration matched the supplied identifier. At 9536 zero lines were missing. All 102 lines in the 9401 to 9502 interval matched their own batter and event. [Cloudflare Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) lists 10000 free neurons per UTC day across the account. Retry traffic, shared workload and user traffic can change usage. Scorecard lookups and speech add no hosted model calls. AWS balance and expiry remain unverified. Use the updated estimate below for planning. The volume had 26 GiB free. The first 27 new deliveries averaged 1127.8 stored JSON bytes before other columns and indexes. Projected 36-day event JSON is about 1.19 GiB at that rate. Continuous service depends on VM credits, the same IPv4 and provider availability. The health timer runs once a minute, the application and renewal timer are enabled and TLS expires 26 March 2027.

The participant brief and [public event rules](https://acciojob.com/aiopen/rules) differ on the deadline. The public page listed 26 December at 11:59 PM. Check the signed-in participant dashboard immediately for the applicable deadline, submission status and walkthrough clock. The participant reviews and submits personally. No entry was submitted by the assistant.

## Round 2 release / 27 December 2026 IST

The application deployed at [ec16cc9](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/ec16cc9e9bb5b2071d0f451be7a05a0ec9b39efc) includes the server change in its parent. [Public repository](https://github.com/SoumyaDhole/Krikbuzz-Live) and [live match](https://krikbuzz.13-233-154-255.sslip.io/). The links at the top lead to the acceptance matrix and personal walkthrough. Both application commits passed GitHub Actions. The health route returned 200 and the deployed server, HTML and two hashed assets matched staging.

The demo gives a judge a recent result even during a new match. The live pair and bowler have figures next to their names. Picks follow the fan across sessions and the leaderboard marks the signed-in fan in the top 50. Chat shows the moderation step, posted status and local time. The accepted server response and live echo share one message ID. I reviewed scorecard navigation and recent results as functional references.

The final public sample's highest upper delay was 516.83 ms. Across the worker restart the next delivery took 2.771037 s. The public deadline conflict described above remains unresolved. The private task and submission state require the entrant dashboard.

On 27 December at seq 9916 the application ledger recorded 780.865 total and 8.465 interactive neurons UTC. Recent metered commentary projected 4073.3 neurons/day at the configured pace. The app reserves capacity before provider calls. Its ledger covers this app only. The user estimates $121.21 in AWS credits. The expired CLI session prevented a balance and expiry check. The root volume had 26 GiB free. TLS was valid through 26 March 2027, local recovery was enabled and its last check succeeded. Availability through January depends on the single host, credits, public IP, DNS and provider limits.

The two-team demo continues. Introducing a league would change the mapping from innings to squads and affect historical card reconstruction, the next-match pick window and per-match standings. Season tables, knockouts, historical Ask and season statistics are deferred. Legacy results can lack a margin. Mobile voice and notification delivery still need hardware validation.

### Three-line submission draft

> Follow simulated five-over cricket with live player figures, recent results and delivery replay.\
> Predict the next over, recover your picks across sessions and chat with AI moderation.\
> Ask about the score, hear a delivery or review three AI-ranked moments. Tested with 50 simultaneous clients.

## Round 3 handover / 27 December 2026 IST

[Live match](https://krikbuzz.13-233-154-255.sslip.io/) · [Public repository](https://github.com/SoumyaDhole/Krikbuzz-Live) · [Deployed application 177bf3c](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/177bf3c) · [Operations baa89c2](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/baa89c2)

The public service continues one five-over simulated game under demo. Free hits, extras, dismissal scores, live over totals and recent prediction points shipped. The new draw excludes bowler wickets on a free hit. Older events retain their recorded outcomes. The feature follows the [ICC free-hit provision](https://www.icc-cricket.com/news/mens-t20i-match-clause-21-no-ball). Reviewing the [LiveScore cricket service](https://www.livescore.com/en/cricket/) informed the emphasis on accessible match records and recent results. Standings, knockouts, squads by season and historical Ask remain deferred because historical replay depends on stable player identities. The prompt accepts a limited English vocabulary. The commentary model chooses between two event phrases and the recap ranks three stored moments.

The acceptance matrix records the public 50-client sample, six Chromium passes, 26 Python checks and hosted inference comparisons. Cloudflare lists [10,000 free neurons a day](https://developers.cloudflare.com/workers-ai/platform/pricing/). On 27 December UTC this app had booked 829.491 including 12.183 interactive at the 10261 checkpoint. The first 102 successful ball calls since the release averaged 785 ms and project to about 4,068 neurons per day at a 2.75 second cadence. Retry costs, shared workloads and interactive demand can change this. The app's reservation gates are 8,800 total and 2,800 interactive. Other account usage is outside the ledger.

The EC2 volume had 26 GiB available. The ball relation including indexes averaged about 1,001 bytes per row. At the configured pace 36 more days add roughly 1.05 GiB for that relation. Other tables, WAL, backups and logs add space. The public HTTPS check, local recovery timer and certificate timer complement the two workers. Availability remains dependent on one instance, its IP, DNS, credits and upstream services. The current operator estimate is $121.21. AWS expiry and applicability remain unconfirmed. Personal microphone capture, installed-device push and sustained January uptime remain open.

The [public event page](https://acciojob.com/aiopen/rules) lists 26 December at 11:59 PM IST. The supplied blueprint says 27 December. The problem-specific authenticated portal and entry state require the entrant's own check. The participant reviews, explains AI contributions and submits personally.

### Three-line submission draft

> Follow simulated five-over cricket with live cards, free hits and a wicket timeline.<br>
> Predict the next over, recover points and join moderated fan chat.<br>
> Ask about stored scores or review AI-ranked highlights. Tested with 50 simultaneous fans.


## Round 4 handover / 27 December 2026 IST

[Live match](https://krikbuzz.13-233-154-255.sslip.io) ? [Repository](https://github.com/SoumyaDhole/Krikbuzz-Live) ? [Release candidate](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/6507b148e4232403331043af104f8110d5dea791) ? [Round evidence](TEST_MATRIX.md)

Last recorded deployed application 177bf3c. The existing public feed passed 50-client ordered replay and six browser cases. The largest measured upper delay was 312.46 ms. The new scorecards are on round4-scorecards. SSH timed out after the initial comparison, so the candidate awaits deployment and an integrated browser check. Public HTTPS kept serving. The public Git remote, proxy origin and API names used for these checks follow the tracked checkout. Resolve any differing names in the handover before changing the release target.

The [LiveScore results view](https://www.livescore.com/en/cricket/) informed the path from a result to its innings. The release candidate adds a read-only query on demand. No schema, simulation, paid service, device enrollment or inference change. Historical cards are a prerequisite for season-aware results. A league still needs stable per-match squads and settlement tests across cycles. The operator estimate of $121.21 and the earlier usage projection remain planning inputs. AWS credentials expired and no new host ledger reading was available. Existing recovery and daily probes are the availability plan through January 31.

Use the Round 3 three-line draft for the live build. The [event rules](https://acciojob.com/aiopen/rules) and the participant deadline still conflict. Only the participant can confirm entry status and complete the walkthrough and submission.


## Round 10 handover / 27 December 2026 IST

[Live build](https://krikbuzz.13-233-154-255.sslip.io/) [Repository](https://github.com/SoumyaDhole/Krikbuzz-Live) [Last recorded deployment](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/177bf3cfd65add53c777cd7d016eda768ff5d713) [Tested candidate](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/b405e6c30fda06fd180294cdbf3346c00a87545a) [Candidate CI](https://github.com/SoumyaDhole/Krikbuzz-Live/actions/runs/52080298937)

The public match delivered ordered updates to 50 clients with a maximum estimated delay of 495.64 ms. Ten reconnected. All 245 sampled lines matched the stored delivery and five hosted Ask answers matched replay. The candidate repairs missed commentary and identifies prior matches in the feed. The Round 4 archive and Round 10 repairs await release. SSH to the designated host timed out and AWS identity lookup lacked usable credentials. The public health check and score continued. The last deployed revision comes from the Round 3 checkpoint. Host hashes require access.

Planning inputs remain the supplied AWS estimate of USD 121.21 and the earlier commentary projection of roughly 4,070 neurons per day. The gate reserves at most 8,800 total and 2,800 interactive neurons daily. Current account usage, credit expiry and January runway remain unverified. The public monitor workflow showed a successful run. The existing five-over simulation continues. A league still needs immutable team assignments per match and safe pick settlement across season boundaries. See TEST_MATRIX.md for the mandatory and bonus evidence, deployment limitations and the distinction between real and simulated device checks.

### Three-line live submission draft

> Follow a simulated five-over chase with live scorecards, free hits and wicket history.<br>
> Predict an over, track your points and join moderated fan chat.<br>
> Ask about the score or hear delivery commentary. Tested with 50 simultaneous fans.

## Round 11 handover / 27 December 2026 IST

[Public demo](https://krikbuzz.13-233-154-255.sslip.io/) · [Repository](https://github.com/SoumyaDhole/Krikbuzz-Live) · [Last recorded deployment](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/177bf3cfd65add53c777cd7d016eda768ff5d713) · [Round 11 preview](https://github.com/SoumyaDhole/Krikbuzz-Live/tree/round11-reconnect) · [CI](https://github.com/SoumyaDhole/Krikbuzz-Live/actions/runs/52081958651)

Use the Round 10 three-line draft for the live application. In a fresh 50-client sample the largest calibrated upper delay was 362.37 ms. Ten clients resumed and replay agreed across thirteen deliveries. A separate check covered 338 stored deliveries. All contained commentary consistent with the recorded player and event. Five live Ask replies agreed with replay. See [the matrix](TEST_MATRIX.md) for scope and limits.

The candidate improves reading overs, reconnecting chat and leaderboard order. It reports joint top scorers and reads the last completed match from the archived innings. On a local replay of match 252 the result was 51/1 against 47/2, a four-run win. These changes await deployment. The archive endpoint returned 404 publicly. SSH timed out and AWS authentication expired. The app's earlier projection of about 4,070 neurons/day for commentary and the owner's credit estimate are planning figures. Account-wide usage, credit balance, expiry and uptime through 31 January need operator verification. Synthetic voice and push checks leave microphone capture and physical delivery open.

The league remains deferred. The score engine derives players from innings number and historical replay rebuilds innings using fixed teams. Rotating squads requires committing a fixture identity with each match and testing picks that cross a season boundary. The single five-over simulation continued throughout the sample.

The [public event rules](https://acciojob.com/aiopen/rules) list 26 December at 11:59 PM IST. The supplied brief lists 27 December. The signed-in task and entry state require the entrant's own check. The [LiveScore cricket overview](https://www.livescore.com/en/cricket/) and [Cricbuzz commentary and overs](https://www.cricbuzz.com/live-cricket-scores/129420/ind-vs-eng-2nd-t20i-india-tour-of-england-2026) were reviewed for score navigation and over context.

## Round 12 handover / 27 December 2026 IST

[Public match](https://krikbuzz.13-233-154-255.sslip.io/) / [Repository](https://github.com/SoumyaDhole/Krikbuzz-Live) / [Recorded deployment](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/177bf3cfd65add53c777cd7d016eda768ff5d713) / [Round 12 candidate](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/da7c1b977fcbc63c3283d6de58ff3ae42b26a4cd) / [Application checks](https://github.com/SoumyaDhole/Krikbuzz-Live/actions/runs/52085105620) / [Manual public probe](https://github.com/SoumyaDhole/Krikbuzz-Live/actions/runs/52085292630)

The public service advanced through delivery 15710 with healthy API status. Its last recorded release is 177bf3c. The running hashes require operator access. The candidate at da7c1b9 improves prediction fairness, standings recovery, over totals and authenticated scorecard questions. It includes the earlier archive, commentary and reconnect work. Public results still lack the scorecards endpoint and the live state has no overEnds field. Use the Round 10 three-line draft for the live version. The entrant reviews and submits personally.

The public test observed a 389.22 ms upper maximum for 250 receipts with 50 simultaneous clients. Ten resumed and the longest gap in the separate 387-delivery sample was 2.823286 seconds. One pending commentary line subsequently appeared and all 387 matched. The [acceptance record](TEST_MATRIX.md) covers M1 through M7, Redis evidence, AI recap, offline, speech and notification checks. [Rehearsal](WALKTHROUGH.md) includes the prediction and Ask demonstrations.

The public service, stored responses and manual external check were accessible. Pinned SSH timed out. AWS STS reported an expired operator session. The USD 121.21 estimate and earlier roughly 4,070 neurons/day for commentary remain planning inputs. The local daily gate is 8,800 total and 2,800 interactive. The new scorecard lookups make zero model requests. Current host health counters, credit applicability, expiry, account-wide inference usage and uptime through January 31 remain unverified. Hardware checks remain open. The two-team simulation continues. A league requires immutable fixture identities for historical replay and prediction boundaries.

The [rules](https://acciojob.com/aiopen/rules) list 26 December at 11:59 PM IST while the [public event page](https://acciojob.com/aiopen) shows 21 to 27 December for Build and walkthrough. The participant brief specifies 27 December. Check the signed-in task personally. Public material did not expose the entrant-specific full brief. The [LiveScore cricket overview](https://www.livescore.com/en/cricket/) informed the separation of over totals from player figures. The original layout uses the simulator's own committed totals.

## Round 13 handover / 27 December 2026 IST

[Match](https://krikbuzz.13-233-154-255.sslip.io/) / [GitHub](https://github.com/SoumyaDhole/Krikbuzz-Live) / [Last recorded release](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/177bf3cfd65add53c777cd7d016eda768ff5d713) / [Candidate](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/da14e86da03853a5bb0e776b69a3f8f1c7223d93) / [Checks](https://github.com/SoumyaDhole/Krikbuzz-Live/actions/runs/52086643105)

Public replay advanced through 15997. The 50-client upper maximum was 420.06 ms with ten reconnects. [Evidence](TEST_MATRIX.md) covers M1 through M7 and bonuses. Use the Round 10 submission draft and the deployed scorecard for the [walkthrough](WALKTHROUGH.md). The preview adds recovery when scores freeze despite an open socket. Preview assets require the matching server for the accumulated scorecard and Ask changes.

Operator SSH timed out and AWS credentials were unavailable. The last deployment hash comes from the Round 3 checkpoint. The daily application gates are 8,800 neurons overall and 2,800 interactive. Current consumption, AWS credit balance and expiry, and availability through January 31 require account and host verification. Preserve the existing five-over loop and replay identities. The participant checks the conflicting public dates in the signed-in portal, reviews the work and submits personally.


## Round 14 handover / 27 December 2026 IST

[Live match](https://krikbuzz.13-233-154-255.sslip.io/) / [Repository](https://github.com/SoumyaDhole/Krikbuzz-Live) / [Last recorded deployment](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/177bf3cfd65add53c777cd7d016eda768ff5d713) / [Candidate](https://github.com/SoumyaDhole/Krikbuzz-Live/commit/d3bd054f82fd36ef37c72481cf819ca87509c421) / [Passing CI](https://github.com/SoumyaDhole/Krikbuzz-Live/actions/runs/52088416238)

The public application answered health checks and ordered replay. The last recorded application was 177bf3cfd65add53c777cd7d016eda768ff5d713. Two pinned SSH attempts timed out. The live archive returned 404. The preview on round14-partnerships includes the pending Rounds 4 and 10 through 13. Its scorecard now shows runs, legal balls and dismissals for each batting pair. Best partnership includes joint leaders and reads the current innings without a provider call. A zero-ball partner appears in the batting card. Legacy completed innings can lack the breakdown.

[Acceptance evidence](TEST_MATRIX.md) covers the blueprint's 100 mandatory points as test areas. The 50-client run measured a maximum upper latency of 292.87 ms over the first five deliveries. Ten reconnected. A separate replay check matched every sampled batter and event across 309 commentary lines. The candidate independently reproduced seven complete innings from the public stream. Chromium, PostgreSQL, CI and a local two-innings demonstration passed. The browser preview used replay for archives. Existing Redis evidence covers two workers on a single host. Device voice, installation and external push still need physical testing.

The current planning inputs are the owner's USD 121.21 and 10,000 neurons per day. Earlier ball inference projected about 4,070 neurons daily. The app reserves up to 8,800 overall and 2,800 interactive. The new question adds no provider traffic. SSH timeout and unavailable AWS credentials prevent fresh verification of host usage, billing, expiry and capacity through January 31. The availability workflow remains configured. HTTPS health and the probe passed in this window. The five-over demo continues with two squads. A league still requires fixed fixture identities that survive team changes and late predictions across cycles. Its rollout awaits reliable host access, backups and settlement regression coverage.

The [public rules](https://acciojob.com/aiopen/rules) specify 26 December at 11:59 PM IST, a live URL through 31 January and a personal AI walkthrough. The supplied project blueprint specifies 27 December. The signed-in task determines participant status. The public pages did not expose the full participant task. [Cricbuzz live matches](https://www.cricbuzz.com/) provided a reference for identifying the batting side and chase situation. The [walkthrough](WALKTHROUGH.md) covers the scoring rules, delivery replay, AI boundaries and browser regression.

### Three-line description for the public version

> Follow a continuous simulated five-over match with live scorecards, free hits and commentary.<br>
> Predict the next over, track points and chat with other fans under AI moderation.<br>
> Ask about stored scores or review three AI-ranked highlights. Tested with 50 simultaneous fans.
