import { footing } from "../ground";
import { mayAttack } from "../minds";
import {
  ahead, aimAt, blow, chance, clamp, type Foe, type FoeKind, flatGap, floorAt, hurt, isClear, layZone, moodOf, passes, PLAIN, sees, shove, smooth, type Spot, tell, throwBolt, turnTo, headingTo, type V3, type Volume, type World,
} from "../world";
import { shapes } from "./lampeel-shapes";

/**
 * The Lamp Eel: a river eel that has swallowed a street lamp, and holds it in its jaws. It breaks up through the deck,
 * spits embers or strikes down with the lamp, and goes below again. While it is under, its lamp shines through the deck
 * along the way it takes, so that whoever looks down knows where it comes up.
 *
 * What a level may tell it with `own` of its arrival:
 * - `spots: { x, y, z }[]`: where it can come up; `y` is the floor there. Without them it looks for places around him.
 * And in every step, on `foe.own`:
 * - `dark: boolean`: its lamp is out. Then it does not spit, and comes up as near to him as it may.
 *
 * Its body follows from one curve, worked out here and drawn from the same numbers by
 * `scripts/levels/creatures/lampeel.ts`: from the hole in the deck over three knots to the joint of its head.
 */

// ---------- Its body as a curve ----------

export type Vec = readonly [x: number, y: number, z: number];

export interface Stance {
  /** Three places of the body on its way up, and the end of its neck, in its own metres. The hole is at 0, 0, 0. */
  a: Vec;
  b: Vec;
  c: Vec;
  h: Vec;
  /** The head: nods down, turns to its left, tips its left side up. */
  head: Vec;
  /** How far the head is bent up against the end of the neck. */
  lift: number;
  /** 0 shut, 1 as in its portrait, 1.7 torn open. */
  jaw: number;
  /** 0 folded, 1 as in its portrait. */
  fin: number;
  gill: number;
  /** How bright the lamp is, and how high the flame in it stands: that is where it can be shot out. */
  flare: number;
  flame: number;
  /** Metres by which it has drawn itself back along its own curve, down into the hole. */
  run: number;
  /** How far the lamp stands upright on its lifted jaws instead of hanging between them. */
  stand: number;
}
/** As painted, though without the piece of body that lies on the ground. */
export const PORTRAIT: Stance = {
  a: [0.395, 0.5, -0.05], b: [0.27, 1, 0.02], c: [-0.065, 1.55, 0], h: [-0.01, 2.2, -0.045], head: [0, 0, 0], lift: 0, jaw: 1, fin: 1, gill: 0.4, flare: 1, flame: 0, run: 0, stand: 0,
};
/** Where the painted body goes into the ground, and how it leans there. */
export const PORTRAIT_FOOT: { at: Vec; way: Vec } = { at: [0.16, 0, -0.05], way: [0.72, 0.69, 0] };
const FOOT: typeof PORTRAIT_FOOT = { at: [0, 0, 0], way: [0, 1, 0] };

/** At ease in a fight: the painted curve over a hole that lies below its head, looking down at him. */
const EASE: Stance = { ...PORTRAIT, a: [0.29, 0.5, -0.02], b: [0.24, 1.0, 0.1], c: [-0.09, 1.56, 0.03], h: [-0.03, 2.1, 0.02], head: [0.1, 0, 0] };

type Ease = "in" | "out" | "even";
interface Key extends Partial<Stance> {
  t: number;
  /** How this key is come to. Without it the movement flows through, and rests only where it turns. */
  by?: Ease;
}
const EASES: Readonly<Record<Ease, (k: number) => number>> = { in: (k) => k ** 2.3, out: (k) => 1 - (1 - k) ** 2.4, even: (k) => k };

/** Every number of a stance, by itself. */
const VECS = ["a", "b", "c", "h", "head"] as const;
const NUMBERS = ["lift", "jaw", "fin", "gill", "flare", "flame", "run", "stand"] as const;
const flat = (s: Partial<Stance>): (number | undefined)[] => [...VECS.flatMap((name) => [0, 1, 2].map((i) => s[name]?.[i])), ...NUMBERS.map((name) => s[name])];
const REST = flat(EASE) as number[];
/** Seconds by which a number is ahead of the head: a movement begins in the deck and runs up the body. */
const LEADS = [0.09, 0.09, 0.09, 0.06, 0.06, 0.06, 0.03, 0.03, 0.03, ...REST.slice(9).map(() => 0)];

interface Track {
  t: readonly number[];
  v: readonly number[];
  by: readonly (Ease | undefined)[];
  /** How fast it goes through each key. */
  m: readonly number[];
}
function trackOf(keys: readonly Key[], n: number): Track {
  const own = keys.map((key) => ({ t: key.t, v: flat(key)[n], by: key.by })).filter((key): key is { t: number; v: number; by: Ease | undefined } => key.v !== undefined);
  if (own[0]?.t !== 0) own.unshift({ t: 0, v: REST[n]!, by: undefined });
  const [t, v] = [own.map((key) => key.t), own.map((key) => key.v)];
  const slope = t.slice(1).map((at, i) => (v[i + 1]! - v[i]!) / (at - t[i]!));
  // No faster than its slower side allows, so that it never runs past a key.
  const m = t.map((_, i) => (i === 0 || i === t.length - 1 || slope[i - 1]! * slope[i]! <= 0 ? 0 : (2 * slope[i - 1]! * slope[i]!) / (slope[i - 1]! + slope[i]!)));
  return { t, v, by: own.map((key) => key.by), m };
}
function follow({ t, v, by, m }: Track, at: number): number {
  const next = t.findIndex((when) => when > at);
  if (next === 0) return v[0]!;
  if (next < 0) return v[v.length - 1]!;
  const [i, long] = [next - 1, t[next]! - t[next - 1]!];
  const k = (at - t[i]!) / long;
  const ease = by[next];
  if (ease) return v[i]! + (v[next]! - v[i]!) * EASES[ease](k);
  const [k2, k3] = [k * k, k * k * k];
  return v[i]! * (2 * k3 - 3 * k2 + 1) + m[i]! * long * (k3 - 2 * k2 + k) + v[next]! * (3 * k2 - 2 * k3) + m[next]! * long * (k3 - k2);
}
const tracks = new WeakMap<readonly Key[], Track[]>();
function keyed(keys: readonly Key[], t: number): number[] {
  let own = tracks.get(keys);
  if (!own) tracks.set(keys, (own = REST.map((_, n) => trackOf(keys, n))));
  const early = smooth(0, 0.25, t);
  return own.map((track, n) => follow(track, t + LEADS[n]! * early));
}
const stanceOf = (v: readonly number[]): Stance => {
  const vec = (i: number): Vec => [v[i]!, v[i + 1]!, v[i + 2]!];
  const [lift, jaw, fin, gill, flare, flame, run, stand] = v.slice(15) as [number, number, number, number, number, number, number, number];
  return { a: vec(0), b: vec(3), c: vec(6), h: vec(9), head: vec(12), lift, jaw, fin, gill, flare, flame, run, stand };
};
export const mixed = (a: Stance, b: Stance, k: number): Stance => {
  const [from, to] = [flat(a) as number[], flat(b) as number[]];
  return stanceOf(from.map((v, i) => v + (to[i]! - v) * k));
};

