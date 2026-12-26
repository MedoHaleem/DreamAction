import { Matrix4, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Rig, smooth, through } from "../../arena/creatures/rig";
import { BLADE, COALS, GRIP, HEAT, HEEL, J, OPEN, TOE } from "./stoker-body";

/**
 * From a posture to the bones. The shovel leads the right arm: a posture says where it is gripped and where its edge is,
 * and the arm follows; the left hand may take hold of it too. Pistons, shoulder plates and the coals follow by themselves.
 */

export type Three = readonly [number, number, number];
/** Metres and radians, sides its own: L is +x. Turns are x (forward), y (to its left), z (left side up). */
export interface Posture {
  /** How far the hips are from where they are modelled, and the turns from the hips up. */
  hips: Three;
  lean: Three;
  belly: Three;
  chest: Three;
  head: Three;
  /** A foot from its modelled place: aside, ahead, up; and how far its heel is up, or its toe when below 0. */
  footL: readonly [aside: number, ahead: number, up: number, roll: number];
  footR: readonly [aside: number, ahead: number, up: number, roll: number];
  /** The shovel: where the right fist holds it, where its edge is, which way it is hollow, and metres from the fist to the edge. */
  grip: Three;
  tip: Three;
  pan: Three;
  hold: readonly [number];
  /** How much the left fist holds it too, and how far from the edge. */
  both: readonly [share: number, from: number];
  handL: Three;
  fistL: Three;
  elbowL: Three;
  elbowR: Three;
  /** Whether hands and shovel stay with the ground (1) or go with the chest (0): their places are told as the creature is modelled. */
  ground: readonly [left: number, right: number];
  /** How the coal box rocks: forward, and to the side. */
  box: readonly [number, number];
  /** How far the head is drawn into the collar, and how swollen the boiler is. */
  neck: readonly [number];
  swell: readonly [number];
}
const NAMES = ["hips", "lean", "belly", "chest", "head", "footL", "footR", "grip", "tip", "pan", "hold", "both", "handL", "fistL", "elbowL", "elbowR", "ground", "box", "neck", "swell"] as const;
/** What comes later than the hips: weight goes up through the body. */
const LATE: Partial<Record<(typeof NAMES)[number], number>> = { chest: 0.03, head: 0.06, box: 0.1, fistL: 0.05 };
export const posture = (from: Posture, change: Partial<Posture>): Posture => ({ ...from, ...change });
export type Keys = readonly (readonly [second: number, posture: Posture])[];
export function between(keys: Keys, t: number): Posture {
  const p = Object.fromEntries(NAMES.map((name) => [name, keys[0]![1][name].map((_, i) => through(keys.map(([s, q]) => [s, q[name][i]!] as const), t - (LATE[name] ?? 0)))])) as unknown as Posture;
  // The shovel turns around the fist; from place to place its edge would go right through it.
  const next = keys.findIndex(([s]) => s > t);
  if (next < 1) return p;
  const [[s0, a], [s1, b]] = [keys[next - 1]!, keys[next]!];
  const [from, to] = [V(a.tip).sub(V(a.grip)), V(b.tip).sub(V(b.grip))];
  const k = smooth(s0, s1, t);
  const long = lerp(from.length(), to.length(), k);
  const turned = from.normalize().applyQuaternion(new Quaternion().slerp(new Quaternion().setFromUnitVectors(from, to.normalize()), k)).multiplyScalar(long).add(V(p.grip));
  return { ...p, tip: turned.toArray() };
}

/** A posture on its way to another one, `k` from 0 to 1. */
export const mixed = (a: Posture, b: Posture, k: number): Posture => (k <= 0 ? a : k >= 1 ? b : between([[0, a], [1, b]], k + 0.1 * k));

/** What an act says besides its posture. */
export interface Extra {
  /** The turn of the trunk, which the rules know too. */
  twist: number;
  door: number;
  /** How far both steam flaps are open. */
  valve: number;
  /** How high the flames stand, and how far they lean out of the door. */
  fire: number;
  /** For each coal: how far it is on its way from the box to the blade, and its size. */
  coals?: readonly (readonly [way: number, size: number])[];
  /** How high each of them jumps off the others. */
  hop?: readonly number[];
  /** How much the left hand holds the rim of the door. */
  onDoor?: number;
  /** It comes up from below, so its legs do not decide how high it stands. */
  buried?: boolean;
  /** The shovel stands in the ground by itself, between these two places: its right fist has let go of it, and the left one can take hold. */
  planted?: { grip: Three; tip: Three; share: number };
  /** Its head turns with the trunk, and does not stay ahead. */
  looks?: boolean;
  /** The blade may go into the ground. */
  digs?: boolean;
  /** How far it has broken down: one for each mark on its bar. */
  worn?: number;
  /** Seconds since its door and its shoulder plates were blown off, in its death. */
  torn?: number;
  /** How far the chimney has come over, besides what it does with age. */
  nods?: number;
  time: number;
}

