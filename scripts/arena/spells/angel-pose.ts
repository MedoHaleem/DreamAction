import { SPELLS } from "../../../src/arena/spells";

/**
 * How the Guardian Angel moves. Everything is in her own metres: 0, 0, 0 is the place on the floor where she lands,
 * she looks along +z, her own left is +x. Any second can be asked for on its own.
 */

export type V = [number, number, number];

export const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const times = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const long = (a: V): number => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V): V => times(a, 1 / (long(a) || 1));
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
export const mid = (a: Readonly<V>, b: Readonly<V>, k: number): V => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
export const held = (v: number): number => Math.max(0, Math.min(1, v));
export const smooth = (a: number, b: number, v: number): number => {
  const k = held((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** A number between 0 and 1 that belongs to `i`, always the same one. */
export const odd = (i: number, k = 0): number => {
  const v = Math.sin(i * 12.9898 + k * 78.233 + 4.1) * 43758.5453;
  return v - Math.floor(v);
};

export const { lands: LANDS, lasts: LASTS, radius: RADIUS } = SPELLS.angel;
/** A star opens and she hangs in it with her wings wide; at `FALLS` she stoops, and at `LEAPS` she leaves the floor again. */
export const FALLS = 0.33;
export const LEAPS = 2.2;
/** Where she appears: high over the far edge of the floor, and well to his right. */
const HIGH = 3.5;
const ASIDE = [12.9, -5.5] as const;
const BEYOND = [-4.7, -11] as const;
const CLIMB = 1.7;
/** Her fist strikes the middle, so all of her is this far behind it. */
export const BACK = 0.5;

/** How much of `ASIDE` the picture has room for: on a tall screen she would come from outside it. */
let room = 1;
export const fit = (aspect: number): void => void (room = Math.max(0.36, Math.min(1, aspect / 1.6)));

/** Where all of her is: up in the sky, then down, still, and up again. */
export function root(t: number): V {
  if (t < LANDS) {
    const p = held((t - FALLS) / (LANDS - FALLS)) ** 1.5;
    // She lifts a little before she drops.
    const up = 0.55 * smooth(0.1, FALLS + 0.02, t) * (1 - p);
    // She crosses his picture first and comes at him last: straight on, he would see her hang in one place.
    const [aside, beyond] = [(1 - p) * (1 - 0.42 * Math.sin(Math.PI * p)), 1 - p];
    return [ASIDE[0] * room * aside + BEYOND[0] * beyond, HIGH * (1 - p ** 1.9) + up, ASIDE[1] * aside + BEYOND[1] * beyond];
  }
  const up = held((t - LEAPS) / (LASTS - LEAPS));
  return [0, CLIMB * up ** 1.6, -0.5 * up * up];
}

/** Far away she is drawn larger, or she would be a speck; she has her own size again before she lands. */
export const bigAt = (t: number): number => 1 + 0.7 * (1 - smooth(FALLS + 0.15, LANDS - 0.08, t));
/** How far she is turned out of her way of standing, towards where she flies. */
export function veerAt(t: number): number {
  if (t <= FALLS || t >= LANDS) return 0;
  const [a, b] = [root(t - 0.002), root(t)];
  return Math.atan2(b[0] - a[0], b[2] - a[2]) * smooth(FALLS, FALLS + 0.18, t) * (1 - smooth(LANDS - 0.14, LANDS, t));
}

/** One pose in numbers. Metres and radians; points are where hips, feet and wrists are. */
const REST = {
  /** The hips, how far they lean forward, how much further the chest does, how it is turned to her left, and the head upon it. */
  px: 0.04, py: 1.76, pz: 0.12, lean: 0, bend: 0, turn: 0, nod: 0,
  // Her left foot stays where it lands until she flies; the right one comes up beside it.
  lfx: 0.3, lfy: 0.07, lfz: 0.34, rfx: -0.18, rfy: 0.07, rfz: 0,
  lhx: 0.86, lhy: 1.72, lhz: 0.3, rhx: -0.86, rhy: 1.72, rhz: 0.3,
  /** Wings: how the three lengths of the arm stand, from sideways up; then the feathers at the tip and at the back. */
  a1: 0.42, a2: 0.78, a3: 0.6, tip: 0.86, back: -1.4,
  /** How far the whole wing leans forward, is swept behind her, and how long its feathers are. */
  tilt: 0, sweep: 0.22, full: 1,
  halo: 1,
};
export type Pose = typeof REST;
const NAMES = Object.keys(REST) as (keyof Pose)[];

const WIDE: Partial<Pose> = { a1: 0.34, a2: 0.6, a3: 0.42, tip: 0.6, back: -1.3, sweep: 0.12, full: 1.04 };
/** Swept back like a falcon's: an arrowhead, not a bundle. */
const SWEPT: Partial<Pose> = { a1: -0.42, a2: -0.72, a3: -1.2, tip: -1.42, back: -1.6, sweep: 0.42, full: 1 };
/** She hangs in the sky and looks down on him, everything open. */
const CALLED: Partial<Pose> = {
  py: 1.76, lean: 0.12, bend: 0.1, nod: 0.25, lfx: 0.12, lfy: 0, lfz: -0.25, rfx: -0.12, rfy: 0.1, rfz: -0.4,
  lhx: 1.05, lhy: 1.95, lhz: 0.35, rhx: -1.05, rhy: 1.95, rhz: 0.35, ...WIDE, a1: 0.5, a2: 0.8, a3: 0.62, tip: 0.85, tilt: 0.1, halo: 0.8,
};
/** Head first, one fist ahead. */
const DIVE: Partial<Pose> = {
  py: 1.55, pz: -1, lean: 2, bend: 0.2, nod: -0.7, lfx: 0.13, lfy: 2.85, lfz: -2.1, rfx: -0.13, rfy: 2.75, rfz: -2.2,
  lhx: 0.42, lhy: 1.75, lhz: -0.75, rhx: -0.22, rhy: 0.3, rhz: 0.55, ...SWEPT, tilt: 2.6, halo: 0.7,
};
const DOWN: Partial<Pose> = {
  py: 0.76, pz: -0.3, lean: 0.58, bend: 0.44, turn: 0.34, nod: 0.1, rfx: -0.3, rfy: 0.12, rfz: -1.02,
  // The free arm is flung up behind her: whoever stands before her does not hide that.
  lhx: 0.98, lhy: 2.3, lhz: -0.62, rhx: -0.4, rhy: 0.12, rhz: 0.68,
};
const KEYS: readonly (readonly [number, Partial<Pose>])[] = [
  [0, { ...CALLED, a1: -0.7, a2: 0.4, a3: -0.6, tip: -0.9, sweep: 0.8, lhx: 0.5, lhy: 1.5, rhx: -0.5, rhy: 1.5 }],
  [0.22, CALLED],
  // The wings go up before they shut, and the fist is drawn back.
  [FALLS, { ...CALLED, py: 1.9, lean: 0.35, bend: 0.3, a1: 0.82, a2: 1.15, a3: 1, tip: 1.2, sweep: 0.3, tilt: 0.4, rhx: -0.7, rhy: 2.5, rhz: -0.35 }],
  [FALLS + 0.17, DIVE],
  // The last metres: the fist goes back once more, her legs come under her.
  [LANDS - 0.1, { ...DIVE, rhx: -0.62, rhy: 1.35, rhz: -0.2, lhx: 0.35, lhy: 0.7, lhz: 0.75 }],
  // The fist is down first; the knee and the weight come after it.
  [LANDS, { ...DOWN, py: 0.9, pz: -0.42, lean: 0.95, bend: 0.4, ...SWEPT, a1: -0.62, a2: -0.82, a3: -1.05, tip: -1.2, tilt: 2.5, sweep: 0.3, halo: 0.6, lhy: 1.5 }],
  // Pressed flat by her own weight, for as long as it takes to feel it.
  [LANDS + 0.045, { ...DOWN, py: 0.56, bend: 0.72, nod: 0.5, lhx: 1.05, lhy: 1.62, ...SWEPT, a1: -0.4, a2: -0.7, a3: -1, tip: -1.1, tilt: 2, sweep: 0.5, halo: 0.75 }],
  [LANDS + 0.085, { ...DOWN, py: 0.55, bend: 0.74, nod: 0.52, lhx: 1.08, lhy: 1.8, ...WIDE, a1: 0, a2: -0.15, a3: -0.5, tip: -0.7, tilt: 1.1, sweep: 0.5, halo: 0.8 }],
  // The wings are flung out past their place, low, and swing back.
  [LANDS + 0.2, { ...DOWN, py: 0.72, nod: 0.32, ...WIDE, a1: 0.16, a2: 0.2, a3: -0.06, tip: 0.3, tilt: 0.1, sweep: -0.12, full: 1.08, halo: 1.35 }],
  [LANDS + 0.36, { ...DOWN, py: 0.8, nod: 0.24, ...WIDE, a1: 0.5, a2: 0.82, a3: 0.72, tip: 0.8, tilt: 0.08, sweep: 0.14, halo: 1.02 }],
  [LANDS + 0.44, { ...DOWN, nod: 0, ...WIDE, tilt: 0.06 }],
  // She looks up first, then the weight goes over the left foot.
  [LANDS + 0.55, { ...DOWN, py: 0.82, nod: -0.5, lhy: 2.15, ...WIDE, a1: 0.3, tilt: 0.05 }],
  [LANDS + 0.76, {
    py: 1.42, pz: -0.12, lean: 0.24, bend: 0.2, turn: 0.12, nod: -0.25, rfx: -0.25, rfy: 0.16, rfz: -0.45,
    lhx: 0.95, lhy: 1.5, lhz: 0.02, rhx: -0.7, rhy: 1.12, rhz: 0.42, a1: 0.3, a2: 0.62, a3: 0.45, tip: 0.6, back: -1.3, sweep: 0.16,
  }],
  [LANDS + 0.95, { py: 1.78, lean: -0.04, bend: -0.07, nod: -0.1, a1: 0.4, a2: 0.7, a3: 0.5, tip: 0.66, back: -1.3, halo: 1.08 }],
  [LEAPS - 0.14, { py: 1.77, bend: -0.03, nod: -0.04, a1: 0.34, a2: 0.62, a3: 0.42, tip: 0.6, back: -1.3 }],
  // She gathers herself, wings high, and beats them down once to go.
  [LEAPS, { py: 1.4, lean: 0.26, bend: 0.18, nod: 0.05, a1: 0.8, a2: 1.18, a3: 1.12, tip: 1.3, back: -1.2, sweep: 0.4, lhx: 0.6, lhy: 1.22, lhz: -0.2, rhx: -0.6, rhy: 1.22, rhz: -0.2 }],
  [LEAPS + 0.2, {
    py: 1.87, bend: -0.16, nod: -0.4, a1: -0.18, a2: -0.12, a3: -0.42, tip: -0.55, back: -1.55, sweep: -0.22, lfx: 0.2, lfy: 0.02, lfz: 0, rfy: 0.02, rfz: -0.2,
    lhx: 0.95, lhy: 1.75, lhz: 0.2, rhx: -0.95, rhy: 1.75, rhz: 0.2, halo: 1.15,
  }],
  [LEAPS + 0.48, {
    py: 1.85, bend: -0.22, nod: -0.5, a1: 0.5, a2: 0.85, a3: 0.72, tip: 0.8, back: -1.3, sweep: 0.3, lfx: 0.14, lfy: -0.03, lfz: -0.2, rfy: -0.02, rfz: -0.34,
    lhx: 0.95, lhy: 2.35, lhz: 0.3, rhx: -0.95, rhy: 2.35, rhz: 0.3, halo: 0.9,
  }],
  [LASTS, {
    py: 1.85, bend: -0.24, nod: -0.55, a1: 0.8, a2: 1.15, a3: 1.05, tip: 1.2, back: -1.3, sweep: 0.3, lfx: 0.14, lfy: -0.03, lfz: -0.2, rfy: -0.02, rfz: -0.34,
    lhx: 0.7, lhy: 2.9, lhz: 0.3, rhx: -0.7, rhy: 2.9, rhz: 0.3, halo: 0.5,
  }],
];
const SECONDS = KEYS.map(([at]) => at);
const VALUES = NAMES.map((name) => KEYS.map(([, pose]) => pose[name] ?? REST[name]));
/** Speed at each key: none where a value turns or holds, and otherwise it passes through without a stop. */
const SPEEDS = VALUES.map((list) => list.map((_, i) => {
  if (i === 0 || i === list.length - 1) return 0;
  const [h0, h1] = [SECONDS[i]! - SECONDS[i - 1]!, SECONDS[i + 1]! - SECONDS[i]!];
  const [d0, d1] = [(list[i]! - list[i - 1]!) / h0, (list[i + 1]! - list[i]!) / h1];
  return d0 * d1 <= 0 ? 0 : (3 * (h0 + h1)) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1);
}));

export function poseAt(t: number): Pose {
  let i = 0;
  while (i < SECONDS.length - 2 && t > SECONDS[i + 1]!) i++;
  const h = SECONDS[i + 1]! - SECONDS[i]!;
  const k = held((t - SECONDS[i]!) / h);
  const [k2, k3] = [k * k, k * k * k];
  const out = {} as Pose;
  NAMES.forEach((name, n) => {
    const [v, s] = [VALUES[n]!, SPEEDS[n]!];
    out[name] = (2 * k3 - 3 * k2 + 1) * v[i]! + (k3 - 2 * k2 + k) * h * s[i]! + (3 * k2 - 2 * k3) * v[i + 1]! + (k3 - k2) * h * s[i + 1]!;
  });
  // What stands is never dead still.
  const calm = smooth(LANDS + 0.4, LANDS + 0.7, t) * (1 - smooth(LEAPS - 0.15, LEAPS, t));
  const breath = Math.sin(t * 4.2);
  out.py += breath * 0.012 * calm;
  out.a1 += Math.sin(t * 3.4) * 0.05 * calm;
  out.tip += Math.sin(t * 3.4 - 0.9) * 0.07 * calm;
  return out;
}

/** Three directions of a part: to her left, up along it, and out of its front. */
export interface Frame { x: V; u: V; f: V }
export function frame(pitch: number, yaw: number): Frame {
  const [cp, sp, cy, sy] = [Math.cos(pitch), Math.sin(pitch), Math.cos(yaw), Math.sin(yaw)];
  return { x: [cy, 0, -sy], u: [sy * sp, cp, cy * sp], f: [sy * cp, -sp, cy * cp] };
}
export const inside = ({ x, u, f }: Frame, a: number, b: number, c: number): V => [
  x[0] * a + u[0] * b + f[0] * c, x[1] * a + u[1] * b + f[1] * c, x[2] * a + u[2] * b + f[2] * c,
];

/** The joint between two lengths `a` and `b` that lead from one point towards another, bent towards `pole`; and where the end comes to. */
export function bent(from: V, to: V, a: number, b: number, pole: V): [joint: V, end: V] {
  const way = sub(to, from);
  const far = Math.min(Math.max(long(way), Math.abs(a - b) + 0.01), (a + b) * 0.998);
  const d = unit(way);
  const p = sub(pole, from);
  const side = unit(add(p, d, -dot(p, d)));
  const along = (a * a - b * b + far * far) / (2 * far);
  return [add(add(from, d, along), side, Math.sqrt(Math.max(0, a * a - along * along))), add(from, d, far)];
}

/** Where every joint is; the left one stands first in a pair. */
export interface Body {
  pose: Pose;
  root: V;
  hips: V; chest: V; neck: V; head: V;
  low: Frame; high: Frame; face: Frame;
  arms: [V, V, V][];
  legs: [V, V, V][];
}

const SHOULDER = 0.31;
export function bodyAt(t: number): Body {
  const pose = poseAt(t);
  const at = root(t);
  const put = (x: number, y: number, z: number): V => [at[0] + x, at[1] + y, at[2] + z - BACK];
  const low = frame(pose.lean, pose.turn * 0.4);
  const high = frame(pose.lean + pose.bend, pose.turn);
  const face = frame(pose.lean + pose.bend + pose.nod, pose.turn * 0.3);
  const hips = put(pose.px, pose.py, pose.pz);
  const chest = add(add(hips, low.u, 0.4), high.u, 0.42);
  const neck = add(chest, high.u, 0.17);
  const head = add(neck, face.u, 0.26);
  const arms = ([1, -1] as const).map((s): [V, V, V] => {
    const shoulder = add(chest, high.x, SHOULDER * s);
    const wrist = s > 0 ? put(pose.lhx, pose.lhy, pose.lhz) : put(pose.rhx, pose.rhy, pose.rhz);
    // Elbows point out, back and down.
    const pole = add(add(add(shoulder, high.x, s * 0.8), high.f, -0.9), [0, -0.5, 0]);
    const [elbow, hand] = bent(shoulder, wrist, 0.62, 0.58, pole);
    return [shoulder, elbow, hand];
  });
  const legs = ([1, -1] as const).map((s): [V, V, V] => {
    const hip = add(hips, low.x, 0.14 * s);
    const foot = s > 0 ? put(pose.lfx, pose.lfy, pose.lfz) : put(pose.rfx, pose.rfy, pose.rfz);
    const [knee, ankle] = bent(hip, foot, 0.88, 0.87, add(add(hip, low.f, 2), low.u, s > 0 ? 0.4 : -1));
    knee[1] = Math.max(knee[1], at[1] + 0.13);
    return [hip, knee, ankle];
  });
  return { pose, root: at, hips, chest, neck, head, low, high, face, arms, legs };
}

/** In the fall she leans over to him, so that he sees the breadth of her wings and not their edge. */
const bankAt = (t: number): number => -0.85 * smooth(FALLS + 0.02, FALLS + 0.2, t) * (1 - smooth(LANDS - 0.2, LANDS - 0.02, t));

/** From where a point of her is to where it is seen: larger and turned while she is far. All of her, and what goes with her, passes through it. */
export function seenAt(t: number, { chest }: Body, size = 1): { at: (p: V) => V; way: (d: V) => V; big: number } {
  const [big, veer] = [bigAt(t) * size, veerAt(t)];
  const [c, s] = [Math.cos(veer), Math.sin(veer)];
  const bank = bankAt(t);
  const along = bank ? unit(sub(root(t), root(t - 0.004))) : ([0, 0, 1] as V);
  const [cb, sb] = [Math.cos(bank), Math.sin(bank)];
  const way = ([x, y, z]: V): V => {
    const v: V = [x * c + z * s, y, z * c - x * s];
    return bank ? add(add(times(v, cb), cross(along, v), sb), along, dot(along, v) * (1 - cb)) : v;
  };
  return { at: (p) => add(chest, way(sub(p, chest)), big), way, big };
}
