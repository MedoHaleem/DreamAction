import { hex, type Look, type PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, lerp, loft, type Part } from "../../arena/creatures/rig";
import { above, behind, board, flank, front, halo, inset, lattice, leaf, moulding, type P2, rect, rod, round, steps, twice, W, within } from "./confessor-carving";
import { piece } from "./opera-chamber";
import { knob, patch, sheet, SIDES, T, TURN } from "./terror-kit";

/** The cabinet of the Whisper-Grille: front with its grille, flanks with sockets and windows, the roof that sweeps down behind, crest, apron and rags. */

/** The light in the lamp, from its flame to the rim of the glass. */
const [CORE, RIM] = [hex("#ffec9c"), hex("#b2641a")];
const [WALL, FACE] = [0.425, 0.385];
const GRILLE = rect(-0.3, 0.3, 0.77, 1.58);
/** The outline of its back half seen from its left, from the cornice down: [to the back, up]. */
const SWEEP: readonly P2[] = [[0.255, 1.645], [0.32, 1.585], [0.42, 1.525], [0.622, 1.49], [0.622, 1.462], [0.604, 1.4], [0.614, 1.3], [0.67, 1.185], [0.785, 1.115], [0.785, 1.075], [0.752, 1.05]];
const WINDOW: readonly P2[] = [[0.313, 1.09], [0.612, 1.09], [0.57, 1.155], [0.54, 1.23], [0.518, 1.31], [0.507, 1.42], [0.45, 1.432], [0.385, 1.452], [0.313, 1.485]];

/** What shines through the holes once it is broken: panes as large as the windows, which wait further in, behind the dark. */
export const GLEAMS = { x: 0.89, z: 0.06 } as const;

function grille(box: PaintMesh, shine: PaintMesh, pale: Look): void {
  const at = front(FACE);
  const wall = rect(-0.35, 0.35, 0.66, 1.67);
  // Two mouldings run round the opening, and behind it lies the dark.
  moulding(box, at, [
    [wall, 0], [inset(GRILLE, -0.062), 0, W.main], [inset(GRILLE, -0.058), 0.016, W.dark], [inset(GRILLE, -0.04), 0.02, W.light], [inset(GRILLE, -0.03), 0.004, W.dark],
    [inset(GRILLE, -0.012), 0.012, W.edge], [GRILLE, 0.002, W.main], [GRILLE, -0.05, W.deep], [GRILLE, -0.37, W.hollow],
  ], W.hollow);
  // The lamp throws a dull glimmer upon the board behind it.
  halo(box, front(0.02), [0, 1.13], round(0, 1.15, 0.27, 10, 0.33), W.warm, W.hollow);
  const holes: readonly (readonly [number, number, number])[] = [[-0.275, 1.12, 0.05], [0.175, 1.185, 0.055]];
  lattice(box, at, [-0.3, 0.3, 0.77, 1.58], [0.12, 0.1157], 0.0105, (u, v) => holes.every(([x, y, r]) => Math.hypot(u - x, v - y) > r));
  // The light fills the whole chamber, floor and sides too: whoever stands beside it sees it through every hole as well.
  const [rim, far, near] = [inset(GRILLE, -0.008), front(0.045 - GLEAMS.z), front(0.31)];
  patch(shine, rim.map(([u, v]) => far(u, v, 0)), pale);
  rim.forEach(([u, v], i) => {
    const [p, q] = rim[(i + 1) % rim.length]!;
    patch(shine, [far(u, v, 0), near(u, v, 0), near(p, q, 0), far(p, q, 0)], pale);
  });
}

