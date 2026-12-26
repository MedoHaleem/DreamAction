import { blend, FINE_STROKES, hex, norm, PaintMesh, type Rgb, scale, Skin, type SkinId, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, loft, type Part, ring } from "../../arena/creatures/rig";
import { COURSES, IN, OUT, polar, RIM, stoneAt, STONES } from "./wellwalker-rig";
import { TURN } from "./terror-kit";

/** The collar: two courses of cobbles in dark mortar, a loose one on top whose stones are bones of their own, and the shaft inside. */

/** Always the same between 0 and 1 for the same numbers. */
export const dice = (...n: number[]): number => {
  const v = Math.sin(n.reduce((sum, x, i) => sum + x * [12.9898, 78.233, 37.719, 9.137][i % 4]!, 1.3)) * 43758.5453;
  return v - Math.floor(v);
};
/** Soft patches, 0 to 1, about two hands wide. */
const patches = ([x, y, z]: Vec3, seed: number): number => 0.5 + (Math.sin(x * 8.3 + y * 5.1 + seed) + Math.sin(z * 9.1 - y * 6.7 + seed * 2) + Math.sin((x - z) * 6.1 + seed * 3)) / 6;

const TONES = ["#57584c", "#464a3f", "#69644f", "#3e423a", "#4f5543", "#645c4a"].map(hex);
const [MOSS, DEEP_MOSS, PALE, MORTAR, WARM] = [hex("#5b672f"), hex("#3a4322"), hex("#aaa38f"), hex("#17181a"), hex("#a88a58")];
export const HOLE = hex("#050408");
const looks = (color: Rgb, skin: SkinId = Skin.stone) => ({ color, skin, map: FINE_STROKES });

/** A net of points, rows from the bottom up and columns to its left, painted at every corner. */
function net(mesh: PaintMesh, rows: readonly (readonly Vec3[])[], colour: (p: Vec3, row: number, column: number) => Rgb): void {
  for (let r = 0; r + 1 < rows.length; r++) for (let c = 0; c + 1 < rows[r]!.length; c++) {
    const corner = (dr: number, dc: number): [Vec3, Rgb] => [rows[r + dr]![c + dc]!, colour(rows[r + dr]![c + dc]!, r + dr, c + dc)];
    const [a, b, d, e] = [corner(0, 0), corner(0, 1), corner(1, 1), corner(1, 0)];
    // Cut now one way and now the other: hewn, not moulded.
    for (const [p, q, s] of (r + c) % 2 ? [[a, b, d], [a, d, e]] as const : [[a, b, e], [b, d, e]] as const) for (const [at, color] of [p, q, s]) mesh.vertex(at, [0, 1, 0], looks(color));
  }
}

/** What a stone is painted like at a point: its own grey, moss that creeps over it, pale where feet and ropes have worn it, warm where the lantern has burnt above it for a hundred years. */
function weathered(seed: number, mossy: number): (p: Vec3, worn: number) => Rgb {
  const [one, two] = [TONES[Math.floor(dice(seed, 1) * 6)]!, TONES[Math.floor(dice(seed, 2) * 6)]!];
  return (p, worn) => {
    const r = Math.hypot(p[0], p[2]);
    let c = blend(one, two, patches(p, seed));
    c = scale(c, 0.86 + 0.28 * dice(p[0], p[1], p[2]));
    const green = Math.min(1, Math.max(0, (patches(p, 40 + seed * 0.13) - 1 + mossy) * 4));
    c = blend(c, dice(p[2], p[0]) > 0.5 ? MOSS : DEEP_MOSS, green * 0.72);
    c = blend(c, PALE, worn * (1 - green * 0.6) * (0.5 + 0.4 * dice(p[1], p[0], 3)));
    return blend(c, WARM, Math.max(0, Math.min(1, (p[1] - 0.84) * 9)) * Math.max(0, Math.min(1, (1.16 - r) * 4)) * 0.55);
  };
}

