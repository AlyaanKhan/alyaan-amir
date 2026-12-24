import { useEffect, useRef } from "react";
import { TENSIUM } from "./content";

// One thread per approved task. Each wanders the way an agent does on a long job, then lands on its own finish point.
const total = TENSIUM.projects.reduce((n, p) => n + p.approved, 0);
const GAP = 2; // empty rows between the two projects
const rows = total + GAP * (TENSIUM.projects.length - 1);
let row = 0, seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const groups = TENSIUM.projects.map((p, g) => {
  if (g) row += GAP;
  const from = row;
  const lines = Array.from({ length: p.approved }, () => {
    const end = ((row++ + 0.5) / rows) * 100;
    const start = 8 + rnd() * 84, waves = [1, 2, 3].map((k) => [k * (1.1 + rnd() * 1.5), rnd() * 6.3, (15 / k) * (0.5 + rnd())]);
    let d = "";
    for (let i = 0; i <= 70; i++) {
      const t = i / 70, settle = t * t * (3 - 2 * t), loose = (1 - t) ** 1.25;
      const y = start + (end - start) * settle + loose * waves.reduce((s, [f, o, a]) => s + a * Math.sin(f * t * 6.3 + o), 0);
      d += `${i ? "L" : "M"}${(t * 1000).toFixed(0)} ${Math.max(1, Math.min(99, y)).toFixed(2)}`;
    }
    return { d, end };
  });
  return { ...p, lines, mid: ((from + p.approved / 2) / rows) * 100 };
});

export default function Tasks() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.classList.add("wait");
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.remove("wait"); io.disconnect(); } }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div className="tensium">
      <div className="say">
        <h2>{total} long tasks, approved.</h2>
        <div>
          <p>{TENSIUM.what}</p>
          <p>{TENSIUM.how}</p>
        </div>
      </div>
      <div className="tracks" ref={ref} role="img" aria-label={groups.map((g) => `${g.name}: ${g.approved} approved tasks`).join(". ")}>
        <div className="field">
          <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden>
            {groups.map((g) => <g key={g.name}>{g.lines.map((l) => <path key={l.end} d={l.d} vectorEffect="non-scaling-stroke" />)}</g>)}
          </svg>
          <i className="cover" />
          {groups.map((g) => g.lines.map((l) => <b key={l.end} style={{ top: `${l.end}%` }} />))}
        </div>
        {groups.map((g) => <p key={g.name} style={{ top: `${g.mid}%` }}><strong>{g.approved}</strong><span>{g.name}</span></p>)}
      </div>
      <p className="key">Each line is one approved task, from first attempt to finish.</p>
    </div>
  );
}
