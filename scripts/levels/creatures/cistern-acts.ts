import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { CISTERN, type CisternOwn, GULP_SNAPS, jetAngle, slopeOf, STANCE, whirlAt, WIDENS } from "../../../src/levels/foes/cistern";
import { type Foe, STEP } from "../../../src/levels/world";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Act, type Glow, lerp, type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { MEET_CRACK, MEET_EYE, MEET_KEYS, MEET_SECONDS, meetCalls, meetFoot, meetStrains } from "./cistern-meet";
import { ankleOf, HATCH, hipOf, LEG, LEGS, NOZZLE, SPOUTS, STOWED, TORN } from "./cistern-shape";

/**
 * How the Cistern moves. The body follows lists of postures; the feet are where the rules have them standing or stepping,
 * and legs, hips and the water in the tank answer to that. Without a fight, in the workshop, the feet are worked out here.
 */

type Three = readonly [number, number, number];
type Two = readonly [number, number];
/** Metres and radians. Turns are x (forward), y (to its left), z (its left side up). */
interface Posture {
  /** How far the whole body is from where it is modelled, and its turn on its hips. */
  base: Three;
  lean: Three;
  /** The tank on the belly, which follows late. */
  tank: Three;
  /** The lid: how hard it is thrown up, and how it lies. One side of it always stays on the tank. */
  lid: Three;
  /** How far the lid has slid off, forward and to its left. */
  slip: Two;
  /** How far the round hatch stands open. */
  hatch: readonly [number];
  /** The pipes, the same on both sides: how far they swing forward and out at the flange, the elbow and the collar. */
  arm: Two;
  /** How far the pipes reach forward from the flange, as arms do. */
  sweep: readonly [number];
  fore: Two;
  nose: Two;
  /** How much further the left one is forward than the right one. */
  odd: readonly [number];
  /** The valves, in turns. */
  valve: readonly [number];
  /** How far the crack has burst open. */
  gape: readonly [number];
  /** The bright middle of its eye: to its left, and up. */
  eye: Two;
  /** The tank swollen, or drawn together. */
  swell: readonly [number];
}
type Name = keyof Posture;
const STAND: Posture = {
  base: [0, -0.12, 0], lean: [0, 0, 0], tank: [0, 0, 0], lid: [0, 0, 0], slip: [0, 0], hatch: [0], arm: [0, 0], sweep: [0], fore: [0, 0], nose: [0, 0], odd: [0], valve: [0], gape: [0], eye: [0, 0], swell: [0],
};
const NAMES = Object.keys(STAND) as Name[];
/** Seconds by which a part comes later than the hips. */
const LATE: Readonly<Partial<Record<Name, number>>> = { tank: 0.05, lid: 0.07, arm: 0.05, sweep: 0.05, fore: 0.1, nose: 0.14, odd: 0.05 };
type Keys = readonly (readonly [second: number, change: Partial<Posture>])[];