// ---------- What it does ----------

export const ACTS = {
  idle: { seconds: 6, loops: true },
  rise: { seconds: 1.55, loops: false },
  /** The lamp flares, and spits. */
  windup: { seconds: 0.7, loops: false },
  spit: { seconds: 1.15, loops: false },
  /** It rears, and strikes down with the lamp. */
  raise: { seconds: 0.8, loops: false },
  hammer: { seconds: 1.4, loops: false },
  rest: { seconds: 1.15, loops: false },
  flinch: { seconds: 0.4, loops: false },
  stagger: { seconds: 0.6, loops: false },
  /** Its lamp was shot out: it falls on the deck and lies there. */
  daze: { seconds: 2.75, loops: false },
  sink: { seconds: 0.95, loops: false },
  /** Below the deck: nothing of it is seen. */
  under: { seconds: 1, loops: true },
  death: { seconds: 2.1, loops: false },
} as const;
export type ActName = keyof typeof ACTS;

/** Seconds of the moments that rules and picture share. */
export const WHEN = {
  rise: { breaks: 0.26, stands: 0.62, tips: 0.88, roars: 1.12 },
  spits: [0.06, 0.38, 0.7],
  raise: { locks: 0.56 },
  hammer: { hits: 0.12, frees: 0.78 },
  daze: { bursts: 0.03, falls: 0.62, flaps: [1.24, 1.7], wakes: 2.05 },
  sink: { under: 0.86 },
  death: { bursts: 0.16, falls: 0.98 },
} as const;
export const LAMPEEL = {
  /** Nearer than `near` it strikes; the lamp comes down between `reach[0]` and `reach[1]` metres ahead of the hole. */
  near: 3.5, reach: [1.35, 3.3], strikes: 0.95, damage: 14, push: 5,
  spits: { far: 19, speed: 4.6, homes: 1.2, r: 0.22, lasts: 5, damage: 8, health: 8 },
  /** Seconds it stays up at most, and attacks it makes before it changes its place. */
  stays: [5, 7], attacks: 2, sways: 0.65,
  /** Metres a second below the deck, and the seconds this takes. */
  swims: 9, under: [0.5, 1.15],
  /** Seconds after a hit in the gills in which another does not stop it. */
  steady: 3.2,
  /** No nearer to him than that does it come up. */
  apart: 3,
  /** What a shot is worth where the level has not said it: it shall live long enough to show both its attacks. */
  guard: 0.4,
} as const;

const [SPIT1, SPIT2, SPIT3] = WHEN.spits;
/** Pressed down into a tight coil, its head on one side as if it took aim: the picture of "now it spits". Its neck points the way the coil ends, for a sharp bend there would tear at its gills. */
const COILED: Partial<Stance> = { a: [0.32, 0.34, 0], b: [-0.2, 0.68, 0.22], c: [0.26, 1.06, 0], h: [0.02, 1.62, -0.24], head: [-0.24, 0, 0.3], jaw: 1.35, fin: 1.4, gill: 0.9, flare: 1.7, flame: 1 };
/** The spring let go: all of its length behind the lamp. */
const THROWN: Partial<Stance> = { a: [0.28, 0.44, 0.1], b: [0.02, 0.92, 0.34], c: [0.08, 1.48, 0.26], h: [0, 1.98, 0.44], head: [0.1, 0, 0], jaw: 1.75, fin: 0.6, gill: 1.2, flare: 2.3, flame: 1.15 };
/** Between two throws it draws only the upper half of itself back. */
const DRAWN: Partial<Stance> = { ...COILED, a: [0.3, 0.4, 0], b: [-0.12, 0.78, 0.24], c: [0.2, 1.18, 0.04], h: [0.02, 1.74, -0.14], fin: 1 };
/** The same to its other side. */
const CROSSED: Partial<Stance> = { ...DRAWN, a: [0.02, 0.42, 0], b: [0.3, 0.8, 0.22], c: [-0.16, 1.18, 0.04], h: [-0.02, 1.72, -0.14] };
/** As tall as it can: neck bent back, lamp against the sky. */
const REARED: Partial<Stance> = { a: [0.1, 0.72, 0.2], b: [-0.05, 1.42, 0.16], c: [0, 2.1, -0.3], h: [0, 2.66, -0.72], head: [-0.62, 0, 0], lift: -0.15, jaw: 1.15, fin: 1.25, gill: 0.8, flare: 1.9 };
/** On the deck, its neck over the edge of the hole and its gills open. */
const LYING: Partial<Stance> = { a: [0.12, 0.52, 0.14], b: [0.3, 0.74, 0.66], c: [0.2, 0.5, 1.24], h: [-0.06, 0.4, 1.76], head: [0.14, 0.32, 0.42], lift: -1.42, jaw: 1.35, fin: 0.05, gill: 1.3, flare: 0, flame: 0 };
/** Straight up out of the hole, nose to the sky: a street lamp like any other. */
const POST: Partial<Stance> = { a: [0, 0.55, 0], b: [0, 1.1, 0], c: [0, 1.65, 0], h: [0, 2.2, 0], head: [-1.42, 0, 0], lift: -1.42, jaw: 0.35, fin: 0, gill: 0.1, flame: 0, stand: 1 };

/** The blow, for the nearest and for the furthest place that it reaches. */
const strikes = (far: number): readonly Key[] => {
  const at = LAMPEEL.reach[far]!;
  const down: Partial<Stance> = far
    ? { a: [0.05, 0.78, 0.12], b: [0.06, 1.42, 0.72], c: [0.02, 1.4, 1.72], h: [0, 0.79, at - 0.62], head: [1.0, 0, 0], lift: -1.05 }
    : { a: [0.12, 0.8, -0.2], b: [0.14, 1.52, -0.14], c: [0.05, 1.6, 0.48], h: [0, 0.8, at - 0.5], head: [1.2, 0, 0], lift: -1.25 };
  const lower = (s: Partial<Stance>, by: number): Partial<Stance> => ({ ...s, a: [s.a![0] + 0.1, s.a![1] - by, s.a![2]], b: [s.b![0] + 0.12, s.b![1] - by * 1.6, s.b![2]], c: [s.c![0] + 0.06, s.c![1] - by * 1.8, s.c![2]] });
  const { hits, frees } = WHEN.hammer;
  return [
    { t: 0, ...REARED, h: [0, 2.7, -0.82], head: [-0.75, 0, 0], jaw: 1.1, flare: 2.2 },
    { t: hits, by: "in", ...down, jaw: 1.2, flare: 2.4 },
    // The weight of its body follows the lamp, and the head springs up once.
    { t: hits + 0.1, ...lower(down, 0.06), h: [0.02, 0.93, down.h![2] - 0.04], head: [down.head![0] - 0.12, 0, 0.08], jaw: 1.45, flare: 0.8, fin: 0.9 },
    { t: hits + 0.24, ...lower(down, 0.13), h: [0.04, 0.77, down.h![2] + 0.02], head: [down.head![0] + 0.05, 0.06, 0.14], jaw: 1.2, flare: 0.5, fin: 0.3, gill: 1.1 },
    { t: frees - 0.08, ...lower(down, 0.15), h: [0.04, 0.78, down.h![2]], head: [down.head![0], 0.04, 0.12], jaw: 1.25, flare: 0.6, fin: 0.2, gill: 1.2 },
    // It has to tear itself loose, and comes up too far.
    { t: frees + 0.24, a: [0.22, 0.6, -0.1], b: [0.3, 1.16, 0], c: [0.06, 1.62, 0.2], h: [-0.02, 1.86, 0.62], head: [0.62, 0, -0.1], lift: -0.35, fin: 0.7, gill: 0.8 },
    { t: frees + 0.42, a: [0.3, 0.52, -0.04], b: [0.2, 1.04, 0.02], c: [-0.12, 1.64, -0.06], h: [-0.03, 2.2, -0.1], head: [-0.06, 0, 0.05], lift: 0, jaw: 0.9, flare: 1.1, fin: 0.9, gill: 0.5 },
    { t: ACTS.hammer.seconds, ...EASE },
  ];
};
const [STRIKES_NEAR, STRIKES_FAR] = [strikes(0), strikes(1)];

