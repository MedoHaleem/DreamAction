import { blend, cross, FINE_STROKES, hex, norm, type PaintMesh, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp } from "../../arena/creatures/rig";
import { TURN } from "./terror-kit";

/** What the Clack-Dummy is painted with: turned wood, old varnish and black cloth, a colour at every corner so that it runs over the facets. */

type Tones = readonly [Rgb, Rgb, ...Rgb[]];
const tones = (...colors: string[]): Tones => colors.map((c) => hex(c)) as unknown as Tones;
/** From the groove to the edge that is worn bare. Read off the user's sheet and the flat views. */
export const WOOD = tones("#291b0f", "#6f4c28", "#a67a45", "#cb9d5d", "#ecca88");
export const HAIR = tones("#1f120d", "#40271b", "#643f2b", "#936a4c");
export const CLOTH = tones("#0a0b0d", "#151619", "#222528", "#363a3e", "#5a6367");
export const STEEL = tones("#33353a", "#84878d", "#d5d9de");
export const BRASS = tones("#38280f", "#7d5a2c", "#b98f55");
export const GUM = tones("#120706", "#4a1c18", "#7e362c");
export const [WHITE, IVORY, DARK, THROAT] = ["#f1eee6", "#e3d5b8", "#17100c", "#040203"].map((c) => hex(c)) as [Rgb, Rgb, Rgb, Rgb];

/** A colour out of a row of them, 0 the first and 1 the last. */
export function tone(row: Tones, k: number): Rgb {
  const at = Math.min(0.9999, Math.max(0, k)) * (row.length - 1);
  return blend(row[Math.floor(at)]!, row[Math.floor(at) + 1]!, at - Math.floor(at));
}
/** Uneven over a hand's breadth, -1 to 1. */
export const blotch = ([x, y, z]: Vec3, size = 1): number => (Math.sin((x * 23 + y * 11 + 0.4) / size) + Math.sin((y * 31 - z * 17 + 2.1) / size) + Math.sin((z * 27 + x * 13 - y * 7 + 4) / size)) / 3;
export const bell = (x: number, middle: number, wide: number): number => Math.exp(-(((x - middle) / wide) ** 2));
export const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

export function shard(mesh: PaintMesh, [a, b, c]: readonly [Vec3, Vec3, Vec3], colors: readonly [Rgb, Rgb, Rgb], glow = 0): void {
  const n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
  if (Math.hypot(...n) < 1e-10) return;
  const flat = norm(n);
  [a, b, c].forEach((p, i) => mesh.vertex(p, flat, { color: colors[i]!, skin: Skin.wood, map: FINE_STROKES, ...(glow && { glow }) }));
}

export type Tint = (p: Vec3, row: number, column: number) => Rgb;
/** Cloth or a skin that is seen from one side: its rows run from the top down, its columns to the left of whoever looks at it from outside, or `turned`. */
export function web(mesh: PaintMesh, rows: readonly (readonly Vec3[])[], tint: Tint, turned = false, keep: (row: number, column: number) => boolean = () => true): void {
  const tints = rows.map((row, r) => row.map((p, i) => tint(p, r, i)));
  const apart = (a: Vec3, b: Vec3): number => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i + 1 < rows[r]!.length; i++) {
    if (!keep(r, i)) continue;
    const at = ([[r, i], [r + 1, i], [r + 1, i + 1], [r, i + 1]] as const).map(([m, n]) => [rows[m]![n]!, tints[m]![n]!] as const);
    const [a, b, c, d] = (turned ? [at[0]!, at[3]!, at[2]!, at[1]!] : at) as [typeof at[0], typeof at[0], typeof at[0], typeof at[0]];
    // Cut along the shorter way across, so that a slanting fold keeps its ridge.
    for (const [p, q, s] of apart(a![0], c![0]) <= apart(b![0], d![0]) ? [[a, b, c], [a, c, d]] as const : [[a, b, d], [b, c, d]] as const) shard(mesh, [p![0], q![0], s![0]], [p![1], q![1], s![1]]);
  }
}
/** A closed body over rings, the lowest first, each counter-clockwise from above. `ends` closes them. */
export function body(mesh: PaintMesh, rings: readonly (readonly Vec3[])[], tint: Tint, ends: "both" | "first" | "last" | "none" = "both"): void {
  web(mesh, rings.map((ring) => [...ring, ring[0]!]), (p, r, i) => tint(p, r, i % rings[r]!.length), true);
  for (const [r, wanted] of [[0, ends === "both" || ends === "first"], [rings.length - 1, ends === "both" || ends === "last"]] as const) {
    if (!wanted) continue;
    const ring = rings[r]!;
    const middle = [0, 1, 2].map((k) => ring.reduce((sum, p) => sum + p[k]!, 0) / ring.length) as unknown as Vec3;
    ring.forEach((p, i) => {
      const j = (i + 1) % ring.length;
      const q = ring[j]!;
      const [c, d, m] = [tint(p, r, i), tint(q, r, j), tint(middle, r, 0)];
      if (r === 0) shard(mesh, [q, p, middle], [d, c, m]);
      else shard(mesh, [p, q, middle], [c, d, m]);
    });
  }
}

