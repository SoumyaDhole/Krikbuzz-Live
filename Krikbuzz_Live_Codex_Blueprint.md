# Krikbuzz Live — Phase 1 blueprint and autonomous Codex master instructions
Date: 26 December 2026 (IST)
Track: Full Stack Developer / Build — AccioJob India AI Open Round 2

## 1. Mission and operating rules
Build an original, mobile-first live cricket match centre with an always-running simulated demo, reliable real-time scores, predictions, fan chat and genuinely grounded AI features. The official brief pasted by the participant on 26 December is the source of truth; the API contracts below must not change. Solo entrant Soumya Dhole directs and owns the work; AI development tools are permitted. Record their actual contributions and ensure the participant can understand and review all shipped code.

Internal target: deploy mandatory functionality by 26 December 23:59 IST; official deadline 27 December 23:59 IST. Links lock on submission. Keep the live link available through 31 January 2027. Project and personal walkthrough each count 50% of final evaluation. After submission, the walkthrough link arrives in 1–24 hours and must be taken within 48 hours (20 minutes).

Strictly prioritize zero out-of-pocket charges. Do not activate billable services or consume paid overages without explicit user approval. Do not touch NexusAI source, data, configuration, Git history or worktrees. Reuse only working installed tools and authorized accounts. Make a new public repository created after 21 December 00:00 IST. Never commit secrets or expose production administrative credentials. Use original interface/branding, not a copy of an existing cricket service. Do not submit the entry or attest that the participant understands it on their behalf.

## 2. Exact evaluator-facing contracts
Keep these public routes and payload names exactly; add supporting routes only as needed. Where the brief leaves schemas open, document choices with examples and test them.
- GET /api/health -> {"status":"ok"}
- POST /api/auth/signup {"email","password","name"} -> {"token":"...","user":{...}}
- POST /api/auth/login {"email","password"} -> {"token":"...","user":{...}}. Bearer token auth.
- GET /api/matches
- GET /api/matches/:id/balls?since=<seq> -> {"balls":[...]} (every committed ball after seq, in order).
- Native WebSocket /ws?matchId=<id>&since=<seq>; each delivery JSON has "type":"ball" and an increasing integer "seq". Send complete delivery records and support commentary/chat/leaderboard updates without interfering with ball sequence.
- POST /api/matches/:id/predictions {"innings","over","bucket"}; bucket must be exactly "0-5", "6-10" or "11+".
- GET /api/matches/:id/leaderboard
- POST /api/matches/:id/chat {"text"}
- POST /api/matches/:id/ask {"question"} -> {"answer":"..."}
- POST /api/matches/:id/simulate — admin only.

## 3. Mandatory specification and points
| Area | Points | Acceptance |
|---|---:|---|
| M1 Auth and roles | 10 | Secure signup/login; fan/admin enforced server-side; public signup never grants admin. |
| M2 Live feed | 12 | Every delivery persisted, sequenced; correct runs, wickets, legal-ball overs and run rate; replay. Demo id exactly demo; continuous loop, at least one delivery per 3 seconds while healthy. |
| M3 Realtime | 20 | 50 simultaneous live clients each receive every ball within one second of committed publication; reconnect with last seq replays ordered missed balls before new live events. |
| M4 Predictions | 15 | Predict next over before first delivery; lock at start; exactly one per fan per over; correct bucket 10 points, adjacent bucket 3, otherwise 0; score once after completed over; live leaderboard. |
| M5 Fan chat | 10 | Match-specific real-time chat; limit 5 messages per 10 seconds per fan; genuine AI moderation blocks abuse with HTTP 422. |
| M6 AI | 18 | One AI-generated line per delivery from ball data only, never blocking score delivery; Ask the match uses stored data only, refuses unsupported questions, never invents numbers. |
| M7 Engineering / product | 15 | Responsive mobile UI, loading/empty/error states, keyboard and screen-reader basics, unit/contract tests, docs, truthful commits. |

Total 100 mandatory points. Good-to-have: G1 Redis pub/sub across two WebSocket instances, G2 AI innings summary with three highlights. Bonus: wicket push notifications, offline PWA scorecard, voice Ask the match; up to +30, no assumed individual allocations. Implement extras only after mandatory functionality passes or when safely independent and no risk to deadline.

