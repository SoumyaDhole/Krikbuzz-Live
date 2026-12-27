# Architecture

## Five-over league / aa1cd24

### Fixture identity and replay

A match lock serializes the transition from the final chase delivery to the next game. The next cycle keeps match ID demo and increments seq. The existing matches.state JSONB holds the randomized round robin and squad lists. A fixed pivot rotates the other five sides through five rounds with three pairs each. The implementation swaps the opening two pairs when necessary to avoid repeating the prior opponents at rollover. The simulator draws using SystemRandom. The striker name supplies a small reproducible weight adjustment between dots and fours. This is a synthetic player profile.

The first game of the league followed an existing two-team cycle. Its pair list and squads survive process restarts in state. Each subsequent historical ball stores the two participating rosters. The full fixture schedule is excluded from the delivery table. Rebuild uses the old rosters and actual events, checks cursor, wickets, runs, legal count and batting indices, then emits the reconstructed snapshot. Older rows continue to use their saved original team names. The cycle index bounds the season scan. Count terminal results only, through the snapshot cursor. A win earns two, a tie one. Read both terminal cards for archives and read key moments by ordered cycle and event. Team standings carry across fixtures. Fan awards are keyed to one cycle, innings and over.

### Commentary and Ask

Each committed delivery begins with a null line. Two workers use FOR UPDATE SKIP LOCKED to claim ready rows and perform inference outside the delivery transaction. The hosted model receives short player-specific alternatives or an exact delivery phrase. The validator compares only an isolated first clause with a delivery-specific allowlist. Unknown language retries with capped backoff. The server appends chase requirements, outcome, free hit, target or current total and publishes the saved line by sequence. A general score query uses model tool routing. League queries use stored schedule or committed results. Exact arithmetic bypasses inference. A recap uses the last completed innings, caches by terminal sequence and accepts only a permutation of three indices. Short chases supply distinct equation, first event and outcome facts.

The scorer can continue through inference and publication failures. Commentary coverage depends on inference latency, retries and UTC capacity. Spam checks run under a per-fan lock. Unavailable moderation fails closed. The simulated reaction is a local UI message outside the messages table. It cannot produce a chat broadcast or prediction.

### Scale boundary

Each socket has a bounded in-memory queue. Two worker processes subscribe to the same Redis channel. PostgreSQL replay and idle cursor reads are per connection, so connection count and replay traffic can exhaust workers and the database before the five-over simulation itself becomes costly. A larger design needs per-match ordered gateway readers and shared replay windows, sharded edge connections, CDN-cached public snapshots and admission control on reconnect bursts. Keep one transactional simulation owner per match and authoritative constraints on picks. A single host loss affects both workers.

## Snapshot compatibility and statistics

Two workers share the existing PostgreSQL revision ai_daily. The first locked tick on an older unfinished innings replays its actual events from the beginning of that innings. restore_innings verifies the cursor, legal count, runs, wickets and batting indices before the next write. The archive reads terminal delivery snapshots. Older snapshots can omit partnership and over details. The match ID stays demo across cycles.

The Current bowler question resolves nextBowler from the committed snapshot. Economy is six times runs conceded divided by legal deliveries. A new bowler can concede extras before a legal ball, so the rate remains pending. A completed innings has no active bowler. Each chase comparison uses the same completed over from both innings. These calculations consume zero model requests. See [release operations](PROJECT_STATUS.md) for compatibility and rollback.

```mermaid
flowchart LR
  Fan[React browser] -->|HTTPS and WSS| Edge[nginx]
  Edge --> A[ASGI worker A]
  Edge --> B[ASGI worker B]
  A <--> R[(Redis)]
  B <--> R
  A --> P[(PostgreSQL)]
  B --> P
  A --> AI[Workers AI]
  B --> AI
```

## Ordering and durability

The Round 12 candidate draws each new event with SystemRandom under the match lock. A public cursor used to determine the draw. Historical reconstruction consumes stored events directly. A retry after a rollback can draw a different event because only committed deliveries enter replay. An eligible timer locks the match row, runs the pure scoring transition, inserts the delivery and pending commentary, advances the due time and settles completed overs with conditional updates. Only then does it publish. The prediction transaction locks the same row. The primary key includes fan, cycle, innings and over.

Every socket has a bounded 128-entry queue registered before replay starts. Redis wakes both workers. The sequence on a wakeup is a high-water mark. The socket reads PostgreSQL in ordered pages of 250, including gaps, and advances only after sending. Idle sockets check committed state every 550 ms to repair missed publications. Concurrent live wakeups can repeat a high-water mark safely. Queue overflow or stalled sends disconnect slow consumers. The browser resumes at the last applied sequence and rejects gaps. REST streams pages through a fixed snapshot maximum. Commentary, leaderboard and chat use separate event types. Refreshing the match returns recent messages, score and completed lines.

