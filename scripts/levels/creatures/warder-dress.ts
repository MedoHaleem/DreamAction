import { FINE_STROKES, hex, type PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, lerp, ring, smooth } from "../../arena/creatures/rig";
import { knob, mix, TURN } from "./terror-kit";
import { along, chance, CLOTH, hide, hill, LINING, shadeOf, tears, tone, wash } from "./warder-bones";

/** What the Night-Nurse wears: a skirt with a slit over her right knee, a sash, a bodice torn open before and behind, and sleeves in rags. */

const cloth = (k: number): Rgb => shadeOf(CLOTH, k);
const skin = Skin.awning;
/** How far each line of the skirt stands out, -1 to 1: a few folds, none as wide as the next. */
const PLEATS = [0.1, 0.8, 1, 0.3, -0.7, -1, -0.5, 0.1, 0.6, 0.9, 0.7, -0.2, -0.9, 0.2, 1, 0.5, -0.4, -1, -0.8, -0.1, 0.5, 0.9, 0, -0.6] as const;
/** They run aslant: on their way down they pass over to the next line and the one after that. */
const pleat = (r: number, i: number): number => { const at = i + 24 - 0.42 * r; const n = Math.floor(at); return lerp(PLEATS[n % 24]!, PLEATS[(n + 1) % 24]!, at - n); };

/** How long the strips of the hem are, from the slit on round to it. */
const RAGS = [0.12, 0.03, 0.15, 0.25, 0.05, 0.1, 0.02, 0.21, 0.11, 0.04, 0.16, 0.08, 0.14, 0.03, 0.19, 0.1, 0.05, 0.13, 0.17, 0.04, 0.09, 0.15, 0.06, 0.18] as const;

