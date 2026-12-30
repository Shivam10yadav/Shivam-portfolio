// Waving Portfolio Landing (JSX version) — a red-on-paper poster landing page.
// Everything is drawn in this file — no fonts, images or packages load.
//
// MOBILE: on portrait screens (width/height < 0.9) the poster re-flows into a
// tall 4-row grid (P/F + giant O on top, RT/LIO below) with the character
// standing at the bottom-right, so the letters render ~2.5x larger than
// squeezing the wide desktop layout. The desktop layout is untouched.
import * as React from "react";



const useIsoLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

// #region sound
// All sounds are synthesised with the Web Audio API — no audio files to load.
// Browsers keep audio locked until the visitor taps / clicks / presses a key,
// so the first intro on a cold page load may be silent; any replay is audible.
const sfx = (() => {
  let ctx = null;
  let master = null;
  let noise = null;
  const api = { state: { enabled: true, unlocked: false }, onChange: null };

  const ensure = () => {
    if (typeof window === "undefined") return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.6;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp);
      comp.connect(ctx.destination);
      const len = Math.floor(ctx.sampleRate * 0.3);
      noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return ctx;
  };

  const live = () => api.state.enabled && ctx && ctx.state === "running";

  api.unlock = () => {
    const c = ensure();
    if (!c) return Promise.resolve(false);
    const done = () => {
      api.state.unlocked = c.state === "running";
      if (api.onChange) api.onChange();
      return api.state.unlocked;
    };
    if (c.state === "running") return Promise.resolve(done());
    return c.resume().then(done, () => false);
  };
  api.setEnabled = (v) => {
    api.state.enabled = v;
  };

  // a small mechanical click: band-passed noise + a tiny wooden "tock"
  api.click = (freq = 3200, vol = 0.5, len = 0.03) => {
    if (!live()) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.playbackRate.value = 0.9 + Math.random() * 0.2;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = freq * (0.92 + Math.random() * 0.16);
    bp.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(t, Math.random() * 0.2, len + 0.01);

    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.setValueAtTime(freq / 9, t);
    o.frequency.exponentialRampToValueAtTime(freq / 20, t + 0.04);
    const og = ctx.createGain();
    og.gain.setValueAtTime(vol * 0.5, t);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(og);
    og.connect(master);
    o.start(t);
    o.stop(t + 0.06);
  };

  // low thump (the poster landing)
  api.thud = (vol = 0.7) => {
    if (!live()) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(130, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.28);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + 0.35);
  };

  // soft rising pop (the speech bubble)
  api.blip = (freq = 520, vol = 0.22) => {
    if (!live()) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * 1.7, t + 0.09);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + 0.16);
  };

  // short airy sweep (the character sliding up)
  api.whoosh = () => {
    if (!live()) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 0.8;
    bp.frequency.setValueAtTime(300, t);
    bp.frequency.exponentialRampToValueAtTime(2400, t + 0.5);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.14, t + 0.22);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(t);
    src.stop(t + 0.65);
  };

  // quick rustle (a row of letters sliding in)
  api.swish = (vol = 0.12) => {
    if (!live()) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 1.1;
    bp.frequency.setValueAtTime(700, t);
    bp.frequency.exponentialRampToValueAtTime(3200, t + 0.16);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(t, Math.random() * 0.1, 0.22);
  };

  return api;
})();

// A reel/clock ratchet: `steps` clicks across `dur` ms. Gaps are widest at the
// start and end and tightest in the middle, matching a reel that speeds up and
// slows down. `add(ms, fn)` schedules a callback.
function ratchet(add, start, dur, steps, freq, vol) {
  for (let k = 0; k < steps; k++) {
    const x = (k + 0.5) / steps;
    const t = start + dur * (0.5 + Math.asin(2 * x - 1) / Math.PI);
    add(t, () => sfx.click(freq + k * 40, vol));
  }
}
// #endregion sound

// #region glyphs
const WIDE = { A: 1.04, M: 1.3, N: 1.04, Q: 1.02, V: 1.04, W: 1.44, X: 1.02 };

function glyphWidth(ch, w, s) {
  if (ch === "I") return s;
  if (ch === " ") return w * 0.5;
  return w * (WIDE[ch] ?? 1);
}

function glyphPath(ch, w, h, s) {
  const i = s / 2;
  const x0 = i;
  const x1 = w - i;
  const y0 = i;
  const y1 = h - i;
  const xm = w / 2;
  const ym = h / 2;
  const bw = x1 - x0;
  const bh = y1 - y0;
  const r = bw / 2;
  const c = Math.min(bw * 0.62, bh / 4);
  const q = (...parts) =>
    parts
      .map((p) => (typeof p === "number" ? String(Math.round(p * 10) / 10) : p))
      .join(" ");
  const arc = (rad, sweep, x, y) => q("A", rad, rad, 0, 0, sweep, x, y);
  const stadium =
    q("M", x0, y0 + r) +
    arc(r, 1, x1, y0 + r) +
    q("L", x1, y1 - r) +
    arc(r, 1, x0, y1 - r) +
    "Z";
  const open =
    q("M", x1, y0 + r) +
    arc(r, 0, x0, y0 + r) +
    q("L", x0, y1 - r) +
    arc(r, 0, x1, y1 - r);
  const bowl = (yb) => {
    const k = Math.min(c, (yb - y0) / 2);
    return (
      q("M", x0, y1, "L", x0, y0, "L", x1 - k, y0) +
      arc(k, 1, x1, y0 + k) +
      q("L", x1, yb - k) +
      arc(k, 1, x1 - k, yb) +
      q("L", x0, yb)
    );
  };
  switch (ch) {
    case "A": {
      const ay = y0 + bh * 0.64;
      const t = (y1 - ay) / bh;
      return q("M", x0, y1, "L", xm, y0, "L", x1, y1, "M", x0 + (xm - x0) * t, ay, "L", x1 - (x1 - xm) * t, ay);
    }
    case "B": {
      const yb = y0 + bh * 0.47;
      const xt = x1 - s * 0.4;
      const ct = Math.min(c, (yb - y0) / 2, xt - x0);
      const cb = Math.min(c, (y1 - yb) / 2, bw);
      return (
        q("M", x0, yb, "L", xt - ct, yb) + arc(ct, 0, xt, yb - ct) + q("L", xt, y0 + ct) + arc(ct, 0, xt - ct, y0) +
        q("L", x0, y0, "L", x0, y1, "L", x1 - cb, y1) + arc(cb, 0, x1, y1 - cb) + q("L", x1, yb + cb) + arc(cb, 0, x1 - cb, yb) +
        q("L", x0, yb)
      );
    }
    case "C":
      return open;
    case "D": {
      const k = Math.min(bw * 0.75, bh / 2);
      return q("M", x0, y0, "L", x1 - k, y0) + arc(k, 1, x1, y0 + k) + q("L", x1, y1 - k) + arc(k, 1, x1 - k, y1) + q("L", x0, y1) + "Z";
    }
    case "E":
      return q("M", x1, y0, "L", x0, y0, "L", x0, y1, "L", x1, y1, "M", x0, ym, "L", x1 - bw * 0.12, ym);
    case "F":
      return q("M", x1, y0, "L", x0, y0, "L", x0, y1, "M", x0, ym - bh * 0.02, "L", x1 - bw * 0.12, ym - bh * 0.02);
    case "G":
      return open + q("L", x1, ym + bh * 0.04, "L", xm, ym + bh * 0.04);
    case "H":
      return q("M", x0, y0, "L", x0, y1, "M", x1, y0, "L", x1, y1, "M", x0, ym, "L", x1, ym);
    case "I":
      return q("M", xm, y0, "L", xm, y1);
    case "J":
      return q("M", x1, y0, "L", x1, y1 - r) + arc(r, 1, x0, y1 - r) + q("L", x0, y1 - r - bh * 0.06);
    case "K":
      return q("M", x0, y0, "L", x0, y1, "M", x1, y0, "L", x0, y0 + bh * 0.62, "M", x0 + bw * 0.28, y0 + bh * 0.47, "L", x1, y1);
    case "L":
      return q("M", x0, y0, "L", x0, y1, "L", x1, y1);
    case "M":
      return q("M", x0, y1, "L", x0, y0, "L", xm, y0 + bh * 0.55, "L", x1, y0, "L", x1, y1);
    case "N":
      return q("M", x0, y1, "L", x0, y0, "L", x1, y1, "L", x1, y0);
    case "O":
      return stadium;
    case "P":
      return bowl(y0 + bh * 0.52);
    case "Q":
      return stadium + q("M", xm + bw * 0.1, y1 - bh * 0.16, "L", x1 + s * 0.2, y1 + s * 0.3);
    case "R":
      return bowl(y0 + bh * 0.5) + q("M", x0 + bw * 0.42, y0 + bh * 0.5, "L", x1, y1);
    case "S":
      return q("M", x1, y0 + r) + arc(r, 0, x0, y0 + r) + q("C", x0, ym - bh * 0.02, x1, ym + bh * 0.02, x1, y1 - r) + arc(r, 1, x0, y1 - r);
    case "T":
      return q("M", x0, y0, "L", x1, y0, "M", xm, y0, "L", xm, y1);
    case "U":
      return q("M", x0, y0, "L", x0, y1 - r) + arc(r, 0, x1, y1 - r) + q("L", x1, y0);
    case "V":
      return q("M", x0, y0, "L", xm, y1, "L", x1, y0);
    case "W": {
      const k = bw * 0.24;
      return q("M", x0, y0, "L", x0 + k, y1, "L", xm, y0 + bh * 0.3, "L", x1 - k, y1, "L", x1, y0);
    }
    case "X":
      return q("M", x0, y0, "L", x1, y1, "M", x1, y0, "L", x0, y1);
    case "Y":
      return q("M", x0, y0, "L", xm, ym - bh * 0.04, "L", x1, y0, "M", xm, ym - bh * 0.04, "L", xm, y1);
    case "Z":
      return q("M", x0, y0, "L", x1, y0, "L", x0, y1, "L", x1, y1);
    default:
      return "";
  }
}
// #endregion glyphs

