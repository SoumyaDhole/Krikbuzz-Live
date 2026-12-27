# Personal walkthrough rehearsal

## Championship rehearsal / aa1cd24

Practice in a separate browser session. The published walkthrough allows a single attempt of 15 to 20 minutes. Check the signed-in invitation for the current start and expiry. Test camera and mic first. Use your own wording and only claim code and decisions you can explain. Describe Codex implementation, debugging, deployment and test assistance truthfully.

### Live route for a 17-minute explanation

| Time | Show and explain |
| --- | --- |
| 0 to 2 | Open the public page at phone width. Identify simulation, batting pair, bowling figures, score, legal deliveries and the colored strip. Follow one score into the delayed commentary row. Explain the free hit and current innings. |
| 2 to 4 | Open League, Table and Squads. Show a completed game, the next fixture and the persistent demo ID. Open Results and both innings. Compare card totals, boundaries, wickets and partnerships. |
| 4 to 7 | Show seq in the socket inspector. Copy a cursor, disconnect for nine seconds and reconnect. Explain the queue-before-watermark order and why the socket can repair a lost Redis message from the DB. |
| 7 to 10 | Use a disposable fan. Open Predict, read the cycle, innings and next over, then make a pick. Explain the first wide lock and exact versus adjacent award. Show your receipt and Ranks. Use only a second authorized account when demonstrating fan chat. Point to the simulated reaction label. |
| 10 to 13 | Open Ask AI and try Batting pair, Next match and Match 427 result. Compare historical totals with the archive. Try weather. Select Recap and ask for the last completed innings. Identify the three delivery references and the exact provider responsibility. |
| 13 to 15 | Demonstrate cached score recovery. Point to alert opt-in and Listen live. Use voice only on a consenting supported browser. Discuss browser emulation, missing hardware evidence and UTC quota limits. |
| 15 to 17 | Show the transition tests, PostgreSQL transaction, Redis subscriber and public load measurements. Explain the corrected commentary assertion and two early deploy gaps. Close with the production limitations and your own engineering decisions. |

### Judge questions

**How does a reconnect avoid a race?** The client supplies its last applied sequence. The worker registers a bounded socket queue before reading committed high water. It drains ordered SQL pages to that mark, then advances through newer marks from the queue. The browser detects gaps, ignores repeated numbers and uses REST for recovery. PostgreSQL polling catches missed notifications. Chat, awards and late commentary carry separate identifiers.

**Can AI add an imaginary six?** The committed event fixes the legal set of clauses. A model response outside the allowlist causes a delayed retry. The server computes score and required runs itself. A completed recap accepts only a valid ordering of server facts. An exact player question reads stored batting or bowling figures. Other approved intents use a canonical model routing prompt. Unsupported instructions cannot supply SQL or match data.

**What happens at 100,000 fans?** The earliest risks are per-client queues, repeated database polling, TLS, file descriptors and reconnect spikes. At 100,000 idle sockets a query per 550 ms would approach 182,000 reads per second. That is a capacity illustration. Use ordered per-match readers, partition socket gateways, coalesce repair reads, precompute public snapshots, bound backpressure and stagger reconnects. Preserve the sequence log as the source of truth. We measured 50 external clients.

**How do the workers agree?** Both subscribe to the same Redis channel. PostgreSQL locks the demo row and checks due time. A scorer persists its ball and state and settles eligible picks in one transaction before publishing. Polling repairs lost wakeups. Two workers on one EC2 VM share the same machine risk. A second host needs private shared stores, common secrets and consistent migrations.

**Can a fan score twice?** The pick key includes match, cycle, innings, over and fan. The prediction request blocks on the same match lock as delivery. The first event, including an extra, consumes eligibility. A completed over totals runs including extras. Distance zero, one and two score 10, 3 and 0. Points update only when null. A shortened final over stays unscored. Separate personal ranking queries use the same score ordering as the top 50.

**What is persistent?** PostgreSQL stores identities, the locked match snapshot, ordered deliveries, picks and messages. Read schema.sql. The match and sequence primary key supports replay. The match, cycle and sequence index supports historical cards. The partial retry index avoids scanning settled commentary. A private dump protects the release. The simulated host has automated process recovery. Database restore still needs an isolated rehearsal.

