import { face, gapTo, mayAttack, wayTo } from "../minds";
import { castRay } from "../ground";
import { ahead, clamp, type Foe, type FoeKind, headingTo, hurt, moodOf, near, PLAIN, smooth, type Spot, STEP, tell, turnTo, type V3, type Volume, type World } from "../world";
import { shapes } from "./dish-shapes";

/**
 * The Dishwatcher: it sees whatever its red cone falls on, and nothing else. The cone sweeps to and fro by itself; only
 * who stays in it is followed, and shot at. Its legs are worked out here and not in the picture, because they stand on
 * the ground of the level: a foot that is down stays where it is, however the body above it moves and turns.
 * An arrival's `own` may say `stays: true`: it turns, but does not leave its place.
 */
export const WATCH = {
  range: 12, half: (7 * Math.PI) / 180, sweep: Math.PI / 3, round: 6.6, blind: 1.3,
  /** Seconds in the cone until it shoots; it forgives so many of them outside. */
  holds: 0.8, forgives: 0.1, puzzled: 0.9,
  /** Metres a second at which it turns after him, over there where he is. */
  follows: 1.4,
} as const;
export const BEAM = { from: 0.07, lasts: 1.4, every: 0.3, damage: 5, follows: 2.1, wide: 0.44, range: 17, until: 1.3 } as const;
const RESTS = 1.6;
/** Seconds after the beam in which its eye still stands open. */
const OPEN = 0.6;
const STAGGERS = 1.5;
const FLINCHES = 0.46;
/** What a shot at the front of its bowl counts. */
const BOWL = 0.35;
/** Seconds after a stagger in which nothing makes it flinch again. */
const NUMB = 2.4;

// ---------- Its measures, as modelled ----------

export const HIPS: V3 = [0, 1.5, -0.09];
export const NECK: V3 = [0, 1.76, -0.17];
export const HEAD: V3 = [0, 2.06, -0.03];
export const EYE: V3 = [0, 2.076, 0.75];
/** From the eye's joint to the front of its lens. */
export const LENS = 0.1;
export const PLATE: V3 = [0.24, 1.537, -0.45];
export const LEGS: readonly { hip: V3; knee: V3; foot: V3; long: number }[] = ([
  [[0, 1.36, 0.33], [0, 0.85, 0.725], [0, 0.055, 0.753]],
  [[0.31, 1.52, -0.24], [0.72, 0.85, -0.71], [0.753, 0.055, -0.753]],
  [[-0.31, 1.52, -0.24], [-0.72, 0.85, -0.71], [-0.753, 0.055, -0.753]],
] as const).map(([hip, knee, foot]) => ({ hip, knee, foot, long: Math.hypot(...hip.map((v, i) => v - knee[i]!)) + Math.hypot(...knee.map((v, i) => v - foot[i]!)) }));

// ---------- How it holds itself ----------

/** Metres and radians beside the shape as modelled. `fwd` and `up` push the head out on its mast; `open` is how far the shells of the eye stand open. */
export interface Posture {
  x: number; y: number; z: number;
  pitch: number; roll: number;
  fwd: number; up: number; nod: number; tilt: number;
  open: number;
}
const STAND: Posture = { x: 0, y: -0.06, z: 0, pitch: 0, roll: 0, fwd: 0.03, up: 0.04, nod: 0, tilt: 0, open: 0 };
/** How it comes to a key: gently, or falling into it, which stops dead, or thrown, which is quickest at first. */
type Pull = "falls" | "thrown";
type Keys = readonly (readonly [second: number, change: Partial<Posture>, pull?: Pull])[];
const COILED: Partial<Posture> = { y: -0.44, z: -0.24, pitch: -0.24, up: -0.03, fwd: -0.03, nod: -0.28, open: 0.34 };
const DRAWN: Partial<Posture> = { ...COILED, y: -0.46, z: -0.27, pitch: -0.26 };
const SPENT: Partial<Posture> = { y: -0.17, z: -0.05, pitch: -0.02, fwd: 0.14, up: 0.04, nod: 0.1, open: 0.9 };

