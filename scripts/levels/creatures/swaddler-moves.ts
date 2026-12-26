import { SWADDLER } from "../../../src/levels/foes/swaddler";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Moment } from "../../arena/creatures/rig";
import { drift, ease, flow, stride, swing } from "./motion";
import { STRIDE, timing } from "./swaddler-rig";
import { TURN } from "./terror-kit";

/** How the frame of the Attic-Swaddler stands and what hangs from it swings, as numbers for each second. The bones are put there in `swaddler-acts.ts`. */

const { windup, lunge, flinch, stagger } = timing.tune;
/** One blow is one movement: warning, swing and rest are read off the same clock, so nothing starts anew between them. */
export const clockOf = (act: string, t: number): number => (act === "windup" ? t : act === "swing" ? windup + t : act === "rest" ? windup + lunge + t : -1);
const HIT = windup + SWADDLER.swings;

/** How far the rope hangs back, in radians: a little forwards first, far back, held there, and down through the frame. */
const heaved = (c: number): number => flow([[0, 0], [0.2, -0.3], [0.62, 0.98], [0.84, 1.1], [0.94, 0.86], [HIT, -1.24], [HIT + 0.08, -1.38], [HIT + 0.5, 0.5], [HIT + 0.98, -0.36], [HIT + 1.42, 0.17], [HIT + 1.8, -0.05], [3.1, 0]], c);
/** The rope runs out as it flies, and is hauled in on the way back. */
export const paid = (c: number): number => (c < 0 ? 0 : flow([[HIT - 0.09, 0], [HIT, 1.12], [HIT + 0.08, 1.24], [HIT + 0.3, 0.12], [HIT + 0.42, 0]], c));
export const held = (c: number): number => (c < 0 ? 0 : ease(0.42, 0.72, c) * (1 - ease(windup, HIT, c)));

/** Which way it goes, one long. A blow stops it from one step to the next: what leads over from its gait then still sees it going ahead. */
const wayOf = ({ ahead, left }: Moment["speed"]): { ahead: number; left: number } => {
  const fast = Math.hypot(ahead, left);
  return fast < 0.25 ? { ahead: 1, left: 0 } : { ahead: ahead / fast, left: left / fast };
};

/** What hangs: how far back and to its left, for the rope and, always later, for each thing further down. */
export interface Hang { back: number; side: number }
export function hangs(act: string, t: number, moment: Moment, link: number): Hang {
  const { time, seed, way, trod = way, speed, turning = 0, surge } = moment;
  const c = clockOf(act, t);
  const air: Hang = { back: 0.03 * drift(time - link * 0.35, seed, 0.34) * (1 + link * 0.4), side: 0.032 * drift(time - link * 0.35, seed + 4, 0.27) * (1 + link * 0.4) };
  const spring = { hz: [6, 4.2, 2.8, 1.5][link]!, damp: [1, 0.55, 0.45, 0.3][link]! };
  if (c >= 0) return { back: (link ? swing(heaved, c, spring) : heaved(c)) + air.back * 0.4, side: air.side };
  if (act === "stagger") {
    const back = (s: number): number => flow([[0, 0], [0.17, 0.66], [0.48, -0.36], [0.72, 0.15], [stagger, 0]], s);
    const side = (s: number): number => flow([[0, 0], [0.2, 0.3], [0.52, -0.2], [0.76, 0.07], [stagger, 0]], s);
    const calm = 1 - ease(stagger - 0.3, stagger, t);
    return { back: lerp(back(t), swing(back, t, spring), link ? calm : 0), side: lerp(side(t), swing(side, t, spring), link ? calm : 0) };
  }
  if (act === "flinch") return { back: air.back + 0.1 * Math.sin(Math.PI * Math.min(1, t / flinch)) ** 2 * (1 - 0.3 * link), side: air.side + 0.05 * Math.sin(Math.PI * Math.min(1, t / flinch)) ** 2 };
  if (act === "broken") return { back: link ? 0 : flow([[0, 0.95], [0.3, 0.1], [0.55, -0.12], [0.85, 0.05], [1.2, 0]], t) + air.back, side: air.side };
  if (act === "death") return { back: flow([[0, 0], [0.12, 0.3], [0.45, 0]], t), side: 0 };
  if (act === "rise") return { back: flow([[0, 0], [0.75, 0.05], [0.95, 0.16], [1.18, -0.07], [1.4, 0]], t - link * 0.04), side: flow([[0, 0.3], [0.7, 0.24], [1, -0.1], [1.22, 0.04], [1.4, 0]], t - link * 0.05) };
  if (act !== "walk") return air;
  // It is dragged along behind the beams: the further down, the later.
  const round = (trod / STRIDE) * TURN;
  const { ahead, left } = wayOf(speed);
  const push = Math.max(-0.3, Math.min(0.3, 0.03 * (surge?.ahead ?? 0)));
  const aside = Math.max(-0.3, Math.min(0.3, -0.03 * (surge?.left ?? 0) + 0.05 * turning));
  return {
    back: air.back + 0.09 * ahead + (0.075 + 0.012 * link) * Math.sin(2 * round - 1.1 - link * 0.75) + push,
    side: air.side - 0.09 * left + (0.125 + 0.02 * link) * Math.sin(round - 1.3 - link * 0.5) + aside,
  };
}

