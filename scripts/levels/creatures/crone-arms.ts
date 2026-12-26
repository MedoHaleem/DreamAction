import { hex, norm, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Bone, Part } from "../../arena/creatures/rig";
import { cm, cord, hull, type Paint, rod, steel, yarn, yarned } from "./crone-kit";
import { piece } from "./opera-chamber";
import { mix, SIDES, TURN } from "./terror-kit";

/** Her arms: too long, thin as spindles, wound with yarn down to the knuckles, and out of every finger grows a knitting needle. Centimetres, her left side; the right is its mirror picture. */

export const SHOULDER: Vec3 = [31, 157, -7], ELBOW: Vec3 = [46.6, 113.6, 9], WRIST: Vec3 = [68, 116, 62];
/** Knuckle, joint, where the needle begins, and its point. The little finger first, the thumb last. */
export const DIGITS: readonly (readonly [Vec3, Vec3, Vec3, Vec3])[] = [
  [[87, 100.4, 73.5], [92.4, 90.6, 75.6], [94.4, 83.6, 74], [103.4, 45.2, 65.4]],
  [[83, 101, 78.6], [87.6, 89.8, 82.6], [88.6, 80.4, 81.6], [93.4, 40, 79.4]],
  [[78.4, 101, 82.6], [81.8, 88.4, 88.6], [82, 77, 88.2], [84, 33, 91]],
  [[73.6, 100.6, 83.6], [73.4, 90.6, 88.4], [72, 80.8, 87], [62, 41.4, 90.4]],
  [[66.6, 106, 70], [61.6, 101.6, 76.4], [60, 91.6, 77.2], [57.8, 69, 77.8]],
];
export const own = (s: number, [x, y, z]: Vec3): Vec3 => cm(s * x, y, z);
/** From the wrist to the knuckles, and the way the palm looks, as modelled. */
export const REACHES = (s: number): Vec3 => { const [a, b] = [own(s, WRIST), own(s, [80.5, 100.8, 80])]; return norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); };

export const armBones = (): Bone[] => SIDES.flatMap((s): Bone[] => [
  { name: `arm${s}`, parent: "chest", at: own(s, SHOULDER) }, { name: `fore${s}`, parent: `arm${s}`, at: own(s, ELBOW) }, { name: `hand${s}`, parent: `fore${s}`, at: own(s, WRIST) },
  ...DIGITS.flatMap(([knuckle, joint], i): Bone[] => [{ name: `digit${s}${i}`, parent: `hand${s}`, at: own(s, knuckle) }, { name: `needle${s}${i}`, parent: `digit${s}${i}`, at: own(s, joint) }]),
]);

type Row = readonly [x: number, y: number, z: number, wide: number, thick?: number];
const UPPER: readonly Row[] = [[30, 160, -7.4, 6.6], [33, 153, -5.6, 7], [36.6, 143, -2, 5.6, 6], [40, 133, 2, 4.5, 5], [43.6, 122.6, 6, 4.2, 4.6], [46.6, 114.4, 8.6, 4.4, 4.6], [47.4, 110.6, 9.4, 2.6]];
const FORE: readonly Row[] = [[45.4, 112.8, 4.4, 3.2, 3.4], [47, 114, 9.6, 4.6, 5], [50.4, 114.8, 19, 4.7, 4.8], [55, 115.6, 31, 4, 4], [61, 116.4, 45.6, 3.1, 3.2], [66.4, 116.8, 57, 3, 3.5], [69, 115.6, 62.6, 2.8, 3]];

/** Yarn wound about a limb of rows, `turns` times round. */
function winds(mesh: ReturnType<typeof piece>, s: number, rows: readonly Row[], from: number, to: number, start: number, turns: number, wide: number, light: number): void {
  const steps = Math.max(5, Math.round(Math.abs(turns) * 7));
  const ways: Vec3[] = [];
  const line = Array.from({ length: steps + 1 }, (_, i): Vec3 => {
    const k = (from + ((to - from) * i) / steps) * (rows.length - 1), n = Math.min(rows.length - 2, Math.floor(k)), f = k - n;
    const [a, b] = [rows[n]!, rows[n + 1]!];
    const p = mix([a[0], a[1], a[2]], [b[0], b[1], b[2]], f), r = a[3] + (b[3] - a[3]) * f, t = (a[4] ?? a[3]) + ((b[4] ?? b[3]) - (a[4] ?? a[3])) * f;
    const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const u = norm([d[2], 0, -d[0]]), v = norm([u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]]);
    const angle = start + (turns * TURN * i) / steps;
    const way: Vec3 = [0, 1, 2].map((q) => u[q]! * Math.cos(angle) + v[q]! * Math.sin(angle)) as unknown as Vec3;
    ways.push([s * way[0], way[1], way[2]]);
    const far = Math.hypot(Math.cos(angle) * r, Math.sin(angle) * t) * 0.98;
    return own(s, [p[0] + way[0] * far, p[1] + way[1] * far, p[2] + way[2] * far]);
  });
  cord(mesh, line, (_, i) => ways[i]!, wide, 1.05, light);
}

