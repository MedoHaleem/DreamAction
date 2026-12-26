import { lerp } from "../../arena/creatures/rig";
import { flow } from "./motion";

/**
 * The Night-Nurse is moved as a puppet on film is: somebody has set her up picture by picture, and between two of them she is not to be
 * seen moving. What such pictures are, and how one follows another.
 */

/** Pictures to the second, and how long she takes from one to the next: three frames of the game, so that one sees that she moved, not how. */
export const PICTURE = 0.15;
export const CUT = 0.045;

/** The hips are moved and then turned, limbs are turned, feet are set down: beside, above and before the place where they are modelled. */
const PLACES = {
  hips: 0, chest: 6, neck: 9, nape: 12, head: 15, arm1: 18, fore1: 21, hand1: 24, "arm-1": 27, "fore-1": 30, "hand-1": 33, foot1: 36, "foot-1": 39,
} as const;
export type Joint = keyof typeof PLACES;
export const placeOf = (joint: Joint): number => PLACES[joint];
const LONG = 42;
export type Picture = readonly number[];
type Set = Partial<Record<Joint, readonly number[]>>;

/** A picture: `from`, with what is said here in its place. */
export function picture(set: Set, from: Picture = Array<number>(LONG).fill(0)): Picture {
  const made = [...from];
  for (const [joint, numbers] of Object.entries(set) as [Joint, readonly number[]][]) numbers.forEach((n, i) => { made[PLACES[joint] + i] = n; });
  return made;
}
/** A picture with something added to it. */
export function plus(on: Picture, set: Set, share = 1): Picture {
  const made = [...on];
  for (const [joint, numbers] of Object.entries(set) as [Joint, readonly number[]][]) numbers.forEach((n, i) => { made[PLACES[joint] + i]! += n * share; });
  return made;
}
export const between = (a: Picture, b: Picture, k: number): Picture => (k <= 0 ? a : k === 1 ? b : a.map((v, i) => lerp(v, b[i]!, k)));

/** Quickly there, a hair too far, and back: a limb of wood on a stiff wire. */
export const snap = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.1 * (x - 1) ** 3 + 1.1 * (x - 1) ** 2);
/** Slowly, then faster, as things fall. */
export const drop = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (1.6 - 0.6 * x));

/** From this second on she stands so; how long the way there takes, and how she goes it. */
export type Shot = readonly [at: number, picture: Picture, cut?: number, way?: (x: number) => number];
export function shown(shots: readonly Shot[], t: number): Picture {
  let i = shots.length - 1;
  while (i > 0 && shots[i]![0] > t) i--;
  const [at, now, cut = CUT, way = snap] = shots[i]!;
  return i === 0 ? now : between(shots[i - 1]![1], now, way(Math.min(1, (t - at) / cut)));
}
/** The one movement that she makes without a cut: it runs through its pictures and stops at none. */
export const filmed = (shots: readonly Shot[], t: number): Picture => shots[0]![1].map((_, n) => flow(shots.map(([at, one]) => [at, one[n]!] as const), t));

/** A number from -1 to 1 that is always the same for the same `n` and `of`: what the puppeteer's hand does a little differently each time. */
export const hand = (n: number, of: number): number => { const v = Math.sin(n * 91.7 + of * 47.3 + 11.1) * 24634.6345; return (v - Math.floor(v)) * 2 - 1; };
/** Stays for `pictures` of them and is somewhere else then, -1 to 1. */
export function stays(time: number, of: number, pictures: number): number {
  const p = time / (PICTURE * pictures) + Math.floor((hand(of, 3) + 1) * pictures) / pictures;
  const n = Math.floor(p);
  return lerp(hand(n - 1, of), hand(n, of), snap(((p - n) * PICTURE * pictures) / CUT));
}
