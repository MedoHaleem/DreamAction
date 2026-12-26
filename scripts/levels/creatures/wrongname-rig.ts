import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { random, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Rig, smooth } from "../../arena/creatures/rig";
import { ANKLE, BONES, CRACKS, EMBER_BONES, FANS, FOLDS, LIDS, LOOSE_BOXES, type Side, SIDES, SOLE, WRIST } from "./wrongname-shape";

/** How the Wrong Name's postures become bones, how his boxes knock against each other, and how they lie when he has come apart. */

export type Three = readonly [number, number, number];
export type Foot = readonly [aside: number, ahead: number, up: number, roll: number];
type Pair = readonly [left: number, right: number];
/** Metres and radians. Sides are his own: L is +x. Turns are x (forward), y (to his left), z (left side up). */
export interface Posture {
  hips: Three;
  lean: Three;
  belly: Three;
  chest: Three;
  head: Three;
  footL: Foot;
  footR: Foot;
  /** Where a wrist is, as the chest is modelled, or in his own metres over the ground as far as `floor` says; and where its elbow points. */
  handL: Three;
  handR: Three;
  elbowL: Three;
  elbowR: Three;
  floor: Pair;
  /** How a fist stands to its forearm; on the ground, how it stands upright. */
  fistL: Three;
  fistR: Three;
  /** How far the fingers are stretched, and how high the shoulder boxes are drawn up. */
  open: Pair;
  shrug: Pair;
  /** How far the flaps before the bottle stand open beyond how they were bent. */
  flaps: readonly [number];
  /** How far the flaps on top of the head and of the left and the right shoulder box stand open: 1 is upright. */
  lids: Three;
}
const NAMES = ["hips", "lean", "belly", "chest", "head", "footL", "footR", "handL", "handR", "elbowL", "elbowR", "floor", "fistL", "fistR", "open", "shrug", "flaps", "lids"] as const;
/** Hips lead, the chest follows, then hands, the head and what hangs: seconds by which each is ahead of the hands. */
const LEADS: Readonly<Partial<Record<(typeof NAMES)[number], number>>> = { hips: 0.06, lean: 0.06, belly: 0.045, chest: 0.025, head: -0.05, open: -0.05, flaps: -0.09, lids: -0.07 };

/** A key that is a "hit" is run into at full speed and stops there; all others are passed smoothly. */
export type Key = readonly [second: number, posture: Posture, how?: "hit"];

