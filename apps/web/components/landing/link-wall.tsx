"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Search } from "lucide-react";

// Synthetic example library for the demo. Not real user data.
const FILLER: [string, string][] = [
  ["Choose Boring Technology", "mcfunley.com"],
  ["The Twelve-Factor App", "12factor.net"],
  ["How to Write a Git Commit Message", "cbea.ms"],
  ["Falsehoods Programmers Believe About Time", "infiniteundo.com"],
  ["Things You Should Never Do, Part I", "joelonsoftware.com"],
  ["The Log: what every engineer should know", "linkedin.com"],
  ["Reflections on Trusting Trust", "cs.cmu.edu"],
  ["A Complete Guide to Flexbox", "css-tricks.com"],
  ["The Bitter Lesson", "incompleteideas.net"],
  ["Scaling Laws for Neural Language Models", "arxiv.org"],
  ["Notes on structured concurrency", "vorpus.org"],
  ["Every Layout", "every-layout.dev"],
  ["Writing an OS in Rust", "os.phil-opp.com"],
  ["Teach Yourself Programming in Ten Years", "norvig.com"],
  ["Simple Made Easy", "infoq.com"],
  ["Ask HN: What are you reading?", "news.ycombinator.com"],
  ["Reciprocal Rank Fusion", "uwaterloo.ca"],
  ["How to Take Smart Notes", "takesmartnotes.com"],
  ["The Missing Semester", "mit.edu"],
  ["Readings in Database Systems", "redbook.io"],
  ["Big Ball of Mud", "laputan.org"],
  ["Latency numbers every programmer should know", "gist.github.com"],
  ["The Cathedral and the Bazaar", "catb.org"],
  ["You Are Not Google", "bradfieldcs.com"],
  ["Parse, don't validate", "lexi-lambda.github.io"],
  ["Crafting Interpreters", "craftinginterpreters.com"],
  ["Use the Index, Luke", "use-the-index-luke.com"],
  ["Semantic Versioning 2.0.0", "semver.org"],
  ["What Color is Your Function?", "stuffwithstuff.com"],
  ["The Unreasonable Effectiveness of RNNs", "karpathy.github.io"],
  ["Hints for Computer System Design", "microsoft.com"],
  ["Efficient HNSW indexing, explained", "pinecone.io"],
];

const DEMOS = [
  {
    query: "essay saying one file is enough of a database",
    title: "Consider SQLite",
    domain: "wesleyac.com",
    summary:
      "Argues a single SQLite file can serve most web apps in production, with simpler operations and fewer moving parts than a client-server database.",
    tags: ["databases", "architecture"],
    score: "89%",
  },
  {
    query: "the paper where attention replaced recurrence",
    title: "Attention Is All You Need",
    domain: "arxiv.org",
    summary:
      "Introduces the Transformer, a sequence model built only on attention. Drops recurrence and convolution, and trains far faster in parallel.",
    tags: ["machine learning", "papers"],
    score: "92%",
  },
  {
    query: "why my tests pass then randomly fail",
    title: "Eradicating Non-Determinism in Tests",
    domain: "martinfowler.com",
    summary:
      "Catalogues the usual causes of flaky tests (shared state, async timing, remote services, the clock) and how to quarantine and fix each one.",
    tags: ["testing", "ci"],
    score: "87%",
  },
];

const ROWS = 22;
const PER_ROW = 7;
// Where each demo's chip sits in the wall: [row, index in row]
const SLOTS: [number, number][] = [
  [3, 1],
  [2, 2],
  [4, 1],
];

type Chip = { title: string; domain: string; demo?: number };

// ponytail: deterministic layout, rotate filler per row so neighbours differ
const WALL: Chip[][] = Array.from({ length: ROWS }, (_, r) => {
  const row: Chip[] = Array.from({ length: PER_ROW }, (_, i) => {
    const [title, domain] = FILLER[(r * 5 + i * 3) % FILLER.length];
    return { title, domain };
  });
  SLOTS.forEach(([sr, si], d) => {
    if (sr === r)
      row[si] = { title: DEMOS[d].title, domain: DEMOS[d].domain, demo: d };
  });
  return row;
});

const PITCH = 46;
const TYPE_MS = 38;
const HOLD_MS = 4200;

export function useLinkDemo() {
  const [demo, setDemo] = useState(0);
  const [typed, setTyped] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const full = DEMOS[demo].query.length;
    if (reduced) {
      setTyped(full);
      return;
    }
    const t =
      typed < full
        ? setTimeout(() => setTyped(typed + 1), typed === 0 ? 700 : TYPE_MS)
        : setTimeout(() => {
            setTyped(0);
            setDemo((demo + 1) % DEMOS.length);
          }, HOLD_MS);
    return () => clearTimeout(t);
  }, [demo, typed, reduced]);

  const full = DEMOS[demo].query.length;
  return {
    demo,
    query: DEMOS[demo].query.slice(0, typed),
    searching: typed > 0,
    found: typed === full,
    reduced,
  };
}

export function QueryField({
  query,
  reduced,
}: {
  query: string;
  reduced: boolean;
}) {
  return (
    <div
      aria-hidden
      className="flex items-start gap-3 min-h-12 py-3.5 px-4 rounded-xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 shadow-soft"
    >
      <Search className="w-4 h-4 mt-px shrink-0 text-surface-400" />
      <span className="font-mono text-[13px] leading-[18px] text-surface-800 dark:text-surface-200">
        {query || (
          <span className="text-surface-500 dark:text-surface-400">
            Search what it was about…
          </span>
        )}
        <span
          className={`inline-block align-[-3px] ml-px w-px h-4 bg-accent-500 ${reduced ? "" : "animate-caret"}`}
        />
      </span>
    </div>
  );
}

