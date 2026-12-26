import { blend, FINE_STROKES, hex, PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Part, smooth } from "../../arena/creatures/rig";
import { along, DARK_LEFT, DARK_RIGHT, facing, JOINTS, jointOf, LAST, LEFT, MIDDLE, PX, relief, RIGHT, ROLL, TOP, X, Y } from "./eyewall-map";
import { face as disc, piece } from "./opera-chamber";
import { mix, paint, T, TURN } from "./terror-kit";

/** The paper of the Stare-Wall: the sheet with what is left of its pattern, the roll at its foot, its two corners and the peephole. */

const C = {
  cream: hex("#dccba9"), light: hex("#f0e6c8"), tan: hex("#c0a273"), brown: hex("#7d6a50"), torn: hex("#5f4f3c"),
  ink: hex("#262833"), deep: hex("#1a1b25"), slate: hex("#30333f"), warm: hex("#45382a"),
};
const C2 = { plate: paint("#5a4c34"), groove: paint("#4a2e1c") };
const wave = (x: number, y: number): number => (Math.sin(x * 7.3 + y * 3.1 + 1) + Math.sin(y * 8.7 - x * 4.4) + Math.sin(x * 13 + y * 11 + 2)) / 3;
/** Old paper: cream, with tan stains that gather towards its edges, and streaks where water ran down. */
export function aged(x: number, y: number, lit = 0.5): Rgb {
  const edge = smooth(0.42, 0.74, Math.abs(x)) * 0.55 + smooth(0.55, 0.3, y) * 0.35;
  const stain = Math.min(1, Math.max(0, wave(x, y) * 0.8 + edge));
  const streak = 1 - 0.13 * smooth(0.45, 0.95, Math.sin(x * 23 + Math.sin(y * 3) * 0.7)) * smooth(0.2, 0.7, wave(y, x) + 0.6);
  return scale(blend(blend(C.cream, C.tan, stain * 0.75), C.light, Math.max(0, lit - stain * 0.5) * 0.7), streak);
}
/** The ground of the pattern: ink that is warmer about the peephole, and dark below the corner that hangs over it. */
export function inked(x: number, y: number): Rgb {
  const near = Math.hypot(x, y - MIDDLE);
  const base = blend(C.ink, C.slate, Math.max(0, wave(x + 2, y)));
  const under = smooth(0.3, -0.35, x) * smooth(1.6, 1.95, y);
  return scale(blend(blend(base, C.warm, 0.75 * smooth(0.46, 0.17, near)), C.deep, Math.min(1, under + 0.6 * smooth(0.55, 0.38, y))), 1 - 0.55 * smooth(0.2, 0.15, near));
}

/** Everything that lies on the sheet and bends with it: a triangle hangs on the joint it is next to, and each corner follows the one after as well. */
export class Paper {
  private readonly meshes: PaintMesh[];
  constructor(parts: Part[]) {
    const way = (y: number): number => { const k = jointOf(y); return k < LAST ? k + smooth(JOINTS[k]!, JOINTS[k + 1]!, y) : k; };
    this.meshes = JOINTS.map((_, j) => piece(parts, `w${j}`, "sculpt", ([, y]) => {
      const off = way(y) - j;
      return { bone: `w${Math.min(LAST, Math.max(0, j + Math.sign(off)))}`, share: Math.min(1, Math.abs(off)) };
    }));
  }
  tri(corners: readonly [Vec3, Vec3, Vec3], colors: readonly Rgb[], normals: readonly Vec3[]): void {
    const y = (corners[0][1] + corners[1][1] + corners[2][1]) / 3;
    const j = JOINTS.reduce((best, at, k) => (Math.abs(at - y) < Math.abs(JOINTS[best]! - y) ? k : best), 0);
    corners.forEach((p, i) => this.meshes[j]!.vertex(p, normals[i % normals.length]!, { color: colors[i % colors.length]!, skin: Skin.plaster, map: FINE_STROKES }));
  }
  /** Four corners, counter-clockwise as he sees them. */
  quad(p: readonly [Vec3, Vec3, Vec3, Vec3], c: readonly Rgb[], n: readonly Vec3[]): void {
    const at = <V>(list: readonly V[], i: number): V => list[i % list.length]!;
    this.tri([p[0], p[1], p[2]], [at(c, 0), at(c, 1), at(c, 2)], [at(n, 0), at(n, 1), at(n, 2)]);
    this.tri([p[0], p[2], p[3]], [at(c, 0), at(c, 2), at(c, 3)], [at(n, 0), at(n, 2), at(n, 3)]);
  }
}
const back = ([x, y, z]: Vec3): Vec3 => [-x, -y, -z];