const ACTS: Readonly<Record<string, { seconds: number; loops?: boolean; keys: Keys }>> = {
  idle: { seconds: WATCH.round, loops: true, keys: [[0, {}]] },
  walk: { seconds: 1.08, loops: true, keys: [[0, {}]] },
  rise: {
    seconds: 1.7, keys: [
      [0, { y: -3.02, nod: -1.45, up: 0.02 }], [0.42, { y: -1.12, nod: -1.45, up: 0.02 }], [0.54, { y: -1.2, nod: -1.38, up: 0.02 }],
      [0.95, { y: -1.12, nod: -1.42, up: 0.03 }], [1.06, { y: -1.2, nod: -1.2, up: 0 }], [1.36, { y: 0.0, nod: 0.42, up: 0.14, pitch: 0.04 }], [1.5, { y: -0.14, nod: -0.08, up: 0 }], [1.7, {}],
    ],
  },
  windup: {
    seconds: WATCH.holds, keys: [
      [0, {}], [0.1, { y: -0.09, up: 0.2, fwd: 0, nod: -0.16, pitch: -0.03, open: 0.14 }], [0.19, { y: -0.13, z: -0.03, up: 0.17, fwd: 0, nod: -0.1, pitch: -0.05, open: 0.04 }],
      [0.46, { ...COILED, y: -0.36, z: -0.17, pitch: -0.17, nod: -0.16, open: 0.1 }], [0.6, COILED], [0.8, DRAWN],
    ],
  },
  beam: {
    seconds: BEAM.lasts, keys: [
      // The blow, its kick, and then it leans against its own beam until that gives out and it stumbles after it.
      [0, DRAWN], [0.07, { y: -0.12, z: 0.2, pitch: 0.17, fwd: 0.34, up: 0.1, nod: 0.12, open: 1.15 }, "thrown"], [0.17, { y: -0.3, z: -0.12, pitch: -0.13, fwd: 0.06, up: 0, nod: -0.1, open: 0.95 }],
      [0.33, { y: -0.2, z: 0.06, pitch: 0.06, fwd: 0.2, up: 0.05, nod: 0.03, open: 1.05 }], [0.72, { y: -0.23, z: -0.01, pitch: 0, fwd: 0.16, up: 0.03, open: 1 }], [1.18, { y: -0.3, z: -0.16, pitch: -0.12, fwd: 0.12, up: 0.02, nod: -0.05, open: 1 }],
      [1.3, { y: -0.16, z: 0.08, pitch: 0.09, fwd: 0.22, up: 0.05, nod: 0.12, open: 0.95 }, "thrown"], [1.4, SPENT],
    ],
  },
  rest: {
    seconds: RESTS, keys: [
      // Hot and out of breath, wide open; then the shells clap shut and it nods off, wakes, puts its feet right and gets up.
      [0, SPENT], [0.18, { y: -0.31, z: 0.03, pitch: 0.08, fwd: 0.1, up: 0.02, nod: 0.4, open: 0.92 }], [0.32, { y: -0.24, z: 0.01, pitch: 0.04, fwd: 0.1, up: 0.04, nod: 0.27, tilt: 0.05, open: 0.98 }],
      [0.46, { y: -0.29, z: 0.02, pitch: 0.07, fwd: 0.09, up: 0.02, nod: 0.36, tilt: 0.07, open: 0.9 }], [0.6, { y: -0.25, z: 0.01, pitch: 0.05, fwd: 0.09, up: 0.04, nod: 0.29, tilt: 0.08, open: 0.92 }],
      [0.72, { y: -0.33, z: 0.03, pitch: 0.09, fwd: 0.08, up: 0.02, nod: 0.64, tilt: 0.1, open: 0 }, "falls"], [0.82, { y: -0.29, z: 0.01, pitch: 0.06, fwd: 0.08, up: 0.03, nod: 0.5, tilt: 0.06 }], [0.98, { y: -0.31, z: 0.02, pitch: 0.07, fwd: 0.08, up: 0.03, nod: 0.56, tilt: 0.08 }],
      [1.06, { y: -0.27, nod: 0.3, tilt: -0.24 }], [1.14, { y: -0.26, nod: 0.24, tilt: 0.22 }], [1.22, { y: -0.26, nod: 0.14, tilt: -0.15 }], [1.3, { y: -0.24, nod: 0.08, tilt: 0.06 }], [1.46, { y: 0, up: 0.12, nod: -0.1 }], [1.6, {}],
    ],
  },
  puzzled: {
    seconds: WATCH.puzzled, keys: [
      [0, {}], [0.1, { y: -0.03, up: 0.16, nod: -0.12 }], [0.24, { x: 0.03, up: 0.12, nod: -0.02, roll: -0.12, tilt: -0.24 }], [0.42, { x: 0.03, up: 0.12, nod: -0.02, roll: -0.13, tilt: -0.26 }], [0.56, { x: -0.03, up: 0.12, roll: 0.12, tilt: 0.22 }], [0.74, { x: -0.03, up: 0.1, roll: 0.12, tilt: 0.22 }], [0.9, {}],
    ],
  },
  flinch: {
    seconds: FLINCHES, keys: [
      [0, {}], [0.05, { y: -0.17, z: 0.17, pitch: 0.24, roll: 0.13, up: 0.1, fwd: 0.08, nod: 0.36, tilt: -0.34, open: 0.12 }, "thrown"], [0.15, { y: -0.25, z: 0.05, pitch: 0.03, roll: -0.08, up: 0, nod: -0.16, tilt: 0.24 }],
      [0.29, { y: -0.03, z: -0.03, pitch: -0.05, roll: 0.03, up: 0.14, nod: -0.1, tilt: -0.1 }], [0.46, {}],
    ],
  },
  stagger: {
    seconds: STAGGERS, keys: [
      [0, {}], [0.09, { y: -0.12, z: -0.1, pitch: -0.2, roll: 0.09, up: 0.14, nod: -0.34, tilt: 0.2, open: 0.7 }], [0.3, { y: -0.29, z: -0.12, pitch: -0.06, roll: -0.12, nod: 0.2, tilt: -0.35, fwd: 0.06, open: 0.8 }],
      [0.48, { y: -0.36, z: 0.02, pitch: 0.12, roll: -0.05, nod: 0.72, tilt: -0.42, fwd: 0.08, open: 0.1 }], [0.64, { y: -0.27, z: 0.01, pitch: 0.07, roll: -0.03, nod: 0.5, tilt: -0.3, fwd: 0.08 }],
      [0.84, { y: -0.3, pitch: 0.08, roll: -0.04, nod: 0.58, tilt: -0.36, fwd: 0.08 }], [1.1, { y: -0.28, pitch: 0.07, roll: -0.03, nod: 0.52, tilt: -0.32, fwd: 0.08 }],
      [1.27, { y: -0.02, up: 0.14, nod: -0.12, tilt: 0.12 }], [1.38, { y: -0.1, up: 0.05, nod: 0.05, tilt: -0.05 }], [1.5, {}],
    ],
  },
  death: {
    seconds: 1.7, keys: [
      [0, {}], [0.12, { y: -0.05, z: -0.08, pitch: -0.2, up: 0.2, nod: -0.45, tilt: 0.3, open: 1.2 }, "thrown"], [0.27, { y: -0.12, z: -0.05, pitch: -0.1, roll: 0.08, up: 0.12, nod: -0.24, tilt: 0.12, open: 1 }],
      // The box strikes the roof, and a moment later the bowl, whose neck gives way.
      [0.56, { y: -1.285, z: 0.1, pitch: 0.06, roll: -0.05, fwd: 0.21, up: 0.06, nod: -0.05, tilt: -0.1, open: 0.8 }, "falls"], [0.66, { y: -1.2, z: 0.12, pitch: 0.02, roll: 0.02, fwd: 0.24, up: -0.02, nod: 0.12, tilt: -0.3, open: 0.75 }],
      [0.79, { y: -1.285, z: 0.13, pitch: 0.06, roll: -0.05, fwd: 0.27, up: -0.17, nod: 0.3, tilt: -0.55, open: 0.7 }, "falls"], [0.88, { y: -1.285, z: 0.13, pitch: 0.06, roll: -0.05, fwd: 0.27, up: -0.12, nod: 0.24, tilt: -0.5, open: 0.65 }], [1, { y: -1.285, z: 0.13, pitch: 0.06, roll: -0.05, fwd: 0.27, up: -0.155, nod: 0.3, tilt: -0.57, open: 0.6 }], [1.7, { y: -1.285, z: 0.13, pitch: 0.06, roll: -0.05, fwd: 0.27, up: -0.155, nod: 0.3, tilt: -0.6, open: 0.5 }],
    ],
  },
};
export const SECONDS: Readonly<Record<string, { seconds: number; loops: boolean }>> = Object.fromEntries(Object.entries(ACTS).map(([name, { seconds, loops = false }]) => [name, { seconds, loops }]));

