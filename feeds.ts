export type Ball = {
  partnerships?: {
    pair: [string, string];
    runs: number;
    balls: number;
    out?: string;
    bowler?: string;
  }[];
  batting?: Record<
    string,
    {
      runs: number;
      balls: number;
      fours?: number;
      sixes?: number;
      out: boolean;
    }
  >;
  bowling?: Record<string, { runs: number; balls: number; wickets: number }>;
  onStrike?: string;
  nonStriker?: string;
  fielding?: string;
  nextBowler?: string;
  bowler?: string;
  margin?: string;
  standRuns?: number;
  standBalls?: number;
  freeHit?: boolean;
  wides?: number;
  noBalls?: number;
  falls?: { player: string; runs: number; overs: string }[];
  at: string;
  seq: number;
  cycle: number;
  innings: number;
  over: number;
  started: boolean;
  overRuns: number;
  overEnds?: [number, number][];
  awards?: Record<string, number> | null;
  end: boolean;
  result?: string;
  team: string;
  rosters?: Record<string, string[]>;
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
export function bowlingFigures({ runs, balls }: { runs: number; balls: number }) {
  return {
    overs: Math.floor(balls / 6) + "." + (balls % 6),
    economy: balls ? ((6 * runs) / balls).toFixed(2) : "-",
  };
}

export function chaseComparison(first: Ball | null, chase: Ball, index: number) {
  if (first?.innings !== 1 || chase.innings !== 2 || first.cycle !== chase.cycle)
    return;
  const prior = first.overEnds?.[index];
  const current = chase.overEnds?.[index];
  if (!prior || !current) return;
  const gap = current[0] - prior[0];
  const difference = gap === 0
    ? "Scores level"
    : Math.abs(gap) + (Math.abs(gap) === 1 ? " run " : " runs ") + (gap > 0 ? "ahead" : "behind");
  return `${first.team} ${prior[0]}/${prior[1]} · ${difference}`;
}

export function battingRows(card: Ball) {
  const figures = card.batting ?? {};
  // Include partners who never faced a ball, in order of entry.
  const names = new Set(card.partnerships?.flatMap((stand) => stand.pair));
  for (const name of [...Object.keys(figures), card.onStrike, card.nonStriker]) {
    if (name) names.add(name);
  }
  return Array.from(names, (name) => [
    name,
    figures[name] ?? { runs: 0, balls: 0, fours: 0, sixes: 0, out: false },
  ] as const);
}

type Leader = { id: number; name: string; points: number };
export type Standings = {
  cycle: number;
  rows: (Leader & { change?: string })[];
};

export function updateStandings(old: Standings | undefined, cycle: number, leaders: Leader[]): Standings {
  if (!old || old.cycle !== cycle) return { cycle, rows: leaders };
  const previous = new Map(old.rows.map((row, i) => [row.id, i]));
  const rows = leaders.map((row, i) => {
    const index = previous.get(row.id);
    if (index === undefined) return { ...row, change: "New" };
    const gain = row.points - old.rows[index].points;
    const movement = index - i;
    const changes = [];
    if (gain > 0) changes.push(`+${gain} pts`);
    if (movement) changes.push(movement > 0 ? `Up ${movement}` : `Down ${-movement}`);
    return { ...row, change: changes.join(" / ") };
  });
  return { cycle, rows };
}

export function overProgress(s: Ball) {
  const balls = s.legal - (s.over - 1) * 6;
  return `Over ${s.over} · ${balls} of 6 legal balls`;
}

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

export function chase(s: Ball) {
  if (!s.target || s.end) return "";
  const remaining = 30 - s.legal;
  const needed = s.target - s.runs;
  return `Need ${needed} from ${remaining} ${remaining === 1 ? "ball" : "balls"} / Required rate ${((needed * 6) / remaining).toFixed(2)}`;
}

export function receipt(b: Ball, bucket: string) {
  const score = b.awards?.[bucket];
  if (score !== undefined) return `${b.overRuns} runs / +${score} pts`;
  if (b.end && b.started) return "Over cut short / Unscored";
  if (b.started) return `${b.overRuns} runs so far`;
  return "Result unavailable";
}

type Over = Pick<Ball, "cycle" | "innings" | "over">;
export type Prediction = Over & { bucket: string; points: number | null };

function compare(a: Over, b: Over) {
  return a.cycle - b.cycle || a.innings - b.innings || a.over - b.over;
}

export function pickHistory(feed: Ball[], picks: Prediction[]) {
  const messages = new Map<string, string>();
  const current = feed.at(-1);
  if (!current) return messages;
  for (const p of picks.slice().sort((a, b) => compare(b, a))) {
    const ball = [...feed].reverse().find((b) => compare(b, p) === 0);
    let outcome: string;
    if (ball) outcome = receipt(ball, p.bucket);
    else if (p.points != null) outcome = `+${p.points} pts`;
    else if (
      compare(current, p) > 0 ||
      (current.end &&
        current.cycle === p.cycle &&
        current.innings === p.innings)
    )
      outcome = "Over skipped or cut short / Unscored";
    else continue;
    const id = [p.cycle, p.innings, p.over].join("/");
    messages.set(
      id,
      `Match ${p.cycle}, innings ${p.innings}, over ${p.over} / Pick ${p.bucket} / ${outcome}`,
    );
    if (messages.size === 2) break;
  }
  return messages;
}

export function delayed(ball: Ball, newest: Ball) {
  return !ball.line && Date.parse(newest.at) - Date.parse(ball.at) > 12000;
}

export function restoreLines(feed: Ball[], snapshot: Ball[]) {
  const lines = new Map(snapshot.map((ball) => [ball.seq, ball.line]));
  return feed.map((ball) => {
    const line = lines.get(ball.seq);
    return !ball.line && line ? { ...ball, line } : ball;
  });
}

export function commentaryText(ball: Ball, newest: Ball) {
  if (ball.line) return ball.line;
  const status = delayed(ball, newest) ? "AI commentary delayed" : "AI commentary pending";
  return ball.player + " / " + status;
}

// A moderated message can arrive via HTTP, WebSocket and reconnect history.
export function mergeChat<T extends { id: number }>(old: T[], incoming: T[]) {
  const byId = new Map(old.map((message) => [message.id, message]));
  for (const message of incoming) byId.set(message.id, message);
  return Array.from(byId.values())
    .sort((a, b) => a.id - b.id)
    .slice(-40);
}