/** Two directions across a line, so that `u`, `v` and the line are right-handed. `u` lies as near to `like` as it can. */
export function across(d: Vec3, like: Vec3): [Vec3, Vec3] {
  const k = d[0] * like[0] + d[1] * like[1] + d[2] * like[2];
  const u = norm([like[0] - d[0] * k, like[1] - d[1] * k, like[2] - d[2] * k]);
  return [u, cross(d, u)];
}
/** Rings about a line of points, [thickness along u, along v] at each. */
export function rings(line: readonly Vec3[], thick: readonly (readonly [number, number])[], sides: number, like: Vec3 = [0, 0, 1], shape: (n: number, i: number) => number = () => 1): Vec3[][] {
  return line.map((p, i) => {
    const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
    const [u, v] = across(norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), like);
    const [w, h] = thick[i]!;
    return Array.from({ length: sides }, (_, n): Vec3 => {
      const angle = (n / sides) * TURN;
      const k = shape(n, i);
      return add(add(p, u, Math.cos(angle) * w * k), v, Math.sin(angle) * h * k);
    });
  });
}

/** Wood with a grain that runs along it: `round` 0 to 1 about it from its front, which is polished; its back has kept the old varnish. */
export const grain = (p: Vec3, round: number, worn = 0): Rgb => tone(WOOD, 0.58 + worn + 0.15 * Math.cos(round * TURN) + 0.07 * Math.sin(round * 31 + p[1] * 3) + 0.04 * Math.sin(round * 13 + 1.7) + 0.07 * blotch(p));
/** A piece turned on the lathe between two joints, `r` thick below the first, in its middle and above the second. Its ends are dark, their edges worn; they stand open, but `into` metres deep over the balls. */
export function turned(mesh: PaintMesh, a: Vec3, b: Vec3, [r0, r1, r2]: Vec3, [i0, i1]: readonly [number, number], sides = 10): void {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const rows = [[i0 / long, r0 * 0.78], [(i0 + 0.011) / long, r0], [0.36, r1], [0.66, (r1 + r2) / 2], [1 - (i1 + 0.011) / long, r2], [1 - i1 / long, r2 * 0.78]] as const;
  const line = rows.map(([k]): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]);
  const last = rows.length - 1;
  body(mesh, rings(line, rows.map(([, r]) => [r, r]), sides), (p, r, i) => (r === 0 || r === last ? tone(WOOD, 0.12) : grain(p, i / sides, r === 1 || r === last - 1 ? 0.16 : 0)), "none");
}
/** The ball of a joint, darker than the limbs and polished where it turns. */
export function ball(mesh: PaintMesh, at: Vec3, r: number, sides = 8, axis: Vec3 = [0, 1, 0]): void {
  const angles = sides > 7 ? [-1.2, -0.45, 0.45, 1.2] : [-1.1, 0, 1.1];
  body(mesh, rings(angles.map((k) => add(at, axis, Math.sin(k) * r)), angles.map((k) => [Math.cos(k) * r, Math.cos(k) * r]), sides), (p, row, i) => tone(WOOD, 0.36 + 0.07 * Math.sin(i * 2.4 + row) + 0.05 * blotch(p)));
}

/** A line drawn on a surface: a crease, a crack, a hair, a stroke of the grain. Every point says which way the surface faces there. It runs out at both ends. */
export function stroke(mesh: PaintMesh, points: readonly (readonly [Vec3, Vec3])[], wide: number | ((k: number) => number), color: Rgb | ((k: number) => Rgb)): void {
  const last = points.length - 1;
  const sides = points.map(([p, up], i) => {
    const [a, b] = [points[Math.max(0, i - 1)]![0], points[Math.min(last, i + 1)]![0]];
    const s = norm(cross(up, norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]])));
    const k = i / last;
    const w = typeof wide === "number" ? wide * (i === 0 || i === last ? 0.12 : 1) : wide(k);
    return [add(p, s, w), add(p, s, -w), typeof color === "function" ? color(k) : color] as const;
  });
  for (let i = 0; i < last; i++) {
    const [[a, b, c], [d, e, f]] = [sides[i]!, sides[i + 1]!];
    shard(mesh, [a, b, e], [c, c, f]);
    shard(mesh, [a, e, d], [c, f, f]);
  }
}
