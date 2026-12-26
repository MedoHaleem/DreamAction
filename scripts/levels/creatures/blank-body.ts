import { Matrix4, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Rig, smooth } from "../../arena/creatures/rig";
import { ANKLE, BRISTLES, FLAT, HEART, WRIST_L, WRIST_R } from "./blank-shape";

/** From a posture, which is a few numbers, to every bone of the Blank. */

export type Three = readonly [number, number, number];
export type Foot = readonly [aside: number, ahead: number, up: number, roll: number];
/** Metres and radians. Sides are its own: L is +x. Turns are x (forward), y (to its left), z (its left side up). */
export interface Posture {
  /** How far the hips are from where they are modelled, and their turn. */
  hips: Three;
  lean: Three;
  chest: Three;
  head: Three;
  /** A foot from its modelled place; `roll` tips the leg's end forward over the threads it stands on. */
  footL: Foot;
  footR: Foot;
  /** Where a wrist is and where its elbow points, as the chest is modelled. */
  handL: Three;
  handR: Three;
  elbowL: Three;
  elbowR: Three;
  /** Which way the bristles and the flat of the brush look, as the chest is modelled. */
  aim: Three;
  flat: Three;
  /** How far the right wrist, its elbow and the brush keep to the ground instead of the chest, 0 to 1; the same for the left hand. */
  free: readonly [left: number, right: number];
  /** The left hand against its forearm, and how far its fingers are bent: below 0 they are spread. */
  palm: Three;
  claw: readonly [number];
  /** The bristles, bent towards the side to which the flat looks, or away from it. */
  flex: readonly [number];
  /** How large the last square of colour is. */
  heart: readonly [number];
}
export const STAND: Posture = {
  hips: [0, -0.012, 0], lean: [0, 0, 0.015], chest: [0.02, 0, -0.045], head: [0, 0, 0.1],
  footL: [0, 0.03, 0, 0], footR: [0, -0.03, 0, 0],
  handL: [WRIST_L[0], WRIST_L[1], WRIST_L[2]], handR: [WRIST_R[0], WRIST_R[1], WRIST_R[2]], elbowL: [0.75, 1.2, -1], elbowR: [-0.75, 1.2, -1],
  aim: BRISTLES, flat: FLAT, free: [0, 0], palm: [0, 0, 0], claw: [0], flex: [0], heart: [1],
};
const NAMES = Object.keys(STAND) as (keyof Posture)[];
export const posture = (from: Posture, change: Partial<Posture>): Posture => ({ ...from, ...change });
export type Keys = readonly (readonly [second: number, posture: Posture])[];

/** Leads a value through its keys without stopping where it goes on the same way, and without running past any of them. */
export function flow(keys: readonly (readonly [number, number])[], t: number): number {
  const next = keys.findIndex(([at]) => at > t);
  if (next === 0) return keys[0]![1];
  if (next < 0) return keys[keys.length - 1]![1];
  const slope = (i: number): number => (i < 0 || i >= keys.length - 1 ? 0 : (keys[i + 1]![1] - keys[i]![1]) / (keys[i + 1]![0] - keys[i]![0]));
  const speed = (i: number): number => {
    const [a, b] = [slope(i - 1), slope(i)];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const [[t0, a], [t1, b]] = [keys[next - 1]!, keys[next]!];
  const long = t1 - t0;
  const k = (t - t0) / long;
  const [m0, m1] = [speed(next - 1) * long, speed(next) * long];
  return a + k * (m0 + k * (3 * (b - a) - 2 * m0 - m1 + k * (2 * (a - b) + m0 + m1)));
}
/** Seconds by which each thing follows the hips: chest and head a beat later, the hands after them, bristles last. */
const LATE: Readonly<Partial<Record<keyof Posture, number>>> = { chest: 0.025, head: 0.05, handL: 0.045, handR: 0.03, aim: 0.05, flat: 0.05, palm: 0.07, claw: 0.08, flex: 0.06 };
/** `strict` keeps everything together, for a blow that has to land on its frame. */
export function between(keys: Keys, t: number, strict = false): Posture {
  const ends = keys[keys.length - 1]![0];
  const late = strict ? 0 : smooth(ends, ends - 0.25, t) * smooth(0, 0.1, t);
  return Object.fromEntries(NAMES.map((name) => {
    const at = t - (LATE[name] ?? 0) * late;
    return [name, (keys[0]![1][name] as readonly number[]).map((_, i) => flow(keys.map(([s, p]) => [s, p[name][i]!] as const), at))];
  })) as unknown as Posture;
}
export const mixed = (a: Posture, b: Posture, k: number): Posture => Object.fromEntries(NAMES.map((name) => [name, (a[name] as readonly number[]).map((v, i) => lerp(v, b[name][i]!, k))])) as unknown as Posture;

/** What happens to the whole of it, as to a picture on a sheet: how deep it is, how it is tipped over its feet, turned and pushed. */
export interface Sheet {
  deep: number;
  tip: number;
  turn: number;
  /** Metres that all of it is moved up. */
  up: number;
  size: number;
}
export const WHOLE: Sheet = { deep: 1, tip: 0, turn: 0, up: 0, size: 1 };

const SIDES = [["L", 1], ["R", -1]] as const;
const LEG = 0.796;
const FOLDED = 0.26;
const v = (p: readonly number[]): Vector3 => new Vector3(p[0], p[1], p[2]);

function face(rig: Rig, bone: string, parent: string, to: Quaternion): void {
  const carried = new Quaternion().setFromRotationMatrix(rig.world(parent));
  rig.turns[rig.at(bone)]!.copy(carried.invert().multiply(to));
}
/** The turn that brings one pair of directions, along and flat, to another. */
function brought(along: Vec3, flat: Vec3, toAlong: Vector3, toFlat: Vector3): Quaternion {
  const frame = (a: Vector3, f: Vector3): Quaternion => {
    const x = a.clone().normalize();
    const z = f.clone().addScaledVector(x, -f.dot(x));
    if (z.lengthSq() < 1e-6) z.set(1, 0, 0).addScaledVector(x, -x.x);
    z.normalize();
    return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, z.clone().cross(x), z));
  };
  return frame(toAlong, toFlat).multiply(frame(v(along), v(flat)).invert());
}

