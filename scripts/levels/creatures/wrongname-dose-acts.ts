import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { AMPOULES, DISPENSE, DOSE, OVERDOSE, SHEARS } from "../../../src/levels/foes/wrongname-dose";
import { type Act, lerp, type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { ANKLE, BLADE, DOSE_BONES, HEART, HIP, KNEE, TAILS, WRIST } from "./wrongname-dose-shape";

/**
 * How the Unclaimed Dose moves: light, on the points of its toes, all of it bent round the bottle. It is quick to strike and
 * slow to close its ribs again. Metres and radians; its left is +x. The seconds are those of the rules.
 */

type Three = readonly [number, number, number];
type Foot = readonly [aside: number, ahead: number, up: number, roll: number];
interface Stance {
  /** Its hips away from where they are modelled, and how each part of its back is bent on the one below. */
  at: Three;
  lean: Three;
  belly: Three;
  chest: Three;
  head: Three;
  jaw: readonly [number];
  footL: Foot;
  footR: Foot;
  /** Where a wrist is, where its elbow points and what the blade points at: as the breast is modelled, or over the ground as far as `floor` says. */
  handL: Three;
  handR: Three;
  elbowL: Three;
  elbowR: Three;
  tipL: Three;
  tipR: Three;
  floor: readonly [left: number, right: number];
  /** How far its ribs stand open, and where the bottle is beside its place in the breast. */
  ribs: readonly [number];
  heart: Three;
  /** How far its strips are blown back, how far out all round, and how much they beat. */
  wind: Three;
}
type Key = readonly [second: number, stance: Stance, how?: "hit"];
const NAMES = ["at", "lean", "belly", "chest", "head", "jaw", "footL", "footR", "handL", "handR", "elbowL", "elbowR", "tipL", "tipR", "floor", "ribs", "heart", "wind"] as const;
/** Its hips lead; hands, head and what hangs on it come after, in seconds. */
const LEADS: Readonly<Partial<Record<(typeof NAMES)[number], number>>> = { at: 0.05, lean: 0.05, belly: 0.035, chest: 0.02, head: -0.04, jaw: -0.05, tipL: -0.025, tipR: -0.025, wind: -0.08 };

/** Curves through the keys that never swing beyond them; into a "hit" it runs at full speed and stops. */
function curve(keys: readonly Key[], name: (typeof NAMES)[number], i: number, t: number): number {
  const v = (k: number): number => keys[k]![1][name][i]!;
  const next = keys.findIndex(([when]) => when > t);
  if (next === 0) return v(0);
  if (next < 0) return v(keys.length - 1);
  const slope = (k: number): number => (v(k + 1) - v(k)) / (keys[k + 1]![0] - keys[k]![0]);
  const pass = (k: number): number => {
    if (k === 0 || k === keys.length - 1) return 0;
    const [a, b] = [slope(k - 1), slope(k)];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const [from, to] = [next - 1, next];
  const h = keys[to]![0] - keys[from]![0];
  const k = (t - keys[from]![0]) / h;
  const [k2, k3] = [k * k, k * k * k];
  const leaves = keys[from]![2] === "hit" ? 0 : pass(from);
  const enters = keys[to]![2] === "hit" ? slope(from) * 2 : pass(to);
  return v(from) * (2 * k3 - 3 * k2 + 1) + leaves * h * (k3 - 2 * k2 + k) + v(to) * (3 * k2 - 2 * k3) + enters * h * (k3 - k2);
}
function between(keys: readonly Key[], t: number): Stance {
  const free = smooth(0, 0.15, t);
  return Object.fromEntries(NAMES.map((name) => [name, keys[0]![1][name].map((_, i) => curve(keys, name, i, Math.max(0, t + (LEADS[name] ?? 0) * free)))])) as unknown as Stance;
}
const mix = (a: Stance, b: Stance, k: number): Stance => Object.fromEntries(NAMES.map((name) => [name, a[name].map((v, i) => lerp(v, b[name][i]!, k))])) as unknown as Stance;
const from = (base: Stance, over: Partial<Stance>): Stance => ({ ...base, ...over });
const flip = ([x, y, z]: Three): Three => [-x, y, z];
/** The same for both arms. */
const both = (hand: Three, tip: Three, elbow: Three = [1.1, 1.7, -0.7]): Partial<Stance> => ({ handL: hand, handR: flip(hand), tipL: tip, tipR: flip(tip), elbowL: elbow, elbowR: flip(elbow) });

// ---------- From a stance to the bones ----------

const LEG = 1.24;
const [UP, REST] = [new Vector3(0, 1, 0), new Vector3(...BLADE.way).normalize()];
const DOWN = new Vector3(0, -1, 0);
const HANG = new Map(TAILS.map(({ name, at, out, long }) => [name, { at, out: new Vector3(out[0], 0, out[1]).normalize(), long }]));
const place = new Matrix4();

function face(rig: Rig, bone: string, parent: string, to: Quaternion): void {
  const carried = new Quaternion().setFromRotationMatrix(rig.world(parent, place));
  rig.turns[rig.at(bone)]!.copy(carried.invert().multiply(to));
}
/** A direction of that length from a height that does not go into the ground. */
function above(way: Vector3, high: number, long: number): Vector3 {
  way.normalize();
  const most = Math.max(-0.2, high - 0.025) / long;
  if (-way.y <= most) return way;
  const flat = Math.hypot(way.x, way.z) || 1e-6;
  const wide = Math.sqrt(Math.max(0, 1 - most * most));
  return way.set((way.x / flat) * wide, -most, (way.z / flat) * wide);
}

function take(rig: Rig, p: Stance, time: number): void {
  const turn = new Quaternion();
  const feet = ([["L", 1, p.footL], ["R", -1, p.footR]] as const).map(([side, way, [aside, ahead, up, roll]]) => {
    // It rolls over the point of its toes.
    const [y, z] = [ANKLE[1], -0.2];
    return { side, way, roll, at: [way * (ANKLE[0] + aside), up + y * Math.cos(roll) - z * Math.sin(roll), ahead + 0.12 + y * Math.sin(roll) + z * Math.cos(roll)] as [number, number, number] };
  });
  rig.turn("d-hips", ...p.lean).move("d-hips", ...p.at);
  let low = p.at[1];
  for (let round = 0; round < 3; round++) for (const { side, at } of feet) {
    const hip = rig.point("d-hips", [HIP[0] * (side === "L" ? 1 : -1), HIP[1], HIP[2]]);
    const flat = Math.hypot(hip[0] - at[0], hip[2] - at[2]);
    low -= Math.max(0, hip[1] - at[1] - Math.sqrt(Math.max(0.03, LEG * LEG - flat * flat)));
    rig.move("d-hips", p.at[0], low, p.at[2]);
  }
  rig.turn("d-belly", ...p.belly).turn("d-chest", ...p.chest).turn("d-head", ...p.head).turn("d-jaw", p.jaw[0] * 0.7);
  for (const { side, way, roll, at } of feet) {
    const hip = rig.point("d-hips", [HIP[0] * way, HIP[1], HIP[2]]);
    rig.reach(`d-thigh${side}`, `d-shin${side}`, [ANKLE[0] * way, ANKLE[1], ANKLE[2]], at, [hip[0] + way * 0.5, (hip[1] + at[1]) / 2, Math.max(hip[2], at[2]) + 3]);
    // A knee does not go into the ground either.
    const knee = rig.point(`d-shin${side}`, [KNEE[0] * way, KNEE[1], KNEE[2]]);
    if (knee[1] < 0.07) rig.reach(`d-thigh${side}`, `d-shin${side}`, [ANKLE[0] * way, ANKLE[1], ANKLE[2]], at, [hip[0] + way * 3, hip[1] + 1.5, hip[2] + 1.5]);
    face(rig, `d-foot${side}`, `d-shin${side}`, turn.setFromEuler(new Euler(roll, way * 0.12, 0, "YXZ")));
  }
  for (const [i, [side, way, hand, elbow, tip]] of ([["L", 1, p.handL, p.elbowL, p.tipL], ["R", -1, p.handR, p.elbowR, p.tipR]] as const).entries()) {
    const world = (q: Three): [number, number, number] => {
      const held = rig.point("d-chest", q);
      return [0, 1, 2].map((k) => lerp(held[k]!, q[k]!, p.floor[i]!)) as [number, number, number];
    };
    const [to, aim] = [world(hand), world(tip)];
    to[1] = Math.max(0.1, to[1]);
    rig.reach(`d-arm${side}`, `d-fore${side}`, [WRIST[0] * way, WRIST[1], WRIST[2]], to, rig.point("d-chest", elbow));
    const wrist = rig.point(`d-hand${side}`, [WRIST[0] * way, WRIST[1], WRIST[2]]);
    const points = above(new Vector3(aim[0] - wrist[0], aim[1] - wrist[1], aim[2] - wrist[2]), wrist[1], BLADE.long);
    // The edge of a blade looks up and ahead: turned about its own length until it does.
    const swing = new Quaternion().setFromUnitVectors(REST, points);
    const edge = new Vector3(0, 0.17, 0.985).applyQuaternion(swing);
    const wanted = new Vector3(0, 0.8, 0.6).addScaledVector(points, -points.dot(new Vector3(0, 0.8, 0.6)));
    if (wanted.lengthSq() > 0.02) {
      wanted.normalize();
      swing.premultiply(new Quaternion().setFromAxisAngle(points, Math.atan2(points.dot(edge.clone().cross(wanted)), edge.dot(wanted)) * 0.85));
    }
    face(rig, `d-hand${side}`, `d-fore${side}`, swing);
    // Like the doors of a cupboard.
    rig.turn(`d-ribs${side}`, -0.12 * p.ribs[0], way * 1.25 * p.ribs[0], way * 0.1 * p.ribs[0]);
  }
  const [back, wide, beats] = p.wind;
  for (const { name, on } of TAILS) {
    const { at, out, long } = HANG.get(name)!;
    const own = Number(name);
    const hang = (more: number, late: number): Vector3 => {
      const wave = (0.09 + 0.2 * beats) * Math.sin(time * (3 + beats * 7) + own * 1.9 - late);
      return new Vector3(0, -1, 0).addScaledVector(out, 0.12 + wide * more + wave).add(new Vector3(0.12 * Math.sin(time * 2.1 + own - late), wide * 0.6, -back * more));
    };
    const high = rig.point(`d-tail${name}`, at)[1];
    const first = above(hang(0.9, 0), high, long * 0.48);
    face(rig, `d-tail${name}`, on, turn.setFromUnitVectors(DOWN, first));
    const second = above(hang(1.25, 0.9), high + first.y * long * 0.48, long * 0.52);
    face(rig, `d-end${name}`, `d-tail${name}`, turn.setFromUnitVectors(DOWN, second));
  }
  // The bottle keeps its place in the breast but stands nearly upright, and swings a little on its own.
  const heart = rig.point("d-chest", [HEART[0] + p.heart[0], HEART[1] + p.heart[1], HEART[2] + p.heart[2]]);
  const chest = new Vector3(0, 1, 0).applyQuaternion(new Quaternion().setFromRotationMatrix(rig.world("d-chest", place)));
  rig.move("d-bottle", heart[0] - HEART[0], heart[1] - HEART[1] + 0.012 * Math.sin(time * 2.7), heart[2] - HEART[2]);
  rig.turns[rig.at("d-bottle")]!.setFromUnitVectors(UP, chest.lerp(UP, 0.55).normalize()).multiply(new Quaternion().setFromEuler(new Euler(0.05 * Math.sin(time * 3.1), 0, 0.07 * Math.sin(time * 2.3))));
  rig.turn("d-ticket", 0.12 * Math.sin(time * 4.1) - 0.3 * back, 0.3 * Math.sin(time * 1.7), 0.14 * Math.sin(time * 3.3));
}

// ---------- What it does ----------

/** Stooped, its blades crossed under the bottle like the arms of somebody who carries a child. */
const GUARD: Stance = {
  at: [0, -0.16, -0.04], lean: [0.16, 0, 0], belly: [0.14, 0, 0], chest: [0.16, 0, 0], head: [-0.24, 0, 0], jaw: [0.05],
  footL: [0.03, 0.2, 0, 0.12], footR: [0.03, -0.24, 0, 0.5],
  ...both([0.27, 1.74, 0.44], [-0.32, 1.42, 1.0], [1.1, 1.5, -0.5]) as Pick<Stance, "handL" | "handR" | "tipL" | "tipR" | "elbowL" | "elbowR">,
  floor: [0, 0], ribs: [0.12], heart: [0, 0, 0], wind: [0.08, 0, 0],
};
/** Worn out after an attack: its arms hang, its ribs stand wide open. */
const OPEN: Stance = from(GUARD, {
  at: [0, -0.42, -0.06], lean: [0.02, 0, 0], belly: [-0.05, 0, 0], chest: [-0.12, 0, 0], head: [0.12, 0, 0.12], jaw: [0.6],
  footL: [0.08, 0.3, 0, 0.15], footR: [0.06, -0.42, 0, 0.7], ...both([0.62, 1.52, 0.02], [0.86, 0.7, 0.45], [1.3, 2, -0.5]), ribs: [1], heart: [0, 0, 0.07],
});

const dispense = ((): readonly Key[] => {
  const { dark, light, lunges, arrives, opens, seconds } = DISPENSE;
  const gather = from(GUARD, {
    at: [0, -0.52, -0.16], lean: [0.42, 0, 0], belly: [0.12, 0, 0], chest: [0.1, 0, 0], head: [-0.42, 0, 0], jaw: [0.4], footL: [0.08, 0.34, 0, 0.1], footR: [0.08, -0.5, 0, 0.8],
    ...both([-0.13, 2.0, 0.62], [-0.72, 2.55, 0.9], [1.3, 1.9, 0]), wind: [0.05, 0.1, 0.1],
  });
  const lance = from(GUARD, {
    at: [0, -0.36, 0.42], lean: [1.02, 0, 0], belly: [0.12, 0, 0], chest: [0.08, 0, 0], head: [-0.86, 0, 0], jaw: [1], footL: [-0.02, -0.5, 0.06, 1.1], footR: [-0.02, -0.72, 0.2, 1.3],
    ...both([0.05, 3.32, 0.34], [0, 4.4, 0.62], [0.9, 2.5, -0.8]), ribs: [0], wind: [2.6, 0, 1],
  });
  return [
    [0, GUARD],
    // One arm goes up to where the light is, and closes.
    [0.32, from(GUARD, { at: [0, -0.02, -0.06], lean: [-0.04, 0, 0], belly: [-0.06, 0, 0], chest: [-0.12, 0.16, 0.08], head: [-0.42, 0, 0], jaw: [0.5], footL: [0, 0.12, 0, 0.5], footR: [0, -0.14, 0, 0.6], handR: [-0.42, 3.3, 0.24], tipR: [-0.3, 4.2, 0.5], elbowR: [-1.5, 2.6, 0], handL: [0.62, 1.62, 0.1], tipL: [0.95, 0.9, 0.3], ribs: [0.3], wind: [0, 0.25, 0.3] })],
    [dark - 0.1, from(GUARD, { at: [0, 0, -0.06], lean: [-0.06, 0, 0], belly: [-0.06, 0, 0], chest: [-0.14, 0.2, 0.1], head: [-0.5, 0, 0], jaw: [0.9], footL: [0, 0.12, 0, 0.6], footR: [0, -0.14, 0, 0.7], handR: [-0.4, 3.36, 0.24], tipR: [-0.36, 4.3, 0.3], elbowR: [-1.5, 2.6, 0], handL: [0.64, 1.6, 0.1], tipL: [1, 0.9, 0.3], ribs: [0.3], wind: [0, 0.3, 0.6] })],
    [dark + 0.05, from(GUARD, { at: [0, -0.4, 0], lean: [0.5, 0, 0], handR: [-0.4, 1.9, 0.5], tipR: [-0.6, 1.4, 1.2], wind: [0.5, 0, 0.4] }), "hit"],
    [light, from(gather, { at: [0, -0.46, -0.24] })],
    [light + 0.25, gather],
    [lunges - 0.12, from(gather, { at: [0, -0.6, -0.3], lean: [0.5, 0, 0], ...both([-0.17, 1.95, 0.5], [-0.8, 2.5, 0.7], [1.3, 1.9, 0]) })],
    [lunges + 0.08, lance, "hit"],
    [arrives, lance],
    [opens, from(GUARD, { at: [0, -0.52, 0.1], lean: [0.55, 0, 0], belly: [0.15, 0, 0], chest: [0.15, 0, 0], head: [-0.4, 0, 0], footL: [0.1, 0.4, 0, 0.1], footR: [0.08, -0.6, 0, 0.9], ...both([0.3, 0.72, 0.95], [0.42, 0.02, 1.5]), floor: [1, 1], ribs: [0.4], wind: [-0.4, 0.1, 0.3] })],
    [opens + 0.3, OPEN],
    [seconds - 0.55, from(OPEN, { at: [0.02, -0.44, -0.06], chest: [-0.06, 0.05, 0.02], head: [0.2, 0.06, -0.08] })],
    [seconds, GUARD],
  ];
})();

const ampoules = ((): readonly Key[] => {
  const { shows, throws, seconds } = AMPOULES;
  const drawn = from(GUARD, {
    at: [0, -0.2, -0.16], lean: [0, -0.2, 0], belly: [-0.02, -0.22, 0], chest: [-0.04, -0.4, -0.08], head: [-0.06, 0.72, 0], jaw: [0.2], footL: [0.04, 0.3, 0, 0.05], footR: [0.1, -0.36, 0, 0.35],
    handR: [-0.66, 2.62, -0.42], elbowR: [-1.4, 3.0, 0.2], tipR: [-0.52, 3.5, -0.2], handL: [0.44, 2.02, 0.86], tipL: [0.3, 2.1, 1.9], elbowL: [1.2, 1.7, 0.2], ribs: [0.2], wind: [0.05, 0.1, 0.1],
  });
  return [
    [0, GUARD],
    [shows, drawn],
    [throws - 0.1, from(drawn, { at: [0, -0.26, -0.22], chest: [-0.08, -0.5, -0.1], head: [-0.04, 0.84, 0], handR: [-0.7, 2.6, -0.5], tipR: [-0.6, 3.5, -0.4] })],
    // From behind its ear down and forward, low past the knee.
    [throws + 0.05, from(GUARD, { at: [0, -0.34, 0.2], lean: [0.2, 0.15, 0], belly: [0.14, 0.18, 0], chest: [0.12, 0.35, 0.06], head: [-0.3, -0.5, 0], jaw: [0.8], footL: [0.04, 0.42, 0, 0], footR: [0.02, -0.42, 0, 0.9], handR: [-0.1, 1.86, 0.98], tipR: [0.4, 1.8, 1.8], elbowR: [-1.4, 1.4, 0.2], handL: [0.6, 1.7, -0.3], tipL: [0.95, 1.2, -0.9], ribs: [0.2], wind: [0.6, 0, 0.5] }), "hit"],
    [throws + 0.25, from(GUARD, { at: [0, -0.4, 0.14], lean: [0.16, 0.2, 0], belly: [0.1, 0.2, 0], chest: [0.1, 0.4, 0.06], head: [-0.2, -0.6, 0], jaw: [0.7], footL: [0.04, 0.42, 0, 0], footR: [0.02, -0.42, 0, 0.9], handR: [0.24, 1.7, 0.82], tipR: [0.95, 1.5, 1.2], elbowR: [-1.2, 1.4, 0.4], handL: [0.62, 1.7, -0.2], tipL: [0.95, 1.1, -0.7], ribs: [0.5], wind: [0, 0.1, 0.2] })],
    [throws + 0.5, OPEN],
    [seconds - 0.4, from(OPEN, { head: [0.18, 0.1, -0.05] })],
    [seconds, GUARD],
  ];
})();

const shears = ((): readonly Key[] => {
  const { closes, springs: [leaves, lands], seconds } = SHEARS;
  const wide = from(GUARD, {
    at: [0, -0.06, -0.12], lean: [-0.02, 0, 0], belly: [-0.08, 0, 0], chest: [-0.16, 0, 0], head: [0.06, 0, 0], jaw: [0.7], footL: [0.04, 0.26, 0, 0.2], footR: [0.04, -0.28, 0, 0.6],
    ...both([1.02, 2.72, 0.12], [1.42, 3.4, 0.7], [1.2, 2, -0.9]), ribs: [0.35], wind: [0, 0.35, 0.3],
  });
  const shut = from(GUARD, {
    at: [0, -0.3, 0.42], lean: [0.34, 0, 0], belly: [0.12, 0, 0], chest: [0.08, 0, 0], head: [-0.42, 0, 0], jaw: [1], footL: [0.04, 0.5, 0, 0], footR: [0.02, -0.36, 0, 0.9],
    ...both([0.0, 2.72, 1.05], [-0.5, 3.15, 1.8], [1.3, 2.2, 0.2]), ribs: [0], wind: [0.9, 0, 0.5],
  });
  return [
    [0, GUARD],
    [0.36, wide],
    [closes - 0.13, from(wide, { at: [0, -0.02, -0.2], chest: [-0.24, 0, 0], ...both([1.0, 2.78, -0.08], [1.5, 3.5, 0.3], [1.2, 2, -0.9]) })],
    [closes, shut, "hit"],
    [leaves - 0.02, from(shut, { ...both([-0.1, 2.6, 1.05], [-0.75, 2.9, 1.65], [1.3, 2.2, 0.2]) })],
    // It springs away from him, all of it drawn up.
    [(leaves + lands) / 2, from(GUARD, { at: [0, -0.1, -0.1], lean: [0.3, 0, 0], belly: [0.2, 0, 0], chest: [0.1, 0, 0], footL: [0.04, 0.3, 0.26, 0.5], footR: [0.04, 0.05, 0.34, 0.7], ...both([0.5, 1.9, 0.7], [0.6, 1.8, 1.6]), wind: [-1.1, 0.2, 0.5] })],
    [lands, from(GUARD, { at: [0, -0.56, -0.05], lean: [0.45, 0, 0], belly: [0.16, 0, 0], chest: [0.1, 0, 0], footL: [0.1, 0.36, 0, 0.1], footR: [0.1, -0.4, 0, 0.8], ...both([0.56, 0.6, 0.7], [0.72, 0.02, 1.4]), floor: [1, 1], wind: [-0.4, 0.2, 0.4] })],
    [lands + 0.32, OPEN],
    [seconds - 0.4, from(OPEN, { head: [0.2, -0.1, -0.08] })],
    [seconds, GUARD],
  ];
})();

const BALL = from(GUARD, {
  at: [0, -0.74, -0.04], lean: [0.42, 0, 0], belly: [0.42, 0, 0], chest: [0.42, 0, 0], head: [-0.35, 0, 0], footL: [0.02, 0.12, 0, 0.35], footR: [0.02, -0.12, 0, 0.6],
  ...both([-0.14, 1.86, 0.4], [-0.5, 2.6, 0.0], [1, 1.5, 0.4]), ribs: [0], wind: [0, 0, 0],
});
const overdose = ((): readonly Key[] => {
  const { bursts, seconds } = OVERDOSE;
  const star = from(GUARD, {
    at: [0, 0.02, 0], lean: [-0.08, 0, 0], belly: [-0.16, 0, 0], chest: [-0.3, 0, 0], head: [-0.5, 0, 0], jaw: [1], footL: [0.1, 0.1, 0, 0.7], footR: [0.1, -0.1, 0, 0.7],
    ...both([1.24, 2.86, 0.02], [2.1, 3.3, 0.1], [1.2, 2.2, -0.9]), ribs: [1], heart: [0, 0.03, 0.06], wind: [0, 3, 1],
  });
  return [
    [0, GUARD],
    [0.4, BALL],
    // It winds itself up, tighter and tighter.
    [bursts - 0.12, from(BALL, { at: [0, -0.84, -0.06], lean: [0.44, -0.5, 0], belly: [0.44, -0.3, 0], chest: [0.44, -0.3, 0], wind: [0, 0.1, 1] })],
    [bursts + 0.06, star, "hit"],
    [bursts + 0.35, from(star, { at: [0, -0.02, 0], wind: [0, 2, 0.8] })],
    [bursts + 0.75, from(OPEN, { at: [0, -0.62, -0.05], footR: [0.06, -0.5, 0, 1.1], head: [0.4, 0, 0.1], wind: [0, 0.5, 0.2] })],
    [seconds - 0.5, from(OPEN, { at: [0, -0.6, -0.05], footR: [0.06, -0.5, 0, 1.1], head: [0.3, 0.08, -0.05] })],
    [seconds, GUARD],
  ];
})();

const HURT = from(GUARD, {
  at: [0, -0.06, -0.2], lean: [-0.2, 0, 0], belly: [-0.2, 0, 0], chest: [-0.34, 0.15, 0.06], head: [-0.42, 0.2, 0.1], jaw: [1], footL: [0.05, 0.24, 0.1, 0], footR: [0.08, -0.34, 0, 0.3],
  handL: [0.95, 2.7, 0.3], tipL: [1.5, 3.3, 0.6], elbowL: [1.4, 2, -0.6], handR: [-0.9, 2.5, 0.2], tipR: [-1.5, 3, 0.3], elbowR: [-1.4, 2, -0.6], ribs: [0.8], heart: [0, 0, 0.08], wind: [-0.8, 0.5, 0.8],
});
const KNEELS = from(OPEN, {
  at: [0, -0.72, -0.02], lean: [0.16, 0, 0], belly: [0.05, 0, 0], chest: [-0.04, 0, 0], head: [0.36, 0, 0.1], footL: [0.1, 0.36, 0, 0], footR: [0.08, -0.56, 0, 1.2],
  handL: [0.72, 0.8, 0.5], tipL: [0.9, 0, 0.72], handR: [-0.74, 0.8, 0.46], tipR: [-0.98, 0, 0.62], floor: [1, 1], ribs: [1],
});
const stagger: readonly Key[] = [
  [0, from(GUARD, { ribs: [0.5] })],
  [0.13, HURT, "hit"],
  [0.42, from(HURT, { at: [0.05, -0.3, -0.26], lean: [-0.02, 0, 0.08], chest: [-0.12, 0.1, 0.1], ribs: [1], wind: [0, 0.2, 0.4] })],
  [0.72, KNEELS],
  [1.15, from(KNEELS, { at: [0, -0.68, -0.02], chest: [0.02, 0.04, 0.02], head: [0.46, 0.08, -0.06] })],
  [1.6, from(KNEELS, { chest: [-0.06, -0.03, 0], head: [0.36, -0.08, 0.08] })],
  [2.1, from(KNEELS, { at: [0, -0.66, -0.02], head: [0.1, 0, 0] })],
  [2.45, from(GUARD, { at: [0, -0.36, 0], lean: [0.3, 0, 0], ...both([0.5, 1.6, 0.4], [0.4, 0.9, 0.9]), ribs: [0.6] })],
  [DOSE.stagger, GUARD],
];

/** When it holds the bottle out to him, when it lets go of itself, and when it has gone. */
export const DOSE_DEATH = { offers: 1.15, lets: 2.1, lies: 2.75, burns: 2.9, seconds: 4.4 } as const;
const OFFERS = from(KNEELS, {
  at: [0, -0.74, 0], lean: [0.26, 0, 0], belly: [0.1, 0, 0], chest: [0.04, 0, 0], head: [0.5, 0, 0], jaw: [0.1], ...both([0.2, 1.86, 0.72], [0.02, 1.86, 1.5], [1.1, 1.4, 0.2]), floor: [0, 0], ribs: [1], heart: [0, 0.1, 0.6],
});
const death: readonly Key[] = [
  [0, from(GUARD, { ribs: [0.6] })],
  [0.14, HURT, "hit"],
  [0.55, from(KNEELS, { at: [0, -0.5, -0.05], ...both([0.2, 1.86, 0.3], [-0.1, 2.0, 1.0], [1.1, 1.4, 0]), floor: [0, 0], head: [0.5, 0, 0] })],
  [DOSE_DEATH.offers, OFFERS],
  // It looks at him once more.
  [DOSE_DEATH.offers + 0.45, from(OFFERS, { head: [-0.1, 0, 0.12] })],
  [DOSE_DEATH.lets, from(OFFERS, { head: [0.1, 0, 0.2] })],
  [DOSE_DEATH.lies, from(OFFERS, { at: [0, -1.12, -0.3], lean: [0.9, 0, 0.1], belly: [0.5, 0, 0.1], chest: [0.4, 0, 0], head: [0.5, 0, 0.3], footL: [0.2, 0.3, 0, 0], footR: [0.2, -0.7, 0, 1.4], ...both([0.5, 0.12, 0.5], [0.8, 0.02, 1.3]), floor: [1, 1], wind: [0, 0.6, 0] })],
  [DOSE_DEATH.seconds, from(OFFERS, { at: [0, -1.14, -0.3], lean: [0.95, 0, 0.1], belly: [0.5, 0, 0.1], chest: [0.4, 0, 0], head: [0.5, 0, 0.3], footL: [0.2, 0.3, 0, 0], footR: [0.2, -0.7, 0, 1.4], ...both([0.5, 0.12, 0.5], [0.8, 0.02, 1.3]), floor: [1, 1], wind: [0, 0.6, 0] })],
];

/** Out of the heap of its boxes: a ball of foil round the bottle that unfolds upwards. */
export const UNFOLDS = { seconds: 1.4, comes: 0.42 } as const;
const shows: readonly Key[] = [
  [0, from(BALL, { at: [0, -0.8, 0] })],
  [0.4, from(BALL, { at: [0, -0.7, 0] })],
  [0.72, from(GUARD, { at: [0, 0, -0.04], lean: [-0.05, 0, 0], belly: [-0.1, 0, 0], chest: [-0.2, 0, 0], head: [-0.46, 0, 0], jaw: [1], footL: [0, 0.08, 0, 0.5], footR: [0, -0.1, 0, 0.6], ...both([1.0, 2.7, 0.1], [1.7, 3.3, 0.3], [1.2, 2.1, -0.9]), ribs: [0.7], wind: [0, 1.8, 0.8] })],
  [1.0, from(GUARD, { at: [0, -0.04, -0.04], lean: [0, 0, 0], belly: [-0.04, 0, 0], chest: [-0.1, 0, 0], head: [-0.2, 0, 0], jaw: [0.6], footL: [0, 0.1, 0, 0.4], footR: [0, -0.12, 0, 0.6], ...both([0.95, 2.4, 0.3], [1.3, 2.4, 1.2], [1.2, 2.1, -0.9]), ribs: [0.5], wind: [0, 0.7, 0.4] })],
  [UNFOLDS.seconds, GUARD],
];

// ---------- On its feet ----------

const share = (v: number): number => v - Math.floor(v);
/** Metres to one round of both feet, and the share of it for which a foot is on the ground. */
export const DOSE_WALK = { stride: 2.2, down: 0.42, lands: 0.44, high: 0.34 } as const;
function footOf(k: number): readonly [ahead: number, up: number, roll: number] {
  const { stride, down, lands, high } = DOSE_WALK;
  if (k < down) return [lands - stride * k, 0, 0.25 + 0.75 * smooth(0.4, 1, k / down)];
  const s = (k - down) / (1 - down);
  return [lerp(lands - stride * down, lands, s * s * (3 - 2 * s)), high * Math.sin(Math.PI * s), lerp(1, 0.25, smooth(0.1, 0.8, s))];
}
/** It runs bent low, its blades behind it like folded wings, the bottle always at the same height. */
function running({ way, seed, speed }: Moment): Stance {
  const phase = share(way / DOSE_WALK.stride + seed * 0.37);
  const fast = Math.hypot(speed.ahead, speed.left);
  const [dz, dx] = fast > 0.05 ? [speed.ahead / fast, speed.left / fast] : [1, 0];
  const foot = (k: number, side: number): Foot => {
    const [on, up, roll] = footOf(share(k));
    return [on * dx * side - 0.03, on * dz, up, roll];
  };
  const swing = Math.sin(phase * Math.PI * 2);
  const bob = Math.cos((phase * 2 - 0.1) * Math.PI * 2);
  const k = smooth(1, 5, fast);
  const arm = (side: number): readonly [Three, Three, Three] => {
    const s = swing * side;
    return [[(0.56 + 0.05 * s) * side, 1.86 - 0.06 * s, lerp(-0.12, -0.36, k) + 0.12 * s], [(0.82 + 0.1 * k) * side, lerp(1.2, 1.55, k), lerp(-0.6, -1.3, k) + 0.1 * s], [1.4 * side, 2.3, -0.4]];
  };
  const [left, right] = [arm(1), arm(-1)];
  return from(GUARD, {
    at: [0, -0.22 - 0.08 * k + 0.035 * bob, 0], lean: [(0.24 + 0.22 * k) * dz, 0.12 * swing, -0.16 * dx * k], belly: [0.12, -0.08 * swing, 0], chest: [0.1, -0.16 * swing, 0], head: [-0.26 - 0.2 * k, 0.12 * swing, 0.05 * bob], jaw: [0.15 + 0.3 * k],
    footL: foot(phase, 1), footR: foot(phase + 0.5, -1), handL: left[0], tipL: left[1], elbowL: left[2], handR: right[0], tipR: right[1], elbowR: right[2],
    ribs: [0.22], wind: [(0.5 + 1.3 * k) * dz, 0.1, 0.3 + 0.5 * k],
  });
}
/** It stands on its toes and never quite still: it breathes in jerks, and its head ticks from one side to the other. */
const DOSE_STANDS = 4;
function standing(t: number): Stance {
  const round = (t / DOSE_STANDS) * Math.PI * 2;
  const air = Math.sin(round * 2);
  const ticks = [[0.4, 0.3], [1.1, -0.22], [1.3, -0.4], [2.3, 0.1], [2.9, 0.34], [3.5, 0]] as const;
  let look = 0;
  for (const [i, [at, to]] of ticks.entries()) look = lerp(look, to, smooth(at, at + (i % 2 ? 0.08 : 0.14), t));
  return from(GUARD, {
    at: [0.03 * Math.sin(round), -0.16 + 0.02 * air, -0.04], belly: [0.14 - 0.03 * air, 0, 0], chest: [0.16 - 0.04 * air, 0.05 * Math.sin(round), 0.02 * Math.sin(round)], head: [-0.24 + 0.03 * air, look, look * 0.55],
    ribs: [0.14 + 0.07 * air], jaw: [0.08 + 0.08 * air], handL: [0.27, 1.74 + 0.02 * air, 0.44], handR: [-0.27, 1.74 + 0.025 * air, 0.44],
  });
}

const KEYS: Readonly<Record<string, readonly Key[]>> = { dispense, ampoules, shears, overdose, "dose-stagger": stagger, death, shows };
export const DOSE_ACTS: Readonly<Record<string, Act>> = {
  "dose-idle": { seconds: DOSE_STANDS, loops: true },
  "dose-walk": { seconds: DOSE_WALK.stride / DOSE.speed, loops: true },
  "dose-stagger": { seconds: DOSE.stagger, loops: false },
  dispense: { seconds: DISPENSE.seconds, loops: false }, ampoules: { seconds: AMPOULES.seconds, loops: false }, shears: { seconds: SHEARS.seconds, loops: false }, overdose: { seconds: OVERDOSE.seconds, loops: false },
  shows: { seconds: UNFOLDS.seconds, loops: false }, death: { seconds: DOSE_DEATH.seconds, loops: false },
};
/** Every bone of it that hangs on nothing. */
const ROOTS = DOSE_BONES.filter(({ parent }) => !parent);
const AT = new Map(ROOTS.map(({ name, at }) => [name, at]));
/** Folds it up to nothing at a place: that is how it is while there are still boxes round it. */
export function away(rig: Rig, at: Vec3): void {
  for (const { name } of ROOTS) {
    const own = AT.get(name)!;
    rig.size(name, 1e-4).move(name, at[0] - own[0], at[1] - own[1], at[2] - own[2]);
  }
}

export function poseDose(rig: Rig, act: string, t: number, moment: Moment): void {
  const keys = KEYS[act];
  let p = act === "dose-walk" ? running(moment) : keys ? between(keys, t) : standing(t);
  if (act === "dispense" && t > DISPENSE.dark && t < DISPENSE.light + 0.1) {
    const k = smooth(DISPENSE.dark, DISPENSE.dark + 0.12, t) * (1 - smooth(DISPENSE.light - 0.12, DISPENSE.light + 0.08, t));
    p = mix(p, running({ ...moment, speed: Math.hypot(moment.speed.ahead, moment.speed.left) > 1 ? moment.speed : { ahead: DISPENSE.runs, left: 0 } }), k);
  }
  // Wound up, it shivers.
  const strain = act === "overdose" ? smooth(0.5, OVERDOSE.bursts, t) * (t < OVERDOSE.bursts ? 1 : 0) : act === "dispense" ? 0.5 * smooth(DISPENSE.light + 0.2, DISPENSE.lunges, t) * (t < DISPENSE.lunges ? 1 : 0) : 0;
  const shake = strain * 0.05 * Math.sin(moment.time * 47);
  take(rig, strain > 0 ? { ...p, chest: [p.chest[0] + shake, p.chest[1] + shake, p.chest[2]], head: [p.head[0] - shake, p.head[1], p.head[2] + shake] } : p, moment.time);
  if (act === "shows") {
    const grown = Math.max(1e-4, smooth(0.04, UNFOLDS.comes, t));
    rig.size("d-hips", grown);
  }
  if (act === "death" && t > DOSE_DEATH.lets) {
    // The foil sinks down behind it, and the bottle comes to stand on the floor before him.
    const k = smooth(DOSE_DEATH.lets, DOSE_DEATH.lies, t);
    rig.size("d-hips", 1, lerp(1, 0.55, k), 1);
    const own = rig.moves[rig.at("d-bottle")]!;
    const fallen = Math.max(0.2 - HEART[1], own.y - 9 * (t - DOSE_DEATH.lets) ** 2);
    const since = Math.max(0, t - DOSE_DEATH.lets - Math.sqrt(Math.max(0, own.y - (0.2 - HEART[1])) / 9));
    own.set(lerp(own.x, 0, k), fallen + 0.1 * Math.abs(Math.sin(since * 10)) * Math.exp(-6 * since) * (since > 0 ? 1 : 0), lerp(own.z, 0.95 - HEART[2], k));
    rig.turns[rig.at("d-bottle")]!.slerp(new Quaternion().setFromEuler(new Euler(0, 0, 0.35 * Math.exp(-3 * since) * Math.sin(since * 13))), k);
  }
}