const CHANNELS = Object.keys(STAND) as (keyof Posture)[];
export function postureOf(act: string, t: number): Posture {
  const { keys } = ACTS[act] ?? ACTS.idle!;
  const next = keys.findIndex(([at]) => at > t);
  const [from, to] = next < 0 ? [keys[keys.length - 1]!, keys[keys.length - 1]!] : next === 0 ? [keys[0]!, keys[0]!] : [keys[next - 1]!, keys[next]!];
  const on = to === from ? 0 : clamp((t - from[0]) / (to[0] - from[0]), 0, 1);
  const k = to[2] === "falls" ? on ** 2.2 : to[2] === "thrown" ? 1 - (1 - on) ** 2.2 : smooth(0, 1, on);
  return Object.fromEntries(CHANNELS.map((name) => {
    const [a, b] = [from[1][name] ?? STAND[name], to[1][name] ?? STAND[name]];
    return [name, a + (b - a) * k];
  })) as unknown as Posture;
}

// ---------- What it does with its weight ----------

interface Swing { at: number; v: number }
const still = (): Swing => ({ at: 0, v: 0 });
/** A spring of so many swings a second; `dull` 1 comes to rest without swinging at all. */
function sway(one: Swing, to: number, often: number, dull: number, dt: number): void {
  const w = often * Math.PI * 2;
  one.v += ((to - one.at) * w * w - 2 * dull * w * one.v) * dt;
  one.at += one.v * dt;
}

export interface Leg {
  /** Its foot in the world. */
  x: number; y: number; z: number;
  /** Where it was lifted, how far it is on its way, or null while it stands, and how long a step takes. */
  from: V3;
  k: number | null;
  lasts: number;
  /** Metres above the floor; and how often it has come down so far. */
  up: number;
  lands: number;
}
/** All of it that swings, drags behind and steps. */
export interface Body {
  legs: Leg[];
  /** The reflector follows the eye: its turn, and its nod. */
  dish: Swing;
  nod: Swing;
  /** Swings of the arm before it and of the cables, aside and forth. */
  arm: [Swing, Swing];
  cables: [Swing, Swing];
  /** The body gives way to the side on which no foot stands. */
  shift: [Swing, Swing];
  /** It walks with bent knees. */
  low: Swing;
  v: V3;
  /** Its heading a step ago. */
  heading: number;
}
interface Stand extends Spot { heading: number }
/** What the mind asks of the body in one step. */
interface Drive {
  act: string;
  t: number;
  vx: number;
  vz: number;
  /** Where the eye looks, beside its own heading, and how far down. */
  look: number;
  down: number;
}

const homeOf = (at: Stand, i: number, spread: number, turn = 0): { x: number; z: number } => {
  const [x, , z] = LEGS[i]!.foot;
  const [s, c] = [Math.sin(at.heading + turn), Math.cos(at.heading + turn)];
  return { x: at.x + (z * s + x * c) * spread, z: at.z + (z * c - x * s) * spread };
};
export function bodyAt(at: Stand): Body {
  return {
    legs: LEGS.map((_, i) => {
      const { x, z } = homeOf(at, i, 1);
      return { x, y: at.y, z, from: [x, at.y, z], k: null, lasts: 1, up: 0, lands: 0 };
    }),
    dish: still(), nod: still(), arm: [still(), still()], cables: [still(), still()], shift: [still(), still()], low: still(), v: [0, 0, 0], heading: at.heading,
  };
}

/** How it steps in each act: how wide it stands, whether at the double, and from how far out of place a foot is put right. */
const STEPS: Readonly<Record<string, { spread: number; lasts: number; high: number; from: number; leads: number }>> = {
  walk: { spread: 1, lasts: 0.36, high: 0.24, from: 0.26, leads: 0.42 },
  windup: { spread: 1.24, lasts: 0.14, high: 0.17, from: 0.1, leads: 0 },
  beam: { spread: 1.24, lasts: 0.14, high: 0.1, from: 0.4, leads: 0 },
  rest: { spread: 1.12, lasts: 0.4, high: 0.12, from: 0.5, leads: 0 },
  stagger: { spread: 1.1, lasts: 0.17, high: 0.13, from: 0.17, leads: 0.16 },
  flinch: { spread: 1.12, lasts: 0.12, high: 0.15, from: 0.05, leads: 0.1 },
  /** One foot after the other back under itself, before it gets up. */
  gathers: { spread: 1, lasts: 0.2, high: 0.12, from: 0.1, leads: 0 },
};
const GATHERS = 0.75;
/** A crane's step: up at once, a long look, and down with care; at the double it only stamps. */
const lift = (k: number, high: number): number => high * smooth(0, 0.35, k) * (1 - smooth(0.62, 1, k) ** 1.4);

