import { Quaternion } from "three";
import { SANDGLASS, sandglass } from "../../../src/levels/foes/sandglass";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Act, type Glow, lerp, type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { drift, ease, flow, stride, swing } from "./motion";
import { about, arms, flat, HIP, lay, legs, pour, thread, TRUNK } from "./sandglass-rig";
import { SIDES } from "./terror-kit";

/** How the Sandglass moves: a stiff thing on stilts, whose arms go like the hands of a clock, and which stands on its hands to begin anew. */

const { tune } = sandglass;
const { turn: TURN, topples: TOPPLES, hits: HITS } = SANDGLASS;
export const STALK = 0.62;
const DEATH = 1.45;
export const acts: Record<string, Act> = {
  idle: { seconds: 3.2, loops: true }, stalk: { seconds: STALK, loops: true }, rise: { seconds: tune.rise, loops: false },
  windup: { seconds: tune.windup, loops: false }, strike: { seconds: tune.lunge, loops: false }, rest: { seconds: tune.rest, loops: false },
  turn: { seconds: TURN.lasts, loops: false }, topple: { seconds: TOPPLES, loops: false },
  flinch: { seconds: tune.flinch, loops: false }, stagger: { seconds: tune.stagger, loops: false }, death: { seconds: DEATH, loops: false },
};
export const blend = (act: string, before: string): number => ({ strike: 0.03, flinch: 0.07, stagger: 0.1, topple: 0.16, death: 0.1, turn: 0.24, windup: 0.2, rest: 0.05 })[act] ?? (before === "turn" || before === "topple" ? 0.1 : 0.28);

/** What the rules tell its body; in the workshop there is nobody to tell it, and its acts speak for themselves. */
export interface Told {
  sand: number;
  runs: boolean;
}
const isTold = (own: unknown): own is Told => typeof own === "object" && own !== null && "sand" in own;

/** Where all of it is at one moment. Places are in the creature's own metres; a hand or foot has `holds` 1 where the floor holds it. */
interface Stance {
  /** The middle of the lower plate, and how far its body is tipped forward, turned and leant. */
  at: [number, number, number];
  pitch: number;
  yaw: number;
  roll: number;
  /** Wrists where they hang from its body, right one first; the place in the world that draws them, how much, and which way the hand lies there. */
  hangs: [Vec3, Vec3];
  grips: [Vec3, Vec3];
  held: [number, number];
  lies: [Quaternion, Quaternion];
  /** Ankles: standing in the world, or kept to the body while `loose` is 1. */
  feet: [Vec3, Vec3];
  loose: [number, number];
  airs: [Vec3, Vec3];
  /** How far a foot is up on its toes. */
  tips: [number, number];
  claws: [number, number];
  neck: Vec3;
  jaw: number;
}
const still = (): Stance => ({
  at: [0, HIP - 0.022, 0], pitch: 0, yaw: 0, roll: 0,
  hangs: [arms[0]!.at, arms[1]!.at], grips: [arms[0]!.at, arms[1]!.at], held: [0, 0], lies: [new Quaternion(), new Quaternion()],
  feet: [legs[0]!.at, legs[1]!.at], loose: [0, 0], airs: [legs[0]!.at, legs[1]!.at], tips: [0, 0], claws: [0.12, 0.12], neck: [0, 0, 0], jaw: 0,
});
const between = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const plus = (a: Vec3, x: number, y: number, z: number): Vec3 => [a[0] + x, a[1] + y, a[2] + z];
/** A wrist on the dial about a shoulder: `hour` 6 hangs down, 3 or 9 points to its side, 12 straight up; `forth` metres before it. */
const dial = (n: 0 | 1, hour: number, long: number, forth = 0): Vec3 => {
  const a = (Math.abs(hour - 6) / 6) * Math.PI;
  const [x, y, z] = arms[n]!.root;
  return [x + SIDES[n] * Math.sin(a) * long, y - Math.cos(a) * long, z + forth];
};

