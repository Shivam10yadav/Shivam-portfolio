import React, {
  Children,
  cloneElement,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  FaBook,
  FaGithub,
  FaHome,
  FaInstagram,
  FaLinkedin,
  FaMicrophone,
  FaMoon,
  FaSun,
  FaTwitter,
} from "react-icons/fa";

/* ---------------------------------------------------------------------------
 * Dock — everything in one file.
 * Usage:  <Dock theme={theme} toggleTheme={toggleTheme} />
 *
 * Desktop: unchanged (magnifying dock).
 * Phone / touch (<= 640px wide or coarse pointer): a slim, flat pill —
 * smaller icons, no magnify, no hover tooltips, safe-area aware, and it can
 * never be wider than the screen.
 * ------------------------------------------------------------------------- */

// desktop
const BASE_SIZE = 40; // icon size when the mouse is far away
const MAGNIFICATION = 72; // icon size when the mouse is right on it
const DISTANCE = 120; // how far the magnify effect reaches (px)
const PANEL_HEIGHT = 64;
// mobile
const M_BASE_SIZE = typeof window !== "undefined" && window.innerWidth < 360 ? 30 : 34;
const M_PANEL_HEIGHT = 48;

const SPRING = { mass: 0.1, stiffness: 150, damping: 12 };
const COMPACT_QUERY = "(max-width: 640px), (pointer: coarse)";

const DockContext = createContext(null);

function useDock() {
  const ctx = useContext(DockContext);
  if (!ctx) throw new Error("DockBar parts must be used inside <DockBar>");
  return ctx;
}

function useCompact() {
  const [compact, setCompact] = useState(
    () => typeof window !== "undefined" && window.matchMedia(COMPACT_QUERY).matches
  );
  useEffect(() => {
    const mq = window.matchMedia(COMPACT_QUERY);
    const sync = () => setCompact(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return compact;
}

function DockBar({ children, className = "", compact }) {
  const mouseX = useMotionValue(Infinity);
  const isHovered = useMotionValue(0);

  const base = compact ? M_BASE_SIZE : BASE_SIZE;
  const mag = compact ? M_BASE_SIZE : MAGNIFICATION;
  const panel = compact ? M_PANEL_HEIGHT : PANEL_HEIGHT;

  // outer wrapper grows upward while hovering so magnified icons have room
  const maxHeight = useMemo(
    () => (compact ? M_PANEL_HEIGHT : Math.max(128, MAGNIFICATION + MAGNIFICATION / 2 + 4)),
    [compact]
  );
  const heightRow = useTransform(isHovered, [0, 1], [panel, maxHeight]);
  const height = useSpring(heightRow, SPRING);

  const ctx = useMemo(
    () => ({ mouseX, compact, base, mag }),
    [mouseX, compact, base, mag]
  );

  return (
    <motion.div
      style={{ height, scrollbarWidth: "none" }}
      className="mx-2 flex max-w-full items-end"
    >
      <motion.div
        onMouseMove={({ pageX }) => {
          if (compact) return;
          isHovered.set(1);
          mouseX.set(pageX);
        }}
        onMouseLeave={() => {
          isHovered.set(0);
          mouseX.set(Infinity);
        }}
        style={{ height: panel }}
        className={`mx-auto flex w-fit max-w-full items-end ${
          compact ? "gap-1 px-2 pb-[7px]" : "gap-3 px-4 pb-3"
        } ${className}`}
        role="toolbar"
        aria-label="Quick links"
      >
        <DockContext.Provider value={ctx}>{children}</DockContext.Provider>
      </motion.div>
    </motion.div>
  );
}

function DockItem({ children, href, onClick, label }) {
  const ref = useRef(null);
  const { mouseX, compact, base, mag } = useDock();
  const isHovered = useMotionValue(0);

  // distance between the mouse and the center of this item
  const mouseDistance = useTransform(mouseX, (val) => {
    const rect = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - rect.x - rect.width / 2;
  });

  const widthTransform = useTransform(
    mouseDistance,
    [-DISTANCE, 0, DISTANCE],
    [base, mag, base]
  );
  const width = useSpring(widthTransform, SPRING);

  const Comp = href ? motion.a : motion.button;
  const extra = href
    ? {
        href,
        ...(href.startsWith("http")
          ? { target: "_blank", rel: "noopener noreferrer" }
          : {}),
      }
    : { type: "button", onClick };

  return (
    <Comp
      ref={ref}
      aria-label={label}
      style={{ width }}
      onHoverStart={() => !compact && isHovered.set(1)}
      onHoverEnd={() => isHovered.set(0)}
      onFocus={() => !compact && isHovered.set(1)}
      onBlur={() => isHovered.set(0)}
      whileTap={compact ? { scale: 0.88 } : undefined}
      className={`relative inline-flex aspect-square shrink-0 items-center justify-center rounded-full text-neutral-600 dark:text-neutral-300 ${
        compact
          ? "bg-transparent active:bg-neutral-200/70 dark:active:bg-neutral-700/60"
          : "bg-neutral-100 dark:bg-neutral-800"
      }`}
      {...extra}
    >
      {/* DockLabel / DockIcon receive width + isHovered from here */}
      {Children.map(children, (child) =>
        cloneElement(child, { width, isHovered })
      )}
    </Comp>
  );
}

function DockLabel({ children, isHovered }) {
  const { compact } = useDock();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const unsubscribe = isHovered.on("change", (v) => setVisible(v === 1));
    return () => unsubscribe();
  }, [isHovered]);

  // no hover tooltips on touch screens (they'd stick after a tap)
  if (compact) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 0 }}
          animate={{ opacity: 1, y: -10 }}
          exit={{ opacity: 0, y: 0 }}
          transition={{ duration: 0.2 }}
          style={{ x: "-50%" }}
          role="tooltip"
          className="pointer-events-none absolute -top-6 left-1/2 w-fit whitespace-pre rounded-md border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-xs text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function DockIcon({ children, width }) {
  const { compact } = useDock();
  // desktop: icon is half the bubble; mobile: a bit larger since the bubble is smaller
  const ratio = compact ? 0.56 : 0.5;
  const iconWidth = useTransform(width, (val) => val * ratio);
  return (
    <motion.div
      style={{ width: iconWidth }}
      className="flex items-center justify-center"
    >
      {children}
    </motion.div>
  );
}

