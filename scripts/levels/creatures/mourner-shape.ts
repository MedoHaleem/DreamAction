import { PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, lerp, type Part, smooth } from "../../arena/creatures/rig";
import { bell, HANGS, TONGUE } from "./mourner-bell";
import { band, type Dot, down, drip, odd, type Piece, sewn, shade, type Weight } from "./mourner-cloth";
import { curve } from "./sculpt";
import { mix, SIDES, TURN } from "./terror-kit";

/**
 * The shape of the Bell-Shroud: one pall that falls from a head that is not there, in pleats, parts in front over the bell and is torn all
 * round. Below the waist it hangs in seven lengths, each on three joints of its own. Read off the pictures, in metres.
 */

const deg = Math.PI / 180;
/** Height, half its width, how far it reaches forward and back. */
const FORM = [
  [2.605, 0.004, 0.215, 0.205], [2.59, 0.07, 0.29, 0.13], [2.55, 0.135, 0.36, 0.055], [2.47, 0.183, 0.42, -0.005], [2.38, 0.205, 0.44, -0.065], [2.29, 0.222, 0.44, -0.15], [2.2, 0.262, 0.425, -0.26], [2.1, 0.345, 0.405, -0.385],
  [2.02, 0.41, 0.392, -0.45], [1.9, 0.435, 0.388, -0.51], [1.76, 0.452, 0.394, -0.575], [1.6, 0.48, 0.415, -0.645], [1.42, 0.52, 0.45, -0.7], [1.24, 0.565, 0.465, -0.745], [1.06, 0.6, 0.46, -0.785],
  [0.88, 0.622, 0.445, -0.815], [0.7, 0.638, 0.42, -0.83], [0.54, 0.645, 0.385, -0.82], [0.4, 0.64, 0.36, -0.795], [0.2, 0.62, 0.35, -0.77], [0, 0.6, 0.34, -0.765],
] as const;
const ROWS = FORM.map(([y]) => y).slice(1, 18);
/** Down to here the head is smooth; its pleats begin at the brow. */
const BROW = 4;

/** Where the crest of each pleat runs, in degrees from the front towards its left, how deep it is and where it begins. No two alike. */
const PLEATS = [
  [3, 1.65, 2.42], [15, 0.36, 2.26], [29, 1.52, 2.38], [41, 0.36, 2.08], [61, 1.34, 2.04], [87, 0.36, 1.95], [108, 1.16, 2.04], [124, 0.39, 2.14], [139, 1.52, 2.3], [150, 0.36, 2.12], [162, 1.4, 2.36], [172, 0.3, 2.06],
  [184, 1.65, 2.38], [198, 0.39, 2.2], [208, 1.4, 2.3], [224, 0.39, 2.16], [238, 1.34, 2.2], [257, 0.39, 2.0], [278, 0.48, 1.96], [299, 1.4, 2.06], [313, 0.36, 2.18], [326, 1.59, 2.4], [337, 0.3, 2.14], [349, 1.28, 2.36],
] as const;
/** `kind`: 0 and 1 are the edges of a crest, 2 the bottom of the fold, 3 half way up to the next crest. The light comes from its right, so 2 to 0 is lit and 1 to 2 lies in shadow. */
interface Column { a: number; kind: number; crest: number; deep: number; from: number; pleat: number }
const EACH = 4;
const COLUMNS: Column[] = PLEATS.flatMap(([at, deep, from], i): Column[] => {
  const [before, next] = [PLEATS[(i + 23) % 24]![0] - (i === 0 ? 360 : 0), PLEATS[(i + 1) % 24]![0] + (i === 23 ? 360 : 0)];
  const after = PLEATS[(i + 1) % 24]!;
  const [near, far, low] = [0.08 + 0.14 * odd(i + 21), 0.08 + 0.16 * odd(i + 33), 0.36 + 0.16 * odd(i + 8)];
  const nearNext = 0.08 + 0.14 * odd(((i + 1) % 24) + 21);
  return [
    { a: at - near * (at - before), kind: 0, crest: 0.16, deep, from, pleat: i }, { a: at + far * (next - at), kind: 1, crest: 0.1, deep, from, pleat: i },
    { a: lerp(at, next, low), kind: 2, crest: -0.86, deep: (deep + after[1]) / 2, from: (from + after[2]) / 2, pleat: i },
    { a: lerp(at, next, lerp(low, 1 - nearNext, 0.52)), kind: 3, crest: -0.28 - 0.3 * odd(i + 50), deep: after[1], from: after[2], pleat: i },
  ];
});
const count = COLUMNS.length;
const column = (i: number): Column => { const c = COLUMNS[((i % count) + count) % count]!; return { ...c, a: c.a + 360 * Math.floor(i / count) }; };

