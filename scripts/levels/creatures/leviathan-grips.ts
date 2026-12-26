import { JOINT_AT, loopAt } from "../../../src/levels/foes/leviathan";
import { blend, hex, type Look, PaintMesh, random, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, smooth } from "../../arena/creatures/rig";
import { away, C, fin, type Lay, plate, row, tube } from "./leviathan-body";

/**
 * The two loops of its body that hold on to the edge of the deck: out of the water, over the edge, and back down. In the middle,
 * where it bends the most, its hide has split, and the oil shows: that is where it is to be shot.
 */

const TAU = Math.PI * 2;
/** The part of its curve that is ever above the water, in metres down from its one end; and how much thinner it is than its neck. */
const [FROM, TO, THIN] = [2.2, 12.2, 0.66];
const LONG = ((): number => {
  let sum = 0;
  for (let i = 0; i < 60; i++) { const [a, b] = [loopAt(i / 60).p, loopAt((i + 1) / 60).p]; sum += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); }
  return sum;
})();
const lay: Lay = (down, left, front) => {
  const { p, left: l, belly } = loopAt(Math.max(0, Math.min(1, down / LONG)));
  return [0, 1, 2].map((n) => p[n]! + (l[n]! * left + belly[n]! * front) * THIN) as unknown as Vec3;
};
/** Everything is told in metres of its neck, whose girth below nine metres does not change any more. */
export function gripMesh(): PaintMesh {
  const mesh = new PaintMesh();
  const [from, to] = [FROM, Math.min(TO, LONG - 0.3)];
  tube(mesh, lay, from, to, 26);
  const many = 18;
  for (let i = 0; i < many; i++) plate(mesh, lay, lerp(from, to, i / many), lerp(from, to, (i + 1) / many), i + 20);
  let n = 0;
  for (let down = from + 0.2; down < to; down += 0.3) row(mesh, lay, down, 0.4, 8, n % 2 === 0, 200 + n++, 1.1);
  for (let down = from + 0.1, i = 0; down < to - 0.4; down += 0.36, i++) if (Math.abs(down - LONG / 2) > 0.55) fin(mesh, lay, down, down + 0.4, 0, 0.42 + (i % 3) * 0.1, 0.88, i + 300);
  return mesh;
}
/** The joint: a swelling of amber between torn lips of hide, told from its own middle. */
export function jointMesh(): PaintMesh {
  const mesh = new PaintMesh();
  const chance = random(77);
  const [r, n] = [0.36, 9];
  const rings = [[-0.75, 0.62], [-0.1, 1], [0.5, 0.82], [0.88, 0.42]] as const;
  // It looks up and in over the deck.
  const [up, out]: [Vec3, Vec3] = [[0, 0.83, 0.55], [0, -0.55, 0.83]];
  const at = (a: number, high: number, far: number): Vec3 => [0, 1, 2].map((k) => (up[k]! * high + out[k]! * Math.cos(a) * far + (k === 0 ? Math.sin(a) * far * 1.25 : 0)) * r) as unknown as Vec3;
  const points = rings.map(([high, far], k) => Array.from({ length: n }, (_, i) => at(((i + k * 0.5) / n) * TAU, high, far * (0.94 + chance() * 0.12))));
  const amber = (k: number): Look => ({ color: blend(hex("#ffb02e"), hex("#ffd070"), k), glow: 0.9 + k * 0.5, id: 42 });
  points.slice(0, -1).forEach((ring, k) => ring.forEach((p, i) => {
    const [q, next] = [ring[(i + 1) % n]!, points[k + 1]!];
    away(mesh, [0, 0, 0], p, q, next[i]!, amber(k * 0.25 + (i % 3) * 0.1));
    away(mesh, [0, 0, 0], q, next[(i + 1) % n]!, next[i]!, amber(k * 0.25 + 0.1));
  }));
  const top = points[points.length - 1]!;
  top.forEach((p, i) => away(mesh, [0, 0, 0], p, top[(i + 1) % n]!, at(0, 1.02, 0), amber(0.9)));
  // The lips: ragged tongues of hide that have been pressed apart.
  for (let i = 0; i < 11; i++) {
    const [a, wide] = [(i / 11) * TAU, 0.34];
    const long = 0.35 + chance() * 0.3;
    const [p, q, tip, back] = [at(a - wide, -0.85, 1.28), at(a + wide, -0.85, 1.28), at(a, -0.85 + long * 1.8, 1.16), at(a, -0.9, 0.7)];
    away(mesh, [0, 0, 0], p, q, tip, { color: blend(C.scale[i % 4]!, C.deep, 0.3), id: 4 + i });
    away(mesh, at(a, 0.2, 2.5), p, tip, back, { color: C.finDark, id: 60 });
    away(mesh, at(a, 0.2, 2.5), q, tip, back, { color: C.finDark, id: 60 });
  }
  return mesh;
}
export const JOINT: Vec3 = JOINT_AT as Vec3;
/** How far it squirms, for a loop that is tight on the deck. */
export const squirms = (time: number, i: number): number => 0.05 * Math.sin(time * 2.1 + i * 2) + 0.03 * smooth(0.6, 1, Math.sin(time * 0.9 + i));
