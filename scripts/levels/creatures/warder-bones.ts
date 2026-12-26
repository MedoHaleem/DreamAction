import type { Look, PaintMesh, Rgb, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { blend, cross, FINE_STROKES, hex, norm, scale, Skin, type SkinId, STRIDE } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, lerp } from "../../arena/creatures/rig";
import { type Leg, mix, paint, SIDES, TURN } from "./terror-kit";

/** The bones of the Night-Nurse, her colours, and what her shapes are laid with. Numbers: `docs/campaign/reference/views/nightmare-warder/parts.json`. */

// ---------- Colours, read off the views ----------

export const china = paint("#e8e6df");
export const glass = paint("#a9c1c4");
/** Each from what lies in the deepest fold to what the light falls on. */
export const CLOTH = ["#1b1815", "#312c28", "#474039", "#62594e", "#87796a"].map(hex);
export const LINEN = ["#3f3e37", "#656257", "#9d9b90", "#c6c4b1", "#dfddcb"].map(hex);
export const BONE = ["#3b2b25", "#705c51", "#a08c78", "#cbbaa0", "#ecdcbf"].map(hex);
export const SINEW = ["#3a2925", "#6b5348", "#937d6b", "#b39e8b", "#d2bfa8"].map(hex);
/** So dark that no light which grazes it shows: the inside of all she wears. */
export const LINING = hex("#141110");
/** A colour out of one of those rows: 0 its darkest, 1 its lightest. */
export const shadeOf = (row: readonly Rgb[], k: number): Rgb => {
  const at = Math.min(0.9999, Math.max(0, k)) * (row.length - 1);
  return blend(row[Math.floor(at)]!, row[Math.floor(at) + 1]!, at % 1);
};
export const tone = (look: Look, k: number): Look => ({ ...look, color: scale(look.color, k) });

// ---------- Bones ----------

export const HEAD: Vec3 = [0.455, 2.3, 0.45];
/** Where the vial hangs from its cord, and where her sleeves and her dress begin to swing. */
export const CORD: Vec3 = [0, 2.1, 0.15];
export const bones: Bone[] = [
  { name: "hips", at: [0, 1.36, 0.02] }, { name: "chest", parent: "hips", at: [0, 1.6, 0.01] }, { name: "neck", parent: "chest", at: [0, 2.1, -0.02] },
  { name: "nape", parent: "neck", at: [0.075, 2.345, 0.13] }, { name: "head", parent: "nape", at: HEAD },
  { name: "veil", parent: "nape", at: [0.5, 2.34, 0.42] }, { name: "veiltip", parent: "veil", at: [0.53, 2.02, 0.42] },
  { name: "vial", parent: "chest", at: CORD }, { name: "gown", parent: "hips", at: [0, 1.56, 0.02] },
];
export const legs: Leg[] = [];
export interface Limb { arm: Vec3; elbow: Vec3; wrist: Vec3; hip: Vec3; knee: Vec3; ankle: Vec3 }
export const limbOf = (s: number): Limb => ({
  arm: [s * 0.265, 2.06, -0.055], elbow: [s * 0.37, 1.58, -0.075], wrist: [s * 0.468, 1.1, -0.01],
  hip: [s * 0.15, 1.3, -0.01], knee: [s * 0.188, 0.765, -0.06], ankle: [s * 0.2, 0.1, -0.05],
});
for (const s of SIDES) {
  const { arm, elbow, wrist, hip, knee, ankle } = limbOf(s);
  bones.push({ name: `thigh${s}`, parent: "hips", at: hip }, { name: `shin${s}`, parent: `thigh${s}`, at: knee });
  bones.push({ name: `arm${s}`, parent: "chest", at: arm }, { name: `fore${s}`, parent: `arm${s}`, at: elbow }, { name: `hand${s}`, parent: `fore${s}`, at: wrist });
  bones.push({ name: `cuff${s}`, parent: `arm${s}`, at: [s * 0.3, 1.92, -0.065] }, { name: `gown${s}`, parent: "gown", at: [s * 0.14, 1.34, 0.08] }, { name: `tail${s}`, parent: "gown", at: [s * 0.14, 1.4, -0.05] });
  // Her knees bend the wrong way. They point where they are modelled to, or `reach` would turn her feet round to the back.
  const straight = mix(hip, ankle, (hip[1] - knee[1]) / (hip[1] - ankle[1]));
  legs.push({ upper: `thigh${s}`, lower: `shin${s}`, foot: ankle, pole: mix(straight, knee, 60), phase: s > 0 ? 0.5 : 0 });
}

// ---------- Tools ----------

