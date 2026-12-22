import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, animate, motion, useInView, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from "framer-motion";
import { FaTimes, FaDownload } from "react-icons/fa";
import { Document, Page, pdfjs } from "react-pdf";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();

const RESUME_URL = "/resume.pdf";

/* ---------- Printer physics ---------- */
const TEAR = 74; // px of pulling before the paper gives
const HOLD = 0.24;
const REST = { y: 30, r: -2.2 };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const TEETH_DOWN = "conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg)";
const TEETH_UP = "conic-gradient(from 135deg at top,#0000,#000 1deg 89deg,#0000 90deg)";

const LINES = 21;
const feed = (() => {
  const at = [0];
  const times = [0];
  const weight = Array.from({ length: LINES }, (_, i) => 1 + ((i * 7) % 5) * 0.13 + (i === 4 || i === 11 || i === 16 ? 0.9 : 0));
  const sum = weight.reduce((a, b) => a + b, 0);
  let t = 0;
  weight.forEach((w, i) => {
    at.push((i + 1) / LINES, (i + 1) / LINES);
    times.push((t + Math.min(0.62, w * 0.6)) / sum, i === LINES - 1 ? 1 : (t + w) / sum);
    t += w;
  });
  return { at, times };
})();

/* ---------- Printer sound, made in the browser (no audio file) ---------- */
const DURATION = 2.6;
const VOLUME = 0.25; // 0 to 1
let audio;
function playPrintSound() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return;
  audio ||= new Ctx();
  audio.resume();

  const noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  const master = audio.createGain();
  master.gain.value = VOLUME;
  master.connect(audio.destination);

  const burst = (source, filterType, freq, level, start, end) => {
    const filter = audio.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(level, start + 0.004);
    gain.gain.setValueAtTime(level, Math.max(start + 0.004, end - 0.008));
    gain.gain.linearRampToValueAtTime(0, end);
    source.connect(filter).connect(gain).connect(master);
    source.start(start);
    source.stop(end);
  };

  const t0 = audio.currentTime + 0.02;
  for (let i = 0; i < LINES; i++) {
    const start = t0 + feed.times[2 * i] * DURATION;
    const end = t0 + feed.times[2 * i + 1] * DURATION;
    // Stepper motor whine
    const motor = audio.createOscillator();
    motor.type = "square";
    motor.frequency.value = 180 + (i % 3) * 15;
    burst(motor, "lowpass", 1400, 0.18, start, end);
    // Print head ticks
    for (let t = start; t < end - 0.012; t += 0.016) {
      const tick = audio.createBufferSource();
      tick.buffer = noise;
      burst(tick, "bandpass", 3200, 0.9, t, t + 0.01);
    }
  }
}

function playTearSound() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return;
  audio ||= new Ctx();
  audio.resume();

  const length = 0.3; // seconds
  const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * length), audio.sampleRate);
  const data = buffer.getChannelData(0);
  let grain = 1;
  for (let i = 0; i < data.length; i++) {
    if (i % 180 === 0) grain = 0.2 + Math.random() * 0.8; // uneven fibres giving way
    const p = i / data.length;
    const envelope = Math.min(1, p * 25) * Math.pow(1 - p, 1.4);
    data[i] = (Math.random() * 2 - 1) * grain * envelope;
  }

  const source = audio.createBufferSource();
  source.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = 1500;
  const gain = audio.createGain();
  gain.gain.value = VOLUME * 2;
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start();
}

const KEY = "h-11 flex-1 grid place-items-center rounded-[12px] bg-[#262626] text-[13.5px] font-semibold text-white border border-[#525252] shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_2.5px_0_#000000] outline-none focus-visible:ring-2 focus-visible:ring-white active:translate-y-[2px]";