/** A clump of moss that stands out from the stone, five-cornered and no two alike. */
function tuft(mesh: PaintMesh, a: number, r: number, y: number, size: number, seed: number): void {
  const rim = Array.from({ length: 5 }, (_, i): Vec3 => {
    const [turn, far] = [((i + 0.6 * dice(seed, i)) / 5) * TURN, size * (0.82 + 0.36 * dice(i, seed, 2))];
    return polar(a + (Math.cos(turn) * far * 1.3) / r, r - 0.006, y + Math.sin(turn) * far * 0.72);
  });
  rim.forEach((p, i) => facet(mesh, polar(a, r + 0.007, y), p, rim[(i + 1) % 5]!, looks(blend(DEEP_MOSS, MOSS, 0.25 + 0.5 * (i % 2)))));
}
/** A crack that runs down a stone's front from its edge, widest where it began. */
function crack(mesh: PaintMesh, [a, y]: readonly [number, number], [aside, down]: readonly [number, number], r: number, seed: number): void {
  const line = [0, 0.24, 0.62, 1].map((k, i): [number, number, number] => [a + aside * k + 0.026 * (dice(seed, i, 51) - 0.5), y + down * k, 0.006 * (1 - k * 0.92)]);
  net(mesh, line.map(([at, high, wide]) => [polar(at - wide, r, high), polar(at + wide, r, high)]).reverse(), () => MORTAR);
}

/** One stone of the loose course, all round but for its bed: its outline from the front's foot over the top to the shaft. */
function loose(mesh: PaintMesh, i: number): void {
  const half = TURN / STONES / 2;
  const [low, high] = [COURSES[2] + 0.012, RIM - 0.028 * dice(i, 5) + 0.008];
  const r = OUT + 0.024 * (dice(i, 6) - 0.5);
  const chip = 0.03 * dice(i, 7);
  const outline: readonly (readonly [number, number])[] = [[r - 0.03, low], [r, low + 0.035], [r + 0.008, (low + high) / 2 + 0.02], [r - 0.006, high - 0.036], [r - 0.046, high], [IN + 0.05, high - 0.008], [IN, high - 0.055], [IN + 0.02, low]];
  const middle: readonly [number, number] = [(r + IN) / 2, (low + high) / 2];
  // Its ends draw in towards its middle, so that it is round at every edge.
  const across = [[-1, 0.88, 0.006], [-0.84, 1, 0], [-0.25 + 0.3 * dice(i, 8), 1, 0], [0.84, 1, 0], [1, 0.88, 0.006]] as const;
  const seed = i * 3.7 + 2;
  const paint = weathered(seed, 0.36 + 0.4 * dice(i, 9));
  const columns = across.map(([k, whole, gap], c) => outline.map(([or, oy], n): Vec3 => {
    const rough = c > 0 && c < 4 ? 0.014 : 0.006;
    const cut = n === 4 && c === (dice(i, 3) > 0.5 ? 1 : 3) ? chip : 0;
    return polar(stoneAt(i) + k * half - Math.sign(k) * gap / OUT, middle[0] + (or - middle[0]) * whole + rough * (dice(i, n, c) - 0.5) - cut, middle[1] + (oy - middle[1]) * whole + rough * (dice(c, i, n) - 0.5) - cut);
  }));
  const worn = (n: number): number => [0, 0, 0.04, 0.5, 1, 0.55, 0.2, 0][n]!;
  net(mesh, outline.map((_, n) => columns.map((column) => column[n]!)), (p, n, c) => scale(paint(p, worn(n)), c === 0 || c === 4 ? 0.62 : 1));
  if (dice(i, 41) > 0.4) crack(mesh, [0.3 * (dice(i, 42) - 0.5) + stoneAt(i), high - 0.02], [0.05 * Math.sign(dice(i, 43) - 0.5), -0.17], r + 0.012, i);
  for (let k = 0; k < 2; k++) tuft(mesh, stoneAt(i) + half * (1.2 * (dice(i, 44) - 0.5) + 0.36 * k), r + 0.01, low + 0.05 + (0.1 + 0.1 * k) * dice(i, 45), 0.018 + 0.022 * dice(i, k, 46), i * 3 + k);
  for (const end of [0, 4]) {
    const points = columns[end]!;
    for (let n = 1; n + 1 < points.length; n++) facet(mesh, points[0]!, points[end ? n : n + 1]!, points[end ? n + 1 : n]!, looks(scale(TONES[3]!, 0.45)));
  }
}