## AI and storage

Each worker claims a pending delivery with FOR UPDATE SKIP LOCKED. Generated text must match the delivery outcome before publication. Provider failure leaves the row pending with retry backoff. Interactive AI has separate concurrency limits. Moderation holds the fan row through approval and insertion. Failed moderation admits nothing. The AI usage ledger reserves capacity under a database advisory lock, records real tokens and provider neurons where returned, and conservatively retains estimates on failed calls. UTC budget cutoffs are 8,800 combined and 2,800 interactive. Other account workloads and context size can affect actual headroom.

## Scaling

Two processes share one machine, database, Redis and network. With 100,000 fans the first bottlenecks would be per-socket database polling, TLS connections, egress and per-client JSON serialization. A larger design would cache each committed block once per node, shard fan-out by game, keep edge connection cursors, use a durable event stream and read replicas for paged catch-up, partition delivery history and separately budget interactive AI. Test across regions before claiming that capacity.

## Live scorecards and interrupted connections

The scoring transaction stores a new batting and bowling snapshot alongside each event. In this six-player simulation a different member of the fielding team bowls each over. Wides and no-balls are single extras charged to that bowler. They leave the legal ball count unchanged. The partnership includes extras and resets on dismissal. Bowling economy uses runs times six divided by legal balls. The scorecard displays a dash before the first legal delivery. The next striker and bowler describe the next delivery. The event identifies the batter and bowler who just played. A successful chase leaves five minus the wickets lost, and a defence wins by target minus one minus the chase total.

The first upgraded tick replays any legacy innings under the match lock, checks score, strike and sequence, then appends a single new event. GET /api/matches adds firstCard during the chase. It reads the latest first-innings record in that cycle through the match cursor, so a reload can recover the card after it leaves the 30-delivery feed. The existing ledger rows stay intact. The first legacy innings can show fewer columns until the next full game. PostgreSQL settles picks using the same three award values the UI reads on the completed delivery.

An independent receive task observes WebSocket disconnects and wakes the sender, including during a scoring pause. The sender retains sole ownership of the replay cursor. The application cancels the watcher and removes the queue on exit. No inference is required to display the cards, calculate receipts or serve an exact scorecard question. AI routes for the general live questions and ranked recap retain their existing provider calls and validation.

## Prediction recovery, result history and message ordering

The prediction write still checks the cursor under the simulator lock. A separate private read uses the verified bearer identity. It includes the next match because the final over can already accept a prediction for the next opening over. The client refreshes on login, reconnect, focus, over changes and submission, dropping superseded reads. The current key includes the account, match number, innings and over. A receipt pairs the saved range with the newest matching event in the replay window. A shortened over stays unscored.

Results come from the terminal delivery of each of the five most recently completed matches. The server bounds the search by the stored match state and uses the match, cycle and sequence index for each reverse lookup. A target minus one gives the first innings total. The chase total and winner come from the same terminal event. This read adds no schedule, migration or AI call.

Chat inserts return the database ID and creation time after moderation. The browser merges HTTP acknowledgements, socket broadcasts and reconnect history by message ID and keeps the newest 40. A delayed echo cannot duplicate a row. A disconnected recipient can recover only messages still in the snapshot. Fan chat is public across successive cycles of the same demo.

## Free hits, innings history and private receipts

The simulator draws once per delivery, respecting the protection flag on the previous event. In a protected delivery the bowler wicket has weight zero. A wide carries the flag, another no-ball renews it, a legal ball consumes it and an innings boundary clears it. No run-outs are simulated. The event reducer still accepts historical outcomes. On the first upgrade tick for a partial innings, the locked transaction replays its stored events to populate extras and a new list of dismissals, verifying the existing totals and strike. The prior rows stay immutable. Each wicket appends the dismissed batter, team runs and legal over notation to a new list. The strip uses the committed over total.

The browser uses the newest delivery in each picked over to show its live total or award. For older overs the authenticated history supplies points, including zero. A past over with no settlement is unscored. A future over stays in the pick panel. The innings audit independently counts penalties, legal balls and wicket scores and checks the delivery after a no-ball, including a wide. The audit starts on a match boundary and counts detailed coverage only on upgraded snapshots.


## Round 4 candidate / completed matches

A single read of the demo match and cycle index selects terminal delivery snapshots in ascending sequence. Both innings and a terminal result must be present. One statement keeps the read consistent across chase completion. The client uses the stored team and player identities and the same scorecard component as the live view. This preserves the figures even after the feed advances. Older records can lack bowling, extras or dismissal detail. On a failed fetch the fan can close and reopen to retry. The match number keys the disclosure so a new result cannot inherit an older game's cards. The UI keeps opened cards in memory while that result is mounted. The worker bypasses these API responses.


