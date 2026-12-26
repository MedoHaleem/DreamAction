import { blend, FINE_STROKES, hex, type Look, type PaintMesh, type Rgb, Skin, type SkinId, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import { curve } from "./sculpt";
import { TURN } from "./terror-kit";

/** How the Formalin-Totem is painted: skins with a colour at every corner, limbs, and the colours read off its pictures. */

export const C = {
  // Murk, from the bottom of a jar up to where the moon shines in.
  deep: hex("#23281a"), murk: hex("#4f5535"), clear: hex("#7d8356"), film: hex("#aab07e"), teal: hex("#36503d"),
  // The same murk where the flame shines through it.
  warm: hex("#625433"), hot: hex("#94692d"),
  glass: hex("#9fb0a4"), glassDark: hex("#4a5852"), shine: hex("#dbe4c6"), line: hex("#0e1214"),
  bone: hex("#78796a"), boneDark: hex("#1b1d17"),
  copper: hex("#3a2310"), copperLight: hex("#a87c44"), copperDark: hex("#120a03"), rust: hex("#8a431c"), patina: hex("#56614c"),
  flesh: hex("#2a2e1c"), fleshDark: hex("#0f120a"), fleshLight: hex("#82835a"),
  cork: hex("#7a5c3c"), corkDark: hex("#3f2b1d"), corkLight: hex("#a98a60"),
} as const;

export const lookOf = (color: Rgb, skin: SkinId = Skin.plaster): Look => ({ color, skin, map: FINE_STROKES });
/** Uneven as a hand paints, 0 to 1: soft patches as wide as `size` metres. */
export const blot = (x: number, y: number, z: number, size: number, seed = 0): number => {
  const [a, b, c] = [x / size + seed * 3.1, y / size + seed * 1.7, z / size - seed * 2.3];
  return 0.5 + (Math.sin(a * 1.9 + Math.sin(b * 1.3 + seed) * 1.4) + Math.sin(b * 2.3 + Math.sin(c * 1.1) * 1.6) + Math.sin(c * 2.1 + a * 0.8)) / 6;
};
/** 1 in the middle, 0 as far away as `wide` and beyond. */
export const near = (far: number, wide: number): number => 1 - smooth(0, wide, Math.abs(far));

/**
 * A skin over rounds of points, lowest first, with a colour at every corner. `inside` is seen only from within: of a jar painted so, the
 * half nearer the eye is left out by itself, and one looks through it at its far side from wherever one stands. That is how glass is done here.
 * `down` lets every corner face the floor, which keeps the moon's edge off what shines by itself.
 */
export function skinned(mesh: PaintMesh, rows: readonly (readonly Vec3[])[], colour: (row: number, side: number, p: Vec3) => Rgb, { inside = false, down = false, closed = true, skin }: { inside?: boolean; down?: boolean; closed?: boolean; skin?: SkinId } = {}): void {
  const n = rows[0]!.length;
  const looks = rows.map((row, r) => row.map((p, i) => lookOf(colour(r, i, p), skin)));
  const lay = (corners: readonly (readonly [number, number])[]): void => {
    const [a, b, c] = corners.map(([r, i]) => rows[r]![i]!) as [Vec3, Vec3, Vec3];
    const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]] as const;
    const way: Vec3 = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    const long = Math.hypot(...way);
    if (long < 1e-10) return;
    const face: Vec3 = down ? [0, -1, 0] : [way[0] / long, way[1] / long, way[2] / long];
    for (const [r, i] of corners) mesh.vertex(rows[r]![i]!, face, looks[r]![i]!);
  };
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n;
    const [a, b, c, d] = [[r, i], [r, j], [r + 1, j], [r + 1, i]] as const;
    if (inside) { lay([a, c, b]); lay([a, d, c]); } else { lay([a, b, c]); lay([a, c, d]); }
  }
}
/** Rounds of `sides` points about the upright axis: `profile` is [height, radius]. */
export const rounds = (profile: readonly (readonly [number, number])[], sides: number, turn = 0): Vec3[][] =>
  profile.map(([y, r]) => Array.from({ length: sides }, (_, i): Vec3 => { const a = turn + (i / sides) * TURN; return [Math.sin(a) * r, y, Math.cos(a) * r]; }));