/** A cobble that lies fast in the mortar: only its front is seen. */
function bedded(mesh: PaintMesh, course: number, i: number, from: number, to: number): void {
  const [low, high] = [COURSES[course]! + 0.012, COURSES[course + 1]! - 0.002];
  const r = 1.158 + 0.03 * (dice(i, course, 4) - 0.5);
  const paint = weathered(i * 2.3 + course * 17, course === 0 ? 0.62 + 0.3 * dice(i, 11) : 0.4 + 0.35 * dice(i, 12));
  const [a, b] = [from + 0.006, to - 0.006];
  // Those at its back are plainer: it always turns its front to him.
  const middle = (from + to) / 2;
  const behind = middle > 2 && middle < TURN - 2;
  const columns = behind ? [0, 0.12, 0.88, 1] : [0, 0.11, 0.45 + 0.24 * (dice(i, 13) - 0.5), 0.89, 1];
  const last = columns.length - 1;
  const heights = [[0, 0.056], [course ? 0.13 : 0.02, 0.004], [0.55, -0.004], [0.88, 0.01], [1, 0.056]] as const;
  // The foot of the lowest is not seen.
  net(mesh, heights.map(([k, back], n) => columns.map((x, c): Vec3 => {
    const [edge, foot] = [c === 0 || c === last, n === 0 || n === 4];
    const corner = edge && foot ? 0.022 : 0;
    const rough = edge || foot ? 0.008 : 0.026;
    return polar(a + (b - a) * x + (edge && foot ? Math.sign(0.5 - x) * 0.03 : 0), r - Math.max(back, edge ? 0.052 : 0) + rough * (dice(i, n * 5 + c, course) - 0.5), low + (high - low) * k + (n === 0 ? corner : n === 4 ? -corner : 0) + (foot ? 0 : 0.02 * (dice(c, i, n) - 0.5)));
  })).slice(course ? 0 : 1), (p, row, c) => { const n = course ? row : row + 1; return scale(paint(p, n === 3 ? 0.62 : n === 2 ? 0.1 : 0), n === 0 || n === 4 || c === 0 || c === last ? 0.42 : n === 1 ? 0.82 : 1); });
  if (!behind && dice(i, course, 61) > 0.3) tuft(mesh, a + (b - a) * (0.2 + 0.6 * dice(i, 62)), r + 0.011, low + (high - low) * (0.25 + 0.4 * dice(i, 63)), 0.02 + 0.022 * dice(i, 64), i + course * 40);
  if (!behind && dice(i, course, 65) > 0.72) crack(mesh, [a + (b - a) * (0.35 + 0.3 * dice(i, 66)), high - 0.035], [0.05 * (dice(i, 67) - 0.5), -0.15], r + 0.013, i + 50);
}

export function collar(list: Part[]): void {
  const on = (bone: string): PaintMesh => {
    const mesh = new PaintMesh();
    list.push({ bone, mesh, lit: "plain" });
    return mesh;
  };
  const well = on("well");
  loft(well, [0.02, 0.66].map((y) => ring([0, y, 0], OUT - 0.115, OUT - 0.115, 20)), looks(MORTAR), "none");
  // What is left of the mortar between the loose ones: nobody looks through a well.
  loft(on("rim"), [[0.63, OUT - 0.075], [0.865, OUT - 0.085], [0.865, IN + 0.07], [0.63, IN + 0.05]].map(([y, r]) => ring([0, y!, 0], r!, r!, STONES)), looks(MORTAR), "none");
  for (const course of [0, 1]) {
    const mesh = on(`course${course}`);
    // No two of them are equally wide.
    const seams = Array.from({ length: STONES + 1 }, (_, i) => ((i + course * 0.5 + 0.3 * (dice(i % STONES, course, 21) - 0.5)) / STONES) * TURN);
    for (let i = 0; i < STONES; i++) bedded(mesh, course, i, seams[i]!, seams[i + 1]!);
  }
  for (let i = 0; i < STONES; i++) loose(on(`stone${i}`), i);
  // Its shaft: two courses that the light still reaches, and then nothing.
  const N = 16;
  const deep = [[0.69, 0.5], [0.45, 0.24], [0.43, 0.05], [0.2, 0]] as const;
  for (let c = 0; c + 1 < deep.length; c++) for (let i = 0; i < N; i++) {
    const [a, b] = [(i / N) * TURN, ((i + 1) / N) * TURN];
    const [[y1, k1], [y0, k0]] = [deep[c]!, deep[c + 1]!];
    const tone = TONES[Math.floor(dice(i, c, 31) * 6)]!;
    const [top, foot] = [looks(scale(tone, k1)), looks(k0 ? scale(tone, k0) : HOLE)];
    const corner = (angle: number, y: number, look: typeof top): void => well.vertex(polar(angle, IN + 0.015, y), norm(polar(angle, -1, 0)), look);
    for (const [angle, y, look] of [[b, y0, foot], [a, y0, foot], [a, y1, top], [b, y0, foot], [a, y1, top], [b, y1, top]] as const) corner(angle, y, look);
  }
  // Wider than the shaft: with fewer corners, its sides would leave slits.
  const floor = ring([0, 0.2, 0], IN + 0.07, IN + 0.07, 12);
  floor.forEach((p, i) => facet(well, [0, 0.2, 0], p, floor[(i + 1) % 12]!, looks(HOLE)));
}