const SLIT = -0.66;
const SKIRT = [[1.655, 0.188, 0.145, 0.03], [1.56, 0.194, 0.15, 0.03], [1.455, 0.262, 0.2, 0.022], [1.25, 0.283, 0.222, 0.014], [1.02, 0.31, 0.251, 0.006], [0.76, 0.338, 0.278, -0.006], [0.535, 0.352, 0.298, -0.018]] as const;
export function skirt(mesh: PaintMesh): void {
  const columns = PLEATS.length;
  const last = SKIRT.length - 1;
  const rows = SKIRT.map(([y, w, d, z], r) => Array.from({ length: columns + 1 }, (_, i): Vec3 => {
    // More of its lines lie in front, where one looks.
    const t = i / columns;
    const x = t - 0.088 * (Math.sin((t - 0.1) * TURN) + Math.sin(0.1 * TURN));
    const open = smooth(1.06, 0.62, y);
    // The planes in front run from her right hip down to her left.
    const a = SLIT + lerp(0.34 * open, TURN - 0.3 * open, x) + 0.55 * smooth(0, 0.13, x) * smooth(1, 0.45, x) * smooth(1.6, 0.6, y);
    const k = 1 + pleat(r, i % columns) * (0.025 + 0.06 * smooth(1.5, 0.8, y) + 0.035 * smooth(0.9, 0.5, y)) + 0.05 * hill(y, 1.46, 0.05) * hill(Math.cos(a), 0, 0.5) + 0.1 * smooth(1, 0.62, y) * hill(Math.sin(a), -1, 0.3);
    return [Math.sin(a) * w * k, r === last ? y - 0.09 * chance(i + 9) + 0.035 : y - (r === 2 ? 0.03 * pleat(r, (i + 3) % columns) : 0), z + Math.cos(a) * d * k];
  }));
  const tint = (r: number, i: number): Rgb => {
    const y = SKIRT[r]![0];
    // One long light plane lies in front, another over her left hip; broad strokes run down the rest.
    const lit = 0.24 * hill(i, 2.2 + 2.2 * smooth(1.4, 0.7, y), 1.3) + 0.1 * hill(i, 8, 1.6) * smooth(1.5, 1.1, y) + 0.2 * hill(i, 12 + 2 * smooth(1.5, 0.6, y), 0.9) + 0.14 * hill(i, 18 + smooth(1.5, 0.6, y), 0.8);
    return cloth(0.35 + (0.22 + 0.1 * smooth(1, 0.55, y)) * pleat(r, i % columns) + lit + 0.08 * (chance(i * 3 + 2) - 0.5) - 0.22 * hill(r, 0.8, 0.8) - 0.1 * smooth(0.8, 0.5, y));
  };
  hide(mesh, rows, tint, { skin, planes: 0.3, inner: () => LINING, seen: (r, i) => r > 4 || (r === 4 && i > 8) });
  // Behind, where its lines lie far apart, each piece of the hem is torn once more.
  const [hem, lines]: [Vec3[], number[]] = [[], []];
  rows[last]!.forEach((p, i) => {
    hem.push(p);
    lines.push(i);
    if (i > 8 && i < 21) { hem.push(mix(p, rows[last]![i + 1]!, 0.36 + 0.28 * chance(i))); lines.push(i); }
  });
  const long = (n: number): number => (lines[n]! > 8 && lines[n]! < 21 ? 0.05 + 0.15 * chance(n * 7 + 3) : RAGS[lines[n]! % columns]!);
  tears(mesh, hem, long, (n, down) => scale(tint(last, lines[n]!), 0.95 - 0.3 * down));
  // The hem has been dragged through wet ash.
  wash(mesh, hex("#6a6259"), ([x, y, z]) => 0.42 * smooth(0.75, 0.38, y + 0.1 * Math.sin(x * 23 + z * 17)), 0.016);
  // Long tears run up from the hem, wide below and thin as a hair at their end, and lean the way the folds do.
  const at = (i: number, r: number, out: number): Vec3 => {
    const [a, b] = [Math.floor(i), Math.min(last - 1, Math.floor(r))];
    const p = mix(mix(rows[b]![a]!, rows[b]![a + 1]!, i - a), mix(rows[b + 1]![a]!, rows[b + 1]![a + 1]!, i - a), r - b);
    return [p[0] * (1 + out), p[1], p[2] * (1 + out)];
  };
  for (const [i, wide, up] of [[2.75, 0.34, 3.7], [5.2, 0.3, 4.6], [7.6, 0.36, 3.4], [12.4, 0.2, 3.9], [15.5, 0.24, 4.4], [18.6, 0.2, 3.6]] as const) {
    const [low, half] = [lerp(up, last, 0.98), lerp(up, last, 0.45)];
    const [a, b, c, d, tip] = [at(i - wide, low, 0.016), at(i + wide, low, 0.016), at(i + wide * 0.35 - 0.2, half, 0.022), at(i - wide * 0.55 - 0.2, half, 0.022), at(i - 0.45, up, 0.016)];
    for (const [p, q, s] of [[a, b, c], [a, c, d], [d, c, tip]] as const) facet(mesh, p, q, s, { color: LINING, skin, map: FINE_STROKES });
  }
}

export function sash(mesh: PaintMesh, tails: PaintMesh): void {
  const profile = [[1.646, -0.014], [1.628, 0.021], [1.598, 0.005], [1.584, 0.021], [1.556, 0.016], [1.546, -0.012]] as const;
  const rows = profile.map(([y, out], r) => { const one = ring([0, y, 0.03], 0.196 + out, 0.152 + out, 13).map(([x, h, z], i): Vec3 => [x, h + 0.011 * Math.sin(i * 1.45 + (r > 2 ? 2 : 0)), z]); return [...one, one[0]!]; });
  hide(mesh, rows, (r, i) => cloth([0.2, 0.72, 0.02, 0.66, 0.36, 0.05][r]! + 0.3 * (chance((i % 13) + (r > 2 ? 40 : 0)) - 0.5)), { skin, planes: 0.5 });
  const look = { color: cloth(0.62), skin };
  knob(mesh, [0.138, 1.6, 0.172], [0.036, 0.044, 0.032], look, 7);
  knob(mesh, [0.09, 1.612, 0.186], [0.03, 0.026, 0.018], tone(look, 0.75), 5);
  const tail = (line: readonly (readonly [number, number, number, number])[]): void => hide(tails, line.map(([x, y, z, w]) => [[x - w, y, z], [x - 0.2 * w, y - 0.006, z + 0.016], [x + w, y, z - 0.004]] as Vec3[]), (r, i) => cloth([0.3, 0.85, 0.5][i]! - 0.07 * r), { skin, inner: () => cloth(0.12) });
  tail([[0.125, 1.575, 0.185, 0.02], [0.128, 1.46, 0.222, 0.026], [0.118, 1.36, 0.23, 0.024], [0.126, 1.265, 0.245, 0.003]]);
  tail([[0.15, 1.575, 0.178, 0.02], [0.18, 1.45, 0.196, 0.028], [0.198, 1.32, 0.206, 0.03], [0.224, 1.2, 0.214, 0.003]]);
}

