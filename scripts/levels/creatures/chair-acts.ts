import { Matrix4, Quaternion, Vector3 } from "three";
import type { World } from "../../../src/levels/world";
import { BREAKS, CANE, CHAIRS, type ChairOwn, HOME, ownPlace, SCRAPE, SIT, SLEEVES, STAB } from "../../../src/levels/foes/chair";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Act, type Creature, type Glow, lerp, type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { share } from "../../arena/creatures/marionette-forms";
import { footOf, type Leg, LEG_NAMES, LEGS, onLeg, SHOULDER, WRIST } from "./chair-shape";

/**
 * How the Empty Chair moves. The body goes through postures; its feet stay where the rules have set them, in the world,
 * and the legs bend to wherever they are. In the workshop there is no world, and the feet follow from the way alone.
 */

type Three = readonly [number, number, number];
interface Posture {
  /** How far the seat is from where it is modelled, and its turn: x bows it forward, y turns it to its left, z tips its left side up. */
  at: Three;
  tilt: Three;
  /** The backrest against the seat. */
  back: Three;
  /** Where a wrist is, from its shoulder: outwards, up, ahead; and how much of that holds against its own weight. */
  L: readonly [out: number, up: number, ahead: number, held: number];
  R: readonly [out: number, up: number, ahead: number, held: number];
  /** The lamp's own swing, to the front and to its left. */
  lamp: readonly [ahead: number, left: number];
}
const CHANNELS = ["at", "tilt", "back", "L", "R", "lamp"] as const;
/** Hips lead; the back follows, then the sleeves, and the lamp last. */
const LATE: Readonly<Record<(typeof CHANNELS)[number], number>> = { at: 0, tilt: 0.015, back: 0.05, L: 0.09, R: 0.1, lamp: 0.12 };

const STAND: Posture = { at: [0, -0.06, 0], tilt: [0, 0, 0], back: [0, 0, 0], L: [0.22, -2.0, 0.2, 0], R: [0.22, -2.0, 0.2, 0], lamp: [0, 0] };
const as = (change: Partial<Posture>, from: Posture = STAND): Posture => ({ ...from, ...change });

/** How it comes to a posture: evenly; at one speed; faster and faster, as a blow does; quickly and then slowly; or past it and back. */
type Way = "even" | "flat" | "hit" | "out" | "over";
const WAYS: Readonly<Record<Way, (k: number) => number>> = {
  even: (k) => k * k * (3 - 2 * k), flat: (k) => k, hit: (k) => k * k, out: (k) => 1 - (1 - k) ** 3,
  over: (k) => 1 - Math.exp(-5.2 * k) * Math.cos(k * 8.6) * (1 - k * k),
};
type Keys = readonly (readonly [second: number, posture: Posture, way?: Way])[];
function at(keys: Keys, t: number, channel: (typeof CHANNELS)[number]): number[] {
  const next = keys.findIndex(([second]) => second > t);
  if (next === 0) return [...keys[0]![1][channel]];
  if (next < 0) return [...keys[keys.length - 1]![1][channel]];
  const [[t0, a], [t1, b, way = "even"]] = [keys[next - 1]!, keys[next]!];
  const k = WAYS[way]((t - t0) / (t1 - t0));
  return a[channel].map((v, i) => lerp(v, b[channel][i]!, k));
}
/** A blow is on time in every part of it: what comes late catches up before it. */
function between(keys: Keys, t: number, blows: readonly number[] = []): Posture {
  const late = blows.reduce((least, second) => Math.min(least, t <= second ? smooth(0, 0.3, second - t) : smooth(0, 0.12, t - second)), 1);
  return Object.fromEntries(CHANNELS.map((name) => [name, at(keys, t - LATE[name] * late, name)])) as unknown as Posture;
}

// ---------- Where the feet are ----------

/** The world it stands in, as `chair-effects.ts` hands it over with every picture; null in the workshop. */
export const stage: { w: World | null } = { w: null };
interface Stand { x: number; up: number; z: number }
type Feet = Record<Leg, Stand>;
interface Known { feet: Feet; stabs: readonly Vec3[]; side: 1 | -1; phase: number }
const known = new Map<number, Known>();

const STRIDE = 2.1;
function live({ seed, way, speed, act, phase: shown = act === BREAKS.act ? 1 : 0 }: Moment): Known {
  const foe = stage.w?.foes.find(({ id, who }) => id === seed && who === "chair");
  if (foe) {
    const { feet, stabs, side, phase } = foe.own as ChairOwn;
    const now: Known = {
      feet: Object.fromEntries(LEG_NAMES.map((leg) => {
        const [x, z] = ownPlace(foe, feet[leg]);
        return [leg, { x, up: feet[leg].up, z }];
      })) as Feet,
      stabs: stabs.map((at): Vec3 => { const [x, z] = ownPlace(foe, at); return [x, at.y - foe.y, z]; }), side, phase,
    };
    known.set(seed, now);
    return now;
  }
  const last = known.get(seed);
  if (last && stage.w) return last;
  const fast = Math.min(1, Math.hypot(speed.ahead, speed.left) / 0.6);
  const feet = Object.fromEntries(LEG_NAMES.map((leg): [Leg, Stand] => {
    const [x, z] = HOME[leg];
    if (act !== "walk") return [leg, { x, up: 0, z }];
    const phase = (((way / STRIDE + (leg === "FL" || leg === "BR" ? 0 : 0.5)) % 1) + 1) % 1;
    // It stands for six tenths of its round, and swings to the front in the rest.
    const swing = smooth(0.6, 1, phase);
    const forth = phase < 0.6 ? STRIDE * (0.3 - phase) : STRIDE * lerp(-0.3, 0.3, swing);
    return [leg, { x, up: phase < 0.6 ? 0 : Math.sin(((phase - 0.6) / 0.4) * Math.PI) * 0.36 * fast, z: z + forth * fast }];
  })) as Feet;
  return { feet, stabs: [], side: 1, phase: shown };
}

// ---------- From a posture to the bones ----------

const UP = new Vector3(0, 1, 0);
const v = ([x, y, z]: Vec3): Vector3 => new Vector3(x, y, z);
const frame = (way: Vector3, side: Vector3): Quaternion => {
  const x = way.clone().normalize();
  const z = side.clone().addScaledVector(x, -side.dot(x)).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, z.clone().cross(x), z));
};
/** Turns a bone so that what was modelled along `was` points along `way`, and does not twist: `side` stays beside it. */
function point(rig: Rig, bone: string, parent: string, was: Vector3, wasSide: Vector3, way: Vector3, side: Vector3): void {
  const carried = new Quaternion().setFromRotationMatrix(rig.world(parent));
  rig.turns[rig.at(bone)]!.copy(carried.invert().multiply(frame(way, side).multiply(frame(was, wasSide).invert())));
}

interface Foot extends Stand {
  /** Which way its last piece points, from the ankle to the tip. Left out: as it stands, a little outwards. */
  way?: Vec3;
}
/**
 * Three pieces in one upright plane. The knee lies above a leg that reaches out, outside of one that hangs and behind one
 * that is raised: always on the same side of the line from hip to foot, so that no piece ever turns about its own length.
 */
export function setLeg(rig: Rig, leg: Leg, foot: Foot): void {
  const { side, front, knee: bend, ankle: joint } = LEGS[leg];
  const [root, knee, ankle, tip] = [onLeg(leg, 0), onLeg(leg, bend), onLeg(leg, joint), footOf(leg)].map(v) as [Vector3, Vector3, Vector3, Vector3];
  const [first, second, last] = [knee.clone().sub(root), ankle.clone().sub(knee), tip.clone().sub(ankle)];
  const hip = v(rig.point("seat", onLeg(leg, 0)));
  const to = new Vector3(foot.x, foot.up + tip.y, foot.z);
  // The way it stands off: from the hip to the foot, but its own diagonal where the foot comes under the body.
  const out = new Vector3(to.x - hip.x, 0, to.z - hip.z);
  const far = out.length();
  const diagonal = new Vector3(side, 0, front).normalize();
  out.normalize().lerp(diagonal, 0.25 + 0.75 * smooth(0.9, 0.3, far)).normalize();
  const spread = Math.hypot(last.x, last.z) / -last.y;
  const way = foot.way ? v(foot.way).normalize() : out.clone().multiplyScalar(spread * smooth(-0.2, 1.1, far)).sub(UP).normalize();
  const gap = to.clone().addScaledVector(way, -last.length()).sub(hip);
  const [p, q] = [first.length(), second.length()];
  const long = Math.min(Math.max(gap.length(), Math.abs(p - q) + 0.02), (p + q) * 0.998);
  gap.normalize();
  const across = out.clone().cross(UP);
  across.addScaledVector(gap, -across.dot(gap)).normalize();
  const along = (p * p - q * q + long * long) / (2 * long);
  const raised = gap.clone().multiplyScalar(along).addScaledVector(across.clone().cross(gap), Math.sqrt(Math.max(0, p * p - along * along)));
  const flat = diagonal.clone().cross(UP);
  point(rig, `thigh${leg}`, "seat", first, flat, raised, across);
  point(rig, `shin${leg}`, `thigh${leg}`, second, flat, gap.multiplyScalar(long).sub(raised), across);
  point(rig, `tip${leg}`, `shin${leg}`, last, flat, way, across);
}

// ---------- What hangs ----------

/**
 * What hangs loose swings after what carries it, and goes on when that has stopped. It is a pendulum, worked out from
 * where its hook was during the last second and a half: `pace` is how fast it swings, `calm` how soon it is quiet again.
 */
