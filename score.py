from random import SystemRandom

# Public delivery numbers must never determine outcomes in a prediction game.
_rng = SystemRandom()

BUCKETS = ("0-5", "6-10", "11+")
TEAMS = ["Pune Kites", "Goa Tide"]
PLAYERS = [
    ["Arin", "Dev", "Ravi", "Kabir", "Jay", "Vihaan"],
    ["Niko", "Ajay", "Sid", "Manu", "Zain", "Kiran"],
]
OVERS = 5


def points(bucket, total):
    distance = abs(BUCKETS.index(bucket) - int(total > 5) - int(total > 10))
    return (10, 3, 0)[distance]


def start(cycle=1, seq=0, target=None):
    return dict(
        seq=seq,
        cycle=cycle,
        innings=2 if target else 1,
        target=target,
        batting={},
        bowling={},
        overEnds=[],
        falls=[],
        wides=0,
        noBalls=0,
        freeHit=False,
        standRuns=0,
        standBalls=0,
        partnerships=[],
        runs=0,
        wickets=0,
        legal=0,
        overs="0.0",
        rate=0,
        overRuns=0,
        started=False,
        striker=0,
        partner=1,
        team=TEAMS[int(bool(target))],
    )


def upcoming(s):
    if s.get("result"):
        return s["cycle"] + 1, 1, 1
    if s.get("end"):
        return s["cycle"], 2, 1
    over = s["legal"] // 6 + 1 + int(s["started"])
    if over > OVERS:
        return (s["cycle"], 2, 1) if s["innings"] == 1 else (s["cycle"] + 1, 1, 1)
    return s["cycle"], s["innings"], over


def draw(last):
    # W is always credited to the bowler. This simulation has no run-outs.
    protected = last.get("freeHit") and not last.get("end")
    return _rng.choices(
        [0, 1, 2, 3, 4, 6, "W", "wd", "nb"],
        [30, 34, 12, 2, 11, 5, 0 if protected else 5, 3, 2],
    )[0]


def delivery(last, event):
    if last.get("result"):
        s = start(last["cycle"] + 1, last["seq"])
    elif last.get("end"):
        s = start(last["cycle"], last["seq"], last["runs"] + 1)
    else:
        s = last.copy()
    batting = PLAYERS[s["innings"] - 1]
    # Each of the five overs has a distinct bowler from the fielding six.
    fielding = PLAYERS[2 - s["innings"]]
    a, b = s["striker"], s["partner"]
    stand_index = s["wickets"]
    extra = int(event in ("wd", "nb"))
    bat = event if isinstance(event, int) else 0
    wicket = event == "W"
    total = bat + extra
    legal = s["legal"] + 1 - extra
    complete = not extra and legal % 6 == 0
    if not s["started"]:
        s["overRuns"] = 0
    s.update(
        seq=s["seq"] + 1,
        over=s["legal"] // 6 + 1,
        event=event,
        extra=extra,
        bat=bat,
        added=total,
        player=PLAYERS[s["innings"] - 1][a],
        runs=s["runs"] + total,
        wickets=s["wickets"] + wicket,
        overRuns=s["overRuns"] + total,
        legal=legal,
        overs=f"{legal // 6}.{legal % 6}",
        complete=complete,
        started=not complete,
    )
    if complete and "overEnds" in s:
        s["overEnds"] = [*s["overEnds"], [s["runs"], s["wickets"]]]
    # A receipt uses the same bucket scores that the transaction settles.
    s["awards"] = (
        {bucket: points(bucket, s["overRuns"]) for bucket in BUCKETS}
        if complete
        else None
    )
    # Replay accepts the actual historical event even under older draw rules.
    s["freeHit"] = event == "nb" or (event == "wd" and s["freeHit"])
    s["wides"] += int(event == "wd")
    s["noBalls"] += int(event == "nb")
    if wicket:
        s["falls"] = [*s["falls"], dict(player=s["player"], runs=s["runs"], overs=s["overs"])]
    s["rate"] = round(s["runs"] * 6 / legal, 2) if legal else 0
    # Copy both levels so historic score snapshots cannot change on later balls.
    s["batting"] = record_batter(s.get("batting", {}), s)
    bowler = fielding[s["over"] - 1]
    s["bowling"] = record_bowler(s["bowling"], bowler, s)
    # The wicket ball belongs to the departing pair, even on the last ball
    # of an over. Capture both names before replacement and strike rotation.
    stand = dict(
        pair=[batting[min(a, b)], batting[max(a, b)]],
        runs=s["standRuns"] + total,
        balls=s["standBalls"] + int(not extra),
    )
    if wicket:
        stand.update(out=s["player"], bowler=bowler)
    s["partnerships"] = [*s["partnerships"][:stand_index], stand]
    s["standRuns"] = 0 if wicket else stand["runs"]
    s["standBalls"] = 0 if wicket else stand["balls"]
    s.update(bowler=bowler, fielding=TEAMS[2 - s["innings"]])
    if wicket:
        a = s["wickets"] + 1
    if bat % 2:
        a, b = b, a
    if complete:
        a, b = b, a
    s.update(striker=a, partner=b)
    s["end"] = (
        legal == 6 * OVERS or s["wickets"] == 5 or s["runs"] >= (s["target"] or 10000)
    )
    if not s["end"]:
        s.update(
            onStrike=batting[a], nonStriker=batting[b], nextBowler=fielding[legal // 6]
        )
    else:
        s.update(onStrike=None, nonStriker=None, nextBowler=None, freeHit=False)
    if s["end"] and s["target"]:
        diff = s["runs"] - s["target"] + 1
        s["result"] = "Tie" if not diff else TEAMS[int(diff > 0)] + " win"
        if diff > 0:
            remaining = 5 - s["wickets"]
            s["margin"] = f"{remaining} wicket" + ("s" if remaining != 1 else "")
        elif diff < 0:
            s["margin"] = f"{-diff} run" + ("s" if diff != -1 else "")
    return s


def record_bowler(card, name, ball):
    old = card.get(name, {"runs": 0, "balls": 0, "wickets": 0})
    return {
        **card,
        name: {
            "runs": old["runs"] + ball["added"],
            "balls": old["balls"] + int(not ball["extra"]),
            "wickets": old["wickets"] + int(ball["event"] == "W"),
        },
    }


def record_batter(card, ball):
    name = ball["player"]
    old = card.get(name, {"runs": 0, "balls": 0})
    return {
        **card,
        name: {
            "runs": old["runs"] + ball["bat"],
            "balls": old["balls"] + int(not ball["extra"]),
            "fours": old.get("fours", 0) + int(ball["bat"] == 4),
            "sixes": old.get("sixes", 0) + int(ball["bat"] == 6),
            "out": ball["event"] == "W",
        },
    }


def rebuild_card(events):
    card = {}
    for ball in events:
        card = record_batter(card, ball)
    return card


def restore_innings(old, events):
    """Populate a legacy snapshot from the ordered events for that innings."""
    rebuilt = start(old["cycle"], old["seq"] - len(events), old["target"])
    for event in events:
        rebuilt = delivery(rebuilt, event)
    if any(
        rebuilt[k] != old[k]
        for k in ("seq", "legal", "runs", "wickets", "striker", "partner")
    ):
        raise ValueError("Innings replay disagrees with stored score")
    return rebuilt