const ROWS = [925, 896, 865, 838, 805, 770, 720, 690, 668, 652, 632, 605, 574, 555, 546, 530, 508, 480, 452, 428, 405, 385, 350, 325, 300, 255, 210, 178, 165];
/** One corner of the sheet: `u` pixels to the side in row `r`, `out` metres before the paper. The last three rows run up to its torn upper edge. */
function spot(px: number, r: number, out = 0): Vec3 {
  const over = r - (ROWS.length - 1);
  const py = over <= 0 ? ROWS[r]! : lerp(165, Math.min(163, along(TOP, px)), over / 3);
  return [X(px), Y(py), relief(X(px), Y(py)) + out];
}
/** Every row of the sheet from below: the pattern, and the bare paper left and right of it. */
const SHEET = Array.from({ length: ROWS.length + 3 }, (_, r) => {
  const py = ROWS[r] ?? lerp(165, 62, (r - ROWS.length + 1) / 3);
  const jag = 3 * Math.sin(r * 2.7);
  const [l, r0, dl, dr] = [along(LEFT, py) + jag * 0.6, along(RIGHT, py) - jag * 0.6, along(DARK_LEFT, py) + jag, along(DARK_RIGHT, py) - jag];
  // Where much of the pattern has gone, the paper under it stands off as a lip; where little has, it only frays.
  const lift = (wide: number): number => 0.006 + 0.034 * smooth(8, 80, wide);
  const [a, b] = [lift(dl - l), lift(r0 - dr)];
  const dark = Array.from({ length: 6 }, (_, i) => spot(lerp(dl + 5, dr - 5, i / 5), r, 0.004));
  return { dark, left: [spot(l, r), spot(dl, r, a)], right: [spot(dr, r, b), spot(lerp(dr, r0, 0.5), r, 0.003), spot(r0, r)], lips: [a, b] as const };
});
/** A place on the pattern as it is built, `out` metres before it: what is painted on it must lie on its facets. */
export function laid(x: number, y: number, out: number): Vec3 {
  const depth = (row: readonly Vec3[]): [number, number] => {
    const i = Math.min(row.length - 2, Math.max(0, row.findIndex((p) => p[0] > x) - 1));
    const [p, q] = [row[i]!, row[i + 1]!];
    const k = Math.min(1, Math.max(0, (x - p[0]) / (q[0] - p[0])));
    return [lerp(p[1], q[1], k), lerp(p[2], q[2], k)];
  };
  let r = 0;
  while (r + 2 < SHEET.length && depth(SHEET[r + 1]!.dark)[0] < y) r++;
  const [[y0, z0], [y1, z1]] = [depth(SHEET[r]!.dark), depth(SHEET[r + 1]!.dark)];
  return [x, y, lerp(z0, z1, Math.min(1, Math.max(0, (y - y0) / (y1 - y0 || 1)))) + out];
}
export function sheetOf(paper: Paper): void {
  const rows = SHEET;
  const n = rows.length;
  const face = (p: Vec3): Vec3 => facing(p[0], p[1]);
  for (let r = 0; r + 1 < n; r++) {
    const [low, high] = [rows[r]!, rows[r + 1]!];
    const strip = (a: readonly Vec3[], b: readonly Vec3[], color: (p: Vec3, i: number) => Rgb) => {
      for (let i = 0; i + 1 < a.length; i++) paper.quad([a[i]!, a[i + 1]!, b[i + 1]!, b[i]!], [color(a[i]!, i), color(a[i + 1]!, i + 1), color(b[i + 1]!, i + 1), color(b[i]!, i)], [face(a[i]!), face(a[i + 1]!), face(b[i + 1]!), face(b[i]!)]);
    };
    // The pattern is darker where a lip stands over it.
    strip(low.dark, high.dark, (p, i) => scale(inked(p[0], p[1]), i === 0 ? 1 - 11 * low.lips[0] : i === 5 ? 1 - 11 * low.lips[1] : 1));
    strip(low.left, high.left, (p, i) => (i ? blend(aged(p[0], p[1]), C.light, 0.5) : aged(p[0], p[1], 0)));
    strip(low.right, high.right, (p, i) => (i === 0 ? blend(aged(p[0], p[1]), C.light, 0.6) : scale(aged(p[0], p[1], 0.2), i === 1 ? 0.86 : 1)));
    // Broken edges: of the lips towards the pattern, and of the whole sheet.
    paper.quad([low.left[1]!, low.dark[0]!, high.dark[0]!, high.left[1]!], [C.brown, C.torn, C.torn, C.brown], [[0.8, 0, 0.6]]);
    paper.quad([low.dark[5]!, low.right[0]!, high.right[0]!, high.dark[5]!], [C.torn, C.brown, C.brown, C.torn], [[-0.8, 0, 0.6]]);
    const behind = ([x, y, z]: Vec3): Vec3 => [x, y, z - 0.02];
    const [a, b, c, d] = [low.left[0]!, high.left[0]!, low.right[2]!, high.right[2]!];
    paper.quad([behind(a), a, b, behind(b)], [C.brown], [[-1, 0, 0]]);
    paper.quad([c, behind(c), behind(d), d], [C.brown], [[1, 0, 0]]);
  }
  // Its back, of fewer pieces: nobody stands behind it for long.
  const spans = [0, 3, 5, 7, 10, 13, 16, 19, 21, 23, 24, 25, 26, 27, 28, 29, 30, n - 1];
  const behind = (r: number, i: number): Vec3 => { const { left, dark, right } = rows[r]!; const at = [left[0]!, ...dark, right[2]!][i]!; return spot(at[0] / PX + 523, r, -0.02); };
  for (let k = 0; k + 1 < spans.length; k++) for (let i = 0; i < 7; i++) {
    const p = [behind(spans[k]!, i + 1), behind(spans[k]!, i), behind(spans[k + 1]!, i), behind(spans[k + 1]!, i + 1)] as const;
    paper.quad(p, p.map(([x, y]) => scale(blend(aged(x * 1.6 + 3, y * 1.3, 0.55), C.brown, 0.34 * smooth(0.25, 0.8, wave(x * 2.4 + 1, y * 0.9)) + 0.4 * smooth(0.5, 0.74, Math.abs(x)) * (0.5 + 0.5 * Math.sin(y * 5.3 + x * 4))), 1 - 0.3 * smooth(0.24, 0.17, Math.hypot(x, y - MIDDLE)))), p.map((q) => back(face(q))));
  }
}

