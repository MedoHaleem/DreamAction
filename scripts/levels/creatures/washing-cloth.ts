import { Quaternion, Vector3 } from "three";
import { lerp, type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { armAt, armName, armWay, COLUMNS, EDGE, knot, NECK, PEG, PEG_KNOT, pegAt, REST, ROWS, SLEEVE } from "./washing-shape";

/**
 * Lays the sheet, the sleeves and everything pinned to them into a posture. A posture is a list of numbers, and an act
 * says what it is at any second. What is far from the rope takes the posture of a moment ago: so the cloth follows the
 * body, the hem follows the cloth, and a sleeve cracks like a whip, without anybody having to draw it.
 */

/** Angles in radians, lengths in metres. An arm's `out` is 0 ahead, a quarter turn to its own side, and half a turn behind. */
export interface Arm {
  out: number;
  up: number;
  /** How far it has turned by its end: to the other side for above 0, and up. */
  bends: number;
  rises: number;
  long: number;
  /** 0 to 1: its cuff is held at a place, in the creature's own metres. */
  holds: number;
  x: number;
  y: number;
  z: number;
  /** Which way it hangs through between shoulder and cuff: up, or down for below 0. */
  slack: number;
  /** 1 as thick as it is, less when it hides behind the sheet. */
  size: number;
  /** How far its last bones turn to the front: enough of it, and whoever stands there looks into the open cuff. */
  offers: number;
}
export interface Posture {
  x: number;
  y: number;
  z: number;
  /** About the rope: nodding forward, turning to its left, tipping its left side up. */
  nod: number;
  turn: number;
  tip: number;
  /** How far apart the pegs are, 1 as it hangs, and how deep the edge between them sags. */
  wide: number;
  sag: number;
  /** 0 a bell round a body .. 1 a flat sheet, spread to both sides. */
  open: number;
  /** How wide the flat sheet is: 0 as on a rope, 1 with its sides stretched out like wings. */
  broad: number;
  /** Edges of the flat sheet: ahead, and up. */
  cup: number;
  lift: number;
  /** 0 to 1: laid round whoever stands before it. */
  hug: number;
  /** The hem turned about its axis, wrung thin, drawn up to the rope, wider than it hangs. */
  twist: number;
  slim: number;
  gather: number;
  flare: number;
  /** 0 to 1: fallen in a heap on the floor. */
  heap: number;
  /** 1 while it is on the floor, which cloth does not go through. */
  floor: number;
  /** How far the hem drifts. */
  driftX: number;
  driftZ: number;
  /** A slow swell and a quick flutter that run down the cloth. */
  wave: number;
  flap: number;
  headX: number;
  headY: number;
  headZ: number;
  headNod: number;
  headLook: number;
  headTip: number;
  /** 1 a head, 0 only its dent in a flat sheet. */
  face: number;
  /** How big the ember points in its eyes are: 1 as they are, 2.3 when they fill the sockets. */
  stares: number;
  /** The ends of its rope: 0 along the line, 1 loose. */
  rope: number;
  /** How far the peg on its chest gapes, and how far the pegs above have fallen over. */
  gape: number;
  pegs: number;
  left: Arm;
  right: Arm;
}
type Plain = Omit<Posture, "left" | "right">;
export type Change = Partial<Plain> & { left?: Partial<Arm>; right?: Partial<Arm>; both?: Partial<Arm> };

const HANGS: Arm = { out: 1.3, up: -1.42, bends: 0.9, rises: 0.12, long: 1, holds: 0, x: 0.6, y: 0.5, z: 0.2, slack: 0, size: 1, offers: 0 };
export const CALM: Posture = {
  x: 0, y: 0, z: 0, nod: 0, turn: 0, tip: 0, wide: 1, sag: 0, open: 0, broad: 1, cup: 0, lift: 0, hug: 0, twist: 0, slim: 0, gather: 0, flare: 0, heap: 0, floor: 0,
  driftX: 0, driftZ: 0, wave: 0.02, flap: 0, headX: 0, headY: 0, headZ: 0, headNod: 0, headLook: 0, headTip: 0, face: 1, stares: 1, rope: 0, gape: 0, pegs: 0, left: HANGS, right: HANGS,
};
const PLAIN_KEYS = (Object.keys(CALM) as (keyof Posture)[]).filter((key): key is keyof Plain => key !== "left" && key !== "right");
const ARM_KEYS = Object.keys(HANGS) as (keyof Arm)[];

export const change = (p: Posture, { left, right, both, ...plain }: Change): Posture => ({ ...p, ...plain, left: { ...p.left, ...both, ...left }, right: { ...p.right, ...both, ...right } });
export function mix(a: Posture, b: Posture, k: number): Posture {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const arm = (p: Arm, q: Arm): Arm => {
    const out = { ...p };
    for (const key of ARM_KEYS) out[key] = lerp(p[key], q[key], k);
    return out;
  };
  const out: Posture = { ...a, left: arm(a.left, b.left), right: arm(a.right, b.right) };
  for (const key of PLAIN_KEYS) out[key] = lerp(a[key], b[key], k);
  return out;
}
/** The same the other way round, for the other arm. */
export const mirrored = (p: Posture): Posture => ({
  ...p, x: -p.x, turn: -p.turn, tip: -p.tip, twist: -p.twist, driftX: -p.driftX, headX: -p.headX, headLook: -p.headLook, headTip: -p.headTip,
  left: { ...p.right, x: -p.right.x }, right: { ...p.left, x: -p.left.x },
});
/** `ease`: how it goes to this key: `soft` from stand to stand, `out` fast and then braking, `in` faster and faster, `even`. */
export type Key = readonly [second: number, posture: Posture, ease?: "soft" | "out" | "in" | "even"];
export function led(keys: readonly Key[], t: number): Posture {
  const next = keys.findIndex(([at]) => at > t);
  if (next === 0) return keys[0]![1];
  if (next < 0) return keys[keys.length - 1]![1];
  const [[from, a], [to, b, ease = "soft"]] = [keys[next - 1]!, keys[next]!];
  const k = (t - from) / (to - from);
  return mix(a, b, ease === "soft" ? k * k * (3 - 2 * k) : ease === "out" ? 1 - (1 - k) ** 2.4 : ease === "in" ? k ** 2.2 : k);
}

// ---------- Where everything is at rest ----------

const Y = new Vector3(0, 1, 0);
const HANG = ROWS[0];
const COUNT = COLUMNS.length;
/** Seconds by which each row, each ring of a sleeve, and the head come after the rope. */
const LATE = ROWS.map((up) => 0.16 * ((HANG - up) / HANG) ** 1.2);
const LATE_ARM = SLEEVE.map((_, j) => 0.02 + 0.011 * j);
const LATE_HEAD = 0.045;

const noise = (n: number): number => {
  const v = Math.sin(n * 91.7 + 11.3) * 43758.5453;
  return v - Math.floor(v);
};
/** The heap: folds upon folds, wide on the floor and high in the middle, for each knot. */
const HEAP: readonly Vector3[] = ROWS.flatMap((_, r) => COLUMNS.map(({ a, face }, c) => {
  const turn = Math.atan2(a, face * Math.sqrt(Math.max(0.02, 1 - a * a)));
  const [far, high] = ([[0.3, 0.27], [0.27, 0.36], [0.2, 0.4], [0.37, 0.25], [0.5, 0.19], [0.55, 0.07], [0.7, 0.03]] as const)[r]!;
  const out = far * (0.82 + 0.42 * noise(c * 5 + r * 17)) * (c % 2 && r > 2 ? 0.84 : 1.05);
  return new Vector3(Math.sin(turn) * out * 1.12, Math.max(0.022, high * (0.7 + 0.6 * noise(c * 3 + r * 7)) + (c % 2 ? 0.03 : 0) * Number(r > 2 && r < 6)), Math.cos(turn) * out - 0.02);
}));

const frameOf = (across: Vector3, down: Vector3, out = new Quaternion()): Quaternion => {
  // From two ways along the cloth to a turn; a fold as thin as a line keeps the turn it had.
  const y = down.clone().negate().normalize();
  const x = across.clone().addScaledVector(y, -across.dot(y));
  if (x.lengthSq() < 1e-8 || !Number.isFinite(y.x)) return out;
  x.normalize();
  const z = x.clone().cross(y);
  const [m00, m01, m02, m10, m11, m12, m20, m21, m22] = [x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z];
  const trace = m00 + m11 + m22;
  if (trace > 0) {
    const s = 0.5 / Math.sqrt(trace + 1);
    return out.set((m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s);
  }
  if (m00 > m11 && m00 > m22) {
    const s = 2 * Math.sqrt(1 + m00 - m11 - m22);
    return out.set(0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s);
  }
  if (m11 > m22) {
    const s = 2 * Math.sqrt(1 + m11 - m00 - m22);
    return out.set((m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s);
  }
  const s = 2 * Math.sqrt(1 + m22 - m00 - m11);
  return out.set((m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s);
};
/** Neighbours that a knot's turn is read from: never across a slit. */
const sides = COLUMNS.map(({ face }, c) => {
  const [before, after] = [(c - 1 + COUNT) % COUNT, (c + 1) % COUNT];
  return [COLUMNS[before]!.face === face ? before : c, COLUMNS[after]!.face === face ? after : c] as const;
});
function turnOf(points: readonly Vector3[], c: number, r: number, out: Quaternion): Quaternion {
  const [before, after] = sides[c]!;
  const across = points[knot(after, r)]!.clone().sub(points[knot(before, r)]!);
  const down = points[knot(c, Math.min(ROWS.length - 1, r + 1))]!.clone().sub(points[knot(c, Math.max(0, r - 1))]!);
  return frameOf(across, down, out);
}
/** As above for the hem, which may not point further down than the floor is away. */
function hemTurn(points: readonly Vector3[], c: number, p: Posture, out: Quaternion): Quaternion {
  const r = ROWS.length - 1;
  const [before, after] = sides[c]!;
  const on = points[knot(c, r)]!;
  const down = on.clone().sub(points[knot(c, r - 1)]!).normalize();
  const least = -Math.max(0, on.y - 0.02) / 0.2;
  if (down.y < least) {
    const flat = new Vector3(down.x, 0, down.z).addScaledVector(new Vector3(on.x - p.x, 0, on.z - p.z).normalize(), 0.6);
    const lying = flat.normalize().multiplyScalar(Math.sqrt(Math.max(0, 1 - least * least)));
    down.lerp(new Vector3(lying.x, Math.max(-1, least), lying.z), p.floor);
  }
  return frameOf(points[knot(after, r)]!.clone().sub(points[knot(before, r)]!), down, out);
}
const REST_AT = REST.map((p) => new Vector3(...p));
const REST_BACK = REST.map((_, i) => turnOf(REST_AT, i % COUNT, Math.floor(i / COUNT), new Quaternion()).invert());

// ---------- Laying it ----------

/** Corners of the peg on its chest, from its middle. */
const PEG_ENDS = [-0.2, 0.2].flatMap((along) => [-0.095, 0.095].flatMap((across) => [-0.03, 0.04].map((out) => {
  const [x, y] = PEG.long;
  return new Vector3(...PEG.long).multiplyScalar(along).add(new Vector3(-y, x, 0).multiplyScalar(across)).add(new Vector3(0, 0, out));
})));
/** What an act is at a second: also at one before its beginning. */
export type Course = (t: number, moment: Moment) => Posture;

const PIVOT = new Vector3(0, 1.88, 0);
const bodyTurn = (p: Posture): Quaternion => new Quaternion().setFromAxisAngle(Y, p.turn).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), p.nod)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), p.tip));
/** From the body's own metres, as modelled, to where they are in a posture. */
const placed = (p: Posture, turn: Quaternion, at: Vector3): Vector3 => at.clone().sub(PIVOT).applyQuaternion(turn).add(PIVOT).add(new Vector3(p.x, p.y, p.z));