/** Through keys of [second, value] without a halt at those that lie on the way: it only rests where the value turns round. */
export function flow(keys: readonly (readonly [number, number])[], t: number): number {
  const last = keys.length - 1;
  if (t <= keys[0]![0]) return keys[0]![1];
  if (t >= keys[last]![0]) return keys[last]![1];
  const i = keys.findIndex(([at]) => at > t) - 1;
  const rise = (n: number): number => (n < 0 || n >= last ? 0 : (keys[n + 1]![1] - keys[n]![1]) / (keys[n + 1]![0] - keys[n]![0]));
  const speed = (n: number): number => {
    const [a, b] = [rise(n - 1), rise(n)];
    return n === 0 || n === last || a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const [[t0, a], [t1, b]] = [keys[i]!, keys[i + 1]!];
  const long = t1 - t0;
  const k = (t - t0) / long;
  const [k2, k3] = [k * k, k * k * k];
  return a * (2 * k3 - 3 * k2 + 1) + speed(i) * long * (k3 - 2 * k2 + k) + b * (3 * k2 - 2 * k3) + speed(i + 1) * long * (k3 - k2);
}

/** Every key says only what changes; the rest stays as it was in the key before. */
const filled = new WeakMap<Keys, readonly (readonly [number, Posture])[]>();
function between(keys: Keys, t: number): Posture {
  let whole = filled.get(keys);
  if (!whole) {
    let now = STAND;
    whole = keys.map(([at, change]) => [at, (now = { ...now, ...change })] as const);
    filled.set(keys, whole);
  }
  const list = whole;
  return Object.fromEntries(NAMES.map((name) => [name, STAND[name].map((_, i) => flow(list.map(([at, p]) => [at, p[name][i]!] as const), t - (LATE[name] ?? 0)))])) as unknown as Posture;
}

// ---------- The postures ----------

const TAU = Math.PI * 2;
const { stomp: ST, jets: JE, flood: FL, squat: SQ, lob: LO, gulp: GU, breaks: BR } = CISTERN;
/** Sat down on its belly, as a tank that stands on a roof. */
const DOWN = -1.69;

const ACTS: Readonly<Record<string, Act & { keys?: Keys }>> = {
  idle: { seconds: 6.4, loops: true },
  walk: { seconds: 2, loops: true },
  rise: {
    seconds: 4.2, loops: false, keys: [
      [0, { base: [0, DOWN, 0], eye: [0, -0.1] }],
      // Only the eye wakes at first. Then a shudder runs up the tank.
      [0.5, { eye: [0.1, 0.02] }],
      [0.75, { eye: [-0.1, 0.03], tank: [0, 0.03, 0.02], lid: [0.02, 0, 0.02] }],
      [0.9, { tank: [0, -0.03, -0.02], lid: [0.1, 0.05, -0.05], eye: [0, 0] }],
      [1.05, { tank: [0, 0.02, 0.015], lid: [0, 0, 0], arm: [-0.12, 0.1] }],
      [1.9, { base: [0, DOWN + 0.1, 0], tank: [0.03, 0, 0] }],
      [2.15, { base: [0, DOWN, 0], lean: [0.05, 0, 0], arm: [-0.3, 0.3], fore: [0, 0.3] }],
      // All four push at once.
      [2.6, { base: [0, 0.0, 0], lean: [-0.06, 0, 0], tank: [-0.05, 0, 0], arm: [0.2, 0.12], fore: [0.1, 0.1] }],
      [2.72, { base: [0, 0.03, 0], lid: [0.16, -0.05, 0.03] }],
      [2.95, { base: [0, -0.3, 0], lean: [0.05, 0, 0], tank: [0.04, 0, 0], lid: [0, 0, 0], arm: [-0.12, 0], fore: [-0.1, 0] }],
      // Draws breath, and calls: the lid flies up, and both pipes are thrown wide.
      [3.24, { base: [0, -0.5, -0.12], lean: [0.12, 0, 0], tank: [0.04, 0, 0], swell: [1.4], arm: [0.3, -0.02], fore: [0.25, 0] }],
      [3.42, { base: [0, 0.03, -0.06], lean: [-0.3, 0, 0], tank: [-0.07, 0, 0], swell: [-0.7], lid: [0.6, -0.16, 0], arm: [-0.75, 0.85], fore: [-0.3, 0.75], nose: [-0.3, 0.2], valve: [1], eye: [0, 0.06] }],
      [3.72, { base: [0, -0.02, -0.08], lean: [-0.27, 0, 0], lid: [0.5, -0.12, 0.03], arm: [-0.68, 0.75], fore: [-0.25, 0.65] }],
      [3.95, { base: [0, -0.24, 0.05], lean: [0.07, 0, 0], tank: [0.04, 0, 0], swell: [0], lid: [0, 0, 0], arm: [0.15, 0.05], fore: [0.15, 0.05], nose: [0, 0], valve: [0], eye: [0, 0] }],
      [4.2, { ...STAND }],
    ],
  },
  // Only in the scene in which he meets it.
  meet: { seconds: MEET_SECONDS, loops: false, keys: MEET_KEYS },
  breaks: {
    seconds: BR.seconds, loops: false, keys: [
      [0, {}],
      // Something in it gives way slowly: it draws itself together over it, and swells.
      [0.3, { base: [0, -0.34, 0.05], lean: [0.12, 0, 0], tank: [0.03, 0, 0], swell: [1.3], arm: [0.25, -0.05], fore: [0.3, 0] }],
      [BR.gives - 0.05, { base: [0, -0.44, 0.06], lean: [0.15, 0, 0], tank: [0.04, 0, 0], swell: [2.3], arm: [0.35, -0.08], fore: [0.4, 0] }],
      [BR.gives + 0.1, { base: [0, 0.03, -0.24], lean: [-0.26, 0.08, 0.1], tank: [-0.08, 0, 0.04], swell: [-1.2], lid: [0.6, -0.16, 0.12], arm: [-1.0, 0.75], fore: [-0.4, 0.6], valve: [0.6] }],
      [0.98, { base: [0.08, -0.72, 0.1], lean: [0.12, 0, -0.16], tank: [0.05, 0, -0.05], swell: [0], lid: [0.06, 0.04, -0.06], arm: [0.25, 0.1], fore: [0.2, 0.1] }],
      [1.24, { base: [0.04, -0.4, 0.02], lean: [-0.05, 0, 0.03], tank: [-0.02, 0, 0.02], lid: [0.1, 0, 0], arm: [-0.08, 0.05], fore: [-0.05, 0], valve: [0] }],
      [BR.seconds, { ...STAND }],
    ],
  },
  stagger: {
    seconds: 2.6, loops: false, keys: [
      [0, {}],
      // Thrown back by its own belly. Then the front left foot skids away, and that knee goes down.
      [0.12, { base: [0, 0.02, -0.3], lean: [-0.28, 0.05, 0.06], tank: [-0.08, 0, 0.03], lid: [0.22, -0.12, 0.1], arm: [-0.8, 0.4], gape: [0.6], odd: [0.2] }],
      [0.32, { base: [0.12, -0.5, -0.12], lean: [-0.12, 0, -0.1], tank: [-0.02, 0, 0.03], arm: [0.2, 0.2], gape: [1] }],
      [0.5, { base: [0.34, -1.2, 0.02], lean: [-0.06, 0.04, -0.31], tank: [0.05, 0, -0.06], lid: [0.3, 0.02, -0.12], arm: [0.3, 0], hatch: [0.9], gape: [1.1], eye: [0.05, -0.1] }],
      [0.66, { base: [0.32, -1.05, 0], lean: [-0.09, 0.02, -0.22], tank: [0, 0, 0.02], lid: [0.02, 0.02, -0.02], arm: [-0.1, 0.05], hatch: [0.4], odd: [-0.1] }],
      [0.86, { base: [0.32, -1.13, 0], lean: [-0.09, 0.02, -0.27], tank: [0.01, 0, -0.02], hatch: [0.6] }],
      [1.25, { base: [0.3, -1.07, -0.03], lean: [-0.12, 0.03, -0.24], gape: [0.98], hatch: [0.45], eye: [-0.04, -0.1] }],
      [1.65, { base: [0.32, -1.12, 0], lean: [-0.1, 0.01, -0.27], gape: [1.06], hatch: [0.6] }],
      // Gathers itself, and gets the leg under it again.
      [2.0, { base: [0.2, -1.16, 0.02], lean: [0.02, 0, -0.2], gape: [0.95], eye: [0, 0], arm: [0.1, 0] }],
      [2.34, { base: [-0.04, -0.02, 0.03], lean: [0.05, 0, 0.05], tank: [0.02, 0, 0.02], lid: [0.12, 0.02, 0.02], hatch: [0], gape: [0], arm: [-0.1, 0.1] }],
      [2.6, { ...STAND }],
    ],
  },
  death: {
    seconds: 3.6, loops: false, keys: [
      [0, {}],
      [0.2, { base: [0, 0.02, -0.16], lean: [-0.24, 0, 0.04], tank: [-0.06, 0, 0], lid: [0.5, -0.2, 0.15], arm: [-1.1, 0.7], fore: [-0.4, 0.6], gape: [0.5], hatch: [0.3], valve: [0.4] }],
      [0.5, { base: [0.04, -0.1, -0.06], lean: [-0.1, 0, -0.08], lid: [0.12, 0.1, -0.12], arm: [-0.2, 0.3], fore: [0, 0.3] }],
      // The front left leg gives way first, then all of them.
      [0.86, { base: [0.32, -1.02, 0.3], lean: [0.2, 0.06, -0.26], tank: [0.05, 0, -0.04], arm: [0.2, 0.5], fore: [0.1, 0.4], hatch: [1.1] }],
      [0.98, { base: [0.3, -0.94, 0.28], lean: [0.16, 0.06, -0.21] }],
      [1.16, { base: [0.26, -1.08, 0.22], lean: [0.15, 0.08, -0.2], hatch: [1.7] }],
      [1.42, { base: [0.2, -1.52, 0.16], lean: [0.04, 0.12, -0.16], tank: [0.02, 0, -0.03], lid: [0.34, 0.1, -0.12], slip: [0.12, 0.16], gape: [1], arm: [-0.3, 0.4], valve: [1] }],
      [1.58, { base: [0.2, -1.42, 0.16], lean: [0.0, 0.12, -0.12], lid: [0.12, 0.2, -0.2], slip: [0.3, 0.42] }],
      [1.78, { base: [0.2, -1.51, 0.16], lean: [0.03, 0.12, -0.17], arm: [0.1, 0.3], fore: [0, 0.3], hatch: [2.1] }],
      [2.6, { base: [0.2, -1.5, 0.16], lean: [0.04, 0.12, -0.18], lid: [0, 0.22, -0.3], slip: [0.36, 0.52], arm: [0.05, 0.22], fore: [0, 0.2], eye: [0, -0.12] }],
      [3.6, {}],
    ],
  },
  stomp: {
    seconds: ST.seconds, loops: false, keys: [
      [0, {}],
      [0.3, { base: [0, -0.2, 0], hatch: [0], arm: [0.1, 0.25], fore: [0, 0.3] }],
      [ST.first + ST.every * 3 + ST.hits, { base: [0, -0.24, 0.02], arm: [0.1, 0.25], fore: [0, 0.3] }],
      // The last one is too much for it: it stays bent over that foot, out of breath.
      [4.5, { base: [0, -0.86, 0.16], lean: [0.04, 0, 0], tank: [0.05, 0, 0], arm: [-0.3, 0], fore: [-0.2, 0], lid: [0.08, 0.04, 0.03] }],
      [4.75, { base: [0, -0.74, 0.1], lean: [-0.08, 0, 0], tank: [0, 0, 0], lid: [0, 0, 0], arm: [0.1, 0.05], fore: [0.05, 0.05] }],
      [5.0, { base: [0, -0.8, 0.08], lean: [-0.1, 0, 0] }],
      [5.32, { base: [0, -0.06, 0], lean: [0.02, 0, 0], arm: [0.05, 0], fore: [0.05, 0] }],
      [5.5, { ...STAND }],
    ],
  },
  jets: {
    seconds: JE.seconds, loops: false, keys: [
      [0, {}],
      // The pipes swing back first, and it rises.
      [0.3, { base: [0, 0.0, 0.1], lean: [0.08, 0, 0], arm: [0.75, 0.15], fore: [0.35, 0.1], nose: [0.1, 0] }],
      [0.62, { base: [0, -1.0, -0.05], lean: [-0.06, 0, 0], arm: [-1.3, 0.1], fore: [-0.1, 0], nose: [0.4, 0], valve: [0.4], lid: [0.03, 0, 0] }],
      [0.8, { base: [0, -1.36, -0.12], lean: [0.02, 0, 0], arm: [-1.62, 0], fore: [0, 0], nose: [0.77, 0], valve: [1] }],
      [1.0, { base: [0, -1.3, 0.0], lean: [0, 0, 0], arm: [-1.57, 0], valve: [1.5] }],
      [JE.from + 0.08, { base: [0, -1.31, -0.2], lean: [-0.07, 0, 0], lid: [0.1, -0.04, 0], valve: [2] }],
      [1.5, { base: [0, -1.3, -0.16], lean: [-0.045, 0, 0], lid: [0.06, 0, 0.02] }],
      // It leans harder against it the longer it lasts, and the tank draws in as it runs empty.
      [2.6, { base: [0, -1.22, -0.06], lean: [0.02, 0, 0], valve: [2.4], swell: [-0.5] }],
      [JE.to, { base: [0, -1.16, 0.02], lean: [0.07, 0, 0], valve: [2.6], swell: [-1] }],
      // Nothing left to lean against: it stumbles forward, and the pipes drop.
      [JE.to + 0.26, { base: [0, -1.0, 0.26], lean: [0.16, 0, 0], tank: [0.05, 0, 0], arm: [-1.2, 0.05], fore: [0.1, 0.05], nose: [0.5, 0], lid: [0.12, 0, 0], valve: [1.6] }],
      [JE.to + 0.62, { base: [0, -0.95, -0.12], lean: [-0.17, 0, 0], tank: [-0.02, 0, 0], arm: [0.26, 0.05], fore: [0.2, 0], nose: [0, 0], lid: [0, 0, 0], valve: [0.6], swell: [-0.4] }],
      [JE.to + 0.9, { base: [0, -0.88, -0.12], lean: [-0.19, 0, 0.02], tank: [0, 0, 0], arm: [-0.16, 0.02], fore: [-0.12, 0] }],
      [JE.to + 1.18, { base: [0, -0.92, -0.1], lean: [-0.16, 0, -0.02], arm: [0.08, 0], fore: [0.05, 0], swell: [0] }],
      [JE.seconds - 0.2, { base: [0, -0.04, 0.02], lean: [0.02, 0, 0], arm: [0.05, 0], fore: [0.04, 0], valve: [0] }],
      [JE.seconds, { ...STAND }],
    ],
  },
  flood: {
    seconds: FL.seconds, loops: false, keys: [
      [0, {}],
      [0.2, { base: [0, -0.3, 0.06], lean: [0.06, 0, 0] }],
      // All its water runs to the back.
      [0.62, { base: [0, -0.34, -0.42], lean: [-0.3, 0, 0], tank: [-0.1, 0, 0], lid: [0.05, -0.05, 0], arm: [-0.5, 0.2], fore: [-0.3, 0.2] }],
      [0.86, { base: [0, -0.4, -0.5], lean: [-0.36, 0, 0], tank: [-0.13, 0, 0], hatch: [0.05], eye: [0, 0.05] }],
      [1.0, { base: [0, -0.36, -0.4], lean: [-0.3, 0, 0], hatch: [1.5] }],
      [FL.pours, { base: [0, -0.72, 0.34], lean: [0.44, 0, 0], tank: [0.08, 0, 0], hatch: [2.3], arm: [0.8, 0.35], fore: [0.3, 0.3], lid: [0.14, 0.1, 0] }],
      [1.34, { base: [0, -0.8, 0.42], lean: [0.52, 0, 0], tank: [0.13, 0, 0], hatch: [2.15] }],
      [1.6, { base: [0, -0.72, 0.36], lean: [0.45, 0, 0], tank: [0.1, 0, 0], hatch: [2.25], arm: [0.45, 0.2], fore: [0.2, 0.2], lid: [0.03, 0.02, 0] }],
      [2.2, { base: [0, -0.7, 0.36], lean: [0.5, 0, 0], tank: [0.13, 0, 0], arm: [0.5, 0.2] }],
      [FL.ends, { base: [0, -0.62, 0.3], lean: [0.5, 0, 0], tank: [0.13, 0, 0] }],
      // Lighter now than it thought: it comes up too far and reels.
      [3.0, { base: [0, -0.02, -0.2], lean: [-0.22, 0, 0], tank: [-0.07, 0, 0], hatch: [1.3], arm: [-0.5, 0.1], fore: [-0.3, 0.1], lid: [0.12, -0.05, 0.04] }],
      [3.35, { base: [0, -0.4, -0.14], lean: [-0.2, 0, 0.05], tank: [0.02, 0, 0.02], hatch: [2.0], arm: [0.2, 0], fore: [0.1, 0], lid: [0, 0, 0] }],
      [3.8, { base: [0, -0.34, -0.12], lean: [-0.2, 0, -0.04], tank: [0, 0, -0.02], hatch: [1.7], arm: [-0.05, 0], fore: [0, 0] }],
      [4.12, { base: [0, -0.3, 0], lean: [-0.04, 0, 0], tank: [0, 0, 0], hatch: [0] }],
      [4.24, { base: [0, -0.2, 0.05], lean: [0.07, 0, 0], lid: [0.06, 0.03, 0], hatch: [0.12] }],
      [4.4, { hatch: [0], lean: [0, 0, 0] }],
      [4.8, { ...STAND }],
    ],
  },
  squat: {
    seconds: SQ.seconds, loops: false, keys: [
      [0, {}],
      [0.12, { base: [0, -0.2, 0], arm: [0, -0.05] }],
      // Bends its knees and leaps; in the air its legs fold against its belly and the pipes go out level.
      [0.36, { base: [0, -0.66, -0.1], lean: [0.08, 0, 0], arm: [0.2, 0.05], fore: [0, 0.3] }],
      [0.56, { base: [0, 0.2, 0.05], lean: [-0.06, 0, 0], arm: [0, 0], fore: [0, 0], lid: [0.03, 0, 0] }],
      [0.74, { base: [0, 0.42, 0], lean: [-0.08, 0, 0], valve: [0.5], tank: [0, -0.1, 0] }],
      [SQ.drops, { base: [0, DOWN, 0], lean: [0, 0, 0], tank: [0, -0.2, 0], swell: [0.9] }],
      // Bounces once, wound up against the way it will spin.
      [1.05, { base: [0, DOWN + 0.13, 0], lid: [0.14, 0, 0], tank: [0, -0.26, 0], swell: [-0.4] }],
      [SQ.from, { base: [0, DOWN + 0.03, 0], lid: [0, 0, 0], tank: [0, -0.22, 0], valve: [1.5], swell: [0] }],
      [1.36, { base: [0, DOWN + 0.08, 0], tank: [0, 0.02, 0], lean: [0.05, 0, 0.03] }],
      [1.7, { base: [0, DOWN + 0.1, 0], tank: [0, 0, 0], lean: [-0.02, 0, -0.05] }],
      [SQ.to, { base: [0, DOWN + 0.05, 0], lean: [-0.04, 0, 0.07], valve: [2] }],
      // It still reels, like a coin that comes to lie. The lid runs on.
      [2.42, { base: [0, DOWN + 0.05, 0], lean: [-0.1, 0, -0.09], arm: [0, 0.05], fore: [0, 0.2], nose: [0.1, 0], tank: [0, 0.16, -0.03], lid: [0.06, 0, 0.05] }],
      [2.7, { lean: [-0.15, 0, 0.07], arm: [0, 0], fore: [0.1, 0], nose: [0, 0], tank: [0, -0.06, 0.02], lid: [0, 0, 0], valve: [0.5] }],
      [2.98, { lean: [-0.12, 0, -0.05], tank: [0, 0, 0], fore: [-0.05, 0.04] }],
      [3.3, { base: [0, DOWN + 0.01, 0], lean: [0.03, 0, 0], arm: [-0.1, 0.12], fore: [0, 0.2] }],
      [3.85, { base: [0, 0.0, 0], lean: [-0.03, 0, 0], arm: [0.1, 0], fore: [0.05, 0.05], valve: [0] }],
      [4.1, { base: [0, -0.26, 0], lean: [0.03, 0, 0] }],
      [4.5, { ...STAND }],
    ],
  },
  lob: {
    seconds: LO.seconds, loops: false, keys: [
      [0, {}],
      [0.24, { base: [0, 0.02, 0.08], lean: [0.1, 0, 0], arm: [0.2, 0.1] }],
      // Rears back and swells.
      [0.68, { base: [0, -0.72, -0.3], lean: [-0.42, 0, 0], tank: [-0.1, 0, 0], swell: [1], arm: [-0.5, 0.3], fore: [-0.2, 0.3], hatch: [0.08], eye: [0, 0.06] }],
      [0.84, { base: [0, -0.8, -0.34], lean: [-0.45, 0, 0], hatch: [1.9], swell: [1.2] }],
      [LO.at[0], { base: [0, -0.74, -0.3], lean: [-0.4, 0, 0], hatch: [2.3], swell: [0.9] }],
      [LO.at[3], { base: [0, -0.7, -0.3], lean: [-0.4, 0, 0], swell: [0.2] }],
      [2.45, { base: [0, -0.5, -0.06], lean: [-0.12, 0, 0], tank: [0.02, 0, 0], hatch: [1.7], swell: [-0.4], arm: [0.25, 0], fore: [0.1, 0] }],
      [2.75, { base: [0, -0.56, -0.1], lean: [-0.17, 0, 0], tank: [0, 0, 0], hatch: [2], arm: [-0.05, 0] }],
      [3.02, { base: [0, -0.4, 0], lean: [0.04, 0, 0], hatch: [0], swell: [0], fore: [0, 0], eye: [0, 0] }],
      [3.14, { hatch: [0.1], lid: [0.05, 0.03, 0] }],
      [3.5, { ...STAND }],
    ],
  },
  gulp: {
    seconds: GU.seconds, loops: false, keys: [
      [0, {}],
      // Breathes out: the tank draws together, the lid claps.
      [0.35, { base: [0, -0.06, -0.12], lean: [-0.16, 0, 0], swell: [-0.8], lid: [0.18, -0.05, 0.02], arm: [-0.5, 0.1], fore: [-0.3, 0] }],
      [0.8, { base: [0, -0.2, -0.35], lean: [-0.26, 0, 0], tank: [-0.06, 0, 0], swell: [-1.2], lid: [0, 0, 0], arm: [-0.7, 0.2], hatch: [0.06] }],
      [GU.opens, { hatch: [2.5], lean: [-0.2, 0, 0] }],
      // It crouches with the tank upright, and its pipes come round the place like arms. The lid is sucked down tight.
      [1.26, { base: [0, -1.28, 0.46], lean: [0.17, 0, 0], tank: [0.03, 0, 0], arm: [0, 0], fore: [0, 0], sweep: [0.8], hatch: [2.3], swell: [-0.3] }],
      [1.42, { base: [0, -1.12, 0.4], lean: [0.1, 0, 0], tank: [0, 0, 0] }],
      [1.62, { base: [0, -1.2, 0.44], lean: [0.15, 0, 0] }],
      [3.55, { base: [0, -1.2, 0.44], lean: [0.15, 0, 0], sweep: [0.85] }],
      // A last breath backwards, and the whole tower snaps at him.
      [GU.bites - GULP_SNAPS, { base: [0, -1.24, 0.24], lean: [0.02, 0, 0], tank: [-0.03, 0, 0], sweep: [0.7], hatch: [2.4] }],
      [GU.bites, { base: [0, -0.98, 0.6], lean: [0.7, 0, 0], tank: [0.13, 0, 0], sweep: [0.95], hatch: [0], swell: [0.7] }],
      [4.17, { base: [0, -1.02, 0.62], lean: [0.74, 0, 0], sweep: [0.6] }],
      [4.3, { base: [0, -0.9, 0.5], lean: [0.56, 0, 0], lid: [0.12, 0.05, 0], sweep: [0] }],
      // Full to bursting: it rears up, and its belly gives.
      [4.55, { base: [0, -0.2, -0.3], lean: [-0.34, 0, 0], tank: [-0.05, 0, 0], arm: [-0.9, 0.5], fore: [-0.4, 0.5], swell: [1.7], lid: [0.02, 0, 0], gape: [0.1] }],
      [4.68, { gape: [1.2], base: [0, -0.3, -0.36], lean: [-0.4, 0, 0], lid: [0.26, -0.1, 0.06] }],
      // It sits down on its haunches and holds its open belly out to him.
      [4.98, { base: [0, -1.12, -0.42], lean: [-0.4, 0, 0.03], tank: [0.02, 0, 0], gape: [0.95], arm: [0.25, 0.25], fore: [0.1, 0.2], lid: [0.05, 0.03, 0.03], swell: [1.3] }],
      [5.5, { base: [0.08, -0.98, -0.4], lean: [-0.42, 0, -0.06], tank: [0, 0, -0.03], gape: [1.05], arm: [-0.05, 0.2], fore: [0, 0.2] }],
      [6.1, { base: [-0.08, -1.08, -0.4], lean: [-0.4, 0, 0.06], tank: [0, 0, 0.03], gape: [0.95], arm: [0.08, 0.2] }],
      [6.7, { base: [0.05, -1.0, -0.38], lean: [-0.41, 0, -0.04], tank: [0, 0, -0.02], gape: [1], arm: [-0.05, 0.2], swell: [1.1] }],
      [GU.shuts, { base: [0, -0.9, -0.2], lean: [-0.2, 0, 0], tank: [0, 0, 0], gape: [0.6], swell: [0.6] }],
      [7.32, { base: [0, -0.02, 0], lean: [0.02, 0, 0], gape: [0], swell: [-0.3], lid: [0.4, -0.12, 0.08], arm: [-0.3, 0.1], fore: [-0.2, 0.1] }],
      [7.55, { base: [0, -0.22, 0], lean: [0.02, 0, 0], lid: [0, 0, 0], arm: [0.08, 0], fore: [0.05, 0] }],
      [7.8, { ...STAND }],
    ],
  },
};
export const acts: Readonly<Record<string, Act>> = Object.fromEntries(Object.entries(ACTS).map(([name, { seconds, loops }]) => [name, { seconds, loops }]));

// ---------- What the fight knows ----------

/** One of them as the last picture had it: the rules' own creature, how far between two steps it was drawn, and when. */
export interface Link {
  foe: Foe<CisternOwn>;
  k: number;
  dream: number;
  pace: number;
  hero: { x: number; y: number; z: number };
}
/** Filled by its effects, which see the fight; by the creature's number. In the workshop it stays empty. */
export const LINKS = new Map<number, Link>();

interface Stand {
  /** Metres above the floor under it. */
  up: number;
  /** Aside, up, ahead, and the turn of its plate against the body. */
  at: Three;
  turn: number;
}
const mix = (a: Spotlike, b: Spotlike, k: number): Three => [lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z, b.z, k)];
interface Spotlike {
  x: number;
  y: number;
  z: number;
}
/** How the floor under it leans, as its body sees it: metres higher for each metre to its left and ahead. */
function leanOf(foe: Foe<CisternOwn>): { x: number; z: number } {
  const [{ x, z }, sin, cos] = [slopeOf(foe), Math.sin(foe.heading), Math.cos(foe.heading)];
  return { x: x * cos - z * sin, z: x * sin + z * cos };
}
/** Where the rules have its feet, as its body in this picture sees them. */
function linked({ foe, k: last, dream, pace }: Link, time: number): Stand[] {
  const k = (((last + (time - dream) / (STEP * pace)) % 1) + 1) % 1;
  const [x, y, z] = mix(foe.was, foe, k);
  const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
  const slope = slopeOf(foe);
  return foe.own.feet.map((foot): Stand => {
    const [fx, fy, fz] = mix(foot.was, foot, k);
    const [dx, dz] = [fx - x, fz - z];
    // On a roof that leans the floor under a foot lies higher or lower than the one under its middle.
    const floor = dx * slope.x + dz * slope.z;
    const up = Math.max(0, fy - y - floor);
    return { at: [dx * cos - dz * sin, floor + up, dx * sin + dz * cos], turn: foot.turn - foe.heading, up };
  });
}

