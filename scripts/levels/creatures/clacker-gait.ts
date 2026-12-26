import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Moment } from "../../arena/creatures/rig";
import { type Shape, still } from "./clacker-pose";
import { END, STRIDE } from "./clacker-rig";
import { drift, flow } from "./motion";
import { SIDES, TURN } from "./terror-kit";

/** How it stands about and how it goes: on both halves of its coat and on its empty sleeves, like an ape, with the dummy as its rider. */

/** The share of a round for which a half or a sleeve stands; between two steps the whole coat is in the air. */
const STANDS = 0.36;
const REACH = (STANDS * STRIDE) / 2;
/** Its sleeves only push off: they reach less far than its halves do. */
const PUSH = 0.62;
/** Where a foot is in its round, `k` 0 as it lands: metres ahead of its middle, how high, how far it is tipped. It leaves and lands at the speed of the floor. */
export function tread(phase: number): { along: number; up: number; tip: number } {
  const k = phase - Math.floor(phase);
  if (k < STANDS) return { along: REACH - k * STRIDE, up: 0, tip: 0 };
  const x = (k - STANDS) / (1 - STANDS);
  const [x2, x3, m] = [x * x, x * x * x, -(1 - STANDS) / STANDS];
  const share = 3 * x2 - 2 * x3 + m * (x3 - 2 * x2 + x) + m * (x3 - x2);
  return { along: REACH * (2 * share - 1), up: Math.sin(Math.PI * x) ** 1.5 * (1.2 - 0.4 * x), tip: Math.sin(Math.PI * x) * Math.cos(Math.PI * x * 0.9) };
}
/** Sets its halves and sleeves down where they stand, `goes` of a full step long. The left half goes with the right sleeve. */
export function treads(shape: Shape, { way, trod = way, speed }: Moment, goes = 1, ahead = 0): void {
  const fast = Math.hypot(speed.ahead, speed.left) || 1;
  const [forth, aside] = speed.ahead === 0 && speed.left === 0 ? [1, 0] : [speed.ahead / fast, speed.left / fast];
  SIDES.forEach((s, i) => {
    const half = tread(trod / STRIDE + (s > 0 ? 0 : 0.5));
    const foot = shape.feet[i]!;
    foot.at = [goes * half.along * aside, goes * 0.17 * half.up, goes * half.along * forth];
    foot.turn = [goes * 0.42 * half.tip * forth, 0, goes * 0.1 * s * half.up];
    const arm = tread(trod / STRIDE + (s > 0 ? 0.42 : 0.92));
    const [x, y, z] = END(s);
    shape.sleeves[i]!.place = [x + s * goes * (0.02 + 0.1 * arm.up) + goes * PUSH * arm.along * aside, y + goes * (0.035 + 0.14 * arm.up), z + goes * (ahead + PUSH * arm.along * forth)];
  });
}

const clamp = (v: number, most: number): number => Math.max(-most, Math.min(most, v));
export function walk(moment: Moment): Shape {
  const { way, trod = way, time, seed, turning = 0, surge = { ahead: 0, left: 0 } } = moment;
  const shape = still();
  const p = (trod / STRIDE) * TURN;
  /** Waves of one step or of both, by the share of a round after which they are highest. */
  const once = (at: number): number => Math.cos(p - at * TURN), twice = (at: number): number => Math.cos(2 * p - at * 2 * TURN);
  const [push, bank] = [clamp(surge.ahead * 0.016, 0.2), clamp(turning * 0.05, 0.16)];
  treads(shape, moment, 1, 0.13);
  // It is lowest a little after each half has taken its weight, and rolls over to that side: 0.18 and 0.68 of the round.
  shape.hip = [0.035 * once(0.2), -0.085 - 0.042 * twice(0.22), 0.05 + 0.02 * twice(0.1)];
  shape.lean = [0.17 + push + 0.03 * twice(0.12), -0.1 * once(0.02), -0.065 * once(0.2) - bank];
  shape.chest = [0.12 + 0.6 * push + 0.045 * twice(0.2), 0.24 * once(0.95), 0.05 * once(0.27) - 0.4 * bank];
  // The rider: thrown up late, bent by every landing, its head nearly level and a beat behind.
  shape.seat = [0, 0.02 - 0.024 * twice(0.34), 0];
  shape.sit = [-0.2 - 0.7 * push + 0.04 * twice(0.32), -0.1 * once(0.03), 0.06 * once(0.26) + 0.6 * bank];
  shape.trunk = [-0.06 - 0.055 * twice(0.38), -0.08 * once(0.12), 0.06 * once(0.34) + 0.05 * drift(time, seed, 0.5)];
  shape.head = [-0.02 + 0.06 * twice(0.47), 0.05 * once(0.2) + 0.16 * drift(time, seed + 2, 0.35), 0.09 * once(0.44) + 0.08 * drift(time, seed + 5, 0.3)];
  shape.jaw = 0.42 - 0.34 * twice(0.42);
  shape.gaze = [0.05 * twice(0.4), -0.14 * drift(time, seed + 2, 0.35)];
  shape.brows = 0.35;
  SIDES.forEach((s, i) => {
    const own = s > 0 ? 0 : 0.5;
    // Hands jerked by the rods, wrists after them.
    shape.hands[i] = [0.02 + 0.03 * once(0.3 + own), (s > 0 ? 0.05 : -0.05) - 0.045 * twice(0.36) + 0.05 * once(0.12 + own), 0.02 + 0.05 * once(0.05 + own)];
    shape.wrists[i] = [0.22 * twice(0.47), 0.1 * once(0.2 + own), 0.16 * twice(0.5) + 0.1 * once(0.3 + own)];
    // Its legs beat against the breast of the coat.
    shape.legs[i] = [0.05 + 0.06 * twice(0.36) + 0.05 * once(0.4 + own), 0.05, 0.12 + 0.13 * twice(0.42) + 0.1 * once(0.45 + own), 0.12 * twice(0.52)];
  });
  shape.fists = 0.12;
  return shape;
}

