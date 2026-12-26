import { Matrix4, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Rig, smooth } from "../../arena/creatures/rig";
import { type Cloth, hang } from "./queuer-coat";
import { ACROSS, ANKLE, DIGITS, flip, HAND, HEEL, HIP, TOE, TURNED, WRIST } from "./queuer-shape";

/** From a posture, which is a few numbers, to every bone of the Queuer. */

export type Three = readonly [number, number, number];
type Foot = readonly [aside: number, ahead: number, up: number, roll: number, inwards: number];
/** `curl` closes the four fingers, 0 as modelled, 1 a fist, below 0 stretched back; `spread` fans them; `thumb` closes. */
type Grip = readonly [curl: number, spread: number, thumb: number];
/** Metres and radians. Sides are its own: L is +x. Turns are x (forward), y (to its left), z. */
export interface Posture {
  /** How far the hips are from where they are modelled, and their turn. */
  hips: Three;
  lean: Three;
  chest: Three;
  head: Three;
  /** How far the two halves of the head stand apart, and how far one of them has slipped down. */
  crack: readonly [open: number, slip: number];
  /** A foot from its modelled place; `roll` lifts its heel, or its toe below 0; `inwards` turns the toes to the front. */
  footL: Foot;
  footR: Foot;
  /** How far the shoulders are drawn up, and forward. */
  yokeL: readonly [up: number, forward: number];
  yokeR: readonly [up: number, forward: number];
  /** Where a wrist is, where its elbow points, where its fingers point, and where its palm looks: all as the chest is modelled. */
  handL: Three;
  handR: Three;
  elbowL: Three;
  elbowR: Three;
  aimL: Three;
  aimR: Three;
  palmL: Three;
  palmR: Three;
  gripL: Grip;
  gripR: Grip;
  /** The coat: how far it is swept back, how far it stands out all round, and its swing to the left and forward. */
  coat: readonly [back: number, out: number, left: number, forward: number];
  /** The paper: how far it lifts off the coat, and how far it swings to its left. */
  ticket: readonly [lift: number, swing: number];
}
export const STAND: Posture = {
  hips: [0, 0, 0], lean: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], crack: [0, 0],
  footL: [0, 0, 0, 0, 0], footR: [0, 0, 0, 0, 0], yokeL: [0, 0], yokeR: [0, 0],
  handL: WRIST, handR: flip(WRIST), elbowL: [0.7, 1.0, -0.9], elbowR: [-0.7, 1.0, -0.9],
  aimL: HAND.along, aimR: flip(HAND.along), palmL: HAND.palm, palmR: flip(HAND.palm), gripL: [0, 0, 0], gripR: [0, 0, 0],
  coat: [0, 0, 0, 0], ticket: [0, 0],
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
/** Seconds by which each thing follows the hips: chest and head a beat later, hands, fingers, cloth and paper last. */
const LATE: Readonly<Partial<Record<keyof Posture, number>>> = { chest: 0.02, head: 0.045, yokeL: 0.02, yokeR: 0.02, handL: 0.03, handR: 0.035, aimL: 0.05, aimR: 0.055, gripL: 0.06, gripR: 0.07, coat: 0.07, ticket: 0.08 };
/** `strict` is how much everything keeps together, for a blow that has to land on its frame. */
export function between(keys: Keys, t: number, strict = 0): Posture {
  const ends = keys[keys.length - 1]![0];
  const late = (1 - strict) * smooth(ends, ends - 0.2, t) * smooth(0, 0.1, t);
  return Object.fromEntries(NAMES.map((name) => {
    const at = t - (LATE[name] ?? 0) * late;
    return [name, (keys[0]![1][name] as readonly number[]).map((_, i) => flow(keys.map(([s, p]) => [s, p[name][i]!] as const), at))];
  })) as unknown as Posture;
}
export const mixed = (a: Posture, b: Posture, k: number): Posture => Object.fromEntries(NAMES.map((name) => [name, (a[name] as readonly number[]).map((v, i) => lerp(v, b[name][i]!, k))])) as unknown as Posture;

export const SIDES = [["L", 1], ["R", -1]] as const;
const LEG = 0.7935;
const FOLDED = 0.24;
const UP = new Vector3(0, 1, 0);
const v = (p: Vec3): Vector3 => new Vector3(...p);

/** Turns a bone so that it stands in the creature's own directions, turned by `to`, whatever carries it. */
function face(rig: Rig, bone: string, parent: string, to: Quaternion): void {
  const carried = new Quaternion().setFromRotationMatrix(rig.world(parent));
  rig.turns[rig.at(bone)]!.copy(carried.invert().multiply(to));
}
/** The turn that brings one pair of directions, along and flat, to another. */
function turnOf(along: Vec3, flat: Vec3, toAlong: Vector3, toFlat: Vector3): Quaternion {
  const frame = (a: Vector3, f: Vector3): Quaternion => {
    const x = a.clone().normalize();
    const z = f.clone().addScaledVector(x, -f.dot(x));
    if (z.lengthSq() < 1e-6) z.set(1, 0, 0).addScaledVector(x, -x.x);
    z.normalize();
    return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, z.clone().cross(x), z));
  };
  return frame(toAlong, toFlat).multiply(frame(v(along), v(flat)).invert());
}

