import { cross, norm, type Look, type PaintMesh, random, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, loft } from "../../arena/creatures/rig";
import { paint, TURN } from "./terror-kit";

/** The iron of Latch-Jaw, forged by hand: straps, plates, nails, the pins of its hinges, a keyhole and the key. */

/** The keyhole, and which way the key sticks out of it: aslant, so that its bow is a ring from the front
 * as from either side while the door stands ajar. */
export const HOLE: Vec3 = [0.175, 1.066, 0.155];
export const KEY_WAY: Vec3 = norm([-0.66, 0.02, 0.75]);

export const tones = (...colors: string[]): Look[] => colors.map((color) => paint(color));
export const iron = tones("#121110", "#222120", "#2f2d2b", "#45423e", "#726b62");
export const bronze = tones("#1f1812", "#3a2d20", "#4b3827", "#7d5a38");
const amber = tones("#b9660f", "#e8932a", "#ffb02e", "#ffd268", "#fff0b4");
export const pit = paint("#0d080b");

/** Makes what was built since `from` lighter or darker by its place, corner by corner, so that one shade runs into the next. */
export function toned(mesh: PaintMesh, from: number, by: (x: number, y: number, z: number) => number | Vec3): void {
  const { data } = mesh;
  for (let i = from; i < data.length; i += 14) {
    const k = by(data[i]!, data[i + 1]!, data[i + 2]!);
    for (let n = 0; n < 3; n++) data[i + 6 + n]! *= typeof k === "number" ? k : k[n]!;
  }
}
/** Hammered, and rusted here and there: red where it is thickest. */
const forged = (seed: number) => (x: number, y: number, z: number): Vec3 => {
  const k = 1 + 0.3 * Math.sin(x * 47 + seed) * Math.sin(y * 71 + z * 90 + seed * 2);
  const red = Math.max(0, Math.sin(x * 13.1 + seed * 2.3) * Math.sin(y * 19 + x * 7 + seed)) ** 2;
  return [k * (1 + 1.5 * red), k * (1 + 0.45 * red), k * (1 + 0.1 * red)];
};

/** A strap of iron along x, forged by hand: `line` is [x, half its height]. */
export function strap(mesh: PaintMesh, y: number, line: readonly (readonly [number, number])[], z: number, thick: number, seed: number): void {
  const [dice, from] = [random(seed), mesh.data.length];
  loft(mesh, line.map(([x, h]) => {
    const [up, down, out] = [h + 0.003 * dice(), -h - 0.003 * dice(), z + thick + 0.002 * dice()];
    const cut = Math.min(0.009, h * 0.5);
    return ([[up, z], [up, out - 0.006], [up - cut, out], [down + cut, out], [down, out - 0.006], [down, z]] as const).map(([v, o]): Vec3 => [x, y + v, o]);
  }), (_, side) => (side === 1 ? iron[4]! : side === 3 ? iron[1]! : side === 2 ? iron[2]! : iron[1]!));
  toned(mesh, from, forged(seed));
}
/** A forged nail with four faces, the upper ones in the light. */
export function nail(mesh: PaintMesh, [x, y, z]: Vec3, r: number, metal: readonly Look[] = iron): void {
  const foot = [[r, 0], [0, r], [-r, 0], [0, -r]].map(([dx, dy]): Vec3 => [x + dx!, y + dy!, z]);
  const n = metal.length - 1;
  foot.forEach((p, i) => facet(mesh, p, foot[(i + 1) % 4]!, [x, y, z + r * 0.8], metal[[n - 1, n, 1, 0][i]!]!));
}
/** A plate with a bevelled edge and a chewed outline: `wide` and `high` are half its size. */
export function plate(mesh: PaintMesh, [x, y, z]: Vec3, wide: number, high: number, thick: number, metal: readonly Look[], seed: number, chew = 0.003): void {
  const [dice, from] = [random(seed), mesh.data.length];
  const line = [[-1, -1], [0.1, -1], [1, -1], [1, -0.25], [1, 0.4], [1, 1], [-0.2, 1], [-1, 1], [-1, 0.3], [-1, -0.4]].map(([u, v]) => [u! * wide + (dice() - 0.5) * 2 * chew, v! * high + (dice() - 0.5) * 2 * chew] as const);
  const row = (k: number, out: number): Vec3[] => line.map(([u, v]) => [x + u * (1 - k / wide), y + v * (1 - k / high), z + out]);
  const n = metal.length - 1;
  loft(mesh, [row(0, 0), row(0, thick - 0.005), row(0.008, thick)], (r, i) => (r === 0 ? metal[0]! : r === 1 ? metal[i >= 5 && i <= 7 ? n : i < 2 ? 0 : n - 1]! : metal[n - 1]!), "last");
  toned(mesh, from, forged(seed));
}
/** Three knuckles about an upright pin. */
export function barrel(mesh: PaintMesh, [x, y, z]: Vec3, r: number, high: number): void {
  const at = (h: number, k: number): Vec3[] => Array.from({ length: 6 }, (_, i) => [x + Math.sin((i / 6) * TURN) * r * k, y + h * high, z + Math.cos((i / 6) * TURN) * r * k]);
  loft(mesh, [at(-1.12, 0.5), at(-1, 1), at(-0.36, 1), at(-0.32, 0.78), at(-0.28, 1), at(0.3, 1), at(0.34, 0.78), at(0.38, 1), at(1, 1), at(1.12, 0.5)], (row, i) => iron[row % 3 === 2 ? 0 : i < 2 || i === 5 ? 3 : 1]!);
}

