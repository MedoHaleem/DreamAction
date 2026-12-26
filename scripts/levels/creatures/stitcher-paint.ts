import { blend, FINE_STROKES, hex, type Look, norm, type PaintMesh, type Rgb, scale, Skin, type SkinId, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { TURN } from "./terror-kit";

/** What the Shadow-Stitcher is painted and put together with: skins with a colour of their own at every corner, and round threads. */

const tones = (...list: string[]): Rgb[] => list.map(hex);
/** Read off the painted views, darkest first; linen and iron a little warmer and deeper than there, since the night turns both blue. */
export const LINEN = tones("#3b3021", "#65553b", "#8d795b", "#b19b7a", "#d0bd9b", "#e3d6b9");
export const IRON = tones("#150f0d", "#2a201b", "#46382f", "#67574b", "#938577", "#e0d5c4");
export const RUST = tones("#38200f", "#653a1e", "#8a5230");
export const THREAD = tones("#130e0f", "#271e1b", "#43382f");
export const STEEL = tones("#5d636b", "#a4abb2", "#e4e8ea");
export const AMBER = tones("#6b2f05", "#cf7a14", "#ffb02e");
export const TAPE = tones("#8f8c74", "#c9c6ac", "#2c2626", "#8c3b46");

export type Tint = (p: Vec3, ring: number, side: number) => Rgb;

/** Between the values of a scale, `k` from 0 to 1. */
export function tone(list: readonly Rgb[], k: number): Rgb {
  const at = Math.min(1, Math.max(0, k)) * (list.length - 1);
  const i = Math.min(list.length - 2, Math.floor(at));
  return blend(list[i]!, list[i + 1]!, at - i);
}
export const darker = (c: Rgb, k: number): Rgb => scale(c, k);

/** Uneven patches, -1 to 1, `size` metres wide. */
export function blotch([x, y, z]: Vec3, size: number, seed = 0): number {
  const f = 3.1 / size;
  return (Math.sin(x * f + y * f * 0.53 + seed) + Math.sin(y * f * 1.21 - z * f * 0.83 + seed * 2.3) + Math.sin(z * f * 1.13 + x * f * 0.71 - y * f * 0.37 + seed * 4.1)) / 3;
}

const look = (color: Rgb, skin: SkinId): Look => ({ color, skin, map: FINE_STROKES });
/** A triangle with three colours, counter-clockwise from outside. */
export function shard(mesh: PaintMesh, [a, b, c]: readonly [Vec3, Vec3, Vec3], [p, q, r]: readonly [Rgb, Rgb, Rgb], skin: SkinId = Skin.plaster): void {
  const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]] as [Vec3, Vec3];
  const n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (Math.hypot(...n) < 1e-10) return;
  const flat = norm(n);
  mesh.vertex(a, flat, look(p, skin));
  mesh.vertex(b, flat, look(q, skin));
  mesh.vertex(c, flat, look(r, skin));
}

/** A skin over rings of points, as `loft`, but its colour is asked for at every corner, and so runs over the facets. */
export function shell(mesh: PaintMesh, rings: readonly (readonly Vec3[])[], tint: Tint, ends: "both" | "first" | "last" | "none" = "both", skin: SkinId = Skin.plaster): void {
  const tints = rings.map((ring, r) => ring.map((p, i) => tint(p, r, i)));
  for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < rings[r]!.length; i++) {
    const j = (i + 1) % rings[r]!.length;
    const [a, b, c, d] = [rings[r]![i]!, rings[r]![j]!, rings[r + 1]![j]!, rings[r + 1]![i]!];
    const [p, q, s, t] = [tints[r]![i]!, tints[r]![j]!, tints[r + 1]![j]!, tints[r + 1]![i]!];
    shard(mesh, [a, b, c], [p, q, s], skin);
    shard(mesh, [a, c, d], [p, s, t], skin);
  }
  for (const [r, wanted, turned] of [[0, ends === "both" || ends === "first", true], [rings.length - 1, ends === "both" || ends === "last", false]] as const) {
    if (!wanted) continue;
    const ring = rings[r]!;
    const middle = [0, 1, 2].map((k) => ring.reduce((sum, p) => sum + p[k]!, 0) / ring.length) as unknown as Vec3;
    const inner = tint(middle, r, 0);
    ring.forEach((p, i) => {
      const j = (i + 1) % ring.length;
      if (turned) shard(mesh, [ring[j]!, p, middle], [tints[r]![j]!, tints[r]![i]!, inner], skin);
      else shard(mesh, [p, ring[j]!, middle], [tints[r]![i]!, tints[r]![j]!, inner], skin);
    });
  }
}