/* ---------- Popup ---------- */
// Just the pages, floating on the blurred site. A click anywhere outside them closes it.
function ResumeModal({ open, onClose }) {
  const [pages, setPages] = useState(0);
  const [screen, setScreen] = useState(0);
  useEffect(() => {
    const measure = () => setScreen(document.documentElement.clientWidth);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const width = Math.min(760, screen - 32);
  const icon = "grid h-10 w-10 place-items-center rounded-full bg-black/60 text-white outline-none focus-visible:ring-2 focus-visible:ring-white";

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Resume"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] overflow-y-auto overscroll-contain bg-black/40 backdrop-blur-md"
        >
          <div className="fixed right-3 top-3 z-10 flex gap-2" onClick={(e) => e.stopPropagation()}>
            <a href={RESUME_URL} download aria-label="Download resume" className={icon}><FaDownload /></a>
            <button type="button" autoFocus onClick={onClose} aria-label="Close" className={icon}><FaTimes /></button>
          </div>
          <div className="flex min-h-full items-center justify-center px-4 py-16">
            <motion.div
              onClick={(e) => e.stopPropagation()}
              initial={{ scale: 0.6, y: 60 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.6, y: 60 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              className="shadow-2xl"
              style={{ width }}
            >
              <Document file={RESUME_URL} loading={null} onLoadSuccess={({ numPages }) => setPages(numPages)}>
                {Array.from({ length: pages }, (_, i) => (
                  <Page key={i} pageNumber={i + 1} width={width} renderTextLayer={false} renderAnnotationLayer={false} />
                ))}
              </Document>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/* ---------- Section ---------- */
export default function ResumeSection({ Section }) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const root = useRef(null);
  const seen = useInView(root, { once: true, amount: 0.2 });
  const [pages, setPages] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const sheet = useRef(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!sheet.current) return;
    const watch = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    watch.observe(sheet.current);
    return () => watch.disconnect();
  }, []);
  const [phase, setPhase] = useState("idle");
  const now = useRef("idle");
  const go = (p) => {
    now.current = p;
    setPhase(p);
  };

  const fed = useMotionValue(0);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const r = useMotionValue(0);
  const fade = useMotionValue(1);
  const grip = useMotionValue(0);
  const percent = useTransform(fed, (f) => `${Math.round(f * 100)}%`);
  const paper = useTransform([fed, x, y, r], ([f, dx, dy, deg]) => `translate(${dx}px, calc(${(f - 1) * 100}% + ${dy}px)) rotate(${deg}deg)`);

  const print = useCallback(() => {
    if (!ready || now.current !== "idle") return;
    if (reduce) {
      fed.set(1);
      return go("printed");
    }
    go("printing");
    playPrintSound();
    animate(fed, feed.at, { duration: DURATION, times: feed.times, ease: "linear", onComplete: () => go("printed") });
  }, [fed, reduce, ready]);

  const started = useRef(false);
  useEffect(() => {
    if (!seen || !ready || started.current) return;
    const id = window.setTimeout(() => {
      started.current = true;
      print();
    }, 350);
    return () => window.clearTimeout(id);
  }, [seen, ready, print]);

  const settle = (vx = 0, vy = 0) => {
    const s = reduce ? { duration: 0 } : { type: "spring", duration: 0.55, bounce: 0.24 };
    animate(y, REST.y, { ...s, velocity: vy });
    animate(x, 0, { ...s, velocity: vx });
    animate(r, REST.r, s);
  };
  const tear = () => {
    go("torn");
    playTearSound();
    navigator.vibrate?.([8, 14, 12]);
  };
  const next = () => {
    go("leaving");
    const out = { duration: reduce ? 0.12 : 0.24 };
    if (!reduce) animate(y, REST.y + 90, out);
    animate(fade, 0, {
      ...out,
      onComplete: () => {
        [fed, x, y, r].forEach((m) => m.set(0));
        fade.set(1);
        go("idle");
      },
    });
  };

  /* ---- Pull to tear ---- */
  const drag = useRef(null);
  const dragged = useRef(false); // tells a click apart from a pull
  const follow = () => {
    const d = drag.current;
    if (!d) return;
    if (!d.free) {
      y.set(d.dy < 0 ? d.dy * 0.06 : d.dy * HOLD);
      x.set(d.dx * 0.03);
      r.set(clamp(-d.dx * 0.014 * clamp(d.dy / TEAR, 0, 1), -2.4, 2.4));
    } else {
      const g = grip.get();
      y.set(d.by + d.dy - g * d.held);
      x.set(d.bx + d.dx * (1 - g * 0.97));
      r.set(clamp(d.dx * 0.035, -9, 9) * (1 - g) + r.get() * g);
    }
  };
  useMotionValueEvent(grip, "change", follow);
  const down = (e) => {
    if ((phase !== "printed" && phase !== "torn") || drag.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragged.current = false;
    [x, y, r, grip].forEach((m) => m.stop());
    grip.set(0);
    drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, bx: x.get(), by: phase === "torn" ? y.get() : 0, dx: 0, dy: 0, free: phase === "torn", held: 0 };
  };
  const move = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    d.dx = e.clientX - d.sx;
    d.dy = e.clientY - d.sy;
    if (Math.hypot(d.dx, d.dy) > 6) dragged.current = true;
    if (!d.free && d.dy > TEAR) {
      d.held = d.dy * (1 - HOLD);
      d.free = true;
      grip.set(1);
      if (reduce) grip.set(0);
      else animate(grip, 0, { type: "spring", duration: 0.32, bounce: 0.2 });
      tear();
    }
    follow();
  };
  const up = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    grip.stop();
    if (d.free) return settle(x.getVelocity(), y.getVelocity());
    [x, y, r].forEach((m) => animate(m, 0, { type: "spring", duration: 0.4, bounce: 0.3 }));
  };

  const action = { idle: "Print resume", printing: "Printing", printed: "Tear off", torn: "Print again", leaving: "Print again" }[phase];
  const press = () => {
    if (phase === "idle") print();
    else if (phase === "printed") {
      tear();
      settle(0, 260);
    } else if (phase === "torn") next();
  };
  const status = { idle: "Ready", printing: "Printing", printed: "Pull to tear", torn: "All yours", leaving: "Ready" }[phase];
  const label = failed ? "PDF not found" : ready ? status : "Loading";
  const out = phase === "printed" || phase === "torn";
  const cut = phase === "torn" || phase === "leaving";
  const mask = cut ? `${TEETH_UP} top/9px 51% repeat-x,${TEETH_DOWN} bottom/9px 51% repeat-x` : `${TEETH_DOWN} 50%/9px 100%`;

  return (
    <>
      <Section id="resume" title="Resume" index={1}>
        <div ref={root} className="relative mx-auto w-full max-w-[440px] select-none pb-10 mb-14 sm:mb-16">
          {/* Printer */}
          <motion.div
            className="relative rounded-[30px] bg-[linear-gradient(180deg,#2e2e2e,#171717_46%,#0a0a0a)] p-4 pb-9 text-[#ffffff] shadow-[inset_0_1.5px_0_rgba(255,255,255,0.38),inset_0_-3px_6px_rgba(0,0,0,0.4),0_30px_44px_-24px_rgba(0,0,0,0.6)]"
            animate={{ y: phase === "printing" && !reduce ? [0, 0.7, 0, 0.5, 0] : 0 }}
            transition={phase === "printing" ? { duration: 0.22, repeat: Infinity, ease: "linear" } : { duration: 0.1 }}
          >
            <div className="flex h-[74px] items-center justify-between rounded-[18px] bg-[#000000] px-4 shadow-[inset_0_2px_7px_rgba(0,0,0,0.9)]">
              <div>
                <p className="text-[12.5px] text-[#a3a3a3]">Resume</p>
                <motion.p className="text-[27px] font-semibold leading-8 tabular-nums text-[#ffffff]">{percent}</motion.p>
              </div>
              <p role="status" className="flex items-center gap-2 text-[13px] text-[#a3a3a3]">
                {label}
                <span aria-hidden className={`h-2 w-2 rounded-full ${phase === "printing" ? "animate-pulse bg-[#737373]" : "bg-[#ffffff]"}`} />
              </p>
            </div>

            <div className="mt-3 flex gap-1.5">
              <button type="button" onClick={() => setOpen(true)} className={KEY}>Expand</button>
              <a href={RESUME_URL} target="_blank" rel="noreferrer" className={KEY}>New tab</a>
              <a href={RESUME_URL} download className={KEY}>Download</a>
            </div>

            <button
              type="button"
              onClick={press}
              aria-disabled={phase === "printing" || phase === "leaving"}
              className="mt-3 h-[50px] w-full rounded-[15px] bg-[linear-gradient(180deg,#ffffff,#e5e5e5)] text-[15.5px] font-semibold text-[#0a0a0a] shadow-[inset_0_1px_0_#fff,0_3px_0_#000000] outline-none focus-visible:ring-2 focus-visible:ring-white active:translate-y-[2px]"
            >
              {action}
            </button>

            <div aria-hidden className="absolute inset-x-6 bottom-[13px] h-[11px] rounded-full bg-[#000000] shadow-[inset_0_2px_4px_#000,0_1px_0_rgba(255,255,255,0.22)]">
              {cut && <span className="absolute inset-x-[15px] top-[5px] h-[8px] bg-[#ffffff]" style={{ mask: `${TEETH_DOWN} 50%/9px 100%`, WebkitMask: `${TEETH_DOWN} 50%/9px 100%` }} />}
            </div>
          </motion.div>

          {/* Paper */}
          <div className="relative -mt-[19px] px-[29px]" style={{ clipPath: "inset(0 -80px -260px -80px)" }}>
            <motion.div
              role="group"
              aria-label="Resume"
              aria-hidden={!out}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onClick={() => out && !dragged.current && setOpen(true)}
              style={{ transform: paper, opacity: fade, transformOrigin: "50% 0%" }}
              className={`touch-pan-y will-change-transform ${out ? "cursor-pointer active:cursor-grabbing" : ""}`}
            >
              <div className="[filter:drop-shadow(0_1px_1px_rgba(40,30,10,0.2))_drop-shadow(0_16px_16px_rgba(40,30,10,0.2))]">
                {!cut && <span aria-hidden className="absolute inset-x-0 -top-12 h-[49px] bg-[#ffffff]" />}
                <div className="relative bg-white px-2 pb-6 pt-3" style={{ mask, WebkitMask: mask }}>
                  <div ref={sheet} className="min-h-[200px]">
                    <Document file={RESUME_URL} loading={null} error={null} onLoadSuccess={({ numPages }) => setPages(numPages)} onLoadError={() => setFailed(true)}>
                      {width > 0 &&
                        Array.from({ length: pages }, (_, i) => (
                          <Page key={i} pageNumber={i + 1} width={width} renderTextLayer={false} renderAnnotationLayer={false} onRenderSuccess={i === 0 ? () => setReady(true) : undefined} />
                        ))}
                    </Document>
                  </div>
                  {/* Touch devices tear from this strip, so the page still scrolls elsewhere */}
                  <p className={`pt-3 text-center text-[12px] text-[#6b6a66] ${phase === "printed" ? "touch-none" : ""}`}>{cut ? "Thanks for reading" : "Drag down here to tear"}</p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </Section>

      <ResumeModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}