/** Its knees bend square to the line from hip to ankle, so that they never snap round, however its body is tipped. */
function kneeOf(rig: Rig, side: number, root: Vec3, ankle: Vec3): Vec3 {
  const [hip, one, two] = [rig.point("body", root), rig.point("body", [0, HIP, 0]), rig.point("body", [1, HIP, 0])];
  const [d, a] = [plus(ankle, -hip[0], -hip[1], -hip[2]), plus(two, -one[0], -one[1], -one[2])];
  const bend: Vec3 = [d[1] * a[2] - d[2] * a[1] + side * 0.08 * a[0], d[2] * a[0] - d[0] * a[2] + side * 0.08 * a[1], d[0] * a[1] - d[1] * a[0] + side * 0.08 * a[2]];
  return plus(hip, d[0] / 2 + bend[0] * 2, d[1] / 2 + bend[1] * 2, d[2] / 2 + bend[2] * 2);
}
function set(rig: Rig, s: Stance): void {
  rig.move("body", s.at[0], s.at[1] - HIP, s.at[2]).turn("body", s.pitch, s.yaw, s.roll);
  for (const n of [0, 1] as const) {
    const [arm, leg, side] = [arms[n]!, legs[n]!, SIDES[n]];
    const wrist = between(rig.point("body", s.hangs[n]), s.grips[n], s.held[n]);
    // Its elbows go out and back, as those of whoever leans on his hands.
    rig.reach(arm.upper, arm.lower, arm.at, wrist, rig.point("body", [side * 0.9, 1.25, -0.75]));
    lay(rig, arm.end, s.lies[n], s.held[n]);
    const curl = s.claws[n];
    rig.turn(`claw${side}`, 0, 0, -side * curl * 0.9).turn(`tips${side}`, 0, 0, -side * curl * 1.1).turn(`thumb${side}`, 0, 0, side * curl * 0.5);
    const ankle = between(s.feet[n], rig.point("body", s.airs[n]), s.loose[n]);
    rig.reach(leg.upper, leg.lower, leg.at, ankle, kneeOf(rig, side, leg.root, ankle));
    lay(rig, leg.end, about(s.tips[n]), 1 - s.loose[n]);
    rig.turn(`toes${side}`, -s.tips[n] * 0.9 * (1 - s.loose[n]) + 0.7 * s.loose[n]);
  }
  // The neck takes a third of what the head does.
  rig.turn("neck", s.neck[0] * 0.35, s.neck[1] * 0.3, s.neck[2] * 0.3).turn("head", s.neck[0] * 0.65, s.neck[1] * 0.7, s.neck[2] * 0.7).turn("jaw", s.jaw);
}

/** Birds look in jerks: a value that waits and then jumps, `each` seconds apart. */
const jerks = (time: number, seed: number, each: number): number => {
  const n = Math.floor(time / each);
  const at = (i: number): number => Math.sin(i * 12.99 + seed * 4.1) * 0.62 + Math.sin(i * 5.17 + seed) * 0.38;
  return lerp(at(n - 1), at(n), ease(0, 0.11, time - n * each));
};
/** A hand of a clock: it jumps from one stroke to the next, and trembles a little as it stops. */
const ticks = (keys: readonly (readonly [number, number])[], t: number): number => {
  let value = keys[0]![1];
  for (let i = 1; i < keys.length; i++) {
    const [at, to] = keys[i]!;
    const since = t - at;
    if (since < 0) break;
    value = lerp(keys[i - 1]![1], to, ease(0, 0.085, since)) + (to - keys[i - 1]![1]) * 0.16 * Math.exp(-since * 16) * Math.sin(since * 60) * smooth(0.05, 0.09, since);
  }
  return value;
};

// ---------- On its feet ----------

function idles(s: Stance, time: number, seed: number): void {
  const breath = Math.sin(time * 1.95 + seed);
  s.at[1] += 0.007 * breath - 0.012;
  s.at[0] = 0.018 * drift(time, seed, 0.22);
  [s.pitch, s.roll] = [0.03 + 0.012 * breath, 0.022 * drift(time, seed + 3, 0.2)];
  s.neck = [0.1 + 0.16 * jerks(time, seed, 0.8), 0.5 * jerks(time, seed + 5, 1.07), 0.24 * jerks(time, seed + 9, 1.6)];
  s.jaw = 0.1 * smooth(0.6, 1, jerks(time, seed + 2, 0.8));
  // Its habit: one claw counts the seconds.
  const beat = (time * 1.25 + seed) % 1;
  const tap = Math.exp(-beat * 9) - Math.exp(-beat * 26);
  s.hangs = [plus(arms[0]!.at, -0.012, 0.012 * breath, 0.05), plus(arms[1]!.at, 0.01, 0.045 + 0.01 * breath, 0.11)];
  s.claws = [0.16 + 0.05 * breath, 0.35 - 0.75 * tap];
}