const formAt = (y: number): [wide: number, front: number, back: number] => {
  const i = Math.min(FORM.length - 1, Math.max(1, FORM.findIndex(([h]) => h <= y)));
  const [p, q] = [FORM[i - 1]!, FORM[i]!];
  const k = Math.min(1, Math.max(0, (p[0] - y) / (p[0] - q[0])));
  return [lerp(p[1], q[1], k), lerp(p[2], q[2], k), lerp(p[3], q[3], k)];
};
/** A place on the pall, `out` metres off its form. */
export function onForm(a: number, y: number, out = 0): Vec3 {
  const [w, front, back] = formAt(y);
  const [s, c, d] = [Math.sin(a * deg), Math.cos(a * deg), (front - back) / 2];
  const long = Math.hypot(s / w, c / d) || 1;
  return [s * w + (out * s) / w / long, y, (front + back) / 2 + c * d + (out * c) / d / long];
}
/** How deep the pleats are at a height, and how far they wander from the plumb line. */
const depth = (y: number, from: number): number => 0.004 * smooth(from + 0.05, from - 0.05, y) + 0.05 * smooth(from, from - 1.15, y) ** 0.8;
function cloth({ a, crest, deep, from, pleat }: Column, y: number): Vec3 {
  const wander = 2.4 * Math.sin(y * 2.3 + pleat * 1.9) * smooth(2.3, 1.7, y);
  return onForm(a + wander, y, crest * deep * depth(y, from) * (1 + 0.38 * Math.sin(y * 3.1 + pleat * 2.3)));
}

/** The torn edge, in degrees from the front: high as an arch before the bell, then falling away; what hangs lower is in `DRIPS`. */
const HEM = [
  [0, 1.36], [5, 1.33], [9, 1.31], [11, 1.21], [14, 1.12], [18, 1.1], [22, 0.97], [30, 0.93], [34, 0.8], [42, 0.64], [50, 0.52], [62, 0.45], [74, 0.38], [85, 0.44], [95, 0.52], [104, 0.57], [112, 0.56], [120, 0.42], [130, 0.45], [138, 0.34], [147, 0.33], [154, 0.21],
  [162, 0.25], [170, 0.15], [180, 0.08], [186, 0.14], [195, 0.22], [201, 0.17], [208, 0.27], [218, 0.34], [225, 0.32], [230, 0.44], [236, 0.47], [242, 0.4], [250, 0.54], [265, 0.5], [280, 0.4], [292, 0.42], [305, 0.4], [312, 0.54], [320, 0.67], [326, 0.83], [331, 0.89], [335, 0.98], [338, 1.18], [345, 1.24], [351, 1.27], [354, 1.35], [360, 1.36],
] as const;
export const hem = (a: number): number => {
  const x = ((a % 360) + 360) % 360;
  const i = Math.max(1, HEM.findIndex(([at]) => at >= x));
  const [p, q] = [HEM[i - 1]!, HEM[i]!];
  return lerp(p[1], q[1], (x - p[0]) / (q[0] - p[0]));
};
/** Threads of cloth that run down from it: where, half how wide they begin, and how high above the ground they end. */
const DRIPS = [
  [4, 3.3, 1.27], [12, 2.4, 1.02], [26, 3.6, 0.84], [37, 3.0, 0.6], [48, 3.3, 0.4], [57, 3.3, 0.3], [66, 3.9, 0.13], [77, 3.3, 0.24], [88, 3.6, 0.23], [98, 3.0, 0.31], [106, 3.6, 0.27], [120, 4.2, 0.17], [132, 3.3, 0.31], [142, 3.9, 0.21], [153, 2.5, 0.035], [157, 2.2, 0.17], [168, 3.6, 0.07],
  [177, 5.4, 0.0], [188, 3.3, 0.09], [201, 3.6, 0.13], [213, 3.0, 0.25], [223, 4.2, 0.22], [234, 3.0, 0.38], [244, 3.9, 0.18], [256, 3.0, 0.37], [268, 3.3, 0.27], [281, 3.6, 0.22], [293, 3.3, 0.3], [306, 3.3, 0.32], [316, 3.0, 0.45], [328, 3.3, 0.72], [337, 2.7, 0.95], [348, 3.0, 1.12],
] as const;

