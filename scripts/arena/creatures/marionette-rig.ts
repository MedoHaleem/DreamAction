import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { ANKLE, CROSS, ELBOW, HAND, HEAD_STRING, HEEL, HIP, KNEE, onSide, SHOULDER, SKIRT, STRING, STRINGS, TOE, WRIST } from "./marionette-shape";
import { lerp, type Rig, smooth } from "./rig";

/**
 * From a posture to the Marionette's bones: a body that hangs, limbs that are led by their ends, cloth that hangs
 * straight down whatever the hips do, and strings that stay tied at both ends.
 */

export type Three = readonly [number, number, number];
type Pair = readonly [left: number, right: number];
export type Foot = readonly [aside: number, ahead: number, up: number, roll: number, out: number];
/** Metres and radians, places over the ground. Sides are its own: L is +x. Turns are x (forward), y (to its left), z. */
export interface Posture {
  /** All of it, the cross too, up into the air; and turned about the upright. */
  lift: readonly [number];
  spin: readonly [number];
  /** How far the hips are from where they are modelled, and their turn. */
  hips: Three;
  lean: Three;
  chest: Three;
  head: Three;
  jaw: readonly [number];
  /** Worn out: how far its head has rolled to its right about the middle of itself, and how crooked the jaw hangs. */
  askew: readonly [head: number, jaw: number];
  /** Metres that a shoulder has come down out of its socket. */
  drop: Pair;
  /** How far its head has come off, 0 to 1; where its neck lies then, and how it has rolled. */
  off: readonly [number];
  fell: Three;
  rolled: Three;
  /** A foot from its modelled place; how far its heel is up, or its toe when below 0; and how far it is turned out. */
  footL: Foot;
  footR: Foot;
  /** Where a knee points: ahead at 0, out to its side at 1.57, and the wrong way, behind it, at 3.14. */
  knees: Pair;
  /** Where a wrist is and where its elbow points. Out of reach, the arm comes apart on its cord. */
  handL: Three;
  handR: Three;
  elbowL: Three;
  elbowR: Three;
  /** Which way the fingers and the palm face, as far as `aim` says; the rest of a hand hangs. */
  pointL: Three;
  pointR: Three;
  palmL: Three;
  palmR: Three;
  aim: Pair;
  /** Fingers: closed at 1.5, spread at 1, and how much they play. `claw` bends their ends alone. */
  curl: Pair;
  claw: Pair;
  fan: Pair;
  play: Pair;
  big: Pair;
  /** How much of a gap in the arm is at the elbow; the rest is at the wrist. */
  split: Pair;
  /** The cross from its place, and its turn. */
  cross: Three;
  tip: Three;
  /** The skirt: lifted all round, and blown ahead and to its left. */
  skirt: Three;
  scarf: readonly [front: number, back: number];
  /** Metres that strings hang through: wrists, elbows, knees. */
  slack: readonly [number, number, number, number, number, number];
}

/** How far the body has just gone from under what hangs on it, in radians of swing: at once, and a little later further out. */
export interface Wake { ahead: number; left: number; rise: number; twist: number; late: { ahead: number; left: number; twist: number } }
export const STILL: Wake = { ahead: 0, left: 0, rise: 0, twist: 0, late: { ahead: 0, left: 0, twist: 0 } };

export const SIDES = [["L", 1], ["R", -1]] as const;
export type StringName = "Head" | `${(typeof STRINGS)[number]["name"]}${"L" | "R"}`;
/** How far a string has snapped and shot up to the cross, 0 to 1. */
export type Cut = (name: StringName) => number;
/** How long a torn string is that dangles from the cross; those that shoot up in the end are short. */
export const TORN: Partial<Record<StringName, number>> = { ShoulderR: 2.1, ElbowR: 1.5, KneeR: 2.5, ElbowL: 1.9 };
/** About here the head rolls when it is worn, near the crack, so that the place to shoot at stays where the rules know it. */
const NOD: Vec3 = [-0.03, 3.76, 0.2];

