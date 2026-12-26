import { cross, hex, norm, type PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, ring, smooth } from "../../arena/creatures/rig";
import { mix, SIDES, T, TURN } from "./terror-kit";
import { BONE, china, CORD, flesh, glass, hide, hill, moved, shadeOf, SINEW, thorn, tone, wash } from "./warder-bones";
import { bodiceAt } from "./warder-dress";

/** What the torn dress of the Night-Nurse shows: her ribs, the fever vial on its cord, and her neck, wrung like a wet cloth. */

const HOLLOW = hex("#241311");
/** The fever in its bottle, from its surface down: bright on top, amber, and deep like embers under ash at its foot. */
const FEVER = ["#ffdc92", "#ffd076", "#ffb02e", "#ffa22a", "#f08420", "#cf621b", "#b45218"].map(hex);
const bone = (k: number): Rgb => shadeOf(BONE, k);

export function ribcage(mesh: PaintMesh): void {
  // What is dark between them fills the dress below, so that nobody looks through her.
  const rows = [[2.135, 0.84], [2.04, 0.78], [1.9, 0.76], [1.8, 0.79], [1.7, 0.8]].map(([y, k]) => Array.from({ length: 11 }, (_, i) => { const a = ((i % 10) / 10) * TURN; return bodiceAt(a, y!, k! + 0.14 * Math.sin(a) ** 2); }));
  hide(mesh, rows, (r) => scale(HOLLOW, r === 0 ? 1.4 : 1));
  // Five pairs, each lower in front than at the spine; they are round, and end bluntly before the vial.
  [[2.052, 0.85], [1.98, 0.885], [1.905, 0.905], [1.832, 0.905], [1.764, 0.885]].forEach(([y, wide], n) => {
    for (const s of SIDES) for (const [from, to, count] of [[0.27 + 0.025 * n, 1.25, 4], [2.3, Math.PI * 0.97, 3]] as const) {
      // Behind, only her left side is bare.
      if (count === 3 && s < 0 && n !== 2) continue;
      const line = Array.from({ length: count }, (_, i): Vec3 => {
        const a = lerp(from, to, i / (count - 1));
        const [x, h, z] = bodiceAt(a, y! + 0.078 * smooth(0.6, Math.PI, a) - 0.016 * smooth(0.75, 0.25, a) + 0.006 * hill(a, 0.75, 0.2), wide! - 0.012 * smooth(0.5, 0.25, a));
        return [s * x, h, z];
      });
      const fat = (i: number): number => (count === 4 ? [0.0235, 0.021, 0.018, 0.015][i]! : 0.016);
      flesh(mesh, { points: line, radii: line.map((_, i) => [fat(i) * 0.62, fat(i)] as const), front: [0, 1, 0], sides: count === 4 && n < 4 ? 5 : 4, closed: count === 4, tint: (k, a) => bone(0.55 + 0.45 * Math.cos(a) - 0.25 * smooth(0.5, 1, k) + 0.1 * hill(k, 0, 0.2)) });
    }
  });
  // Collarbones: thick at both ends, bent like a bow.
  for (const s of SIDES) flesh(mesh, {
    points: [[s * 0.022, 2.088, 0.152], [s * 0.05, 2.102, 0.158], [s * 0.125, 2.11, 0.142], [s * 0.205, 2.152, 0.055]], radii: [[0.018, 0.022], [0.024, 0.027], [0.016, 0.019], [0.02, 0.024]],
    front: [0, 1, 0], sides: 6, tint: (k, a) => bone(0.66 + 0.4 * Math.cos(a) + 0.12 * hill(k, 0.2, 0.2)),
  });
  for (let i = 0; i < 6; i++) thorn(mesh, bodiceAt(Math.PI, 1.79 + i * 0.062, 0.86), [0, 0, -1], [0, 1, 0], 0.034, 0.026, 0.95);
  // Shoulder blades, seen through what is torn off her back: a plate with a raised edge and a ridge across it.
  for (const s of SIDES) {
    const back = (x: number, y: number, out: number): Vec3 => { const p = bodiceAt(Math.PI - Math.asin(x / 0.262), y, out); return [s * x, y, p[2]]; };
    const rim = [[0.205, 2.12], [0.135, 2.115], [0.062, 2.09], [0.066, 1.99], [0.095, 1.87], [0.155, 1.93], [0.2, 2.0], [0.205, 2.12]] as const;
    const plate = [rim.map(() => back(0.14, 2.02, 0.9)), rim.map(([x, y]) => back(lerp(0.13, x, 0.72), lerp(2.02, y, 0.72), 0.885)), rim.map(([x, y]) => back(x, y, 0.945)), rim.map(([x, y]) => back(lerp(0.13, x, 1.08), lerp(2.02, y, 1.08), 0.88))];
    hide(mesh, s < 0 ? plate : plate.map((row) => [...row].reverse()), (r, i) => bone([0.45, 0.4, 0.95, 0.3][r]! - 0.1 * (i % 2)));
  }
  // What the vial throws on ribs and hollow: less than amber, so that nobody shoots at it.
  wash(mesh, hex("#b4602c"), ([x, y, z]) => 0.62 * smooth(0.17, 0.045, Math.hypot(x, (y - 1.92) * 0.8, z - 0.17)) * smooth(-0.02, 0.1, z));
}

