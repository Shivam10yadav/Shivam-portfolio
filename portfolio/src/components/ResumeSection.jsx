import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FaArrowRight, FaExpand, FaTimes, FaDownload } from "react-icons/fa";

const RESUME_URL = "/resume.pdf";
// #toolbar=0 hides the browser's PDF toolbar, FitH fits page width
const EMBED_URL = `${RESUME_URL}#toolbar=0&navpanes=0&view=FitH`;

/* ---------- Popup (floats over the site, backdrop click or Esc closes) ---------- */
function ResumeModal({ open, onClose }) {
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

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="resume-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-8 bg-neutral-900/50 dark:bg-black/70 backdrop-blur-sm"
        >
          <motion.div
            key="resume-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Resume"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.9, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 28, mass: 0.8 }}
            className="flex flex-col w-full max-w-4xl h-[88vh] rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-2xl"
          >
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12, duration: 0.25 }}
              className="flex items-center justify-between gap-3 px-4 sm:px-5 h-14 border-b border-neutral-200 dark:border-neutral-800 shrink-0"
            >
              <h3
                className="font-semibold text-neutral-900 dark:text-white"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                My Resume
              </h3>

              <div className="flex items-center gap-2">
                <a
                  href={RESUME_URL}
                  download
                  className="inline-flex items-center gap-2 rounded-full border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 text-sm font-medium px-4 py-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  <FaDownload size={11} />
                  <span className="hidden sm:inline">Download</span>
                </a>
                <motion.button
                  onClick={onClose}
                  aria-label="Close"
                  whileHover={{ rotate: 90, scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                  className="grid place-items-center h-8 w-8 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-900"
                >
                  <FaTimes size={12} />
                </motion.button>
              </div>
            </motion.div>

            <motion.iframe
              src={`${RESUME_URL}#view=FitH`}
              title="Resume (expanded)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.3 }}
              className="flex-1 w-full bg-neutral-100 dark:bg-neutral-950"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/* ---------- Section ----------
   `Section` is passed in from your page, so no import is needed here. */
export default function ResumeSection({ Section }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Section id="resume" title="Resume" index={1}>
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 sm:p-6 mb-14 sm:mb-16">
          {/* Header: text on top, buttons in one row below */}
          <div className="flex flex-col gap-4">
            <div>
              <h3
                className="font-semibold text-neutral-900 dark:text-white text-lg"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                My Resume
              </h3>
              <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1 max-w-md">
                A quick summary of my skills, projects, and education. Scroll
                through it here or expand it.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <motion.button
                onClick={() => setOpen(true)}
                whileHover={{ y: -2, scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex items-center gap-2 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-sm font-medium px-5 py-2.5"
              >
                Expand <FaExpand size={11} />
              </motion.button>

              <motion.a
                href={RESUME_URL}
                target="_blank"
                rel="noreferrer"
                whileHover={{ y: -2, scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex items-center gap-2 rounded-full border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 text-sm font-medium px-5 py-2.5"
              >
                New tab <FaArrowRight size={12} />
              </motion.a>

              <motion.a
                href={RESUME_URL}
                download
                whileHover={{ y: -2, scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex items-center gap-2 rounded-full border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 text-sm font-medium px-5 py-2.5"
              >
                Download
              </motion.a>
            </div>
          </div>

          {/* Short inline scrollable preview */}
          <div className="relative mt-5 rounded-xl border-2 border-neutral-900 dark:border-neutral-200 bg-neutral-100 dark:bg-neutral-950 overflow-hidden shadow-[4px_4px_0_0_rgba(23,23,23,1)] dark:shadow-[4px_4px_0_0_rgba(229,229,229,0.9)]">
            <object
              data={EMBED_URL}
              type="application/pdf"
              aria-label="Resume preview"
              className="block w-full h-[240px] sm:h-[280px]"
            >
              {/* Fallback for browsers that can't inline PDFs (e.g. some mobile) */}
              <div className="h-[240px] sm:h-[280px] grid place-items-center text-center px-6">
                <button
                  onClick={() => setOpen(true)}
                  className="text-sm underline text-neutral-900 dark:text-white"
                >
                  Preview not supported here. Tap to expand
                </button>
              </div>
            </object>

            <button
              onClick={() => setOpen(true)}
              aria-label="Expand resume"
              className="absolute top-3 right-5 grid place-items-center h-8 w-8 rounded-full bg-white/90 dark:bg-neutral-900/90 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 backdrop-blur hover:scale-105 transition-transform"
            >
              <FaExpand size={11} />
            </button>
          </div>
        </div>
      </Section>

      <ResumeModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}