const V = (p: Vec3): Vector3 => new Vector3(...p);
const spinOf = (rig: Rig, bone: string): Quaternion => new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(rig.world(bone)));
/** A turn that takes y to `up` and z as near to `forth` as can be. */
function standing(up: Vector3, forth: Vector3, spare: Vector3): Quaternion {
  const y = up.clone().normalize();
  const z = forth.clone().addScaledVector(y, -forth.dot(y));
  // Seen end on, a direction says nothing: then the other one helps out.
  const help = spare.clone().addScaledVector(y, -spare.dot(y)).normalize();
  z.addScaledVector(help, Math.max(0, 0.35 - z.length())).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(y.clone().cross(z), y, z));
}
/** Turns a bone so that it points at a place, whatever carries it. */
function aim(rig: Rig, bone: string, parent: string, from: Vec3, to: Vec3, place: Vec3): void {
  const back = rig.world(parent).invert();
  const now = V(place).applyMatrix4(back).sub(V(rig.point(bone, from)).applyMatrix4(back)).normalize();
  rig.turns[rig.at(bone)]!.setFromUnitVectors(V(to).sub(V(from)).normalize(), now);
}

const SIDES = [["L", 1], ["R", -1]] as const;
/** What of the blade comes down first, from the middle of its edge: aside, up, and towards its hollow. */
const CORNERS: readonly Vec3[] = [[-0.38, 0.05, 0.075], [0.38, 0.05, 0.075], [-0.21, 0, 0.05], [0.21, 0, 0.05], [-0.36, 0.62, 0.14], [0.36, 0.62, 0.14], [-0.3, 0.05, -0.02], [0.3, 0.05, -0.02], [0, 0.62, -0.06]];
/** The left fist on its knuckles. */
const KNUCKLES = 0.5;
const LEG = 0.94;
const FOLDED = 0.36;
/** What the last blow of its fire tears off: where each comes to lie, about which axis it turns over once on its way, and how high it goes. */
const TORN: readonly { bone: string; parent: string; lands: Three; turns: Quaternion; spins: Three; seconds: number; high: number }[] = [
  { bone: "door", parent: "belly", lands: [1.15, 0.07, 3.35], turns: new Quaternion().setFromUnitVectors(new Vector3(Math.sin(OPEN), 0, Math.cos(OPEN)), new Vector3(0, 1, 0)), spins: [1, 1, 0], seconds: 0.62, high: 0.9 },
  { bone: "plateL", parent: "chest", lands: [2.35, 0.36, -0.2], turns: new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -0.12), spins: [0, 0, -1], seconds: 0.7, high: 0.55 },
  { bone: "plateR", parent: "chest", lands: [-2.2, 0.36, -0.7], turns: new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.12), spins: [0, 0, 1], seconds: 0.56, high: 0.25 },
];
/** Where on the door's rim the left hand takes hold. */
const RIM: Vec3 = [J.door[0] - Math.cos(OPEN) * 0.76, 1.42, J.door[2] + Math.sin(OPEN) * 0.76];
/** Across the door as it is modelled: about this its free end goes down. */
const LEAF = new Vector3(-Math.cos(OPEN), 0, Math.sin(OPEN)).cross(new Vector3(0, -1, 0));
const sags = new Quaternion();
/** The coals' places on the blade. */
const HEAPED: readonly Vec3[] = [[-0.16, 0.24, 0.13], [0.15, 0.26, 0.13], [0, 0.47, 0.12], [-0.15, 0.62, 0.13], [0.16, 0.6, 0.14]].map(([x, y, z]): Vec3 => [J.handR[0] + x!, y!, J.handR[2] + z!]);

