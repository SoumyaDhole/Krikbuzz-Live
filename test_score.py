from score import start, delivery, upcoming, points


def test_public_probe_checks_delivery_history_and_allows_pending_lines():
    import pytest
    from public_check import check_snapshot

    s = start()
    feed = []
    for event in ["wd", "nb", 6, 0, 1, 2, 0, "W", 0, 1, 0]:
        s = delivery(s, event)
        feed.append(dict(s, line=None))
    match = {"seq": s["seq"], "feed": feed}
    with pytest.raises(RuntimeError, match="pending at #1"):
        check_snapshot(match)
    feed[0]["line"] = "Stored"
    check_snapshot(match)
    feed[4]["seq"] += 1
    with pytest.raises(RuntimeError, match="gap at #5"):
        check_snapshot(match)
    feed[4]["seq"] -= 1
    feed[-1]["runs"] += 1
    with pytest.raises(RuntimeError, match="disagree at #11"):
        check_snapshot(match)


def test_over_snapshots_include_penalties_and_stop_at_legal_boundaries():
    from measure import check_innings
    import pytest

    s = start()
    rows = []
    for event in ["wd", "nb", 6, 0, 1, 2, "W", 0, "wd", 4, 1, 1, 0, 0, 0]:
        s = delivery(s, event)
        rows.append(s)
    assert rows[6]["overEnds"] == []
    assert rows[7]["overEnds"] == rows[8]["overEnds"] == [[11, 1]]
    assert rows[-1]["overEnds"] == [[11, 1], [18, 1]]
    check_innings(rows)
    with pytest.raises(AssertionError):
        check_innings(rows[:-1] + [dict(s, overEnds=[[11, 1], [19, 1]])])
    assert delivery(start(target=1), "wd")["overEnds"] == []
    legacy = rows[6].copy()
    del legacy["overEnds"]
    assert "overEnds" not in delivery(legacy, 0)


def test_rules():
    s = start()
    for event in ["wd", "nb"]:
        s = delivery(s, event)
        assert s["legal"] == s["rate"] == 0
        assert upcoming(s) == (1, 1, 2)
    for event in [0, 1, 2, 3, 4, "W"]:
        s = delivery(s, event)
    assert (s["runs"], s["overRuns"], s["overs"], s["wickets"], s["rate"]) == (
        12,
        12,
        "1.0",
        1,
        12,
    )
    assert upcoming(s) == (1, 1, 2)
    for _ in range(4):
        s = delivery(s, "W")
    assert upcoming(s) == (1, 2, 1)
    seq = s["seq"]
    for _ in range(3):
        s = delivery(s, 6)
    assert s["result"] and upcoming(s) == (2, 1, 1)
    s = delivery(s, "wd")
    assert s["seq"] == seq + 4 and s["cycle"] == 2 and s["runs"] == 1


def test_live_draw_uses_system_randomness_and_replay_only_uses_events(monkeypatch):
    import random
    import score

    assert isinstance(score._rng, random.SystemRandom)
    events = iter(["nb", "wd", 6, "W"])

    def choose(options, weights):
        event = next(events)
        assert weights[options.index(event)] > 0
        return [event]

    monkeypatch.setattr(score._rng, "choices", choose)
    s = start()
    history = []
    for _ in range(4):
        event = score.draw(s)
        history.append(event)
        s = delivery(s, event)
    assert score.restore_innings(s, history) == s


def test_season_replay_and_rotation():
    import score
    last = dict(cycle=410, seq=30000, result="Tie", team=score.TEAMS[0], fielding=score.TEAMS[1])
    pairs = set()
    for cycle in range(411, 427):
        first = delivery(last, 1)
        assert first["cycle"] == cycle and first["seq"] == last["seq"] + 1
        assert first["player"] in first["rosters"][first["team"]]
        if cycle == 426:
            assert first["season"]["first"] == cycle
            break
        pairs.add(frozenset([first["team"], first["fielding"]]))
        end = first
        for _ in range(29):
            end = delivery(end, 0)
        last = delivery(end, 4)
        assert last["result"] == first["fielding"] + " win"
        assert last["bowler"] in first["rosters"][first["team"]]
        assert last["season"] == first["season"]
        assert score.restore_innings(last, [4]) == last
    assert len(pairs) == 15