export function LinkWall({
  demo,
  searching,
  found,
}: {
  demo: number;
  searching: boolean;
  found: boolean;
}) {
  const wallRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{
    left: number;
    top: number;
    shift: number;
  } | null>(null);

  useLayoutEffect(() => {
    // offset* ignore transforms, so the row shift below doesn't feed back in
    const place = () => {
      const wall = wallRef.current;
      const chip = chipRefs.current[demo];
      if (!wall || !chip) return;
      const W = wall.clientWidth;
      // Rows are `relative`, so the chip's offsets are row-relative; add the row's own.
      const row = chip.offsetParent as HTMLElement;
      const x = row.offsetLeft + chip.offsetLeft;
      const y = row.offsetTop + chip.offsetTop;
      // Slide the target's row so the lit chip lands in the visible part of the wall:
      // right of the text column on desktop (left of it is masked out), on-screen on mobile.
      const minX = window.matchMedia("(min-width: 1024px)").matches
        ? W * 0.55
        : 16;
      const offRight = x + chip.offsetWidth > W - 16;
      const shift = x < minX || offRight ? x - minX : 0;
      const cardW = Math.min(368, W - 24);
      const left = Math.max(12, Math.min(x - shift, W - cardW - 12));
      // Snap the card to whole row pitches (36px chip + 10px gap) so its edges sit in gaps
      const card = cardRef.current;
      if (card) {
        card.style.minHeight = "";
        card.style.minHeight = `${Math.ceil(card.offsetHeight / PITCH) * PITCH}px`;
      }
      setPos({ left, top: y + chip.offsetHeight + 5, shift });
    };
    place();
    document.fonts?.ready.then(place); // chip widths change once web fonts land
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [demo]);

  const d = DEMOS[demo];

  return (
    <div
      ref={wallRef}
      aria-hidden
      className="relative h-full overflow-hidden wall-fade select-none"
    >
      <div className="flex flex-col gap-2.5 py-6">
        {WALL.map((row, r) => (
          <div
            key={r}
            className="relative flex gap-2.5 whitespace-nowrap transition-transform duration-700 ease-out-expo motion-reduce:transition-none"
            style={{
              marginLeft: `${((r * 37) % 5) * -0.9}rem`,
              transform:
                pos?.shift && SLOTS[demo][0] === r
                  ? `translateX(${-pos.shift}px)`
                  : undefined,
            }}
          >
            {row.map((chip, i) => {
              const lit = chip.demo === demo && found;
              const dim = searching && !lit;
              return (
                <div
                  key={i}
                  ref={
                    chip.demo !== undefined
                      ? (el) => {
                          chipRefs.current[chip.demo!] = el;
                        }
                      : undefined
                  }
                  className={`flex items-center gap-2 h-9 px-3.5 rounded-full border text-[13px] transition-[opacity,background-color,border-color,color,transform,box-shadow] duration-700 ease-out-expo motion-reduce:transition-none ${
                    lit
                      ? "bg-accent-500 border-accent-500 text-surface-950 shadow-lifted -translate-y-0.5 scale-[1.04]"
                      : "bg-white/70 dark:bg-surface-900/70 border-surface-200 dark:border-surface-800 text-surface-500 dark:text-surface-400"
                  } ${dim ? "opacity-30" : "opacity-100"}`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${lit ? "bg-surface-950" : "bg-surface-300 dark:bg-surface-700"}`}
                  />
                  <span className={lit ? "font-semibold" : ""}>
                    {chip.title}
                  </span>
                  <span
                    className={`font-mono text-[11px] ${lit ? "text-surface-900" : "text-surface-400 dark:text-surface-600"}`}
                  >
                    {chip.domain}
                  </span>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <p className="absolute bottom-3 right-4 px-2 py-0.5 rounded bg-surface-50/90 dark:bg-surface-950/90 font-mono text-[11px] text-surface-500 dark:text-surface-400">
        example library
      </p>

      <div
        ref={cardRef}
        key={demo}
        className={`absolute origin-top-left flex flex-col justify-center w-[min(23rem,calc(100%-1.5rem))] rounded-2xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 shadow-lifted p-5 transition-[opacity,transform,filter] duration-500 ease-out-expo motion-reduce:transition-none ${
          found && pos
            ? "opacity-100 translate-y-0 scale-100 blur-0"
            : "opacity-0 -translate-y-3 scale-95 blur-sm"
        }`}
        style={pos ? { left: pos.left, top: pos.top } : { left: 0, top: 0 }}
      >
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-display font-semibold text-lg leading-snug text-surface-900 dark:text-surface-100">
            {d.title}
          </p>
          <p className="font-mono text-[11px] tabular-nums text-accent-700 dark:text-accent-400 shrink-0">
            {d.score} match
          </p>
        </div>
        <p className="font-mono text-[11px] text-surface-500 dark:text-surface-400 mt-0.5">
          {d.domain}
        </p>
        <p className="text-sm leading-relaxed text-surface-600 dark:text-surface-300 mt-3">
          {d.summary}
        </p>
        <div className="flex gap-1.5 mt-4">
          {d.tags.map((t) => (
            <span
              key={t}
              className="px-2.5 py-1 rounded-md text-xs font-medium bg-sage-100 text-sage-700 dark:bg-sage-900 dark:text-sage-200"
            >
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
