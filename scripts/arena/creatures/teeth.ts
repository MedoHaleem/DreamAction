import { Matrix4, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Creature, type Glow, lerp, type Moment, type Rig, smooth, through } from "./rig";
import { BONES, CHIP_COUNT, EDGES, type Leg, LEGS, PARTS, PIECES } from "./teeth-shape";

/** The Crumbling Teeth: a pair of jaws that runs in packs on six legs of an old picture frame, crouches, and leaps. */

const TURN = Math.PI * 2;
const DEGREE = Math.PI / 180;
const share = (x: number): number => x - Math.floor(x);
/** A number from 0 to 1 that is always the same for the same creature and the same question. */
const chance = (seed: number, n: number): number => share(Math.sin((seed + 1) * 127.1 + n * 311.7) * 43758.5453);
/** 0 at both ends, 1 in the middle. */
const hump = (from: number, to: number, x: number): number => Math.sin(Math.PI * Math.min(1, Math.max(0, (x - from) / (to - from))));

// ---------- What every act is made of ----------

/** Opens the jaws, in degrees from nearly shut: the upper one up, the lower one down. */
function gape(rig: Rig, up: number, down = 0): void {
  rig.turn("upper", -up * DEGREE);
  rig.turn("lower", down * DEGREE);
  // The throat stays in the middle of the opening, and opens with it.
  const open = Math.max(0, up + down);
  rig.turn("throat", ((-up - down) * DEGREE) / 2);
  rig.size("throat", 1, 1 + open / 85, 1);
}

/** Teeth sit loose in the gum: each shakes in its own time, by up to `much` radians. */
function rattle(rig: Rig, much: number, beat: number): void {
  LOOSE.forEach((bone, i) => rig.turn(bone, much * Math.sin(beat + i * 2.4), 0, much * 0.8 * Math.sin(beat + i * 1.7 + 1)));
}

/** Brings the tip of a leg to a place. Its knee points well up as well as out: a leg stretched level would turn over.
 *  `aside` sends the knee forward or back instead, for hips that come up past their own feet. */
function step(rig: Rig, { name, hip, foot, out, row }: Leg, target: Vec3, aside = 0): void {
  rig.reach(`hip${name}`, `knee${name}`, foot, target, rig.point("body", [hip[0] + out[0] * 0.5, hip[1] + 0.6 - aside * 0.4, hip[2] + out[2] * 0.5 + (row === 0 ? 1 : -1) * aside]));
}

/** Where a foot stands: its own place, spread away from the middle by `wide`, lifted by `up`. */
const stand = ({ foot, side, row }: Leg, wide = 0, up = 0): Vec3 => [foot[0] + side * wide * (row === 1 ? 1.25 : 0.9), up, foot[2] + (1 - row) * wide * 0.9];

/** A point that goes along with the body. */
const carried = (rig: Rig, { foot }: Leg, x: number, y: number, z: number): Vec3 => rig.point("body", [foot[0] * x, y, foot[2] + z]);

const between = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/** The lowest point of some bones now. */
function lowest(rig: Rig, bones: Iterable<string>): number {
  let low = Infinity;
  for (const bone of bones) {
    const { at } = rig.bones[rig.at(bone)]!;
    const { elements: e } = rig.world(bone);
    for (const [x, y, z] of EDGES.get(bone)!) low = Math.min(low, e[1]! * (x - at[0]) + e[5]! * (y - at[1]) + e[9]! * (z - at[2]) + e[13]!);
  }
  return low;
}
const ALL = [...EDGES.keys()];
const LOOSE = ALL.filter((bone) => /^(upper|lower)[LR]/.test(bone));
const JAWS = ALL.filter((bone) => !/^(hip|knee|chip|throat)/.test(bone));

/** Lifts the body until none of these bones is in the floor. Feet that stand have to be placed afterwards. */
function above(rig: Rig, bones: readonly string[]): void {
  const low = lowest(rig, bones);
  if (low < 0) rig.moves[rig.at("body")]!.y -= low;
}

/** The two sets of three legs that take turns: front and back of one side with the middle of the other. */
const beat = ({ side, row }: Leg): 0 | 1 => ((side > 0 ? row : row + 1) % 2) as 0 | 1;

