// Drag the hero anywhere: it is plucked by the nearest corner and hangs like a handkerchief.
// Drop it where you like. Tap it (or press Esc) to unfold it again.
import * as React from "react";
import WavingPortfolioLanding, { paintSvg } from "./WavingPortfolioLanding";

const COLS = 40, ROWS = 28;
const HANG = 0.46; // length of the hanging cloth, as a part of screen height
const WIDTH = 75;  // half-width of the bunched ends, in px

const VS = `attribute vec2 p; attribute vec2 uv; attribute float l;
uniform vec2 res; uniform vec2 off; varying vec2 v; varying float s;
void main(){ v=uv; s=l; vec2 c=(p+off)/res*2.0-1.0; gl_Position=vec4(c.x,-c.y,0,1); }`;
const FS = `precision mediump float; uniform sampler2D t; uniform float shadow;
varying vec2 v; varying float s;
void main(){
  if(shadow>0.0){ gl_FragColor=vec4(0,0,0,shadow); return; }
  vec3 c=texture2D(t,v).rgb;
  float weave=sin(v.x*1400.0)*sin(v.y*900.0)*0.018*min(1.0,abs(s)*8.0);
  c=c*(1.0+min(s,0.0))+max(s,0.0)*0.55+weave;
  gl_FragColor=vec4(c,1);
}`;

function createCloth(canvas, hero) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return null;
  const prog = gl.createProgram();
  [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(([type, src]) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    gl.attachShader(prog, sh);
  });
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const N = (COLS + 1) * (ROWS + 1);
  const uv = new Float32Array(N * 2), pos = new Float32Array(N * 2), vel = new Float32Array(N * 2);
  const out = new Float32Array(N * 2), light = new Float32Array(N), idx = [];
  for (let j = 0; j <= ROWS; j++)
    for (let i = 0; i <= COLS; i++) {
      const n = j * (COLS + 1) + i;
      uv.set([i / COLS, j / ROWS], n * 2);
      if (i < COLS && j < ROWS) idx.push(n, n + 1, n + COLS + 1, n + 1, n + COLS + 2, n + COLS + 1);
    }
  const attr = (name, size, data) => {
    const buf = gl.createBuffer(), loc = gl.getAttribLocation(prog, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    return (d) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); };
  };
  const setPos = attr("p", 2, out);
  attr("uv", 2, uv);
  const setLight = attr("l", 1, light);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const U = (n) => gl.getUniformLocation(prog, n);

  const copy = document.createElement("canvas"), ctx = copy.getContext("2d");
  let box, raf = 0, tick = 0, wrap = 0, mode = "idle";
  let anchor = [0, 0], goal = [0, 0], grab = [0.5, 0.5];

  // repaint the live hero into the cloth texture
  const snapshot = () => {
    const root = hero.querySelector(".wpl-root");
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr);
    if (copy.width !== w || copy.height !== h) { copy.width = w; copy.height = h; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = getComputedStyle(root).backgroundColor;
    ctx.fillRect(0, 0, w, h);
    root.querySelectorAll(".wpl-poster, .wpl-corner > svg, .wpl-sign > svg").forEach((s) => paintSvg(ctx, s, 1, box, dpr));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, copy);
  };

  const frame = (time) => {
    const W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    box = hero.getBoundingClientRect();
    if (tick++ % 3 === 0) snapshot();

    // grab is one of the four corners: (0|1, 0|1)
    const home = [box.left + grab[0] * box.width, box.top + grab[1] * box.height];
    const to = mode === "restore" ? home : goal;
    wrap += ((mode === "restore" ? 0 : 1) - wrap) * 0.085;
    const sway = Math.hypot(to[0] - anchor[0], to[1] - anchor[1]);
    anchor = [anchor[0] + (to[0] - anchor[0]) * 0.35, anchor[1] + (to[1] - anchor[1]) * 0.35];
    const length = Math.min(420, H * HANG) / Math.SQRT2;
    let error = 0;

    for (let n = 0; n < N; n++) {
      const u = uv[n * 2], v = uv[n * 2 + 1];
      const a = Math.abs(u - grab[0]), b = Math.abs(v - grab[1]);
      const r = Math.hypot(a, b); // 0 at the pinch, 1.41 at the far corner
      const lat = Math.atan2(b, a) / (Math.PI / 4) - 1; // -1..1 across the fan
      const fan = lat * Math.PI * 3.5 + Math.sin(time / 700 + r * 3) * 0.25;
      // hanging shape: tight at the fingers, loose pointed ends below
      const spread = WIDTH * Math.pow(r, 0.75);
      const hx = spread * (0.55 * lat + 0.4 * Math.sin(fan)) + Math.sin(time / 900) * r * r * 4;
      const hy = r * length + Math.cos(fan) * r * 12;
      const t = [
        anchor[0] + (u - grab[0]) * box.width * (1 - wrap) + hx * wrap,
        anchor[1] + (v - grab[1]) * box.height * (1 - wrap) + hy * wrap,
      ];
      const k = 0.24 - 0.14 * Math.min(1, r); // loose ends swing behind
      for (let axis = 0; axis < 2; axis++) {
        const c = n * 2 + axis;
        vel[c] = (vel[c] + (t[axis] - pos[c]) * k) * 0.74;
        pos[c] += vel[c];
        out[c] = pos[c];
        error = Math.max(error, Math.abs(t[axis] - pos[c]));
      }
      const deep = 1 + Math.min(1, sway / 200) * 0.4;
      light[n] = wrap * deep * (Math.cos(fan) * 0.3 - Math.max(0, 0.35 - r) * 0.6);
    }
    const fold = wrap;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U("res"), W, H);
    setPos(out);
    setLight(light);
    // soft shadow: a few faint offset copies
    for (let s = 1; s <= 5; s++) {
      gl.uniform1f(U("shadow"), 0.07 * fold + 0.0001);
      gl.uniform2f(U("off"), s * 3 * fold, s * 9 * fold);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    }
    gl.uniform1f(U("shadow"), 0);
    gl.uniform2f(U("off"), 0, 0);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    canvas.style.visibility = "visible";
    hero.style.opacity = "0";

    if (mode === "restore" && error < 0.6 && wrap < 0.003) return api.reset();
    raf = requestAnimationFrame(frame);
  };

  const api = {
    get mode() { return mode; },
    start(x, y) {
      box = hero.getBoundingClientRect();
      if (mode === "idle") {
        // pluck the corner nearest to where you pressed
        grab = [x - box.left > box.width / 2 ? 1 : 0, y - box.top > box.height / 2 ? 1 : 0];
        for (let n = 0; n < N; n++) {
          pos.set([box.left + uv[n * 2] * box.width, box.top + uv[n * 2 + 1] * box.height], n * 2);
          vel.set([0, 0], n * 2);
        }
        anchor = [box.left + grab[0] * box.width, box.top + grab[1] * box.height];
        tick = 0;
      }
      goal = [x, y];
      mode = "held";
      if (!raf) raf = requestAnimationFrame(frame);
    },
    move(x, y) { goal = [x, y]; },
    drop() {
      // keep the whole cloth on screen
      const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
      const hang = Math.min(420, innerHeight * HANG);
      goal = [
        clamp(goal[0], WIDTH + 8, innerWidth - WIDTH - 8),
        clamp(goal[1], 12, innerHeight - hang - 24),
      ];
      mode = "dropped";
    },
    restore() { if (mode !== "idle") mode = "restore"; },
    reset() {
      cancelAnimationFrame(raf);
      raf = 0; mode = "idle"; wrap = 0;
      canvas.style.visibility = "hidden";
      hero.style.opacity = "1";
    },
  };
  return api;
}

