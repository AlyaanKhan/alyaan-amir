import { useState, type ReactNode } from "react";
import { ArrowUp, CalendarCheck, Check, FileCode2, FileSpreadsheet, Folder, GitBranch, Play, RefreshCw, Search } from "lucide-react";
import type { Scene } from "./content";

/* Repilot, shown analysing its own backend: names, lines and links come from the repo. */
const FILES: { id: string; x: number; y: number; lines: number; about: string }[] = [
  { id: "main", x: 50, y: 50, lines: 278, about: "The API. Runs the whole pipeline when a repo comes in, then serves files, the graph and answers." },
  { id: "ingestion", x: 19, y: 22, lines: 57, about: "Clones the repo, finds every Python file and cleans up afterwards." },
  { id: "parser", x: 50, y: 11, lines: 67, about: "Reads each file and records what is inside it, so the other modules can reason about it." },
  { id: "dependency_analyzer", x: 80, y: 27, lines: 107, about: "Resolves imports into a graph of which file relies on which." },
  { id: "insight_engine", x: 83, y: 72, lines: 95, about: "Looks for import cycles, unused functions and files that have grown too large." },
  { id: "explanation_engine", x: 49, y: 89, lines: 87, about: "Writes the prompts and asks the model to explain a file or the whole repo." },
  { id: "embedding_store", x: 20, y: 76, lines: 127, about: "Splits code into chunks and finds the ones closest to your question." },
];

function Repilot() {
  const [on, setOn] = useState(0);
  const f = FILES[on];
  return (
    <div className="app repilot">
      <div className="top"><b><FileCode2 aria-hidden /> Repilot</b><span className="url"><GitBranch aria-hidden /> github.com/AlyaanKhan/Repilot</span><span className="go">Analyze</span></div>
      <div className="files">
        <p><Folder aria-hidden /> backend</p>
        {FILES.map((x, i) => <button key={x.id} type="button" aria-pressed={i === on} onClick={() => setOn(i)}>{x.id}.py</button>)}
      </div>
      <div className="map">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {FILES.slice(1).map((x, i) => <path key={x.id} className={on === 0 || on === i + 1 ? "lit" : ""} d={`M50 50Q${(50 + x.x) / 2 + 4} ${(50 + x.y) / 2 - 5} ${x.x} ${x.y}`} vectorEffect="non-scaling-stroke" />)}
        </svg>
        {FILES.map((x, i) => <button key={x.id} type="button" className={i === on ? "on" : ""} style={{ left: `${x.x}%`, top: `${x.y}%` }} onClick={() => setOn(i)}><i />{x.id.split("_")[0]}</button>)}
      </div>
      <div className="explain"><strong>{f.id}.py</strong><small>{f.lines} lines</small><p>{f.about}</p></div>
    </div>
  );
}

const ASKS = [
  { q: "Orders per city?", sql: ["SELECT city, COUNT(*) as count", "FROM dataset", "GROUP BY city;"], rows: [["Lahore", 96], ["Karachi", 84], ["Multan", 47], ["Quetta", 34], ["Swat", 26]] },
  { q: "Orders per weekday?", sql: ["SELECT weekday, COUNT(*) as count", "FROM dataset", "GROUP BY weekday;"], rows: [["Mon", 52], ["Tue", 64], ["Wed", 58], ["Thu", 81], ["Fri", 95]] },
] as const;

function Query() {
  const [on, setOn] = useState(0);
  const a = ASKS[on];
  return (
    <div className="app query">
      <div className="top"><b><Search aria-hidden /> QueryGenius</b><span className="url"><FileSpreadsheet aria-hidden /> sample_orders.csv</span></div>
      <div className="asks">{ASKS.map((x, i) => <button key={x.q} type="button" aria-pressed={i === on} onClick={() => setOn(i)}>{x.q}</button>)}</div>
      <pre>{a.sql.map((l) => <span key={l}>{l.split(/\b(SELECT|SUM|COUNT|FROM|GROUP BY|ORDER BY|DESC|LIMIT)\b/).map((t, i) => (i % 2 ? <b key={i}>{t}</b> : t))}{"\n"}</span>)}</pre>
      <div className="bars" key={on}>{a.rows.map(([n, v]) => <div key={n}><i style={{ height: `${v}%` }} /><span>{n}</span></div>)}</div>
    </div>
  );
}