// ---------- The acts ----------

function idle(rig: Rig, t: number, { time, seed }: Moment): void {
  const round = t / 1.8 + seed * 0.37;
  const breath = Math.sin(round * TURN);
  // It chatters now and then: how much changes slowly, so that it never starts in the middle.
  const cold = smooth(-0.2, 0.7, Math.sin(time * 0.9 + seed * 2.3)) * hump(0.42, 0.78, share(round));
  const chatter = cold * (0.5 + 0.5 * Math.sin(share(round) * TURN * 22));
  rig.move("body", 0.004 * Math.sin(round * TURN + 1), -0.012 + 0.007 * breath - cold * 0.006, 0);
  rig.turn("body", 0.02 * breath - 0.02, 0.05 * Math.sin(round * TURN + 2), 0.018 * Math.sin(round * TURN));
  gape(rig, 2.5 + 1.2 * breath + chatter * 10 - cold * 2, chatter * 2);
  rattle(rig, 0.09 * cold, share(round) * TURN * 22);
  for (const leg of LEGS) {
    // One foot is set down again, as if the floor were cold.
    const restless = leg.side > 0 === seed % 2 < 1 && leg.row === 0 ? hump(0.12, 0.26, share(round)) : 0;
    step(rig, leg, stand(leg, 0, restless * 0.045));
  }
}

/** Metres it comes in one round of its legs. */
export const STRIDE = 0.52;

function scuttle(rig: Rig, t: number, { way, speed, seed }: Moment): void {
  const pace = Math.hypot(speed.ahead, speed.left);
  const [x, z] = pace > 0.01 ? [speed.left / pace, speed.ahead / pace] : [0, 1];
  const round = way / STRIDE + seed * 0.37;
  const clack = Math.sin((t / 0.4 + seed * 0.61) * TURN);
  rig.move("body", 0, -0.055 + 0.014 * Math.cos(round * TURN * 2), 0.02);
  rig.turn("body", 0.13 * z + 0.035 * Math.sin(round * TURN * 2), 0.06 * Math.sin(round * TURN), 0.05 * Math.sin(round * TURN + 0.6) - 0.1 * x);
  gape(rig, 7 + 5 * clack, 1.5 - 1.5 * clack);
  rattle(rig, 0.05, (t / 0.4) * TURN * 2);
  for (const leg of LEGS) {
    const k = share(round + beat(leg) / 2);
    const back = k < 0.5 ? 0.25 - k : -0.25 + 0.5 * smooth(0.5, 1, k);
    const [sx, , sz] = stand(leg, 0.02);
    step(rig, leg, [sx + x * back * STRIDE, k < 0.5 ? 0 : 0.105 * hump(0.5, 1, k), sz + z * back * STRIDE]);
  }
}

function rise(rig: Rig, t: number, moment: Moment): void {
  const jerk = Math.sin(t * 46) * hump(0.05, 0.5, t);
  const up = through([[0, -0.9], [0.12, -0.66], [0.2, -0.6], [0.4, 0.07], [0.52, -0.05], [0.7, -0.012]], t);
  rig.move("body", 0.012 * jerk, up, through([[0, -0.05], [0.4, 0.03], [0.6, 0]], t));
  rig.turn("body", through([[0, -0.7], [0.22, -0.55], [0.42, 0.16], [0.56, -0.06], [0.7, -0.02]], t), 0.05 * jerk, 0.09 * jerk);
  gape(rig, through([[0, 10], [0.25, 42], [0.46, 34], [0.55, 0], [0.6, 5], [0.7, 2.5]], t), through([[0, 0], [0.3, 8], [0.5, 0]], t));
  LEGS.forEach((leg, i) => {
    // The feet come first and take hold of the floor one after the other; out of reach, the legs point at their places.
    const late = 0.03 * ((i * 2) % 5) + 0.02 * chance(moment.seed, i);
    const hold = smooth(late, late + 0.12, t);
    // They hold on wide apart while it pulls itself up, and then each steps home.
    const home = 0.42 + late * 0.4;
    const wide = 0.15 * (1 - smooth(home, home + 0.14, t));
    const [x, , z] = stand(leg, wide);
    step(rig, leg, [x, 0.09 * hump(late, late + 0.2, t) * hold + 0.03 * hump(home, home + 0.14, t), z], 0.7 * (1 - smooth(0.28, 0.44, t)));
  });
}

