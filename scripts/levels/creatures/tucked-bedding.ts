import { type Look, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, loft, type Part, smooth } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { paint, sheet, SIDES, TURN } from "./terror-kit";

/** What lies on the Tucked-In: a thick mattress with the hollow of whoever slept there, a full pillow, and a cover that hangs over the sides. */

/** Linen from the bottom of a fold to its crest: near enough to each other that they run together. */
const LINEN = ["#7d7a70", "#928f83", "#a5a295", "#b7b4a6", "#c6c3b5"].map((one) => paint(one, Skin.awning));
const lit = (k: number): Look => LINEN[Math.min(4, Math.max(0, Math.round(k * 4)))]!;

/** A box whose corners are drawn in: `n` places round it, `x` and `z` wide. */
const pad = (n: number, x: number, z: number, hard: number): [number, number][] => Array.from({ length: n }, (_, i) => {
  const w = ((i + 0.5) / n) * TURN;
  const [s, c] = [Math.sin(w), Math.cos(w)];
  const r = (Math.abs(s) ** hard + Math.abs(c) ** hard) ** (-1 / hard);
  return [s * r * x, c * r * z];
});

export function bedding(list: Part[]): void {
  const mattress = piece(list, "bed");
  // Its sides bulge between the seams above and below, and it fills the frame from board to board.
  const rows = [[1.1, 0.965], [1.135, 1], [1.21, 1.012], [1.285, 1], [1.325, 0.965], [1.342, 0.86], [1.338, 0.5]] as const;
  loft(mattress, rows.map(([y, wide], r) => pad(20, 0.53 * wide, 0.9 * (r < 5 ? 1 - (1 - wide) * 0.5 : wide), 11).map(([x, z], i): Vec3 => {
    const lies = Math.exp(-((x * 3.6) ** 2)) * smooth(0.85, 0.5, z) * smooth(-0.9, -0.6, z);
    return [x, y + (r > 3 ? 0.007 * Math.sin(i * 2.1 + r) - 0.03 * lies : 0.004 * Math.sin(i * 1.7)), z];
  })), (r, i) => (r === 0 ? LINEN[1]! : lit(0.5 + 0.07 * r + 0.12 * Math.sin(i * 1.9 + r))), "last");

  const pillow = piece(list, "pillow");
  const [px, pz] = [-0.13, 0.665];
  loft(pillow, [[1.325, 0.8], [1.352, 0.98], [1.392, 1], [1.438, 0.84], [1.466, 0.52]].map(([y, wide], r) => pad(16, 0.33 * wide!, 0.195 * wide!, 3).map(([x, z], i): Vec3 => {
    // Four corners pulled out, and a dent where the head was.
    const corner = 1 + 0.1 * Math.abs(Math.sin(((i + 0.5) / 8) * TURN)) ** 3 * (r === 1 || r === 2 ? 1 : 0);
    const dent = 0.035 * Math.exp(-(((x - 0.03) / 0.13) ** 2) - (z / 0.1) ** 2);
    return [px + x * corner, y! - dent + 0.006 * Math.sin(i * 1.7 + r), pz + z * corner];
  })), (r, i) => (r === 0 ? LINEN[1]! : lit(0.72 + 0.08 * r + 0.13 * Math.sin(i * 2.3 + r))), "last");

  // The cover: thrown back from the pillow, lying in long folds across the bed, and falling over both rails.
  const cols = 15;
  const wave = (i: number): number => Math.sin(i * 1.5 + 0.4) + 0.55 * Math.sin(i * 0.77 + 2) + 0.3 * Math.sin(i * 2.6);
  const back = (i: number, k: number): number => 0.3 - (i / (cols - 1)) * 1.14 + 0.05 * k * Math.sin(k * 3 + 1) * (1 - i / cols);
  const over = (u: number, i: number): Vec3 => [u * 0.548, 1.367 + 0.036 * Math.exp(-(((i - 0.8) / 1.1) ** 2)) + 0.011 * wave(i + 1.2 * u) - 0.028 * u ** 6, back(i, u)];
  const across = [-1, -0.88, -0.45, 0, 0.45, 0.88, 1];
  sheetOnce(piece(list, "bed"), across.map((u) => Array.from({ length: cols }, (_, i) => over(u, i))), (_, i) => lit(0.62 + 0.2 * wave(i + 0.5)));
  for (const s of SIDES) {
    const side = piece(list, `drape${s}`, "plain", ([, y]) => ({ bone: "bed", share: smooth(1.14, 1.33, y) }));
    // It hangs lowest where most of it was thrown over: towards the head on its right, near the foot on its left.
    const long = (i: number): number => 0.3 + 0.2 * Math.exp(-(((i - (s < 0 ? 2 : 10)) / 2.4) ** 2)) + 0.05 * Math.sin(i * 0.9 + s) + (i === 0 || i === cols - 1 ? -0.03 : 0);
    const fall = [0, 0.1, 0.4, 0.72, 1];
    sheet(side, fall.map((k, r) => Array.from({ length: cols }, (_, i): Vec3 => {
      const [x, y, z] = over(s, i);
      if (r === 0) return [x, y, z];
      const deep = (0.008 + 0.024 * k) * wave(i * 1.05 + s + 0.5 * k);
      return [s * (0.602 + 0.02 * k + deep), y - 0.03 - k * long(i), z + 0.02 * k * Math.sin(i * 0.8 + s) + 0.012 * k * wave(i + 3)];
    })), (r, i) => lit(0.5 + 0.27 * wave((i + 0.5) * 1.05 + s + 0.12 * r) - 0.05 * r), LINEN[0]);
  }
}

/** Cloth of which only the upper side is ever seen. */
function sheetOnce(mesh: Parameters<typeof sheet>[0], rows: readonly (readonly Vec3[])[], look: (row: number, column: number) => Look): void {
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i + 1 < rows[r]!.length; i++) {
    const [a, b, c, d] = [rows[r]![i]!, rows[r + 1]![i]!, rows[r + 1]![i + 1]!, rows[r]![i + 1]!];
    facet(mesh, a, b, c, look(r, i));
    facet(mesh, a, c, d, look(r, i));
  }
}