const cache = new WeakMap<readonly Key[], Map<string, { t: number[]; v: number[]; into: number[]; from: number[] }[]>>();
/** Curves through the keys that never swing beyond them: a number that goes on in one direction does not stop on its way. */
function curves(keys: readonly Key[], name: (typeof NAMES)[number]): { t: number[]; v: number[]; into: number[]; from: number[] }[] {
  let all = cache.get(keys);
  if (!all) cache.set(keys, (all = new Map()));
  let list = all.get(name);
  if (list) return list;
  const t = keys.map(([at]) => at);
  list = keys[0]![1][name].map((_, i) => {
    const v = keys.map(([, posture]) => posture[name][i]!);
    const slopes = v.slice(1).map((next, k) => (next - v[k]!) / (t[k + 1]! - t[k]!));
    const pass = v.map((_, k) => {
      if (k === 0 || k === v.length - 1 || slopes[k - 1]! * slopes[k]! <= 0) return 0;
      const [a, b] = [t[k]! - t[k - 1]!, t[k + 1]! - t[k]!];
      return (3 * (a + b)) / ((2 * b + a) / slopes[k - 1]! + (b + 2 * a) / slopes[k]!);
    });
    return {
      t, v, into: pass.map((m, k) => (keys[k]![2] === "hit" ? slopes[k - 1]! * 2 : m)), from: pass.map((m, k) => (keys[k]![2] === "hit" ? 0 : m)),
    };
  });
  all.set(name, list);
  return list;
}
/** A foot does not slide from one place to the next: it is lifted, carried there and set down, the left one first. */
function stepping(keys: readonly Key[], name: "footL" | "footR", t: number, [, , up, roll]: Foot): Foot {
  const next = keys.findIndex(([when]) => when > t);
  if (next < 1) return [...(keys[next < 0 ? keys.length - 1 : 0]![1][name].slice(0, 2) as [number, number]), up, roll];
  const [[from, before], [to, after]] = [keys[next - 1]!, keys[next]!];
  const [a, b] = [before[name], after[name]];
  const far = Math.hypot(a[0] - b[0], a[1] - b[1]);
  const [lifts, lands] = name === "footL" ? [0, 0.6] : [0.4, 1];
  const k = smooth(lerp(from, to, lifts), lerp(from, to, lands), t);
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), up + Math.min(0.2, far * 0.4) * Math.sin(Math.PI * k), roll];
}
export function between(keys: readonly Key[], t: number): Posture {
  const end = keys[keys.length - 1]![0];
  const free = smooth(0, 0.2, t);
  const now = Object.fromEntries(NAMES.map((name) => {
    const at = Math.min(end, Math.max(0, t + (LEADS[name] ?? 0) * free));
    return [name, curves(keys, name).map(({ t: times, v, into, from }) => {
      const next = times.findIndex((when) => when > at);
      if (next < 0) return v[v.length - 1]!;
      if (next === 0) return v[0]!;
      const h = times[next]! - times[next - 1]!;
      const k = (at - times[next - 1]!) / h;
      const [k2, k3] = [k * k, k * k * k];
      return v[next - 1]! * (2 * k3 - 3 * k2 + 1) + from[next - 1]! * h * (k3 - 2 * k2 + k) + v[next]! * (3 * k2 - 2 * k3) + into[next]! * h * (k3 - k2);
    })];
  })) as unknown as Posture;
  return { ...now, footL: stepping(keys, "footL", t, now.footL), footR: stepping(keys, "footR", t, now.footR) };
}

// ---------- From a posture to the bones ----------

/** The whole leg, almost straight, and folded as far as its boxes allow. */
const [LEG, FOLDED] = [1.5, 0.72];
const ARM_AT = Object.fromEntries(SIDES.map(([side]) => [side, BONES.find(({ name }) => name === `arm${side}`)!.at])) as Record<"L" | "R", Vec3>;
const ELBOW_AT = Object.fromEntries(SIDES.map(([side]) => [side, BONES.find(({ name }) => name === `fore${side}`)!.at])) as Record<"L" | "R", Vec3>;

/** The corners of a clawed hand, for keeping fingers above the ground. */
const FIST: readonly Vec3[] = [1.08, 1.50].flatMap((x) => [-0.10, 0.22].flatMap((z) => [[x, 0.72, z], [x, 1.12, z], [x, 1.44, z]] as Vec3[]));

/** Turns a bone so that it stands in his own directions, turned by `to`, whatever carries it. */
function face(rig: Rig, bone: string, parent: string, to: Quaternion): void {
  const carried = new Quaternion().setFromRotationMatrix(rig.world(parent));
  rig.turns[rig.at(bone)]!.copy(carried.invert().multiply(to));
}

