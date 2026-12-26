import { blend, hex, type PaintMesh, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Part, smooth } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { curve } from "./sculpt";
import { TAILS } from "./swaddler-rig";
import { dice, type Dot, face, four, lashing, tint } from "./swaddler-wood";
import { TURN } from "./terror-kit";

/** What the Attic-Swaddler has wrapped up: one strip of old muslin over the other, and under them the shape of somebody. */

export const [DEEP, SHADE, MUSLIN, PALE, LIGHT] = [hex("#2e1f14"), hex("#6a5232"), hex("#998259"), hex("#c0aa79"), hex("#dcc99a")];
/** Where it hung too near the flame, and where the damp of the attic got at it. */
const [SINGED, STAIN] = [hex("#2b1a10"), hex("#7f7350")];
const weathered = (c: Rgb, [x, y, z]: Vec3, old: number): Rgb => {
  const near = z > 0 ? Math.max(0, 1 - Math.max(0, Math.hypot(x / 0.2, (y - 1.15) / 0.24) - 0.93) * 3.6) : 0;
  return blend(blend(c, STAIN, old), SINGED, 0.72 * near ** 1.6);
};

/** Height, half its width, half its depth, and how far its middle stands out in front. */
type Row = readonly [y: number, w: number, d: number, z: number];
export interface Shape { rows: readonly (readonly number[])[] }
const shaped = (rows: readonly Row[]): Shape => ({ rows: curve(rows, 4) });
/** Soles, ankles, knees, hips, chest, shoulders, neck. */
export const BODY = shaped([
  [2.15, 0.03, 0.03, 0], [2.12, 0.1, 0.095, 0], [2.03, 0.145, 0.135, 0.012], [1.94, 0.143, 0.13, 0.008], [1.875, 0.12, 0.108, 0], [1.79, 0.146, 0.124, 0.004], [1.66, 0.19, 0.158, 0.026], [1.52, 0.222, 0.17, 0.004],
  [1.37, 0.256, 0.188, -0.012], [1.22, 0.288, 0.214, 0.006], [1.08, 0.302, 0.224, 0.014], [0.98, 0.29, 0.21, 0.008], [0.89, 0.222, 0.168, 0], [0.82, 0.124, 0.115, 0], [0.74, 0.1, 0.095, 0],
]);
export const HEAD = shaped([[0.83, 0.075, 0.08, 0], [0.79, 0.112, 0.115, 0.004], [0.71, 0.15, 0.15, 0.012], [0.6, 0.171, 0.172, 0.014], [0.49, 0.168, 0.172, 0.008], [0.41, 0.135, 0.142, 0], [0.36, 0.078, 0.085, 0], [0.343, 0.02, 0.02, 0]]);
export function sizeAt({ rows }: Shape, y: number): [w: number, d: number, z: number] {
  let i = rows.findIndex((row) => row[0]! <= y);
  if (i < 0) i = rows.length - 1;
  const [a, b] = [rows[Math.max(0, i - 1)]!, rows[i]!];
  const k = a === b ? 0 : Math.min(1, Math.max(0, (y - a[0]!) / (b[0]! - a[0]!)));
  return [lerp(a[1]!, b[1]!, k), lerp(a[2]!, b[2]!, k), lerp(a[3]!, b[3]!, k)];
}
/** A point on it, `a` round it from the front towards its left, `out` above its skin. */
export function on(shape: Shape, y: number, a: number, out = 0): Vec3 {
  const [w, d, z] = sizeAt(shape, y);
  return [Math.sin(a) * (w + out), y, z + Math.cos(a) * (d + out)];
}
export const away = (a: number, up = 0): Vec3 => [Math.sin(a), up, Math.cos(a)];

/** The hole in its breast, as an arch: how far to each side of the middle it is open at a height. */
export const hole = (y: number): number => {
  const k = (y - 1.13) / (y > 1.13 ? 0.245 : 0.2);
  return Math.abs(k) >= 1 ? 0 : 0.2 * Math.sqrt(1 - Math.abs(k) ** 2.4) + 0.006 * Math.sin(y * 70);
};

