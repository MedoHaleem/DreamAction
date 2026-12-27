import { KNOT, TAIL } from "../../../src/levels/foes/kite";
import { random, PaintMesh, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, loft, type Part, smooth } from "../../arena/creatures/rig";
import { knob, paint, place, SIDES, T, TURN, tube } from "./terror-kit";

/** The Kite as it is modelled: upright, its face along +z, zero at the lower end of its long stick, and its tail hanging below that. */

export const C = {
  paper: paint("#cfc6b8", Skin.awning), paperLight: paint("#e4ddd0", Skin.awning), paperShade: paint("#a89e92", Skin.awning), paperDark: paint("#857b74", Skin.awning),
  chalk: paint("#fbf8f0"), hole: paint("#0b090c"), throat: paint("#5b5552"), stain: paint("#5d5753"),
  stick: paint("#9a6d45", Skin.wood), stickDark: paint("#6d4a31", Skin.wood),
  teal: paint("#4a9692", Skin.awning), tealLight: paint("#68b0aa", Skin.awning), tealDark: paint("#357a7b", Skin.awning),
  twine: paint("#a08c74"), iron: paint("#655659"), ironLight: paint("#958488"), wire: paint("#33303a"),
  ember: T.ember, core: paint("#ffc04a"), cord: paint("#c97a1c"),
} as const;

/** Beyond so many metres from its long stick the paper bends with the wind. */
const [STIFF, EDGE] = [0.34, 0.76];
/** The links of its tail, from the end of the stick down. */
export const LINKS = TAIL.slice(0, -1).map((_, i) => `tail${i + 1}`);
export const BONES: readonly Bone[] = [
  { name: "body", at: KNOT },
  { name: "flapL", parent: "body", at: [0.24, KNOT[1], 0] },
  { name: "flapR", parent: "body", at: [-0.24, KNOT[1], 0] },
  { name: "knot", parent: "body", at: KNOT },
  { name: "pupils", parent: "body", at: [0, 0.915, 0.02] },
  { name: "tail", parent: "body", at: [0, 0, 0] },
  ...LINKS.map((name, i): Bone => ({ name, parent: i ? LINKS[i - 1]! : "tail", at: [0, -TAIL[i]!, 0] })),
  { name: "hook", parent: LINKS.at(-1)!, at: [0, -TAIL.at(-1)!, 0] },
];

/** A point of the front view, where 40 of its dots are 10 cm. */
const seen = (x: number, y: number, z = 0): Vec3 => [(x - 512) * 0.0025, (628 - y) * 0.0025, z];

/** The torn edge of the sheet, from its top round to its own left. */
const EDGES: readonly (readonly [number, number])[] = [
  [512, 62], [543, 88], [580, 122], [567, 160], [594, 133], [632, 167], [664, 214], [693, 228], [671, 255], [710, 247], [691, 280], [734, 277], [752, 304], [773, 327], [752, 350], [736, 357], [720, 395], [680, 386], [697, 412], [668, 423],
  [662, 447], [595, 494], [592, 549], [581, 532], [563, 499], [565, 553], [540, 583], [512, 610], [488, 582], [444, 550], [448, 524], [423, 526], [392, 484], [340, 440], [346, 415], [316, 418], [336, 379], [294, 385], [274, 355], [250, 327],
  [273, 300], [288, 282], [322, 277], [306, 268], [322, 243], [348, 242], [347, 214], [404, 168], [428, 135], [466, 186], [455, 112], [486, 84],
];
/** Between a stiff middle and an edge that the wind takes along. */
const bend = ([x]: Vec3): { bone: string; share: number } => ({ bone: x > 0 ? "flapL" : "flapR", share: smooth(STIFF, EDGE, Math.abs(x)) });