function stalks(s: Stance, { way, trod = way, speed }: Moment): void {
  const long = 1.28;
  const fast = Math.hypot(speed.ahead, speed.left) || 1;
  const [forth, aside] = [speed.ahead / fast, speed.left / fast];
  const phase = trod / long;
  const wave = Math.sin(phase * Math.PI * 2);
  // It sinks as a foot comes down, and leans over the leg that carries it.
  s.at[1] -= 0.085 + 0.024 * Math.cos(phase * Math.PI * 4 + 0.6);
  s.at[0] = -0.03 * Math.cos(phase * Math.PI * 2 - 0.4);
  [s.pitch, s.yaw, s.roll] = [0.11 * forth + 0.02 * Math.sin(phase * Math.PI * 4), 0.13 * wave * forth, 0.05 * Math.cos(phase * Math.PI * 2 - 0.4) - 0.05 * aside];
  for (const n of [0, 1] as const) {
    const leg = legs[n]!;
    const k = (((phase + leg.phase) % 1) + 1) % 1;
    const lifted = stride((k - 0.5) * 2);
    const along = long * (k < 0.5 ? 0.25 - k : lerp(-0.25, 0.25, lifted.along));
    const up = k < 0.5 ? 0.03 * smooth(0.36, 0.5, k) : 0.03 * (1 - smooth(0.6, 0.9, k)) + 0.1 * lifted.up + 0.045 * Math.sin((k - 0.5) * 2 * Math.PI);
    s.feet[n] = [leg.at[0] + along * aside * 0.8, leg.at[1] + up, along * forth - 0.02];
    s.tips[n] = k < 0.5 ? 0.42 * smooth(0.34, 0.5, k) : lerp(0.42, -0.2, smooth(0.5, 0.85, k)) * (1 - smooth(0.93, 1, k));
    const back = SIDES[n] * wave;
    s.hangs[n] = plus(arms[n]!.at, SIDES[n] * 0.01, 0.075 + 0.02 * Math.abs(back), 0.1 + 0.15 * back * forth);
  }
  // Its head holds still in the air, and then catches up with a jerk, as that of a hen does.
  const nod = (((phase * 2 + 0.2) % 1) + 1) % 1;
  s.neck = [-0.05 + 0.24 * (nod < 0.7 ? nod / 0.7 : 1 - smooth(0.7, 1, nod)) - s.pitch, -s.yaw * 0.9, -s.roll * 1.6];
  s.claws = [0.3, 0.3];
}