const UP = new Vector3(0, 1, 0);
const DOWN = new Vector3(0, -1, 0);
const vector = (p: readonly number[]): Vector3 => new Vector3(p[0], p[1], p[2]);
const three = (v: Vector3): Vec3 => [v.x, v.y, v.z];
const turnOf = (rig: Rig, bone: string): Quaternion => new Quaternion().setFromRotationMatrix(rig.world(bone));
const UPPER = vector(ELBOW).distanceTo(vector(SHOULDER));
const LOWER = vector(WRIST).distanceTo(vector(ELBOW));

/** Turns a bone so that it stands in the creature's own directions, turned by `to`, whatever carries it. */
function face(rig: Rig, bone: string, parent: string, to: Quaternion): void {
  rig.turns[rig.at(bone)]!.copy(turnOf(rig, parent).invert().multiply(to));
}
/** The turn that takes one pair of directions, along and across, to another. */
function between(from: readonly [Vector3, Vector3], to: readonly [Vector3, Vector3]): Quaternion {
  const frame = ([a, b]: readonly [Vector3, Vector3]): Matrix4 => {
    const x = a.clone().normalize();
    const z = x.clone().cross(b).normalize();
    return new Matrix4().makeBasis(x, z.clone().cross(x), z);
  };
  return new Quaternion().setFromRotationMatrix(frame(to).multiply(frame(from).transpose()));
}

export function take(rig: Rig, p: Posture, time: number, cut: Cut = () => 0, wake: Wake = STILL): void {
  const lift = p.lift[0];
  const spin = new Quaternion().setFromAxisAngle(UP, p.spin[0]);
  /** A place over the ground, turned and lifted with the whole of it. */
  const place = (at: Three): Vector3 => vector(at).applyQuaternion(spin).setY(at[1] + lift);
  const way = (d: Three): Vector3 => vector(d).applyQuaternion(spin);
  const euler = (t: Three): Quaternion => new Quaternion().setFromEuler(new Euler(t[0], t[1], t[2], "ZYX"));

  rig.turns[rig.at("hips")]!.copy(spin).multiply(euler(p.lean));
  rig.moves[rig.at("hips")]!.copy(place(p.hips));
  // The head is a weight on a peg: it stays behind when the body is pulled away.
  rig.turn("chest", ...p.chest).turn("head", p.head[0] + 0.4 * wake.ahead, p.head[1] - 0.3 * wake.twist, p.head[2] - 0.4 * wake.left).turn("jaw", p.jaw[0], 0, p.askew[1]);
  if (p.askew[0] !== 0) {
    const i = rig.at("head");
    const [turn, at] = [rig.turns[i]!, vector(NOD).sub(vector(rig.bones[i]!.at))];
    const more = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), p.askew[0]);
    rig.moves[i]!.copy(at).sub(at.clone().applyQuaternion(more)).applyQuaternion(turn);
    turn.multiply(more);
  }
  if (p.off[0] > 0) {
    const [i, chest] = [rig.at("head"), turnOf(rig, "chest").invert()];
    const carried = vector(rig.point("head", rig.bones[i]!.at));
    rig.moves[i]!.copy(place(p.fell)).sub(carried).multiplyScalar(p.off[0]).applyQuaternion(chest);
    rig.turns[i]!.slerp(chest.multiply(spin).multiply(euler(p.rolled)), p.off[0]);
  }

  for (const [side, w] of SIDES) leg(rig, side, w, side === "L" ? p.footL : p.footR, p.knees[w > 0 ? 0 : 1], spin, lift);
  SIDES.forEach(([side, w], i) => {
    const [hand, elbow, point, palm] = side === "L" ? [p.handL, p.elbowL, p.pointL, p.palmL] : [p.handR, p.elbowR, p.pointR, p.palmR];
    arm(rig, side, place(hand), place(elbow), p.split[i]!, p.drop[i]!);
    const carried = turnOf(rig, `fore${side}`);
    const rest = vector(onSide(HAND.y, w)).negate();
    const now = rest.clone().applyQuaternion(carried);
    // A hand that nobody leads hangs from its wrist.
    const hang = new Quaternion().setFromUnitVectors(now, now.clone().lerp(DOWN, 0.55).normalize()).multiply(carried);
    const led = between([rest, vector(onSide(HAND.x, w)).negate()], [way(point), way(palm)]);
    face(rig, `hand${side}`, `fore${side}`, hang.slerp(led, p.aim[i]!));
    rig.size(`hand${side}`, p.big[i]!);
    const [bend, open] = [vector(onSide(HAND.z, w)), vector(onSide(HAND.x, w))];
    for (let k = 0; k < 5; k++) {
      const played = p.play[i]! * Math.sin(time * 13 + (k >> 1) * 2.3 + i * 2.4);
      const end = k === 1 || k === 3;
      const curl = end ? Math.min(1.75, p.claw[i]! + 0.95 * p.curl[i]! + played) : p.curl[i]! * (k === 4 ? 0.55 : 0.95) - 0.25 * p.claw[i]! + played;
      const fan = p.fan[i]! * [0.2, 0, -0.24, 0, 0.5][k]!;
      rig.turns[rig.at(`finger${k}${side}`)]!.setFromAxisAngle(open, -fan * w).multiply(new Quaternion().setFromAxisAngle(bend, -curl * w));
    }
    cord(rig, `stringCordElbow${side}`, onSide(ELBOW, w), rig.point(`arm${side}`, onSide(ELBOW, w)), rig.point(`fore${side}`, onSide(ELBOW, w)));
    cord(rig, `stringCordWrist${side}`, onSide(WRIST, w), rig.point(`fore${side}`, onSide(WRIST, w)), rig.point(`hand${side}`, onSide(WRIST, w)));
  });

  cloth(rig, p, time, spin, wake);
  rig.turn("scarfFront", Math.min(0.12, p.scarf[0] - 0.8 * wake.late.ahead - 0.5 * wake.rise + 0.05 * Math.sin(time * 1.9)), 0, 0.5 * wake.late.left);
  rig.turn("scarfBack", Math.max(-0.12, p.scarf[1] - 0.8 * wake.late.ahead + 0.5 * wake.rise + 0.04 * Math.sin(time * 1.6 + 1)), 0, 0.5 * wake.late.left);
  rig.turns[rig.at("cross")]!.copy(spin).multiply(euler(p.tip));
  rig.moves[rig.at("cross")]!.copy(place([CROSS[0] + p.cross[0], CROSS[1] + p.cross[1], CROSS[2] + p.cross[2]])).sub(vector(CROSS));
  strings(rig, p, time, cut);
}

