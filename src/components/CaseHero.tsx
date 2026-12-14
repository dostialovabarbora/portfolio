"use client";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { HandYear } from "./HandYear";
import { HeaderWash } from "./HeaderWash";

/**
 * Case-study opening (Figma 1680:42614). The page starts on the project
 * colour with a centred statement — the project name in full colour, the rest
 * dimmed — and the hand-drawn year. Scrolling washes the colour away to sand
 * (HeaderWash) while the type turns from the header text colour to black.
 */

const ease = [0.22, 1, 0.36, 1] as const;

function rgba(hex: string, alpha: number) {
  const m = hex.replace("#", "");
  const full = m.length === 3 ? m.split("").map((c) => c + c).join("") : m.slice(0, 6);
  const v = parseInt(full, 16) || 0;
  return `rgba(${(v >> 16) & 255}, ${(v >> 8) & 255}, ${v & 255}, ${alpha})`;
}

/** Splits the statement so the highlighted lead (usually the project name) can be coloured. */
function split(statement: string, lead: string) {
  const s = statement.trim();
  const l = lead.trim();
  if (l && s.toLowerCase().startsWith(l.toLowerCase())) return [s.slice(0, l.length), s.slice(l.length)] as const;
  return [l, s ? ` ${s}` : ""] as const;
}

export function CaseHero({
  title,
  headline,
  headlineLead,
  year,
  background,
  backgroundTo,
  textColor,
}: {
  title: string;
  headline?: string;
  headlineLead?: string;
  year?: string;
  background: string;
  backgroundTo?: string;
  textColor: string;
}) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  // Fully white after scrolling ~45% of the screen.
  const progress = useTransform(scrollY, (y) => {
    const h = typeof window === "undefined" ? 800 : window.innerHeight;
    return Math.min(1, Math.max(0, y / (h * 0.45)));
  });
  const leadColor = useTransform(progress, [0.48, 0.78], [rgba(textColor, 1), "rgba(0, 0, 0, 1)"]);
  const restColor = useTransform(progress, [0.48, 0.78], [rgba(textColor, 0.48), "rgba(0, 0, 0, 0.48)"]);
  const textY = useTransform(scrollY, [0, 600], [0, reduce ? 0 : 60]);

  const [lead, rest] = split(headline || title, headlineLead || title);

  return (
    <>
      <HeaderWash progress={progress} color={background} colorTo={backgroundTo} />
      <header className="relative z-[1] flex min-h-[calc(100svh-150px)] md:min-h-[calc(100svh-clamp(96px,11.4vw,197px))] items-center justify-center px-[var(--gutter-case)] pb-[clamp(40px,4vw,72px)] pt-[clamp(120px,12vw,200px)]">
        <motion.div style={{ y: textY }} className="flex w-full max-w-[1304px] flex-col items-center">
          <motion.h1
            className="text-center font-headline text-[clamp(32px,4.63vw,80px)] font-normal uppercase leading-[0.9] [text-wrap:balance]"
            initial={reduce ? false : { opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.1, delay: 0.1, ease }}
          >
            <motion.span style={{ color: leadColor }}>{lead}</motion.span>
            <motion.span style={{ color: restColor }}>{rest}</motion.span>
          </motion.h1>
          {year ? (
            <motion.div
              className="mt-[clamp(16px,1.6vw,26px)]"
              style={{ color: leadColor }}
              initial={reduce ? false : { opacity: 0, y: 10, rotate: -4 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ duration: 0.9, delay: 0.45, ease }}
            >
              <HandYear year={year} className="h-[clamp(26px,2.3vw,40px)] w-auto" />
            </motion.div>
          ) : null}
        </motion.div>
      </header>
    </>
  );
}