/** The same scatter of numbers from 0 to 1 every time. */
export const chance = (n: number): number => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
export const hill = (x: number, at: number, wide: number): number => Math.exp(-(((x - at) / wide) ** 2));
const BEHIND = 0.003;
export const moved = (p: Vec3, way: Vec3, by: number): Vec3 => [p[0] + way[0] * by, p[1] + way[1] * by, p[2] + way[2] * by];
const from = (a: Vec3, b: Vec3): Vec3 => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];

export type Tint = (row: number, column: number) => Rgb;
interface Hide { skin?: SkinId; planes?: number; holds?: (row: number, column: number) => boolean; inner?: Tint; seen?: (row: number, column: number) => boolean }
/**
 * A skin over rows of points, from its top down and along rising angles, with a colour of its own at every corner. Its back is drawn
 * where `seen` says that one can look inside. It lies 3 mm behind: corners at one place share their outline, and it would come through.
 * `planes` is how much each patch keeps to one colour of its own, 0 to 1, as broad brush strokes do.
 */
export function hide(mesh: PaintMesh, rows: readonly (readonly Vec3[])[], tint: Tint, { skin = Skin.plaster, planes = 0, holds, inner, seen = () => true }: Hide = {}): void {
  const last = rows.length - 1;
  const backs = !inner ? rows : rows.map((row, r) => row.map((p, i) => {
    const out = cross(from(rows[Math.max(0, r - 1)]![i]!, rows[Math.min(last, r + 1)]![i]!), from(row[Math.max(0, i - 1)]!, row[Math.min(row.length - 1, i + 1)]!));
    return Math.hypot(...out) < 1e-9 ? p : moved(p, norm(out), -BEHIND);
  }));
  const tri = (corners: readonly (readonly [number, number])[], on: readonly (readonly Vec3[])[], paints: Tint, own?: Rgb): void => {
    const [a, b, c] = corners.map(([r, i]) => on[r]![i]!) as [Vec3, Vec3, Vec3];
    const n = cross(from(a, b), from(a, c));
    if (Math.hypot(...n) < 1e-9) return;
    const flat = norm(n);
    for (const [r, i] of corners) mesh.vertex(on[r]![i]!, flat, { color: own ? blend(paints(r, i), own, planes) : paints(r, i), skin, map: FINE_STROKES });
  };
  for (let r = 0; r < last; r++) for (let i = 0; i + 1 < rows[r]!.length; i++) {
    if (holds && !holds(r, i)) continue;
    const own = planes ? tint(r, i) : undefined;
    for (const [p, q, s] of [[[r, i], [r + 1, i + 1], [r, i + 1]], [[r, i], [r + 1, i], [r + 1, i + 1]]] as const) {
      tri([p, q, s], rows, tint, own);
      if (inner && seen(r, i)) tri([p, s, q], backs, inner);
    }
  }
}

/** What a limb is like at a place: `k` runs 0 to 1 along it, `a` round it from its front to its own left. */
export type Round = (k: number, a: number) => number;
interface Flesh { points: readonly Vec3[]; radii: readonly (readonly [wide: number, deep: number])[]; front?: Vec3; sides?: number; lies?: Round; tint: (k: number, a: number, height: number) => Rgb; skin?: SkinId; twist?: number; closed?: boolean; floor?: number }
/**
 * A limb with muscles: `lies` says how far its skin stands out at a place, 1 being its plain oval, and `tint` hears of it, so that ridges
 * are light and furrows dark. It goes from `points[0]` on, and `front` is where its angle 0 looks. `twist` wrings it, and nothing of it lies below `floor`.
 */
export function flesh(mesh: PaintMesh, { points, radii, front = [0, 0, 1], sides = 10, lies = () => 1, tint, skin, twist = 0, closed = true, floor = -Infinity }: Flesh): void {
  let ahead = front;
  const last = points.length - 1;
  const ks = points.map((_, i) => i / last);
  const rows = points.map((p, i): Vec3[] => {
    const d = norm(from(points[Math.max(0, i - 1)]!, points[Math.min(last, i + 1)]!));
    const side = norm(cross(ahead, d));
    ahead = norm(cross(d, side));
    const [w, h] = radii[i]!;
    return Array.from({ length: sides + 1 }, (_, n): Vec3 => {
      const a = ((n % sides) / sides) * TURN;
      const r = lies(ks[i]!, a);
      const [c, s] = [Math.cos(a + twist * ks[i]!) * h * r, Math.sin(a + twist * ks[i]!) * w * r];
      return [p[0] + ahead[0] * c + side[0] * s, Math.max(floor, p[1] + ahead[1] * c + side[1] * s), p[2] + ahead[2] * c + side[2] * s];
    });
  });
  const colour: Tint = (r, i) => { const [k, a] = [ks[r]!, ((i % sides) / sides) * TURN]; return tint(k, a, lies(k, a)); };
  if (!closed) return hide(mesh, rows, colour, { skin });
  const [first, end] = [points[0]!, points[last]!];
  hide(mesh, [rows[0]!.map(() => first), ...rows, rows[0]!.map(() => end)], (r, i) => colour(Math.min(last, Math.max(0, r - 1)), i), { skin });
}

