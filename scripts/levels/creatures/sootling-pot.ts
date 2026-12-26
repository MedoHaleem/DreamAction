import { blend, type PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, smooth } from "../../arena/creatures/rig";
import { C, cloudy, less, luck, pane, POT, shard, TILT, wrap } from "./sootling-rig";
import { place, SIDES, TURN } from "./terror-kit";

/** The clay pot it lives in: a barrel with a collar of brickwork about its broken mouth. Its own axis runs from the hole behind (below 0) to the mouth. */

const SEEN = 16;
const lies = place(POT, [TILT, 0, 0]);
const at = (a: number, s: number, r: number): Vec3 => lies(Math.cos(a) * r, Math.sin(a) * r, s);
/** The barrel behind the band: how far along, how wide. */
const BARREL = [[0.112, 0.37], [0.02, 0.374], [-0.09, 0.366], [-0.2, 0.338], [-0.3, 0.286], [-0.368, 0.224]] as const;
export const MOUTH = 0.34;

/** A point on its facets, `out` beyond them. */
function shell(a: number, s: number, out: number): Vec3 {
  const i = Math.min(BARREL.length - 2, Math.max(0, BARREL.findIndex(([, ], n) => n === BARREL.length - 2 || BARREL[n + 1]![0] < s)));
  const [[s0, r0], [s1, r1]] = [BARREL[i]!, BARREL[i + 1]!];
  const step = TURN / SEEN;
  const off = a - (Math.floor(a / step) + 0.5) * step;
  return at(a, s, (lerp(r0, r1, (s - s0) / (s1 - s0)) * Math.cos(step / 2)) / Math.cos(off) + out);
}
const fired = (p: Vec3, a: number, s: number): Rgb => {
  // It was thrown by hand and patched, and every hand's breadth took the fire in its own way.
  const cloud = 0.5 * cloudy(p, 0.6) + 0.5 * luck(Math.round((a / TURN) * SEEN) * 7 + Math.round(s * 40));
  const base = cloud < 0.5 ? blend(C.clayDark, C.clay, cloud * 1.7) : blend(C.clay, C.clayLight, (cloud - 0.5) * 2.2);
  // Soot has run out of the hole behind and lies in the lee of the band.
  return blend(base, C.soot, Math.min(0.8, 0.75 * smooth(-0.2, -0.4, s) * (0.55 + 0.45 * Math.sin(a * 5 + 1)) + 0.35 * smooth(0.05, 0.11, s)));
};

/** A dark line broken into the clay, with one lip that catches the light. */
function crack(mesh: PaintMesh, points: readonly (readonly [a: number, s: number, wide: number])[], lip = true): void {
  for (let i = 0; i + 1 < points.length; i++) {
    const [[a, s, w], [b, t, v]] = [points[i]!, points[i + 1]!];
    const [da, ds] = [(b - a) * 0.37, t - s];
    const long = Math.hypot(da, ds) || 1;
    const [na, ns] = [-ds / long / 0.37, da / long];
    const corner = (x: number, y: number, k: number, out: number): Vec3 => shell(x + na * k, y + ns * k, out);
    pane(mesh, corner(a, s, -w, 0.007), corner(b, t, -v, 0.007), corner(b, t, v, 0.007), corner(a, s, w, 0.007), C.pitch);
    if (lip) pane(mesh, corner(a, s, w, 0.0075), corner(b, t, v, 0.0075), corner(b, t, v + 0.006, 0.004), corner(a, s, w + 0.006, 0.004), C.clayWorn);
  }
}

/** Where a hind leg will kick its way out: [round its axis, along it], from the middle of the gap. */
const GAP = [[0.4, -0.08], [0.37, 0.09], [0.19, 0.18], [-0.13, 0.19], [-0.37, 0.11], [-0.42, -0.04], [-0.28, -0.13], [0.04, -0.16], [0.28, -0.14]] as const;
const gap = (s: number, k: number, out: number): Vec3[] => GAP.map(([a, y]) => { const b = -0.6 + a * k; return shell(s > 0 ? b : Math.PI - b, -0.11 + y * k, out); });
/** The piece of clay that fills the gap as long as it hides. Else it lies behind the dark of the gap, `SUNK` from its place. */
export const SUNK = 0.06;
export const outOf = (s: number): Vec3 => { const a = s > 0 ? -0.6 : Math.PI + 0.6; return less(shell(a, -0.11, SUNK), shell(a, -0.11, 0)); };
export function lid(mesh: PaintMesh, s: number): void {
  const edge = gap(s, 1.02, 0.014 - SUNK);
  const middle = shell(s > 0 ? -0.6 : Math.PI + 0.6, -0.09, 0.042 - SUNK);
  const hue = (i: number): Rgb => blend(C.clayDark, C.clay, 0.3 + 0.7 * luck(i + s * 5 + 9));
  edge.forEach((p, i) => { const j = (i + 1) % edge.length; shard(mesh, s > 0 ? [p, edge[j]!, middle] : [edge[j]!, p, middle], s > 0 ? [hue(i), hue(j), C.clay] : [hue(j), hue(i), C.clay]); });
}

