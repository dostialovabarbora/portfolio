"use client";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { IndexItem } from "@/lib/content";
import { ToggleLoop, WorkWord } from "./Drawings";

type View = "covers" | "lines";
const ease = [0.22, 1, 0.36, 1] as const;

/* ---------- labels ---------- */
function Labels({ items, className = "" }: { items: string[]; className?: string }) {
  if (!items.length) return null;
  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`}>
      {items.map((s) => (
        <li
          key={s}
          className="label-pill whitespace-nowrap border border-ink px-[clamp(6px,0.46vw,8px)] py-[clamp(4px,0.35vw,6px)] font-display text-[clamp(12px,0.93vw,16px)] leading-[1.2] tracking-[-0.02em]"
        >
          {s}
        </li>
      ))}
    </ul>
  );
}

/* ---------- view toggle (Figma: covers / list icons, 40px, inactive at 24%) ---------- */
function CoversIcon() {
  return (
    <svg viewBox="0 0 40 40" className="size-full" fill="none" stroke="currentColor" strokeWidth={2.09} aria-hidden>
      <rect x="6.75" y="6.75" width="26.5" height="26.5" rx="2.8" />
      <path d="M20 6v28M6 20h28" />
    </svg>
  );
}
function LinesIcon() {
  return (
    <svg viewBox="0 0 40 40" className="size-full" fill="none" stroke="currentColor" strokeWidth={2.09} aria-hidden>
      <rect x="6.75" y="6.75" width="26.5" height="26.5" rx="2.8" />
      <path d="M6 13.5h28M6 20h28M6 26.5h28" />
    </svg>
  );
}

function ViewButton({ label, active, onClick, children }: { label: string; active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className="relative size-8 transition-opacity duration-300 hover:!opacity-100"
      style={{ opacity: active ? 1 : 0.24 }}
    >
      {children}
      {active ? (
        // The loop is flipped vertically in Figma; keyed so it redraws on every switch.
        <ToggleLoop key={label} className="pointer-events-none absolute left-1/2 top-1/2 h-[40px] w-[54px] -translate-x-1/2 -translate-y-[48%] -scale-y-100" />
      ) : null}
    </button>
  );
}

/* ---------- covers (Figma 1713:17559, scroll behaviour after koto.com) ---------- */
/** Free-text tags from the CMS (Figma: 8% black fill, 18px Suisse, 10px padding, 8px gap). */
function Tags({ items, className = "" }: { items: string[]; className?: string }) {
  if (!items.length) return null;
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`}>
      {items.map((t, i) => (
        <li
          key={`${t}-${i}`}
          className="whitespace-nowrap bg-black/[0.08] p-[clamp(8px,0.58vw,10px)] font-display text-[clamp(14px,1.04vw,18px)] leading-none tracking-[-0.02em]"
        >
          {t}
        </li>
      ))}
    </ul>
  );
}

const COVER_RATIO = 690 / 1093;

function CoverMedia({ item, priority }: { item: IndexItem; priority?: boolean }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting && !reduce ? v.play().catch(() => {}) : v.pause()), {
      rootMargin: "100px 0px",
    });
    io.observe(v);
    return () => io.disconnect();
  }, [reduce]);
  return (
    <>
      {item.cover ? (
        <Image
          quality={90}
          src={item.cover}
          alt={item.title}
          fill
          priority={priority}
          sizes="(max-width: 768px) 100vw, 64vw"
          className="object-cover transition-transform duration-[1100ms] ease-[var(--ease-out)] group-hover:scale-[1.03]"
        />
      ) : null}
      {item.coverVideo ? (
        <video
          ref={ref}
          src={item.coverVideo}
          poster={item.cover ?? undefined}
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1100ms] ease-[var(--ease-out)] group-hover:scale-[1.03]"
        />
      ) : null}
    </>
  );
}

const swap = { duration: 0.45, ease };