function tread(body: Body, at: Stand, drive: Drive, dt: number): void {
  const { spread, lasts, high, from, leads } = STEPS[drive.act === "rest" && drive.t > GATHERS ? "gathers" : drive.act] ?? STEPS.walk!;
  const turning = clamp(turnTo(body.heading, at.heading) / dt, -2, 2);
  const goes = Math.hypot(drive.vx, drive.vz) > 0.05 || Math.abs(turning) > 0.05;
  const places = body.legs.map((_, i) => {
    const { x, z } = homeOf(at, i, spread, turning * leads);
    return { x: x + drive.vx * leads, z: z + drive.vz * leads };
  });
  body.legs.forEach((leg, i) => {
    if (leg.k === null) return;
    leg.k = Math.min(1, leg.k + dt / leg.lasts);
    const left = (1 - leg.k) * leg.lasts;
    const to = { x: places[i]!.x + drive.vx * left, z: places[i]!.z + drive.vz * left };
    const on = smooth(0.08, 0.92, leg.k);
    [leg.x, leg.z] = [leg.from[0] + (to.x - leg.from[0]) * on, leg.from[2] + (to.z - leg.from[2]) * on];
    leg.y = leg.from[1] + (at.y - leg.from[1]) * on;
    leg.up = lift(leg.k, high);
    if (leg.k < 1) return;
    [leg.k, leg.up, leg.y] = [null, 0, at.y];
    leg.lands++;
    body.arm[1].v += 0.5;
    body.cables[1].v -= 0.35;
  });
  const flying = body.legs.filter(({ k }) => k !== null);
  if (flying.length > 1 || (flying.length === 1 && (lasts > 0.3 || flying[0]!.k! < 0.75))) return;
  let [worst, most] = [-1, goes ? from : from * 0.7];
  body.legs.forEach((leg, i) => {
    const off = Math.hypot(leg.x - places[i]!.x, leg.z - places[i]!.z);
    if (leg.k === null && off > most) [worst, most] = [i, off];
  });
  if (worst < 0) return;
  const leg = body.legs[worst]!;
  Object.assign(leg, { k: 0, lasts, from: [leg.x, leg.y, leg.z] });
}

/** One step of its body. `at` is where it stands by now. */
export function moveBody(body: Body, at: Stand, drive: Drive, dt: number): void {
  if (dt <= 0) return;
  const planted = drive.act === "rise" || drive.act === "death";
  if (!planted) tread(body, at, drive, dt);
  const [s, c] = [Math.sin(at.heading), Math.cos(at.heading)];
  const before = body.dish.v;
  // The eye goes first and drags the great bowl after it.
  sway(body.dish, drive.look, drive.act === "beam" || drive.act === "windup" ? 2.6 : 1.7, 0.62, dt);
  sway(body.nod, clamp(drive.down * 0.75, -0.1, 0.5), 2.2, 0.7, dt);
  body.arm[0].v -= (body.dish.v - before) * 0.35;
  for (const one of body.arm) sway(one, 0, 3.6, 0.16, dt);
  const [ax, az] = [(drive.vx - body.v[0]) / dt, (drive.vz - body.v[2]) / dt].map((v) => clamp(v, -12, 12)) as [number, number];
  body.v = [drive.vx, 0, drive.vz];
  const turning = turnTo(body.heading, at.heading) / dt;
  sway(body.cables[0], clamp(-(ax * c - az * s) * 0.05 + turning * 0.18 - (body.dish.v - before) * 0.3, -0.5, 0.5), 0.95, 0.12, dt);
  sway(body.cables[1], clamp((ax * s + az * c) * 0.05, -0.5, 0.5), 0.95, 0.12, dt);
  // Away from the foot in the air, over the two that stand.
  let [left, forth] = [0, 0];
  body.legs.forEach((leg, i) => {
    if (leg.k === null) return;
    const { foot } = LEGS[i]!;
    [left, forth] = [left - Math.sign(foot[0]) * 0.055, forth - Math.sign(foot[2]) * 0.045];
  });
  sway(body.shift[0], left, 1.5, 0.6, dt);
  sway(body.shift[1], forth, 1.5, 0.6, dt);
  sway(body.low, drive.act === "walk" ? 0.07 : 0, 1.2, 0.7, dt);
  body.heading = at.heading;
}

// ---------- Where all of it is ----------

const aboutX = ([x, y, z]: V3, a: number): V3 => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
const aboutY = ([x, y, z]: V3, a: number): V3 => [x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a)];
const aboutZ = ([x, y, z]: V3, a: number): V3 => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];
const plus = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const less = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** Everything the picture needs to know, in the creature's own metres. */
export interface Stance {
  hips: V3;
  pitch: number;
  roll: number;
  /** The head on its mast: how far it is pushed out, and its turns. */
  mast: { fwd: number; up: number };
  dish: number;
  nod: number;
  tilt: number;
  eye: { down: number; aside: number };
  open: number;
  arm: [number, number];
  cables: [number, number];
  feet: { at: V3; up: number }[];
}