export interface Strip {
  y: number;
  /** How much higher it lies on one side than on the other, and where round it is highest. */
  tilt: number;
  turn?: number;
  high: number;
  /** How far above the skin its free edge lies. */
  out?: number;
  /** Its free edge is the upper one. */
  up?: boolean;
  tone?: number;
  /** It ends at the hole in the breast. */
  cut?: boolean;
  parts?: number;
}
/** One strip all the way round: tucked in along one edge, with the shadow of its thickness along the other. */
export function wind(mesh: PaintMesh, shape: Shape, { y, tilt, turn = Math.PI / 2, high, out = 0.012, up = false, tone = 0.5, cut = false, parts = 14 }: Strip, seed: number): void {
  const lies = (a: number, edge: number): number => y + tilt * Math.cos(a - turn) + high * edge * (0.86 + 0.28 * dice(seed, Math.round((a % TURN) * 2.2) % 13)) + 0.006 * Math.sin(a * 3 + seed);
  // Tucked in, its middle, its free edge, and under that edge.
  const edges = (up ? [[-0.5, 0.001], [0.12, out * 0.8], [0.5, out], [0.46, 0]] : [[0.5, 0.001], [-0.12, out * 0.8], [-0.5, out], [-0.46, 0]]) as [number, number][];
  const stops = edges.map(([edge]) => {
    if (!cut) return [0, 0];
    return [1, -1].map((s) => {
      let a = 0.3;
      for (let i = 0; i < 9; i++) { const high = lies(s * a, edge); a = lerp(a, Math.asin(Math.min(0.95, hole(high) / sizeAt(shape, high)[0])), 0.7); }
      return a < 0.02 ? 0 : a;
    }) as [number, number];
  });
  // Some strips are older than the others.
  const old = dice(seed, 77) ** 2 * 0.75;
  const cols = Array.from({ length: parts + 1 }, (_, i) => edges.map(([edge, far], e): { a: number; dot: Dot } => {
    // A whole round begins at the back, where nobody looks for the seam.
    const a = cut ? lerp(stops[e]![0]!, TURN - stops[e]![1]!, i / parts) : Math.PI + (i / parts) * TURN;
    const streak = dice(seed + e, i % parts);
    const color = e === 0 ? blend(SHADE, MUSLIN, 0.5 * streak) : e === 1 ? blend(MUSLIN, PALE, Math.min(1, tone + 0.5 * streak)) : e === 2 ? blend(PALE, LIGHT, Math.min(1, tone * 0.8 + 0.6 * streak)) : DEEP;
    const p = on(shape, lies(a, edge), a, far);
    return { a, dot: [p, shape === BODY ? weathered(color, p, old) : blend(color, STAIN, old)] };
  }));
  for (let i = 0; i < parts; i++) for (let e = 0; e < 3; e++) {
    const [p, q, r, s] = [cols[i]![e]!, cols[i + 1]![e]!, cols[i + 1]![e + 1]!, cols[i]![e + 1]!];
    four(mesh, p.dot, q.dot, r.dot, s.dot, away((p.a + q.a) / 2, e === 2 ? (up ? 4 : -4) : 0), Skin.awning);
  }
  // Here and there its edge has frayed, and a thread stands out.
  for (const n of [0, 1]) {
    const a = 0.9 + n * 2.6 + 1.6 * dice(seed, 31 + n);
    const [root, way] = [lies(a, edges[2]![0]), up ? 1 : -1];
    if (Math.abs(root - y) > high * 2) continue;
    const [m, k, tip] = [on(shape, root, a - 0.05, out * 0.9), on(shape, root, a + 0.05, out * 0.9), on(shape, root + way * (0.02 + 0.03 * dice(seed, n)), a + 0.09, out + 0.012)];
    face(mesh, [m, PALE], [k, PALE], [tip, LIGHT], away(a), Skin.awning);
  }
}
/** What shows between the strips: older cloth, dark. */
export function under(mesh: PaintMesh, shape: Shape, heights: readonly number[], cols: number, open: (y: number, a: number) => boolean = () => false): void {
  const dot = (y: number, a: number): Dot => [on(shape, y, a, -0.005), blend(DEEP, SHADE, 0.35 + 0.5 * dice(y * 9, a))];
  for (let r = 0; r + 1 < heights.length; r++) for (let i = 0; i < cols; i++) {
    const [y, h, a, b] = [heights[r]!, heights[r + 1]!, ((i - 0.5) / cols) * TURN, ((i + 0.5) / cols) * TURN];
    if (!open((y + h) / 2, (a + b) / 2)) four(mesh, dot(y, a), dot(y, b), dot(h, b), dot(h, a), away((a + b) / 2, r === 0 ? 0.8 : 0), Skin.awning);
  }
}
/** A hole with rolled lips laid on the cloth: `ring` gives its rim in angle and height, `fill` what is seen in it. */
export function slit(mesh: PaintMesh, shape: Shape, ring: readonly (readonly [a: number, y: number])[], lip: number, fill: Rgb, inside: PaintMesh = mesh, glow?: Rgb): void {
  const n = ring.length;
  const [ma, my] = [0, 1].map((k) => ring.reduce((sum, p) => sum + p[k]!, 0) / n) as [number, number];
  const dots = ring.map(([a, y], i) => [[1 + lip * 6, 0.013, SHADE], [1 + lip * 2.5, 0.013 + lip * 0.62, i % 2 ? LIGHT : PALE], [1, 0.018, DEEP]].map(([k, out, color]): Dot => {
    const [b, h] = [ma + (a - ma) * (k as number), my + (y - my) * (k as number)];
    return [on(shape, h, b, out as number), color as Rgb];
  }));
  ring.forEach((_, i) => {
    const j = (i + 1) % n;
    for (const e of [0, 1]) four(mesh, dots[i]![e]!, dots[j]![e]!, dots[j]![e + 1]!, dots[i]![e + 1]!, away(ma), Skin.awning);
    face(inside, [dots[i]![2]![0], fill], [dots[j]![2]![0], fill], [on(shape, my, ma, 0.016), glow ?? fill], away(ma), Skin.awning);
  });
}