export function take(rig: Rig, p: Posture, { twist, door, valve, fire, coals, hop, onDoor = 0, buried = false, planted, looks = false, digs = false, worn = 0, torn = 0, nods = 0, time }: Extra): void {
  const ankles = SIDES.map(([side, way]) => {
    const [aside, ahead, up, roll] = side === "L" ? p.footL : p.footR;
    // It rolls over the toe or the heel, whichever is down, and that end stays where it is.
    const ankle = J.footL;
    const pivot = roll > 0 ? TOE : HEEL;
    const [y, z] = [ankle[1], ankle[2] - pivot];
    const at: [number, number, number] = [way * (ankle[0] + aside), up + y * Math.cos(roll) - z * Math.sin(roll), ahead + pivot + y * Math.sin(roll) + z * Math.cos(roll)];
    return { side, way, at, roll };
  });
  const [x, y, z] = p.hips;
  rig.turn("hips", p.lean[0], p.lean[1] + twist * 0.3, p.lean[2]).move("hips", x, y, z);
  if (!buried) {
    let low = y;
    for (let round = 0; round < 4; round++) for (const { side, at } of ankles) {
      const hip = rig.point("hips", J[`thigh${side}`]);
      const flat = Math.hypot(hip[0] - at[0], hip[2] - at[2]);
      low -= Math.max(0, hip[1] - at[1] - Math.sqrt(Math.max(0.05, LEG * LEG - flat * flat)));
      rig.move("hips", x, low, z);
    }
  }
  const [wide] = p.swell;
  rig.turn("belly", p.belly[0], p.belly[1] + twist * 0.7, p.belly[2]).size("belly", wide, 1 + (wide - 1) * 0.3, wide);
  // What stands on the boiler does not swell with it.
  rig.turn("chest", ...p.chest).size("chest", 1 / wide, 1 / (1 + (wide - 1) * 0.3), 1 / wide);
  // It keeps its eyes on him as well as an iron neck can.
  const gaze = looks ? p.chest[1] * 0.6 : Math.max(-0.75, Math.min(0.75, (twist + p.chest[1]) * 0.6));
  rig.turn("head", p.head[0], p.head[1] - gaze, p.head[2]).move("head", 0, -p.neck[0], 0);
  rig.turn("box", p.box[0], 0, p.box[1]);
  rig.turn("door", 0, door - OPEN);
  // Wide open it hangs from the upper bolt of its hinge, and the steam cock beside it can be seen.
  rig.turns[rig.at("door")]!.multiply(sags.setFromAxisAngle(LEAF, 0.95 * smooth(1.7, 2.4, door)));
  // Its slits show the fire behind it, and there is none before it is lit or behind a door that stands open.
  rig.size("gleam", Math.max(0.02, (1 - smooth(1.15, 1.5, door)) * smooth(0.1, 0.5, fire)));
  for (const [side, way] of SIDES) rig.turn(`valve${side}`, 0, 0, way * valve);
  // Each mark opens cracks of its own; at the second one the chimney gets a kink.
  ([1, 2] as const).forEach((n) => {
    const open = smooth(n - 1, n, worn);
    for (const bone of [`heat${n}`, `heat${n}up`]) rig.size(bone, open <= 0 ? 1 : (0.94 + 0.06 * open) / HEAT.small);
  });
  const kink = smooth(1, 2, worn);
  rig.turn("stack", -0.1 * kink + nods, 0, -0.4 * kink);
  for (let i = 0; i < 5; i++) {
    const lick = Math.sin(time * (9 + i * 1.7) + i * 2.1) * 0.5 + Math.sin(time * (15.3 - i) + i) * 0.35;
    // A big fire does not grow through the boiler: it leans out of the door.
    rig.turn(`flame${i}`, 0.12 * lick + Math.max(0, Math.min(1.1, (fire - 1.25) * 2)), 0.5 * Math.sin(time * (1.3 + i * 0.3) + i), 0.12 * Math.sin(time * 7 + i * 1.3));
    rig.size(`flame${i}`, 0.7 + 0.3 * Math.min(1.5, fire), Math.min(1.15, fire) * (1 + 0.2 * lick), 0.7 + 0.3 * Math.min(1.5, fire));
  }

  for (const { side, way, at, roll } of ankles) {
    const hip = rig.point("hips", J[`thigh${side}`]);
    const near = Math.hypot(at[0] - hip[0], at[1] - hip[1], at[2] - hip[2]);
    if (near < FOLDED) for (const k of [0, 1, 2] as const) at[k] = hip[k] + ((at[k] - hip[k]) * FOLDED) / near;
    rig.reach(`thigh${side}`, `shin${side}`, J[`foot${side}`], at, [hip[0] + way * 0.5, (hip[1] + at[1]) / 2, Math.max(hip[2], at[2]) + 3]);
    rig.turns[rig.at(`foot${side}`)]!.copy(spinOf(rig, `shin${side}`).invert().multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), roll)));
  }

  // The right arm and the shovel. A place that goes with the chest is told as if the chest stood as modelled.
  const chestSpin = spinOf(rig, "chest");
  const placed = (at: Vec3, ground: number): Vec3 => {
    const held = rig.point("chest", at);
    return [0, 1, 2].map((k) => lerp(held[k]!, at[k]!, ground)) as unknown as Vec3;
  };
  const [groundL, groundR] = p.ground;
  const [grip, tip] = [V(placed(p.grip, groundR)), V(placed(p.tip, groundR))];
  const up = grip.clone().sub(tip).normalize();
  const pan = V(p.pan).applyQuaternion(chestSpin).lerp(V(p.pan), groundR);
  if (!digs && !buried) {
    const blade = standing(up, pan, V([0, 1, 0]));
    const edge = grip.y - up.y * p.hold[0];
    grip.y += Math.max(0, -Math.min(...CORNERS.map((c) => edge + V(c).applyQuaternion(blade).y)));
  }
  rig.reach("armR", "foreR", J.handR, grip.toArray(), rig.point("chest", p.elbowR));
  const hand = V(rig.point("foreR", J.handR));
  const from = hand.clone().sub(V(rig.point("armR", J.foreR)));
  // A forearm along the shaft does not say which way the fist looks; then it looks up and ahead.
  const front = new Vector3(0, 0.7, 0.7).applyQuaternion(chestSpin);
  const flat = from.normalize().clone().addScaledVector(up, -from.dot(up));
  const fist = standing(up, flat.addScaledVector(front, 0.9 * Math.max(0, 1 - flat.length())), pan);
  rig.turns[rig.at("handR")]!.copy(spinOf(rig, "foreR").invert().multiply(fist));
  rig.turns[rig.at("shovel")]!.copy(fist.clone().invert().multiply(standing(up, pan, from)));
  rig.move("shovel", 0, BLADE - p.hold[0], 0);

  if (planted && planted.share > 0) {
    const stands = V(planted.grip).sub(V(planted.tip)).normalize();
    const place = new Matrix4().compose(V(planted.tip).addScaledVector(stands, BLADE), standing(stands, pan, from), new Vector3(1, 1, 1));
    const [at, turn] = [new Vector3(), new Quaternion()];
    rig.world("handR").invert().multiply(place).decompose(at, turn, new Vector3());
    const i = rig.at("shovel");
    rig.moves[i]!.lerp(at, planted.share);
    rig.turns[i]!.slerp(turn, planted.share);
    // From here on the shaft is where it stands.
    up.lerp(stands, planted.share).normalize();
    hand.lerp(V(planted.tip).addScaledVector(stands, p.hold[0]), planted.share);
  }

  // The left arm: hanging, on the ground, at the door, or on the shovel.
  const free = V(placed(p.handL, groundL));
  if (onDoor > 0) {
    const rimAt = V(rig.point("door", RIM));
    rimAt.add(rimAt.clone().sub(V(rig.point("armL", J.armL))).normalize().multiplyScalar(-0.3));
    free.lerp(rimAt, onDoor);
  }
  if (!buried) free.y = Math.max(free.y, KNUCKLES);
  const pole = rig.point("chest", p.elbowL);
  const [both, second] = p.both;
  const shaft = hand.clone().addScaledVector(up, second - p.hold[0]);
  const wrist = shaft.clone();
  if (both > 0) {
    // The wrist stays behind the shaft by the length of the hand.
    for (let i = 0; i < 2; i++) {
      rig.reach("armL", "foreL", J.handL, wrist.toArray() as unknown as Vec3, pole);
      const elbow = V(rig.point("armL", J.foreL));
      wrist.copy(shaft).addScaledVector(shaft.clone().sub(elbow).normalize(), -(J.handL[1] - GRIP[1]));
    }
  }
  free.lerp(wrist, both);
  rig.reach("armL", "foreL", J.handL, free.toArray() as unknown as Vec3, pole);
  const foreSpin = spinOf(rig, "foreL");
  rig.turn("handL", ...p.fistL);
  const turnL = rig.turns[rig.at("handL")]!;
  if (groundL > 0) turnL.slerp(foreSpin.clone().invert().multiply(turnL.clone()), groundL);
  if (both > 0) {
    const along = shaft.clone().sub(V(rig.point("armL", J.foreL))).normalize();
    // Its fingers close around its own z, and its knuckles lead: y points back up the arm.
    const back = along.clone().addScaledVector(up, -along.dot(up)).normalize().negate();
    const closed = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(back.clone().cross(up), back, up));
    turnL.slerp(foreSpin.clone().invert().multiply(closed), smooth(0, 1, both));
  }

  for (const [side, way] of SIDES) {
    aim(rig, `cyl${side}`, `arm${side}`, J[`cyl${side}`], J[`rod${side}`], rig.point(`rod${side}`, J[`rod${side}`]));
    aim(rig, `rod${side}`, `fore${side}`, J[`rod${side}`], J[`cyl${side}`], rig.point(`cyl${side}`, J[`cyl${side}`]));
    // The plate goes up with the arm, but not as far.
    const [a, e] = [J[`arm${side}`], J[`fore${side}`]];
    const arm = V(e).sub(V(a)).normalize().applyQuaternion(rig.turns[rig.at(`arm${side}`)]!);
    const [out, fore] = [Math.atan2(arm.x * way, Math.max(0.2, -arm.y)) - 0.35, Math.atan2(arm.z, Math.max(0.35, -arm.y))];
    // The right one hangs by one bolt in the end, and swings.
    const loose = way < 0 ? kink : 0;
    rig.turn(`plate${side}`, -fore * 0.35 + 0.1 * loose * Math.sin(time * 5.3), 0.12 * loose, way * (Math.max(-0.35, out) * 0.42 + Math.max(0, arm.y) * 0.45 - (0.42 + 0.05 * Math.sin(time * 4.1)) * loose));
    rig.move(`plate${side}`, way * 0.05 * loose, -0.13 * loose, 0);
  }

  COALS.forEach((rest, i) => {
    const [way, size] = coals?.[i] ?? [0, 1];
    const [a, b] = [V(rig.point("box", rest)), V(rig.point("shovel", HEAPED[i]!))];
    const at = a.clone().lerp(b, way);
    // Over the lip, and down on the iron.
    at.y += (way > 0 && way < 1 ? 4 * way * (1 - way) * 0.16 : 0) + (hop?.[i] ?? 0);
    const name = `coal${i}`;
    rig.move(name, at.x - rest[0], at.y - rest[1], at.z - rest[2]).size(name, Math.max(0.02, size));
    rig.turn(name, way * 5 + i + (hop?.[i] ?? 0) * 6, i, way * 3);
  });

  if (torn > 0) for (const { bone, parent, lands, turns, spins, seconds, high } of TORN) {
    // Off in a bow, over and over, and down on the floor with a hop.
    const k = Math.min(1, torn / seconds);
    const [from, was, to] = [new Vector3(), new Quaternion(), V(lands)];
    rig.world(bone).decompose(from, was, new Vector3());
    const after = Math.max(0, torn - seconds);
    const hop = after < 0.22 ? 0.16 * Math.sin((Math.PI * after) / 0.22) : 0;
    from.lerp(to, k).y += 4 * high * k * (1 - k) + hop;
    const spin = new Quaternion().setFromAxisAngle(V(spins).normalize(), Math.PI * 2 * k);
    was.slerp(turns, k * k).premultiply(spin);
    const [at, turn, size] = [new Vector3(), new Quaternion(), new Vector3()];
    rig.world(parent).invert().multiply(new Matrix4().compose(from, was, new Vector3(1, 1, 1))).decompose(at, turn, size);
    // A place told in the world, for a bone that hangs on another one.
    const i = rig.at(bone);
    const [own, up] = [rig.bones[i]!.at, rig.bones[rig.at(parent)]!.at];
    rig.moves[i]!.set(at.x - own[0] + up[0], at.y - own[1] + up[1], at.z - own[2] + up[2]);
    rig.turns[i]!.copy(turn);
    rig.sizes[i]!.copy(size);
  }
}
