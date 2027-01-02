import { useState } from "react";
import { motion } from "framer-motion";
import { FaArrowRight } from "react-icons/fa";
import LanyardBadge from "./LanyardBadge";

// Change this to your real email.
const EMAIL = "shivam10yadav05@gmail.com";

const links = [
  { label: "GitHub", handle: "Shivam10yadav", href: "https://github.com/Shivam10yadav/" },
  { label: "LinkedIn", handle: "shivam10yadav", href: "https://www.linkedin.com/in/shivam10yadav/" },
  { label: "X", handle: "@Y80Shivam", href: "https://x.com/Y80Shivam" },
  { label: "Resume", handle: "PDF", href: "/resume.pdf" },
];

const INK = "#b59a6c";
const CARD = "#e8dfcc";
const DARK = "#141312";
const ease = [0.22, 1, 0.36, 1];
const display = { fontFamily: "'Space Grotesk', 'Oswald', sans-serif" };

function Ornament({ style }) {
  const ring = Array.from({ length: 16 }, (_, i) => i * 22.5);
  return (
    <svg viewBox="-100 -100 200 200" fill="none" stroke={INK} strokeWidth="1.4" aria-hidden="true"
      style={{ position: "absolute", pointerEvents: "none", maxWidth: "none", ...style }}>
      {[96, 86, 60, 25].map((r) => <circle key={r} r={r} />)}
      {ring.map((a) => <ellipse key={a} cy="-73" rx="6.5" ry="12" transform={`rotate(${a})`} />)}
      {ring.map((a) => <circle key={"d" + a} cy="-91" r="1.8" fill={INK} transform={`rotate(${a + 11.25})`} />)}
      <circle r="6" fill={INK} />
    </svg>
  );
}

function FlipButton({ onClick, children }) {
  return (
    <button type="button" onClick={onClick}
      className="cursor-pointer text-[10px] font-semibold uppercase tracking-[0.22em] underline-offset-4 hover:underline focus-visible:underline">
      {children} ↻
    </button>
  );
}

export default function Contact() {
  const [showBack, setShowBack] = useState(false);
  const [copied, setCopied] = useState(false);
  const flip = () => setShowBack((v) => !v);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = "mailto:" + EMAIL;
    }
  };

  const front = (
    <div className="relative flex h-full flex-col px-6 pb-5 pt-12" style={{ color: DARK }}>
      <Ornament style={{ width: 250, right: -125, top: 10, opacity: 0.55 }} />
      <p className="relative text-[10px] font-semibold uppercase tracking-[0.25em]" style={{ color: "#7a6236" }}>
        Open to work
      </p>
      <p className="relative mt-3 text-[30px] font-bold uppercase leading-none" style={display}>
        Let's<br />build<br />something
      </p>

      <div className="relative -mx-6 -mb-5 mt-auto px-6 pb-5 pt-5" style={{ background: DARK, color: CARD, borderTopLeftRadius: 40 }}>
        <a href={"mailto:" + EMAIL} className="group flex items-center justify-between rounded-full px-5 py-3 text-sm font-semibold transition-transform hover:-translate-y-0.5"
          style={{ background: CARD, color: DARK }}>
          Say hello
          <FaArrowRight size={12} className="-rotate-45 transition-transform group-hover:translate-x-1" />
        </a>
        <a href={"mailto:" + EMAIL} className="mt-3 block truncate text-center font-mono text-xs underline-offset-4 hover:underline">
          {EMAIL}
        </a>
        <div className="mt-4 flex items-center justify-between" style={{ color: INK }}>
          <button type="button" onClick={copyEmail} aria-live="polite"
            className="cursor-pointer text-[10px] font-semibold uppercase tracking-[0.22em] underline-offset-4 hover:underline">
            {copied ? "Copied ✓" : "Copy email"}
          </button>
          <FlipButton onClick={flip}>My links</FlipButton>
        </div>
      </div>
    </div>
  );

  const back = (
    <div className="relative flex h-full flex-col px-6 pb-5 pt-12" style={{ color: DARK }}>
      <Ornament style={{ width: 210, right: -80, bottom: -70, opacity: 0.5 }} />
      <p className="text-2xl font-bold uppercase" style={display}>Find me</p>
      <nav className="relative mt-4">
        {links.map((l) => (
          <a key={l.label} href={l.href} target="_blank" rel="noreferrer"
            className="group flex items-center justify-between border-t py-2.5 last:border-b" style={{ borderColor: "rgba(20,19,18,0.18)" }}>
            <span>
              <span className="block text-lg font-semibold leading-tight transition-transform duration-300 group-hover:translate-x-1" style={display}>
                {l.label}
              </span>
              <span className="block font-mono text-[10px] opacity-60">{l.handle}</span>
            </span>
            <FaArrowRight size={13} className="-rotate-45 transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1" />
          </a>
        ))}
      </nav>
      <div className="relative mt-auto">
        <FlipButton onClick={flip}>Back to front</FlipButton>
      </div>
    </div>
  );

  return (
    <motion.section
      id="contact"
      className="mt-24"
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-100px" }}
    >
      <motion.div
        variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 1.1, ease } } }}
        className="h-px w-full origin-left bg-[#d4d4d4] dark:bg-[#262626]"
      />

      <div className="mt-10 grid items-center gap-10 lg:grid-cols-2">
        <motion.div
          variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { delay: 0.2, duration: 0.8, ease } } }}
        >
          <p className="font-mono text-sm uppercase tracking-[0.3em] text-[#737373] dark:text-[#a3a3a3]">Contact</p>
          <h2 className="mt-6 text-5xl font-bold leading-[1.05] tracking-tight text-[#0a0a0a] dark:text-white" style={display}>
            Let's build something
            <span className="block text-[#a3a3a3] dark:text-[#525252]">worth shipping.</span>
          </h2>
          <p className="mt-6 max-w-md leading-8 text-[#525252] dark:text-[#a3a3a3]">
            I'm looking for my first developer role. If you have an opportunity, a
            project, or a question, my inbox is open.
          </p>
          <p className="mt-4 font-mono text-xs text-[#737373]">Drag the badge. Tap it to flip.</p>
        </motion.div>

        <LanyardBadge
          front={front}
          back={back}
          showBack={showBack}
          onFlip={flip}
          cardWidth={264}
          height={740}
          inkColor={INK}
          cardColor={CARD}
          strapColor={DARK}
          className="rounded-3xl bg-[#f3efe6] dark:bg-[#24201b]"
        />
      </div>
    </motion.section>
  );
}