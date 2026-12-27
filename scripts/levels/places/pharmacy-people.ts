import { FINE_STROKES, hex, type Look, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { loft, ring } from "../../arena/creatures/rig";

/** Those who wait: grey people without faces, big facets, all of them a little stooped. They look along +z. A head is a thing of its own, for it can turn. */

const cloth = (color: string, id: number): Look => ({ color: hex(color), id, map: FINE_STROKES });
/** A step darker than the walls, with the light of the tubes on shoulders and crowns: that is how they stand out. */
const HEAD: Rgb = hex("#77857d");
const RIM: Look = { color: hex("#a9cdbd"), id: 29, map: FINE_STROKES, glow: 0.12 };
/** Where a head sits on its neck, standing and seated. */
export const NECK = { standing: [0, 1.5, 0.045], seated: [0, 1.06, 0.03] } as const;

interface Dress {
  coat: string;
  legs: string;
  /** How far down the coat goes, and how wide it is there. */
  hem: number;
  wide: number;
  shoulders: number;
  skirt?: boolean;
  bag?: boolean;
}
const DRESSES: readonly Dress[] = [
  { coat: "#46534d", legs: "#38433e", hem: 0.8, wide: 0.2, shoulders: 0.235 },
  { coat: "#54615a", legs: "#3e4a44", hem: 0.42, wide: 0.27, shoulders: 0.23 },
  { coat: "#4a5851", legs: "#4a5851", hem: 0.12, wide: 0.27, shoulders: 0.195, skirt: true, bag: true },
  { coat: "#5d6a63", legs: "#47534d", hem: 0.56, wide: 0.23, shoulders: 0.2, skirt: true },
];
export const KINDS = DRESSES.length;

function limb(mesh: PaintMesh, points: readonly (readonly [Vec3, number])[], look: Look): void {
  // Rings lie flat, so a limb that hangs is told from its lower end.
  loft(mesh, points.map(([at, r]) => ring(at, r, r * 1.05, 6)), look);
}
function shoe(mesh: PaintMesh, x: number, z: number, look: Look): void {
  loft(mesh, [ring([x, 0, z + 0.05], 0.052, 0.14, 6), ring([x, 0.06, z + 0.03], 0.05, 0.12, 6), ring([x, 0.1, z - 0.01], 0.045, 0.06, 6)], look);
}
export function standing(kind: number): PaintMesh {
  const mesh = new PaintMesh();
  const { coat, legs, hem, wide, shoulders, skirt, bag } = DRESSES[kind]!;
  const [cut, dark] = [cloth(coat, 21), cloth(legs, 22)];
  const lapel = cloth(kind % 2 ? "#434f49" : "#6d7b73", 23);
  for (const s of [-1, 1] as const) {
    shoe(mesh, s * 0.1, 0.02 + s * 0.02, cloth("#434f49", 24));
    limb(mesh, [[[s * 0.1, 0.07, 0.01 + s * 0.02], skirt ? 0.045 : 0.075], [[s * 0.1, 0.46, 0.02], skirt ? 0.055 : 0.08], [[s * 0.09, 0.9, 0], 0.1]], dark);
  }
  loft(mesh, [
    ring([0, hem, -0.01], wide, wide * 0.72, 10), ring([0, Math.max(hem + 0.1, 0.92), 0], Math.max(0.17, wide * 0.84), 0.135, 10), ring([0, 1.1, 0], 0.165, 0.125, 10),
    ring([0, 1.3, -0.005], shoulders * 0.9, 0.135, 10), ring([0, 1.41, -0.01], shoulders, 0.115, 10), ring([0, 1.48, 0.01], 0.1, 0.085, 10), ring([0, 1.54, 0.03], 0.062, 0.062, 10),
  ], (r, side) => (r === 4 ? RIM : r < 5 && (side === 9 || side === 0) ? lapel : cut));
  for (const s of [-1, 1] as const) {
    limb(mesh, [[[s * (shoulders + 0.045), 0.78, 0.05], 0.04], [[s * (shoulders + 0.05), 1.06, 0], 0.052], [[s * (shoulders + 0.005), 1.41, -0.01], 0.07]], cut);
    limb(mesh, [[[s * (shoulders + 0.035), 0.62, 0.08], 0.022], [[s * (shoulders + 0.043), 0.7, 0.065], 0.042], [[s * (shoulders + 0.045), 0.79, 0.05], 0.03]], { color: HEAD, id: 25, map: FINE_STROKES });
  }
  if (bag) {
    mesh.box(-shoulders - 0.05, 0.36, 0.09, 0.1, 0.2, 0.28, cloth("#4b5852", 26), "");
    mesh.bar([-shoulders - 0.05, 0.56, 0], [-shoulders - 0.04, 0.68, 0.08], 0.01, cloth("#4b5852", 26), 4);
    mesh.bar([-shoulders - 0.05, 0.56, 0.18], [-shoulders - 0.04, 0.68, 0.08], 0.01, cloth("#4b5852", 26), 4);
  }
  return mesh;
}
export function seated(kind: number): PaintMesh {
  const mesh = new PaintMesh();
  const { coat, legs, shoulders } = DRESSES[kind]!;
  const [cut, dark] = [cloth(coat, 21), cloth(legs, 22)];
  for (const s of [-1, 1] as const) {
    shoe(mesh, s * 0.11, 0.4, cloth("#434f49", 24));
    limb(mesh, [[[s * 0.11, 0.07, 0.4], 0.06], [[s * 0.11, 0.3, 0.4], 0.07], [[s * 0.11, 0.53, 0.38], 0.08]], dark);
    mesh.box(s * 0.105, 0.44, 0.17, 0.17, 0.15, 0.46, dark, "");
    limb(mesh, [[[s * (shoulders - 0.04), 0.62, 0.2], 0.045], [[s * (shoulders + 0.05), 0.72, 0.02], 0.055], [[s * (shoulders + 0.005), 0.97, -0.03], 0.07]], cut);
    mesh.box(s * 0.09, 0.59, 0.26, 0.08, 0.05, 0.16, { color: HEAD, id: 25, map: FINE_STROKES }, "");
  }
  loft(mesh, [
    ring([0, 0.43, -0.02], 0.2, 0.17, 10), ring([0, 0.62, -0.03], 0.175, 0.14, 10), ring([0, 0.86, -0.03], shoulders * 0.9, 0.14, 10), ring([0, 0.97, -0.03], shoulders, 0.115, 10),
    ring([0, 1.04, 0], 0.1, 0.085, 10), ring([0, 1.1, 0.02], 0.062, 0.062, 10),
  ], (r) => (r === 3 ? RIM : cut));
  return mesh;
}
/** A head about its neck, looking along +z; as many kinds as there are dresses. */
export function head(kind: number): PaintMesh {
  const mesh = new PaintMesh();
  const skin: Look = { color: HEAD, id: 27, map: FINE_STROKES };
  const hair = cloth(["#333d38", "#77857d", "#55605a", "#414c46"][kind]!, 28);
  const egg = (up: number, k: number): readonly Vec3[] => ring([0, up, 0.03 + 0.02 * k], 0.1 * k, 0.118 * k, 8);
  const rows = [[0.03, 0.42], [0.08, 0.78], [0.16, 1], [0.24, 0.98], [0.31, 0.74], [0.345, 0.36]] as const;
  // Whatever has hair has it at the back and on top: a ring's first and last sides look ahead.
  loft(mesh, rows.map(([up, k]) => egg(up, k)), (r, side) => (r === 4 ? RIM : kind !== 1 && (r >= 3 || (r >= 1 && side > 1 && side < 6)) ? hair : skin));
  if (kind === 2) loft(mesh, [ring([0, -0.09, 0.0], 0.17, 0.15, 8), ring([0, 0.02, 0.0], 0.12, 0.12, 8), ring([0, 0.14, -0.012], 0.122, 0.135, 8), ring([0, 0.26, 0], 0.118, 0.13, 8), ring([0, 0.36, 0.02], 0.05, 0.06, 8)], hair, "last");
  if (kind === 3) loft(mesh, [ring([0, 0.06, -0.035], 0.125, 0.1, 8), ring([0, 0.18, -0.03], 0.128, 0.115, 8), ring([0, 0.3, -0.005], 0.105, 0.115, 8), ring([0, 0.365, 0.02], 0.04, 0.05, 8)], hair);
  return mesh;
}
/** Mariam as he sees her from afar, from the knees up: white coat, teal headscarf, one hand raised to the pane. She looks along +z. */
export function mariam(): PaintMesh {
  const mesh = new PaintMesh();
  const lit = (color: string, id: number, glow = 0.35): Look => ({ color: hex(color), id, map: FINE_STROKES, glow });
  const [coat, fold, scarf, skin, dress] = [lit("#dfe6df", 41), lit("#aebfbd", 42), lit("#1f7f84", 43, 0.4), lit("#d79a6c", 44, 0.45), lit("#2c4a5c", 45)];
  loft(mesh, [
    ring([0, 0.4, 0], 0.24, 0.18, 10), ring([0, 0.92, 0], 0.2, 0.15, 10), ring([0, 1.1, 0], 0.175, 0.13, 10), ring([0, 1.3, 0], 0.2, 0.135, 10), ring([0, 1.41, 0], 0.2, 0.115, 10), ring([0, 1.49, 0], 0.09, 0.08, 10),
  ], (r, side) => (r > 2 && (side === 9 || side === 0) ? dress : side === 0 ? fold : coat));
  // The left arm hangs, the right one is bent up, its palm on the glass.
  limb(mesh, [[[-0.27, 0.8, 0.05], 0.04], [[-0.27, 1.08, 0], 0.052], [[-0.2, 1.4, 0], 0.068]], coat);
  mesh.bar([0.2, 1.37, 0.02], [0.33, 1.12, 0.14], 0.055, coat, 7);
  mesh.bar([0.33, 1.12, 0.14], [0.36, 1.4, 0.32], 0.046, coat, 7);
  mesh.box(0.36, 1.4, 0.34, 0.09, 0.1, 0.025, skin, "");
  for (let i = 0; i < 4; i++) mesh.bar([0.325 + i * 0.024, 1.49, 0.345], [0.315 + i * 0.03, 1.585 - Math.abs(i - 1.5) * 0.012, 0.35], 0.011, skin, 4);
  // Scarf about head, neck and shoulders; the face looks out of it.
  loft(mesh, [ring([0, 1.38, 0.01], 0.17, 0.14, 10), ring([0, 1.48, 0.01], 0.115, 0.115, 10), ring([0, 1.58, 0], 0.125, 0.13, 10), ring([0, 1.7, -0.01], 0.135, 0.145, 10), ring([0, 1.81, -0.005], 0.11, 0.125, 10), ring([0, 1.87, 0], 0.045, 0.05, 10)], scarf, "last");
  mesh.lathe(0, 1.54, 0.06, [[0, 0], [0.055, 0.02], [0.088, 0.09], [0.09, 0.15], [0.07, 0.215], [0, 0.235]], skin, 10);
  for (const s of [-1, 1]) {
    mesh.box(s * 0.034, 1.655, 0.146, 0.026, 0.014, 0.008, lit("#2a1a1a", 46, 0), "");
    mesh.box(s * 0.036, 1.688, 0.14, 0.04, 0.007, 0.008, lit("#2a1a1a", 46, 0), "");
  }
  mesh.box(0, 1.588, 0.139, 0.036, 0.009, 0.008, lit("#a4503f", 47, 0.2), "");
  return mesh;
}
/** Somebody in a hood behind the counter. */
export function clerk(): PaintMesh {
  const mesh = new PaintMesh();
  const [black, void_] = [cloth("#1d2b2a", 31), cloth("#070d0e", 32)];
  loft(mesh, [
    ring([0, 0.5, 0], 0.42, 0.24, 9), ring([0, 1.1, 0], 0.4, 0.24, 9), ring([0, 1.38, 0], 0.3, 0.2, 9), ring([0, 1.46, 0.03], 0.17, 0.17, 9), ring([0, 1.66, 0.05], 0.19, 0.2, 9), ring([0, 1.84, 0.02], 0.13, 0.15, 9), ring([0, 1.98, -0.04], 0.02, 0.03, 9),
  ], (r, side) => (r === 3 || r === 4 ? (side === 0 || side === 8 ? void_ : black) : black));
  return mesh;
}