/** Closer to the hip than this, reach() would turn the shin over. */
const FOLDED = 0.36;
/** Where an ankle is, for a foot that rolls over whichever end is down. */
export function ankleOf(w: number, [aside, ahead, up, roll, out]: Foot): Vec3 {
  const pivot = roll > 0 ? TOE : HEEL;
  const [y, z] = [ANKLE[1], ANKLE[2] - pivot];
  const far = pivot + y * Math.sin(roll) + z * Math.cos(roll);
  return [w * (ANKLE[0] + aside + Math.sin(out) * far), up + y * Math.cos(roll) - z * Math.sin(roll), ahead + Math.cos(out) * far];
}
function leg(rig: Rig, side: string, w: number, foot: Foot, turn: number, spin: Quaternion, lift: number): void {
  const at = vector(ankleOf(w, foot)).applyQuaternion(spin);
  at.y += lift;
  const hip = vector(rig.point("hips", onSide(HIP, w)));
  const near = at.distanceTo(hip);
  if (near < FOLDED) at.sub(hip).multiplyScalar(FOLDED / near).add(hip);
  const turned = new Quaternion().setFromAxisAngle(UP, w * foot[4]);
  const knee = new Vector3(w * (0.25 * Math.cos(turn) + 3 * Math.sin(turn)), 0, 3 * Math.cos(turn)).applyQuaternion(turned).applyQuaternion(spin).add(hip.clone().lerp(at, 0.5));
  rig.reach(`thigh${side}`, `shin${side}`, onSide(ANKLE, w), three(at), three(knee));
  face(rig, `foot${side}`, `shin${side}`, spin.clone().multiply(turned).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), foot[3])));
}