function windup(rig: Rig, t: number, { time }: Moment): void {
  const down = through([[0, 0], [0.05, 0.12], [0.16, 1.1], [0.23, 0.98], [0.4, 1.1]], t);
  // Once down it winds itself up further, and shakes harder until it goes.
  const strain = smooth(0.14, 0.38, t);
  const shiver = strain * Math.sin(time * 90);
  rig.move("body", 0.007 * shiver, -0.135 * down, -0.05 * down - 0.035 * smooth(0.22, 0.4, t));
  rig.turn("body", -0.2 * down, 0.025 * shiver, 0.03 * shiver);
  gape(rig, 2.5 + through([[0, 0], [0.06, 4], [0.19, 51], [0.25, 46], [0.4, 55]], t) + 2.2 * strain * Math.sin(time * 90 + 1.2), 12 * down);
  rattle(rig, 0.08 * strain, time * 110);
  above(rig, JAWS);
  LEGS.forEach((leg) => {
    const from = beat(leg) * 0.05;
    step(rig, leg, stand(leg, 0.095 * smooth(from, from + 0.1, t), 0.035 * hump(from, from + 0.1, t)));
  });
}

function leap(rig: Rig, t: number): void {
  const k = Math.min(1, t / 0.35);
  rig.move("body", 0, lerp(-0.14, -0.1, k) + 0.62 * 4 * k * (1 - k), lerp(-0.07, 0, smooth(0, 0.3, k)));
  rig.turn("body", through([[0, -0.2], [0.25, -0.52], [0.6, -0.2], [1, 0.1]], k));
  gape(rig, through([[0, 56], [0.3, 44], [0.7, 58], [1, 50]], k), 14);
  LEGS.forEach((leg, i) => {
    // Legs push off, trail behind like a tail, and reach out for the floor again.
    const fold = smooth(0.06, 0.3, k) * (1 - smooth(0.62, 0.94, k));
    const wave = 0.02 * Math.sin(k * 14 + i * 1.3);
    step(rig, leg, between(stand(leg, 0.1), carried(rig, leg, 0.92, 0.14 + wave, -0.23 - 0.02 * leg.row), fold));
  });
}

function bite(rig: Rig, t: number): void {
  const squash = through([[0, 0.3], [0.07, 1], [0.17, 0.75], [0.3, 0.6]], t);
  const shut = through([[0, 50], [0.055, 0], [0.1, 5], [0.15, 1.5], [0.3, 1.5]], t);
  rig.move("body", 0, -0.145 * squash, 0.045 * squash);
  rig.turn("body", through([[0, 0.1], [0.07, 0.17], [0.18, -0.02], [0.3, 0.02]], t));
  gape(rig, shut, through([[0, 14], [0.055, 0]], t));
  // Jaws shut so hard that they flatten and bulge.
  const flat = hump(0.03, 0.2, t);
  rig.size("upper", 1 + 0.05 * flat, 1 - 0.2 * flat, 1 + 0.04 * flat).size("lower", 1 + 0.05 * flat, 1 - 0.1 * flat, 1 + 0.04 * flat);
  rattle(rig, 0.16 * hump(0.04, 0.27, t), t * 70);
  above(rig, JAWS);
  for (const leg of LEGS) step(rig, leg, stand(leg, 0.1));
}

function rest(rig: Rig, t: number, { seed }: Moment): void {
  const back = smooth(0, 0.42, t);
  const shake = hump(0.08, 0.42, t) * Math.sin(t * 44 + seed);
  rig.move("body", 0.012 * shake, lerp(-0.087, -0.012, back) + 0.012 * hump(0.3, 0.5, t), lerp(0.027, 0, back));
  rig.turn("body", lerp(0.02, -0.02, back) - 0.07 * hump(0.05, 0.4, t), 0.09 * shake, 0.03 * shake);
  gape(rig, 1.5 + through([[0, 0], [0.14, 13], [0.22, 5], [0.32, 11], [0.44, 1]], t), 4 * hump(0.05, 0.3, t));
  LEGS.forEach((leg) => {
    const from = 0.1 + beat(leg) * 0.16;
    step(rig, leg, stand(leg, 0.1 * (1 - smooth(from, from + 0.15, t)), 0.045 * hump(from, from + 0.15, t)));
  });
}