/** A round hole over a slit, and a worn lip about it. */
export function keyhole(mesh: PaintMesh, z: number): void {
  const line = [[-0.03, -0.092], [0.03, -0.092], [0.015, -0.022], [0.03, 0.004], [0.022, 0.03], [0, 0.04], [-0.022, 0.03], [-0.03, 0.004], [-0.015, -0.022]] as const;
  const row = (k: number, out: number): Vec3[] => line.map(([x, y]) => [HOLE[0] + x * k, HOLE[1] - 0.012 + (y + 0.012) * k, z + out]);
  const [wide, slim] = [row(1.28, 0), row(1, 0.003)];
  wide.forEach((p, i) => { const j = (i + 1) % 9; facet(mesh, p, wide[j]!, slim[j]!, bronze[3]!); facet(mesh, p, slim[j]!, slim[i]!, bronze[3]!); });
  slim.forEach((p, i) => facet(mesh, [HOLE[0], HOLE[1] - 0.012, z + 0.003], p, slim[(i + 1) % 9]!, pit));
}

/** From the keyhole to the middle of the key's bow. */
export const BOW = 0.186;
export function keyOf(mesh: PaintMesh): void {
  const side = norm(cross([0, 1, 0], KEY_WAY));
  const up = cross(KEY_WAY, side);
  // The bow is turned about the shaft, so that it is a ring from in front too.
  const [c, s] = [Math.cos(0.42), Math.sin(0.42)];
  const wide = [0, 1, 2].map((k) => up[k]! * c + side[k]! * s) as unknown as Vec3;
  const flat = cross(KEY_WAY, wide);
  const at = (far: number, a: number, b: number): Vec3 => [0, 1, 2].map((k) => HOLE[k]! + KEY_WAY[k]! * far + wide[k]! * a + flat[k]! * b) as unknown as Vec3;
  const lit = (n: number): Look => amber[Math.min(4, Math.max(0, n))]!;
  const turned = [[0.0, 0.013], [0.062, 0.013], [0.066, 0.021], [0.077, 0.023], [0.083, 0.014], [0.096, 0.013], [0.101, 0.02], [0.112, 0.02], [0.12, 0.012]] as const;
  loft(mesh, turned.map(([far, r]) => Array.from({ length: 6 }, (_, i) => at(far, Math.cos((i / 6) * TURN) * r, Math.sin((i / 6) * TURN) * r))), (r, i) => lit((r === 2 || r === 6 ? 3 : 2) + (i < 2 ? 1 : i > 2 && i < 5 ? -1 : 0)), "none");
  // Its bow: an oval ring, thickest where it leaves the shaft.
  const [n, m] = [14, 6];
  const ring = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TURN;
    const thick = 0.0165 + 0.005 * Math.max(0, Math.cos(a)) ** 2;
    return Array.from({ length: m }, (_, j) => {
      const b = (j / m) * TURN;
      const out = 1 + (Math.cos(b) * thick) / 0.078;
      return at(BOW - Math.cos(a) * 0.068 * out, Math.sin(a) * 0.09 * out, Math.sin(b) * thick);
    });
  });
  ring.forEach((row, i) => row.forEach((p, j) => {
    const [next, k] = [ring[(i + 1) % n]!, (j + 1) % m];
    const look = lit(j === 0 || j === 5 ? (i > 2 && i < 8 ? 4 : 3) : j === 2 || j === 3 ? 0 : i % 2 ? 2 : 1);
    facet(mesh, p, next[k]!, next[j]!, look);
    facet(mesh, p, row[k]!, next[k]!, look);
  }));
}