/** A thread or a wire along a line, round enough with three sides since its normals are soft. `r` may change along it. */
export function cord(mesh: PaintMesh, line: readonly Vec3[], r: number | ((k: number) => number), tint: (k: number, side: number) => Rgb, sides = 3): void {
  let across: Vec3 | null = null;
  const rings = line.map((p, i) => {
    const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
    const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const from: Vec3 = across ?? (Math.abs(d[0]) > 0.8 ? [0, 0, 1] : [1, 0, 0]);
    const k = d[0] * from[0] + d[1] * from[1] + d[2] * from[2];
    const u = norm([from[0] - d[0] * k, from[1] - d[1] * k, from[2] - d[2] * k]);
    const v: Vec3 = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    across = u;
    const wide = typeof r === "number" ? r : r(i / (line.length - 1));
    return Array.from({ length: sides }, (_, n): Vec3 => {
      const [c, s] = [Math.cos((n / sides) * TURN) * wide, Math.sin((n / sides) * TURN) * wide];
      return [p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s, p[2] + u[2] * c + v[2] * s];
    });
  });
  shell(mesh, rings, (_, ring, side) => tint(ring / (line.length - 1), side), "none");
}
/** Twisted from two strands: light and dark run round it. */
export const twist = (k: number, side: number): Rgb => tone(THREAD, 0.3 + 0.3 * Math.sin(k * 40 + side * 2.1));

/** A small round head, as pins have. */
export function bead(mesh: PaintMesh, [x, y, z]: Vec3, r: number, tint: Tint, sides = 6): void {
  shell(mesh, [[-0.98, 0.2], [-0.45, 0.9], [0.45, 0.9], [0.98, 0.2]].map(([up, out]) => Array.from({ length: sides }, (_, i): Vec3 => [x + Math.sin((i / sides) * TURN) * r * out!, y + up! * r, z + Math.cos((i / sides) * TURN) * r * out!])), tint);
}

/** One stitch: a short flat thread from one point of the cloth to another, `up` being the way the cloth faces there. A crease is the same, but runs out at both ends. */
export function stitch(mesh: PaintMesh, a: Vec3, b: Vec3, up: Vec3, wide = 0.004, color: Rgb = LINEN[0]!, runsOut = false): void {
  const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const s: Vec3 = [(d[1] * up[2] - d[2] * up[1]) * wide, (d[2] * up[0] - d[0] * up[2]) * wide, (d[0] * up[1] - d[1] * up[0]) * wide];
  const beside = (p: Vec3, k: number): Vec3 => [p[0] + s[0] * k, p[1] + s[1] * k, p[2] + s[2] * k];
  const m: Vec3 = [(a[0] + b[0]) / 2 + up[0] * 0.003, (a[1] + b[1]) / 2 + up[1] * 0.003, (a[2] + b[2]) / 2 + up[2] * 0.003];
  const colors = [color, color, color] as const;
  shard(mesh, runsOut ? [a, beside(m, 1), beside(m, -1)] : [beside(a, -1), beside(a, 1), beside(b, 1)], colors);
  shard(mesh, runsOut ? [b, beside(m, -1), beside(m, 1)] : [beside(a, -1), beside(b, 1), beside(b, -1)], colors);
}