**How much AI is used?** The provider chooses or emits short, bounded phrases. Model timeouts leave work queued. Per-fan serialization prevents moderation floods. Uncertain verdicts prevent a post. The UTC meter reserves before a call, reconciles measured usage afterward and keeps a conservative reservation on failure. Explain the release estimate and retry assumptions in REPORT.md.

### Practice the exact transitions

When a no-ball is followed by a wide, explain why both add to the total and the free hit survives. When the match number changes, compare the cursor before and after. Ask which fixture follows the current one and check the response against the saved draw. In Results, open a prior match and expand Boundaries and wickets. Trace one event back to the stored cursor. Compare Match 427 result with its two scorecards when it appears in the current season. A later season may require the numbered Ask lookup.

## Earlier checkpoints

The following sections describe prior builds. Use the championship section above for current release decisions.

## Live release rehearsal · 2ec2a3a

Use the timed demonstration below. Before opening the one-attempt walkthrough, confirm the participant dashboard, camera and microphone. Keep server.py, score.py, ai.py and test_guards.py ready for code questions. Describe actual personal decisions and Codex assistance accurately.

- **How do you know the bowler rate is right?** Open Current bowler in Ask AI and compare against Bowling. Nine runs after 0.3 overs gives 9 x 6 / 3 = 18.00. A wide changes runs while legal balls stay fixed. At an over change the next bowler can still have zero balls.
- **How does the chase compare?** Show the completed over comparison, then Recent results and both terminal cards. A partial chase over would compare unequal opportunities. Earlier matches can lack the detailed fields.
- **Could the AI make up a score?** Trace a delivery through the stored event, async generation and validation. Explain a pending line and show the sequence. Ask uses restricted fact routing or direct card lookups. The recap model chooses an ordering of three stored facts. The app renders the numbers.
- **What broke?** Rehearse the silent socket case from client.spec.ts. Chat could keep arriving during a stalled score. Track delivery progress separately, pause picks, retire stale handlers and resume at the saved cursor. Explain how the controlled test differs from the live ten-client reconnect.
- **What did deployment prove?** Walk through 24399 to 24400 in PostgreSQL across the restart. Explain the lock and replay checks, the observed 295.57 ms upper bound for 50 clients, and the limits of one machine. Show the release matrix when discussing offline, simulated voice and synthetic push.

Allow 20 minutes. Only describe work you can explain and verify. Read the blueprint timing instructions before starting the real walkthrough.

**0–3 minutes.** Open a private window. Point to simulation, cycle, batting side, legal overs, rate and target. Follow a delivery into the recent list. A wide or no-ball adds a run without advancing the number of legal balls. Show a model line arriving after the score.

**3–6 minutes.** Open DevTools Network and inspect /ws. Copy the latest sequence number. Disconnect for nine seconds. Reconnect with that cursor. Compare REST /balls?since= with the live sequence. Explain why a durable log, a bounded socket queue and periodic database reads matter if Redis loses a publication. Find the replay loop in server.py.

**6–10 minutes.** Create a fan using disposable data. Predict an upcoming over in two tabs. Explain why locking the match row prevents a late pick, and why the composite primary key stops duplicates. Sum the over from the feed including extras. Wait for leaderboard changes. Explain how an unfinished chase is treated.

**10–13 minutes.** Use Fan chat from one tab and observe the second. Show the moderation and rolling limit code. Explain the SELECT FOR UPDATE fan lock. Show admin denial from the fan account. Explain why the role comes from the database, even when the client requests admin.

**13–16 minutes.** Ask Score and Top scorer. Inspect the cycle query. Explain that the model picks a permitted tool, the server adds up stored bat runs, and unsupported questions are refused. Test weather. Compare the recap with completed deliveries. Show the commentary job retry fields and explain the early batch failure.

**16–18 minutes.** Use offline reload for the saved score. Restore network. Explain that two workers on one VM provide process fan-out. PostgreSQL coordinates a single simulation. Discuss the measured socket delay, host clock, inference usage and failure budget from TEST_MATRIX.md.