/** Crumpled paper: fewer and fewer folds towards its middle, so that they never all run together there like a star. */
function sheet(mesh: PaintMesh): void {
  const dice = random(12);
  const n = EDGES.length;
  const [cx, cy] = seen(512, 328);
  const rings = [[1, 1, 0], [0.8, 2, 0.05], [0.56, 3, 0.07], [0.3, 7, 0.05]].map(([k, every, slips], ring) => {
    const points: { at: Vec3; along: number }[] = [];
    for (let i = ring % 2; i < n; i += every!) {
      const [x, y] = seen(...EDGES[i]!);
      const slip = (): number => (dice() - 0.5) * 2 * slips!;
      // Flat where its face is drawn, and always behind its sticks.
      const deep = ring === 0 ? (i % 2 ? 0.014 : -0.013) : ring === 1 ? (points.length % 2 ? 0.01 : -0.016) : -0.004 * dice();
      points.push({ at: [cx + (x - cx) * k! + slip(), cy + (y - cy) * k! + slip(), deep - 0.004], along: i / n });
    }
    return points;
  });
  rings.push([{ at: [cx, cy, -0.006], along: 0 }]);
  const papers = [C.paperLight, C.paper, C.paper, C.paperShade];
  const fold = (a: Vec3, b: Vec3, c: Vec3, ring: number): void => {
    const look = papers[Math.min(3, Math.floor(dice() * (ring < 2 ? 4 : 3)))]!;
    facet(mesh, a, b, c, look);
    facet(mesh, a, c, b, look);
  };
  for (let ring = 0; ring + 1 < rings.length; ring++) {
    const [outer, inner] = [rings[ring]!, rings[ring + 1]!];
    const point = (row: typeof outer, i: number): Vec3 => row[i % row.length]!.at;
    const along = (row: typeof outer, i: number): number => row[i % row.length]!.along + Math.floor(i / row.length);
    let [i, j] = [0, 0];
    while (i < outer.length || (j < inner.length && inner.length > 1)) {
      const goesOut = inner.length === 1 || j >= inner.length || (i < outer.length && along(outer, i + 1) <= along(inner, j + 1));
      if (goesOut) fold(point(outer, i), point(inner, j), point(outer, ++i), ring);
      else fold(point(outer, i), point(inner, j), point(inner, ++j), ring);
    }
  }
}

/** A scribble of chalk: a line drawn twice, by a hand that shakes. */
function scribble(mesh: PaintMesh, points: readonly (readonly [number, number])[], wide: number, z: number, seed: number, closed = false, twice = true): void {
  const dice = random(seed);
  for (const pass of twice ? [0, 1] : [0]) {
    const line = points.map(([x, y]) => [x + (dice() - 0.5) * 9 * (pass ? 1.3 : 0.5), y + (dice() - 0.5) * 9 * (pass ? 1.3 : 0.5)] as const);
    if (closed) line.push(line[0]!);
    for (let i = 0; i + 1 < line.length; i++) {
      const [[x0, y0], [x1, y1]] = [line[i]!, line[i + 1]!];
      const long = Math.hypot(x1 - x0, y1 - y0) || 1;
      const w = wide * (0.7 + 0.5 * dice()) * (pass ? 0.6 : 1);
      const [nx, ny, tx, ty] = [(-(y1 - y0) / long) * w, ((x1 - x0) / long) * w, ((x1 - x0) / long) * 2, ((y1 - y0) / long) * 2];
      const deep = z + pass * 0.0015;
      mesh.quad(seen(x0 - tx + nx, y0 - ty + ny, deep), seen(x1 + tx + nx, y1 + ty + ny, deep), seen(x1 + tx - nx, y1 + ty - ny, deep), seen(x0 - tx - nx, y0 - ty - ny, deep), C.chalk, [0, 0, 1]);
    }
  }
}
const curve = (points: readonly (readonly [number, number])[], x: number): number => {
  const i = Math.max(1, points.findIndex(([px]) => px >= x));
  const [[x0, y0], [x1, y1]] = [points[i - 1]!, points[i]!];
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
};
/** Its mouth: the upper lip and the lower one, from corner to corner. */
const UPPER = [[366, 304], [376, 335], [396, 352], [424, 364], [456, 379], [486, 390], [512, 393], [540, 390], [572, 378], [604, 362], [630, 346], [648, 330], [658, 304]] as const;
const LOWER = [[366, 304], [374, 360], [390, 400], [410, 434], [436, 462], [468, 482], [512, 490], [552, 482], [586, 462], [614, 434], [634, 400], [650, 356], [658, 304]] as const;

