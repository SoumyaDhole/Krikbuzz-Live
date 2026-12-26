import { test, expect } from "vitest";
import { append, next, Ball } from "./feeds";
test("deduplication and next over", () => {
  const b = { seq: 2, cycle: 1, innings: 1, legal: 25, started: true } as Ball;
  expect(next(b)).toEqual([1, 2, 1]);
  expect(next({ ...b, innings: 2 })).toEqual([2, 1, 1]);
  expect(append([b], b)).toEqual([b]);
  expect(append([b], { ...b, seq: 3 })).toHaveLength(2);
});