/** A small bottle with eight corners, from its foot to its cork. The liquid in it is what shines; what is glass about it stands before that as edges and lights. */
export function vial(mesh: PaintMesh, amber: PaintMesh): void {
  const z = 0.185;
  const at = (y: number, r: number): Vec3[] => { const one = ring([0, y, z], r, r, 8, TURN / 16); return [...one, one[0]!]; };
  const rows = [[2.0, 0.004], [1.996, 0.033], [1.985, 0.0385], [1.94, 0.0385], [1.885, 0.0385], [1.858, 0.036], [1.85, 0.026]] as const;
  // Bright under its surface, deep like embers' smoke at its foot; a lit side and a dark one, so that it is seen to be round.
  hide(amber, rows.map(([y, r]) => at(y, r)), (r, i) => scale(FEVER[r]!, 0.78 + 0.26 * Math.cos((i / 8) * TURN - 0.6)));
  const turned = (list: readonly (readonly [number, number, number])[]): void => hide(mesh, list.map(([y, r]) => at(y, r)), (r, i) => scale(glass.color, list[r]![2] * (i % 4 === 1 ? 1.5 : i % 2 ? 1.1 : 0.7)));
  turned([[2.082, 0.0275, 1.2], [2.066, 0.0245, 0.7], [2.038, 0.0215, 0.9], [2.018, 0.036, 1.2], [1.998, 0.0425, 0.9]]);
  turned([[1.856, 0.042, 1], [1.841, 0.034, 0.7], [1.84, 0.001, 0.4]]);
  const cork = at(2.072, 0.019);
  hide(mesh, [at(2.106, 0.001), at(2.105, 0.021), at(2.09, 0.0225), cork], (r, i) => scale(T.woodLight.color, [1.2, 1.1, 0.85, 0.6][r]! * (i % 2 ? 0.85 : 1.1)), { skin: Skin.wood });
  for (const i of [0, 2, 3, 5, 7]) {
    const a = ((i + 0.5) / 8) * TURN;
    const edge = (y: number): Vec3 => [Math.sin(a) * 0.0405, y, z + Math.cos(a) * 0.0405];
    mesh.bar(edge(1.85), edge(2.002), 0.0026, tone(glass, 0.75), 3);
  }
  // The light on the glass.
  mesh.bar([0.013, 1.938, z + 0.0405], [0.012, 1.982, z + 0.0405], 0.0034, { ...china, glow: 1 }, 3);
  mesh.bar([-0.022, 2.012, z + 0.03], [-0.006, 2.02, z + 0.029], 0.004, { ...china, glow: 0.9 }, 3);
}
/** The cord goes over her collarbones and is wound about the neck of the bottle. */
export function cord(mesh: PaintMesh): void {
  for (const s of SIDES) {
    mesh.bar([s * 0.02, 2.052, CORD[2] + 0.035], [s * 0.052, 2.128, 0.176], 0.0052, T.woodDark, 4);
    mesh.bar([s * 0.052, 2.128, 0.176], [s * 0.085, 2.14, 0.12], 0.0052, T.woodDark, 4);
  }
  for (const y of [2.044, 2.054]) mesh.bar([-0.024, y, 0.2], [0.024, y + 0.004, 0.205], 0.0055, T.woodDark, 4);
}

const NECK: readonly (readonly [Vec3, readonly [number, number]])[] = [
  [[0, 2.06, -0.03], [0.2, 0.13]], [[0, 2.115, -0.022], [0.198, 0.142]], [[0.006, 2.16, -0.014], [0.158, 0.126]], [[0.013, 2.21, 0.004], [0.113, 0.104]], [[0.034, 2.262, 0.04], [0.1, 0.097]],
  [[0.074, 2.328, 0.094], [0.092, 0.091]], [[0.135, 2.382, 0.16], [0.086, 0.086]], [[0.212, 2.388, 0.242], [0.081, 0.083]], [[0.262, 2.364, 0.3], [0.08, 0.082]], [[0.31, 2.332, 0.356], [0.079, 0.08]],
];
/** Seven sinews wind about it, some close together and some apart; the great one runs from her left collarbone up to her ear. */
const sinews = (k: number, a: number): number => 1 + 0.085 * Math.cos(7 * a + 1.1 * Math.sin(a + 2.6)) * smooth(-0.05, 0.3, k) + 0.09 * hill(Math.cos(a - 1.1), 1, 0.25) * smooth(0, 0.3, k) - 0.03 * hill(k, 0.5, 0.15);
export function neck(mesh: PaintMesh): void {
  flesh(mesh, {
    points: NECK.map(([p]) => p), radii: NECK.map(([, r]) => r), front: [0, 0, 1], sides: 14, twist: 1.5, lies: sinews,
    tint: (k, a, height) => shadeOf(SINEW, 0.36 + (height - 1) * 2.6 + 0.12 * Math.sin(a * 2 + k * 9) - 0.12 * smooth(0.25, 0, k)),
  });
  for (let i = 3; i < 8; i++) for (const k of [0, 0.5]) {
    const [[a, r], [b]] = [NECK[i]!, NECK[i + 1]!];
    const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const out = norm(cross(cross(d, [-0.35, 0.6, -0.7]), d));
    thorn(mesh, moved(mix(a, b, k), out, r[0] * 0.95), out, d, 0.031, 0.03 - 0.0012 * i, 0.9);
  }
}
