import { type Bone, lerp, smooth } from "../../arena/creatures/rig";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";

/** Where everything lies on the Stare-Wall: read off the painted front view, whose peephole is the middle and 980 the lowest point. */

export const PX = 0.002486;
export const X = (px: number): number => (px - 523) * PX;
export const Y = (px: number): number => (980 - px) * PX;
export const HIGH = 2.3;
export const MIDDLE = Y(482);

/** Joints of the sheet from below. Each has a bone; between two of them the paper bends from one to the next. */
export const JOINTS: readonly number[] = [0.2, 0.42, 0.64, 0.85, 1.05, MIDDLE, 1.43, 1.62, 1.81, 1.99, 2.15];
export const MID = 5;
export const LAST = JOINTS.length - 1;
/** The last joint below a height. */
export const jointOf = (y: number): number => Math.max(0, JOINTS.findIndex((_, k) => k === LAST || JOINTS[k + 1]! > y + 1e-6));
/** The flowers of its pattern. In the middle of each is a small eye that nobody has seen until it opens. */
export const BLOOMS = ([[522, 366], [422, 490], [622, 490], [322, 378], [715, 372], [522, 604], [322, 616], [702, 616], [422, 722], [625, 722], [522, 832], [322, 832], [422, 262], [625, 256], [522, 146], [716, 146], [716, 830]] as const).map(([x, y]) => [X(x), Y(y)] as const);
/** The axis of the roll at its lower edge. */
export const ROLL: Vec3 = [0, 0.2, 0.19];

export const EYES = ([[623, 143], [322, 265], [522, 262], [727, 257], [422, 378], [625, 372], [322, 497], [714, 490], [422, 612], [627, 612], [322, 720], [522, 722], [727, 725], [422, 818], [627, 822], [452, 166]] as const).map(([x, y]) => [X(x), Y(y)] as const);

type Table = readonly (readonly [number, number])[];
/** A value led straight through a table of [place, value]. */
export function along(table: Table, at: number): number {
  const i = table.findIndex(([x]) => x >= at);
  if (i <= 0) return table[i < 0 ? table.length - 1 : 0]![1];
  const [[a, p], [b, q]] = [table[i - 1]!, table[i]!];
  return lerp(p, q, (at - a) / (b - a));
}
/** The outline of the paper and of the pattern that is left on it: [height, side], and [side, height] for the upper edge. */
export const LEFT: Table = [[150, 232], [178, 238], [300, 240], [385, 243], [405, 256], [428, 246], [520, 250], [555, 260], [580, 258], [605, 245], [632, 247], [750, 247], [805, 236], [960, 236]];
export const RIGHT: Table = [[60, 800], [100, 803], [200, 805], [325, 802], [405, 800], [428, 812], [480, 806], [546, 804], [570, 799], [574, 772], [600, 774], [605, 801], [760, 805], [960, 798]];
export const DARK_LEFT: Table = [[150, 238], [300, 243], [385, 249], [405, 316], [428, 296], [455, 268], [480, 262], [508, 264], [530, 284], [555, 321], [580, 324], [605, 312], [632, 251], [805, 240], [960, 240]];
export const DARK_RIGHT: Table = [[60, 678], [110, 700], [165, 706], [178, 772], [210, 798], [300, 797], [325, 782], [350, 770], [385, 735], [405, 742], [452, 750], [480, 744], [508, 728], [530, 640], [546, 652], [580, 700], [605, 724], [652, 742], [668, 782], [690, 790], [805, 794], [838, 738], [850, 764], [866, 786], [905, 793], [960, 793]];
export const TOP: Table = [[232, 150], [300, 136], [370, 112], [455, 88], [540, 62], [570, 68], [600, 55], [670, 60], [690, 66], [750, 54], [776, 60], [800, 54]];
/** Whether the pattern still covers this place, given in pixels. */
export const inDark = (x: number, y: number, by = 0): boolean => x > along(DARK_LEFT, y) + by && x < along(DARK_RIGHT, y) - by && y > along(TOP, x) + by && y < 880;

const crease = (v: number): number => Math.abs(((v % 1) + 1.5) % 1 - 0.5) * 4 - 1;
/** Old folds of the paper, at most 7 mm. */
export const crumple = (x: number, y: number): number => 0.0032 * crease(x * 2.3 + y * 1.1 + 0.2) + 0.0025 * crease(x * 1.4 - y * 2.7) + 0.0014 * crease(x * 5.1 + y * 3.3);
/** It bows towards him at its sides, and both upper corners come away from the wall, the one on its right far more. */
export function relief(x: number, y: number): number {
  const up = Math.max(0, (y - 1.8) / 0.33);
  const left = Math.max(0, (0.06 - x) / 0.78);
  const right = Math.max(0, (x - 0.25) / 0.45);
  return 0.085 * (x / 0.7) ** 2 + 0.25 * smooth(0, 1, up * left ** 0.7) + 0.07 * smooth(0.1, 1, up * right) + crumple(x, y);
}
/** Which way the paper faces at a place, as modelled. */
export function facing(x: number, y: number): Vec3 {
  const e = 0.025;
  const [dx, dy] = [(relief(x + e, y) - relief(x - e, y)) / (2 * e), (relief(x, y + e) - relief(x, y - e)) / (2 * e)];
  const long = Math.hypot(dx, dy, 1);
  return [-dx / long, -dy / long, 1 / long];
}
/** How far out an eye has to sit, so that nothing of it is lost in a curve of the paper. */
export function seat(x: number, y: number): number {
  // One looks out from under the torn paper, so it lies lower than that.
  if (y === EYES[7]![1]) return relief(x - 0.03, y) - 0.004;
  return Math.max(...[-0.08, 0, 0.08].flatMap((dx) => [-0.04, 0.04].map((dy) => relief(x + dx, y + dy))));
}

export const bones: Bone[] = [
  { name: "wall", at: [0, MIDDLE, 0] }, ...JOINTS.map((y, i): Bone => ({ name: `w${i}`, parent: "wall", at: [0, y, 0] })),
  { name: "roll", parent: "wall", at: ROLL }, { name: "peep", parent: "wall", at: [0, MIDDLE, 0.03] },
  { name: "curl-1", parent: `w${LAST}`, at: [X(390), Y(105), 0.13] }, { name: "curl1", parent: `w${LAST}`, at: [X(735), Y(60), 0.05] },
];
EYES.forEach(([x, y], i) => bones.push({ name: `eye${i}`, parent: "wall", at: [x, y, seat(x, y)] }, { name: `iris${i}`, parent: `eye${i}`, at: [x, y, seat(x, y) + 0.016] }, { name: `lid${i}`, parent: `eye${i}`, at: [x, y, seat(x, y) + 0.02] }));
BLOOMS.forEach(([x, y], i) => bones.push({ name: `bud${i}`, parent: "wall", at: [x, y, relief(x, y)] }));