/** Rags on its back: where, how high they are still sewn on and end, and how far they stand off. */
const RAGS = [[80, 0.95, 0.56, 0.023], [101, 0.98, 0.6, 0.032], [122, 1.05, 0.63, 0.036], [141, 0.95, 0.52, 0.032], [160, 1.14, 0.75, 0.036], [178, 1.24, 0.9, 0.038], [189, 1.02, 0.72, 0.041], [207, 1.12, 0.66, 0.036], [226, 0.98, 0.6, 0.036], [247, 1.02, 0.58, 0.032], [270, 0.92, 0.55, 0.023]] as const;

/** The seven lengths: their middle and the columns between which they hang. The bottoms of pleats are their seams. */
const seam = (pleat: number): number => pleat * EACH + 2;
export const LENGTHS = [
  { name: "fold-1", from: seam(19) - count, to: seam(-1) }, { name: "fold1", from: seam(-1), to: seam(3) }, { name: "side1", from: seam(3), to: seam(6) }, { name: "tail1", from: seam(6), to: seam(9) },
  { name: "train", from: seam(9), to: seam(13) }, { name: "tail-1", from: seam(13), to: seam(16) }, { name: "side-1", from: seam(16), to: seam(19) },
].map((one) => ({ ...one, middle: (column(one.from).a + column(one.to).a) / 2, joints: [one.name, `${one.name}-b`, `${one.name}-c`] as const }));
const JOINTS = [1.42, 0.98, 0.6] as const;
const WAIST = 1.62;

/** What carries a point of the pall: the head above, the arms a little at the shoulders, below the waist the length it hangs in. */
const carried = (joints: readonly string[]) => (p: Vec3): Weight => {
  const y = p[1];
  if (y > 1.95) return y > 2.23 ? ["neck", "head", smooth(2.23, 2.45, y)] : ["chest", "neck", smooth(1.95, 2.23, y)];
  if (y > WAIST) return ["chest", p[0] > 0 ? "arm1" : "arm-1", 0.4 * smooth(WAIST, 1.78, y) * smooth(1.95, 1.84, y) * smooth(0.55, 0.95, Math.abs(p[0]) / formAt(y)[0])];
  return down(y, ["chest", ...joints], [[WAIST, 1.26], [1.2, 0.8], [0.76, 0.42]]);
};

/** Light on the pall: every face of a pleat is one stroke of its own, hard against the next, and worn in its own way. `end` is 0 at its first line, 1 at its second. */
const light = (c: Column, y: number, a: number, end: number): number => {
  const crown = 0.26 * smooth(2.3, 2.56, y) + 0.2 * Math.exp(-(((y - 2.03) / 0.08) ** 2)) * smooth(0.6, 0.95, Math.abs(Math.sin(a * deg)));
  const face = [[0.21, 0.15], [-0.06, -0.21], [-0.15, -0.03], [0, 0.1]][c.kind]![end]! * (0.6 + 0.65 * odd(c.pleat + 70));
  const streak = 0.07 * Math.sin(y * (3 + 4 * odd(c.pleat * 9 + c.kind * 3.7)) + c.pleat * 5.1 + c.kind * 2.2);
  const facing = 0.07 * smooth(0.6, 1, Math.cos(a * deg)) * smooth(0.9, 1.5, y);
  return 0.44 + crown + facing + smooth(c.from + 0.1, c.from - 0.25, y) * (face * (0.75 + 0.35 * c.deep) + streak) + 0.05 * Math.sin(y * 7 + c.pleat * 2.4) - 0.1 * smooth(1.1, 0.2, y);
};
/** The strip between two rows, a stroke for each face. `at` puts a line at a row. */
function strokes(mesh: PaintMesh, lines: readonly Column[], r: number, at: (c: Column, i: number, r: number) => Vec3): void {
  for (let i = 0; i + 1 < lines.length; i++) {
    const c = lines[i]!;
    const dot = (n: number, row: number): Dot => { const p = at(lines[i + n]!, i + n, row); return { at: p, color: shade(light(c, p[1], c.a, n)) }; };
    band(mesh, [dot(0, r), dot(1, r)], [dot(0, r + 1), dot(1, r + 1)]);
  }
}