const BEAT = 0.045;
const PAST = 32;
/** The end of the skirt does what its upper half did so many beats ago. */
const TRAILS = 2;
function pendulum(pace: number, calm: number): readonly number[] {
  const free = pace * Math.sqrt(1 - calm * calm);
  const answer = (k: number): number => (k <= 0 || k >= PAST ? 0 : (Math.exp(-calm * pace * k * BEAT) * Math.sin(free * k * BEAT) * smooth(PAST, PAST * 0.55, k)) / free);
  return Array.from({ length: PAST + 1 }, (_, k) => (answer(k + 1) - 2 * answer(k) + answer(k - 1)) / BEAT);
}
const [CLOTH, HEM, GLASS] = [pendulum(5.2, 0.3), pendulum(7.5, 0.34), pendulum(4.6, 0.13)];
/** How far something lags behind a hook that was at `was(0)` just now and at `was(k)` k beats ago. */
const lag = (kind: readonly number[], was: (k: number) => number): number => -kind.reduce((sum, much, k) => sum + much * was(k), 0);
interface Drag { sleeves: Vector3; hem: Vector3; tail: Vector3; lamp: readonly [ahead: number, left: number] }
function dragged(of: (t: number) => Posture, t: number): Drag {
  const past = Array.from({ length: PAST + 1 + TRAILS }, (_, k) => of(t - k * BEAT));
  // Where the top of the backrest was, and the hook of the lamp.
  const top: readonly ((k: number) => number)[] = [
    (k) => past[k]!.at[0] - past[k]!.tilt[2] * 1.3, (k) => past[k]!.at[1], (k) => past[k]!.at[2] + (past[k]!.tilt[0] + past[k]!.back[0]) * 1.3,
  ];
  const all = (kind: readonly number[], late = 0): Vector3 => new Vector3(...(top.map((was) => lag(kind, (k) => was(k + late))) as [number, number, number]));
  // Its rod is short: far swings press against the ring under the seat.
  const soft = (x: number): number => 0.42 * Math.tanh((x * 0.55) / 0.42);
  return { sleeves: all(CLOTH), hem: all(HEM), tail: all(HEM, TRAILS), lamp: [soft(lag(GLASS, (k) => past[k]!.at[2])), soft(lag(GLASS, (k) => past[k]!.at[0] + past[k]!.at[1] * 0.12))] };
}

const HANG = 2.02;
function setSleeve(rig: Rig, side: "L" | "R", [out, up, forth, held]: Posture["L"], drag: Vector3, lying: number): void {
  const way = side === "L" ? 1 : -1;
  const mirror = ([x, y, z]: Vec3): Vec3 => [x * way, y, z];
  const from = v(rig.point("coat", mirror(SHOULDER)));
  // An empty sleeve hangs straight down, wherever its shoulder is, and lags behind when that moves.
  const down = new Vector3(way * 0.2, -HANG, 0.16).addScaledVector(drag, 1).setLength(HANG);
  const wish = new Vector3(out * way, up, forth).addScaledVector(drag, 0.35);
  const to = down.lerp(wish, held);
  const goal = from.clone().add(to);
  goal.y = Math.max(goal.y, 0.32);
  rig.reach(`sleeve${side}`, `fore${side}`, mirror(WRIST), [goal.x, goal.y, goal.z], [from.x + way * 1.4, from.y + lerp(-0.9, 1.2, lying), from.z - 1.1]);
  // The cuff goes on as the forearm does, as far as the arm is held; otherwise it falls.
  const elbow = v(rig.point(`fore${side}`, rig.bones[rig.at(`fore${side}`)]!.at));
  const wrist = v(rig.point(`fore${side}`, mirror(WRIST)));
  const on = wrist.clone().sub(elbow).normalize();
  const fall = on.clone().multiplyScalar(0.35 + held * 1.1).addScaledVector(UP, -0.75).addScaledVector(drag, 0.7).normalize();
  // Near the ground it lies down along it instead of sinking in: its rags reach 0.75 beyond the wrist, and it is 0.18 thick.
  const lowest = (y: number): number => wrist.y + y * 0.75 - 0.18 * Math.sqrt(1 - y * y);
  let y = fall.y;
  while (y < 0.4 && lowest(y) < 0.03) y += 0.02;
  if (y !== fall.y) {
    const flat = new Vector3(fall.x, 0, fall.z);
    if (flat.lengthSq() < 0.01) flat.set(way, 0, 0.3);
    fall.copy(flat.setLength(Math.sqrt(1 - y * y))).setY(y);
  }
  // Bent by the shortest way, or the cloth would be wrung at the wrist.
  const carried = new Quaternion().setFromRotationMatrix(rig.world(`fore${side}`));
  const bent = new Quaternion().setFromUnitVectors(on, fall).multiply(carried);
  rig.turns[rig.at(`cuff${side}`)]!.copy(carried.invert().multiply(bent));
}

/** The posture itself, the legs under it, and then all that hangs on it. */
function take(rig: Rig, p: Posture, { sleeves, hem, tail, lamp }: Drag, feet: Record<Leg, Foot>, { hangs = 0.7, wind = [0, 0, 0] as Three, worn = 0 } = {}): void {
  rig.move("seat", ...p.at).turn("seat", ...p.tilt).turn("back", ...p.back);
  // At the end the coat has slipped to its right, off one shoulder of the chair.
  const slips = Math.max(0, worn - 1);
  rig.turn("coat", 0.03 * slips, 0, 0.1 * slips).move("coat", -0.05 * slips, -0.06 * slips, 0);
  for (const leg of LEG_NAMES) setLeg(rig, leg, feet[leg]);
  const breeze = new Vector3(...wind);
  const drag = sleeves.clone().add(breeze).clampLength(0, 1.15);
  // Once the chair lies on its side there is no room for the cloth to hang.
  const lying = smooth(0.4, 1, Math.abs(p.tilt[2]));
  setSleeve(rig, "L", p.L, drag, lying);
  setSleeve(rig, "R", p.R, drag, lying);
  // The skirts of the coat fall free of it on the side to which it leans, and lie on it on the other.
  const bow = p.tilt[0] + p.back[0];
  const free = (x: number, most = 1.15): number => Math.max(-0.75, Math.min(most, x));
  const pulled = (by: Vector3): Vector3 => by.clone().multiplyScalar(1.3).add(breeze).clampLength(0, 1.2);
  const pull = pulled(hem);
  const swing = -pull.z * 0.7;
  // Behind it bends in a curve: the upper half a little, the lower one more and a moment later. Over a bowed back it falls towards the seat.
  const lifts = (by: Vector3): number => Math.max(0, -bow) * 0.45 - Math.max(0, bow) * 0.45 - by.z * 0.42 + Math.max(0, by.y) * 0.35;
  const within = (x: number, back: number, front: number): number => (x > 0 ? back * Math.tanh(x / back) : front * Math.tanh(x / front));
  rig.turn("hemB", within(lifts(pull), 0.55, 0.3), 0, -pull.x * 0.3);
  const after = pulled(tail);
  rig.turn("tail", within(lifts(after) * 1.3, 0.72, 0.4), 0, -after.x * 0.25);
  for (const [name, way] of [["hemL", 1], ["hemR", -1]] as const) rig.turn(name, free(Math.min(0, -bow) * 0.75 + swing * 0.8), 0, (way * Math.max(0, pull.y * 0.55) - p.tilt[2] * 0.5 + pull.x * 0.3) * (1 - lying));
  rig.turn("lamp", -p.tilt[0] * hangs - p.lamp[0] - lamp[0], 0, -p.tilt[2] * hangs + p.lamp[1] + lamp[1]);
}

// ---------- The postures ----------

const TAU = Math.PI * 2;
const out = (l: Posture["L"], r: Posture["R"] = l): Pick<Posture, "L" | "R"> => ({ L: l, R: r });