/** Where the beam on top is, how it is turned, and how far the whole has come down. */
export interface Ridge { at: Vec3; turn: Vec3 }
/** It breaks down over its right side, bounces, and gets up again. */
export const fallen = (act: string, t: number, later = 0): number => (act === "broken" ? flow([[0.22 + later, 0], [0.7 + later, 1], [0.8 + later, 0.94], [0.92 + later, 1]], t) * (1 - ease(2.12 + later, 2.72 + later, t)) : act === "death" ? flow([[0.1 + later * 0.6, 0], [0.58 + later * 0.6, 1], [0.66 + later * 0.6, 0.94], [0.78, 1]], t) : 0);
export function ridgeOf(act: string, t: number, moment: Moment): Ridge {
  const { time, seed, way, trod = way, speed, turning = 0, surge } = moment;
  const c = clockOf(act, t);
  const shift = drift(time, seed, 0.13);
  const breath = Math.sin(time * 2.1 + seed);
  let [x, y, z, pitch, yaw, roll] = [0.045 * shift, -0.012 + 0.007 * breath, 0.012 * drift(time, seed + 2, 0.17), 0, 0.02 * drift(time, seed + 1, 0.11), -0.022 * shift];
  if (c >= 0) {
    const calm = 1 - ease(0, 0.35, c) * (1 - ease(2.5, 3.1, c));
    [x, yaw, roll] = [x * calm, yaw * calm, roll * calm];
    const strain = ease(0.6, 0.7, c) * (1 - ease(windup - 0.06, windup + 0.04, c)) * Math.sin(c * 46);
    z += flow([[0, 0], [0.2, 0.09], [0.64, -0.24], [0.9, -0.29], [HIT, 0.24], [HIT + 0.13, 0.36], [HIT + 0.52, -0.04], [HIT + 0.95, 0.06], [HIT + 1.4, -0.02], [3.05, 0]], c) + 0.004 * strain;
    y += flow([[0, 0], [0.32, -0.12], [0.64, -0.17], [0.9, -0.22], [HIT - 0.04, -0.06], [HIT + 0.15, -0.22], [HIT + 0.55, -0.1], [HIT + 0.95, -0.12], [HIT + 1.5, -0.04], [3.1, 0]], c) + 0.005 * strain;
    pitch += flow([[0, 0], [0.2, 0.05], [0.64, -0.14], [0.9, -0.17], [HIT + 0.02, 0.1], [HIT + 0.15, 0.16], [HIT + 0.55, -0.07], [HIT + 1, 0.03], [3, 0]], c);
    roll += 0.05 * flow([[0, 0], [0.18, 1], [0.34, -0.8], [0.52, 0.5], [0.7, 0]], c) + 0.03 * flow([[HIT + 1, 0], [HIT + 1.2, 1], [HIT + 1.42, -0.9], [HIT + 1.65, 0.4], [3.08, 0]], c);
  } else if (act === "walk") {
    // One side stands, the other is swung ahead: it goes as a heavy cupboard is walked across a floor.
    const round = (trod / STRIDE) * TURN;
    const { ahead: on, left } = wayOf(speed);
    x += 0.055 * Math.sin(round + 0.2) + 0.05 * left;
    y += -0.15 + 0.026 * Math.cos(2 * round - 2.4);
    z += on * (0.07 + 0.02 * Math.sin(2 * round + 0.6)) + Math.max(-0.12, Math.min(0.12, 0.012 * (surge?.ahead ?? 0)));
    pitch += on * 0.05 + 0.02 * Math.sin(2 * round - 0.5) + Math.max(-0.1, Math.min(0.1, 0.01 * (surge?.ahead ?? 0)));
    yaw += on * 0.13 * Math.cos(round + 0.1);
    roll += 0.055 * Math.sin(round + 0.75) - Math.max(-0.09, Math.min(0.09, 0.035 * turning));
  } else if (act === "stagger") {
    z += flow([[0, 0], [0.13, -0.3], [0.34, -0.2], [0.56, 0.07], [stagger, 0]], t);
    y += flow([[0, 0], [0.15, -0.17], [0.4, -0.1], [0.62, -0.05], [stagger, 0]], t);
    x += flow([[0, 0], [0.18, -0.14], [0.45, 0.06], [stagger, 0]], t);
    pitch += flow([[0, 0], [0.12, -0.2], [0.42, 0.09], [stagger, 0]], t);
    roll += flow([[0, 0], [0.16, 0.17], [0.42, -0.09], [0.66, 0.03], [stagger, 0]], t);
    yaw += flow([[0, 0], [0.18, -0.16], [0.5, 0.06], [stagger, 0]], t);
  } else if (act === "flinch") {
    const k = Math.sin(Math.PI * Math.min(1, t / flinch)) ** 2;
    [y, z, pitch, roll] = [y - 0.03 * k, z - 0.07 * k, pitch - 0.05 * k, roll + 0.03 * k];
  } else if (act === "rise") {
    y += flow([[0, -2.95], [0.12, -2.8], [0.5, -1.45], [0.86, -0.14], [1.02, 0.03], [1.18, -0.05], [1.4, 0]], t);
    roll += flow([[0, -0.42], [0.55, -0.36], [0.98, 0.07], [1.2, -0.02], [1.4, 0]], t);
    pitch += flow([[0, 0.3], [0.5, 0.22], [0.98, -0.05], [1.2, 0]], t);
  } else if (act === "broken" || act === "death") {
    const k = fallen(act, t);
    // Rid of its burden it rises first; before it stands again it strains twice.
    y += act === "broken" ? flow([[0, -0.2], [0.2, -0.03], [0.36, -0.06], [0.6, 0]], t) + 0.09 * ease(1.72, 1.86, t) * (1 - ease(1.9, 2.1, t)) + 0.05 * Math.max(0, k * (1 - k) * 4) * (t > 1.5 ? 1 : 0) : 0;
    z += act === "broken" ? flow([[0, -0.27], [0.2, 0.05], [0.4, 0]], t) : 0;
    const shiver = k * 0.006 * Math.sin(t * 31) * Math.max(0, drift(t, 3, 0.9));
    [x, y, z] = [lerp(x, -0.2, k), lerp(y, -1.53, k) + shiver, lerp(z, -0.34, k)];
    [pitch, yaw, roll] = [lerp(pitch, 0.35, k), lerp(yaw, 0.16, k), lerp(roll, 0.6, k) + shiver];
  }
  return { at: [x, y, z], turn: [pitch, yaw, roll] };
}

