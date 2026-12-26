import type { PaintMesh, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import { flesh, settle, warmed } from "./tallow-trunk";
import { waxen, wrap } from "./tallow-wax";
import { mix, TURN } from "./terror-kit";

/** His neck and shoulders are one skin: wax that ran from the candle over them and down the upper arms, the chest and the blades, in ropes with holes between. */

/** How far it came, by the round about his neck, 0 in front: on his left. His right shoulder hangs lower, and so does its wax. */
const REACH: readonly (readonly [round: number, end: Vec3])[] = [
  [0, [0, 0.975, 0.115]], [0.45, [0.07, 0.94, 0.12]], [0.85, [0.14, 0.875, 0.11]], [1.2, [0.25, 0.89, 0.08]], [1.57, [0.36, 0.875, -0.01]], [2, [0.29, 0.9, -0.1]], [2.4, [0.18, 0.82, -0.16]], [2.8, [0.09, 0.86, -0.16]], [Math.PI, [0, 0.985, -0.14]],
];
const COLS = 36;
const endOf = (i: number): Vec3 => {
  const a = (i / COLS) * TURN;
  const [s, round] = a > Math.PI ? [-1, TURN - a] : [1, a];
  const n = Math.max(1, REACH.findIndex(([at]) => at >= round - 1e-6));
  const [[from, p], [to, q]] = [REACH[n - 1]!, REACH[n]!];
  const [x, y, z] = mix(p, q, Math.min(1, (round - from) / (to - from)));
  return [s * x * (s < 0 ? 1.03 : 1), y - (s < 0 ? 0.24 * x : 0) + (i % 2 ? 0.016 : -0.014 * (1 + Math.sin(i * 2.6))), z];
};
/** A point on the way of one rope from the neck, 0, to its end, 1, and on beyond it. */
const flows = (i: number, k: number): { at: Vec3; n: Vec3 } => {
  const a = (i / COLS) * TURN;
  // In front it begins under the chin, or it would stand in his open mouth.
  const chin = smooth(1.3, 0.7, Math.min(a, TURN - a));
  const [from, end] = [[-0.032 + Math.sin(a) * 0.088, 1.15 - 0.1 * chin, 0.075 + Math.cos(a) * 0.075] as Vec3, endOf(i)];
  // Out of sight within the candle.
  if (k === 0) return { at: [-0.032 + Math.sin(a) * 0.055, 1.18 - 0.115 * chin, 0.145 + Math.cos(a) * 0.045], n: [Math.sin(a), 0, Math.cos(a)] };
  const over: Vec3 = [end[0] * 0.72 + from[0] * 0.2, 1.095 - 0.085 * chin + 0.16 * end[0] * (end[0] > 0 ? 0.3 : 1), end[2] * 0.8];
  const t = Math.min(1, k);
  const [p, q] = [mix(from, over, t), mix(over, end, t)];
  const at = mix(p, q, t);
  return settle(flesh, [at[0] + 0.011 * smooth(0, 0.4, k) * smooth(1, 0.7, k) * Math.sin(k * 5 + i * 1.7), at[1] - 0.11 * Math.max(0, k - 1), at[2] - 0.045 * smooth(0.2, -0.6, Math.cos(a)) * smooth(0, 0.4, k)]);
};
/** Holes that melted open between two ropes: which gap, and how far along. */
const HOLES: readonly (readonly [gap: number, at: number])[] = [[3, 0.4], [7, 0.36], [9, 0.42], [13, 0.5], [23, 0.55], [27, 0.42], [29, 0.36], [33, 0.4]];
const hole = (i: number, k: number): number => HOLES.reduce((most, [gap, at]) => Math.max(most, gap === i ? smooth(0.24, 0.06, Math.abs(k - at)) : 0), 0);

export function drawCape(mesh: PaintMesh): void {
  const rows = [0, 0.16, 0.3, 0.46, 0.62, 0.78, 0.91, 1, 1];
  const under = rows.length - 1;
  wrap(mesh, rows.map((k, r) => Array.from({ length: COLS }, (_, i): Vec3 => {
    const { at, n } = flows(i, k);
    // At its end it rolls in under itself, thick as wax is.
    if (r === under) return [at[0] * 0.84, at[1] + 0.016, at[2] * 0.55];
    const out = i % 2 ? 0.002 - 0.026 * hole(i, k) : 0.018 + 0.007 * Math.sin(i * 1.9 + k * 4);
    return [at[0] + n[0] * out, at[1] + n[1] * out, at[2] + n[2] * out];
  }).reverse()), (p, n, r, col) => { const i = COLS - 1 - col; return warmed(waxen(p, n, r === under ? 0.6 : i % 2 ? 0.22 + 0.36 * hole(i, rows[r]!) : -0.09), p); }, { tips: "none" });
}
/** What hangs from its edge, at the ends of ropes. */
export const CAPE_DRIPS = ([[4, 0.13], [6, 0.075], [8, 0.14], [12, 0.12], [30, 0.075], [28, 0.14], [26, 0.12], [20, 0.09], [14, 0.085]] as const)
  .map(([i, long]) => { const { at, n } = flows(i, 0.97); return { bone: "chest", at: [at[0] + n[0] * 0.006, at[1], at[2] + n[2] * 0.006] as Vec3, into: [at[0] - n[0] * 0.04, at[1] - n[1] * 0.04 + 0.01, at[2] - n[2] * 0.04] as Vec3, long, r: long > 0.09 ? 0.0095 : 0.0075 }; });