const share = (x: number): number => x - Math.floor(x);
/** Out of the roof its legs come folded, and are thrown out one after the other; at its end they slip away under it. */
const THROWN = [0.5, 0.66, 0.82] as const;
function feetOf(act: string, t: number, feet: Stance["feet"], hips: V3): Stance["feet"] {
  if (act === "rise") {
    return feet.map((_, i) => {
      const { foot, hip } = LEGS[i]!;
      const far = Math.hypot(foot[0], foot[2]);
      const [dx, dz] = [foot[0] / far, foot[2] / far];
      const own = THROWN[i]!;
      const k = clamp((t - own) / 0.2, 0, 1);
      const folded: V3 = [hip[0] + dx * 0.12, hip[1] + hips[1] - 0.12, hip[2] + dz * 0.12];
      // Over and out like the rib of an umbrella, and down hard.
      const on = 1 - (1 - k) ** 2;
      const over = 0.62 * Math.sin(Math.PI * Math.min(1, k * 1.02)) ** 0.8;
      return { at: [folded[0] + (foot[0] - folded[0]) * on, Math.max(k > 0 ? 0.055 : -9, folded[1] + (foot[1] - folded[1]) * k * k + over), folded[2] + (foot[2] - folded[2]) * on], up: k < 1 ? 0.3 : 0 };
    });
  }
  if (act !== "death") return feet;
  return feet.map(({ at, up }, i) => {
    const y = at[1] - up * smooth(0, 0.3, t);
    // The front leg goes first, and out to its right: the bowl will lie where it stood.
    if (i === 0) {
      const on = clamp((t - 0.24) / 0.28, 0, 1) ** 1.6;
      return { at: [at[0] + (-1.08 - at[0]) * on, y, at[2] + (0.4 - at[2]) * on], up: 0 };
    }
    const far = Math.hypot(at[0], at[2]) || 1;
    const slides = (i === 1 ? 0.65 : 0.6) * smooth(0.26 + i * 0.03, 0.6, t);
    return { at: [at[0] + (at[0] / far) * slides, y, at[2] + (at[2] / far) * slides], up: 0 };
  });
}

export function stanceOf(act: string, t: number, at: Stand, body: Body, look: number, down: number, clock = 0): Stance {
  const p = postureOf(act, t);
  const [s, c] = [Math.sin(at.heading), Math.cos(at.heading)];
  const feet = body.legs.map((leg): Stance["feet"][number] => {
    const [dx, dz] = [leg.x - at.x, leg.z - at.z];
    return { at: [dx * c - dz * s, leg.y - at.y + leg.up + 0.055, dx * s + dz * c], up: leg.up };
  });
  const lively = act === "idle" || act === "walk" || act === "puzzled" ? 1 : 0;
  // It hums while it works: the body in a slow breath, and in the beam all of it trembles.
  const breath = Math.sin(clock * 1.9) * lively;
  const shakes = act === "beam" ? smooth(0, 0.1, t) * (1 - smooth(1.15, 1.35, t)) : act === "windup" ? smooth(0.5, 0.8, t) * 0.5 : 0;
  const hips: [number, number, number] = [p.x + body.shift[0].at + shakes * 0.006 * Math.sin(clock * 71), p.y - body.low.at + 0.012 * breath, p.z + body.shift[1].at + shakes * 0.008 * Math.sin(clock * 83)];
  const [pitch, roll] = [p.pitch + body.low.at * 0.5 - body.shift[1].at * 0.5, p.roll - body.shift[0].at * 0.7];
  const own = feetOf(act, t, feet, hips);
  // Feet that stand wide pull the body down between them.
  if (act !== "rise") {
    for (let round = 0; round < 3; round++) {
      own.forEach(({ at: foot }, i) => {
        const { hip, long } = LEGS[i]!;
        const joint = plus(plus(aboutZ(aboutX(less(hip, HIPS), pitch), roll), HIPS), hips);
        const flat = Math.hypot(joint[0] - foot[0], joint[2] - foot[2]);
        const most = Math.sqrt(Math.max(0.01, (long * 0.996) ** 2 - flat * flat));
        hips[1] -= Math.max(0, joint[1] - foot[1] - most);
      });
    }
  }
  const nod = p.nod + body.nod.at + 0.014 * Math.sin(clock * 1.9 - 0.7) * lively + shakes * 0.012 * Math.sin(clock * 97);
  // The rim has to clear the box: the further it nods, the further the mast pushes it out.
  const clears = nod > 0 ? Math.max(0, 0.62 * Math.sin(Math.min(1.2, nod)) - 0.07) : 0;
  const limp = act === "death" ? 1 : act === "stagger" ? 1 - smooth(1.15, 1.4, t) : act === "rest" ? smooth(OPEN, OPEN + 0.12, t) * (1 - smooth(1, 1.4, t)) : act === "rise" ? 1 - smooth(1.2, 1.55, t) : 0;
  return {
    hips, pitch, roll, mast: { fwd: p.fwd + clears, up: p.up + 0.008 * Math.sin(clock * 1.9 - 0.4) * lively + clears * 0.35 },
    dish: body.dish.at + shakes * 0.01 * Math.sin(clock * 61), nod, tilt: p.tilt,
    eye: { down: clamp(down - nod - pitch, -0.7, 0.7) * (1 - limp) + limp * 0.35, aside: clamp(turnTo(body.dish.at, look), -0.6, 0.6) * (1 - limp) },
    open: p.open, arm: [body.arm[0].at, body.arm[1].at], cables: [body.cables[0].at, body.cables[1].at], feet: own,
  };
}
/** A point of the body as modelled, in the creature's own metres now. */
export const onBody = ({ hips, pitch, roll }: Stance, p: V3): V3 => plus(plus(aboutZ(aboutX(less(p, HIPS), pitch), roll), HIPS), hips);
/** A point of the head as modelled. */
export function onHead(stance: Stance, p: V3): V3 {
  const { mast, dish, nod, tilt } = stance;
  const own = plus(aboutZ(aboutX(less(p, HEAD), nod), tilt), plus(less(HEAD, NECK), [0, mast.up, mast.fwd]));
  return onBody(stance, plus(aboutY(own, dish), NECK));
}

// ---------- Its mind ----------

export interface Dish {
  stays: boolean;
  body: Body;
  /** Seconds in its round of looking, and where that leads. */
  sweep: number;
  look: number;
  down: number;
  /** Seconds since he left its cone, and since it lost him, or null; and the way that leads away from him then. */
  outside: number;
  lost: number | null;
  away: -1 | 1;
  /** The spot that the beam burns, how long until it may hurt again, and where it ends. */
  spot: Spot;
  burn: number;
  ends: V3;
  /** For how long it has seen nothing of him; whether it is going, and turning. */
  unseen: number;
  goes: -1 | 0 | 1;
  turns: boolean;
  numb: number;
  sore: number;
  /** How bright its cone is, 0 to 1. */
  shines: number;
}
type Watcher = Foe<Dish>;

