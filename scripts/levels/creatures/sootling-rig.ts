import { Matrix4, Quaternion, Vector3 } from "three";
import { blend, cross, FINE_STROKES, hex, type Look, norm, type PaintMesh, type Rgb, Skin, type SkinId, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, lerp, type Rig } from "../../arena/creatures/rig";
import { curve } from "./sculpt";
import { type Leg, mix, SIDES, TURN } from "./terror-kit";

/** The bones of the Flue-Crawler, its colours, and the two ways its skin is laid: over rings of points, and over limbs of sinew. */

/** Colours read off the pictures: soot from the sheet, where the moon lies on it, clay and iron from the flat views. */
export const C = {
  pitch: hex("#0b090a"), soot: hex("#282422"), ash: hex("#544c46"), chalk: hex("#a0917f"),
  clay: hex("#7b4737"), clayDark: hex("#452519"), clayLight: hex("#a96a4c"), clayWorn: hex("#cb9b7c"),
  brick: hex("#824a33"), brickDark: hex("#4c2b20"), brickLight: hex("#b07a59"), mortar: hex("#2b1c18"),
  iron: hex("#4c4644"), ironDark: hex("#262325"), ironLight: hex("#857a70"), rust: hex("#5f3a2a"),
  wire: hex("#2f2b2c"), wireLight: hex("#776e66"), bone: hex("#a08a6f"), boneDark: hex("#3d2c24"), white: hex("#f1eee8"),
} as const;
export const lookOf = (color: Rgb, glow?: number, skin: SkinId = Skin.plaster): Look => ({ color, skin, map: FINE_STROKES, ...(glow !== undefined && { glow }) });

export const TILT = 0.21;
export const POT: Vec3 = [0, 0.944, -0.207];
export const HAT: Vec3 = [0, 1.1, 0.46];
export const bones: Bone[] = [
  { name: "body", at: [0, 0.85, -0.1] }, { name: "pot", parent: "body", at: POT }, { name: "chest", parent: "body", at: [0, 0.86, 0.04] },
  { name: "neck", parent: "chest", at: [0, 0.89, 0.25] }, { name: "head", parent: "neck", at: [0, 0.99, 0.39] }, { name: "hat", parent: "head", at: HAT },
  { name: "cowl", parent: "hat", at: [0, 1.38, 0.46] }, { name: "jaw", parent: "head", at: [0, 0.965, 0.475] }, { name: "flame", parent: "jaw", at: [0, 0.795, 0.51] },
];
/** Shoulder, elbow, wrist; hip, knee, ankle: of its left side. It stands with its right hand a step ahead of the other, as in the side view. */
const LEFT = { arm: [[0.165, 0.863, 0.21], [0.425, 0.53, 0.172], [0.39, 0.165, 0.385]], leg: [[0.2, 0.82, -0.27], [0.38, 0.45, -0.215], [0.555, 0.2, -0.545]] } as const;
export const jointsOf = (limb: "arm" | "leg", s: number): [Vec3, Vec3, Vec3] => LEFT[limb].map(([x, y, z], i): Vec3 => [s * x, y, z + (limb === "arm" && s < 0 ? [0, 0.035, 0.09][i]! : 0)]) as [Vec3, Vec3, Vec3];
/** Where the clay that fills its leg holes is held while it hides. */
for (const s of SIDES) bones.push({ name: `lid${s}`, parent: "pot", at: [s * 0.31, 0.76, -0.26] });
export const legs: Leg[] = [];
for (const s of SIDES) {
  const [shoulder, elbow, wrist] = jointsOf("arm", s);
  const [hip, knee, ankle] = jointsOf("leg", s);
  bones.push({ name: `arm${s}`, parent: "chest", at: shoulder }, { name: `fore${s}`, parent: `arm${s}`, at: elbow }, { name: `hand${s}`, parent: `fore${s}`, at: wrist });
  bones.push({ name: `thigh${s}`, parent: "body", at: hip }, { name: `shin${s}`, parent: `thigh${s}`, at: knee }, { name: `foot${s}`, parent: `shin${s}`, at: ankle });
  legs.push({ upper: `arm${s}`, lower: `fore${s}`, foot: wrist, pole: [s * 1.6, 0.8, -0.5], phase: s > 0 ? 0 : 0.5 }, { upper: `thigh${s}`, lower: `shin${s}`, foot: ankle, pole: [s * 1.2, 0.6, 0.9], phase: s > 0 ? 0.55 : 0.05 });
}

