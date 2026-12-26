import { cross, hex, norm, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Bone, Part } from "../../arena/creatures/rig";
import { onHead } from "../creatures/wrongname-shape";

/** What opens beneath the name as he bends over the man: the underside of the box is a flap, with a fire behind it and teeth of torn card, no two alike. */

/** In centimetres from the middle of his head: half its width, its underside, and its front. */
const [WIDE, LOW, FRONT] = [24, -34, 28];
export const JAW: readonly Bone[] = [{ name: "jaw", parent: "b-head", at: onHead([0, LOW, -2]) }, { name: "maw", parent: "b-head", at: onHead([0, LOW + 1, FRONT - 4]) }];

const [CARD, EDGE, TIP, ROOT] = [hex("#1f1636"), hex("#523b7a"), hex("#ffe2b4"), hex("#c2441c")];
/** Bright by itself in his dark, where `glow` is 1 or more. */
function block(mesh: PaintMesh, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], [z0, z1]: readonly [number, number], colors: readonly [low: Rgb, high: Rgb], glow: number): void {
  const id = mesh.freshId();
  const at = (i: number, high: boolean): Vec3 => {
    return onHead([[x0, x1, x1, x0][i % 4]!, high ? y1 : y0, [z1, z1, z0, z0][i % 4]!]);
  };
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, color: Rgb): void => mesh.quad(a, b, c, d, { color, glow, id });
  const mean = colors[0].map((v, i) => (v + colors[1][i]!) / 2) as unknown as Rgb;
  for (let i = 0; i < 4; i++) quad(at(i, false), at(i + 1, false), at(i + 1, true), at(i, true), mean);
  quad(at(0, true), at(1, true), at(2, true), at(3, true), colors[1]);
  quad(at(3, false), at(2, false), at(1, false), at(0, false), colors[0]);
}
/** Every tooth is a splinter: where it stands, how wide and how long it is, and how far its tip leans. */
const UPPER = [[-21, 6, 16, 2], [-15, 5, 10, -1], [-10, 6, 14, 1], [-4, 5, 9, -1], [1, 6, 13, 2], [7, 5, 10, -1], [12, 6, 15, -2], [17, 5, 11, 1]] as const;
const LOWER = [[-19, 5, 12, -1], [-13, 6, 15, 1], [-6, 5, 9, 1], [-1, 6, 14, -2], [5, 5, 10, 1], [10, 5, 12, 1], [15, 6, 14, -1]] as const;
function tooth(mesh: PaintMesh, [x, wide, long, leans]: readonly [number, number, number, number], root: number, way: 1 | -1, z: number): void {
  const id = mesh.freshId();
  const tip = onHead([x + wide / 2 + leans, root + way * long, z + 1.5]);
  const foot = ([[0, 3], [wide, 3], [wide, -3], [0, -3]] as const).map(([u, w]) => onHead([x + u, root, z + w]));
  foot.forEach((a, i) => {
    const b = foot[(i + 1) % 4]!;
    const [p, q] = way < 0 ? [b, a] : [a, b];
    const n = norm(cross([q[0] - p[0], q[1] - p[1], q[2] - p[2]], [tip[0] - p[0], tip[1] - p[1], tip[2] - p[2]]));
    for (const [at, color] of [[p, ROOT], [q, ROOT], [tip, TIP]] as const) mesh.vertex(at, n, { color, glow: 1, id });
  });
}
export function jawParts(): Part[] {
  const [flap, fire, teeth, under] = [new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh()];
  block(flap, [-WIDE + 1, WIDE - 1], [LOW - 8, LOW - 1], [-2, FRONT], [CARD, CARD], 0.78);
  block(flap, [-WIDE, WIDE], [LOW - 9, LOW], [FRONT - 5, FRONT + 1.5], [EDGE, EDGE], 0.78);
  // Its inside shines with what burns above it, and so does the underside of the box.
  block(flap, [-WIDE + 7, WIDE - 7], [LOW - 1, LOW - 0.6], [2, FRONT - 13], [hex("#8c1a08"), hex("#8c1a08")], 1.05);
  block(fire, [-WIDE + 6, WIDE - 6], [LOW - 1, LOW], [0, FRONT - 7], [hex("#e8380e"), hex("#e8380e")], 1.25);
  // Its cheeks: they stand in the box as long as it is shut.
  for (const side of [-1, 1]) block(flap, side < 0 ? [-WIDE + 2, -WIDE + 6] : [WIDE - 6, WIDE - 2], [LOW - 8, LOW + 24], [2, FRONT - 4], [CARD, CARD], 0.78);
  for (const one of UPPER) tooth(teeth, one, LOW + 1, -1, FRONT - 6);
  for (const one of LOWER) tooth(under, one, LOW - 1, 1, FRONT - 9);
  return [{ bone: "jaw", mesh: flap }, { bone: "maw", mesh: fire }, { bone: "maw", mesh: teeth }, { bone: "jaw", mesh: under }];
}
