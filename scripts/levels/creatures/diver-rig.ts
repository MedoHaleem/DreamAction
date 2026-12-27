import { Euler, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, lerp, type Rig } from "../../arena/creatures/rig";
import { flow } from "./motion";

/** The Diver's joints, and the way from a posture, which is a few numbers, to every bone. Metres; his left is +x. */

export const SIDES = [["L", 1], ["R", -1]] as const;
export type Side = 1 | -1;
export const HIP: Vec3 = [0.2, 0.8, 0], KNEE: Vec3 = [0.222, 0.47, 0.03], ANKLE: Vec3 = [0.225, 0.14, -0.02];
export const SHOULDER: Vec3 = [0.4, 1.42, 0], ELBOW: Vec3 = [0.508, 1.155, -0.035], WRIST: Vec3 = [0.565, 0.895, 0.02];
export const NECK: Vec3 = [0, 1.63, 0];
/** Where his right hand closes, and the hook in it: its eye and its crown. */
export const GRIP: Vec3 = [-0.55, 0.755, 0.075], EYE: Vec3 = [-0.468, 0.86, 0.035], CROWN: Vec3 = [-0.848, 0.31, 0.22];
/** Where the fingers of his left glove begin, and the line that they close about. */
const KNUCKLES: Vec3 = [0.575, 0.745, 0.045], CLOSES = new Vector3(0.85, 0, 0.52).normalize();
export const HOSE: readonly Vec3[] = [[0.13, 1.86, -0.26], [0.34, 1.835, -0.37], [0.5, 1.755, -0.49], [0.567, 1.64, -0.565], [0.632, 1.5, -0.63], [0.7, 1.42, -0.7]];
export const LINE = 0.02;
const of = ([x, y, z]: Vec3, s: Side): Vec3 => [x * s, y, z];

export const BONES: readonly Bone[] = [
  { name: "hips", at: [0, 0.92, 0] },
  { name: "chest", parent: "hips", at: [0, 1.0, 0] },
  { name: "helmet", parent: "chest", at: NECK },
  { name: "hose1", parent: "helmet", at: HOSE[0]! }, { name: "hose2", parent: "hose1", at: HOSE[2]! }, { name: "hose3", parent: "hose2", at: HOSE[4]! },
  { name: "weedT", parent: "helmet", at: [0.19, 2.06, 0.05] }, { name: "weedL", parent: "chest", at: [0.34, 1.57, 0.02] }, { name: "weedR", parent: "chest", at: [-0.36, 1.57, 0.02] },
  ...SIDES.flatMap(([side, s]): Bone[] => [
    { name: `arm${side}`, parent: "chest", at: of(SHOULDER, s) }, { name: `fore${side}`, parent: `arm${side}`, at: of(ELBOW, s) }, { name: `hand${side}`, parent: `fore${side}`, at: of(WRIST, s) },
    { name: `thigh${side}`, parent: "hips", at: of(HIP, s) }, { name: `shin${side}`, parent: `thigh${side}`, at: of(KNEE, s) }, { name: `foot${side}`, at: of(ANKLE, s) },
  ]),
  { name: "fingersL", parent: "handL", at: KNUCKLES },
  { name: "coil", parent: "handR", at: GRIP }, { name: "hook", at: EYE }, { name: "line", at: GRIP },
];

