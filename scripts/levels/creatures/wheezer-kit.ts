import { blend, cross, FINE_STROKES, hex, norm, type PaintMesh, type Rgb, scale, Skin, type SkinId, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import { curve } from "./sculpt";
import { TURN } from "./terror-kit";

/** What the Mouth-Bellows is made of: skins over rings and rods along lines, whose colour is asked for at every corner, so that iron rusts and leather shines without an edge between two facets. */

/** Where a corner is, which way it faces, how far along its shape it lies and how far round, 0 to 1 both. */
export type Paint = (p: Vec3, n: Vec3, along: number, round: number) => Rgb;
export interface Way {
  skin?: SkinId;
  /** Closes its first and its last ring. */
  ends?: "both" | "first" | "last" | "none";
  /** Leaves out every facet whose middle lies there. */
  hole?: (p: Vec3) => boolean;
  /** Round: every corner faces its own way. Only for a part whose `lit` is "sculpt", which gets no last coat. */
  soft?: boolean;
  /** Metal: every facet is one plane, lighter or darker as it faces the light of the picture. 0 to 1. */
  planes?: number;
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

/** How light a plane is painted: the light of the pictures comes from above and a little from his right, and in front as it does behind. */
const LAMP = norm([-0.35, 0.8, 0.5]);
export const lightOn = (n: Vec3): number => 0.42 + 1.05 * smooth(-0.35, 0.95, n[0] * LAMP[0] + n[1] * LAMP[1] + Math.abs(n[2]) * LAMP[2]);

/** A skin over rings that all have the same number of points; from the lowest up, each as `ring` lays it. */
export function hull(mesh: PaintMesh, rows: readonly (readonly Vec3[])[], colour: Paint, { skin = Skin.plaster, ends = "none", hole, soft, planes = 0 }: Way = {}): void {
  const round = rows[0]!.length, last = rows.length - 1;
  const corners = rows.map((row, r) => row.map((p, i) => {
    const n = norm(cross(sub(row[(i + 1) % round]!, row[(i + round - 1) % round]!), sub(rows[Math.min(last, r + 1)]![i]!, rows[Math.max(0, r - 1)]![i]!)));
    return { p, n, look: { color: colour(p, n, r / last, i / round), skin, map: FINE_STROKES } };
  }));
  type Corner = (typeof corners)[number][number];
  const three = (a: Corner, b: Corner, c: Corner): void => {
    const n = cross(sub(b.p, a.p), sub(c.p, a.p));
    if (Math.hypot(...n) < 1e-9 || hole?.([(a.p[0] + b.p[0] + c.p[0]) / 3, (a.p[1] + b.p[1] + c.p[1]) / 3, (a.p[2] + b.p[2] + c.p[2]) / 3])) return;
    const way = norm(n), k = 1 - planes + planes * lightOn(way);
    for (const v of [a, b, c]) mesh.vertex(v.p, soft ? v.n : way, planes ? { ...v.look, color: scale(v.look.color, k) } : v.look);
  };
  for (let r = 0; r < last; r++) for (let i = 0; i < round; i++) {
    const j = (i + 1) % round;
    const [a, b, c, d] = [corners[r]![i]!, corners[r]![j]!, corners[r + 1]![j]!, corners[r + 1]![i]!];
    // Cut along the shorter way across, so that a slanting fold keeps its ridge.
    if (Math.hypot(...sub(a.p, c.p)) <= Math.hypot(...sub(b.p, d.p))) { three(a, b, c); three(a, c, d); } else { three(a, b, d); three(b, c, d); }
  }
  // A lid needs no point in its middle: a fan from its first corner is two facets less.
  if (ends === "both" || ends === "first") for (let i = 1; i < round - 1; i++) three(corners[0]![i + 1]!, corners[0]![i]!, corners[0]![0]!);
  if (ends === "both" || ends === "last") for (let i = 1; i < round - 1; i++) three(corners[last]![0]!, corners[last]![i]!, corners[last]![i + 1]!);
}

/** A rod along points of [x, y, z, half its breadth, half its thickness]: a pipe where both are the same. Its thickness lies towards `up`, if there is one. */
export function rod(mesh: PaintMesh, line: readonly (readonly number[])[], colour: Paint, sides = 6, { up, folds, ...way }: Way & { up?: (p: Vec3) => Vec3; folds?: (row: number, side: number) => number } = {}): void {
  let from: Vec3 | null = null;
  hull(mesh, line.map((at, i) => {
    const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
    const p: Vec3 = [at[0]!, at[1]!, at[2]!];
    const d = norm([b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!]);
    const side: Vec3 = up ? cross(up(p), d) : from ?? (Math.abs(d[0]) > 0.9 ? [0, 0, 1] : [1, 0, 0]);
    const v = norm(cross(d, side));
    const u = cross(v, d);
    from = u;
    const [wide, thick] = [at[3]!, at[4] ?? at[3]!];
    return Array.from({ length: sides }, (_, s): Vec3 => {
      // A flat band of four sides lies on its edges, a pipe on a side.
      const t = ((s + 0.5) / sides) * TURN;
      const k = sides === 4 ? Math.SQRT2 : 1;
      return add(add(p, u, Math.cos(t) * wide * k * (folds?.(i, s) ?? 1)), v, Math.sin(t) * thick * k * (folds?.(i, s) ?? 1));
    });
  }), colour, way);
}
/** The same through a curve laid over the points, as thick all along. */
export const pipe = (mesh: PaintMesh, points: readonly Vec3[], r: number, colour: Paint, { sides = 6, steps = 2, ...way }: Way & { sides?: number; steps?: number } = {}): void =>
  rod(mesh, curve(points, steps).map((p) => [...p, r]), colour, sides, way);

/** The head of a rivet: a low dome of five facets that stands out along `n`. */
export function rivet(mesh: PaintMesh, at: Vec3, n: Vec3, r: number, colour: Paint): void {
  const out = norm(n);
  const u = norm(cross(Math.abs(out[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], out)), v = cross(out, u);
  const foot = Array.from({ length: 5 }, (_, i): Vec3 => add(add(add(at, u, Math.cos((i / 5) * TURN) * r), v, Math.sin((i / 5) * TURN) * r), out, -r * 0.2));
  const tip = add(at, out, r * 0.62);
  foot.forEach((p, i) => {
    const q = foot[(i + 1) % 5]!;
    const flat = norm(cross(sub(q, p), sub(tip, p)));
    for (const [c, up] of [[p, 0], [q, 0], [tip, 1]] as const) mesh.vertex(c, flat, { color: colour(c, out, up, 0), skin: Skin.plaster, map: FINE_STROKES });
  });
}

// ---------- Colours, measured on the pictures ----------

/** Patches a hand wide that never look like a pattern, 0 to 1. */
export const spots = ([x, y, z]: Vec3, size = 1): number => {
  const [a, b, c] = [x / size, y / size, z / size];
  return 0.5 + (Math.sin(a * 23 + b * 11 + 1.3) + Math.sin(b * 29 - c * 19 + 0.4) + Math.sin(c * 26 + a * 17 + 2.9)) / 6;
};
/** Browner and darker than the pictures: the blue light of the game lifts dark things and cools them. */
const [ironDark, iron, ironLight, rust] = ["#0c0907", "#2a2119", "#8f8370", "#432414"].map(hex) as [Rgb, Rgb, Rgb, Rgb];
const [hideDark, hide, hideLight] = ["#0a0807", "#1e1813", "#6c6052"].map(hex) as [Rgb, Rgb, Rgb];
const [brassDark, brass, brassLight] = ["#22160a", "#574322", "#caad70"].map(hex) as [Rgb, Rgb, Rgb];
export const [boneDeep, boneShade, bone, boneLight] = ["#33230f", "#6f5a39", "#8e7b56", "#c6b48c"].map(hex) as [Rgb, Rgb, Rgb, Rgb];
export const black = hex("#0a0709");

const most = (k: number): number => Math.max(0, Math.min(1, k));
/** Iron plate, nearly black: `light` is for edges that hands have rubbed bright; rust in patches and wherever water runs down. */
export const plate = (light = 0): Paint => (p, n) => {
  const s = spots(p, 1.5), fine = spots(p, 0.55);
  const lit = blend(iron, ironLight, most(light + 0.16 * smooth(0.6, 0.95, s) + 0.1 * Math.max(0, n[1])));
  return blend(blend(lit, rust, (0.55 * smooth(0.42, 0.16, s) + 0.2 * smooth(0.72, 0.95, fine)) * (1 - 0.7 * most(light))), ironDark, 0.6 * Math.max(0, -n[1]) + 0.4 * smooth(0.34, 0.1, fine));
};
/** Black leather, grey where it is worn. */
export const leather = (light = 0): Paint => (p, n) => blend(blend(hide, hideDark, 0.8 * smooth(0.62, 0.25, spots(p, 1.1))), hideLight, most(light + 0.16 * Math.max(0, n[1]) ** 2 + 0.2 * smooth(0.72, 0.95, spots(p, 0.7))));
export const brassy = (light = 0): Paint => (p, n) => blend(blend(brass, brassDark, 0.7 * smooth(0.5, 0.12, spots(p, 1.2)) + 0.5 * Math.max(0, -n[1])), brassLight, most(light + 0.14 * smooth(0.6, 1, n[1])));
/** A brass pipe: dark, with one light line along it where it faces the lamp. */
export const piped = (k = 1): Paint => (p, n) => {
  const up = n[0] * -0.45 + n[1] * 0.5 + Math.abs(n[2]) * 0.74;
  return scale(blend(blend(brass, brassDark, 0.9 * smooth(0.35, -0.4, up) + 0.4 * smooth(0.5, 0.15, spots(p, 1.2))), brassLight, 0.6 * smooth(0.68, 0.88, up)), k);
};
export const bony = (light = 0): Paint => (p, n) => blend(blend(bone, boneShade, 0.55 * smooth(0.6, 0.15, spots(p, 0.7)) + 0.6 * Math.max(0, -n[1])), boneLight, most(light + 0.35 * Math.max(0, n[1])));
/** One colour that darkens, or grows lighter, by `k`. */
export const shaded = (of: Paint, k: (p: Vec3, along: number, round: number) => number): Paint => (p, n, a, r) => scale(of(p, n, a, r), k(p, a, r));