const [S1, S2, S3] = STAB.hits;
const STABS: Keys = [
  [0, STAND],
  [0.3, as({ at: [-0.18, -0.26, -0.3], tilt: [-0.06, 0.12, 0.08], back: [0.06, 0, 0], ...out([0.4, -1.8, 0.5, 0.5]) })],
  [0.62, as({ at: [-0.32, -0.02, -0.5], tilt: [-0.36, 0.14, 0.17], back: [-0.14, 0, 0], ...out([1.0, -1.35, -0.9, 0.7], [1.3, -1.3, 0.3, 0.7]), lamp: [0.15, 0.1] }), "out"],
  [S1.at - 0.11, as({ at: [-0.34, 0.02, -0.58], tilt: [-0.42, 0.15, 0.19], back: [-0.18, 0, 0], ...out([1.1, -1.3, -1.0, 0.7], [1.4, -1.2, 0.3, 0.7]), lamp: [0.2, 0.1] })],
  [S1.at, as({ at: [0.1, -0.34, 0.5], tilt: [0.3, -0.1, -0.09], back: [0.2, 0, 0], ...out([0.6, -1.5, 1.1, 0.5]) }), "hit"],
  [S1.at + 0.14, as({ at: [0.12, -0.42, 0.56], tilt: [0.36, -0.12, -0.11], back: [0.3, 0, 0], ...out([0.5, -1.6, 0.9, 0.3]) }), "out"],
  [S2.at - 0.28, as({ at: [-0.16, -0.06, -0.24], tilt: [-0.26, 0.02, 0.13], back: [-0.1, 0, 0], ...out([1.2, -1.2, -0.7, 0.7], [1.0, -1.4, -0.4, 0.6]) })],
  [S2.at - 0.11, as({ at: [-0.2, -0.02, -0.34], tilt: [-0.32, 0.0, 0.15], back: [-0.14, 0, 0], ...out([1.3, -1.1, -0.8, 0.7], [1.1, -1.3, -0.5, 0.6]) })],
  [S2.at, as({ at: [0.14, -0.36, 0.6], tilt: [0.34, 0.06, -0.07], back: [0.22, 0, 0], ...out([0.6, -1.5, 1.1, 0.5]) }), "hit"],
  [S2.at + 0.14, as({ at: [0.16, -0.45, 0.64], tilt: [0.4, 0.08, -0.09], back: [0.32, 0, 0], ...out([0.5, -1.6, 0.9, 0.3]) }), "out"],
  // The third comes from higher up, and is held longer.
  [S3.at - 0.32, as({ at: [-0.4, 0.2, -0.62], tilt: [-0.52, 0.12, 0.2], back: [-0.2, 0, 0], ...out([1.7, -0.5, -0.5, 0.85]), lamp: [0.25, 0.1] })],
  [S3.at - 0.12, as({ at: [-0.44, 0.26, -0.72], tilt: [-0.6, 0.12, 0.23], back: [-0.26, 0, 0], ...out([1.8, -0.2, -0.6, 0.85]), lamp: [0.3, 0.1] })],
  [S3.at, as({ at: [0.2, -0.52, 0.78], tilt: [0.46, -0.05, -0.1], back: [0.32, 0, 0], ...out([0.5, -1.4, 1.3, 0.6]) }), "hit"],
  [S3.at + 0.22, as({ at: [0.22, -0.66, 0.84], tilt: [0.54, -0.06, -0.13], back: [0.44, 0, 0], ...out([0.3, -1.8, 0.7, 0.2]) }), "out"],
  // It is stuck in the ground: it leans back and pulls twice, its lamp open below it, and with the second pull it comes out.
  [3.0, as({ at: [-0.12, -0.34, -0.16], tilt: [-0.3, 0.05, 0.1], back: [-0.12, 0, 0], ...out([0.8, -1.6, -0.7, 0.5]) }), "out"],
  [3.16, as({ at: [0.02, -0.42, 0.06], tilt: [-0.14, 0, 0.02], back: [0.16, 0, 0], ...out([0.4, -1.9, 0.4, 0.2]) }), "out"],
  [3.46, as({ at: [-0.26, -0.2, -0.36], tilt: [-0.42, 0.06, 0.16], back: [-0.24, 0, 0], ...out([1.0, -1.4, -0.9, 0.7]) })],
  [3.58, as({ at: [-0.34, -0.34, -0.66], tilt: [-0.34, 0.03, 0.12], back: [-0.1, 0, 0], ...out([1.2, -1.3, 0.4, 0.5]) }), "out"],
  [4.2, STAND, "over"],
];

const CRADLE = as({ at: [0, 0.05, -0.62], tilt: [-0.92, 0, 0], back: [0.16, 0, 0], ...out([1.35, -0.9, 0.7, 0.7]), lamp: [-0.12, 0] });
const SITS: Keys = [
  [0, STAND],
  [0.42, as({ at: [0, -0.86, -0.05], tilt: [0.12, 0, 0], back: [0.2, 0, 0], ...out([0.8, -1.0, -0.9, 0.7]) })],
  [SIT.jumps - 0.08, as({ at: [0, -0.95, -0.02], tilt: [0.16, 0, 0], back: [0.24, 0, 0], ...out([0.9, -0.8, -1.1, 0.8]) })],
  [SIT.jumps + 0.08, as({ at: [0, 0.75, 0.05], tilt: [-0.14, 0, 0], back: [-0.2, 0, 0], ...out([0.5, -1.7, -0.3, 0.6]) }), "hit"],
  [1.15, as({ at: [0, 7, 0], tilt: [-0.05, 0, 0], back: [0.1, 0, 0], ...out([1.7, 0.7, 0, 0.8]) }), "out"],
  [1.42, as({ at: [0, 7, 0], tilt: [0, 0, 0], back: [0, 0, 0], ...out([1.7, 0.9, 0, 0.8]) })],
  [SIT.lands - 0.05, as({ at: [0, 0.35, 0], tilt: [0.01, 0, 0], back: [0, 0, 0], ...out([1.0, 1.7, -0.2, 0.9]), lamp: [0, 0.9] }), "hit"],
  // It really sits: the ring under the seat meets the paving, and the lamp is swept aside.
  [SIT.lands, as({ at: [0, -1.3, 0], tilt: [0.02, 0, 0], back: [0.02, 0, 0], ...out([1.0, 1.7, -0.2, 0.9]), lamp: [0, 1.35] }), "flat"],
  [SIT.lands + 0.09, as({ at: [0, -1.5, 0], tilt: [0.05, 0, 0], back: [0.4, 0, 0], ...out([1.3, 0.3, 0.5, 0.5]), lamp: [0, 1.4] }), "out"],
  [SIT.lands + 0.24, as({ at: [0, -1.46, 0], tilt: [0.04, 0, 0], back: [0.3, 0, 0], ...out([1.4, -0.6, 0.5, 0.5]), lamp: [0, 1.38] })],
  // It bounces, tips over backwards and is left balancing on two legs, as people do on such chairs.
  [2.36, as({ at: [0, 0.0, -0.45], tilt: [-0.74, 0, 0], back: [-0.12, 0, 0], ...out([1.5, -0.2, 0.5, 0.6]) })],
  [2.62, as({ ...CRADLE, tilt: [-1.04, 0, 0.03], at: [0, 0.0, -0.72] })],
  [2.95, as({ ...CRADLE, tilt: [-0.84, 0, -0.04], ...out([1.2, -0.7, 1.0, 0.7], [1.5, -0.4, 0.5, 0.7]) })],
  [3.3, as({ ...CRADLE, tilt: [-1.0, 0, 0.05], ...out([1.5, -0.3, 0.6, 0.7], [1.1, -0.8, 1.1, 0.7]) })],
  [3.62, as({ ...CRADLE, tilt: [-0.88, 0, -0.03] })],
  [3.92, as({ ...CRADLE, tilt: [-0.99, 0, 0], ...out([0.9, -0.6, -0.9, 0.7]) })],
  [4.32, as({ at: [0, -0.34, 0.34], tilt: [0.22, 0, 0], back: [0.24, 0, 0], ...out([0.5, -1.5, 1.0, 0.5]) }), "hit"],
  [SIT.seconds, STAND, "over"],
];

const HUGS: Keys = [
  [0, STAND],
  // It runs at him with its sleeves behind it, and throws them open.
  [0.22, as({ at: [0, -0.4, 0.2], tilt: [0.26, 0, 0], back: [0.22, 0, 0], ...out([0.3, -1.6, -0.9, 0.9]) })],
  [SLEEVES.marks, as({ at: [0, -0.42, 0.22], tilt: [0.26, 0, 0], back: [0.2, 0, 0], ...out([0.6, -1.4, -1.2, 0.9]) })],
  [SLEEVES.marks + 0.34, as({ at: [0, 0.12, -0.46], tilt: [-0.26, 0, 0], back: [-0.3, 0, 0], ...out([1.95, 0.3, -0.35, 1]), lamp: [0.15, 0] }), "out"],
  [SLEEVES.at - 0.19, as({ at: [0, 0.16, -0.54], tilt: [-0.32, 0, 0], back: [-0.34, 0, 0], ...out([1.9, 0.5, -0.65, 1]), lamp: [0.18, 0] })],
  [SLEEVES.at - 0.12, as({ at: [0, -0.08, 0.1], tilt: [0.04, 0, 0], back: [-0.02, 0, 0], ...out([1.75, -0.1, 0.75, 1]) }), "hit"],
  [SLEEVES.at, as({ at: [0, -0.4, 0.82], tilt: [0.46, 0, 0], back: [0.42, 0, 0], ...out([-0.38, -1.05, 1.62, 1]) }), "flat"],
  [SLEEVES.at + 0.08, as({ at: [0, -0.48, 0.92], tilt: [0.54, 0, 0], back: [0.5, 0, 0], ...out([-1.05, -1.25, 1.35, 1], [-0.9, -1.0, 1.5, 1]) }), "out"],
  [1.82, as({ at: [0, -0.5, 0.86], tilt: [0.5, 0, 0], back: [0.5, 0, 0], ...out([-1.0, -1.3, 1.15, 1], [-0.86, -1.1, 1.3, 1]) })],
  // Nobody was in them. It starts back, they fall open, and it looks down at itself: the lamp hangs free.
  [2.1, as({ at: [0, -0.24, -0.06], tilt: [-0.2, 0, 0], back: [0.2, 0, 0], ...out([1.0, -1.35, 0.75, 0.7]) }), "out"],
  [2.5, as({ at: [0, -0.3, -0.1], tilt: [-0.22, 0, 0.05], back: [0.52, 0, 0], ...out([0.65, -1.85, 0.35, 0.25]) })],
  [3.05, as({ at: [0, -0.25, -0.1], tilt: [-0.21, 0, -0.04], back: [0.46, 0, 0], ...out([0.6, -1.9, 0.25, 0.2]) })],
  [SLEEVES.seconds, STAND, "over"],
];