// ---------- Feet without a fight ----------

const round = (v: number): number => v - Math.floor(v);
const still = (i: number, much = 1, up = 0): Three => [STANCE[i]![0] * much, up, STANCE[i]![1] * much];
/** Metres to one round of its feet; the share of it on the ground; when each of them lands. */
const GAIT = { stride: 2, down: 0.6, phase: [0, 0.54, 0.5, 0.04], high: 0.34 } as const;

function trotting(i: number, { way, speed }: Moment): Three {
  const { stride, down, phase, high } = GAIT;
  const k = round(way / stride + phase[i]!);
  const long = stride * down;
  const s = (k - down) / (1 - down);
  const along = k < down ? long / 2 - k * stride : -long / 2 + long * smooth(0, 1, s);
  const fast = Math.min(1, Math.abs(speed.ahead));
  return [STANCE[i]![0], k < down ? 0 : high * Math.sin(Math.PI * s ** 0.8) * fast, STANCE[i]![1] + along * fast];
}
/** One after the other, as if he stood before it. */
function stomping(i: number, t: number): Three {
  const { first, every, falls, hits, high, count } = ST;
  const n = Math.min(count - 1, Math.floor((t - first) / every));
  const s = t - first - n * every;
  if (t < first || i > 1) return still(i);
  const goal: Three = [STANCE[i]![0] * 0.35, 0, 2.9];
  if (n % 2 !== i) return n > 0 ? [lerp(goal[0], STANCE[i]![0], smooth(0, 0.5, s)), 0.3 * Math.sin(Math.PI * smooth(0, 0.5, s)), lerp(goal[2], STANCE[i]![1], smooth(0, 0.5, s))] : still(i);
  const over = smooth(0.08, 0.62, s);
  const up = s < falls ? high * (0.93 * smooth(0, 0.5, s) + 0.07 * smooth(0.5, falls, s)) : high * (1 - Math.min(1, (s - falls) / (hits - falls)) ** 2);
  const back = n === count - 1 ? smooth(4.95, 5.3, t) : 0;
  return [lerp(lerp(STANCE[i]![0], goal[0], over), STANCE[i]![0], back), up + 0.3 * Math.sin(Math.PI * back), lerp(lerp(STANCE[i]![1], goal[2], over), STANCE[i]![1], back)];
}
/** How much its feet are where the rules or the floor hold them, and not carried by the act: 0..1. */
function holds(act: string, t: number): number {
  if (act === "squat") return 1 - smooth(0.4, 0.6, t) + smooth(3.0, 3.35, t);
  if (act === "rise" || act === "meet") return 0;
  if (act === "death") return 1 - smooth(0.5, 1.1, t);
  return 1;
}
/** Feet that the act carries, in the body's own turning frame. */
function carried(act: string, i: number, t: number): Three {
  if (act === "meet") return meetFoot(i, t);
  if (act === "rise") {
    // One leg after the other comes out from under it.
    const from = 0.95 + [0, 0.5, 0.75, 0.25][i]!;
    const k = smooth(from, from + 0.5, t);
    return still(i, lerp(0.76, 1, k), 0.75 * Math.sin(Math.PI * k));
  }
  if (act === "death") {
    const k = smooth(i === 0 ? 0.55 : 1.05, i === 0 ? 0.9 : 1.5, t);
    return still(i, lerp(1, [1.34, 1.2, 1.28, 1.12][i]!, k), 0.25 * Math.sin(Math.PI * k));
  }
  // Drawn in beside the hip, with the shin folded against the thigh.
  const [x, , z] = hipOf(LEGS[i]!);
  const [dx, dz] = kneeWay(i, x, z);
  const [k, first] = [folded(t), still(i, 1, 0.5)];
  const arc = 0.35 * Math.sin(Math.PI * k);
  return [lerp(first[0], x + dx * 0.24 + dz * 0.36 * -ALONG[i]!, k), lerp(first[1] * (1 - smooth(3.0, 3.3, t)), 0.56, k) + arc, lerp(first[2], z + dz * 0.24 + dx * 0.36 * ALONG[i]!, k)];
}
/** Which way a folded knee points from a hip that lies at x, z: the front ones back along the sides, the hind ones further out. */
function kneeWay(i: number, x: number, z: number): Two {
  const [out, along] = [i > 1 ? 0.8 : 0, ALONG[i]!];
  const far = Math.hypot(x, z) * Math.hypot(1, out);
  return [(z * along + x * out) / far, (-x * along + z * out) / far];
}
/** In the squat, how far its legs are folded against its belly; which way round it each knee goes, so that the front stays free. */
const folded = (t: number): number => smooth(0.58, 0.86, t) * (1 - smooth(2.98, 3.32, t));
const ALONG = [1, -1, 1, -1] as const;

