import { FINE_STROKES, hex, type PaintMesh, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, smooth } from "../../arena/creatures/rig";
import { curve } from "./sculpt";
import { mix, TURN } from "./terror-kit";

/** What Weeping Tallow is made of: skins of wax with colours that run, limbs with hollows melted into them, and drips. */

/** Read off the user's sheet, light to dark: warm tallow, brown in the hollows. */
export const WAX = ["#eeecc6", "#bfc09a", "#8f9068", "#5a563c", "#2c281a"].map(hex) as unknown as readonly [Rgb, Rgb, Rgb, Rgb, Rgb];
export const BONE = ["#bcba98", "#858263", "#4c4833", "#221e15"].map(hex) as unknown as readonly [Rgb, Rgb, Rgb, Rgb];
/** Between the shades of a row of colours: 0 its first, 1 its last. */
export function shade(row: readonly Rgb[], k: number): Rgb {
  const at = Math.min(0.9999, Math.max(0, k)) * (row.length - 1);
  return mix(row[Math.floor(at)]!, row[Math.floor(at) + 1]!, at % 1);
}
export const look = (color: Rgb, glow = 0) => ({ color, skin: Skin.plaster, map: FINE_STROKES, glow });
/** Wax by where it lies: light where it faces up, brown beneath, in streaks as it ran, darker by `deep` in hollows; here and there a wet light. */
export const waxen = ([x, y, z]: Vec3, n: Vec3, deep = 0): Rgb =>
  shade(WAX, 0.31 - 0.2 * n[1] + 0.06 * Math.sin(x * 47 + 3 * Math.sin(y * 13) + z * 31) - 0.3 * Math.max(0, 0.5 * n[1] + 0.35 * n[0] + 0.79 * n[2]) ** 6 * smooth(-0.2, 0.6, Math.sin(x * 23 + z * 17 + y * 9)) + deep);

const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const crossed = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec3): Vec3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export type Paint = (p: Vec3, n: Vec3, row: number, column: number) => Rgb;
/** Triangles with one soft normal and one colour at every point, however many of them meet there. */
export function soft(mesh: PaintMesh, points: readonly Vec3[], faces: readonly (readonly [number, number, number])[], colour: (p: Vec3, n: Vec3, i: number) => Rgb, glow = 0): void {
  const sums = points.map((): [number, number, number] => [0, 0, 0]);
  for (const face of faces) {
    const n = crossed(minus(points[face[1]]!, points[face[0]]!), minus(points[face[2]]!, points[face[0]]!));
    for (const i of face) for (let k = 0; k < 3; k++) sums[i]![k]! += n[k]!;
  }
  const normals = sums.map(unit);
  const looks = points.map((p, i) => look(colour(p, normals[i]!, i), glow));
  for (const [a, b, c] of faces) {
    if (Math.hypot(...crossed(minus(points[b]!, points[a]!), minus(points[c]!, points[a]!))) < 1e-9) continue;
    for (const i of [a, b, c]) mesh.vertex(points[i]!, normals[i]!, looks[i]!);
  }
}
/** A skin over rows that go round, counter-clockwise seen from the last. `tips` closes the first and last, `leave` leaves triangles out. */
export function wrap(mesh: PaintMesh, rows: readonly (readonly Vec3[])[], colour: Paint, { tips = "both", glow = 0, leave }: { tips?: "both" | "first" | "last" | "none"; glow?: number; leave?: (a: Vec3, b: Vec3, c: Vec3) => boolean } = {}): void {
  const n = rows[0]!.length;
  const points = rows.flat();
  const faces: [number, number, number][] = [];
  const add = (a: number, b: number, c: number): void => void (leave?.(points[a]!, points[b]!, points[c]!) || faces.push([a, b, c]));
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [r * n + i, r * n + ((i + 1) % n), (r + 1) * n + ((i + 1) % n), (r + 1) * n + i];
    if (Math.hypot(...minus(points[a]!, points[c]!)) <= Math.hypot(...minus(points[b]!, points[d]!))) add(a, b, c), add(a, c, d);
    else add(a, b, d), add(b, c, d);
  }
  const middle = (row: readonly Vec3[]): Vec3 => [0, 1, 2].map((k) => row.reduce((sum, p) => sum + p[k]!, 0) / n) as unknown as Vec3;
  if (tips === "both" || tips === "first") { points.push(middle(rows[0]!)); for (let i = 0; i < n; i++) add((i + 1) % n, i, points.length - 1); }
  if (tips === "both" || tips === "last") { points.push(middle(rows[rows.length - 1]!)); const from = (rows.length - 1) * n; for (let i = 0; i < n; i++) add(from + i, from + ((i + 1) % n), points.length - 1); }
  soft(mesh, points, faces, (p, m, i) => colour(p, m, Math.min(rows.length - 1, Math.floor(i / n)), i % n), glow);
}

/** A groove between two ropes of wax: which gap between ropes, from where to where along the limb, 0 to 1, and how deep, as a share of the limb. A short, deep one is a hole. */
export type Groove = readonly [gap: number, from: number, to: number, deep?: number];
export interface Limb {
  /** A point of its skin, or `lift` above it. */
  at(along: number, round: number, lift?: number): Vec3;
  draw(mesh: PaintMesh, options: { rings: number; sides?: number; from?: number; to?: number; tips?: "both" | "first" | "last" | "none"; dark?: number }): void;
}
/**
 * Wax about a line of [x, y, z, radius]. `front` is the way its 0 round looks. `ropes` of wax have run down it side by side and wander round it;
 * the skin has one row of points on the crest of each and one in every gap, so that few triangles draw them sharply. In a `groove` a gap is melted deep.
 */