const KEYS: Partial<Record<ActName, readonly Key[]>> = {
  rise: [
    { t: 0, ...POST, run: 3.5, flare: 1.4 },
    { t: 0.16, run: 3.3, by: "even" },
    { t: WHEN.rise.stands, by: "out", run: 0.78, flare: 1 },
    // There it stands and could be a street lamp.
    { t: WHEN.rise.tips, ...POST, run: 0.72, flare: 0.75, jaw: 0.4 },
    { t: WHEN.rise.roars, a: [0.18, 0.62, 0.02], b: [0.06, 1.24, 0.06], c: [-0.06, 1.84, -0.1], h: [-0.02, 2.42, -0.36], head: [-0.5, 0, 0], lift: -0.1, run: 0, stand: 0, jaw: 1.7, fin: 1.3, gill: 1.2, flare: 2 },
    { t: 1.32, a: [0.34, 0.46, 0.04], b: [0.26, 0.94, 0.2], c: [-0.08, 1.46, 0.22], h: [-0.03, 1.95, 0.3], head: [0.24, 0, 0], lift: 0, jaw: 1.25, fin: 1, gill: 0.7, flare: 1.4 },
    { t: ACTS.rise.seconds, ...EASE },
  ],
  windup: [
    { t: 0.14, a: [0.26, 0.54, 0], b: [0.24, 1.08, 0.12], c: [-0.04, 1.68, 0.14], h: [-0.02, 2.22, 0.2], head: [0.24, 0, 0], jaw: 0.8, flare: 0.5 },
    { t: 0.46, ...COILED },
    { t: ACTS.windup.seconds, ...COILED, h: [0.02, 1.58, -0.28], head: [-0.32, 0, 0.34], jaw: 1.45, flare: 2.2 },
  ],
  spit: [
    { t: 0, ...COILED, h: [0.02, 1.58, -0.28], head: [-0.32, 0, 0.34], jaw: 1.45, flare: 2.2 },
    { t: SPIT1, by: "in", ...THROWN },
    { t: SPIT1 + 0.15, ...CROSSED, head: [-0.18, -0.05, -0.26], flare: 1.4, jaw: 1.2 },
    { t: SPIT2 - 0.07, ...CROSSED, h: [-0.04, 1.66, -0.24], head: [-0.28, -0.05, -0.34], flare: 1.9 },
    { t: SPIT2, by: "in", ...THROWN, h: [0.08, 2.02, 0.4], head: [0.08, 0, -0.1] },
    { t: SPIT2 + 0.15, ...DRAWN, head: [-0.18, 0.05, 0.24], flare: 1.4, jaw: 1.2 },
    { t: SPIT3 - 0.07, ...COILED, h: [0.02, 1.6, -0.28], head: [-0.34, 0.05, 0.34], flare: 2, jaw: 1.5 },
    // The last one costs it the most.
    { t: SPIT3, by: "in", ...THROWN, h: [-0.04, 1.9, 0.6], head: [0.2, 0, -0.08], jaw: 1.9 },
    { t: SPIT3 + 0.14, a: [0.34, 0.44, 0.02], b: [0.12, 0.92, 0.24], c: [0.02, 1.42, 0.2], h: [0, 1.82, 0.34], head: [0.42, 0, 0], jaw: 1.4, flare: 0.8, flame: 0.5, fin: 0.7, gill: 1.1 },
    { t: ACTS.spit.seconds, a: [0.33, 0.47, 0], b: [0.25, 0.95, 0.14], c: [-0.08, 1.48, 0.14], h: [-0.02, 1.94, 0.2], head: [0.34, 0, 0.04], jaw: 1.2, flare: 0.6, flame: 0, fin: 0.5, gill: 1 },
  ],
  raise: [
    // Down and towards him first, as if it only looked closer.
    { t: 0.2, a: [0.35, 0.42, 0.08], b: [0.2, 0.86, 0.26], c: [-0.08, 1.34, 0.36], h: [-0.03, 1.76, 0.48], head: [0.36, 0, 0], jaw: 0.75, fin: 0.3, flare: 0.7 },
    { t: 0.56, ...REARED },
    { t: ACTS.raise.seconds, ...REARED, h: [0, 2.7, -0.82], head: [-0.75, 0, 0], jaw: 1.1, flare: 2.2 },
  ],
  rest: [
    { t: 0, a: [0.33, 0.47, 0], b: [0.25, 0.95, 0.14], c: [-0.08, 1.48, 0.14], h: [-0.02, 1.94, 0.2], head: [0.34, 0, 0.04], jaw: 1.2, flare: 0.6, fin: 0.5, gill: 1 },
    // The lamp is too heavy for it now: it pulls the head down, which bounces once and hangs there, panting.
    { t: 0.24, a: [0.36, 0.42, 0.02], b: [0.34, 0.86, 0.2], c: [0.06, 1.26, 0.42], h: [0.08, 1.4, 0.78], head: [0.62, 0, 0.2], lift: -0.35, jaw: 1.6, fin: 0.05, flare: 0.3, gill: 1.3 },
    { t: 0.33, c: [0.05, 1.31, 0.4], h: [0.07, 1.53, 0.74], head: [0.46, 0, 0.12], jaw: 1.25 },
    { t: 0.46, a: [0.35, 0.42, 0.02], b: [0.33, 0.87, 0.19], c: [0.06, 1.28, 0.4], h: [0.08, 1.45, 0.76], head: [0.58, 0.03, 0.17], jaw: 1.05, gill: 0.3 },
    { t: 0.6, c: [0.05, 1.33, 0.38], h: [0.06, 1.55, 0.7], head: [0.42, 0, 0.12], jaw: 1.65, gill: 1.35, flare: 0.5 },
    { t: 0.74, c: [0.06, 1.27, 0.4], h: [0.08, 1.44, 0.76], head: [0.6, -0.03, 0.16], lift: -0.35, jaw: 1, gill: 0.35, fin: 0.1, flare: 0.35 },
    // It heaves the lamp up again, and further than it needs.
    { t: 0.98, a: [0.22, 0.56, -0.05], b: [0.2, 1.1, -0.02], c: [-0.1, 1.7, -0.08], h: [-0.05, 2.25, -0.14], head: [-0.24, 0, -0.08], lift: 0, jaw: 1.35, fin: 1.2, gill: 0.9, flare: 1.4 },
    { t: ACTS.rest.seconds, ...EASE },
  ],
  flinch: [
    // A blow on the snout: the whole neck jumps back and aside, the jaws snap shut on the lamp, and it shakes the head once.
    { t: 0.06, by: "out", a: [0.16, 0.52, -0.1], b: [0.12, 1.02, -0.14], c: [-0.06, 1.54, -0.34], h: [-0.32, 1.98, -0.44], head: [-0.5, 0.42, 0.42], jaw: 1.7, fin: 1.4, gill: 1.1, flare: 1.8 },
    { t: 0.18, a: [0.32, 0.46, 0.02], b: [0.28, 0.92, 0.14], c: [0.02, 1.42, 0.2], h: [0.12, 1.86, 0.3], head: [0.34, -0.26, -0.22], jaw: 0.55, fin: 1.1, gill: 0.4, flare: 0.6 },
    { t: 0.29, h: [-0.06, 2.12, 0], head: [0.04, 0.1, 0.08], jaw: 1.1, gill: 0.6, flare: 1.1 },
    { t: ACTS.flinch.seconds, ...EASE },
  ],
  stagger: [
    // The pain runs through it like a whip: away, down on one side, and back over the other.
    { t: 0.08, by: "out", a: [0.14, 0.54, -0.1], b: [0.1, 1.08, -0.18], c: [0.18, 1.66, -0.34], h: [0.14, 2.2, -0.5], head: [-0.85, 0.4, 0.35], jaw: 1.8, fin: 1.2, gill: 1.4, flare: 2.2 },
    { t: 0.24, a: [0.34, 0.42, 0.04], b: [0.1, 0.86, 0.2], c: [-0.3, 1.3, 0.16], h: [-0.52, 1.64, 0.3], head: [0.62, -0.5, -0.5], jaw: 1.1, fin: 0.1, gill: 0.9, flare: 0.25 },
    { t: 0.42, a: [0.2, 0.5, 0], b: [0.32, 0.98, 0.08], c: [0.2, 1.5, 0.12], h: [0.24, 1.92, 0.24], head: [0.36, 0.34, 0.26], jaw: 1.4, fin: 0.2, gill: 1.3, flare: 0.9 },
    { t: ACTS.stagger.seconds, ...EASE },
  ],
  daze: [
    { t: 0, ...THROWN, flame: 0 },
    { t: 0.08, by: "out", a: [0.16, 0.54, -0.06], b: [-0.02, 1.08, -0.08], c: [0.1, 1.68, -0.32], h: [0.1, 2.2, -0.6], head: [-0.95, 0.28, 0.3], jaw: 1.9, fin: 1.3, gill: 1.4, flare: 0 },
    // For a moment it stands there and does not know it yet.
    { t: 0.34, a: [0.1, 0.6, 0], b: [0.06, 1.2, 0], c: [0, 1.76, -0.06], h: [-0.04, 2.3, -0.02], head: [-0.2, 0, -0.12], jaw: 1.5, fin: 0.7 },
    { t: WHEN.daze.falls, by: "in", ...LYING },
    { t: 0.74, ...LYING, c: [0.2, 0.58, 1.22], h: [-0.04, 0.54, 1.74], head: [0, 0.3, 0.3], jaw: 1.6 },
    { t: 0.9, ...LYING },
    { t: 1.06, ...LYING, b: [0.3, 0.8, 0.66], gill: 0.4, jaw: 1.05 },
    // It flaps as a fish does on dry land, once with its whole neck and once with what strength is left.
    { t: WHEN.daze.flaps[0], ...LYING, b: [0.24, 0.92, 0.6], c: [0.04, 0.84, 1.18], h: [-0.2, 0.74, 1.66], head: [-0.24, -0.1, 0.1], jaw: 1.7, fin: 0.9, gill: 1.5 },
    { t: WHEN.daze.flaps[0] + 0.14, by: "in", ...LYING, h: [-0.14, 0.4, 1.74], head: [0.16, 0.1, 0.3], jaw: 1.2, fin: 0.3 },
    { t: WHEN.daze.flaps[1] - 0.12, ...LYING, h: [-0.12, 0.4, 1.74], head: [0.14, 0.14, 0.34], gill: 0.4, jaw: 1.05 },
    { t: WHEN.daze.flaps[1], ...LYING, c: [0.14, 0.6, 1.22], h: [-0.02, 0.54, 1.72], head: [-0.04, 0.3, 0.32], jaw: 1.5, fin: 0.4, gill: 1.4 },
    { t: WHEN.daze.flaps[1] + 0.12, by: "in", ...LYING, gill: 0.8, jaw: 1.15 },
    { t: WHEN.daze.wakes, ...LYING, flare: 0 },
    // It coughs, and the lamp catches again.
    { t: 2.14, ...LYING, h: [-0.04, 0.5, 1.7], head: [-0.05, 0.28, 0.3], jaw: 1.8, flare: 1.8 },
    { t: 2.24, a: [0.2, 0.52, 0.06], b: [0.3, 0.94, 0.42], c: [0.16, 1.02, 0.94], h: [-0.02, 0.92, 1.38], head: [0.5, 0.2, 0.2], lift: -0.9, jaw: 1.1, flare: 0.3 },
    { t: 2.52, a: [0.28, 0.5, -0.06], b: [0.2, 1, 0], c: [-0.1, 1.6, 0], h: [-0.03, 2.14, 0], head: [-0.05, 0, -0.1], lift: 0, jaw: 0.9, fin: 0.9, gill: 0.7, flare: 1.4 },
    { t: ACTS.daze.seconds, ...EASE },
  ],
  sink: [
    // It fetches breath, looks up, and pours itself back into its hole, the lamp last.
    { t: 0.2, a: [0.18, 0.58, 0], b: [0.1, 1.18, 0.04], c: [-0.04, 1.78, 0], h: [-0.01, 2.36, 0.02], head: [-0.3, 0, 0], jaw: 1.4, fin: 1, gill: 1.1, flare: 1.2, run: 0, stand: 0 },
    { t: 0.44, ...POST, run: 0.5 },
    { t: WHEN.sink.under, by: "in", run: 3.5, flare: 1.4 },
    { t: ACTS.sink.seconds, run: 3.7 },
  ],
  under: [{ t: 0, ...POST, run: 3.7 }],
  death: [
    { t: 0.12, by: "out", a: [0.12, 0.56, -0.08], b: [0.02, 1.14, -0.16], c: [0.1, 1.74, -0.4], h: [0.08, 2.26, -0.66], head: [-0.95, 0.3, 0.3], jaw: 1.95, fin: 1.4, gill: 1.5, flare: 2.6 },
    // It stiffens as straight as the lamp's old post,
    { t: 0.42, a: [0.02, 0.62, 0], b: [-0.03, 1.26, 0], c: [0.03, 1.9, 0], h: [0, 2.52, 0.02], head: [-1.2, 0, 0], lift: -1.2, jaw: 1.5, fin: 1.2, gill: 0.6, flare: 0.5 },
    { t: 0.6, h: [0, 2.5, 0.06], head: [-1.05, 0, 0.04], jaw: 1.2, fin: 0.6 },
    // and falls like one.
    { t: 0.8, by: "in", a: [0.04, 0.58, 0.14], b: [0, 1.12, 0.5], c: [0, 1.58, 0.98], h: [0, 1.98, 1.44], head: [-0.5, -0.05, -0.06], lift: -1.2, jaw: 1.3, fin: 0.3 },
    { t: WHEN.death.falls, by: "even", a: [0.05, 0.6, 0.3], b: [0, 0.76, 0.92], c: [-0.04, 0.52, 1.52], h: [0, 0.4, 2.04], head: [0.1, -0.2, -0.3], lift: -1.42, jaw: 1.3, fin: 0, flare: 0.3 },
    { t: 1.1, c: [-0.04, 0.6, 1.5], h: [0, 0.52, 2.02], head: [-0.05, -0.24, -0.2], jaw: 1.7 },
    { t: 1.26, c: [-0.04, 0.5, 1.52], h: [0, 0.38, 2.04], head: [0.1, -0.24, -0.34], jaw: 1.1, flare: 0.1 },
    { t: ACTS.death.seconds, flare: 0 },
  ],
};

