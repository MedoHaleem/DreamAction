import { SWADDLER, swaddler } from "../../../src/levels/foes/swaddler";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Bone } from "../../arena/creatures/rig";
import { SIDES, type Timing } from "./terror-kit";

/** Where the joints of the Attic-Swaddler are. A straight beam and a shorter one stand lashed together on each side, a third lies over them, and from it hangs the bundle, head down. */

export const timing: Timing = { tune: swaddler.tune, gait: "walk", strike: "swing", gather: 0.6, hits: SWADDLER.swings, broken: SWADDLER.broken, round: 0.5 };
export const HIGH = 2.7;
/** Metres of one round of its gait: both sides have gone once. */
export const STRIDE = timing.round * swaddler.tune.speed;

export const RIDGE: Vec3 = [0, 2.46, 0];
export const TOP = (s: number): Vec3 => [s * 0.61, 2.46 + s * 0.025, 0];
export const LASH = (s: number): Vec3 => [s * 1.0, 1.16, -0.17];
export const BACK = (s: number): Vec3 => [s * 1.3, 0, -0.42], FRONT = (s: number): Vec3 => [s * 0.72, 0, 0.52];
export const INNER = (s: number): Vec3 => [s * 0.1, 2.4, 0.115], OUTER = (s: number): Vec3 => [s * 0.84, 1.8, 0.06];
/** Where the rope is tied to the beam, and to the bundle. */
export const KNOT: Vec3 = [0, 2.36, 0], SOLES: Vec3 = [0, 2.13, 0];
/** It bends at the hips and at the neck; the flame burns behind its ribs. */
export const HIPS: Vec3 = [0, 1.52, 0], NECK: Vec3 = [0, 0.82, 0], FLAME: Vec3 = [0, 1.06, 0.12];
/** From the knot to the crown of its head. */
export const LONG = KNOT[1] - 0.34;

/** Loose ends of the bandages: the bone that carries each, where it is sewn on, how long and wide it is, and which way it faces. */
export interface Tail { on: string; at: Vec3; long: number; wide: number; face: number }
export const TAILS: readonly Tail[] = [
  { on: "chest", at: [-0.262, 1.0, 0.07], long: 0.52, wide: 0.036, face: -1.2 }, { on: "chest", at: [0.292, 1.17, -0.02], long: 0.62, wide: 0.032, face: 1.65 },
  { on: "head", at: [0.13, 0.52, 0.085], long: 0.32, wide: 0.026, face: 1 }, { on: "chest", at: [-0.1, 1.08, -0.225], long: 0.6, wide: 0.04, face: Math.PI + 0.4 },
];
/** Where the moths sit: on which bone, and where on it. The last two never sit down. */
export const MOTHS: readonly [string, Vec3, number][] = [
  ["post-1", [-0.98, 1.58, 0.0], 0.5], ["post1", [0.74, 2.05, 0.03], -0.4], ["post1", [1.09, 1.36, 0.0], 0.9], ["front-1", [-0.79, 0.62, 0.36], 0.2], ["chest", [0.27, 1.27, 0.12], -0.7],
  ["ridge", [-0.5, 1.75, 0.35], 0.3], ["ridge", [0.55, 1.62, 0.3], -0.5],
];

export const bones: Bone[] = [
  { name: "ridge", at: RIDGE }, { name: "rope", parent: "ridge", at: KNOT }, { name: "cord", parent: "rope", at: KNOT },
  { name: "bundle", at: SOLES }, { name: "chest", parent: "bundle", at: HIPS }, { name: "head", parent: "chest", at: NECK }, { name: "flame", parent: "chest", at: FLAME },
];
for (const s of SIDES) bones.push({ name: `post${s}`, parent: "ridge", at: TOP(s) }, { name: `back${s}`, parent: `post${s}`, at: LASH(s) }, { name: `front${s}`, at: LASH(s) }, { name: `brace${s}`, at: INNER(s) });
TAILS.forEach(({ on, at, long }, i) => bones.push({ name: `tail${i}`, parent: on, at }, { name: `tip${i}`, parent: `tail${i}`, at: [at[0], at[1] - long * 0.45, at[2]] }));
MOTHS.forEach(([, at], i) => bones.push({ name: `moth${i}`, at }));