export function take(rig: Rig, p: Posture): void {
  const upright = new Quaternion();
  const ankles = SIDES.map(([side, way]) => {
    const [aside, ahead, up, roll] = side === "L" ? p.footL : p.footR;
    const pivot = roll > 0 ? SOLE.toe : SOLE.heel;
    const [y, z] = [ANKLE[1], ANKLE[2] - pivot];
    const at: [number, number, number] = [way * (ANKLE[0] + aside), up + y * Math.cos(roll) - z * Math.sin(roll), ahead + pivot + y * Math.sin(roll) + z * Math.cos(roll)];
    return { side, way, at, roll };
  });
  const [x, y, z] = p.hips;
  rig.turn("hips", ...p.lean).move("hips", x, y, z);
  // Hips too high for the feet would pull them off the ground, so they come down instead.
  let low = y;
  for (let round = 0; round < 4; round++) for (const { side, at } of ankles) {
    const hip = rig.point("hips", rig.bones[rig.at(`thigh${side}`)]!.at);
    const flat = Math.hypot(hip[0] - at[0], hip[2] - at[2]);
    const high = hip[1] - at[1];
    low -= Math.max(0, high - Math.sqrt(Math.max(0.04, LEG * LEG - flat * flat)));
    // Nor does a leg fold further than its boxes let it: that holds him up.
    low += Math.max(0, Math.sqrt(Math.max(0, FOLDED * FOLDED - flat * flat)) - high);
    rig.move("hips", x, low, z);
  }
  rig.turn("belly", ...p.belly).turn("chest", ...p.chest).turn("head", ...p.head);
  for (const { side, way, at, roll } of ankles) {
    const hip = rig.point("hips", rig.bones[rig.at(`thigh${side}`)]!.at);
    const near = Math.hypot(at[0] - hip[0], at[1] - hip[1], at[2] - hip[2]);
    if (near < FOLDED) for (const k of [0, 1, 2] as const) at[k] = hip[k] + ((at[k] - hip[k]) * FOLDED) / near;
    rig.reach(`thigh${side}`, `shin${side}`, [way * ANKLE[0], ANKLE[1], ANKLE[2]], at, [hip[0] + way * 0.9, (hip[1] + at[1]) / 2, Math.max(hip[2], at[2]) + 3]);
    face(rig, `foot${side}`, `shin${side}`, upright.setFromEuler(new Euler(roll, way * 0.08, 0, "YXZ")));
  }
  SIDES.forEach(([side, way], i) => {
    const [hand, elbow, fist] = side === "L" ? [p.handL, p.elbowL, p.fistL] : [p.handR, p.elbowR, p.fistR];
    const held = rig.point("chest", hand);
    const to: [number, number, number] = [lerp(held[0], hand[0], p.floor[i]!), lerp(held[1], hand[1], p.floor[i]!), lerp(held[2], hand[2], p.floor[i]!)];
    const pole = rig.point("chest", elbow);
    // A fist that would come to lie in the ground lies on it.
    for (let again = 0; again < 3; again++) {
      rig.reach(`arm${side}`, `fore${side}`, [way * WRIST[0], WRIST[1], WRIST[2]], to, pole);
      rig.turn(`hand${side}`, ...fist);
      if (p.floor[i]! > 0) {
        const [name, free] = [rig.at(`hand${side}`), new Quaternion().setFromEuler(new Euler(...fist, "ZYX"))];
        const bent = free.clone();
        face(rig, `hand${side}`, `fore${side}`, free);
        rig.turns[name]!.copy(bent.slerp(rig.turns[name]!, p.floor[i]!));
      }
      const low = Math.min(...FIST.map(([x, y, z]) => rig.point(`hand${side}`, [x * way, y, z])[1]));
      if (low >= -0.01) break;
      to[1] -= low;
    }
    // The shoulder box goes up with the arm, though not as far, and gives way to it.
    const arm = new Vector3(ELBOW_AT[side][0] - ARM_AT[side][0], ELBOW_AT[side][1] - ARM_AT[side][1], 0).normalize().applyQuaternion(rig.turns[rig.at(`arm${side}`)]!);
    const [out, fore] = [Math.atan2(arm.x * way, Math.max(0.3, -arm.y)), Math.atan2(arm.z, Math.max(0.45, -arm.y))];
    const high = Math.max(0, arm.y);
    rig.turn(`pad${side}`, -fore * 0.22 - high * 0.3, 0, way * (Math.max(0, out - 0.28) * 0.3 + high * 0.35));
    rig.move(`pad${side}`, way * high * 0.06, p.shrug[i]! * 0.2 + high * 0.1, 0);
    rig.turn(`b-fingers${side}`, -p.open[i]! * 1.5).turn(`b-thumb${side}`, 0, 0, way * p.open[i]! * 0.7);
  });
  for (const { name, bends } of FANS) for (const [side] of SIDES) fan(rig, `c-${name}${side}`, `${bends}${side}`);
  openLids(rig, p.lids);
  const [wide] = p.flaps;
  rig.turn("flap-top", -wide).turn("flap-bottom", wide).turn("flap-L", 0, wide).turn("flap-R", 0, -wide);
}