/** Half as wide as the flat sheet is, from the rope down. */
const FLAT = [0.62, 0.86, 1.06, 1.16, 1.18, 1.12, 1.02] as const;
/** Where he stands while it holds him, and how far round him the cloth lies. */
const HIM = { z: 0.74, r: 0.47 } as const;

function lay(p: Posture, c: number, r: number, time: number, seed: number): Vector3 {
  const { a, face } = COLUMNS[c]!;
  const rest = REST[knot(c, r)]!;
  const d = (HANG - ROWS[r]!) / HANG;
  let [x, y, z] = rest;
  x *= lerp(p.wide, 1, Math.min(1, d * 1.6));
  if (r === 0) y -= p.sag * (1 - a * a);
  const swell = 1 + p.flare * d * d;
  const thin = 1 - p.slim * Math.sin(Math.PI * Math.min(1, 0.12 + d * 0.95));
  [x, z] = [x * swell * thin, z * swell * thin];
  if (p.open > 0) {
    const wide = lerp(0.84, FLAT[r]! * lerp(p.wide, 1, Math.min(1, d * 1.6)), p.broad);
    const flat = a * wide;
    // Folds of a flat sheet run down it from the pegs.
    const pleat = 0.045 * d * Math.sin(a * 9 + 0.6) + face * 0.042 * (1 - a * a) + face * 0.014;
    x = lerp(x, flat, p.open);
    z = lerp(z, pleat, p.open);
    y += p.open * p.lift * a * a * (0.15 + 0.85 * d);
    z += p.open * p.cup * (0.2 + a * a) * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, d + 0.12)));
  }
  if (p.hug > 0) {
    const turn = (a * FLAT[r]! * 1.08) / HIM.r;
    // It draws tight by `slim`, and whoever is in there pushes against it by `flare`.
    const far = (HIM.r + 0.05 * d) * (1 - 0.24 * p.slim) + face * -0.035 + 0.09 * p.flare * Math.max(0, Math.sin(turn * 2.2 + time * 8 + seed) * Math.sin(d * 7 - time * 5));
    const [hx, hz] = [Math.sin(turn) * far, HIM.z - Math.cos(turn) * far];
    x = lerp(x, hx, p.hug);
    z = lerp(z, hz, p.hug);
  }
  if (p.gather) {
    y = lerp(y, HANG - 0.1 - 0.12 * d, p.gather) + p.gather * 0.05 * Math.sin(c * 2.1 + r * 2.6);
    z += p.gather * 0.05 * Math.cos(r * 3.1 + c);
  }
  if (p.twist) {
    // Wrung, cloth is a round rope and no bell with two sides.
    const wrung = smooth(0.5, 1.2, Math.abs(p.twist)) * Math.min(1, d * 3);
    const round = Math.atan2(a, face * Math.sqrt(Math.max(0.02, 1 - a * a)));
    const far = (0.31 + 0.12 * d) * swell * thin + 0.018 * (c % 2);
    [x, z] = [lerp(x, Math.sin(round) * far, wrung), lerp(z, Math.cos(round) * far, wrung)];
    const turn = p.twist * d ** 1.15;
    const [s, k] = [Math.sin(turn), Math.cos(turn)];
    [x, z] = [x * k + z * s, z * k - x * s];
  }
  const out = Math.atan2(x, z);
  // Both layers of a flat sheet move as one, or they would come through each other.
  const apart = face < 0 ? 1 - Math.max(p.open, p.hug) : 0;
  const beat = time * 2.3 + seed * 1.7;
  const swellBy = p.wave * d * Math.sin(beat - d * 4.2 + a * 1.9 + 1.1 * apart);
  const flutter = p.flap * (0.15 + d) * d * Math.sin(time * 15 + seed - d * 9 + a * 3.1 + 0.8 * apart);
  x += Math.sin(out) * (swellBy + flutter * 0.5) + p.driftX * d ** 1.5;
  z += Math.cos(out) * swellBy + flutter + p.driftZ * d ** 1.5;
  // Cloth does not grow longer as it blows out: its hem comes up.
  y += 0.42 * (p.driftX ** 2 + p.driftZ ** 2) * d ** 1.5;
  return new Vector3(x, y, z);
}