## Round 10 commentary recovery

A delivery cursor acknowledges score events. A commentary transaction can finish after the HTTP read and before socket subscription. Its notification can be lost even when every delivery arrives. On reconnect, merge only stored lines into missing slots by sequence before appending recovered deliveries. The live page also reads the bounded match snapshot when a visible line lags the newest event by more than twelve seconds of match time. It waits fifteen seconds between completed attempts while a gap persists, with one request at a time. Leaving Live or closing the gap aborts the request and cancels the timer. A stale response cannot rewind the score, clear socket text or advance the cursor. The repair uses the existing read route without calling the model. The thirty-event window bounds recovery. A longer outage can evict a line before it arrives.

## Round 11 reconnect and historical answers

The client opens the delivery socket independently of standings. A new connection or match number starts a standings read. Each accepted live ranking increments a counter. A late HTTP response can update the list only while its connection effect is active and the counter still matches. An online event during an in-flight snapshot cannot start a competing replay. When Fan chat becomes visible on a live connection, the client merges recent approved history by ID. Closing chat cancels the read. Recovery is bounded by the latest 40 messages. The score cursor belongs exclusively to the delivery stream.

The over strip uses the stored over number and subtracts six legal balls per prior over. This distinguishes the sixth ball from an extra opening the next over. Ask accepts an exact last-match question under the existing authentication check. The initial snapshot selects the most recent completed cycle. Both terminal cards supply the teams, scores, result and optional margin. This path makes no model call. The hosted top scorer intent now reports all players tied on stored batting runs.

The public probe reads the existing feed, checks its cursor and sequence, reconciles batting plus extras with bowling totals and flags missing lines older than the newest ten deliveries. It needs no keys or AI calls. Ledger reconciliation and provider status still require the host.

## Round 12 / over totals and ranking recovery

A new innings starts with an empty overEnds array. On every sixth legal ball the pure transition appends the cumulative [runs, wickets] pair. This keeps at most five pairs per snapshot. Subtract adjacent pairs for over figures, using zero at the start. The current unfinished over uses the stored innings total and legal count. A chase can finish with zero legal balls in its last over, including on a wide. A partial row cannot settle a pick. An older snapshot without overEnds omits this disclosure until a fresh innings or legacy reconstruction. The operator audit rebuilds all prefixes from legal events, extras and dismissals.

The leaderboard push now includes the delivery cursor that caused settlement. Ball replay alone moves the delivery cursor. Within a match the browser compares adjacent top-50 snapshots by fan ID, even for identical display names. Missing a broadcast after a scored delivery starts a 900 ms grace period. The browser reads the existing leaderboard once if the award cursor still trails that delivery. A later push wins over an in-flight snapshot. Point gains can span several missed overs. A match change clears comparisons. A scoreboard question about extras, boundaries or the chase reads a single committed state under ordinary Ask authentication. A wide adds a run and consumes zero legal balls. The required rate uses six times runs needed divided by remaining legal balls. These lookups consume zero model calls.

## Round 13 / silent delivery stream

The demo expects a delivery within three seconds. A 12-second browser timer starts when the socket is constructed and resets only on an accepted consecutive delivery. Commentary, duplicate deliveries, leaderboard changes and chat cannot keep a stale score live. Recovery detaches the old callbacks before close so a slow closing handshake cannot start a second retry. The client retains its cursor, fetches the snapshot and validates every replay sequence through the watermark. After a stall, a new handshake alone leaves predictions paused until replay advances or the next consecutive delivery arrives. Retry delay doubles from 500 ms to eight seconds and resets on a valid socket delivery. Background browser timer throttling can delay detection. The worker refreshes the offline shell in cache v4.


## Round 14 / Partnership accounting

The number of wickets before a delivery indexes its batting pair. The scorer copies completed stands into a fresh list and replaces the active stand. Entry order fixes the pair display across strike changes. Each run, including a penalty, belongs to the pair at delivery time. Legal deliveries increment its ball count. A wicket records the departing player and credited bowler before replacement and over-end rotation. The next stand starts on the next delivery. At most five stands fit this six-player simulation. The strip still uses standRuns and standBalls for the current pair.

On the first tick of an unfinished legacy innings, the owner replays the stored events under the match lock. Existing replay checks compare sequence, legal balls, totals, wickets and both batter indices before allowing a write. Each new delivery keeps its partnerships in the existing JSON snapshot. Old delivery rows retain their exact shapes. The scorecard hides unavailable breakdowns. The best partnership query reads one authenticated snapshot, returns all equal maxima and consumes zero inference requests. The client includes observed pairs and the active batters when presenting batting figures. The offline shell uses cache v5.