/** A soft surface with two sides, laid over a grid of points: `front` colours what faces him, `inner` its back. */
function leaf(mesh: PaintMesh, grid: readonly (readonly Vec3[])[], front: (r: number, c: number) => Rgb, inner?: (r: number, c: number) => Rgb): void {
  const [h, w] = [grid.length, grid[0]!.length];
  const normal = (r: number, c: number): Vec3 => {
    const [a, b, d, e] = [grid[r]![Math.max(0, c - 1)]!, grid[r]![Math.min(w - 1, c + 1)]!, grid[Math.max(0, r - 1)]![c]!, grid[Math.min(h - 1, r + 1)]![c]!];
    const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [e[0] - d[0], e[1] - d[1], e[2] - d[2]]] as [Vec3, Vec3];
    const m: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const long = Math.hypot(...m) || 1;
    return [m[0] / long, m[1] / long, m[2] / long];
  };
  const put = (r: number, c: number, side: number): void => mesh.vertex(grid[r]![c]!, side > 0 ? normal(r, c) : back(normal(r, c)), { color: (side > 0 ? front : inner!)(r, c), skin: Skin.plaster, map: FINE_STROKES });
  for (let r = 0; r + 1 < h; r++) for (let c = 0; c + 1 < w; c++) {
    for (const [i, j] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]] as const) put(r + i, c + j, 1);
    if (inner) for (const [i, j] of [[0, 0], [1, 1], [0, 1], [0, 0], [1, 0], [1, 1]] as const) put(r + i, c + j, -1);
  }
}

