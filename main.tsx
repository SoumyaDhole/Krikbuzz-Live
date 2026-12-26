import { useState, useEffect, useRef, FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { Ball, next, append } from "./feeds";
import "./style.css";

type Fan = { token: string; user: { name: string; id: number } };
type Message = { id: number; name: string; text: string };
type Rank = { id: number; name: string; points: number };
const path = "/api/matches/demo/";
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
function App() {
  const [feed, setFeed] = useState<Ball[]>(() =>
    JSON.parse(localStorage.lastScore || "[]"),
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [leaders, setLeaders] = useState<Rank[]>([]);
  const [status, connect] = useState("Connecting");
  const [fan, sign] = useState<Fan | null>(() =>
    JSON.parse(sessionStorage.fan || "null"),
  );
  const [tab, select] = useState(tabs[0]);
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
  const [pick, save] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const chat = useRef<HTMLDivElement>(null);
  const s = feed.at(-1);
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
    sign(null);
    sessionStorage.removeItem("fan");
    save("");
  }
  useEffect(() => {
    let closed = false,
      ws: WebSocket,
      retry: number,
      cursor = 0,
      delay = 500;
    const offline = () => {
      connect("Offline");
      ws?.close();
    };
    window.addEventListener("offline", offline);
    window.addEventListener("online", resume);
    function resume() {
      if (!ws || ws.readyState >= 2) {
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
      try {
        const [m] = await request("/api/matches");
        if (closed) return;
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
          }
          setFeed((old) =>
            recovered.reduce(
              append<Ball>,
              old.map((b) => m.feed.find((f: Ball) => f.seq === b.seq) || b),
            ),
          );
        }
        setMessages(m.chat);
        setLeaders(await request(path + "leaderboard"));
        if (closed) return;
        ws = new WebSocket(
          "wss://" + location.host + "/ws?matchId=demo&since=" + cursor,
        );
        ws.onopen = () => {
          delay = 500;
          connect("Live");
        };
        ws.onclose = again;
        ws.onerror = () => ws.close();
        ws.onmessage = ({ data }) => {
          const e = JSON.parse(data);
          if (e.type === "ball" && e.seq > cursor) {
            if (e.seq !== cursor + 1) {
              ws.close();
              return;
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
              setLeaders([]);
            }
            cursor = e.seq;
            setFeed((old) => append(old, e));
          } else if (e.type === "commentary")
            setFeed((old) =>
              old.map((b) => (b.seq === e.seq ? { ...b, line: e.line } : b)),
            );
          else if (e.type === "chat")
            setMessages((old) =>
              old.some((m) => m.id === e.id) ? old : [...old.slice(-39), e],
            );
          else if (e.type === "leaderboard" && e.cycle === m.cycle)
            setLeaders(e.leaders);
        };
      } catch {
        again();
      }
    }
    start();
    return () => {
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", resume);
      closed = true;
      clearTimeout(retry);
      ws?.close();
    };
  }, []);
  useEffect(() => {
    if (feed.length) localStorage.lastScore = JSON.stringify(feed);
  }, [feed]);
  useEffect(() => {
    if (chat.current) chat.current.scrollTop = chat.current.scrollHeight;
  }, [messages, tab]);
  function voice() {
    if (!fan) return login();
    const win = window as any;
    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    const recognition = new Recognition();
    recognition.lang = "en-IN";
    recognition.onresult = (event: any) => {
      const question = event.results[0][0].transcript;
      act(async () =>
        reply((await request(path + "ask", { question })).answer),
      );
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
        await request(path + "chat", data);
        form.reset();
      } else reply((await request(path + "ask", data)).answer);
    });
  }
  const [cycle, innings, over] = s ? next(s) : [0, 0, 0];
  const key = [fan?.user.id, cycle, innings, over].join("/");
  const chosen = pick.startsWith(key + " ")
    ? pick.split(" ")[1]
    : sessionStorage.getItem(key);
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
      <main>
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
          <h1>Match centre</h1>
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
              <p>
                Saved score at{" "}
                {new Date((s as Ball & { at: string }).at).toLocaleString()}
              </p>
            )}
            <section className="hero">
              <div className="art" aria-hidden="true">
                <div className="pitch">
                  <b />
                  <b />
                  <b />
                </div>
              </div>
              <small>
                SIMULATION &nbsp; / &nbsp; FIVE5 &nbsp; / &nbsp; MATCH {s.cycle}
              </small>
              <h2>
                {s.team}{" "}
                <span>vs {s.innings === 1 ? "Goa Tide" : "Pune Kites"}</span>
              </h2>
              <div className="score">
                {s.runs}
                <span>/{s.wickets}</span> <small>{s.overs} ov</small>
              </div>
              <div>
                Innings {s.innings}　·　Run rate {s.rate.toFixed(2)}{" "}
                {s.target ? "　·　Target " + s.target : ""}
              </div>
              {s.result && <h2>{s.result}</h2>}
              <div className="strip">
                Over {s.over}{" "}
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
              <article>
                <nav aria-label="Match features">
                  {tabs.map((t) => (
                    <button
                      key={t}
                      aria-pressed={tab === t}
                      onClick={() => {
                        select(t);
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
                    {feed
                      .slice()
                      .reverse()
                      .map((b) => (
                        <div className="row" data-seq={b.seq} key={b.seq}>
                          <small>
                            {b.innings} · {b.overs}
                          </small>
                          <b data-ball={b.event}>{b.event}</b>
                          <div>
                            <strong>{labels[b.event]}</strong>
                            <p>
                              {b.line || b.player + " · AI commentary pending"}
                            </p>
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
                            <strong>{m.name}</strong> {m.text}
                          </p>
                        ))}
                      </div>
                    ) : (
                      <div className="ask">
                        <h2>Ask the match</h2>
                        <p>Try a question about the current game.</p>
                        {[
                          "Score",
                          "Top scorer",
                          "Last ball",
                          "Run rate",
                          "Wickets",
                        ].map((q) => (
                          <button
                            disabled={busy}
                            key={q}
                            onClick={() => {
                              if (!fan) return login();
                              act(async () =>
                                reply(
                                  (await request(path + "ask", { question: q }))
                                    .answer,
                                ),
                              );
                            }}
                          >
                            {q}
                          </button>
                        ))}
                        <button
                          onClick={() => {
                            if (!fan) return login();
                            act(async () => {
                              const r = await request(path + "summary");
                              reply([r.summary, ...r.highlights].join(" | "));
                            });
                          }}
                        >
                          Innings recap
                        </button>
                        {("SpeechRecognition" in window ||
                          "webkitSpeechRecognition" in window) && (
                          <button disabled={mic || busy} onClick={voice}>
                            {mic ? "Listening..." : "Use voice"}
                          </button>
                        )}
                        <p role="status">{answer}</p>
                      </div>
                    )}
                    <form onSubmit={submit} key={tab}>
                      <input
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
                <article className="card">
                  <small>
                    NEXT OVER　/　{innings}.{over}
                  </small>
                  <h2>Predict the runs</h2>
                  <p>
                    {chosen
                      ? "Locked in · " + chosen
                      : "Choose before the first delivery."}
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
                            await request(path + "predictions", {
                              cycle,
                              innings,
                              over,
                              bucket,
                            });
                            sessionStorage.setItem(key, bucket);
                            save(key + " " + bucket);
                          });
                        }}
                      >
                        {bucket}
                      </button>
                    ))}
                  </div>
                  <p>Exact +10 pts　·　Adjacent +3 pts</p>
                </article>
                {s.batting && (
                  <article className="card">
                    <h2>Batting</h2>
                    <table className="batters">
                      <caption>
                        {s.team} / Innings {s.innings}
                      </caption>
                      <thead>
                        <tr>
                          <th scope="col">Player</th>
                          <th scope="col">Runs</th>
                          <th scope="col">Balls</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(s.batting).map(([name, t]) => (
                          <tr key={name}>
                            <th scope="row">
                              {name}
                              {t.out ? " (out)" : ""}
                            </th>
                            <td>{t.runs}</td>
                            <td>{t.balls}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </article>
                )}
                <article className="card">
                  <h2>Leaderboard</h2>
                  {!leaders.length && <p>Waiting for the first scored pick.</p>}
                  {leaders.map((r, i) => (
                    <div className="rank" key={r.id}>
                      <small>{i + 1}</small>
                      {r.name}
                      <strong>{r.points} pts</strong>
                    </div>
                  ))}
                </article>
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
