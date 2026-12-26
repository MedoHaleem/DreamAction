import { Matrix4, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Rig, smooth } from "../../arena/creatures/rig";
import { type Cloth, hang } from "./conductor-coat";
import { ANKLE, FAN, HEEL, PUNCH, SPREAD, TOE, TURNED, WRIST_L, WRIST_R } from "./conductor-shape";

/** From a posture, which is a few numbers, to every bone of the Conductor. */

export type Three = readonly [number, number, number];
type Foot = readonly [aside: number, ahead: number, up: number, roll: number, inwards: number];
/** Metres and radians. Sides are his own: L is +x. Turns are x (forward), y (to his left), z. */
export interface Posture {
  /** How far the hips are from where they are modelled, and their turn. */
  hips: Three;
  lean: Three;
  chest: Three;
  head: Three;
  /** The cap: how far it is tipped forward and to his left, and how high it has jumped. */
  cap: Three;
  /** A foot from its modelled place; `roll` lifts its heel, or its toe below 0; `inwards` turns the toes to the front. */
  footL: Foot;
  footR: Foot;
  /** Where a wrist is, and where its elbow points, as the chest is modelled. */
  handL: Three;
  handR: Three;
  elbowL: Three;
  elbowR: Three;
  /** Where the tickets and the punch point, and which way their flat side looks, as the chest is modelled. */
  aimL: Three;
  aimR: Three;
  flatL: Three;
  flatR: Three;
  /** How far the punch stands open. */
  jaw: readonly [number];
  /** How wide the fan is, and how much there is of the three tickets that he throws. */
  fan: readonly [wide: number, held: number];
  /** The coat: how far it is swept back, and how far it stands out all round. */
  coat: readonly [back: number, out: number];
  /** The watch swings on its ring; its hands, as turns. */
  watch: readonly [swing: number, hour: number, minute: number];
}
export const STAND: Posture = {
  hips: [0, -0.012, 0], lean: [0, 0, 0], chest: [0, 0, 0], head: [0.04, 0, 0], cap: [0, 0, 0],
  footL: [0, 0.02, 0, 0, 0], footR: [0, -0.02, 0, 0, 0],
  handL: [0.44, 0.675, 0.07], handR: [-0.45, 0.68, 0.12], elbowL: [0.9, 1.1, -1.2], elbowR: [-0.9, 1.1, -1.2],
  aimL: [0.05, -1, 0.12], aimR: [0, -1, 0.32], flatL: [-0.42, 0, 0.9], flatR: [-0.08, 0.3, 0.95],
  jaw: [0.25], fan: [1, 1], coat: [0, 0], watch: [0, 0, 0],
};
const NAMES = Object.keys(STAND) as (keyof Posture)[];
export const posture = (from: Posture, change: Partial<Posture>): Posture => ({ ...from, ...change });
export type Keys = readonly (readonly [second: number, posture: Posture])[];

/** Leads a value through its keys without stopping where it goes on the same way, and without running past any of them. */
function flow(keys: readonly (readonly [number, number])[], t: number): number {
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
/** Seconds by which each thing follows the hips: chest and head a beat later, hands, cloth and cap last. */
const LATE: Readonly<Partial<Record<keyof Posture, number>>> = { chest: 0.02, head: 0.05, cap: 0.07, handL: 0.03, handR: 0.03, aimL: 0.05, aimR: 0.05, fan: 0.04, coat: 0.08, watch: 0.06 };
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

/** Where the whole of him is: moved, as deep as he is (0 is a picture on the dark), and how large and how wide. */
export interface Place {
  up: number;
  deep: number;
  size: number;
  wide: number;
}
export const HERE: Place = { up: 0, deep: 1, size: 1, wide: 1 };

export const SIDES = [["L", 1], ["R", -1]] as const;
const LEG = 0.868;
const FOLDED = 0.3;
const UP = new Vector3(0, 1, 0);
const v = (p: Vec3): Vector3 => new Vector3(...p);

/** Turns a bone so that it stands in his own directions, turned by `to`, whatever carries it. */
function face(rig: Rig, bone: string, parent: string, to: Quaternion): void {
  const carried = new Quaternion().setFromRotationMatrix(rig.world(parent));
  rig.turns[rig.at(bone)]!.copy(carried.invert().multiply(to));
}
/** The turn that brings one pair of directions, along and flat, to another. */
function between2(along: Vec3, flat: Vec3, toAlong: Vector3, toFlat: Vector3): Quaternion {
  const frame = (a: Vector3, f: Vector3): Quaternion => {
    const x = a.clone().normalize();
    const z = f.clone().addScaledVector(x, -f.dot(x));
    if (z.lengthSq() < 1e-6) z.set(1, 0, 0).addScaledVector(x, -x.x);
    z.normalize();
    return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, z.clone().cross(x), z));
  };
  return frame(toAlong, toFlat).multiply(frame(v(along), v(flat)).invert());
}