const UP = new Vector3(0, 1, 0);
/** The thin cartons of a joint stand between its two boxes, spread out over the side on which these part. */
function fan(rig: Rig, name: string, lower: string): void {
  const bent = rig.turns[rig.at(lower)]!;
  const below = UP.clone().negate().applyQuaternion(bent);
  const bend = Math.acos(Math.max(-1, Math.min(1, -below.y)));
  const out = UP.clone().negate().sub(below).normalize();
  FOLDS.forEach((share, i) => {
    const own = rig.at(`${name}${i}`);
    rig.turns[own]!.identity().slerp(bent, share);
    rig.moves[own]!.copy(out).multiplyScalar(0.07 * smooth(0.2, 0.9, bend));
    rig.sizes[own]!.setScalar(lerp(1, 1.7, smooth(0.12, 0.4, bend)));
  });
}
const LID_OF = { padL: 1, padR: 2 } as const;
function openLids(rig: Rig, wide: Three): void {
  for (const { box, way, name, axis } of LIDS) rig.turns[rig.at(name)]!.setFromAxisAngle(axis, way * 1.75 * wide[LID_OF[box as keyof typeof LID_OF]]!);
}

// ---------- Boxes that are not fastened ----------

const PARENT = new Map(BONES.map(({ name, parent }) => [name, parent!]));
const AT = new Map(BONES.map(({ name, at }) => [name, at]));
const [matrix, spot, spin, sized] = [new Matrix4(), new Vector3(), new Quaternion(), new Vector3()];

/** Puts a bone somewhere in his own metres, whatever carries it. */
export function put(rig: Rig, bone: string, at: Vector3, turn: Quaternion): void {
  const [parent, own] = [PARENT.get(bone)!, rig.at(bone)];
  rig.world(parent, matrix).decompose(spot, spin, sized);
  const back = spin.invert();
  const local = at.clone().sub(spot).applyQuaternion(back);
  const [a, b] = [AT.get(bone)!, AT.get(parent)!];
  rig.moves[own]!.set(local.x - (a[0] - b[0]), local.y - (a[1] - b[1]), local.z - (a[2] - b[2]));
  rig.turns[own]!.copy(back.multiply(turn));
}
function where(rig: Rig, bone: string): { at: Vector3; turn: Quaternion } {
  const [at, turn] = [new Vector3(), new Quaternion()];
  rig.world(bone).decompose(at, turn, new Vector3());
  return { at, turn };
}

