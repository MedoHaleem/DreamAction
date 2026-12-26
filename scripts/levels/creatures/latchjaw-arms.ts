import { Matrix4, Quaternion, Vector3 } from "three";
import { cross, norm, type Look, type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, loft, type Part, type Rig } from "../../arena/creatures/rig";
import { toned } from "./latchjaw-iron";
import { piece } from "./opera-chamber";
import { mix, paint, TURN } from "./terror-kit";

/**
 * The four arms of Latch-Jaw: jointed wood, as of a painter's mannequin, that comes out of the dark behind the door. They are modelled
 * as they grope beside it in the painting. Every finger has two joints of its own.
 */

/** From shoulder to elbow, from there to the wrist, and how big a hand is. */
export const [UPPER, FORE, HAND] = [0.44, 0.41, 1.12] as const;

export interface Arm {
  name: string;
  /** The side its thumb is on, seen along the arm with the palm up: 1 its left. */
  thumb: 1 | -1;
  at: Vec3;
  elbow: Vec3;
  wrist: Vec3;
  /** Where its fingers point, and where its palm looks. */
  way: Vec3;
  palm: Vec3;
}
const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** `v` as far as it stands square on `d`. */
const square = (v: Vec3, d: Vec3): Vec3 => norm(add(v, d, -dot(v, d)));
const arm = (name: string, thumb: 1 | -1, at: Vec3, over: Vec3, on: Vec3, way: Vec3, palm: Vec3): Arm => {
  const elbow = add(at, norm(over), UPPER);
  const d = norm(way);
  return { name, thumb, at, elbow, wrist: add(elbow, norm(on), FORE), way: d, palm: square(palm, d) };
};
/** One waves, one feels its way along, one hangs, and one holds the edge of the door. */
export const ARMS: readonly Arm[] = [
  arm("arm0", 1, [0.21, 1.37, -0.065], [0.34, 0.06, 0.29], [0.72, 0.62, 0.22], [0.5, 0.86, 0.1], [-0.2, 0.1, 1]),
  arm("arm1", -1, [0.21, 1.13, -0.065], [0.34, -0.05, 0.29], [0.93, 0.26, 0.2], [0.96, 0.02, 0.22], [0.12, -0.62, -0.75]),
  arm("arm2", 1, [0.21, 0.88, -0.065], [0.34, -0.08, 0.29], [0.8, -0.52, 0.2], [0.55, -0.82, 0.14], [-0.2, -0.05, -1]),
  arm("arm3", -1, [0, 1.31, -0.045], [0, 0.44, 0.005], [0.335, -0.23, 0.06], [0.06, 0.1, 1], [-1, 0, 0.06]),
];

/** Each finger: how far beside the middle of the hand it begins, how far out, how long and how it leans. The first is beside the thumb. */
const FINGERS = [[0.052, 0.128, 0.125, 0.16], [0.018, 0.136, 0.142, 0.05], [-0.017, 0.133, 0.134, -0.06], [-0.05, 0.12, 0.108, -0.18]] as const;
const THUMB = { beside: 0.046, out: 0.04, lean: 0.86, base: 0.062, tip: 0.078 } as const;
/** How far fingers are bent as modelled. */
const BENT = 0.22;
interface Digit { base: string; tip: string; from: Vec3; joint: Vec3; way: Vec3; axis: Vec3 }
const [forearm, handOf] = [(a: Arm): string => `${a.name}-fore`, (a: Arm): string => `${a.name}-hand`];
/** The hand's own directions: out along the fingers, towards the thumb, out of the palm. */
const axesOf = ({ way, palm, thumb }: Arm): [Vec3, Vec3, Vec3] => [way, cross(palm, way).map((v) => v * thumb) as unknown as Vec3, palm];
const turned = (v: Vec3, axis: Vec3, a: number): Vec3 => { const q = new Vector3(...v).applyAxisAngle(new Vector3(...axis), a); return [q.x, q.y, q.z]; };
function digitsOf(a: Arm): Digit[] {
  const [d, w, n] = axesOf(a);
  const curl = cross(d, n);
  const digit = (name: string, beside: number, out: number, long: number, lean: number, axis: Vec3): Digit => {
    const from = add(add(a.wrist, d, out * HAND), w, beside * HAND);
    const way = turned(norm(add(d, w, Math.tan(lean))), axis, BENT * 0.5);
    return { base: `${a.name}-${name}a`, tip: `${a.name}-${name}b`, from, joint: add(from, way, long * HAND), way, axis };
  };
  const { beside, out, lean, base } = THUMB;
  return [...FINGERS.map(([b, o, long, l], i) => digit(`f${i}`, b, o, long * 0.44, l, curl)), digit("t", beside, out, base, lean, norm(add(curl, n, -0.75 * a.thumb)))];
}
const DIGITS = ARMS.map(digitsOf);

