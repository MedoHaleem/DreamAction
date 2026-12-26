import { type Look, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { loft, ring, smooth } from "../../arena/creatures/rig";
import { wrap } from "./tallow-wax";
import { mix, paint, place, sheet, T, tube, TURN } from "./terror-kit";

/** What Weeping Tallow throws and leaves behind, each modelled once: nothing here is a bare box. */

export const wax = { light: paint("#e2e0bc"), mid: paint("#bfc09a"), dark: paint("#8a8a64"), deep: paint("#5a563c") } as const;
export const cold = { light: paint("#eef0f2"), mid: paint("#cfd6dc"), crack: paint("#4b4a55") } as const;

/** An uneven round, as wax runs: `k` is its size, `seed` its shape. */
const run = (k: number, y: number, count: number, seed: number): Vec3[] =>
  Array.from({ length: count }, (_, i) => { const a = (i / count) * TURN; const o = k * (0.9 + 0.07 * Math.sin(a * 3 + seed) + 0.05 * Math.sin(a * 7 + seed * 2)); return [Math.sin(a) * o, y, Math.cos(a) * o]; });

/** A lump of molten wax: hot, with skins of paler wax swimming on it, and drawn out behind into a tail that breaks up. It flies with its thick end first. */
export function lump(): PaintMesh {
  const mesh = new PaintMesh();
  const rows = [[-0.235, 0.05], [-0.2, 0.125], [-0.12, 0.195], [-0.01, 0.215], [0.1, 0.175], [0.22, 0.1], [0.38, 0.045], [0.56, 0.02], [0.7, 0.004]] as const;
  wrap(mesh, rows.map(([y, r], n) => Array.from({ length: 12 }, (_, i): Vec3 => { const a = (i / 12) * TURN; const o = r * (1 + 0.09 * Math.sin(a * 3 + n * 0.8) + 0.05 * Math.sin(a * 5 - n)); return [Math.sin(a) * o, y, Math.cos(a) * o]; })),
    ([x, y, z]) => {
      const swims = Math.sin(x * 17 + 2 * Math.sin(y * 11)) + Math.sin(z * 19 + y * 13);
      return mix(T.ember.color, wax.light.color, 0.85 * smooth(0.45, 1.05, swims));
    }, { glow: 0.9 });
  return mesh;
}
/** A drop on its way: round in front, pointed behind. */
export function drop(look: Look): PaintMesh {
  const mesh = new PaintMesh();
  loft(mesh, ([[-1, 0.35], [-0.6, 0.85], [0, 0.9], [0.9, 0.4], [2, 0.03]] as const).map(([y, r]) => ring([0, y, 0], r, r, 6)), () => look);
  return mesh;
}
/** A flat splash, a metre in radius. */
export function splash(look: Look, edge: Look, seed: number): PaintMesh {
  const mesh = new PaintMesh();
  loft(mesh, [run(1, 0, 13, seed), run(0.86, 0.02, 13, seed), run(0.4, 0.024, 13, seed)], (r) => (r === 0 ? edge : look), "last");
  return mesh;
}
/** The outline of a splash, a metre in radius: where it will land, or how far it broke. */
export function outline(look: Look): PaintMesh {
  const mesh = new PaintMesh();
  const row = (k: number, y: number): Vec3[] => { const all = run(k, y, 30, 1); return [...all, all[0]!]; };
  sheet(mesh, [row(1.11, 0), row(1.05, 0.02), row(0.97, 0)], look);
  return mesh;
}
/** A thread of smoke a metre high: it leaves the wick thin, winds, widens and frays out. */
export function wisp(): PaintMesh {
  const mesh = new PaintMesh();
  const count = 20;
  const points = Array.from({ length: count }, (_, i): Vec3 => { const k = i / (count - 1); const a = 13 * k ** 0.8; return [Math.sin(a) * 0.13 * k, k, Math.cos(a * 0.8) * 0.11 * k]; });
  tube(mesh, points, points.map(([, k]) => 0.006 + 0.03 * k * (1 - k ** 5)), (r) => (r % 3 ? T.linenDark : T.linen), 5, 0.45);
  return mesh;
}
/** What it leaves, a metre in radius: a flat cake, and the plates that stand up as it sets. */
export function cake(): PaintMesh {
  const mesh = new PaintMesh();
  loft(mesh, [run(1, 0.004, 26, 3), run(0.95, 0.03, 26, 3), run(0.86, 0.04, 26, 3), run(0.5, 0.034, 26, 5)], (r, i) => (r === 0 ? wax.dark : r === 1 ? wax.light : (i * 5 + r) % 7 < 3 ? wax.mid : wax.light), "last");
  return mesh;
}
export function plates(): PaintMesh {
  const mesh = new PaintMesh();
  for (let i = 0; i < 17; i++) {
    const [a, far] = [i * 2.4, 0.84 * Math.sqrt((i + 0.6) / 17)];
    const at = place([Math.sin(a) * far, 0.03, Math.cos(a) * far], [0.32 * Math.sin(i * 5), a, 0.3 * Math.cos(i * 3)]);
    const flake = Array.from({ length: 6 }, (_, n) => { const r = 0.14 + 0.045 * Math.sin(n * 3 + i); return at(Math.sin((n / 6) * TURN) * r, 0.012, Math.cos((n / 6) * TURN) * r); });
    loft(mesh, [flake.map(([x, y, z]): Vec3 => [x, y - 0.035, z]), flake], (r) => (r ? (i % 3 ? wax.light : wax.mid) : wax.deep), "last");
  }
  return mesh;
}
/** A piece of him, once he is cold: a curved shell with a sharp edge. */
export function shard(): PaintMesh {
  const mesh = new PaintMesh();
  const shell = (out: number): Vec3[] => [[-0.5, -0.8], [0.35, -1], [0.75, -0.1], [0.3, 0.9], [-0.45, 0.6], [-0.8, -0.1]].map(([x, y]) => [x!, y!, out - 0.35 * x! * x! - 0.1 * y! * y!]);
  loft(mesh, [shell(-0.12), shell(0.12)], (r, i) => (r ? cold.light : i % 2 ? cold.mid : wax.mid));
  return mesh;
}