/** To its left; the other way it is the mirror image. */
const SCRAPES: Keys = [
  [0, STAND],
  [0.34, as({ at: [-0.42, -0.46, 0], tilt: [0.02, -0.1, -0.2], back: [0, 0, -0.06], ...out([0.5, -1.6, 0.6, 0.5]) })],
  [SCRAPE.runs, as({ at: [-0.46, -0.52, 0], tilt: [0.03, -0.12, -0.23], back: [0, 0, -0.08], ...out([0.5, -1.6, 0.6, 0.5]) })],
  [0.8, as({ at: [0.28, -0.5, 0.05], tilt: [0.1, 0.1, -0.24], back: [0.06, 0, 0.14], ...out([-0.5, -1.7, -0.4, 0.6], [1.6, -1.0, -0.4, 0.7]) }), "out"],
  [SCRAPE.stops - 0.14, as({ at: [0.26, -0.56, 0.05], tilt: [0.12, 0.08, -0.27], back: [0.06, 0, 0.16], ...out([-0.5, -1.7, -0.4, 0.6], [1.7, -0.9, -0.4, 0.7]) })],
  [SCRAPE.stops + 0.1, as({ at: [0.4, -0.5, -0.1], tilt: [0.05, 0, 0.18], back: [0, 0, -0.2], ...out([1.6, -1.1, 0.1, 0.6], [-0.4, -1.8, 0.2, 0.6]) }), "out"],
  [2.08, as({ at: [0, -0.62, -0.72], tilt: [0.34, 0, 0], back: [-0.22, 0, 0], ...out([0.9, -1.1, -1.2, 0.8]) })],
  [SCRAPE.rams - 0.08, as({ at: [0, -0.68, -0.84], tilt: [0.4, 0, 0], back: [-0.28, 0, 0], ...out([1.0, -1.0, -1.3, 0.8]) })],
  [SCRAPE.rams + 0.06, as({ at: [0, -0.62, 0.3], tilt: [0.5, 0, 0], back: [0.06, 0, 0], ...out([0.5, -0.9, -1.5, 0.9]) }), "hit"],
  [SCRAPE.ends, as({ at: [0, -0.56, 0.42], tilt: [0.52, 0, 0], back: [0.1, 0, 0], ...out([0.45, -0.7, -1.7, 0.9]) })],
  // It stops, and what is above the legs does not.
  [SCRAPE.ends + 0.2, as({ at: [0, -0.3, 0.72], tilt: [0.72, 0, 0.05], back: [0.6, 0, 0], ...out([0.2, -1.1, 1.7, 0.8]), lamp: [0.5, 0] }), "out"],
  // Dazed by its own stop, it shakes its backrest as a dog does its head.
  [3.26, as({ at: [0, -0.24, -0.46], tilt: [-0.4, 0, -0.06], back: [-0.16, 0.1, 0], ...out([0.8, -1.6, -0.8, 0.5]) })],
  [3.44, as({ at: [0, -0.28, -0.4], tilt: [-0.34, 0, 0.05], back: [0.1, -0.36, 0.05], ...out([0.7, -1.7, -0.2, 0.3]) })],
  [3.6, as({ at: [0, -0.28, -0.36], tilt: [-0.32, 0, -0.05], back: [0.14, 0.34, -0.05], ...out([0.6, -1.8, 0.1, 0.2]) })],
  [3.75, as({ at: [0, -0.28, -0.32], tilt: [-0.3, 0, 0.03], back: [0.14, -0.22, 0.03], ...out([0.5, -1.9, 0.2, 0.2]) })],
  [4.02, as({ at: [0, -0.24, -0.26], tilt: [-0.26, 0, 0], back: [0.12, 0.04, 0] })],
  [SCRAPE.seconds, STAND],
];

/** Low and reared like a cobra, its coat behind it: the panel looks at him. */
const AIMS = as({ at: [0, -0.52, 0.34], tilt: [0.2, 0, 0], back: [0.24, 0, 0], ...out([1.35, 0.95, -0.95, 0.95]) });
const KICK = as({ at: [0, -0.3, -0.4], tilt: [-0.16, 0, 0], back: [-0.2, 0, 0], ...out([1.5, -0.7, 0.9, 0.7]), lamp: [-0.3, 0] });
const [shot1, shot2] = CANE.shots;
const CANES: Keys = [
  [0, STAND],
  [0.42, as({ at: [0, -0.3, -0.5], tilt: [-0.4, 0, 0], back: [-0.5, 0, 0], ...out([0.6, -1.5, 1.0, 0.7]), lamp: [0.2, 0] })],
  [0.76, as({ ...AIMS, tilt: [0.18, 0, 0] }), "over"],
  [shot1, AIMS],
  [shot1 + 0.07, KICK, "out"],
  [shot2 - 0.26, as({ ...AIMS, tilt: [0.2, 0, 0.1] })],
  [shot2, as({ ...AIMS, tilt: [0.22, 0, 0.12] })],
  [shot2 + 0.08, as({ ...KICK, at: [0, -0.14, -0.56], tilt: [-0.28, 0, 0], back: [-0.32, 0, 0] }), "out"],
  // Out of breath: only its backrest hangs forward, over a seat that is tipped back, and heaves.
  [2.06, as({ at: [0, -0.4, -0.3], tilt: [-0.12, 0, 0], back: [0.46, 0, 0], ...out([0.4, -1.8, 0.8, 0.4]) })],
  [2.36, as({ at: [0, -0.12, -0.5], tilt: [-0.34, 0, 0.05], back: [1.06, 0, 0], ...out([-0.05, -2, 0.3, 0.15]) })],
  [2.62, as({ at: [0, -0.28, -0.46], tilt: [-0.26, 0, 0.03], back: [0.82, 0, 0], ...out([-0.05, -2, 0.3, 0.1]) })],
  [2.9, as({ at: [0, -0.12, -0.5], tilt: [-0.34, 0, -0.05], back: [1.06, 0, 0], ...out([-0.05, -2, 0.3, 0.1]) })],
  [3.18, as({ at: [0, -0.26, -0.44], tilt: [-0.24, 0, -0.02], back: [0.78, 0, 0], ...out([0, -2, 0.3, 0.1]) })],
  [CANE.seconds, STAND],
];

const LOW = as({ at: [0, -0.42, 0.1], tilt: [0.1, 0, 0], back: [0.3, 0, 0], ...out([1.2, -1.2, 0.9, 0.8]) });
const snaps = Array.from({ length: CHAIRS.count }, (_, i) => CHAIRS.stamps + CHAIRS.first + CHAIRS.every * i);
const STAMPS: Keys = [
  [0, STAND],
  [0.28, as({ at: [0, -0.5, 0.05], tilt: [0.18, 0, 0], back: [0.16, 0, 0], ...out([0.4, -1.8, 0.7, 0.6]) })],
  [0.74, as({ at: [0, 0.42, -0.72], tilt: [-0.72, 0, 0], back: [0.02, 0, 0], ...out([1.75, 0.45, 0.35, 0.95]), lamp: [-0.2, 0] }), "out"],
  [CHAIRS.stamps - 0.12, as({ at: [0, 0.5, -0.8], tilt: [-0.8, 0, 0], back: [-0.04, 0, 0], ...out([1.7, 0.8, 0.3, 0.95]), lamp: [-0.25, 0] })],
  [CHAIRS.stamps, as({ at: [0, -0.5, 0.3], tilt: [0.26, 0, 0], back: [0.28, 0, 0], ...out([0.9, -1.3, 1.2, 0.8]) }), "hit"],
  [CHAIRS.stamps + 0.14, as({ at: [0, -0.68, 0.36], tilt: [0.34, 0, 0], back: [0.42, 0, 0], ...out([0.8, -1.5, 1.1, 0.7]) }), "out"],
  [CHAIRS.stamps + 0.6, LOW],
  // It nods with every one of them that shuts.
  ...snaps.flatMap((second, i): [number, Posture, Way][] => {
    const side = i % 2 ? 1 : -1;
    return [
      [second - 0.1, as({ ...LOW, at: [0, -0.28, -0.05], tilt: [-0.06, 0, 0.06 * side], back: [0.1, 0, 0] }), "even"],
      [second, as({ ...LOW, at: [0, -0.54, 0.2], tilt: [0.16, 0, -0.09 * side], back: [0.46, 0, 0], ...(side > 0 ? out([0.4, -1.3, 1.5, 0.95], [1.3, -1.2, 0.5, 0.8]) : out([1.3, -1.2, 0.5, 0.8], [0.4, -1.3, 1.5, 0.95])) }), "hit"],
    ];
  }),
  // The last one has shut: it leans back, and shakes the dust out of one cuff and then the other.
  [3.36, as({ at: [0, -0.3, -0.3], tilt: [-0.32, 0, 0], back: [0.1, 0, 0], ...out([0.9, -1.5, 0.5, 0.6]) }), "over"],
  [3.56, as({ at: [0, -0.3, -0.3], tilt: [-0.3, 0, 0.05], back: [0.12, -0.2, 0], ...out([1.75, -0.5, 0.5, 0.9], [0.7, -1.7, 0.4, 0.4]) })],
  [3.68, as({ at: [0, -0.34, -0.3], tilt: [-0.3, 0, 0.0], back: [0.16, -0.2, 0], ...out([1.35, -1.4, 0.5, 0.9], [0.7, -1.7, 0.4, 0.4]) }), "hit"],
  [3.88, as({ at: [0, -0.28, -0.3], tilt: [-0.28, 0, -0.05], back: [0.14, 0.2, 0], ...out([0.6, -1.8, 0.4, 0.3], [1.75, -0.5, 0.5, 0.9]) })],
  [4.0, as({ at: [0, -0.32, -0.28], tilt: [-0.28, 0, 0.0], back: [0.18, 0.2, 0], ...out([0.4, -1.9, 0.3, 0.2], [1.35, -1.4, 0.5, 0.9]) }), "hit"],
  [4.2, as({ at: [0, -0.24, -0.2], tilt: [-0.2, 0, 0.0], back: [0.12, 0.05, 0], ...out([0.3, -2, 0.3, 0.2]) })],
  [CHAIRS.seconds, STAND],
];