/* ------------------------------ the actual dock ---------------------------- */

const LINKS = [
  { Icon: FaHome, label: "Home", href: "#" },
  { Icon: FaBook, label: "Resume", href: "#resume" },
  { Icon: FaGithub, label: "GitHub", href: "https://github.com/Shivam10yadav/" },
  {
    Icon: FaLinkedin,
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/shivam10yadav/",
  },
  { Icon: FaTwitter, label: "X", href: "https://x.com/Y80Shivam" },
  {
    Icon: FaInstagram,
    label: "Instagram",
    href: "https://www.instagram.com/shivam05_10/",
  },
];

/* ------------------------------ voice control ------------------------------ */

const link = (label) => LINKS.find((l) => l.label === label).href;
const clean = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const scrollToEl = (el) => el.scrollIntoView({ behavior: "smooth", block: "start" });

// Finds a section by id, or by the text of its heading.
const goTo = (id, words, name) => () => {
  const el =
    document.getElementById(id) ||
    [...document.querySelectorAll("h1, h2, h3")].find((h) => words.test(h.textContent));
  if (!el) return `I couldn't find ${name} on this page`;
  scrollToEl(el);
  return `Showing ${name}`;
};

// window.open can be blocked for voice, so offer a tappable link if it is.
const openLink = (url, name) => () => {
  const tab = window.open(url, "_blank");
  if (!tab) return { message: `Tap to open ${name}`, url };
  tab.opener = null;
  return `Opening ${name}`;
};

const click = (selector) => {
  const el = document.querySelector(selector);
  el?.click();
  return !!el;
};
const clickText = (text) => {
  const el = [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === text);
  el?.click();
  return !!el;
};

