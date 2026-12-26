export type Ball = {
  batting?: Record<string, { runs: number; balls: number; out: boolean }>;
  seq: number;
  cycle: number;
  innings: number;
  over: number;
  started: boolean;
  end: boolean;
  result?: string;
  team: string;
  target: number;
  runs: number;
  wickets: number;
  overs: string;
  legal: number;
  rate: number;
  player: string;
  event: string | number;
  line?: string;
  added: number;
};
export function next(s: Ball) {
  if (s.result) return [s.cycle + 1, 1, 1];
  if (s.end) return [s.cycle, 2, 1];
  const n = Math.floor(s.legal / 6) + 1 + Number(s.started);
  if (n > 5) return s.innings === 1 ? [s.cycle, 2, 1] : [s.cycle + 1, 1, 1];
  return [s.cycle, s.innings, n];
}
export function append<T extends { seq: number }>(list: T[], b: T) {
  if (list.length && b.seq <= list[list.length - 1].seq) return list;
  return [...list.slice(-29), b];
}
