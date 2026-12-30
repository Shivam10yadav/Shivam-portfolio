"use client";

import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

/* A glass folder with tech logos fanned out of it.
   Mouse: hover spreads the fan, hover a logo or tag to lift it.
   Touch: opens when scrolled to the middle of the screen, tap a logo or tag to lift it. */

const THEMES = {
  dark: {
    ink: "#ffffff",
    chipBg: "rgba(36,36,36,.7)",
    chipBorder: "#282828",
    chipInk: "#9f9f9f",
    back: "linear-gradient(180deg,rgba(255,255,255,.035),rgba(255,255,255,.008) 60%)",
    backEdge: "rgba(255,255,255,.07)",
    front: "linear-gradient(160deg,rgba(255,255,255,.09),rgba(255,255,255,.015) 55%),rgba(12,12,12,.78)",
    frontEdge: ["rgba(255,255,255,.38)", "rgba(255,255,255,.1)", "rgba(255,255,255,0)"],
    glow: "rgba(255,255,255,.10)",
    pillBg: "rgba(0,0,0,.75)",
    pillBorder: "rgba(255,255,255,.08)",
    tileRing: "rgba(255,255,255,.14)",
    tileShadow: "rgba(0,0,0,.55)",
    focus: "rgba(255,255,255,.4)",
  },
  light: {
    ink: "#111111",
    chipBg: "rgba(255,255,255,.7)",
    chipBorder: "#e2e2e2",
    chipInk: "#6b6b6b",
    back: "linear-gradient(180deg,rgba(0,0,0,.05),rgba(0,0,0,.015) 60%)",
    backEdge: "rgba(0,0,0,.08)",
    front: "linear-gradient(160deg,rgba(255,255,255,.95),rgba(255,255,255,.55) 55%),rgba(240,240,238,.7)",
    frontEdge: ["rgba(255,255,255,1)", "rgba(0,0,0,.06)", "rgba(0,0,0,.04)"],
    glow: "rgba(60,44,255,.10)",
    pillBg: "rgba(255,255,255,.92)",
    pillBorder: "rgba(0,0,0,.08)",
    tileRing: "rgba(0,0,0,.08)",
    tileShadow: "rgba(0,0,0,.18)",
    focus: "rgba(0,0,0,.35)",
  },
};

const HEIGHT = 324;
const POCKET = 214;
const EASE = "cubic-bezier(.2,.8,.2,1)";

/* folder outlines: front pocket has its tab on the left, back plate on the right */
const pathL = (w, h, r, d, tw, s) =>
  `M0 ${r}A${r} ${r} 0 0 1 ${r} 0L${tw} 0C${tw + s * 0.55} 0 ${tw + s * 0.45} ${d} ${tw + s} ${d}L${w - r} ${d}A${r} ${r} 0 0 1 ${w} ${d + r}L${w} ${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}L${r} ${h}A${r} ${r} 0 0 1 0 ${h - r}Z`;
const pathR = (w, h, r, d, tw, s) => {
  const x = w - tw;
  return `M0 ${d + r}A${r} ${r} 0 0 1 ${r} ${d}L${x - s} ${d}C${x - s * 0.45} ${d} ${x - s * 0.55} 0 ${x} 0L${w - r} 0A${r} ${r} 0 0 1 ${w} ${r}L${w} ${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}L${r} ${h}A${r} ${r} 0 0 1 0 ${h - r}Z`;
};

