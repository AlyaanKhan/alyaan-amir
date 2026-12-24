import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ArrowDownToLine, ArrowUpRight, Maximize2, Plus, Rotate3d, X } from "lucide-react";
import { CERTS, FEATURED, JOBS, LINKS, MORE, SKILLS, TAKEAWAYS } from "./content";
import ProjectScene from "./Scenes";
import Tasks from "./Tasks";

const FacePortrait = lazy(() => import("./FacePortrait"));
const out = { target: "_blank", rel: "noreferrer" };

/** The thin line that leaves the portrait and follows the reader down the page. */
function Thread() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!, [line, dot] = el.children as unknown as HTMLElement[];
    let raf = 0, top = 0, height = 1;
    const draw = () => {
      raf = 0;
      const k = Math.max(0, Math.min(1, (scrollY + innerHeight * 0.6 - top) / height));
      line.style.transform = `scaleY(${k})`;
      dot.style.transform = `translateY(${k * height}px)`;
    };
    const ask = () => { raf ||= requestAnimationFrame(draw); };
    const ro = new ResizeObserver(() => { const r = el.getBoundingClientRect(); top = r.top + scrollY; height = r.height; ask(); });
    ro.observe(el);
    addEventListener("scroll", ask, { passive: true });
    return () => { removeEventListener("scroll", ask); ro.disconnect(); cancelAnimationFrame(raf); };
  }, []);
  return <div className="thread" ref={ref} aria-hidden><i /><b /></div>;
}