export const armBones: Bone[] = ARMS.flatMap((a, i): Bone[] => [
  { name: a.name, parent: "frame", at: a.at }, { name: forearm(a), parent: a.name, at: a.elbow }, { name: handOf(a), parent: forearm(a), at: a.wrist },
  ...DIGITS[i]!.flatMap(({ base, tip, from, joint }) => [{ name: base, parent: handOf(a), at: from }, { name: tip, parent: base, at: joint }]),
]);

// ---------- Shape ----------

const [groove, dusk, shade, mid, light, bright] = ["#573c2c", "#6b503e", "#7d614a", "#a38462", "#bb9d78", "#d2ba94"].map((color) => paint(color)) as [Look, Look, Look, Look, Look, Look];
const grain = [light, bright, mid, light, shade, dusk, shade, mid] as const;
/** Small pieces turn whichever way: they have no dark side of their own. */
const small = [light, mid, bright, light, mid, bright, light, mid] as const;
/** Turned wood along `d` from `from`: `rows` are [how far, half as wide along `u`, half as thick, what colour if not the grain, how far beside]. */
function turnedWood(mesh: PaintMesh, from: Vec3, d: Vec3, u: Vec3, rows: readonly (readonly [number, number, number, Look?, number?])[], sides: number, ends: "both" | "first" | "last" | "none" = "none", boxy = 0, wood: readonly Look[] = grain): void {
  const v = cross(d, u);
  loft(mesh, rows.map(([far, wide, thick, , beside = 0]) => Array.from({ length: sides }, (_, i): Vec3 => {
    const a = ((i + 0.5) / sides) * TURN;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const k = 1 + boxy * (Math.abs(c * s) * 2) * 0.24;
    return add(add(add(from, d, far), u, c * wide * k + beside), v, s * thick * k);
  })), (r, i) => rows[r]![3] ?? wood[Math.floor((i / sides) * 8)]!, ends);
}
function ball(mesh: PaintMesh, at: Vec3, d: Vec3, u: Vec3, r: number, sides: number): void {
  turnedWood(mesh, add(at, d, -r), d, u, [[0, r * 0.4, r * 0.4, groove], [r * 0.45, r * 0.9, r * 0.9, shade], [r, r, r, mid], [r * 1.55, r * 0.9, r * 0.9, groove], [r * 2, r * 0.4, r * 0.4, groove]], sides);
}

export function armParts(): Part[] {
  const list: Part[] = [];
  ARMS.forEach((a, i) => {
    const [d, w] = axesOf(a);
    const over = norm(add(a.elbow, a.at, -1));
    const on = norm(add(a.wrist, a.elbow, -1));
    // The light falls on it from above.
    const topOf = (way: Vec3): Vec3 => square(Math.abs(way[1]) > 0.9 ? [0, 0, 1] : [0.12, 1, 0.35], way);
    const upper = piece(list, a.name);
    turnedWood(upper, a.at, over, topOf(over), [[0, 0.03, 0.03, shade], [0.07, 0.047, 0.045], [0.17, 0.056, 0.054], [0.3, 0.054, 0.052], [0.385, 0.045, 0.044, groove], [0.397, 0.034, 0.034, groove]], 8, "both");
    toned(upper, 0, (x, y, z) => Math.min(1, 0.01 + 1.25 * Math.max(0, dot(add([x, y, z], a.at, -1), over) / UPPER - 0.12) ** 1.5));
    const fore = piece(list, forearm(a));
    ball(fore, a.elbow, over, topOf(over), 0.043, 8);
    turnedWood(fore, a.elbow, on, topOf(on), [[0.02, 0.034, 0.034, groove], [0.034, 0.05, 0.047], [0.105, 0.061, 0.056], [0.2, 0.054, 0.05], [0.3, 0.042, 0.039], [0.372, 0.0385, 0.035, groove], [0.386, 0.028, 0.026, groove]], 8, "both");
    // Its grain: thin dark and light lines, laid on the four faces that are seen.
    const [lift, aside] = [topOf(on), cross(on, topOf(on))];
    for (let n = 0; n < 9; n++) {
      const angle = -0.6 + n * 0.47;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const on2 = (far: number, turn: number): Vec3 => { const r = 0.0615 - 0.1 * Math.max(0, far - 0.12) - 0.09 * Math.max(0, 0.1 - far); return add(add(add(a.elbow, on, far), lift, (c - s * turn) * r), aside, (s + c * turn) * r * 0.93); };
      const [start, long] = [0.05 + 0.05 * ((n * 7) % 4), 0.1 + 0.03 * (n % 3)];
      const [p, q, r2, t] = [on2(start, 0), on2(start + long * 0.4, 0.075), on2(start + long, 0.02), on2(start + long * 0.5, -0.06)];
      const look = n % 3 === 0 ? bright : n % 3 === 1 ? shade : dusk;
      facet(fore, p, q, r2, look);
      facet(fore, p, r2, t, look);
    }
    const hand = piece(list, handOf(a));
    ball(hand, a.wrist, on, topOf(on), 0.0285, 6);
    const k = HAND;
    turnedWood(hand, a.wrist, d, w, [[0.012 * k, 0.026 * k, 0.019 * k, groove], [0.022 * k, 0.034 * k, 0.023 * k], [0.062 * k, 0.058 * k, 0.025 * k, undefined, 0.006 * k], [0.108 * k, 0.07 * k, 0.022 * k], [0.137 * k, 0.066 * k, 0.014 * k, groove]], 8, "last", 1, small);
    DIGITS[i]!.forEach(({ base, tip, from, joint, way, axis }, f) => {
      const thumb = f === 4;
      const r = [0.0165, 0.0172, 0.0165, 0.0148, 0.0185][f]! * k;
      const flat = axis;
      const one = Math.hypot(...add(joint, from, -1));
      turnedWood(piece(list, base), from, way, flat, [[-0.012, r * 0.75, r * 0.75, groove], [0.004, r * 1.02, r], [one * 0.55, r * 0.93, r * 0.9], [one - 0.006, r * 0.98, r * 0.95, groove], [one + 0.003, r * 0.72, r * 0.7, groove]], 6, "none", 0, small);
      const bends = turned(way, axis, BENT);
      const rest = thumb ? THUMB.tip * k : FINGERS[f]![2] * 0.56 * k;
      const end = piece(list, tip);
      const cut = rest * (thumb ? 0.02 : 0.52);
      const nail = turned(bends, axis, BENT);
      if (!thumb) turnedWood(end, joint, bends, flat, [[-0.004, r * 0.7, r * 0.7, groove], [0.006, r * 0.93, r * 0.9], [cut - 0.006, r * 0.87, r * 0.82, groove], [cut + 0.002, r * 0.66, r * 0.62, groove]], 6, "none", 0, small);
      turnedWood(end, add(joint, bends, cut), nail, flat, [[-0.003, r * 0.66, r * 0.62, groove], [0.006, r * 0.86, r * 0.8], [(rest - cut) * 0.62, r * 0.78, r * 0.68], [rest - cut, r * 0.4, r * 0.34]], 6, "last", 0, small);
    });
  });
  return list;
}