/** The same number for the same place, 0 to 1, and soft patches a hand wide. */
export const luck = (n: number): number => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
export const cloudy = ([x, y, z]: Vec3, fine = 1): number => 0.5 + (Math.sin(x * 23 * fine + y * 13 + 2) + Math.sin(y * 29 * fine - z * 17) + Math.sin(z * 25 * fine + x * 19 + 4)) / 6;
export const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const less = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** One triangle whose corners have colours of their own. */
export function shard(mesh: PaintMesh, [a, b, c]: readonly [Vec3, Vec3, Vec3], colors: Rgb | readonly [Rgb, Rgb, Rgb], glow?: number): void {
  const across = cross(less(b, a), less(c, a));
  if (Math.hypot(...across) < 1e-10) return;
  const n = norm(across);
  const own = (i: number): Look => lookOf(typeof colors[0] === "number" ? (colors as Rgb) : (colors as readonly [Rgb, Rgb, Rgb])[i]!, glow);
  mesh.vertex(a, n, own(0));
  mesh.vertex(b, n, own(1));
  mesh.vertex(c, n, own(2));
}
export function pane(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, d: Vec3, colors: Rgb | readonly [Rgb, Rgb, Rgb, Rgb], glow?: number): void {
  const own = (i: number): Rgb => (typeof colors[0] === "number" ? (colors as Rgb) : (colors as readonly Rgb[])[i]!);
  shard(mesh, [a, b, c], [own(0), own(1), own(2)], glow);
  shard(mesh, [a, c, d], [own(0), own(2), own(3)], glow);
}
/** A skin over rings, wound as `loft` winds it; `colour` is asked once for each corner. */
export function wrap(mesh: PaintMesh, rings: readonly (readonly Vec3[])[], colour: (ring: number, side: number, p: Vec3) => Rgb, glow?: number): void {
  const hues = rings.map((ring, r) => ring.map((p, s) => colour(r, s, p)));
  for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < rings[r]!.length; i++) {
    const j = (i + 1) % rings[r]!.length;
    pane(mesh, rings[r]![i]!, rings[r]![j]!, rings[r + 1]![j]!, rings[r + 1]![i]!, [hues[r]![i]!, hues[r]![j]!, hues[r + 1]![j]!, hues[r + 1]![i]!], glow);
  }
}

/** Soot over sinew: black in the grooves, grey as ash on what stands out. */
export const charred = (k: number, p: Vec3): Rgb => {
  // Flakes of it, a finger wide, have come away and left it blacker or greyer.
  const v = k + 0.4 * (cloudy(p) - 0.5) + 0.34 * (luck(Math.round(p[0] * 55) + 7 * Math.round(p[1] * 55) + 31 * Math.round(p[2] * 55)) - 0.5);
  return v < 0.34 ? blend(C.pitch, C.soot, Math.max(0, v / 0.34)) : v < 0.66 ? blend(C.soot, C.ash, (v - 0.34) / 0.32) : blend(C.ash, C.chalk, Math.min(1, (v - 0.66) / 0.45));
};
/**
 * Rings round a line of [x, y, z, radius]: every other corner stands out as a sinew, `deep` as a share of the radius, and the sinews wind
 * round the limb by `twist`. `flat` squeezes it along the way it looks at first (upwards, or `up`).
 */
export function sinews(stations: readonly (readonly number[])[], { sides = 8, steps = 2, deep = 0.13, twist = 0, flat = 1, up = [0, 1, 0] as Vec3 } = {}): Vec3[][] {
  const line = curve(stations, steps);
  let last: Vec3 | null = null;
  return line.map((p, i) => {
    const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
    const d = norm([b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!]);
    const from: Vec3 = last ?? (Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) > 0.95 ? [0, 0, 1] : up);
    const u = norm(cross(d, from));
    const v = cross(u, d);
    last = v;
    const wind = (i / (line.length - 1)) * twist;
    return Array.from({ length: sides }, (_, s): Vec3 => {
      const t = -(s / sides) * TURN + wind;
      const r = p[3]! * (s % 2 ? 1 - deep : 1 + deep * 0.5);
      const [c, n] = [Math.cos(t) * r, Math.sin(t) * r * flat];
      return [p[0]! + u[0] * c + v[0] * n, p[1]! + u[1] * c + v[1] * n, p[2]! + u[2] * c + v[2] * n];
    });
  });
}
/** Closes a ring to its middle. */
export const pinch = (ring: readonly Vec3[], out: Vec3 = [0, 0, 0]): Vec3[] => {
  const middle = [0, 1, 2].map((k) => ring.reduce((sum, p) => sum + p[k]!, 0) / ring.length + out[k]!) as unknown as Vec3;
  return ring.map(() => middle);
};
export const between = (a: Vec3, b: Vec3, k: number): number[] => [...mix(a, b, k)];

/** Leads a bone towards a place in the creature's own metres, `k` of the way, whatever carries it. */
export function lead(rig: Rig, bone: string, parent: string, target: Matrix4, k: number): void {
  if (k <= 0) return;
  const [to, turn, size] = [new Vector3(), new Quaternion(), new Vector3()];
  rig.world(parent).invert().multiply(target).decompose(to, turn, size);
  const [i, own, over] = [rig.at(bone), bones.find(({ name }) => name === bone)!.at, bones.find(({ name }) => name === parent)!.at];
  to.sub(new Vector3(...less(own, over)));
  rig.moves[i]!.lerp(to, k);
  rig.turns[i]!.slerp(turn, k);
  rig.sizes[i]!.lerp(size, k);
}
export const along = (from: number, to: number, count: number): number[] => Array.from({ length: count }, (_, i) => lerp(from, to, i / (count - 1)));