function flankOf(box: PaintMesh, gleam: PaintMesh, pale: Look): void {
  const at = flank(WALL);
  const opening = rect(-0.235, 0.115, 0.7, 1.565);
  moulding(box, at, [[rect(-0.4, 0.26, 0.6, 1.66), 0], [inset(opening, -0.035), 0, W.main], [inset(opening, -0.03), 0.014, W.dark], [inset(opening, -0.01), 0.012, W.light], [opening, -0.05, W.deep]], W.hollow);
  // The socket of the arm: a turned ring over the window, and a hole that the ball sits in.
  const socket = (u: number, v: number, r: number, n: number): void => moulding(box, at, ([[1, -0.02], [0.98, 0.026, W.main], [0.88, 0.024, W.light], [0.79, 0.034, W.edge], [0.7, -0.09, W.deep]] as const).map(([k, out, look]) => [round(u, v, r * k, n), out, look]), W.hollow);
  socket(-0.06, 1.11, 0.192, 12);
  const clear = (u: number, v: number): boolean => Math.hypot(u + 0.06, v - 1.11) > 0.18;
  const bars = flank(WALL - 0.016);
  lattice(box, bars, [-0.235, 0.115, 0.7, 1.565], [0.1167, 0.1236], 0.009, (u, v) => clear(u, v) && (v > 1.2 || v < 1.02));
  // Two posts stand before the wall, on feet of their own.
  for (const [u0, u1] of [[-0.385, -0.29], [0.165, 0.25]] as const) {
    moulding(box, at, steps(rect(u0, u1, 0.7, 1.64), [[0, -0.02], [0.002, 0.014, W.main], [0.016, 0.018, W.light], [0.024, 0.008, W.dark]]), W.red);
    for (const i of [0, 1, 2]) leaf(box, at, (u0 + u1) / 2, 1.56 - i * 0.075, 0.021 - i * 0.004, 0.1, 0.008);
    moulding(box, at, steps(rect(u0 - 0.01, u1 + 0.01, 0.6, 0.71), [[0, -0.02], [0, 0.03, W.main], [0.012, 0.036, W.edge]]), W.light);
  }
  // The back half: a window under the sweep of the roof, and below it a panel that the socket of the leg cuts into.
  const upper: readonly P2[] = [[0.26, 1.03], [0.752, 1.03], [0.71, 1.14], [0.655, 1.2], [0.614, 1.29], [0.602, 1.44], [0.51, 1.48], [0.39, 1.53], [0.26, 1.63]];
  moulding(box, at, [[upper, 0], [inset(WINDOW, -0.026), 0.014, W.main], [inset(WINDOW, -0.008), 0.012, W.light], [WINDOW, -0.05, W.deep]], W.hollow);
  lattice(box, bars, [0.313, 0.612, 1.09, 1.485], [0.0997, 0.0988], 0.009, (u, v) => within(WINDOW, u, v));
  const lower: readonly P2[] = [[0.26, 0.6], [0.52, 0.6], [0.66, 0.52], [0.752, 0.46], [0.752, 1.03], [0.26, 1.03]];
  const panel: readonly P2[] = [[0.31, 0.66], [0.5, 0.66], [0.6, 0.64], [0.69, 0.6], [0.69, 0.985], [0.31, 0.985]];
  moulding(box, at, [[lower, 0], [panel, 0.01, W.main], [inset(panel, 0.02), -0.004, W.dark], [inset(panel, 0.045), -0.004, W.red], [inset(panel, 0.06), 0.008, W.light]], W.main);
  socket(0.44, 0.56, 0.185, 10);
  for (const pane of [opening, WINDOW]) patch(gleam, inset(pane, -0.004).map(([u, v]) => flank((WALL - 0.03) * GLEAMS.x)(u, v, 0)), pale);
}

function roof(box: PaintMesh): void {
  const whole = rect(-0.436, 0.436, -0.4, 0.262);
  moulding(box, above(0), steps(whole, [[0, 1.625], [-0.012, 1.64, W.dark], [-0.014, 1.655, W.main], [-0.034, 1.676, W.dark], [-0.036, 1.7, W.light], [-0.026, 1.712, W.edge]]), W.main);
  moulding(box, above(0), steps(rect(-0.436, 0.436, -0.4, 0.256), [[-0.006, 0.6], [-0.02, 0.612, W.light], [-0.02, 0.645, W.main], [0, 0.66, W.edge]]));
  // The boards that come down behind, with an edge that stands out over both flanks.
  const inner = inset([...[...SWEEP].reverse(), [0.255, 1.06]], 0.026).slice(0, SWEEP.length).reverse();
  for (let i = 0; i + 1 < SWEEP.length; i++) {
    const [[z0, y0], [z1, y1], a, b] = [SWEEP[i]!, SWEEP[i + 1]!, inner[i]!, inner[i + 1]!];
    const lies = (x: number, [z, y]: P2): Vec3 => [x, y, -z];
    const quad = (p: Vec3, q: Vec3, r: Vec3, s: Vec3, look: Look): void => { facet(box, p, q, r, look); facet(box, p, r, s, look); };
    quad(lies(0.445, [z0, y0]), lies(0.445, [z1, y1]), lies(-0.445, [z1, y1]), lies(-0.445, [z0, y0]), i % 2 ? W.main : W.red);
    for (const s of SIDES) {
      const face = (p: Vec3, q: Vec3, r: Vec3, t: Vec3, look: Look): void => (s > 0 ? quad(p, q, r, t, look) : quad(t, r, q, p, look));
      face(lies(s * 0.445, a), lies(s * 0.445, b), lies(s * 0.458, [z1 - 0.004, y1 - 0.012]), lies(s * 0.458, [z0 - 0.004, y0 - 0.012]), W.main);
      face(lies(s * 0.458, [z0 - 0.004, y0 - 0.012]), lies(s * 0.458, [z1 - 0.004, y1 - 0.012]), lies(s * 0.445, [z1, y1]), lies(s * 0.445, [z0, y0]), W.light);
    }
  }
}

