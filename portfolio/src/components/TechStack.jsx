import React, { memo, useCallback, useLayoutEffect, useRef, useState } from "react";
import {
  FaReact, FaNodeJs, FaHtml5, FaPython, FaServer, FaShieldAlt,
} from "react-icons/fa";
import {
  SiJavascript, SiTailwindcss, SiRedux, SiReactrouter, SiFramer, SiExpress,
  SiSocketdotio, SiAxios, SiMongodb, SiMysql, SiFirebase, SiVercel, SiRender,
  SiGit, SiGithub, SiGithubactions, SiDocker,
} from "react-icons/si";

// [name, Icon, logo background, logo colour]
const GROUPS = [
  {
    title: "Frontend",
    brick: "#1d6fd8",
    edge: "#124c99",
    items: [
      ["React", FaReact, "#20232A", "#61DAFB"],
      ["JavaScript", SiJavascript, "#F7DF1E", "#111111"],
      ["HTML & CSS", FaHtml5, "#E34F26"],
      ["Tailwind", SiTailwindcss, "#0F172A", "#38BDF8"],
      ["Redux", SiRedux, "#764ABC"],
      ["Router", SiReactrouter, "#CA4245"],
      ["Framer", SiFramer, "#0055FF"],
    ],
  },
  {
    title: "Backend",
    brick: "#1f8a46",
    edge: "#125c2d",
    items: [
      ["Node.js", FaNodeJs, "#3C873A"],
      ["Express", SiExpress, "#111111"],
      ["Python", FaPython, "#306998", "#FFD43B"],
      ["REST API", FaServer, "#6366F1"],
      ["JWT Auth", FaShieldAlt, "#0F766E"],
      ["Socket.io", SiSocketdotio, "#010101"],
      ["Axios", SiAxios, "#5A29E4"],
    ],
  },
  {
    title: "Database & Cloud",
    brick: "#c93434",
    edge: "#8c2020",
    items: [
      ["MongoDB", SiMongodb, "#13AA52"],
      ["MySQL", SiMysql, "#00618A"],
      ["Firebase", SiFirebase, "#2B2B2B", "#FFCA28"],
      ["Vercel", SiVercel, "#000000"],
      ["Render", SiRender, "#0B0B0B", "#46E3B7"],
    ],
  },
  {
    title: "Tools & DevOps",
    brick: "#4b5563",
    edge: "#2b313b",
    items: [
      ["Git", SiGit, "#F05032"],
      ["GitHub", SiGithub, "#181717"],
      ["GH Actions", SiGithubactions, "#2088FF"],
      ["Docker", SiDocker, "#2496ED"],
    ],
  },
];

const ALL = GROUPS.flatMap(({ items, brick, edge }) =>
  items.map(([name, Icon, bg, fg = "#fff"]) => ({
    name, Icon, bg, fg, brick, edge,
    studs: name.length > 6 ? 4 : 3, // out of 12 across the tower
  }))
);
const BY_NAME = Object.fromEntries(ALL.map((t) => [t.name, t]));

// The "stud click" is generated in code, so there is no audio file to load.
let audio;
function playStud(adding = true) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  audio ||= new Ctx();
  if (audio.state === "suspended") audio.resume();

  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = "triangle";
  // A short falling "clack": higher when adding, lower when removing.
  osc.frequency.setValueAtTime(adding ? 900 : 560, now);
  osc.frequency.exponentialRampToValueAtTime(adding ? 220 : 140, now + 0.07);
  gain.gain.setValueAtTime(0.25, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  osc.connect(gain).connect(audio.destination);
  osc.start(now);
  osc.stop(now + 0.1);
}

function Studs({ count, color, edge }) {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-full flex">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="flex flex-1 justify-center">
          <span
            className="h-[7px] w-[62%] max-w-[20px] rounded-t-[4px]"
            style={{
              backgroundColor: color,
              boxShadow: `inset 0 2px 0 rgba(255,255,255,.35), inset -3px 0 0 ${edge}`,
            }}
          />
        </span>
      ))}
    </span>
  );
}

const brickStyle = (color, edge) => ({
  backgroundColor: color,
  boxShadow: `inset 0 1px 0 rgba(255,255,255,.35), inset 0 -5px 0 ${edge}, inset -1px 0 0 ${edge}`,
});

const Brick = memo(function Brick({ tech, onToggle, placed }) {
  const { name, Icon, bg, fg, brick, edge, studs } = tech;
  return (
    <button
      type="button"
      data-brick={name}
      data-placed={placed || undefined}
      onClick={() => onToggle(name)}
      aria-label={`${placed ? "Remove" : "Add"} ${name}`}
      className={`relative flex h-11 w-full min-w-0 cursor-pointer touch-manipulation items-center gap-1.5 rounded-[4px] px-1.5 pb-1 text-left ${placed ? "max-md:justify-center max-md:px-0" : ""} hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-400`}
      style={brickStyle(brick, edge)}
    >
      <Studs count={studs} color={brick} edge={edge} />
      <span
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md ring-1 ring-white/40"
        style={{ backgroundColor: bg }}
      >
        <Icon aria-hidden="true" size={15} style={{ color: fg }} />
      </span>
      <span className={`truncate text-[11px] font-semibold text-white sm:text-xs ${placed ? "max-md:hidden" : ""}`}>{name}</span>
    </button>
  );
});

