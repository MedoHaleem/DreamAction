import { blend, cross, hex, norm, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Part, ring, smooth } from "../../arena/creatures/rig";
import { flow } from "./motion";
import { piece } from "./opera-chamber";
import { curve } from "./sculpt";
import { mix, SIDES, TURN } from "./terror-kit";
import { add, black, bony, brassy, hull, leather, lightOn, type Paint, pipe, piped, plate, rivet, rod, shaded } from "./wheezer-kit";

/** The trunk of the Mouth-Bellows: an iron barrel with a porthole, ribs about a leather bellows, and a pan of a pelvis with the coal-valve on its rim. */

// ---------- The barrel ----------

/** Middle of the porthole, and how it leans: its lower edge stands further out. */
const PORT: Vec3 = [0.005, 1.69, 0.335];
const port = (r: number, out: number, n: number): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => {
  const a = (i / n) * TURN;
  const [x, y] = [Math.sin(a) * r, Math.cos(a) * r * 1.12];
  return [PORT[0] - x, PORT[1] + y, PORT[2] + out - y * 0.21];
});
/** Height, half its width, how far it comes forward and goes back. */
const BARREL = [[1.33, 0.31, 0.29, 0.25], [1.42, 0.362, 0.345, 0.288], [1.54, 0.386, 0.358, 0.302], [1.67, 0.386, 0.335, 0.278], [1.79, 0.348, 0.297, 0.238], [1.875, 0.262, 0.24, 0.19], [1.93, 0.13, 0.13, 0.115]] as const;
const HOW = 16;
/** A point of the barrel's skin at a height, `a` round from the front to his left, a little `out` of it. */
export function onBarrel(y: number, a: number, out = 0): Vec3 {
  const at = (k: 1 | 2 | 3): number => flow(BARREL.map((row) => [row[0], row[k]] as const), y);
  const [s, c] = [Math.sin(a), Math.cos(a)];
  // Squarer than round, as something is that was riveted from plates.
  const k = 1 / (Math.abs(s) ** 2.5 + Math.abs(c) ** 2.5) ** 0.4;
  return [s * k * (at(1) + out), y, c * k * (at(c > 0 ? 2 : 3) + out) - 0.005];
}