/** Something shook him: when, how much in metres, and where it came from, as a height on him. */
export interface Jolt {
  t: number;
  much: number;
  from: number;
}
/** Boxes stand on each other and are not glued: after a blow they hop, the further from it the later, and settle. */
export function rattle(rig: Rig, t: number, jolts: readonly Jolt[]): void {
  const live = jolts.filter((jolt) => t > jolt.t && t < jolt.t + 1.1);
  if (!live.length) return;
  LOOSE_BOXES.forEach(({ bone, at }, i) => {
    let [up, tip] = [0, 0];
    for (const jolt of live) {
      const since = t - jolt.t - Math.abs(at[1] - jolt.from) * 0.035;
      if (since <= 0) continue;
      const much = jolt.much * (0.55 + 0.45 * Math.abs(Math.sin(i * 2.7)));
      up += much * Math.exp(-6.5 * since) * Math.abs(Math.sin(since * 13));
      tip += much * 1.1 * Math.exp(-6 * since) * Math.sin(since * 21 + i) * smooth(0, 0.05, since);
    }
    if (up < 1e-4 && Math.abs(tip) < 1e-4) return;
    const own = rig.at(bone);
    const back = where(rig, PARENT.get(bone)!).turn.invert();
    rig.moves[own]!.add(new Vector3(0, up, 0).applyQuaternion(back));
    rig.turns[own]!.multiply(new Quaternion().setFromEuler(new Euler(tip * Math.sin(i * 1.3), 0, tip * Math.cos(i * 1.3))));
  });
  // The flaps on top fly up and clap shut again, and the bottle rocks on its foot.
  for (const { box, way, name, axis } of LIDS) {
    let flies = 0;
    for (const { t: when, much, from } of live) {
      const since = t - when - Math.abs(4.2 - from) * 0.035 - (way > 0 ? 0 : 0.03);
      if (since > 0) flies += much * 7 * (box === "head" ? 1 : 0.8) * Math.exp(-4.2 * since) * Math.abs(Math.sin(since * 8.5));
    }
    if (flies > 0.01) rig.turns[rig.at(name)]!.multiply(new Quaternion().setFromAxisAngle(axis, way * Math.min(1.5, flies)));
  }
  let rocks = 0;
  for (const { t: when, much } of live) rocks += much * 1.5 * Math.exp(-3.6 * (t - when)) * Math.sin((t - when) * 15);
  rig.turns[rig.at("bottle")]!.multiply(new Quaternion().setFromEuler(new Euler(rocks * 0.4, 0, rocks)));
}

// ---------- What the fight leaves on him ----------

/** Boxes that are gone after each mark on his bar, and lids that are torn off. */
const LOST: readonly (readonly string[])[] = [[], ["b-hunchR"], ["b-hunchR", "b-bandR", "b-lowL", "lid-padR-fore"]];
/** Boxes stand less and less straight on each other. Feet and hands keep to where the rules have them. */
export function askew(rig: Rig, mark: number): void {
  if (mark === 0) return;
  LOOSE_BOXES.forEach(({ bone }, i) => {
    if (/foot|finger|thumb|fist|carton/.test(bone)) return;
    const [much, own] = [mark === 1 ? 0.45 : 1, rig.at(bone)];
    const [a, b, c] = [Math.sin(i * 7.3 + 1), Math.sin(i * 4.1 + 2), Math.sin(i * 9.7 + 3)];
    rig.moves[own]!.x += a * 0.035 * much;
    rig.moves[own]!.z += b * 0.05 * much;
    rig.turns[own]!.multiply(new Quaternion().setFromEuler(new Euler(b * 0.06 * much, c * 0.13 * much, a * 0.085 * much)));
  });
}
/** The boxes of a limb draw together, so that the gaps between them stand open and the embers show. */
export function swell(rig: Rig, side: Side, names: readonly string[], much: number): void {
  if (much > 0) for (const name of names) rig.sizes[rig.at(`b-${name}${side}`)]!.multiplyScalar(1 - 0.075 * much);
}
const OUT_OF_FACE = new Vector3(0, 0, 1);
/** Cracks that have opened by now, boxes that are gone, and the label that hangs by one pin at last. */
export function wear(rig: Rig, mark: number, time: number): void {
  for (const one of CRACKS) if (one.mark > mark) rig.size(one.bone, 0.001);
  for (const bone of LOST[mark]!) rig.size(bone, 0.001);
  if (mark > 0) rig.turns[rig.at("label")]!.setFromAxisAngle(OUT_OF_FACE, mark === 1 ? 0.07 : 0.4 + 0.03 * Math.sin(time * 2.3));
}

/** How far the open box is tipped back in the heap: its hole looks up, so that the bottle stands out of it on all sides. */
const UPWARD = 1.5;
/** Out of its box and upright, as far as `much` says. */
export const lifted = (rig: Rig, much: number, time: number): void =>
  void rig.move("bottle", 0, 0.1 * much, (0.72 + 0.03 * Math.sin(time * 3)) * much).turn("bottle", UPWARD * much, 0.5 * Math.sin(time * 1.3) * much, 0);

