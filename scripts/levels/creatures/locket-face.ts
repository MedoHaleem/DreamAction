import { blend, cross, FINE_STROKES, hex, norm, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Part, smooth } from "../../arena/creatures/rig";
import { FRAME, warm } from "./locket-case";
import { CORNERS, FACETS } from "./locket-portrait";
import { piece } from "./opera-chamber";

/** The woman in the locket: her painted picture, swollen out of its canvas. Her head hangs on a bone of its own, and the canvas about it stretches after her. */

const bell = (x: number, y: number, cx: number, cy: number, w: number, h: number): number => Math.exp(-(((x - cx) / w) ** 2) - ((y - cy) / h) ** 2);
const ball = (x: number, y: number, cx: number, cy: number, w: number, h: number): number => Math.sqrt(Math.max(0, 1 - ((x - cx) / w) ** 2 - ((y - cy) / h) ** 2));
/** How far a place in the picture stands out, x and y in millimetres from its middle, in metres. */
function depth(x: number, y: number): number {
  const head = Math.max(0.055 * ball(x, y, 0, 195, 186, 158), 0.075 * ball(x, y, 27, 140, 118, 178));
  const nose = 0.03 * bell(x, y, 42, 92, 13, 22) + 0.016 * bell(x, y, 38, 135, 10, 34);
  const sockets = 0.01 * (bell(x, y, -24, 143, 24, 13) + bell(x, y, 82, 143, 22, 13));
  const lips = 0.008 * bell(x, y, 39, 42, 26, 12) + 0.008 * bell(x, y, 33, -4, 28, 16);
  const bust = 0.045 * ball(x, y, 0, -190, 290, 250) + 0.012 * bell(x, y, 10, -60, 60, 60);
  return Math.max(head + nose - sockets + lips, bust);
}
/** How much of a place goes with her head: the wall behind it stays. */
const goes = ([x, y]: Vec3): number => {
  const [u, v] = [x * 1000, (y - FRAME) * 1000];
  return smooth(1.18, 0.86, Math.hypot(u / 186, (v - 170) / 182)) * smooth(-60, 20, v);
};

export function faceParts(list: Part[]): void {
  const mesh = piece(list, "case", "sculpt", (p) => ({ bone: "face", share: goes(p) }));
  const corners = CORNERS.trim().split(/\s+/).map((one) => {
    const [x, y, color] = one.split(",") as [string, string, string];
    return { u: Number(x), v: Number(y), color: hex(`#${color}`) };
  });
  const at = corners.map(({ u, v }): Vec3 => [u / 1000, FRAME + v / 1000, 0.056 + depth(u, v)]);
  const facets = FACETS.trim().split(/\s+/).map((one) => one.split(",").map(Number) as [number, number, number]);
  const sums = at.map((): [number, number, number] => [0, 0, 0]);
  for (const [a, b, c] of facets) {
    const [p, q, r] = [at[a]!, at[b]!, at[c]!];
    const n = cross([q[0] - p[0], q[1] - p[1], q[2] - p[2]], [r[0] - p[0], r[1] - p[1], r[2] - p[2]]);
    for (const i of [a, b, c]) for (let k = 0; k < 3; k++) sums[i]![k]! += n[k]!;
  }
  // The painter has laid light and shade on her already: the night's own light bends over her only a third as much as her shape does.
  const normals = sums.map((s) => { const n = norm(s); return norm([n[0] * 0.35, n[1] * 0.35, n[2] * 0.35 + 0.65]); });
  // Varnish: a little warmer and brighter in the middle of the oval, brown towards its frame.
  const brown = hex("#4a3a26");
  const varnish = (color: Rgb, u: number, v: number): Rgb => scale(blend(warm(color, 0.8), brown, 0.45 * smooth(0.72, 1, Math.hypot(u / 313, v / 426))), 1.25);
  for (const facet of facets) for (const i of facet) mesh.vertex(at[i]!, normals[i]!, { color: varnish(corners[i]!.color, corners[i]!.u, corners[i]!.v), skin: Skin.plaster, map: FINE_STROKES });
}