// #region layout
const LH = 230;
const LW = 115;
const LS = 22;
const LGAP = 30;
const ROWGAP = 20;
const GW = 220;
const GS = 42;
const MARGIN = 100;
const CHAR_GAP = 520;
const TOP = 100;

// Portrait / mobile layout constants
const M_MARGIN = 30;
const M_CHAR_SCALE = 0.7;
const M_WIDTH = 600;
const M_HEADER = 70; // extra room for the bigger name on mobile

const cleanRow = (s) => s.toUpperCase().replace(/[^A-Z ]/g, "").trim();

function rowWidth(str) {
  let t = 0;
  [...str].forEach((ch, i) => {
    t += glyphWidth(ch, LW, LS) + (i ? LGAP : 0);
  });
  return t;
}

// Portrait / mobile: each name is its own full row (the giant letter is repeated
// inside every word, e.g. SHIV+A+M / YAD+A+V), so nothing has to be read "through"
// a shared letter. Letters are scaled to fit the width, then the character
// stands underneath.
function layoutCompact(l, g, r) {
  const margin = M_MARGIN;
  const width = M_WIDTH;
  const avail = width - margin * 2;
  const words = [0, 1].map((i) => cleanRow(l[i] + g + r[i]));
  const widest = Math.max(1, ...words.map(rowWidth));
  const sc = Math.min(1, avail / widest);
  const lw = LW * sc;
  const ls = LS * sc;
  const lgap = LGAP * sc;
  const lh = LH * sc * 1.2;
  const rgap = ROWGAP * sc;
  const top = TOP + M_HEADER;
  const cells = [];
  words.forEach((word, row) => {
    let x = margin;
    for (const ch of word) {
      const w = glyphWidth(ch, lw, ls);
      if (ch !== " ") cells.push({ ch, x, y: top + row * (lh + rgap), w, h: lh, s: ls, row, giant: false });
      x += w + lgap;
    }
  });
  const wordsBottom = top + lh * 2 + rgap;
  const k = M_CHAR_SCALE;
  const bottom = wordsBottom + 110 + 560 * k;
  return {
    cells,
    width,
    height: bottom + 130,
    margin,
    charScale: k,
    charLeft: width - margin - 435 * k,
    charTop: bottom + 25 - 600 * k,
    bottom,
  };
}

function layoutPoster(left, giant, right, compact = false) {
  const margin = compact ? M_MARGIN : MARGIN;
  const top = compact ? TOP + M_HEADER : TOP;
  const charScale = compact ? M_CHAR_SCALE : 1;
  const l = [cleanRow(left[0] ?? ""), cleanRow(left[1] ?? "")];
  const r = [cleanRow(right[0] ?? ""), cleanRow(right[1] ?? "")];
  const g = cleanRow(giant).replace(/ /g, "").slice(0, 1) || "O";
  if (compact) return layoutCompact(l, g, r);
  const lw = Math.max(rowWidth(l[0]), rowWidth(l[1]));
  const rw = Math.max(rowWidth(r[0]), rowWidth(r[1]));
  const cells = [];
  const place = (str, x0, row) => {
    let x = x0;
    for (const ch of str) {
      const w = glyphWidth(ch, LW, LS);
      if (ch !== " ")
        cells.push({ ch, x, y: top + row * (LH + ROWGAP), w, h: LH, s: LS, row, giant: false });
      x += w + LGAP;
    }
  };
  l.forEach((row, i) => place(row, margin + lw - rowWidth(row), i));
  const gx = margin + lw + (lw ? LGAP : 0);
  const gw = g === "I" ? GS : GW * (WIDE[g] ?? 1);
  const gapStart = gx + gw;
  const bottom = top + LH * 2 + ROWGAP;

  const rx = gapStart + CHAR_GAP;
  r.forEach((row, i) => place(row, rx, i));
  cells.push({ ch: g, x: gx, y: top, w: gw, h: LH * 2 + ROWGAP, s: GS, row: 0, giant: true });
  const width = rx + rw + margin;
  const charX = gapStart + CHAR_GAP * 0.36;
  return {
    cells,
    width,
    height: 700,
    margin,
    charScale,
    charLeft: charX - 205 * charScale,
    charTop: bottom + 25 - 600 * charScale,
    bottom,
  };
}
// #endregion layout