/** To and fro, with a moment at either end. Seconds of its round, to -1..1. */
export function sweepAt(seconds: number): number {
  const k = share(seconds / WATCH.round) * 2;
  const one = (x: number): number => {
    const on = clamp((x - 0.06) / 0.88, 0, 1);
    return on < 0.12 ? (on * on) / 0.24 / 0.88 : on > 0.88 ? 1 - ((1 - on) * (1 - on)) / 0.24 / 0.88 : (on - 0.06) / 0.88;
  };
  return k < 1 ? one(k) * 2 - 1 : 1 - one(k - 1) * 2;
}
/** The second of its round at which it looks there, going on the way it went. */
function sweepFrom(look: number, before: number): number {
  const goal = clamp(look / WATCH.sweep, -1, 1);
  const half = share(before / WATCH.round) < 0.5 ? 0 : 0.5;
  let [low, high] = [0, 0.5];
  for (let i = 0; i < 18; i++) {
    const middle = (low + high) / 2;
    if ((sweepAt((half + middle) * WATCH.round) < goal) === (half === 0)) low = middle;
    else high = middle;
  }
  return (half + low) * WATCH.round;
}

export const actOf = ({ mood, own, pace }: Watcher): string => {
  if (mood === "lunge") return "beam";
  if (mood !== "chase" && mood !== "held") return mood;
  if (own.lost !== null) return "puzzled";
  return own.goes !== 0 && Math.hypot(pace.ahead, pace.left) > 0.12 ? "walk" : "idle";
};
/** For the picture: how a nightmare with this number holds itself, in any act, with its feet and its swings as they are now. */
export const STANCES = new Map<number, (act: string, t: number) => Stance>();
const stanceNow = (foe: Watcher, w: World): Stance => stanceOf(actOf(foe), actOf(foe) === "puzzled" ? foe.own.lost! : foe.t, foe, foe.own.body, foe.own.look, foe.own.down, w.dream);

const inWorld = (foe: Foe, [x, y, z]: V3): Spot => ahead(foe, z, x, y);
export function lensOf(foe: Watcher, w: World): Spot {
  const stance = stanceNow(foe, w);
  const { x, y, z } = inWorld(foe, onHead(stance, EYE));
  const [yaw, down] = [foe.heading + foe.own.look, foe.own.down];
  return { x: x + Math.sin(yaw) * Math.cos(down) * LENS, y: y - Math.sin(down) * LENS, z: z + Math.cos(yaw) * Math.cos(down) * LENS };
}
/** Whether he stands in its cone, in plain sight. */
export function catches(w: World, foe: Watcher): boolean {
  const { hero } = w;
  const gap = gapTo(w, foe);
  if (gap > WATCH.range || gap < WATCH.blind || Math.abs(hero.y - foe.y) > 3) return false;
  if (Math.abs(turnTo(foe.heading + foe.own.look, headingTo(foe, hero))) > WATCH.half + Math.min(0.06, 0.15 / gap)) return false;
  return seesFrom(w, lensOf(foe, w), { x: hero.x, y: hero.y + 1.2, z: hero.z });
}
function seesFrom(w: World, eye: Spot, to: Spot): boolean {
  const way: V3 = [to.x - eye.x, to.y - eye.y, to.z - eye.z];
  const far = Math.hypot(...way) || 1e-3;
  return castRay(w, [eye.x, eye.y, eye.z], [way[0] / far, way[1] / far, way[2] / far], far).what === null;
}

function walks(w: World, foe: Watcher, dt: number): void {
  const { own } = foe;
  const { hero } = w;
  const gap = gapTo(w, foe);
  const seen = seesFrom(w, { x: foe.x, y: foe.y + 1.9, z: foe.z }, { x: hero.x, y: hero.y + 1.2, z: hero.z });
  own.unseen = seen ? 0 : own.unseen + dt;
  // It comes when he is out of its reach, or has hidden for long, and gives way to whoever gets under its feet.
  if (own.goes === 0 && !own.stays) own.goes = gap < 2.6 ? -1 : gap > WATCH.range - 0.7 || own.unseen > 3 ? 1 : 0;
  else if (own.stays || (own.goes === 1 && seen && gap < 9.5) || (own.goes === -1 && gap > 4)) own.goes = 0;
  const to = headingTo(foe, hero);
  const off = Math.abs(turnTo(foe.heading, to));
  own.turns = off > (own.turns ? 0.1 : 0.55);
  if (own.turns) foe.heading += clamp(turnTo(foe.heading, to), -1, 1) * Math.min(1, (own.sore > 0 ? 1.15 : 0.6) * dt);
  const { speed } = dish.tune;
  const way = own.goes === 1 ? wayTo(w, foe) : to + Math.PI;
  const [vx, vz] = own.goes === 0 ? [0, 0] : [Math.sin(way) * speed, Math.cos(way) * speed];
  [foe.vx, foe.vz] = [near(foe.vx, vx, 0.12, dt), near(foe.vz, vz, 0.12, dt)];
}

/** Turns its eye to him, no faster than a spot over there may move. */
function follows(w: World, foe: Watcher, fast: number, dt: number): void {
  const { own } = foe;
  const gap = Math.max(1.5, gapTo(w, foe));
  const to = clamp(turnTo(foe.heading, headingTo(foe, w.hero)), -1.35, 1.35);
  own.look += clamp(turnTo(own.look, to), -(fast / gap) * dt, (fast / gap) * dt);
  own.down = near(own.down, clamp(Math.atan2(1, gap), 0.02, 0.6), 0.1, dt);
}

