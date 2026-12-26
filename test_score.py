from score import start, delivery, upcoming, points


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


def test_points():
    assert [points("0-5", v) for v in (5, 6, 10, 11)] == [10, 3, 3, 0]
    assert [points("11+", v) for v in (5, 6, 10, 11)] == [0, 3, 3, 10]