/** Half its width and depth and its middle, at each height. It hangs over the sash. */
const BODICE = [[1.622, 0.18, 0.138, 0.03], [1.655, 0.218, 0.172, 0.027], [1.72, 0.227, 0.182, 0.02], [1.8, 0.228, 0.184, 0.01], [1.9, 0.24, 0.19, -0.01], [2.02, 0.255, 0.194, -0.026], [2.1, 0.255, 0.182, -0.038], [2.165, 0.205, 0.142, -0.04]] as const;
export const bodiceAt = (a: number, y: number, k = 1): Vec3 => {
  const [w, d, z] = along(BODICE, y) as [number, number, number];
  return [Math.sin(a) * w * k, y, z + Math.cos(a) * d * k];
};
/** Up to where the cloth reaches at each angle, and from where on it goes on above a hole; `null` where it is whole. */
const TORN: readonly (readonly [angle: number, low: number, high?: number])[] = [
  [-1.08, 2.165], [-0.93, 2.06], [-0.76, 1.94], [-0.6, 1.915], [-0.45, 1.84], [-0.33, 1.81], [-0.2, 1.735], [-0.08, 1.79], [0.03, 1.745], [0.12, 1.785], [0.23, 1.75], [0.34, 1.84], [0.48, 1.845], [0.62, 1.93], [0.8, 1.965], [0.96, 2.08], [1.1, 2.165],
  [1.45, 1.95, 1.95], [1.8, 1.95, 1.95], [2.12, 2.04, 2.04], [2.3, 1.97, 2.12], [2.5, 1.92, 2.13], [2.68, 1.86, 2.12], [2.84, 1.76, 2.12], [2.98, 1.8, 2.11], [3.1, 1.88, 2.11], [3.24, 1.97, 2.1], [3.36, 2.03, 2.03],
  [3.48, 1.9, 2.0], [3.64, 1.87, 2.05], [3.84, 1.95, 2.1], [4.0, 2.1, 2.1], [4.4, 1.95, 1.95], [4.8, 1.95, 1.95], [TURN - 1.08, 2.165],
];
/** Folds of the wrap: they run from her left shoulder down to her right hip, close together over the sash. */
const wrap = (a: number, y: number): number => Math.sin(5.2 * a + 9 * y) * 0.6 + Math.sin(11 * a - 14 * y + 1.3) * 0.4 * smooth(1.95, 1.65, y);
export function bodice(mesh: PaintMesh): void {
  const TOP = 2.165;
  const strip = (to: (one: (typeof TORN)[number]) => number, low: (one: (typeof TORN)[number]) => number, count: number): Vec3[][] =>
    Array.from({ length: count + 1 }, (_, r) => TORN.map((one) => { const y = lerp(to(one), low(one), r / count); return bodiceAt(one[0], y, 1 + 0.05 * wrap(one[0], y)); }));
  const tint = (torn: number) => (r: number, i: number, y: number): Rgb => cloth(0.36 + 0.2 * wrap(TORN[i]![0], y) + 0.12 * (chance(i * 5) - 0.5) - 0.25 * smooth(1.72, 1.62, y) + (r === torn ? 0.22 : 0));
  const lay = (rows: readonly (readonly Vec3[])[], paints: ReturnType<typeof tint>): void => hide(mesh, rows, (r, i) => paints(r, i, rows[r]![i]![1]), { skin, planes: 0.6 });
  lay(strip((one) => one[1], () => BODICE[0][0], 4), tint(0));
  lay(strip(() => TOP, (one) => (one[2] === undefined ? TOP : one[2]), 2), tint(2));
  // The vial lights the edges of the cloth from within.
  wash(mesh, hex("#9a4a20"), ([x, y, z]) => 0.42 * smooth(0.165, 0.08, Math.hypot(x, (y - 1.87) * 0.85, z - 0.17)) * smooth(0.02, 0.12, z));
  // Rags that still hang in the opening.
  for (const [i, x] of [[5, 0.02], [8, 0], [10, -0.02]] as const) {
    const [a, b] = [bodiceAt(TORN[i]![0], TORN[i]![1], 1.02), bodiceAt(TORN[i + 1]![0], TORN[i + 1]![1], 1.02)];
    tears(mesh, [a, b], () => 0.07 + 0.03 * chance(i), (_, down) => cloth(0.6 - 0.3 * down), LINING, [x, 0, 0.25]);
  }
  // The collar stands up behind her neck and lies over her shoulders.
  const collar = [[2.128, 0.246, 0.172, -0.04], [2.172, 0.224, 0.158, -0.045], [2.206, 0.186, 0.13, -0.045], [2.165, 0.16, 0.108, -0.04]] as const;
  const rows = collar.map(([y, w, d, z], r) => Array.from({ length: 11 }, (_, i): Vec3 => {
    const a = lerp(0.98, TURN - 0.98, i / 10);
    const behind = smooth(0.2, -0.9, Math.cos(a));
    return [Math.sin(a) * w, y + (r ? 0.012 * Math.sin(i * 2.1) - 0.045 * smooth(-0.35, 0.55, Math.cos(a)) - 0.02 * behind : 0), z + Math.cos(a) * d];
  })).reverse();
  hide(mesh, rows, (r, i) => cloth([0.1, 0.75, 0.5, 0.35][r]! + 0.25 * (chance(i + 90) - 0.5)), { skin });
}

