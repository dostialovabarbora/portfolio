"use client";
import { motion, useMotionTemplate, useTransform, type MotionValue } from "motion/react";

/**
 * Fixed backdrop for a case study. At the top it is the project colour; as
 * `progress` goes 0 → 1 a wide, soft gradient of page sand rises from the
 * bottom and takes over the screen. Pure CSS gradient, no WebGL.
 */
export function HeaderWash({
  progress,
  color,
  colorTo,
  sand = "#f8f7f5",
}: {
  progress: MotionValue<number>;
  color: string;
  colorTo?: string;
  sand?: string;
}) {
  // Where the sand ends and where the colour starts, measured from the bottom.
  // The 55% gap between them is the soft blend; it sweeps fully off screen.
  const from = useTransform(progress, [0, 1], [-60, 100]);
  const to = useTransform(progress, [0, 1], [-5, 155]);
  const top = colorTo || color;
  const background = useMotionTemplate`linear-gradient(to top, ${sand} 0%, ${sand} ${from}%, ${color} ${to}%, ${top} 100%)`;

  return <motion.div aria-hidden className="pointer-events-none fixed inset-0 z-0" style={{ background }} />;
}