interface Lying {
  at: Vector3;
  turn: Quaternion;
}
/**
 * The heap: each box is put where it comes to lie lowest and nearest to the middle, large ones first, on whatever lies there
 * already. The open one comes last, on top, its hole forward and up.
 */
export const HEAP: readonly Lying[] = (() => {
  const roll = random(23);
  const placed: { x: number; z: number; c: number; s: number; hw: number; hd: number; top: number }[] = [];
  const out: Lying[] = [];
  const last = LOOSE_BOXES.findIndex(({ bone }) => bone === "b-carton");
  const volume = (i: number): number => LOOSE_BOXES[i]!.size.reduce((a, b) => a * b, 1);
  const order = LOOSE_BOXES.map((_, i) => i).filter((i) => i !== last).sort((a, b) => volume(b) - volume(a));
  type Slab = Omit<(typeof placed)[number], "top">;
  const meet = (a: Slab, b: Slab): boolean => {
    const slack = 0.05;
    for (const [c, s] of [[a.c, a.s], [-a.s, a.c], [b.c, b.s], [-b.s, b.c]] as const) {
      const span = (o: Slab): number => Math.abs((o.c * c + o.s * s) * o.hw) + Math.abs((-o.s * c + o.c * s) * o.hd);
      if (Math.abs((a.x - b.x) * c + (a.z - b.z) * s) > span(a) + span(b) - slack) return false;
    }
    return true;
  };
  for (const i of [...order, last]) {
    const { size: [w, h, d] } = LOOSE_BOXES[i]!;
    const open = i === last;
    // Which of its sides it lies on.
    const lies = open ? 0 : Math.floor(roll() * 3);
    const [wide, high, deep] = lies === 0 ? [w, h, d] : lies === 1 ? [w, d, h] : [h, w, d];
    let best: { slab: Slab; low: number; cost: number; yaw: number } | null = null;
    for (let n = 0; n < (open ? 24 : 150); n++) {
      const [round, far] = [roll() * Math.PI * 2, open ? 0.1 + roll() * 0.35 : Math.sqrt(roll()) * 1.9];
      const yaw = open ? (roll() - 0.5) * 0.3 : roll() * Math.PI;
      const slab: Slab = { x: Math.sin(round) * far, z: Math.cos(round) * far + (open ? 0.2 : 0), c: Math.cos(yaw), s: -Math.sin(yaw), hw: wide / 2, hd: deep / 2 };
      const low = placed.reduce((top, other) => (other.top > top && meet(slab, other) ? other.top : top), 0);
      const cost = low * 1.25 + far * far * 0.42;
      if (!best || cost < best.cost) best = { slab, low, cost, yaw };
    }
    const { slab, low, yaw } = best!;
    placed.push({ ...slab, top: low + high });
    const side = new Quaternion().setFromEuler(lies === 1 ? new Euler(-Math.PI / 2, 0, 0) : lies === 2 ? new Euler(0, 0, Math.PI / 2) : new Euler());
    const tilt = open ? new Euler(-UPWARD, 0, 0.08) : new Euler((roll() - 0.5) * 0.12, 0, (roll() - 0.5) * 0.12);
    const turn = new Quaternion().setFromEuler(new Euler(0, yaw, 0)).multiply(new Quaternion().setFromEuler(tilt)).multiply(side);
    out[i] = { at: new Vector3(slab.x, low + high / 2 + 0.03 + (open ? 0.14 : 0), slab.z), turn };
  }
  return out;
})();

