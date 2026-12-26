import { blend, hex, norm, type PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Part, smooth } from "../../arena/creatures/rig";
import { bell, clouds, grey, type Knot, net, rod, silver, spun } from "./cloche-paint";
import { chased } from "./cloche-chasing";
import { biting } from "./cloche-teeth";
import { piece } from "./opera-chamber";
import { place, type Place, TURN } from "./terror-kit";

/** The lid of the Silver-Cloche with all that sits on it: a bell of beaten silver, its handle, its upper teeth and the hinge it swings on. */

/** The lid hangs behind; it is modelled open by so much, as it is painted. */
export const HINGE: Vec3 = [0, 0.427, -0.335];
export const AJAR = 0.33;
const hangs = place(HINGE, [-AJAR, 0, 0]);
/** From the middle of the lid's rim, upright, to where it is modelled. */
export const onLid: Place = (x, y, z) => hangs(x, y, z + 0.335);
export const NECK = onLid(0, 0.336, 0);

const BELL = [[0.304, 0.03], [0.3045, 0.053], [0.301, 0.083], [0.295, 0.114], [0.285, 0.147], [0.27, 0.18], [0.25, 0.21], [0.224, 0.24], [0.19, 0.268], [0.148, 0.293], [0.102, 0.311], [0.054, 0.3205], [0, 0.324]] as const;
const BEAD = [[0.28, 0.008], [0.297, -0.002], [0.317, -0.004], [0.327, 0.009], [0.32, 0.023], [0.304, 0.03]] as const;
/** Where it was dropped: how far round, how high, how wide and how deep, in metres. */
const DENTS = [[0.62, 0.215, 0.05, 0.011], [-0.42, 0.13, 0.04, 0.007], [-1.5, 0.2, 0.06, 0.013], [2.2, 0.19, 0.055, 0.012], [-2.55, 0.12, 0.045, 0.009]] as const;
const dented = (p: Vec3, a: number, y: number): Vec3 => {
  let deep = 0;
  for (const [at, high, wide, much] of DENTS) {
    const d = Math.abs(((a - at + Math.PI * 3) % TURN) - Math.PI) * 0.29;
    deep += much * bell(Math.hypot(d, (y - high) * 1.15), wide);
  }
  const r = Math.hypot(...p) || 1;
  const k = 1 - deep / r;
  return [p[0] * k, y - (p[1] / r) * deep * 0.6, p[2] * k];
};
/** A place on the lid's outer skin, `out` metres above it, and the way it faces there. */
export function skinAt(a: number, y: number, out = 0): { p: Vec3; n: Vec3 } {
  let i = 0;
  while (i < BELL.length - 2 && BELL[i + 1]![1] < y) i++;
  const [[r0, y0], [r1, y1]] = [BELL[i]!, BELL[i + 1]!];
  const n = norm([Math.sin(a) * (y1 - y0), r0 - r1, Math.cos(a) * (y1 - y0)]);
  const r = lerp(r0, r1, (y - y0) / (y1 - y0));
  const p = dented([Math.sin(a) * r, y, Math.cos(a) * r], a, y);
  return { p: [p[0] + n[0] * out, p[1] + n[1] * out, p[2] + n[2] * out], n };
}

const THROAT = hex("#120c0e"), PLUM = hex("#2a1a1c"), WARM = hex("#8a5026");
/** The inside of the lid: pleated like the roof of a mouth, and warm where the fire shines up into it. */
const palate = ({ a, y, r }: { a: number; y: number; r: number }): Rgb => {
  const pleat = 0.5 + 0.5 * Math.cos(a * 8);
  const lit = bell(r - 0.12, 0.16) * smooth(0.05, 0.2, y) * (0.3 + 0.7 * pleat) * (0.75 + 0.25 * Math.cos(a));
  return blend(blend(THROAT, PLUM, pleat * 0.8), WARM, lit * 0.85);
};

function handle(mesh: PaintMesh): void {
  const shine = (seed: number) => ({ p, n }: { p: Vec3; n: Vec3 }) => silver(p, n, { worn: 0.55, seed, dark: 0.35 * smooth(0.336, 0.322, p[1]) });
  spun(mesh, onLid, [[0.058, 0.316], [0.056, 0.328], [0.028, 0.335], [0.021, 0.347], [0.029, 0.358], [0.018, 0.369], [0, 0.37]], 11, shine(4));
  // An oval bow, thicker where it was cast onto its foot and under the flower on its top.
  const bow = Array.from({ length: 14 }, (_, i): Knot => {
    const a = lerp(0.32, TURN - 0.32, i / 13);
    const thick = 0.0108 + 0.0035 * Math.abs(Math.cos(a)) + 0.002 * Math.max(0, Math.cos(a * 6));
    return [Math.sin(a) * 0.064, 0.4 - Math.cos(a) * 0.032, 0.002 * Math.sin(a * 2), thick, thick];
  });
  rod(mesh, bow, [0, 0, 1], (p, n) => silver(p, n, { worn: 0.6, seed: 7 }), 6, onLid);
  for (const [x, y, s] of [[0, 0.44, 0.0125], [-0.021, 0.434, 0.0098], [0.021, 0.434, 0.0098]] as const)
    rod(mesh, [[x, y - s, 0, s * 0.3, s * 0.4], [x, y - s * 0.4, 0, s * 0.95, s * 1.25], [x, y + s * 0.5, 0, s * 0.85, s * 1.1], [x, y + s, 0, 0.001, 0.001]], [0, 0, 1], (p, n) => silver(p, n, { worn: 0.2, seed: 9 }), 6, onLid);
}