const CURLED = as({ at: [0, -1.26, 0], lamp: [0, 1.05], tilt: [0.1, 0, 0], back: [0.5, 0, 0], ...out([-0.1, -1.4, 0.9, 0.6]) });
const RISES: Keys = [
  [0, CURLED],
  [0.7, as({ ...CURLED, at: [0, -1.23, 0], tilt: [0.1, 0, 0.03] })],
  [1.08, as({ ...CURLED, at: [0.12, -1.02, 0.08], lamp: [0, 0.7], tilt: [-0.08, 0.05, 0.16], back: [0.42, 0, -0.1] }), "out"],
  [1.38, as({ ...CURLED, at: [-0.08, -1.0, -0.06], lamp: [0, 0.5], tilt: [0.16, 0, 0.02], back: [0.5, 0, 0.08], ...out([0, -1.6, 0.8, 0.5]) })],
  [1.66, as({ ...CURLED, at: [-0.05, -0.82, 0.05], lamp: [0, 0.3], tilt: [-0.02, -0.05, -0.14], back: [0.4, 0, 0.06], ...out([0.2, -1.8, 0.4, 0.3]) }), "out"],
  [1.9, as({ ...CURLED, at: [0, -0.86, 0], lamp: [0, 0.1], tilt: [0.12, 0, 0], back: [0.5, 0, 0], ...out([0.2, -1.8, 0.4, 0.3]) })],
  [2.15, as({ at: [0, 0.16, 0], tilt: [-0.04, 0, 0], back: [-0.2, 0, 0], ...out([0.7, -1.7, 0.4, 0.5]) })],
  // The coat is thrown open, and the eyes look down on him.
  [2.42, as({ at: [0, 0.22, -0.2], tilt: [-0.22, 0, 0], back: [-0.3, 0, 0], ...out([1.85, -0.1, -0.3, 0.95]) }), "out"],
  [2.66, as({ at: [0, -0.3, 0.3], tilt: [0.24, 0, 0], back: [0.26, 0, 0], ...out([1.4, -1.0, 0.9, 0.9]) }), "hit"],
  [3.2, STAND, "over"],
];

const FALTERS: Keys = [
  [0, STAND],
  [0.12, as({ at: [0.1, -0.1, -0.3], tilt: [-0.3, 0.1, 0.15], back: [-0.3, 0, 0], ...out([1.2, -0.8, 0.8, 0.6]) }), "out"],
  // Its front right leg folds under it: it breaks down over it, props itself on that cuff, and its lamp swings free.
  [0.4, as({ at: [-0.3, -0.98, 0.12], tilt: [0.06, -0.1, 0.42], back: [0.34, 0, 0.1], ...out([1.5, -1.0, 0.4, 0.5], [0.55, -1.75, 0.75, 0.95]), lamp: [0.1, -0.1] }), "hit"],
  [0.62, as({ at: [-0.26, -0.8, -0.02], tilt: [-0.14, -0.1, 0.3], back: [0.04, 0, 0.05], ...out([1.4, -1.4, 0.5, 0.5], [0.6, -1.75, 0.75, 0.95]), lamp: [0.2, 0] }), "out"],
  [1.0, as({ at: [-0.3, -1.02, 0], tilt: [-0.16, -0.1, 0.38], back: [0.36, 0, 0.08], ...out([1.25, -1.6, 0.35, 0.6], [0.6, -1.75, 0.75, 0.95]), lamp: [0.2, 0] })],
  // It tries to get up, and sinks back.
  [1.4, as({ at: [-0.2, -0.74, -0.06], tilt: [-0.2, -0.08, 0.26], back: [0.14, 0, 0.02], ...out([1.35, -1.5, 0.4, 0.6], [0.6, -1.7, 0.75, 0.95]), lamp: [0.2, 0] })],
  [1.62, as({ at: [-0.3, -0.98, 0.02], tilt: [-0.12, -0.1, 0.4], back: [0.4, 0, 0.1], ...out([1.25, -1.6, 0.35, 0.6], [0.6, -1.75, 0.75, 0.95]), lamp: [0.15, 0] }), "hit"],
  [2.16, as({ at: [-0.3, -1.0, 0], tilt: [-0.16, -0.1, 0.36], back: [0.28, 0, 0.06], ...out([1.25, -1.6, 0.35, 0.6], [0.6, -1.75, 0.75, 0.95]), lamp: [0.2, 0] })],
  [2.56, as({ at: [0.06, 0.02, -0.06], tilt: [-0.06, 0, -0.05], back: [-0.1, 0, 0], ...out([0.7, -1.7, 0.3, 0.4]) }), "out"],
  [2.8, STAND],
];

/** A blow to the bar: it draws itself together and trembles, and then something in it bursts. */
const BURSTS: Keys = [
  [0, STAND],
  [0.3, as({ at: [0, -0.62, 0.08], tilt: [0.2, 0, 0], back: [0.42, 0, 0], ...out([-0.35, -1.5, 1.05, 0.9]) })],
  [BREAKS.at - 0.12, as({ at: [0, -0.78, 0.1], tilt: [0.26, 0, 0], back: [0.56, 0, 0], ...out([-0.5, -1.4, 1.1, 0.95]) })],
  [BREAKS.at + 0.06, as({ at: [0, 0.2, -0.4], tilt: [-0.4, 0, 0], back: [-0.42, 0, 0], ...out([1.75, 0.7, -0.2, 0.95]), lamp: [0.1, 0] }), "hit"],
  [BREAKS.at + 0.24, as({ at: [0, 0.3, -0.5], tilt: [-0.5, 0, 0.04], back: [-0.5, 0.12, 0], ...out([1.8, 1.0, -0.3, 0.95]), lamp: [0.1, 0] }), "out"],
  [BREAKS.at + 0.4, as({ at: [0, 0.26, -0.48], tilt: [-0.46, 0, -0.05], back: [-0.4, -0.2, 0.04], ...out([1.85, 0.8, -0.1, 0.95]), lamp: [0.1, 0] })],
  [BREAKS.at + 0.55, as({ at: [0, 0.28, -0.5], tilt: [-0.48, 0, 0.05], back: [-0.44, 0.2, -0.04], ...out([1.8, 0.9, -0.2, 0.95]), lamp: [0.1, 0] })],
  [BREAKS.at + 0.8, as({ at: [0, -0.4, 0.3], tilt: [0.2, 0, 0], back: [0.3, 0, 0], ...out([1.3, -1.0, 1.0, 0.8]) }), "hit"],
  [BREAKS.seconds, STAND, "over"],
];

/** As he meets it: it finds him, lays its back on one side, and leans down over him; what is not in it looks at him. */
const BOWS: Keys = [
  [0, STAND],
  [0.12, as({ at: [0, 0.12, -0.12], tilt: [-0.12, 0, -0.03], back: [-0.12, 0, -0.05], ...out([0.7, -1.7, -0.3, 0.5]) }), "out"],
  [0.6, as({ at: [0, -0.72, 0.45], tilt: [0.36, 0, 0.05], back: [0.6, 0, 0.14], ...out([1.7, -0.7, 0.5, 0.95]), lamp: [0.1, 0] })],
  [2.1, as({ at: [0, -0.8, 0.55], tilt: [0.4, 0, 0.03], back: [0.7, 0, 0.07], ...out([1.6, -0.5, 0.75, 0.95]), lamp: [0.06, 0] })],
  [2.78, STAND],
];

const DIES: Keys = [
  [0, STAND],
  [0.18, as({ at: [0, 0.15, -0.35], tilt: [-0.42, 0, 0], back: [-0.35, 0, 0], ...out([1.6, 0.2, 0.2, 0.9]) }), "out"],
  [0.62, as({ at: [0.15, -0.3, -0.2], tilt: [-0.16, 0.1, 0.24], back: [-0.1, 0, 0], ...out([1.2, -0.6, 0.6, 0.6]) })],
  // One leg after another gives way, and the seat strikes the ground.
  [0.85, as({ at: [-0.2, -0.7, 0], tilt: [0.05, 0.05, -0.3], back: [0.1, 0, 0], ...out([0.8, -1.3, 0.4, 0.3]), lamp: [0.1, 0.5] }), "hit"],
  [1.2, as({ at: [0.12, -1.02, 0.2], tilt: [0.26, 0, 0.16], back: [0.3, 0, 0], ...out([0.5, -1.6, 0.6, 0.3]), lamp: [0, 0.8] }), "hit"],
  [1.52, as({ at: [0.05, -1.42, 0.12], tilt: [0.04, 0, 0.02], back: [0.46, 0, 0], ...out([0.8, -1.1, 0.9, 0.3]), lamp: [0, 1.35] }), "hit"],
  [1.62, as({ at: [0.05, -1.32, 0.12], tilt: [0.02, 0, 0.09], back: [0.22, 0, 0], ...out([0.8, -1.3, 0.7, 0.3]), lamp: [0, 1.1] }), "out"],
  // Then it only is a chair that falls over: a knock, a small rebound, and still.
  [1.72, as({ at: [0.02, -1.34, 0.1], tilt: [0.02, 0, 0.16], back: [0.24, 0, 0], ...out([0.8, -1.3, 0.7, 0.3]), lamp: [0, 0.9] })],
  [2.0, as({ at: [-0.42, -1.08, 0.05], tilt: [0.02, 0.06, 1.5], back: [0.12, 0, 0.0], ...out([1.5, -0.6, 0.6, 0.5], [0.5, -0.35, 1.5, 0.95]) }), "hit"],
  [2.13, as({ at: [-0.44, -1.02, 0.05], tilt: [0.02, 0.08, 1.34], back: [0.14, 0, -0.03], ...out([1.3, -1.0, 0.8, 0.4], [0.5, -0.35, 1.5, 0.95]) }), "out"],
  [2.28, as({ at: [-0.46, -1.08, 0.05], tilt: [0.02, 0.09, 1.5], back: [0.12, 0, 0.0], ...out([1.0, -1.3, 0.8, 0.3], [0.5, -0.35, 1.5, 0.95]) }), "hit"],
  [2.55, as({ at: [-0.46, -1.08, 0.05], tilt: [0.02, 0.09, 1.51], back: [0.12, 0, 0.0], ...out([0.8, -1.4, 0.9, 0.3], [0.5, -0.35, 1.5, 0.95]) })],
  // The sleeve that lies on top is raised once more, as if somebody were to take its hand; nobody does.
  [2.95, as({ at: [-0.46, -1.07, 0.05], tilt: [0.02, 0.09, 1.5], back: [0.06, 0, 0.0], ...out([0.8, 1.2, 1.38, 1], [0.5, -0.35, 1.5, 0.95]) })],
  [3.1, as({ at: [-0.46, -1.07, 0.05], tilt: [0.02, 0.09, 1.5], back: [0.05, 0, 0.0], ...out([0.85, 1.25, 1.35, 1], [0.5, -0.35, 1.5, 0.95]) })],
  [3.34, as({ at: [-0.46, -1.08, 0.05], tilt: [0.02, 0.09, 1.52], back: [0.13, 0, 0.0], ...out([0.75, -1.3, 1.1, 0.4], [0.5, -0.35, 1.5, 0.95]) }), "hit"],
  [4.3, as({ at: [-0.46, -1.08, 0.05], tilt: [0.02, 0.09, 1.52], back: [0.13, 0, 0.0], ...out([0.75, -1.4, 1.0, 0.2], [0.5, -0.35, 1.5, 0.95]) })],
];

