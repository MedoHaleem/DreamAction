import { FINE_STROKES, hex, PaintMesh, type Rgb, scale, Skin, type SkinId, type Look } from "../../../src/ui/campaign/town/mesh";
import { CASES, TIPS } from "../../../src/levels/foes/porter-stance";
import { facet, loft } from "../../arena/creatures/rig";
import { paint, type Place, place, SIDES } from "./terror-kit";

/** One of his four suitcases: leather over a wooden box, brass at its corners, two belts, two latches and a handle on both its sides. */

const LEATHER = ["#74452b", "#4f4334", "#653a2c", "#784830"] as const;
const BRASS = ["#94753a", "#757060", "#8c6f38", "#987a3e"] as const;
export const STRAP = "#574c3d";
export const EMBER = "#ff4a22";

const noise = (n: number): number => {
  const v = Math.sin(n * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};
/** One colour in the shades a brush gives it, facet by facet. */
export function shades(color: string, much = 0.16, skin: SkinId = Skin.plaster): (n: number, light?: number) => Look {
  const base: Rgb = hex(color);
  return (n, light = 1) => ({ color: scale(base, light * (1 + much * (noise(n) * 2 - 1))), skin, map: FINE_STROKES });
}

/** A block in the metres of a place: middle and size. `skip` leaves out its side towards -z, which nobody sees. */
export function block(mesh: PaintMesh, at: Place, [x, y, z]: readonly [number, number, number], [w, h, d]: readonly [number, number, number], look: Look, skip = false): void {
  const c = (i: number, j: number, k: number) => at(x + (i * w) / 2, y + (j * h) / 2, z + (k * d) / 2);
  const side = (a: readonly number[], b: readonly number[], e: readonly number[], f: readonly number[]): void => {
    const [p, q, r, s] = [a, b, e, f].map(([i, j, k]) => c(i!, j!, k!)) as [ReturnType<Place>, ReturnType<Place>, ReturnType<Place>, ReturnType<Place>];
    facet(mesh, p, q, r, look);
    facet(mesh, p, r, s, look);
  };
  side([-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]);
  side([1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]);
  side([-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]);
  side([-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]);
  side([-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]);
  if (!skip) side([1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]);
}

/** Suitcase `i` about the middle of `at`. `glow` takes the embers in its seam, which burn when it is about to hurt. */
export function suitcase(mesh: PaintMesh, glow: PaintMesh, i: number, at: Place): void {
  const { hw, hh, hd } = CASES[i]!;
  const [leather, brass, dark] = [shades(LEATHER[i]!, 0.14, Skin.wood), shades(BRASS[i]!, 0.12), shades("#3b2820", 0.15)];
  const cut = 0.022;
  const seam = hh * 0.32;
  const rows: [number, number, number][] = [[-hh, -0.014, 0.75], [-hh + 0.02, 0, 0.92], [seam - 0.008, 0, 1], [seam - 0.007, -0.009, 0.4], [seam + 0.007, -0.009, 0.4], [seam + 0.008, 0, 1.12], [hh - 0.02, 0, 1.12], [hh, -0.014, 1.2]];
  const ring = ([y, out]: readonly number[]) => {
    const [w, d] = [hw + out!, hd + out!];
    return ([[w - cut, d], [w, d - cut], [w, cut - d], [w - cut, -d], [cut - w, -d], [-w, cut - d], [-w, d - cut], [cut - w, d]] as const).map(([x, z]) => at(x, y!, z));
  };
  loft(mesh, rows.map(ring), (r, s) => leather(i * 97 + r * 11 + s, rows[r]![2] * (s % 2 ? 1 : 0.93)));
  // Something in it is still alight.
  for (const [x, z, w, d] of [[0, hd - 0.004, hw * 1.9, 0], [0, -hd + 0.004, hw * 1.9, 0], [hw - 0.004, 0, 0, hd * 1.8], [-hw + 0.004, 0, 0, hd * 1.8]] as const) block(glow, at, [x, seam, z], [w || 0.004, 0.008, d || 0.004], paint(EMBER));
  const size = Math.min(0.066, hh * 0.56);
  let n = i * 31;
  for (const x of SIDES) for (const y of SIDES) for (const z of SIDES) {
    block(mesh, at, [x * (hw - size / 2 + 0.006), y * (hh - size * 0.42 + 0.006), z * (hd - size * 0.42 + 0.006)], [size, size * 0.84, size * 0.84], brass(n++, y > 0 ? 1.08 : 0.86));
  }
  const belts = hw * 0.44;
  for (const x of SIDES) {
    for (const z of SIDES) block(mesh, at, [x * belts, 0, z * (hd + 0.003)], [0.042, hh * 2.02, 0.014], dark(n++, 1.35));
    block(mesh, at, [x * belts, hh + 0.002, 0], [0.042, 0.012, hd * 2], dark(n++, 1.6));
  }
  for (const z of SIDES) {
    for (const x of SIDES) {
      const from = x * hw * 0.7;
      block(mesh, at, [from, seam - 0.034, z * (hd + 0.006)], [0.082, 0.052, 0.014], brass(n++));
      block(mesh, at, [from + 0.008, seam + 0.004, z * (hd + 0.012)], [0.026, 0.07, 0.016], brass(n++, 1.2));
      block(mesh, at, [from - 0.018, seam - 0.036, z * (hd + 0.015)], [0.014, 0.014, 0.008], dark(n++, 0.6));
    }
    const grip = ([[-0.09, 0], [-0.075, 0.034], [0.075, 0.034], [0.09, 0]] as const).map(([x, out]) => at(x, seam - 0.055 - out * 0.7, z * (hd + 0.008 + out)));
    for (let k = 0; k < 3; k++) mesh.bar(grip[k]!, grip[k + 1]!, 0.012, dark(n++, 1.5), 4);
    for (const x of SIDES) block(mesh, at, [x * 0.092, seam - 0.05, z * (hd + 0.006)], [0.03, 0.034, 0.014], brass(n++, 0.9));
  }
}

/** One by itself, as it flies and as it lies: about its middle, `glow` in the same mesh. */
export function loneCase(i: number): PaintMesh {
  const mesh = new PaintMesh();
  suitcase(mesh, mesh, i, place([0, 0, 0]));
  return mesh;
}
/** As it stands in the tower. */
export const inTower = (i: number): Place => place([CASES[i]!.x, CASES[i]!.y, CASES[i]!.z], [0, 0, TIPS[i]!]);