function barrel(list: Part[]): void {
  const [mesh, round] = [piece(list, "chest"), piece(list, "chest", "sculpt")];
  const skin: Paint = (p, n, along, round) => {
    const c = plate(0.34 * smooth(1.15, 1.45, lightOn(n)))(p, n, along, round);
    // Seams between its plates, and soot below the porthole.
    const seam = Math.min(Math.abs(p[1] - 1.79), Math.abs(p[1] - 1.42)) < 0.01 ? 0.4 : 1;
    return blend(scale(c, seam), hex("#241c1c"), 0.55 * smooth(0.2, 0.05, Math.abs(p[0])) * smooth(1.6, 1.45, p[1]) * smooth(0.1, 0.3, p[2]));
  };
  // The corners about the porthole are drawn to its edge, and what would lie before it is left out.
  const from = (x: number, y: number): number => Math.hypot(x - PORT[0], (y - PORT[1]) / 1.12);
  hull(mesh, BARREL.map(([y, w, front]) => Array.from({ length: HOW }, (_, i): Vec3 => {
    const p = onBarrel(y, (i / HOW) * TURN), far = from(p[0], y);
    if (p[2] < 0 || far > 0.215 || far < 0.05) return p;
    const [x, up] = [PORT[0] + ((p[0] - PORT[0]) / far) * 0.2, PORT[1] + ((y - PORT[1]) / far) * 0.2];
    return [x, up, front * (1 - Math.abs(x / w) ** 2.5) ** 0.4];
  })), skin, { ends: "last", hole: (p) => p[2] > 0 && from(p[0], p[1]) < 0.165 });
  hull(mesh, [port(0.212, -0.12, 14), port(0.212, 0.012, 14), port(0.198, 0.032, 14), port(0.166, 0.03, 14), port(0.152, -0.01, 14)], (p, n, a, r) => (a > 0.9 || a < 0.1 ? hex("#0f0b0a") : plate(a > 0.3 && a < 0.6 ? 0.6 * lightOn(n) : 0.12)(p, n, a, r)), { planes: 0.6 });
  hull(mesh, [port(0.152, -0.01, 14), port(0.147, -0.21, 14)], (_, __, along) => blend(hex("#231b1d"), black, along * 1.4 > 1 ? 1 : along * 1.4), { ends: "last" });
  for (let i = 0; i < 9; i++) rivet(mesh, port(0.186, 0.036, 9)[i]!, [0, 0.2, 1], 0.0125, plate(0.75));

  for (const s of SIDES) {
    // A riveted strap over each shoulder, and a pipe before it.
    const strap = [[1.44, 0.98], [1.6, 1.0], [1.76, 1.02], [1.86, 1.25], [1.86, 1.9], [1.66, 2.14]].map(([y, a]) => [...onBarrel(y!, s * a!, 0.014), 0.047, 0.017]);
    rod(mesh, strap, plate(0.1), 4, { up: (p) => norm([p[0], (p[1] - 1.62) * 1.2, p[2]]), planes: 0.8 });
    for (const [y, a] of [[1.5, 0.94], [1.6, 1.06], [1.7, 0.94], [1.79, 1.06]] as const) rivet(mesh, onBarrel(y, s * a, 0.031), onBarrel(y, s * a, 1), 0.0125, plate(0.8));
    pipe(round, [[s * 0.283, 1.535, 0.318], [s * 0.286, 1.82, 0.3], [s * 0.296, 1.935, 0.07], [s * 0.36, 1.74, -0.205]], 0.0185, piped(), { sides: 6, steps: 1, soft: true });
    hull(mesh, [ring([s * 0.283, 1.51, 0.312], 0.03, 0.03, 6), ring([s * 0.283, 1.565, 0.32], 0.028, 0.028, 6)], plate(0.3), { ends: "both", planes: 0.8 });
  }
  // The pipe that arches over his back, from his right shoulder in front to his left one behind.
  pipe(round, [[-0.366, 1.73, 0.17], [-0.345, 1.87, 0.17], [-0.235, 1.99, 0.155], [0, 2.045, 0.11], [0.17, 2.018, 0], [0.3, 1.94, -0.12], [0.365, 1.8, -0.24], [0.372, 1.63, -0.33], [0.365, 1.535, -0.335]], 0.0215, piped(), { sides: 6, steps: 1, soft: true });
  hull(mesh, [ring([0.355, 1.51, -0.315], 0.036, 0.036, 6), ring([0.362, 1.57, -0.335], 0.034, 0.034, 6)], brassy(0), { ends: "both", planes: 0.8 });
  const post = (y: number, r: number): Vec3[] => ring([0, y, 0.105], r, r, 6);
  hull(round, [post(1.9, 0.05), post(1.953, 0.036), post(2.0, 0.027), post(2.035, 0.05), post(2.075, 0.038), post(2.095, 0.012)], piped(), { ends: "last", soft: true });

  // A second porthole behind, long blind, and below it a back of riveted plates about the spine.
  const behind = (y: number, out: number): number => onBarrel(y, Math.PI)[2] - out;
  const blind = (r: number, out: number): Vec3[] => Array.from({ length: 11 }, (_, i): Vec3 => { const a = (i / 11) * TURN, y = 1.7 + Math.cos(a) * r; return [Math.sin(a) * r * 1.06, y, behind(y, out)]; });
  hull(mesh, [blind(0.158, -0.01), blind(0.152, 0.024), blind(0.122, 0.026), blind(0.116, 0.008)], (p, n, along, round) => (along > 0.9 ? hex("#0a0709") : plate(along > 0.5 ? 0.4 : 0.1)(p, n, along, round)), { ends: "last", planes: 0.9 });
  // The last bones of the neck, seen through it.
  rod(mesh, [[0.012, 1.765, -0.252, 0.03], [0, 1.72, -0.285, 0.044], [0, 1.665, -0.31, 0.036]], shaded(bony(0), () => 0.6), 5, { ends: "first", planes: 0.9 });
  const back = (y: number, w: number, out: number): Vec3[] => [[-w, 0], [w, 0], [w, 0.022], [w * 0.4, 0.05], [w * -0.4, 0.05], [-w, 0.022]].map(([x, far]): Vec3 => [x!, y, behind(Math.max(1.42, y), out + far!)]);
  const ridged: Paint = (p, n, along, round) => plate(Math.abs(p[0]) < 0.03 ? 0.5 : 0.12)(p, n, along, round);
  hull(mesh, [back(1.3, 0.05, 0.012), back(1.36, 0.064, 0.02), back(1.62, 0.062, 0.022), back(1.665, 0.05, 0.012)], ridged, { ends: "both", planes: 1 });
  for (const s of SIDES) {
    // A plate on either side, held to the spine by two bars and to the pipe above by a strut.
    const z = (x: number): number => -0.315 + Math.max(0, x - 0.1) * 0.35;
    const wing = (x: number, y0: number, y1: number): Vec3[] => { const at: Vec3[] = [[s * x, y0, z(x) + 0.03], [s * x, y0, z(x)], [s * x, y1, z(x)], [s * x, y1, z(x) + 0.03]]; return s > 0 ? at : at.reverse(); };
    hull(mesh, [wing(0.105, 1.345, 1.55), wing(0.195, 1.36, 1.565)], plate(0.12), { ends: "both", planes: 1 });
    for (const y of [1.4, 1.5]) rod(mesh, [[s * 0.05, y, -0.318, 0.016, 0.012], [s * 0.115, y, -0.312, 0.016, 0.012]], plate(0.2), 4, { up: () => [0, 0, -1], planes: 1 });
    rod(mesh, [[s * 0.18, 1.55, -0.285, 0.018, 0.014], [s * 0.3, 1.615, -0.235, 0.018, 0.014]], plate(0.3), 4, { up: () => [0, 0, -1], planes: 1 });
    for (const [x, y] of [[0.125, 1.375], [0.178, 1.385], [0.125, 1.525], [0.178, 1.535]] as const) rivet(mesh, [s * x, y, z(x) - 0.004], [0, 0, -1], 0.0115, plate(0.6));
    for (const y of [1.41, 1.57]) rivet(mesh, [s * 0.044, y, behind(Math.max(1.42, y), 0.05)], [0, 0, -1], 0.0105, plate(0.6));
  }
}
export const TAP = { at: [0.305, 2.03, -0.145] as Vec3, along: norm([0.13, 0.21, -0.09]) } as const;
function tap(list: Part[]): void {
  const stem = piece(list, "chest", "sculpt");
  const foot: Vec3 = [0.2, 1.845, -0.07];
  const at = (k: number, r: number): number[] => [...mix(foot, TAP.at, k), r];
  rod(stem, [at(0, 0.042), at(0.42, 0.04), at(0.44, 0.052), at(0.56, 0.052), at(0.6, 0.022), at(1.06, 0.018)], piped(), 6, { soft: true });
  const wheel = piece(list, "tap");
  const u = norm([TAP.along[1], -TAP.along[0], 0]), v = cross(TAP.along, u);
  const round = (r: number, out: number): Vec3[] => Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TURN; return add(add(add(TAP.at, TAP.along, out), u, Math.cos(a) * r * (i % 3 ? 1 : 0.9)), v, Math.sin(a) * r * (i % 3 ? 1 : 0.9)); });
  hull(wheel, [round(0.02, 0.005), round(0.062, 0.014), round(0.07, 0.028), round(0.052, 0.042), round(0.02, 0.036)], (p, n, a, r) => brassy(a > 0.4 && a < 0.6 ? 0.5 : 0.05)(p, n, a, r), { ends: "last", planes: 0.8 });
}