const ROUND: readonly (readonly [number, number])[] = [[0, 0.19], [0.12, 0.178], [0.25, 0.166], [0.5, 0.165], [0.75, 0.132], [1, 0.1], [1.25, 0.066], [1.5, 0.045], [1.72, 0.036]];
/** The paper wound up at its foot, `turn` times round: from the wall down, forward, up and back into itself. Its axis falls towards its left. */
function wound(turn: number, x: number, out = 0): Vec3 {
  const u = (x - X(190)) / (X(798) - X(190));
  const r = along(ROUND, turn) * lerp(0.86, 0.99, u) + out;
  const cy = lerp(0.25, 0.165, u);
  // It begins where the sheet ends, which bows forwards at its sides.
  return [x, cy - Math.sin(turn * TURN) * r, ROLL[2] - Math.cos(turn * TURN) * r + relief(x, 0.2) * smooth(0.3, 0, turn)];
}
/** The torn edge of its last layer, in two pieces with a gap between. */
const FLAPS = [[[190, 850], [214, 808], [238, 820], [262, 828], [330, 846], [362, 868], [390, 894], [402, 870], [450, 862], [520, 859], [566, 881]], [[592, 902], [604, 882], [650, 880], [736, 873]]] as const;
export function rollOf(parts: Part[]): void {
  const mesh = piece(parts, "roll", "sculpt");
  const left = (t: number): number => lerp(X(238), X(190), smooth(0.05, 0.3, t));
  const right = (t: number): number => lerp(X(798), X(738), smooth(0.08, 0.42, t));
  const shade = (t: number, x: number): Rgb => (t > 0.53 && t < 0.97 ? C.deep : pale(t, x));
  const pale = (t: number, x: number): Rgb => scale(blend(aged(x * 1.1, 0.7 + t * 0.4, 0.9), C.brown, 0.85 * Math.max(0, Math.sin(t * TURN)) ** 0.7 * (t < 0.5 ? 1 : 0)), t > 1 ? 0.6 : 1);
  const grid = (turns: readonly number[], columns: number, out: number) => turns.map((t) => Array.from({ length: columns + 1 }, (_, c) => wound(t, lerp(left(t), right(t), c / columns), out)));
  const turns = [0, 0.07, 0.14, 0.2, 0.26, 0.32, 0.38, 0.44, 0.5, 0.56, 0.62, 0.69, 0.76, 0.84, 0.92, 1, 1.1, 1.2, 1.3, 1.42, 1.56, 1.72];
  const outer = grid(turns.slice(0, 16), 4, 0.008);
  // Seen from in front it runs from below upwards, so what faces him is its outside.
  leaf(mesh, outer, (r, c) => shade(turns[r]!, outer[r]![c]![0]));
  leaf(mesh, grid(turns.slice(15), 1, 0.008), (r) => scale(C.cream, 0.6 - r * 0.05));
  const inside = grid(turns, 2, -0.008).map((row) => [...row].reverse());
  leaf(mesh, inside, (r, c) => scale(blend(C.ink, C.slate, 0.4), c === 0 ? 1 : 0.6 - r * 0.012));
  for (const s of [0, 1]) {
    const edge = turns.map((t) => { const x = (s ? right : left)(t); return s ? [wound(t, x, 0.008), wound(t, x, -0.008)] : [wound(t, x, -0.008), wound(t, x, 0.008)]; });
    leaf(mesh, edge, (r) => scale(blend(C.light, C.tan, 0.35 + 0.02 * r), s ? 1 : 0.8));
  }
  // Nobody can look through it: its far end is stuffed with its own dark.
  for (const x of [0.25, X(226)]) {
    const ring = Array.from({ length: 11 }, (_, i) => wound(0.25 + (x > 0 ? 10 - i : i) / 10, x, -0.012));
    leaf(mesh, [ring, ring.map(() => mix(ring[0]!, ring[5]!, 0.5))], () => scale(C.deep, 0.8));
  }
  for (const flap of FLAPS) {
    const columns = flap.map(([px, py]) => {
      const x = X(px);
      const [mid, top] = [wound(0.5, x), wound(0.75, x)];
      const lift = (Y(py) - mid[1]) / (top[1] - mid[1]);
      const end = 0.5 + Math.asin(Math.min(1, Math.max(-1, lift))) / TURN;
      const over = Math.max(0, Y(py) - top[1] - 0.01);
      return [0.4, 0.49, lerp(0.49, end, 0.36), lerp(0.49, end, 0.7), end].map((t, i): Vec3 => { const p = wound(Math.max(t, 0.4), x, i ? 0.017 + i * 0.003 : 0.01); return i === 4 ? [p[0], p[1] + over, p[2] + Math.min(0.09, over * 2)] : p; });
    });
    const rows = [0, 1, 2, 3, 4].map((r) => columns.map((column) => column[r]!));
    leaf(mesh, rows, (r, c) => (r === 4 ? C.light : pale(0.48 + r * 0.05, rows[r]![c]![0])));
    leaf(mesh, [rows[4]!, rows[4]!.map(([x, y, z]): Vec3 => [x, y - 0.012, z - 0.026])], (r) => (r ? C.torn : C.brown));
  }
  leaf(mesh, [[0.4, 582, 586], [0.47, 572, 590], [0.55, 568, 594], [0.62, 562, 598]].map(([t, a, b]) => [a!, b!].map((px) => wound(t!, X(px), 0.017))), () => C.deep);
}