/** Its right arm jumps up the dial, one hour with every tick, until it stands at twelve. */
const HOURS = [[0, 6], [0.3, 7.6], [0.46, 9.1], [0.62, 10.6], [0.78, 12]] as const;
export const TICKS = HOURS.slice(1).map(([at]) => at);
function windsUp(s: Stance, t: number): void {
  const low = flow([[0, 0], [0.2, 1], [0.3, 0.85], [0.8, -0.35], [1.05, -0.4]], t);
  const high = smooth(0.3, 0.8, t);
  const tremble = 0.006 * smooth(0.82, 0.9, t) * Math.sin(t * 61);
  s.at = [0.03 * high, s.at[1] - 0.075 * Math.max(0, low) - 0.02, -0.05 * high];
  [s.pitch, s.yaw, s.roll] = [0.2 * Math.max(0, low) - 0.14 * high, -0.16 * low + 0.1 * high, 0.07 * high];
  s.hangs = [between(arms[0]!.at, dial(0, ticks(HOURS, t), 0.765, 0.03 + tremble), smooth(0.04, 0.3, t)), between(arms[1]!.at, dial(1, lerp(6, 8.4, smooth(0.2, 0.7, t)), 0.74, 0.1), smooth(0.05, 0.4, t))];
  s.claws = [lerp(0.2, -0.28, high), lerp(0.2, -0.1, high)];
  s.neck = [0.12 * low - 0.02 + 0.1 * high, 0.12 * high, 0.26 * smooth(0.6, 0.66, t) - 0.1];
  s.jaw = 0.42 * smooth(0.5, 0.8, t);
}
/** The hand of the clock falls: `k` 0 as it stands at twelve, 1 as its claws are in the floor. */
const FLOOR: Vec3 = [-0.12, 0.33, 1.5];
function falls(s: Stance, k: number, deep = 1): void {
  s.at = [0.03 * (1 - k), HIP - 0.042 - 0.12 * k * deep, lerp(-0.05, 0.27, k)];
  [s.pitch, s.yaw, s.roll] = [lerp(-0.14, 0.86, k), lerp(0.1, 0.14, k), 0.07 * (1 - k)];
  // It steps into its blow with its right foot.
  const step = smooth(0, 0.9, k);
  s.feet = [plus(legs[0]!.at, 0, 0.09 * Math.sin(Math.PI * step), 0.5 * step), plus(legs[1]!.at, 0, 0.03 * step, -0.06 * step)];
  s.tips = [0, 0.38 * step];
  const top = dial(0, 12, 0.765, 0.03);
  const over: Vec3 = [arms[0]!.root[0], arms[0]!.root[1] + 0.1, 0.74];
  s.hangs = [between(between(top, over, Math.min(1, k * 1.3)), over, k), between(dial(1, 8.4, 0.74, 0.1), dial(1, 9.2, 0.72, -0.3), k)];
  s.grips = [FLOOR, arms[1]!.at];
  s.held = [smooth(0.55, 1, k), 0];
  s.lies = [about(-0.55, 0.3), new Quaternion()];
  s.claws = [lerp(-0.28, 0.25, k), 0.05];
  s.neck = [lerp(0.08, -0.62, k), lerp(0.12, -0.1, k), 0.16 * (1 - k)];
  s.jaw = lerp(0.42, 0.15, k);
}
function strikes(s: Stance, t: number): void {
  falls(s, flow([[0, 0], [0.03, 0.07], [HITS, 1], [HITS + 0.06, 1.03], [HITS + 0.2, 1]], t));
  const shudder = Math.exp(-Math.max(0, t - HITS) * 9) * (t > HITS ? 1 : 0);
  s.at[1] -= 0.035 * shudder * Math.cos((t - HITS) * 38);
  s.roll += 0.03 * shudder * Math.sin((t - HITS) * 44);
}
/** Its claws stick in the floor. It tugs twice, comes free with a jerk, and straightens up. */
function rests(s: Stance, t: number): void {
  const free = 0.92;
  const tug = flow([[0.2, 0], [0.36, 1], [0.46, 0.1], [0.62, 1.2], [0.72, 0.2], [free - 0.03, 1.7], [free + 0.1, 0]], t);
  const up = ease(free - 0.04, 1.55, t);
  falls(s, 1);
  const rest = still();
  const goes = flow([[free, 0], [free + 0.14, 1.16], [free + 0.45, 1.02], [1.6, 1]], t);
  s.at = [0, lerp(s.at[1], rest.at[1], up), lerp(s.at[2], 0, up) - 0.045 * tug];
  s.pitch = lerp(0.86, 0, goes) - 0.07 * tug;
  s.yaw = lerp(0.14, 0, up) + 0.03 * tug;
  s.held[0] = 1 - smooth(free - 0.02, free + 0.07, t);
  const swung = plus(arms[0]!.at, -0.05 * Math.sin(Math.PI * up), 0.35 * (1 - up), 0.62 * (1 - up));
  s.hangs = [between(swung, arms[0]!.at, smooth(free + 0.1, 1.65, t)), between(dial(1, 9.2, 0.72, -0.3), arms[1]!.at, ease(0.35, 1.4, t))];
  const back = ease(1.02, 1.5, t);
  s.feet = [plus(legs[0]!.at, 0, 0.08 * Math.sin(Math.PI * back), 0.5 * (1 - back)), plus(legs[1]!.at, 0, 0.03 * (1 - back), -0.06 * (1 - back))];
  s.tips = [0, 0.38 * (1 - back)];
  s.claws = [0.25 + 0.25 * Math.sin(Math.PI * smooth(free, 1.6, t)), lerp(0.05, 0.15, up)];
  s.neck = [lerp(-0.62, 0.05, goes) - 0.1 * tug, lerp(-0.1, 0, up) + 0.3 * smooth(1.15, 1.22, t) * (1 - smooth(1.5, 1.62, t)), 0];
  s.jaw = 0.15 * (1 - up) + 0.1 * tug;
}

// ---------- On its hands ----------

