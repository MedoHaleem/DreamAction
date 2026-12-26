import { cross, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Part, smooth } from "../../arena/creatures/rig";
import { dark, darker, dun, lined, rag, swells, torn } from "./earhorn-rags";
import { cap, luck, net, type Tone, unit } from "./earhorn-rig";
import { flow } from "./motion";
import { piece } from "./opera-chamber";
import { mix, TURN } from "./terror-kit";

/** What the Eavesdropper has drawn over its hump, in three layers that stand off each other: a cowl in rolls about the horn, a cape that ends in a torn point between its shoulder blades, and a longer one under it. */

/** A soft line through points, asked at `k` 0 to 1. */
const through = (line: readonly Vec3[], k: number): Vec3 => {
  const at = Math.min(line.length - 1.0001, Math.max(0, k * (line.length - 1))), j = Math.floor(at), t = at - j;
  const [a, b, c, d] = [line[Math.max(0, j - 1)]!, line[j]!, line[j + 1]!, line[Math.min(line.length - 1, j + 2)]!];
  return [0, 1, 2].map((i) => b[i]! + 0.5 * t * (c[i]! - a[i]! + t * (2 * a[i]! - 5 * b[i]! + 4 * c[i]! - d[i]! + t * (3 * (b[i]! - c[i]!) - a[i]! + d[i]!)))) as unknown as Vec3;
};

/** From the lip of the hood outwards to the hem, one line every 22.5 degrees from its top round its left side to its chin. */
const DRAPE: readonly (readonly Vec3[])[] = [
  [[0, 1.825, 0.468], [0, 1.915, 0.3], [0, 2.0, 0.11], [0, 1.885, -0.185], [0, 1.62, -0.375], [0, 1.34, -0.5]],
  [[0.06, 1.808, 0.462], [0.105, 1.895, 0.3], [0.14, 1.95, 0.09], [0.19, 1.84, -0.18], [0.225, 1.58, -0.36], [0.24, 1.33, -0.46]],
  [[0.11, 1.763, 0.445], [0.18, 1.845, 0.29], [0.255, 1.845, 0.07], [0.335, 1.735, -0.13], [0.39, 1.54, -0.25], [0.415, 1.37, -0.31]],
  [[0.144, 1.694, 0.422], [0.23, 1.755, 0.3], [0.33, 1.77, 0.07], [0.4, 1.665, -0.05], [0.45, 1.53, -0.12], [0.48, 1.4, -0.15]],
  [[0.155, 1.615, 0.395], [0.24, 1.65, 0.3], [0.345, 1.67, 0.11], [0.412, 1.6, 0.03], [0.458, 1.51, 0], [0.487, 1.41, 0]],
  [[0.15, 1.46, 0.33], [0.22, 1.47, 0.31], [0.305, 1.48, 0.2], [0.37, 1.43, 0.14], [0.415, 1.36, 0.11], [0.445, 1.29, 0.1]],
  [[0.125, 1.32, 0.295], [0.175, 1.315, 0.31], [0.23, 1.3, 0.28], [0.285, 1.28, 0.25], [0.325, 1.22, 0.22], [0.345, 1.16, 0.2]],
  [[0.07, 1.225, 0.285], [0.095, 1.215, 0.325], [0.12, 1.2, 0.32], [0.15, 1.185, 0.31], [0.17, 1.14, 0.29], [0.18, 1.09, 0.28]],
  [[0, 1.19, 0.28], [0, 1.18, 0.33], [0, 1.165, 0.335], [0, 1.155, 0.33], [0, 1.11, 0.31], [0, 1.06, 0.3]],
];
const drape = (a: number, v: number): Vec3 => {
  const turn = ((a % 1) + 1) % 1, left = turn <= 0.5, at = (left ? turn : 1 - turn) * 16, j = Math.min(7, Math.floor(at));
  const lines = [Math.max(0, j - 1), j, j + 1, Math.min(8, j + 2)].map((n) => through(DRAPE[n]!, v));
  const [x, y, z] = through([lines[0]!, lines[1]!, lines[2]!, lines[3]!], (1 + at - j) / 3);
  return [left ? x : -x, y, z];
};
type Bend = NonNullable<Part["bend"]>;
/** What pushes the cloth up from below: two shoulder blades, and between them the knuckles of a bent spine in a furrow. */
const bones = ([x, y, z]: Vec3): number => smooth(0.05, -0.12, z) * (
  0.052 * Math.exp(-(((Math.abs(x) - 0.18 - 0.12 * (1.66 - y)) / 0.075) ** 2) - ((y - 1.66) / 0.13) ** 2)
  + 0.016 * Math.exp(-((x / 0.05) ** 2)) * smooth(1.95, 1.85, y) * (0.7 + 0.5 * Math.sin(y * 55)) - 0.014 * Math.exp(-(((Math.abs(x) - 0.09) / 0.04) ** 2)));