// ---------- Legs that an attack moves by itself ----------

type Track = readonly (readonly [second: number, x: number, up: number, z: number, way?: Vec3, how?: Way])[];
const DOWN: Vec3 = [0.12, -1, 0.12];
/** A foot led through places; between them it goes in a straight line, and its last piece turns with it. */
function along(track: Track, t: number): Foot {
  const next = track.findIndex(([second]) => second > t);
  const [a, b] = next === 0 ? [track[0]!, track[0]!] : next < 0 ? [track.at(-1)!, track.at(-1)!] : [track[next - 1]!, track[next]!];
  const k = a === b ? 0 : WAYS[b[5] ?? "even"]((t - a[0]) / (b[0] - a[0]));
  const [p, q] = [a[4] ?? DOWN, b[4] ?? DOWN];
  return { x: lerp(a[1], b[1], k), up: lerp(a[2], b[2], k), z: lerp(a[3], b[3], k), way: [lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(p[2], q[2], k)] };
}
const mix = (a: Foot, b: Foot, k: number): Foot => ({ x: lerp(a.x, b.x, k), up: lerp(a.up, b.up, k), z: lerp(a.z, b.z, k), ...(b.way && k > 0 && { way: a.way ? [lerp(a.way[0], b.way[0], k), lerp(a.way[1], b.way[1], k), lerp(a.way[2], b.way[2], k)] as const : b.way }) });
/** The way a foot points while it only stands, so that a track can begin and end with it. */
const standing = (leg: Leg): Vec3 => {
  const [ankle, tip] = [onLeg(leg, LEGS[leg].ankle), footOf(leg)];
  return [tip[0] - ankle[0], tip[1] - ankle[1], tip[2] - ankle[2]];
};

function stabbing(aims: readonly Vec3[]): Track {
  const [hx, hz] = HOME.FL;
  const first = aims[0] ?? [0.3, 0, 3.5];
  const second = aims[1] ?? first;
  const third = aims[2] ?? second;
  // Raised, it stands over him like a scorpion's tail, its point already towards where it will go.
  const over = ([x, , z]: Vec3, share: number, up: number, back: number): readonly [number, number, number] => [lerp(0.95, x, share), up, Math.max(1.5, z * 0.72 - back)];
  const towards = ([x, , z]: Vec3, down: number, flat: number): Vec3 => {
    const far = Math.hypot(x, z) || 1;
    return [(x / far) * flat, down, (z / far) * flat];
  };
  const looks = (at: Vec3): Vec3 => towards(at, -0.62, 0.8);
  // The farther it reaches, the flatter its last piece lies.
  const down = (at: Vec3): Vec3 => towards(at, -1, lerp(0.35, 0.95, smooth(2.6, 4.5, Math.hypot(at[0], at[2]))));
  const [r1, r2, r3] = [over(first, 0.35, 2.55, 0.1), over(second, 0.4, 2.35, 0.1), over(third, 0.35, 3.35, 0.4)];
  const into = (second_: number, [x, , z]: Vec3, deep: number, way: Vec3, how?: Way): Track[number] => [second_, x, -deep, z, way, how];
  const [x, , z] = third;
  return [
    [0.15, hx, 0, hz, standing("FL")], [0.36, hx * 0.95, 0.9, hz * 0.95, [0.3, -1, 0.3]], [0.6, ...r1, looks(first), "out"], [S1.at - 0.12, r1[0], r1[1] + 0.18, r1[2] - 0.2, looks(first)],
    into(S1.at, first, 0, down(first), "hit"), into(S1.at + 0.15, first, 0, down(first)), [S2.at - 0.28, ...r2, looks(second), "out"], [S2.at - 0.12, r2[0], r2[1] + 0.2, r2[2] - 0.2, looks(second)],
    into(S2.at, second, 0, down(second), "hit"), into(S2.at + 0.15, second, 0, down(second)), [S3.at - 0.34, ...r3, looks(third), "out"], [S3.at - 0.13, r3[0], r3[1] + 0.22, r3[2] - 0.25, looks(third)],
    into(S3.at, third, 0.09, down(third), "hit"), into(3.3, third, 0.09, down(third)), into(3.46, third, 0.05, down(third)), [3.62, x * 0.7 + 0.4, 1.1, z * 0.85, [0.3, -1, 0.3], "out"], [3.95, hx, 0, hz, standing("FL"), "hit"],
  ];
}

/** How far its feet slide apart as it sits down, against where they stand. */
const WIDE = 1.4;
function sitting(leg: Leg, p: Posture, t: number): Foot {
  const { side, front } = LEGS[leg];
  const [hx, hz] = HOME[leg];
  const home: Foot = { x: hx, up: 0, z: hz, way: standing(leg) };
  // In the air the legs hang folded under it, and spread before it lands.
  const off = Math.max(0, p.at[1] - 0.45);
  const air = smooth(SIT.jumps, SIT.jumps + 0.22, t);
  const wide = smooth(1.45, SIT.lands, t);
  const fold = lerp(0.62, WIDE, wide);
  const tucked: Foot = { x: hx * fold, up: off + lerp(0.5, 0, wide) * air, z: hz * fold, way: [side * 0.3, -1, front * 0.3] };
  const spread: Foot = { x: hx * WIDE, up: 0, z: hz * WIDE, way: [side * 0.55, -1, front * 0.55] };
  if (t < SIT.lands) return mix({ ...home, up: off }, { ...tucked, up: Math.max(0, tucked.up) }, air);
  if (front < 0) {
    // The hind ones carry it now: they come in under it one after the other, and go back at the end.
    const under: Foot = { x: side * 1.15, up: 0, z: -1.75, way: [side * 0.2, -1, -0.25] };
    const from = side > 0 ? 2.04 : 2.12;
    const k = smooth(from, from + 0.22, t);
    const there = mix(spread, under, k);
    there.up = Math.sin(k * Math.PI) * 0.22;
    const back = smooth(4.3 + (side > 0 ? 0 : 0.16), 4.5 + (side > 0 ? 0 : 0.16), t);
    const gone = mix(there, home, back);
    return { ...gone, up: gone.up + Math.sin(back * Math.PI) * 0.18 };
  }
  // The front ones paddle in the air until it has the ground again.
  const paw = Math.sin(t * 7.5 + (side > 0 ? 0 : 2.4));
  const air2: Foot = { x: side * (1.35 + paw * 0.12), up: 1.95 + paw * 0.36, z: 2.25 - paw * 0.2, way: [side * 0.25, -0.75, 0.75 + paw * 0.3] };
  const lifted = mix(spread, air2, smooth(2.06, 2.46, t));
  return mix(lifted, home, WAYS.hit(Math.min(1, Math.max(0, (t - 4.0) / 0.32))));
}

function stamping(leg: Leg, t: number): Foot {
  const { side } = LEGS[leg];
  const [hx, hz] = HOME[leg];
  const late = side > 0 ? 0 : 0.03;
  const lands: readonly [number, number, number] = [side * 1.25, 0, 2.1];
  return along([
    [0.25, hx, 0, hz, standing(leg)], [0.44 + late, hx, 1.2, hz + 0.3, [side * 0.2, -1, 0.3]], [0.74, side * 1.3, 2.75, 1.75, [side * 0.12, -0.8, 0.7], "out"], [CHAIRS.stamps - 0.11, side * 1.25, 3.0, 1.6, [side * 0.1, -0.7, 0.8]],
    [CHAIRS.stamps, ...lands, [side * 0.2, -1, 0.2], "hit"], [1.32, ...lands, [side * 0.2, -1, 0.2]], [1.45, side * 1.4, 0.3, 1.9, [side * 0.25, -1, 0.25], "out"], [1.58, hx, 0, hz, standing(leg)],
  ], t);
}

/** As it falters its front right leg slides out from under it, and its knee sinks; it drags it back as it gets up. */
function faltering(t: number, from: Foot): Foot {
  const [hx, hz] = HOME.FR;
  const folded: Foot = { x: hx - 0.8, up: 0.03, z: hz + 0.45, way: [-0.75, -0.8, 0.5] };
  const given = WAYS.hit(Math.min(1, Math.max(0, (t - 0.14) / 0.24)));
  const back = smooth(2.2, 2.5, t);
  const there = mix({ ...from, way: standing("FR") }, folded, given);
  const home = mix(there, { x: hx, up: 0, z: hz, way: standing("FR") }, back);
  return { ...home, up: home.up + Math.sin(back * Math.PI) * 0.35 };
}

