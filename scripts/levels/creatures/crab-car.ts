import { blend, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { C, dice, four, limb, mirrored, mix3, near, type Paint, patch, strip, tri } from "./crab-paint";

/** The car that the Crab wears, after `docs/campaign/reference/views/nightmare-crab/parts.json`, in centimetres: to its left, up, ahead. */

type Rows = readonly (readonly number[])[];
/** A number between the rows of a table: the first column is where, `column` what. */
function along(rows: Rows, at: number, column = 1): number {
  const next = rows.findIndex(([y]) => y! >= at);
  if (next === 0) return rows[0]![column]!;
  if (next < 0) return rows.at(-1)![column]!;
  const [a, b] = [rows[next - 1]!, rows[next]!];
  return a[column]! + ((b[column]! - a[column]!) * (at - a[0]!)) / (b[0]! - a[0]!);
}
const WIDE: Rows = [[86, 68.6], [97, 69], [110, 69], [118, 68.3], [122, 66.4], [126, 64.6], [130, 60.5], [134, 58.6], [140, 57.3], [150, 54.8], [160, 52.6], [167, 51]];
/** Up, nose and tail. */
const ENDS: Rows = [[86, 100, -100], [97, 101, -105], [110, 102, -105.7], [118, 102.8, -105], [122, 102, -103], [126, 100, -101.6], [130, 93, -98.7], [133, 84, -95.5], [136, 60, -91]];
const LEVELS = [86, 97, 110, 118, 122, 126, 130, 134] as const;
const ARCHES = [
  [[92, 88], [90, 100], [82, 110], [74, 113], [62, 113], [53, 108], [46, 97], [44, 88]],
  [[-47, 88], [-49, 98], [-56, 108], [-65, 112.5], [-75, 112.5], [-84, 107], [-90, 97], [-91.5, 88]],
] as const;
/** The middle of the car, for telling outside from inside. */
const inside = (z: number): Vec3 => [0, 112, Math.max(-70, Math.min(70, z))];

/** The side of the car: from the wheel arch at the front to the one at the back, `out` centimetres proud. */
const flank = (z: number, y: number, out = 0): Vec3 => [along(WIDE, y) + out, y, z];
/** The front (1) or back (-1) of it: `u` 0 in the middle, 1 at the corner. */
const end = (way: 1 | -1, u: number, y: number, out = 0): Vec3 => {
  const z = along(ENDS, y, way > 0 ? 1 : 2);
  return [u * along(WIDE, y) * 0.94, y, z - way * (4.5 * u ** 4 + 1.2 * u * u) + way * out];
};
type Column = { at: (y: number) => Vec3; low: number; high: number };

/** What paint has lasted: bleached above and dirty below. */
const paintAt = (y: number): Paint => () => {
  const tone = blend(blend(C.teal, C.light, Math.max(0, (y - 118) / 28)), C.deep, Math.max(0, (108 - y) / 40));
  return near(tone, 0.11, C.light, 0.16);
};
const steel: Paint = () => near(C.steel, 0.14, C.rust, 0.18);
const seam: Paint = () => near(C.seam, 0.1);

/** Something flat on a surface, seen along it: across, up and outwards. */
type Surface = (a: number, b: number, out: number) => Vec3;
/** A line along a surface, `wide` across. */
function line(mesh: PaintMesh, on: Surface, points: readonly (readonly [number, number])[], wide: number, out: number, within: Vec3, look: Paint): void {
  const sides = points.map(([a, b], i) => {
    const [p, q] = [points[Math.max(0, i - 1)]!, points[Math.min(points.length - 1, i + 1)]!];
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const [n, m] = [(-(q[1] - p[1]) / long) * wide * 0.5, ((q[0] - p[0]) / long) * wide * 0.5];
    return [on(a + n, b + m, out), on(a - n, b - m, out)] as const;
  });
  strip(mesh, sides.map(([p]) => p), sides.map(([, q]) => q), within, look);
}
/** Keeps a place on the panel that it lies on, so that nothing stands out from the car's outline. */
type Panel = (a: number, b: number) => readonly [number, number];
const held = (v: number, least: number, most: number): number => Math.max(least, Math.min(most, v));
const panel = (a0: number, a1: number, b0: number, b1: number): Panel => (a, b) => [held(a, a0, a1), held(b, b0, b1)];
const SIDE = panel(-94, 93, 87.5, 133);
const browned: Paint = () => near(C.rust, 0.14, C.scab, 0.45);
const fresh: Paint = () => near(C.orange, 0.12, C.rust, 0.6);
/** Where the rain has taken it along. */
function runDown(mesh: PaintMesh, on: Surface, keep: Panel, a: number, b: number, long: number, within: Vec3): void {
  const half = 0.7 + dice() * 1.1;
  const [p, q, r] = [keep(a - half, b), keep(a + half, b), keep(a + (dice() - 0.5) * 1.6, b - long)];
  tri(mesh, on(...p, 0.7), on(...q, 0.7), on(...r, 0.7), within, near(C.rust, 0.12, C.orange, 0.35));
}
/** Where the paint has come off in the middle of a panel: `r` is half its size. Its outline swells and narrows, and never twice the same way. */
function rust(mesh: PaintMesh, on: Surface, keep: Panel, a: number, b: number, r: number, within: Vec3, runs = 0): void {
  const n = r > 6 ? 13 : 8;
  const [long, lean, first, second] = [1.05 + dice() * 0.35, (dice() - 0.5) * 0.8, dice() * 6.3, dice() * 6.3];
  const reach = Array.from({ length: n }, (_, i): readonly [number, number] => {
    const w = ((i + dice() * 0.5) / n) * Math.PI * 2;
    const much = Math.max(0.36, 0.78 + 0.2 * Math.sin(w * 2 + first) + 0.17 * Math.sin(w * 3 + second) + (dice() - 0.5) * 0.24);
    return [Math.cos(w) * r * much * long, Math.sin(w) * r * much * 0.78];
  });
  const at = (k: number, out: number, dx = 0, dy = 0): Vec3[] => reach.map(([x, y]) => on(...keep(a + dx + x * k + y * k * lean, b + dy + y * k), out));
  patch(mesh, at(1, 0.6), within, browned);
  if (r > 3) patch(mesh, at(0.5, 0.95, r * 0.18, r * 0.12), within, fresh);
  for (let i = 0; i < runs; i++) runDown(mesh, on, keep, a + r * long * (runs > 1 ? (i / (runs - 1) - 0.5) * 1.2 : 0.2), b - r * 0.4, r * 0.4 + 6 + dice() * 9, within);
}
/** Rust that creeps in from a seam or an edge: a band along it, ragged and broken here and there. `into` says to which side of the line it eats. */
function creep(mesh: PaintMesh, on: Surface, keep: Panel, points: readonly (readonly [number, number])[], [least, most]: readonly [number, number], into: 1 | -1, within: Vec3, { runs = 0, bare = 0.22 } = {}): void {
  const knots: { a: number; b: number; n: number; m: number; wide: number }[] = [];
  let wide = dice();
  let gone = 0;
  points.slice(1).forEach(([a1, b1], i) => {
    const [a0, b0] = points[i]!;
    const long = Math.hypot(a1 - a0, b1 - b0);
    const pieces = Math.max(1, Math.round(long / 7));
    for (let k = i ? 1 : 0; k <= pieces; k++) {
      const s = held((k + (k > 0 && k < pieces ? (dice() - 0.5) * 0.7 : 0)) / pieces, 0, 1);
      wide = wide * 0.35 + dice() * 0.65;
      // Where the paint has held, the band runs out to nothing and begins again.
      gone = gone > 0 ? gone - 1 : dice() < bare ? 1 + Math.floor(dice() * 2) : 0;
      knots.push({ a: a0 + (a1 - a0) * s, b: b0 + (b1 - b0) * s, n: (-(b1 - b0) / long) * into, m: ((a1 - a0) / long) * into, wide: gone ? 0 : least + (most - least) * wide ** 1.4 });
    }
  });
  const at = ({ a, b, n, m, wide: own }: (typeof knots)[number], k: number, out: number): Vec3 => on(...keep(a + n * own * k, b + m * own * k), out);
  for (let i = 0; i < knots.length - 1; i++) {
    const [p, q] = [knots[i]!, knots[i + 1]!];
    if (!p.wide && !q.wide) continue;
    four(mesh, at(p, 0, 0.6), at(q, 0, 0.6), at(q, 0.62, 0.7), at(p, 0.62, 0.7), within, browned());
    four(mesh, at(p, 0.62, 0.7), at(q, 0.62, 0.7), at(q, 1, 0.55), at(p, 1, 0.55), within, fresh());
  }
  const wet = knots.filter((one) => one.wide > 0).sort((p, q) => q.wide - p.wide);
  for (const { a, b, n, m, wide: own } of wet.slice(0, runs)) runDown(mesh, on, keep, a + n * own * 0.5, b + m * own * 0.5, own * 0.5 + 8 + dice() * 11, within);
}

/** A hole where glass was: an edge of steel, the dark behind it, and what still sticks in the frame. */
function broken(mesh: PaintMesh, on: Surface, outline: readonly (readonly [number, number])[], within: Vec3, bites: readonly number[]): void {
  const n = outline.length;
  const mid = [outline.reduce((s, [a]) => s + a, 0) / n, outline.reduce((s, [, b]) => s + b, 0) / n] as const;
  const inset = (k: number, by: number): [number, number] => {
    const [a, b] = outline[k % n]!;
    const long = Math.hypot(a - mid[0], b - mid[1]);
    return [a + ((mid[0] - a) / long) * by, b + ((mid[1] - b) / long) * by];
  };
  const dark: Paint = () => ({ color: C.hole });
  patch(mesh, outline.map(([a, b]) => on(a, b, -0.4)), within, dark);
  strip(mesh, outline.map(([a, b]) => on(a, b, 0.1)), outline.map((_, i) => on(...inset(i, 2.2), 0.7)), within, steel, true);
  // Shards stand in from every edge, no two alike.
  bites.forEach((deep, i) => {
    const k = (i / bites.length) * n;
    const [p, q] = [inset(Math.floor(k), 1.6), inset(Math.floor(k) + 1, 1.6)];
    const [from, wide] = [k % 1, n / bites.length];
    const spot = (s: number): [number, number] => [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s];
    const [u, v] = [spot(from), spot(Math.min(1, from + wide))];
    const m = spot(from + wide * (0.3 + 0.4 * dice()));
    const tip: [number, number] = [m[0] + (mid[0] - m[0]) * deep, m[1] + (mid[1] - m[1]) * deep];
    tri(mesh, on(...u, 0.1), on(...v, 0.1), on(...tip, 0.1), within, near(C.glass, 0.2, C.pane, 0.35));
  });
}

function body(mesh: PaintMesh, side: 1 | -1): void {
  const own = (p: Vec3): Vec3 => (side > 0 ? p : mirrored(p));
  const column = (z: number, low: number, high: number): Column => ({ at: (y) => flank(z, y), low, high });
  const nose = (way: 1 | -1, u: number): Column => ({ at: (y) => end(way, u, y), low: 88, high: 126 });
  const columns: Column[] = [
    nose(1, 0), nose(1, 0.3), nose(1, 0.62), nose(1, 0.86), nose(1, 1), column(94, 88, 128), ...ARCHES[0].map(([z, up]) => column(z, up, 128 + (92 - z) * 0.1)),
    column(30, 87, 134), column(4, 86, 134), column(-22, 86, 134), column(-36, 87, 134), ...ARCHES[1].map(([z, up]) => column(z, up, 134)), column(-95, 88, 130),
    nose(-1, 1), nose(-1, 0.82), nose(-1, 0.4), nose(-1, 0),
  ];
  for (let c = 0; c < columns.length - 1; c++) {
    const [a, b] = [columns[c]!, columns[c + 1]!];
    for (let l = 0; l < LEVELS.length - 1; l++) {
      const point = (one: Column, y: number): Vec3 => one.at(Math.max(one.low, Math.min(one.high, y)));
      const [p, q, r, s] = [point(a, LEVELS[l]!), point(b, LEVELS[l]!), point(b, LEVELS[l + 1]!), point(a, LEVELS[l + 1]!)];
      const look = paintAt((p[1] + r[1]) / 2);
      four(mesh, own(p), own(q), own(r), own(s), inside(p[2]), look(), look());
    }
  }
  const on: Surface = (z, y, out) => own(flank(z, y, out));
  for (const arch of ARCHES) {
    const mid: Vec3 = own([60, 92, (arch[0][0] + arch[7][0]) / 2]);
    const rim = arch.map(([z, y]) => own(flank(z, y)));
    const deep = rim.map(([x, y, z]): Vec3 => [x - side * 12, y, z]);
    // Its hollow is seen from within: what looks away from the wheel that is not there is turned round.
    const hollow: Paint = () => near(C.dark, 0.2);
    for (let i = 0; i < rim.length - 1; i++) {
      const [p, q, r, s] = [rim[i]!, rim[i + 1]!, deep[i + 1]!, deep[i]!];
      const past = mix3(p, mid, -1);
      four(mesh, p, q, r, s, past, hollow());
    }
    patch(mesh, deep, inside(mid[2]), () => ({ color: C.hole }));
    const centre = [(arch[0][0] + arch[7][0]) / 2, 90] as const;
    const wider = arch.map(([z, y]): [number, number] => {
      const long = Math.hypot(z - centre[0], y - centre[1]) || 1;
      return [z + ((z - centre[0]) / long) * 2.4, y + ((y - centre[1]) / long) * 2.4];
    });
    strip(mesh, arch.map(([z, y]) => on(z, y, 1)), wider.map(([z, y]) => on(z, y, 0.5)), inside(mid[2]), steel);
  }
  // Doors: their seams, handles and hinges, and the sill.
  line(mesh, on, [[43, 131], [42, 108], [36, 99], [35, 89]], 0.9, 0.5, inside(0), seam);
  line(mesh, on, [[-19.5, 134], [-20, 112], [-21, 96], [-17, 89]], 0.9, 0.5, inside(0), seam);
  line(mesh, on, [[35, 89], [10, 88.6], [-17, 89]], 0.9, 0.5, inside(0), seam);
  line(mesh, on, [[60, 131.6], [30, 134], [-20, 134], [-88, 133.4]], 1.5, 0.5, inside(0), steel);
  line(mesh, on, [[44, 87.4], [0, 86.8], [-47, 87.4]], 2.6, 0.7, inside(0), () => near(C.rust, 0.14, C.scab, 0.35));
  for (const [z, y] of [[39, 124], [39, 101]] as const) limb(mesh, [[on(z + 5, y, 0.6), 1], [on(z - 5, y, 0.6), 1.2]], [0, 1, 0], 4, () => near(C.dull, 0.14));
  limb(mesh, [[on(-3, 128, 0.4), 0.8], [on(-5, 128, 2), 1.1], [on(-13, 127.6, 2), 1.1], [on(-15, 127.6, 0.4), 0.8]], [0, 1, 0], 4, () => near(C.steel, 0.12));
  // It sits where water stands: over the arches, on the sill, under the belt; and only here and there in the middle of a door.
  for (const [i, arch] of ARCHES.entries()) {
    const [mid, by] = [(arch[0][0] + arch[7][0]) / 2, 90];
    const over = arch.slice(1, 7).map(([z, y]): [number, number] => {
      const long = Math.hypot(z - mid, y - by);
      return [z + ((z - mid) / long) * 2.2, y + ((y - by) / long) * 2.2];
    });
    creep(mesh, on, SIDE, over, i === 0 ? [2.5, 7] : [3, 8], -1, inside(mid));
  }
  creep(mesh, on, SIDE, [[41, 88], [36, 88], [-44, 88]], [3, 8], -1, inside(0), { bare: 0.15 });
  creep(mesh, on, SIDE, [[74, 129], [44, 132], [-20, 133.2], [-90, 132.6]], [1.6, 3.6], 1, inside(0), { runs: 6, bare: 0.4 });
  creep(mesh, on, SIDE, side > 0 ? [[-20.6, 104], [-20, 122]] : [[36.5, 101], [42, 120]], [2, 5], 1, inside(0));
  for (const [z, y, r, runs] of side > 0 ? [[-36, 118, 8.2, 3], [16, 107, 3, 0]] as const : [[7, 113, 7.4, 3], [-39, 122, 2.6, 1]] as const) rust(mesh, on, SIDE, z, y, r, inside(z), runs);

  // The cabin: pillars about two windows.
  const front = [[35, 135.5], [23.5, 163.6], [-17, 163.6], [-17.5, 135.5]] as const;
  const rear = [[-22.5, 136], [-22.5, 163], [-60, 163], [-69.5, 142], [-69, 136]] as const;
  const wall = (corners: readonly (readonly [number, number])[]): void => patch(mesh, corners.map(([z, y]) => on(z, y, 0)), inside(0), paintAt(140));
  wall([[58, 134], [33, 167], [23.5, 163.6], [35, 135.5]]);
  wall([[33, 167], [-20, 167.4], [-17, 163.6], [23.5, 163.6]]);
  wall([[-20, 167.4], [-72, 167], [-60, 163], [-22.5, 163], [-17, 163.6]]);
  wall([[-17, 163.6], [-22.5, 163], [-22.5, 136], [-17.5, 135.5]]);
  wall([[-72, 167], [-91, 134], [-69, 136], [-69.5, 142], [-60, 163]]);
  wall([[58, 134], [35, 135.5], [-17.5, 135.5], [-22.5, 136], [-69, 136], [-91, 134]]);
  broken(mesh, on, front, inside(0), side > 0 ? [0.22, 0.6, 0.3, 0.5, 0.35, 0.25, 0.55, 0.3] : [0.5, 0.2, 0.42, 0.3, 0.62, 0.35, 0.2, 0.4]);
  broken(mesh, on, rear, inside(0), side > 0 ? [0.4, 0.3, 0.55, 0.25, 0.4, 0.5, 0.3, 0.2] : [0.25, 0.5, 0.35, 0.6, 0.2, 0.45, 0.3, 0.4]);
  // On the pillars: under the gutter, and in the corners of the windscreen.
  const pillars: Panel = (z, y) => [held(z, -90 + (held(y, 134, 167) - 134) * 0.56, 57 - (held(y, 134, 167) - 134) * 0.75), held(y, 134, 166.6)];
  creep(mesh, on, pillars, [[30, 166.4], [-20, 166.6], [-70, 166.4]], [1.2, 2.4], 1, inside(0), { bare: 0.35 });
  for (const [z, long] of side > 0 ? [[-19.4, 17], [-67, 12], [-70.5, 19], [28, 9]] as const : [[-20.2, 11], [-68, 18], [29, 14]] as const) runDown(mesh, on, pillars, z, 165.6, long, inside(0));
  creep(mesh, on, pillars, [[56, 134.6], [37, 135.8]], [2.5, 7], -1, inside(0), { bare: 0 });
  creep(mesh, on, pillars, [[-71, 135], [-88, 134.6]], [2, 6], -1, inside(0), { bare: 0.1 });
}

/** Bonnet, boot and roof, each half of them. */
function decks(mesh: PaintMesh, side: 1 | -1): void {
  const own = (p: Vec3): Vec3 => (side > 0 ? p : mirrored(p));
  const deck = (rows: readonly (readonly [z: number, edge: number, middle: number, wide: number])[], look: Paint): void => {
    for (let r = 0; r < rows.length - 1; r++) {
      const [p, q] = [rows[r]!, rows[r + 1]!];
      const at = ([z, low, high, wide]: (typeof rows)[number], u: number): Vec3 => own([wide * u, low + (high - low) * (1 - u ** 3), z]);
      for (const [u, v] of [[0, 0.4], [0.4, 0.74], [0.74, 1]] as const) four(mesh, at(p, u), at(p, v), at(q, v), at(q, u), inside(p[0]), look(), look());
    }
  };
  const bright: Paint = () => near(blend(C.teal, C.light, 0.45), 0.12, C.light, 0.3);
  // Under the bonnet's lid it is dark; beside it the wings go on.
  deck([[99, 126, 127, 60], [93, 128, 129.4, 62.4], [84, 128.8, 132.4, 62], [58, 131.6, 134.4, 60]], () => near(C.dark, 0.2));
  const wing = (z0: number, z1: number): void => {
    const p = (z: number, u: number): Vec3 => {
      const [low, high] = [along([[58, 131.6], [84, 128.8], [93, 128], [99, 126]], z), along([[58, 134.4], [84, 132.4], [93, 129.4], [99, 127]], z)];
      return own([u, low + (high - low) * (1 - (u / 62) ** 3) + (u > 45 && u < 61 ? 1.4 : 0.5), z]);
    };
    for (const [u, v] of [[44, 53], [53, 62]] as const) four(mesh, p(z0, u), p(z0, v), p(z1, v), p(z1, u), inside(z0), bright(), bright());
  };
  wing(99, 91);
  wing(91, 76);
  wing(76, 58);
  deck([[-101, 126, 127, 60], [-98.7, 130, 130.6, 61], [-91, 133.6, 135.6, 59]], bright);
  // What closes the nose and the tail above the grille and above the boot's lid.
  for (const [way, z, up, wide] of [[1, 99, 127, 60], [-1, -101, 127, 60]] as const) {
    const us = [0, 0.3, 0.62, 0.86, 1];
    strip(mesh, us.map((u) => own(end(way, u, 126))), us.map((u) => own([wide * u, 126 + (up - 126) * (1 - u ** 3), z])), [0, 100, 0], bright);
    four(mesh, own(end(way, 1, 126)), own([wide, 126, z]), own(way > 0 ? [62.4, 128, 93] : [61, 130, -98.7]), own(way > 0 ? flank(94, 128) : flank(-95, 130)), [0, 100, 0], bright(), bright());
  }
  // The shoulders beside bonnet and boot, up to the doors.
  strip(mesh, [own(flank(94, 128)), own(flank(74, 129.8)), own(flank(58, 131.4)), own(flank(44, 132.8)), own(flank(30, 134))], [own([62.4, 128, 93]), own([61.4, 129.6, 74]), own([60, 131.6, 58]), own([59, 133.6, 58]), own([58.6, 134, 58])], [0, 100, 60], bright);
  strip(mesh, [own(flank(-95, 130)), own(flank(-91.5, 134))], [own([61, 130, -98.7]), own([59, 133.6, -91])], [0, 100, -60], bright);
  // From the belt to the windscreen and to the rear window.
  const under = (z0: number, y0: number, z1: number, y1: number): void => {
    four(mesh, own([0, y0 + 0.6, z0]), own([59.6, y0 - 0.6, z0]), own([53, y1 + 1, z1]), own([0, y1 + 2, z1]), inside(z0), bright(), bright());
  };
  under(58, 132.6, 56.4, 136);
  under(-91, 134, -90, 137);
  for (const [bottom, top, z0, z1, belt] of [[[52.8, 136], [46, 165], 56.8, 34.4, 58], [[47.5, 137], [45.5, 163.6], -90, -74.2, -91]] as const) {
    four(mesh, own([58.6, 134, belt]), own([bottom[0], bottom[1], z0]), own([top[0], top[1], z1]), own([51, 167, belt > 0 ? 33 : -72]), [0, 112, 0], paintAt(140)(), paintAt(140)());
    // It ends in the very points in which the roof begins.
    const eaves = belt > 0 ? 33 : -72;
    patch(mesh, [own([0, top[1] - 0.6, z1]), own([top[0], top[1] - 0.6, z1]), own([51, 167, eaves]), own([30.6, 167.2, eaves]), own([0, 169, eaves + Math.sign(belt) * 0.6])], [0, 112, 0], paintAt(150));
  }
  const rings = [[51, 167, 33, -72], [49, 169.2, 31, -70], [43, 171.4, 26, -65], [17, 174.4, 6, -40]] as const;
  const line_ = ([wide, up, z0, z1]: (typeof rings)[number]): Vec3[] => [own([0, up + (up === 167 ? 2 : 0.3), z0 + 0.6]), own([wide * 0.6, up + 0.2, z0]), own([wide, up, z0 - 7]), own([wide, up, z0 + (z1 - z0) * 0.36]), own([wide, up, z0 + (z1 - z0) * 0.68]), own([wide, up, z1 + 7]), own([wide * 0.6, up + 0.2, z1]), own([0, up + 0.3, z1 - 0.6])];
  for (let r = 0; r < rings.length - 1; r++) strip(mesh, line_(rings[r]!), line_(rings[r + 1]!), [0, 120, -20], bright);
  // Its four corners, down to the pillars.
  for (const [z, in_] of [[33, -7], [-72, 7]] as const) {
    tri(mesh, own([51, 167, z]), own([30.6, 167.2, z]), own([51, 167, z + in_]), [0, 120, -20], bright());
  }
  // The crown shares its rim with the last ring.
  const rim: Vec3[] = line_(rings[3]);
  const [ridge, up]: [readonly [Vec3, Vec3], Vec3] = [[[0, 175.1, rim[3]![2]], [0, 175.1, rim[4]![2]]], [0, 120, -20]];
  for (const [p, q, e, f] of [[rim[0]!, rim[2]!, rim[3]!, ridge[0]], [ridge[0], rim[3]!, rim[4]!, ridge[1]], [ridge[1], rim[4]!, rim[5]!, rim[7]!]] as const) four(mesh, p, q, e, f, up, bright(), bright());
  tri(mesh, rim[0]!, rim[1]!, rim[2]!, up, bright());
  tri(mesh, rim[5]!, rim[6]!, rim[7]!, up, bright());
  // The gutter along the roof.
  limb(mesh, [[own([51.6, 167.2, 31]), 0.9], [own([51.8, 168, -20]), 0.9], [own([51.6, 167.2, -70]), 0.9]], [0, 1, 0], 3, () => near(C.dull, 0.14, C.rust, 0.4));
}

const BONNET: readonly (readonly [z: number, half: number, up: number, crown: number])[] = [[99.6, 40, 126.4, 1.6], [94, 43, 129.4, 2], [84, 44, 131.4, 3], [60, 45.4, 134, 2.4]];
export const HINGE: Vec3 = [0, 134.4, 60];
function bonnet(): PaintMesh {
  const mesh = new PaintMesh();
  const at = ([z, half, up, crown]: (typeof BONNET)[number], u: number, out: number): Vec3 => [half * u, up + crown * (1 - Math.abs(u) ** 2.4) + (Math.abs(u) < 0.01 ? 0.9 : 0) + out, z];
  const cuts = [-1, -0.55, -0.08, 0, 0.08, 0.55, 1] as const;
  const under: Vec3 = [0, 60, 78];
  for (let r = 0; r < BONNET.length - 1; r++) for (let c = 0; c < cuts.length - 1; c++) {
    const [p, q, u, v] = [BONNET[r]!, BONNET[r + 1]!, cuts[c]!, cuts[c + 1]!];
    four(mesh, at(p, u, 0.8), at(p, v, 0.8), at(q, v, 0.8), at(q, u, 0.8), under, near(blend(C.teal, C.light, 0.4), 0.12, C.light, 0.25), near(blend(C.teal, C.light, 0.3), 0.12));
    // Its other side, for when it stands open.
    four(mesh, at(p, u, -0.4), at(p, v, -0.4), at(q, v, -0.4), at(q, u, -0.4), [0, 400, 78], near(C.scab, 0.2, C.rust, 0.4));
  }
  const edge = (u: 1 | -1): void => strip(mesh, BONNET.map((row) => at(row, u, 0.8)), BONNET.map((row) => at(row, u, -0.4)), under, () => near(C.deep, 0.1));
  edge(1);
  edge(-1);
  strip(mesh, cuts.map((u) => at(BONNET[0]!, u, 0.8)), cuts.map((u) => at(BONNET[0]!, u, -0.4)), [0, 126, 70], () => near(C.deep, 0.1));
  const on: Surface = (x, z, out) => {
    const row = [[60, 45.4, 134, 2.4], [84, 44, 131.4, 3], [94, 43, 129.4, 2], [99.6, 40, 126.4, 1.6]] as const;
    const [half, up, crown] = [along(row, z, 1), along(row, z, 2), along(row, z, 3)];
    return [x, up + crown * (1 - Math.abs(x / half) ** 2.4) + 0.9 + out, z];
  };
  const lid = panel(-44, 44, 60.6, 98.6);
  for (const side of [1, -1] as const) creep(mesh, on, lid, [[side * 44, 62], [side * 43, 84], [side * 41, 94], [side * 38.6, 98.4]], [2, 6], side, under);
  creep(mesh, on, lid, [[-38, 98.4], [0, 98.6], [38, 98.4]], [2, 7], -1, under, { bare: 0.3 });
  creep(mesh, on, lid, [[-42, 60.8], [42, 60.8]], [1.5, 4], 1, under, { bare: 0.45 });
  rust(mesh, on, lid, -20, 79, 3.4, under);
  return mesh;
}

const LAMP: Vec3 = [54, 117.8, 97.5];
function nose(mesh: PaintMesh): void {
  const on: Surface = (x, y, out) => {
    const p = end(1, Math.min(1, Math.abs(x) / (along(WIDE, y) * 0.94)), y, out);
    return [x, y, p[2]];
  };
  const back: Vec3 = [0, 108, 20];
  const front = panel(-62.5, 62.5, 95, 125.8);
  const [low, high] = [94, 114.5];
  const half = (y: number): number => 48 - ((y - low) / (high - low)) ** 2 * 15;
  const outline = [[-48, low], [-47, 101], [-43, 108], [-33, 113.6], [0, 115.4], [33, 113.6], [43, 108], [47, 101], [48, low]] as const;
  patch(mesh, outline.map(([x, y]) => on(x, y, 1.5)), back, () => near(C.dark, 0.1));
  line(mesh, on, outline, 2.6, 1.7, back, steel);
  for (let i = 0; i < 7; i++) {
    const y = low + 2 + i * 2.55;
    const w = half(y) - 2.6;
    line(mesh, on, [[-w, y], [0, y + (i === 3 ? 0.5 : 0)], [w, y]], 1.15, 2, back, () => near(C.dull, 0.16, C.rust, 0.25));
  }
  for (const x of [-15, 15]) line(mesh, on, [[x, low + 1], [x, 112.6]], 1, 2.3, back, () => near(C.dull, 0.12));
  for (const side of [1, -1] as const) {
    // A ring of steel about a hollow; the light itself is a part of its own.
    const round = (r: number, z: number): Vec3[] => Array.from({ length: 9 }, (_, i) => [side * LAMP[0] + Math.sin((i / 9) * Math.PI * 2) * r, LAMP[1] + Math.cos((i / 9) * Math.PI * 2) * r, z]);
    const mid: Vec3 = [side * 54, 117.8, 60];
    strip(mesh, round(11, LAMP[2] - 2), round(10.2, LAMP[2] + 6.4), mid, steel, true);
    strip(mesh, round(10.2, LAMP[2] + 6.4), round(8, LAMP[2] + 6), mid, steel, true);
    strip(mesh, round(8, LAMP[2] + 6), round(6.6, LAMP[2] + 3), [side * 54, 117.8, 180], () => near(C.scab, 0.2), true);
    // From under each lamp to the end of the bumper, and beside the grille.
    creep(mesh, on, front, [[side * 48.6, 105], [side * 54, 105.4], [side * 62, 108]], [2, side > 0 ? 3.4 : 6], side > 0 ? -1 : 1, back, { runs: side > 0 ? 1 : 3, bare: 0 });
  }
  creep(mesh, on, front, [[-41, 125.4], [0, 125.8], [41, 125.4]], [1.4, 4], -1, back, { runs: 4, bare: 0.4 });
}
/** One headlight's glass. Its left one glows; in the other one only a spark is left, and the rest of it is dead. */
function light(side: 1 | -1): { live: PaintMesh; dead: PaintMesh } {
  const [live, dead] = [new PaintMesh(), new PaintMesh()];
  const at = (r: number, z: number, i: number): Vec3 => [side * LAMP[0] + Math.sin((i / 8) * Math.PI * 2) * r, LAMP[1] + Math.cos((i / 8) * Math.PI * 2) * r, z];
  const back: Vec3 = [side * 54, 117.8, 60];
  const core = side > 0 ? 3.4 : 1.8;
  for (let i = 0; i < 8; i++) {
    const rim = [at(6.9, LAMP[2] + 3.2, i), at(6.9, LAMP[2] + 3.2, i + 1), at(core, LAMP[2] + 5.4, i + 1), at(core, LAMP[2] + 5.4, i)] as const;
    if (side > 0) four(live, ...rim, back, near(C.ember, 0.14));
    else four(dead, ...rim, back, near(blend(C.wine, C.scab, 0.45), 0.24, C.wine, 0.5));
    tri(live, at(core, LAMP[2] + 5.4, i), at(core, LAMP[2] + 5.4, i + 1), [side * 54, 117.8, LAMP[2] + 6], back, near(side > 0 ? C.core : C.ember, 0.08));
  }
  return { live, dead };
}
/** The middle of a headlight as modelled, in metres. */
export const lampOf = (side: 1 | -1): Vec3 => [side * 0.54, 1.178, 1.04];

function tail(mesh: PaintMesh): void {
  const on: Surface = (x, y, out) => [x, y, end(-1, Math.min(1, Math.abs(x) / (along(WIDE, y) * 0.94)), y, out)[2]];
  const ahead: Vec3 = [0, 108, -20];
  const behind = panel(-62.5, 62.5, 95, 125.8);
  line(mesh, on, [[-45, 125.6], [-45, 99], [-41, 95.6], [41, 95.6], [45, 99], [45, 125.6]], 1, 0.9, ahead, seam);
  patch(mesh, ([[-26, 103], [26, 103], [26, 117], [21, 118.6], [-21, 118.6], [-26, 117]] as const).map(([x, y]) => on(x, y, 1.4)), ahead, () => near(C.scab, 0.16, C.rust, 0.5));
  line(mesh, on, [[-26, 103], [-26, 117], [-21, 118.6], [21, 118.6], [26, 117], [26, 103], [-26, 103]], 1.2, 1.6, ahead, () => near(C.dull, 0.14));
  limb(mesh, [[on(-6, 104.6, 1.6), 1.5], [on(6, 104.6, 1.6), 1.5]], [0, 1, 0], 5, () => near(C.orange, 0.14, C.steel, 0.3));
  for (const side of [1, -1] as const) {
    const lens = ([[50.6, 101.5], [58.4, 101.5], [59, 113], [55, 116.8], [50.8, 113.4]] as const).map(([x, y]): [number, number] => [side * x, y]);
    strip(mesh, lens.map(([x, y]) => on(x, y, -0.5)), lens.map(([x, y]) => on(x + (side * 55 - x) * 0.16, y + (109 - y) * 0.12, 2.6)), ahead, () => near(C.rust, 0.14), true);
    patch(mesh, lens.map(([x, y]) => on(x + (side * 55 - x) * 0.16, y + (109 - y) * 0.12, 2.6)), ahead, () => near(C.wine, 0.24, C.ember, 0.25));
    creep(mesh, on, behind, [[side * 44.4, 97], [side * 44.4, 125]], [2, 8], side, ahead, { bare: 0.35 });
    creep(mesh, on, behind, [[side * 50, 95.4], [side * 62, 95.4]], [2, 6], side, ahead, { bare: 0.1 });
  }
  creep(mesh, on, behind, [[-43, 125.4], [0, 125.8], [43, 125.4]], [2, 5], -1, ahead, { runs: 6, bare: 0.3 });
  creep(mesh, on, behind, [[-40, 96.4], [40, 96.4]], [1.5, 5], 1, ahead, { bare: 0.3 });
  rust(mesh, on, behind, 34, 113, 3.2, ahead, 1);
  // The filler cap, on its left only.
  limb(mesh, [[[60, 127, -90], 4.4], [[64.6, 128.4, -90.6], 4.2], [[66, 128.8, -90.8], 2.6]], [0, 0, 1], 7, () => near(C.dull, 0.14, C.rust, 0.3));
}

/** A bumper, sagging and bent; `way` 1 is the one in front. */
export const BRACKET: Vec3 = [-52, 90, 102];
function bumper(way: 1 | -1): PaintMesh {
  const mesh = new PaintMesh();
  const [out, back] = way > 0 ? [104.2, 100] : [-109, -104.6];
  const look: Paint = () => near(C.dull, 0.16, dice() < 0.5 ? C.rust : C.steel, 0.55);
  const section = (x: number, k: number): Vec3[] => {
    const round = 7 * (Math.abs(x) / 70) ** 4;
    return ([[back, 87.4], [out - way * 0.8, 86.6], [out, 90.4], [out - way * 1.2, 94.4], [back, 93.6]] as const).map(([z, y]): Vec3 => [x, 90.4 + (y - 90.4) * k + 0.5 * Math.sin(x * 0.09), z - way * round]);
  };
  const cuts = [-70.3, -66, -48, -22, 0, 24, 47, 66, 70.3];
  for (let i = 0; i < cuts.length - 1; i++) {
    const [a, b] = [section(cuts[i]!, i === 0 ? 0.55 : 1), section(cuts[i + 1]!, i === cuts.length - 2 ? 0.55 : 1)];
    strip(mesh, a, b, [(cuts[i]! + cuts[i + 1]!) / 2, 90.4, (out + back) / 2 - way * 7 * (Math.abs((cuts[i]! + cuts[i + 1]!) / 2) / 70) ** 4], look, true);
  }
  for (const [x, k] of [[cuts[0]!, 0.55], [70.3, 0.55]] as const) patch(mesh, section(x, k), [0, 90, back], look);
  for (const side of [1, -1] as const) {
    const post = (y: number, w: number, d: number): Vec3[] => [[-w, back + way], [w, back + way], [w, out + way * d - way], [0, out + way * d], [-w, out + way * d - way]].map(([x, z]): Vec3 => [side * 37.4 + x!, y, z! - way * 0.6]);
    const rows = [post(82.6, 2, 0.6), post(85, 3.3, 3.2), post(97.6, 3.4, 3.2), post(101, 2.2, 1)];
    const mid: Vec3 = [side * 37.4, 91, out - way * 2];
    for (let r = 0; r < rows.length - 1; r++) strip(mesh, rows[r]!, rows[r + 1]!, mid, look, true);
    patch(mesh, rows[0]!, mid, look);
    patch(mesh, rows[3]!, mid, look);
  }
  return mesh;
}

/** Its underside, which only he sees who has thrown it on its back. */
function pan(mesh: PaintMesh): void {
  const ring = (y: number, wide: number, z0: number, z1: number): Vec3[] => [[0, z0], [wide * 0.7, z0], [wide, z0 - 14], [wide, (z0 + z1) / 2], [wide, z1 + 14], [wide * 0.7, z1], [0, z1], [-wide * 0.7, z1], [-wide, z1 + 14], [-wide, (z0 + z1) / 2], [-wide, z0 - 14], [-wide * 0.7, z0]].map(([x, z]): Vec3 => [x!, y, z!]);
  const rows = [ring(89, 67, 97, -99), ring(80, 66, 60, -56), ring(74, 61, 48, -47), ring(68, 44, 40, -42)];
  const above: Vec3 = [0, 130, 0];
  const look: Paint = () => near(C.pan, 0.24, C.scab, 0.4);
  for (let r = 0; r < rows.length - 1; r++) strip(mesh, rows[r]!, rows[r + 1]!, above, look, true);
  patch(mesh, rows[3]!, above, look);
  limb(mesh, [[[-34, 72, 40], 2.4], [[-38, 68, 10], 2.4], [[-40, 68, -30], 2.6], [[-44, 77, -62], 2.4], [[-46, 84, -104], 2.2]], [1, 0, 0], 5, () => near(C.dull, 0.2, C.rust, 0.5));
  limb(mesh, [[[-40, 67.6, -8], 4], [[-40.4, 67, -14], 6], [[-41.4, 68, -34], 6], [[-42.4, 71, -42], 3]], [1, 0, 0], 6, () => near(C.rust, 0.2, C.dull, 0.4));
  for (const z of [68, -69]) limb(mesh, [[[-58, 92, z], 2.8], [[0, 84, z], 3.4], [[58, 92, z], 2.8]], [0, 0, 1], 5, () => near(C.dull, 0.2, C.scab, 0.4));
}

function screens(mesh: PaintMesh): void {
  const pane = (y0: number, z0: number, y1: number, z1: number): Surface => (x, y, out) => [x, y, z0 + ((z1 - z0) * (y - y0)) / (y1 - y0) + Math.sign(z0) * out];
  broken(mesh, pane(136, 56.8, 165, 34.4), [[-52.6, 136], [-46, 165], [0, 165.6], [46, 165], [52.6, 136], [0, 137]], [0, 140, 0], [0.12, 0.2, 0.16, 0.26, 0.2, 0.3, 0.34, 0.2, 0.22, 0.14, 0.34, 0.2, 0.1, 0.24, 0.38, 0.16]);
  broken(mesh, pane(137, -90, 163.6, -74.2), [[47.4, 137.4], [45.4, 163.4], [0, 163.8], [-45.4, 163.4], [-47.4, 137.4], [0, 137.6]], [0, 140, 0], [0.16, 0.22, 0.12, 0.3, 0.42, 0.2, 0.26, 0.14, 0.2, 0.14, 0.4, 0.3, 0.2, 0.12]);
}

export function carParts(): { car: PaintMesh; bonnet: PaintMesh; bumper: PaintMesh; lights: PaintMesh } {
  const [lights, blind] = [light(1), light(-1)];
  lights.live.take(blind.live);
  const car = new PaintMesh();
  for (const side of [1, -1] as const) {
    body(car, side);
    decks(car, side);
  }
  screens(car);
  nose(car);
  tail(car);
  pan(car);
  car.take(bumper(-1));
  car.take(blind.dead);
  const roof: Surface = (x, z, out) => [x, Math.min(along([[0, 175], [17, 174.4], [43, 171.4], [49, 169.2]], Math.abs(x)), along([[-70, 169.2], [-65, 171.4], [-40, 174.4], [-17, 175], [6, 174.4], [26, 171.4], [31, 169.2]], z)) + out, z];
  const above: Vec3 = [0, 100, -20];
  const top = panel(-46, 46, -66, 27);
  for (const side of [1, -1] as const) creep(car, roof, top, [[side * 46, 24], [side * 47, -20], [side * 46, -64]], [2, 7], side, above, { bare: 0.35 });
  creep(car, roof, top, [[-40, 26], [40, 26]], [1.5, 4.5], -1, above, { bare: 0.45 });
  rust(car, roof, top, -20, -30, 8.6, above);
  rust(car, roof, top, 24, -4, 2.8, above);
  return { car, bonnet: bonnet(), bumper: bumper(1), lights: lights.live };
}