## 4. Selected architecture
React + Vite + TypeScript responsive client; FastAPI (Python 3.12 via uv), Pydantic, SQLAlchemy async/Alembic, PostgreSQL; native WebSockets; JWT bearer authentication with Argon2id password hashing. Pytest/pytest-asyncio, Ruff, frontend unit tests and Playwright e2e, CI with GitHub Actions. Use a hosted LLM abstraction configurable by environment; final provider, model and quotas are Phase 2 decisions. Prefer a single always-running service with frontend static build served by the backend (same origin, one deployment, WebSocket-friendly) and separately managed PostgreSQL. Redis optional for G1 and shared coordination/rate limiting, not a mandatory prerequisite for single-instance MVP. Docker deployment where helpful, not a requirement if verified native hosting is faster. Start with one backend process; only scale with coordinated simulation and cross-instance fan-out.

    Browser (REST + native WS)
       | same origin HTTPS/WSS
    FastAPI modular monolith
       |-- Auth + roles
       |-- Match simulator + scoring
       |-- Persistent delivery log + replay/WS hub
       |-- Prediction scoring + leaderboard
       |-- Fan chat + moderation
       |-- Grounded Ask service
       |-- Durable commentary jobs -> hosted LLM
       +-- PostgreSQL (source of truth)
       +-- optional Redis (cross-instance fan-out, rate limit)

Suggested modules: auth, matches, simulation, realtime, predictions, chat, ai, persistence, configuration. Keep the cricket rules deterministic and independent of transport and LLM. Avoid unnecessary agent frameworks, vector stores and microservices.

## 5. Engineering details and trade-offs
- Persist every delivery atomically with match/innings score state, monotonically increasing per-match sequence and commentary job. Unique match_id+seq. Timezone-aware timestamps. A single database-coordinated simulator owner; use transaction locks and recovery logic; no duplicate generators across restarts/deploys. Aim for 3-second cadence with margin, independent of AI or connected clients. On match end repeat with a new match cycle under stable demo ID, never reset seq, maintain cycle-aware prediction/score identities and history; document how innings/over are interpreted and how current cycle resets UI. No busy catch-up flood on downtime; maintain continuity of committed events and resume from persisted state. Do not delete historical deliveries solely to fit a free quota without reporting consequences.
- Score legal deliveries correctly; overs use cricket notation (e.g. 4.5 means four overs and five balls), run rate = runs*6/legal balls with zero-ball guard; handle extras such as wides/no-balls, wickets, innings outcomes consistently. Use original simulated teams/players, declare simulation scope and rules. Score board and delivery payload should use one authoritative state. Derive stored player stats from deliveries and validate aggregates. 
- Reconnect race: register the connection with a buffering queue before reading a consistent committed high-water mark. Replay ordered seq > since through watermark; buffer concurrent events; drain, deduplicate and transition to live under a per-connection synchronization boundary. On gaps fetch REST replay; client uses last processed seq and deduplicates. Bounded queues; disconnect slow consumers with reconnect rather than silently dropping balls. Use heartbeat/backoff and handle dead connections. A durable outbox/dispatch retry or explicit DB gap recovery avoids losing committed-but-not-broadcast events; don't rely on Redis as the only replay store.
- Prediction: scope uniqueness by player/match cycle/innings/over. Server validates requested over is eligible and rejects late submissions in the same transaction/lock domain as simulator updates. Allow predicting the upcoming over during its predecessor so the short demo window is usable; define and test indexing (proposed one-based innings and overs) in docs/UI. Count all runs credited to the batting total within the over, including extras. Score adjacent bucket by index (0-5 < 6-10 < 11+). Idempotent settlement and leaderboard updates. Define abandoned/partial innings handling explicitly without inventing official requirements.
- Chat: atomically enforce per-user rolling 10-second limit, including concurrent requests; return 429 when exceeded. Moderate before storing/broadcasting approved messages; abuse -> 422. Treat messages as untrusted data, no prompt execution. When model unavailable, fail closed with a clear retryable error rather than admitting unmoderated abuse or pretending AI approved it. Validate lengths and escape rendered text.
- AI commentary: persist a job for every ball, process asynchronously with bounded concurrency/retries and short timeouts. Fan receives score immediately; may see commentary pending, then an event correlated to seq. Use only the ball record, including authoritative metadata; never hallucinate scores/players. Validate output against permitted facts or use a constrained structured generation path. A deterministic safety fallback may be labeled as such and retried, never represented as LLM commentary. Genuine generated commentary coverage, backlog, provider failures, and latency should be measurable. Batching several ball records in a single API call is allowed as a design choice only if each line is grounded solely in its corresponding ball and validated/correlated. Do not drop jobs or hide quota failure.
- Ask: use allowlisted read-only tools/queries (e.g. current_score, top_scorer, player_stats, recent_balls, match_summary) based on authoritative PostgreSQL data, excluding private user data. These tool names are proposed because the supplied full brief contains no specific AI tool names; if a further official instruction defines names, preserve it. Use structured results, validate numerical claims against those results or directly format verified statistics, refuse unsupported questions, treat prompts as untrusted. No arbitrary SQL, no uncontrolled tools, no external knowledge posing as match data. Handle model timeouts honestly.
- UI: original mobile-first score centre; live score, legal-ball overs, feed, predictions/lock state, leaderboard, chat and Ask; connection and replay state, authentication flow, responsive desktop layout, loading/empty/errors, keyboard focus, semantic labels, appropriate aria-live updates (avoid flooding screen readers), contrast and reduced motion. Show simulated/demo label. No proprietary visual clone.
- Security: hash passwords, JWT expiration and verified role checks, no sensitive claims in logs, environment secrets, exact CORS allowlist if needed, TLS/WSS, input validation, safe rendering, rate limits and minimal exposed data. Use DB constraints as concurrency safety, not UI controls. Protect simulation and credentials. Document safe evaluator login process and fan test account; no public production admin password, provision admin via secret/env and authorized evaluator mechanism if required.
- Availability: at 3-second cadence, 28,800 delivery records/day, about 1.04 million over 36 days (until Jan 31). If faster, usage increases. Benchmark storage per row/index/job, retention, database/connection budgets, LLM API daily token/request limits (commentary, Q&A and moderation) and cost/credit expiration. No sleep or reliance on user laptop. Use observability for simulator freshness, seq gaps, backlog, broadcast latency, storage and provider errors. Check health/restart behavior. Phase 2 must verify sustainable limits; no claims that free services can guarantee these loads until tested.

