import { useState, useEffect, useRef, FormEvent } from "react";
import { createRoot } from "react-dom/client";
import {
  battingRows,
  bowlingFigures,
  chaseComparison,
  mergeChat,
  updateStandings,
  Standings,
  commentaryText,
  delayed,
  restoreLines,
  pickHistory,
  Prediction,
  chase,
  overProgress,
  Ball,
  next,
  append,
} from "./feeds";
import "./style.css";

type Fan = { token: string; user: { name: string; id: number } };
type Message = { created?: string; id: number; name: string; text: string };
const path = "/api/matches/demo/";
function batterScore(ball: Ball, name: string | undefined) {
  if (!name) return "";
  const figures = ball.batting?.[name];
  return `${name} ${figures?.runs ?? 0} (${figures?.balls ?? 0})`;
}

const tabs = ["Commentary", "Fan chat", "Ask AI"];
const labels: Record<string, string> = {
  wd: "Wide",
  nb: "No ball",
  W: "Wicket",
  0: "Dot ball",
  1: "Single",
  2: "Two runs",
  3: "Three runs",
  4: "Four",
  6: "Six",
};
function ReadAloud({ text, label }: { text: string; label: string }) {
  const [speaking, setSpeaking] = useState(false);
  const [failed, setFailed] = useState(false);
  const active = useRef<SpeechSynthesisUtterance | null>(null);

  function stop() {
    if (!active.current) return;
    active.current = null;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }
  useEffect(
    () => () => {
      if (active.current) {
        active.current = null;
        window.speechSynthesis.cancel();
      }
    },
    [],
  );

  if (!("speechSynthesis" in window) || !window.SpeechSynthesisUtterance)
    return null;
  function read() {
    if (active.current) return stop();
    setFailed(false);
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-IN";
      const finish = (event: Event) => {
        if (active.current !== utterance) return;
        active.current = null;
        setSpeaking(false);
        setFailed(event.type === "error");
      };
      utterance.onend = finish;
      utterance.onerror = finish;
      active.current = utterance;
      setSpeaking(true);
      window.speechSynthesis.speak(utterance);
    } catch {
      active.current = null;
      setSpeaking(false);
      setFailed(true);
    }
  }

  return (
    <>
      <button type="button" className="read" onClick={read}>
        {speaking ? "Stop reading" : label}
      </button>
      {failed && <span role="status">Speech unavailable on this browser.</span>}
    </>
  );
}

function LiveBowler({ ball }: { ball: Ball }) {
  if (!ball.nextBowler) return null;
  const stats = ball.bowling?.[ball.nextBowler] ?? { runs: 0, balls: 0, wickets: 0 };
  const { overs, economy } = bowlingFigures(stats);
  return (
    <span className="live-bowler">
      Bowling (W/R) <strong>{ball.nextBowler} {stats.wickets}/{stats.runs}</strong>{" "}
      <span>{overs} ov · Econ {economy}</span>
    </span>
  );
}

type CardProps = { card: Ball; first?: Ball | null };

function OverBreakdown({ card, first = null }: CardProps) {
  const completed = card.overEnds;
  if (!completed) return null;
  const totals = [...completed];
  if (card.started) totals.push([card.runs, card.wickets]);
  if (!totals.length) return null;
  return (
    <details className="overs">
      <summary>Over by over / {card.team}</summary>
      <small>Runs and wickets per over / Total</small>
      <ol>
        {totals.map(([runs, wickets], i) => {
          const [before, down] = totals[i - 1] ?? [0, 0];
          const partial = i === completed.length;
          const comparison = chaseComparison(first, card, i);
          return (
            <li key={i}>
              <span>Over {i + 1}{partial && <small> ({card.legal % 6}/6)</small>}</span>
              <span>{runs - before} R / {wickets - down} W</span>
              <strong>{runs}/{wickets}</strong>
              {comparison && <small>{comparison}</small>}
            </li>
          );
        })}
      </ol>
    </details>
  );
}

function KeyMoments({card}:{card:Ball}) {
  const [open, toggle] = useState(false);
  const [entries, update] = useState<Ball[]>();
  const [failed, fail] = useState(false);
  const count = Object.values(card.batting ?? {}).reduce((total,b)=>total+(b.fours??0)+(b.sixes??0),card.wickets);
  useEffect(()=>{
    if(!open) return;
    const controller = new AbortController();
    fail(false);
    fetch(path+"moments/"+card.cycle,{signal:controller.signal})
      .then(res=> {
        if(!res.ok) throw Error();
        return res.json();
      })
      .then((rows:Ball[])=>update(rows.filter(r=>r.innings===card.innings)))
      .catch(()=>{if(!controller.signal.aborted)fail(true)});
    return ()=>controller.abort();
  },[card.cycle,card.innings,count,open]);
  return <details className="moments" onToggle={e=>toggle(e.currentTarget.open)}>
    <summary>Boundaries and wickets</summary>
    {failed ? <p>Moments unavailable. Reopen to retry.</p> : !entries ? <p>Loading key moments...</p> :
    entries.length===0 ? <p>Waiting for a boundary or dismissal.</p> :
    entries.filter(r=>r.seq<=card.seq).map(r=><div key={r.seq} className="moment">
      <small>{r.overs} ov</small><b data-ball={r.event}>{r.event}</b>
      <span>{r.bowler} to {r.player}</span><strong>{r.runs}/{r.wickets}</strong>
    </div>)}
  </details>
}