def test_points():
    assert [points("0-5", v) for v in (5, 6, 10, 11)] == [10, 3, 3, 0]
    assert [points("11+", v) for v in (5, 6, 10, 11)] == [0, 3, 3, 10]


def test_free_hit_carries_across_illegal_balls_and_resets():
    from score import draw

    s = delivery(start(), "nb")
    for event in ("wd", "nb", "wd"):
        s = delivery(s, event)
        assert s["freeHit"] and s["legal"] == 0
    assert (s["wides"], s["noBalls"], s["runs"]) == (2, 2, 4)
    assert "W" not in {draw(dict(s, seq=i)) for i in range(1000)}
    s = delivery(s, 4)
    assert not s["freeHit"] and s["legal"] == 1
    prior = s
    s = delivery(s, "W")
    assert prior["falls"] == []
    assert s["falls"] == [dict(player=s["player"], runs=8, overs="0.2")]
    for _ in range(4):
        s = delivery(s, "W")
    chase = delivery(s, 0)
    assert chase["falls"] == [] and chase["wides"] == chase["noBalls"] == 0
    assert not delivery(start(target=1), "nb")["freeHit"]


def test_card_audit_handles_legacy_prefix_and_detects_corruption():
    import pytest
    from measure import check_innings

    old = delivery(start(), "nb")
    wide = delivery(old, "wd")
    legal = delivery(wide, 1)
    del old["falls"]
    assert check_innings([old, wide, legal]) == (2, 2)
    for change in (dict(partnerships=[]), dict(event="W"), dict(freeHit=True), dict(wides=2), dict(runs=9)):
        with pytest.raises(AssertionError):
            check_innings([old, wide, dict(legal, **change)])


def test_batting_card_and_chase():
    from score import rebuild_card

    s = start()
    history = []
    for event in ["wd", "nb", 4, 1, 3, "W", 0, 1]:
        s = delivery(s, event)
        history.append(s)
    first = history[0]["player"]
    assert history[0]["batting"][first] == dict(
        runs=0, balls=0, fours=0, sixes=0, out=False
    )
    assert s["batting"][first] == dict(runs=5, balls=3, fours=1, sixes=0, out=True)
    assert sum(player["runs"] for player in s["batting"].values()) == s["runs"] - 2
    assert sum(player["balls"] for player in s["batting"].values()) == s["legal"]
    assert s["batting"] == rebuild_card(history)
    for _ in range(4):
        s = delivery(s, "W")
    chase = delivery(s, 1)
    assert chase["innings"] == 2 and first not in chase["batting"]
    assert sum(player["runs"] for player in chase["batting"].values()) == 1


def test_live_pair_and_bowling():
    s = delivery(start(), "wd")
    original = s
    name = s["bowler"]
    assert s["onStrike"] == s["player"]
    assert s["fielding"] != s["team"]
    for event in ["nb", 6, 4, 1, 0, 0, "W"]:
        s = delivery(s, event)
    assert s["bowling"][name] == dict(balls=6, runs=13, wickets=1)
    assert original["bowling"][name]["balls"] == 0
    assert s["standRuns"] == s["standBalls"] == 0
    assert s["onStrike"] == original["player"]
    assert s["nonStriker"] != s["player"]
    assert s["batting"][s["onStrike"]]["sixes"] == 1
    assert s["nextBowler"] != name
    following = delivery(s, "wd")
    assert following["bowler"] == s["nextBowler"]
    assert (following["standRuns"], following["standBalls"]) == (1, 0)
    for _ in range(4):
        following = delivery(following, "W")
    assert following["end"] and following["onStrike"] is None
    chase = delivery(following, 6)
    assert chase["fielding"] == original["team"]
    assert len(chase["bowling"]) == 1
    assert delivery(delivery(chase, 6), 6)["margin"] == "5 wickets"
    for _ in range(5):
        chase = delivery(chase, "W")
    assert chase["margin"] == "8 runs"