export function limbOf(line: readonly (readonly [number, number, number, number])[], grooves: readonly Groove[] = [], { front = [0, 0, 1] as Vec3, ropes = 0, seed = 0 } = {}): Limb {
  const fine = curve(line, 12);
  const frame = (along: number): { c: Vec3; r: number; e: Vec3; f: Vec3 } => {
    const at = Math.min(0.99999, Math.max(0, along)) * (fine.length - 1);
    const [i, k] = [Math.floor(at), at % 1];
    const [p, q] = [fine[i]!, fine[i + 1]!];
    const d = unit(minus(fine[Math.min(fine.length - 1, i + 2)] as unknown as Vec3, fine[Math.max(0, i - 1)] as unknown as Vec3));
    const dot = d[0] * front[0] + d[1] * front[1] + d[2] * front[2];
    const e = unit([front[0] - d[0] * dot, front[1] - d[1] * dot, front[2] - d[2] * dot]);
    return { c: mix(p as unknown as Vec3, q as unknown as Vec3, k), r: lerp(p[3]!, q[3]!, k), e, f: crossed(d, e) };
  };
  const wanders = (along: number): number => (ropes ? 0.3 * Math.sin(along * 6 + seed) + 0.14 * Math.sin(along * 13 + seed * 2) : 0);
  /** How deep it is melted there, 0 outside of grooves. */
  const sunk = (along: number, own: number): number => grooves.reduce((most, [gap, from, to, deep = 0.2]) => {
    const a = ((gap + 0.5) / ropes) * TURN;
    const off = Math.atan2(Math.sin(own - a), Math.cos(own - a)) * ropes * 0.42;
    const edge = Math.min(0.08, (to - from) * 0.45);
    return Math.max(most, deep * Math.exp(-off * off) * smooth(from, from + edge, along) * smooth(to, to - edge, along));
  }, 0);
  /** `own` is the round counted from the first rope. */
  const skinAt = (along: number, own: number, lift: number): Vec3 => {
    const { c, r, e, f } = frame(along);
    const rope = ropes ? 0.095 * Math.cos(own * ropes) + 0.05 * Math.sin(own * 2 + along * 9 + seed) : 0;
    const out = r * (1 + rope - sunk(along, own)) + lift;
    const round = own + wanders(along);
    const [a, b] = [Math.cos(round) * out, Math.sin(round) * out];
    return [c[0] + e[0] * a + f[0] * b, c[1] + e[1] * a + f[1] * b, c[2] + e[2] * a + f[2] * b];
  };
  return {
    at: (along, round, lift = 0) => skinAt(along, round - wanders(along), lift),
    draw(mesh, { rings, sides = ropes * 2, from = 0, to = 1, tips = "both", dark = 0 }) {
      const u = (r: number): number => lerp(from, to, r / (rings - 1));
      const own = (i: number): number => (i / sides) * TURN;
      wrap(mesh, Array.from({ length: rings }, (_, r) => Array.from({ length: sides }, (_, i) => skinAt(u(r), own(i), 0))),
        (p, n, r, i) => waxen(p, n, dark + (ropes ? (i % 2 ? 0.2 + 1.1 * sunk(u(r), own(i)) : -0.08) : 0)), { tips });
    },
  };
}

/** Wax that runs: a round strand through `points`, `radii` thick at each. Its first ring should lie in what it runs from; it ends in a round tip. */
export function strand(mesh: PaintMesh, points: readonly Vec3[], radii: readonly number[], colour: Paint, sides = 5): void {
  const last = points.length - 1;
  const rows = points.map((at, i) => {
    const t = unit(minus(points[Math.min(last, i + 1)]!, points[Math.max(0, i - 1)]!));
    const e = unit(crossed(t, Math.abs(t[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]));
    const f = crossed(t, e);
    return Array.from({ length: sides }, (_, k): Vec3 => {
      const a = (k / sides) * TURN + 0.3;
      const [x, y] = [Math.cos(a) * radii[i]!, Math.sin(a) * radii[i]!];
      return [at[0] + e[0] * x + f[0] * y, at[1] + e[1] * x + f[1] * y, at[2] + e[2] * x + f[2] * y];
    });
  });
  wrap(mesh, rows, colour, { tips: "last" });
}
/** Wax that has run down and hangs: it grows out of the skin, thins, and ends in a drop that light comes through. `into` is the middle of what it runs down, so that it begins within. */
export function drip(mesh: PaintMesh, [x, y, z]: Vec3, long: number, r = 0.009, into?: Vec3): void {
  const d = into ? [into[0] - x, into[1] - y, into[2] - z] : [0, 0, 0];
  const k = 0.02 / (Math.hypot(...d) || 1);
  const large = long > 0.09;
  const down = (n: number): Vec3 => [x, y - n, z];
  const drop = r * 0.92;
  const rows: readonly (readonly [Vec3, number])[] = [
    [[x + d[0]! * k, y + 0.012 + d[1]! * k, z + d[2]! * k], r * 1.5], [down(r * 0.6), r * 1.12], [down(long * 0.55), r * 0.58], [down(long - drop * 1.25), drop], [down(long - drop * 0.25), drop * 0.6],
  ];
  strand(mesh, rows.map(([p]) => p), rows.map(([, w]) => w), (p, n) => shade(WAX, lerp(0.34, 0.12, smooth(0, 0.5, (y - p[1]) / long)) - 0.1 * n[1]), large ? 5 : 3);
}