**18–20 minutes.** Show the score tests, frontend race fix and deployment service. Explain infrastructure limits and the next design for 100,000 fans. Describe participant decisions and AI-authored work accurately. Review all code yourself before submitting.


## Questions to prepare

- Why do legal balls differ from rows? Explain extra delivery treatment and compare a player's batting card against the raw data. In measure.py, each stored card is checked against independently aggregated bat runs, legal balls and wickets.
- How would you detect a clock error? Explain the negative raw client reading and HTTP timing envelope in load_test.py. The measured interval includes time between the pre-insert stamp and the PostgreSQL commit.
- Where might browser push fail? Open the refresh-safe account flow, then the alert toggle. Inspect the manifest and active service worker. Explain provider enrollment versus the tab fallback. Only show actual alerts on a compatible device opted in by the participant. The synthetic test validates a worker call.
- What was the recap bug? Inspect the GET /summary bearer header, then explain why role and token checks are server-side. State that the browser automation caught the missing header, and demonstrate the returned three delivery references.

## Round 1 live demonstration

1. Open the match without signing in. Point out simulation, score, overs and both teams. Follow a single into the rotating strike. Compare a wide against the next legal ball. Show that bowler and batter totals treat extras differently.
2. During the chase read the target, runs needed and balls left. Open the first innings card and return to the chase. Explain the per-cycle lookup and the fixed sequence bound. Explain why a stored player card needs more than 30 recent events.
3. Pick the next over with a fan session. Follow the pick into the recent results and explain a partial chase. Show one committed delivery, commentary with the same sequence and the separate approval of fan chat.
4. In Ask, try Partnership and a player stats chip. Compare the direct stored answer with Score, where a hosted model selects an allowed intent. Try an unsupported question. Only press read aloud if you want sound.
5. Describe the idle disconnect fault. A quiet socket had no outgoing send to reveal a disconnect. Show the receive watcher in server.py and the test with no deliveries. Explain the public 395.7 ms maximum, clock bounds, the 3.089 s maintenance exception, the single-host limit and your own review of the AI-authored code.

## Round 2 rehearsal

- Read the two batting figures as runs and balls, then read the bowler as wickets and runs conceded. Compare each with the current scorecard. Find a completed match under Recent results and reconstruct the first total from the chase target.
- Compare the live over in the strip with the labelled prediction innings and over. Explain why a wide can close entry without changing the legal count. Reload after a pick. Inspect my-picks and explain how the bearer identifies the fan and how PostgreSQL prevents double awards.
- Open Fan chat in two independent browser profiles. Moderation precedes the database insert. The insert produces the ID and timestamp. Explain how identical IDs arriving over HTTP and WebSocket collapse to one message.
- Explain the 516.83 ms upper estimate, the 2.771037 s restart interval, the one pending line followed by a complete audit, the simulated device checks and the competing deadlines. Rehearse the bounded Ask vocabulary and the difference between a scorecard answer and a hosted intent selection.

## Round 3 judge rehearsal

- Show Extras and open Fall of wickets with Enter. Read the dismissal score and over. Add the batter runs and the two extras columns to check the total. On a no-ball point out the extra run, unchanged legal count and free hit. A wide keeps that protection. A winning extra ends the chase.
- Explain the difference between drawing the next simulated event and replaying an old event. Show the locked upgrade and the regression that deliberately corrupts a card. Explain why recomputing the draw would rewrite history.
- Compare a completed over with your points. Show the server points after the over leaves the feed. Explain how a chase can end before a predicted over begins.
- Rehearse the measured 312.11 ms upper bound, how ten sockets resume and why an external six-second replay probe complements a local freshness timer. Describe hosted AI wording constraints, stored facts and the limits of synthetic voice and push tests.


## Round 4 rehearsal

For the public Round 3 demo, compare a result with the target minus one, then show both live cards during a chase. Explain why the demo match ID stays constant while the cycle and sequence change. Practise explaining the 312.46 ms sample upper bound, REST agreement and the pending line that arrived later.