/** It sways as a weed does in the water, from the deck up; now and then it chews on the lamp, and swallows. */
function idles(t: number): number[] {
  const v = [...REST];
  const much = smooth(0, 0.8, t);
  const w = (Math.PI * 2 * 2) / ACTS.idle.seconds;
  const sway = (late: number): number => Math.sin(w * t - late);
  const nod = (late: number): number => Math.sin(w * 2 * t - late);
  for (const [i, late, wide] of [[0, 0, 0.12], [3, 0.8, 0.24], [6, 1.6, 0.34], [9, 2.3, 0.32]] as const) {
    v[i]! += sway(late) * wide * much;
    v[i + 1]! += nod(late) * 0.022 * much;
    v[i + 2]! += Math.cos(w * t - late) * 0.06 * much;
  }
  // It keeps its eyes on him, whatever its neck does.
  v[13]! -= sway(2.3) * 0.15 * much;
  v[14]! += sway(2.7) * 0.2 * much;
  const chews = CHEWS.reduce((sum, from) => sum + bump(t % ACTS.idle.seconds, from, from + 0.24), 0);
  v[12]! += (nod(2.6) * 0.03 - chews * 0.18) * much;
  v[16]! += (-chews * 0.6 + Math.sin(w * t) * 0.05) * much;
  v[17]! += Math.sin(w * t - 1) * 0.12 * much;
  v[18]! += (0.35 + 0.35 * Math.sin(w * 2 * t)) * much;
  v[19]! -= chews * 0.3 * much;
  return v;
}
export const CHEWS = [2.6, 2.95, 3.4] as const;
const bump = (t: number, from: number, to: number): number => Math.sin(Math.PI * clamp((t - from) / (to - from), 0, 1)) ** 2;