/** For each fold of the back: which folds of the front it lies between, and how far from the one to the other. */
const FRONTS = COLUMNS.flatMap((one, c) => (one.face > 0 ? [c] : []));
const BEHIND = COLUMNS.flatMap(({ a, face }, c) => {
  if (face > 0) return [];
  const next = Math.min(FRONTS.length - 1, Math.max(1, FRONTS.findIndex((f) => COLUMNS[f]!.a >= a - 1e-9)));
  const [from, to] = [FRONTS[next - 1]!, FRONTS[next]!];
  return [{ c, from, to, k: (a - COLUMNS[from]!.a) / (COLUMNS[to]!.a - COLUMNS[from]!.a), edge: Math.abs(a) === 1 }];
});
/** For each fold of the front between them: the folds of the back it could come through, and where between them it is. */
const BETWEEN = FRONTS.slice(1, -1).map((c) => {
  const { a } = COLUMNS[c]!;
  const [left, right] = [BEHIND.filter((one) => COLUMNS[one.c]!.a >= a).at(-1)!, BEHIND.find((one) => COLUMNS[one.c]!.a < a)!];
  const [from, to] = [COLUMNS[left.c]!.a, COLUMNS[right.c]!.a];
  const k = (a - from) / (to - from);
  // Where an edge has to stay with the front, the fold beside it gives way for both.
  const shares = Math.abs(from) === 1 ? [0.2, (1 - 0.2 * (1 - k)) / k] : Math.abs(to) === 1 ? [(1 - 0.2 * k) / (1 - k), 0.2] : [1, 1];
  return { c, left: left.c, right: right.c, k, shares: shares.map((share) => Math.min(2, share)) as [number, number] };
});
/**
 * Spread out, it is one cloth with two sides: the back lies a hand's breadth behind the front, wherever that goes, and
 * no fold of the one ever comes through the other.
 */