export function chimneyPot(mesh: PaintMesh): void {
  const round = (s: number, r: number): Vec3[] => Array.from({ length: SEEN }, (_, i) => at((i / SEEN) * TURN, s, r));
  const shellOf = (rows: readonly (readonly [number, number])[], hue: (p: Vec3, a: number, s: number, row: number) => Rgb): void =>
    wrap(mesh, rows.map(([s, r]) => round(s, r)).reverse(), (row, i, p) => { const n = rows.length - 1 - row; return hue(p, (i / SEEN) * TURN, rows[n]![0], n); });
  shellOf(BARREL, fired);
  // The band, bent by the years, and the mortar under the brickwork.
  shellOf([[0.186, 0.352], [0.176, 0.386], [0.122, 0.393], [0.11, 0.366]], (p, a, _, row) => blend(row === 1 || row === 2 ? C.clayLight : C.clayDark, C.clayDark, row === 1 ? 0.25 : 0.75 * luck(Math.round(a * 9)) * cloudy(p)));
  shellOf([[0.306, 0.262], [0.308, 0.312], [0.18, 0.352]], () => C.mortar);
  // Inside it is as black as a flue.
  shellOf([[-0.02, 0.002], [0, 0.29], [0.18, 0.276], [0.314, 0.266]], (p, a, _, row) => (row < 2 ? C.pitch : blend(blend(C.clayDark, C.clay, luck(Math.round(a * 7)) * cloudy(p, 2)), C.pitch, row === 2 ? 0.8 : 0.25)));
  for (const [row, count] of [[0, 13], [1, 14]] as const) for (let i = 0; i < count; i++) {
    // One has fallen out of its mouth.
    if (row === 0 && i === 5) continue;
    const n = row * 30 + i;
    const [a0, a1] = [i + 0.03 + 0.12 * luck(n), i + 1 - 0.03 + 0.12 * luck(row * 30 + ((i + 1) % count))].map((k) => ((k + row * 0.45) / count) * TURN) as [number, number];
    const [s0, s1] = row ? [0.19, 0.254 + 0.008 * luck(n + 3)] : [0.264 + 0.008 * luck(n + 3), MOUTH - 0.034 * luck(n + 9) ** 2];
    const [r0, r1] = [lerp(0.358, 0.322, (s0 - 0.18) / 0.16), lerp(0.358, 0.322, (s1 - 0.18) / 0.16)].map((r) => r + 0.006 * luck(n + 5)) as [number, number];
    const hue = blend(blend(C.clayDark, C.clay, 0.15 + 0.85 * luck(n + 1)), C.clayLight, 0.95 * luck(n + 2) ** 2);
    const [b, h] = [0.028, 0.008];
    const o = [at(a0, s0, r0 - h), at(a1, s0, r0 - h), at(a1, s1, r1 - h), at(a0, s1, r1 - h)];
    const t = [at(a0 + b, s0 + h, r0), at(a1 - b, s0 + h, r0), at(a1 - b, s1 - h, r1), at(a0 + b, s1 - h, r1)];
    const face = (p: Vec3, k: number): Rgb => blend(blend(hue, C.clayDark, 0.5 * cloudy(p, 2)), C.clayWorn, k);
    pane(mesh, t[0]!, t[1]!, t[2]!, t[3]!, [face(t[0]!, 0), face(t[1]!, 0.05), face(t[2]!, 0.3), face(t[3]!, 0.22)]);
    for (const k of row ? [0, 1, 2, 3] : [0, 1, 3]) pane(mesh, o[k]!, o[(k + 1) % 4]!, t[(k + 1) % 4]!, t[k]!, blend(hue, C.mortar, 0.5));
    if (row) continue;
    // In the mouth the whole thickness of the wall is seen.
    const [p, q] = [at(a0 + 0.02, s1 - 0.012, 0.268), at(a1 - 0.02, s1 - 0.012, 0.268)];
    pane(mesh, t[3]!, t[2]!, q, p, [face(t[3]!, 0.35), face(t[2]!, 0.2), blend(hue, C.pitch, 0.35), blend(hue, C.pitch, 0.35)]);
  }
  // The hole behind: a chipped lip, and a flue that goes dark.
  shellOf([[-0.36, 0.236], [-0.388, 0.222], [-0.386, 0.172], [-0.3, 0.158], [-0.24, 0.002]], (p, a, _, row) => (row > 2 ? C.pitch : blend(row === 1 ? C.clayLight : C.clayDark, C.soot, row === 2 ? 0.5 : 0.6 * luck(Math.round(a * 11)) * cloudy(p, 2))));
  crack(mesh, [[1.15, 0.09, 0.003], [1.02, 0.02, 0.006], [1.16, -0.05, 0.006], [1.06, -0.13, 0.004], [1.13, -0.19, 0.001]]);
  crack(mesh, [[1.02, 0.02, 0.005], [0.8, -0.01, 0.004], [0.72, -0.06, 0.001]]);
  crack(mesh, [[2.35, 0.1, 0.002], [2.2, 0, 0.007], [2.42, -0.08, 0.006], [2.3, -0.17, 0.005], [2.44, -0.27, 0.001]]);
  crack(mesh, [[2.42, -0.08, 0.005], [2.66, -0.1, 0.004], [2.78, -0.04, 0.001]]);
  // Finer ones, that part its back into plates.
  for (const line of [[[1.16, -0.05], [1.42, -0.08], [1.55, -0.02], [1.8, -0.05]], [[1.8, -0.05], [2.2, 0]], [[1.8, -0.05], [1.86, -0.15], [1.62, -0.28]], [[1.06, -0.13], [0.72, -0.17], [0.5, -0.12]], [[2.3, -0.17], [1.86, -0.15]], [[2.66, -0.1], [2.86, -0.18], [2.72, -0.27]],
    [[1.15, 0.09], [1.36, 0.05], [1.42, -0.08]], [[0.72, -0.06], [0.44, -0.02], [0.3, 0.07]], [[0.44, -0.02], [0.5, -0.12]], [[2.35, 0.1], [2.05, 0.08], [1.8, -0.05]], [[2.78, -0.04], [2.98, 0.04]], [[1.13, -0.19], [0.94, -0.3]], [[1.86, -0.15], [2.1, -0.26]]] as const) crack(mesh, line.map(([a, s]) => [a, s, 0.0035] as const), false);
  crack(mesh, [[1.7, -0.37, 0.006], [1.62, -0.28, 0.005], [1.76, -0.2, 0.001]]);
  for (const s of SIDES) {
    const flip = (a: number): number => (s > 0 ? a : Math.PI - a);
    crack(mesh, [[flip(-0.2), -0.11, 0.005], [flip(-0.06), -0.02, 0.006], [flip(-0.12), 0.06, 0.004], [flip(0.02), 0.1, 0.001]]);
    crack(mesh, [[flip(-0.25), -0.24, 0.006], [flip(-0.05), -0.27, 0.004], [flip(0.04), -0.34, 0.001]]);
    // Where a hind leg has kicked its way out: a black gap whose edge shows how thick the clay is.
    const [lip, rim, dark] = [gap(s, 1.1, 0.003), gap(s, 1, 0.019), gap(s, 0.88, 0.016)];
    const middle = shell(flip(-0.6), -0.09, 0.033);
    for (let i = 0; i < GAP.length; i++) {
      const [j, k] = s > 0 ? [(i + 1) % GAP.length, i] : [i, (i + 1) % GAP.length];
      const hue = blend(C.clayWorn, C.clayDark, luck(i + s * 3 + 20));
      pane(mesh, lip[k]!, lip[j]!, rim[j]!, rim[k]!, hue);
      pane(mesh, rim[k]!, rim[j]!, dark[j]!, dark[k]!, blend(hue, C.pitch, 0.6));
      shard(mesh, [dark[k]!, dark[j]!, middle], C.pitch);
    }
  }
  // Splinters of clay that still hang in the mouth.
  for (const [a, w] of [[2.52, 0.09], [2.7, 0.06]] as const) shard(mesh, [at(a - w, 0.3, 0.322), at(a + w, 0.3, 0.322), at(a, 0.335, 0.31)], C.clayDark);
}