/** Its two corners roll over forwards and hang: from the fold along the upper edge down to a torn edge. */
export function curlsOf(parts: Part[]): void {
  type Line = readonly (readonly [x: number, y: number, z: number])[];
  const curl = (bone: string, fold: Line, tip: Line, bulge: number, rows: number): void => {
    const mesh = piece(parts, bone, "sculpt");
    const at = ([x, y, z]: readonly [number, number, number]): Vec3 => [X(x), Y(y), z];
    const grid = Array.from({ length: rows + 1 }, (_, r) => fold.map((f, i): Vec3 => {
      const v = r / rows;
      const p = mix(at(f), at(tip[i]!), v);
      const far = Math.hypot(tip[i]![1] - f[1], 20) / 110;
      return [p[0], p[1] + bulge * 0.32 * Math.sin(v * Math.PI) * Math.min(1, far), p[2] + bulge * Math.sin(Math.min(1, v * 1.15) * Math.PI) * Math.min(1, far)];
    })).reverse();
    leaf(mesh, grid, (r, c) => scale(aged(grid[r]![c]![0] * 0.8, grid[r]![c]![1] * 0.8, 0.95), r === 0 ? 0.92 : 0.8 + 0.2 * Math.sin((c * 1.9 + r) * 1.3) ** 2), () => scale(C.deep, 1.15));
    leaf(mesh, [grid[0]!.map(([x, y, z]): Vec3 => [x, y + 0.004, z - 0.016]), grid[0]!], () => C.brown);
  };
  curl("curl-1", [[232, 150, 0.285], [262, 144, 0.27], [300, 136, 0.245], [345, 121, 0.21], [385, 108, 0.175], [430, 95, 0.13], [490, 78, 0.085], [545, 61, 0.05]],
    [[233, 156, 0.3], [283, 250, 0.27], [330, 212, 0.3], [366, 164, 0.32], [420, 204, 0.27], [444, 146, 0.25], [500, 88, 0.12], [546, 63, 0.055]], 0.085, 4);
  curl("curl1", [[671, 60, 0.03], [700, 62, 0.035], [735, 57, 0.055], [770, 58, 0.09], [802, 54, 0.12]], [[674, 66, 0.045], [699, 169, 0.17], [742, 172, 0.18], [774, 180, 0.17], [807, 207, 0.14]], 0.05, 3);
}

/** The peephole: turned brass through and through, and behind its glass something that glows. */
export function peepholeOf(parts: Part[]): void {
  const peep = piece(parts, "peep");
  const rim = [[0.0, 0.15], [0.024, 0.158], [0.062, 0.156], [0.076, 0.146], [0.074, 0.13], [0.06, 0.121], [0.064, 0.117], [0.084, 0.109], [0.086, 0.099], [0.07, 0.091], [0.04, 0.088]] as const;
  const looks = [T.bronze, T.brass, T.gilt, T.brass, C2.groove, C2.groove, T.brass, T.gilt, T.brass, C2.groove];
  disc(peep, 0, MIDDLE, rim, (band) => looks[band] ?? T.bronze, 18, "none");
  disc(peep, 0, MIDDLE, [[-0.024, 0.066], [-0.028, 0.085], [-0.036, 0.09], [-0.036, 0.138], [-0.02, 0.155]], (band) => [C2.groove, T.bronze, C2.plate, T.bronze][band] ?? C2.plate, 14, "both");
  const lens = piece(parts, "peep", "weak");
  const glass = [[0.04, 0.09, "#7a3a10"], [0.084, 0.082, "#b4611a"], [0.112, 0.06, "#ffa224"], [0.126, 0.034, "#ffb02e"], [0.13, 0, "#ffe9ae"]] as const;
  leaf(lens, glass.map(([z, r]) => Array.from({ length: 15 }, (_, i): Vec3 => [Math.cos((i / 14) * TURN) * r, MIDDLE + Math.sin((i / 14) * TURN) * r, z])), (r) => hex(glass[r]![2]));
}