// ---------- From a posture to the bones ----------

const turned = (x: number, y = 0, z = 0): Quaternion => new Quaternion().setFromEuler(new Euler(x, y, z, "YXZ"));

/** Turns a bone so that it stands in the creature's own directions, turned by `to`, whatever carries it. */
function face(rig: Rig, bone: string, parent: string, to: Quaternion): void {
  rig.turns[rig.at(bone)]!.copy(new Quaternion().setFromRotationMatrix(rig.world(parent)).invert().multiply(to));
}

/** Further down it does not go for a foot that is out of reach; then the leg is stretched and the foot drags. */
const LOWEST = -1.45;
/** Puts the legs under it. Hips too high for a foot that stands would pull it off the ground, so they come down instead. */
function legs(rig: Rig, feet: readonly Stand[], floor: Quaternion, hold: number, fold: number, buckle: number): void {
  const ankles = feet.map(({ at: [x, y, z], turn, up }) => {
    // A foot in the air hangs from its ankle, toe down.
    const hang = Math.min(0.5, up * 0.42);
    const out = Math.atan2(x, z);
    const tip = new Quaternion().setFromAxisAngle(new Vector3(Math.cos(out), 0, -Math.sin(out)), hang).multiply(turned(0, turn));
    // Its sole lies flat on whatever slope there is.
    tip.premultiply(new Quaternion().slerp(floor, 1 - Math.min(1, up * 3)));
    return { tip, at: [x, y + 0.16, z] as Vec3 };
  });
  const move = rig.moves[rig.at("base")]!;
  // Its body hangs between its feet, wherever they are.
  const mean = (n: 0 | 2): number => Math.max(-0.45, Math.min(0.45, feet.reduce((sum, { at }, i) => sum + at[n] - STANCE[i]![n / 2]!, 0) * 0.16));
  move.x += mean(0) * hold;
  move.z += mean(2) * hold;
  if (hold > 0) {
    let low = 0;
    for (let turnNumber = 0; turnNumber < 4; turnNumber++) {
      ankles.forEach(({ at: ankle }, i) => {
        const hip = rig.point("base", hipOf(LEGS[i]!));
        const aside = Math.hypot(hip[0] - ankle[0], hip[2] - ankle[2]);
        low = Math.max(low, 0, hip[1] - ankle[1] - Math.sqrt(Math.max(0.04, LEG * LEG - aside * aside)));
      });
      if (low <= 0) break;
      move.y = Math.max(Math.min(move.y, LOWEST), move.y - low * hold);
      low = 0;
    }
  }
  LEGS.forEach((leg, i) => {
    const { at: ankle, tip } = ankles[i]!;
    const hip = rig.point("base", hipOf(leg));
    const middle = rig.point("base", [0, hip[1], 0]);
    const [ox, oz] = [ankle[0] - middle[0], ankle[2] - middle[2]];
    const far = Math.hypot(ox, oz) || 1;
    // The knee points up and out; folded it goes round the belly, and where it buckles it falls out to the side.
    const pole = new Vector3((ox / far) * 3, 3.2, (oz / far) * 3);
    const [hx, hz] = [hip[0] - middle[0], hip[2] - middle[2]];
    const [dx, dz] = kneeWay(i, hx, hz);
    if (fold > 0) pole.lerp(new Vector3(dx * 4, 0.5, dz * 4), fold);
    if (i === 0 && buckle > 0) pole.lerp(new Vector3(dx * 3 + hx * 1.5, -1.58, dz * 3 + hz * 1.5), buckle);
    rig.reach(`thigh${leg}`, `shin${leg}`, ankleOf(leg), ankle, [hip[0] + pole.x, hip[1] + pole.y, hip[2] + pole.z]);
    face(rig, `foot${leg}`, `shin${leg}`, tip);
  });
}