/* Answers are taken from the text already on the page. No AI, no server. */

const text = (el) => (el?.textContent || "").replace(/\s+/g, " ").trim();
const onPage = (selector) =>
  [...document.querySelectorAll(selector)].filter((el) => !el.closest("[data-voice]"));
const unique = (list) => [...new Set(list)];

const projects = () =>
  onPage("#projects article").map((el) => ({
    el,
    name: text(el.querySelector("h3")),
    // the longest paragraph is the description
    about: [...el.querySelectorAll("p")].map(text).sort((a, b) => b.length - a.length)[0] || "",
    tags: [...el.querySelectorAll("li")].map(text),
  }));

const skills = () =>
  unique(onPage('[aria-label^="Add "], [aria-label^="Remove "]').map((el) => el.getAttribute("aria-label").replace(/^(Add|Remove) /, "")));

const STOP = new Set(
  "a an the is are am do does did you your i me my we of on in to for and or with what who which where when how why tell about give write describe explain find search list show can could please know have has any some this that it he she his her their portfolio shivam use used".split(" ")
);

// Picks the paragraph on the page that shares the most words with the question.
function searchPage(q) {
  const words = q.split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
  if (!words.length) return null;
  let best = null;
  onPage("h1, h2, h3, p, li").forEach((el) => {
    const content = text(el);
    const hits = words.filter((w) => content.toLowerCase().includes(w)).length;
    if (!hits) return;
    const score = hits * 1000 + Math.min(content.length, 400);
    if (!best || score > best.score) best = { el, content, score };
  });
  if (!best) return null;
  if (/^H/.test(best.el.tagName)) {
    const more = text(best.el.parentElement.querySelector("p"));
    if (more) return { ...best, content: `${best.content}: ${more}` };
  }
  return best;
}

function answerQuestion(q) {
  const all = projects();
  const project = all.find((p) => p.name && clean(q).includes(clean(p.name)));
  if (project) {
    if (/\b(tech|stack|built|made|use|uses)\b/.test(q)) return `${project.name} uses ${project.tags.join(", ")}.`;
    return `${project.name}: ${project.about} Built with ${project.tags.join(", ")}.`;
  }

  const skill = skills().find((s) => ` ${q} `.includes(` ${s.toLowerCase()} `));
  if (skill) {
    const used = all.filter((p) => p.tags.some((t) => clean(t).startsWith(clean(skill)))).map((p) => p.name);
    return `${skill} is in the tech stack.${used.length ? ` Used in ${used.join(", ")}.` : ""}`;
  }

  if (/\bprojects?\b/.test(q) && all.length) return `Projects: ${all.map((p) => p.name).join(", ")}.`;
  if (/\b(skills?|stack|technolog\w*|tech)\b/.test(q) && skills().length) return `Skills: ${skills().join(", ")}.`;

  if (/\b(email|mail)\b/.test(q)) {
    const mail = onPage('a[href^="mailto:"]')[0]?.getAttribute("href").slice(7).split("?")[0];
    return mail && !mail.endsWith("@example.com") ? mail : "No email is listed on this page yet.";
  }
  const social = LINKS.find((l) => l.href.startsWith("http") && ` ${q} `.includes(` ${l.label.toLowerCase()} `));
  if (social) return social.href;
  if (/\b(contact|reach|hire)\b/.test(q)) return `LinkedIn: ${link("LinkedIn")}\nGitHub: ${link("GitHub")}`;

  if (/\b(who|yourself|about you|about me)\b/.test(q)) {
    const about = document.getElementById("about");
    const intro = about ? text(about) : [onPage("h1")[0], onPage("h1 ~ p")[0]].map(text).filter(Boolean).join(". ");
    if (intro) return intro;
  }

  const found = searchPage(q);
  if (!found) return null;
  scrollToEl(found.el);
  return found.content;
}

