import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const LIMIT_YAW = 0.6;
const LIMIT_PITCH = 0.38;
// Callouts pinned to points on the head: [text, x, y, z, label height in %]
const TAGS: [string, number, number, number, number][] = [
  ["RL environments", 0.42, 0.78, 0.1, 19],
  ["LLM agents", 0.3, 0.03, 0.42, 39],
  ["RAG pipelines", 0.26, -0.42, 0.42, 59],
  ["Django and FastAPI", 0.3, -0.86, 0.1, 78],
];
// Quality steps. The portrait starts on one and moves down until it runs smoothly.
const LEVELS = [{ dpr: 2, share: 1 }, { dpr: 1.5, share: 0.8 }, { dpr: 1.25, share: 0.55 }, { dpr: 1, share: 0.34 }];
const FULL = 159935; // particles in face.bin
const LEAN = 0.02;   // straightens the slight head tilt in the photo
const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));

const lineVertex = /* glsl */ `
attribute vec3 a; attribute vec3 b; attribute vec4 info; attribute vec2 span;
uniform vec2 res; uniform float px, form, time, fade;
varying float vAlpha, vSide, vKind, vPulse; varying vec3 vPos;
vec3 hash(float n){ return fract(sin(vec3(n, n + 1.7, n + 4.1) * 91.7) * 43758.5) - .5; }
vec3 place(vec3 p, float k, float s){
  vec3 h = hash(s * 255.);
  return p + (h * vec3(3.4, 2.6, 3.2) + p * .35) * (1. - k);
}
void main(){
  float seed = info.w, at = position.x;
  float k = smoothstep(0., 1., clamp(form * 1.7 - seed * .7, 0., 1.));
  vec4 A = projectionMatrix * modelViewMatrix * vec4(place(a * 4.095875, k, seed), 1.);
  vec4 B = projectionMatrix * modelViewMatrix * vec4(place(b * 4.095875, k, seed), 1.);
  vec2 d = (B.xy / B.w - A.xy / A.w) * res; d = d / max(length(d), 1e-4);
  float w = info.y * 2.55 * px;
  float drawn = max(w, 1.) + 1.;
  vec4 P = mix(A, B, at);
  P.xy += vec2(-d.y, d.x) * position.y * drawn / res * P.w;
  gl_Position = P;
  float t = mix(span.x, span.y, at);
  float kind = info.z * 255.;
  float head = fract(time * (kind > 1.5 ? .22 : .11) + seed * 7.);
  float gap = head * 1.6 - t;
  vPulse = step(kind > 1.5 ? .62 : .8, fract(seed * 13.7)) * smoothstep(.28, 0., gap) * step(0., gap);
  vec2 at2 = P.xy / P.w;
  vAlpha = info.x * min(w, 1.) * mix(.25, 1., k) * mix(1., smoothstep(-1., -.56, at2.x) * smoothstep(1., .86, at2.y), fade);
  vSide = position.y * drawn; vKind = kind; vPos = mix(a, b, at) * 4.095875;
}`;
const lineFragment = /* glsl */ `
uniform vec3 cobalt, deep, coral; varying float vAlpha, vSide, vKind, vPulse; varying vec3 vPos;
void main(){
  float edge = 1. - smoothstep(.5, 1.6, abs(vSide));
  vec3 c = mix(deep, cobalt, step(1.5, vKind));
  c = mix(c, coral, vPulse * (vKind > 1.5 ? 1. : .0));
  float a = vAlpha * edge * (1. + vPulse * (vKind > 1.5 ? 2.2 : .5));
  gl_FragColor = vec4(c, clamp(a, 0., 1.));
  #include <colorspace_fragment>
}`;
const dotVertex = /* glsl */ `
attribute vec3 spot; attribute float tone;
uniform float px, form, time, dotSize, fade; varying float vTone, vScan, vAlpha;
float rnd(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
void main(){
  float n = float(gl_VertexID); float s = rnd(n), q = rnd(n + .37), u = rnd(n + .71);
  vec3 p = spot * 4.095875;
  // the scan travels up the face; particles lock in as it passes
  float k = smoothstep(0., 1., clamp(form * 2.1 - (p.y + 1.4) * .32 - s * .25, 0., 1.));
  vec3 cloud = p * 1.25 + (vec3(s, q, u) - .5) * vec3(3.2, 2.2, 3.4);
  cloud.xz += vec2(sin(q * 6.28 + k * 4.), cos(q * 6.28 + k * 4.)) * .5;
  float y = mix(1.75, -1.75, fract(time * .115));
  float d = p.y - y;
  vScan = smoothstep(.05, 0., abs(d)) + .4 * smoothstep(.42, 0., d) * step(0., d);
  // a few always lift off the surface and return
  float loose = step(.975, q); float life = fract(time * .13 + s);
  vec3 drift = loose * vec3((s - .5) * .7, life * .35, .25 + u * .35) * sin(life * 3.1416);
  p = mix(cloud, p + drift, k);
  p.z += vScan * .022;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  float size = dotSize * (.8 + .45 * tone + .35 * vScan + loose * .7);
  gl_PointSize = max(size, 1.);
  vec2 at = gl_Position.xy / gl_Position.w;
  vTone = tone; vAlpha = mix(.35, 1., k) * min(size, 1.) * (1. - loose * life * .6) * mix(1., smoothstep(-1., -.56, at.x) * smoothstep(1., .86, at.y), fade);
}`;
const dotFragment = /* glsl */ `
uniform vec3 deep, cobalt, cyan; varying float vTone, vScan, vAlpha;
void main(){
  vec3 c = mix(cyan, cobalt, smoothstep(.05, .45, vTone)); c = mix(c, deep, smoothstep(.5, 1., vTone));
  c = mix(c, cyan, clamp(vScan, 0., 1.) * .8);
  float r = length(gl_PointCoord - .5);
  gl_FragColor = vec4(c, vAlpha * (1. - smoothstep(.4, .62, r)) * (.72 + .28 * vTone));
  #include <colorspace_fragment>
}`;
const nodeVertex = /* glsl */ `
attribute float seed; uniform float px, form, time; varying float vA;
void main(){
  vA = smoothstep(.75, 1., form);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  gl_PointSize = px * (2.6 + 1.3 * sin(time * 1.4 + seed * 40.)) * (.6 + seed * .8) + 1.;
}`;
const nodeFragment = /* glsl */ `
uniform vec3 cobalt; varying float vA;
void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(cobalt, (1. - smoothstep(.36, .5, r)) * .75 * vA);
  #include <colorspace_fragment>
}`;