/** They unfold one after another, and each knocks on the ground. */
export const UNFOLDS: Readonly<Record<Leg, number>> = { FL: 0.78, BR: 1.08, FR: 1.36, BL: 1.6 };
function rising(leg: Leg, t: number): Foot {
  const { side, front } = LEGS[leg];
  const [hx, hz] = HOME[leg];
  const from = UNFOLDS[leg];
  const k = smooth(from, from + 0.3, t);
  const curled: Foot = { x: side * 0.98, up: 0, z: front * 0.98, way: [-side * 0.35, -1, -front * 0.35] };
  const there = mix(curled, { x: hx, up: 0, z: hz, way: standing(leg) }, k);
  // Up and out like a spider's, a moment over its place, and down.
  const k2 = Math.min(1, Math.max(0, (t - from) / 0.3));
  return { ...there, up: (k2 < 0.6 ? smooth(0, 0.6, k2) : 1 - ((k2 - 0.6) / 0.4) ** 2) * 1.15 };
}

function dying(leg: Leg, t: number, from: Foot): Foot {
  const { side, front } = LEGS[leg];
  const gives = { FR: 0.5, BL: 0.74, FL: 0.96, BR: 1.14 }[leg];
  const k = WAYS.hit(Math.min(1, Math.max(0, (t - gives) / 0.34)));
  const [hx, hz] = HOME[leg];
  const slid: Foot = { x: hx + side * 0.75, up: 0.04, z: hz + front * 0.75, way: [side * 1.1, -0.35, front * 1.1] };
  const up = t < 0.5 && front > 0 ? Math.sin(smooth(0, 0.5, t) * Math.PI) * 0.7 : 0;
  const there = mix({ ...from, way: standing(leg) }, slid, k);
  if (side < 0 || t < 1.7) return { ...there, up: there.up + up };
  // The two that come to lie on top are thrown up by the fall, and curl in as a spider's do.
  const thrown: Foot = { x: 1.95, up: 1.75, z: front * 1.75, way: [0.5, -0.8, front * 0.3] };
  const curled: Foot = { x: 0.75, up: 1.05, z: front * 0.8, way: [-0.8, -0.35, -front * 0.35] };
  const twitch = Math.sin((t - 2.1) * 21 + front) * smooth(2.1, 2.25, t) * smooth(2.7, 2.3, t) * 0.1;
  const last = mix(mix(slid, thrown, smooth(1.74, 2.02, t)), curled, smooth(front > 0 ? 2.02 : 2.12, front > 0 ? 2.5 : 2.66, t));
  return { ...last, up: last.up + twitch };
}

// ---------- Putting it together ----------

export const acts: Readonly<Record<string, Act>> = {
  idle: { seconds: 4.8, loops: true }, walk: { seconds: STRIDE / 2.7, loops: true }, rise: { seconds: 3.2, loops: false },
  stab: { seconds: STAB.seconds, loops: false }, sit: { seconds: SIT.seconds, loops: false }, sleeves: { seconds: SLEEVES.seconds, loops: false },
  scrape: { seconds: SCRAPE.seconds, loops: false }, cane: { seconds: CANE.seconds, loops: false }, chairs: { seconds: CHAIRS.seconds, loops: false },
  stagger: { seconds: 2.8, loops: false }, death: { seconds: 4.3, loops: false }, [BREAKS.act]: { seconds: BREAKS.seconds, loops: false },
  meetBows: { seconds: 2.78, loops: false },
};
const PLAYS: Readonly<Record<string, readonly [keys: Keys, blows: readonly number[]]>> = {
  stab: [STABS, STAB.hits.map(({ at: second }) => second)], sit: [SITS, [SIT.lands]], sleeves: [HUGS, [SLEEVES.at]], scrape: [SCRAPES, [SCRAPE.rams]], cane: [CANES, [...CANE.shots]], chairs: [STAMPS, [CHAIRS.stamps, ...snaps]],
  rise: [RISES, []], stagger: [FALTERS, []], death: [DIES, []], [BREAKS.act]: [BURSTS, [BREAKS.at]], meetBows: [BOWS, []],
};
const mirror = ({ at: a, tilt, back, L, R, lamp }: Posture): Posture => ({ at: [-a[0], a[1], a[2]], tilt: [tilt[0], -tilt[1], -tilt[2]], back: [back[0], -back[1], -back[2]], L: R, R: L, lamp: [lamp[0], -lamp[1]] });

/** It breathes; and like every chair in a coffee house it wobbles, over its two long legs, with a knock on either side. */
const KNOCKS = [1.5, 1.86, 2.16] as const;
function idling(t: number, time: number): Posture {
  const round = ((t % 4.8) + 4.8) % 4.8;
  const breath = Math.sin((t / 2.4) * TAU);
  let rock = 0;
  KNOCKS.forEach((second, i) => (rock += (i % 2 ? 1 : -1) * (1 - i * 0.25) * smooth(second - 0.26, second, round) * smooth(second + 0.2, second, round)));
  const look = Math.sin((t / 4.8) * TAU) * 0.05;
  return as({
    at: [0, -0.1 + breath * 0.03, 0], tilt: [0.02 + rock * 0.085, look * 0.6, rock * 0.095 + Math.sin((t / 4.8) * TAU + 1) * 0.012], back: [0.05 - breath * 0.04, look, -rock * 0.05],
    L: [0.3, -2, 0.25 + breath * 0.1, 0.35], R: [0.3, -2, 0.25 + Math.sin((t / 2.4) * TAU - 0.7) * 0.1, 0.35], lamp: [Math.sin(time * 1.9) * 0.05, Math.cos(time * 1.7) * 0.05],
  });
}
function walking(feet: Feet, { speed }: Moment, t: number, worn: number): Posture {
  const [ahead, left] = [Math.max(-1.6, Math.min(1.6, speed.ahead / 2.3)), Math.max(-1.6, Math.min(1.6, speed.left / 2.3))];
  // The body sinks onto the pair that has just landed, and tips towards the one in the air.
  const [long, short] = [(feet.FL.up + feet.BR.up) / 2, (feet.FR.up + feet.BL.up) / 2];
  const lift = Math.max(long, short);
  // On its split leg it comes down harder than on the others.
  const limp = Math.max(0, worn - 1) * smooth(0.3, 0, feet.FR.up) * smooth(0, 0.2, feet.FL.up);
  const tip = (long - short) * 0.16 + limp * 0.09;
  return as({
    at: [left * 0.1, -0.24 + lift * 0.28 - limp * 0.12, ahead * 0.12], tilt: [0.09 * ahead + tip * 0.5, 0, tip - left * 0.08], back: [0.1 * ahead - lift * 0.16, 0, -tip * 0.6],
    L: [0.35, -1.95, -0.35 * ahead + tip * 2.4, 0.5], R: [0.35, -1.95, -0.35 * ahead - tip * 2.4, 0.5], lamp: [lift * 0.35 - 0.1 * ahead, tip * 0.8 + Math.sin(t * 4) * 0.03],
  });
}

// ---------- What the fight has done to it ----------

/** How worn it is, 0 to 2. Each step happens in the act in which it bursts. */
const wornAt = (act: string, t: number, phase: number): number => (act === BREAKS.act ? phase - 1 + smooth(BREAKS.at - 0.02, BREAKS.at + 0.16, t) : phase);
/** First it stoops and stalks; at the end it hangs over its split leg. */
const STOOPS: Posture = { at: [0, -0.16, 0.12], tilt: [0.07, 0, 0], back: [0.17, 0, 0], L: [0.1, 0, 0.12, 0.12], R: [0.1, 0, 0.12, 0.12], lamp: [0, 0] };
const LIMPS: Posture = { at: [-0.12, -0.3, 0.12], tilt: [0.06, 0, 0.13], back: [0.24, 0, -0.1], L: [0.2, 0, 0.1, 0.2], R: [0.05, 0, 0.3, 0.25], lamp: [0, 0] };
const plus = (p: Posture, more: Posture, k: number): Posture => Object.fromEntries(CHANNELS.map((name) => [name, p[name].map((value, i) => value + more[name][i]! * k)])) as unknown as Posture;
function bent(p: Posture, worn: number, k: number): Posture {
  if (worn === 0 || k === 0) return p;
  return worn <= 1 ? plus(p, STOOPS, worn * k) : plus(plus(p, STOOPS, (2 - worn) * k), LIMPS, (worn - 1) * k);
}
/** Its posture is its own between attacks; in them it is where the rules say. */
const own = (act: string, t: number): number => {
  const play = acts[act];
  return !play || play.loops ? 1 : act === "rise" || act === "death" ? 0 : Math.max(smooth(0.3, 0, t), smooth(play.seconds - 0.3, play.seconds, t));
};
/** A half of the hoop, from where it lies hidden to where it stands: up through the collar, out and forward. */
function showWear(rig: Rig, worn: number, t: number, act: string, { time }: Moment, drag: Drag): void {
  const [one, two] = [Math.min(1, worn), Math.max(0, worn - 1)];
  const HIDDEN = 0.001;
  rig.size("panel1", Math.max(HIDDEN, 1 - one * 2)).size("panel2", Math.max(HIDDEN, 1 - two * 2));
  rig.size("ends1", one > 0.5 && two < 0.5 ? 1 : HIDDEN).size("ends2", two > 0.5 ? 1 : HIDDEN);
  rig.size("splint", Math.max(HIDDEN, two * 3));
  const since = act === BREAKS.act ? Math.max(0, t - BREAKS.at) : 9;
  const shakes = Math.sin(since * 38) * Math.exp(-since * 6) * 0.35 + Math.sin(time * 7.3) * 0.012;
  for (const [bone, way, k] of [["hornL", 1, one], ["hornR", -1, two]] as const) {
    rig.size(bone, Math.max(HIDDEN, k));
    rig.move(bone, 0.2 * way, lerp(0.2, 1.3, k), lerp(0.02, 0.3, k));
    rig.turn(bone, 0.18 + drag.sleeves.z * 0.12, 0, -way * (0.28 + shakes) + drag.sleeves.x * 0.1);
  }
  const wide = rig.sizes[rig.at("eyes")]!;
  wide.multiplyScalar(1 + one * 0.22 + two * 0.2);
}