function Booking() {
  return (
    <div className="phone">
      <p className="who">Appointment Assistant</p>
      <p className="me">Book a dental cleaning on 4 December at 3pm</p>
      <p className="bot">Done. Your appointment is saved.</p>
      <div className="ticket"><CalendarCheck aria-hidden /><div><strong>Dental cleaning</strong><span>4 December, 3:00 pm</span></div></div>
      <p className="me">And a haircut sometime soon</p>
      <p className="bot">What day and time suit you?</p>
      <div className="form"><span>Date</span><span>Time</span><b>Book</b></div>
      <p className="type">Type a message <i><ArrowUp aria-hidden /></i></p>
    </div>
  );
}

function Video() {
  const [flip, setFlip] = useState(false);
  return (
    <div className="video">
      <div className="player">
        <svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden>
          {Array.from({ length: 50 }, (_, i) => { const h = 5 + 30 * Math.abs(Math.sin(i * 0.6) * Math.cos(i * 0.23)); return <path key={i} d={`M${2 + i * 4} ${48 - h}V${48 + h}`} />; })}
        </svg>
        <span className="play"><Play aria-hidden /></span>
        <div className="chapters"><i style={{ flex: 2 }}>Intro</i><i style={{ flex: 4 }} className="now">How it works</i><i style={{ flex: 3 }}>Example</i><i style={{ flex: 2 }}>Recap</i></div>
      </div>
      <button type="button" className={flip ? "card flipped" : "card"} onClick={() => setFlip(!flip)}>
        <span className="face-a" aria-hidden={flip}><small>Flashcard</small>What does a vector store do?<em><RefreshCw aria-hidden /> Flip</em></span>
        <span className="face-b" aria-hidden={!flip}><small>Answer</small>Finds text by meaning, not by exact words.<em><RefreshCw aria-hidden /> Flip</em></span>
      </button>
      <div className="quiz"><small>Quiz</small><span>Exact words</span><span className="right"><Check aria-hidden /> Meaning</span><span>File size</span></div>
    </div>
  );
}

function Models() {
  const pts = Array.from({ length: 64 }, (_, i) => {
    const r = (n: number) => { const v = Math.sin((i + 1) * n) * 9973; return v - Math.floor(v); };
    const k = i % 2, x = (k ? 64 : 34) + (r(3.1) - 0.5) * 46, y = (k ? 36 : 64) + (r(7.7) - 0.5) * 48;
    return [x, y, k];
  });
  return (
    <div className="app models">
      <div className="top"><b>AI Model Recommender</b><span className="url"><FileSpreadsheet aria-hidden /> your_data.csv</span></div>
      <div className="plot">
        <svg viewBox="0 0 100 100" aria-hidden>
          <path className="zone" d="M0 0H100V74C72 78 70 44 46 42S18 14 0 18Z" />
          <path className="edge" d="M0 18C18 14 28 40 46 42S72 78 100 74" />
          {pts.map(([x, y, k], i) => <circle key={i} cx={x} cy={y} r={1.7} className={k ? "k" : ""} />)}
        </svg>
        <p>Classification problem found</p>
      </div>
      <ol>
        {[["Random forest", 92], ["Gradient boosting", 80], ["Logistic regression", 62]].map(([n, w], i) => <li key={n} className={i ? "" : "first"}><span>{i + 1}</span><div>{n}<i style={{ width: `${w}%` }} /></div></li>)}
        <li className="code">model.fit(X_train, y_train)</li>
      </ol>
    </div>
  );
}

const ALL: Record<Scene, () => ReactNode> = { graph: Repilot, query: Query, booking: Booking, video: Video, models: Models };
export default function ProjectScene({ kind }: { kind: Scene }) {
  const S = ALL[kind];
  return <div className={`stage stage-${kind}`}><S /></div>;
}