For the round4-scorecards candidate, focus View scorecards under Recent results and press Enter. Compare the two captions and the target with the final records for that cycle. Expand the fall of wickets. Explain why a chase can finish on an extra and why the final over can be unscored. Press Enter on the disclosure again. Use the rehearsal build for this step until the public route has been verified.


## Round 10 rehearsal

Use the deployed match for the main demonstration. Read a commentary line, point to its sequence, then find the same player and event in replay. Explain why an uninterrupted score can coexist with a missed line. Compare the 495.64 ms upper delay to the one-second target and describe the ten reconnects. Explain which Ask answers use a model-selected intent and where the arithmetic happens.

For the candidate show the missed commentary browser test. Explain the 503, the retry and the sequence-only merge. The archive rehearsal uses completed match 246 from replay. Identify both steps as preview features until the release is verified.

## Round 11 rehearsal

On the public demo, compare the score and wickets with the batting card and extras. Explain how a wide affects the total, legal count and prediction lock. Describe the 362.37 ms calibrated upper bound, the 50 fans and the ten who resumed. Compare a hosted score answer with its delivery window and explain the usage gate. Use the live three-line draft in REPORT.md.

On the candidate, open the chat subscription test. Explain why a ball cursor cannot recover a fan message and why a slow HTTP response can overwrite live points. Show one approved message arriving through two paths with one ID. Open Ask AI and pick Last match result. Compare both scores against Recent results and the completed cards. Explain how a chase ending at 47 against 51 produces a four-run margin. Distinguish the stored lookup from the model's selection of the top scorer tool. The entrant reviews the entry and gives the personal walkthrough.

## Round 12 / a three-minute prediction demonstration

Start with the public game. Explain the difference between the current over and the prediction label, especially when the chase ends early or the next pick belongs to another match. Point to a stored receipt, then compare the points with the leaderboard. Show the fifty-client timings in the acceptance record. Describe the clock envelope and the separate replay test.

Use the Round 12 build for the next steps. Open Over by over with Enter. Subtract consecutive totals and verify the difference against the over receipt. In the controlled chase the first innings finished at 30/0. The second side had 2/0 after two singles, so 31 minus 2 gives 29 runs and 30 minus 2 gives 28 legal balls. Ask Chase and explain the required rate of 6.21. Extras and Boundaries come from the same snapshot. Contrast those calculations with Score, where the model selects a supported tool before the server formats the answer.

Explain why simulation needs a fresh draw while historical reconstruction uses the exact committed event. Demonstrate the standings test by suppressing the award, observing one repair read, then delivering an older board after a newer one. Distinguish the temporary single-worker test harness from the deployed Redis service. Review each change yourself and report which work Codex generated. The entrant alone submits and completes the personal walkthrough.

## Round 13 / live delivery recovery

Show the public score advancing, then disconnect the browser for several deliveries. Point out the saved timestamp. Restore connectivity and check that the newest commentary rows are consecutive. Explain why a chat arriving over the same connection cannot prove the score is current.

For the candidate, run the silent socket case in client.spec.ts with a preview server. Pause on the chat message at eight seconds. Show the saved score after twelve seconds and the second subscription with the same cursor. The next snapshot adds two deliveries. Show the replay cursor and check the first three rows in reverse chronological order. Explain how the server rejects late picks during a disconnect.


## Round 14 / Why the pair matters

Use the public app for the current stand. Read the runs and legal balls beside the two batters. Explain why the partnership can increase on a wide with no increase in balls.

Use the preview for Partnerships and Best partnership. Open both innings and sum the stands against the total. In the regression case, a wide, no-ball and single give three runs. Four dots and the dismissal complete six legal balls. The outgoing pair gets 3 (6). A three on the next ball brings the next pair level. Explain why Ask lists both leaders, how a wicket at the end of the over changes the incoming striker and how the PostgreSQL upgrade test protects earlier deliveries.

For the personal walkthrough identify Codex's scoring, UI and testing contributions. Explain the initial browser failure where the over selector counted both lists and how separate disclosure classes fixed it. The entrant reviews and explains the implementation personally.