const chance = (n: number): number => { const v = Math.sin(n * 91.7 + 3.1) * 4375.85; return v - Math.floor(v); };
export function idle(t: number, { time, seed }: Moment): Shape {
  const shape = still();
  const at = (own: number, hz: number): number => drift(time, seed + own, hz);
  const [weight, breath] = [at(0, 0.2), Math.sin(time * 1.9 + seed * 1.7)];
  // It leans from one sleeve to the other; hips first, then the breast, then whoever sits on it.
  const later = (by: number): number => drift(time - by, seed, 0.2);
  shape.hip = [0.045 * weight, 0.011 * breath - 0.03 - 0.012 * Math.abs(weight), 0.018 * at(3, 0.17)];
  shape.lean = [0.02 * breath + 0.02 * at(3, 0.17), 0.05 * at(1, 0.14), -0.055 * weight];
  shape.chest = [0.026 * Math.sin(time * 1.9 + seed * 1.7 - 0.6), 0.06 * drift(time - 0.3, seed + 1, 0.14), 0.04 * later(0.35)];
  shape.sit = [0.01 - 0.02 * breath, 0.06 * at(6, 0.16), 0.05 * later(0.5)];
  shape.trunk = [0.03 * Math.sin(time * 1.9 + seed * 1.7 - 1.1) - 0.03, 0.08 * at(7, 0.2), 0.05 * later(0.75) - 0.03];
  // Its habit: the head goes round with a snap, the eyes stay on him; it comes back with a clack of the teeth and a blink. Never twice as far, nor always.
  const round = Math.floor((time - t % 2.6) / 2.6 + seed * 7 + 0.5);
  const beat = t % 2.6;
  const far = chance(round) < 0.22 ? 0.25 : 0.65 + 0.6 * chance(round + 0.5);
  const side = chance(round + 0.3) < 0.5 ? -1 : 1;
  const turned = side * far * flow([[0.68, 0], [0.73, -0.05], [0.86, 1.05], [0.95, 1], [1.62, 0.97], [1.78, -0.05], [1.88, 0]], beat);
  const looks = side * far * flow([[0.6, 0], [0.7, 0.1], [0.86, -0.55], [1.62, -0.52], [1.78, 0]], beat);
  const clack = flow([[1.68, 0], [1.77, 1], [1.84, 0.25], [1.91, 0.9], [2.06, 0]], beat);
  shape.head = [0.05 * at(8, 0.3) - 0.03 * Math.abs(turned), turned + 0.1 * at(9, 0.22), 0.1 + 0.09 * at(10, 0.2) - 0.16 * turned];
  shape.jaw = clack + 0.05 * breath;
  shape.gaze = [0.04 * at(11, 0.4), Math.max(-0.5, Math.min(0.5, looks - 0.08 * at(9, 0.22)))];
  shape.lids = flow([[1.66, 0], [1.78, 1], [1.82, 1], [1.98, 0]], beat) + 0.05 * (1 + at(12, 0.2));
  shape.brows = 0.25 * at(13, 0.25) + 0.5 * Math.abs(turned);
  SIDES.forEach((s, i) => {
    const own = s > 0 ? 20 : 30;
    // Held up as on the sheet: its left hand high, its right one low and wide.
    const carved: Vec3 = s > 0 ? [-0.03, 0.055, 0] : [0.02, -0.075, 0.01];
    shape.hands[i] = [carved[0] + 0.02 * at(own, 0.31), carved[1] + 0.035 * at(own + 1, 0.27) + 0.012 * breath, carved[2] + 0.03 * at(own + 2, 0.23)];
    shape.wrists[i] = [0.14 * drift(time - 0.2, seed + own + 1, 0.27), 0.12 * at(own + 3, 0.2), (s > 0 ? 0.1 : -0.12) + 0.14 * drift(time - 0.25, seed + own, 0.31)];
    shape.legs[i] = [0.05 * at(own + 4, 0.25), 0.03 * at(own + 5, 0.2), 0.1 * at(own + 6, 0.33) + 0.05, 0.1 * drift(time - 0.3, seed + own + 6, 0.33)];
  });
  shape.fists = 0.08 + 0.06 * at(14, 0.3);
  return shape;
}
