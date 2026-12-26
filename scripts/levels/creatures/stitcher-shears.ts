import { Quaternion, Vector3 } from "three";
import type { PaintMesh, Rgb, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { blend } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Part, type Rig, smooth } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { blotch, darker, IRON, RUST, shard, shell, tone } from "./stitcher-paint";
import { SIDES, TURN } from "./terror-kit";

/** The two giant shears the Shadow-Stitcher walks on, traced from the painted front view, in centimetres. */

/** Each pair of shears lies in a plane of its own, turned out of the front by so much: one leg stands ahead of the other, and from the side the blades are blades. */
const YAW = 0.42;
const [COS, SIN] = [Math.cos(YAW), Math.sin(YAW)];
/** What a blade turns about. */
export const AXIS: Vec3 = [-SIN, 0, COS];
const HIP_X = 0.1;
/** From the painting into the creature: `x` outwards, `y` up, `w` out of the plane. The painting shows the shears foreshortened, so they are a little longer. */
const plane = (s: number, x: number, y: number, w = 0): Vec3 => [s * x - SIN * w, y, s * (x - HIP_X) * (SIN / COS) + COS * w];
/** On its left the cutting blade lies so far in front of the plane and the standing one behind it, on its right the other way about, as painted. */
const APART = 0.021;
export const HIP = (s: number): Vec3 => plane(s, 0.1, 0.93);
export const SCREW = (s: number): Vec3 => plane(s, 0.278, 0.663);
/** The very tips of the blade that stands and of the one that cuts. */
export const FOOT = (s: number): Vec3 => plane(s, 0.449 - SIN * APART, 0, -s * APART);
export const POINT = (s: number): Vec3 => plane(s, 0.6945 + SIN * APART, 0.109, s * APART);
/** By how much the cutting blade turns until it lies on the other, and how far it opens before the blow. */
export const SHUT = -0.4;
export const SPREAD = 1.45;

export const hinge = (rig: Rig, bone: string, angle: number): void => void rig.turns[rig.at(bone)]!.copy(new Quaternion().setFromAxisAngle(new Vector3(...AXIS), angle));

/** A row across a blade: its lower and its upper edge as painted, how thick the ridge is, where the ridge lies between them, and how thick both edges are. */
type Row = readonly [lx: number, ly: number, rx: number, ry: number, thick: number, ridge: number, left: number, right: number];
const HAUNCH: readonly Row[] = [
  [4.4, 93, 12.4, 93, 1.7, 0.45, 1, 1], [4.7, 87, 13.2, 87, 1.8, 0.4, 0.9, 1], [7.4, 82.3, 15.6, 82.6, 1.9, 0.36, 0.8, 1], [9.6, 75, 17.9, 77.6, 2, 0.4, 0.8, 1],
  [15.6, 71.2, 21, 75.8, 1.8, 0.5, 0.9, 1], [20, 67.4, 27, 75.2, 1.5, 0.5, 1, 1], [23, 62.4, 32.8, 69.8, 1.4, 0.5, 1, 1], [27.6, 61.4, 31.6, 64.4, 1.3, 0.5, 1, 1],
];
const JAW: readonly Row[] = [
  [23.4, 70.4, 25.2, 72, 1.7, 0.5, 1.3, 1.3], [21.6, 66.7, 29.4, 72.4, 2.1, 0.5, 1.4, 1.4], [22.6, 62.4, 33, 70.2, 2.2, 0.5, 1.4, 1.4], [27.5, 58.1, 36.8, 64.4, 2.2, 0.62, 1.1, 1], [29.4, 56.5, 37.8, 62.9, 1.5, 0.62, 0.7, 0.35],
  [37, 48, 43.5, 55.5, 1.7, 0.56, 0.6, 0.12], [46, 38.2, 52, 44, 1.6, 0.52, 0.55, 0.1], [54, 29.6, 58.5, 35.2, 1.4, 0.5, 0.5, 0.1], [60, 22, 63.2, 28.4, 1.2, 0.5, 0.4, 0.1], [65.4, 15.4, 67.2, 19.2, 0.8, 0.5, 0.3, 0.1], [69.3, 10.7, 69.6, 11.1, 0.12, 0.5, 0.06, 0.05],
];
const SHEAR: readonly Row[] = [
  [32.2, 93, 41, 90.4, 1.7, 0.4, 1, 1], [31.6, 86.8, 36.4, 86.8, 1.9, 0.5, 1.1, 1.1], [29.5, 82, 34.3, 82, 1.9, 0.5, 1, 1], [27.4, 78.4, 34.5, 76, 2, 0.5, 1.1, 1.1], [24.8, 75.2, 33.1, 72.6, 1.5, 0.5, 0.9, 0.9],
  [22.6, 70, 33.8, 68, 1.8, 0.5, 1.1, 1.1], [22.1, 64.4, 34.6, 61.4, 1.8, 0.5, 1, 1], [23.8, 58, 35.4, 57, 1.8, 0.6, 0.4, 0.9], [25.2, 53.4, 36, 53, 1.6, 0.58, 0.14, 0.6],
  [28, 43.6, 38.2, 41.6, 1.6, 0.52, 0.1, 0.55], [32, 30.2, 40.2, 30, 1.5, 0.5, 0.1, 0.5], [36, 18.2, 42.3, 18, 1.3, 0.5, 0.1, 0.45], [39.3, 9, 43.8, 9, 1, 0.5, 0.1, 0.35], [42.5, 1.8, 44.8, 1.5, 0.5, 0.55, 0.1, 0.2], [44.8, 0.05, 45, 0, 0.1, 0.5, 0.04, 0.04],
];