/** Leads a wrist to its place. What the arm is too short for opens between its pieces. */
function arm(rig: Rig, side: "L" | "R", to: Vector3, pole: Vector3, split: number, drop: number): void {
  const w = side === "L" ? 1 : -1;
  // It hangs from what is left of its joint, straight down and a little out of it.
  rig.moves[rig.at(`arm${side}`)]!.set(w * 0.25 * drop, -drop, 0).applyQuaternion(turnOf(rig, "chest").invert());
  const from = vector(rig.point(`arm${side}`, onSide(SHOULDER, w)));
  const far = to.distanceTo(from);
  const gap = Math.max(0, far - (UPPER + LOWER) * 0.996);
  const upper = vector(onSide(ELBOW, w)).sub(vector(onSide(SHOULDER, w))).normalize();
  rig.moves[rig.at(`fore${side}`)]!.copy(upper).multiplyScalar(gap * split);
  const end = to.clone().sub(from).multiplyScalar((far - gap * (1 - split)) / far).add(from);
  rig.reach(`arm${side}`, `fore${side}`, onSide(WRIST, w), three(end), three(pole));
  // The rest of the gap is at the wrist. An arm is never quite straight, so the hand is set where it belongs: over
  // eleven metres the way of the forearm would miss by one.
  if (gap > 0) rig.moves[rig.at(`hand${side}`)]!.copy(to).sub(vector(rig.point(`fore${side}`, onSide(WRIST, w)))).applyQuaternion(turnOf(rig, `fore${side}`).invert());
}

/** Stretches a bone whose mesh hangs `long` metres straight down from its joint, from one place to another. */
function stretch(rig: Rig, bone: string, at: Vec3, long: number, from: Vector3, to: Vector3, aside?: Vector3, thick = 5): void {
  const d = to.clone().sub(from);
  const far = Math.max(1e-3, d.length());
  const i = rig.at(bone);
  rig.turns[i]!.setFromUnitVectors(DOWN, d.divideScalar(far));
  rig.moves[i]!.copy(from).sub(vector(at));
  if (aside) rig.moves[i]!.add(aside);
  // Drawn out long it gets thin, for it passes close to the camera.
  const thin = Math.min(1, thick / far);
  rig.sizes[i]!.set(thin, far / long, thin);
}
const cord = (rig: Rig, bone: string, at: Vec3, from: Vec3, to: Vec3): void => stretch(rig, bone, at, 1, vector(from), vector(to), undefined, 2);

/** Where each string is tied now: on the cross, and on the joint it holds. */
export function endsOf(rig: Rig, name: StringName): [Vec3, Vec3] {
  if (name === "Head") return [rig.point("cross", [CROSS[0] + HEAD_STRING.from[0], CROSS[1] + HEAD_STRING.from[1], CROSS[2] + HEAD_STRING.from[2]]), rig.point("head", HEAD_STRING.to)];
  const side = name.endsWith("L") ? "L" : "R";
  const own = STRINGS.find((one) => one.name === name.slice(0, -1))!;
  const w = side === "L" ? 1 : -1;
  const [x, y, z] = own.from;
  return [rig.point("cross", [w * x, CROSS[1] + y, CROSS[2] + z]), rig.point(own.bone === "chest" ? "chest" : own.bone + side, onSide(own.to as Vec3, w))];
}
function strings(rig: Rig, p: Posture, time: number, cut: Cut): void {
  const one = (name: StringName, at: Vec3, slack: number, sag: string | null, seed: number): void => {
    const [top, joint] = endsOf(rig, name).map(vector) as [Vector3, Vector3];
    const gone = cut(name);
    // A snapped string whips up to the cross and dangles there.
    const long = TORN[name] ?? 0.9;
    const loose = long > 1 ? new Vector3(0.32 * Math.sin(time * 2.3 + seed), -long, 0.26 * Math.cos(time * 1.9 + seed)) : new Vector3(0.25 * Math.sin(time * 9 + seed), -0.9, 0.2 * Math.cos(time * 7 + seed));
    const end = gone > 0 ? joint.clone().lerp(top.clone().add(loose), smooth(0, 1, gone)) : joint;
    stretch(rig, `string${name}`, at, STRING, top, end);
    if (!sag) return;
    const much = lerp(slack, 0.3, gone) + Math.sin(Math.PI * Math.min(1, gone)) * 0.8;
    const blown = new Vector3(Math.sin(time * 1.7 + seed) * 0.35 + (name.endsWith("L") ? 0.75 : -0.75), -0.35, 0.45 * Math.cos(time * 1.3 + seed)).multiplyScalar(much);
    stretch(rig, sag, at, STRING, top, end, blown);
  };
  one("Head", rig.bones[rig.at("stringHead")]!.at, 0, null, 0);
  SIDES.forEach(([side], i) => STRINGS.forEach(({ name, slack }, n) => {
    const at = rig.bones[rig.at(`string${name}${side}`)]!.at;
    one(`${name}${side}`, at, slack ? p.slack[n * 2 + i]! : 0, slack ? `stringSag${name}${side}` : null, n * 2 + i);
  }));
}

