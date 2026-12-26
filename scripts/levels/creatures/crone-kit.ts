import { blend, cross, FINE_STROKES, hex, norm, type PaintMesh, type Rgb, scale, Skin, type SkinId, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import { TURN } from "./terror-kit";

/** What the Needle-Crone is made of: skins over rings, rods along lines and cords of yarn that lie on them. Colours are asked for at every corner. Everything is modelled in centimetres, as read off her pictures. */

export const cm = (x: number, y: number, z: number): Vec3 => [x / 100, y / 100, z / 100];
/** Where a corner is, which way it faces, how far along its shape it lies and how far round, 0 to 1 both. */
export type Paint = (p: Vec3, n: Vec3, along: number, round: number) => Rgb;

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export interface Corner { p: Vec3; color: Rgb }
export function tri(mesh: PaintMesh, a: Corner, b: Corner, c: Corner, skin: SkinId = Skin.plaster): void {
  const n = cross(sub(b.p, a.p), sub(c.p, a.p));
  if (Math.hypot(...n) < 1e-9) return;
  const flat = norm(n);
  for (const { p, color } of [a, b, c]) mesh.vertex(p, flat, { color, skin, map: FINE_STROKES });
}

export interface Way { skin?: SkinId; ends?: "both" | "first" | "last" | "none"; /** Leaves out every facet whose middle lies there. */ hole?: (p: Vec3) => boolean }
/** A skin over rings with the same number of points, each counter-clockwise as seen from the last ring looking back at the first. */
export function hull(mesh: PaintMesh, rows: readonly (readonly Vec3[])[], colour: Paint, { skin, ends = "none", hole }: Way = {}): void {
  const round = rows[0]!.length, last = rows.length - 1;
  const corners = rows.map((row, r) => row.map((p, i): Corner => {
    const n = norm(cross(sub(row[(i + 1) % round]!, row[(i + round - 1) % round]!), sub(rows[Math.min(last, r + 1)]![i]!, rows[Math.max(0, r - 1)]![i]!)));
    return { p, color: colour(p, n, r / last, i / round) };
  }));
  const three = (a: Corner, b: Corner, c: Corner): void => {
    if (!hole?.([(a.p[0] + b.p[0] + c.p[0]) / 3, (a.p[1] + b.p[1] + c.p[1]) / 3, (a.p[2] + b.p[2] + c.p[2]) / 3])) tri(mesh, a, b, c, skin);
  };
  for (let r = 0; r < last; r++) for (let i = 0; i < round; i++) {
    const j = (i + 1) % round;
    const [a, b, c, d] = [corners[r]![i]!, corners[r]![j]!, corners[r + 1]![j]!, corners[r + 1]![i]!];
    // Cut along the shorter way across, so that a slanting fold keeps its ridge.
    if (Math.hypot(...sub(a.p, c.p)) <= Math.hypot(...sub(b.p, d.p))) { three(a, b, c); three(a, c, d); } else { three(a, b, d); three(b, c, d); }
  }
  if (ends === "both" || ends === "first") for (let i = 1; i < round - 1; i++) three(corners[0]![i + 1]!, corners[0]![i]!, corners[0]![0]!);
  if (ends === "both" || ends === "last") for (let i = 1; i < round - 1; i++) three(corners[last]![0]!, corners[last]![i]!, corners[last]![i + 1]!);
}

/** A rod along points of [x, y, z, half its breadth, half its thickness] in cm; its thickness lies towards `up`, if there is one. */
export function rod(mesh: PaintMesh, line: readonly (readonly number[])[], colour: Paint, sides = 6, { up, turn = 0.5, ...way }: Way & { up?: Vec3 | ((p: Vec3) => Vec3); turn?: number } = {}): void {
  let from: Vec3 | null = null;
  hull(mesh, line.map((at, i) => {
    const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
    const p = cm(at[0]!, at[1]!, at[2]!);
    const d = norm([b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!]);
    const side: Vec3 = up ? cross(typeof up === "function" ? up(p) : up, d) : from ?? (Math.abs(d[0]) > 0.9 ? [0, 0, 1] : [1, 0, 0]);
    const v = norm(cross(d, side));
    const u = cross(v, d);
    from = u;
    const [wide, thick] = [at[3]! / 100, (at[4] ?? at[3]!) / 100];
    return Array.from({ length: sides }, (_, s): Vec3 => {
      const t = ((s + turn) / sides) * TURN, k = sides === 4 ? Math.SQRT2 : 1;
      return add(add(p, u, Math.cos(t) * wide * k), v, Math.sin(t) * thick * k);
    });
  }), colour, way);
}

/**
 * A cord of yarn that lies on something: two flanks that go down into what it lies on, dark, and a back that catches the light.
 * `out` is the way off the surface. Its ends sink in. Four facets for each step.
 */
export function cord(mesh: PaintMesh, points: readonly Vec3[], out: (p: Vec3, i: number) => Vec3, wide: number, high: number, light = 0): void {
  const last = points.length - 1;
  const rows = points.map((p, i) => {
    const d = norm(sub(points[Math.min(last, i + 1)]!, points[Math.max(0, i - 1)]!));
    const n = norm(out(p, i));
    const side = norm(cross(d, n));
    const k = i === 0 || i === last ? 0.45 : 1;
    const twist = 1 + 0.16 * Math.sin(i * 2.3 + light * 40);
    // Its back lies to one side, so that one flank is broad and light and the other a dark edge, as where one winding lies over the next.
    const back = add(add(p, n, (high * (i === 0 || i === last ? 0.1 : twist)) / 100), side, (-0.2 * wide * k) / 100);
    const color = yarn(back, n, light + 0.22 + 0.1 * Math.sin(i * 1.9 + wide * 7));
    return { back: { p: back, color }, flanks: [1, -1].map((s) => { const q = add(add(p, side, (s * wide * k) / 100), n, (-0.05 * high) / 100); return { p: q, color: scale(yarn(q, n, light - (s > 0 ? 0.3 : 0.6)), s > 0 ? 0.38 : 0.1) }; }) as [Corner, Corner] };
  });
  for (let i = 0; i < last; i++) {
    const [a, b] = [rows[i]!, rows[i + 1]!];
    tri(mesh, a.flanks[0], b.back, a.back); tri(mesh, a.flanks[0], b.flanks[0], b.back);
    tri(mesh, a.back, b.flanks[1], a.flanks[1]); tri(mesh, a.back, b.back, b.flanks[1]);
  }
}

// ---------- Colours, measured on the pictures ----------

/** Patches a hand wide that never look like a pattern, 0 to 1. */
export const spots = ([x, y, z]: Vec3, size = 1): number => {
  const [a, b, c] = [x / size, y / size, z / size];
  return 0.5 + (Math.sin(a * 23 + b * 11 + 1.3) + Math.sin(b * 29 - c * 19 + 0.4) + Math.sin(c * 26 + a * 17 + 2.9)) / 6;
};
const [deep, dark, middle, bright, pale] = ["#17120d", "#362e23", "#695e47", "#968967", "#c4b68e"].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb];
const warm = hex("#b8622a");
export const black = hex("#0b0809");
/** The middle of the ball of yarn in her chest. It throws a little of its warmth on whatever is near and looks at it. */
export const HEART: Vec3 = [0, 1.39, 0.065];
/** Old yarn, stiff with dust: `light` from -1, deep between the cords, to 1, where it is rubbed pale. */
export const yarn = (p: Vec3, n: Vec3, light = 0): Rgb => {
  const k = 0.5 + 0.5 * light + 0.16 * n[1] + 0.3 * (spots(p, 1.4) - 0.5) + 0.12 * (spots(p, 0.45) - 0.5);
  const c = k < 0.25 ? blend(deep, dark, Math.max(0, k * 4)) : k < 0.5 ? blend(dark, middle, k * 4 - 1) : k < 0.75 ? blend(middle, bright, k * 4 - 2) : blend(bright, pale, Math.min(1, k * 4 - 3));
  const to = sub(HEART, p), far = Math.hypot(...to) || 1;
  return blend(c, scale(warm, 0.35 + k), 0.78 * smooth(0.38, 0.08, far) * smooth(-0.3, 0.6, dot(to, n) / far));
};
export const yarned = (light = 0): Paint => (p, n) => yarn(p, n, light);
const [woodDeep, wood, woodLight, woodWorn] = ["#090706", "#16120f", "#2b251f", "#574c3f"].map(hex) as [Rgb, Rgb, Rgb, Rgb];
/** Ebonised wood: near black, streaked along its grain, grey where hands and years have rubbed it. */
export const ebony = (worn = 0): Paint => (p, n, _, round) => {
  const grain = 0.5 + 0.5 * Math.sin(p[0] * 61 + p[2] * 47 + round * 9 + Math.sin(p[1] * 13) * 1.4);
  const c = blend(blend(wood, woodDeep, 0.7 * smooth(0.55, 0.1, spots(p, 1.6)) + 0.35 * Math.max(0, -n[1])), woodLight, 0.55 * grain * smooth(0.35, 0.8, spots(p, 0.9)) + 0.3 * Math.max(0, n[1]));
  return blend(c, woodWorn, Math.max(0, Math.min(0.85, worn * (0.35 + 0.65 * spots(p, 0.5)))));
};
const [steelDark, steelGrey, steelLight] = ["#3b3f45", "#83888e", "#d5dae0"].map(hex) as [Rgb, Rgb, Rgb];
/** A needle: one flank of it always shines. */
export const steel: Paint = (_, n, along, round) => blend(blend(steelDark, steelGrey, 0.35 + 0.65 * Math.abs(Math.sin(round * Math.PI))), steelLight, 0.75 * smooth(0.55, 0.95, Math.sin(round * TURN + 0.7)) + 0.2 * along + 0.1 * n[1]);