function flinch(rig: Rig, t: number, { seed }: Moment): void {
  const hit = through([[0, 0], [0.045, 1], [0.16, 0]], t);
  const side = chance(seed, 3) < 0.5 ? -1 : 1;
  rig.move("body", 0.02 * side * hit, -0.012 - 0.035 * hit, -0.055 * hit);
  rig.turn("body", -0.02 - 0.24 * hit, 0.12 * side * hit, 0.14 * side * hit);
  gape(rig, 2.5 + 21 * hit, 7 * hit);
  rattle(rig, 0.12 * hit, t * 80);
  for (const leg of LEGS) step(rig, leg, stand(leg));
}

function flip(rig: Rig, t: number, { seed }: Moment): void {
  const side = chance(seed, 5) < 0.5 ? -1 : 1;
  const over = through([[0, 0], [0.24, Math.PI * 1.04], [0.32, Math.PI * 0.97], [0.56, Math.PI], [0.62, Math.PI * 0.93], [0.82, TURN + 0.1], [0.9, TURN]], t);
  const kick = smooth(0.16, 0.26, t) * (1 - smooth(0.58, 0.68, t));
  const rock = kick * 0.16 * Math.sin((t - 0.24) * 21);
  // The turn goes right round, so that it rights itself the way it was thrown.
  rig.turn("body", 0.1 * kick + 0.12 * Math.sin(over) * side, 0.3 * side * hump(0, 0.8, t), side * over + rock);
  rig.move("body", 0, 0, -0.03 * hump(0, 0.9, t));
  gape(rig, through([[0, 2.5], [0.1, 26], [0.24, 8], [0.3, 22], [0.45, 14], [0.62, 20], [0.82, 1], [0.9, 2.5]], t), 6 * kick);
  rattle(rig, 0.1 * kick, t * 38);
  above(rig, JAWS);
  const lying = rig.moves[rig.at("body")]!.y;
  rig.moves[rig.at("body")]!.y = lying - 0.012 * (1 - smooth(0, 0.05, t) + smooth(0.84, 0.9, t)) + 0.2 * hump(0, 0.25, t) + 0.05 * hump(0.25, 0.34, t) + 0.1 * hump(0.6, 0.82, t);
  LEGS.forEach((leg, i) => {
    const swing = t * 27 + i * 2.1 + leg.side;
    // Six legs feel for a floor that is above them, each in its own time.
    const loose = carried(rig, leg, 1.06 + 0.22 * Math.cos(swing) * kick, 0.05 + 0.07 * Math.sin(swing) * kick, 0.1 * Math.cos(swing * 0.8) * kick);
    const tucked = between(loose, carried(rig, leg, 0.75, 0.16, 0), hump(0.6, 0.86, t));
    const free = smooth(0, 0.07, t) * (1 - smooth(0.76, 0.86, t));
    const [x, y, z] = between(stand(leg), tucked, free);
    step(rig, leg, [x, Math.max(0, y), z]);
  });
  const low = lowest(rig, ALL);
  if (low < 0) rig.moves[rig.at("body")]!.y -= low;
}

function stagger(rig: Rig, t: number, { seed }: Moment): void {
  const side = chance(seed, 7) < 0.5 ? -1 : 1;
  const low = through([[0, 0], [0.1, 1.15], [0.2, 0.9], [0.46, 1], [0.7, 0]], t);
  const sway = low * Math.exp(-t * 2.2) * Math.sin(t * 17) * side;
  rig.move("body", 0.05 * sway, -0.012 - 0.17 * low, -0.06 * low);
  rig.turn("body", -0.02 - 0.2 * low, 0.16 * sway, 0.24 * sway);
  // The upper jaw has come loose: it swings late and a little askew.
  const flap = through([[0, 2.5], [0.12, 38], [0.22, 15], [0.34, 30], [0.46, 19], [0.56, 24], [0.66, 1], [0.7, 2.5]], t);
  gape(rig, flap, 9 * low);
  rig.turn("upper", -flap * DEGREE, 0.1 * low * side * Math.sin(t * 13), 0.09 * low * Math.sin(t * 17 - 0.9) * side);
  rattle(rig, 0.08 * low, t * 34);
  above(rig, JAWS);
  LEGS.forEach((leg) => {
    const [out, home] = [beat(leg) * 0.03, 0.46 + beat(leg) * 0.1];
    const wide = 0.2 * (smooth(out, out + 0.1, t) - smooth(home, home + 0.13, t));
    step(rig, leg, stand(leg, wide, 0.03 * hump(out, out + 0.1, t) + 0.045 * hump(home, home + 0.13, t)));
  });
}