// "click build all", "open live demo": press any button or link by its visible name.
function pressByName(name) {
  const wanted = clean(name);
  if (!wanted) return null;
  const all = onPage("a, button").filter((el) => el.offsetParent);
  const names = (el) => [el.getAttribute("aria-label"), el.textContent].map((n) => clean(n || ""));
  const el =
    all.find((b) => names(b).includes(wanted)) ||
    (wanted.length > 3 ? all.find((b) => names(b).some((n) => n.includes(wanted))) : null);
  if (!el) return null;
  scrollToEl(el);
  el.click();
  return `Clicked ${text(el) || el.getAttribute("aria-label")}`;
}

let tourTimer;
const stopTour = () => clearInterval(tourTimer);
function startTour() {
  stopTour();
  const sections = onPage("section, [id=projects], [id=contact]");
  if (!sections.length) return "There are no sections to tour";
  let i = 0;
  const next = () => (i < sections.length ? scrollToEl(sections[i++]) : stopTour());
  next();
  tourTimer = setInterval(next, 3500);
  return 'Touring the page. Say "stop" to end.';
}

function stepSection(direction) {
  const sections = onPage("section");
  const list = direction > 0 ? sections : [...sections].reverse();
  const el = list.find((s) => direction * s.getBoundingClientRect().top > 40);
  if (!el) return direction > 0 ? "That was the last section" : "That's the first section";
  scrollToEl(el);
  return direction > 0 ? "Next section" : "Previous section";
}

const copyText = (value, label) => {
  navigator.clipboard?.writeText(value).catch(() => {});
  return `Copied ${label}`;
};

const HELP = [
  "Go: projects, contact, about, next section, scroll down, top, tour",
  "Open: GitHub, LinkedIn, X, Instagram, resume, any project demo",
  "Stack: add React, remove Docker, build all, reset stack",
  "Ask: what is QueueLess, do you know MongoDB, what are your skills",
  "Other: dark mode, copy, read it, stop, copy link, print, click <button name>",
].join("\n");

