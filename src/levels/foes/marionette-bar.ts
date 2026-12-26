import type { Spot } from "../world";

/**
 * The wooden bar that hangs low over the Marionette, with a spool for each of its limbs. In the last part of the fight it
 * lies on its back. The picture (`scripts/levels/creatures/marionette.ts`) puts it where these numbers say, so a spool can
 * be shot where it is seen.
 */

export type Spool = "armL" | "armR" | "legL" | "legR";
/** Metres from the middle of the bar, its own left first. */
export const SPOOLS: Readonly<Record<Spool, readonly [left: number, up: number]>> = { armL: [1.14, 0], armR: [-1.14, 0], legL: [0.52, 0], legR: [-0.52, 0] };
export const SPOOL_RADIUS = 0.25;
export const BAR = { up: 4.45, out: 0.6 } as const;

export interface BarPose {
  up: number;
  out: number;
  /** Nodded forward, and its left end tipped up. */
  tip: number;
  roll: number;
}
type Key = readonly [second: number, up: number, out: number, tip: number, roll: number];
const HANGS: Key = [0, BAR.up, BAR.out, 0, 0];
/** Across its shoulders, on all fours. */
const LIES: Key = [0, 1.72, 0.05, 0.12, 0.05];
const at = (second: number, [, ...rest]: Key, change: Partial<BarPose> = {}): Key => [second, change.up ?? rest[0], change.out ?? rest[1], change.tip ?? rest[2], change.roll ?? rest[3]];

/** By the seconds of the model's acts. What is not here hangs, or lies, still. */
const KEYS: Readonly<Record<string, readonly Key[]>> = {
  sweep: [HANGS, at(0.5, HANGS, { roll: -0.2 }), at(1.25, HANGS, { roll: 0.26 }), at(2.1, HANGS)],
  drop: [HANGS, at(0.3, HANGS, { up: 3.6 }), at(0.5, HANGS, { up: 3.6 }), at(0.7, HANGS, { up: 4.8 }), at(1.9, HANGS, { up: 4.8 }), at(2.02, HANGS, { up: 3.1, roll: 0.25 }), at(2.5, HANGS, { up: 3.7, roll: 0.12 }), at(3.2, HANGS)],
  hand: [HANGS, at(0.35, HANGS, { up: 5, roll: 0.2 }), at(0.85, HANGS, { up: 5, roll: 0.2 }), at(1.1, HANGS), at(2.5, HANGS)],
  "hand-left": [HANGS, at(0.35, HANGS, { up: 5, roll: -0.2 }), at(0.85, HANGS, { up: 5, roll: -0.2 }), at(1.1, HANGS), at(2.5, HANGS)],
  strings: [HANGS, at(0.27, HANGS, { up: 5.5 }), at(2.2, HANGS, { up: 5.5 }), at(2.6, HANGS), at(3, HANGS)],
  snare: [HANGS, at(0.28, HANGS, { up: 5.3 }), at(0.7, HANGS, { up: 5.3 }), at(1.1, HANGS), at(1.9, HANGS)],
  whirl: [HANGS, at(0.24, HANGS, { up: 5.4 }), at(0.8, HANGS, { up: 5.4 }), at(1.1, HANGS), at(3.4, HANGS)],
  slump: [HANGS, at(0.3, HANGS, { up: 3.7, roll: 0.2 }), at(2.1, HANGS, { up: 3.7, roll: 0.16 }), at(2.5, HANGS), at(3, HANGS)],
  slip: [HANGS, at(0.3, HANGS, { up: 3.5, roll: -0.25 }), at(1.7, HANGS, { up: 3.5, roll: -0.2 }), at(2.15, HANGS), at(2.4, HANGS)],
  // It jerks up once, falls, bounces on its back and stays there.
  crash: [HANGS, at(0.3, HANGS, { up: 4.9, roll: 0.3 }), at(0.62, LIES, { up: 1.3, roll: -0.1 }), at(0.8, LIES, { up: 1.55, roll: 0.16 }), at(1.0, LIES, { up: 1.3 }), at(2.3, LIES, { up: 1.3 }), at(3, LIES)],
  flail: [LIES, at(0.5, LIES, { up: 1.95, tip: -0.35 }), at(0.85, LIES, { up: 1.6, tip: 0.2 }), at(2.4, LIES, { up: 1.6, tip: 0.2 }), at(3.2, LIES)],
  pounce: [LIES, at(0.5, LIES, { up: 1.35 }), at(0.7, LIES), at(1.95, LIES), at(2.05, LIES, { up: 1.3 }), at(2.5, LIES, { up: 1.35 }), at(3.2, LIES)],
  pluck: [LIES, at(0.35, LIES, { up: 2.3, out: -0.25, tip: -0.75 }), at(2.2, LIES, { up: 2.3, out: -0.25, tip: -0.75 }), at(2.6, LIES), at(3, LIES)],
  // It slides off to the side of what does not carry it any more.
  "death-low": [LIES, at(0.45, LIES, { up: 1.05, roll: 0.16 }), at(1, LIES, { up: 1.0, roll: 0.12 }), at(1.45, LIES, { up: 0.32, out: -1.5, roll: 0 }), at(1.6, LIES, { up: 0.4, out: -1.6, roll: 0.03 }), at(1.75, LIES, { up: 0.3, out: -1.6, tip: 0, roll: 0 })],
  sprawl: [LIES, at(0.35, LIES, { up: 1.05, roll: 0.16 }), at(2.1, LIES, { up: 1.05, roll: 0.16 }), at(3, LIES)],
};
const LOW: ReadonlySet<string> = new Set(["crouch", "crawl", "flail", "pounce", "pluck", "sprawl"]);
/** Whether it is on all fours in this act. */
export const isLow = (act: string): boolean => LOW.has(act);

export function barAt(act: string, t: number | null): BarPose {
  const keys = KEYS[act] ?? [isLow(act) ? LIES : HANGS];
  const now = t ?? 0;
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1]![0] <= now) i++;
  const [from, to] = [keys[i]!, keys[Math.min(i + 1, keys.length - 1)]!];
  const share = to[0] > from[0] ? Math.min(1, Math.max(0, (now - from[0]) / (to[0] - from[0]))) : 0;
  const k = share * share * (3 - 2 * share);
  const [up, out, tip, roll] = [1, 2, 3, 4].map((n) => from[n]! + (to[n]! - from[n]!) * k) as [number, number, number, number];
  return { up, out, tip, roll };
}

/** Where a spool is, in the world. */
export function spoolAt(foe: { x: number; y: number; z: number; heading: number }, { up, out, roll }: BarPose, spool: Spool): Spot {
  const [left] = SPOOLS[spool];
  const [aside, high] = [left * Math.cos(roll), up + left * Math.sin(roll)];
  const [s, c] = [Math.sin(foe.heading), Math.cos(foe.heading)];
  return { x: foe.x + s * out + c * aside, y: foe.y + high, z: foe.z + c * out - s * aside };
}