/** Where a loose box is: a place, and how it is turned. */
export type Loosely = (i: number, body: Lying) => Lying | null;
/** Puts every box where `at` says, or leaves it on him; `embers` is how much of the frame inside is left. */
export function loosen(rig: Rig, at: Loosely, embers: number): void {
  LOOSE_BOXES.forEach(({ bone, turn }, i) => {
    if (bone === "b-head") {
      // The swirling smoke-flame head dissipates into embers as he collapses into a heap, and re-ignites as he rises.
      rig.size(bone, Math.max(0.001, embers));
      return;
    }
    const own = where(rig, bone);
    const now = at(i, { at: own.at, turn: own.turn.clone().multiply(turn) });
    if (!now) return;
    // Whichever way it turns, it stays above the ground.
    const [w, h, d] = LOOSE_BOXES[i]!.size;
    const { x, y, z, w: r } = now.turn;
    const under = Math.abs(2 * (x * y + z * r)) * w + Math.abs(1 - 2 * (x * x + z * z)) * h + Math.abs(2 * (y * z - x * r)) * d;
    now.at.y = Math.max(now.at.y, under / 2 + 0.04);
    put(rig, bone, now.at, now.turn.clone().multiply(turn.clone().invert()));
  });
  for (const bone of EMBER_BONES) rig.size(bone, Math.max(0.001, embers));
  // The thin cartons of the joints slip in between the others.
  for (const { name } of FANS) for (const [side] of SIDES) FOLDS.forEach((_, i) => rig.sizes[rig.at(`c-${name}${side}${i}`)]!.multiplyScalar(Math.max(0.001, embers)));
}

/** From him to the heap: each box falls by its own weight, those further up a little later, and hops once. */
export function falling(i: number, body: Lying, t: number, scatter = 1): Lying | null {
  const { at } = LOOSE_BOXES[i]!;
  const late = 0.16 * (1 - at[1] / 4.6) + 0.1 * Math.abs(Math.sin(i * 5.1)) + (LOOSE_BOXES[i]!.bone === "b-carton" ? 0.12 : 0);
  const since = t - late;
  if (since <= 0) return null;
  const heap = HEAP[i]!;
  const lasts = 0.22 + 0.17 * Math.sqrt(Math.max(0.1, body.at.y - heap.at.y));
  const k = Math.min(1, since / lasts);
  const goal = heap.at.clone();
  [goal.x, goal.z] = [goal.x * scatter, goal.z * scatter];
  const flat = 1 - (1 - k) ** 1.4;
  const now = new Vector3(lerp(body.at.x, goal.x, flat), lerp(body.at.y, goal.y, k * k), lerp(body.at.z, goal.z, flat));
  const after = since - lasts;
  if (after > 0) now.y += 0.16 * Math.abs(Math.sin(after * 13)) * Math.exp(-7 * after);
  return { at: now, turn: body.turn.clone().slerp(heap.turn, smooth(0, 1, k)) };
}

/** Lying there; `stir` makes the boxes tremble. */
export function lying(i: number, time: number, stir = 0): Lying {
  const { at, turn } = HEAP[i]!;
  if (stir <= 0) return { at: at.clone(), turn: turn.clone() };
  const shake = stir * 0.05 * Math.sin(time * 31 + i * 2.1);
  return { at: at.clone().add(new Vector3(shake * 0.5, Math.abs(shake), 0)), turn: new Quaternion().setFromEuler(new Euler(shake, 0, shake * 0.7)).multiply(turn) };
}