function pall(list: Piece[]): void {
  const top = new PaintMesh();
  // The dome takes one line for each pleat, and all of them begin at the brow.
  const coarse = Array.from({ length: count / EACH + 1 }, (_, i) => column(i * EACH));
  const all = Array.from({ length: count + 1 }, (_, i) => column(i));
  const domed = (c: Column, y: number): Dot => ({ at: onForm(c.a, y), color: shade(light({ ...c, kind: 3 }, y, c.a, 0) + 0.05 * Math.sin(c.a * deg * 2 + 4)) });
  const crown = ROWS.slice(0, BROW).map((y) => coarse.map((c) => domed(c, y)));
  const pole: Dot = { at: [0, 2.602, 0.21], color: shade(0.74) };
  band(top, coarse.map(() => pole), crown[0]!);
  for (let r = 0; r + 1 < BROW; r++) band(top, crown[r]!, crown[r + 1]!);
  coarse.slice(1).forEach((_, i) => {
    const [p, q] = [crown[BROW - 1]![i]!, crown[BROW - 1]![i + 1]!];
    const under = all.slice(i * EACH, (i + 1) * EACH + 1).map((c): Dot => ({ at: cloth(c, ROWS[BROW]!), color: shade(light(c, ROWS[BROW]!, c.a, 0)) }));
    band(top, [p, p, p, q, q], under);
  });
  const waist = ROWS.findIndex((y) => y < WAIST);
  for (let r = BROW; r + 1 < waist; r++) strokes(top, all, r, (c, _, row) => cloth(c, ROWS[row]!));
  list.push({ mesh: top, weight: carried([]) });
  for (const { from, to, joints } of LENGTHS) {
    const mesh = new PaintMesh();
    const mine = Array.from({ length: to - from + 1 }, (_, i) => column(from + i));
    const edge = (c: Column, i: number): number => Math.max(0.05, hem(c.a) + 0.13 * (odd(i * 3.1 + from) - 0.4));
    const at = (c: Column, i: number, r: number): Vec3 => cloth(c, Math.max(ROWS[r] ?? 0, edge(c, i)));
    for (let r = waist - 1; r < ROWS.length; r++) strokes(mesh, mine, r, at);
    // Its edge goes on a little way beneath the next one, so that no gap opens as they swing apart.
    const [last, n] = [mine[mine.length - 1]!, mine.length - 1];
    const under = (r: number): Dot[] => [{ at: at(last, n, r), color: shade(0.1) }, { at: onForm(last.a + 4, Math.max(ROWS[r] ?? 0, edge(last, n)), -0.05), color: shade(0) }];
    for (let r = waist - 1; r < ROWS.length; r++) band(mesh, under(r), under(r + 1));
    // Its back is dark. It follows every fold, or the outline drawn behind the cloth would shine through at the edges.
    const back = mine.map((c, i) => ({ c, i })).filter(({ c, i }) => c.kind % 2 === 0 || i === 0 || i === n);
    const behind = Array.from({ length: ROWS.length - waist + 2 }, (_, k) => waist - 1 + k).map((r) => back.map(({ c, i }): Dot => {
      const [x, y, z] = at(c, i, r);
      const inward = (r < waist ? 0.05 : y > (ROWS[r] ?? 0) ? 0 : 0.014) / (Math.hypot(x, z + 0.2) || 1);
      return { at: [x * (1 - inward), y, z - (z + 0.2) * inward], color: shade(0.07 + 0.09 * smooth(1.5, 0.4, y)) };
    }));
    for (let r = 0; r + 1 < behind.length; r++) band(mesh, behind[r]!, behind[r + 1]!, true);
    for (const [a, half, low] of DRIPS) {
      const [first, end] = [mine[0]!.a, mine[mine.length - 1]!.a];
      const round = [a, a - 360].find((x) => x > first && x <= end);
      if (round === undefined) continue;
      const [l, r] = [round - half * 1.3, round + half * 1.3].map((x) => {
        // Sewn to the edge as it is cut, not to the line it was cut along.
        const past = mine.findIndex((c) => c.a >= x);
        const i = past < 0 ? n : Math.max(1, past);
        const [p, q] = [mine[i - 1]!, mine[i]!];
        return mix(cloth(p, edge(p, i - 1) + 0.02), cloth(q, edge(q, i) + 0.02), Math.min(1, Math.max(0, (x - p.a) / (q.a - p.a))));
      });
      drip(mesh, l!, r!, onForm(round + 1.5 * (odd(a) - 0.5), low, -0.02), 0.3 + 0.16 * odd(a + 1), a);
    }
    // Rags torn half off it stand away behind.
    for (const [a, high, low, out] of RAGS) {
      if (a <= mine[0]!.a || a > mine[mine.length - 1]!.a) continue;
      const half = 3.6 + 2 * odd(a);
      drip(mesh, onForm(a - half, high, 0.012), onForm(a + half, high + 0.03, 0.012), onForm(a + 3 * (odd(a + 2) - 0.5), low, out), 0.5, a);
    }
    list.push({ mesh, weight: carried(joints) });
  }
}