## 6. Autonomous execution sequence
After the user completes Phase 2 provider/account verification and initializes or approves the new repository:
1. Confirm working directory is Krikbuzz Live, not NexusAI. Inspect existing tools and initialize missing project-only dependencies. Create README, ARCHITECTURE, AGENTS, PROJECT_STATUS, DECISIONS, WALKTHROUGH and test matrix early; use this blueprint as canonical task file.
2. Build persistence, migrations, auth and secure admin seeding, deterministic simulator, match list and replay APIs; write focused tests. Commit logically in the new repo.
3. Build WebSocket hub with race-free replay, scoreboard/feed UI, reconnect/backoff; contract tests and concurrent load tests. Build independent UI modules against agreed contracts if using Copilot; isolate changes in worktrees and integrate only inspected diffs.
4. Build prediction and leaderboard service, chat and moderation, async commentary and grounded Ask. Test concurrency, scoring, auth, timeouts and AI guardrails. Complete responsive accessible UX.
5. Deploy mandatory functionality as early as possible to verified free/approved hosting; run migrations safely, configure secrets externally, test public URL and real WS, never declare a passing check that wasn't executed. Keep build moving on unblocked local work if provider auth/quota blocks a branch; report blockers promptly.
6. Run unit/integration/contract tests, frontend build and browser smoke tests; live load test at 50 clients, controlled reconnect and restart recovery; measure delivery and replay. Fix and rerun. Record tests, command, outcome and limitations.
7. Implement G2 and then high-value optional extras (offline scorecard, voice, wicket notifications) only if feasible; G1 requires two genuinely working instances with shared Redis and simulation ownership. Never claim scale-out with one instance. Re-test mandatory functionality.
8. Have Copilot independently review tested code if available; inspect and fix findings. Do not wait on another agent if not configured. Review Git history for secrets and unrelated files, push verified commits, keep repository public. Do not submit competition form.
9. Produce delivery report with URLs, commit SHA, M1–M7 pass/fail/not-run evidence, bonus status, live latency results, ongoing availability/capacity risks, exact bugs remaining, 3-line submission draft under 600 characters, and walkthrough explanation. User personally reviews and submits.

