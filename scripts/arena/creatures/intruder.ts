import { Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { ARM, BONES, POINTS, shape, TIPS } from "./intruder-shape";
import { type Act, BLEND, type Creature, type Glow, lerp, type Moment, type Rig, smooth, through } from "./rig";

/**
 * The Intruder: it floats up, rears with both arms high and slashes. Its body goes from key pose to key pose; its robe
 * hangs from the body by its own weight and follows late.
 */

/** A pose in numbers: what the body does by will. The robe adds the rest. */
const REST = {
  /** Metres away from where it stands: to its left, up, ahead. */
  x: 0, y: 0, z: 0,
  /** Turns of the whole body, of the breast upon it, and of the head: forwards, to its left, left side up. */
  lean: 0, turn: 0, tip: 0, bend: 0, twist: 0, side: 0, nod: 0, look: 0, cock: 0,
  /** Where the wrists are, as metres out, up and ahead beside the unbent breast; then how far each hand folds forward and turns outward. */
  lx: 0.373, ly: 1.014, lz: 0.012, lp: 0, lo: 0, rx: 0.373, ry: 1.014, rz: 0.012, rp: 0, ro: 0,
  /** Fingers: -1 closed, 0 as modelled, 1 spread wide. */
  claw: 0,
  /** How far the robe trails behind, at its hip, its knee and its hem, whatever the body does; and how wide it stands. */
  hip: 0, knee: 0, hem: 0, wide: 0,
  /** How wide the crack stands open. */
  open: 0,
  /** Metres it trembles. */
  shake: 0,
};
type Pose = typeof REST;
type Key = readonly [second: number, pose: Partial<Pose>];
const NAMES = Object.keys(REST) as (keyof Pose)[];

/** A pose led through keys. What a key does not name is at rest there. */
const led = (keys: readonly Key[], t: number): Pose =>
  Object.fromEntries(NAMES.map((name) => [name, through(keys.map(([at, pose]) => [at, pose[name] ?? REST[name]] as const), t)])) as Pose;
const both = (x: number, y: number, z: number, p = 0, o = 0): Partial<Pose> => ({ lx: x, ly: y, lz: z, lp: p, lo: o, rx: x, ry: y, rz: z, rp: p, ro: o });

// ---------- Key poses ----------

const HANGING: Partial<Pose> = { ...both(0.36, 1.03, 0.08) };
const REARED: Partial<Pose> = {
  y: 0.17, z: -0.1, lean: -0.13, bend: -0.24, nod: 0.3, ...both(0.71, 1.93, 0.08, -0.25, 0.25), claw: 1, hip: -0.05, knee: 0.12, hem: 0.25, wide: 0.22, open: 0.25, shake: 0.01,
};
const STRUCK: Partial<Pose> = {
  y: -0.32, z: 0.42, lean: 0.46, bend: 0.2, twist: -0.16, nod: -0.45, lx: 0.02, ly: 1.36, lz: 0.52, lp: 0.1, lo: -0.3, rx: 0.12, ry: 1.27, rz: 0.48, rp: 0.1, ro: -0.3,
  claw: 0.5, hip: 0.2, knee: 0.55, hem: 0.75, wide: 0.15,
};
const SPENT: Partial<Pose> = {
  y: -0.22, z: 0.3, lean: 0.36, bend: 0.4, nod: 0.3, ...both(0.3, 1.0, 0.3, 0.25), claw: -0.4, hip: 0.15, knee: 0.45, hem: 0.7, wide: 0.12,
};
const SUNK: Partial<Pose> = {
  y: -0.27, z: -0.05, lean: 0.26, bend: 0.2, side: -0.12, nod: 0.42, cock: 0.14, lx: 0.36, ly: 1.04, lz: 0.3, rx: 0.42, ry: 1.02, rz: 0.24, claw: -0.5,
  hip: 0.1, knee: 0.4, hem: 0.7, wide: 0.2, open: 1, shake: 0.007,
};

const KEYS: Readonly<Record<string, readonly Key[]>> = {
  rise: [
    [0, { y: -2.35, turn: -2.5, bend: 0.3, nod: 0.5, ...both(0.13, 1.38, 0.3, 0.4), claw: -1, wide: -0.35 }],
    [0.04, { y: -2.12, turn: -2.4, bend: 0.3, nod: 0.5, ...both(0.13, 1.42, 0.3, 0.4), claw: -1, wide: -0.35 }],
    [0.58, { y: 0.19, turn: 0.1, lean: -0.1, bend: -0.12, nod: -0.05, ...both(0.3, 1.42, 0.36, 0.3), claw: 0.4, wide: -0.3 }],
    [0.76, { y: 0.03, turn: 0.04, lean: 0.03, bend: 0.03, nod: 0.05, ...both(0.55, 1.18, 0.12, 0, 0.3), claw: 0.9, wide: 0.25 }],
    [1, HANGING],
  ],
  windup: [
    [0, { ...HANGING }],
    // A short dip, and the arms are up before half of the warning is over.
    [0.08, { y: -0.08, lean: 0.09, bend: 0.12, nod: -0.05, ...both(0.54, 1.12, -0.14, -0.3, 0.2), claw: 0.3, knee: 0.1, wide: 0.1 }],
    [0.27, { ...REARED, y: 0.23, bend: -0.3, ly: 1.97, ry: 1.97 }],
    [0.6, REARED],
  ],
  slash: [
    [0, REARED],
    [0.07, { ...REARED, y: 0.06, z: 0.08, lean: 0.12, bend: 0.05, nod: -0.05, ...both(0.42, 1.8, 0.42, 0.2), claw: 0.9, open: 0.1 }],
    [0.16, { ...STRUCK, y: -0.36, z: 0.46, twist: 0.05, lx: 0.2, ly: 1.46, lz: 0.6, rx: 0.24, ry: 1.42, rz: 0.6, lp: -0.15, rp: -0.15, claw: 1 }],
    [0.26, STRUCK],
  ],
  rest: [
    [0, STRUCK],
    [0.2, SPENT],
    [0.45, { ...SPENT, y: -0.17, z: 0.24, nod: 0.36, hip: 0.08, knee: 0.25, hem: 0.4 }],
    [0.7, { y: 0.03, z: 0.02, lean: -0.03, ...both(0.4, 1.05, 0.1), claw: 0.2, wide: 0.05 }],
    [0.8, HANGING],
  ],
  // The hit is on its own left; `mirror` turns it round for half of them.
  flinch: [
    [0, HANGING],
    [0.07, { y: 0.03, z: -0.16, lean: -0.24, turn: 0.3, tip: 0.1, bend: -0.2, twist: 0.6, side: 0.16, nod: 0.18, look: -0.5, cock: -0.2, lx: 0.5, ly: 1.16, lz: -0.34, rx: 0.47, ry: 1.6, rz: 0.3, rp: 0.2, claw: 0.8, hip: -0.2, open: 0.3 }],
    [0.16, { z: -0.14, lean: -0.16, turn: 0.2, tip: 0.07, bend: -0.14, twist: 0.42, side: 0.1, nod: 0.15, look: -0.35, cock: -0.12, lx: 0.47, ly: 1.1, lz: -0.24, rx: 0.45, ry: 1.48, rz: 0.3, rp: 0.2, claw: 0.5, hip: -0.12, open: 0.2 }],
  ],
  stagger: [
    [0, { z: -0.1, lean: -0.16, bend: -0.2, nod: -0.2, ...both(0.5, 1.2, 0), claw: 0.9, open: 0.6 }],
    [0.16, { ...SUNK, y: -0.33, lean: 0.32, bend: 0.28, nod: 0.6, open: 1.2 }],
    [0.32, { ...SUNK, y: -0.25, side: 0.1, tip: 0.05 }],
    [0.52, { ...SUNK, y: -0.29, side: -0.06, tip: -0.04 }],
    [0.7, { ...SUNK, y: -0.22, lean: 0.22, nod: 0.36, open: 0.8 }],
  ],
  death: [
    [0, { z: -0.06, lean: -0.1, bend: -0.2, ...both(0.46, 1.12, 0), claw: 0.8, open: 0.8 }],
    [0.12, { y: 0.04, z: -0.12, lean: -0.2, bend: -0.34, nod: -0.4, ...both(0.62, 1.36, -0.12, -0.3), claw: 1, open: 1 }],
    [0.38, { y: 0.06, z: 0.06, lean: 0.3, bend: 0.12, nod: 0.1, ...both(0.4, 1.03, 0.02), hip: 0.3, knee: 0.7, hem: 1, wide: 0.15, open: 0.6 }],
    [0.9, { y: 0.34, z: 0.3, lean: 0.6, bend: 0.2, nod: -0.55, ...both(0.34, 1.02, -0.2), claw: -0.4, hip: 0.4, knee: 0.7, hem: 0.95 }],
  ],
};

const ACTS = {
  idle: { seconds: 3, loops: true }, glide: { seconds: 1.6, loops: true }, rise: { seconds: 1, loops: false }, windup: { seconds: 0.6, loops: false },
  slash: { seconds: 0.26, loops: false }, rest: { seconds: 0.8, loops: false }, flinch: { seconds: 0.16, loops: false }, stagger: { seconds: 0.7, loops: false },
  death: { seconds: 0.9, loops: false },
} as const satisfies Record<string, Act>;

// ---------- Movement ----------

const TAU = Math.PI * 2;
const odd = (seed: number, k: number): number => {
  const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
const PACE = 3.1;

/** What the body does by will at a second of an act; the robe asks again for seconds that have passed. */
function will(act: string, t: number, { seed, speed }: Moment): Pose {
  const phase = odd(seed, 1) * TAU;
  if (act === "glide") {
    const round = (t / ACTS.glide.seconds) * TAU + phase;
    const fast = Math.max(-0.4, Math.min(1.25, speed.ahead / PACE));
    const left = Math.max(-1, Math.min(1, speed.left / PACE));
    const reach = Math.sin(round) * 0.05;
    return {
      ...REST, y: -0.12 * Math.abs(fast) + Math.sin(round) * 0.035, lean: 0.06 + 0.62 * fast + Math.sin(round + 0.6) * 0.025, tip: -0.3 * left, turn: Math.sin(round) * 0.05,
      bend: 0.14 * fast, twist: Math.sin(round) * 0.08, nod: -0.5 * fast, look: -Math.sin(round) * 0.1, cock: 0.12 * left,
      // The arms trail behind the back, nearly straight, so that they show beside it.
      lx: 0.4, ly: 1.02 + reach * 0.4, lz: 0.06 - 0.27 * fast + reach, lp: -0.15, rx: 0.4, ry: 1.02 - reach * 0.4, rz: 0.06 - 0.27 * fast - reach, rp: -0.15, claw: 0.25,
    };
  }
  const keys = KEYS[act];
  if (keys) {
    const pose = led(keys, t);
    return act === "flinch" && odd(seed, 2) > 0.5 ? mirror(pose) : pose;
  }
  const round = (t / ACTS.idle.seconds) * TAU + phase;
  const slow = Math.sin(round);
  return {
    ...REST, y: slow * 0.04, x: Math.sin(round + 1) * 0.015, lean: 0.03 + Math.sin(round + 0.5) * 0.02, tip: Math.sin(round + 1) * 0.02, bend: 0.03 + Math.sin(round - 0.8) * 0.03,
    twist: Math.sin(round + 2) * 0.05, nod: 0.06 + Math.sin(round - 1.4) * 0.04, look: Math.sin(round + 2.6) * 0.09, cock: Math.sin(round) * 0.03,
    lx: 0.365 + Math.sin(round - 1) * 0.012, ly: 1.03 + Math.sin(round - 1) * 0.015, lz: 0.08 + Math.sin(round - 1.2) * 0.035,
    rx: 0.365 + Math.sin(round - 1.4) * 0.012, ry: 1.03 + Math.sin(round - 1.4) * 0.015, rz: 0.08 + Math.sin(round + 0.6) * 0.035, claw: 0.1 + Math.sin(round * 2 + 1) * 0.12,
  };
}

function mirror(p: Pose): Pose {
  return { ...p, x: -p.x, turn: -p.turn, tip: -p.tip, twist: -p.twist, side: -p.side, look: -p.look, cock: -p.cock, lx: p.rx, ly: p.ry, lz: p.rz, lp: p.rp, lo: p.ro, rx: p.lx, ry: p.ly, rz: p.lz, rp: p.lp, ro: p.lo };
}

/** Cloth streams back, but its own weight keeps it from rising above the level. */
const heavy = (back: number): number => (back > 0.85 ? 0.85 + 0.45 * Math.tanh((back - 0.85) / 0.8) : back);

/** Each length of the robe answers this many seconds after the one above it. */
const LATE = 0.05;
const CHAIN = ["robe1", "robe2", "robe3"] as const;

/** Everything there is to know of it at one moment, as numbers that can be led from one act into the next. */
interface State {
  body: Pose;
  /** For each length of the robe: how far it trails behind, how far it is turned, how far it swings to its left; all as seen from outside. */
  robe: (readonly [back: number, round: number, aside: number])[];
  /** How wide the hem is blown; then for each point, twice, how far it licks outwards and aside. */
  flare: number;
  licks: (readonly [out: number, aside: number])[];
}

/** The robe hangs straight down whatever the body does, trails behind its way and swings after it. */
function stateOf(act: string, t: number, moment: Moment): State {
  const loops = act === "idle" || act === "glide";
  // Before an act began there is nothing to remember; a loop has always been going.
  const ago = (s: number): Pose => will(act, loops ? t - s : Math.max(0, t - s), moment);
  const body = ago(0);
  const gliding = act === "glide" ? 1 : 0;
  const fast = gliding * Math.max(-0.5, Math.min(1.25, moment.speed.ahead / PACE));
  const left = gliding * Math.max(-1, Math.min(1, moment.speed.left / PACE));
  const phase = odd(moment.seed, 1) * TAU;
  // Waves run down the cloth; a loop holds a whole number of them.
  const beat = phase + (loops ? (t / ACTS[act].seconds) * TAU * (1 + gliding) : t * TAU * 1.6);
  const wave = gliding ? 0.04 + 0.05 * Math.abs(fast) : 0.05;
  const robe = CHAIN.map((_, k) => {
    const [then, before] = [ago(LATE * (k + 1)), ago(LATE * (k + 2))];
    const drag = (a: number, b: number, most: number): number => Math.max(-most, Math.min(most, ((a - b) / LATE) * 0.11 * (k + 1)));
    // A little of the lean stays in the cloth, which is held at the waist.
    const back = [then.hip, then.knee, then.hem][k]! + then.lean * [0.7, 0.35, 0.15][k]! + fast * [0.2, 0.55, 0.8][k]! + drag(then.z, before.z, 0.5) + Math.sin(beat - k * 0.9) * wave * (0.5 + k * 0.4);
    const aside = then.tip * [0.6, 0.3, 0.1][k]! - left * [0.05, 0.25, 0.4][k]! - drag(then.x, before.x, 0.4) + Math.sin(beat - k * 0.9 + 1.7) * wave * 0.5;
    return [heavy(back), then.turn, aside] as const;
  });
  // Going up draws the hem together, coming down blows it open.
  const rising = (ago(LATE * 3).y - ago(LATE * 4).y) / LATE;
  return {
    body, robe, flare: body.wide + Math.max(-0.35, Math.min(0.5, -rising * 0.16)),
    licks: POINTS.flatMap((_, i) => [0, 1].map((k) => [Math.sin(beat - 2.6 - k * 1.1 + i * 2.3) * wave * (1.4 + k * 1.6), Math.sin(beat - k + i * 1.3) * wave * 0.8] as const)),
  };
}

function between(a: State, b: State, k: number): State {
  return {
    body: Object.fromEntries(NAMES.map((name) => [name, lerp(a.body[name], b.body[name], k)])) as Pose,
    robe: a.robe.map((p, i) => [lerp(p[0], b.robe[i]![0], k), lerp(p[1], b.robe[i]![1], k), lerp(p[2], b.robe[i]![2], k)]),
    flare: lerp(a.flare, b.flare, k),
    licks: a.licks.map((p, i) => [lerp(p[0], b.licks[i]![0], k), lerp(p[1], b.licks[i]![1], k)]),
  };
}

function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  // `strike` leads over bone by bone, and halfway between two low poses the hem would hang through the floor. So both
  // times it asks, it gets the way between already gone, with the cloth laid down after.
  const { before } = moment;
  const since = moment.since ?? moment.t;
  const over = before !== undefined && since < BLEND;
  const state = over ? between(stateOf(before.act, before.t + since, moment), stateOf(moment.act, moment.t, moment), smooth(0, BLEND, since)) : stateOf(act, t, moment);
  const { body } = state;
  // A held pose is never dead still.
  const shiver = (k: number): number => Math.sin(moment.time * 71 + k * 2.1 + moment.seed) * body.shake;

  rig.move("body", body.x + shiver(1), body.y, body.z).turn("body", body.lean, body.turn, body.tip);
  rig.turn("chest", body.bend, body.twist, body.side + shiver(2));
  rig.turn("head", body.nod, body.look, body.cock + shiver(3) * 2);
  rig.size("crack", 1 + body.open * 0.34, 1 + body.open * 0.26, 1 + body.open * 0.3);

  for (const [n, s, x, y, z, fold, out] of [["L", 1, body.lx, body.ly, body.lz, body.lp, body.lo], ["R", -1, body.rx, body.ry, body.rz, body.rp, body.ro]] as const) {
    const at = (p: Vec3): Vec3 => rig.point("chest", [p[0] * s, p[1], p[2]]);
    const { wrist } = ARM;
    // A hanging arm has its elbow out behind it, a raised one below it.
    const up = smooth(1.3, 1.75, y);
    rig.reach(`arm${n}`, `fore${n}`, [wrist[0] * s, wrist[1], wrist[2]], at([x + shiver(4 + s), y, z]), at([x + lerp(0.7, 0.1, up), lerp(1.05, 0.4, up), lerp(-0.7, -0.4, up)]));
    rig.turn(`hand${n}`, -fold, 0, out * s);
    for (let i = 0; i < 3; i++) rig.turn(`finger${n}${i}`, (1 - i) * 0.34 * Math.max(-0.3, body.claw), 0, 0.5 * body.claw * s);
    rig.turn(`finger${n}3`, 0, 0, -0.45 * body.claw * s);
  }

  let [pitch, yaw, tip] = [body.lean, body.turn, body.tip];
  state.robe.forEach(([back, round, aside], k) => {
    rig.turn(CHAIN[k]!, back - pitch, round - yaw, aside - tip);
    [pitch, yaw, tip] = [back, round, aside];
  });
  const { flare } = state;
  rig.size("robe2", 1 + flare * 0.12, 1, 1 + flare * 0.12).size("robe3", 1 + flare * 0.3, 1, 1 + flare * 0.3);
  POINTS.forEach(({ a }, i) => {
    for (const [bone, k] of [[`hem${i}`, 0], [`tail${i}`, 1]] as const) {
      const [lick, aside] = state.licks[i * 2 + k]!;
      const out = flare * (0.7 - k * 0.3) + lick;
      // Trailing far, the points droop again.
      const trail = Math.max(0, pitch) * (k ? 0.2 : 0.1) - Math.max(0, pitch - 0.75) * (k ? 0.75 : 0.5);
      rig.turn(bone, trail - Math.cos(a) * out, 0, Math.sin(a) * out + aside);
    }
  });
  if (act !== "rise" && moment.act !== "rise" && !(over && before.act === "rise")) lie(rig);
}

/** Cloth that would hang through the floor lies on it. */
function lie(rig: Rig): void {
  POINTS.forEach((_, i) => {
    const [hem, tail] = [`hem${i}`, `tail${i}`];
    lift(rig, hem, "robe3", 0.045 - rig.point(hem, BONES[rig.at(tail)]!.at)[1]);
    lift(rig, tail, hem, 0.02 - rig.point(tail, TIPS[i]!)[1]);
  });
}

function lift(rig: Rig, bone: string, parent: string, up: number): void {
  if (up <= 0) return;
  const [turn, size] = [new Quaternion(), new Vector3()];
  rig.world(parent).decompose(new Vector3(), turn, size);
  const way = new Vector3(0, up, 0).applyQuaternion(turn.invert()).divide(size);
  rig.move(bone, way.x, way.y, way.z);
}

function glow(act: string, t: number, { time, seed }: Moment): Glow {
  const flicker = 1 + Math.sin(time * 5.3 + seed * 4) * 0.06 + Math.sin(time * 13.7 + seed) * 0.04;
  const at = (weak: readonly (readonly [number, number])[], threat: readonly (readonly [number, number])[]): Glow => ({ weak: through(weak, t) * flicker, threat: through(threat, t) * flicker, gone: 0 });
  const burnt = Math.min(1, Math.max(0, t / ACTS.death.seconds));
  switch (act) {
    case "rise": return at([[0, 0.3], [0.6, 1.3], [1, 1]], [[0, 0.5], [0.5, 1.7], [1, 1]]);
    case "windup": return at([[0, 1], [0.4, 2], [0.6, 2]], [[0, 1], [0.3, 1.9]]);
    case "slash": return at([[0, 2], [0.26, 1.2]], [[0, 1.9], [0.26, 1.7]]);
    case "rest": return at([[0, 1.2], [0.3, 0.8], [0.8, 1]], [[0, 1.7], [0.25, 0.6], [0.8, 1]]);
    case "flinch": return at([[0, 1], [0.05, 1.7], [0.16, 1.3]], [[0, 1]]);
    case "stagger": return at([[0, 1.4], [0.14, 2], [0.7, 1.9]], [[0, 1], [0.15, 0.35], [0.5, 0.4], [0.7, 0.8]]);
    case "death": return { weak: through([[0, 1.6], [0.12, 2], [0.6, 0.9]], t), threat: through([[0, 1.2], [0.5, 0.9], [0.85, 0]], t), gone: burnt * (0.55 + 0.45 * burnt) };
    default: return { weak: flicker, threat: flicker, gone: 0 };
  }
}

export const intruder: Creature = {
  name: "intruder",
  height: 2.05,
  shadow: 0.61,
  bones: BONES,
  parts: shape,
  acts: ACTS,
  pose,
  glow,
  // From the hem up; the hood goes last, and the higher end leaves it standing until the act is nearly over.
  burns: [0.1, 1.92],
};
