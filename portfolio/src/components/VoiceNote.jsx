"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

// Characters used to draw the mound, lightest to heaviest.
const TIERS = [".,:;~-=+'", "()/|1?ijltfrxvnuczj", "JUYXCLQ0Zmwqpdbkhao", "*#%&8$BMW@"];
const pick = (v) => {
  const t = TIERS[v < 0.12 ? 0 : v < 0.38 ? 1 : v < 0.62 ? 2 : 3];
  return t[(Math.random() * t.length) | 0];
};
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const FLIGHT = 520; // ms a word's particles spend in the air
const CANVAS_H = 190;

// Spoken only on their own ("show projects"), so normal sentences never trigger them.
const COMMANDS = [
  [/^(show|open|go to)?\s*(the |your |my )?projects?$/, "projects"],
  [/^(show|open|go to)?\s*(the |your )?contact$/, "contact"],
  [/^(go to |scroll to |back to )?(the )?top$/, "top"],
  [/^clear( it| all)?$/, "clear"],
];
const commandFor = (said) => {
  const s = said.toLowerCase().replace(/[.!?,]/g, "").trim();
  return COMMANDS.find(([re]) => re.test(s))?.[1];
};

const ERRORS = {
  "not-allowed": "Mic access is blocked. You can type instead.",
  "service-not-allowed": "Voice isn't available here. You can type instead.",
  "audio-capture": "No microphone found. You can type instead.",
  "no-speech": "I didn't hear anything. Tap and try again.",
  network: "Voice needs an internet connection.",
};