/** Pouring over the floor like a wave: `share` is how far the middle of it has come of `far` metres. Some run ahead and some come after. */
export function pouring(i: number, time: number, k: number, share: number, far: number): Lying {
  const { at, turn } = HEAP[i]!;
  const carried = LOOSE_BOXES[i]!.bone === "b-carton";
  const late = carried ? 0.08 : (0.5 + 0.5 * Math.sin(i * 3.7)) * 0.3 * (1.2 - at.y * 0.3);
  const own = smooth(late, 0.7 + late, k);
  const rounds = carried ? 0 : 1 + (i % 3 === 0 ? 1 : 0);
  const hop = carried ? 0.1 * Math.sin(k * 19) * Math.sin(Math.PI * k) : 0.42 * Math.abs(Math.sin(Math.PI * rounds * 2 * own)) * (0.6 + 0.4 * Math.sin(i * 1.7));
  const roll = new Quaternion().setFromEuler(new Euler(carried ? 0.12 * Math.sin(k * 14) * Math.sin(Math.PI * k) : own * rounds * Math.PI * 2, 0, 0));
  void time;
  // On its way the wave is flatter and longer than the heap.
  const flat = Math.sin(Math.PI * own) * (carried ? 0.25 : 0.35);
  return { at: new Vector3(at.x * (1 - flat * 0.3), at.y * (1 - flat) + hop + (carried ? 0.1 : 0) * Math.sin(Math.PI * k), at.z + (own - share) * far), turn: roll.multiply(turn) };
}

/** From the heap to him: each flies up to its place, the feet first, swinging a little beyond it. */
export function stacking(i: number, body: Lying, from: Lying, t: number, lasts: number): Lying | null {
  const { at } = LOOSE_BOXES[i]!;
  const each = lasts * 0.5;
  const since = t - (at[1] / 4.6) * (lasts - each) * (0.85 + 0.15 * Math.sin(i * 4.3));
  if (since <= 0) return from;
  const k = since / each;
  if (k >= 1) return null;
  const near = 1 - (1 - k) ** 3;
  const now = from.at.clone().lerp(body.at, near);
  now.y += 0.55 * Math.sin(Math.PI * k) * (1 - k);
  const round = 0.5 * Math.sin(Math.PI * k);
  [now.x, now.z] = [now.x * (1 + round * 0.3), now.z * (1 + round * 0.3)];
  return { at: now, turn: from.turn.clone().slerp(body.turn, near) };
}

/** The order in which he comes apart for good: what hangs on him first, then his breast, and his head last of all. */
const LETS_GO: readonly (readonly [bones: RegExp, second: number])[] = [
  [/finger|thumb|fist/, 0], [/foreB/, 0.07], [/foreA/, 0.14], [/band/, 0.2], [/upper/, 0.25], [/hunch/, 0.2], [/pad/, 0.33], [/neck/, 0.5], [/chest/, 0.52], [/carton/, 0.62], [/low/, 0.6], [/pelvis/, 0.66], [/thigh|shin|foot/, 0.7], [/head/, 0.56],
];
/** Where his head comes to lie: before the heap, its face up and ahead. */
const RESTS: Lying = { at: new Vector3(0.25, 0.62, 2.25), turn: new Quaternion().setFromEuler(new Euler(-0.62, 0.16, 0.06)) };
export function crumbling(i: number, body: Lying, t: number): Lying | null {
  const { bone } = LOOSE_BOXES[i]!;
  const since = t - LETS_GO.find(([bones]) => bones.test(bone))![1] - 0.05 * Math.abs(Math.sin(i * 5.1));
  if (since <= 0) return null;
  const head = bone === "b-head";
  const goal = head ? RESTS : HEAP[i]!;
  const [x, z] = head ? [goal.at.x, goal.at.z] : [goal.at.x * 1.2, goal.at.z * 1.15 - 0.2];
  const lasts = 0.2 + 0.18 * Math.sqrt(Math.max(0.1, body.at.y - goal.at.y)) + (head ? 0.12 : 0);
  const k = Math.min(1, since / lasts);
  const out = 1 - (1 - k) ** 1.4;
  const now = new Vector3(lerp(body.at.x, x, out), lerp(body.at.y, goal.at.y, k * k), lerp(body.at.z, z, out));
  const after = since - lasts;
  if (after > 0) now.y += (head ? 0.22 : 0.14) * Math.abs(Math.sin(after * 12)) * Math.exp(-6.5 * after);
  return { at: now, turn: body.turn.clone().slerp(goal.turn, smooth(0, 1, k)) };
}
