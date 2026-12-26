import { blend, hex, type PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, smooth } from "../../arena/creatures/rig";
import { place } from "./terror-kit";
import { chance, flesh, HEAD, hide, hill, LINEN, shadeOf, tears } from "./warder-bones";

/** The linen about the head of the Night-Nurse: the hood with its peak, gathered where her neck goes into it, and the long veil in rags. */

const linen = (k: number): Rgb => shadeOf(LINEN, k);
const skin = Skin.awning;

export function hood(mesh: PaintMesh): void {
  const at = place(HEAD, [0, -0.15, 0]);
  const outline = [[0.234, -0.01], [0.226, 0.07], [0.2, 0.13], [0.115, 0.17], [0.036, 0.207], [-0.06, 0.165], [-0.14, 0.125], [-0.186, 0.04], [-0.184, -0.045], [-0.135, -0.118], [-0.055, -0.168], [0.03, -0.18], [0.13, -0.145], [0.205, -0.08]] as const;
  const n = outline.length;
  // It lies close about chin and cheek and stands off over the crown, where its fold throws a shadow.
  const loose = outline.map(([x, y]) => smooth(-0.08, 0.17, x * 0.7 + y * 0.75));
  const rim = (z: number, k: number, stands: number, least = 0, sag = 0): Vec3[] => Array.from({ length: n + 1 }, (_, j) => {
    const i = (n - j) % n;
    const [x, y] = outline[i]!;
    const r = Math.hypot(x, y);
    const to = (Math.max(least, r * k) / r) * (1 + 0.02 * Math.sin(i * 2.3 + z * 40));
    return at(x * to, y * to - sag * smooth(0, 0.2, y), z + stands * loose[i]!);
  });
  const rows = [rim(-0.185, 0.5, 0, 0, 0.02), rim(-0.13, 0.9, 0, 0, 0.022), rim(-0.05, 0.985, 0, 0, 0.014), rim(-0.02, 1.035, 0.03), rim(0.02, 1.01, 0.058), rim(0.036, 0.9, 0.034, 0.182), rim(0.044, 0.5, 0, 0.172)];
  const tint = (r: number, j: number): Rgb => {
    const i = (n - j) % n;
    const [x, y] = outline[i]!;
    // It turns in to her wimple and lies on it, so that nothing gapes about her face: one shadow in the fold.
    if (r > 4) return linen((r > 5 ? 0.34 : 0.62) + 0.1 * (chance(i * 7) - 0.5));
    // Light falls on its peak; it is grey below the chin.
    return linen(0.55 + 1.7 * (y * 0.8 + x * 0.25) + 0.2 * (chance(i * 3) - 0.5) - 0.3 * hill(r, 2, 0.6) + (r === 3 || r === 4 ? 0.16 : 0));
  };
  hide(mesh, [rows[0]!.map(() => at(0, 0.01, -0.225)), ...rows], (r, j) => tint(Math.max(0, r - 1), j), { skin, planes: 0.5 });
  // Where it is gathered about the end of her neck.
  flesh(mesh, {
    points: [[0.25, 2.38, 0.306], [0.266, 2.371, 0.328], [0.29, 2.357, 0.355], [0.335, 2.335, 0.385]], radii: [[0.084, 0.084], [0.097, 0.097], [0.094, 0.094], [0.108, 0.108]], front: [0, 1, 0], sides: 14, closed: false, skin,
    lies: (k, a) => 1 + 0.13 * Math.sin(7 * a + k * 1.8) + 0.04 * Math.sin(3 * a + 1), tint: (k, a, h) => linen(0.36 + 0.26 * Math.cos(a) + (h - 1) * 2.6 + 0.15 * hill(k, 0.25, 0.12)),
  });
}

/** The inside of the veil, from deep under her head to its hem. */
const WITHIN = [hex("#3d382e"), hex("#a39a83")] as const;
const FOLDS = [0.9, 0.3, -0.9, 0.7, -1, 0.8, -0.2, 0.9, -1, 0.6, -0.8, 1, -0.6, 0.4] as const;
export function veil(mesh: PaintMesh): void {
  const at = [[2.4, 0.15, 0.12], [2.3, 0.186, 0.155], [2.15, 0.19, 0.167], [1.99, 0.178, 0.163], [1.84, 0.178, 0.162]] as const;
  const columns = FOLDS.length - 1;
  const rows = at.map(([y, w, d], r) => Array.from({ length: columns + 1 }, (_, i): Vec3 => {
    const a = lerp(lerp(1.0, 0.55, r / 4), 5.05, i / columns);
    const k = 1 + 0.1 * FOLDS[i]! * smooth(0, 3, r);
    return [0.52 + Math.sin(a) * w * 0.92 * k, y - (r === 4 ? 0.07 * chance(i + 70) - 0.02 : 0), 0.42 + Math.cos(a) * d * k];
  }));
  // The fold beside her face hangs in the light; what lies behind it is in the shade of her head.
  const tint = (r: number, i: number): Rgb => linen(0.55 + 0.3 * FOLDS[i]! + 0.24 * hill(i, 0.5, 1.6) - 0.05 * r + 0.14 * (chance(i * 5) - 0.5));
  // One looks into it below her chin: pale cloth in folds as well, in the shade of her head at the top and lighter towards its rags.
  const inner = (r: number, i: number): Rgb => blend(WITHIN[0], WITHIN[1], Math.min(1, 0.12 + 0.24 * r - 0.3 * FOLDS[i]! + 0.12 * (chance(i * 9) - 0.5)));
  hide(mesh, rows, tint, { skin, planes: 0.45, inner, seen: (r) => r > 0 });
  tears(mesh, rows[4]!, (i) => (i % 6 === 3 ? 0 : 0.035 + 0.2 * chance(i + 81) ** 1.3), (i, down) => scale(tint(4, i), 0.95 - 0.2 * down), WITHIN[1]);
}