/** Numbers that go to its picture through `foe.way`, which a rooted one does not need: how far its blow reaches, how dark its lamp is, and whether the glass is still cold. */
export const wayOf = (reach: number, dim: number, cold = false): number => (cold ? 1e4 : 0) + Math.round(clamp(dim, 0, 1) * 100) * 10 + clamp(reach, 0, 9);
export const told = (way: number): { reach: number; dim: number; cold: boolean } => ({ reach: way % 10, dim: Math.floor((way % 1e4) / 10 + 1e-6) / 100, cold: way >= 1e4 });

export function stanceAt(act: string, t: number, way = 0): Stance {
  const { reach, dim, cold } = told(way);
  let v: number[];
  if (act === "hammer") {
    const [least, most] = LAMPEEL.reach;
    const k = clamp(((reach || 2.6) - least) / (most - least), 0, 1);
    const far = keyed(STRIKES_FAR, t);
    v = keyed(STRIKES_NEAR, t).map((near, i) => near + (far[i]! - near) * k);
  } else {
    const keys = KEYS[act as ActName];
    v = keys ? keyed(keys, t) : idles(t);
  }
  const s = stanceOf(v);
  return { ...s, flare: s.flare * (1 - dim), flame: cold ? 0 : Math.max(0, s.flame) * (1 - dim) };
}

// ---------- The curve itself ----------

const plus = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crossed = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec): Vec => {
  const long = Math.hypot(...a) || 1;
  return [a[0] / long, a[1] / long, a[2] / long];
};
/** Turned as the head is: tipped, then nodded, then turned to its left. */
export function turned([x, y, z]: Vec, [nod, yaw, tip]: Vec): Vec {
  const [x1, y1] = [x * Math.cos(tip) - y * Math.sin(tip), x * Math.sin(tip) + y * Math.cos(tip)];
  const [y2, z2] = [y1 * Math.cos(nod) - z * Math.sin(nod), y1 * Math.sin(nod) + z * Math.cos(nod)];
  return [x1 * Math.cos(yaw) + z2 * Math.sin(yaw), y2, z2 * Math.cos(yaw) - x1 * Math.sin(yaw)];
}
const about = (v: Vec, axis: Vec, a: number): Vec => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return plus(plus([v[0] * c, v[1] * c, v[2] * c], crossed(axis, v), s), axis, dot(axis, v) * (1 - c));
};

/** A place of the body: up towards the head, front towards the belly's side, and to its left. */
export interface Place {
  p: Vec;
  up: Vec;
  front: Vec;
  left: Vec;
}
export interface Spine {
  /** From the joint of the head down to the floor. */
  long: number;
  at(down: number): Place;
}
const STEPS = 9;
export function spineOf(s: Stance, foot = FOOT): Spine {
  const neck: Vec = [s.head[0] - s.lift, s.head[1], s.head[2]];
  const [end, front] = [turned([0, 1, 0], neck), turned([0, 0, 1], neck)];
  const knots = [foot.at, s.a, s.b, s.c, s.h];
  const gap = (i: number): number => Math.hypot(...plus(knots[i + 1]!, knots[i]!, -1));
  const ways = knots.map((_, i): Vec => {
    if (i === 0) return plus([0, 0, 0], foot.way, gap(0));
    if (i === 4) return plus([0, 0, 0], end, gap(3));
    const way = plus(knots[i + 1]!, knots[i - 1]!, -1);
    return [way[0] / 2, way[1] / 2, way[2] / 2];
  });
  const points: { p: Vec; up: Vec }[] = [];
  for (let i = 3; i >= 0; i--) for (let n = STEPS; n > (i ? 0 : -1); n--) {
    const [k, a, b, m, o] = [n / STEPS, knots[i]!, knots[i + 1]!, ways[i]!, ways[i + 1]!];
    const [k2, k3] = [k * k, k * k * k];
    const mix = (w: readonly [number, number, number, number]): Vec => [0, 1, 2].map((x) => a[x]! * w[0] + m[x]! * w[1] + b[x]! * w[2] + o[x]! * w[3]) as unknown as Vec;
    points.push({ p: mix([2 * k3 - 3 * k2 + 1, k3 - 2 * k2 + k, 3 * k2 - 2 * k3, k3 - k2]), up: unit(mix([6 * k2 - 6 * k, 3 * k2 - 4 * k + 1, 6 * k - 6 * k2, 3 * k2 - 2 * k])) });
  }
  // The belly's side goes down along the curve without twisting; what is left over at the floor is shared out over its length.
  const downs = [0];
  const fronts: Vec[] = [front];
  for (let i = 1; i < points.length; i++) {
    const [was, now] = [points[i - 1]!, points[i]!];
    downs.push(downs[i - 1]! + Math.hypot(...plus(now.p, was.p, -1)));
    const last = fronts[i - 1]!;
    fronts.push(unit(plus(last, now.up, -dot(last, now.up))));
  }
  const long = downs[downs.length - 1]!;
  const low = points[points.length - 1]!;
  const wish = unit(plus([0, 0, 1], low.up, -low.up[2]));
  const own = fronts[fronts.length - 1]!;
  const twist = Math.atan2(dot(crossed(own, wish), low.up), dot(own, wish));
  const placed = (p: Vec, up: Vec, plain: Vec, share: number): Place => {
    const ahead_ = about(plain, up, twist * share);
    return { p, up, front: ahead_, left: crossed(up, ahead_) };
  };
  return {
    long,
    at(down) {
      if (down < 0) return placed(plus(points[0]!.p, points[0]!.up, -down), points[0]!.up, front, 0);
      if (down >= long) return placed(plus(low.p, [0, -1, 0], down - long), low.up, own, 1);
      const i = Math.max(1, downs.findIndex((d) => d >= down));
      const [a, b] = [points[i - 1]!, points[i]!];
      const k = clamp((down - downs[i - 1]!) / (downs[i]! - downs[i - 1]! || 1), 0, 1);
      const way = unit([0, 1, 2].map((x) => a.up[x]! + (b.up[x]! - a.up[x]!) * k) as unknown as Vec);
      const side = [0, 1, 2].map((x) => fronts[i - 1]![x]! + (fronts[i]![x]! - fronts[i - 1]![x]!) * k) as unknown as Vec;
      return placed([0, 1, 2].map((x) => a.p[x]! + (b.p[x]! - a.p[x]!) * k) as unknown as Vec, way, unit(plus(side, way, -dot(side, way))), Math.max(0, down) / long);
    },
  };
}