/** The board at the back carries a pointed arch, as a church door does. */
function rear(box: PaintMesh): void {
  const at = behind(0.752);
  const arch: readonly P2[] = [[-0.2, 0.52], [0.2, 0.52], [0.2, 0.8], [0.155, 0.835], [0.13, 0.9], [0.06, 0.945], [0, 1.0], [-0.06, 0.945], [-0.13, 0.9], [-0.155, 0.835], [-0.2, 0.8]];
  const wall: readonly P2[] = [[-0.425, 0.46], [0.425, 0.46], [0.425, 0.8], [0.425, 0.93], [0.425, 1.07], [0.2, 1.07], [0, 1.07], [-0.2, 1.07], [-0.425, 1.07], [-0.425, 0.93], [-0.425, 0.8]];
  moulding(box, at, [[wall, 0], [inset(arch, -0.055), 0, W.main], [inset(arch, -0.045), 0.018, W.dark], [inset(arch, -0.024), 0.016, W.light], [inset(arch, -0.014), 0.004, W.dark], [arch, 0.012, W.edge], [inset(arch, 0.004), -0.012, W.deep]], W.deep);
  // Three old planks fill it, and no longer meet.
  for (const [plank, look] of [[[[-0.19, 0.53], [-0.074, 0.53], [-0.07, 0.915], [-0.13, 0.885], [-0.15, 0.825], [-0.188, 0.79]], W.main], [[[-0.062, 0.53], [0.058, 0.53], [0.064, 0.92], [0, 0.985], [-0.058, 0.925]], W.light], [[[0.07, 0.53], [0.19, 0.53], [0.188, 0.79], [0.15, 0.825], [0.13, 0.885], [0.076, 0.91]], W.red]] as const) patch(box, plank.map(([u, v]) => at(u, v, -0.004)), look);
  for (const s of SIDES) moulding(box, at, steps(s > 0 ? rect(0.32, 0.41, 0.47, 1.06) : rect(-0.41, -0.32, 0.47, 1.06), [[0, -0.02], [0.002, 0.016, W.main], [0.018, 0.02, W.light], [0.026, 0.01, W.dark]]), W.red);
}