/** Puts every bone where the posture has it. */
export function take(rig: Rig, p: Posture, sheet: Sheet = WHOLE): void {
  const ankles = SIDES.map(([side, way]) => {
    const [aside, ahead, up, roll] = side === "L" ? p.footL : p.footR;
    const at: [number, number, number] = [way * (ANKLE[0] + aside), up + ANKLE[1] * Math.cos(roll) + 0.045 * Math.abs(Math.sin(roll)), ANKLE[2] + ahead + ANKLE[1] * Math.sin(roll)];
    return { side, way, at, roll };
  });
  const [x, y, z] = p.hips;
  rig.turn("hips", ...p.lean).move("hips", x, y, z);
  // Hips too high for the feet would pull them off the ground, so they come down instead.
  let low = y;
  for (let round = 0; round < 4; round++) {
    for (const { side, at } of ankles) {
      const hip = rig.point("hips", rig.bones[rig.at(`thigh${side}`)]!.at);
      const flat = Math.hypot(hip[0] - at[0], hip[2] - at[2]);
      low -= Math.max(0, hip[1] - at[1] - Math.sqrt(Math.max(0.03, LEG * LEG - flat * flat)));
      rig.move("hips", x, low, z);
    }
  }
  rig.turn("chest", ...p.chest).turn("head", ...p.head).size("heart", p.heart[0], p.heart[0], 1 + (p.heart[0] - 1) * 0.4);

  for (const { side, way, at, roll } of ankles) {
    const hip = rig.point("hips", rig.bones[rig.at(`thigh${side}`)]!.at);
    const near = Math.hypot(at[0] - hip[0], at[1] - hip[1], at[2] - hip[2]);
    if (near < FOLDED) for (const k of [0, 1, 2] as const) at[k] = hip[k] + ((at[k] - hip[k]) * FOLDED) / near;
    rig.reach(`thigh${side}`, `shin${side}`, [way * ANKLE[0], ANKLE[1], ANKLE[2]], at, [hip[0] + way * 0.35, (hip[1] + at[1]) / 2, Math.max(hip[2], at[2]) + 2.5]);
    // Threads hang where the leg ends: half upright, half as the shin has them.
    const shin = new Quaternion().setFromRotationMatrix(rig.world(`shin${side}`));
    face(rig, `foot${side}`, `shin${side}`, new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), roll).slerp(shin, 0.25));
  }

  const body = new Quaternion().setFromRotationMatrix(rig.world("chest"));
  for (const [side] of SIDES) {
    const l = side === "L";
    const [hand, elbow, free] = l ? [p.handL, p.elbowL, p.free[0]] : [p.handR, p.elbowR, p.free[1]];
    const to = v(rig.point("chest", hand)).lerp(v(hand), free);
    const pole = v(rig.point("chest", elbow)).lerp(v(elbow), free);
    rig.reach(`arm${side}`, `fore${side}`, l ? WRIST_L : WRIST_R, [to.x, to.y, to.z], [pole.x, pole.y, pole.z]);
    if (l) continue;
    const [aim, flat] = [p.aim, p.flat].map((d) => v(d).applyQuaternion(body).lerp(v(d), free)) as [Vector3, Vector3];
    face(rig, "handR", "foreR", brought(BRISTLES, FLAT, aim, flat));
  }
  rig.turn("handL", ...p.palm);
  const claw = p.claw[0];
  rig.turn("thumb", -claw * 0.5, 0, claw * 0.45).turn("finger0", -claw * 0.8, 0, -claw * 0.5).turn("finger1", -claw, 0, -claw * 0.35);
  // The bristles bend about the width of the brush.
  const across = v(BRISTLES).cross(v(FLAT)).normalize();
  rig.turns[rig.at("bristles")]!.setFromAxisAngle(across, p.flex[0] * 0.45);
  rig.turns[rig.at("tips")]!.setFromAxisAngle(across, p.flex[0] * 0.75);

  if (sheet === WHOLE) return;
  const { deep, tip, turn, up, size } = sheet;
  rig.turn("root", tip, turn, 0).move("root", 0, up, 0).size("root", size, size, Math.max(0.01, deep) * size);
}
/** Where its heart is, as the chest is modelled: for the hand that is pressed on it. */
export const ON_HEART: Three = [HEART[0] + 0.13, HEART[1] - 0.12, HEART[2] + 0.09];