/** Places on it, measured in the portrait: the joint of the head from the end of its neck, the others from that joint, a gill from the neck. */
export const PLACES = { joint: [0.22, 0.085], lamp: [0, 0.01, 0.525], skull: [0, 0.3, 0.12], gill: [0.27, 0.1] } as const;
/** The joint of the head: a little beyond the end of the curve, wherever its neck has come to. */
export function jointOf(s: Stance, spine = spineOf(s)): Vec {
  const { p, up, front } = spine.at(s.run);
  return plus(plus(p, up, PLACES.joint[0]), front, PLACES.joint[1]);
}
export const onHead = (s: Stance, at: Vec, spine = spineOf(s)): Vec => plus(jointOf(s, spine), turned(at, s.head));

// ---------- Its rules ----------

type Phase = "up" | "sink" | "under";
export interface EelOwn {
  spots: Spot[];
  /** Set by the level: its lamp is out. */
  dark?: boolean;
  phase: Phase;
  /** Seconds in this phase. */
  since: number;
  stays: number;
  attacks: number;
  /** Attacks that it has brought to an end in this stay: before the first, pain does not stop it. */
  finished: number;
  /** It has not attacked yet in its life. The glass of its lamp is cold, no flame stands in it, and it cannot be shot out: he is to see once what it does. */
  cold: boolean;
  /** Seconds it has swayed since it last did anything. */
  calm: number;
  act: "spit" | "hammer";
  spat: number;
  reach: number;
  zone: number | null;
  /** Seconds since its lamp was shot out, or since it was hit in the gills; else null. */
  daze: number | null;
  reel: number | null;
  /** Seconds for which pain does not make it writhe again. */
  steady: number;
  /** How dark its lamp is, 0..1. */
  dim: number;
  /** Where it goes below the deck, and how long that takes. */
  from: Spot;
  to: Spot;
  swims: number;
  /** For the page: it is given away by its own light and by no ring. */
  hangs: true;
}
export type Eel = Foe<EelOwn>;

export function doing(foe: Eel): { act: ActName; t: number } {
  const { mood, t, own } = foe;
  if (own.phase === "under") return { act: "under", t: own.since };
  if (own.daze !== null) return { act: "daze", t: own.daze };
  if (own.reel !== null) return { act: "stagger", t: own.reel };
  if (own.phase === "sink") return { act: "sink", t: own.since };
  switch (mood) {
    case "rise": case "flinch": case "rest": return { act: mood, t };
    case "windup": return { act: own.act === "spit" ? "windup" : "raise", t };
    case "lunge": return { act: own.act, t };
    default: return { act: "idle", t };
  }
}
const nowOf = (foe: Eel): Stance => {
  const { act, t } = doing(foe);
  return stanceAt(act, t, foe.way);
};
const inWorld = (foe: Eel, [x, y, z]: Vec): Spot => ahead(foe, z, x, y);
export const lampOf = (foe: Eel): Spot => inWorld(foe, onHead(nowOf(foe), PLACES.lamp));
/** Whether its lamp can be shot out now. */
const isOpen = (foe: Eel): boolean => foe.own.dim < 0.5 && !foe.own.cold && foe.own.daze === null && ((foe.mood === "windup" && foe.own.act === "spit" && foe.t > 0.28) || (foe.mood === "lunge" && foe.own.act === "spit" && foe.t < SPIT3 + 0.12));

function volumesOf(foe: Eel): Volume[] {
  const s = nowOf(foe);
  const spine = spineOf(s);
  const list: Volume[] = [];
  if (isOpen(foe)) list.push({ ...inWorld(foe, onHead(s, PLACES.lamp, spine)), r: 0.27, weak: true });
  const throat = spine.at(s.run + 0.09);
  for (const side of [1, -1]) list.push({ ...inWorld(foe, plus(plus(throat.p, throat.left, side * PLACES.gill[0]), throat.front, PLACES.gill[1])), r: 0.13, weak: true });
  list.push({ ...inWorld(foe, onHead(s, PLACES.skull, spine)), r: 0.39 });
  for (let down = s.run + 0.2; down < spine.long; down += 0.45) list.push({ ...inWorld(foe, spine.at(down).p), r: 0.36 });
  return list.filter(({ y }) => y > foe.y - 0.1);
}

const isUnder = (foe: Eel): boolean => foe.own.phase === "under" || (foe.own.phase === "sink" && foe.own.since > 0.72);
const heals = (foe: Eel): void => void ([foe.own.daze, foe.own.reel] = [null, null]);