// ---------- Bellows and ribs ----------

function bellows(list: Part[]): void {
  const mesh = piece(list, "bellows");
  const rows = Array.from({ length: 8 }, (_, i) => {
    const y = 1.0 + i * 0.054, k = smooth(0.98, 1.3, y), out = i % 2;
    return Array.from({ length: 9 }, (_, n): Vec3 => {
      const a = (n / 9) * TURN;
      const sag = 0.012 * Math.cos(a * 2 + i);
      return [Math.sin(a) * (0.13 + 0.155 * k + (out ? 0.035 : 0)), y + sag, -0.045 + Math.cos(a) * (0.12 + 0.15 * k + (out ? 0.035 : 0))];
    });
  });
  // Brown where the furnace has baked it.
  hull(mesh, rows, (p, _, along) => { const ridge = Math.round(along * 7) % 2; return blend(hex(ridge ? "#5a3622" : "#100908"), hex(ridge ? "#33241d" : "#0b0808"), smooth(1.05, 1.35, p[1])); }, { skin: Skin.awning });
}

const RIBS = 6;
/** A rib is a band with a ridge: worn bright on the ridge, near black on the side that looks up or down. */
const ribbed: Paint = (p, n, along, round) => scale(round > 0.2 && round < 0.5 ? plate(0.42)(p, n, along, round) : hex("#0f0c0b"), 0.65 + 0.35 * smooth(-0.2, 0.25, p[2]));
function ribs(list: Part[]): void {
  const mesh = piece(list, "cage");
  for (let i = 0; i < RIBS; i++) for (const s of SIDES) {
    // From the spine round the side and down, lowest beside the middle, and up again to the breastplate.
    const [w, front, thin] = [[0.36, 0.374, 0.376, 0.366, 0.346, 0.312][i]!, [0.37, 0.372, 0.36, 0.338, 0.31, 0.272][i]!, 1 - 0.05 * i];
    const low = [1.385, 1.325, 1.26, 1.19, 1.125, 1.062][i]!;
    const line = [[3.02, 1.52 - 0.058 * i], [1.72, 1.467 - 0.064 * i], [1.15, low + 0.052], [0.68, low + 0.004], [0.36, low + 0.014 + 0.012 * i], [0.12, 1.405 - 0.043 * i]].map(([a, y]): Vec3 => {
      const dent = i === 3 && s > 0 && a! > 1 && a! < 2 ? 0.93 : 1;
      return [s * Math.sin(a!) * w * dent, y!, -0.01 + Math.cos(a!) * (Math.cos(a!) > 0 ? front : 0.292)];
    });
    rod(mesh, line.map((p) => [...p, 0.021 * thin, 0.017]), ribbed, 3, { up: (p) => norm([p[0], 0.08, p[2] * 1.1]) });
  }
  // The breastplate they are riveted to, cut to a point.
  const shield = ([[1.14, 0.004, 0.28], [1.18, 0.034, 0.298], [1.23, 0.05, 0.322], [1.395, 0.057, 0.382], [1.43, 0.045, 0.388]] as const).map(([y, w, z]): Vec3[] => [[0, 0.03], [w * 0.8, 0.022], [w, 0.004], [w * 0.7, -0.016], [-w * 0.7, -0.016], [-w, 0.004], [-w * 0.8, 0.022]].map(([x, out]) => [x!, y, z + out!]));
  hull(mesh, shield, (p, n, a, r) => plate(Math.abs(p[0]) > 0.03 ? 0.5 : 0.08)(p, n, a, r), { ends: "both", planes: 0.7 });
  for (const y of [1.4, 1.34, 1.28, 1.215]) for (const s of SIDES) rivet(mesh, [s * (y < 1.23 ? 0.028 : 0.034), y, 0.028 + flow([[1.14, 0.28], [1.23, 0.322], [1.395, 0.382], [1.43, 0.388]], y)], [0, 0, 1], 0.0095, plate(0.85));
}