/** The crest: a board cut in two sweeps, a scroll on either of them and a lily in the middle. */
function crestOf(crest: PaintMesh, box: PaintMesh): void {
  twice(crest, (half) => {
    const line: readonly P2[] = [[0, 1.9], [0.05, 1.9], [0.09, 1.912], [0.155, 1.893], [0.2, 1.848], [0.235, 1.785], [0.285, 1.735], [0.36, 1.712]];
    board(half, front(0.33), line.map(([u]): P2 => [u, 1.705]), line, [0, 0.03], W.red, W.light, W.main);
    rod(half, [[0.355, 1.722, 0.365], [0.28, 1.74, 0.37], [0.228, 1.788, 0.372], [0.192, 1.85, 0.374], [0.15, 1.888, 0.376], [0.098, 1.893, 0.376], [0.058, 1.862, 0.376], [0.062, 1.822, 0.378], [0.094, 1.808, 0.38], [0.112, 1.83, 0.382]], [0.008, 0.017, 0.02, 0.021, 0.021, 0.02, 0.018, 0.016, 0.014, 0.006], (_, i) => (i === 1 ? W.edge : i === 3 ? W.main : W.light), 4);
    rod(half, [[0.255, 1.728, 0.364], [0.19, 1.735, 0.37], [0.145, 1.77, 0.37], [0.125, 1.79, 0.365]], [0.004, 0.018, 0.02, 0.005], W.light, 5);
    rod(half, [[0.03, 1.735, 0.366], [0.07, 1.76, 0.374], [0.1, 1.74, 0.366]], [0.012, 0.018, 0.004], W.light, 5);
    rod(half, [[0.012, 1.89, 0.372], [0.04, 1.925, 0.376], [0.058, 1.945, 0.372], [0.072, 1.925, 0.366]], [0.014, 0.018, 0.015, 0.005], W.light, 5);
  });
  rod(crest, [[0, 1.72, 0.366], [0, 1.76, 0.378], [0, 1.8, 0.372], [0, 1.86, 0.378], [0, 1.93, 0.37], [0, 1.965, 0.36], [0, 2, 0.35]], [0.012, 0.024, 0.012, 0.03, 0.03, 0.02, 0.003], (r) => (r % 2 ? W.edge : W.light), 6);
  // Four turned finials, two over the grille and two where the roof begins to come down.
  for (const s of SIDES) for (const z of [0.335, -0.2]) {
    const rings = ([[1.708, 0.038], [1.75, 0.02], [1.8, 0.043], [1.822, 0.036], [1.848, 0.015], [1.88, 0.022], [1.912, 0.002]] as const).map(([y, r]) => Array.from({ length: 6 }, (_, i): Vec3 => [s * 0.4 + Math.sin((i / 6) * Math.PI * 2) * r, y, z + Math.cos((i / 6) * Math.PI * 2) * r]));
    loft(z > 0 ? crest : box, rings, (r) => (r === 1 || r === 4 ? W.light : r === 2 ? W.edge : W.main), "none");
  }
}

function hangings(box: PaintMesh, skirt: PaintMesh, wings: PaintMesh): void {
  // Under the sill a carved apron, with a boss between two scrolls.
  twice(box, (half) => {
    const line: readonly P2[] = [[0, 0.545], [0.045, 0.562], [0.1, 0.585], [0.17, 0.586], [0.22, 0.602], [0.29, 0.628]];
    board(half, front(0.36), line, line.map(([u]): P2 => [u, 0.64]), [0, 0.04], W.main, W.light);
    rod(half, [[0.035, 0.6, 0.404], [0.085, 0.622, 0.412], [0.135, 0.606, 0.412], [0.18, 0.612, 0.41], [0.24, 0.626, 0.402]], [0.008, 0.015, 0.017, 0.012, 0.003], W.edge, 4);
  });
  knob(box, [0, 0.598, 0.405], [0.028, 0.034, 0.02], W.edge, 6);
  sheet(box, [[[-0.43, 0.61, -0.6], [0.43, 0.61, -0.6]], [[-0.43, 0.61, 0.38], [0.43, 0.61, 0.38]]], W.deep, W.deep);
  // The curtain bellies down between the legs in one round of folds, longest before and behind. Two boards of the box hang down over it.
  const folds = (k: number): Vec3[] => Array.from({ length: 17 }, (_, i): Vec3 => {
    const a = -(i / 16) * TURN;
    const [across, along] = [Math.sin(a), Math.cos(a)];
    const fold = 1 + k * (i % 2 ? 0.05 : -0.05);
    return [Math.sign(across) * Math.abs(across) ** 0.7 * 0.35 * fold, lerp(0.63, 0.285 + 0.13 * Math.abs(across) ** 1.6 + (i % 2 ? 0.02 : 0), k), -0.35 + Math.sign(along) * Math.abs(along) ** 0.7 * 0.31 * fold];
  });
  sheet(skirt, [folds(0), folds(0.55), folds(1)], (r, i) => (r ? (i % 2 ? W.cloth : W.clothLight) : i % 2 ? W.clothDark : W.cloth), W.clothDark);
  twice(wings, (half) => {
    const line: readonly P2[] = [[0.26, 0.56], [0.3, 0.41], [0.39, 0.3], [0.5, 0.255], [0.64, 0.215], [0.652, 0.38], [0.735, 0.5]];
    board(half, flank(0.36), line, line.map(([u]): P2 => [u, 0.62]), [0, 0.028], W.red, W.light, W.dark);
  });
}