export function body(list: Part[]): void {
  const legs = piece(list, "bundle");
  list[list.length - 1]!.bend = ([, y]) => ({ bone: "chest", share: smooth(1.72, 1.34, y) });
  under(legs, BODY, [2.15, 2.11, 2.02, 1.88, 1.66, 1.38], 9);
  // The soles, which nobody sees until it lies on the floor.
  const soles = Array.from({ length: 6 }, (_, i): Dot => [on(BODY, 2.135, (i / 6) * TURN, 0.004), i % 2 ? MUSLIN : SHADE]);
  soles.forEach((p, i) => face(legs, p, soles[(i + 1) % 6]!, [[0, 2.15, 0], MUSLIN], [0, 1, 0], Skin.awning));
  const upper: Strip[] = [
    { y: 2.085, tilt: 0.04, turn: 1.9, high: 0.085, parts: 10 }, { y: 2.03, tilt: 0.07, turn: 1.4, high: 0.085, tone: 0.7, parts: 11, up: true }, { y: 1.96, tilt: 0.06, high: 0.085, parts: 11, up: true, tone: 0.4 },
    { y: 1.868, tilt: 0.008, high: 0.06, out: 0.018, tone: 0.85, parts: 12 }, { y: 1.8, tilt: 0.035, turn: 4.4, high: 0.095, tone: 0.55, parts: 12 }, { y: 1.72, tilt: 0.075, high: 0.095, tone: 0.75, parts: 13 }, { y: 1.655, tilt: 0.06, turn: 4.9, high: 0.1, tone: 0.35 },
    { y: 1.55, tilt: 0.05, turn: 4.4, high: 0.12, tone: 0.45 }, { y: 1.6, tilt: 0.1, turn: 1.4, high: 0.085, tone: 0.95, out: 0.02 }, { y: 1.45, tilt: 0.05, turn: 5, high: 0.12, tone: 0.35 }, { y: 1.47, tilt: 0.12, turn: 1.45, high: 0.095, tone: 1, out: 0.022 },
  ];
  lashing(legs, [0, 2.09, 0], [0, 2.145, 0], 0.052, 0.05, 2, 3, 0.015);
  upper.forEach((strip, i) => wind(legs, BODY, strip, i));
  const chest = piece(list, "chest");
  list[list.length - 1]!.bend = ([, y]) => ({ bone: "head", share: smooth(0.9, 0.77, y) * 0.7 });
  under(chest, BODY, [1.38, 1.24, 1.08, 0.985, 0.85, 0.74], 9, (y, a) => y > 1 && Math.cos(a) > 0.73);
  // Beside the hole too, between its lip and the cloth that goes round.
  const beside = (y: number, a: number): Dot => [on(BODY, y, a, -0.003), SHADE];
  for (const s of [1, -1]) for (const [y, h] of [[1.24, 1.4], [1.08, 1.24], [0.94, 1.08]] as const) four(chest, beside(y, s * 0.84), beside(y, s * 1.07), beside(h, s * 1.07), beside(h, s * 0.84), away(s), Skin.awning);
  const lower: Strip[] = [
    { y: 1.375, tilt: 0.05, turn: 4.6, high: 0.12, tone: 0.5, cut: true }, { y: 1.3, tilt: 0.06, high: 0.11, tone: 0.75, cut: true }, { y: 1.225, tilt: 0.055, turn: 4.4, high: 0.11, tone: 0.45, cut: true }, { y: 1.15, tilt: 0.045, high: 0.11, tone: 0.8, cut: true }, { y: 1.075, tilt: 0.05, turn: 4.9, high: 0.11, tone: 0.4, cut: true },
    { y: 1.0, tilt: 0.05, turn: 4.5, high: 0.11, tone: 0.6, cut: true }, { y: 0.925, tilt: 0.07, turn: 4.6, high: 0.1, tone: 0.8 }, { y: 0.98, tilt: 0.105, turn: 1.35, high: 0.09, tone: 1, out: 0.022 }, { y: 0.875, tilt: 0.035, high: 0.09, tone: 0.45, up: true, parts: 12 },
    { y: 0.825, tilt: 0.02, turn: 4, high: 0.065, tone: 0.3, parts: 11, up: true }, { y: 0.785, tilt: 0.012, high: 0.045, tone: 0.5, parts: 10, up: true },
  ];
  lower.forEach((strip, i) => wind(chest, BODY, strip, i + 20));
  // Knuckles that press through, where its hands are crossed under the cloth.
  for (const [a, y, wide] of [[-0.42, 1.575, 0.19], [0.34, 1.425, 0.16]] as const) {
    slit(legs, BODY, Array.from({ length: 6 }, (_, i) => [a + Math.cos((i / 6) * TURN) * wide, y + Math.sin((i / 6) * TURN) * 0.036 + Math.cos((i / 6) * TURN) * 0.03]), 0.014, DEEP);
    for (const k of [-0.55, 0.05, 0.6]) lump(legs, on(BODY, y + k * 0.03, a + k * wide, 0.014), [0.021, 0.022, 0.02], LIGHT, PALE);
  }
  for (const [i, tail] of TAILS.entries()) {
    const mesh = piece(list, `tail${i}`);
    list[list.length - 1]!.bend = ([, y]) => ({ bone: `tip${i}`, share: smooth(tail.at[1] - tail.long * 0.18, tail.at[1] - tail.long * 0.72, y) });
    ribbon(mesh, tail.at, tail.long, tail.wide, tail.face, i);
  }
}
/** A small round thing, lit from above. */
export function lump(mesh: PaintMesh, [x, y, z]: Vec3, [w, h, d]: Vec3, top: Rgb, foot: Rgb): void {
  const at = (r: number, i: number): Dot => { const [b, a] = [(r / 3) * Math.PI, (i / 5) * TURN]; return [[x + Math.sin(b) * Math.sin(a) * w, y + Math.cos(b) * h, z + Math.sin(b) * Math.cos(a) * d], blend(top, foot, r / 3)]; };
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const a = ((i + 0.5) / 5) * TURN; four(mesh, at(r, i), at(r, i + 1), at(r + 1, i + 1), at(r + 1, i), [Math.sin(a), 1 - r, Math.cos(a)]); }
}
/** A loose end: it curls, narrows and frays. */
function ribbon(mesh: PaintMesh, [x, y, z]: Vec3, long: number, wide: number, facing: number, seed: number): void {
  const rows = 7;
  const side: Vec3 = [Math.cos(facing), 0, -Math.sin(facing)], out = away(facing);
  const at = (r: number, s: number): Dot => {
    const k = r / rows;
    const w = wide * (1 - 0.35 * k + 0.12 * Math.sin(k * 9 + seed)) * s;
    const curl = 0.028 * Math.sin(k * 7 + seed) + 0.4 * w * Math.sin(k * 5 + seed * 2) + 0.012 * (s === 0 ? 1 : 0) + 0.012;
    const drop = r === rows ? long * (0.06 * dice(seed, s + 2) - (s === 0 ? 0.13 : 0)) : 0;
    return [[x + side[0] * w + out[0] * curl, y - k * long - drop, z + side[2] * w + out[2] * curl], tint(blend(blend(PALE, LIGHT, dice(seed, r)), MUSLIN, k * 0.9), s === 0 ? 1.05 : 0.86)];
  };
  for (let r = 0; r < rows; r++) for (const s of [-1, 0]) for (const way of [1, -1]) {
    const dim = ([p, c]: Dot): Dot => [p, way > 0 ? c : tint(c, 0.6)];
    four(mesh, dim(at(r, s)), dim(at(r, s + 1)), dim(at(r + 1, s + 1)), dim(at(r + 1, s)), [out[0] * way, 0, out[2] * way], Skin.awning);
  }
}
