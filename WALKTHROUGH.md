# Personal walkthrough rehearsal

Allow 20 minutes. Only describe work you can explain and verify. Read the blueprint timing instructions before starting the real walkthrough.

**0–3 minutes.** Open a private window. Point to simulation, cycle, batting side, legal overs, rate and target. Follow a delivery into the recent list. A wide or no-ball adds a run without advancing the number of legal balls. Show a model line arriving after the score.

**3–6 minutes.** Open DevTools Network and inspect /ws. Copy the latest sequence number. Disconnect for nine seconds. Reconnect with that cursor. Compare REST /balls?since= with the live sequence. Explain why a durable log, a bounded socket queue and periodic database reads matter if Redis loses a publication. Find the replay loop in server.py.

**6–10 minutes.** Create a fan using disposable data. Predict an upcoming over in two tabs. Explain why locking the match row prevents a late pick, and why the composite primary key stops duplicates. Sum the over from the feed including extras. Wait for leaderboard changes. Explain how an unfinished chase is treated.

**10–13 minutes.** Use Fan chat from one tab and observe the second. Show the moderation and rolling limit code. Explain the SELECT FOR UPDATE fan lock. Show admin denial from the fan account. Explain why the role comes from the database, even when the client requests admin.

**13–16 minutes.** Ask Score and Top scorer. Inspect the cycle query. Explain that the model picks a permitted tool, the server adds up stored bat runs, and unsupported questions are refused. Test weather. Compare the recap with completed deliveries. Show the commentary job retry fields and explain the early batch failure.

**16–18 minutes.** Use offline reload for the saved score. Restore network. Explain that two workers on one VM provide process fan-out. PostgreSQL coordinates a single simulation. Discuss the measured socket delay, host clock, inference usage and failure budget from TEST_MATRIX.md.

**18–20 minutes.** Show the score tests, frontend race fix and deployment service. Explain infrastructure limits and the next design for 100,000 fans. Describe participant decisions and AI-authored work accurately. Review all code yourself before submitting.
