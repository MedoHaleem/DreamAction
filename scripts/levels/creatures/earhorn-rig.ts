import { EARHORN, earhorn } from "../../../src/levels/foes/earhorn";
import { blend, hex, type PaintMesh, type Rgb, Skin, type SkinId, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, lerp } from "../../arena/creatures/rig";
import { paint, place, SIDES, type Timing } from "./terror-kit";

/** What the pieces of the Eavesdropper have in common: its seconds, its joints, and how its skin of soft patches is laid and coloured. */

export const timing: Timing = { tune: earhorn.tune, gait: "walk", strike: "play", gather: 0.58, hits: EARHORN.plays[0], broken: EARHORN.broken, round: 0.48 };
export const HIGH = 2;

// ---------- Joints ----------

/** The left side as `s` = 1, the right one as -1. It stands with its left foot before the right one, and leans to the right on its cane. */
export const HIP = (s: number): Vec3 => [s * 0.13, 0.93, -0.1];
export const KNEE = (s: number): Vec3 => (s > 0 ? [0.225, 0.53, 0.12] : [-0.215, 0.53, -0.06]);
export const ANKLE = (s: number): Vec3 => (s > 0 ? [0.275, 0.1, -0.01] : [-0.265, 0.1, -0.29]);
export const SHOULDER = (s: number): Vec3 => [s * 0.3, 1.357, -0.03];
export const ELBOW = (s: number): Vec3 => (s > 0 ? [0.46, 1.01, -0.09] : [-0.48, 1.06, 0.13]);
export const WRIST = (s: number): Vec3 => (s > 0 ? [0.53, 0.73, 0.33] : [-0.515, 1.015, 0.565]);
/** The tip of the cane and the middle of its knob. */
export const TIP: Vec3 = [-0.51, 0, 0.66], GRIP: Vec3 = [-0.51, 0.95, 0.66];
/** The horn is the creature: half as wide as it is tall, and lifted so that its rim stands clear above the hump. `DOWN` is how far it looks down as it is modelled: it looks up. */
export const NECK: Vec3 = [0, 1.375, 0.34], DOWN = -0.262;
/** Where the wax cylinder turns, on the horn's own line. */
export const WAX: Vec3 = [0, 1.45, 0.62];

/** The hanging hand, from its wrist: fingers along -y, the palm towards +z of its place, which is towards the body. */
export const palm = place(WRIST(1), [-0.12, -1.15, 0.1]);
/** Knuckle, middle joint, and tip of its four long fingers, the first one next to the thumb. */
export const FINGERS: readonly (readonly [Vec3, Vec3, Vec3, Vec3])[] = [0, 1, 2, 3].map((i) => {
  const x = (1.5 - i) * 0.0235, long = [0.92, 1.04, 1, 0.8][i]!, lean = (1.5 - i) * 0.13;
  const at = (far: number, out: number): Vec3 => palm(x + Math.sin(lean) * far * long, -0.118 + 0.006 * Math.abs(i - 1.3) - far * long, out);
  return [at(0, -0.004), at(0.092, 0.012), at(0.158, 0.046), at(0.212, 0.088)];
});

export const bones: Bone[] = [
  { name: "hips", at: [0, 0.97, -0.08] }, { name: "skirt", parent: "hips", at: [0, 1.0, -0.06] }, { name: "chest", parent: "hips", at: [0, 1.03, -0.08] },
  { name: "tail", parent: "chest", at: [0, 1.35, -0.36] }, { name: "tail2", parent: "tail", at: [0, 0.96, -0.44] },
  { name: "hood", parent: "chest", at: [0, 1.42, 0.12] }, { name: "horn", parent: "hood", at: NECK }, { name: "wax", parent: "horn", at: WAX },
  { name: "cane", at: TIP },
];
for (const s of SIDES) bones.push(
  { name: `thigh${s}`, parent: "hips", at: HIP(s) }, { name: `shin${s}`, parent: `thigh${s}`, at: KNEE(s) }, { name: `foot${s}`, parent: `shin${s}`, at: ANKLE(s) }, { name: `hem${s}`, parent: "hips", at: HIP(s) },
  { name: `arm${s}`, parent: "chest", at: SHOULDER(s) }, { name: `fore${s}`, parent: `arm${s}`, at: ELBOW(s) }, { name: `cuff${s}`, parent: `fore${s}`, at: ELBOW(s) }, { name: `hand${s}`, parent: `fore${s}`, at: WRIST(s) },
);
FINGERS.forEach(([knuckle, joint], i) => bones.push({ name: `finger${i}`, parent: "hand1", at: knuckle }, { name: `tip${i}`, parent: `finger${i}`, at: joint }));

// ---------- Colours, read off the pictures ----------

export const tones = (...colors: string[]): Rgb[] => colors.map((c) => hex(c));
/** From one colour to the next through all of them, `k` 0 to 1. */
export const among = (colors: readonly Rgb[], k: number): Rgb => {
  const at = Math.min(0.9999, Math.max(0, k)) * (colors.length - 1), i = Math.floor(at);
  return blend(colors[i]!, colors[i + 1]!, at - i);
};
/** Blots a hand wide, -1 to 1, for rust, damp and patina. */
export const blot = ([x, y, z]: Vec3, size = 1, seed = 0): number => {
  const [a, b, c] = [x / size, y / size, z / size];
  return (Math.sin(a * 13.1 + b * 7.7 + seed) + Math.sin(b * 16.3 - c * 11.9 + seed * 2.3) + Math.sin(c * 14.7 + a * 9.1 - b * 4.3 + seed * 3.7)) / 3;
};
/** The same small number for the same place in a list, 0 to 1. */
export const luck = (i: number, n = 0): number => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------- Skin ----------

