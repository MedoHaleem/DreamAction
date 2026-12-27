import { cross, norm, type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { fin, type Lay, plate, row, tube } from "../creatures/leviathan-body";
import { plus } from "./bridge-iron";

/** A piece of the Leviathan that lies still along a way: over steps, round a wall, out of the river and into it again. */

/** The measure of its body where it no longer changes; so far down from the head all of it is as thick as its middle. */
const [MIDDLE, WIDE] = [9, 0.8];
/** `size` is half its width at a share of its way, `back` where its back points. */
export function coilAlong(mesh: PaintMesh, points: readonly Vec3[], size: (k: number) => number, back: (k: number) => Vec3, { fins = true, piece = 0.8 } = {}): void {
  const runs = [0];
  // A smooth line through the points.
  const curve = (t: number): Vec3 => {
    const i = Math.min(points.length - 2, Math.floor(t));
    const f = t - i;
    const p = (n: number): Vec3 => points[Math.max(0, Math.min(points.length - 1, n))]!;
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    return ([0, 1, 2] as const).map((n) => 0.5 * (2 * b[n]! + (c[n]! - a[n]!) * f + (2 * a[n]! - 5 * b[n]! + 4 * c[n]! - d[n]!) * f * f + (3 * b[n]! - a[n]! - 3 * c[n]! + d[n]!) * f ** 3)) as unknown as Vec3;
  };
  const fine = 24 * (points.length - 1);
  const line = Array.from({ length: fine + 1 }, (_, i) => curve((i / fine) * (points.length - 1)));
  for (let i = 1; i <= fine; i++) runs.push(runs[i - 1]! + Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1], line[i]![2] - line[i - 1]![2]));
  const long = runs[fine]!;
  const at = (s: number): Vec3 => {
    if (s <= 0) return plus(line[0]!, norm(plus(line[1]!, line[0]!, -1)), s);
    let i = 1;
    while (i < fine && runs[i]! < s) i++;
    const k = (s - runs[i - 1]!) / Math.max(1e-6, runs[i]! - runs[i - 1]!);
    return plus(line[i - 1]!, plus(line[i]!, line[i - 1]!, -1), k);
  };
  const lay: Lay = (down, left, front) => {
    const s = down - MIDDLE;
    const share = Math.max(0, Math.min(1, s / long));
    const [p, up] = [at(s), back(share)];
    const way = norm(plus(at(s + 0.1), at(s - 0.1), -1));
    const side = norm(cross(way, up));
    const spine = cross(side, way);
    const k = size(share) / WIDE;
    return plus(plus(p, side, left * k), spine, -front * k);
  };
  const pieces = Math.round(long / piece);
  for (let i = 0; i < pieces; i++) {
    const from = MIDDLE + (i * long) / pieces;
    const step = long / pieces;
    tube(mesh, lay, from, from + step, 1);
    plate(mesh, lay, from, from + step * 0.5, i * 2);
    plate(mesh, lay, from + step * 0.5, from + step, i * 2 + 1);
    row(mesh, lay, from + step * 0.24, step * 0.62, 7, true, i * 2 + 4, 1.4);
    row(mesh, lay, from + step * 0.74, step * 0.62, 7, false, i * 2 + 5, 1.4);
    if (fins) fin(mesh, lay, from, from + step * 0.95, 0, 0.5 + (i % 2) * 0.12, 0.92, i, 0.1);
  }
}