/** Where it comes up next: of its own places, or of those around him; never too near, and where it sees him. */
function nextSpot(w: World, foe: Eel): Spot {
  const { spots, dark } = foe.own;
  const { hero } = w;
  const isFree = (at: Spot): boolean =>
    flatGap(at, hero) >= LAMPEEL.apart && !w.foes.some((other) => other !== foe && flatGap((other.own as Partial<EelOwn>).to ?? other, at) < 1.5);
  const seen = (at: Spot): boolean => isClear(w, [at.x, at.y + 2.2, at.z], [hero.x, hero.y + 1.3, hero.z]);
  if (spots.length) {
    const others = spots.filter((at) => flatGap(at, foe) > 0.5);
    const free = others.filter(isFree);
    const good = free.filter(seen);
    const list = good.length ? good : free;
    // Nowhere else to go: it comes up where it went down, if he does not stand there.
    if (!list.length) return isFree(foe) ? { x: foe.x, y: foe.y, z: foe.z } : others.sort((a, b) => flatGap(b, hero) - flatGap(a, hero))[0] ?? { x: foe.x, y: foe.y, z: foe.z };
    if (dark) return list.reduce((a, b) => (flatGap(b, hero) < flatGap(a, hero) ? b : a));
    return list[Math.floor(chance(w) * list.length)]!;
  }
  for (let i = 0; i < 24; i++) {
    const [way, far] = [chance(w) * Math.PI * 2, dark ? LAMPEEL.apart + chance(w) : 4.2 + chance(w) * 3.5];
    const at = { x: hero.x + Math.sin(way) * far, y: hero.y, z: hero.z + Math.cos(way) * far };
    if (flatGap(at, foe) < 2 || !isFree(at) || !holds(w, at) || !seen(at)) continue;
    return { ...at, y: floorAt(w, at) };
  }
  return { x: foe.x, y: foe.y, z: foe.z };
}
/** Ground all around a hole, and no wall in it. */
const holds = (w: World, at: Spot): boolean => [0, 1, 2, 3, 4, 5].every((i) => {
  const [x, z] = [at.x + Math.sin(i * 1.047) * 0.7, at.z + Math.cos(i * 1.047) * 0.7];
  const under = footing(w, { x, y: at.y, z }, 0.6);
  return under !== null && Math.abs(under.y - at.y) < 0.4 && isClear(w, [at.x, at.y + 0.5, at.z], [x, at.y + 0.5, z]);
});

function comesUp(w: World, foe: Eel): void {
  const { own } = foe;
  Object.assign(foe, { x: own.to.x, y: own.to.y, z: own.to.z, was: { ...own.to } });
  foe.on = footing(w, foe, 1)?.floor ?? foe.on;
  foe.heading = headingTo(foe, w.hero);
  [own.phase, own.since, own.attacks, own.finished, own.calm] = ["up", 0, 0, 0, 0];
  own.stays = LAMPEEL.stays[0] + chance(w) * (LAMPEEL.stays[1] - LAMPEEL.stays[0]);
  moodOf(foe, "rise");
  tell(w, "rise", foe);
}
function goesDown(w: World, foe: Eel): void {
  const { own } = foe;
  [own.phase, own.since] = ["sink", 0];
  own.from = { x: foe.x, y: foe.y, z: foe.z };
  own.to = own.from;
  moodOf(foe, "chase");
  w.events.push({ kind: "own", what: "lampeel-sinks", x: foe.x, y: foe.y, z: foe.z });
}
function dropZone(w: World, foe: Eel): void {
  if (foe.own.zone !== null) w.zones = w.zones.filter(({ id }) => id !== foe.own.zone);
  foe.own.zone = null;
}
/** Where the lamp would come down now, if it struck at him. */
function markFor(w: World, foe: Eel): Spot {
  foe.own.reach = clamp(flatGap(foe, w.hero), ...LAMPEEL.reach);
  const at = ahead(foe, foe.own.reach);
  return { ...at, y: floorAt(w, { ...at, y: foe.y }, 0.8) };
}

function begins(w: World, foe: Eel, act: EelOwn["act"]): void {
  const { own } = foe;
  [own.act, own.spat] = [act, 0];
  own.attacks++;
  moodOf(foe, "windup");
  tell(w, "windup", foe);
  if (act !== "hammer") return;
  const warn = ACTS.raise.seconds + WHEN.hammer.hits;
  own.zone = layZone(w, foe, markFor(w, foe), { kind: "lampeel-blow", warn, lasts: 0.05, damage: LAMPEEL.damage, r: LAMPEEL.strikes }).id;
}
function spits(w: World, foe: Eel): void {
  const { spits: own } = LAMPEEL;
  const from = lampOf(foe);
  const to = { x: w.hero.x, y: w.hero.y + 1.15, z: w.hero.z };
  // Each on a way of its own, so that three of them are more than one.
  const aside = [0, 0.3, -0.3][foe.own.spat] ?? 0;
  const { vx, vy, vz } = aimAt(from, to, own.speed);
  const [c, s] = [Math.cos(aside), Math.sin(aside)];
  throwBolt(w, foe, from, { vx: vx * c + vz * s, vy, vz: vz * c - vx * s }, { kind: "lampeel-ember", damage: own.damage, r: own.r, lasts: own.lasts, homes: own.homes, health: own.health });
  foe.own.spat++;
}
function strikesDown(w: World, foe: Eel): void {
  const at = ahead(foe, foe.own.reach);
  at.y = floorAt(w, { ...at, y: foe.y }, 0.8);
  blow(w, foe, at);
  w.events.push({ kind: "own", what: "lampeel-blow", ...at });
  // The lamp hurts by its mark on the floor. Its neck comes down behind that: nobody stands safely under it.
  const { hero } = w;
  const along = clamp((hero.x - foe.x) * Math.sin(foe.heading) + (hero.z - foe.z) * Math.cos(foe.heading), 0.6, foe.own.reach);
  if (flatGap(hero, ahead(foe, along)) < 0.6 && Math.abs(hero.y - at.y) < 1.4) foe.struck = hurt(w, LAMPEEL.damage, { ...at, y: at.y + 0.6 });
  if (foe.struck) shove(w, foe, LAMPEEL.push);
}
/** Whoever the lamp has hit flies away from its hole. The mark lies right under him, and knows no such way. */
function throwsBack(w: World, foe: Eel): void {
  const zone = w.zones.find(({ id }) => id === foe.own.zone);
  if (!foe.struck && zone && zone.hit !== null) {
    foe.struck = true;
    shove(w, foe, LAMPEEL.push);
  }
  if (!zone) foe.own.zone = null;
}

