import { PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { C, dice, type Flat, type Surface } from "./marionette-forms";
import { facet, lerp } from "./rig";

/** The cracks that open in the Marionette as it breaks down, redder than the hole in its head, which is the place to shoot at. None is there at first. */

/** From where it starts to its tip; half as wide as it gets, in metres; and how worn it is when it starts and when it is all there. */
export interface Crack { way: readonly Flat[]; wide: number; opens: readonly [number, number] }

/** Longest piece of a crack: it runs over the surface piece by piece, and never straight. */
const PIECE = 0.05;

export function cracks(on: Surface, list: readonly Crack[], proud: number): PaintMesh {
  const mesh = new PaintMesh();
  list.forEach(({ way, wide, opens }, n) => {
    const points: Flat[] = [way[0]!];
    way.slice(1).forEach(([x, y], i) => {
      const [a, b] = way[i]!;
      const long = Math.hypot(x - a, y - b);
      const steps = Math.max(1, Math.round(long / PIECE));
      for (let k = 1; k <= steps; k++) {
        const off = k === steps ? 0 : (dice(i, k, n + 5) - 0.5) * 0.4 * PIECE;
        points.push([lerp(a, x, k / steps) - ((y - b) / long) * off, lerp(b, y, k / steps) + ((x - a) / long) * off]);
      }
    });
    const last = points.length - 1;
    // Where the surface has ended beside a crack, it lies as far out as in its middle.
    const stand = ([x, y]: Flat, middle: Flat, out: number): Vec3 => {
      const z = [on(x, y), on(...middle)].find(Number.isFinite);
      if (z === undefined) throw new Error(`A crack leaves the surface at ${middle.join()}`);
      return [x, y, z + out];
    };
    // A dark bed, and the light in it.
    for (const [much, out, color] of [[1.6, proud, C.crack], [1, proud + 0.004, C.glow]] as const) {
      const edge = points.map((p, i): [Vec3, Vec3] => {
        const [a, b] = [points[Math.max(0, i - 1)]!, points[Math.min(last, i + 1)]!];
        const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const w = much * wide * (i === last ? 0.05 : (0.55 + 0.45 * Math.sin((Math.PI * (i + 1)) / (last + 1))) * (0.7 + 0.6 * dice(i, n, 9)));
        const [sx, sy] = [(-(b[1] - a[1]) / long) * w, ((b[0] - a[0]) / long) * w];
        return [stand([p[0] + sx, p[1] + sy], p, out), stand([p[0] - sx, p[1] - sy], p, out)];
      });
      for (let i = 0; i < last; i++) {
        const [[a, b], [c, d]] = [edge[i]!, edge[i + 1]!];
        const look = { color, glow: lerp(opens[0], opens[1], i / last) };
        facet(mesh, a, b, d, look);
        facet(mesh, a, d, c, look);
      }
    }
  });
  return mesh;
}