// ---------- Pelvis and valve ----------

const pan = (y: number, r: number, dip: number, n = 12): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => {
  const a = (i / n) * TURN, c = Math.cos(a);
  return [Math.sin(a) * r, y - dip * Math.max(0, c) ** 1.4 + 0.02 * Math.max(0, -c), -0.055 + c * r * (c > 0 ? 1.02 : 1)];
});
function pelvis(list: Part[]): void {
  const mesh = piece(list, "hips");
  hull(mesh, [pan(0.742, 0.07, 0), pan(0.785, 0.155, 0), pan(0.875, 0.222, 0.02), pan(0.965, 0.25, 0.072), pan(1.02, 0.256, 0.112), pan(1.034, 0.275, 0.118), pan(1.05, 0.25, 0.12)], (p, n, along) => (along > 0.7 && along < 0.9 ? plate(0.55) : along > 0.6 && along < 0.7 ? plate(0.1) : plate(0))(p, n, along, 0), { ends: "first", planes: 0.85 });
  hull(mesh, [pan(1.05, 0.25, 0.12), pan(0.96, 0.2, 0.06), pan(0.9, 0.1, 0)], (_, __, along) => blend(hex("#6b371c"), hex("#1c0f0c"), along * 1.3 > 1 ? 1 : along * 1.3), { ends: "last" });
  for (const a of [-1.2, -0.72, 0.72, 1.2]) { const c = Math.cos(a); rivet(mesh, [Math.sin(a) * 0.252, 0.985 - 0.085 * Math.max(0, c) ** 1.4, -0.055 + c * 0.255], [Math.sin(a), 0, c], 0.0135, plate(0.7)); }
  // The spine between pan and barrel, each bone with its wings, and a shut hatch behind.
  for (let i = 0; i < 3; i++) {
    const y = 1.09 + i * 0.075, z = -0.27 - 0.008 * i;
    hull(mesh, [ring([0, y - 0.03, z], 0.03, 0.034, 5, Math.PI), ring([0, y, z - 0.012], 0.074, 0.044, 5, Math.PI), ring([0, y + 0.03, z], 0.032, 0.034, 5, Math.PI)], shaded(bony(0), () => 0.4), { ends: "both", planes: 1 });
  }
  const hatch = (r: number, z: number): Vec3[] => Array.from({ length: 10 }, (_, i): Vec3 => [-Math.sin((i / 10) * TURN) * r, 0.965 + Math.cos((i / 10) * TURN) * r, -0.29 - z]).reverse();
  hull(mesh, [hatch(0.112, 0), hatch(0.112, 0.036), hatch(0.082, 0.046), hatch(0.076, 0.026)], (p, n, along, round) => (along > 0.9 ? hex("#0a0709") : plate(along > 0.6 ? 0.5 : 0.1)(p, n, along, round)), { ends: "last", planes: 1 });
  for (const x of [-0.036, 0, 0.036]) rod(mesh, [[x, 0.89 + Math.abs(x) * 0.4, -0.322, 0.011], [x, 1.04 - Math.abs(x) * 0.4, -0.322, 0.011]], plate(0.25), 3);
  for (const s of SIDES) rod(mesh, [[s * 0.095, 0.965, -0.298, 0.03, 0.016], [s * 0.15, 0.965, -0.268, 0.024, 0.014]], plate(0.15), 4, { up: () => [0, 0, -1], ends: "both", planes: 1 });
}