function lampOf(list: Part[]): void {
  const lamp = piece(list, "lamp"), glass = piece(list, "lamp", "weak");
  const [x, y, z] = [0, 1.15, 0.17];
  const ring = (up: number, r: number, n: number): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => [x + Math.sin((i / n) * Math.PI * 2) * r, y + up, z + Math.cos((i / n) * Math.PI * 2) * r]);
  // The glass is brightest where the flame stands behind it, and runs out into a darker amber towards its rims and its edge.
  const rows = [[-0.115, 0.082, 0], [-0.065, 0.119, 0.55], [0, 0.13, 1], [0.06, 0.12, 0.5], [0.115, 0.088, 0]] as const;
  const corner = (r: number, i: number): void => {
    const [up, wide, hot] = rows[r]!;
    const a = (i / 12) * Math.PI * 2;
    const burns = hot * (0.25 + 0.75 * Math.max(0, Math.cos(a)) ** 2);
    glass.vertex([Math.sin(a) * wide, y + up, z + Math.cos(a) * wide], [Math.sin(a), 0, Math.cos(a)], { ...T.amber, color: [0, 1, 2].map((k) => (burns < 0.4 ? lerp(RIM[k]!, T.amber.color[k]!, burns / 0.4) : lerp(T.amber.color[k]!, CORE[k]!, (burns - 0.4) / 0.6))) as unknown as Rgb });
  };
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < 12; i++) for (const [m, n] of [[r, i], [r, i + 1], [r + 1, i + 1], [r, i], [r + 1, i + 1], [r + 1, i]] as const) corner(m, n);
  for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * Math.PI * 2; const [c, s] = [Math.cos(a), Math.sin(a)]; lamp.wire([[x + s * 0.088, y - 0.115, z + c * 0.088], [x + s * 0.136, y, z + c * 0.136], [x + s * 0.094, y + 0.115, z + c * 0.094]], 0.0055, T.bronze, 3); }
  loft(lamp, [ring(-0.17, 0.02, 8), ring(-0.145, 0.06, 8), ring(-0.125, 0.105, 8), ring(-0.105, 0.09, 8)], (r) => (r === 1 ? T.gilt : T.brass));
  loft(lamp, [ring(0.105, 0.098, 8), ring(0.12, 0.112, 8), ring(0.15, 0.075, 8), ring(0.18, 0.05, 8), ring(0.215, 0.012, 8)], (r) => (r === 1 ? T.gilt : r % 2 ? T.bronze : T.brass));
  for (const s of SIDES) lamp.wire([[s * 0.06, y + 0.15, z], [s * 0.04, y + 0.3, z], [0, 1.6, z - 0.03]], 0.006, T.brass, 3);
}

export function cabinet(list: Part[], pale: Look): void {
  const [box, crest, skirt, wings] = [piece(list, "box"), piece(list, "crest"), piece(list, "skirt"), piece(list, "wings")];
  const [shine, gleam] = [piece(list, "shine", "threat"), piece(list, "gleam", "threat")];
  grille(box, shine, pale);
  twice(box, (half) => {
    const side = gleam.aside();
    flankOf(half, side, pale);
    twice(gleam, (mesh) => mesh.take(side));
    // The posts beside the grille, each with a foot and a carved head.
    const at = front(FACE);
    moulding(half, at, [[rect(0.345, 0.436, 0.7, 1.64), -0.03], [rect(0.345, 0.436, 0.7, 1.64), 0.022, W.main], [rect(0.362, 0.421, 0.73, 1.61), 0.022, W.light], [rect(0.366, 0.417, 0.735, 1.605), 0.01, W.dark]], W.main);
    moulding(half, at, steps(rect(0.335, 0.452, 0.6, 0.715), [[0, -0.03], [0, 0.036, W.main], [0.014, 0.044, W.edge]]), W.light);
    moulding(half, at, steps(rect(0.348, 0.434, 1.36, 1.6), [[0, 0.02], [0.006, 0.032, W.light], [0.016, 0.026, W.dark]]), W.red);
    for (const i of [0, 1, 2]) leaf(half, at, 0.391, 1.555 - i * 0.062, 0.024 - i * 0.004, 0.085, 0.026);
  });
  roof(box);
  rear(box);
  crestOf(crest, box);
  hangings(box, skirt, wings);
  lampOf(list);
}