// #region liquid
// Liquid cursor: ripples are added into a half-resolution "height" texture, and a
// second pass bends a live copy of the poster with it. The copy is repainted each
// frame from the SVG itself, so rolling letters and the waving hand stay live.
// The canvas is only visible while ripples are alive; at rest you see the real SVG.
const RIPPLE_VS = `#version 300 es
layout(location=0) in vec2 aQuad;
layout(location=1) in vec4 aRipple; // x, y, radius, strength
layout(location=2) in float aAngle;
uniform vec2 uRes;
out vec2 vLocal; out float vStrength; out float vAngle;
void main(){
  vec2 local = aQuad * 1.15;
  vec2 px = aRipple.xy + local * aRipple.z;
  gl_Position = vec4(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0, 0.0, 1.0);
  vLocal = local; vStrength = aRipple.w; vAngle = aAngle;
}`;
const RIPPLE_FS = `#version 300 es
precision highp float;
in vec2 vLocal; in float vStrength; in float vAngle;
out vec4 outColor;
void main(){
  float a = atan(vLocal.y, vLocal.x) + vAngle;
  float rd = length(vLocal) * (1.0 + 0.07 * sin(3.0 * a) + 0.05 * sin(5.0 * a + 1.7));
  float v = (1.0 - smoothstep(0.5, 1.0, rd)) * mix(0.45, 1.0, smoothstep(0.0, 0.55, rd)) * vStrength;
  outColor = vec4(v, 0.0, 0.0, 1.0);
}`;
const SCENE_VS = `#version 300 es
layout(location=0) in vec2 aQuad;
out vec2 vUv;
void main(){ vUv = aQuad * 0.5 + 0.5; gl_Position = vec4(aQuad, 0.0, 1.0); }`;
const SCENE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uField; uniform sampler2D uScene;
uniform vec2 uRes; uniform float uScale;
out vec4 outColor;
void main(){
  float v = texture(uField, vUv).r;
  float ang = 6.28318530718 * v;
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uRes + vec2(sin(ang), cos(ang)) * v * 150.0 * uScale;
  outColor = texture(uScene, p / uRes);
}`;

// Paints one SVG node (and its children) onto a 2D canvas as it looks right now.
export function paintSvg(ctx, el, alpha, box, dpr) {  const tag = el.tagName;
  if (tag === "defs" || tag === "clipPath" || tag === "style" || tag === "title") return;
  const cs = getComputedStyle(el);
  if (cs.display === "none" || cs.visibility === "hidden") return;
  const a = alpha * parseFloat(cs.opacity);
  if (a < 0.01) return;
  const use = (node) => {
    const m = node.getScreenCTM();
    if (!m) return false;
    ctx.setTransform(m.a * dpr, m.b * dpr, m.c * dpr, m.d * dpr, (m.e - box.left) * dpr, (m.f - box.top) * dpr);
    return true;
  };
  const n = (name) => parseFloat(el.getAttribute(name)) || 0;

  if (tag === "g" || tag === "svg") {
    ctx.save();
    const ref = /url\(#(.+?)\)/.exec(el.getAttribute("clip-path") || "");
    if (ref && use(el)) {
      const d = document.getElementById(ref[1])?.querySelector("path")?.getAttribute("d");
      if (d) ctx.clip(new Path2D(d));
    }
    if (tag === "svg" && el.ownerSVGElement && cs.overflow !== "visible" && use(el.parentNode)) {
      ctx.beginPath();
      ctx.rect(n("x"), n("y"), n("width"), n("height"));
      ctx.clip();
    }
    for (const child of el.children) paintSvg(ctx, child, a, box, dpr);
    ctx.restore();
    return;
  }

  if (!use(el)) return;
  ctx.globalAlpha = a;
  let path = null;
  if (tag === "path") path = new Path2D(el.getAttribute("d") || "");
  else if (tag === "circle" || tag === "ellipse") {
    path = new Path2D();
    const circle = tag === "circle";
    path.ellipse(n("cx"), n("cy"), n(circle ? "r" : "rx"), n(circle ? "r" : "ry"), 0, 0, Math.PI * 2);
  } else if (tag === "rect") {
    path = new Path2D();
    if (path.roundRect) path.roundRect(n("x"), n("y"), n("width"), n("height"), n("rx"));
    else path.rect(n("x"), n("y"), n("width"), n("height"));
  } else if (tag !== "text") return;

  const filled = cs.fill !== "none";
  const stroked = cs.stroke !== "none";
  if (filled) ctx.fillStyle = cs.fill;
  if (stroked) {
    ctx.strokeStyle = cs.stroke;
    ctx.lineWidth = parseFloat(cs.strokeWidth) || 1;
    ctx.lineCap = cs.strokeLinecap;
    ctx.lineJoin = cs.strokeLinejoin;
    ctx.miterLimit = parseFloat(cs.strokeMiterlimit) || 4;
    const dash = el.hasAttribute("pathLength") ? "none" : cs.strokeDasharray;
    ctx.setLineDash(dash === "none" ? [] : dash.split(/[ ,]+/).map(parseFloat));
  }
  if (path) {
    if (filled) ctx.fill(path);
    if (stroked) ctx.stroke(path);
  } else {
    ctx.font = cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
    if ("letterSpacing" in ctx) ctx.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
    ctx.textAlign = { middle: "center", end: "right" }[cs.textAnchor] || "left";
    if (filled) ctx.fillText(el.textContent, n("x"), n("y"));
  }
}

const MAX_RIPPLES = 160;
const RIPPLE_LIFE = 2.6;

function createLiquid(root, canvas, getSvg) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false });
  if (!gl) return null;
  gl.getExtension("EXT_color_buffer_float");
  gl.getExtension("EXT_color_buffer_half_float");

  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(p, sh);
      gl.deleteShader(sh);
    }
    gl.linkProgram(p);
    return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
  };
  const rippleProg = program(RIPPLE_VS, RIPPLE_FS);
  const sceneProg = program(SCENE_VS, SCENE_FS);
  if (!rippleProg || !sceneProg) return null;

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const data = new Float32Array(MAX_RIPPLES * 5);
  const inst = gl.createBuffer();
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, inst);
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  for (const [loc, size, offset] of [[1, 4, 0], [2, 1, 16]]) {
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 20, offset);
    gl.vertexAttribDivisor(loc, 1);
  }

  const texture = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const sceneTex = texture();
  const fieldTex = texture();
  const fbo = gl.createFramebuffer();
  const copy = document.createElement("canvas");
  const ctx = copy.getContext("2d");
  let fieldW = 0;
  let fieldH = 0;

  const sizeField = (w, h) => {
    if (w === fieldW && h === fieldH) return;
    fieldW = w;
    fieldH = h;
    gl.bindTexture(gl.TEXTURE_2D, fieldTex);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    for (const [inner, type] of [[gl.RGBA16F, gl.HALF_FLOAT], [gl.RGBA8, gl.UNSIGNED_BYTE]]) {
      gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, gl.RGBA, type, null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fieldTex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) break;
    }
  };

  let ripples = [];
  let raf = 0;
  let angle = 0;
  let sweepStart = 0;
  let last = { x: -1e9, y: -1e9, t: 0 };

  const add = (x, y, now) => {
    if (ripples.length >= MAX_RIPPLES) ripples.shift();
    ripples.push({ x, y, birth: now, angle: (angle += 2.4) });
  };

  const frame = (now) => {
    raf = 0;
    const svg = getSvg();
    const box = root.getBoundingClientRect();
    if (!svg || !box.width || !box.height) return;

    if (sweepStart) {
      const p = Math.min(1, (now - sweepStart) / 1300);
      add(box.width * (0.04 + 0.92 * p), box.height * (0.45 + 0.12 * Math.sin(6.8 * p)), now);
      if (p >= 1) sweepStart = 0;
    }
    ripples = ripples.filter((r) => (now - r.birth) / 1000 < RIPPLE_LIFE);
    if (!ripples.length) {
      canvas.style.visibility = "hidden";
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2, 3000 / box.width);
    const w = Math.round(box.width * dpr);
    const h = Math.round(box.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = copy.width = w;
      canvas.height = copy.height = h;
    }
    if (copy.width !== w || copy.height !== h) {
      copy.width = w;
      copy.height = h;
    }
    const scale = Math.max(0.45, Math.min(1.4, Math.min(box.width, box.height) / 850));

    ripples.forEach((r, i) => {
      const t = (now - r.birth) / 1000;
      const u = Math.max(0, Math.min(1, (t - 2) / 0.6));
      data.set(
        [r.x, r.y, (600 - 410 * Math.exp(-t / 0.9)) * scale * 0.5, 0.5 * Math.exp(-t / 0.33) * (1 - u * u * (3 - 2 * u)), r.angle + 0.5 * t],
        i * 5
      );
    });

    // copy of the poster as it looks this frame
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = getComputedStyle(root).backgroundColor;
    ctx.fillRect(0, 0, w, h);
    paintSvg(ctx, svg, 1, box, dpr);

    // pass 1: ripple field
    sizeField(Math.max(1, Math.round(box.width / 2)), Math.max(1, Math.round(box.height / 2)));
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, fieldW, fieldH);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(rippleProg);
    gl.uniform2f(gl.getUniformLocation(rippleProg, "uRes"), box.width, box.height);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, ripples.length * 5));
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, ripples.length);
    gl.disable(gl.BLEND);

    // pass 2: bend the poster
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(sceneProg);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, sceneTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, copy);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, fieldTex);
    gl.uniform1i(gl.getUniformLocation(sceneProg, "uField"), 0);
    gl.uniform1i(gl.getUniformLocation(sceneProg, "uScene"), 1);
    gl.uniform2f(gl.getUniformLocation(sceneProg, "uRes"), box.width, box.height);
    gl.uniform1f(gl.getUniformLocation(sceneProg, "uScale"), scale);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    canvas.style.visibility = "visible";
    raf = requestAnimationFrame(frame);
  };

  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const clear = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    sweepStart = 0;
    ripples = [];
    canvas.style.visibility = "hidden";
  };

  return {
    move(clientX, clientY) {
      const now = performance.now();
      const box = root.getBoundingClientRect();
      const x = clientX - box.left;
      const y = clientY - box.top;
      if (now - last.t < 15 || Math.hypot(x - last.x, y - last.y) <= 1) return;
      last = { x, y, t: now };
      add(x, y, now);
      schedule();
    },
    sweep() {
      sweepStart = performance.now();
      schedule();
    },
    clear,
  };
}
// #endregion liquid

const AZ = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const labelWidth = (s, size) => s.length * size * 0.72;

// Intro timeline, ms.
const SCRAMBLE_AT = 2650;
const WAVE_AT = 4950;
const READY_AT = 7000;
const WAVE_MS = 1500;

function useScramble(text, startAt, token, active) {
  const [out, setOut] = React.useState(active ? "" : text);
  useIsoLayoutEffect(() => {
    if (!active) {
      setOut(text);
      return;
    }
    setOut("");
    let raf = 0;
    let last = 0;
    const t0 = performance.now();
    const tick = (now) => {
      const t = now - t0 - startAt;
      if (t >= (text.length - 1) * 30 + 320) {
        setOut(text);
        return;
      }
      if (t >= 0 && now - last > 45) {
        last = now;
        let s = "";
        for (let i = 0; i < text.length && t >= i * 30; i++) {
          const ch = text[i];
          s += ch === " " || t > i * 30 + 320 ? ch : AZ[(Math.random() * 26) | 0];
        }
        setOut(s);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, startAt, token, active]);
  return out;
}

/**
 * Props:
 *  name, year, roles [left, right], lettersLeft [top, bottom], giantLetter,
 *  lettersRight [top, bottom], title, signature, greeting,
 *  accent, paper, ink, intro, sound (default true), enterText (start-screen wording), height, className
 */
export default function WavingPortfolioLanding({
  name = "Kedhareswer",
  year = "2026",
  roles = ["Graphic Designer", "Illustrator"],
  lettersLeft = ["P", "F"],
  giantLetter = "O",
  lettersRight = ["RT", "LIO"],
  title = "Portfolio",
  signature,
  greeting = "Hi there!",
  accent = "#e5262c",
  paper = "#f6f4f0",
  ink = "#141414",
  intro = true,
  sound = true,
  enterText = "Tap to say Hi",
  height = "100svh",
  className = "",
}) {
  const uid = React.useId().replace(/:/g, "");
  const rootRef = React.useRef(null);
  const headRef = React.useRef(null);
  const frame = React.useRef(0);
  const timers = React.useRef([]);
  const lastRoll = React.useRef([]);
  const burstId = React.useRef(0);
  const wavingRef = React.useRef(false);
  const svgRef = React.useRef(null);
  const parLettersRef = React.useRef(null);
  const parLinesRef = React.useRef(null);
  const parCharRef = React.useRef(null);
  const readyRef = React.useRef(false);
  const reducedRef = React.useRef(false);
  const rerollRef = React.useRef(null);
  const liquidCanvasRef = React.useRef(null);
  const liquidRef = React.useRef(null);

  const [run, setRun] = React.useState(0);
  const [reduced, setReduced] = React.useState(false);
  const [ready, setReady] = React.useState(!intro);
  const [waving, setWaving] = React.useState(false);
  const [rolls, setRolls] = React.useState([]);
  const [dice, setDice] = React.useState([2, 1]);
  const [diceSpin, setDiceSpin] = React.useState([0, 0]);
  const [bursts, setBursts] = React.useState([]);
  const [compact, setCompact] = React.useState(false);
  // The intro (and its sound) starts once `entered`. If the browser allows audio
  // straight away it starts at once; otherwise a one-tap start screen is shown.
  const [entered, setEntered] = React.useState(!(intro && sound));
  const [gate, setGate] = React.useState(false);

  const later = (fn, ms) => {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
    return id;
  };

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      timers.current.forEach(clearTimeout);
      cancelAnimationFrame(frame.current);
    };
  }, []);

  // Sound is on from the first frame. Ask the browser for audio straight away:
  // if it allows autoplay (or the visitor already interacted with the site) the
  // intro starts immediately with sound. If not, show the one-tap start screen —
  // the tap is what makes the browser allow audio, so the intro then plays with
  // sound from its very first letter.
  React.useEffect(() => {
    sfx.setEnabled(sound);
    if (!sound) return;
    let off = false;
    sfx.unlock().then((ok) => {
      if (!off && ok) setEntered(true);
    });
    const show = window.setTimeout(() => setGate(true), 250);
    const unlock = () => sfx.unlock();
    const evs = ["pointerdown", "keydown", "touchend"];
    evs.forEach((e) => window.addEventListener(e, unlock, { passive: true }));
    return () => {
      off = true;
      clearTimeout(show);
      evs.forEach((e) => window.removeEventListener(e, unlock));
    };
  }, [sound]);

  const enter = () => {
    sfx.unlock().then(() => setEntered(true));
  };

  // Measure before first paint so mobile never flashes the desktop layout.
  useIsoLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const b = el.getBoundingClientRect();
    if (b.width && b.height) setCompact(b.width / b.height < 0.9);
  }, []);

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height: h } = e.contentRect;
      if (width && h) setCompact(width / h < 0.9);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const wave = React.useCallback(() => {
    if (wavingRef.current) return;
    wavingRef.current = true;
    setWaving(true);
    sfx.blip();
    later(() => {
      wavingRef.current = false;
      setWaving(false);
    }, WAVE_MS);
  }, []);

  const playing = intro && !reduced;
  React.useEffect(() => {
    if (!playing) {
      setReady(true);
      setEntered(true);
      return;
    }
    setReady(false);
    if (!entered) return;
    const a = later(wave, WAVE_AT);
    const b = later(() => setReady(true), READY_AT);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [run, playing, wave, entered]);

  const L = React.useMemo(
    () => layoutPoster(lettersLeft, giantLetter, lettersRight, compact),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lettersLeft.join("|"), giantLetter, lettersRight.join("|"), compact]
  );
  const letters = L.cells.map((c) => c.ch).join("") || "ABC";

  // Liquid cursor
  React.useEffect(() => {
    if (reduced) return;
    const liquid = createLiquid(rootRef.current, liquidCanvasRef.current, () => svgRef.current);
    liquidRef.current = liquid;
    const root = rootRef.current;
    const onTouch = (e) => {
      if (!readyRef.current) return;
      for (const t of e.changedTouches) liquid?.move(t.clientX, t.clientY);
    };
    root.addEventListener("touchstart", onTouch, { passive: true });
    root.addEventListener("touchmove", onTouch, { passive: true });
    return () => {
      root.removeEventListener("touchstart", onTouch);
      root.removeEventListener("touchmove", onTouch);
      liquid?.clear();
      liquidRef.current = null;
    };
  }, [reduced]);
  // one automatic ripple across the poster when the intro finishes
  React.useEffect(() => {
    if (!ready || !entered) return;
    const id = window.setTimeout(() => liquidRef.current?.sweep(), 300);
    return () => {
      clearTimeout(id);
      liquidRef.current?.clear();
    };
  }, [ready, entered, run]);

  const nameU = name.toUpperCase();
  const yearU = year.toUpperCase();
  const roleL = (roles[0] ?? "").toUpperCase();
  const roleR = (roles[1] ?? "").toUpperCase();
  const nameT = useScramble(nameU, SCRAMBLE_AT, run, playing && entered);
  const yearT = useScramble(yearU, SCRAMBLE_AT + 250, run, playing && entered);
  const roleLT = useScramble(roleL, SCRAMBLE_AT + 150, run, playing && entered);
  const roleRT = useScramble(roleR, SCRAMBLE_AT + 400, run, playing && entered);

  // Intro soundtrack, timed to the CSS animations: a reel ratchet per letter,
  // a landing click as each one settles, the poster thump, one tick per
  // resolved character of the scrambling labels, and the character's whoosh.
  const introRef = React.useRef({});
  introRef.current = {
    cells: L.cells,
    width: L.width,
    texts: [
      [nameU, SCRAMBLE_AT],
      [yearU, SCRAMBLE_AT + 250],
      [roleL, SCRAMBLE_AT + 150],
      [roleR, SCRAMBLE_AT + 400],
    ],
  };
  React.useEffect(() => {
    if (!playing || !entered) return;
    const ids = [];
    const add = (ms, fn) => ids.push(window.setTimeout(fn, ms));
    const { cells, width, texts } = introRef.current;

    // Loading screen (the storm of scrolling letters, 0 - 2s):
    //  rows rustle in, letters flicker faster and faster, then the rows
    //  shut one after another with a clack and a low thump.
    for (let r = 0; r < 7; r++) add(r * 40, () => sfx.swish(0.11));
    const flips = 46;
    for (let k = 0; k < flips; k++) {
      const x = k / flips;
      const t = 120 + 1150 * (1 - Math.pow(1 - x, 1.7));
      add(t, () => sfx.click(3400 + Math.random() * 3200, 0.1 + x * 0.08, 0.012));
    }
    for (let r = 0; r < 7; r++) {
      add(1380 + r * 60, () => sfx.click(900 + Math.random() * 300, 0.34, 0.05));
    }
    add(1850, () => sfx.thud(0.4));
    cells.forEach((c, i) => {
      const delay = (c.giant ? 1.75 : 1 + (c.x / width) * 0.55 + c.row * 0.1) * 1000;
      const dur = (c.giant ? 0.85 : 1) * 1000;
      ratchet(add, delay, dur * 0.8, c.giant ? 12 : 8, 2600 + hash(i * 7) * 1600, 0.2);
      add(delay + dur * 0.84, () => sfx.click(1500, 0.42, 0.05));
    });
    add(2500, () => sfx.thud());
    texts.forEach(([txt, at]) => {
      for (let k = 0; k < txt.length; k++) {
        if (txt[k] !== " ") add(at + k * 30 + 320, () => sfx.click(5200, 0.16, 0.014));
      }
    });
    add(3400, () => sfx.whoosh());
    return () => ids.forEach(clearTimeout);
  }, [run, playing, entered]);

  const sig = React.useMemo(() => {
    if (signature) return signature.toUpperCase().split("/").slice(0, 2);
    const first = (name.trim().split(/\s+/)[0] ?? "").toUpperCase().replace(/[^A-Z]/g, "");
    const cut = Math.ceil(first.length / 2);
    return first.length > 3 ? [first.slice(0, cut), first.slice(cut)] : [first];
  }, [signature, name]);

  const storm = React.useMemo(() => {
    const pool = letters + letters + AZ;
    return Array.from({ length: 7 }, (_, row) => {
      let x = 0;
      const half = [];
      for (let k = 0; k < 34; k++) {
        const ch = pool[Math.floor(hash(row * 97 + k * 13) * pool.length)];
        const w = glyphWidth(ch, 62, 12);
        half.push({ ch, x, w });
        x += w + 26;
      }
      return { row, half, span: x };
    });
  }, [letters]);

  const onMove = (e) => {
    if (reduced || e.pointerType === "touch") return;
    if (readyRef.current) liquidRef.current?.move(e.clientX, e.clientY);
    const px = e.clientX;
    const py = e.clientY;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const root = rootRef.current;
      if (!root) return;
      const r = root.getBoundingClientRect();
      const k = (v, d) => Math.max(-1, Math.min(1, v / d));
      const mx = ((px - r.left) / r.width) * 2 - 1;
      const my = ((py - r.top) / r.height) * 2 - 1;
      const h = headRef.current?.getBoundingClientRect();
      // write straight to the few elements that move (instead of changing CSS variables on the
      // root, which makes the browser re-check every node in the poster on every mouse move)
      const mv = (el, x, y) => {
        if (el) el.style.transform = "translate(" + x.toFixed(2) + "px," + y.toFixed(2) + "px)";
      };
      mv(parLettersRef.current, mx * -14, my * -8);
      mv(parLinesRef.current, mx * -5, my * -3);
      mv(parCharRef.current, mx * 9, 0);
      if (!h) return;
      const dx = px - (h.left + h.width / 2);
      const dy = py - (h.top + h.height / 2);
      const c = parCharRef.current;
      if (c) {
        c.style.setProperty("--wpl-ex", (k(dx, 260) * 4.5).toFixed(2));
        c.style.setProperty("--wpl-ey", (k(dy, 260) * 3.5).toFixed(2));
        c.style.setProperty("--wpl-hr", (k(dx, 700) * 7).toFixed(2));
      }
    });
  };

  const onLeave = () => {
    cancelAnimationFrame(frame.current);
    for (const el of [parLettersRef.current, parLinesRef.current, parCharRef.current])
      if (el) el.style.transform = "translate(0px,0px)";
    const c = parCharRef.current;
    if (c) for (const v of ["--wpl-ex", "--wpl-ey", "--wpl-hr"]) c.style.setProperty(v, "0");
  };

  const onDown = (e) => {
    if (reduced) return;
    if (e.target.closest("button,.wpl-char,.wpl-cell")) return;
    sfx.click(4800, 0.3, 0.03);
    const r = rootRef.current?.getBoundingClientRect();
    if (!r) return;
    const bits = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2 + Math.random() * 0.5;
      const d = 50 + Math.random() * 90;
      return {
        ch: letters[(Math.random() * letters.length) | 0],
        dx: Math.cos(a) * d,
        dy: Math.sin(a) * d - 24,
        rot: (Math.random() - 0.5) * 260,
      };
    });
    const id = ++burstId.current;
    setBursts((b) => [...b.slice(-5), { id, x: e.clientX - r.left, y: e.clientY - r.top, bits }]);
    later(() => setBursts((b) => b.filter((q) => q.id !== id)), 1100);
  };

  const reroll = (i) => {
    if (!readyRef.current || reducedRef.current) return;
    const now = performance.now();
    if (now - (lastRoll.current[i] ?? 0) < 750) return;
    lastRoll.current[i] = now;
    ratchet((ms, fn) => later(fn, ms), 0, 600, 6, 2800, 0.28);
    later(() => sfx.click(1500, 0.4, 0.05), 640);
    setRolls((r) => {
      const n = [...r];
      n[i] = (n[i] ?? 0) + 1;
      return n;
    });
  };

  rerollRef.current = reroll;
  readyRef.current = ready;
  reducedRef.current = reduced;

  const rollDie = (k) => {
    ratchet((ms, fn) => later(fn, ms), 0, 420, 6, 2200, 0.34);
    later(() => sfx.thud(0.5), 470);
    setDice((d) => {
      const n = [d[0], d[1]];
      let v = n[k];
      while (v === n[k]) v = 1 + ((Math.random() * 6) | 0);
      n[k] = v;
      return n;
    });
    setDiceSpin((s) => (k === 0 ? [s[0] + 1, s[1]] : [s[0], s[1] + 1]));
  };

  const replay = () => {
    sfx.unlock();
    setRolls([]);
    setBursts([]);
    wavingRef.current = false;
    setWaving(false);
    if (playing) setRun((r) => r + 1);
    else wave();
  };

  const onCharKey = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      wave();
    }
  };

  const stage = !intro ? "off" : ready ? "done" : "on";
  const labelSize = compact ? 40 : 30;
  const nameSize = compact ? Math.min(58, (L.width - 2 * L.margin) / (Math.max(1, nameU.length) * 0.72)) : 30;
  const nameEnd = L.margin + labelWidth(nameU, labelSize) + 26;
  const yearStart = L.width - L.margin - labelWidth(yearU, labelSize) - 26;
  const roleLEnd = L.margin + labelWidth(roleL, labelSize) + 26;
  const roleRStart = L.width - L.margin - labelWidth(roleR, labelSize) - 26;
  const bubbleW = greeting.length * (compact ? 24 : 19) + 48;
  const k = L.charScale;
  const charLeft = L.charLeft;
  const charTop = L.charTop;
  // Speech bubble: beside the head on desktop; kept inside the poster on mobile.
  const bubbleX = compact
    ? Math.max(L.margin, Math.min(charLeft + 372 * k, L.width - 16 - bubbleW))
    : charLeft + 372 * k;
  const bubbleY = compact ? charTop - 55 : 20;

  return (
    <div
      ref={rootRef}
      className={"wpl-root " + className}
      data-intro={stage}
      data-compact={compact ? "1" : "0"}
      style={{ height, "--wpl-accent": accent, "--wpl-paper": paper, "--wpl-ink": ink }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onPointerDown={onDown}
    >
      <style>{WPL_CSS}</style>
      <h1 className="wpl-sr">{title}</h1>
      <p className="wpl-sr">
        {name}, {roles.filter(Boolean).join(" and ")}, {year}
      </p>

      {!entered && gate && (
        <button type="button" className="wpl-gate" onClick={enter} autoFocus aria-label={enterText + ", sound on"}>
          <span className="wpl-gate-ring">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2" />
<path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2" />
<path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8" />
<path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
            </svg>
          </span>
          <span className="wpl-gate-text">{enterText.toUpperCase()}</span>
        </button>
      )}

      <canvas ref={liquidCanvasRef} className="wpl-liquid" aria-hidden="true" />

      <div className="wpl-stage" key={run} style={entered ? undefined : { display: "none" }}>
        <svg ref={svgRef} className="wpl-poster" viewBox={"0 0 " + L.width + " " + L.height} preserveAspectRatio="xMidYMid meet">
          <g ref={parLinesRef} className="wpl-par-lines" aria-hidden="true">
            {compact ? (
              <>
                <text className="wpl-label" x={L.margin} y={92} style={{ fontSize: nameSize }}>{nameT}</text>
                <text className="wpl-label" x={L.width - L.margin} y={146} textAnchor="end">{yearT}</text>
                <Rule a={L.margin + 6} b={yearStart} y={133} mid delay={2.55} color={accent} />
              </>
            ) : (
              <>
                <text className="wpl-label" x={L.margin} y={73}>{nameT}</text>
                <text className="wpl-label" x={L.width - L.margin} y={73} textAnchor="end">{yearT}</text>
                <Rule a={nameEnd} b={yearStart} y={62} mid delay={2.55} color={accent} />
              </>
            )}
            {compact ? (
              <>
                <text className="wpl-label" x={L.margin} y={L.bottom + 68}>{roleLT}</text>
                <text className="wpl-label" x={L.width - L.margin} y={L.bottom + 112} textAnchor="end">{roleRT}</text>
              </>
            ) : (
              <>
                <text className="wpl-label" x={L.margin} y={L.bottom + 83}>{roleLT}</text>
                <text className="wpl-label" x={L.width - L.margin} y={L.bottom + 83} textAnchor="end">{roleRT}</text>
                <Rule a={roleLEnd} b={roleRStart} y={L.bottom + 72} delay={2.75} color={accent} />
              </>
            )}
          </g>

          <g ref={parLettersRef} className="wpl-par-letters" aria-hidden="true">
            {L.cells.map((c, i) => (
              <LetterCell
                key={i}
                c={c}
                i={i}
                roll={rolls[i] ?? 0}
                intro={playing}
                delay={c.giant ? 1.75 : 1 + (c.x / L.width) * 0.55 + c.row * 0.1}
                color={accent}
                onEnter={() => rerollRef.current(i)}
              />
            ))}
          </g>

          <g ref={parCharRef} className="wpl-par-char">
            <svg x={charLeft} y={charTop} width={460 * k} height={600 * k} viewBox="0 0 460 600" overflow="hidden">
              <g
                className={"wpl-char" + (waving ? " is-waving" : "")}
                role="button"
                tabIndex={0}
                aria-label="Wave hello"
                onPointerEnter={(e) => {
                  if (ready && e.pointerType !== "touch") wave();
                }}
                onClick={wave}
                onKeyDown={onCharKey}
              >
                <Character ink={ink} paper={paper} shirtId={"wpl-" + uid + "-shirt"} headRef={headRef} />
              </g>
            </svg>
          </g>

          {waving && (
            <g className="wpl-bubble" aria-hidden="true">
              <path
                d={
                  "M " + bubbleX + " " + bubbleY + " h " + bubbleW + " v 56 h " + -(bubbleW - 34) +
                  " l -30 22 l 6 -22 h -10 Z"
                }
                fill={paper}
                stroke={accent}
                strokeWidth={4}
                strokeLinejoin="round"
              />
              <text className="wpl-label wpl-bubble-text" x={bubbleX + bubbleW / 2} y={bubbleY + 38} textAnchor="middle">
                {greeting.toUpperCase()}
              </text>
            </g>
          )}
        </svg>

        {playing && !ready && (
          <div className="wpl-storm" aria-hidden="true">
            {storm.map(({ row, half, span }) => (
              <div
                key={row}
                className="wpl-srow"
                data-dir={row % 2 ? "r" : "l"}
                style={{ animationDelay: row * 0.04 + "s, " + (1.25 + row * 0.06) + "s" }}
              >
                <svg
                  className="wpl-strip"
                  data-dir={row % 2 ? "r" : "l"}
                  viewBox={"0 -6 " + span * 2 + " 152"}
                  style={{ animationDuration: 4.6 + (row % 3) * 1.5 + "s" }}
                  fill="none"
                  strokeLinecap="square"
                  strokeMiterlimit={4}
                >
                  {[0, span].map((off) =>
                    half.map((g, kk) => {
                      const d = glyphPath(g.ch, g.w, 140, 12);
                      const hollow = row % 3 !== 0;
                      return (
                        <g key={off + "-" + kk} transform={"translate(" + (off + g.x) + " 0)"}>
                          <path d={d} stroke={row % 3 === 2 ? ink : accent} strokeWidth={12} />
                          {hollow && <path d={d} stroke={paper} strokeWidth={5} />}
                        </g>
                      );
                    })
                  )}
                </svg>
              </div>
            ))}
          </div>
        )}

        {[0, 1].map((kk) => (
          <button
            key={kk}
            type="button"
            className={"wpl-corner " + (kk ? "wpl-corner-r" : "wpl-corner-l")}
            aria-label={"Roll the dice, showing " + dice[kk]}
            onClick={() => rollDie(kk)}
          >
            <svg viewBox="0 0 170 170" aria-hidden="true">
              {[108, 124, 140].map((v) => (
                <path key={v} d={"M 0 " + v + " L " + v + " " + v + " L " + v + " 0"} fill="none" stroke={accent} strokeWidth={2} />
              ))}
              <rect x={0} y={0} width={92} height={92} fill={accent} />
              <g key={diceSpin[kk]} className={"wpl-pips" + (diceSpin[kk] ? " is-rolled" : "")}>
                <rect x={10} y={8} width={76} height={76} fill="none" />
                {pips(dice[kk]).map(([px, py], n) => (
                  <circle key={n} cx={48 + px * 20} cy={46 + py * 20} r={7.5} fill={paper} />
                ))}
              </g>
            </svg>
          </button>
        ))}

        <button type="button" className="wpl-sign" aria-label={playing ? "Replay the intro" : "Wave again"} onClick={replay}>
          <Signature lines={sig} color={accent} />
        </button>
      </div>

      {bursts.map((b) => (
        <div key={b.id} className="wpl-burst" style={{ left: b.x, top: b.y }} aria-hidden="true">
          {b.bits.map((bit, n) => (
            <svg
              key={n}
              className="wpl-bit"
              viewBox="-3 -3 26 38"
              style={{ "--dx": bit.dx + "px", "--dy": bit.dy + "px", "--rot": bit.rot + "deg" }}
            >
              <path
                d={glyphPath(bit.ch, glyphWidth(bit.ch, 14, 3.4), 32, 3.4)}
                fill="none"
                stroke={n % 3 ? accent : ink}
                strokeWidth={3.4}
                strokeLinecap="square"
              />
            </svg>
          ))}
        </div>
      ))}
    </div>
  );
}

function mixHex(a, b, t) {
  const p = (h) => {
    const x = h.replace("#", "");
    const f = x.length === 3 ? x.replace(/./g, "$&$&") : x;
    return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
  };
  try {
    const A = p(a), B = p(b);
    return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("");
  } catch (e) {
    return a;
  }
}

function pips(n) {
  const m = {
    1: [[0, 0]],
    2: [[-1, -1], [1, 1]],
    3: [[-1, -1], [0, 0], [1, 1]],
    4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
    5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
    6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
  };
  return m[n] ?? m[1];
}

function Rule({ a, b, y, mid, delay, color }) {
  if (b - a < 40) return null;
  const dots = mid ? [a, (a + b) / 2, b] : [a, b];
  return (
    <g>
      <path
        className="wpl-draw"
        pathLength={1}
        d={"M " + a + " " + y + " L " + b + " " + y}
        stroke={color}
        strokeWidth={3}
        style={{ animationDelay: delay + "s" }}
      />
      {dots.map((x, k) => (
        <circle key={k} className="wpl-dot" cx={x} cy={y} r={6.5} fill={color} style={{ animationDelay: delay + k * 0.35 + "s" }} />
      ))}
    </g>
  );
}

const LetterCell = React.memo(function LetterCell({ c, i, roll, intro, delay, color, onEnter }) {
  const pad = c.s;
  const pitch = c.h + c.s * 2 + 24;
  const n = roll > 0 ? 6 : c.giant ? 14 : 10;
  const base = c.giant ? GW : LW;
  const rolling = intro || roll > 0;
  const reel = [];
  if (rolling) {
    for (let k = 1; k < n; k++) {
      const ch = AZ[Math.floor(hash(i * 131 + roll * 977 + k * 53) * 26)];
      reel.push({ ch, w: Math.min(glyphWidth(ch, base, c.s), c.w * 1.25) });
    }
  }
  const style = {
    "--dist": (n - 1) * pitch + "px",
    "--delay": (roll > 0 ? 0 : delay) + "s",
    "--dur": roll > 0 ? "0.7s" : c.giant ? "0.85s" : "1s",
  };
  return (
    <g className={"wpl-cell" + (c.giant ? " wpl-giant" : "")} onPointerEnter={onEnter}>
      <rect x={c.x} y={c.y} width={c.w} height={c.h} fill="transparent" />
      <svg
        x={c.x - pad}
        y={c.y - pad}
        width={c.w + pad * 2}
        height={c.h + pad * 2}
        viewBox={-pad + " " + -pad + " " + (c.w + pad * 2) + " " + (c.h + pad * 2)}
        overflow="hidden"
      >
        <g
          key={roll}
          className={"wpl-reel" + (rolling ? " is-rolling" : "")}
          style={style}
          fill="none"
          stroke={color}
          strokeWidth={c.s}
          strokeLinecap="square"
          strokeMiterlimit={4}
        >
          <path d={glyphPath(c.ch, c.w, c.h, c.s)} />
          {reel.map((g, k) => (
            <path
              key={k}
              transform={"translate(" + (c.w - g.w) / 2 + " " + -(k + 1) * pitch + ")"}
              d={glyphPath(g.ch, g.w, c.h, c.s)}
            />
          ))}
        </g>
      </svg>
    </g>
  );
}, (a, b) => a.c === b.c && a.i === b.i && a.roll === b.roll && a.intro === b.intro && a.delay === b.delay && a.color === b.color);

const Signature = React.memo(function Signature({ lines, color }) {
  const H = 26;
  const S = 3.6;
  const G = 4;
  const rows = lines.map((line) => {
    const chars = [...line.replace(/[^A-Z ]/g, "")];
    let x = 0;
    const items = chars.map((ch) => {
      const w = glyphWidth(ch, 15, S);
      const it = { ch, x, w };
      x += w + G;
      return it;
    });
    return { items, width: Math.max(0, x - G) };
  });
  const widest = Math.max(1, ...rows.map((r) => r.width));
  const k = Math.min(1, 80 / widest);
  const ys = rows.length > 1 ? [30, 66] : [48];
  let n = 0;
  return (
    <svg viewBox="-10 -18 140 140" aria-hidden="true">
      <path
        className="wpl-draw"
        pathLength={1}
        d="M 60 8 C 96 6 116 30 114 62 C 112 96 88 114 58 112 C 26 110 6 88 8 58 C 10 28 30 10 66 12"
        fill="none"
        stroke={color}
        strokeWidth={4}
        strokeLinecap="round"
        style={{ animationDelay: "3s" }}
      />
      {rows.map((row, ri) => (
        <g key={ri} transform={"translate(" + (60 - (row.width * k) / 2) + " " + (ys[ri] - (H * k) / 2) + ") scale(" + k + ")"}>
          {row.items.map((it, ii) => {
            const j = n++;
            const rot = (hash(j * 7 + 3) - 0.5) * 16;
            const dy = (hash(j * 11 + 5) - 0.5) * 5;
            return (
              <path
                key={ii}
                className="wpl-draw"
                pathLength={1}
                transform={"translate(" + it.x + " " + dy + ") rotate(" + rot + " " + it.w / 2 + " " + H / 2 + ")"}
                d={glyphPath(it.ch, it.w, H, S)}
                fill="none"
                stroke={color}
                strokeWidth={S}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ animationDelay: 3.2 + j * 0.07 + "s" }}
              />
            );
          })}
        </g>
      ))}
      {["M 110 2 L 118 -8", "M 118 16 L 130 11", "M 100 -2 L 101 -14"].map((d, i) => (
        <path
          key={d}
          className="wpl-draw wpl-spark"
          pathLength={1}
          d={d}
          stroke={color}
          strokeWidth={4}
          strokeLinecap="round"
          style={{ animationDelay: 3.8 + i * 0.08 + "s" }}
        />
      ))}
    </svg>
  );
}
);

// #region character
const Character = React.memo(function Character({ ink, paper, shirtId, headRef }) {
  const torso =
    "M 120 240 C 134 222 166 213 202 213 C 240 213 272 221 290 238 C 300 285 298 345 292 392 C 288 440 288 478 290 520 L 120 520 C 120 478 118 440 114 392 C 108 345 108 285 120 240 Z";
  const limb = (d, w) => (
    <>
      <path d={d} fill="none" stroke={ink} strokeWidth={w + 8} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={paper} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
  const fingers = ["M 388 170 L 380 116", "M 399 166 L 399 106", "M 410 168 L 418 112", "M 419 178 L 434 136", "M 382 192 L 352 170"];
  const specks = Array.from({ length: 64 }, (_, k) => [
    110 + hash(k * 3.1) * 190,
    215 + hash(k * 5.7 + 1) * 305,
    1 + hash(k * 9.3 + 2) * 1.8,
  ]);
  return (
    <g className="wpl-rise">
      <g className="wpl-tilt">
        <g className="wpl-breathe">
          <path d="M 128 505 L 286 505 L 294 640 L 120 640 Z" fill={ink} />
          <path d="M 206 548 L 208 640" stroke={paper} strokeWidth={3} />

          <path d="M 184 158 L 184 226 L 222 226 L 222 158 Z" fill={paper} stroke={ink} strokeWidth={4} />
          <clipPath id={shirtId}>
            <path d={torso} />
          </clipPath>
          <path d={torso} fill={ink} />
          <g clipPath={"url(#" + shirtId + ")"} fill={paper} opacity={0.8}>
            {specks.map(([x, y, r], k) => (
              <circle key={k} cx={x} cy={y} r={r} />
            ))}
          </g>
          <path d="M 178 216 L 203 262 L 228 216 Z" fill={paper} />
          <path d="M 168 218 L 180 252 L 200 267 M 238 218 L 226 252 L 206 267" fill="none" stroke={paper} strokeWidth={3} strokeLinejoin="round" />
          <path d="M 203 280 L 203 505" stroke={paper} strokeWidth={6} strokeLinecap="round" strokeDasharray="0 36" />
          <path d="M 122 512 C 160 518 250 518 288 512" fill="none" stroke={paper} strokeWidth={3} />

          {/* his right arm, folded across the waist */}
          {limb("M 118 384 C 140 410 168 428 194 438", 30)}
          <circle cx={204} cy={440} r={24} fill={ink} />
          <circle cx={204} cy={440} r={20} fill={paper} />
          <path d="M 206 426 C 214 430 218 438 216 448 M 196 446 C 202 452 210 454 216 450" fill="none" stroke={ink} strokeWidth={3} strokeLinecap="round" />
          <path d="M 124 250 C 110 300 106 345 112 382" fill="none" stroke={ink} strokeWidth={50} strokeLinecap="round" />
          <path d="M 144 282 C 136 320 134 350 138 376" fill="none" stroke={paper} strokeWidth={2.5} strokeLinecap="round" />
          <path d="M 90 380 C 102 394 126 396 140 386" fill="none" stroke={paper} strokeWidth={2.5} strokeLinecap="round" />

          {/* the waving arm */}
          <g className="wpl-uarm">
            <g className="wpl-farm">
              {limb("M 350 350 L 392 214", 30)}
              <path d="M 381 252 L 387 233" stroke={ink} strokeWidth={40} />
              <circle cx={384} cy={243} r={8} fill={paper} stroke={ink} strokeWidth={3} />
              <g className="wpl-hand">
                <ellipse cx={400} cy={180} rx={31} ry={35} fill={ink} transform="rotate(12 400 180)" />
                {fingers.map((d) => (
                  <path key={"o" + d} d={d} stroke={ink} strokeWidth={24} strokeLinecap="round" />
                ))}
                <ellipse cx={400} cy={180} rx={27} ry={31} fill={paper} transform="rotate(12 400 180)" />
                {fingers.map((d) => (
                  <path key={"f" + d} d={d} stroke={paper} strokeWidth={16} strokeLinecap="round" />
                ))}
                <path d="M 392 196 C 400 202 410 200 416 192 M 394 150 L 394 164 M 405 148 L 405 162" fill="none" stroke={ink} strokeWidth={2.5} strokeLinecap="round" />
              </g>
            </g>
            <path d="M 288 250 C 312 280 330 310 344 340" fill="none" stroke={ink} strokeWidth={50} strokeLinecap="round" />
            <path d="M 282 294 C 296 316 306 334 314 350" fill="none" stroke={paper} strokeWidth={2.5} strokeLinecap="round" />
            <path d="M 318 344 Q 342 356 364 324" fill="none" stroke={paper} strokeWidth={2.5} strokeLinecap="round" />
          </g>

          <g className="wpl-head" ref={headRef}>
            <g className="wpl-look">
              <ellipse cx={158} cy={118} rx={12} ry={18} fill={paper} stroke={ink} strokeWidth={4} />
              <path d="M 156 110 C 162 112 162 124 156 126" fill="none" stroke={ink} strokeWidth={2.5} />
              <path
                d="M 160 92 C 158 142 172 180 206 184 C 240 182 258 150 258 100 C 258 64 236 46 208 46 C 180 46 162 64 160 92 Z"
                fill={paper}
                stroke={ink}
                strokeWidth={4}
              />
              <path
                d="M 154 108 C 146 70 156 30 196 18 C 232 8 276 16 284 44 C 288 60 278 72 264 72 C 250 62 226 60 206 66 C 186 72 172 86 168 110 Z"
                fill={ink}
              />
              <path d="M 160 94 L 166 126 L 173 104 Z" fill={ink} />
              <path d="M 196 30 C 220 22 250 24 266 38 M 190 44 C 210 36 236 38 250 46" fill="none" stroke={paper} strokeWidth={2.5} strokeLinecap="round" />
              <g className="wpl-brows">
                <path d="M 176 88 C 184 84 194 84 202 87 M 218 87 C 226 84 238 84 246 88" fill="none" stroke={ink} strokeWidth={4.5} strokeLinecap="round" />
              </g>
              <g className="wpl-eyes">
                <g className="wpl-pupils">
                  <circle cx={189} cy={110} r={4.4} fill={ink} />
                  <circle cx={232} cy={110} r={4.4} fill={ink} />
                </g>
              </g>
              <path className="wpl-happy" d="M 182 113 Q 189 104 196 113 M 225 113 Q 232 104 239 113" fill="none" stroke={ink} strokeWidth={3.5} strokeLinecap="round" />
              <path d="M 172 102 L 160 100 M 206 105 C 209 101 211 101 214 105" fill="none" stroke={ink} strokeWidth={4} strokeLinecap="round" />
              <rect x={172} y={96} width={34} height={26} rx={5} fill="none" stroke={ink} strokeWidth={4.5} />
              <rect x={214} y={96} width={36} height={26} rx={5} fill="none" stroke={ink} strokeWidth={4.5} />
              <path d="M 214 118 C 211 132 206 142 214 146 C 219 148 224 146 226 143" fill="none" stroke={ink} strokeWidth={3.5} strokeLinecap="round" />
              <path className="wpl-smile" d="M 196 158 C 206 166 222 166 234 156" fill="none" stroke={ink} strokeWidth={3.5} strokeLinecap="round" />
              <path className="wpl-grin" d="M 195 156 C 206 174 226 172 236 154 Z" fill={ink} stroke={ink} strokeWidth={3} strokeLinejoin="round" />
              <path d="M 238 150 C 241 153 241 157 239 160" fill="none" stroke={ink} strokeWidth={2.5} strokeLinecap="round" />
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}
);

// #endregion character

const WPL_CSS = `
.wpl-root{position:relative;width:100%;overflow:hidden;background:var(--wpl-paper);color:var(--wpl-ink);container-type:size;isolation:isolate;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.wpl-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.wpl-stage{position:absolute;inset:0}
.wpl-poster{position:absolute;left:3%;top:10%;width:94%;height:70%;max-width:none;overflow:visible;z-index:2}
.wpl-label{font-family:"Futura","Century Gothic","Avenir Next","Trebuchet MS",ui-sans-serif,system-ui,sans-serif;font-weight:700;font-size:30px;letter-spacing:.04em;fill:var(--wpl-accent)}
.wpl-bubble-text{fill:var(--wpl-ink);font-size:26px}
.wpl-root[data-compact="1"] .wpl-label{font-size:40px}
.wpl-root[data-compact="1"] .wpl-bubble-text{font-size:32px}
.wpl-par-letters{transform:translate(calc(var(--wpl-mx,0) * -14px),calc(var(--wpl-my,0) * -8px));transition:transform .7s cubic-bezier(.2,.8,.2,1)}
.wpl-par-lines{transform:translate(calc(var(--wpl-mx,0) * -5px),calc(var(--wpl-my,0) * -3px));transition:transform .7s cubic-bezier(.2,.8,.2,1)}
.wpl-par-char{transform:translate(calc(var(--wpl-mx,0) * 9px),0px);transition:transform .7s cubic-bezier(.2,.8,.2,1)}
.wpl-liquid{position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;pointer-events:none;visibility:hidden;z-index:3}
.wpl-par-letters,.wpl-par-lines,.wpl-par-char,.wpl-breathe{will-change:transform}
.wpl-draw{stroke-dasharray:1;stroke-dashoffset:0}
.wpl-dot{transform-box:fill-box;transform-origin:center}
.wpl-reel.is-rolling{animation:wpl-roll var(--dur,1s) var(--delay,0s) both}
.wpl-cell{cursor:crosshair}
.wpl-char{cursor:pointer;outline:none}
.wpl-char:focus-visible .wpl-head{filter:drop-shadow(0 0 6px var(--wpl-accent))}
.wpl-tilt{transform-box:view-box;transform-origin:205px 600px;transform:rotate(-7deg)}
.wpl-breathe{transform-box:view-box;transform-origin:205px 600px;animation:wpl-breathe 3.8s ease-in-out infinite}
.wpl-uarm{transform-box:view-box;transform-origin:288px 248px}
.wpl-farm{transform-box:view-box;transform-origin:348px 346px}
.wpl-hand{transform-box:view-box;transform-origin:392px 216px}
.wpl-head{transform-box:view-box;transform-origin:203px 200px;transform:rotate(-4deg)}
.wpl-look{transform-box:view-box;transform-origin:203px 200px;transform:rotate(calc(var(--wpl-hr,0) * 1deg));transition:transform .4s ease-out}
.wpl-pupils{transform:translate(calc(var(--wpl-ex,0) * 1px),calc(var(--wpl-ey,0) * 1px));transition:transform .2s ease-out}
.wpl-eyes{transform-box:fill-box;transform-origin:center;animation:wpl-blink 5.2s 7.5s infinite}
.wpl-brows{transition:transform .25s cubic-bezier(.3,1.6,.5,1)}
.wpl-happy,.wpl-grin{opacity:0}
.wpl-bubble{transform-box:fill-box;transform-origin:0% 100%;animation:wpl-pop .45s cubic-bezier(.3,1.6,.5,1) both}
.wpl-root[data-intro="done"] .wpl-hand{animation:wpl-wiggle 6.5s 1.5s infinite}

.wpl-root[data-intro="on"] .wpl-poster{animation:wpl-thump .5s 2.5s both}
.wpl-root[data-intro="on"] .wpl-draw{animation:wpl-draw .9s cubic-bezier(.6,0,.2,1) both}
.wpl-root[data-intro="on"] .wpl-dot{animation:wpl-dot .45s cubic-bezier(.3,1.8,.5,1) both}
.wpl-root[data-intro="on"] .wpl-rise{animation:wpl-rise .95s 3.4s cubic-bezier(.2,1.2,.35,1) both}
.wpl-root[data-intro="on"] .wpl-tilt{animation:wpl-tilt .8s 6s cubic-bezier(.3,1.5,.5,1) both}
.wpl-root[data-intro="on"] .wpl-uarm{animation:wpl-uarm .6s 4.3s cubic-bezier(.3,1.3,.5,1) both}
.wpl-root[data-intro="on"] .wpl-farm{animation:wpl-farm .62s 4.3s cubic-bezier(.3,1.3,.5,1) both}
.wpl-root[data-intro="on"] .wpl-head{animation:wpl-headin 1.3s 3.5s ease-out both}
.wpl-root[data-intro="on"] .wpl-corner-l{animation:wpl-corner-l .9s 2.7s cubic-bezier(.2,.9,.2,1) both}
.wpl-root[data-intro="on"] .wpl-corner-r{animation:wpl-corner-r .9s 2.8s cubic-bezier(.2,.9,.2,1) both}
.wpl-root[data-intro="on"] .wpl-sign svg{animation:wpl-sign .7s 3s cubic-bezier(.3,1.6,.5,1) both}

.wpl-char.is-waving .wpl-farm{animation:wpl-wave 1.5s ease-in-out}
.wpl-char.is-waving .wpl-hand{animation:wpl-hand 1.5s ease-in-out}
.wpl-char.is-waving .wpl-head{animation:wpl-nod 1.5s ease-in-out}
.wpl-char.is-waving .wpl-brows{transform:translateY(-6px)}
.wpl-char.is-waving .wpl-eyes,.wpl-char.is-waving .wpl-smile{opacity:0}
.wpl-char.is-waving .wpl-happy,.wpl-char.is-waving .wpl-grin{opacity:1}

.wpl-storm{position:absolute;inset:-25% -15%;display:flex;flex-direction:column;justify-content:center;gap:2.2cqh;transform:rotate(-7deg);pointer-events:none;z-index:3}
.wpl-srow{height:15cqh;flex:none;overflow:visible;animation:wpl-row-in .6s cubic-bezier(.2,.9,.2,1) both,wpl-shutter .45s cubic-bezier(.7,0,.3,1) forwards}
.wpl-srow[data-dir="r"]{animation-name:wpl-row-in-r,wpl-shutter}
.wpl-strip{display:block;height:100%;width:auto;max-width:none;animation:wpl-marq 5s linear infinite;will-change:transform}
.wpl-strip[data-dir="r"]{animation-name:wpl-marq-r}

.wpl-corner{position:absolute;top:0;width:clamp(64px,15cqmin,168px);height:clamp(64px,15cqmin,168px);margin:0;padding:0;border:0;background:none;cursor:pointer;z-index:4}
.wpl-corner-l{left:0}
.wpl-corner-r{right:0}
.wpl-corner svg{display:block;width:100%;height:100%;max-width:none;overflow:visible}
.wpl-corner-r svg{transform:scaleX(-1)}
.wpl-corner:hover .wpl-pips{transform:rotate(-8deg)}
.wpl-pips{transform-box:fill-box;transform-origin:center;transition:transform .3s cubic-bezier(.3,1.6,.5,1)}
.wpl-pips.is-rolled{animation:wpl-dice .6s cubic-bezier(.3,1.4,.5,1)}

.wpl-sign{position:absolute;left:50%;bottom:clamp(12px,4cqh,44px);width:clamp(60px,11cqmin,120px);height:clamp(60px,11cqmin,120px);margin:0;padding:0;border:0;background:none;cursor:pointer;z-index:4;transform:translateX(-50%);transition:transform .35s cubic-bezier(.3,1.6,.5,1)}
.wpl-sign:hover{transform:translateX(-50%) rotate(-8deg) scale(1.07)}
.wpl-sign svg{display:block;width:100%;height:100%;max-width:none;overflow:visible}
.wpl-root button:focus-visible{outline:2px solid var(--wpl-accent);outline-offset:4px}

.wpl-root[data-intro="on"] .wpl-gate{position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;margin:0;padding:0;border:0;background:var(--wpl-paper);color:var(--wpl-accent);cursor:pointer}
.wpl-gate-ring{position:relative;display:grid;place-items:center;width:84px;height:84px;border:3px solid currentColor;border-radius:50%}
.wpl-gate-ring::after{content:"";position:absolute;inset:-3px;border:3px solid currentColor;border-radius:50%;animation:wpl-ring 1.8s ease-out infinite}
.wpl-gate-ring svg{width:34px;height:34px;transform-origin:60% 90%;animation:wpl-hello 1.6s ease-in-out infinite}
@keyframes wpl-hello{0%,100%{transform:rotate(0deg)}25%{transform:rotate(-14deg)}50%{transform:rotate(12deg)}75%{transform:rotate(-8deg)}}
.wpl-gate-text{font-family:"Futura","Century Gothic","Avenir Next","Trebuchet MS",ui-sans-serif,system-ui,sans-serif;font-weight:700;font-size:clamp(14px,4.4vw,20px);letter-spacing:.22em;padding-left:.22em;text-align:center;max-width:min(86%,520px);line-height:1.5;text-wrap:balance}
.wpl-burst{position:absolute;width:0;height:0;pointer-events:none;z-index:6}
.wpl-bit{position:absolute;left:-9px;top:-18px;width:18px;height:36px;max-width:none;overflow:visible;animation:wpl-bit .95s cubic-bezier(.15,.7,.3,1) forwards}

/* Portrait / mobile: the poster is a tall grid, so give it the full height. */
@container (max-aspect-ratio: 9/10){
.wpl-poster{left:2%;width:96%;top:8.5%;height:79%}
.wpl-sign{bottom:clamp(8px,2cqh,28px)}
}

@keyframes wpl-ring{from{transform:scale(1);opacity:.7}to{transform:scale(1.6);opacity:0}}
@keyframes wpl-roll{
0%{transform:translateY(var(--dist));opacity:0;animation-timing-function:cubic-bezier(.5,0,.25,1)}
6%{opacity:1}
82%{transform:translateY(-16px);opacity:1;animation-timing-function:ease-in-out}
100%{transform:translateY(0px);opacity:1}
}
@keyframes wpl-thump{0%{transform:none}30%{transform:translateY(7px) scale(1.012)}60%{transform:translateY(-3px)}100%{transform:none}}
@keyframes wpl-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes wpl-dot{from{transform:scale(0)}to{transform:scale(1)}}
@keyframes wpl-rise{from{transform:translateY(640px)}to{transform:translateY(0px)}}
@keyframes wpl-tilt{from{transform:rotate(0deg)}to{transform:rotate(-7deg)}}
@keyframes wpl-uarm{from{transform:rotate(26deg)}to{transform:rotate(0deg)}}
@keyframes wpl-farm{from{transform:rotate(150deg)}to{transform:rotate(0deg)}}
@keyframes wpl-headin{0%{transform:rotate(9deg)}55%{transform:rotate(-8deg)}100%{transform:rotate(-4deg)}}
@keyframes wpl-wave{0%{transform:rotate(0deg)}15%{transform:rotate(-17deg)}32%{transform:rotate(12deg)}50%{transform:rotate(-17deg)}68%{transform:rotate(12deg)}84%{transform:rotate(-7deg)}100%{transform:rotate(0deg)}}
@keyframes wpl-hand{0%{transform:rotate(0deg)}15%{transform:rotate(-10deg)}32%{transform:rotate(10deg)}50%{transform:rotate(-10deg)}68%{transform:rotate(10deg)}84%{transform:rotate(-5deg)}100%{transform:rotate(0deg)}}
@keyframes wpl-nod{0%{transform:rotate(-4deg)}25%{transform:rotate(-9deg)}55%{transform:rotate(-1deg)}80%{transform:rotate(-6deg)}100%{transform:rotate(-4deg)}}
@keyframes wpl-wiggle{0%,86%,100%{transform:rotate(0deg)}90%{transform:rotate(-9deg)}94%{transform:rotate(7deg)}97%{transform:rotate(-3deg)}}
@keyframes wpl-breathe{0%,100%{transform:scale(1,1)}50%{transform:scale(1.008,1.012)}}
@keyframes wpl-blink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}
@keyframes wpl-pop{from{transform:scale(0) rotate(-8deg);opacity:0}to{transform:scale(1) rotate(0deg);opacity:1}}
@keyframes wpl-corner-l{from{transform:translate(-70%,-70%)}to{transform:translate(0,0)}}
@keyframes wpl-corner-r{from{transform:translate(70%,-70%)}to{transform:translate(0,0)}}
@keyframes wpl-sign{from{transform:scale(0) rotate(-40deg)}to{transform:scale(1) rotate(0deg)}}
@keyframes wpl-dice{from{transform:rotate(-360deg) scale(.4)}to{transform:rotate(0deg) scale(1)}}
@keyframes wpl-row-in{from{transform:translateX(35%);opacity:0}to{transform:translateX(0);opacity:1}}
@keyframes wpl-row-in-r{from{transform:translateX(-35%);opacity:0}to{transform:translateX(0);opacity:1}}
@keyframes wpl-shutter{from{transform:scaleY(1);opacity:1}to{transform:scaleY(0);opacity:0}}
@keyframes wpl-marq{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@keyframes wpl-marq-r{from{transform:translateX(-50%)}to{transform:translateX(0)}}
@keyframes wpl-bit{from{transform:translate(0,0) rotate(0deg) scale(.4);opacity:1}to{transform:translate(var(--dx),var(--dy)) rotate(var(--rot)) scale(1);opacity:0}}

@media (prefers-reduced-motion:reduce){
.wpl-root *,.wpl-root *::before,.wpl-root *::after{animation:none!important;transition:none!important}
}
`;