/** Where its hands stand on the floor, and how high its shoulders are above them. */
const PALMS: readonly [Vec3, Vec3] = [[-0.36, 0.05, 0.45], [0.36, 0.05, 0.45]];
/** How far it is tipped at each second of its turn: 0 upright, half a circle on its hands. */
const TIPPED = [[0, 0], [0.16, -0.13], [0.48, 1.62], [0.58, 1.7], [0.9, 3.2], [1.04, 3.1], [1.2, Math.PI], [TURN.drops - 0.12, Math.PI], [TURN.drops, 3.22], [TURN.drops + 0.3, 1.7], [TURN.drops + 0.36, 1.58], [TURN.lasts - 0.08, -0.03], [TURN.lasts, 0]] as const;
/** The same for whoever has to know it from outside, such as the sand. */
const tipped = (t: number): number => flow(TIPPED, t);
/** Its body as its shoulders carry it, tipped so far. */
const overHands = (pitch: number, high: number, forth: number): [number, number, number] => [0, high - TRUNK * Math.cos(pitch), forth - TRUNK * Math.sin(pitch)];
/** Its legs on top are the hands of a clock that runs backwards, jump by jump, until both stand at twelve. */
const BACKWARDS = Array.from({ length: 8 }, (_, i): readonly [number, number] => [i ? TURN.stands + 0.05 + (i - 1) * 0.29 : 0, 1 - i / 7]);
export const TOCKS = BACKWARDS.slice(1).map(([at]) => at);
const onTop = (n: 0 | 1, open: number, bent: number): Vec3 => {
  const [x, y] = legs[n]!.root;
  const a = (n ? 1 : -1) * open;
  const long = 0.66 - bent;
  return [x * 1.05, y - Math.cos(a) * long, Math.sin(a) * long];
};
function turns(s: Stance, t: number, time: number): void {
  s.pitch = tipped(t);
  const on = ease(0.28, 0.5, t) * (1 - ease(TURN.drops + 0.3, TURN.drops + 0.52, t));
  const bends = flow([[0, 0], [0.16, 0.12], [0.34, -0.1], [0.5, -0.3]], t);
  const sway = smooth(0.9, 1.2, t) * (1 - smooth(TURN.drops - 0.2, TURN.drops, t));
  s.pitch += sway * 0.035 * Math.sin(time * 3.1);
  s.roll = sway * 0.045 * Math.sin(time * 2.3 + 1);
  const high = flow([[0, 0.74], [0.56, 0.74], [0.68, 0.66], [0.94, 0.83], [1.1, 0.79], [TURN.drops - 0.1, 0.79], [TURN.drops + 0.02, 0.8], [TURN.drops + 0.3, 0.7], [TURN.lasts, 0.74]], t);
  const [, y, z] = overHands(s.pitch, high, 0.45);
  const [ownY, ownZ] = [HIP - 0.022 - 0.5 * Math.abs(Math.min(0, bends)) * 0.6 + 0.03 * Math.max(0, bends), t < 1 ? bends * 0.7 : lerp(-0.24, 0, ease(TURN.drops + 0.32, TURN.lasts - 0.05, t))];
  s.at = [0, lerp(ownY, y, on), lerp(ownZ, z, on)];
  // Hands: up, over, and down flat on the floor; and back again.
  const reached = ease(0.16, 0.46, t) * (1 - ease(TURN.drops + 0.34, TURN.lasts - 0.1, t));
  const down = reached;
  for (const n of [0, 1] as const) {
    s.hangs[n] = between(arms[n]!.at, [SIDES[n] * 0.4, 1.95, 0.42], 0.9 * Math.sin(Math.PI * smooth(0, 0.42, t)) * (t < 1 ? 1 : 0));
    s.grips[n] = [PALMS[n][0], PALMS[n][1], PALMS[n][2]];
    s.held[n] = down;
    s.lies[n] = flat(SIDES[n]);
    s.claws[n] = lerp(0.15, -0.12, down);
    // Feet: they push off one after the other, and land together.
    const off = ease(0.52 + n * 0.05, 0.86 + n * 0.05, t) * (1 - ease(TURN.drops + 0.06, TURN.drops + 0.34 + n * 0.03, t));
    s.loose[n] = off;
    const tuck = 0.2 * Math.sin(Math.PI * smooth(0.56, 1, t)) + 0.26 * Math.sin(Math.PI * smooth(TURN.drops - 0.08, TURN.drops + 0.4, t));
    s.airs[n] = onTop(n, 0.06 + 1.12 * ticks(BACKWARDS, t), 0.02 + tuck);
    s.tips[n] = 0.75 * smooth(0.2, 0.5, t) * (1 - off) * (t < 1 ? 1 : 1 - smooth(TURN.drops + 0.36, TURN.drops + 0.56, t));
  }
  // Its head turns right round on its neck, so as to go on looking at him.
  const looks = smooth(0.95, 1.12, t) * (1 - smooth(TURN.drops - 0.05, TURN.drops + 0.25, t));
  s.neck = [-0.55 * Math.sin(Math.min(Math.PI, Math.max(0, s.pitch))) + 0.12 * looks * jerks(time, 2, 0.58), Math.PI * 0.97 * looks, 0.22 * looks * jerks(time, 7, 0.9)];
  s.jaw = 0.25 * looks;
}

