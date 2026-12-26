import { smooth, type World } from "./world";

/**
 * The breath of the Shuttered House, which the house and what sleeps in it share: it draws in, holds, and lets go. It runs on
 * the dream's own clock, so that Lucid Sight slows it like everything else.
 */
export const BREATH = { every: 8, inhale: 4, hold: 1, exhale: 3 } as const;
/** The lamps go out at the height of the exhale: when, for how long, and how long before they lean over. */
export const DARK = { from: 5.85, lasts: 1.4, warns: 0.85 } as const;
/** The soot comes out of the flues with it. */
export const SOOT = { from: 5.85, lasts: 1.1, warns: 1.1 } as const;

/** Seconds in the breath that is being drawn. */
export const breathOf = (w: Pick<World, "dream">): number => w.dream % BREATH.every;
export const isInhale = (w: Pick<World, "dream">): boolean => breathOf(w) < BREATH.inhale;
/** How the air moves: 1 is the hardest pull into the shaft, -1 the hardest push out of it. */
export function draughtAt(t: number): number {
  if (t < BREATH.inhale) return Math.sin((t / BREATH.inhale) * Math.PI);
  const out = t - BREATH.inhale - BREATH.hold;
  return out < 0 ? 0 : -Math.sin((out / BREATH.exhale) * Math.PI);
}
/** How full the house is, 0 to 1: what hangs and stands in it leans with that. */
export const fullAt = (t: number): number => (t < BREATH.inhale ? smooth(0, BREATH.inhale, t) : 1 - smooth(BREATH.inhale + BREATH.hold, BREATH.every, t));
/** How much of the lamplight is there, 0 to 1. The flames lean and gutter before they go. */
export function lampsAt(t: number): number {
  const { from, lasts, warns } = DARK;
  if (t < from - warns || t > from + lasts + 0.35) return 1;
  if (t < from) return 1 - 0.55 * smooth(from - warns, from, t) * (Math.floor(t * 15) % 2 ? 1 : 0.45);
  return t < from + lasts ? 0 : smooth(from + lasts, from + lasts + 0.35, t);
}