export function arms(list: Part[]): void {
  for (const s of SIDES) {
    const limb = (rows: readonly Row[], bone: string, light: number): ReturnType<typeof piece> => {
      const mesh = piece(list, bone);
      rod(mesh, rows.map(([x, y, z, wide, thick = wide]) => [s * x, y, z, wide, thick]), (p, n, along, round) => yarn(p, n, light + 0.12 * Math.sin(round * TURN * 2 + along * 9)), 7, { ends: "both" });
      return mesh;
    };
    const upper = limb(UPPER, `arm${s}`, -0.25), fore = limb(FORE, `fore${s}`, -0.18);
    winds(upper, s, UPPER, 0.18, 0.72, 0.4, 1.3, 1.9, 0.35); winds(upper, s, UPPER, 0.4, 0.86, 3.4, -1.2, 1.7, 0.1);
    winds(fore, s, FORE, 0.2, 0.66, 1, 1.4, 1.8, 0.4); winds(fore, s, FORE, 0.42, 0.95, 4, -1.5, 1.6, 0.15);
    hand(list, s);
  }
}

const ember = hex("#ff4a22");
function hand(list: Part[], s: number): void {
  const mesh = piece(list, `hand${s}`);
  /** Across the back of the hand from the thumb to the little finger, from the wrist to the knuckles; top and underside of it. */
  const rows: readonly (readonly [Vec3, Vec3, number])[] = [[[65.6, 118, 60], [70.8, 117.6, 60.4], 3.1], [[66.4, 115.6, 66.6], [76.4, 113, 65], 3.2], [[69, 109.6, 74.4], [83, 107, 70], 2.9], [[71.6, 102, 83.4], [88.6, 101, 73.4], 2]];
  const paint: Paint = (p, n, along) => yarn(p, n, -0.05 + 0.2 * Math.max(0, n[1]) + 0.14 * Math.min(0, n[1]) - 0.2 * along);
  hull(mesh, rows.map(([a, b, thick]) => {
    const m = mix(a, b, 0.5), top: Vec3 = [0.42, 0.62, 0.62];
    const at = (p: Vec3, k: number): Vec3 => own(s, [p[0] + top[0] * thick * k, p[1] + top[1] * thick * k, p[2] + top[2] * thick * k]);
    const ring = [at(a, 0), at(mix(a, b, 0.22), 1), at(m, 1.25), at(mix(a, b, 0.8), 0.95), at(b, 0), at(mix(a, b, 0.7), -0.8), at(mix(a, b, 0.3), -0.9)];
    return s > 0 ? ring.reverse() : ring;
  }), paint, { ends: "both" });
  for (const [a, b, c, light] of [[[64.8, 114, 66], [73, 114.6, 72], [83.6, 108.6, 70], 0.4], [[68, 109, 75], [76.4, 109.6, 77], [87, 103.4, 74], 0.15], [[78.6, 112.4, 63.6], [74.6, 113, 73], [71, 103.4, 83], 0.3]] as const) cord(mesh, [a, mix(a, b, 0.55), b, mix(b, c, 0.5), c].map((p) => own(s, p)), () => [s * 0.42, 0.62, 0.62], 1.2, 1.1, light);
  // One across the palm as well: she shows it when she lifts her hands.
  cord(mesh, [[67.4, 109.6, 68], [73, 104.4, 73.6], [79.4, 101.2, 74.6], [84.4, 103, 69.6]].map((p) => own(s, p as unknown as Vec3)), () => [s * -0.42, -0.62, -0.62], 1.4, 1.1, 0.3);
  DIGITS.forEach(([knuckle, joint, end, tip], i) => {
    const near = piece(list, `digit${s}${i}`), far = piece(list, `needle${s}${i}`), sharp = piece(list, `needle${s}${i}`, "threat");
    const thick = i === 4 ? 2.1 : 1.85;
    const at = (p: Vec3, r: number): number[] => [s * p[0], p[1], p[2], r];
    const root: Vec3 = i === 4 ? [66.4, 111.4, 65.4] : mix(knuckle, WRIST, 0.12);
    rod(near, [at(root, thick * 0.9), at(mix(knuckle, joint, 0.1), thick * 1.12), at(mix(knuckle, joint, 0.55), thick * 0.78), at(mix(knuckle, joint, 1.04), thick * 1.02)], yarned(0.18), 5);
    rod(far, [at(mix(joint, end, -0.1), thick * 0.75), at(mix(joint, end, 0.75), thick * 1.02), at(mix(end, tip, 0.03), thick * 0.72)], yarned(0.02), 5);
    rod(far, [at(end, 0.95), at(mix(end, tip, 0.9), 0.62)], steel, 4);
    rod(sharp, [at(mix(end, tip, 0.88), 0.6), at(tip, 0.08)], (_, n) => scale(ember, 0.8 + 0.2 * n[1]), 4);
  });
}
