import { Matrix4, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Rig, smooth } from "../../arena/creatures/rig";
import { ARMS, HEEL, KEY, LEGS, LOOP, TOE, TURNED } from "./winder-shape";

/** From a posture, which is a few numbers, to every bone of the Winder. */

export type Three = readonly [number, number, number];
type Four = readonly [number, number, number, number];
/** Where an ankle stands: to his left, forward, up; how far its heel is up, or its toe when below 0; and where the toes point, left being above 0. */
export type Foot = readonly [aside: number, forth: number, up: number, roll: number, yaw: number];
/** Metres and radians. +x is his left, +z before him. Turns are x (forward), y (to his left), z (left side up). */
export interface Posture {
  /** All of him about the place he stands on: up, turned about himself, tipped forward and to his right. */
  root: Four;
  hips: Three;
  lean: Three;
  chest: Three;
  head: Three;
  /** How far his head has jumped out of its collar. */
  neck: readonly [number];
  footL: Foot;
  footR: Foot;
  /** Which way an upper arm goes from its shoulder, a clock hand from its joint, and the flat of that hand looks. */
  armL: Three;
  armR: Three;
  aimL: Three;
  aimR: Three;
  flatL: Three;
  flatR: Three;
  /** A place for the point of the long hand, and how firmly it is held there, 0..1; then the arm follows. */
  tipR: Four;
  /** The short hand in a loop of his key: how firmly, where on its round, 0 to his left and up from there, and how far drawn out. */
  grab: Three;
  /** His key, as a turn: above 0 it unwinds. */
  key: readonly [number];
}
export const NAMES = ["root", "hips", "lean", "chest", "head", "neck", "footL", "footR", "armL", "armR", "aimL", "aimR", "flatL", "flatR", "tipR", "grab", "key"] as const;
export const posture = (from: Posture, change: Partial<Posture>): Posture => ({ ...from, ...change });
export type Keys = readonly (readonly [second: number, posture: Posture])[];
const each = (of: (name: (typeof NAMES)[number]) => readonly number[]): Posture => Object.fromEntries(NAMES.map((name) => [name, of(name)])) as unknown as Posture;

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
/** Seconds by which each thing follows the hips: chest and head a beat later, the hands last. */
const LATE: Readonly<Partial<Record<(typeof NAMES)[number], number>>> = { chest: 0.02, head: 0.05, armL: 0.04, aimL: 0.06, armR: 0.03, aimR: 0.045 };
/** `strict` keeps everything together, for a blow that has to land on its frame. */
export function between(keys: Keys, t: number, strict = false): Posture {
  const ends = keys[keys.length - 1]![0];
  const late = strict ? 0 : smooth(ends, ends - 0.2, t) * smooth(0, 0.1, t);
  return each((name) => (keys[0]![1][name] as readonly number[]).map((_, i) => flow(keys.map(([s, p]) => [s, p[name][i]!] as const), t - (LATE[name] ?? 0) * late)));
}
export const mixed = (a: Posture, b: Posture, k: number, only: readonly (typeof NAMES)[number][] = NAMES): Posture =>
  each((name) => (only.includes(name) ? (a[name] as readonly number[]).map((v, i) => lerp(v, b[name][i]!, k)) : a[name]));

const SIDES = [["L", 1], ["R", -1]] as const;
const UP = new Vector3(0, 1, 0);
const v = (p: readonly number[]): Vector3 => new Vector3(p[0], p[1], p[2]);
const FOLDED = 0.34;
const LEG = { L: 0.893, R: 0.905 } as const;
const [UPPER, HAND] = (["L", "R"] as const).reduce(([a, b], side) => {
  const { shoulder, elbow, tip } = ARMS[side];
  return [{ ...a, [side]: v(elbow).sub(v(shoulder)) }, { ...b, [side]: v(tip).distanceTo(v(elbow)) }];
}, [{}, {}] as [Record<string, Vector3>, Record<string, number>]) as [Record<"L" | "R", Vector3>, Record<"L" | "R", number>];

