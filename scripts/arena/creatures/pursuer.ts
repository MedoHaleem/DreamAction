import { Euler, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { ANKLE, BONES, HEEL, HEMS, pursuerParts, TOE, WRIST } from "./pursuer-shape";
import { type Act, BLEND, type Creature, lerp, type Moment, type Rig, smooth, through } from "./rig";

/**
 * The Pursuer: tall, slow and heavy until he charges. Every act is a list of postures and the seconds he is in them,
 * all numbers led from one to the next; walking and charging are worked out from the way he has come instead.
 */

type Three = readonly [number, number, number];
/** Metres and radians. Sides are his own: L is +x. Turns are x (forward), y (to his left), z. */
interface Posture {
  /** How far the hips are from where they are modelled, and their turn. */
  hips: Three;
  lean: Three;
  chest: Three;
  head: Three;
  /** A foot from its modelled place: aside, ahead, up; and how far its heel is up, or its toe when below 0. */
  footL: readonly [aside: number, ahead: number, up: number, roll: number];
  footR: readonly [aside: number, ahead: number, up: number, roll: number];
  /** Where a wrist is, as the chest is modelled, or over the ground as far as `floor` says; and where its elbow points. */
  handL: Three;
  handR: Three;
  elbowL: Three;
  elbowR: Three;
  floor: readonly [left: number, right: number];
  /** How far a forearm turns about its own length, so that the iron faces outwards, and how the fists bend. */
  twist: readonly [left: number, right: number];
  fistL: Three;
  fistR: Three;
  /** The coat: how far it is swept back, and how much its front stands open. */
  coat: readonly [back: number, open: number];
  /** How wide the crack stands. */
  crack: readonly [number];
}
const NAMES = ["hips", "lean", "chest", "head", "footL", "footR", "handL", "handR", "elbowL", "elbowR", "floor", "twist", "fistL", "fistR", "coat", "crack"] as const;

const STAND: Posture = {
  hips: [0, -0.035, 0], lean: [0, 0, 0], chest: [0.06, 0, 0], head: [-0.02, 0, 0],
  footL: [0.02, 0.03, 0, 0], footR: [0.02, -0.03, 0, 0],
  handL: [0.6, 1.3, 0.08], handR: [-0.6, 1.3, 0.08], elbowL: [0.9, 1.65, -0.8], elbowR: [-0.9, 1.65, -0.8],
  floor: [0, 0], twist: [0, 0], fistL: [0, 0, 0], fistR: [0, 0, 0], coat: [0, 0], crack: [1],
};
const posture = (from: Posture, change: Partial<Posture>): Posture => ({ ...from, ...change });
type Keys = readonly (readonly [second: number, posture: Posture])[];

/** Leads every number through its keys; the coat arrives later than the body does. */
function between(keys: Keys, t: number): Posture {
  const of = (name: (typeof NAMES)[number], at: number): number[] => keys[0]![1][name].map((_, i) => through(keys.map(([s, p]) => [s, p[name][i]!] as const), at));
  return Object.fromEntries(NAMES.map((name) => [name, of(name, name === "coat" ? t - 0.08 : t)])) as unknown as Posture;
}

const TAU = Math.PI * 2;
const SIDES = [["L", 1], ["R", -1]] as const;
/** The whole leg, almost straight. */
const LEG = 1.095;
/** From hip to ankle at the least. */
const FOLDED = 0.38;
/** Leading over from a crouch puts a foot through the floor for a moment, so he comes up by this much on the way. */
const SPRING: Readonly<Record<string, number>> = { windup: 0.1, charge: 0.08, kneel: 0.1, slam: 0.055 };

// ---------- From a posture to the bones ----------

/** `sway` moves the coat's tails: the tail, and how far down its chain a bone is. */
function take(rig: Rig, p: Posture, sway: (tail: "front" | "back", side: number, link: number) => number, sink = false): void {
  const upright = new Quaternion();
  const ankles = SIDES.map(([side, way]) => {
    const [aside, ahead, up, roll] = side === "L" ? p.footL : p.footR;
    // He rolls over the toe or the heel, whichever is down, and that end stays where it is.
    const pivot = roll > 0 ? TOE : HEEL;
    const [y, z] = [ANKLE[1], ANKLE[2] - pivot];
    const at: [number, number, number] = [
      way * ANKLE[0] + way * aside, up + y * Math.cos(roll) - z * Math.sin(roll),
      ahead + pivot + y * Math.sin(roll) + z * Math.cos(roll),
    ];
    return { side, way, at, roll };
  });
  const [x, y, z] = p.hips;
  const above = sink ? smooth(-0.9, -0.4, y) : 1;
  rig.turn("hips", ...p.lean).move("hips", x, y, z);
  // Hips too high for the feet would pull them off the ground, so they come down instead.
  if (!sink) {
    let low = y;
    for (let round = 0; round < 4; round++) {
      for (const { side, at } of ankles) {
        const hip = rig.point(`hips`, rig.bones[rig.at(`thigh${side}`)]!.at);
        const flat = Math.hypot(hip[0] - at[0], hip[2] - at[2]);
        low -= Math.max(0, hip[1] - at[1] - Math.sqrt(Math.max(0.04, LEG * LEG - flat * flat)));
        rig.move("hips", x, low, z);
      }
    }
  }
  rig.turn("chest", ...p.chest).turn("head", ...p.head);
  rig.size("crack", p.crack[0], 1 + (p.crack[0] - 1) * 0.12, 1);

  const ahead = { L: 0, R: 0 };
  for (const { side, way, at, roll } of ankles) {
    const hip = rig.point("hips", rig.bones[rig.at(`thigh${side}`)]!.at);
    // Closer to the hip than this, reach() would turn the shin over.
    const near = Math.hypot(at[0] - hip[0], at[1] - hip[1], at[2] - hip[2]);
    if (near < FOLDED) for (const k of [0, 1, 2] as const) at[k] = hip[k] + ((at[k] - hip[k]) * FOLDED) / near;
    rig.reach(`thigh${side}`, `shin${side}`, [way * ANKLE[0], ANKLE[1], ANKLE[2]], at, [hip[0] + way * 0.25, (hip[1] + at[1]) / 2, Math.max(hip[2], at[2]) + 3]);
    face(rig, `foot${side}`, `shin${side}`, upright.setFromAxisAngle(new Vector3(1, 0, 0), roll));
    // How far this thigh is ahead of hanging down, as the hips see it: the cloth has to know.
    const down = new Vector3(0, -1, 0).applyQuaternion(rig.turns[rig.at(`thigh${side}`)]!);
    ahead[side] = Math.atan2(down.z, -down.y);
  }

  SIDES.forEach(([side, way], i) => {
    const [hand, elbow, fist] = side === "L" ? [p.handL, p.elbowL, p.fistL] : [p.handR, p.elbowR, p.fistR];
    const held = rig.point("chest", hand);
    const to = hand.map((v, k) => lerp(held[k]!, v, p.floor[i]!)) as unknown as Vec3;
    rig.reach(`arm${side}`, `fore${side}`, [way * WRIST[0], WRIST[1], WRIST[2]], to, rig.point("chest", elbow));
    const at = rig.bones[rig.at(`fore${side}`)]!.at;
    const along = new Vector3(way * WRIST[0] - at[0], WRIST[1] - at[1], WRIST[2] - at[2]).normalize();
    rig.turns[rig.at(`fore${side}`)]!.multiply(new Quaternion().setFromAxisAngle(along, p.twist[i]! * way));
    rig.turn(`hand${side}`, ...fist);
    if (p.floor[i]! > 0) {
      // On the ground a fist stands upright, however the arm comes down to it.
      const [name, free] = [rig.at(`hand${side}`), rig.turns[rig.at(`hand${side}`)]!.clone()];
      face(rig, `hand${side}`, `fore${side}`, free);
      rig.turns[name]!.copy(new Quaternion().setFromEuler(new Euler(...fist, "ZYX")).slerp(rig.turns[name]!, p.floor[i]!));
    }
    // The cape goes up with the arm, but not as far.
    const arm = new Vector3(way * 0.1, -0.35, 0).normalize().applyQuaternion(rig.turns[rig.at(`arm${side}`)]!);
    const [out, fore] = [Math.atan2(arm.x * way, Math.max(0.25, -arm.y)), Math.atan2(arm.z, Math.max(0.35, -arm.y))];
    rig.turn(`cape${side}`, -fore * 0.35, 0, way * (Math.max(0, out - 0.25) * 0.45 + Math.max(0, arm.y) * 0.6));
  });

  // The tunic lies on whichever knee is further forward.
  rig.turn("flap", -Math.max(0, ahead.L, ahead.R) * 0.75 + p.lean[0] * 0.5);
  for (const [side, way] of SIDES) {
    const [back, open] = p.coat;
    const leg = ahead[side];
    // A knee that comes forward pushes the front of the coat open, like a door, and it falls beside the leg.
    const door = Math.min(1.5, open + Math.max(0, leg - 0.1) * 1.1);
    const front = back * 0.85 + Math.max(0, -leg) * 0.55 * (1 - Math.min(1, back));
    drape(rig, "front", side, way, [front + sway("front", way, 0), back * 0.25 + sway("front", way, 1), back * 0.15 + sway("front", way, 2)], door, above);
    const behind = Math.max(back, -leg + 0.02);
    drape(rig, "back", side, way, [behind + sway("back", way, 0), back * 0.25 + sway("back", way, 1), back * 0.12 + sway("back", way, 2)], 0, above);
  }
}

/** Turns a bone so that it stands in the creature's own directions, turned by `to`, whatever carries it. */
function face(rig: Rig, bone: string, parent: string, to: Quaternion): void {
  const carried = new Quaternion().setFromRotationMatrix(rig.world(parent));
  rig.turns[rig.at(bone)]!.copy(carried.invert().multiply(to));
}

/**
 * Hangs one tail of the coat, and folds it further back where it would lie below the floor, once he is `above` it. A
 * tail that hangs forward would have to swing through the floor to get behind him: it is folded a little and bunches up.
 */
function drape(rig: Rig, tail: "front" | "back", side: string, way: number, turns: Three, door: number, above: number): void {
  const flare = door > 0 ? 0.05 + door * 0.08 : 0;
  const set = (k: number): number => {
    // The door opens first and is swept back after that, or the tail would swing in behind the legs.
    rig.turns[rig.at(`${tail}1${side}`)]!.setFromEuler(new Euler(turns[0] + k * 0.75, way * door, way * flare, "ZXY"));
    rig.turn(`${tail}2${side}`, turns[1] + k * 0.6).turn(`${tail}3${side}`, turns[2] + k * 0.75);
    return lowest();
  };
  const lowest = (): number => {
    return Math.min(...HEMS[tail].map(([x, y, z]) => rig.point(`${tail}3${side}`, [x * way, y, z])[1]));
  };
  const floor = 0.035;
  const under = floor - set(0);
  if (above <= 0 || under <= 0) return;
  // What a tail that hangs straight down would need, and no more: so it never jumps from one side to the other.
  const most = Math.min(1.6, under * 4, Math.acos(Math.max(-1, 1 - under / 0.9)));
  let [low, high] = [0, most];
  for (let i = 0; i < 12; i++) {
    const middle = (low + high) / 2;
    if (set(middle) < floor) low = middle;
    else high = middle;
  }
  if (set(high * above) >= floor) return;
  const bunch = (k: number): number => {
    rig.size(`${tail}2${side}`, 1, k, 1);
    return lowest();
  };
  let [short, long] = [0.25, 1];
  for (let i = 0; i < 12; i++) {
    const middle = (short + long) / 2;
    if (bunch(middle) < floor) long = middle;
    else short = middle;
  }
  bunch(lerp(1, short, above));
}

// ---------- The postures ----------

/** Dragged back, coiled, forearms crossed before the face. */
const COILED = posture(STAND, {
  hips: [0.0, -0.46, -0.2], lean: [0.2, -0.12, 0], chest: [0.32, -0.15, 0], head: [-0.42, 0.2, 0],
  footL: [0.16, 0.36, 0, 0], footR: [0.24, -0.82, 0, 0.2],
  handL: [-0.1, 2.16, 0.46], handR: [0.12, 2.33, 0.38], elbowL: [1.5, 2.1, 0.7], elbowR: [-1.5, 2.2, 0.7], twist: [-0.1, -0.1],
  fistL: [0, 0, 0], fistR: [0, 0, 0], coat: [0.5, 0.35],
});
const HIGH = posture(STAND, {
  hips: [0, -0.16, -0.06], lean: [-0.06, 0, 0], chest: [-0.24, 0, 0], head: [0.1, 0, 0],
  footL: [0.12, 0.3, 0, 0], footR: [0.14, -0.6, 0, 0.1],
  handL: [0.2, 2.72, 0.24], handR: [-0.2, 2.72, 0.24], elbowL: [1.6, 2.3, 0.5], elbowR: [-1.6, 2.3, 0.5], twist: [-1.4, -1.4],
  fistL: [-0.2, 0, 0.35], fistR: [-0.2, 0, -0.35], coat: [0.22, 0.3],
});
const DRIVEN = posture(HIGH, {
  hips: [0, -0.52, 0.0], lean: [0.52, 0, 0], chest: [0.62, 0, 0], head: [-0.85, 0, 0], footR: [0.14, -0.6, 0, 0.4],
  handL: [0.2, 0.345, 0.84], handR: [-0.2, 0.345, 0.84], elbowL: [0.9, 1.5, -0.4], elbowR: [-0.9, 1.5, -0.4], floor: [1, 1], twist: [0, 0],
  fistL: [0, 0, 0], fistR: [0, 0, 0], coat: [0.22, 0.4],
});
/** Down on his right knee, one fist on the ground, the other hand on the knee that stands. */
const KNEELING = posture(STAND, {
  hips: [0, -0.49, -0.08], lean: [0.12, 0, 0], chest: [0.42, 0, 0.04], head: [0.32, 0, 0],
  footL: [0.02, 0.42, 0, 0], footR: [-0.02, -0.62, 0, 1.3],
  handL: [0.31, 1.06, 0.46], handR: [-0.5, 0.345, 0.3], elbowL: [1.2, 1.5, 0], elbowR: [-1.2, 1.4, -0.6], floor: [1, 1], twist: [-0.3, 0],
  fistL: [-0.35, 0, 0], fistR: [0, 0, 0], coat: [0.05, 0.2], crack: [1.6],
});
/** Both knees down, everything hanging. */
const FALLEN = posture(STAND, {
  hips: [0, -0.49, -0.1], lean: [0.05, 0, 0], chest: [0.3, 0, 0], head: [0.4, 0, 0],
  footL: [-0.02, -0.66, 0, 1.3], footR: [-0.02, -0.66, 0, 1.3], handL: [0.62, 1.29, 0.12], handR: [-0.62, 1.29, 0.12], coat: [0.05, 0.05], crack: [1.5],
});
const BURIED = -3.1;

const ACTS: Readonly<Record<string, Act & { keys?: Keys }>> = {
  idle: { seconds: 3.2, loops: true },
  walk: { seconds: 1.4, loops: true },
  rise: { seconds: 1.6, loops: false },
  windup: {
    seconds: 1, loops: false, keys: [
      [0, STAND],
      // Up first, arms wide, as the foot leaves the ground.
      [0.24, posture(STAND, { hips: [0.05, 0.0, 0], chest: [-0.14, 0.1, 0], head: [0.05, 0, 0], footL: [0.04, 0.06, 0, 0], footR: [0.05, -0.16, 0.09, 0.25], handL: [0.74, 1.55, 0.3], handR: [-0.74, 1.6, 0.3], coat: [-0.06, 0.05] })],
      [0.5, posture(COILED, { hips: [0, -0.36, -0.12], footR: [0.24, -0.76, 0, 0.25], chest: [0.24, -0.1, 0], handL: [0.12, 2.06, 0.6], handR: [-0.12, 2.2, 0.55] })],
      [0.68, posture(COILED, { hips: [0, -0.52, -0.24], chest: [0.39, -0.17, 0], coat: [0.65, 0.4] })],
      [1, COILED],
    ],
  },
  charge: { seconds: 0.5, loops: true },
  raise: {
    seconds: 0.8, loops: false, keys: [
      [0, STAND],
      // He gathers low before he goes up.
      [0.24, posture(STAND, { hips: [0, -0.2, 0], lean: [0.1, 0, 0], chest: [0.3, 0, 0], head: [-0.2, 0, 0], footL: [0.07, 0.24, 0.05, -0.1], footR: [0.1, -0.4, 0.06, 0.2], handL: [0.36, 1.42, 0.42], handR: [-0.36, 1.42, 0.42], coat: [0.1, 0.15] })],
      // Round the front of the hood, not through it.
      [0.42, posture(HIGH, { hips: [0, -0.15, -0.05], chest: [0, 0, 0], handL: [0.34, 2.2, 0.62], handR: [-0.34, 2.2, 0.62], twist: [-0.7, -0.7] })],
      [0.6, posture(HIGH, { hips: [0, -0.1, -0.1], chest: [-0.33, 0, 0], handL: [0.18, 2.73, 0.16], handR: [-0.18, 2.73, 0.16] })],
      [0.8, HIGH],
    ],
  },
  slam: {
    seconds: 0.35, loops: false, keys: [
      [0, HIGH],
      [0.13, posture(DRIVEN, { hips: [0, -0.56, 0.03], chest: [0.7, 0, 0], head: [-0.6, 0, 0], coat: [0.7, 0.5] })],
      [0.2, posture(DRIVEN, { hips: [0, -0.49, 0.0], coat: [0.6, 0.45] })],
      [0.35, DRIVEN],
    ],
  },
  kneel: {
    seconds: 2.5, loops: false, keys: [
      // Out of the run, one leg thrown forward to stop him.
      [0, posture(STAND, { hips: [0, -0.24, -0.12], lean: [0.05, 0, 0], chest: [0.1, 0, 0], footL: [0.04, 0.42, 0, -0.15], footR: [0.02, -0.5, 0, 0.5], handL: [0.8, 1.6, 0.25], handR: [-0.8, 1.6, 0.25], coat: [0.6, 0.4] })],
      [0.34, posture(KNEELING, { hips: [0, -0.505, -0.04], chest: [0.6, 0, 0.04], head: [0.45, 0, 0], coat: [0.25, 0.3], crack: [1.5] })],
      [0.62, posture(KNEELING, { hips: [0, -0.48, -0.09], chest: [0.36, 0, 0.04], crack: [1.75] })],
      [0.95, KNEELING],
      [1.95, KNEELING],
      [2.2, posture(STAND, { hips: [0, -0.3, 0.08], lean: [0.12, 0, 0], chest: [0.4, 0, 0], footL: [0.02, 0.42, 0, 0], footR: [0.02, -0.4, 0.04, 0.5], handL: [0.42, 1.35, 0.4], handR: [-0.6, 1.4, 0.2], coat: [0.15, 0.2], crack: [1.4] })],
      [2.5, posture(STAND, { footL: [0.02, 0.42, 0, 0], footR: [0.02, -0.06, 0, 0], hips: [0, -0.05, 0.14] })],
    ],
  },
  flinch: {
    seconds: 0.2, loops: false, keys: [
      [0, STAND],
      [0.06, posture(STAND, { hips: [0, -0.06, -0.06], chest: [-0.16, 0.12, 0.05], head: [-0.22, 0.15, 0], handL: [0.68, 1.4, 0.2], handR: [-0.66, 1.36, 0.16], coat: [-0.08, 0] })],
      [0.2, STAND],
    ],
  },
  stagger: {
    seconds: 0.9, loops: false, keys: [
      [0, STAND],
      [0.12, posture(STAND, { hips: [0.02, -0.08, -0.16], lean: [-0.16, 0, 0], chest: [-0.34, 0.25, 0.08], head: [-0.35, 0.2, 0.1], footR: [0.06, -0.24, 0.1, -0.1], handL: [0.86, 1.85, 0.3], handR: [-0.92, 1.95, 0.15], coat: [0.05, 0.1] })],
      [0.3, posture(STAND, { hips: [0, -0.24, -0.28], lean: [-0.08, 0, 0], chest: [-0.2, 0.3, 0.1], head: [-0.1, 0.1, 0.12], footR: [0.12, -0.62, 0, 0], handL: [0.88, 1.65, 0.4], handR: [-0.9, 1.75, 0.1], coat: [0.25, 0.3] })],
      [0.55, posture(STAND, { hips: [0, -0.2, -0.16], lean: [0.1, 0, 0], chest: [0.34, 0.05, -0.04], head: [0.25, -0.05, -0.05], footR: [0.12, -0.62, 0, 0.1], handL: [0.62, 1.36, 0.34], handR: [-0.66, 1.36, 0.24], coat: [0.22, 0.2] })],
      [0.74, posture(STAND, { hips: [0, -0.09, -0.06], chest: [0.16, 0, 0], footR: [0.06, -0.3, 0.07, 0.2], coat: [0.05, 0.1] })],
      [0.9, STAND],
    ],
  },
  death: {
    seconds: 1.6, loops: false, keys: [
      [0, STAND],
      [0.16, posture(STAND, { hips: [0, -0.06, -0.06], chest: [-0.36, 0.1, 0], head: [-0.4, 0, 0], handL: [0.82, 1.7, 0.2], handR: [-0.84, 1.74, 0.15], coat: [-0.15, 0.1], crack: [1.5] })],
      [0.52, posture(FALLEN, { hips: [0, -0.5, -0.08], chest: [0.42, 0, 0], head: [0.55, 0, 0], handL: [0.66, 1.4, 0.3], handR: [-0.66, 1.4, 0.3], coat: [-0.05, 0.15] })],
      [0.7, FALLEN],
      [1.6, posture(FALLEN, { lean: [0.16, 0, 0], chest: [0.6, 0.1, 0.05], head: [0.55, 0, 0.08], handL: [0.58, 1.3, 0.2], handR: [-0.58, 1.3, 0.2], crack: [2] })],
    ],
  },
};

/** Out of the ground: fists first, then he leans on them, then one leg after the other. */
function climb(t: number): Posture {
  const up = through([[0, BURIED], [0.3, -1.95], [0.5, -1.86], [0.95, -0.95], [1.25, -0.35], [1.45, 0.0], [1.6, STAND.hips[1]]], t);
  const reach = smooth(0.05, 0.32, t) * (1 - smooth(1.02, 1.3, t));
  const over = through([[0, 0.1], [0.4, 0.15], [0.8, 0.62], [1.2, 0.4], [1.6, 0]], t);
  const hand = (way: number): Three => [
    way * lerp(lerp(0.5, 0.72, smooth(0.2, 0.4, t)), 0.6, smooth(1.0, 1.4, t)),
    // They stand on the ground while they carry him; before that they shoot up past it.
    lerp(lerp(2.3, 1.3, smooth(1, 1.4, t)), through([[0, 0.2], [0.2, 0.75], [0.36, 0.36], [2, 0.36]], t), reach), lerp(0.08, 0.36, reach),
  ];
  const step = (from: number, to: number, end: number): Posture["footL"] => {
    const k = smooth(from, to, t);
    const under = Math.min(0, up + 0.45);
    return [0.02, lerp(0.1, end, k), lerp(under, 0, smooth(from, to - 0.12, t)) + 0.12 * Math.sin(Math.PI * k), lerp(0.5, 0, k)];
  };
  return posture(STAND, {
    hips: [0, up, -0.05 * reach], lean: [over * 0.4, 0, 0], chest: [lerp(0.06, over * 0.7, smooth(1.6, 1.3, t)), 0, 0], head: [-over * 0.5, 0, 0],
    footL: step(0.85, 1.25, STAND.footL[1]), footR: step(1.1, 1.52, STAND.footR[1]), handL: hand(1), handR: hand(-1), floor: [reach, reach],
    elbowL: [1.2, 1.9, -0.7], elbowR: [-1.2, 1.9, -0.7], coat: [-0.1 * reach, 0.1],
  });
}

// ---------- On his feet ----------

export interface Gait {
  /** Metres to one round of both feet, and the share of it that each is on the ground. */
  stride: number;
  down: number;
  /** Where a foot lands, ahead of where it is modelled. */
  lands: number;
  high: number;
  /** How far the heel is up as it leaves the ground and in the middle of the swing; how far the toe as it lands. */
  off: number;
  tuck: number;
  heel: number;
}
export const WALK: Gait = { stride: 2.2, down: 0.6, lands: 0.56, high: 0.1, off: 0.75, tuck: 0.55, heel: -0.28 };
export const CHARGE: Gait = { stride: 3.3, down: 0.32, lands: 0.44, high: 0.36, off: 0.85, tuck: 1.15, heel: 0.12 };

/** One foot in its round, 0 as it lands: ahead, up and roll. On the ground it goes back as fast as he goes forward. */
function step({ stride, down, lands, high, off, tuck, heel }: Gait, k: number): readonly [number, number, number] {
  const back = lands - stride * down;
  if (k < down) {
    const on = k / down;
    return [lands - stride * k, 0, on < 0.5 ? heel * (1 - smooth(0, 0.22, on)) : off * smooth(0.5, 1, on)];
  }
  const s = (k - down) / (1 - down);
  // It leaves and lands with some of the ground's own speed, so that neither end jerks.
  const pull = stride * (1 - down) * 0.35;
  const ahead = lerp(back, lands, s * s * (3 - 2 * s)) - pull * (s * (1 - s) ** 2 - s * s * (1 - s));
  const roll = s < 0.35 ? lerp(off, tuck, smooth(0, 0.35, s)) : lerp(tuck, heel, smooth(0.35, 0.95, s));
  return [ahead, high * Math.sin(Math.PI * s), roll];
}

const round = (v: number): number => v - Math.floor(v);

function onFoot(gait: Gait, moment: Moment): { phase: number; feet: Pick<Posture, "footL" | "footR"> } {
  const phase = round(moment.way / gait.stride + moment.seed * 0.37);
  const { ahead, left } = moment.speed;
  const fast = Math.hypot(ahead, left);
  // Sideways he steps sideways: the feet go the way he goes.
  const [dz, dx] = fast > 0.05 ? [ahead / fast, left / fast] : [1, 0];
  const foot = (way: number, k: number): Posture["footL"] => {
    const [on, up, roll] = step(gait, round(k));
    return [on * dx * way, on * dz, up, roll * dz];
  };
  return { phase, feet: { footL: foot(1, phase), footR: foot(-1, phase + 0.5) } };
}

function walking(moment: Moment): Posture {
  const { phase, feet } = onFoot(WALK, moment);
  // Lowest just after a foot lands, highest as the other passes it.
  const [bob, swing] = [Math.cos((phase * 2 - 0.12) * TAU), Math.cos((phase - 0.04) * TAU)];
  return posture(STAND, {
    ...feet, hips: [0.035 * Math.sin((phase + 0.02) * TAU), -0.1 - 0.03 * bob, 0], lean: [0.07, -0.13 * swing, 0.025 * Math.sin(phase * TAU)],
    chest: [0.09 + 0.02 * bob, 0.24 * swing, -0.03 * Math.sin(phase * TAU)], head: [-0.08 - 0.02 * bob, -0.1 * swing, 0],
    // An arm goes with the other side's leg.
    handL: [0.6, 1.31 + 0.04 * Math.abs(swing), 0.12 - 0.3 * swing], handR: [-0.6, 1.31 + 0.04 * Math.abs(swing), 0.12 + 0.3 * swing],
    coat: [0.34 + 0.05 * bob, 0.3],
  });
}

function charging(moment: Moment): Posture {
  const { phase, feet } = onFoot(CHARGE, moment);
  const [bob, swing] = [Math.cos((phase * 2 - 0.3) * TAU), Math.cos((phase - 0.08) * TAU)];
  return posture(STAND, {
    ...feet, hips: [0, -0.16 - 0.045 * bob, 0.02], lean: [0.38 + 0.03 * bob, 0.12 - 0.12 * swing, 0],
    // His right shoulder leads all the way; the arms only work a little about that.
    chest: [0.46, 0.38 + 0.1 * swing, 0.06], head: [-0.42, -0.42 - 0.05 * swing, 0],
    handR: [-0.22, 1.98 + 0.05 * swing, 0.6 + 0.08 * swing], elbowR: [-1.0, 1.0, 0.1], twist: [0, 0.2], fistR: [-0.15, 0, 0],
    handL: [0.6, 1.5, -0.42 - 0.12 * swing], elbowL: [0.7, 1.9, -1.5], fistL: [-0.25, 0, 0],
    coat: [0.8 + 0.05 * bob, 0.75],
  });
}

function standing(t: number, moment: Moment): Posture {
  const k = (t / 3.2 + moment.seed * 0.37) * TAU;
  // In quicker than out, and the shoulders come after the chest.
  const [air, late, shift] = [Math.sin(k + 0.35 * Math.sin(k)), Math.sin(k - 0.5 + 0.35 * Math.sin(k - 0.5)), Math.sin(k - 1.2)];
  return posture(STAND, {
    hips: [0.018 * shift, -0.05 + 0.012 * air, 0], lean: [0, 0, 0.012 * shift], chest: [0.1 - 0.075 * air, 0.03 * shift, -0.015 * shift], head: [0.0 + 0.06 * late, -0.03 * shift, 0],
    handL: [0.63 + 0.03 * late, 1.31 + 0.045 * late, 0.12], handR: [-0.63 - 0.03 * late, 1.31 + 0.045 * late, 0.12], crack: [1 + 0.05 * air],
    fistL: [-0.08 * late, 0, 0], fistR: [-0.08 * late, 0, 0],
  });
}

// ---------- The creature ----------

const goneAt = (t: number): number => smooth(0.5, 1.6, t);

export const pursuer: Creature = {
  name: "pursuer",
  height: 2.7,
  shadow: 0.75,
  bones: BONES,
  parts: pursuerParts,
  acts: Object.fromEntries(Object.entries(ACTS).map(([name, { seconds, loops }]) => [name, { seconds, loops }])),
  // From the hood down, as the wind takes him.
  burns: [2.7, 0],
  pose(rig, act, t, moment) {
    const { time, seed } = moment;
    const keys = ACTS[act]?.keys;
    const p = act === "walk" ? walking(moment) : act === "charge" ? charging(moment) : act === "rise" ? climb(t) : keys ? between(keys, t) : standing(t, moment);
    if (act === "windup") shiver(p, smooth(0.6, 0.9, t) * 0.012, time);
    if (act === "slam") swing(p, Math.sin(Math.PI * smooth(0, 0.13, t)));
    if (act === "kneel") heave(p, smooth(0.6, 0.95, t) * (1 - smooth(1.8, 2.0, t)), t);
    // The tails answer each step late, and each link later than the one above it.
    const phase = act === "walk" ? round(moment.way / WALK.stride + seed * 0.37) : act === "charge" ? round(moment.way / CHARGE.stride + seed * 0.37) : 0;
    const [step, air] = act === "walk" ? [0.09, 0.02] : act === "charge" ? [0.07, 0.07] : [0, 0.018];
    take(rig, p, (tail, way, link) =>
      step * (0.6 + link * 0.5) * Math.sin((phase * 2 - 0.2 - link * 0.17) * TAU) + 0.35 * step * way * Math.sin((phase - link * 0.15) * TAU)
      + air * (1 + link) * Math.sin(time * (act === "charge" ? 17 : 1.7) - link * 1.1 + way * 0.8 + seed * 2.3 + (tail === "back" ? 1 : 0)), act === "rise");
    const { before } = moment;
    const since = moment.since ?? moment.t;
    if (before && since < BLEND && !(before.act === "kneel" && before.t > 2.3)) rig.moves[rig.at("hips")]!.y += (SPRING[before.act] ?? 0) * Math.sin((Math.PI * since) / BLEND);
  },
  glow(act, t, { time, seed }) {
    const beat = 0.5 + 0.5 * Math.sin(time * 2.4 + seed * 1.9);
    const weak = act === "kneel" ? through([[0, 1], [0.35, 1.25], [2.05, 1.25], [2.5, 1]], t) + 0.3 * beat : act === "stagger" ? 1.3 : act === "death" ? 1.6 : 0.85 + 0.25 * beat;
    const threat = act === "windup" ? through([[0, 1.1], [0.3, 1.5], [0.7, 2.4]], t) + (t > 0.7 ? 0.25 * Math.sin(t * 50) : 0)
      : act === "charge" ? 2.2 : act === "raise" ? 1 + smooth(0, 0.6, t) : act === "slam" ? 2 : act === "kneel" ? through([[0, 1.6], [0.4, 0.35], [2, 0.35], [2.5, 1.1]], t)
        : act === "death" ? 1.4 * (1 - smooth(0.1, 0.8, t)) : act === "rise" ? smooth(0.3, 1.2, t) * 1.2 : 1.1;
    return { weak, threat, gone: act === "death" ? goneAt(t) : 0 };
  },
};

/** The strain of holding himself back. */
function shiver(p: Posture, much: number, time: number): void {
  const shake = much * Math.sin(time * 47);
  Object.assign(p, { hips: [p.hips[0] + shake * 0.5, p.hips[1], p.hips[2]], chest: [p.chest[0] + shake, p.chest[1] + shake * 0.7, p.chest[2]] });
}

/** The fists come down round the front of him, on long arms. */
function swing(p: Posture, much: number): void {
  const out = ([x, y, z]: Three): Three => [x, y, z + 0.4 * much];
  Object.assign(p, { handL: out(p.handL), handR: out(p.handR) });
}

/** Out of breath on one knee. */
function heave(p: Posture, much: number, t: number): void {
  const air = much * Math.sin((t - 0.95) * TAU);
  Object.assign(p, { chest: [p.chest[0] - 0.07 * air, p.chest[1], p.chest[2]], head: [p.head[0] + 0.05 * air, p.head[1], p.head[2]], crack: [p.crack[0] + 0.12 * air] });
}