/** Which way round a point lies. */
export const about = ([x, , z]: Vec3): number => Math.atan2(x, z);

/** A bent limb along [x, y, z, radius]: round, closed at its `ends`, `flat` across its z. `colour` gets how far along it is and which way the skin faces, and which of its sides that is. */
export function limb(mesh: PaintMesh, line: readonly (readonly number[])[], colour: (along: number, n: Vec3, p: Vec3, side: number) => Rgb, { sides = 7, steps = 2, flat = 1, skin, ends = "both", down }: { sides?: number; steps?: number; flat?: number; skin?: SkinId; ends?: "both" | "last" | "none"; down?: boolean } = {}): void {
  const points = steps > 1 ? curve(line, steps) : line;
  const last = points.length - 1;
  let across: Vec3 | null = null;
  const ways: Vec3[][] = [];
  const rows = points.map((p, k) => {
    const [a, b] = [points[Math.max(0, k - 1)]!, points[Math.min(last, k + 1)]!];
    const d = unit([b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!]);
    const from: Vec3 = across ?? (Math.abs(d[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1]);
    const v = unit([d[1] * from[2] - d[2] * from[1], d[2] * from[0] - d[0] * from[2], d[0] * from[1] - d[1] * from[0]]);
    const u: Vec3 = [v[1] * d[2] - v[2] * d[1], v[2] * d[0] - v[0] * d[2], v[0] * d[1] - v[1] * d[0]];
    across = u;
    ways.push([]);
    const r = Math.max(0.0006, p[3]!);
    return Array.from({ length: sides }, (_, s): Vec3 => {
      const [c, n] = [Math.cos((s / sides) * TURN), Math.sin((s / sides) * TURN)];
      const way: Vec3 = [u[0] * c + v[0] * n, u[1] * c + v[1] * n, u[2] * c + v[2] * n];
      ways[k]!.push(way);
      return [p[0]! + way[0] * r, p[1]! + way[1] * r, p[2]! + way[2] * r * flat];
    });
  });
  // Both ends are closed over a point a little further out.
  const tip = (k: number, by: number): Vec3[] => {
    const [p, q] = [points[k]!, points[k + by]!];
    const d = unit([p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!]);
    const at: Vec3 = [p[0]! + d[0] * p[3]! * 0.7, p[1]! + d[1] * p[3]! * 0.7, p[2]! + d[2] * p[3]! * 0.7];
    return Array.from({ length: sides }, () => at);
  };
  const first = ends === "both" ? 1 : 0;
  skinned(mesh, [...(first ? [tip(0, 1)] : []), ...rows, ...(ends === "none" ? [] : [tip(last, -1)])], (r, i, p) => {
    const k = Math.min(last, Math.max(0, r - first));
    return colour(k / last, ways[k]![i]!, p, i);
  }, { skin, down });
}
const unit = (a: readonly number[]): Vec3 => { const l = Math.hypot(...a) || 1; return [a[0]! / l, a[1]! / l, a[2]! / l]; };

/** Old copper: bright where hands and edges rub it, dark in its hollows, with rust that runs down and a breath of green. `lift` 0 in a hollow, 1 on an edge. */
export function copper([x, y, z]: Vec3, lift: number, seed = 0): Rgb {
  const wide = blot(x, y * 1.5, z, 0.11, seed);
  const fine = blot(x, y, z, 0.05, seed + 5);
  const base = lift > 0.5 ? blend(C.copper, C.copperLight, (lift - 0.5) * 1.5 * (0.35 + 0.65 * fine)) : blend(C.copperDark, C.copper, lift * 2);
  const rusted = blend(base, C.rust, 0.8 * smooth(0.5, 0.72, wide) * (0.4 + 0.6 * lift));
  return blend(blend(rusted, C.patina, 0.55 * smooth(0.66, 0.85, blot(x, y, z, 0.08, seed + 9))), C.copperDark, 0.85 * smooth(0.5, 0.25, wide * 0.6 + fine * 0.4));
}