export default function IconFolder({ title, items, theme = "dark" }) {
  const t = THEMES[theme];
  const gid = useId().replace(/:/g, "");
  const rootRef = useRef(null);
  const slotRef = useRef(null); // never moves, so scroll triggers stay steady
  const [width, setWidth] = useState(0);
  const [shown, setShown] = useState(false);
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(false);
  const [hi, setHi] = useState(null);
  const [reduced, setReduced] = useState(false);

  useLayoutEffect(() => {
    const el = rootRef.current;
    const ro = new ResizeObserver(() => setWidth(el.offsetWidth));
    ro.observe(el);
    setWidth(el.offsetWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = slotRef.current;
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    // pop in once
    const popIn = new IntersectionObserver(([e]) => e.isIntersecting && setShown(true), { threshold: 0.25 });
    popIn.observe(el);

    // touch screens have no hover, so scrolling does the opening
    let focus;
    if (window.matchMedia("(hover: none)").matches) {
      focus = new IntersectionObserver(
        ([e]) => {
          setOpen(e.isIntersecting);
          if (!e.isIntersecting) setHi(null);
        },
        { rootMargin: "-30% 0px -30% 0px" }
      );
      focus.observe(el);
    }

    // tapping anywhere else drops the lifted logo
    const outside = (e) => !el.contains(e.target) && setHi(null);
    document.addEventListener("pointerdown", outside);

    return () => {
      popIn.disconnect();
      focus?.disconnect();
      document.removeEventListener("pointerdown", outside);
    };
  }, []);

  /* fan geometry, sized from the real card width so 4 or 7 logos both fit */
  const n = items.length;
  const half = Math.max((n - 1) / 2, 1);
  const size = Math.round(Math.max(58, Math.min(84, width * 0.22)));
  const maxGap = n > 1 ? Math.max(0, (width - size - 16) / (n - 1)) : 0;
  const wide = open || hover || hi !== null;
  const gap = Math.min(wide ? 76 : 56, maxGap * (wide ? 1 : 0.78));
  const visible = shown || reduced;

  const mouseOnly = (fn) => (e) => e.pointerType === "mouse" && fn();
  const pick = (i) => (e) => {
    e.stopPropagation();
    // a mouse already lifts on hover; a finger taps once to lift, again to drop
    const touch = e.nativeEvent.pointerType !== "mouse";
    setHi((h) => (touch && h === i ? null : i));
  };
  const toggle = () => {
    setHi(null);
    setOpen((o) => !o);
  };

  return (
    <div ref={slotRef} className="w-full max-w-[420px] justify-self-center">
      <div
        ref={rootRef}
        role="button"
        tabIndex={0}
        aria-expanded={wide}
        aria-label={`${title}: ${items.map((item) => item.name).join(", ")}`}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggle();
          }
        }}
        onPointerEnter={mouseOnly(() => setHover(true))}
        onPointerLeave={mouseOnly(() => {
          setHover(false);
          setHi(null);
        })}
        className="relative isolate w-full cursor-pointer select-none outline-none [-webkit-tap-highlight-color:transparent] focus-visible:rounded-3xl focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-neutral-400"
        style={{
          height: HEIGHT,
          color: t.ink,
          fontFamily: "'Geist', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
          letterSpacing: "-0.03em",
          zIndex: wide ? 2 : undefined,
          opacity: visible ? 1 : 0,
          transform: visible ? (wide ? "translateY(-6px) scale(1.02)" : "none") : "translateY(34px) scale(.92)",
          transition: reduced ? "none" : `transform .9s ${EASE}, opacity .6s ease`,
        }}
      >
        {/* soft glow */}
        <div
          className="pointer-events-none absolute left-[8%] right-[8%] top-10 -z-10 h-[200px] rounded-full opacity-80 blur-[18px]"
          style={{ background: `radial-gradient(closest-side, ${t.glow}, transparent)` }}
        />

        {/* back plate */}
        {width > 0 && (
          <div
            className="absolute inset-x-0 bottom-0 top-[14px]"
            style={{ background: t.back, clipPath: `path('${pathR(width, HEIGHT - 14, 24, 24, Math.round(width * 0.4), 46)}')` }}
          >
            <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
              <path d={pathR(width, HEIGHT - 14, 24, 24, Math.round(width * 0.4), 46)} fill="none" stroke={t.backEdge} strokeWidth="2" />
            </svg>
          </div>
        )}

        {/* fanned logos */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {items.map(({ name, Icon, bg, fg = "#fff" }, i) => {
            const k = i - (n - 1) / 2;
            const arc = (k / half) ** 2 * 20;
            const y = arc - (wide ? 10 : 0);
            const rot = (k / half) * (wide ? 15 : 12);
            const active = hi === i;
            // lean the name label inward on the outer logos so it stays on screen
            const lean = k / half < -0.5 ? "-20%" : k / half > 0.5 ? "-80%" : "-50%";
            return (
              <div
                key={name}
                className="absolute left-1/2 top-[40px] rounded-[24%] [backface-visibility:hidden]"
                style={{
                  width: size,
                  height: size,
                  marginLeft: -size / 2,
                  zIndex: active ? 20 : undefined,
                  opacity: visible ? 1 : 0,
                  transform: visible ? `translate3d(${k * gap}px, ${y}px, 0) rotate(${rot}deg)` : `translate3d(${k * gap * 0.5}px, 80px, 0)`,
                  transition: reduced ? "none" : `transform ${wide ? 0.6 : 0.9}s ${EASE}, opacity .5s`,
                  transitionDelay: reduced ? "0s" : wide ? `${i * 0.04}s` : `${0.2 + i * 0.06}s`,
                }}
              >
                <div
                  className="pointer-events-auto relative h-full w-full rounded-[inherit]"
                  onPointerEnter={mouseOnly(() => setHi(i))}
                  onPointerLeave={mouseOnly(() => setHi((h) => (h === i ? null : h)))}
                  onClick={pick(i)}
                  style={{
                    transform: active ? `translateY(-24px) rotate(${-rot}deg) scale(1.12)` : hi !== null ? "scale(.96)" : "none",
                    filter: hi !== null && !active ? "saturate(.75) brightness(.85)" : "none",
                    transition: reduced ? "none" : `transform .45s ${EASE}, filter .3s ease`,
                  }}
                >
                  <div
                    className="grid h-full w-full place-items-center rounded-[inherit]"
                    style={{ background: bg, boxShadow: `0 14px 30px ${t.tileShadow}, 0 0 0 1px ${t.tileRing}` }}
                  >
                    <Icon size="52%" color={fg} />
                  </div>
                  <span
                    className="pointer-events-none absolute bottom-full mb-2 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium leading-4"
                    style={{
                      left: "50%",
                      background: t.pillBg,
                      borderColor: t.pillBorder,
                      color: t.ink,
                      opacity: active ? 1 : 0,
                      transform: `translateX(${lean}) translateY(${active ? 0 : 6}px)`,
                      transition: reduced ? "none" : `opacity .25s ease, transform .35s ${EASE}`,
                    }}
                  >
                    {name}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* glass front pocket */}
        {width > 0 && (
          <div
            className="absolute inset-x-0 bottom-0 overflow-hidden backdrop-blur-[18px] backdrop-saturate-150"
            style={{
              height: POCKET,
              background: t.front,
              clipPath: `path('${pathL(width, POCKET, 24, 24, Math.round(width * 0.42), 46)}')`,
              transform: wide ? "translateY(6px)" : "none",
              transition: reduced ? "none" : `transform .6s ${EASE}`,
            }}
          >
            <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
              <defs>
                <linearGradient id={`edge-${gid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor={t.frontEdge[0]} />
                  <stop offset=".35" stopColor={t.frontEdge[1]} />
                  <stop offset="1" stopColor={t.frontEdge[2]} />
                </linearGradient>
              </defs>
              <path d={pathL(width, POCKET, 24, 24, Math.round(width * 0.42), 46)} fill="none" stroke={`url(#edge-${gid})`} strokeWidth="2" />
            </svg>

            <h3 className="m-0 px-[18px] pt-[34px] text-lg font-medium leading-[26px]">{title}</h3>
            <div className="mx-[18px] mt-3 flex flex-wrap gap-1.5">
              {items.map(({ name }, i) => (
                <span
                  key={name}
                  onPointerEnter={mouseOnly(() => setHi(i))}
                  onPointerLeave={mouseOnly(() => setHi(null))}
                  onClick={pick(i)}
                  className="h-6 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs leading-5"
                  style={{
                    background: t.chipBg,
                    borderColor: hi === i ? t.focus : t.chipBorder,
                    color: hi === i ? t.ink : t.chipInk,
                    transition: "border-color .25s ease, color .25s ease",
                  }}
                >
                  {name}
                </span>
              ))}
            </div>

            {/* mini logo pill */}
            <span
              className="absolute bottom-3 right-3.5 flex h-[30px] items-center gap-1 rounded-full border px-1.5"
              style={{ background: t.pillBg, borderColor: t.pillBorder }}
              aria-hidden="true"
            >
              {items.map(({ name, Icon, bg, fg = "#fff" }) => (
                <span key={name} className="grid h-[18px] w-[18px] place-items-center rounded-[6px]" style={{ background: bg }}>
                  <Icon size={11} color={fg} />
                </span>
              ))}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}