/** Points a bone that is modelled along `from` another way, in the creature's own directions. */
function point(rig: Rig, bone: string, parent: string, from: Vector3, to: Vector3, share = 1): void {
  const carrier = new Quaternion().setFromRotationMatrix(rig.world(parent));
  rig.turns[rig.at(bone)]!.slerp(new Quaternion().setFromUnitVectors(from, to.clone().normalize().applyQuaternion(carrier.invert())), share);
}
/** In its death the front left leg breaks at the knee: the thigh hangs, and the shin stands alone for a moment before it topples. */
function snap(rig: Rig, t: number, foot: Stand): void {
  const s = t - SNAPS;
  if (s < 0) return;
  const [hip, knee, ankle] = [hipOf("FL"), rig.bones[rig.at("shinFL")]!.at, ankleOf("FL")].map((v) => new Vector3(...v)) as [Vector3, Vector3, Vector3];
  const [ox, oz] = [Math.sin(0.76), Math.cos(0.76)];
  // The thigh drops until its broken end lies on the floor.
  const own = rig.point("base", hipOf("FL"));
  const low = Math.min(1, Math.max(0.1, (own[1] - 0.37) / 1.57));
  const drop = smooth(0, 0.24, s);
  const down = -lerp(-0.2, low, drop) + 0.12 * ring(s - 0.24, 16, 6);
  point(rig, "thighFL", "base", knee.clone().sub(hip).normalize(), new Vector3(ox * 0.9 + 0.3, down * 1.3, oz * 0.6));
  // The shin sways, falls outwards and strikes the floor twice.
  const falls = Math.max(0, s - 0.1);
  const tilt = Math.min(1.6, 0.16 + 0.1 * Math.sin(s * 14) * Math.exp(-s * 5) + 2.6 * falls ** 2.6) - 0.16 * Math.max(0, ring(s - 0.86, 13, 5));
  const turn = new Quaternion().setFromAxisAngle(new Vector3(oz, 0, -ox), tilt);
  const stands = new Vector3(ox, 0, oz).multiplyScalar(ankle.length() * 0.02).add(new Vector3(foot.at[0], 0.16 + 0.36 * smooth(0.5, 0.85, s), foot.at[2]));
  const upright = new Quaternion().setFromUnitVectors(knee.clone().sub(ankle).normalize(), new Vector3(0, 1, 0));
  const top = knee.clone().sub(ankle).applyQuaternion(turn.clone().multiply(upright)).add(stands);
  const thigh = rig.world("thighFL");
  rig.moves[rig.at("shinFL")]!.copy(top.applyMatrix4(new Matrix4().copy(thigh).invert()).sub(knee.clone().sub(hip)));
  face(rig, "shinFL", "thighFL", turn.clone().multiply(upright));
  face(rig, "footFL", "shinFL", turned(0, foot.turn).premultiply(new Quaternion().setFromAxisAngle(new Vector3(oz, 0, -ox), tilt * smooth(0.45, 0.8, s) * 0.85)));
}
const SNAPS = 0.56;