export default function VoiceNote({
  email = "", // your address: turns on the "Send to me" button
  lang = "en-IN",
  onTranscript,
  className = "",
}) {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [typing, setTyping] = useState(false);
  const [supported, setSupported] = useState(true);
  const [note, setNote] = useState("");

  const cardRef = useRef(null);
  const canvasRef = useRef(null);
  const scrollRef = useRef(null);
  const wordRefs = useRef([]);
  const recRef = useRef(null);
  const shown = useRef(0);
  const fx = useRef({ on: false, env: 0, kick: 0, parts: [], raf: 0 });

  const words = text.trim() ? text.trim().split(/\s+/) : [];

  useEffect(() => {
    setSupported(!!(window.SpeechRecognition || window.webkitSpeechRecognition));
    return () => {
      recRef.current?.abort();
      cancelAnimationFrame(fx.current.raf);
    };
  }, []);

  /* ---------- canvas: runs only while there is something to draw ---------- */
  const animate = () => {
    const f = fx.current;
    if (f.raf) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const draw = (now) => {
      const w = cardRef.current.clientWidth;
      const h = CANVAS_H;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      f.env += ((f.on ? 1 : 0) - f.env) * 0.08;
      f.kick *= 0.93; // each new word makes the mound jump
      const t = now / 1000;
      const cx = w * (0.5 + 0.035 * Math.sin(t * 0.9));
      const loud = 0.55 + 0.12 * Math.sin(t * 8.3) * Math.sin(t * 2.9) + 0.45 * f.kick;

      ctx.font = "500 8px ui-monospace, Menlo, Consolas, monospace";
      ctx.textAlign = "center";
      for (let x = 6; x < w - 4; x += 6) {
        const d = (x - cx) / (w * 0.22);
        const top = f.env * 58 * loud * Math.exp(-d * d);
        for (let y = 0; y < top; y += 8) {
          const level = clamp((top - y) / 30 + 0.15);
          ctx.fillStyle = `rgba(244,244,244,${0.2 + 0.8 * level})`;
          ctx.fillText(pick(level), x, h - 4 - y);
        }
      }

      // particles stream from the mound to where each word lands
      f.parts = f.parts.filter((p) => now - p.born < p.dur);
      ctx.fillStyle = "#f4f4f4";
      for (const p of f.parts) {
        const u = (now - p.born) / p.dur;
        if (u < 0) continue;
        const q = 1 - (1 - u) ** 3;
        const a = 1 - q;
        const x = a * a * p.x0 + 2 * a * q * p.mx + q * q * p.x1;
        const y = a * a * p.y0 + 2 * a * q * p.my + q * q * p.y1;
        ctx.globalAlpha = 1 - u * u;
        ctx.fillRect(x, y, 2, 2);
      }
      ctx.globalAlpha = 1;

      if (!reduced && (f.on || f.env > 0.02 || f.parts.length)) {
        f.raf = requestAnimationFrame(draw);
      } else {
        if (!f.on) ctx.clearRect(0, 0, w, h);
        f.raf = 0;
      }
    };
    f.raf = requestAnimationFrame(draw);
  };

  // Launch particles toward words that have just appeared.
  useLayoutEffect(() => {
    const from = shown.current;
    shown.current = words.length;
    if (words.length <= from || !listening) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;

    const f = fx.current;
    const box = canvasRef.current.getBoundingClientRect();
    const now = performance.now();
    f.kick = 1;
    for (let i = from; i < words.length; i++) {
      const r = wordRefs.current[i]?.getBoundingClientRect();
      if (!r) continue;
      for (let k = 0; k < 14; k++) {
        const x0 = box.width / 2 + (Math.random() - 0.5) * 70;
        const y0 = box.height - 20 - Math.random() * 25;
        const x1 = r.left - box.left + Math.random() * r.width;
        const y1 = r.top - box.top + Math.random() * r.height;
        f.parts.push({
          x0, y0, x1, y1,
          mx: (x0 + x1) / 2 + (Math.random() - 0.5) * 60,
          my: Math.min(y0, y1) - Math.random() * 30,
          born: now + (i - from) * 60,
          dur: FLIGHT + Math.random() * 180,
        });
      }
    }
    animate();
  }, [words.length]);

  /* ---------- speech ---------- */
  const runCommand = (cmd) => {
    if (cmd === "clear") return clear();
    stop();
    if (cmd === "top") return window.scrollTo({ top: 0, behavior: "smooth" });
    const el = document.getElementById(cmd);
    if (el) el.scrollIntoView({ behavior: "smooth" });
    else setNote(`There is no "${cmd}" section on this page.`);
  };

  const start = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    const base = text.trim(); // keep what was already said or typed
    const done = new Set();
    let latest = base;

    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = !/Android/i.test(navigator.userAgent); // Android repeats words in continuous mode

    rec.onresult = (event) => {
      if (recRef.current !== rec) return;
      const said = [base];
      let command;
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        const phrase = result[0].transcript.trim();
        const cmd = commandFor(phrase);
        if (cmd && result.isFinal) {
          if (!done.has(i)) command = cmd;
          done.add(i);
        } else said.push(phrase);
      }
      latest = said.filter(Boolean).join(" ");
      setText(latest);
      if (command) runCommand(command);
    };
    rec.onerror = (e) => {
      if (recRef.current === rec && e.error !== "aborted") {
        setNote(ERRORS[e.error] || "Voice input stopped. Please try again.");
      }
    };
    rec.onend = () => {
      if (recRef.current !== rec) return;
      recRef.current = null;
      fx.current.on = false;
      setListening(false);
      if (latest && latest !== base) onTranscript?.(latest);
    };

    recRef.current = rec;
    setNote("");
    setTyping(false);
    setListening(true);
    fx.current.on = true;
    animate();
    rec.start();
  };

  const stop = () => recRef.current?.stop();

  const clear = () => {
    recRef.current?.abort();
    recRef.current = null;
    fx.current.on = false;
    fx.current.parts = [];
    setListening(false);
    setText("");
    setNote("");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setNote("Copied.");
    } catch {
      setNote("Couldn't copy. Select the text instead.");
    }
  };

  const send = () => {
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(
      "A note from your portfolio"
    )}&body=${encodeURIComponent(text)}`;
  };

  const showTextarea = !listening && (typing || !supported);
  const pill =
    "cursor-pointer rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:bg-white/10";

  return (
    <div className={`w-full ${className}`}>
      <div
        ref={cardRef}
        className="relative mx-auto max-w-[440px] overflow-hidden rounded-[22px] bg-[#1b1b1b] text-left text-[#f4f4f4] shadow-xl"
      >
        <div ref={scrollRef} className="h-[108px] overflow-y-auto px-[18px] pt-4">
          {showTextarea ? (
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label="Your message"
              placeholder="Type your message"
              className="h-full w-full resize-none bg-transparent text-base leading-6 outline-none placeholder:text-neutral-500"
            />
          ) : words.length ? (
            <p className="text-[15px] leading-6" aria-live="polite">
              {words.map((word, i) => (
                <React.Fragment key={i}>
                  <span
                    ref={(el) => (wordRefs.current[i] = el)}
                    className="vn-word inline-block"
                    style={{ animationDelay: listening ? `${FLIGHT - 150}ms` : "0ms" }}
                  >
                    {word}
                  </span>{" "}
                </React.Fragment>
              ))}
            </p>
          ) : (
            <p className="text-[15px] text-neutral-500">
              {listening ? "Listening…" : "Tap the mic and leave me a note"}
            </p>
          )}
        </div>

        {/* mound area */}
        <div className="h-[82px]" />
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 w-full"
          style={{ height: CANVAS_H }}
        />

        {supported && (
          <button
            type="button"
            onClick={listening ? stop : start}
            aria-label={listening ? "Stop listening" : "Start speaking"}
            className="absolute bottom-4 right-4 grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-[#333] hover:bg-[#3f3f3f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            {listening ? (
              <span className="h-3 w-3 rounded-[3px] bg-white" />
            ) : (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <rect x="9" y="2.5" width="6" height="12" rx="3" />
                <path d="M5 11a7 7 0 0 0 14 0M12 18v3.5" />
              </svg>
            )}
          </button>
        )}
      </div>

      <div className="mx-auto mt-3 flex min-h-[32px] max-w-[440px] flex-wrap justify-center gap-2 text-neutral-900">
        {!listening && (
          <>
            {supported && (
              <button type="button" className={`${pill} bg-neutral-900`} onClick={() => setTyping((v) => !v)}>
                {typing ? "Done" : text ? "Edit" : "Type instead"}
              </button>
            )}
            {text.trim() && (
              <>
                <button type="button" className={`${pill} bg-neutral-900`} onClick={copy}>Copy</button>
                <button type="button" className={`${pill} bg-neutral-900`} onClick={clear}>Clear</button>
                {email && (
                  <button type="button" className={`${pill} bg-neutral-900`} onClick={send}>Send to me →</button>
                )}
              </>
            )}
          </>
        )}
      </div>

      <p role="status" className="mt-2 text-center text-xs text-neutral-500">
        {note || (supported ? 'Or say "show projects".' : "Voice isn't supported in this browser.")}
      </p>

      <style>{`
        .vn-word { animation: vn-in .4s ease-out both; }
        @keyframes vn-in { from { opacity: 0; filter: blur(6px); transform: translateY(4px) } to { opacity: 1; filter: blur(0); transform: none } }
        @media (prefers-reduced-motion: reduce) { .vn-word { animation: none } }
      `}</style>
    </div>
  );
}