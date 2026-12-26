import { cross, FINE_STROKES, hex, type Look, norm, type PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, loft } from "../../arena/creatures/rig";
import { SIDES, TURN } from "./terror-kit";

/** Metals, sizes and bones of the Oculist's Rig. Its body: `phoropter-wing.ts` and `phoropter-frame.ts`; how it moves: `phoropter-acts.ts`. */

export const HIGH = 2.1;

// ---------- Metal ----------

/** A metal from its darkest reflection to its brightest, 0 to 1, as read off the painting. */
export type Metal = (k: number) => Look;
function metal(stops: readonly string[]): Metal {
  const colors = stops.map(hex);
  const looks = Array.from({ length: 33 }, (_, i): Look => {
    const at = (i / 32) * (colors.length - 1);
    const n = Math.min(colors.length - 2, Math.floor(at));
    const [a, b, k] = [colors[n]!, colors[n + 1]!, at - n];
    return { color: [0, 1, 2].map((c) => a[c]! + (b[c]! - a[c]!) * k) as unknown as Rgb, map: FINE_STROKES };
  });
  return (k) => looks[Math.round(Math.min(1, Math.max(0, k)) * 32)]!;
}
export const steel = metal(["#101112", "#2e2f30", "#565755", "#83837f", "#b4b2a9", "#efeadb"]);
export const enamel = metal(["#0d0d0e", "#1f1f20", "#30302f", "#464644", "#6a6966", "#a6a49c"]);
/** Olive rather than orange: at night it must not be taken for a sign of danger. */
export const brass = metal(["#120b04", "#2c1e0c", "#483418", "#674d27", "#8d703e", "#d3bd8b"]);
export const glass = metal(["#050507", "#0d0d14", "#171826", "#262a42", "#4a5478", "#aab6d0"]);
export const dial = metal(["#8d8a7e", "#d6d2c4"]);

/** What a turned thing mirrors at an angle about its axis: the lamp above on its right, a weak light from below, and night between. */
const about = (a: number): number => 0.36 + 0.34 * Math.max(-0.65, Math.cos(a - 2.25)) + 0.2 * Math.max(0, Math.cos(a + 0.75)) ** 6;
/** A face turned on a lathe shows two bright wedges, opposite each other. */
const wedge = (a: number): number => 0.54 + 0.13 * Math.cos(2 * (a - 2.25));
/**
 * How the bands of a turned thing are painted, one letter for each, the last also for its cap: `s` its side, `k` a knurled side,
 * `c` an edge that catches the light, `f` its face, `g` a small one, `i` the inside of a tube, `d` dark.
 */
export const lathed = (metal: Metal, bands: string, sides: number, notch = 2) => (band: number, i: number): Look => {
  const a = ((i + 0.5) / sides) * TURN;
  const kind = bands[Math.min(band, bands.length - 1)];
  if (kind === "k") return metal(i % notch ? about(a) * 0.95 + 0.12 : 0.02 + about(a) * 0.14);
  return metal(kind === "s" ? about(a) : kind === "c" ? 0.2 + about(a) * 0.85 : kind === "f" ? wedge(a) : kind === "g" ? 0.6 : kind === "i" ? 0.5 - about(a) * 0.5 : 0.03);
};

// ---------- Forms ----------

/** A profile turned about the forward axis, from the back towards the player. */
export function turned(mesh: PaintMesh, x: number, y: number, profile: readonly (readonly [z: number, radius: number])[], look: Look | ((band: number, i: number) => Look), sides: number, ends: "both" | "first" | "last" | "none" = "both"): void {
  loft(mesh, profile.map(([z, r]) => Array.from({ length: sides }, (_, i): Vec3 => [x + r * Math.cos((i / sides) * TURN), y + r * Math.sin((i / sides) * TURN), z])), look, ends);
}