export function sleeve(mesh: PaintMesh, s: number): void {
  const hem = s > 0 ? 1.6 : 1.68;
  const at = [[2.182, 0.165, -0.04, 0.03, 0.08], [2.152, 0.232, -0.048, 0.062, 0.108], [2.07, 0.268, -0.058, 0.074, 0.12], [1.95, 0.284, -0.066, 0.073, 0.108], [1.79, 0.325, -0.074, 0.074, 0.1], [hem, 0.362, -0.08, 0.079, 0.1]] as const;
  const FOLDS = [0.2, 1, -0.7, 0.4, -1, 0.8, -0.9, 0.8, -0.3, 0.9, -1] as const;
  const columns = FOLDS.length;
  const rows = at.map(([y, x, z, w, d], r) => Array.from({ length: columns + 1 }, (_, i): Vec3 => {
    const a = ((i % columns) / columns) * TURN;
    const k = 1 + 0.07 * FOLDS[(i + (r >> 1)) % columns]! * smooth(0, 4, r) + (r === 3 ? 0.05 * Math.sin(a * 2 + 1) : 0);
    return [s * x + Math.sin(a) * w * k, y - (r === 5 ? 0.06 * chance((i % columns) + 3 + s) : 0), z + Math.cos(a) * d * k];
  }));
  const tint = (r: number, i: number): Rgb => cloth(0.36 + 0.13 * FOLDS[(i + (r >> 1)) % columns]! + 0.16 * hill(r, 1.4, 1) - 0.08 * smooth(3, 5, r) + 0.12 * (chance((i % columns) * 3 + s) - 0.5));
  hide(mesh, rows, tint, { skin, planes: 0.3, inner: () => LINING, seen: (r) => r > 2 });
  tears(mesh, rows[5]!, (i) => (i % 5 === 2 ? 0 : 0.04 + (s > 0 ? 0.19 : 0.13) * chance(i + 60 + s * 7) ** 1.4), (i, down) => scale(tint(5, i), 0.95 - 0.25 * down));
}
