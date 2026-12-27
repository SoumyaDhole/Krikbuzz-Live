import { test, expect } from "vitest";
import { commentaryText, receipt, chase, append, next, Ball } from "./feeds";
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

import { mergeChat } from "./feeds";

test("chat keeps approved replies through a stale reconnect and duplicate echo", () => {
  const log = Array.from({ length: 40 }, (_, i) => ({ id: i + 1 }));
  const ack = { id: 41 };
  const merged = mergeChat(mergeChat([ack], log), [ack]);
  expect(merged).toEqual([...log.slice(1), ack]);
});