const PIPES = [["L", 1], ["R", -1]] as const;
/** Half as wide as the tank: about so far from its middle the lid rests on the edge. */
const RIM = 1.24;
function take(rig: Rig, p: Posture, feet: readonly Stand[], floor: Quaternion, spin: number, hold: number, worn: number, wide: number, fold = 0, buckle = 0): void {
  rig.turn("all", 0, spin, 0);
  rig.move("base", ...p.base).turn("base", ...p.lean);
  const swell = 1 + p.swell[0] * 0.036;
  rig.turn("tank", ...p.tank).size("tank", swell, 1 / Math.sqrt(swell), swell);
  rig.turn("rail", -p.tank[0] * 0.35, 0, -p.tank[2] * 0.35);
  // Thrown up, the lid opens in front, and the other side of it stays where it is.
  const thrown = Math.max(0, p.lid[0]);
  const [nod, tip] = [p.lid[1] - Math.min(0.24, thrown * 0.75), p.lid[2] + Math.min(0.07, thrown * 0.2)];
  const off = Math.hypot(...p.slip);
  rig.move("lid", p.slip[1], (RIM - off) * Math.sin(Math.min(0.5, Math.hypot(nod, tip))) + Math.min(0.06, thrown * 0.15) - off * 0.12, p.slip[0]).turn("lid", nod, 0, tip);
  rig.turn("hatch", 0, p.hatch[0], 0).move("eye", p.eye[0], p.eye[1], 0);
  // Each clasp that is gone lets the belly part further: as much wider as the rules have it.
  const grows = 1 + WIDENS * wide;
  const open = Math.max(p.gape[0], 0.85 * Math.min(1, wide) + 0.05 * Math.max(0, wide - 1));
  // While it is closed, the torn edges lie well inside the belly.
  const shut = 1 - Math.min(1, open * 4);
  rig.move("gape", 0, -0.062 * open + 0.06 * shut, 0.128 * open - 0.1 * shut).size("gape", (0.9 + 0.12 * open - 0.2 * shut) * grows, (0.9 + 0.12 * open - 0.2 * shut) * (1 + (grows - 1) * 0.6), 0.9 + 0.12 * open - 0.2 * shut);
  // Torn iron and light belong to the belly that bursts, and must not leave its round, so they grow little.
  const burst = Math.max(0, p.gape[0]);
  for (const [bone, size] of [["lips", smooth(0.2, 0.55, burst) * (0.85 + 0.15 * burst)], ["halo", smooth(0.3, 0.75, burst) * (0.8 + 0.2 * burst)]] as const) {
    const grown = Math.max(0.05, size) / STOWED.size;
    rig.size(bone, grown * (1 + (grows - 1) * 0.25), grown, grown).move(bone, 0, 0, STOWED.deep * grown * size);
  }
  for (const [n, [vein, torn]] of ([["vein1", "torn1"], ["vein2", "torn2"]] as const).entries()) {
    const grown = Math.max(0.05, smooth(n + 0.05, n + 0.9, worn));
    const size = grown / STOWED.size;
    rig.size(vein, size).move(vein, 0, 0, STOWED.deep * size * grown);
    rig.size(torn, size).move(torn, ...(TORN[n]!.out.map((v) => v * STOWED.deep * size * grown) as [number, number, number]));
  }
  for (const [side, way] of PIPES) {
    const odd = p.odd[0] * way;
    rig.turn(`arm${side}`, p.arm[0] + odd, -p.sweep[0] * way, p.arm[1] * way).turn(`fore${side}`, p.fore[0] + odd * 0.5, 0, p.fore[1] * way).turn(`nose${side}`, p.nose[0], 0, p.nose[1] * way);
    rig.turn(`wheel${side}`, 0, p.valve[0] * TAU * way, 0);
  }
  legs(rig, feet, floor, hold, fold, buckle);
}

/** Points a pipe from its elbow on: `share` of the way to two directions, as its body sees them; for the left one, and mirrored for the other. */
function aimPipe(rig: Rig, side: "L" | "R", way: 1 | -1, fore: Three, nose: Three, share: number): void {
  if (share <= 0) return;
  const body = new Quaternion().setFromRotationMatrix(rig.world("all"));
  const goal = ([x, y, z]: Three): Vector3 => new Vector3(x * way, y, z).applyQuaternion(body);
  point(rig, `fore${side}`, `arm${side}`, new Vector3(0, -1, 0), goal(fore), share);
  point(rig, `nose${side}`, `fore${side}`, new Vector3(...SPOUTS), goal(nose), share);
}

/** What is loose on it answers late to every push: the broken rail, the patch, the wheels of the valves. */
function rattle(rig: Rig, now: Posture, before: Posture, seconds: number, { time, seed }: Moment, water: { fore: number; left: number }): void {
  const [up, on, aside] = [1, 2, 0].map((i) => (now.base[i]! - before.base[i]!) / seconds) as unknown as Three;
  const [nod, tip] = [(now.lean[0] - before.lean[0]) / seconds, (now.lean[2] - before.lean[2]) / seconds];
  const lift = Math.max(-0.35, Math.min(1.1, -up * 0.42 - tip * 0.4 + Math.abs(on) * 0.12 + water.left * 2.2 + 0.05 * Math.sin(time * 2.1 + seed)));
  const post = (5 / 16) * TAU;
  rig.turns[rig.at("hang")]!.setFromAxisAngle(new Vector3(Math.sin(post), 0, Math.cos(post)), lift);
  const flap = Math.max(0, -up * 0.3 + aside * 0.35 + Math.abs(tip) * 0.35 + Math.abs(nod) * 0.2 + Math.max(0, water.left) * 2 + 0.035 * (1 + Math.sin(time * 1.7 + seed)));
  rig.turn("patch", Math.max(-0.4, Math.min(0.4, nod * 0.3 + on * 0.15 + water.fore)), 0, -Math.min(1, flap));
}

// ---------- Movement that no list of postures holds ----------

const push = (p: Posture, change: Partial<Posture>): Posture =>
  Object.fromEntries(NAMES.map((name) => [name, change[name] ? p[name].map((v, i) => v + change[name]![i]!) : p[name]])) as unknown as Posture;

/** Its weight goes to the feet that stand: away from one that is up, and into one that comes down. */
function weigh(p: Posture, feet: readonly Stand[], hold: number): Posture {
  let [x, z, up] = [0, 0, 0];
  feet.forEach(({ up: lift }, i) => {
    const much = Math.min(1, lift / ST.high) * hold;
    x += Math.sign(STANCE[i]![0]) * much;
    z += Math.sign(STANCE[i]![1]) * much;
    up += much;
  });
  return push(p, { base: [-0.34 * x, 0.32 * Math.min(0.3, up), -0.3 * z], lean: [-0.2 * z, 0, 0.17 * x], tank: [-0.04 * z, 0, 0.03 * x] });
}
/** A blow that runs on through it: `s` seconds ago. */
const ring = (s: number, quick: number, dies: number): number => (s < 0 ? 0 : Math.sin(s * quick) * Math.exp(-s * dies));

function standing(t: number, { seed }: Moment): Posture {
  const k = (t / 6.4) * TAU;
  // Two breaths to a round, in quicker than out; and once in each round a cough that throws up the lid.
  const [air, late] = [Math.sin(k * 2 + 0.35 * Math.sin(k * 2)), Math.sin(k * 2 - 0.6)];
  const shift = Math.sin(k + seed);
  const cough = ring(t - 4.35, 13, 5);
  const look = flow([[0, 0], [1.2, 0], [1.5, 0.09], [2.3, 0.09], [2.6, -0.08], [3.4, -0.08], [3.7, 0], [6.4, 0]], t);
  return push(STAND, {
    base: [0.05 * shift, 0.028 * air - 0.1 * cough, 0], lean: [0.012 * late + 0.05 * cough, 0, -0.016 * shift], tank: [0.01 * late, look * 0.25, -0.012 * shift],
    lid: [0.16 * Math.max(0, cough), 0.05 * cough, 0.04 * cough], arm: [0.03 * late - 0.12 * cough, 0.03 + 0.02 * air], fore: [0.04 * late, 0.03], eye: [look, 0.02 * air], valve: [0.25 * smooth(4.3, 4.9, t) - 0.25 * smooth(5.6, 6.3, t)],
    swell: [0.35 * air],
  });
}
function walking(moment: Moment, feet: readonly Stand[]): Posture {
  const k = (moment.way / GAIT.stride) * TAU;
  const up = feet.reduce((sum, foot) => sum + foot.up, 0) / 0.7;
  return push(STAND, {
    base: [0.05 * Math.sin(k), -0.12 + 0.07 * Math.min(1, up), 0], lean: [0.045, 0.03 * Math.sin(k), 0.02 * Math.sin(k)], tank: [0.02 * Math.sin(k * 2 - 0.7), -0.02 * Math.sin(k), 0.03 * Math.sin(k - 0.8)],
    lid: [0.02 + 0.02 * Math.sin(k * 2), 0, 0.012 * Math.sin(k * 2)], arm: [0.12 * Math.sin(k * 2 - 0.9), 0.05], fore: [0.16 * Math.sin(k * 2 - 1.5), 0.03], odd: [0.16 * Math.sin(k - 0.4)], nose: [0.08 * Math.sin(k * 2 - 2), 0],
  });
}