// ---------- Sleeves ----------

/** Rings down a sleeve: its middle, half its breadth and height, how far it has turned from hanging down to opening forward, and how far its underside sags. */
const SLEEVE = curve([
  [0.26, 2.03, -0.1, 0.1, 0.13, 0, 0], [0.325, 1.88, -0.1, 0.145, 0.2, 10, 0.02], [0.385, 1.72, -0.09, 0.15, 0.235, 20, 0.1], [0.482, 1.55, -0.05, 0.142, 0.26, 40, 0.28],
  [0.58, 1.38, 0.02, 0.158, 0.265, 54, 0.43], [0.67, 1.22, 0.125, 0.143, 0.262, 64, 0.27], [0.708, 1.13, 0.215, 0.11, 0.25, 71, 0.08],
], 2);
const ROUND = 20;
function sleeve(list: Piece[], s: 1 | -1): void {
  // Folds run lengthways, and because the underside sags they hang in bows from the shoulder to the hand; at the elbow the cloth is pushed together.
  const crease = (r: number, i: number): number => {
    const top = Math.max(0, Math.cos((i / ROUND) * TURN - 0.6));
    const bunched = Math.exp(-(((r - 6) / 1.6) ** 2)) * top;
    return smooth(2, 5, r) * (0.015 * (i % 2 ? 1 : -1) * (0.6 + 0.8 * odd((i % ROUND) + 17)) * (1 - 0.8 * bunched) + 0.02 * bunched * (r % 2 ? 1 : -1));
  };
  const hoop = (r: number, tight = 1, sides = ROUND): Vec3[] => Array.from({ length: sides + 1 }, (_, i) => {
    const [x, y, z, w, h, turned, sag] = SLEEVE[r]! as [number, number, number, number, number, number, number];
    const b = (i / sides) * TURN;
    const out = sides === ROUND ? crease(r, i) : 0;
    // Behind, it runs out flat on the pall.
    const flat = Math.cos(b) < 0 ? Math.abs(Math.sin(b)) ** (0.8 * smooth(11, 6, r)) : 1;
    const [u, v] = [Math.sin(b) * flat * (w + out) * tight, Math.cos(b) * (h + out) * tight];
    return [s * (x + u), y + v * Math.sin(turned * deg) - sag * Math.max(0, -Math.cos(b)), z + v * Math.cos(turned * deg) - 0.55 * smooth(5, 12, r) * u];
  });
  const order = (row: Dot[]): Dot[] => (s > 0 ? row : [...row].reverse());
  const mesh = new PaintMesh();
  for (let r = 0; r + 1 < SLEEVE.length; r++) for (let i = 0; i < ROUND; i++) {
    const stroke = (row: number, n: number): Dot => {
      const b = ((i + n) / ROUND) * TURN;
      const lit = 0.4 + 0.12 * smooth(6, 1, row) + 9 * crease(row, i + n) + (i % 2 ? 0.05 : -0.07) * smooth(2, 5, row) + 0.2 * Math.max(-0.4, Math.cos(b - 0.35)) * smooth(1, 6, row) + 0.06 * Math.sin(row * (0.5 + 0.5 * odd(i + 40)) + i * 2.7) - 0.3 * Math.max(0, -Math.cos(b)) * smooth(8, 11, row);
      return { at: hoop(row)[i + n]!, color: shade(lit) };
    };
    band(mesh, order([stroke(r, 0), stroke(r, 1)]), order([stroke(r + 1, 0), stroke(r + 1, 1)]));
  }
  // The mouth: nothing is in it.
  const end = SLEEVE.length - 1;
  const dark = (r: number, k: number): Dot[] => order(hoop(r, r === end ? 1 : 0.86).map((at) => ({ at, color: shade(k) })));
  band(mesh, dark(end - 2, 0), dark(end, 0.07), true);
  band(mesh, dark(end - 4, 0), dark(end - 2, 0), true);
  const middle: Dot = { at: [s * SLEEVE[end - 4]![0]!, SLEEVE[end - 4]![1]!, SLEEVE[end - 4]![2]!], color: shade(0) };
  band(mesh, dark(end - 4, 0).map(() => middle), dark(end - 4, 0), true);
  // Below the hand it hangs on, in rags.
  const rim = hoop(end);
  for (const i of [5, 7, 8, 10, 12, 14]) {
    const [p, q] = [rim[i]!, rim[i + 1]!];
    const low = [0.98, 0.84, 0.78, 0.82, 0.79, 0.6, 0.78, 0.8, 0.78, 0.93][i - 5]! - (s > 0 && i === 9 ? 0.05 : 0);
    const tip: Vec3 = [(p[0] + q[0]) / 2 + s * 0.02 * Math.sin((i / ROUND) * TURN), low, (p[2] + q[2]) / 2 - 0.02];
    s > 0 ? drip(mesh, p, q, tip, 0.42, i + 60) : drip(mesh, q, p, tip, 0.42, i + 71);
  }
  list.push({ mesh, weight: ([x, y, z]) => {
    // Along its own way from the shoulder to the hand, and then down the rags.
    const along = 2.05 - y + 0.25 * Math.max(0, Math.abs(x) - 0.3) + 0.3 * Math.max(0, z);
    return y < 1.2 ? [`cuff${s}`, `rag${s}`, smooth(1.2, 0.8, y)] : [`arm${s}`, `cuff${s}`, smooth(0.38, 0.72, along)];
  } });
}

