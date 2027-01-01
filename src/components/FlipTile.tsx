"use client";
import Image from "next/image";
import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useRef, useState } from "react";

/*
 * About-page gallery tile that flips over to the race list (Figma 1766:39874).
 * Hover shows the "Flip me" label; a click flips it with a springy 3D turn,
 * another click flips it back. Sizes are in container units of the 774px Figma
 * tile so the back scales with the tile.
 */

export type RaceSection = {
  heading: "marathons" | "half-marathons";
  columns: readonly string[];
  goal: string;
};

const HEADINGS = {
  marathons: { src: "/images/about/races/marathons.svg", alt: "Marathons", h: "8.48cqw", ratio: 191 / 65.6 },
  "half-marathons": { src: "/images/about/races/half-marathons.svg", alt: "Half-marathons", h: "10.33cqw", ratio: 178.26 / 79.98 },
} as const;

const text = "text-[clamp(11px,1.94cqw,15px)] leading-[1.2]";

export function FlipTile({
  src,
  alt,
  background,
  position = "center",
  label,
  sections,
}: {
  src: string;
  alt: string;
  background: string;
  position?: "top" | "center" | "bottom";
  label: string;
  sections: readonly RaceSection[];
}) {
  const reduce = useReducedMotion();
  const [flipped, setFlipped] = useState(false);
  // The turn lives in motion values, so it survives re-renders and scrolling.
  const rot = useMotionValue(0);
  const dip = useMotionValue(1);
  // Show whichever face points at the viewer. Safari's backface-visibility can
  // fail after a repaint, so the faces are switched explicitly at 90°.
  const facingBack = (r: number) => {
    const a = ((r % 360) + 360) % 360;
    return a > 90 && a < 270;
  };
  const frontVis = useTransform(rot, (r) => (facingBack(r) ? "hidden" : "visible"));
  const backVis = useTransform(rot, (r) => (facingBack(r) ? "visible" : "hidden"));

  // A gentle tilt towards the pointer, on devices that hover.
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const tiltX = useSpring(tx, { stiffness: 150, damping: 18 });
  const tiltY = useSpring(ty, { stiffness: 150, damping: 18 });

  // "Flip me" trails the cursor (mouse only); on touch it keeps its Figma spot.
  const faceRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const [follow, setFollow] = useState(false);
  const lx = useMotionValue(0);
  const ly = useMotionValue(0);
  const labelX = useSpring(lx, { stiffness: 380, damping: 32, mass: 0.6 });
  const labelY = useSpring(ly, { stiffness: 380, damping: 32, mass: 0.6 });

  const moveLabel = (clientX: number, clientY: number) => {
    const face = faceRef.current;
    const label = labelRef.current;
    if (!face || !label) return;
    const r = face.getBoundingClientRect();
    const pad = 12;
    const x = Math.min(Math.max(clientX - r.left + 16, pad), r.width - label.offsetWidth - pad);
    const y = Math.min(Math.max(clientY - r.top + 16, pad), r.height - label.offsetHeight - pad);
    if (!follow) {
      labelX.jump(x);
      labelY.jump(y);
      lx.jump(x);
      ly.jump(y);
      setFollow(true);
    } else {
      lx.set(x);
      ly.set(y);
    }
  };

  const flip = () => {
    const next = !flipped;
    setFlipped(next);
    if (reduce) {
      rot.jump(next ? 180 : 0);
      return;
    }
    animate(rot, next ? 180 : 0, { type: "spring", stiffness: 90, damping: 14, mass: 1, restDelta: 0.01 });
    animate(dip, [1, 0.92, 1], { duration: 0.75, ease: [0.22, 1, 0.36, 1], times: [0, 0.4, 1] });
  };

  return (
    <motion.div
      className="relative aspect-square w-full [perspective:1800px]"
      initial={reduce ? false : { opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.button
        type="button"
        onClick={flip}
        aria-pressed={flipped}
        aria-label={flipped ? "Flip back to the photo" : `${label}: see my marathons and half-marathons`}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          moveLabel(e.clientX, e.clientY);
          if (reduce) return;
          const r = e.currentTarget.getBoundingClientRect();
          tx.set(((e.clientY - r.top) / r.height - 0.5) * -6);
          ty.set(((e.clientX - r.left) / r.width - 0.5) * 6);
        }}
        onPointerLeave={() => {
          tx.set(0);
          ty.set(0);
          setFollow(false);
        }}
        style={{ rotateX: tiltX, rotateY: tiltY }}
        className="group relative block size-full cursor-pointer rounded-[var(--radius)] text-left [transform-style:preserve-3d] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
      >
        <motion.div style={{ rotateY: rot, scale: dip }} className="relative size-full [transform-style:preserve-3d]">
          {/* Front: the photo */}
          <motion.div
            ref={faceRef}
            style={{ background, visibility: frontVis }}
            aria-hidden={flipped}
            className="absolute inset-0 overflow-hidden rounded-[var(--radius)] [backface-visibility:hidden] [-webkit-backface-visibility:hidden] [container-type:inline-size]"
          >
            <Image
              quality={90}
              src={src}
              alt={alt}
              fill
              sizes="(max-width: 768px) 100vw, 46vw"
              className="object-cover transition-transform duration-[1100ms] ease-[var(--ease-out)] group-hover:scale-[1.03]"
              style={{ objectPosition: position }}
            />
            <motion.span
              ref={labelRef}
              style={follow ? { left: 0, top: 0, x: labelX, y: labelY } : undefined}
              className={`pointer-events-none absolute ${follow ? "" : "left-[72.74%] top-[18.35%]"} flex items-center gap-[clamp(6px,1.03cqw,8px)] bg-white p-[clamp(8px,1.55cqw,12px)] font-headline text-black transition-[opacity,transform] duration-500 ease-[var(--ease-out)] ${text} translate-y-2 scale-95 opacity-0 group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:scale-100 group-focus-visible:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:scale-100 [@media(hover:none)]:opacity-100`}
            >
              <span className="whitespace-nowrap">{label}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/about/races/arrow.svg"
                alt=""
                className="h-[0.87em] w-auto transition-transform duration-500 ease-[var(--ease-out)] group-hover:translate-x-[3px]"
              />
            </motion.span>
          </motion.div>

          {/* Back: the race list */}
          <motion.div
            style={{ visibility: backVis }}
            aria-hidden={!flipped}
            className="absolute inset-0 overflow-hidden rounded-[var(--radius)] bg-sand font-headline text-black [backface-visibility:hidden] [-webkit-backface-visibility:hidden] [container-type:inline-size] [transform:rotateY(180deg)]"
          >
            <div className="flex flex-col gap-[10.34cqw] p-[6.46cqw]">
              {sections.map((s, i) => {
                const h = HEADINGS[s.heading];
                return (
                  <section key={i}>
                    <div className="flex h-[9.3cqw] items-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={h.src} alt={h.alt} style={{ height: h.h, aspectRatio: String(h.ratio) }} className="w-auto" />
                    </div>
                    <div className={`mt-[3.1cqw] grid grid-cols-[35.16%_36.94%_1fr] ${text}`}>
                      {s.columns.map((c, j) => (
                        <ul key={j} className="pr-2">
                          {c
                            .split("\n")
                            .map((line) => line.trim())
                            .filter(Boolean)
                            .map((line) => (
                              <li key={line} className="whitespace-nowrap">{line}</li>
                            ))}
                        </ul>
                      ))}
                    </div>
                    {s.goal ? <p className={`mt-[4.13cqw] text-black/50 ${text}`}>{s.goal}</p> : null}
                  </section>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      </motion.button>
    </motion.div>
  );
}