function layBack(points: readonly Vector3[], rows: readonly Posture[]): void {
  for (let r = 0; r < ROWS.length; r++) {
    const p = rows[r]!;
    const k = smooth(0.25, 0.7, Math.max(p.open, p.hug)) * (1 - smooth(0, 0.4, p.heap)) * (1 - p.gather);
    if (k <= 0) continue;
    const outOf = (from: number, to: number): Vector3 => {
      const up = points[knot(from, Math.max(0, r - 1))]!.clone().sub(points[knot(from, Math.min(ROWS.length - 1, r + 1))]!);
      const n = points[knot(to, r)]!.clone().sub(points[knot(from, r)]!).cross(up);
      return n.lengthSq() < 1e-10 ? new Vector3(0, 0, 1) : n.normalize();
    };
    const thin = r === 0 ? 0.35 : 1;
    // Along its slits both sides stay together, or he would look between them; below, the hem is one round.
    const slit = r <= 4;
    const hem = slit ? 0.014 : 0.045;
    const back = new Map(BEHIND.map(({ c, from, to, k: on, edge }) => [c, points[knot(from, r)]!.clone().lerp(points[knot(to, r)]!, on).addScaledVector(outOf(from, to), -(edge ? hem : 0.09) * thin)]));
    for (const { c, left, right, k: on, shares } of BETWEEN) {
      const n = outOf(c - 1, c + 1);
      const [one, two] = [back.get(left)!, back.get(right)!];
      const deep = points[knot(c, r)]!.clone().sub(one.clone().lerp(two, on)).dot(n);
      const more = 0.075 * thin - deep;
      if (more <= 0) continue;
      one.addScaledVector(n, -more * (slit ? shares[0] : 1));
      two.addScaledVector(n, -more * (slit ? shares[1] : 1));
    }
    for (const [c, at] of back) points[knot(c, r)]!.lerp(at, k);
  }
}