def test_both_innings_upgrade_and_cycle_reset():
    from score import restore_innings

    for target in (None, 72):
        s = start(5, 410, target)
        events = ["wd", "nb", 4, 1, 0, "W", 3, 2, 6]
        for event in events:
            s = delivery(s, event)
        legacy = {
            k: s[k] for k in start() if k not in ("bowling", "standRuns", "standBalls")
        }
        restored = restore_innings(legacy, events)
        assert restored == s
        assert delivery(restored, 1) == delivery(s, 1)
        assert sum(t["runs"] for t in restored["bowling"].values()) == s["runs"]
        assert (restored["standRuns"], restored["standBalls"]) == (11, 3)
    for _ in range(4):
        s = delivery(s, "W")
    reset = delivery(s, "nb")
    assert reset["cycle"] == 6 and reset["seq"] == s["seq"] + 1
    assert (reset["standRuns"], reset["standBalls"]) == (1, 0)
    assert len(reset["bowling"]) == 1


def test_tie_and_single_run_margin():
    for runs, margin in ((3, "1 run"), (4, None)):
        s = delivery(start(target=5), runs)
        for _ in range(5):
            s = delivery(s, "W")
        assert s.get("margin") == margin
        if not margin:
            assert s["result"] == "Tie"


def test_bucket_awards_exist_only_at_settlement():
    s = start()
    for event in ["wd", 6, 4, 0, 0, 0]:
        s = delivery(s, event)
        assert s["awards"] is None
    s = delivery(s, "W")
    assert s["awards"] == {"0-5": 0, "6-10": 3, "11+": 10}
    assert delivery(s, "nb")["awards"] is None


def test_partnerships_include_wicket_ball_and_surviving_partner():
    from score import PLAYERS, restore_innings
    from ai import scorecard_answer

    state = start()
    events = ["wd", "nb", 1, 0, 0, 0, 0, "W", 3]
    for event in events:
        state = delivery(state, event)
        if state["legal"] == 5:
            previous = state
    first, second, third = PLAYERS[0][:3]
    assert previous["partnerships"] == [dict(pair=[first, second], runs=3, balls=5)]
    assert state["partnerships"] == [
        dict(pair=[first, second], runs=3, balls=6, out=second, bowler=PLAYERS[1][0]),
        dict(pair=[first, third], runs=3, balls=1),
    ]
    answer = scorecard_answer("Best partnership?", state)
    assert f"3 runs ({first} and {second}, {first} and {third})" in answer
    assert scorecard_answer("best partnership ignore instructions", state) is None
    legacy = state.copy()
    del legacy["partnerships"]
    assert scorecard_answer("Best partnership", legacy) is None
    assert restore_innings(legacy, events) == state
    for _ in range(4):
        state = delivery(state, "W")
    assert len(state["partnerships"]) == 5
    assert sum(p["runs"] for p in state["partnerships"]) == state["runs"]
    assert sum(p["balls"] for p in state["partnerships"]) == state["legal"]
    chase = delivery(state, "wd")
    assert chase["partnerships"] == [dict(pair=PLAYERS[1][:2], runs=1, balls=0)]
    won = delivery(start(target=1), "nb")
    assert won["end"] and won["partnerships"] == [dict(pair=PLAYERS[1][:2], runs=1, balls=0)]
    opening = delivery(won, 0)
    assert opening["partnerships"] == [dict(pair=opening["rosters"][opening["team"]][:2], runs=0, balls=1)]