/** The turn that brings one pair of directions, along and flat, to another. */
function carried(along: Vector3, flat: Vector3, toAlong: Vector3, toFlat: Vector3): Quaternion {
  const frame = (a: Vector3, f: Vector3): Quaternion => {
    const x = a.clone().normalize();
    const z = f.clone().addScaledVector(x, -f.dot(x));
    if (z.lengthSq() < 1e-6) z.set(1, 0, 0).addScaledVector(x, -x.x);
    z.normalize();
    return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, z.clone().cross(x), z));
  };
  return frame(toAlong, toFlat).multiply(frame(along, flat).invert());
}
/** Where the elbow is when a point has to be reached: on the side of `pole`. */
function elbowOf(from: Vector3, to: Vector3, side: "L" | "R", pole: Vector3): Vector3 {
  const [p, q] = [UPPER[side].length(), HAND[side]];
  const way = to.clone().sub(from);
  const far = Math.min(Math.max(way.length(), Math.abs(p - q) + 1e-3), (p + q) * 0.999);
  way.normalize();
  const out = pole.clone().sub(from);
  out.addScaledVector(way, -out.dot(way)).normalize();
  const along = (p * p - q * q + far * far) / (2 * far);
  return from.clone().addScaledVector(way, along).addScaledVector(out, Math.sqrt(Math.max(0, p * p - along * along)));
}
/** Where a loop of the key is when it stands at an angle, as his chest is modelled. */
const loopAt = (angle: number, out: number): Vec3 => {
  const r = Math.hypot(LOOP[0], LOOP[1]);
  return [KEY[0] + Math.cos(angle) * r + 0.6 * out, KEY[1] + Math.sin(angle) * r, KEY[2] + LOOP[2] + 0.8 * out];
};