/** His right hand is held by something that does not move with him: where its wrist is, how it points, and how firmly, 0..1. */
export interface Stuck {
  at: Vec3;
  aim: Vec3;
  flat: Vec3;
  firm: number;
}
/** Puts every bone where the posture has it. `cloth` is what the coat does besides hanging. */
export function take(rig: Rig, p: Posture, cloth: Omit<Cloth, "back" | "out">, place: Place = HERE, stuck?: Stuck): void {
  const ankles = SIDES.map(([side, way]) => {
    const [aside, ahead, up, roll, inwards] = side === "L" ? p.footL : p.footR;
    const turned = way * (TURNED - inwards);
    const [ax, az] = [Math.sin(turned), Math.cos(turned)];
    // He rolls over the toe or the heel, whichever is down, and that end stays where it is.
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
  rig.turn("chest", ...p.chest).turn("head", ...p.head).turn("cap", p.cap[0], 0, p.cap[1]).move("cap", 0, p.cap[2], -p.cap[2] * 0.15);
  // It hangs against his chest: swung inwards it only bounces off.
  rig.turn("watch", p.watch[0] > 0.03 ? 0.03 - (p.watch[0] - 0.03) * 0.5 : p.watch[0]).turn("hour", 0, 0, -p.watch[1]).turn("minute", 0, 0, -p.watch[2]);

  for (const { side, way, at, turn, ax, az } of ankles) {
    const hip = rig.point("hips", rig.bones[rig.at(`thigh${side}`)]!.at);
    const near = Math.hypot(at[0] - hip[0], at[1] - hip[1], at[2] - hip[2]);
    if (near < FOLDED) for (const k of [0, 1, 2] as const) at[k] = hip[k] + ((at[k] - hip[k]) * FOLDED) / near;
    // The knee goes the way the toes do, half of it.
    rig.reach(`thigh${side}`, `shin${side}`, [way * ANKLE[0], ANKLE[1], ANKLE[2]], at, [hip[0] + ax * 1.2, (hip[1] + at[1]) / 2, Math.max(hip[2], at[2]) + 1 + az * 1.5]);
    const ankle: Vec3 = [way * ANKLE[0], ANKLE[1], ANKLE[2]];
    const now = rig.point(`shin${side}`, ankle);
    rig.move(`foot${side}`, now[0] - ankle[0], now[1] - ankle[1], now[2] - ankle[2]).turns[rig.at(`foot${side}`)]!.copy(turn);
  }

  const body = new Quaternion().setFromRotationMatrix(rig.world("chest"));
  for (const [side] of SIDES) {
    const l = side === "L";
    const [hand, elbow, aim, flat] = l ? [p.handL, p.elbowL, p.aimL, p.flatL] : [p.handR, p.elbowR, p.aimR, p.flatR];
    const firm = l ? 0 : (stuck?.firm ?? 0);
    const to = v(rig.point("chest", hand));
    const [points, looks] = [v(aim).applyQuaternion(body), v(flat).applyQuaternion(body)];
    if (stuck && firm > 0) {
      to.lerp(v(stuck.at), firm);
      points.lerp(v(stuck.aim), firm);
      looks.lerp(v(stuck.flat), firm);
    }
    rig.reach(`arm${side}`, `fore${side}`, l ? WRIST_L : WRIST_R, [to.x, to.y, to.z], rig.point("chest", elbow));
    const own = l ? FAN : PUNCH;
    face(rig, `hand${side}`, `fore${side}`, between2(own.along, own.flat, points, looks));
  }
  // Both levers open, each half of the way, so that the jaws gape in the middle.
  rig.turns[rig.at("handR")]!.multiply(new Quaternion().setFromAxisAngle(v(PUNCH.flat).normalize(), (p.jaw[0] - STAND.jaw[0]) * 0.5));
  rig.turns[rig.at("jaw")]!.setFromAxisAngle(v(PUNCH.flat).normalize(), -p.jaw[0]);
  SPREAD.forEach((turn, i) => {
    const name = `fan${i}`;
    // As modelled, a ticket turns to his left as its angle grows. The last one he never gives away.
    rig.turns[rig.at(name)]!.setFromAxisAngle(v(FAN.flat), turn * (p.fan[0] - 1));
    if (i < 3) rig.size(name, Math.max(0.02, p.fan[1]));
  });

  hang(rig, { ...cloth, back: p.coat[0], out: p.coat[1] });
  if (cloth.legs < 1) for (const [side] of SIDES) rig.size(`thigh${side}`, Math.max(0.02, cloth.legs));

  // Last of all, and for everything together: as he goes into the dark he gets smaller, and flat.
  const { up, deep, size, wide } = place;
  rig.size("root", size * wide, size, Math.max(0.012, deep) * size).move("root", 0, up, 0);
}

/** Seconds in which the dark opens before he comes and closes after him; the picture draws it. */
export function darkness(act: string, t: number): number {
  if (act === "leave") return smooth(0.12, 0.42, t) * (1 - smooth(0.8, 1.04, t));
  if (act === "sink") return smooth(0.02, 0.26, t) * (1 - smooth(0.72, 1, t));
  if (act === "rise") return smooth(0, 0.2, t) * (1 - smooth(0.7, 1, t));
  return smooth(0, 0.18, t) * (1 - smooth(0.62, 0.95, t));
}

/** Where the hips are at a second of an act, to his left and forward: what the hem of his coat runs after. */
export const hipsAt = (keys: Keys, t: number): readonly [number, number] => [flow(keys.map(([s, { hips }]) => [s, hips[0]] as const), t), flow(keys.map(([s, { hips }]) => [s, hips[2]] as const), t)];
/** Each link of the coat: how quickly it comes back below him, and how soon it is quiet. */
const HEM = [[14, 0.5], [11, 0.42], [9, 0.36]] as const;
const [SINCE, EACH] = [0.62, 0.02];
/** Cloth that is dragged along, runs on when he stops, and settles; `at` is the way of his waist. */
export function trailing(at: (t: number) => readonly [number, number], t: number): Cloth["swing"] {
  const way = Array.from({ length: SINCE / EACH + 1 }, (_, i) => at(t - SINCE + i * EACH));
  const swung = HEM.map(([quick, damped]) => {
    const hem = [...way[0]!];
    const speed = [0, 0];
    for (let i = 1; i < way.length; i++) {
      for (const k of [0, 1] as const) {
        const [now, was] = [way[i]![k], way[i - 1]![k]];
        speed[k]! += (quick * quick * (now - hem[k]!) + 2 * damped * quick * ((now - was) / EACH - speed[k]!)) * EACH;
        hem[k]! += speed[k]! * EACH;
      }
    }
    return [0, 1].map((k) => 0.55 * Math.tanh((hem[k]! - way[way.length - 1]![k as 0 | 1]) / 0.33)) as [number, number];
  });
  return (link) => swung[link]!;
}