export type Flat = readonly (readonly [number, number])[];
/** Off the front view, in pixels from its middle and its ground, on the wing at its left. */
export const px = (x: number, y: number): [number, number] => [(x - 520) / 456, (986 - y) / 456];
export const drawn = (points: Flat): [number, number][] => points.map(([x, y]) => px(x, y));
/** The same outline on the side `s`, running against the clock as seen from the front. */
export const both = (s: number, points: Flat): [number, number][] => (s > 0 ? [...points].reverse() : [...points]).map(([x, y]) => [s * x, y]);
/** An outline drawn in by `d` all round; below 0 it grows. */
export function inset(points: Flat, d: number): [number, number][] {
  const n = points.length;
  return points.map(([x, y], i) => {
    const [[ax, ay], [bx, by]] = [points[(i + n - 1) % n]!, points[(i + 1) % n]!];
    const [u, v] = [[x - ax, y - ay], [bx - x, by - y]].map(([p, q]) => [p! / (Math.hypot(p!, q!) || 1), q! / (Math.hypot(p!, q!) || 1)]) as [number[], number[]];
    const [nx, ny] = [-(u[1]! + v[1]!), u[0]! + v[0]!];
    const k = (2 * d) / Math.max(0.6, nx * nx + ny * ny);
    return [x + nx * k, y + ny * k];
  });
}
/** A cast plate: an outline with a rounded edge that catches the moon, and a face laid lower than its rim by `sunk`. Its points run against the clock. */
export function cast(mesh: PaintMesh, points: Flat, back: number, front: number, of: Metal, { edge = 0.008, lip = 0, sunk = 0.007, tone = 0.42, back: closed = true }: { edge?: number; lip?: number; sunk?: number; tone?: number; back?: boolean } = {}): void {
  const at = (d: number, z: number): Vec3[] => (d ? inset(points, d) : points).map(([x, y]): Vec3 => [x, y, z]);
  const rings = [at(0, back), at(0, front - edge), at(edge, front), ...(lip ? [at(edge + lip, front), at(edge + lip + sunk, front - sunk)] : [])];
  const n = points.length;
  // Each side of it is as bright as the way it faces.
  const lies = points.map(([x, y], i) => about(Math.atan2(x - points[(i + 1) % n]![0], points[(i + 1) % n]![1] - y)));
  loft(mesh, rings, (r, i) => of(r === rings.length - 1 ? tone : r === 0 ? 0.1 + lies[i]! * 0.5 : r === 1 ? 0.22 + lies[i]! * 0.95 : r === 2 && lip ? tone + 0.12 : 0.62 - lies[i]! * 0.6), closed ? "both" : "last");
}
/** A box with its front and upper edges broken. */
export function block(mesh: PaintMesh, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], [z0, z1]: readonly [number, number], of: Metal, tone = 0.4): void {
  cast(mesh, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0, z1, of, { edge: Math.min(0.008, (x1 - x0) / 5, (y1 - y0) / 5), tone });
}
/** The slotted head of a screw. */
export function screw(mesh: PaintMesh, x: number, y: number, z: number, r: number, turn: number, way = 1): void {
  const face = z + way * r * 0.3;
  const at = (a: number, d: number, lift = 0): Vec3 => [x + way * Math.cos(a) * d, y + Math.sin(a) * d, face + way * lift];
  loft(mesh, [Array.from({ length: 6 }, (_, i) => at((i / 6) * TURN, r))], (_, i) => steel(0.62 + 0.24 * Math.cos(((i + 0.5) / 6) * TURN - 2.25)), "last");
  const [c, n] = [Math.cos(turn), Math.sin(turn)];
  const slot = ([[-0.7, -0.14], [0.7, -0.14], [0.7, 0.14], [-0.7, 0.14]] as const).map(([u, v]): Vec3 => [x + way * (u * c - v * n) * r, y + (u * n + v * c) * r, face + way * 0.001]);
  mesh.quad(slot[0]!, slot[1]!, slot[2]!, slot[3]!, enamel(0));
}
/** A profile turned about an axis across it, from `x0` outwards. */
export function across(mesh: PaintMesh, y: number, z: number, profile: readonly (readonly [x: number, radius: number])[], look: (band: number, i: number) => Look, sides = 10, ends: "both" | "last" | "none" = "last"): void {
  const right = profile[profile.length - 1]![0] > profile[0]![0];
  loft(mesh, profile.map(([x, r]) => Array.from({ length: sides }, (_, i): Vec3 => { const a = ((right ? i : -i) / sides) * TURN; return [x, y + Math.cos(a) * r, z + Math.sin(a) * r]; })), look, ends);
}
/** A link between two joints, open at its ends because they lie inside the joints: thick as `radii` say, and `flat` across. */
export function link(mesh: PaintMesh, points: readonly Vec3[], radii: readonly number[], sides: number, flat: number, look: (i: number) => Look, ends: "none" | "last" = "none"): void {
  const [a, b] = [points[0]!, points[points.length - 1]!];
  const [u, v] = frameOf(a, b);
  loft(mesh, points.map((p, n) => Array.from({ length: sides }, (_, i): Vec3 => {
    const [c, s] = [Math.cos((i / sides) * TURN) * radii[n]!, Math.sin((i / sides) * TURN) * radii[n]! * flat];
    return [p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s, p[2] + u[2] * c + v[2] * s];
  })), (_, i) => look(i), ends);
}
const frameOf = (a: Vec3, b: Vec3): [Vec3, Vec3] => {
  const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const v = norm(cross(d, Math.abs(d[0]) > 0.9 ? [0, 0, 1] : [1, 0, 0]));
  return [cross(v, d), v];
};
/** Brightness of something round that lies across or stands upright, by how far its side is turned from the lamp above. */
export const lying = (i: number, sides: number): number => 0.34 + 0.5 * Math.max(-0.5, Math.cos(((i + 0.5) / sides) * TURN - 0.55)) + 0.2 * Math.max(0, Math.cos(((i + 0.5) / sides) * TURN - 2.7)) ** 4;
export const standing = (i: number, sides: number): number => {
  const a = ((i + 0.5) / sides) * TURN;
  return 0.3 + 0.12 * Math.cos(a) + 0.3 * Math.max(0, Math.cos(a + 0.6)) ** 3 + 0.18 * Math.max(0, Math.cos(a - 1.2)) ** 6;
};