/** A rounded lump of bone, such as a kneecap. */
export function lump(mesh: PaintMesh, at: Vec3, [w, h, d]: Vec3, k = 0.85, sides = 8): void {
  const rows = (sides > 6 ? [[1, 0.02], [0.72, 0.68], [0.1, 1], [-0.62, 0.78], [-1, 0.02]] : [[1, 0.02], [0.45, 0.9], [-0.45, 0.9], [-1, 0.02]]).map(([y, r]) => Array.from({ length: sides + 1 }, (_, i): Vec3 => {
    const a = ((i % sides) / sides) * TURN;
    return [at[0] + Math.sin(a) * w * r!, at[1] + y! * h, at[2] + Math.cos(a) * d * r!];
  }));
  hide(mesh, rows, (r) => shadeOf(BONE, k + 0.12 - 0.13 * r));
}

/** Strips of torn cloth under an edge that runs along rising angles: each narrows, bends out a little and ends in a point. */
export function tears(mesh: PaintMesh, edge: readonly Vec3[], long: (i: number) => number, tint: (i: number, down: number) => Rgb, inner: Rgb = LINING, out: Vec3 = [0, 0, 0]): void {
  for (let i = 0; i + 1 < edge.length; i++) {
    const [a, b, l] = [edge[i]!, edge[i + 1]!, long(i)];
    if (l <= 0) continue;
    const k = 0.25 + 0.5 * chance(i + 40);
    const at = (x: number, down: number): Vec3 => { const p = mix(a, b, x); return [p[0] + out[0] * down, p[1] - down, p[2] + out[2] * down]; };
    const [c, d, tip] = [at(k * 0.5, l * 0.55), at(1 - (1 - k) * 0.42, l * 0.48), at(k, l)];
    const back = norm(cross(from(a, b), from(a, tip)));
    const under = (p: Vec3, up = 0): Vec3 => moved([p[0], p[1] + up, p[2]], back, BEHIND);
    for (const [p, q, s, down] of [[a, c, d, 0.3], [a, d, b, 0.2], [c, tip, d, 1]] as const) {
      facet(mesh, p, q, s, { color: tint(i, down), skin: Skin.awning, map: FINE_STROKES });
    }
    // It reaches up a little behind the cloth, so that no light falls through the seam.
    facet(mesh, under(a, 0.006), under(b, 0.006), under(tip), { color: inner, skin: Skin.awning, map: FINE_STROKES });
  }
}
/** Lays another colour over all that is painted so far, but not over what is darker than `least`: `share` says how much of it lies at a point. */
export function wash(mesh: PaintMesh, over: Rgb, share: (p: Vec3) => number, least = 0): void {
  const { data } = mesh;
  for (let i = 0; i < data.length; i += STRIDE) {
    if (data[i + 6]! < least) continue;
    const k = share([data[i]!, data[i + 1]!, data[i + 2]!]);
    if (k > 0) blend([data[i + 6]!, data[i + 7]!, data[i + 8]!], over, Math.min(1, k)).forEach((v, n) => void (data[i + 6 + n] = v));
  }
}
/** A joint of her spine: a low point that stands out along `out`. */
export function thorn(mesh: PaintMesh, at: Vec3, out: Vec3, along: Vec3, r: number, high: number, k = 0.8): void {
  const side = norm(cross(along, out));
  const corner = (a: number, b: number): Vec3 => [0, 1, 2].map((n) => at[n]! + along[n]! * a * r + side[n]! * b * r) as unknown as Vec3;
  const ring = [corner(-1, 0), corner(-0.2, 1.05), corner(1, 0), corner(-0.2, -1.05)];
  const tip = [0, 1, 2].map((n) => at[n]! + out[n]! * high - along[n]! * r * 0.45) as unknown as Vec3;
  ring.forEach((p, i) => facet(mesh, p, ring[(i + 1) % 4]!, tip, { color: shadeOf(BONE, k - (i % 3 ? 0 : 0.3)), skin: Skin.plaster, map: FINE_STROKES }));
}
/** Half its width and depth and its middle, led smoothly through rows of [height, …], highest or lowest first. */
export const along = (rows: readonly (readonly number[])[], y: number): number[] => {
  const up = rows[0]![0]! < rows[rows.length - 1]![0]! ? rows : [...rows].reverse();
  let i = 0;
  while (i < up.length - 2 && up[i + 1]![0]! < y) i++;
  const [a, b] = [up[i]!, up[i + 1]!];
  const k = Math.min(1, Math.max(0, (y - a[0]!) / (b[0]! - a[0]!)));
  return a.slice(1).map((v, n) => lerp(v, b[n + 1]!, k));
};