/** Hit as it stood on its hands: its elbows give, it comes down on its front with all its weight, and has to sort out its legs. */
const LANDS = 0.36;
const [LIES, UP] = [1.5, TOPPLES - 0.12];
export const FALLS_AT = LANDS;
function topples(s: Stance, t: number, time: number): void {
  const down = t < LANDS ? (t / LANDS) ** 2.1 : 1;
  const bounce = t < LANDS ? 0 : Math.exp(-(t - LANDS) * 9) * Math.abs(Math.sin((t - LANDS) * 15));
  const up = ease(LIES, UP, t);
  const lying = Math.PI / 2 + 0.03;
  s.pitch = lerp(lerp(Math.PI, lying, down) - 0.13 * bounce, 0, ease(LIES + 0.12, UP, t));
  s.roll = 0.2 * Math.sin(down * Math.PI) + 0.05 * bounce + 0.06 * Math.sin(t * 9) * smooth(0.5, 0.7, t) * (1 - smooth(LIES - 0.2, LIES, t));
  const high = lerp(0.79, 0.3, down) + 0.07 * bounce;
  const [, y, z] = overHands(s.pitch, high, lerp(0.45, 0.4, down));
  s.at = [0, lerp(Math.max(0.29, y), HIP - 0.022, up), lerp(z, 0, up)];
  const kicks = smooth(0.6, 0.75, t) * (1 - smooth(LIES - 0.25, LIES, t));
  for (const n of [0, 1] as const) {
    const side = SIDES[n];
    const press = smooth(LIES - 0.3, LIES + 0.05, t);
    s.grips[n] = between(between(PALMS[n], [side * 0.72, 0.06, 0.62], down), [side * 0.42, 0.06, 0.28], press);
    s.held[n] = 1 - ease(LIES + 0.42, UP, t);
    s.lies[n] = about(0, side * lerp(0, 0.7, down) * (1 - press)).multiply(flat(side));
    s.hangs[n] = arms[n]!.at;
    s.claws[n] = 0.15 + 0.3 * kicks * Math.max(0, Math.sin(time * 11 + n * 2));
    // Feet drum on the floor behind it, and are drawn in one after the other.
    const drawn = ease(LIES - 0.08 + n * 0.16, LIES + 0.42 + n * 0.16, t);
    const behind: Vec3 = [side * 0.24, 0.1 + 0.11 * kicks * Math.max(0, Math.sin(time * 12 + n * Math.PI)), -1.0];
    s.feet[n] = plus(between(behind, legs[n]!.at, drawn), 0, 0.1 * Math.sin(Math.PI * drawn), 0);
    s.loose[n] = 1 - smooth(LANDS * 0.6, LANDS + 0.03, t);
    s.airs[n] = onTop(n, 0.5 * (1 - down) + 0.15, 0.05 + 0.15 * Math.sin(Math.PI * down));
    s.tips[n] = 1.25 * (1 - smooth(0.4, 1, drawn));
  }
  s.neck = [lerp(-0.5, 0, up) - 0.35 * bounce + 0.15 * kicks * jerks(time, 4, 0.33), lerp(Math.PI * 0.97 * (1 - smooth(0, 0.3, t)), 0, down), 0.3 * kicks * jerks(time, 8, 0.45)];
  s.jaw = 0.4 * (1 - up) * smooth(LANDS, LANDS + 0.05, t);
}

// ---------- Coming, hurt, going ----------