type Three = readonly [number, number, number];
type Foot = readonly [aside: number, ahead: number, up: number, roll: number, out: number];
export interface Posture {
  /** How far his hips are from where they were modelled, and their turn; the turns of his chest and his helmet above them. */
  hips: Three;
  lean: Three;
  chest: Three;
  head: Three;
  /** From where a foot was modelled: `roll` lifts its heel, or its toe below 0; `out` turns the toes outwards. */
  footL: Foot;
  footR: Foot;
  /** Where a wrist is and what its elbow points at, as his chest was modelled, and how the hand is turned at its wrist. */
  handL: Three;
  handR: Three;
  elbowL: Three;
  elbowR: Three;
  palmL: Three;
  palmR: Three;
  /** How far his left glove is closed: 1 is a fist. */
  fist: readonly [number];
  /** A shoulder is shrugged so far. */
  shrug: readonly [left: number, right: number];
}
export const STAND: Posture = {
  hips: [0, -0.02, 0], lean: [0, 0, 0], chest: [0.01, 0, 0], head: [0, 0, 0], footL: [0, 0, 0, 0, 0], footR: [0, 0, 0, 0, 0],
  handL: WRIST, handR: of(WRIST, -1), elbowL: [1.1, 1.0, -0.75], elbowR: [-1.1, 1.0, -0.75], palmL: [0, 0, 0], palmR: [0, 0, 0], fist: [0], shrug: [0, 0],
};
const NAMES = Object.keys(STAND) as (keyof Posture)[];
export const posture = (from: Posture, change: Partial<Posture>): Posture => ({ ...from, ...change });
export type Keys = readonly (readonly [second: number, posture: Posture])[];
/** Hips lead; chest and helmet, which are heavy, come after them, and the hands last. */
const LATE: Readonly<Partial<Record<keyof Posture, number>>> = { chest: 0.03, head: 0.07, handL: 0.04, handR: 0.04, palmL: 0.07, palmR: 0.07 };
/** `strict` keeps everything together, for a blow that has to land on its frame. */
export function between(keys: Keys, t: number, strict = false): Posture {
  const late = strict ? 0 : Math.min(1, Math.max(0, t / 0.12)) * Math.min(1, Math.max(0, (keys[keys.length - 1]![0] - t) / 0.2));
  return Object.fromEntries(NAMES.map((name) => [name, (keys[0]![1][name] as readonly number[]).map((_, i) => flow(keys.map(([s, p]) => [s, p[name][i]!] as const), t - (LATE[name] ?? 0) * late))])) as unknown as Posture;
}
export const mixed = (a: Posture, b: Posture, k: number): Posture => (k <= 0 ? a : k >= 1 ? b : (Object.fromEntries(NAMES.map((name) => [name, (a[name] as readonly number[]).map((v, i) => lerp(v, b[name][i]!, k))])) as unknown as Posture));
/** Adds a little to one of its numbers. */
export const plus = <K extends keyof Posture>(p: Posture, name: K, add: readonly number[]): Posture => ({ ...p, [name]: (p[name] as readonly number[]).map((v, i) => v + (add[i] ?? 0)) });

const v = (p: Vec3): Vector3 => new Vector3(...p);
const [UP, LEG] = [new Vector3(0, 1, 0), 0.655];
/** From the ankle to the tip of the toe and to the heel: what he rolls over. */
const [TOE, HEEL] = [0.29, -0.135];