function runVoiceCommand(said, { isDark, toggleTheme, answer }) {
  const q = said.toLowerCase().replace(/[.!?,]/g, "").trim();
  const has = (re) => re.test(q);
  stopTour();

  if (has(/^(help|commands|what can (you|i) (do|say))/)) return { message: "Here's what I can do", answer: HELP };
  if (has(/^(stop|pause|quiet)/)) {
    window.speechSynthesis?.cancel();
    return "Stopped";
  }
  if (has(/^(close|bye|exit)$/)) return { message: "", close: true };
  if (has(/^read( it| that| this| the answer)?( aloud| out)?$/)) {
    if (!answer) return "Ask me something first";
    window.speechSynthesis?.cancel();
    window.speechSynthesis?.speak(new SpeechSynthesisUtterance(answer));
    return { message: "Reading it out", answer };
  }
  if (has(/^copy( it| that| this| the answer)?$/))
    return answer ? { message: copyText(answer, "the answer"), answer } : "Ask me something first";
  if (has(/\bcopy( the| this)? (link|url|page)\b/)) return copyText(window.location.href, "the page link");
  if (has(/\bshare\b/)) {
    if (!navigator.share) return copyText(window.location.href, "the page link");
    navigator.share({ url: window.location.href }).catch(() => {});
    return "Sharing";
  }
  if (has(/^print/)) return setTimeout(() => window.print(), 300), "Opening print";
  if (has(/\btour\b/)) return startTour();
  if (has(/\bnext( section)?\b/)) return stepSection(1);
  if (has(/\b(previous|back)( section)?\b/)) return stepSection(-1);

  // questions get a written answer
  const asked = q.replace(/^(hey |ok )?(can|could) you |^please /, "");
  if (/^(what|whats|what's|who|which|where|when|how|why|tell|do|does|did|is|are|have|has|give|write|describe|explain|find|search|list)\b/.test(asked)) {
    const found = answerQuestion(asked);
    return found ? { message: "Here's what I found", answer: found } : "I couldn't find that on this page";
  }
  if (/^(click|press|tap) /.test(asked))
    return pressByName(asked.replace(/^(click|press|tap) (on )?(the )?/, "")) || "I can't find that button";

  // tech stack: "add React", "remove Docker", "build all", "reset stack"
  if (has(/\bbuild (all|everything|my stack|the stack)\b/))
    return clickText("Build all") ? "Building the whole stack" : "The stack isn't available";
  if (has(/\b(reset|clear)( the| my)? stack\b/))
    return clickText("Reset") ? "Stack cleared" : "Nothing to clear";
  const tech = q.match(/^(add|remove) (.+)$/);
  if (tech) {
    const [, verb, name] = tech;
    const prefix = verb === "add" ? "Add " : "Remove ";
    const brick = [...document.querySelectorAll(`[aria-label^="${prefix}"]`)].find(
      (el) => clean(el.getAttribute("aria-label").slice(prefix.length)) === clean(name)
    );
    if (!brick) return `I can't ${verb} "${name}"`;
    scrollToEl(brick.closest(".grid") || brick);
    brick.click();
    return `${verb === "add" ? "Added" : "Removed"} ${name}`;
  }

  // projects by name: "show Reverto", "open QueueLess demo"
  const project = [...document.querySelectorAll("#projects article")].find((a) =>
    clean(q).includes(clean(a.querySelector("h3")?.textContent || "none"))
  );
  if (project) {
    const name = project.querySelector("h3").textContent;
    const demo = [...project.querySelectorAll("a")].find((a) => /live demo/i.test(a.textContent));
    if (has(/\b(demo|live|visit|launch)\b/))
      return demo ? openLink(demo.href, `${name} demo`)() : `${name} has no live demo yet`;
    scrollToEl(project);
    return `Showing ${name}`;
  }

  // theme
  if (has(/\b(dark|night)\b/)) {
    if (!isDark) toggleTheme();
    return "Dark mode on";
  }
  if (has(/\b(light|day) ?(mode|theme)?$/)) {
    if (isDark) toggleTheme();
    return "Light mode on";
  }
  if (has(/\b(theme|toggle)\b/)) {
    toggleTheme();
    return "Theme switched";
  }

  // contact
  if (has(/\b(message|email|mail|say hello)\b/)) {
    goTo("contact", /contact|build something/i, "contact")();
    return "Here's how to reach me";
  }

  // links
  if (has(/\b(github|git hub)\b/)) return openLink(link("GitHub"), "GitHub")();
  if (has(/\blinked ?in\b/)) return openLink(link("LinkedIn"), "LinkedIn")();
  if (has(/\b(twitter|open x)\b/)) return openLink(link("X"), "X")();
  if (has(/\binstagram\b/)) return openLink(link("Instagram"), "Instagram")();
  if (has(/\b(resume|cv)\b/)) {
    const section = document.getElementById("resume");
    if (section) return scrollToEl(section), "Showing resume";
    return openLink("/resume.pdf", "resume")();
  }

  // sections
  if (has(/\b(project|projects|work)\b/)) return goTo("projects", /projects/i, "projects")();
  if (has(/\b(skill|skills|stack|tech)\b/)) return goTo("skills", /stack|skills|frontend/i, "skills")();
  if (has(/\babout\b/)) return goTo("about", /about/i, "about")();
  if (has(/\b(experience|education)\b/)) return goTo("experience", /experience|education/i, "experience")();
  if (has(/\b(contact|hire)\b/)) return goTo("contact", /contact|build something/i, "contact")();

  // scrolling
  const page = window.innerHeight * 0.8;
  if (has(/\b(top|home|start)\b/)) return window.scrollTo({ top: 0, behavior: "smooth" }), "Back to top";
  if (has(/\b(bottom|end)\b/))
    return window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" }), "Going to the end";
  if (has(/\bdown\b/)) return window.scrollBy({ top: page, behavior: "smooth" }), "Scrolling down";
  if (has(/\bup\b/)) return window.scrollBy({ top: -page, behavior: "smooth" }), "Scrolling up";

  // last resort: a button with that name, then any matching text
  const pressed = pressByName(q.replace(/^(open|show|go to) /, ""));
  if (pressed) return pressed;
  const found = answerQuestion(q);
  if (found) return { message: "Here's what I found", answer: found };
  return `I don't know "${said}" yet. Say "help".`;
}

const EXAMPLES = ["What projects?", "What are your skills?", "Tour", "Dark mode", "Help"];

function useVoice(theme, toggleTheme) {
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [reply, setReply] = useState(null);
  const rec = useRef(null);
  const timer = useRef(null);
  const [answer, setAnswer] = useState("");
  const theRest = useRef({});
  theRest.current = { isDark: theme === "dark", toggleTheme, answer };

  const stop = () => {
    const current = rec.current;
    rec.current = null;
    current?.abort();
    setListening(false);
  };
  // stop the mic and keep the panel open while the visitor types
  const hold = () => {
    clearTimeout(timer.current);
    stop();
  };
  const close = () => {
    stopTour();
    window.speechSynthesis?.cancel();
    clearTimeout(timer.current);
    stop();
    setOpen(false);
  };
  const closeLater = (ms) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(false), ms);
  };

  const run = (said) => {
    stop();
    setHeard(said);
    const result = runVoiceCommand(said, theRest.current);
    const next = typeof result === "string" ? { message: result } : result;
    if (next.close) return close();
    setReply(next);
    setAnswer(next.answer || "");
    clearTimeout(timer.current);
    // answers stay on screen until the visitor closes them
    if (!next.answer) closeLater(next.url ? 10000 : 3500);
  };

  const toggle = () => {
    if (listening) return close();
    clearTimeout(timer.current);
    setOpen(true);
    setHeard("");
    setReply(null);
    window.speechSynthesis?.cancel();

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return setReply({ message: "Voice isn't supported here. Type or tap a command." });

    const r = new SR();
    r.lang = "en-IN";
    r.interimResults = true;
    r.onresult = (e) => {
      if (rec.current !== r) return;
      const results = Array.from(e.results);
      const said = results.map((x) => x[0].transcript).join(" ").trim();
      setHeard(said);
      if (results[results.length - 1].isFinal) run(said);
    };
    r.onerror = (e) => {
      if (rec.current !== r) return;
      setReply({
        message: e.error === "not-allowed" ? "Mic access is blocked" : "I didn't catch that. Tap the mic again.",
      });
    };
    r.onend = () => {
      if (rec.current !== r) return;
      rec.current = null;
      setListening(false);
      closeLater(8000);
    };
    rec.current = r;
    setListening(true);
    try {
      r.start();
    } catch {
      rec.current = null;
      setListening(false);
      setReply({ message: "The mic is busy. Try again." });
    }
  };

  useEffect(
    () => () => {
      stopTour();
      clearTimeout(timer.current);
      rec.current?.abort();
    },
    []
  );

  return { open, listening, heard, setHeard, reply, answer, hold, toggle, close, run };
}