function Covers({ items }: { items: IndexItem[] }) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [coverH, setCoverH] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  // The cover crossing the middle of the screen is the active one.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const els = [...list.querySelectorAll<HTMLElement>("[data-cover]")];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.cover));
      },
      { rootMargin: "-50% 0px -50% 0px" }
    );
    els.forEach((el) => io.observe(el));
    const measure = () => setCoverH(els[0]?.getBoundingClientRect().height ?? 0);
    measure();
    const ro = new ResizeObserver(measure);
    if (els[0]) ro.observe(els[0]);
    return () => {
      io.disconnect();
      ro.disconnect();
    };
  }, [items.length]);

  const item = items[active] ?? items[0];
  if (!item) return null;

  return (
    <div className="md:-mx-[calc(var(--gutter)-clamp(16px,2.31vw,40px))] md:grid md:grid-cols-[1fr_63.25vw]">
      {/* Desktop: the details stay put beside the cover in the middle of the screen */}
      <div className="relative hidden md:block">
        <div
          className="sticky"
          style={{ top: `calc(50svh - ${coverH / 2}px)`, height: coverH || undefined }}
          aria-live="polite"
        >
          <Link href={`/work/${item.slug}`} className="block overflow-hidden pt-[clamp(14px,1.39vw,24px)]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.h3
                key={item.slug}
                className="pr-8 font-headline text-[clamp(24px,1.85vw,32px)] font-normal uppercase leading-[0.9]"
                initial={reduce ? { opacity: 0 } : { y: "110%" }}
                animate={{ y: "0%", opacity: 1 }}
                exit={reduce ? { opacity: 0 } : { y: "-110%" }}
                transition={swap}
              >
                {item.title}
              </motion.h3>
            </AnimatePresence>
          </Link>
          <div className="absolute left-0 top-[36.8%] w-full max-w-[min(440px,calc(100%-32px))]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={item.slug}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8, filter: "blur(4px)", transition: { duration: 0.18 } }}
                transition={swap}
              >
                {item.summary ? (
                  <p className="font-headline text-[clamp(15px,0.98vw,17px)] leading-[1.4] tracking-[0.01em] text-black/[0.64]">{item.summary}</p>
                ) : null}
                <Tags items={item.tags} className="mt-6" />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Covers: the one in the middle is lit, the rest step back */}
      <ul ref={listRef} className="flex flex-col gap-[clamp(40px,5vw,64px)] md:gap-[clamp(12px,1.16vw,20px)]">
        {items.map((it, i) => (
          <li key={it.slug} data-cover={i}>
            <Link href={`/work/${it.slug}`} className="group block">
              <motion.div
                className="relative overflow-hidden rounded-[8px] bg-sand"
                style={{ aspectRatio: `1 / ${COVER_RATIO}` }}
                initial={reduce ? false : { opacity: 0, y: 48 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "0px 0px -8% 0px" }}
                transition={{ duration: 0.9, ease }}
              >
                <div className={`absolute inset-0 transition-opacity duration-700 ease-[var(--ease-out)] ${i === active ? "" : "md:opacity-[0.36]"}`}>
                  <CoverMedia item={it} priority={i === 0} />
                </div>
              </motion.div>
              {/* Phones: details under each cover */}
              <div className="mt-4 md:hidden">
                <h3 className="font-headline text-[24px] font-normal uppercase leading-[0.9]">{it.title}</h3>
                {it.summary ? <p className="mt-3 font-headline text-[15px] leading-[1.4] tracking-[0.01em] text-black/[0.64]">{it.summary}</p> : null}
                <Tags items={it.tags} className="mt-4" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- lines ---------- */
function Line({ item, index }: { item: IndexItem; index: number }) {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState(false);
  return (
    <motion.li
      initial={reduce ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.05, ease }}
      className="relative border-b border-black/[0.08]"
      style={{ zIndex: hover ? 10 : 1 }}
    >
      <Link
        href={`/work/${item.slug}`}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        className="relative grid grid-cols-[1fr_auto] items-center gap-4 px-[clamp(12px,2.31vw,40px)] py-[clamp(20px,2.31vw,40px)] transition-colors duration-300 md:grid-cols-[41.67%_1fr_auto]"
        style={{ background: hover ? "var(--sand)" : "transparent" }}
      >
        <span className="font-display text-[clamp(26px,2.31vw,40px)] leading-[1.2] tracking-[-0.02em]">{item.title}</span>
        <span className="hidden font-display text-[clamp(15px,1.16vw,20px)] leading-[1.2] tracking-[-0.02em] text-black/[0.48] md:block">
          {item.client}
        </span>
        <Labels items={item.tags.filter((t) => t.trim() !== item.year)} className="hidden justify-end sm:flex" />

        {/* Hover preview — 280 × 180, radius 16, between the name and client columns */}
        {item.cover ? (
          <motion.span
            aria-hidden
            className="pointer-events-none absolute left-[calc(19.4%)] top-1/2 hidden aspect-[280/180] w-[clamp(180px,16.2vw,280px)] overflow-hidden rounded-[16px] shadow-[0_24px_50px_-24px_rgba(0,0,0,0.45)] md:block"
            initial={false}
            animate={hover ? { opacity: 1, scale: 1, y: "-50%" } : { opacity: 0, scale: reduce ? 1 : 0.85, y: "-42%" }}
            transition={{ type: "spring", stiffness: 300, damping: 26 }}
          >
            <Image quality={90} src={item.cover} alt="" fill sizes="280px" className="object-cover" />
          </motion.span>
        ) : null}
      </Link>
    </motion.li>
  );
}

/* ---------- index ---------- */
export function ProjectIndex({ items }: { items: IndexItem[] }) {
  const [view, setView] = useState<View>("covers");

  return (
    <section id="work" className="scroll-mt-6 px-[var(--gutter)] pb-[clamp(96px,13.89vw,240px)]">
      <header className="flex flex-col items-center">
        <h2 className="relative text-center font-headline text-[clamp(32px,2.78vw,48px)] font-medium uppercase leading-[0.9]">
          Selected
          <span className="sr-only"> work</span>
          <WorkWord className="pointer-events-none absolute left-1/2 top-[0.46em] h-[1.91em] w-[3.22em] -translate-x-1/2" />
        </h2>
        <div className="mt-[clamp(56px,4.4vw,76px)] flex items-center gap-9">
          <ViewButton label="Covers" active={view === "covers"} onClick={() => setView("covers")}>
            <CoversIcon />
          </ViewButton>
          <ViewButton label="Lines" active={view === "lines"} onClick={() => setView("lines")}>
            <LinesIcon />
          </ViewButton>
        </div>
      </header>

      <div className={view === "covers" ? "mt-[clamp(48px,4.63vw,80px)]" : "mt-[clamp(56px,6.94vw,120px)]"}>
        <AnimatePresence mode="wait" initial={false}>
          {view === "covers" ? (
            <motion.div key="covers" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
              <Covers items={items} />
            </motion.div>
          ) : (
            <motion.ul
              key="lines"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              {items.map((item, i) => (
                <Line key={item.slug} item={item} index={i} />
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
        {!items.length ? <p className="py-20 text-center font-display text-muted">New work is on its way.</p> : null}
      </div>
    </section>
  );
}