// ---------- Falling apart ----------

/** Puts a bone somewhere in the creature's own metres, whatever carries it. */
function put(rig: Rig, bone: string, place: Matrix4): void {
  const i = rig.at(bone);
  const { at, parent } = rig.bones[i]!;
  const from = parent === undefined ? [0, 0, 0] as const : rig.bones[rig.at(parent)]!.at;
  const own = (parent === undefined ? new Matrix4() : rig.world(parent).invert()).multiply(place);
  own.decompose(rig.moves[i]!, rig.turns[i]!, rig.sizes[i]!);
  rig.moves[i]!.sub(new Vector3(at[0] - from[0], at[1] - from[1], at[2] - from[2]));
}

/** The middle of what hangs on a bone: a loose piece turns about it. */
const MIDDLE = new Map([...EDGES].map(([bone, points]) => [bone, points.reduce((sum, p) => sum.addScaledVector(new Vector3(...p), 1 / points.length), new Vector3())]));
const FALL = 9.8;

/** Throws one piece: it flies, lands, hops once and lies still. `speed` in m/s, `spin` in radians a second. */
function fling(rig: Rig, bone: string, t: number, speed: Vec3, spin: Vec3): void {
  const { at } = rig.bones[rig.at(bone)]!;
  const middle = MIDDLE.get(bone)!;
  const high = middle.y - 0.035;
  const lands = (speed[1] + Math.sqrt(speed[1] ** 2 + 2 * FALL * Math.max(0, high))) / FALL;
  const hop = Math.max(0, FALL * lands - speed[1]) * 0.24;
  const after = Math.max(0, t - lands);
  const y = t < lands ? middle.y + speed[1] * t - (FALL / 2) * t * t : 0.035 + Math.max(0, hop * after - (FALL / 2) * after * after);
  // On the floor it slides on a little and stops turning.
  const goes = Math.min(t, lands) + 0.12 * (1 - Math.exp(-after / 0.12));
  const angle = Math.hypot(...spin) * goes;
  const turn = new Quaternion().setFromAxisAngle(new Vector3(...spin).normalize(), angle);
  const arm = new Vector3(...at).sub(middle).applyQuaternion(turn);
  let low = 0;
  for (const p of EDGES.get(bone)!) low = Math.min(low, new Vector3(...p).sub(middle).applyQuaternion(turn).y);
  const centre = new Vector3(middle.x + speed[0] * goes, Math.max(y, -low + 0.002), middle.z + speed[2] * goes);
  put(rig, bone, new Matrix4().compose(centre.add(arm), turn, new Vector3(1, 1, 1)));
}