function burns(w: World, foe: Watcher, dt: number): void {
  const { own, t } = foe;
  const { hero } = w;
  // The spot runs after him, and he is faster.
  const [dx, dz] = [hero.x - own.spot.x, hero.z - own.spot.z];
  const [far, most] = [Math.hypot(dx, dz) || 1e-3, BEAM.follows * dt];
  const on = Math.min(1, most / far);
  own.spot = { x: own.spot.x + dx * on, y: near(own.spot.y, hero.y, 0.08, dt), z: own.spot.z + dz * on };
  const to = turnTo(foe.heading, headingTo(foe, own.spot));
  own.look = clamp(to, -1.4, 1.4);
  const eye = lensOf(foe, w);
  own.down = near(own.down, clamp(Math.atan2(eye.y - own.spot.y - 0.45, Math.max(0.6, Math.hypot(own.spot.x - eye.x, own.spot.z - eye.z))), 0, 0.9), 0.05, dt);
  const way: V3 = [own.spot.x - eye.x, own.spot.y + 0.45 - eye.y, own.spot.z - eye.z];
  const long = Math.hypot(...way) || 1e-3;
  const one: V3 = [way[0] / long, way[1] / long, way[2] / long];
  const reach = castRay(w, [eye.x, eye.y, eye.z], one, BEAM.range).far;
  own.ends = [eye.x + one[0] * reach, eye.y + one[1] * reach, eye.z + one[2] * reach];
  own.burn = Math.max(0, own.burn - dt);
  if (t < BEAM.from || t > BEAM.until || own.burn > 0) return;
  const flat = Math.hypot(one[0], one[2]) || 1e-3;
  const at = clamp(((hero.x - eye.x) * one[0] + (hero.z - eye.z) * one[2]) / (flat * flat), 0, reach);
  const high = eye.y + one[1] * at - hero.y;
  if (Math.hypot(eye.x + one[0] * at - hero.x, eye.z + one[2] * at - hero.z) > BEAM.wide || high > 1.85 || high < -0.25) return;
  if (!hurt(w, BEAM.damage, eye)) return;
  own.burn = BEAM.every;
  // It burns on: the moment of mercy after a blow would outlast it.
  hero.safe = Math.min(hero.safe, BEAM.every - STEP);
}