// ---------- Poses ----------

/** Where a hand wants to be, in the creature's own metres. */
export interface Reach {
  from: Vec3;
  wrist: Vec3;
  /** Which way the elbow stands out from the line between the two. */
  bend: Vec3;
  way: Vec3;
  palm: Vec3;
  /** How far its fingers are closed: 0 as modelled, 1 a fist, below 0 stretched. The four fingers from the thumb on, and the thumb. */
  curl: readonly [number, number, number, number, number];
  /** How far they are spread, 0 as modelled. */
  spread: number;
}
/** The turn that brings x to `d` and z to `n`. */
export const basis = (d: Vec3, n: Vec3): Quaternion => { const m = square(n, d); return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(...d), new Vector3(...cross(m, d)), new Vector3(...m))); };
/** Brings an arm there. All of `reach` is said in the frame's own metres, and goes with it however it leans. */
export function reachFor(rig: Rig, i: number, { from, wrist, bend, way, palm, curl, spread }: Reach): void {
  const a = ARMS[i]!;
  const own = (p: Vec3): Vec3 => rig.point("frame", p);
  rig.move(a.name, from[0] - a.at[0], from[1] - a.at[1], from[2] - a.at[2]);
  // It never quite stretches: a straight elbow would snap about.
  const long = Math.hypot(wrist[0] - from[0], wrist[1] - from[1], wrist[2] - from[2]);
  const goal = long > 0.7 ? mix(from, wrist, (0.7 + 0.12 * Math.tanh((long - 0.7) / 0.12)) / long) : wrist;
  rig.reach(a.name, forearm(a), a.wrist, own(goal), own(add(mix(from, goal, 0.5), bend, 2)));
  // The hand looks where it wants to, however the arm came there.
  const carried = new Quaternion().setFromRotationMatrix(rig.world("frame")).multiply(basis(norm(way), palm));
  const held = new Quaternion().setFromRotationMatrix(rig.world(forearm(a)));
  rig.turns[rig.at(handOf(a))]!.copy(held.invert().multiply(carried).multiply(basis(a.way, a.palm).invert()));
  DIGITS[i]!.forEach(({ base, tip, axis }, f) => {
    const k = curl[f]!;
    const round = new Quaternion().setFromAxisAngle(new Vector3(...axis), k * (f === 4 ? 0.8 : 1.45));
    const aside = new Quaternion().setFromAxisAngle(new Vector3(...a.palm), a.thumb * spread * [0.2, 0.06, -0.08, -0.24, 0.3][f]!);
    rig.turns[rig.at(base)]!.copy(aside.multiply(round));
    rig.turns[rig.at(tip)]!.setFromAxisAngle(new Vector3(...axis), k * (f === 4 ? 0.7 : 1.5));
  });
}
