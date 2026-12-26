import { blend, type PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, smooth } from "../../arena/creatures/rig";
import { clouds, IVORY, type Knot, rod } from "./cloche-paint";
import type { Place } from "./terror-kit";

/** Its two rows of porcelain. Those above are fangs that hang and curve inwards, those below are leaves with knuckles between them; no two are alike. */

const ivory = (seed: number, warm: number) => (p: Vec3, n: Vec3, along: number): Rgb => {
  let c = blend(IVORY.root, IVORY.stain, smooth(0, 0.2, along));
  c = blend(c, IVORY.body, smooth(0.12, 0.62, along) * (0.75 + 0.5 * (clouds(p, 0.018, seed) - 0.5)));
  c = blend(c, IVORY.tip, smooth(0.45, 0.95, along) * 0.85);
  // Turned away from the moon they fall into shade, and those near the fire take some of its warmth.
  c = blend(c, IVORY.shade, 0.62 * smooth(0.25, -0.75, n[0] * -0.35 + n[1] * 0.3 + n[2] * 0.6));
  return scale(blend(c, IVORY.stain, warm * 0.5), 1 - 0.3 * warm);
};

/** [how far round, how long, half as wide as, how far it leans aside] */
type Tooth = readonly [a: number, long: number, wide: number, lean: number];
const ABOVE: readonly Tooth[] = [
  [-1.66, 0.056, 0.019, 0.1], [-1.3, 0.05, 0.02, -0.12], [-1.0, 0.07, 0.02, 0.08], [-0.72, 0.09, 0.0225, 0.06], [-0.44, 0.058, 0.0215, -0.1], [-0.18, 0.064, 0.021, 0.12],
  [0.07, 0.08, 0.0235, -0.04], [0.33, 0.055, 0.021, 0.1], [0.57, 0.063, 0.02, -0.08], [0.8, 0.086, 0.0225, -0.1], [1.07, 0.062, 0.0195, 0.14], [1.38, 0.052, 0.02, 0], [1.7, 0.057, 0.018, -0.1],
];
const BELOW: readonly Tooth[] = [
  [-1.85, 0.06, 0.019, 0.1], [-1.52, 0.072, 0.02, 0], [-1.22, 0.052, 0.019, -0.1], [-0.93, 0.078, 0.021, 0.06], [-0.6, 0.066, 0.02, -0.05], [-0.33, 0.03, 0.021, 0], [-0.08, 0.034, 0.024, 0.1],
  [0.2, 0.062, 0.02, 0.05], [0.44, 0.05, 0.021, -0.06], [0.67, 0.034, 0.02, 0], [0.9, 0.08, 0.0225, 0.06], [1.18, 0.045, 0.02, 0.1], [1.45, 0.068, 0.02, -0.08], [1.76, 0.07, 0.019, 0.04],
];

function tooth(mesh: PaintMesh, at: Place, [a, long, wide, lean]: Tooth, way: 1 | -1, r: number, y: number, hook: number, leaf: number, seed: number): void {
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const stub = long < 0.036;
  const shape = stub ? [[-0.12, 0.8], [0.35, 1], [0.8, 0.62], [1, 0.08]] : [[-0.1, 0.74], [0.26, 0.86 + leaf], [0.66, 0.56 + leaf * 0.7], [1, 0.02]];
  const line = shape.map(([k, w]): Knot => {
    const [out, side] = [r - hook * k! * k! + 0.004 * Math.sin(k! * 3), lean * long * k! * k!];
    return [s * out + c * side, y + way * long * k!, c * out - s * side, wide * w!, wide * w! * 0.66];
  });
  rod(mesh, line, [s, 0, c], ivory(seed, way > 0 ? 0.1 + 0.5 * smooth(1, 2, Math.abs(a)) : 0.55 * smooth(1, 1.9, Math.abs(a))), 5, at);
}
export const biting = (dome: PaintMesh, onLid: Place): void => ABOVE.forEach((one, i) => tooth(dome, onLid, one, -1, 0.288, 0.004, lerp(0.012, 0.04, one[1] / 0.09), 0, i));
export const waiting = (plate: PaintMesh): void => BELOW.forEach((one, i) => tooth(plate, (x, y, z) => [x, y, z], one, 1, 0.254, 0.402, 0.006, 0.16, i + 20));