/** A point of the shawl's shape, `out` metres above it. `a` goes once round, 0 at the back. */
function over(a: number, v: number, out: number): Vec3 {
  const p = drape(a, v), [b, c, d] = [drape(a + 0.01, v), drape(a, Math.min(1, v + 0.02)), drape(a, Math.min(0.98, v))];
  let n = unit(cross([b[0] - p[0], b[1] - p[1], b[2] - p[2]], [c[0] - d[0] + 1e-6, c[1] - d[1], c[2] - d[2]]));
  if (n[0] * p[0] + n[1] * (p[1] - 1.45) + n[2] * (p[2] + 0.02) < 0) n = [-n[0], -n[1], -n[2]];
  const far = out + bones(p);
  return [p[0] + n[0] * far, p[1] + n[1] * far, p[2] + n[2] * far];
}
/** Light on the line of a ridge, dark in a valley, less of both where the fold runs out. */
const line = (roll: number, deep: number): number => (roll > 0 ? 0.55 : 1) * roll * deep;

/** How low the hem of the upper cape hangs, by how far a point is from the spine; the lower layers lie in its shadow. */
const UPPER: readonly (readonly [number, number])[] = [[0, 1.3], [0.1, 1.37], [0.21, 1.43], [0.29, 1.49], [0.36, 1.44], [0.5, 1.39]];
const LOWER: readonly (readonly [number, number])[] = [[0, 1.05], [0.1, 1.13], [0.2, 1.2], [0.31, 1.28], [0.4, 1.38]];
/** The shadow that a layer throws on what hangs under it: 1 just below its hem. */
export const shaded = (hem: "upper" | "lower", [x, y]: Vec3): number => smooth(-0.24, -0.09, y - flow(hem === "upper" ? UPPER : LOWER, Math.abs(x)));

export function shawl(list: Part[]): void {
  const near = (p: Vec3): number => Math.hypot(p[0], p[1] - 1.55, (p[2] - 0.42) * 0.8);
  const bend: Bend = (p) => {
    const hood = smooth(0.4, 0.17, near(p));
    if (hood > 0) return { bone: "hood", share: hood };
    if (p[2] < -0.24) return { bone: "tail", share: 0.7 * smooth(1.66, 1.36, p[1]) * smooth(-0.24, -0.36, p[2]) };
    return { bone: `arm${p[0] > 0 ? 1 : -1}`, share: 0.42 * smooth(0.36, 0.48, Math.abs(p[0])) * smooth(1.66, 1.45, p[1]) };
  };
  cowl(list, bend);
  cape(list, bend);
  longer(list);
}

/** Rolls about the horn. At the back they end in an edge below the nape, in front they hang down as a torn bib. */
function cowl(list: Part[], bend: Bend): void {
  const [mesh, back] = lined(list, "chest", bend), n = 26;
  // Under every ridge its valley lies close; from there the cloth climbs slowly to the next one.
  const rolls = [-0.2, 1, -1, 0.95, -1, 0.9, -0.9, 0.8, 0.3];
  const at = [[0, 0], [0.055, 0.06], [0.09, 0.11], [0.185, 0.25], [0.225, 0.31], [0.345, 0.5], [0.39, 0.58], [0.5, 0.8], [0.59, 0.98]] as const;
  const deep = (r: number, a: number): number => (r < 3 ? 1 : 0.4 + 0.6 * swells(r >> 1, a * 2.4, 51));
  const rows = at.map(([behind, before], r) => Array.from({ length: n }, (_, i): Vec3 => {
    const a = i / n, round = Math.abs(a > 0.5 ? a - 1 : a), front = smooth(0.17, 0.42, round);
    // Every roll wanders a little and is thicker on one side; where the cowl ends it stands off the cape.
    const v = lerp(behind, before, front) + (r > 0 && r < 8 ? 0.016 * Math.sin(a * TURN * 2 + (r >> 1) * 2.1) : 0);
    const p = over(a, v, 0.022 * rolls[r]! * deep(r, a) + 0.022 * smooth(4, 8, r));
    return r === 8 ? [p[0], p[1] - (0.05 * luck(i, 3) + 0.03 * (i % 2)) - 0.035 * Math.exp(-((round / 0.06) ** 2)), p[2]] : p;
  }));
  const tone: Tone = (p, r, i) => rag(dun, p, line(rolls[r]!, deep(r, i / n)) + 0.1 * smooth(5, 8, r), 1);
  net(mesh, rows, tone, { flip: true, back, from: 7, skin: Skin.awning });
  torn(mesh, rows[8]!, back, { colors: dun, seed: 3, long: 0.085, flip: true, thick: true });
  // The hollow of the hood, and in it nothing but the pipe.
  const pit = [0, 0.4, 0.8].map((k) => rows[0]!.filter((_, i) => i % 2 === 0).map((p): Vec3 => mix(p, [p[0] * 0.75, 1.54 + (p[1] - 1.54) * 0.8, 0.16], k)));
  const hood = piece(list, "hood");
  net(hood, pit, (_, r): Rgb => (r ? darker : dark));
  cap(hood, pit[2]!, [0, 1.54, 0.12], () => darker);
}