function parse(buf: ArrayBuffer) {
  const [segs, nodes, gw, gh, dots] = new Uint32Array(buf, 0, 5);
  let at = 20;
  const pos = new Int16Array(buf, at, segs * 6);
  const raw = new Uint8Array(buf, (at += segs * 12), segs * 6);
  const info = new Uint8Array(segs * 4), span = new Uint8Array(segs * 2);
  for (let i = 0; i < segs; i++) {
    info.set(raw.subarray(i * 6, i * 6 + 4), i * 4);
    span.set(raw.subarray(i * 6 + 4, i * 6 + 6), i * 2);
  }
  const spots = new Int16Array(buf, (at += segs * 6), dots * 3);
  const tones = new Uint8Array(buf, (at += dots * 6), dots);
  const rest = new Float32Array(buf.slice(at + dots));
  return { segs, gw, gh, pos, info, span, spots, tones, nodes: rest.slice(0, nodes * 3), grid: rest.slice(nodes * 3) };
}

export default function FacePortrait() {
  const host = useRef<HTMLDivElement>(null);
  const tags = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
    } catch {
      setFailed(true);
      return;
    }
    let still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = matchMedia("(hover: hover) and (pointer: fine)");
    const roomy = () => mouse.matches && innerWidth > 820; // follow the cursor only beside the text; otherwise face forward
    const lite = Math.min(innerWidth, screen.width) <= 820;
    const abort = new AbortController();
    const { signal } = abort;
    const scene = new THREE.Scene();
    const head = new THREE.Group();
    scene.add(head);
    const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 40);
    const color = (h: string) => ({ value: new THREE.Color(h) });
    const uniforms = {
      res: { value: new THREE.Vector2(1, 1) }, px: { value: 1 }, form: { value: still ? 1 : 0 }, time: { value: 0 },
      deep: color("#0a1c9c"), cobalt: color("#1650ff"), cyan: color("#12b5ff"), coral: color("#ff5a3c"), dotSize: { value: 1 }, fade: { value: 0 },
    };
    const trash: { dispose(): void }[] = [renderer];
    let loaded = 1, wide = 0, tall = 0, labelX: number[] = [];
    let density: (share: number) => void = () => {};
    let ready = false, visible = true, raf = 0, last = 0;
    el.appendChild(renderer.domElement);

    const target = { x: 0, y: 0 }, turn = { x: 0, y: 0 };
    let drag: { x: number; y: number; ox: number; oy: number } | null = null;
    const held = { x: 0, y: 0 }, pin = new THREE.Vector3();

    let level = lite || !mouse.matches || (navigator.hardwareConcurrency || 8) <= 4 ? 1 : 0;
    let frames = 0, since = 0, before = 0, slow = 0, settled = false, scrolled = 0;
    const tune = (now: number) => {
      if (settled || !ready || uniforms.form.value < 0.35) return; // ignore the noise of the page loading
      if (!since) { since = now; frames = 0; return; }
      frames++;
      if (now - since < 700) return;
      const fps = (frames * 1000) / (now - since);
      since = 0;
      if (before && fps < before * 1.08 && fps > 24) { level--; settled = true; size(); return; } // no gain: the screen itself is capped
      if (fps >= 50) { settled = uniforms.form.value >= 1; before = 0; slow = 0; return; }
      if (!before && ++slow < 2) return; // one slow moment is not a slow device
      if (level < LEVELS.length - 1) { before = fps; level++; size(); return; }
      if (fps < 24) { still = true; uniforms.form.value = 1; } // too slow to animate: hold still, redraw only when touched
      settled = true;
    };

    const frame = (now: number) => {
      raf = 0;
      if (now - scrolled < 140 && !drag) { last = 0; since = 0; ask(); return; } // give scrolling the whole frame
      if (!last) since = 0;
      if (!still) tune(now);
      const dt = Math.min((now - (last || now)) / 1000, 0.05);
      last = now;
      if (ready && !still) {
        uniforms.form.value = Math.min(1, uniforms.form.value + dt / 3.2);
        uniforms.time.value += dt;
      }
      if (!drag && !still) {
        const back = Math.exp(-dt * (roomy() ? 0.5 : 1.8));
        held.x *= back; held.y *= back;
      }
      const free = !still && roomy();
      const sway = !free ? 0 : Math.sin(uniforms.time.value * 0.45) * 0.09;
      const gx = clamp(held.x + (drag || !free ? 0 : target.x + sway), LIMIT_YAW);
      const gy = clamp(held.y + (drag || !free ? 0 : target.y), LIMIT_PITCH);
      const ease = still ? 1 : 1 - Math.exp(-dt * (drag ? 16 : 4.5));
      turn.x += (gx - turn.x) * ease;
      turn.y += (gy - turn.y) * ease;
      head.rotation.set(turn.y, turn.x, LEAN);
      renderer.render(scene, camera);
      const hud = tags.current;
      if (hud && ready && labelX[0] > 0) {
        const W = wide, H = tall;
        hud.style.opacity = String(Math.max(0, uniforms.form.value * 5 - 4));
        TAGS.forEach(([, x, y, z, top], i) => {
          pin.set(x, y, z).applyMatrix4(head.matrixWorld).project(camera);
          const px = (pin.x * 0.5 + 0.5) * W, py = (0.5 - pin.y * 0.5) * H, ly = (top / 100) * H;
          const lx = labelX[i];
          const line = hud.children[0].children[i] as SVGGElement;
          line.children[0].setAttribute("d", `M${px} ${py}L${lx - 34} ${ly}H${lx}`);
          line.children[1].setAttribute("cx", String(px));
          line.children[1].setAttribute("cy", String(py));
        });
      }
      if (!still) ask();
    };
    const ask = () => { if (!raf && visible && !signal.aborted) raf = requestAnimationFrame(frame); };

    const size = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(devicePixelRatio, LEVELS[level].dpr);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h);
      camera.aspect = w / h;
      // keep the whole head in frame on any shape of screen
      const half = Math.tan((camera.fov * Math.PI) / 360);
      camera.position.z = Math.max(1.3 / half, 0.95 / (half * camera.aspect)) + 0.3;
      camera.updateProjectionMatrix();
      // screen pixels per particle spacing: fewer, larger particles on small screens
      const cell = (h * dpr) / (2 * half * camera.position.z) / 330;
      const share = Math.min(LEVELS[level].share, loaded, Math.max(0.3, (cell / 0.85) ** 2));
      density(share);
      uniforms.dotSize.value = (cell * 1.12) / Math.sqrt(share);
      uniforms.res.value.set(w * dpr, h * dpr);
      uniforms.fade.value = innerWidth > 820 ? 1 : 0;
      wide = w; tall = h;
      labelX = tags.current ? TAGS.map((_, i) => (tags.current!.children[i + 1] as HTMLElement).offsetLeft - 10) : [];
      uniforms.px.value = dpr * Math.max(0.62, Math.min(1.15, (h / camera.position.z) / 150));
      ask();
    };
    const ro = new ResizeObserver(size);
    ro.observe(el);
    addEventListener("scroll", () => { scrolled = performance.now(); }, { signal, passive: true });
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = 0; ask(); });
    io.observe(el);

    addEventListener("pointermove", (e) => {
      if (drag) {
        held.x = clamp(drag.ox + (e.clientX - drag.x) * 0.0062, LIMIT_YAW);
        held.y = clamp(drag.oy + (e.clientY - drag.y) * 0.0045, LIMIT_PITCH);
        ask();
      } else if (!still && e.pointerType === "mouse") {
        const r = el.getBoundingClientRect();
        target.x = clamp((e.clientX - r.left - r.width / 2) / innerWidth, 0.6) * 0.75;
        target.y = clamp((e.clientY - r.top - r.height / 2) / innerHeight, 0.5) * 0.4;
      }
    }, { signal });
    el.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      el.setPointerCapture(e.pointerId);
      held.x = turn.x; held.y = turn.y;
      drag = { x: e.clientX, y: e.clientY, ox: turn.x, oy: turn.y };
    }, { signal });
    const drop = () => {
      if (!drag) return;
      drag = null;
      if (!still && roomy()) { held.x -= target.x; held.y -= target.y; }
    };
    el.addEventListener("pointerup", drop, { signal });
    el.addEventListener("pointercancel", drop, { signal });
    el.addEventListener("keydown", (e) => {
      const d = ({ ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] } as Record<string, number[]>)[e.key];
      if (!d) return;
      e.preventDefault();
      held.x = clamp(held.x + d[0], LIMIT_YAW); held.y = clamp(held.y + d[1], LIMIT_PITCH);
      ask();
    }, { signal });

    fetch(lite ? "/face-lite.bin" : "/face.bin", { signal })
      .then((r) => { if (!r.ok) throw new Error(`face.bin ${r.status}`); return r.arrayBuffer(); })
      .then(async (buf) => {
        const f = parse(buf);
        // invisible skin, so the far cheek hides behind the nose when turned
        const solid = new THREE.BufferGeometry(), xyz = new Float32Array(f.gw * f.gh * 3), idx: number[] = [];
        for (let i = 0; i < f.gw * f.gh; i++) xyz.set(f.grid.subarray(i * 4, i * 4 + 3), i * 3);
        const on = (i: number) => f.grid[i * 4 + 3] > 0.5;
        for (let y = 0; y < f.gh - 1; y++) for (let x = 0; x < f.gw - 1; x++) {
          const i = y * f.gw + x, j = i + f.gw;
          if (on(i) && on(i + 1) && on(j) && on(j + 1)) idx.push(i, j, i + 1, i + 1, j, j + 1);
        }
        solid.setAttribute("position", new THREE.BufferAttribute(xyz, 3));
        solid.setIndex(idx);
        const skin = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
        const mask = new THREE.Mesh(solid, skin);
        mask.renderOrder = -1;

        const quads = new THREE.InstancedBufferGeometry();
        quads.setAttribute("position", new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3));
        quads.setIndex([0, 1, 2, 0, 2, 3]);
        const ends = new THREE.InstancedInterleavedBuffer(f.pos, 6);
        quads.setAttribute("a", new THREE.InterleavedBufferAttribute(ends, 3, 0, true));
        quads.setAttribute("b", new THREE.InterleavedBufferAttribute(ends, 3, 3, true));
        quads.setAttribute("info", new THREE.InstancedBufferAttribute(f.info, 4, true));
        quads.setAttribute("span", new THREE.InstancedBufferAttribute(f.span, 2, true));
        quads.instanceCount = f.segs;
        const ink = new THREE.ShaderMaterial({ vertexShader: lineVertex, fragmentShader: lineFragment, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide });
        const lines = new THREE.Mesh(quads, ink);
        lines.frustumCulled = false;

        const cloud = new THREE.BufferGeometry();
        cloud.setAttribute("position", new THREE.BufferAttribute(f.spots, 3, true));
        cloud.setAttribute("spot", cloud.getAttribute("position"));
        cloud.setAttribute("tone", new THREE.BufferAttribute(f.tones, 1, true));
        const cloudInk = new THREE.ShaderMaterial({ vertexShader: dotVertex, fragmentShader: dotFragment, uniforms, transparent: true, depthWrite: false });
        const nano = new THREE.Points(cloud, cloudInk);
        nano.frustumCulled = false;
        loaded = Math.min(1, f.tones.length / FULL);
        density = (count) => cloud.setDrawRange(0, Math.round(FULL * count));
        trash.push(cloud, cloudInk);

        const dots = new THREE.BufferGeometry();
        dots.setAttribute("position", new THREE.BufferAttribute(f.nodes, 3));
        dots.setAttribute("seed", new THREE.BufferAttribute(Float32Array.from({ length: f.nodes.length / 3 }, (_, i) => (i * 0.618034) % 1), 1));
        const dotInk = new THREE.ShaderMaterial({ vertexShader: nodeVertex, fragmentShader: nodeFragment, uniforms, transparent: true, depthWrite: false });
        const points = new THREE.Points(dots, dotInk);
        points.frustumCulled = false;

        trash.push(solid, skin, quads, ink, dots, dotInk);
        head.add(mask, nano, lines, points);
        await renderer.compileAsync(scene, camera); // build shaders off the main thread, so nothing hitches
        if (signal.aborted) return;
        ready = true;
        size();
        ask();
      })
      .catch((e) => { if (!signal.aborted) { console.error(e); setFailed(true); } });

    return () => {
      abort.abort();
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      renderer.domElement.remove();
      trash.forEach((t) => t.dispose());
    };
  }, []);

  return (
    <div ref={host} className="face" role="img" tabIndex={0}
      aria-label="Line portrait of Muhammad Alyaan Amir. Drag, or use the arrow keys, to turn it.">
      {failed ? <img src="/face-still.png" alt="" /> : (
        <div className="tags" ref={tags} aria-hidden>
          <svg>{TAGS.map(([t]) => <g key={t}><path /><circle r="4" /></g>)}</svg>
          {TAGS.map(([t, , , , top]) => <span key={t} style={{ top: `${top}%` }}>{t}</span>)}
        </div>
      )}
    </div>
  );
}