export const pose: Creature["pose"] = (rig, act, t, moment) => {
  const { feet, stabs, side, phase } = live(moment);
  const worn = wornAt(act, t, phase);
  const play = PLAYS[act];
  if (!play) {
    // The angrier it is, the less it can keep still.
    const quick = 1 + worn * 0.3;
    const of = (second: number): Posture => bent(act === "walk" ? walking(feet, moment, second, worn) : idling(second * quick, moment.time), worn, 1);
    const now = of(t);
    const stands: Record<Leg, Foot> = { ...feet };
    if (act !== "walk") {
      // The short legs come off the ground in turn, and that is the knock.
      const round = (((t * quick) % 4.8) + 4.8) % 4.8;
      const off = (n: number): number => Math.max(0, ...KNOCKS.map((second, i) => (i % 2 === n ? smooth(second - 0.3, second - 0.12, round) * smooth(second, second - 0.05, round) : 0)));
      stands.FR = { ...feet.FR, up: feet.FR.up + off(0) * 0.1 };
      stands.BL = { ...feet.BL, up: feet.BL.up + off(1) * 0.1 };
    }
    const drag = dragged(of, t);
    take(rig, now, drag, stands, { worn, wind: act === "walk" ? [-moment.speed.left * 0.05, 0, -moment.speed.ahead * 0.05] : [Math.sin(moment.time * 1.3) * 0.02, 0, Math.sin(moment.time * 0.9) * 0.03] });
    // It blinks, both eyes at once, and once again.
    const blink = Math.max(...[3.3, 3.62].map((second) => smooth(second - 0.07, second, t) * smooth(second + 0.1, second + 0.02, t)));
    if (act === "idle") rig.size("eyes", 1, 1 - blink * 0.9, 1);
    showWear(rig, worn, t, act, moment, drag);
    return;
  }
  const [keys, blows] = play;
  const of = (second: number): Posture => {
    const p = between(keys, second, blows);
    if (act === "scrape" && second > SCRAPE.runs && second < SCRAPE.stops) {
      const step = Math.abs(Math.sin(second * 13));
      p.at = [p.at[0], p.at[1] + step * 0.1, p.at[2]];
    }
    return bent(act === "scrape" && side < 0 ? mirror(p) : p, worn, own(act, second));
  };
  const p = of(t);
  // What waits to strike trembles, more and more.
  const next = blows.find((second) => second > t);
  const shiver = next !== undefined && (act === "stab" || act === "sleeves" || act === "chairs" || act === BREAKS.act) ? smooth(0.32, 0.12, next - t) * smooth(0.02, 0.12, next - t) * (act === BREAKS.act ? 0.035 : 0.016) : 0;
  p.tilt = [p.tilt[0] + Math.sin(t * 61) * shiver, p.tilt[1], p.tilt[2] + Math.sin(t * 53) * shiver];
  const legs: Record<Leg, Foot> = { ...feet };
  for (const leg of LEG_NAMES) {
    if (act === "stab" && leg === "FL") {
      const track = along(stabbing(stabs), t);
      legs.FL = mix(feet.FL, track, smooth(0.15, 0.34, t) * (t < 4 ? 1 : 0));
    }
    if (act === "sit") legs[leg] = mix(feet[leg], sitting(leg, p, t), t < 4.75 ? smooth(SIT.jumps - 0.06, SIT.jumps + 0.06, t) : 0);
    if (act === "chairs" && leg[0] === "F") legs[leg] = mix(feet[leg], stamping(leg, t), t < 1.6 ? smooth(0.25, 0.4, t) : 0);
    if (act === "rise") legs[leg] = rising(leg, t);
    if (act === "death") legs[leg] = dying(leg, t, feet[leg]);
    if (act === "stagger" && leg === "FR") legs.FR = faltering(t, feet.FR);
  }
  const free = act === "sit" ? 1 - 0.75 * smooth(1.9, 2.4, t) * smooth(4.35, 3.9, t) : act === "chairs" ? 1 - 0.6 * smooth(0.3, 0.7, t) * smooth(1.05, 0.95, t) : 1;
  const ram = act === "scrape" ? smooth(SCRAPE.rams, SCRAPE.rams + 0.1, t) * smooth(SCRAPE.ends + 0.05, SCRAPE.ends, t) : 0;
  // Where it goes over the ground, the cloth trails behind; the ram and the leap have more than enough of that by themselves.
  const run = act === "scrape" ? 0.05 : act === "sit" ? 0.03 : 0.06;
  const drag = dragged(of, t);
  take(rig, p, drag, legs, { worn, hangs: 0.7 * free, wind: [-moment.speed.left * run, 0, -0.9 * ram - (ram ? 0 : moment.speed.ahead * run)] });
  if (act === "stab" || act === "cane" || act === "rise") {
    const wide = act === "rise" ? smooth(2.2, 2.4, t) * smooth(3.1, 2.8, t) : Math.max(...blows.map((second) => smooth(second - 0.5, second - 0.15, t) * smooth(second + 0.2, second, t)));
    rig.size("eyes", 1 + wide * 0.18, 1 + wide * 0.4, 1);
  }
  if (act === "stagger" || act === "death") rig.size("eyes", 1, lerp(1, 0.4, smooth(0.15, 0.4, t) * (act === "death" ? 1 : smooth(2.5, 2.2, t))), 1);
  showWear(rig, worn, t, act, moment, drag);
};

export function glow(act: string, t: number, moment: Moment): Glow {
  const { time } = moment;
  const worn = wornAt(act, t, known.get(moment.seed)?.phase ?? moment.phase ?? (act === BREAKS.act ? 1 : 0));
  const beat = Math.sin(time * 5) * 0.05 + Math.sin(time * 13.7) * 0.03;
  const open = (from: number, to: number): number => smooth(from - 0.2, from + 0.1, t) * smooth(to + 0.2, to - 0.1, t);
  // An open lamp beats rather than being brighter: much more light than this would turn its amber into lemon.
  const bare = (much: number): number => 0.92 + beat * (1 - much) + much * (0.16 + Math.sin(time * 3 * TAU) * 0.2);
  let [weak, threat, gone] = [bare(0), 0.95 + beat, 0];
  const warns = (blows: readonly number[], long = 0.6): number => Math.max(0, ...blows.map((second) => smooth(second - long, second - 0.1, t) * smooth(second + 0.3, second, t)));
  if (act === "stab") [weak, threat] = [bare(open(2.8, 3.7)), threat + 0.45 * warns(STAB.hits.map(({ at: second }) => second))];
  if (act === "sit") [weak, threat] = [bare(open(2.1, 4.1)), threat + 0.45 * warns([SIT.jumps, SIT.lands])];
  if (act === "sleeves") [weak, threat] = [bare(open(2.0, 3.2)), threat + 0.45 * warns([SLEEVES.at], 0.8)];
  if (act === "scrape") [weak, threat] = [bare(open(3.15, 4.2)), threat + 0.45 * Math.max(warns([SCRAPE.rams]), warns([SCRAPE.runs], 0.4))];
  if (act === "cane") [weak, threat] = [bare(open(2.1, 3.3)), threat + 0.6 * warns(CANE.shots)];
  if (act === "chairs") [weak, threat] = [bare(Math.max(open(0.55, 1.05), open(3.2, 4.2))), threat + 0.45 * warns([CHAIRS.stamps, ...snaps], 0.5)];
  if (act === "rise") [weak, threat] = [smooth(0.15, 0.3, t) * (t < 0.62 && t > 0.42 ? 0.35 : 1) * weak, smooth(1.95, 2.15, t) * threat + smooth(2.2, 2.4, t) * smooth(3.0, 2.7, t) * 0.5];
  if (act === BREAKS.act) [weak, threat] = [bare(open(BREAKS.at, BREAKS.at + 0.75)), threat + 0.8 * smooth(0.1, BREAKS.at, t) * smooth(BREAKS.seconds, BREAKS.at + 0.6, t)];
  if (act === "stagger") [weak, threat] = [bare(open(0.4, 2.3)), lerp(1, 0.25, smooth(0.1, 0.4, t)) * (Math.sin(t * 23) > -0.4 ? 1 : 0.4)];
  // From mark to mark its eyes burn brighter; at the end the lamp has a loose wire, and drops out for a moment.
  threat *= 1 + worn * 0.16;
  if (worn > 1 && act !== "death") weak *= Math.sin(time * 2.3) + Math.sin(time * 5.9) > 1.72 ? 0.6 : 1 + Math.max(0, worn - 1) * 0.08;
  // The lamp dies as the seat strikes the ground, all but a last spark. Only when it lies still does it burn away.
  if (act === "death") {
    const spark = 0.42 * smooth(2.5, 2.9, t) * smooth(3.36, 3.28, t) * (Math.sin(t * 27) > -0.3 ? 1 : 0.5);
    [weak, threat, gone] = [Math.max(spark, lerp(1.3, 0, smooth(1.4, 1.7, t)) * (Math.sin(t * 31) > -0.5 ? 1 : 0.35)), Math.max(spark * 0.8, lerp(1.6, 0, smooth(1.2, 2.2, t))), share(3.3, 4.26, t) ** 1.25];
  }
  return { weak: Math.max(0, weak), threat: Math.max(0, threat), gone };
}