/** How worn it is: 0 whole, 1 and 2 after a mark on its bar. The rules say it in a fight, the workshop by its phase. */
const wornNow = (link: Link | undefined, { phase = 0 }: Moment): number => link?.foe.own.worn ?? phase;
/** How much of its wear shows in its bearing: all of it while nothing else is asked of it. */
function sags(act: string, t: number): number {
  if (act === "rise" || act === "death") return 0;
  const own = ACTS[act]!;
  return own.loops || act === "breaks" ? 1 : 1 - 0.65 * smooth(0, 0.35, t) * (1 - smooth(own.seconds - 0.4, own.seconds, t));
}
/** What the marks leave: it lists towards the leg that hurts, its lid lies askew and claps, and it shivers. */
function wear(p: Posture, worn: number, act: string, t: number, { time, seed }: Moment): Posture {
  if (worn <= 0 || act === "rise") return p;
  const [much, more] = [worn * sags(act, t), Math.max(0, worn - 1)];
  const claps = more * Math.max(0, Math.sin(time * 8.3 + seed)) ** 4 * (0.5 + 0.5 * Math.sin(time * 1.9));
  const shiver = more * sags(act, t) * Math.sin(time * 33) * (0.4 + 0.6 * Math.max(0, Math.sin(time * 1.3)));
  return push(p, {
    base: [0.05 * much + 0.012 * shiver, -0.07 * much, 0], lean: [-0.025 * much, 0, -0.05 * much], tank: [0.02 * much, 0, -0.022 * much + 0.004 * shiver],
    lid: [0.13 * Math.max(0, claps), 0.02 * worn, -0.045 * worn], slip: [0.04 * worn, 0.11 * worn], odd: [0.07 * much], arm: [0, -0.03 * much],
  });
}

/** The whole of its posture at a moment, with all that shakes it. */
function postureAt(act: string, t: number, moment: Moment, ground: readonly Stand[], hold: number, link: Link | undefined): Posture {
  const { time } = moment;
  const keys = ACTS[act]?.keys;
  let p = act === "walk" ? walking(moment, ground) : keys ? between(keys, t) : standing(t, moment);
  p = weigh(p, ground, act === "walk" ? hold * 0.5 : hold);

  if (act === "stomp") {
    for (let n = 0; n < ST.count; n++) {
      const s = t - ST.first - ST.every * n - ST.hits;
      if (s < 0 || s > 0.9) continue;
      const leg = link?.foe.own.stomp?.leg ?? (n % 2);
      const [x, z] = [Math.sign(STANCE[leg]![0]), Math.sign(STANCE[leg]![1])];
      const hit = ring(s, 11, 5.5);
      p = push(p, { base: [0.1 * x * hit, -0.42 * hit, 0.16 * z * hit], lean: [0.16 * z * hit, 0, -0.12 * x * hit], lid: [0.34 * Math.max(0, ring(s - 0.04, 12, 5)), 0.08 * hit, 0.05 * x * hit], arm: [-0.5 * ring(s, 9, 4), 0.25 * hit], fore: [-0.5 * ring(s - 0.05, 9, 4), 0.2 * hit] });
    }
  }
  if (act === "jets") {
    const much = smooth(JE.from, JE.from + 0.1, t) * (1 - smooth(JE.to, JE.to + 0.15, t));
    p = push(p, { base: [0.018 * much * Math.sin(time * 61), 0.014 * much * Math.sin(time * 53), 0], lid: [0.03 * much * (1 + Math.sin(time * 47)), 0, 0.02 * much * Math.sin(time * 39)] });
  }
  if (act === "flood") {
    const much = smooth(FL.pours, FL.pours + 0.1, t) * (1 - smooth(2.2, FL.ends, t));
    p = push(p, { base: [0.02 * much * Math.sin(time * 41), 0.02 * much * Math.sin(time * 33), 0], hatch: [0.12 * much * Math.sin(time * 27)] });
  }
  if (act === "lob") {
    for (const when of LO.at) {
      // Down and back just before each, and thrown further back by it.
      const [before, after] = [smooth(when - 0.16, when - 0.03, t) * (1 - smooth(when - 0.03, when + 0.03, t)), ring(t - when, 17, 8)];
      p = push(p, { base: [0, -0.1 * before - 0.1 * after, -0.14 * after], lean: [-0.09 * before + 0.12 * after, 0, 0], swell: [0.5 * before - 0.9 * after], lid: [0.2 * Math.max(0, after), -0.05 * after, 0], hatch: [0.25 * after], arm: [-0.3 * after, 0.12 * after], fore: [-0.25 * after, 0] });
    }
  }
  if (act === "gulp") {
    const much = smooth(1.2, 1.5, t) * (1 - smooth(GU.bites - 0.2, GU.bites - 0.1, t));
    const full = smooth(GU.full, GU.full + 0.3, t) * (1 - smooth(6.9, 7.1, t));
    // It swallows three times, and all of it goes along.
    const swallow = Math.sin((t - 1.3) * TAU * 1.07);
    p = push(p, {
      base: [0.02 * much * Math.sin(time * 37), 0.07 * much * swallow, -0.05 * much * swallow], lean: [-0.035 * much * swallow, 0.04 * much * Math.sin(time * 2.3), 0.012 * much * Math.sin(time * 31)],
      hatch: [0.16 * much * Math.sin(time * 23)], lid: [0.03 * full * (1 + Math.sin(time * 7)), 0, 0], sweep: [0.07 * much * swallow], swell: [1.15 * much * swallow + 0.45 * full * Math.sin(time * 5.4)], gape: [0.08 * full * Math.sin(time * 5.4 + 0.6)],
    });
  }
  if (act === "breaks") {
    const much = smooth(0.1, BR.gives - 0.05, t) * (1 - smooth(BR.gives - 0.02, BR.gives + 0.03, t));
    p = push(p, { base: [0.03 * much * Math.sin(time * 47), 0.012 * much * Math.sin(time * 59), 0], tank: [0, 0, 0.012 * much * Math.sin(time * 43)], lid: [0.05 * much * (1 + Math.sin(time * 51)), 0, 0] });
  }
  if (act === "rise") {
    const much = smooth(3.36, 3.42, t) * (1 - smooth(3.68, 3.85, t));
    p = push(p, { base: [0, 0.015 * much * Math.sin(time * 57), 0], lid: [0.08 * much * Math.sin(time * 49), 0, 0.02 * much * Math.sin(time * 37)] });
  }
  if (act === "meet") {
    const [calls, strains] = [meetCalls(t), meetStrains(t)];
    p = push(p, { base: [0.012 * strains * Math.sin(time * 43), 0.015 * calls * Math.sin(time * 57), 0], tank: [0, 0, 0.012 * strains * Math.sin(time * 9)], lid: [0.08 * calls * Math.sin(time * 49) + 0.05 * strains * Math.max(0, Math.sin(time * 21)), 0, 0.02 * calls * Math.sin(time * 37)] });
  }
  if (act === "stagger") p = push(p, { base: [0.015 * Math.sin(time * 29) * (1 - smooth(1.8, 2.2, t)), 0, 0], gape: [0.05 * smooth(0.5, 0.7, t) * (1 - smooth(1.9, 2.1, t)) * Math.sin(time * 6)] });
  if (link) {
    const { water } = link.foe.own;
    p = push(p, { tank: [water.fore * 0.5, 0, -water.left * 0.5], arm: [-water.fore * 1.1, 0], fore: [-water.fore * 0.9, 0] });
    if (act === "idle" || act === "walk") {
      const way = Math.atan2(link.hero.x - link.foe.x, link.hero.z - link.foe.z) - link.foe.heading;
      p = push(p, { eye: [0.11 * Math.sin(way), -0.05] });
    }
  }
  return wear(p, wornNow(link, moment), act, t, moment);
}