/** Bends a bone of a finger towards the palm, and fans it out from the others. */
export function bend(rig: Rig, bone: string, way: number, by: number, aside = 0): void {
  const own = rig.turns[rig.at(bone)]!.setFromAxisAngle(new Vector3(ACROSS[0] * way, 0, ACROSS[2]), -way * by);
  if (aside) own.premultiply(new Quaternion().setFromAxisAngle(new Vector3(-HAND.palm[0], 0, -HAND.palm[2] * way), aside));
}

/** The outer finger closes first: that is how a hand feels for something. */
const FIRST = [0.86, 0.96, 1.04, 1.14] as const;

/** Puts every bone where the posture has it. `sway` is what each strand of the coat does besides hanging; */
export function take(rig: Rig, p: Posture, sway: Cloth["sway"]): void {
  const ankles = SIDES.map(([side, way]) => {
    const [aside, ahead, up, roll, inwards] = side === "L" ? p.footL : p.footR;
    const turned = way * (TURNED - inwards);
    const [ax, az] = [Math.sin(turned), Math.cos(turned)];
    // It rolls over the toe or the heel, whichever is down, and that end stays where it is.
    const pivot = roll > 0 ? TOE : HEEL;
    const on = pivot - pivot * Math.cos(roll) + ANKLE[1] * Math.sin(roll);
    const high = ANKLE[1] * Math.cos(roll) + pivot * Math.sin(roll);
    const at: [number, number, number] = [way * (ANKLE[0] + aside) + ax * on, up + high, ANKLE[2] + ahead + az * on];
    const turn = new Quaternion().setFromAxisAngle(new Vector3(az, 0, -ax), roll).multiply(new Quaternion().setFromAxisAngle(UP, -way * inwards));
    return { side, way, at, turn, ax, az };
  });
  const [x, y, z] = p.hips;
  rig.turn("hips", ...p.lean).move("hips", x, y, z);
  // Hips too high for the feet would pull them off the ground, so they come down instead.
  let low = y;
  for (let round = 0; round < 4; round++) {
    for (const { side, at } of ankles) {
      const hip = rig.point("hips", rig.bones[rig.at(`thigh${side}`)]!.at);
      const flat = Math.hypot(hip[0] - at[0], hip[2] - at[2]);
      low -= Math.max(0, hip[1] - at[1] - Math.sqrt(Math.max(0.04, LEG * LEG - flat * flat)));
      rig.move("hips", x, low, z);
    }
  }
  rig.turn("chest", ...p.chest).turn("head", ...p.head);
  const [open, slip] = p.crack;
  rig.turn("faceL", slip * 0.4, open, slip * 0.3).turn("faceR", 0, -open, 0).move("faceL", slip * 0.01, -slip * 0.05, 0);
  rig.turn("ticket", -p.ticket[0], 0, p.ticket[1]).turn("curl", -p.ticket[0] * 0.8, 0, 0);

  for (const { side, way, at, turn, ax, az } of ankles) {
    const hip = rig.point("hips", rig.bones[rig.at(`thigh${side}`)]!.at);
    const near = Math.hypot(at[0] - hip[0], at[1] - hip[1], at[2] - hip[2]);
    if (near < FOLDED) for (const k of [0, 1, 2] as const) at[k] = hip[k] + ((at[k] - hip[k]) * FOLDED) / near;
    // The knee goes the way the toes do, half of it.
    rig.reach(`thigh${side}`, `shin${side}`, [way * ANKLE[0], ANKLE[1], ANKLE[2]], at, [hip[0] + ax * 0.8, (hip[1] + at[1]) / 2, Math.max(hip[2], at[2]) + 1 + az * 1.5]);
    face(rig, `foot${side}`, `shin${side}`, turn);
  }

  const body = new Quaternion().setFromRotationMatrix(rig.world("chest"));
  for (const [side, way] of SIDES) {
    const l = side === "L";
    const [hand, elbow, aim, palm, [curl, spread, thumb], [lifts, forth]] = l ? [p.handL, p.elbowL, p.aimL, p.palmL, p.gripL, p.yokeL] : [p.handR, p.elbowR, p.aimR, p.palmR, p.gripR, p.yokeR];
    rig.turn(`yoke${side}`, 0, -way * forth, way * lifts);
    rig.reach(`arm${side}`, `fore${side}`, l ? WRIST : flip(WRIST), rig.point("chest", hand), rig.point("chest", elbow));
    face(rig, `hand${side}`, `fore${side}`, turnOf(l ? HAND.along : flip(HAND.along), l ? HAND.palm : flip(HAND.palm), v(aim).applyQuaternion(body), v(palm).applyQuaternion(body)));
    // Fingers bend towards the palm, about the way that the hand is wide.
    for (let i = 0; i < DIGITS - 1; i++) {
      const own = curl * (curl > 0 ? FIRST[i]! : 1);
      bend(rig, `digit${i}${side}`, way, own * 1.15, spread * (1.4 - i) * 0.2);
      bend(rig, `tip${i}${side}`, way, own * 1.35);
    }
    rig.turn(`digit${DIGITS - 1}${side}`, -spread * 0.5 + thumb * 0.5, 0, -way * thumb * 0.35).turn(`tip${DIGITS - 1}${side}`, thumb * 0.5, 0, -way * thumb * 0.7);
  }
  const [back, out, left, forward] = p.coat;
  hang(rig, { back, out, swing: [left, forward], sway });
}
export { HIP };