/** The colour of a corner. Where patches are cut, row and column are those of the whole patch, and `half` says which of its two triangles it is. */
export type Tone = (p: Vec3, row: number, column: number, half?: number) => Rgb;
export interface Net {
  /** A sheet with two edges, not one that goes round. */
  open?: boolean;
  /** It faces the other way. */
  flip?: boolean;
  /** What its back looks like, where that is laid, and from which row on it has one. A mesh of its own, or its dark outline would grow through the front. */
  back?: readonly [PaintMesh, Tone];
  from?: number;
  /** Which half of a patch is torn out: 1 or 2, 0 for none. */
  torn?: (row: number, column: number) => number;
  skin?: SkinId;
  /** Every patch has one tone, that of its first corner's row and column, so that folds meet in hard strokes. */
  cut?: boolean;
}
/** A skin over rows of points, coloured corner by corner. It faces outwards when the rows run downwards and each goes round from +z to +x. */
export function net(mesh: PaintMesh, rows: readonly (readonly Vec3[])[], tone: Tone, { open, flip, back, from = 0, torn, cut, skin = Skin.plaster }: Net = {}): void {
  const look = paint("#ffffff", skin);
  const across = rows[0]!.length;
  const put = (into: PaintMesh, three: readonly (readonly [number, number])[], as: Tone, patch: readonly [number, number], half: number): void => {
    const points = three.map(([r, i]) => rows[r]![i % across]!) as [Vec3, Vec3, Vec3];
    const { data } = into, start = data.length;
    facet(into, ...points, look);
    if (data.length === start) return;
    three.forEach(([r, i], n) => { const color = cut ? as(points[n]!, ...patch, half) : as(points[n]!, r, i % across); for (let k = 0; k < 3; k++) data[start + n * 14 + 6 + k] = color[k]!; });
  };
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < (open ? across - 1 : across); i++) {
    const [a, b, c, d] = [[r, i], [r, i + 1], [r + 1, i + 1], [r + 1, i]] as const;
    for (const [n, three] of ([[a, c, b], [a, d, c]] as const).entries()) {
      if (torn?.(r, i) === n + 1) continue;
      const turned = [...three].reverse();
      put(mesh, flip ? turned : three, tone, a, n);
      if (back && r >= from) put(back[0], flip ? three : turned, back[1], a, n);
    }
  }
}
/** A line of points, each with a thickness of its own, as rings about it; `flat` below 1 makes it thinner towards `up`, and `shape` pushes single points out or in. */
export function rings(line: readonly (readonly [x: number, y: number, z: number, r: number, flat?: number])[], sides: number, up: Vec3 = [0, 0, 1], shape?: (ring: number, angle: number) => number): Vec3[][] {
  return line.map(([x, y, z, r, flat = 1], n) => {
    const [p, q] = [line[Math.max(0, n - 1)]!, line[Math.min(line.length - 1, n + 1)]!];
    const d = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
    const k = up[0] * d[0] + up[1] * d[1] + up[2] * d[2];
    const v = unit([up[0] - d[0] * k, up[1] - d[1] * k, up[2] - d[2] * k]);
    const u: Vec3 = [d[1] * v[2] - d[2] * v[1], d[2] * v[0] - d[0] * v[2], d[0] * v[1] - d[1] * v[0]];
    return Array.from({ length: sides }, (_, i): Vec3 => {
      // Round from `up`, so that rows that run along the line face outwards.
      const a = -(i / sides) * Math.PI * 2, far = r * (shape?.(n, a) ?? 1);
      const [c, s] = [Math.cos(a) * far * flat, Math.sin(a) * far];
      return [x + v[0] * c + u[0] * s, y + v[1] * c + u[1] * s, z + v[2] * c + u[2] * s];
    });
  });
}
export const unit = (v: Vec3): Vec3 => { const long = Math.hypot(...v) || 1; return [v[0] / long, v[1] / long, v[2] / long]; };
/** Closes the last ring of a net with a point, or the first one when `flip`. */
export function cap(mesh: PaintMesh, ring: readonly Vec3[], tip: Vec3, tone: Tone, flip = false, skin?: SkinId): void {
  net(mesh, [ring, ring.map(() => tip)], tone, { flip, skin });
}
/** Teeth of a torn hem: one below each patch of the last row, `long` of its own. */
export function tatters(mesh: PaintMesh, hem: readonly Vec3[], long: (i: number) => number, tone: Tone, back: readonly [PaintMesh, Tone], { open, flip }: { open?: boolean; flip?: boolean } = {}): void {
  hem.forEach((a, i) => {
    if (open && i === hem.length - 1) return;
    const b = hem[(i + 1) % hem.length]!, k = 0.3 + 0.4 * luck(i, 5);
    const tip: Vec3 = [lerp(a[0], b[0], k) * 1.01, lerp(a[1], b[1], k) - long(i), lerp(a[2], b[2], k) * 1.01];
    net(mesh, [[a, b], [tip, tip]], tone, { open: true, flip, back });
  });
}