// Writes the answer into the field a few letters at a time.
function AnswerField({ value }) {
  const [shown, setShown] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setShown(value);
    let n = 0;
    setShown("");
    const id = setInterval(() => {
      n += 3;
      setShown(value.slice(0, n));
      if (n >= value.length) clearInterval(id);
    }, 20);
    return () => clearInterval(id);
  }, [value]);

  return (
    <div className="mt-2">
      <textarea
        value={shown}
        onChange={(e) => setShown(e.target.value)}
        aria-label="Answer"
        rows={5}
        className="max-h-[35vh] w-full resize-none rounded-lg border border-neutral-200 bg-transparent p-2 text-sm leading-6 text-neutral-800 outline-none dark:border-neutral-700 dark:text-neutral-200"
      />
      <button
        type="button"
        onClick={() => {
          copyText(shown, "the answer");
          setCopied(true);
        }}
        className="text-xs font-medium text-neutral-500 underline"
      >
        {copied ? "Copied ✓" : "Copy"}
      </button>
    </div>
  );
}

function VoicePanel({ voice }) {
  return (
    <AnimatePresence>
      {voice.open && (
        <motion.div
          data-voice
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-auto mb-2 w-[min(92vw,22rem)] rounded-2xl border border-neutral-200 bg-white/95 p-4 shadow-lg backdrop-blur dark:border-neutral-800 dark:bg-neutral-900/95"
        >
          <div className="flex items-start justify-between gap-3">
            <form
              className="min-w-0 flex-1"
              onSubmit={(e) => {
                e.preventDefault();
                if (voice.heard.trim()) voice.run(voice.heard.trim());
              }}
            >
              <input
                value={voice.heard}
                onChange={(e) => voice.setHeard(e.target.value)}
                onFocus={voice.hold}
                aria-label="Ask or command"
                placeholder={voice.listening ? "Listening…" : "Speak or type, then Enter"}
                enterKeyHint="go"
                className="w-full bg-transparent text-base font-medium text-neutral-900 outline-none placeholder:text-neutral-400 dark:text-white"
              />
            </form>
            <button type="button" onClick={voice.close} aria-label="Close voice control" className="px-1 text-neutral-400">
              ✕
            </button>
          </div>

          <p role="status" className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            {voice.reply?.url ? (
              <a href={voice.reply.url} target="_blank" rel="noreferrer" className="font-semibold underline">
                {voice.reply.message} ↗
              </a>
            ) : (
              voice.reply?.message || 'Ask "what is QueueLess" or say "help"'
            )}
          </p>

          {voice.answer && <AnswerField value={voice.answer} />}

          <div className="mt-3 flex flex-wrap gap-1.5">
            {EXAMPLES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => voice.run(c)}
                className="rounded-full border border-neutral-200 px-2.5 py-1 text-xs text-neutral-600 dark:border-neutral-700 dark:text-neutral-300"
              >
                {c}
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function Dock({ theme, toggleTheme }) {
  const isDark = theme === "dark";
  const compact = useCompact();
  const voice = useVoice(theme, toggleTheme);

  return (
    // full-width fixed strip so framer's transforms never fight a tailwind translate
    <div
      className="pointer-events-none fixed inset-x-0 z-50 flex flex-col items-center"
      style={{ bottom: "max(env(safe-area-inset-bottom, 0px), 8px)" }}
    >
      <VoicePanel voice={voice} />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="pointer-events-auto max-w-full"
      >
        <DockBar
          compact={compact}
          className={`rounded-full border border-neutral-200 bg-white/90 backdrop-blur dark:border-neutral-800 dark:bg-neutral-900/90 ${
            compact ? "shadow-md" : "shadow-lg"
          }`}
        >
          {LINKS.map(({ Icon, label, href }) => (
            <DockItem key={label} href={href} label={label}>
              <DockLabel>{label}</DockLabel>
              <DockIcon>
                <Icon className="h-full w-full" />
              </DockIcon>
            </DockItem>
          ))}

          <DockItem onClick={voice.toggle} label="Voice control">
            <DockLabel>{voice.listening ? "Stop listening" : "Voice control"}</DockLabel>
            <DockIcon>
              <FaMicrophone className={`h-full w-full ${voice.listening ? "animate-pulse text-red-500" : ""}`} />
            </DockIcon>
          </DockItem>

          <div
            className={`w-px shrink-0 bg-neutral-200 dark:bg-neutral-700 ${
              compact ? "mb-[9px] h-4" : "mb-2 h-6"
            }`}
          />

          <DockItem onClick={toggleTheme} label="Toggle theme">
            <DockLabel>{isDark ? "Light mode" : "Dark mode"}</DockLabel>
            <DockIcon>
              {isDark ? (
                <FaSun className="h-full w-full" />
              ) : (
                <FaMoon className="h-full w-full" />
              )}
            </DockIcon>
          </DockItem>
        </DockBar>
      </motion.div>
    </div>
  );
}