function thinks(w: World, foe: Eel, dt: number): void {
  const { own } = foe;
  const { hero } = w;
  [foe.vx, foe.vz] = [0, 0];
  foe.guard ??= LAMPEEL.guard;
  own.since += dt;
  own.steady = Math.max(0, own.steady - dt);
  const out = Boolean(own.dark) || (own.daze !== null && own.daze < WHEN.daze.wakes);
  own.dim = own.dark || out ? Math.min(1, own.dim + dt / 0.16) : Math.max(0, own.dim - dt / 0.3);
  foe.way = wayOf(own.reach, own.daze === null ? own.dim : 0, own.cold);
  const gap = flatGap(foe, hero);
  const turns = (share: number): void => void (foe.heading += clamp(turnTo(foe.heading, headingTo(foe, hero)) * (1 - (1 - share) ** (dt * 60)), -3.2 * dt, 3.2 * dt));

  if (own.daze !== null) {
    if (passes(own.daze, dt, WHEN.daze.falls)) w.events.push({ kind: "own", what: "lampeel-falls", ...ahead(foe, 1.8) });
    if (passes(own.daze, dt, WHEN.daze.wakes)) w.events.push({ kind: "own", what: "lampeel-wakes", ...lampOf(foe) });
    if ((own.daze += dt) < ACTS.daze.seconds) return;
    heals(foe);
    moodOf(foe, "chase");
    // It has had enough of this place.
    own.attacks = LAMPEEL.attacks;
    own.calm = 0;
    return;
  }
  if (own.reel !== null) {
    if ((own.reel += dt) < ACTS.stagger.seconds) return;
    heals(foe);
    moodOf(foe, "chase");
    own.calm = LAMPEEL.sways;
    return;
  }
  if (own.phase === "sink") {
    if (own.since < ACTS.sink.seconds) return;
    [own.phase, own.since] = ["under", 0];
    own.to = nextSpot(w, foe);
    own.swims = clamp(flatGap(own.from, own.to) / LAMPEEL.swims, ...LAMPEEL.under);
    return;
  }
  if (own.phase === "under") {
    if (own.since >= own.swims) comesUp(w, foe);
    return;
  }
  switch (foe.mood) {
    case "rise":
      turns(0.1);
      if (foe.t < ACTS.rise.seconds) break;
      // It has come for him: nothing lies between its roar and its first attack.
      own.calm = LAMPEEL.sways;
      moodOf(foe, "chase");
      break;
    case "chase": {
      turns(0.1);
      own.calm += dt;
      if (own.calm < LAMPEEL.sways) break;
      if (own.attacks >= LAMPEEL.attacks || own.since > own.stays) {
        goesDown(w, foe);
        break;
      }
      const level = Math.abs(hero.y - foe.y) < 1.6;
      if (gap < LAMPEEL.near && level && sees(w, foe, hero) && !w.foes.some((other) => other !== foe && other.who === "lampeel" && other.mood === "windup" && (other as Eel).own.act === "hammer")) begins(w, foe, "hammer");
      else if (!own.dark && gap < LAMPEEL.spits.far && Math.abs(turnTo(foe.heading, headingTo(foe, hero))) < 0.4 && mayAttack(w, foe) && isClear(w, posOf(lampOf(foe)), [hero.x, hero.y + 1.2, hero.z])) begins(w, foe, "spit");
      break;
    }
    case "windup": {
      const spit = own.act === "spit";
      if (spit && own.dark) {
        moodOf(foe, "chase");
        break;
      }
      const zone = w.zones.find(({ id }) => id === own.zone);
      if (spit || foe.t < WHEN.raise.locks) {
        turns(0.16);
        if (zone) Object.assign(zone, markFor(w, foe));
      }
      if (foe.t < (spit ? ACTS.windup : ACTS.raise).seconds) break;
      moodOf(foe, "lunge");
      tell(w, "lunge", foe);
      break;
    }
    case "lunge": {
      const before = foe.t - dt;
      if (own.act === "spit") {
        turns(0.05);
        if (!own.dark) for (const when of WHEN.spits) if (before < when && foe.t >= when) spits(w, foe);
      } else if (before < WHEN.hammer.hits && foe.t >= WHEN.hammer.hits) strikesDown(w, foe);
      else if (foe.t > WHEN.hammer.hits) throwsBack(w, foe);
      if (foe.t < ACTS[own.act].seconds) break;
      own.calm = 0;
      own.finished++;
      own.cold = false;
      moodOf(foe, own.act === "spit" ? "rest" : "chase");
      break;
    }
    case "rest":
      turns(0.05);
      if (foe.t >= ACTS.rest.seconds) moodOf(foe, "chase");
      break;
    case "flinch":
      if (foe.t >= ACTS.flinch.seconds) moodOf(foe, "chase");
      break;
    case "stagger":
      moodOf(foe, "chase");
      break;
    case "held":
  }
}
const posOf = ({ x, y, z }: Spot): V3 => [x, y, z];

export const lampeel: FoeKind = {
  says: "Watch the floorboards glow where it swims — shoot the flame in its jaws when it rises.",
  tune: {
    ...PLAIN, radius: 0.42, weakRadius: 0.13, faces: 0, health: 80, speed: 0, tall: 3, rooted: true, ranged: true, heavy: true,
    near: LAMPEEL.near, reach: LAMPEEL.reach[1], windup: ACTS.windup.seconds, rise: ACTS.rise.seconds, rest: ACTS.rest.seconds, flinch: ACTS.flinch.seconds, stagger: ACTS.stagger.seconds, damage: LAMPEEL.damage,
  },
  shapes,
  starts(w, foe: Eel, given) {
    const here = { x: foe.x, y: foe.y, z: foe.z };
    const { spots } = given;
    foe.own = {
      spots: Array.isArray(spots) ? (spots as Spot[]).map(({ x, y, z }) => ({ x, y: y ?? here.y, z })) : [], phase: "up", since: 0, stays: LAMPEEL.stays[0] + chance(w) * (LAMPEEL.stays[1] - LAMPEEL.stays[0]), attacks: 0, finished: 0, cold: true, calm: 0,
      act: "spit", spat: 0, reach: 2.6, zone: null, daze: null, reel: null, steady: 0, dim: 0, from: here, to: here, swims: 0, hangs: true, dark: given.dark === true,
    };
  },
  think: thinks,
  /** Shot in the lamp while that is open, it goes out; shot in the gills, it writhes, and does not finish what it began; but not before its first attack is over, and not twice in a row. */
  takes(w, foe: Eel, hit) {
    const { own } = foe;
    // Until it roars it is all spray and slabs, and nothing gets through to it.
    if (foe.mood === "rise" && foe.t < WHEN.rise.roars) return 0;
    if (own.phase !== "up" || foe.mood === "rise") return hit.points;
    const wasOut = own.daze !== null;
    if (isOpen(foe) && hit.weak && atLamp(w, foe)) {
      [own.daze, own.reel, own.dim] = [0, null, 1];
      moodOf(foe, "stagger");
      w.events.push({ kind: "own", what: "lampeel-out", ...lampOf(foe) });
    } else if (hit.weak && !wasOut && own.finished > 0 && own.steady === 0 && foe.mood !== "lunge") {
      [own.reel, own.steady] = [0, LAMPEEL.steady];
      dropZone(w, foe);
      moodOf(foe, "stagger");
      w.events.push({ kind: "own", what: "lampeel-hurt", x: foe.x, y: foe.y + 2, z: foe.z });
    } else if ((!hit.weak || own.finished === 0) && (foe.mood === "chase" || foe.mood === "rest")) moodOf(foe, "flinch");
    return hit.points;
  },
  volumes: (foe: Eel) => volumesOf(foe),
  aloft: (foe: Eel) => isUnder(foe),
  danger: (foe: Eel) => (foe.own.daze !== null || foe.own.reel !== null ? null : foe.mood === "windup" ? (foe.own.act === "spit" ? ACTS.windup.seconds : ACTS.raise.seconds + WHEN.hammer.hits) - foe.t : foe.mood === "lunge" && foe.own.act === "hammer" && foe.t < WHEN.hammer.hits ? WHEN.hammer.hits - foe.t : null),
  doing: (foe: Eel) => doing(foe),
  falls: (w, foe: Eel) => dropZone(w, foe),
};
/** Whether his last shot met the lamp and not the gills beside it. */
function atLamp(w: World, foe: Eel): boolean {
  const [shot] = w.events.flatMap((event) => (event.kind === "shot" ? [event] : [])).slice(-1);
  if (!shot) return false;
  const list = volumesOf(foe).filter(({ weak }) => weak);
  const off = (to: V3, one: Volume): number => Math.hypot(to[0] - one.x, to[1] - one.y, to[2] - one.z) - one.r;
  return [shot, ...shot.more].some(({ hit, id, to }) => hit === "weak" && id === foe.id && list.every((one) => off(to, one) >= off(to, list[0]!) - 1e-6));
}