function features(mesh: PaintMesh): void {
  for (const s of SIDES) {
    const [x, y] = s > 0 ? [591, 260] : [434, 262];
    const round = (rx: number, ry: number, n: number): [number, number][] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * TURN + 0.3) * rx, y + Math.sin((i / n) * TURN + 0.3) * ry]);
    const eye = round(33, 37, 9);
    eye.forEach((p, i) => facet(mesh, seen(x, y, 0.016), seen(...eye[(i + 1) % 9]!, 0.016), seen(...p, 0.016), C.hole));
    scribble(mesh, round(39, 43, 11), 3.4, 0.018, s > 0 ? 5 : 6, true);
  }
  for (let i = 0; i + 1 < UPPER.length; i++) {
    const [a, b, c, d] = [UPPER[i]!, UPPER[i + 1]!, LOWER[i + 1]!, LOWER[i]!].map(([x, y]) => seen(x, y, 0.016)) as [Vec3, Vec3, Vec3, Vec3];
    facet(mesh, a, d, c, C.hole);
    facet(mesh, a, c, b, C.hole);
  }
  // Teeth as a child draws them: a line that goes up and down, and what lies behind it.
  const teeth = (from: number, to: number, count: number, lip: typeof UPPER | typeof LOWER, way: 1 | -1, long: number, seed: number): void => {
    const dice = random(seed);
    const line: [number, number][] = [];
    for (let i = 0; i < count; i++) {
      const [x0, x1] = [from + ((to - from) * i) / count, from + ((to - from) * (i + 1)) / count];
      const x = (x0 + x1) / 2 + (dice() - 0.5) * 6;
      const [root0, root1, tip] = [curve(lip, x0), curve(lip, x1), curve(lip, x) + way * long * (0.8 + 0.4 * dice())];
      const [a, b, c] = [seen(x0 + 2, root0, 0.0175), seen(x1 - 2, root1, 0.0175), seen(x, tip, 0.0175)];
      if (way > 0) facet(mesh, a, c, b, C.throat);
      else facet(mesh, a, b, c, C.throat);
      line.push([x0, root0], [x, tip]);
      if (i === count - 1) line.push([x1, root1]);
    }
    scribble(mesh, line, 2.6, 0.019, seed + 9, false, false);
  };
  teeth(388, 640, 7, UPPER, 1, 34, 3);
  teeth(392, 636, 7, LOWER, -1, 36, 4);
  scribble(mesh, UPPER, 3.2, 0.0205, 21);
  scribble(mesh, LOWER, 3.8, 0.0205, 22);
}

/** On its back: mould, and the wire that holds its sticks together. */
function back(mesh: PaintMesh, wires: PaintMesh): void {
  for (const [x, y, r] of [[438, 285, 7], [438, 250, 9], [586, 290, 7], [608, 286, 5], [392, 352, 5], [424, 388, 8], [431, 436, 6], [464, 407, 5], [557, 410, 10], [617, 377, 8], [606, 422, 5], [552, 463, 6]] as const) {
    const ring = Array.from({ length: 6 }, (_, i): Vec3 => seen(1024 - x + Math.cos((i / 6) * TURN + x) * r, y + Math.sin((i / 6) * TURN + x) * r * 0.9, -0.02));
    const middle = seen(1024 - x, y, -0.02);
    ring.forEach((p, i) => facet(mesh, middle, p, ring[(i + 1) % 6]!, C.stain));
  }
  const dice = random(8);
  // Wound round the crossing by somebody in a hurry: loops, each of them another way, and one end that sticks out.
  for (let i = 0; i < 6; i++) {
    const [turn, long, thin] = [i * 1.13 + 0.4, 0.085 + 0.03 * dice(), 0.03 + 0.025 * dice()];
    wires.wire(Array.from({ length: 9 }, (_, n): Vec3 => {
      const a = (n / 8) * TURN * (i ? 1 : 0.72);
      const [u, v] = [Math.cos(a) * long, Math.sin(a) * thin];
      return [u * Math.cos(turn) - v * Math.sin(turn), KNOT[1] + u * Math.sin(turn) + v * Math.cos(turn), -0.022 - 0.022 * Math.sin(a * 2 + i) ** 2 - 0.003 * i];
    }), 0.0062, C.wire, 4);
  }
  for (const [x, y] of [[0, 0.1], [0, -0.1], [0.1, 0], [-0.1, 0]] as const) wires.bar([x - (x ? 0.012 : 0), KNOT[1] + y - (y ? 0.012 : 0), 0], [x + (x ? 0.012 : 0), KNOT[1] + y + (y ? 0.012 : 0), 0], 0.022, C.wire, 6);
}

function sticks(mesh: PaintMesh): void {
  const row = (count: number, at: (k: number) => Vec3, thick: (k: number) => number): void => {
    const points = Array.from({ length: count + 1 }, (_, i) => at(i / count));
    tube(mesh, points, points.map((_, i) => thick(i / count)), (_, side) => (side % 3 === 0 ? C.stickDark : C.stick), 6);
  };
  row(9, (k) => [0.005 * Math.sin(k * 7), 1.5 * k - 0.002, 0.003 + 0.004 * Math.sin(k * 9)], (k) => 0.0145 + 0.002 * Math.sin(k * 23));
  row(14, (k) => [-0.752 + 1.504 * k, KNOT[1] + 0.004 * Math.sin(k * 8), -0.002], (k) => 0.0135 + 0.002 * Math.sin(k * 19));
}