export default function TechStack() {
  const [picked, setPicked] = useState([]);
  const rootRef = useRef(null);
  const before = useRef(new Map());

  // Remember where every brick is right before the layout changes.
  const snapshot = useCallback(() => {
    before.current = new Map(
      Array.from(rootRef.current.querySelectorAll("[data-brick]"), (el) => [
        el.dataset.brick,
        el.getBoundingClientRect(),
      ])
    );
  }, []);

  const toggle = useCallback((name) => {
    // A brick that is already on the tower has data-placed.
    playStud(!rootRef.current.querySelector(`[data-brick="${name}"][data-placed]`));
    snapshot();
    setPicked((list) =>
      list.includes(name) ? list.filter((n) => n !== name) : [...list, name]
    );
  }, [snapshot]);

  const setAll = (names) => {
    playStud(names.length > 0);
    snapshot();
    setPicked(names);
  };

  // Animate each moved brick from its old spot to its new one.
  // Only `transform` is animated, so the browser never re-lays out mid-flight.
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let order = 0;

    rootRef.current.querySelectorAll("[data-brick]").forEach((el) => {
      const from = before.current.get(el.dataset.brick);
      if (!from) return;
      el.getAnimations().forEach((a) => a.cancel());
      const to = el.getBoundingClientRect();
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;

      const jump = Math.hypot(dx, dy) > 90;
      const frames = jump
        ? [
            { transform: `translate(${dx}px, ${dy}px)` },
            { transform: `translate(${dx / 2}px, ${Math.min(dy, 0) - 50}px)`, offset: 0.45 },
            { transform: "translate(0, 0) scale(1.06, 0.9)", offset: 0.88 },
            { transform: "translate(0, 0)" },
          ]
        : [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }];

      el.style.zIndex = jump ? "30" : "";
      const animation = el.animate(frames, {
        duration: jump ? 520 : 220,
        delay: Math.min(order++ * 18, 360),
        easing: "cubic-bezier(.3,.7,.3,1)",
        fill: "backwards",
      });
      animation.onfinish = () => { el.style.zIndex = ""; };
    });
  }, [picked]);

  return (
    // Breaks out of the narrow column so both halves have room.
    <div ref={rootRef} className="relative left-1/2 w-[min(94vw,56rem)] -translate-x-1/2 select-none">
      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Parts tray */}
        <div className="space-y-5">
          {GROUPS.map((group) => (
            <section key={group.title}>
              <h3
                className="mb-3 text-sm font-semibold text-neutral-900 dark:text-white"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                {group.title}
              </h3>
              <div className="grid grid-cols-2 gap-x-2 gap-y-3 min-[360px]:grid-cols-3">
                {group.items.map(([name]) =>
                  picked.includes(name) ? (
                    // Empty slot keeps the tray from shifting under your cursor.
                    <button
                      key={name}
                      type="button"
                      onClick={() => toggle(name)}
                      aria-label={`Remove ${name}`}
                      className="h-11 min-w-0 cursor-pointer truncate rounded-[4px] border border-dashed border-neutral-300 px-2 text-[11px] text-neutral-500 dark:border-neutral-700"
                    >
                      {name}
                    </button>
                  ) : (
                    <Brick key={name} tech={BY_NAME[name]} onToggle={toggle} />
                  )
                )}
              </div>
            </section>
          ))}
        </div>

        {/* Build area */}
        <div className="order-first mx-auto flex w-full max-w-[22rem] flex-col self-start md:order-none md:sticky md:top-6">
          {/* col-reverse: base comes first in the DOM, so bricks cover its studs */}
          <div className="flex h-[12.5rem] flex-col-reverse md:h-[31rem]">
            <div
              className="relative flex h-14 shrink-0 items-center justify-between rounded-[4px] px-4 pb-1 text-neutral-900"
              style={brickStyle("#f5c518", "#b88f06")}
            >
              <Studs count={12} color="#f5c518" edge="#b88f06" />
              <span className="text-sm font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                My Stack
              </span>
              <span className="text-xs font-semibold tabular-nums" aria-live="polite">
                {picked.length} / {ALL.length}
              </span>
            </div>

            {/* wrap-reverse: bricks fill from the bottom up */}
            <div className="flex min-h-0 flex-1 flex-wrap-reverse content-start">
              {picked.map((name) => (
                <div
                  key={name}
                  // Phones: icon-only bricks, 8 per row. Wider screens: full names.
                  className="w-[12.5%] md:w-[var(--w)]"
                  style={{ "--w": `${(BY_NAME[name].studs / 12) * 100}%` }}
                >
                  <Brick tech={BY_NAME[name]} onToggle={toggle} placed />
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setAll([...picked, ...ALL.map((t) => t.name).filter((n) => !picked.includes(n))])}
              disabled={picked.length === ALL.length}
              className="cursor-pointer rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:cursor-default disabled:opacity-40 dark:bg-white dark:text-neutral-900"
            >
              Build all
            </button>
            <button
              type="button"
              onClick={() => setAll([])}
              disabled={picked.length === 0}
              className="cursor-pointer rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 disabled:cursor-default disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-300"
            >
              Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}