/** What moves by itself: his wheels, as turns; and what his chest does besides. */
export interface Works {
  gears: number;
}
/** Puts every bone where the posture has it. */
export function take(rig: Rig, p: Posture, { gears }: Works): void {
  const [high, spin, tipX, tipZ] = p.root;
  const root = rig.at("root");
  rig.move("root", 0, high, 0);
  rig.turns[root]!.setFromAxisAngle(new Vector3(1, 0, 0), tipX).premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), tipZ)).multiply(new Quaternion().setFromAxisAngle(UP, spin));
  const place = rig.world("root");
  const back = place.clone().invert();
  /** Of a bone, in the ways of the place he stands on; and back from there into the picture. */
  const here = (bone: string, at: Vec3): Vector3 => v(rig.point(bone, at)).applyMatrix4(back);
  const there = (at: readonly number[]): Vec3 => {
    const q = v(at).applyMatrix4(place);
    return [q.x, q.y, q.z];
  };

  const ankles = SIDES.map(([side, way]) => {
    const [aside, forth, up, roll, yaw] = side === "L" ? p.footL : p.footR;
    const { ankle } = LEGS[side];
    const [ax, az] = [Math.sin(yaw), Math.cos(yaw)];
    // He rolls over the toe or the heel, whichever is down, and that end stays where it is.
    const pivot = roll > 0 ? TOE : HEEL;
    const along = pivot - pivot * Math.cos(roll) + ankle[1] * Math.sin(roll);
    const at: [number, number, number] = [aside + ax * along, up + ankle[1] * Math.cos(roll) + pivot * Math.sin(roll), forth + az * along];
    const turn = new Quaternion().setFromAxisAngle(new Vector3(az, 0, -ax), roll).multiply(new Quaternion().setFromAxisAngle(UP, yaw - way * TURNED));
    return { side, way, at, turn, ax, az };
  });
  const [x, y, z] = p.hips;
  rig.turn("hips", ...p.lean).move("hips", x, y, z);
  // Hips too high for the feet would pull them off the ground, so they come down instead.
  let low = y;
  for (let again = 0; again < 4; again++) {
    for (const { side, at } of ankles) {
      const hip = here("hips", LEGS[side].hip);
      const flat = Math.hypot(hip.x - at[0], hip.z - at[2]);
      low -= Math.max(0, hip.y - at[1] - Math.sqrt(Math.max(0.04, LEG[side] ** 2 - flat * flat)));
      rig.move("hips", x, low, z);
    }
  }
  rig.turn("chest", ...p.chest).turn("head", ...p.head).move("head", 0, p.neck[0], 0);
  rig.size("coil", 1, Math.max(0.1, (p.neck[0] + 0.03) / 0.2), 1);
  rig.turn("key", 0, 0, p.key[0]);
  for (const [i, way] of [1, -1, -1].entries()) rig.turn(`gear${i}`, 0, 0, gears * way);

  for (const { side, way, at, turn, ax, az } of ankles) {
    const hip = here("hips", LEGS[side].hip);
    const near = Math.hypot(at[0] - hip.x, at[1] - hip.y, at[2] - hip.z);
    if (near < FOLDED) [at[0], at[1], at[2]] = [hip.x + ((at[0] - hip.x) * FOLDED) / near, hip.y + ((at[1] - hip.y) * FOLDED) / near, hip.z + ((at[2] - hip.z) * FOLDED) / near];
    // A knee goes the way the toes do.
    const pole = there([(hip.x + at[0]) / 2 + ax * 3 + way * 0.25, (hip.y + at[1]) / 2, (hip.z + at[2]) / 2 + az * 3]);
    const { ankle } = LEGS[side];
    rig.reach(`thigh${side}`, `shin${side}`, ankle, there(at), pole);
    const now = here(`shin${side}`, ankle);
    rig.move(`foot${side}`, now.x - ankle[0], now.y - ankle[1], now.z - ankle[2]).turns[rig.at(`foot${side}`)]!.copy(turn);
  }

  const chest = new Quaternion().setFromRotationMatrix(back.clone().multiply(rig.world("chest")));
  const from = chest.clone().invert();
  for (const [side, way] of SIDES) {
    const left = side === "L";
    const { shoulder, along, flat } = ARMS[side];
    const [up, aim] = [v(left ? p.armL : p.armR).normalize(), v(left ? p.aimL : p.aimR).normalize()];
    const looks = v(left ? p.flatL : p.flatR).normalize();
    const firm = left ? p.grab[0] : p.tipR[3];
    if (firm > 0) {
      const at = here("chest", shoulder);
      const goal = left ? here("chest", loopAt(p.grab[1], p.grab[2])) : v(p.tipR);
      const pole = left ? here("chest", [1.6, 1.62, 0.1]) : at.clone().add(new Vector3(-0.7, 0.35, -0.5).lerp(new Vector3(-0.1, 0.8, 0.8), smooth(-0.4, 1.2, goal.x)));
      const elbow = elbowOf(at, goal, side, pole);
      up.lerp(elbow.clone().sub(at).normalize(), firm).normalize();
      aim.lerp(goal.sub(elbow).normalize(), firm).normalize();
    }
    const upper = new Quaternion().setFromUnitVectors(UPPER[side].clone().normalize(), up);
    rig.turns[rig.at(`arm${side}`)]!.copy(from).multiply(upper);
    rig.turns[rig.at(`hand${side}`)]!.copy(upper.clone().invert()).multiply(carried(v(along), v(flat), aim, looks));
    // The plate over a shoulder goes with the arm, but not as far.
    const hangs = new Vector3(way * 0.39, -0.92, 0).normalize();
    const inside = up.clone().applyQuaternion(from);
    if (inside.dot(hangs) < -0.95) inside.addScaledVector(new Vector3(way, 0, 0), 0.4).normalize();
    rig.turns[rig.at(`pad${side}`)]!.identity().slerp(new Quaternion().setFromUnitVectors(hangs, inside), 0.42);
  }
}