/**
 * Every strip hangs from the hips by its own weight, pushed outwards by the legs, by the air and by the floor, which
 * it lies down on when the hips come too low.
 */
function cloth(rig: Rig, p: Posture, time: number, spin: Quaternion, wake: Wake): void {
  const hips = turnOf(rig, "hips");
  const kneeling = smooth(-0.75, -1.1, p.hips[1]);
  const own = vector([p.skirt[2], 0, p.skirt[1]]).applyQuaternion(spin);
  const wind = own.clone().add(vector([wake.left, 0, wake.ahead]));
  const later = own.clone().add(vector([wake.late.left, 0, wake.late.ahead]));
  for (const [side, w] of SIDES) {
    const thigh = vector(rig.point(`thigh${side}`, onSide(KNEE, w))).sub(vector(rig.point("hips", onSide(HIP, w)))).normalize();
    (["F", "S", "B"] as const).forEach((name, n) => {
      const { top, low, hem } = SKIRT[name];
      const hinge = rig.point("hips", onSide(top, w));
      const rest = vector(onSide([top[0], 0, top[2] - 0.08], w)).normalize();
      const out = rest.clone().applyQuaternion(hips).setY(0);
      if (out.lengthSq() < 1e-4) out.copy(rest);
      out.normalize();
      const yaw = Math.atan2(out.x, out.z) - Math.atan2(rest.x, rest.z);
      const tilt = new Vector3(-out.z, 0, out.x);
      const beside = new Vector3(out.z, 0, -out.x);
      const hang = (turn: number, aside: number): Quaternion => new Quaternion().setFromAxisAngle(out, Math.max(-0.75, Math.min(0.75, aside))).multiply(new Quaternion().setFromAxisAngle(tilt, turn)).multiply(new Quaternion().setFromAxisAngle(UP, yaw));
      const air = 0.03 * Math.sin(time * 1.5 + n * 1.3 + w) + wake.rise + p.skirt[0] * (1 + 0.06 * Math.sin(time * 15 + n * 2.1 + w));
      // Only what goes its own way pushes a strip: a knee that is lifted forward leaves the side alone.
      const pushed = Math.asin(Math.max(-1, Math.min(1, thigh.dot(out)))) - [0.02, 0.2, 0.2][n]!;
      const floor = lerp(0.06, [0.06, 0.13, 0.26][n]!, kneeling);
      /** How far a strip must stand out so that its end stays above the floor; `own` is its slope as modelled. */
      const above = (from: number, long: number, own: number): number => Math.acos(Math.max(-0.2, Math.min(1, (from - floor) / long))) - own;
      const slope = (a: Vec3, b: Vec3): [number, number] => {
        const run = (b[0] - a[0]) * rest.x * w + (b[2] - a[2]) * rest.z;
        return [Math.hypot(run, b[1] - a[1]), Math.atan2(run, a[1] - b[1])];
      };
      const first = slope(top, low);
      const free = air + wind.dot(out);
      const one = Math.min(1.6, Math.max(free, pushed, -0.3, Math.min(1.45, above(hinge[1], first[0], first[1]))));
      const upper = hang(one, wind.dot(beside) - wake.twist);
      rig.turns[rig.at(`skirt${name}${side}`)]!.copy(hips.clone().invert().multiply(upper));
      const second = slope(low, hem);
      const knee = hinge[1] - first[0] * Math.cos(one + first[1]);
      // The lower half falls straight again where a knee holds the upper one out.
      const two = Math.min(1.9, Math.max(lerp(one, air + later.dot(out), 0.85), above(knee, second[0], second[1])));
      rig.turns[rig.at(`skirt${name}${name}${side}`)]!.copy(upper.clone().invert().multiply(hang(two, 1.2 * (later.dot(beside) - wake.late.twist))));
    });
  }
}
