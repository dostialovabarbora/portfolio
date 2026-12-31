"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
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

/* Matched pair of round icons (Figma "close"): same circle, same 3.5px stroke, both optically centred. */
const ICON = "block size-[36px] md:size-[44px]";
const bounce = { type: "spring", stiffness: 300, damping: 16 } as const;

function Circle() {
  return <circle cx="22" cy="22" r="22" fill="#F8F7F5" />;
}

/** Close: pops in, then turns a quarter on hover — the same feel as the old top-right close. */
function CloseIcon() {
  const reduce = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 44 44"
      fill="none"
      className={ICON}
      initial={reduce ? false : { scale: 0.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.9 }}
      whileHover={{ rotate: 90, scale: 1.08, transition: bounce }}
      whileTap={{ scale: 0.92 }}
    >
      <Circle />
      <g stroke="black" strokeWidth={3.5} strokeLinecap="round">
        <path d="M14 28.7223C14 28.7358 14 28.7493 15.4591 27.3424C16.9183 25.9356 19.8365 23.1079 22.4969 20.7958C25.1572 18.4838 27.4712 16.773 28.7163 15.8368C29.9613 14.9007 30.0673 14.7912 30.1788 14.5879" />
        <path d="M14.8477 14C14.8694 14 15.115 14.1165 17.7402 16.5719C20.1829 18.8567 24.6714 23.4686 27.0895 25.9213C29.5077 28.3739 29.666 28.5833 29.795 28.7504C29.9241 28.9176 30.019 29.0361 30.1208 29.1481" />
      </g>
    </motion.svg>
  );
}

/** Arrow: the same element turns from up to right (Next) with the close button's spring. */
function ArrowIcon({ turned }: { turned: boolean }) {
  const reduce = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 44 44"
      fill="none"
      className={ICON}
      initial={reduce ? false : { scale: 0.6, opacity: 0, rotate: 0 }}
      animate={{ scale: 1, opacity: 1, rotate: turned ? 90 : 0 }}
      transition={{
        scale: { type: "spring", stiffness: 260, damping: 18, delay: 0.95 },
        opacity: { duration: 0.2, delay: 0.95 },
        rotate: bounce,
      }}
      whileHover={{ scale: 1.08, transition: bounce }}
      whileTap={{ scale: 0.92 }}
    >
      <Circle />
      <g stroke="black" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" transform="translate(-0.5 -0.45)">
        <path d="M21.3127 30.9919C21.3168 30.9959 21.3158 29.2467 21.32 27.289C21.3241 25.3312 21.3282 21.4115 21.3324 17.373" />
        <path d="M16 21.641C16 21.6028 16.0251 21.3948 16.5624 20.2564C17.0201 19.2866 18.0729 17.6005 18.8641 16.3912C19.6553 15.182 20.2089 14.5211 20.5578 14.1845C20.9066 13.848 21.0339 13.8558 22.4108 15.2137C23.7877 16.5717 26.4105 19.2796 29 22" />
      </g>
    </motion.svg>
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
  const router = useRouter();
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
  useEffect(() => {
    if (next) router.prefetch(`/work/${next.slug}`);
  }, [next, router]);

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
          <Link href={backHref} aria-label="Close project" className="block shrink-0 rounded-full">
            <CloseIcon />
          </Link>
        </motion.span>

        <AnimatePresence mode="popLayout" initial={false}>
          {showNext ? (
            <motion.span
              key="next"
              layout="position"
              className="relative z-[1] min-w-0 truncate whitespace-nowrap py-[0.15em] font-headline text-[16px] leading-[1.15] text-black md:text-[20px]"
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
              className="relative z-[1] min-w-0 truncate whitespace-nowrap py-[0.15em] font-headline text-[16px] leading-[1.15] text-black md:text-[20px]"
              initial={{ opacity: 0, y: -14, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: 14, filter: "blur(4px)" }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {title}
            </motion.span>
          )}
        </AnimatePresence>

        {/* One button that stays mounted, so its arrow can turn from "top" to "next". */}
        <motion.span layout="position" className="relative z-[1] shrink-0">
          <button
            type="button"
            aria-label={showNext ? `Next project: ${next!.title}` : "Back to top"}
            onClick={() =>
              showNext ? router.push(`/work/${next!.slug}`) : window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })
            }
            className="block rounded-full"
          >
            <ArrowIcon turned={showNext} />
          </button>
        </motion.span>
      </motion.div>
    </motion.nav>
  );
}
