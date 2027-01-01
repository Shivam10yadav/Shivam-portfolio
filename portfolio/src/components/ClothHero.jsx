// Pick the hero up like a silk handkerchief: it is plucked by the nearest corner.
// Mouse: drag. Touch: press and hold, then drag (a normal swipe still scrolls the page).
// Drop it anywhere. Drag it again to move it, tap it (or press Esc) to unfold it.
import * as React from "react";
import WavingPortfolioLanding, { paintSvg } from "./WavingPortfolioLanding";

const COLS = 56, ROWS = 40;
const HANG = 0.46;          // length of the hanging cloth, as a part of screen height
const STEP = 1 / 60;        // fixed physics step, so 60Hz and 120Hz screens move the same
const HOLD_MS = 300;        // touch: how long to press before the cloth is picked up
const TOUCH_SLOP = 9;       // touch: moving further than this before HOLD_MS means "scroll"
const MOUSE_SLOP = 8;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const halfWidth = () => clamp(innerWidth * 0.14, 52, 88);
const hangLength = () => Math.min(440, innerHeight * HANG);

const VS = `
attribute vec3 p; attribute vec3 nm; attribute vec2 uv;
uniform vec2 res; uniform vec2 off; uniform float grow;
varying vec2 v; varying vec3 n;
void main(){
  v=uv; n=nm;
  vec2 q=p.xy+off+(uv-0.5)*grow;
  vec2 c=q/res*2.0-1.0;
  gl_Position=vec4(c.x,-c.y,clamp(-p.z/1000.0,-0.99,0.99),1.0);
}`;