export const VALVE: Vec3 = [0, 1.04, 0.212];
const disc = (r: number, out: number, n: number, turn = 0): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => { const a = turn + (i / n) * TURN; return [Math.cos(a) * r, VALVE[1] + Math.sin(a) * r, VALVE[2] + out]; });
function valve(list: Part[]): void {
  const mesh = piece(list, "hips");
  hull(mesh, [disc(0.12, -0.05, 12), disc(0.133, -0.004, 12), disc(0.126, 0.022, 12), disc(0.107, 0.024, 12), disc(0.099, -0.012, 12)], shaded(brassy(-0.05), (_, a) => (a > 0.9 ? 0.5 : 0.78)), { ends: "first" });
  for (let i = 0; i < 6; i++) rivet(mesh, disc(0.117, 0.024, 6, 0.52)[i]!, [0, 0, 1], 0.0105, brassy(0.5));
  for (const s of SIDES) rod(mesh, [[s * 0.1, 1.0, 0.18, 0.022, 0.01], [s * 0.19, 0.965, 0.125, 0.022, 0.01]], plate(0.4), 4, { up: () => [s * 0.5, 0, 1] });
  // A bed of coals: white-hot cracks between lumps that have begun to dim.
  const coals = piece(list, "hips", "weak");
  const bed = (r: number, out: number, n: number): Vec3[] => disc(r, out, n).map(([x, y, z], i) => [x, y, z + 0.012 * Math.sin(i * 2.6 + r * 60)]);
  const [low, mid, hot] = [hex("#c4560e"), hex("#ffb02e"), hex("#ffe9a6")];
  const burn: Paint = ([x, y]) => {
    const r = Math.hypot(x, y - VALVE[1] - 0.012) / 0.1;
    const lump = 0.5 + 0.5 * Math.sin(x * 95 + 1) * Math.sin(y * 88 + x * 30);
    return blend(blend(hot, mid, smooth(0.12, 0.55, r + 0.25 * lump)), low, smooth(0.55, 1.05, r + 0.3 * (1 - lump)));
  };
  hull(coals, [bed(0.101, -0.012, 12), bed(0.074, 0.002, 12), bed(0.04, 0.012, 12), bed(0.014, 0.014, 12)], burn, { ends: "last" });
}
/** The three-armed guard before the coals, that turns with his breath. */
function guard(list: Part[]): void {
  const mesh = piece(list, "guard");
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i / 3) * TURN;
    const at = (r: number, out: number): Vec3 => [Math.cos(a) * r, VALVE[1] + Math.sin(a) * r, VALVE[2] + out];
    rod(mesh, [[...at(0.018, 0.024), 0.01, 0.006], [...at(0.07, 0.026), 0.0125, 0.007], [...at(0.106, 0.02), 0.02, 0.007]], shaded(brassy(0), () => 0.62), 4, { up: () => [0, 0, 1] });
  }
  hull(mesh, [disc(0.03, 0.012, 6), disc(0.031, 0.03, 6), disc(0.018, 0.041, 6)], shaded(brassy(0.1), () => 0.8), { ends: "last" });
}