/** The upper cape: its folds hang from shoulder to shoulder like chains, gathered on the shoulders and wide between the blades. */
function cape(list: Part[], bend: Bend): void {
  const [mesh, back] = lined(list, "chest", bend), n = 23;
  const rolls = [0, -0.7, 0.9, -1, 0.9, -0.95, 0.8, -0.8, 0.35];
  const lies = [0, 0.1, 0.25, 0.3, 0.56, 0.615, 0.76, 0.81, 1];
  const deep = (r: number, u: number): number => 0.35 + 0.65 * swells(r >> 1, u * 1.7, 61);
  const rows = rolls.map((roll, r) => Array.from({ length: n }, (_, i): Vec3 => {
    const u = 1 - (2 * i) / (n - 1), a = -0.34 * Math.sign(u) * Math.abs(u) ** 1.2, round = Math.abs(a), k = lies[r]!;
    // At the shoulders the lines run together high up, and from there they sag to the spine.
    const middle = smooth(0.2, 0.02, round), v = lerp(0.5, lerp(0.97, 0.99, middle), k ** (0.85 + 1.15 * (1 - middle)));
    const p = over(a, v, 0.004 + 0.018 * k * smooth(0.1, 0.2, round) - 0.035 * (1 - k) * smooth(0.14, 0.24, round) + 0.021 * roll * lerp(0.3, 1, middle) * deep(r, u));
    const hem = flow(UPPER, Math.abs(p[0])), low = smooth(0.12, -0.04, p[2]) * k ** 1.5;
    const jag = r === 8 ? 0.03 * (i % 2) + 0.075 * luck(i, 21) - 0.045 : 0;
    return [p[0], lerp(p[1], r === 8 ? hem : Math.min(p[1], hem + (1 - k) * 0.52), low) - jag, p[2]];
  }));
  // Where the hem is drawn up high it still hangs below the last fold, or it would turn over.
  rows[8] = rows[8]!.map(([x, y, z], i): Vec3 => [x, Math.min(y, rows[7]![i]![1] - 0.035), z]);
  const holes = new Set(["6,5"]);
  const tone: Tone = (p, r, i) => {
    const u = 1 - (2 * i) / (n - 1);
    return rag(dun, p, line(rolls[r]!, deep(r, u)) + (r === 0 ? -0.95 : r === 1 ? -0.3 : 0.08), 1);
  };
  net(mesh, rows, tone, { open: true, flip: true, back, from: 5, skin: Skin.awning, torn: (r, i) => (holes.has(`${r},${i}`) ? 1 + (i % 2) : 0) });
  torn(mesh, rows[8]!, back, { colors: dun, seed: 1, long: 0.12, open: true, flip: true, thick: true });
}

/** The longer one below it: the same folds again, steeper, down to a point in the small of its back. */
function longer(list: Part[]): void {
  const [mesh, back] = lined(list, "tail", ([, y]) => ({ bone: "chest", share: 0.8 * smooth(1.3, 1.5, y) })), n = 15;
  const rolls = [0, -0.5, 0.8, -1, 0.9, -0.9, 0.35], lies = [0, 0.3, 0.46, 0.51, 0.72, 0.78, 1];
  const deep = (r: number, u: number): number => 0.35 + 0.65 * swells(r >> 1, u * 1.2, 71);
  const rows = rolls.map((roll, r) => Array.from({ length: n }, (_, i): Vec3 => {
    const u = 1 - (2 * i) / (n - 1), k = lies[r]!, x = u * lerp(0.36, 0.42, k), bow = Math.sqrt(1 - 0.94 * u * u), middle = 1 - Math.abs(u) ** 1.5;
    const top = 1.58 + 0.07 * middle, y = lerp(top, flow(LOWER, Math.abs(x)), k ** 0.9);
    const out = 0.019 * roll * (0.4 + 0.6 * middle) * deep(r, u), jag = r === 6 ? 0.04 * (i % 2) + 0.05 * luck(i, 8) - 0.035 : 0;
    return [x * (1 + out), y - jag, lerp(-0.17, y > 1.45 ? lerp(-0.43, -0.3, smooth(1.45, 1.62, y)) : lerp(-0.43, -0.505, smooth(1.45, 1.2, y)), bow) - out * bow];
  }));
  const tone: Tone = (p, r, i) => rag(dun, p, line(rolls[r]!, deep(r, 1 - (2 * i) / (n - 1))) - 0.16 - 0.75 * shaded("upper", p), 4);
  net(mesh, rows, tone, { open: true, back, from: 5, skin: Skin.awning, torn: (r, i) => (r === 4 && i === 2 ? 1 : 0) });
  torn(mesh, rows[6]!, back, { colors: dun, seed: 2, long: 0.14, open: true, thick: true, threads: 0.2 });
}