function death(rig: Rig, t: number, { seed }: Moment): void {
  // A jolt that swells it, and then nothing holds it together any more.
  const since = Math.max(0, t - 0.06);
  const any = (n: number, from: number, to: number): number => lerp(from, to, chance(seed, n));
  if (since === 0) {
    const swell = 1 + 0.09 * hump(0, 0.06, t);
    rig.size("upper", swell).size("lower", swell);
    return;
  }
  // The lower jaw drops where it stood and tips over.
  fling(rig, "lower", since, [any(1, -0.15, 0.15), 0.25, -0.1], [any(2, -0.5, -0.9), 0, any(3, -0.7, 0.7)]);
  put(rig, "upper", rig.world("lower"));
  PIECES.forEach(([bone], n) => {
    const out = [0.75, 0, -0.75][n]!;
    fling(rig, bone, since, [out * any(10 + n, 0.7, 1.1), any(13 + n, 1, 1.7), n === 1 ? -0.8 : 0.3], [any(16 + n, -5, -2), any(19 + n, -3, 3), -out * 5]);
  });
  let n = 30;
  for (const { name, at } of BONES) {
    if (!/^(upper|lower)[LR]/.test(name)) continue;
    n += 7;
    const late = name.startsWith("lower") ? 0.05 : 0;
    if (since <= late) continue;
    const [x, z] = [at[0] * 3.4, at[2] * 3.2 + 0.1];
    fling(rig, name, since - late, [x * any(n, 0.5, 1.4), any(n + 1, 1.1, late ? 2 : 1.4), z * any(n + 2, 0.5, 1.3)], [any(n + 3, -9, 9), any(n + 4, -5, 5), any(n + 5, -9, 9)]);
  }
  for (let i = 0; i < CHIP_COUNT; i++) {
    fling(rig, `chip${i}`, since, [any(200 + i, -1.3, 1.3), any(210 + i, 1.8, 2.8), any(220 + i, -0.9, 1.2)], [any(230 + i, -11, 11), 4, any(240 + i, -11, 11)]);
  }
  LEGS.forEach(({ name, out, side }, i) => {
    // The legs give way outwards; each comes apart at the knee.
    const push = any(260 + i, 0.7, 1.3);
    fling(rig, `hip${name}`, since, [out[0] * push, any(270 + i, 0.5, 1.1), out[2] * push], [out[2] * 4.2, any(280 + i, -2, 2), -out[0] * 4.2]);
    fling(rig, `knee${name}`, since, [out[0] * push * 1.5, any(290 + i, 0.3, 0.8), out[2] * push * 1.5], [-out[2] * 5.5, side * any(300 + i, 0, 3), out[0] * 5.5]);
  });
}

const ACTS = {
  idle: { seconds: 1.8, loops: true, pose: idle },
  scuttle: { seconds: 0.4, loops: true, pose: scuttle },
  rise: { seconds: 0.7, loops: false, pose: rise },
  windup: { seconds: 0.4, loops: false, pose: windup },
  leap: { seconds: 0.35, loops: false, pose: leap },
  bite: { seconds: 0.3, loops: false, pose: bite },
  rest: { seconds: 0.5, loops: false, pose: rest },
  flinch: { seconds: 0.16, loops: false, pose: flinch },
  flip: { seconds: 0.9, loops: false, pose: flip },
  stagger: { seconds: 0.7, loops: false, pose: stagger },
  death: { seconds: 0.9, loops: false, pose: death },
} as const;
type ActName = keyof typeof ACTS;

export const teeth: Creature = {
  name: "teeth",
  height: 0.75,
  shadow: 0.34,
  bones: BONES,
  parts: () => PARTS,
  acts: ACTS,
  pose(rig, act, t, moment) {
    // The model sheet's own pose, for measuring only; it is not one of the acts.
    if (act === "sheet") gape(rig, 28);
    else ACTS[act as ActName].pose(rig, t, moment);
  },
  glow(act, t, { time, seed }): Glow {
    const ember = 0.75 + 0.15 * Math.sin(time * 5.1 + seed * 2) + 0.05 * Math.sin(time * 17 + seed);
    const lit = (weak: number, threat: number, gone = 0): Glow => ({ weak, threat, gone });
    switch (act) {
      case "windup": return lit(1 + smooth(0, 0.2, t), lerp(ember, 2.2 + 0.3 * Math.sin(time * 60), smooth(0, 0.16, t)));
      case "leap": return lit(2, 2.2);
      case "bite": return lit(lerp(2, 1, smooth(0, 0.1, t)), lerp(2.2, ember, smooth(0, 0.2, t)));
      case "flinch": return lit(1.6, ember);
      case "flip":
      case "stagger": return lit(1.7, 0.6 * ember);
      case "rise": return lit(1, lerp(1.7, ember, smooth(0.3, 0.7, t)));
      case "death": return lit(2 * (1 - smooth(0.1, 0.5, t)), 1.6 * (1 - smooth(0.05, 0.4, t)), Math.min(1, Math.max(0, (t - 0.36) / 0.54)));
      default: return lit(1, ember);
    }
  },
};