/** `floor` moves all of him, feet as well: as he comes up out of the water. */
export function take(rig: Rig, p: Posture, floor = 0): void {
  const ankles = SIDES.map(([side, s]) => {
    const [aside, ahead, up, roll, out] = side === "L" ? p.footL : p.footR;
    const pivot = roll > 0 ? TOE : HEEL;
    const [ax, az] = [Math.sin(s * out), Math.cos(s * out)];
    const on = pivot - pivot * Math.cos(roll) + ANKLE[1] * Math.sin(roll);
    const at: [number, number, number] = [s * (ANKLE[0] + aside) + ax * on, floor + up + ANKLE[1] * Math.cos(roll) + pivot * Math.sin(roll), ANKLE[2] + ahead + az * on];
    return { side, s, at, ax, turn: new Quaternion().setFromAxisAngle(new Vector3(az, 0, -ax), roll).multiply(new Quaternion().setFromAxisAngle(UP, s * out)) };
  });
  const [x, y, z] = p.hips;
  let low = y + floor;
  rig.turn("hips", ...p.lean).move("hips", x, low, z);
  // Hips too high for the feet would pull them off the ground, so they come down instead.
  for (let round = 0; round < 4; round++) {
    let much = 0;
    for (const { s, at } of ankles) {
      const hip = rig.point("hips", of(HIP, s));
      much = Math.max(much, hip[1] - at[1] - Math.sqrt(Math.max(0.03, LEG * LEG - (hip[0] - at[0]) ** 2 - (hip[2] - at[2]) ** 2)));
    }
    if (much < 1e-4) break;
    low -= much;
    rig.move("hips", x, low, z);
  }
  rig.turn("chest", ...p.chest).turn("helmet", ...p.head);
  for (const { side, s, at, ax, turn } of ankles) {
    const hip = rig.point("hips", of(HIP, s));
    const near = Math.hypot(at[0] - hip[0], at[1] - hip[1], at[2] - hip[2]);
    if (near < 0.26) for (const k of [0, 1, 2] as const) at[k] = hip[k] + ((at[k] - hip[k]) * 0.26) / near;
    rig.reach(`thigh${side}`, `shin${side}`, of(ANKLE, s), at, [hip[0] + s * 0.25 + ax, (hip[1] + at[1]) / 2, Math.max(hip[2], at[2]) + 1.6]);
    const ankle = of(ANKLE, s);
    const now = rig.point(`shin${side}`, ankle);
    rig.move(`foot${side}`, now[0] - ankle[0], now[1] - ankle[1], now[2] - ankle[2]).turns[rig.at(`foot${side}`)]!.copy(turn);
  }
  for (const [side, s] of SIDES) {
    const l = s > 0;
    const [hand, elbow, palm] = l ? [p.handL, p.elbowL, p.palmL] : [p.handR, p.elbowR, p.palmR];
    rig.move(`arm${side}`, 0, p.shrug[l ? 0 : 1], 0);
    // Never pulled quite straight: there an elbow snaps.
    const from = v(rig.point(`arm${side}`, of(SHOULDER, s)));
    const way = v(rig.point("chest", hand)).sub(from);
    const long = way.length();
    if (long > 0.48) way.multiplyScalar((0.48 + 0.075 * Math.tanh((long - 0.48) / 0.075)) / long);
    const goal = from.add(way);
    rig.reach(`arm${side}`, `fore${side}`, of(WRIST, s), [goal.x, goal.y, goal.z], rig.point("chest", elbow));
    rig.turn(`hand${side}`, ...palm);
  }
  rig.turns[rig.at("fingersL")]!.setFromAxisAngle(CLOSES, -1.7 * p.fist[0]);
}

const REST = v(CROWN).sub(v(EYE)).normalize();
/** Where the hook is while it swings: the way from his hand to it, metres of rope between, and how far it is out of his hand, 0 to 1. */
export interface Swung { way: Vector3; rope: number; free: number }
/** Puts the hook into his right hand, or lets it go round on its rope; and lets the coil hang down, `left` of it, as it `swings`. */
export function hangs(rig: Rig, { swung, shown, left, swings }: { swung: Swung | null; shown: boolean; left: number; swings: Three }): void {
  const hand = new Quaternion().setFromRotationMatrix(rig.world("handR"));
  const grip = v(rig.point("handR", GRIP));
  const [eye, turn] = [v(rig.point("handR", EYE)), hand.clone()];
  let long = 0;
  if (swung && swung.free > 0) {
    eye.lerp(grip.clone().addScaledVector(swung.way, swung.rope), swung.free);
    turn.slerp(new Quaternion().setFromUnitVectors(REST, swung.way), swung.free);
    const rope = eye.clone().sub(grip);
    long = rope.length();
    if (long > 0.06 && shown) rig.turns[rig.at("line")]!.setFromUnitVectors(UP, rope.normalize());
    else long = 0;
  }
  rig.move("hook", eye.x - EYE[0], eye.y - EYE[1], eye.z - EYE[2]).size("hook", shown ? 1 : 0.004).turns[rig.at("hook")]!.copy(turn);
  rig.move("line", grip.x - GRIP[0], grip.y - GRIP[1], grip.z - GRIP[2]).size("line", long ? 1 : 0.01, long ? long / LINE : 0.01, long ? 1 : 0.01);
  rig.size("coil", 0.75 + 0.25 * left, Math.max(0.05, left), 0.75 + 0.25 * left);
  const down = hand.invert().multiply(new Quaternion().setFromEuler(new Euler(...swings)));
  rig.turns[rig.at("coil")]!.copy(down);
}