/** A ball of string that glows from within: light between the cords. */
function knot(mesh: PaintMesh): void {
  knob(mesh, KNOT, [0.103, 0.103, 0.1], C.core, 9);
  const dice = random(31);
  for (let i = 0; i < 9; i++) {
    const at = place(KNOT, [dice() * TURN, dice() * TURN, (i / 9) * Math.PI]);
    const from = dice() * TURN;
    const long = i % 3 ? TURN : TURN * 0.7;
    mesh.wire(Array.from({ length: 13 }, (_, n): Vec3 => {
      const a = from + (n / 12) * long;
      return at(Math.cos(a) * 0.112, 0.022 * Math.sin(a * 2 + i), Math.sin(a) * 0.112);
    }), 0.0088, C.cord, 4);
  }
}

/** One of six bows, tied round the string of the tail. */
function bow(mesh: PaintMesh, y: number, turn: number, size: number): void {
  const at = place([0, y, 0], [0, turn, 0.05 * Math.sin(y * 40)], size);
  for (const s of SIDES) {
    const rings = [[0.02, 0.019, 0.017, 0], [0.065, 0.036, 0.036, 0.003], [0.112, 0.057, 0.034, 0.006], [0.139, 0.042, 0.012, 0.002]].map(([x, tall, deep, drops]) => [[0, 1], [-0.86, 0.45], [-0.86, -0.5], [0, -1], [0.86, -0.5], [0.86, 0.45]].map(([d, u]): Vec3 => at(s * x!, u! * tall! - drops!, d! * deep! * s)));
    loft(mesh, rings, (ring, side) => (ring === 0 ? C.tealDark : side === 0 ? C.tealLight : side === 2 ? C.tealDark : C.teal));
  }
  knob(mesh, at(0, 0, 0), [0.027 * size, 0.027 * size, 0.027 * size], C.teal, 6);
}

export function kiteParts(): Part[] {
  const m = (): PaintMesh => new PaintMesh();
  const [paper, drawn, wood, wires, ball, pupils] = [m(), m(), m(), m(), m(), m()];
  sheet(paper);
  features(drawn);
  back(drawn, wires);
  sticks(wood);
  knot(ball);
  for (const s of SIDES) knob(pupils, seen(s > 0 ? 591 : 434, 261, 0.022), [0.026, 0.034, 0.012], C.ember, 6);
  const parts: Part[] = [
    { bone: "body", mesh: paper, bend }, { bone: "body", mesh: wood, bend }, { bone: "body", mesh: drawn, bend }, { bone: "body", mesh: wires },
    { bone: "knot", lit: "weak", mesh: ball }, { bone: "pupils", lit: "threat", mesh: pupils },
  ];
  LINKS.forEach((bone, i) => {
    const link = m();
    const [from, to] = [-TAIL[i]!, -TAIL[i + 1]!];
    tube(link, [[0, from + 0.012, 0], [0.004 * (i % 2 ? 1 : -1), (from + to) / 2, 0], [0, to - 0.012, 0]], [0.0085, 0.0095, 0.0085], C.twine, 5);
    bow(link, -0.035 - 0.131 * i, 0.22 * Math.sin(i * 2.1), 0.985);
    parts.push({ bone, mesh: link });
  });
  const [iron, edge] = [m(), m()];
  const line = [[512, 934], [511, 943], [506, 953], [496, 966], [489, 979], [490, 992], [499, 1001], [512, 1004], [525, 1000], [534, 990], [538, 970]].map(([x, y]) => seen(x!, y!));
  tube(iron, line, [0.009, 0.0125, 0.0135, 0.014, 0.0145, 0.0145, 0.0145, 0.014, 0.0125, 0.0105, 0.002], (_, side) => (side < 2 ? C.ironLight : C.iron), 6);
  knob(iron, [0, -0.763, 0], [0.022, 0.018, 0.018], C.iron, 6);
  // The inner edge of its point is dark until it means him.
  tube(edge, [[518, 995], [527, 988], [532, 976], [537, 962]].map(([x, y]) => seen(x!, y!)), [0.006, 0.011, 0.01, 0.001], C.ember, 5);
  parts.push({ bone: "hook", mesh: iron }, { bone: "hook", lit: "threat", mesh: edge });
  return parts;
}