function Scorecard({ card, first = null }: CardProps) {
  if (!card.batting) return <p>Player figures unavailable for this innings.</p>;
  return (
    <>
      <KeyMoments key={card.cycle+"/"+card.innings} card={card} />
      <OverBreakdown card={card} first={first} />
      {!!card.partnerships?.length && (
        <details className="partnerships">
          <summary>Partnerships / {card.team}</summary>
          <small>Runs include extras · Balls count legal deliveries</small>
          <ol>
            {card.partnerships.map((stand, i) => (
              <li key={i}>
                <span>
                  {stand.pair.join(" & ")}
                  <small>
                    {stand.out
                      ? <>{stand.out} out · Bowler {stand.bowler}</>
                      : card.end ? "Unbroken" : "At the crease"}
                  </small>
                </span>
                <strong>{stand.runs} ({stand.balls})</strong>
              </li>
            ))}
          </ol>
        </details>
      )}
      <h2>Batting</h2>
      <table className="batters">
        <caption>
          {card.team} {card.runs}/{card.wickets} / Innings {card.innings}
        </caption>
        <thead>
          <tr>
            <th scope="col">Player</th>
            <th scope="col">R</th>
            <th scope="col">B</th>
            <th scope="col">4s</th>
            <th scope="col">6s</th>
            <th scope="col" aria-label="Strike rate">
              SR
            </th>
          </tr>
        </thead>
        <tbody>
          {battingRows(card).map(([name, t]) => (
            <tr key={name}>
              <th scope="row">
                {name}
                {t.out ? " (out)" : name === card.onStrike ? " *" : ""}
              </th>
              <td>{t.runs}</td>
              <td>{t.balls}</td>
              <td>{t.fours ?? "-"}</td>
              <td>{t.sixes ?? "-"}</td>
              <td>{t.balls ? ((100 * t.runs) / t.balls).toFixed(1) : "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {card.wides !== undefined && card.noBalls !== undefined && (
        <p>
          Extras <strong>{card.wides + card.noBalls}</strong> · Wides{" "}
          {card.wides} · No-balls {card.noBalls}
        </p>
      )}
      {!!card.falls?.length && (
        <details>
          <summary>Fall of wickets ({card.falls.length})</summary>
          {card.falls.map((fall, index) => (
            <p key={index}>
              <strong>
                {fall.runs}/{index + 1}
              </strong>{" "}
              · {fall.player} · {fall.overs} ov
            </p>
          ))}
        </details>
      )}
      {card.bowling && (
        <>
          <h2>Bowling</h2>
          <table className="batters">
            <caption>
              {card.fielding} / Innings {card.innings}
            </caption>
            <thead>
              <tr>
                <th scope="col">Player</th>
                <th scope="col">Ov</th>
                <th scope="col">R</th>
                <th scope="col">W</th>
                <th scope="col">Econ</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(card.bowling).map(([name, t]) => {
                const { overs, economy } = bowlingFigures(t);
                return (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    <td>{overs}</td>
                    <td>{t.runs}</td>
                    <td>{t.wickets}</td>
                    <td>{economy}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}
      <p>
        Overs show completed overs and balls. 2.4 means two overs plus four
        legal balls.
      </p>
    </>
  );
}

function ResultCards({ cycle }: { cycle: number }) {
  const [open, setOpen] = useState(false);
  const [cards, setCards] = useState<Ball[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!open || cards.length) return;
    const controller = new AbortController();
    setFailed(false);
    fetch(path + "results/" + cycle, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((rows) => setCards(rows))
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [cycle, open, cards.length]);

  return (
    <details
      className="archive"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary aria-label={`View scorecards for match ${cycle}`}>
        View scorecards
      </summary>
      {failed ? (
        <p role="alert">Scorecards unavailable. Close and reopen to retry.</p>
      ) : !cards.length ? (
        <p role="status">Loading scorecards…</p>
      ) : (
        cards.map((card) => (
          <section
            key={card.innings}
            aria-label={`Match ${cycle} innings ${card.innings}`}
          >
            <h3>
              {card.team} {card.runs}/{card.wickets} · {card.overs} ov
            </h3>
            <Scorecard card={card} first={cards[0]} />
          </section>
        ))
      )}
    </details>
  );
}

type League = {
  season: { first: number; games: string[][]; squads: Record<string, string[]> } | null;
  table: {name: string; played: number; wins: number; points: number}[];
};

function LeagueCard({match, status}: {match: Ball; status: string}) {
  const [league, update] = useState<League>();
  const [retry, refresh] = useState(0);
  const [failed, fail] = useState(false);
  const [mode, choose] = useState("Fixtures");
  useEffect(() => {
    let active = true;
    if (status !== "Live") return;
    fail(false);
    fetch(path + "league").then(r => {
      if (!r.ok) throw Error();
      return r.json();
    }).then(data => {
      if (active) update(data);
    }).catch(() => { if (active) fail(true); });
    return () => { active = false; };
  }, [match.cycle, match.result, retry, status]);
  const schedule = league?.season;
  return <article className="card" id="league">
    <h2>Five5 league</h2>
    {failed ? <button onClick={()=>refresh(retry+1)}>Retry league</button> :
    !league ? <p>{status === "Live" ? "Loading fixtures..." : "Reconnect for fixtures"}</p> :
    !schedule ? <p>The league starts after this match.</p> : <>
      <small>Game {match.cycle - schedule.first + 1} of {schedule.games.length} / Round robin</small>
      <div className="switcher">{["Fixtures","Table","Squads"].map(x=>
        <button key={x} aria-pressed={mode===x} onClick={()=>choose(x)}>{x}</button>)}</div>
      {mode==="Fixtures" ? schedule.games.map(([a,b],i)=>{
        const id=schedule.first+i;
        return <div className="fixture" key={id} aria-current={id===match.cycle?"true":undefined}>
          <small>#{id}</small><span>{a} <small>vs</small> {b}</span>
          {id<match.cycle || (id===match.cycle && match.result) ? <ResultCards cycle={id}/> :
            <strong>{id===match.cycle?"Live":id===match.cycle+1?"Next":"Soon"}</strong>}
        </div>
      }) : mode==="Table" ? <>
        <table className="batters"><caption>Win 2 / Tie 1 / Loss 0. Equal points sorted by wins then name.</caption>
          <thead><tr><th>Team</th><th>Played</th><th>Won</th><th>Pts</th></tr></thead>
          <tbody>{league.table.map(t=><tr key={t.name}><td>{t.name}</td><td>{t.played}</td><td>{t.wins}</td><td>{t.points}</td></tr>)}</tbody>
        </table>
      </> : Object.entries(schedule.squads).map(([name,players])=><div key={name} className="squad"><strong>{name}</strong><p>{players.join(", ")}</p></div>)}
    </>}
  </article>;
}

function App() {
  const [feed, setFeed] = useState<Ball[]>(() =>
    JSON.parse(localStorage.lastScore || "[]"),
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [board, setBoard] = useState<Standings>();
  const lastAward = useRef(0);
  const boardVersion = useRef(0);
  const [status, connect] = useState("Connecting");
  const [fan, sign] = useState<Fan | null>(() =>
    JSON.parse(sessionStorage.fan || "null"),
  );
  const [tab, select] = useState(tabs[0]);
  const [compact, condense] = useState(false);
  useEffect(()=>{
    const sync=()=>condense(window.scrollY>160);
    sync();
    window.addEventListener("scroll",sync,{passive:true});
    return ()=>window.removeEventListener("scroll",sync);
  },[]);
  const [section, show] = useState("Live");
  function navigate(name: string) {
    if (name !== "Live" && autoRead) {
      window.speechSynthesis.cancel();
      setAutoRead(false);
    }
    show(name);
    if (tabs.includes(name)) select(name);
    if(name==="Recap" && !busy) reply("");
    window.scrollTo(0, 0);
  }
  const [signup, register] = useState(true);
  const [error, warn] = useState("");
  const [busy, wait] = useState(false);
  const [answer, reply] = useState("");
  const [alerts, toggle] = useState(false);
  const foreground = useRef(false);
  const [localAlerts, setLocalAlerts] = useState(false);
  function foregroundMode(active: boolean) {
    foreground.current = active;
    setLocalAlerts(active);
    toggle(active);
  }
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => toggle(Boolean(sub)))
      .catch(() => toggle(false));
  }, []);
  async function wickets() {
    if (foreground.current) return foregroundMode(false);
    if (!alerts && !fan) return login();
    if (!alerts && (await Notification.requestPermission()) !== "granted")
      return warn("Allow notifications in browser settings.");
    act(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg?.active)
        throw Error("Alerts are starting up. Please retry shortly.");
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await request(path + "alerts/remove", { endpoint: sub.endpoint });
        await sub.unsubscribe();
        toggle(false);
        return;
      }
      const { key } = await request(path + "alerts");
      const subscription = await reg.pushManager
        .subscribe({
          userVisibleOnly: true,
          applicationServerKey: key,
        })
        .catch(() => null);
      if (!subscription) {
        foregroundMode(true);
        return;
      }
      try {
        await request(path + "alerts", subscription.toJSON());
        toggle(true);
      } catch (e) {
        await subscription.unsubscribe();
        throw e;
      }
    });
  }
  const [mic, listening] = useState(false);
  const [myRank, saveRank] = useState<{cycle:number;rank:number|null;points:number}>();
  const [picks, setPicks] = useState<Record<string, Prediction>>({});
  const [pickError, setPickError] = useState(false);
  const [refresh, syncPicks] = useState(0);
  const [results, setResults] = useState<
    Pick<Ball, "cycle" | "result" | "margin" | "fielding" | "team" | "target" | "runs" | "wickets">[]
  >([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const [sending, setSending] = useState(false);
  const [posted, setPosted] = useState(false);
  const chat = useRef<HTMLDivElement>(null);
  const [firstCard, rememberFirst] = useState<Ball | null>(() =>
    JSON.parse(localStorage.firstCard || "null"),
  );
  const [showFirst, reviewFirst] = useState(false);
  const s = feed.at(-1);
  const leaders = board && board.cycle === s?.cycle ? board.rows : [];
  const [boardRetry, refreshBoard] = useState(0);
  // A line can commit between the snapshot and socket subscription.
  const missingLine = s && feed.some((ball) => delayed(ball, s));
  useEffect(() => {
    if (!missingLine || status !== "Live") return;
    const controller = new AbortController();
    let timer: number;
    async function repair() {
      try {
        const response = await fetch("/api/matches", { signal: controller.signal });
        if (!response.ok) return;
        const [match] = await response.json();
        if (!controller.signal.aborted && Array.isArray(match?.feed))
          setFeed((old) => restoreLines(old, match.feed));
      } catch {
        // Keep the delayed label until the next snapshot or socket update.
      } finally {
        if (!controller.signal.aborted)
          timer = window.setTimeout(repair, 15000);
      }
    }
    repair();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [missingLine, status]);
  const first =
    s?.innings === 2 && s.cycle === firstCard?.cycle ? firstCard : null;
  const previous = feed.find(
    (b) => b.result && b.cycle === (s?.cycle ?? 0) - 1,
  );
  const card = showFirst && first ? first : s;
  useEffect(() => {
    if (s?.innings === 1) reviewFirst(false);
    const finished = feed.find(
      (b) => b.cycle === s?.cycle && b.innings === 1 && b.end,
    );
    if (finished) rememberFirst(finished);
  }, [feed]);
  useEffect(() => {
    if (firstCard) localStorage.firstCard = JSON.stringify(firstCard);
  }, [firstCard]);
  const [autoRead, setAutoRead] = useState(false);
  const spoken = useRef(0);
  const latestLine = feed
    .slice()
    .reverse()
    .find((b) => b.line && b.cycle === s?.cycle && b.innings === s?.innings);
  useEffect(() => {
    if (!autoRead || !latestLine?.line || latestLine.seq <= spoken.current || status !== "Live") return;
    spoken.current = latestLine.seq;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(latestLine.line);
    utterance.lang = "en-IN";
    utterance.onerror = event => {
      if (!["canceled", "interrupted"].includes(event.error)) {
        setAutoRead(false);
        warn("Audio stopped. Check device speech settings.");
      }
    };
    window.speechSynthesis.speak(utterance);
  }, [autoRead, latestLine, status]);
  async function request(url: string, data?: object) {
    const r = await fetch(url, {
      method: data ? "POST" : "GET",
      headers: {
        ...(data ? { "Content-Type": "application/json" } : {}),
        ...(fan ? { Authorization: "Bearer " + fan.token } : {}),
      },
      body: data ? JSON.stringify(data) : undefined,
    });
    if (!r.ok) {
      if (r.status === 401 && fan && url.startsWith(path)) logout();
      const message = await r.json().catch(() => ({}));
      throw Error(
        typeof message.detail === "string"
          ? message.detail
          : "Check the fields or retry shortly.",
      );
    }
    return r.json();
  }
  function logout() {
    saveRank(undefined);
    sign(null);
    reply("");
    setPosted(false);
    sessionStorage.removeItem("fan");
    setPicks({});
  }
  useEffect(() => {
    let closed = false,
      ws: WebSocket | undefined,
      deliveryTimer: number,
      stalled = false,
      retry: number,
      awardTimer: number,
      loading = false,
      cursor = 0,
      delay = 500;
    function disconnect() {
      clearTimeout(deliveryTimer);
      clearTimeout(awardTimer);
      if (!ws) return;
      // A half-open transport may take minutes to finish closing.
      ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null;
      ws.close();
      ws = undefined;
    }
    function watchDelivery() {
      clearTimeout(deliveryTimer);
      deliveryTimer = window.setTimeout(() => {
        stalled = true;
        disconnect();
        again();
      }, 12000);
    }
    const offline = () => {
      connect("Offline");
      disconnect();
      again();
    };
    window.addEventListener("offline", offline);
    window.addEventListener("online", resume);
    function resume() {
      if (!loading && (!ws || ws.readyState === WebSocket.CLOSED)) {
        clearTimeout(retry);
        start();
      }
    }
    const again = () => {
      if (closed) return;
      connect(navigator.onLine ? "Reconnecting" : "Offline");
      retry = window.setTimeout(start, delay);
      delay = Math.min(8000, delay * 2);
    };
    async function start() {
      loading = true;
      try {
        const [m] = await request("/api/matches");
        if (closed) return;
        if (m.firstCard) rememberFirst(m.firstCard);
        if (!cursor) {
          cursor = m.seq;
          setFeed(m.feed);
        } else {
          // Repair the entire missed sequence before opening a new socket. The
          // server will replay anything committed while this request was in flight.
          let recovered: Ball[] = [];
          if (m.seq > cursor) {
            connect("Replaying");
            recovered = (await request(path + "balls?since=" + cursor)).balls;
            if (closed) return;
            let high = cursor;
            for (const b of recovered) {
              if (b.seq !== high + 1) throw Error("Replay interrupted");
              high = b.seq;
            }
            if (high < m.seq) throw Error("Incomplete replay");
            cursor = high;
            stalled = false;
          }
          setFeed((old) =>
            recovered.reduce(
              append<Ball>,
              restoreLines(old, m.feed),
            ),
          );
        }
        setMessages((old) => mergeChat(old, m.chat));
        ws = new WebSocket(
          "wss://" + location.host + "/ws?matchId=demo&since=" + cursor,
        );
        watchDelivery();
        ws.onopen = () => {
          if (!stalled) connect("Live");
        };
        ws.onclose = ws.onerror = () => {
          disconnect();
          again();
        };
        ws.onmessage = ({ data }) => {
          const e = JSON.parse(data);
          if (e.type === "ball" && e.seq > cursor) {
            if (e.seq !== cursor + 1) {
              disconnect();
              again();
              return;
            }
            watchDelivery();
            delay = 500;
            if (stalled) {
              stalled = false;
              connect("Live");
            }
            if (
              foreground.current &&
              e.event === "W" &&
              Date.now() - Date.parse(e.at) < 5000
            ) {
              navigator.serviceWorker.ready
                .then((reg) =>
                  reg.showNotification("Wicket - " + e.team, {
                    icon: "/icon192.png",
                    body: e.player + " out | " + e.runs + "/" + e.wickets,
                    tag: "wicket-" + e.seq,
                  }),
                )
                .catch(() => warn("Wicket notifications unavailable."));
            }
            if (e.cycle !== m.cycle) {
              m.cycle = e.cycle;
              setBoard(undefined);
            }
            // A committed over survives a missed Redis broadcast. Allow the
            // normal push to arrive before reading standings again.
            if (e.awards) {
              clearTimeout(awardTimer);
              awardTimer = window.setTimeout(() => {
                if (!closed && lastAward.current < e.seq)
                  refreshBoard((n) => n + 1);
              }, 900);
            }
            cursor = e.seq;
            setFeed((old) => append(old, e));
          } else if (e.type === "commentary")
            setFeed((old) =>
              old.map((b) => (b.seq === e.seq ? { ...b, line: e.line } : b)),
            );
          else if (e.type === "chat") setMessages((old) => mergeChat(old, [e]));
          else if (e.type === "leaderboard" && e.cycle === m.cycle) {
            if (e.seq && e.seq <= lastAward.current) return;
            boardVersion.current++;
            lastAward.current = e.seq ?? cursor;
            setBoard((old) => updateStandings(old, e.cycle, e.leaders));
          }
        };
      } catch {
        again();
      } finally {
        loading = false;
      }
    }
    start();
    return () => {
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", resume);
      closed = true;
      disconnect();
      clearTimeout(retry);
    };
  }, []);
  useEffect(() => {
    if (feed.length) localStorage.lastScore = JSON.stringify(feed);
  }, [feed]);
  useEffect(() => {
    if (tab !== tabs[1] || status !== "Live") return;
    // Chat has no delivery cursor. Close the snapshot-to-subscription gap
    // when the fan opens chat or reconnects with it visible.
    const controller = new AbortController();
    fetch("/api/matches", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw Error();
        const [match] = await response.json();
        if (!controller.signal.aborted)
          setMessages((old) => mergeChat(old, match.chat));
      })
      .catch(() => {
        if (!controller.signal.aborted)
          warn("Chat history unavailable. Reopen Fan chat to retry.");
      });
    return () => controller.abort();
  }, [tab, status]);
  useEffect(() => {
    if (status !== "Live" || !s) return;
    // A live award supersedes an older HTTP snapshot, even in the same match.
    const version = boardVersion.current;
    const snapshotSeq = s.seq;
    let active = true;
    request(path + "leaderboard")
      .then((rows) => {
        if (active && version === boardVersion.current) {
          lastAward.current = Math.max(lastAward.current, snapshotSeq);
          setBoard((old) => updateStandings(old, s.cycle, rows));
        }
      })
      .catch(() => {
        if (active && version === boardVersion.current)
          warn("Standings unavailable. The next completed over refreshes them.");
      });
    return () => {
      active = false;
    };
  }, [status, s?.cycle, boardRetry]);
  useEffect(() => {
    if (chat.current) chat.current.scrollTop = chat.current.scrollHeight;
  }, [messages, tab]);
  async function ask(question: string) {
    reply("");
    const result = await request(path + "ask", { question });
    reply(result.answer);
  }
  function voice() {
    if (!fan) return login();
    const win = window as any;
    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    let recognition;
    try {
      recognition = new Recognition();
    } catch {
      warn("Voice unavailable. Type your question.");
      return;
    }
    recognition.lang = "en-IN";
    recognition.onresult = (event: any) => {
      const question = event.results[0][0].transcript;
      act(() => ask(question));
    };
    recognition.onerror = () => warn("Voice unavailable. Type your question.");
    recognition.onend = () => listening(false);
    try {
      listening(true);
      recognition.start();
    } catch {
      listening(false);
      warn("Voice unavailable. Type your question.");
    }
  }
  function login() {
    warn("");
    dialog.current?.showModal();
  }
  async function act(handler: () => Promise<void>) {
    if (busy) return;
    wait(true);
    warn("");
    try {
      await handler();
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    if (form.id === "auth")
      return act(async () => {
        const result = await request(
          "/api/auth/" + (signup ? "signup" : "login"),
          data,
        );
        sessionStorage.fan = JSON.stringify(result);
        sign(result);
        dialog.current?.close();
        form.reset();
      });
    if (!fan) return login();
    act(async () => {
      if (tab === tabs[1]) {
        setPosted(false);
        setSending(true);
        try {
          const approved = await request(path + "chat", data);
          setMessages((old) => mergeChat(old, [approved]));
          setPosted(true);
          form.reset();
        } finally {
          setSending(false);
        }
      } else await ask(String(data.question));
    });
  }
  const [cycle, innings, over] = s ? next(s) : [0, 0, 0];
  const key = [fan?.user.id, cycle, innings, over].join("/");
  useEffect(() => {
    if (!fan || status !== "Live") return;
    let active = true;
    const retry = () => syncPicks((n) => n + 1);
    window.addEventListener("focus", retry);
    fetch(path + "my-picks", {
      headers: { Authorization: "Bearer " + fan.token },
    })
      .then(async (response) => {
        if (!active) return;
        if (response.status === 401) return logout();
        if (!response.ok) throw Error();
        const rows: Prediction[] = await response.json();
        if (!active) return;
        const saved = Object.fromEntries(
          rows.map((row) => [
            [fan.user.id, row.cycle, row.innings, row.over].join("/"),
            row,
          ]),
        );
        setPicks(saved);
        setPickError(false);
      })
      .catch(() => {
        if (active) setPickError(true);
      });
    return () => {
      active = false;
      window.removeEventListener("focus", retry);
    };
  }, [fan, status, key, refresh]);
  useEffect(()=>{
    if (!fan || status!=="Live" || section!=="Ranks") return;
    let active=true;
    request(path+"my-rank").then(row=>{
      if(active) saveRank(row);
    }).catch(()=>{if(active) saveRank(undefined)});
    return ()=>{active=false};
  },[fan,status,s?.cycle,board,section]);
  const finishedCycle = s?.result ? s.cycle : (s?.cycle ?? 1) - 1;
  useEffect(() => {
    if (!finishedCycle || status !== "Live") return;
    let active = true;
    fetch(path + "results")
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((rows) => {
        if (active) setResults(rows);
      })
      .catch(() => {
        if (active) setResults([]);
      });
    return () => {
      active = false;
    };
  }, [finishedCycle, status]);
  const chosen = picks[key]?.bucket;
  const receipts = pickHistory(feed, fan ? Object.values(picks) : []);
  const alert = error && <p role="alert">{error}</p>;
  return (
    <>
      <header>
        <div>
          <strong>
            <i />
            Krikbuzz <em>Live</em>
          </strong>
          <button onClick={fan ? logout : login}>
            {fan ? fan.user.name + " · Sign out" : "Sign in"}
          </button>
        </div>
      </header>
      <main data-view={section}>
        <div className="title">
          {"Notification" in window &&
            "PushManager" in window &&
            "serviceWorker" in navigator && (
              <button
                className="alerts"
                disabled={busy}
                aria-pressed={alerts}
                onClick={wickets}
              >
                {localAlerts
                  ? "Tab alerts on"
                  : alerts
                    ? "Push on"
                    : "Wicket alerts"}
              </button>
            )}
          <h1>Five5 League</h1>
          <span role="status" className={status === "Live" ? "online" : ""}>
            {status}
          </span>
        </div>
        {localAlerts && (
          <p role="status">
            Browser push unavailable. Keep this tab open for wicket alerts.
          </p>
        )}
        {!s ? (
          <p>Loading simulated match… {status}</p>
        ) : (
          <>
            {status !== "Live" && (
              <p>Saved score at {new Date(s.at).toLocaleString()}</p>
            )}
            <div className="dock" data-compact={compact}>
              <div className="ticker">{s.team} <b>{s.runs}/{s.wickets}</b> {s.overs} ov <span>{s.target && !s.end ? (s.target-s.runs)+" off "+(30-s.legal) : "Innings "+s.innings}</span></div>
              <nav aria-label="Match centre">
                {["Live","Scorecard","Predict","League","Results","Ranks","Recap","Chat"].map(item=>
                  <button key={item} aria-pressed={section===item} onClick={()=>{select(item==="Recap"?tabs[2]:item==="Chat"?tabs[1]:tabs[0]); navigate(item)}}>{item}</button>)}
              </nav>
            </div>
            <section className="hero" data-club={s.team.split(" ")[0]}>
              <small>
                SIMULATED CRICKET / MATCH {s.cycle}
              </small>
              <h2 className="versus">
                <span aria-hidden="true" className="crest">{s.team.split(" ").map(w=>w[0]).join("")}</span>
                {s.team}{" "}
                <span>
                  vs{" "}
                  {s.fielding ?? (s.innings === 1 ? "Goa Tide" : "Pune Kites")}
                </span>
              </h2>
              <div className="score">
                {s.runs}
                <span>/{s.wickets}</span> <small>{s.overs} ov</small>
              </div>
              <div>
                Innings {s.innings} / Run rate {s.rate.toFixed(2)}
                {s.target ? " / Target " + s.target : ""}
              </div>
              {previous && s.innings === 1 && (
                <p className="previous">
                  Match {previous.cycle} / {previous.result}
                  {previous.margin && " by " + previous.margin}
                </p>
              )}
              {s.result && (
                <h2>
                  {s.result}
                  {s.margin && " by " + s.margin}
                </h2>
              )}
              {s.end && !s.result && (
                <h2>Innings break / Target {s.runs + 1}</h2>
              )}
              {!s.end && !!s.target && <h2>{chase(s)}</h2>}
              {s.onStrike && (
                <div className="pair">
                  <span>
                    On strike <strong>{batterScore(s, s.onStrike)}</strong>
                  </span>
                  <span>
                    Non-striker <strong>{batterScore(s, s.nonStriker)}</strong>
                  </span>
                  <LiveBowler ball={s} />
                  <span>
                    Partnership{" "}
                    <strong>
                      {s.standRuns} ({s.standBalls})
                    </strong>
                  </span>
                </div>
              )}
              <div className="strip">
                <span>{overProgress(s)} · {s.overRuns} runs</span>
                {s.freeHit && <strong role="status">Free hit next</strong>}
                {feed
                  .filter(
                    (b) =>
                      b.cycle === s.cycle &&
                      b.innings === s.innings &&
                      b.over === s.over,
                  )
                  .map((b) => (
                    <b key={b.seq} data-ball={b.event}>
                      {b.event}
                    </b>
                  ))}
              </div>
            </section>
            <div className="grid">
              {section === "League" && <LeagueCard match={s} status={status}/>}
              <article className="centre">
                <nav aria-label="Match features">
                  {tabs.map((t) => (
                    <button
                      key={t}
                      aria-pressed={tab === t}
                      onClick={() => {
                        if (t !== tabs[0] && autoRead) {
                          window.speechSynthesis.cancel();
                          setAutoRead(false);
                        }
                        select(t);
                        if (section !== "Live") show("Live");
                        warn("");
                      }}
                    >
                      {t}
                    </button>
                  ))}
                </nav>
                {tab === tabs[0] ? (
                  <div
                    className="feed"
                    aria-label="Deliveries, newest first"
                    role="region"
                    tabIndex={0}
                  >
                    {latestLine?.line && (
                      <div className="listen">
                        <strong>AI commentary</strong>
                        {"speechSynthesis" in window && window.SpeechSynthesisUtterance && <button
                          aria-pressed={autoRead} onClick={()=>{
                            if (autoRead) window.speechSynthesis.cancel();
                            else spoken.current=0;
                            setAutoRead(!autoRead);
                          }}>{autoRead?"Stop audio":"Listen live"}</button>}
                        {!autoRead && <ReadAloud
                          label="Read latest line"
                          text={latestLine.line}
                        />}
                      </div>
                    )}
                    {feed
                      .slice()
                      .reverse()
                      .map((b) => (
                        <div className="row" data-seq={b.seq} key={b.seq}>
                          <small>
                            {b.cycle !== s.cycle && <>Match {b.cycle} / </>}
                            {b.innings} · {b.overs}
                          </small>
                          <b data-ball={b.event}>{b.event}</b>
                          <div>
                            <strong>{labels[b.event]}</strong>
                            <p>{commentaryText(b, s)}</p>
                          </div>
                          <span>
                            {b.runs}/{b.wickets}
                          </span>
                        </div>
                      ))}
                  </div>
                ) : (
                  <>
                    {tab === tabs[1] ? (
                      <>
                        <div className="reaction">
                          <small>Simulated match reaction</small>
                          <div>{s.event === "W" ? "Wicket! How does that change your next pick?" :
                            s.event === 6 || s.event === 4 ? s.player + " hits a boundary. How many will this over cost?" :
                            s.result ? s.result : s.end ? "Target set. Can the chasing team get there?" : s.target ? chase(s) : s.team + " are " + s.runs + "/" + s.wickets + ". What total would you back?"}</div>
                        </div>
                      <div
                        ref={chat}
                        className="chat"
                        role="log"
                        aria-label="Recent messages"
                        tabIndex={0}
                      >
                        {!messages.length && "Start the conversation."}
                        {messages.map((m) => (
                          <p key={m.id}>
                            <strong>{m.name}</strong>{" "}
                            {m.created && (
                              <time dateTime={m.created}>
                                {new Date(m.created).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </time>
                            )}{" "}
                            {m.text}
                          </p>
                        ))}
                      </div>
                      </>
                    ) : (
                      <div className="ask">
                        <h2>{section==="Recap"?"AI highlights":"Ask the match"}</h2>
                        {!fan && <p>Sign in for match answers and innings highlights.</p>}
                        <button className="recap"
                          disabled={busy}
                          onClick={() => {
                            if (!fan) return login();
                            act(async () => {
                              reply("");
                              const r = await request(path + "summary");
                              reply([r.summary, ...r.highlights].join("\n"));
                            });
                          }}
                        >
                          Innings recap
                        </button>
                        <p className="answer" role="status">{busy?"Checking match data...":answer.split("\n").map((line,i)=> <span key={i}>{line}</span>)}</p>
                        {answer && (
                          <ReadAloud text={answer} label="Read answer aloud" />
                        )}
                        {section==="Recap" && !answer && <p>Rank three moments from the last completed innings.</p>}
                        <p>
                          Ask about the live match. Player stats come from the
                          current innings scorecard. Try "Match 12 result".
                        </p>
                        {[
                          "Score",
                          "Batting pair",
                          "Teams",
                          "League table",
                          "Next match",
                          "Top scorer",
                          "Last ball",
                          "Run rate",
                          "Wickets",
                          ...(s.nextBowler ? ["Current bowler"] : []),
                          "Extras",
                          "Boundaries",
                          ...(s.target ? ["Chase"] : []),
                          ...(finishedCycle ? ["Last match result"] : []),
                          ...(s.onStrike ? ["Partnership"] : []),
                          ...(s.partnerships?.length ? ["Best partnership"] : []),
                          ...[s.player, s.bowler]
                            .filter(Boolean)
                            .map((name) => name + " stats"),
                        ].map((q) => (
                          <button
                            disabled={busy}
                            key={q}
                            onClick={() => {
                              if (!fan) return login();
                              act(() => ask(q));
                            }}
                          >
                            {q}
                          </button>
                        ))}
                        {("SpeechRecognition" in window ||
                          "webkitSpeechRecognition" in window) && (
                          <button disabled={mic || busy} onClick={voice}>
                            {mic ? "Listening..." : "Use voice"}
                          </button>
                        )}
                      </div>
                    )}
                    {tab === tabs[1] && (
                      <p className="chat-status" role="status">
                        {sending
                          ? "Checking message before posting..."
                          : posted
                            ? "Message posted"
                            : "AI moderation is active"}
                      </p>
                    )}
                    <form onSubmit={submit} key={tab}>
                      <input
                        readOnly={sending && tab === tabs[1]}
                        onChange={() => setPosted(false)}
                        name={tab === tabs[1] ? "text" : "question"}
                        required
                        aria-label={tab}
                        maxLength={160}
                        placeholder={
                          tab === tabs[1]
                            ? "Join the chat…"
                            : "What is the score?"
                        }
                      />
                      <button disabled={busy}>
                        {busy ? "Sending…" : "Send"}
                      </button>
                    </form>
                  </>
                )}
              </article>
              <aside>
                <article className="card picks">
                  <small>
                    Match {cycle} / Innings {innings}
                  </small>
                  <h2>Predict runs in over {over}</h2>
                  <strong className="pick-status">{chosen ? "Submitted" : status==="Live"?"Open for picks":"Picks paused"}</strong>
                  {!fan && <p>Sign in, then pick a range for the upcoming over.</p>}
                  <p>
                    Match {s.cycle}, innings {s.innings} / {s.end
                      ? "Complete"
                      : s.started
                        ? "In play: over " + s.over
                        : "Completed: over " + s.over}
                    . {s.overs} ov = {Math.floor(s.legal / 6)} full{" "}
                    {s.legal >= 6 && s.legal < 12 ? "over" : "overs"} +{" "}
                    {s.legal % 6} legal {s.legal % 6 === 1 ? "ball" : "balls"}.
                  </p>
                  {fan && pickError && (
                    <button onClick={() => syncPicks((n) => n + 1)}>
                      Retry loading picks
                    </button>
                  )}
                  <p>
                    {chosen
                      ? "Locked in · " + chosen
                      : "Include extras. Picks close on the first delivery, even a wide or no-ball."}
                  </p>
                  <div className="buckets">
                    {["0-5", "6-10", "11+"].map((bucket) => (
                      <button
                        key={bucket}
                        aria-pressed={chosen === bucket}
                        disabled={!!chosen || busy || status !== "Live"}
                        onClick={() => {
                          if (!fan) return login();
                          act(async () => {
                            try {
                              await request(path + "predictions", {
                                cycle,
                                innings,
                                over,
                                bucket,
                              });
                            } finally {
                              syncPicks((n) => n + 1);
                            }
                            setPicks((old) => ({
                              ...old,
                              [key]: {
                                cycle,
                                innings,
                                over,
                                bucket,
                                points: null,
                              },
                            }));
                          });
                        }}
                      >
                        {bucket}
                      </button>
                    ))}
                  </div>
                  <p>Correct +10 pts · Adjacent +3 pts · Otherwise 0</p>
                  {chosen && <p>An unfinished over earns no points.</p>}
                  {receipts.size > 0 && (
                    <section
                      aria-label="Your recent predictions"
                      aria-live="polite"
                    >
                      <h3>Your recent picks</h3>
                      {Array.from(receipts, ([id, message]) => (
                        <p key={id}>{message}</p>
                      ))}
                    </section>
                  )}
                </article>
                {card?.batting && (
                  <article className="card fullcard">
                    <h2>{card.team} / {card.runs}-{card.wickets}</h2>
                    {first?.batting && (
                      <button
                        aria-pressed={showFirst}
                        onClick={() => reviewFirst(!showFirst)}
                      >
                        {showFirst
                          ? "Back to chase"
                          : "First innings scorecard"}
                      </button>
                    )}
                    <Scorecard card={card} first={first} />
                    {card.rosters?.[card.team] && <p>Yet to bat: {card.rosters[card.team]
                      .filter(name=>!card.batting?.[name] && name!==card.onStrike && name!==card.nonStriker).join(", ") || "None"}</p>}
                  </article>
                )}
                <article className="card ranks">
                  <h2>Leaderboard</h2>
                  <small>Match {s.cycle} / Top 50</small>
                  {fan && section==="Ranks" && myRank?.cycle===s.cycle &&
                    <p className="personal">{myRank.rank ? "Your rank #"+myRank.rank+" / "+myRank.points+" points" :
                    "No points settled this match. Pick an over to enter."}</p>}
                  {leaders.some((r) => r.change) && (
                    <p>Changes since the previous update</p>
                  )}
                  {!leaders.length && <p>Waiting for the first scored pick.</p>}
                  {leaders.map((r, i) => (
                    <div
                      className="rank"
                      key={r.id}
                      aria-current={r.id === fan?.user.id ? "true" : undefined}
                    >
                      <small>{i + 1}</small>
                      <span>
                        {r.name}
                        {r.id === fan?.user.id && " (you)"}
                        {r.change && <small className="movement">{r.change}</small>}
                      </span>
                      <strong>{r.points} pts</strong>
                    </div>
                  ))}
                </article>
                {(section === "Results" || results.length > 0) && (
                  <article className="card results">
                    <h2>Recent results</h2>
                    <p>Open either innings below, or find earlier games in League.</p>
                    {!results.length && <p>Waiting for completed matches. Reconnect to refresh.</p>}
                    {results.map((game) => (
                      <div key={game.cycle}>
                        <p>
                          <strong>
                            Match {game.cycle} / {game.result}
                            {game.margin && " by " + game.margin}
                          </strong>
                          <br />
                          {game.fielding && <>{game.fielding} vs {game.team}<br/></>}First innings {game.target - 1} / Chase {game.runs}/
                          {game.wickets}
                        </p>
                        <ResultCards cycle={game.cycle} />
                      </div>
                    ))}
                  </article>
                )}
              </aside>
            </div>
          </>
        )}
        {alert}
      </main>
      <dialog ref={dialog} aria-label="Fan account">
        <button
          className="close"
          aria-label="Close"
          onClick={() => dialog.current?.close()}
        >
          ×
        </button>
        <h2>{signup ? "Create fan account" : "Sign in"}</h2>
        <form id="auth" onSubmit={submit}>
          {signup && (
            <input
              required
              name="name"
              placeholder="Display name"
              aria-label="Display name"
              maxLength={30}
            />
          )}
          <input
            required
            type="email"
            name="email"
            aria-label="Email"
            placeholder="Email"
          />
          <input
            required
            type="password"
            name="password"
            minLength={8}
            aria-label="Password"
            placeholder="Password · 8+ characters"
          />
          <button disabled={busy}>
            {signup ? "Create account" : "Log in"}
          </button>
        </form>
        <button
          onClick={() => {
            register(!signup);
            warn("");
          }}
        >
          {signup ? "Already registered? Log in" : "Create a fan account"}
        </button>
        {alert}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("/sw.js")
    .catch(() => console.warn("Offline score unavailable"));