/** It screws itself up out of the floor, its arms wound about it, and flings them open. */
function rises(s: Stance, t: number): void {
  const up = flow([[0, 0], [0.5, 0.86], [0.72, 1.03], [0.86, 0.985], [tune.rise, 1]], t);
  const open = flow([[0.5, 0], [0.74, 1.12], [0.95, 0.97], [tune.rise, 1]], t);
  s.at[1] -= 2.3 * (1 - up);
  s.yaw = -5.2 * (1 - ease(0, 0.8, t));
  s.roll = 0.05 * Math.sin(t * 20) * (1 - smooth(0.6, 0.9, t));
  for (const n of [0, 1] as const) {
    s.hangs[n] = between([SIDES[n] * 0.34, 1.16, 0.42], arms[n]!.at, open);
    s.hangs[n] = plus(s.hangs[n], SIDES[n] * 0.18 * Math.sin(Math.PI * Math.min(1, Math.max(0, open))), 0.1 * Math.sin(Math.PI * Math.min(1, Math.max(0, open))), 0);
    s.loose[n] = 1 - smooth(0.62, 0.8, t);
    s.airs[n] = [legs[n]!.at[0], legs[n]!.at[1] + 0.02, legs[n]!.at[2]];
  }
  s.neck = [0.5 * (1 - open), 0.4 * (1 - ease(0.6, 0.95, t)), 0];
  s.jaw = 0.35 * smooth(0.6, 0.72, t) * (1 - smooth(0.85, tune.rise, t));
  s.claws = [lerp(0.6, 0.12, open), lerp(0.6, 0.12, open)];
}
function reels(s: Stance, t: number, seconds: number, much: number): void {
  const lead = (at: number): number => (at <= 0 ? 0 : flow([[0, 0], [seconds * 0.13, 1], [seconds * 0.4, 0.62], [seconds, 0]], at));
  const [hit, after] = [lead(t) * much, swing(lead, t, { hz: 2.2, damp: 0.3 }) * much];
  s.at = [0.05 * hit, s.at[1] - 0.07 * hit, -0.17 * hit];
  [s.pitch, s.yaw, s.roll] = [-0.36 * hit, 0.24 * hit, 0.12 * after];
  s.feet = [plus(legs[0]!.at, 0, 0.1 * Math.sin(Math.PI * Math.min(1, hit)), -0.2 * hit), legs[1]!.at];
  s.tips = [0, -0.12 * hit];
  s.hangs = [plus(arms[0]!.at, -0.06 * after, 0.42 * after, 0.42 * after), plus(arms[1]!.at, 0.1 * after, 0.5 * after, 0.28 * after)];
  s.claws = [0.15 - 0.4 * after, 0.15 - 0.4 * after];
  s.neck = [0.35 * hit - 0.45 * after, -0.35 * after, 0.3 * after];
  s.jaw = 0.4 * hit;
}
/** Its glass bursts; there is nothing left to carry the upper plate for, and it folds up, knees first. */
export const BURSTS = 0.1;
function dies(s: Stance, t: number): void {
  const back = flow([[0, 0], [0.1, 1], [0.28, 0.35], [0.4, 0]], t);
  const sinks = flow([[0.14, 0], [0.42, 0.72], [0.5, 0.7], [0.78, 1]], t);
  const over = t < 0.42 ? 0 : Math.min(1, ((t - 0.42) / 0.42) ** 2);
  const bounce = t < 0.84 ? 0 : Math.exp(-(t - 0.84) * 10) * Math.abs(Math.sin((t - 0.84) * 17));
  s.pitch = -0.28 * back + lerp(0.1 * sinks, Math.PI / 2 + 0.02, over) - 0.1 * bounce;
  s.roll = 0.22 * sinks * (1 - over) + 0.1 * over;
  s.yaw = 0.3 * sinks;
  s.at = [0.04 * sinks, Math.max(0.3, HIP - 0.022 - 0.5 * sinks - 0.03 * over) + 0.05 * bounce, -0.12 * back + 0.02 * over];
  for (const n of [0, 1] as const) {
    s.feet[n] = plus(legs[n]!.at, SIDES[n] * 0.07 * sinks, 0.02 * sinks, -0.36 * sinks);
    s.tips[n] = 0.9 * sinks;
    s.hangs[n] = plus(arms[n]!.at, SIDES[n] * 0.18 * back, 0.55 * back + 0.25 * sinks, 0.2 * back + 0.3 * sinks);
    s.grips[n] = [SIDES[n] * (0.6 + 0.1 * n), 0.07, 0.95 + 0.12 * n];
    s.held[n] = smooth(0.55, 0.84, t);
    s.lies[n] = about(0, SIDES[n] * 0.5).multiply(flat(SIDES[n]));
  }
  s.claws = [0.15 - 0.4 * back + 0.5 * over, 0.15 - 0.4 * back + 0.4 * over];
  s.neck = [0.4 * back - 0.45 * over, -0.6 * sinks, 0.4 * sinks];
  s.jaw = 0.5 * smooth(0, 0.1, t);
}