// ---------- What hangs on it ----------

export const LINKS = [[0.215, 1.055, 0.145], [0.225, 0.955, 0.165], [0.225, 0.855, 0.17]] as const;
function chains(list: Part[]): void {
  LINKS.forEach(([x, y, z], b) => {
    const mesh = piece(list, `chain${b}`);
    for (let i = 0; i < (b < 2 ? 2 : 1); i++) {
      const turned = (b * 2 + i) % 2, top = y - i * 0.05;
      const line = Array.from({ length: 5 }, (_, n) => { const a = (n / 4 + 0.125) * TURN, w = Math.sin(a) * 0.017; return [-x + (turned ? w : 0), top - 0.03 + Math.cos(a) * 0.038, z + (turned ? 0 : w), 0.0062]; });
      rod(mesh, line, plate(0.4), 3, { up: () => (turned ? [0, 0, 1] : [1, 0, 0]) });
    }
  });
  // A hose from the pan into the leather of his left thigh.
  const hose = piece(list, "hips", "plain", (p) => ({ bone: "thigh1", share: smooth(0.86, 0.68, p[1]) * smooth(0.25, 0.32, p[0]) }));
  rod(hose, curve([[0.235, 0.9, -0.02], [0.33, 0.9, 0], [0.395, 0.82, 0.01], [0.385, 0.72, 0.03], [0.3, 0.69, 0.05]], 1).map((p) => [...p, 0.014]), leather(0.25), 4);
}

export function trunk(list: Part[]): void {
  barrel(list);
  tap(list);
  bellows(list);
  ribs(list);
  pelvis(list);
  valve(list);
  guard(list);
  chains(list);
  // Six bones of a neck, each a little askew; the last ones go with the skull, the first ones stay in the dark.
  const neck = piece(list, "neck", "plain", (p) => ({ bone: "skull", share: 0.85 * smooth(0.36, 0.5, p[2]) }));
  const line = curve([[0.02, 1.67, 0.12], [-0.03, 1.665, 0.25], [-0.11, 1.68, 0.36], [-0.2, 1.7, 0.47]], 2);
  line.slice(0, 6).forEach((a, i) => {
    if (i === 0) return;
    const b = line[i + 1]!, at = (k: number): Vec3 => mix(a as unknown as Vec3, b as unknown as Vec3, k);
    rod(neck, [[...at(0.08), 0.034, 0.03], [...at(0.28), 0.057, 0.05], [...at(0.7), 0.054, 0.052], [...at(0.92), 0.033, 0.03]], shaded(bony(i % 2 ? -0.1 : 0.12), (p, k) => (0.55 + 0.45 * smooth(0.24, 0.4, p[2])) * (0.7 + 0.3 * Math.sin(k * Math.PI))), 5, { ends: "both" });
    // The spine of each vertebra.
    rod(neck, [[...add(at(0.5), [0, 0.04, 0]), 0.012], [...add(at(0.3), [0, 0.085, 0]), 0.006]], shaded(bony(0), () => 0.75), 3, { ends: "last" });
  });
}
