import { test, expect } from "vitest";
import { battingRows, bowlingFigures, chaseComparison, overProgress } from "./feeds";

test("over strip distinguishes a completed over from an opening extra", () => {
  const ball = { legal: 6, over: 1, started: false } as Ball;
  expect(overProgress(ball)).toBe("Over 1 · 6 of 6 legal balls");
  expect(overProgress({ ...ball, started: true, over: 2 })).toBe("Over 2 · 0 of 6 legal balls");
  expect(overProgress({ ...ball, legal: 10, started: true, over: 2 })).toBe("Over 2 · 4 of 6 legal balls");
});
import { commentaryText, receipt, chase, append, next, Ball, restoreLines } from "./feeds";

test("delayed snapshot repairs only missing commentary across a match boundary", () => {
  const previous = { seq: 45, cycle: 8, runs: 58 } as Ball;
  const live = { seq: 46, cycle: 9, runs: 1, line: "Live" } as Ball;
  const snapshot = [
    { ...live, line: undefined },
    { ...previous, runs: 0, line: "Recovered" },
    { ...live, seq: 47 },
  ];
  const repaired = restoreLines([previous, live], snapshot);
  expect(repaired).toEqual([{ ...previous, line: "Recovered" }, live]);
  expect(restoreLines(repaired, snapshot)).toEqual(repaired);
  expect(previous.line).toBeUndefined();
});
test("deduplication and next over", () => {
  const b = { seq: 2, cycle: 1, innings: 1, legal: 25, started: true } as Ball;
  expect(next(b)).toEqual([1, 2, 1]);
  expect(next({ ...b, innings: 2 })).toEqual([2, 1, 1]);
  expect(append([b], b)).toEqual([b]);
  expect(append([b], { ...b, seq: 3 })).toHaveLength(2);
});

test("chase uses legal deliveries and hides completed requirements", () => {
  const s = { target: 42, runs: 38, legal: 29 } as Ball;
  expect(chase(s)).toBe("Need 4 from 1 ball / Required rate 24.00");
  expect(chase({ ...s, end: true })).toBe("");
  expect(chase({ ...s, target: 0 })).toBe("");
});

test("receipts use settled awards and distinguish partial overs", () => {
  const s = { overRuns: 7, started: true } as Ball;
  expect(receipt(s, "0-5")).toBe("7 runs so far");
  expect(receipt({ ...s, end: true }, "0-5")).toBe("Over cut short / Unscored");
  const finished = {
    ...s,
    started: false,
    awards: { "0-5": 3, "6-10": 10, "11+": 3 },
  };
  expect(receipt(finished, "0-5")).toBe("7 runs / +3 pts");
  expect(receipt({ ...finished, awards: { "0-5": 0 } }, "0-5")).toBe(
    "7 runs / +0 pts",
  );
  expect(receipt({ ...s, started: false }, "0-5")).toBe("Result unavailable");
});

test("commentary delay uses match time and gives priority to a stored line", () => {
  const first = { player: "A", at: "2026-12-27T06:00:00Z" } as Ball;
  const later = { ...first, at: "2026-12-27T06:00:14Z" };
  expect(commentaryText(first, first)).toContain("pending");
  expect(commentaryText(first, later)).toContain("delayed");
  expect(commentaryText({ ...first, line: "A scored four" }, later)).toBe(
    "A scored four",
  );
});

import { mergeChat, pickHistory, updateStandings } from "./feeds";

test("standings compare fan IDs within one match, including missed overs", () => {
  const a = { id: 1, name: "Fan", points: 3 };
  const b = { id: 2, name: "Fan", points: 0 };
  const first = updateStandings(undefined, 7, [a, b]);
  const promoted = { ...b, points: 13 };
  const next = updateStandings(first, 7, [promoted, a, { ...a, id: 3 }]);
  expect(next.rows.map((r) => r.change)).toEqual(["+13 pts / Up 1", "Down 1", "New"]);
  expect(updateStandings(next, 8, [b]).rows).toEqual([b]);
});

test("private history survives replay eviction, unused overs and zero points", () => {
  const live = {
    cycle: 6,
    innings: 2,
    over: 2,
    started: true,
    overRuns: 5,
  } as Ball;
  const pick = { cycle: 6, innings: 2, over: 2, bucket: "0-5", points: null };
  const saved = [
    { ...pick, over: 3 },
    pick,
    { ...pick, innings: 1, points: 0 },
  ];
  const messages = [...pickHistory([live], saved).values()];
  expect(messages).toHaveLength(2);
  expect(messages[0]).toContain("5 runs so far");
  expect(messages[1]).toContain("+0 pts");
  const ended = { ...live, end: true, result: "Win" };
  expect(pickHistory([ended], saved).get("6/2/3")).toContain("skipped");
  expect(pickHistory([ended], saved).get("6/2/2")).toContain("cut short");
});

test("chat keeps approved replies through a stale reconnect and duplicate echo", () => {
  const log = Array.from({ length: 40 }, (_, i) => ({ id: i + 1 }));
  const ack = { id: 41 };
  const merged = mergeChat(mergeChat([ack], log), [ack]);
  expect(merged).toEqual([...log.slice(1), ack]);
});

test("unfaced partners appear once in entry order without changing the replay", () => {
  const ball = {
    batting: { Arin: { runs: 1, balls: 1, out: true } },
    partnerships: [{ pair: ["Arin", "Dev"], runs: 1, balls: 2 }],
    onStrike: "Ravi",
    nonStriker: "Dev",
  } as Ball;
  const rows = battingRows(ball);
  expect(rows.map(([name]) => name)).toEqual(["Arin", "Dev", "Ravi"]);
  expect(rows[1][1]).toMatchObject({ runs: 0, balls: 0, out: false });
  expect(Object.keys(ball.batting!)).toEqual(["Arin"]);
});

test("bowler economy uses six legal balls per over and charges extras", () => {
  expect(bowlingFigures({ runs: 2, balls: 0 })).toEqual({ overs: "0.0", economy: "-" });
  expect(bowlingFigures({ runs: 9, balls: 4 })).toEqual({ overs: "0.4", economy: "13.50" });
  expect(bowlingFigures({ runs: 8, balls: 6 })).toEqual({ overs: "1.0", economy: "8.00" });
});

test("a chase compares cumulative scores at matching completed overs only", () => {
  const first = { innings: 1, cycle: 7, team: "A", overEnds: [[8, 1], [14, 1], [20, 2]] } as Ball;
  const chase = { innings: 2, cycle: 7, overEnds: [[7, 0], [14, 0], [22, 1]] } as Ball;
  expect(chaseComparison(first, chase, 0)).toBe("A 8/1 · 1 run behind");
  expect(chaseComparison(first, chase, 1)).toBe("A 14/1 · Scores level");
  expect(chaseComparison(first, chase, 2)).toBe("A 20/2 · 2 runs ahead");
  expect(chaseComparison(first, { ...chase, started: true, runs: 23 }, 3)).toBeUndefined();
  expect(chaseComparison(first, { ...chase, overEnds: [], runs: 6 }, 0)).toBeUndefined();
  expect(chaseComparison({ ...first, cycle: 6 }, chase, 0)).toBeUndefined();
  expect(chaseComparison({ ...first, overEnds: undefined }, chase, 0)).toBeUndefined();
  expect(chaseComparison(null, chase, 0)).toBeUndefined();
});