// ---------- Sand and light ----------

/** How much sand is above in the workshop, where nobody tells it. */
const workshop = (act: string, t: number): number => (act === "turn" ? smooth(TURN.stands, TURN.drops, t) : act === "topple" ? 0.4 : act === "death" ? 0.5 : 0.62);
function fills(rig: Rig, act: string, t: number, { own, time }: Moment): void {
  const told = isTold(own) ? own : { sand: workshop(act, t), runs: act === "idle" || act === "stalk" || act === "windup" };
  const share = Math.min(1, Math.max(0, told.sand));
  // On its hands the sand slides to the other end of each bulb, and runs back.
  const over = act === "turn" ? tipped(t) : act === "topple" ? Math.PI * (1 - smooth(0.05, 0.4, t)) : act === "death" ? 0 : 0;
  const turned = smooth(1.35, 2.35, over);
  const left = act === "death" ? 1 - smooth(BURSTS, 0.55, t) : 1;
  const falls = (told.runs && act !== "stagger" && act !== "flinch" ? 1 : 0) + (act === "turn" && t > TURN.stands && t < TURN.drops ? 1 : 0);
  const heap = 0.035 * (1 - 0.5 * share);
  const trembles = 1 + 0.12 * Math.sin(time * 41) * Math.sin(time * 27);
  pour(rig, "up", share * left, turned, turned > 0.5 ? 0.04 : -0.03 * Math.min(1, falls));
  pour(rig, "low", (1 - share) * left, 1 - turned, turned > 0.5 ? -0.03 : heap);
  thread(rig, "low", 1 - share, heap, falls && turned < 0.5 && share > 0.004 ? trembles : 0);
  thread(rig, "up", share, 0.04, falls && turned > 0.5 && share < 0.996 ? trembles * 1.7 : 0);
  if (act === "death") rig.size("glass", t > BURSTS ? 1e-3 : 1);
}

export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const s = still();
  const { time, seed } = moment;
  if (act === "idle") idles(s, time, seed);
  else if (act === "stalk") stalks(s, moment);
  else if (act === "windup") windsUp(s, t);
  else if (act === "strike") strikes(s, t);
  else if (act === "rest") rests(s, t);
  else if (act === "turn") turns(s, t, time);
  else if (act === "topple") topples(s, t, time);
  else if (act === "rise") rises(s, t);
  else if (act === "flinch") reels(s, t, tune.flinch, 0.35);
  else if (act === "stagger") reels(s, t, tune.stagger, 1);
  else if (act === "death") dies(s, t);
  set(rig, s);
  fills(rig, act, t, moment);
}

export function glow(act: string, t: number, { own, time }: Moment): Glow {
  const gone = act === "death" ? smooth(0.7, DEATH, t) : 0;
  const runs = isTold(own) ? own.runs : true;
  // It shines while its sand runs, brightest on its hands, and is dull while that sticks.
  const weak = act === "turn" ? lerp(0.75, 1.45 + 0.12 * Math.sin(time * 9), smooth(TURN.stands - 0.2, TURN.stands + 0.1, t) * (1 - smooth(TURN.drops, TURN.lasts, t)))
    : act === "topple" ? 0.55 + 0.12 * Math.sin(time * 27) : act === "stagger" ? 0.6 : runs ? 0.95 + 0.06 * Math.sin(time * 4) : 0.5;
  const threat = act === "windup" ? 0.2 + 1.7 * smooth(0.2, 0.85, t) : act === "strike" ? 2 * (1 - smooth(HITS + 0.08, HITS + 0.3, t)) : 0;
  return { weak: weak * (1 - gone), threat, gone, cracks: 1.3 + (act === "turn" ? 0.2 : 0) };
}