## 7. Acceptance tests (not yet executed)
- Health exact JSON; signup/login exact shape; invalid credentials and role escalation denied; fan cannot simulate, authorized admin can.
- demo appears in matches; multiple deliveries persisted across restart; sequence increases across innings/cycles; REST since returns all later balls, ordered. Unit cases include extras, wickets, overs, zero legal balls, innings/cycle boundaries.
- 50 simultaneous clients each get identical sequence in order within 1 second of commit/publication under test load; use server-side monotonic measurement or synchronized timestamps and record methodology. Measure actual deployed link, not merely local. Verify healthy ball cadence <=3 s. Disconnect subset for multiple balls, reconnect with last seq while live publishing, prove no missing or duplicate applied events. Restart process and verify continuity.
- Prediction exact allowed buckets; authenticated fan; concurrent duplicates rejected; start-of-over lock atomic; correct/adjacent/wrong scores 10/3/0, settlement idempotent, leaderboard updates to connected clients.
- Chat visible to other fan in same match; no cross-match leak; six rapid messages -> rate limit; abusive example -> 422; simultaneous rate-limit test; moderation timeout doesn't leak unmoderated messages. Use harmless synthetic test data.
- For sampled real hosted LLM cases, every delivered ball gets verified commentary eventually, score delivery not delayed by slow/failed AI, protected data absent. Track commentary coverage and backlog during sustained load. Known match stats produce correct numbers; unknown/out-of-scope requests are refused; prompt injection can't invent stats or access arbitrary data. Mock provider tests complement but do not replace live-provider checks.
- Browser checks: mobile and desktop, keyboard, accessibility labels, all core flows, loading/empty/error, offline/reconnect behavior, incognito public URL. No dev-only mock UI presented as working production functionality.
- Documentation: README setup, .env.example with placeholders, test logins/provisioning, feature status, real AI usage log. ARCHITECTURE diagram, data model, trade-offs including 100,000 fan bottlenecks. WALKTHROUGH explain replay race, grounded stats, horizontal scaling and measured constraints; include debugging evidence. No invented metrics.
- Deployment: HTTPS and WSS, health and simulation with no open clients, data persists across restart, no secret leaks in history, account/credit/plan runway through Jan 31 verified as far as possible; report uncertainty honestly.

## 8. One master instruction to start Codex
Read this entire blueprint and treat it as the task definition. Work autonomously through the implementation and acceptance matrix, using available tools and only the verified free/explicitly approved infrastructure. Initialize the fresh Krikbuzz Live repo in its own directory if not already initialized; never operate on NexusAI. Build original code, test incrementally, commit coherent milestones, and keep PROJECT_STATUS.md updated with real evidence and blockers. Prioritize mandatory points and a live working app; pursue bonuses only when safe. Do not pause for ordinary implementation decisions; document reasonable assumptions, continue independent tasks when blocked, and request user input only for necessary external authentication, paid activation, irreversible actions or unresolved requirements. Do not bypass permission controls. Do not fake AI outputs, load tests, feature completion, credential access or availability. Continually run and fix tests; conclude with a verified deployment and repository report, actual limitations and a walkthrough guide. If interrupted, read PROJECT_STATUS and resume from the last verified checkpoint. The participant must personally understand and verify the final work and submit it.

If Codex supports /goal, use a short goal pointing to this file: "Deliver the original Krikbuzz Live project defined in Krikbuzz_Live_Codex_Blueprint.md. Implement, test, fix, document and deploy the mandatory M1–M7 features with exact contracts, verified infrastructure and no unapproved spending. Record evidence and blockers; add feasible bonuses only after mandatory features. Never change NexusAI or submit the competition entry."

## 9. Phase 1 closeout
Requirements, architecture, execution plan, exact contract and acceptance matrix captured. Not implemented or tested. Phase 2 remains: validate existing accounts/student benefits, always-on host, PostgreSQL, optional Redis, actual hosted LLM quota and authorized credentials; verify deployment and storage runway through 31 January. No account activation, repo creation or provider selection performed in this planning phase.