/** Riveted on: a plate that follows the lid, one that follows the dish, and a barrel of three knuckles between them. */
function hinge(dome: PaintMesh, plate: PaintMesh): void {
  const iron = (seed: number, dark = 0) => (p: Vec3, n: Vec3) => silver(p, n, { worn: 0.95, dark: 0.18 + dark, seed });
  const round = (r: number): Knot[] => [[-1, r * 0.8], [-0.86, r], [0.86, r], [1, r * 0.8]].map(([k, t]) => [k!, 0, 0, t!, t!]);
  const knuckle = (mesh: PaintMesh, x: number, half: number, r: number, seed: number) => {
    const line = round(r).map(([k, , , w, t]): Knot => [x + k * half, HINGE[1], HINGE[2] - 0.02, w, t]);
    rod(mesh, [[line[0]![0], line[0]![1], line[0]![2], 1e-4, 1e-4], ...line, [line[3]![0], line[3]![1], line[3]![2], 1e-4, 1e-4]], [0, 1, 0], iron(seed), 7);
  };
  knuckle(plate, 0, 0.034, 0.0185, 11);
  for (const s of [-1, 1]) knuckle(dome, s * 0.058, 0.0235, 0.0205, 12 + s);
  const stud = (mesh: PaintMesh, { p, n }: { p: Vec3; n: Vec3 }, at?: Place) => rod(mesh, [[0, 0.0105], [0.005, 0.009], [0.0085, 0.0005]].map(([d, r]): Knot => [p[0] + n[0] * d!, p[1] + n[1] * d!, p[2] + n[2] * d!, r!, r!]), [1, 0, 0], (_, m) => silver(p, m, { worn: 0.35, seed: 3 }), 5, at);
  // The plate on the lid is bent with it; its edge stands out by its own thickness.
  const across = [-0.092, -0.088, -0.03, 0.03, 0.088, 0.092];
  const rows = [0.0335, 0.036, 0.07, 0.105, 0.108];
  const knots = rows.map((y, r) => across.map((x, i) => skinAt(Math.PI - x / 0.3, y, r === 0 || r === 4 || i === 0 || i === 5 ? 0.0005 : 0.0095)));
  sheetOn(dome, knots, (p, n, edge) => (edge === 2 ? grey(0.03) : edge ? blend(silver(p, n, { worn: 0.3, seed: 15 }), grey(0.86), 0.6) : silver(p, n, { worn: 1, dark: 0.1, seed: 15 })), onLid);
  for (const [x, y] of [[-0.07, 0.092], [0.07, 0.092], [-0.074, 0.05], [0.074, 0.05]] as const) stud(dome, skinAt(Math.PI - x / 0.3, y, 0.0075), onLid);
  for (const s of [-1, 1]) rod(dome, [[0.004, 0.012], [0.02, 0.017], [0.06, 0.0155], [0.078, 0.012], [0.082, 0.001]].map(([y, w]): Knot => { const { p } = skinAt(Math.PI - (s * 0.056) / 0.3, Math.max(0.034, y!), y! < 0.03 ? 0.016 : 0.01); return [p[0], y!, p[2], w!, 0.006]; }), [0, 0, -1], iron(16), 5, onLid);
}
/** A piece of plate lying on a curved skin. */
function sheetOn(mesh: PaintMesh, rows: readonly (readonly { p: Vec3; n: Vec3 }[])[], colour: (p: Vec3, n: Vec3, edge: number) => Rgb, at: Place): void {
  const zero = at(0, 0, 0);
  net(mesh, rows.map((row, r) => row.map(({ p, n }, i) => { const m = at(...n); return { p: at(...p), n: [m[0] - zero[0], m[1] - zero[1], m[2] - zero[2]] as Vec3, c: colour(p, n, Math.max(0, 2 - Math.min(r, i, rows.length - 1 - r, row.length - 1 - i))) }; })), { turned: true });
}

export function lid(list: Part[], plate: PaintMesh): void {
  const dome = piece(list, "dome", "sculpt");
  const tarnished = ({ p, n, y }: { p: Vec3; n: Vec3; y: number }): Rgb => {
    // Darker towards the rim, where hands have left their grease and no cloth has reached.
    const low = smooth(0.2, 0.035, y);
    return silver(p, n, { worn: 0.34 + 0.5 * low + 0.3 * smooth(0.3, 0.322, y), dark: 0.3 * bell(y - 0.032, 0.008) + low * (0.2 + 0.36 * clouds(p, 0.05, 6)) });
  };
  spun(dome, onLid, BELL, 32, tarnished, { warp: dented });
  spun(dome, onLid, BEAD, 26, ({ p, n, y }) => silver(p, n, { worn: 0.5, dark: y < 0.004 ? 0.45 : 0, seed: 2 }));
  spun(dome, onLid, [[0.293, 0.002], [0.281, 0.09], [0.243, 0.18], [0.155, 0.26], [0, 0.295]], 16, palate, { inside: true });
  chased(dome, onLid, skinAt);
  handle(piece(list, "grip", "sculpt"));
  hinge(dome, plate);
  biting(dome, onLid);
}