/** The same for the side `i` of a `link` from `a` to `b`. */
export function facing(i: number, sides: number, a: Vec3, b: Vec3): number {
  const [u, v] = frameOf(a, b);
  const t = ((i + 0.5) / sides) * TURN;
  const n = [0, 1, 2].map((k) => u[k]! * Math.cos(t) + v[k]! * Math.sin(t)) as unknown as Vec3;
  const lamp = n[0] * -0.45 + n[1] * 0.7 + Math.abs(n[2]) * 0.4;
  return 0.3 + 0.24 * Math.max(-0.8, lamp) + 0.34 * Math.max(0, lamp) ** 4 + 0.12 * Math.max(0, n[0]) ** 4;
}

// ---------- Places ----------

export const TURRET = px(637, 373);
export const LENSES = [px(652, 310), px(580, 395), px(680, 415)] as const;
export const DISC = px(698, 405), KNOB = px(740, 257), LOW = px(645, 505);
/** The knob rolls on the rim of the great dial, seven turns to its three; the wheels behind turret and dial are equal and bite into each other. */
export const RIM = 0.2366, ROLLS = 7 / 3;
/**
 * The amber prism lies in the inner lens of its right wing. The rules look for the weak spot in the middle of it, so the whole head
 * hangs this much to its left, and that lens is straight above the foot.
 */
export const EYE: Vec3 = [-LENSES[1][0], LENSES[1][1], 0.163], ASIDE = LENSES[1][0] + 0.02;

export interface Limb { strut: string; upper: string; lower: string; point: string; hip: Vec3; low: Vec3; knee: Vec3; ankle: Vec3; foot: Vec3; s: number; z: number; phase: number }
export const LIMBS: readonly Limb[] = SIDES.flatMap((s) => [1, -1].map((z, i): Limb => ({
  strut: `strut${s}${i}`, upper: `leg${s}${i}`, lower: `shin${s}${i}`, point: `point${s}${i}`, s, z,
  hip: [s * 0.158, 0.777, z * 0.075], low: [s * 0.272, 0.565, z * 0.135], knee: [s * (i ? 0.445 : 0.512), i ? 0.826 : 0.82, z * 0.27],
  ankle: [s * (i ? 0.585 : 0.71), i ? 0.42 : 0.401, z * 0.385], foot: [s * (i ? 0.566 : 0.692), 0, z * 0.43],
  // Across from each other they go together, the hind one a little later, so that its points rap like fingers.
  phase: (s > 0 ? 0 : 0.5) + (i ? 0.58 : 0),
})));

const SPOKES = [0, 1, 2] as const;
export const bones: Bone[] = [
  { name: "body", at: [0, 0.8, 0] }, { name: "head", parent: "body", at: [0, 1.06, 0] }, { name: "crank", parent: "head", at: [0, 1.9, 0] },
  { name: "rods", parent: "head", at: [0, 1.845, 0] }, { name: "needle", parent: "head", at: [-0.19, 1.689, 0.086] },
];
for (const s of SIDES) {
  const at = ([x, y]: readonly [number, number], z = 0): Vec3 => [s * x, y, z];
  bones.push({ name: `wing${s}`, parent: "head", at: [s * 0.12, 1.62, 0] }, { name: `disc${s}`, parent: `wing${s}`, at: at(DISC) }, { name: `turret${s}`, parent: `wing${s}`, at: at(TURRET, 0.1) });
  bones.push({ name: `knob${s}`, parent: `wing${s}`, at: at(KNOB) }, { name: `low${s}`, parent: `wing${s}`, at: at(LOW, 0.07) }, { name: `gleam${s}`, parent: `wing${s}`, at: at(TURRET, 0.18) }, { name: `iris${s}`, parent: `turret${s}`, at: at(TURRET, 0.15) });
  for (const n of SPOKES) bones.push({ name: `lens${s}${n}`, parent: `turret${s}`, at: at(LENSES[n]!, 0.09) });
  if (s < 0) bones.push({ name: "prism", parent: "lens-11", at: EYE }, { name: "crack", parent: "prism", at: EYE });
}
for (const { strut, upper, lower, point, hip, low, knee, ankle } of LIMBS) bones.push({ name: strut, parent: "body", at: hip }, { name: upper, parent: strut, at: low }, { name: lower, parent: upper, at: knee }, { name: point, parent: lower, at: ankle });