/** Rust eats in from the hollows, and what is ground stays bright. */
function iron(p: Vec3, across: number, long: number, seed: number): Rgb {
  const patch = blotch(p, 0.17, seed) + 0.45 * blotch(p, 0.06, seed + 3);
  const steel = tone(IRON, 0.46 + 0.16 * blotch(p, 0.09, seed + 8) + 0.12 * long);
  return blend(steel, tone(RUST, 0.55 + 0.35 * blotch(p, 0.05, seed + 5)), smooth(-0.3, 0.35, patch) * (0.92 - 0.5 * Math.abs(across - 0.5)));
}

/** One blade of `rows`, `out` metres in front of its plane, laid `each` rows to every one that is given. */
function blade(mesh: PaintMesh, s: number, rows: readonly Row[], out: number, each: (i: number) => number, ground: "left" | "right" | null, seed: number): void {
  const fine: number[][] = [];
  rows.forEach((row, i) => {
    const next = rows[i + 1];
    const n = next ? each(i) : 1;
    for (let k = 0; k < n; k++) fine.push(row.map((v, c) => (next ? lerp(v, next[c]!, k / n) : v)));
  });
  const rings = fine.map(([lx, ly, rx, ry, thick, ridge, left, right]) => {
    const at = (k: number, w: number): Vec3 => plane(s, lerp(lx!, rx!, k) / 100 + s * SIN * out, lerp(ly!, ry!, k) / 100, out + w / 100);
    const flat = ground && left! !== right! ? 0.04 : 0.22;
    const ring = [at(0, left!), at(ridge! - flat, thick!), at(ridge! + flat, thick! * 0.96), at(1, right!), at(1, -right!), at(0.5, -thick! * 0.75), at(0, -left!)];
    return s > 0 ? ring.reverse() : ring;
  });
  shell(mesh, rings, (p, r, n) => {
    const side = s > 0 ? 6 - n : n;
    const long = r / (rings.length - 1);
    const across = [0, 0.4, 0.62, 1, 1, 0.5, 0][side]!;
    const base = iron(p, across, long, seed);
    // The edge that cuts is ground bright and has nicks; the other one is worn along its corner.
    const cuts = ground !== null && fine[r]![ground === "left" ? 6 : 7]! < 0.4 && (ground === "left" ? side === 0 : side === 3);
    // Between that edge and the ridge lies the bevel, as light as the rest is dark.
    if (cuts || (ground !== null && fine[r]![6] !== fine[r]![7] && side === (ground === "left" ? 1 : 2))) return cuts ? tone(IRON, 0.86 + 0.14 * blotch(p, 0.05, seed)) : blend(base, tone(IRON, 0.8 + 0.2 * blotch(p, 0.07, seed)), 0.7);
    if (side === 0 || side === 3) return blend(base, IRON[4]!, 0.32);
    return side > 3 ? darker(base, 0.62) : darker(base, 0.85);
  });
}