const AFTER = 0.09;
export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const { time, seed } = moment;
  const link = LINKS.get(seed);
  const hold = holds(act, t);
  const spin = act === "squat" ? whirlAt(t) : 0;
  const ground = link ? linked(link, time) : LEGS.map((_, i): Stand => {
    const at = act === "walk" ? trotting(i, moment) : act === "stomp" ? stomping(i, t) : still(i);
    return { at, turn: 0, up: at[1] };
  });
  const floor = link ? leanOf(link.foe) : { x: 0, z: 0 };
  const feet = ground.map((stand, i): Stand => {
    if (hold >= 1) return stand;
    const [x, y, z] = carried(act, i, t);
    const [sin, cos] = [Math.sin(spin), Math.cos(spin)];
    const [ox, oz] = [x * cos + z * sin, -x * sin + z * cos];
    const own: Three = [ox, y + ox * floor.x + oz * floor.z, oz];
    return { at: [lerp(own[0], stand.at[0], hold), lerp(own[1], stand.at[1], hold), lerp(own[2], stand.at[2], hold)], turn: lerp(spin % TAU, stand.turn, hold), up: lerp(y, stand.up, hold) };
  });
  const buckle = act === "stagger" ? smooth(0.16, 0.46, t) * (1 - smooth(2.0, 2.26, t)) : 0;
  if (buckle > 0) {
    const [{ at: [x, y, z], turn, up }, far] = [feet[0]!, 1 + 0.12 * smooth(0.14, 0.34, t) * (1 - smooth(2.05, 2.35, t))];
    const lift = 0.22 * Math.sin(Math.PI * smooth(2.05, 2.35, t));
    feet[0] = { at: [x * far, y + lift + (far - 1) * (x * floor.x + z * floor.z), z * far], turn, up: up + lift };
  }
  const p = postureAt(act, t, moment, ground, hold, link);
  const worn = act === "rise" ? 0 : wornNow(link, moment);
  const flat = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(-floor.x, 1, -floor.z).normalize());
  take(rig, p, feet, flat, spin, hold, worn, link?.foe.own.wide ?? moment.broken?.length ?? 0, act === "squat" ? folded(t) : 0, buckle);
  rattle(rig, p, postureAt(act, Math.max(0, t - AFTER), { ...moment, time: time - AFTER, way: moment.way - moment.speed.ahead * AFTER }, ground, hold, link), AFTER, moment, link?.foe.own.water ?? { fore: 0, left: 0 });

  // After the second mark its right pipe hangs from a broken elbow whenever it does not need it.
  const limp = Math.max(0, worn - 1) * (act === "idle" || act === "walk" || act === "stomp" ? 1 : act === "breaks" ? smooth(BR.gives, BR.gives + 0.4, t) : 0);
  if (limp > 0) {
    const swing = 0.22 * Math.sin(time * 2.7 + seed) + (link ? link.foe.own.water.left * 2.5 : 0) + (act === "breaks" ? 0.8 * ring(t - BR.gives, 8, 2.2) : 0);
    aimPipe(rig, "R", -1, [0.05 + swing * 0.6, -1, 0.16 + 0.1 * Math.sin(time * 1.9)], [swing, -1, 0.05], limp);
  }
  for (const [side, way] of PIPES) {
    if (act === "jets") {
      const angle = jetAngle(t);
      const goal: Three = [Math.sin(angle), -0.19, Math.cos(angle)];
      aimPipe(rig, side, way, goal, goal, smooth(0.55, 0.95, t) * (1 - smooth(JE.to + 0.05, JE.to + 0.4, t)));
    } else if (act === "squat") {
      // Level and straight; wound back before the spin, dragged behind in it, and swinging on after it.
      const fast = (whirlAt(t) - whirlAt(t - 0.04)) / 0.04;
      const drag = way * (0.05 * fast - 0.3 * smooth(0.95, 1.12, t) * (1 - smooth(1.18, 1.3, t)) - 0.35 * ring(t - 2.12, 8, 4));
      const high = -0.02 - 0.5 * smooth(2.2, 2.6, t) + 0.05 * Math.sin(t * 9);
      aimPipe(rig, side, way, [1, high, drag * 0.5], [1, high - 0.08, drag], smooth(0.36, 0.68, t) * (1 - smooth(2.25, 2.75, t)));
    } else if (act === "gulp") {
      const swallow = Math.sin((t - 1.45) * TAU * 1.07) * smooth(1.2, 1.5, t);
      const shut = smooth(GU.bites - 0.1, GU.bites + 0.02, t);
      aimPipe(rig, side, way, [0.12 + 0.12 * swallow - 0.3 * shut, -0.62, 0.95], [-0.62 + 0.2 * swallow - 0.6 * shut, -0.5 - 0.08 * swallow, 0.66], smooth(0.98, 1.24, t) * (1 - smooth(4.2, 4.5, t)));
    } else if (act === "stagger" || act === "death") {
      // Limp: they hang as plumb lines do, and swing out.
      const [from, much] = act === "stagger" ? [0.5, smooth(0.3, 0.5, t) * (1 - smooth(2.0, 2.3, t))] : [1.42, smooth(0.9, 1.3, t) * 0.8];
      const swing = 0.6 * ring(t - from + 0.1 * way, 7.5, 2.2);
      aimPipe(rig, side, way, [0.06 + 0.3 * way * swing, -1, 0.1 + swing], [0, -1, 0.35 + swing * 1.3], much);
    }
  }
  if (act === "death") snap(rig, t, ground[0]!);
}

export function glow(act: string, t: number, moment: Moment): Glow {
  const { time, seed } = moment;
  if (act === "meet") return { weak: flow(MEET_CRACK, t), threat: flow(MEET_EYE, t) * (1 + 0.06 * Math.sin(time * 9)), gone: 0 };
  const worn = act === "rise" ? 0 : wornNow(LINKS.get(seed), moment);
  // Its heart beats faster with every mark, and brighter.
  const beat = 0.5 + 0.5 * Math.sin(time * [2.1, 4.2, 8.4][Math.round(worn)]! + seed);
  const usual = 0.85 + 0.12 * worn + (0.25 + 0.1 * worn) * beat;
  const weak = act === "gulp" ? flow([[0, 0.9], [4.4, 0.9], [4.68, 1.5], [7, 1.4], [7.4, 1]], t) + (t > 4.6 && t < 7 ? 0.15 * Math.sin(time * 5.4) : 0)
    : act === "stagger" ? flow([[0, 1.1], [0.2, 1.45], [2, 1.3], [2.6, 1]], t) : act === "death" ? 1.4 * (1 - smooth(1.6, 2.6, t)) : act === "rise" ? smooth(1.9, 2.8, t) * usual : act === "breaks" ? usual + flow([[0, 0], [0.5, 0.35], [0.7, 0.9], [1.6, 0]], t) : usual;
  const flare = (keys: readonly (readonly [number, number])[]): number => flow(keys, t);
  const threat = act === "rise" ? flare([[0, 0], [0.3, 0.05], [0.42, 1.6], [0.55, 0.7], [0.9, 1.1], [2.6, 1.5], [3.1, 1.1], [3.42, 2.5], [3.7, 2.2], [4.2, 1.05]])
    : act === "breaks" ? flare([[0, 1.05], [0.55, 2.3], [0.7, 0.25], [1, 0.9], [1.15, 0.4], [1.6, 1.05]])
    : act === "death" ? 1.5 * (1 - smooth(1.2, 2.2, t)) * (t > 0.9 ? 0.6 + 0.4 * Math.sin(time * 31) : 1)
      : act === "stagger" ? (0.45 + 0.25 * Math.sin(time * 23)) * (1 - smooth(1.9, 2.4, t)) + 1.05 * smooth(1.9, 2.5, t)
        : act === "stomp" ? flare([[0, 1.05], [0.7, 1.9], [4.05, 1.9], [4.6, 0.7], [5.5, 1.05]])
          : act === "jets" ? flare([[0, 1.05], [0.9, 2.1], [JE.to, 2], [JE.to + 0.45, 0.6], [JE.seconds, 1.05]])
            : act === "flood" ? flare([[0, 1.05], [0.85, 2.3], [2.4, 2], [3, 0.6], [4.8, 1.05]])
              : act === "squat" ? flare([[0, 1.05], [0.9, 2.2], [2.1, 2], [2.6, 0.6], [4.5, 1.05]])
                : act === "lob" ? flare([[0, 1.05], [0.8, 2.2], [2.1, 1.9], [2.7, 0.7], [3.5, 1.05]])
                  : act === "gulp" ? flare([[0, 1.05], [0.95, 2.4], [4.1, 2.2], [4.8, 0.5], [7, 0.5], [7.8, 1.05]]) : 1 + 0.12 * beat + 0.12 * worn;
  return { weak, threat, gone: act === "death" ? smooth(2.1, 3.5, t) : 0 };
}

/** The middle of its hatch, and the end of a pipe, where they are now; for the effects. */
export const hatchNow = (rig: Rig): Vec3 => rig.point("tank", HATCH);
export const nozzleNow = (rig: Rig, side: "L" | "R"): Vec3 => rig.point(`nose${side}`, side === "L" ? NOZZLE : [-NOZZLE[0], NOZZLE[1], NOZZLE[2]]);