const mid = (a: number, y: number): Vec3 => onForm(a, y);
export const bones: Bone[] = [
  { name: "base", at: [0, 0, 0] }, { name: "pall", parent: "base", at: [0, 0, 0] }, { name: "chest", parent: "pall", at: [0, 1.75, -0.03] },
  { name: "neck", parent: "chest", at: [0, 2.1, 0.08] }, { name: "head", parent: "neck", at: [0, 2.27, 0.16] },
  ...LENGTHS.flatMap(({ middle, joints }) => joints.map((name, i): Bone => ({ name, parent: i ? joints[i - 1]! : "chest", at: mid(middle, JOINTS[i]!) }))),
  ...SIDES.flatMap((s): Bone[] => [{ name: `arm${s}`, parent: "chest", at: [s * 0.28, 2.02, -0.09] }, { name: `cuff${s}`, parent: `arm${s}`, at: [s * 0.49, 1.54, -0.05] }, { name: `rag${s}`, parent: `cuff${s}`, at: [s * 0.7, 1.08, 0.15] }]),
  { name: "chain", parent: "base", at: HANGS }, { name: "bell", parent: "base", at: HANGS }, { name: "clapper", parent: "bell", at: TONGUE },
];

export function parts(): Part[] {
  const list: Piece[] = [];
  pall(list);
  for (const s of SIDES) sleeve(list, s);
  bell(list);
  return sewn(list, { crease: 64, melt: 0, hollow: 0.4, around: 0.3, wear: 0.16, grain: 0.12, ground: 0.12 });
}