export default function ClothHero({ backdrop = "radial-gradient(circle at 50% 40%, #3a1418, #120607 75%)", ...props }) {
  const canvasRef = React.useRef(null);
  const heroRef = React.useRef(null);
  const cloth = React.useRef(null);
  const press = React.useRef(null);

  React.useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    cloth.current = createCloth(canvasRef.current, heroRef.current);
    const key = (e) => e.key === "Escape" && cloth.current?.restore();
    addEventListener("keydown", key);
    return () => { removeEventListener("keydown", key); cloth.current?.reset(); };
  }, []);

  const down = (e) => {
    const stage = heroRef.current.querySelector(".wpl-stage");
    if (e.button || !stage || stage.style.display === "none") return;
    if (cloth.current?.mode === "idle" && e.target.closest("button")) return;
    press.current = { x: e.clientX, y: e.clientY, id: e.pointerId, dragging: false };
  };
  const move = (e) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId || !cloth.current) return;
    if (!p.dragging) {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 10) return; // taps still reach the hero
      p.dragging = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      cloth.current.start(p.x, p.y);
    }
    cloth.current.move(e.clientX, e.clientY);
  };
  const up = (e) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    press.current = null;
    if (p.dragging) cloth.current.drop();
    else if (cloth.current?.mode === "dropped") cloth.current.restore();
  };

  return (
    <div
      style={{ position: "relative", background: backdrop, touchAction: "none", cursor: "grab" }}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
    >
      <div ref={heroRef}><WavingPortfolioLanding {...props} /></div>
      <canvas
        ref={canvasRef} aria-hidden="true"
        style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", zIndex: 50, pointerEvents: "none", visibility: "hidden" }}
      />
    </div>
  );
}