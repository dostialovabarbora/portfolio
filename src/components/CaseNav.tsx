"use client";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useEffect, useState } from "react";

/**
 * Floating pill that steers a case study (Figma 1697:63278). It sits on top of
 * the main navigation rather than replacing it:
 *  - Title: close · project name · back to top, with a glass fill that grows
 *    as you read down the page.
 *  - Next: once the end of the story is reached it reshapes into
 *    "Next ‹project›" and the arrow takes you there.
 */

const spring = { type: "spring", stiffness: 520, damping: 40, mass: 0.7 } as const;

function IconButton({ src, label, onClick, href }: { src: string; label: string; onClick?: () => void; href?: string }) {
  const img = (
    <motion.img
      src={src}
      alt=""
      width={44}
      height={44}
      className="block size-[36px] md:size-[44px]"
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.9 }}
      transition={{ type: "spring", stiffness: 400, damping: 18 }}
    />
  );
  if (href)
    return (
      <Link href={href} aria-label={label} className="shrink-0 rounded-full">
        {img}
      </Link>
    );
  return (
    <button type="button" aria-label={label} onClick={onClick} className="shrink-0 rounded-full">
      {img}
    </button>
  );
}

function MorphArrow({ turned }: { turned: boolean }) {
  return (
    <motion.span
      className="relative block size-[36px] md:size-[44px]"
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.9 }}
      transition={{ type: "spring", stiffness: 400, damping: 18 }}
    >
      <img src="/brand/case-circle.svg" alt="" width={44} height={44} className="absolute inset-0 size-full" />
      <motion.img
        src="/brand/case-arrow.svg"
        alt=""
        width={44}
        height={44}
        className="absolute inset-0 size-full"
        initial={false}
        animate={{ rotate: turned ? 90 : 0 }}
        transition={{ type: "spring", stiffness: 520, damping: 30 }}
      />
    </motion.span>
  );
}

export function CaseNav({
  title,
  backHref,
  next,
  endId = "case-end",
}: {
  title: string;
  backHref: string;
  next?: { slug: string; title: string } | null;
  /** id of the element that marks the end of the story. */
  endId?: string;
}) {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, { stiffness: 200, damping: 30, mass: 0.4 });
  const fill = useTransform(smooth, (v) => `${Math.min(100, Math.max(0, v * 100))}%`);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const el = document.getElementById(endId);
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setAtEnd(e.isIntersecting || e.boundingClientRect.top < 0), {
      rootMargin: "0px 0px -10% 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [endId]);

  const showNext = atEnd && !!next;

  return (
    <motion.nav
      aria-label="Case study"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(16px+env(safe-area-inset-bottom))] z-40 flex justify-center px-4 md:bottom-[clamp(20px,1.85vw,32px)]"
      initial={reduce ? false : { y: 120, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ ...spring, delay: 0.7 }}
    >
      <motion.div
        layout
        transition={spring}
        style={{ borderRadius: 999 }}
        className="pointer-events-auto relative flex max-w-full items-center gap-4 overflow-hidden bg-[#dddddd8f] p-2 backdrop-blur-[16px] md:gap-6 md:p-[10px]"
      >
        {/* reading progress */}
        <motion.span
          aria-hidden
          className="absolute inset-y-0 left-0 bg-[#d9d9d97a]"
          style={{ width: fill }}
          animate={{ opacity: showNext ? 0 : 1 }}
        />
        <motion.span layout="position" className="relative z-[1]">
          <IconButton src="/brand/case-close.svg" label="Close project" href={backHref} />
        </motion.span>

        <AnimatePresence mode="popLayout" initial={false}>
          {showNext ? (
            <motion.span
              key="next"
              layout="position"
              className="relative z-[1] min-w-0 truncate whitespace-nowrap font-headline text-[18px] leading-[0.9] text-black md:text-[24px]"
              initial={{ opacity: 0, y: 14, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -14, filter: "blur(4px)" }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="text-black/[0.48]">Next </span>
              {next!.title}
            </motion.span>
          ) : (
            <motion.span
              key="title"
              layout="position"
              className="relative z-[1] min-w-0 truncate whitespace-nowrap font-headline text-[18px] leading-[0.9] text-black md:text-[24px]"
              initial={{ opacity: 0, y: -14, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: 14, filter: "blur(4px)" }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {title}
            </motion.span>
          )}
        </AnimatePresence>

        {/* One button that morphs: the up arrow turns to point right and becomes the link onward. */}
        <motion.span layout="position" className="relative z-[1] shrink-0">
          {showNext ? (
            <Link href={`/work/${next!.slug}`} aria-label={`Next project: ${next!.title}`} className="block rounded-full">
              <MorphArrow turned />
            </Link>
          ) : (
            <button
              type="button"
              aria-label="Back to top"
              onClick={() => window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })}
              className="block rounded-full"
            >
              <MorphArrow turned={false} />
            </button>
          )}
        </motion.span>
      </motion.div>
    </motion.nav>
  );
}