/** A ring for the fingers: thicker where it grows out of its shank, and worn bright inside. */
function bow(mesh: PaintMesh, s: number, out: number): void {
  const N = 18;
  const rings = Array.from({ length: N + 1 }, (_, i) => {
    const a = (i / N) * TURN;
    const [sin, cos] = [Math.sin(a), Math.cos(a)];
    const heavy = 1 + 0.5 * Math.exp(-(((a - 3.6) / 0.5) ** 2));
    const ring = Array.from({ length: 7 }, (__, k): Vec3 => {
      const c = (k / 7) * TURN;
      const [u, w] = [Math.cos(c) * 0.0195 * heavy, Math.sin(c) * 0.021];
      return plane(s, 0.4145 + s * SIN * out + sin * (0.088 + u), 1.036 + cos * (0.119 + u), out + w);
    });
    return s > 0 ? ring : ring.reverse();
  });
  shell(mesh, rings, (p, _, k) => {
    const inner = Math.cos(((s > 0 ? k : 6 - k) / 7) * TURN) < -0.3;
    return inner ? blend(iron(p, 0, 0, 7 + s), IRON[4]!, 0.35) : iron(p, 0.3, 0, 7 + s);
  }, "none");
}

/** The screw both blades turn on: a washer, a domed head and its slot. */
function screw(mesh: PaintMesh, s: number, out: number, way: 1 | -1): void {
  const N = 12;
  const rings = [[0.043, -0.01], [0.043, 0.004], [0.033, 0.006], [0.031, 0.014], [0.018, 0.021]].map(([r, w]) => {
    const ring = Array.from({ length: N }, (_, i): Vec3 => plane(s, 0.278 + Math.sin((i / N) * TURN) * r!, 0.663 + Math.cos((i / N) * TURN) * r!, out + way * w!));
    return (s > 0) === (way > 0) ? ring.reverse() : ring;
  });
  shell(mesh, rings, (p, r) => (r < 2 ? darker(iron(p, 0.5, 0, 2), 0.6) : blend(tone(IRON, 0.3 + 0.07 * r), RUST[2]!, 0.35)), "last");
  const slot = (u: number, v: number): Vec3 => plane(s, 0.278 + u * 0.92 + v * 0.38, 0.663 - u * 0.38 + v * 0.92, out + way * 0.0226);
  const [a, b, c, d] = [slot(-0.027, -0.004), slot(0.027, -0.004), slot(0.027, 0.004), slot(-0.027, 0.004)];
  const dark = [IRON[0]!, IRON[0]!, IRON[0]!] as const;
  for (const [p, q, r] of [[a, b, c], [a, c, d]] as const) shard(mesh, (s > 0) === (way > 0) ? [p, q, r] : [r, q, p], dark);
}

export function shears(list: Part[]): void {
  for (const s of SIDES) {
    const near = s * APART;
    blade(piece(list, `haunch${s}`), s, HAUNCH, near * 0.9, () => 1, null, 4 + s);
    blade(piece(list, `jaw${s}`), s, JAW, near, (i) => (i >= 4 && i < 9 ? 2 : 1), "right", 11 + s);
    const shear = piece(list, `shear${s}`);
    blade(shear, s, SHEAR, -near, (i) => (i >= 8 && i < 12 ? 2 : 1), "left", 17 + s);
    screw(shear, s, Math.abs(near) + 0.021, 1);
    screw(shear, s, -Math.abs(near) - 0.021, -1);
    bow(piece(list, `bow${s}`), s, -near);
  }
}