const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D t; uniform float shadow; uniform float wrap; uniform float time; uniform vec2 size;
varying vec2 v; varying vec3 n;
void main(){
  if(shadow>0.0){ gl_FragColor=vec4(0.0,0.0,0.0,shadow); return; }
  vec3 base=texture2D(t,v).rgb;
  vec3 N=normalize(n); if(N.z<0.0) N=-N;
  vec3 L=normalize(vec3(-0.45,-0.55,0.72));
  vec3 H=normalize(L+vec3(0.0,0.0,1.0));
  float diff=max(dot(N,L),0.0);
  // anisotropic highlight: light stretches along the threads, which reads as silk
  vec3 T=normalize(vec3(1.0,0.35,0.0)-N*dot(vec3(1.0,0.35,0.0),N));
  float th=dot(T,H);
  float sheen=pow(max(1.0-th*th,0.0),28.0)*smoothstep(0.0,0.6,diff);
  float rim=pow(1.0-N.z,2.0);
  vec2 px=v*size;
  float weave=sin(px.x*2.1)*sin(px.y*2.1)*0.022;

  vec3 silk=base*(0.46+0.74*diff);
  silk+=mix(base,vec3(1.0,0.93,0.82),0.65)*sheen*0.34;
  silk+=vec3(0.95,0.55,0.45)*rim*0.16;
  silk+=weave;

  // stitched hem
  vec2 e=min(px,size-px);
  float d=min(e.x,e.y);
  float along=e.x<e.y?px.y:px.x;
  float stitch=(1.0-smoothstep(0.7,1.5,abs(d-9.0)))*step(0.45,fract(along/11.0));
  silk=mix(silk,vec3(0.93,0.76,0.45),stitch*0.75);
  // a slow glint passing over the cloth
  silk+=vec3(1.0,0.9,0.75)*pow(max(sin((v.x+v.y)*3.0-time*0.9),0.0),24.0)*0.07;

  gl_FragColor=vec4(mix(base,silk,wrap),1.0);
}`;

function createCloth(canvas, hero, onChange) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true, stencil: true });
  if (!gl) return null;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const W1 = COLS + 1, N = W1 * (ROWS + 1);
  const uv = new Float32Array(N * 2), idx = [];
  const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), normal = new Float32Array(N * 3);
  for (let j = 0; j <= ROWS; j++)
    for (let i = 0; i <= COLS; i++) {
      const n = j * W1 + i;
      uv.set([i / COLS, j / ROWS], n * 2);
      if (i < COLS && j < ROWS) idx.push(n, n + 1, n + W1, n + 1, n + W1 + 1, n + W1);
    }
  const attr = (name, size, data) => {
    const buf = gl.createBuffer(), loc = gl.getAttribLocation(prog, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    return (d) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); };
  };
  const setPos = attr("p", 3, pos);
  const setNormal = attr("nm", 3, normal);
  attr("uv", 2, uv);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const U = {};
  for (const k of ["res", "off", "grow", "shadow", "wrap", "time", "size"]) U[k] = gl.getUniformLocation(prog, k);
  const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);

  const copy = document.createElement("canvas"), ctx = copy.getContext("2d");
  let box, raf = 0, last = 0, acc = 0, painted = 0, clock = 0, restoreAt = 0;
  let mode = "idle", wrap = 0, ripple = 0;
  let anchor = [0, 0], goal = [0, 0], grab = [0, 0], speed = 0;
  let theta = 0, omega = 0; // pendulum swing of the hanging cloth

  const setMode = (m) => { mode = m; onChange(m, goal); };

  // repaint the live hero into the cloth texture
  const snapshot = () => {
    const root = hero.querySelector(".wpl-root");
    if (!root || !box.width || !box.height) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.5, maxTex / box.width, maxTex / box.height);
    const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr);
    if (copy.width !== w || copy.height !== h) { copy.width = w; copy.height = h; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = getComputedStyle(root).backgroundColor;
    ctx.fillRect(0, 0, w, h);
    root.querySelectorAll(".wpl-poster, .wpl-corner > svg, .wpl-sign > svg").forEach((s) => paintSvg(ctx, s, 1, box, dpr));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, copy);
  };

  const simulate = () => {
    clock += STEP;
    const restoring = mode === "restore";
    if (mode === "dropped") { // stay on screen through rotation and toolbar resizes
      const w = halfWidth() + 10;
      goal = [clamp(goal[0], w, innerWidth - w), clamp(goal[1], 20, Math.max(20, innerHeight - hangLength() - 30))];
    }
    const to = restoring ? [box.left + grab[0] * box.width, box.top + grab[1] * box.height] : goal;
    wrap += ((restoring ? 0 : 1) - wrap) * (restoring ? 0.075 : 0.085);
    ripple *= 0.955;

    const prevX = anchor[0], prevY = anchor[1];
    anchor = [prevX + (to[0] - prevX) * 0.3, prevY + (to[1] - prevY) * 0.3];
    const vx = (anchor[0] - prevX) / STEP;
    const ax = clamp((vx - speed) / STEP, -9000, 9000);
    speed = vx;
    const move = Math.hypot(anchor[0] - prevX, anchor[1] - prevY);
    ripple = Math.min(1, ripple + move * 0.0016);

    const length = hangLength() / Math.SQRT2;
    omega += (-19 * Math.sin(theta) - 1.9 * omega - (ax / (length * 2.2)) * Math.cos(theta)) * STEP;
    theta = clamp(theta + omega * STEP, -0.85, 0.85);

    const side = grab[0] ? 1 : -1, width = halfWidth();
    let error = 0;
    for (let n = 0; n < N; n++) {
      const u = uv[n * 2], v = uv[n * 2 + 1];
      const a = Math.abs(u - grab[0]), b = Math.abs(v - grab[1]);
      const r = Math.hypot(a, b); // 0 at the pinch, 1.41 at the far corner
      const lat = Math.atan2(b, a) / (Math.PI / 4) - 1; // -1..1 across the fan
      const fan = lat * Math.PI * 3 + Math.sin(clock * 1.3 + r * 3) * 0.3;
      const wave = Math.sin(r * 9 - clock * 9) * ripple * r; // runs down from the fingers
      const spread = width * Math.pow(r, 0.72);
      const hx = side * spread * (0.62 * lat + 0.34 * Math.sin(fan))
        + Math.sin(clock * 1.1 + r * 2.4) * r * r * 5 + wave * 11;
      const hy = r * length + Math.cos(fan) * r * 13 - Math.abs(lat) * r * 10;
      const bend = theta * Math.min(1.15, r);
      const cos = Math.cos(bend), sin = Math.sin(bend);
      const hz = Math.cos(fan) * spread * 0.55 + wave * 16;
      const flat = 1 - wrap;
      const target = [
        anchor[0] + (u - grab[0]) * box.width * flat + (hx * cos + hy * sin) * wrap,
        anchor[1] + (v - grab[1]) * box.height * flat + (hy * cos - hx * sin) * wrap,
        hz * wrap + (restoring ? Math.sin((u + v) * 8 - clock * 11) * 22 * wrap * flat : 0),
      ];
      const k = 0.25 - 0.14 * Math.min(1, r); // loose ends trail behind
      for (let axis = 0; axis < 3; axis++) {
        const c = n * 3 + axis;
        vel[c] = (vel[c] + (target[axis] - pos[c]) * k) * 0.73;
        pos[c] += vel[c];
        if (axis < 2) error = Math.max(error, Math.abs(target[axis] - pos[c]));
      }
    }
    return error;
  };

  const shade = () => {
    for (let j = 0; j <= ROWS; j++)
      for (let i = 0; i <= COLS; i++) {
        const n = (j * W1 + i) * 3;
        const l = (j * W1 + Math.max(0, i - 1)) * 3, r = (j * W1 + Math.min(COLS, i + 1)) * 3;
        const t = (Math.max(0, j - 1) * W1 + i) * 3, b = (Math.min(ROWS, j + 1) * W1 + i) * 3;
        const ax = pos[r] - pos[l], ay = pos[r + 1] - pos[l + 1], az = pos[r + 2] - pos[l + 2];
        const bx = pos[b] - pos[t], by = pos[b + 1] - pos[t + 1], bz = pos[b + 2] - pos[t + 2];
        const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx;
        const len = Math.hypot(x, y, z);
        if (len > 1e-5) { normal[n] = x / len; normal[n + 1] = y / len; normal[n + 2] = z / len; }
        else { normal[n] = 0; normal[n + 1] = 0; normal[n + 2] = 1; }
      }
  };

  const draw = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    gl.viewport(0, 0, cw, ch);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.uniform2f(U.res, W, H);
    gl.uniform2f(U.size, box.width, box.height);
    gl.uniform1f(U.wrap, wrap);
    gl.uniform1f(U.time, clock);
    setPos(pos);
    setNormal(normal);

    // soft shadow: each offset copy touches a pixel only once, so folds do not blotch
    gl.enable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.STENCIL_TEST);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
    for (let s = 1; s <= 6; s++) {
      gl.clear(gl.STENCIL_BUFFER_BIT);
      gl.stencilFunc(gl.NOTEQUAL, 1, 0xff);
      gl.uniform1f(U.shadow, 0.052 * wrap + 0.0001);
      gl.uniform2f(U.off, (s * 3 + (s % 2 ? 4 : -4)) * wrap, s * 6 * wrap);
      gl.uniform1f(U.grow, s * 4 * wrap);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    }
    gl.disable(gl.STENCIL_TEST);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.uniform1f(U.shadow, 0);
    gl.uniform1f(U.grow, 0);
    gl.uniform2f(U.off, 0, 0);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
  };

  const frame = (time) => {
    box = hero.getBoundingClientRect();
    if (time - painted > 66) { snapshot(); painted = time; }
    acc += Math.min(0.05, last ? (time - last) / 1000 : STEP);
    last = time;
    let error = Infinity;
    while (acc >= STEP) { error = simulate(); acc -= STEP; }
    shade();
    draw();
    canvas.style.visibility = "visible";
    hero.style.opacity = "0";

    if (mode === "restore" && ((error < 0.7 && wrap < 0.004) || time - restoreAt > 2200)) return api.reset();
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
          pos.set([box.left + uv[n * 2] * box.width, box.top + uv[n * 2 + 1] * box.height, 0], n * 3);
        }
        vel.fill(0);
        anchor = [box.left + grab[0] * box.width, box.top + grab[1] * box.height];
        theta = omega = speed = ripple = 0;
        last = acc = painted = 0;
      }
      goal = [x, y];
      hero.inert = true;
      setMode("held");
      if (!raf) raf = requestAnimationFrame(frame);
    },
    move(x, y) { goal = [x, y]; },
    drop() {
      const w = halfWidth() + 10;
      goal = [clamp(goal[0], w, innerWidth - w), clamp(goal[1], 20, Math.max(20, innerHeight - hangLength() - 30))];
      setMode("dropped");
    },
    restore() {
      if (mode === "idle" || mode === "restore") return;
      restoreAt = performance.now();
      setMode("restore");
    },
    reset() {
      cancelAnimationFrame(raf);
      raf = 0; wrap = 0;
      canvas.style.visibility = "hidden";
      hero.style.opacity = "1";
      hero.inert = false;
      setMode("idle");
    },
  };
  return api;
}

const CSS = `
.silk{position:relative;cursor:grab;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
.silk,.silk .wpl-root,.silk .wpl-stage{touch-action:pan-y pinch-zoom !important}
.silk[data-mode="held"],.silk[data-mode="held"] .silk-handle{cursor:grabbing}
.silk-canvas{position:fixed;left:0;top:0;width:100vw;height:100vh;height:100lvh;z-index:50;pointer-events:none;visibility:hidden}
.silk-handle{position:fixed;z-index:51;display:none;padding:0;border:0;background:none;touch-action:none;cursor:grab;transform:translateX(-50%);border-radius:40px}
.silk[data-mode="held"] .silk-handle,.silk[data-mode="dropped"] .silk-handle{display:block}
.silk-handle:focus-visible{outline:2px solid #f0c674;outline-offset:4px}
.silk-pin{position:absolute;left:50%;top:14px;width:14px;height:14px;margin-left:-7px;border-radius:50%;
  background:radial-gradient(circle at 35% 30%,#fff3d2,#d9a94e 55%,#7a5217);box-shadow:0 3px 7px #0008;
  opacity:0;transform:scale(2);transition:opacity .2s,transform .35s cubic-bezier(.3,1.6,.5,1)}
.silk[data-mode="dropped"] .silk-pin{opacity:1;transform:scale(1)}
.silk-ring{position:fixed;z-index:52;width:72px;height:72px;margin:-36px 0 0 -36px;pointer-events:none;opacity:0;transform:rotate(-90deg)}
.silk-ring circle{fill:none;stroke:#f0c674;stroke-width:3;stroke-linecap:round;stroke-dasharray:201;stroke-dashoffset:201}
.silk-ring.on{opacity:1}
.silk-ring.on circle{stroke-dashoffset:0;transition:stroke-dashoffset ${HOLD_MS - 60}ms linear 60ms}
.silk-hint{position:absolute;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:5;
  white-space:nowrap;padding:8px 14px;border-radius:99px;font:500 12px/1 system-ui,sans-serif;letter-spacing:.06em;
  color:#fbe9c8;background:#1a0a0ccc;border:1px solid #f0c67455;pointer-events:none;transition:opacity .4s}
.silk:not([data-mode="idle"]) .silk-hint{opacity:0}
`;

export default function ClothHero({
  backdrop = "radial-gradient(circle at 50% 40%, #3a1418, #120607 75%)",
  hint = true,
  ...props
}) {
  const wrapRef = React.useRef(null);
  const canvasRef = React.useRef(null);
  const heroRef = React.useRef(null);
  const handleRef = React.useRef(null);
  const ringRef = React.useRef(null);
  const cloth = React.useRef(null);
  const press = React.useRef(null);
  const [hintText, setHintText] = React.useState("");

  const cancelPress = () => {
    clearTimeout(press.current?.timer);
    ringRef.current?.classList.remove("on");
    press.current = null;
  };

  React.useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wrapEl = wrapRef.current, canvas = canvasRef.current;
    const onChange = (mode, goal) => {
      wrapEl.dataset.mode = mode;
      const handle = handleRef.current;
      if (mode === "dropped") {
        const w = halfWidth() * 2;
        Object.assign(handle.style, {
          left: `${goal[0]}px`, top: `${goal[1] - 20}px`, width: `${w}px`, height: `${hangLength() + 30}px`,
        });
      }
    };
    cloth.current = createCloth(canvas, heroRef.current, onChange);
    if (!cloth.current) return;
    setHintText(matchMedia("(pointer: coarse)").matches ? "Press and hold to pick up" : "Drag to pick up");

    // Only once the cloth is in the hand do we stop the page from scrolling.
    const blockScroll = (e) => { if (press.current?.dragging && e.cancelable) e.preventDefault(); };
    // A scroll that starts while we are still waiting means the finger wants to scroll.
    const scrolled = () => { if (press.current && !press.current.dragging) cancelPress(); };
    const key = (e) => e.key === "Escape" && cloth.current?.restore();
    const lost = (e) => { e.preventDefault(); cancelPress(); cloth.current?.reset(); cloth.current = null; };
    wrapEl.addEventListener("touchmove", blockScroll, { passive: false });
    canvas.addEventListener("webglcontextlost", lost);
    addEventListener("scroll", scrolled, { passive: true, capture: true });
    addEventListener("keydown", key);
    return () => {
      wrapEl.removeEventListener("touchmove", blockScroll);
      canvas.removeEventListener("webglcontextlost", lost);
      removeEventListener("scroll", scrolled, { capture: true });
      removeEventListener("keydown", key);
      cancelPress();
      cloth.current?.reset();
    };
  }, []);

  const pickUp = (el) => {
    const p = press.current;
    if (!p || !cloth.current) return;
    p.dragging = true;
    ringRef.current.classList.remove("on");
    try { el.setPointerCapture(p.id); } catch { /* the pointer already ended */ }
    cloth.current.start(p.x, p.y);
    cloth.current.move(p.lastX, p.lastY);
  };

  const down = (e) => {
    if (!cloth.current) return;
    if (press.current) { // a second finger: pinch or stray touch
      if (!press.current.dragging) cancelPress();
      return;
    }
    const stage = heroRef.current.querySelector(".wpl-stage");
    if (e.button || !stage || stage.style.display === "none") return;
    const mode = cloth.current.mode;
    if (mode === "idle" && e.target.closest("button, a, input, textarea, select")) return;
    const onCloth = handleRef.current.contains(e.target);
    const holds = e.pointerType !== "mouse" && !onCloth; // a dropped cloth can be dragged at once
    press.current = { x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, id: e.pointerId, dragging: false, holds };
    if (holds && mode === "idle") {
      const ring = ringRef.current, el = e.currentTarget;
      ring.style.left = `${e.clientX}px`;
      ring.style.top = `${e.clientY}px`;
      ring.classList.add("on");
      press.current.timer = setTimeout(() => { navigator.vibrate?.(12); pickUp(el); }, HOLD_MS);
    }
  };

  const move = (e) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId || !cloth.current) return;
    p.lastX = e.clientX;
    p.lastY = e.clientY;
    if (!p.dragging) {
      const dist = Math.hypot(e.clientX - p.x, e.clientY - p.y);
      if (p.holds) { if (dist > TOUCH_SLOP) cancelPress(); return; }
      if (dist < MOUSE_SLOP) return; // taps still reach the hero
      pickUp(e.currentTarget);
    }
    cloth.current.move(e.clientX, e.clientY);
  };

  const end = (e) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    const { dragging } = p;
    cancelPress();
    if (dragging) cloth.current?.drop();
    else if (e.type === "pointerup" && cloth.current?.mode === "dropped") cloth.current.restore();
  };

  return (
    <div
      ref={wrapRef} className="silk" data-mode="idle" style={{ background: backdrop }}
      onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
      onContextMenu={(e) => press.current && e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      <style>{CSS}</style>
      <div ref={heroRef}><WavingPortfolioLanding {...props} /></div>
      {hint && hintText && <div className="silk-hint">{hintText}</div>}
      <canvas ref={canvasRef} className="silk-canvas" aria-hidden="true" />
      <button
        ref={handleRef} type="button" className="silk-handle" aria-label="Unfold the page"
        onClick={(e) => e.detail === 0 && cloth.current?.restore()}
      >
        <span className="silk-pin" />
      </button>
      <svg ref={ringRef} className="silk-ring" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="32" /></svg>
    </div>
  );
}