export const dish: FoeKind = {
  says: "Stay out of its red searchlight — its armoured bowl only opens its eye when it fires.",
  tune: {
    ...PLAIN, radius: 0.5, weakRadius: 0.24, faces: -1, health: 120, speed: 0.6, tall: 2.7, ranged: true, heavy: true,
    rise: 1.7, near: WATCH.range, ring: 9, windup: WATCH.holds, lunge: BEAM.lasts, lungeSpeed: 0, reach: BEAM.range, damage: BEAM.damage, rest: RESTS, flinch: FLINCHES, stagger: STAGGERS, kick: 0.25, stops: 0,
  },
  shapes,
  starts(_, foe: Watcher, { stays = false }) {
    foe.own = {
      stays: Boolean(stays), body: bodyAt(foe), sweep: foe.side === 1 ? WATCH.round / 4 : (WATCH.round * 3) / 4, look: 0, down: 0.12, outside: 0, lost: null, away: 1,
      spot: { x: foe.x, y: foe.y, z: foe.z }, burn: 0, ends: [foe.x, foe.y, foe.z], unseen: 0, goes: 0, turns: false, numb: 0, sore: 0, shines: 0,
    };
  },
  think(w, foe: Watcher, dt) {
    const { own } = foe;
    // Whatever carries it carries its feet too.
    const [cx, cy, cz] = [foe.x - foe.was.x, foe.y - foe.was.y, foe.z - foe.was.z];
    if (cx || cy || cz) for (const leg of own.body.legs) {
      [leg.x, leg.y, leg.z] = [leg.x + cx, leg.y + cy, leg.z + cz];
      leg.from = [leg.from[0] + cx, leg.from[1] + cy, leg.from[2] + cz];
    }
    [own.numb, own.sore] = [Math.max(0, own.numb - dt), Math.max(0, own.sore - dt)];
    // It waits for him as long as he likes, and never comes out anew somewhere else.
    if (gapTo(w, foe) < 30) foe.lost = 0;
    if (foe.mood !== "chase" && foe.mood !== "stagger") [foe.vx, foe.vz] = [near(foe.vx, 0, 0.05, dt), near(foe.vz, 0, 0.05, dt)];
    switch (foe.mood) {
      case "rise":
        if (foe.t >= dish.tune.rise) {
          moodOf(foe, "chase");
          own.body = bodyAt(foe);
        }
        break;
      case "chase": {
        walks(w, foe, dt);
        if (own.lost !== null) {
          own.lost += dt;
          own.look = clamp(own.look + (Math.cos((own.lost / WATCH.puzzled) * Math.PI * 2) * 1.5 + own.away * 0.45) * dt, -1.35, 1.35);
          // To and fro, and then on to where he is not.
          if (own.lost >= WATCH.puzzled) [own.lost, own.sweep] = [null, sweepFrom(own.look, own.away > 0 ? 0 : WATCH.round / 2)];
        } else {
          own.sweep += dt;
          own.look += clamp(sweepAt(own.sweep) * WATCH.sweep - own.look, -1.6 * dt, 1.6 * dt);
        }
        own.down = near(own.down, 0.12, 0.2, dt);
        if (own.lost === null && foe.t > 0.35 && mayAttack(w, foe) && catches(w, foe)) {
          moodOf(foe, "windup");
          [own.outside, own.lost, own.goes, own.turns] = [0, null, 0, false];
          tell(w, "windup", foe);
        }
        break;
      }
      case "windup":
        // It stares for a moment before it follows, and it follows slower than he runs.
        if (foe.t > 0.12) follows(w, foe, WATCH.follows, dt);
        own.outside = catches(w, foe) ? 0 : own.outside + dt;
        if (own.outside > WATCH.forgives) {
          moodOf(foe, "chase");
          own.lost = 0;
          own.away = turnTo(foe.heading + own.look, headingTo(foe, w.hero)) > 0 ? -1 : 1;
          w.events.push({ kind: "own", what: "dish-loses", x: foe.x, y: foe.y + 2, z: foe.z });
          break;
        }
        if (foe.t < WATCH.holds) break;
        moodOf(foe, "lunge");
        tell(w, "lunge", foe);
        {
          const [way, gap] = [foe.heading + own.look, gapTo(w, foe)];
          own.spot = { x: foe.x + Math.sin(way) * gap, y: w.hero.y, z: foe.z + Math.cos(way) * gap };
          own.burn = 0;
        }
        break;
      case "lunge":
        burns(w, foe, dt);
        if (foe.t < BEAM.lasts) break;
        moodOf(foe, "rest");
        break;
      case "rest":
      case "flinch":
      case "stagger":
        if (foe.mood === "stagger") {
          // Three steps backwards, as fast as three legs can.
          const back = 1.5 * smooth(0, 0.08, foe.t) * (1 - smooth(0.28, 0.5, foe.t));
          [foe.vx, foe.vz] = [-Math.sin(foe.heading) * back, -Math.cos(foe.heading) * back];
        } else if (own.sore > 0 && foe.mood === "rest") face(foe, headingTo(foe, w.hero), dt, 0.004);
        own.down = near(own.down, foe.mood === "rest" && foe.t < OPEN ? 0.12 : 0.4, 0.15, dt);
        own.look = near(own.look, 0, 0.5, dt);
        if (foe.t < { rest: RESTS, flinch: FLINCHES, stagger: STAGGERS }[foe.mood]) break;
        moodOf(foe, "chase");
        own.sweep = sweepFrom(own.look, own.sweep);
        break;
      default:
    }
    const act = actOf(foe);
    moveBody(own.body, foe, { act, t: foe.t, vx: foe.vx, vz: foe.vz, look: own.look, down: own.down }, dt);
    // Its light draws in while it wonders, for it sees nobody then.
    const wonders = own.lost !== null && own.lost < WATCH.puzzled - 0.25;
    own.shines = near(own.shines, foe.mood !== "chase" && foe.mood !== "windup" ? 0 : wonders ? 0.3 : 1, foe.mood === "chase" ? 0.09 : 0.03, dt);
  },
  takes(w, foe: Watcher, { points, weak, by }, way) {
    const { own, mood } = foe;
    const [s, c] = [Math.sin(foe.heading), Math.cos(foe.heading)];
    if (own.body) {
      own.body.nod.v += (way[0] * s + way[2] * c) * 1.6;
      own.body.arm[0].v += (way[0] * c - way[2] * s) * 1.4 + 0.8;
      own.body.cables[1].v -= 0.8;
    }
    if (!weak && by !== "angel") {
      if (mood !== "rest" && mood !== "stagger") w.events.push({ kind: "own", what: "dish-clang", x: foe.x, y: foe.y + 2, z: foe.z });
      return points;
    }
    own.sore = 2.5;
    // Its eye, wide open, or its plate while it aims: that ends it.
    if (mood === "lunge" || mood === "windup") {
      moodOf(foe, "stagger");
      own.numb = STAGGERS + NUMB;
      w.events.push({ kind: "own", what: "dish-breaks", x: foe.x, y: foe.y + 1.9, z: foe.z });
    } else if (mood === "chase" && own.numb === 0) {
      moodOf(foe, "flinch");
      own.lost = null;
      own.numb = 1;
    }
    return points;
  },
  danger: (foe: Watcher) => (foe.mood === "windup" ? WATCH.holds - foe.t : foe.mood === "lunge" && foe.t < BEAM.until ? 0 : null),
  doing(foe: Watcher, w) {
    const act = actOf(foe);
    const { x, y, z, heading, own: { body, look, down } } = foe;
    STANCES.set(foe.id, (one, t) => stanceOf(one, t, { x, y, z, heading }, body, look, down, w.dream));
    return act === "idle" || act === "walk" ? { act, t: null } : { act, t: act === "puzzled" ? foe.own.lost : foe.t };
  },
  volumes(foe: Watcher, w) {
    const stance = stanceNow(foe, w);
    const { hero } = w;
    const [s, c] = [Math.sin(foe.heading), Math.cos(foe.heading)];
    const list: Volume[] = [];
    const add = (p: V3, r: number, more: Partial<Volume> = {}): void => void list.push({ ...inWorld(foe, p), r, ...more });
    // The plate lies on its back: nobody hits it through the box.
    const plate = inWorld(foe, onBody(stance, PLATE));
    const behind = (plate.x - hero.x) * s + (plate.z - hero.z) * c;
    if (behind > 0.08 * Math.hypot(plate.x - hero.x, plate.z - hero.z)) add(onBody(stance, PLATE), 0.23, { weak: true });
    const eye = inWorld(foe, onHead(stance, EYE));
    const facing = foe.heading + stance.dish;
    const before = (hero.x - eye.x) * Math.sin(facing) + (hero.z - eye.z) * Math.cos(facing) > 0;
    const bare = stance.open > 0.5 && (foe.mood === "lunge" || foe.mood === "rest" || foe.mood === "stagger");
    if (before) add(onHead(stance, EYE), bare ? 0.21 : 0.12, bare ? { weak: true } : {});
    // Shots glance off the great bowl as long as it holds it up before itself.
    const shield = before && foe.mood !== "rest" && foe.mood !== "stagger" && foe.mood !== "held" ? { worth: BOWL } : {};
    add(onHead(stance, [0, 2.082, 0.1]), 0.3, shield);
    for (let i = 0; i < 6; i++) add(onHead(stance, [Math.sin((i * Math.PI) / 3) * 0.37, 2.082 + Math.cos((i * Math.PI) / 3) * 0.37, 0.16]), 0.25, shield);
    add(onBody(stance, [0, 1.51, -0.09]), 0.29);
    return list;
  },
};