const ARMS = SLEEVE.map((_, j) => ({ rest: { 1: new Vector3(...armAt(1, j)), [-1]: new Vector3(...armAt(-1, j)) } as Record<1 | -1, Vector3>, way: { 1: new Vector3(...armWay(1, j)), [-1]: new Vector3(...armWay(-1, j)) } as Record<1 | -1, Vector3> }));
const PIECE = SLEEVE.slice(1).map((_, j) => ARMS[j + 1]!.rest[1].distanceTo(ARMS[j]!.rest[1]));
export const ARM_LONG = PIECE.reduce((sum, v) => sum + v, 0);
const wayOf = (side: 1 | -1, out: number, up: number): Vector3 => new Vector3(side * Math.sin(out) * Math.cos(up), Math.sin(up), Math.cos(out) * Math.cos(up));

function place(rig: Rig, bone: string | number, at: Vector3, turn: Quaternion): void {
  const i = typeof bone === "string" ? rig.at(bone) : bone;
  rig.moves[i]!.copy(at).sub(new Vector3(...rig.bones[i]!.at));
  rig.turns[i]!.copy(turn);
}

export function layWashing(rig: Rig, course: Course, t: number, moment: Moment): void {
  const { time, seed } = moment;
  const at = (late: number): Posture => course(t - late, { ...moment, time: time - late });
  const rows = LATE.map(at);
  const now = rows[0]!;
  const turns = rows.map(bodyTurn);
  const first = rig.at("k0");

  // The sheet, knot by knot.
  const points: Vector3[] = [];
  for (let r = 0; r < ROWS.length; r++) for (let c = 0; c < COUNT; c++) {
    const p = rows[r]!;
    let on = placed(p, turns[r]!, lay(p, c, r, time, seed));
    if (p.heap > 0) {
      // The hem arrives first, and the rest comes down on it.
      const k = smooth(0, 1, Math.min(1, Math.max(0, p.heap * 1.45 - 0.45 * (1 - r / (ROWS.length - 1)))));
      const heap = HEAP[knot(c, r)]!;
      const breath = 1 + 0.05 * Math.sin(time * 2.1 + c + r * 2) * (p.heap >= 1 ? 1 : 0);
      on = on.lerp(new Vector3(heap.x + p.x, heap.y * breath, heap.z + p.z), k);
    }
    if (p.floor > 0 && on.y < 0.03) {
      // It pools where it meets the floor.
      const under = 0.03 - on.y;
      const [fx, fz] = [on.x - p.x, on.z - p.z];
      const far = Math.hypot(fx, fz) || 1;
      const spread = Math.min(0.3, under * 0.4) * p.floor;
      on.set(on.x + (fx / far) * spread, lerp(on.y, 0.02 + 0.05 * noise(c * 7 + r) * Math.min(1, under * 4), p.floor), on.z + (fz / far) * spread);
    }
    // As it rolls open, no row comes past the one above it.
    if (r > 0 && now.gather + rows[r]!.gather > 0) on.y = Math.min(on.y, points[knot(c, r - 1)]!.y - 0.012);
    points.push(on);
  }
  layBack(points, rows);
  // Wrung, its slits are drawn shut.
  for (const [r, { twist }] of rows.entries()) {
    const shut = r > 0 && r <= 4 ? smooth(0.6, 1.1, Math.abs(twist)) : 0;
    if (shut > 0) for (const [f, b] of [[EDGE.left, EDGE.leftBehind], [EDGE.right, EDGE.rightBehind]] as const) {
      const [one, two] = [points[knot(f, r)]!, points[knot(b, r)]!];
      const middle = one.clone().lerp(two, 0.5);
      one.lerp(middle, shut);
      two.lerp(middle, shut);
    }
  }
  const q = new Quaternion();
  const last = ROWS.length - 1;
  for (let i = 0; i < points.length; i++) {
    const [c, r] = [i % COUNT, Math.floor(i / COUNT)];
    const p = rows[r]!;
    // On the floor the tips of the hem lie flat, outward.
    place(rig, first + i, points[i]!, (r === last && p.floor > 0 ? hemTurn(points, c, p, q) : turnOf(points, c, r, q)).multiply(REST_BACK[i]!));
  }

  // What the rope holds, and the rope itself: its ends come late.
  const pegs = ([1, -1] as const).map((side) => {
    const edge = points[knot(side > 0 ? EDGE.left : EDGE.right, 0)]!.clone().add(points[knot(side > 0 ? EDGE.leftBehind : EDGE.rightBehind, 0)]!).multiplyScalar(0.5);
    const inner = points[knot(side > 0 ? EDGE.left - 1 : EDGE.right + 1, 0)]!;
    const on = edge.lerp(inner, 0.31);
    on.y += 0.008;
    const lying = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -side * 1.45 * now.pegs).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), side * 0.4 * now.pegs));
    const turn = turns[0]!.clone().multiply(lying);
    if (now.pegs > 0) on.y = Math.max(on.y, 0.045 * now.pegs);
    place(rig, side > 0 ? "pegL" : "pegR", on, turn);
    return { on, turn, holds: on.clone().add(new Vector3(0, 1.88 - pegAt(side)[1], 0).applyQuaternion(turn)) };
  });
  const lates = LATE_ARM.map(at);
  const [left, right] = pegs as [(typeof pegs)[number], (typeof pegs)[number]];
  const span = left.holds.clone().sub(right.holds);
  const flat = new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), span.clone().normalize());
  const middle = left.holds.clone().add(right.holds).multiplyScalar(0.5);
  // Between the pegs it is as long as it is, and hangs through when they come nearer.
  middle.y -= Math.min(0.42, 0.5 * Math.sqrt(Math.max(0, 1.06 ** 2 - span.lengthSq())) * now.rope);
  if (now.floor > 0) middle.y = Math.max(middle.y, 0.03);
  place(rig, "rope2", middle, flat);
  for (const [bone, end, peg, side] of [["rope3", "rope4", left, 1], ["rope1", "rope0", right, -1]] as const) {
    place(rig, bone, peg.holds, flat);
    const late = rows[3]!;
    const falls = 1.15 * now.rope + 0.12 * now.rope * Math.sin(time * 3.1 + side);
    const way = new Vector3(side * Math.cos(falls), -Math.sin(falls), (late.z - now.z) * 1.5 * now.rope + 0.12 * now.rope * Math.sin(time * 2.3 + side * 2)).normalize();
    const tip = peg.holds.clone().addScaledVector(way.applyQuaternion(flat), 0.17);
    if (now.floor > 0) tip.y = Math.max(tip.y, 0.025);
    place(rig, end, tip, new Quaternion().setFromUnitVectors(new Vector3(side, 0, 0), tip.clone().sub(peg.holds).normalize()));
  }

  // The head goes with the shoulders, a beat late.
  const h = at(LATE_HEAD * (1 - now.heap));
  const turnH = bodyTurn(h);
  const bow = new Quaternion().setFromAxisAngle(Y, h.headLook).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), h.headNod)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), h.headTip));
  const neck = placed(h, turnH, new Vector3(NECK[0] + h.headX, NECK[1] + h.headY, NECK[2] + h.headZ));
  const facing = turnH.multiply(bow);
  if (h.heap > 0) {
    // It lies on top, on one cheek, and still looks for him.
    const k = smooth(0, 1, h.heap * 1.45 - 0.45);
    neck.lerp(new Vector3(h.x - 0.07 + h.headX, 0.36 + h.headY, h.z + 0.06 + h.headZ), k);
    facing.slerp(new Quaternion().setFromAxisAngle(Y, -0.25 + h.headLook).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.62 + h.headTip)).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.25 + h.headNod)), k);
  }
  place(rig, "head", neck, facing);
  rig.size("head", lerp(0.92, 1, h.face), lerp(0.95, 1, h.face), lerp(0.1, 1, h.face) * (1 - 0.25 * h.heap));
  for (const eye of ["eyeL", "eyeR"]) rig.size(eye, h.stares);
  // The folds from its head to its pegs: flat on the line there are none, and they lie rolled up behind the sheet.
  const drawn = smooth(0.25, 0.6, h.face);
  place(rig, "pulls", neck.clone().add(new Vector3(0, 0, -0.045 * (1 - drawn)).applyQuaternion(facing)), facing);
  rig.sizes[rig.at("pulls")]!.copy(rig.sizes[rig.at("head")]!).multiply(new Vector3(lerp(2.6, 1, drawn), 1, 1));

  // The peg is pinned to the cloth of its chest.
  const pinned = points[PEG_KNOT]!;
  const chest = rig.turns[first + PEG_KNOT]!.clone();
  const on = pinned.clone().add(new Vector3(...PEG.at).sub(REST_AT[PEG_KNOT]!).applyQuaternion(chest));
  if (h.heap > 0) {
    const k = smooth(0.1, 0.9, h.heap);
    on.lerp(new Vector3(h.x + 0.16, 0.45, h.z + 0.26), k);
    chest.slerp(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.75).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.3)), k);
  }
  if (now.floor > 0) {
    // Either end of it lies on the floor, whichever is lower.
    const least = Math.min(...PEG_ENDS.map((end) => end.clone().applyQuaternion(chest).y));
    on.y = Math.max(on.y, (0.015 - least) * now.floor);
  }
  place(rig, "peg", on, chest);
  rig.turns[rig.at("jaw")]!.setFromAxisAngle(new Vector3(...PEG.out), -0.62 * now.gape);

  // Sleeves: each ring in the posture of its own moment.
  for (const side of [1, -1] as const) {
    const [f, b] = side > 0 ? [EDGE.left, EDGE.leftBehind] : [EDGE.right, EDGE.rightBehind];
    const middleOf = (list: readonly Vector3[], r: number): Vector3 => list[knot(f, r)]!.clone().add(list[knot(b, r)]!).multiplyScalar(0.5);
    const root = middleOf(points, 1).add(ARMS[0]!.rest[side].clone().sub(middleOf(REST_AT, 1)).applyQuaternion(turns[1]!));
    const ringsAt: Vector3[] = [root];
    for (let j = 0; j + 1 < SLEEVE.length; j++) {
      const p = lates[j + 1]!;
      const arm = side > 0 ? p.left : p.right;
      const f1 = j / (SLEEVE.length - 2);
      // An angle beyond a quarter turn goes over the shoulder, not through the arm.
      const curls = arm.offers * smooth(0.45, 1, f1);
      const [out, up] = [arm.out - arm.bends * f1, arm.up + arm.rises * f1];
      const way = wayOf(side, out - curls, up * Math.max(0, 1 - 0.8 * curls)).applyQuaternion(bodyTurn(p));
      ringsAt.push(ringsAt[j]!.clone().addScaledVector(way, PIECE[j]! * (j === 0 ? 1 : arm.long)));
    }
    const held = lates[4]!;
    const arm = side > 0 ? held.left : held.right;
    if (arm.holds > 0) {
      const end = new Vector3(arm.x, arm.y, arm.z);
      const spare = Math.max(0, (ARM_LONG * arm.long) ** 2 - end.distanceToSquared(root));
      const knee = root.clone().add(end).multiplyScalar(0.5).add(new Vector3(side * 0.55, arm.slack, 0).multiplyScalar(Math.sqrt(spare) * 0.9));
      for (let j = 1; j < ringsAt.length; j++) {
        const k = j / (ringsAt.length - 1);
        const bow1 = root.clone().multiplyScalar((1 - k) ** 2).addScaledVector(knee, 2 * k * (1 - k)).addScaledVector(end, k * k);
        ringsAt[j]!.lerp(bow1, arm.holds);
      }
    }
    if (now.floor > 0) for (const [j, one] of ringsAt.entries()) one.y = Math.max(one.y, lerp(one.y, (SLEEVE[j]![3] - 0.02) * (1 - 0.12 * now.heap), now.floor));
    let turn: Quaternion | null = null;
    let was = new Vector3();
    for (let j = 0; j < ringsAt.length; j++) {
      const way = ringsAt[Math.min(ringsAt.length - 1, j + 1)]!.clone().sub(ringsAt[Math.max(0, j - 1)]!).normalize();
      const hangs = ARMS[j]!.way[side];
      // The first ring turns as little as it can, and each next one only as far as the sleeve bends.
      turn = turn === null ? new Quaternion().setFromUnitVectors(hangs.clone().applyQuaternion(turns[1]!), way).multiply(turns[1]!)
        : new Quaternion().setFromUnitVectors(was, way).multiply(turn).multiply(new Quaternion().setFromUnitVectors(hangs, ARMS[j - 1]!.way[side]));
      was = way;
      place(rig, armName(side, j), ringsAt[j]!, turn);
      const stretch = ringsAt[j]!.distanceTo(ringsAt[Math.max(0, j - 1)]!) / (PIECE[Math.max(0, j - 1)]! || 1);
      const thin = arm.size * (j === 0 || stretch <= 1 ? 1 : Math.max(0.7, stretch ** -0.32)) * (j < ringsAt.length - 2 ? 1 : 1 + 0.12 * Math.min(1.5, Math.max(0, stretch - 1)));
      if (thin !== 1) rig.size(armName(side, j), thin);
    }
  }
}
