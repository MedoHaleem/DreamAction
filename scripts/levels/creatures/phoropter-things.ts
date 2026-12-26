import { type Look, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, loft } from "../../arena/creatures/rig";
import { brass, enamel, glass, lathed, steel, turned } from "./phoropter-shape";
import { paint, patch, T, TURN } from "./terror-kit";

/** Loose things of the Oculist's Rig: light and splinters. Each lies about 0, 0, 0 and looks along +z. */

const pale = paint("#fff3dc");
const circle = (r: number, z: number, n: number): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => [Math.cos((i / n) * TURN) * r, Math.sin((i / n) * TURN) * r, z]);

/** A ray one metre long and 1 across at its end: it comes out thin, and runs out in a point. */
export function ray(hot: boolean): PaintMesh {
  const mesh = new PaintMesh();
  loft(mesh, [circle(0.55, 0, 6), circle(1, 0.03, 6), circle(0.8, 0.6, 6), circle(0.25, 1, 6)], { ...(hot ? pale : T.ember), glow: hot ? 2.6 : 2 });
  return mesh;
}
/** Five threads of light wound about each other, one from every dark glass: a metre long, 1 across, two turns, running together at the end. */
export function strands(): PaintMesh {
  const mesh = new PaintMesh();
  const n = 34;
  for (let k = 0; k < 5; k++) {
    loft(mesh, Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n;
      const [a, r, thick] = [(k / 5) * TURN + u * 2 * TURN, 1 - 0.55 * u, 0.17 - 0.09 * u];
      return [0, 1, 2].map((c): Vec3 => [Math.cos(a) * r + Math.cos((c / 3) * TURN) * thick, Math.sin(a) * r + Math.sin((c / 3) * TURN) * thick, u]);
    }), { ...T.ember, glow: 2 });
  }
  return mesh;
}
/** A narrow ring of light, 1 in radius, seen from both sides. */
export function halo(glow: number, n = 32): PaintMesh {
  const mesh = new PaintMesh();
  const look = { ...T.ember, glow };
  const [a, b] = [circle(1, 0, n), circle(0.94, 0, n)];
  a.forEach((p, i) => mesh.twoSided(b[i]!, p, a[(i + 1) % n]!, b[(i + 1) % n]!, look));
  return mesh;
}
/** A low fence of light on a circle of 1, broken into arcs that taper off: made lower and lower, it is gone without a jump. */
export function glints(): PaintMesh {
  const mesh = new PaintMesh();
  const [arcs, n] = [9, 7];
  for (let k = 0; k < arcs; k++) {
    loft(mesh, Array.from({ length: n + 1 }, (_, i) => {
      const [a, thick] = [((k + (i / n) * 0.8) / arcs) * TURN, 0.03 + 0.97 * Math.sin((Math.PI * i) / n)];
      return ([[1.015, 0], [0.985, 0], [1, 1]] as const).map(([r, z]): Vec3 => { const wide = 1 + (r - 1) * thick; return [Math.cos(a) * wide, Math.sin(a) * wide, 0.04 + z * thick]; });
    }), { ...pale, glow: 2.2 });
  }
  return mesh;
}
/** A star of light with long and short points, 1 in radius. */
export function star(look: Look = { ...pale, glow: 2.6 }): PaintMesh {
  const mesh = new PaintMesh();
  const n = 16;
  const at = (i: number, z: number): Vec3 => { const r = i % 2 ? 0.13 : i % 4 ? 0.42 : i % 8 ? 0.72 : 1; return [Math.cos((i / n) * TURN) * r, Math.sin((i / n) * TURN) * r, z]; };
  for (let i = 0; i < n; i++) for (const z of [1, -1]) facet(mesh, [0, 0, 0.06 * z], at(z > 0 ? i : i + 1, 0), at(z > 0 ? i + 1 : i, 0), look);
  return mesh;
}
/** A splinter of a lens: a broken piece with a bright edge. */
export function splinter(): PaintMesh {
  const mesh = new PaintMesh();
  const edge = [[-0.5, -0.3], [0.1, -0.5], [0.55, 0.05], [0.15, 0.5], [-0.35, 0.25]] as const;
  loft(mesh, [-0.06, 0.06].map((z) => edge.map(([x, y]): Vec3 => [x, y, z])), (r, i) => (r === 0 && i < 5 ? glass(1) : glass(i % 2 ? 0.95 : 0.8)));
  return mesh;
}
/** A lens that has come off its carrier. */
export function lost(): PaintMesh {
  const mesh = new PaintMesh();
  turned(mesh, 0, 0, [[-0.05, 0.07], [-0.045, 0.092], [0.04, 0.092], [0.05, 0.078], [0.05, 0.066], [0.0, 0.055]], lathed(steel, "ckcfi", 14), 14, "none");
  for (const z of [1, -1]) patch(mesh, z > 0 ? circle(0.056, 0, 10) : circle(0.07, -0.049, 10).reverse(), glass(z > 0 ? 0.22 : 0.3));
  patch(mesh, [[-0.036, 0.004, 0.003], [-0.012, 0.022, 0.003], [-0.016, 0.036, 0.003], [-0.032, 0.026, 0.003]], glass(0.9));
  return mesh;
}
/** A cog from behind the great dial. */
export function cog(): PaintMesh {
  const mesh = new PaintMesh();
  const n = 20;
  loft(mesh, [-0.014, 0.014].map((z) => circle(1, z, n).map(([x, y], i): Vec3 => { const r = i % 2 ? 0.083 : 0.066; return [x * r, y * r, z]; })), (_, i) => brass(0.34 + 0.3 * (i % 2)));
  for (const z of [1, -1]) patch(mesh, z > 0 ? circle(0.022, 0.0145, 6) : circle(0.022, -0.0145, 6).reverse(), enamel(0));
  return mesh;
}