/** The share of a round for which a foot stands. It is a little less than half: as one pair comes down the other has just left the floor. */
const STANDS = 0.43;
const leaves = (k: number): number => k * k * (3 - 2 * k) - k;
/** Where a foot goes from the place where it stands at rest. `n` counts them: 0 and 1 the front ones, 2 and 3 those behind, right ones first. */
export function footOf(act: string, t: number, moment: Moment, s: number, front: boolean, close: number): Vec3 {
  const { time, seed, way, trod = way, speed } = moment;
  const n = (front ? 0 : 2) + (s > 0 ? 1 : 0);
  const c = clockOf(act, t);
  // Where he stands right beside it, that pair draws in under the beam, and does not go through him.
  let [x, y, z] = [-s * (front ? 0.3 : 0.86) * close, 0.12 * Math.sin(Math.PI * close) ** 2, (front ? -0.2 : 0.06) * close];
  if (c >= 0) {
    const order = [2, 3, 0, 1][n]!;
    const [out, home] = [(c - 0.03 - order * 0.1) / 0.3, (c - 2.1 - order * 0.14) / 0.36].map((k) => Math.min(1, Math.max(0, k))) as [number, number];
    const k = stride(out).along - stride(home).along;
    y += 0.13 * stride(out).up + 0.11 * stride(home).up;
    x += s * (front ? 0.2 : 0.13) * k * (1 - close);
    z += (front ? 0.13 : -0.16) * k * (1 - close);
  } else if (act === "walk") {
    const p = trod / STRIDE + (s > 0 ? 0.5 : 0) + (front ? 0 : -0.07);
    const k = p - Math.floor(p);
    const air = stride(Math.max(0, k - STANDS) / (1 - STANDS));
    const along = STRIDE * (k < STANDS ? STANDS / 2 - k : STANDS * (air.along - 0.5) + (1 - 2 * STANDS) * leaves((k - STANDS) / (1 - STANDS)));
    const { ahead, left } = wayOf(speed);
    [x, y, z] = [x + along * left - s * (front ? 0 : 0.07), y + 0.15 * air.up, z + along * ahead + (front ? 0.06 : 0.12)];
  } else if (act === "idle") {
    // Its habit: one foot knocks on the floor three times, as if to hear what is under it. Which one, nobody can say beforehand.
    const which = Math.floor(Math.abs(Math.sin((Math.floor(time / 2.6 + 0.001) + seed) * 78.2)) * 3) % 2;
    if (front && n === which) {
      const knocks = (t % 2.6) - 0.8;
      const up = knocks < 0 || knocks > 0.6 ? 0 : 0.075 * Math.sin((Math.min(knocks, 0.45) / 0.15) * Math.PI) ** 2;
      y += up;
      z += 0.5 * up;
    }
  } else if (act === "stagger") {
    // It catches itself, one foot after the other.
    const from = [0.17, 0.05, 0, 0.1][n]!;
    const [out, home] = [stride(Math.min(1, Math.max(0, (t - from) / 0.24))), stride(Math.min(1, Math.max(0, (t - 0.44 - from * 0.7) / 0.33)))];
    const k = out.along - home.along;
    x += (s * 0.13 - 0.06) * k;
    z += (front ? -0.05 : -0.25) * k;
    y += 0.12 * out.up + 0.09 * home.up;
  } else if (act === "rise") {
    const from = [0.02, 0.2, 0, 0.16][n]!;
    y += -2.95 * (1 - ease(from - 0.12, from + 0.86, t)) + 0.09 * Math.sin(Math.PI * ease(from + 0.55, from + 1.05, t)) ** 2;
  } else if (act === "broken" || act === "death") {
    const k = fallen(act, t, s > 0 ? 0.09 : 0);
    const lies = SPLAYED[n]!;
    const home: Vec3 = [act === "broken" ? s * (front ? 0.2 : 0.13) * (1 - ease(2.3, 2.9, t)) : 0, 0, act === "broken" ? (front ? 0.13 : -0.16) * (1 - ease(2.3, 2.9, t)) : 0];
    [x, y, z] = [lerp(home[0], lies[0], k), lerp(0, lies[1], k) + (act === "broken" && t > 1.5 ? 0.2 : 0.06) * 4 * k * (1 - k), lerp(home[2], lies[2], k)];
  }
  return [x, y, z];
}
/** Where each foot lies when it has broken down, from where it stood. */
const SPLAYED: readonly Vec3[] = [[-0.7, 0.055, 0.2], [0.72, 0.055, 0.42], [0.25, 0.06, -1.0], [0.42, 0.06, -0.9]];

/** How much of him is close beside its left (1) or right (-1) pair of beams, 0 to 1. */
export interface Near { x: number; z: number }
export const closeTo = (near: Near | undefined, s: number): number => {
  if (!near) return 0;
  return ease(1.95, 1.3, Math.hypot(near.x, near.z)) * ease(0.2, 0.7, s * near.x);
};