function Featured() {
  return (
    <div className="projects">
      {FEATURED.map((p) => (
        <article className={`project project-${p.scene}`} key={p.name}>
          <ProjectScene kind={p.scene} />
          <div className="about">
            <h3>{p.name}</h3>
            <p className="line">{p.line}</p>
            <p>{p.body}</p>
            <p className="stack">{p.stack}</p>
            <p className="links">
              {p.live && <a href={p.live} {...out}>Open it live <ArrowUpRight size={17} aria-hidden /><span className="sr">, {p.name}</span></a>}
              <a href={p.repo} {...out}>Read the code <ArrowUpRight size={17} aria-hidden /><span className="sr">, {p.name}</span></a>
            </p>
          </div>
          {p.story && (
            <details className="story">
              <summary>How I built it<span className="sr">, {p.name}</span> <Plus size={20} aria-hidden /></summary>
              <dl>{p.story.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            </details>
          )}
        </article>
      ))}
    </div>
  );
}

function Certificates() {
  const box = useRef<HTMLDialogElement>(null);
  const [on, setOn] = useState(0);
  const c = CERTS[on], n = CERTS.length;
  return (
    <div className="certs">
      <button type="button" className="deck" onClick={() => box.current!.showModal()} aria-label={`View the ${c.by} certificate full size`}>
        {CERTS.map((x, i) => (
          <span key={x.img} className={i === on ? "sheet front" : "sheet"} style={{ "--i": (i - on + n) % n } as React.CSSProperties}>
            <img src={`/certificates/${x.img}.jpeg`} alt="" width={x.w} height={x.h} loading="lazy" />
          </span>
        ))}
        <span className="zoom"><Maximize2 size={17} aria-hidden /> View full size</span>
      </button>
      <ul>
        {CERTS.map((x, i) => (
          <li key={x.img}><button type="button" aria-pressed={i === on} onClick={() => setOn(i)}>
            <strong>{x.title}</strong><span>{x.by}, {x.when}</span>
          </button></li>
        ))}
        <li className="extra"><strong>Employee of the Month</strong><span>Hubble42</span></li>
      </ul>
      <dialog ref={box} aria-label={c.title} onClick={(e) => { if (e.target === box.current) box.current!.close(); }}>
        <img src={`/certificates/${c.img}.jpeg`} width={c.w} height={c.h} alt={`Certificate: ${c.title}, ${c.by}, ${c.when}`} />
        <button type="button" className="close" onClick={() => box.current!.close()} aria-label="Close"><X size={20} aria-hidden /></button>
      </dialog>
    </div>
  );
}

function LahoreTime() {
  const now = () => new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit" });
  const [t, setT] = useState(now);
  useEffect(() => { const i = setInterval(() => setT(now()), 15000); return () => clearInterval(i); }, []);
  return <>{t}</>;
}

export default function App() {
  return (
    <>
      <header className="bar">
        <a className="name" href="#top"><span className="first">Muhammad </span>Alyaan Amir</a>
        <p className="role">AI and ML Engineer</p>
        <nav aria-label="Sections">
          <a href="#work">Work</a>
          <a href="#experience">Experience</a>
          <a href="#writing">Writing</a>
          <a href="#contact">Contact</a>
        </nav>
        <a className="cv" href={LINKS.resume} download>Resume <ArrowDownToLine size={16} aria-hidden /></a>
      </header>

      <main id="top">
        <section className="hero">
          <Suspense fallback={<div className="face" />}><FacePortrait /></Suspense>
          <div className="pitch">
            <h1>I build the worlds AI learns in.</h1>
            <p>
              AI and machine learning engineer with close to seven years in AI. I design reinforcement
              learning environments for frontier models, and the agents and backends that put them to work.
            </p>
            <div className="actions">
              <a className="primary" href={`mailto:${LINKS.email}`}>Let&rsquo;s talk <ArrowUpRight size={18} aria-hidden /></a>
              <a className="quiet" href={LINKS.resume} download>Resume <ArrowDownToLine size={18} aria-hidden /></a>
            </div>
          </div>
          <p className="hint"><Rotate3d size={16} aria-hidden /> Drag to turn my head</p>
        </section>

        <dl className="facts">
          <div><dt>Right now</dt><dd>Machine Learning Expert at Tensium</dd></div>
          <div><dt>Close to 7 years in AI</dt><dd>Nearly 3 building LLM systems and backends</dd></div>
          <div><dt>Open to work</dt><dd>Remote, hybrid or on-site</dd></div>
          <div><dt>Lahore, Pakistan</dt><dd><LahoreTime /> local time</dd></div>
        </dl>

        <div className="body">
          <Thread />
          <section className="intro">
            <p>
              Close to seven years in AI. First I taught the models, at Appen and Scale AI.
              Then I built the products around them. Now I do both.
            </p>
          </section>

          <section><Tasks /></section>

          <section id="work">
            <h2>Built, not just prompted.</h2>
            <Featured />
            <h3 className="sub">More things I&rsquo;ve made</h3>
            <ul className="more">
              {MORE.map((m) => (
                <li key={m.name}><a href={m.url} {...out}>
                  <strong>{m.name}</strong><span>{m.body}</span><small>{m.stack}</small><ArrowUpRight size={18} aria-hidden />
                </a></li>
              ))}
            </ul>
          </section>

          <section id="experience">
            <h2>From labeling data to building the environments.</h2>
            <p className="years" aria-hidden>{[2020, 2021, 2022, 2023, 2024, 2025, 2026].map((y) => <span key={y}>{y}</span>)}</p>
            <ol className="jobs">
              {JOBS.map((j) => (
                <li key={j.at}>
                  <time>{j.when}</time>
                  <div><h3>{j.role}</h3><p className="at">{j.at}</p></div>
                  <p>{j.what}</p>
                  <i className="track" aria-hidden><b style={{ left: `${((j.span[0] - 2020) / 7) * 100}%`, right: `${((2027 - j.span[1]) / 7) * 100}%` }} /></i>
                </li>
              ))}
            </ol>
            <dl className="skills">
              {SKILLS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
              <div><dt>Education</dt><dd>BS Computer Science, COMSATS University Islamabad, Attock Campus, 2020 to 2024</dd></div>
            </dl>
          </section>

          <section>
            <h2>On the record.</h2>
            <Certificates />
          </section>

          <section id="writing">
            <div className="article">
              <div>
                <p className="meta">Medium, 25 January 2026, 3 min read</p>
                <h2>Generative AI: The New Engine of Human Creativity</h2>
                <blockquote>&ldquo;Generative AI is not the end of human creativity. It&rsquo;s the end of creative scarcity.&rdquo;</blockquote>
                <a className="primary" href={LINKS.article} {...out}>Read it on Medium <ArrowUpRight size={18} aria-hidden /></a>
              </div>
              <dl>{TAKEAWAYS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            </div>
          </section>
        </div>
      </main>

      <footer id="contact">
        <h2>Have a hard problem? Good.</h2>
        <a className="mail" href={`mailto:${LINKS.email}`}>{LINKS.email}</a>
        <p className="links">
          <a href={LINKS.linkedin} {...out}>LinkedIn <ArrowUpRight size={17} aria-hidden /></a>
          <a href={LINKS.github} {...out}>GitHub <ArrowUpRight size={17} aria-hidden /></a>
          <a href={LINKS.resume} download>Resume <ArrowDownToLine size={17} aria-hidden /></a>
        </p>
        <p className="place">Lahore, Pakistan. Working with teams anywhere.</p>
      </footer>
    </>
  );
}
