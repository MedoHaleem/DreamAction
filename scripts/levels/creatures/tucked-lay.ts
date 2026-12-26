import { cross, norm, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import { curve } from "./sculpt";
import { FACE } from "./tucked-body";

/**
 * How the sheet under the bed is laid out: where it hangs from the rails with nobody in it, where it is torn, and the folds that the pull
 * lays into it. On the flat sheet `a` runs across, in metres from the middle, and `b` from the rail in front down, under the bed and up
 * to the rail behind.
 */
export const HALF = 0.9, LONG = 2.6;
const RAIL = 1.045;
/** Down the middle: how far along, front, up. */
const DOWN = curve([[0, 0.9, 1.03], [0.17, 0.925, 0.85], [0.34, 0.935, 0.655], [0.52, 0.92, 0.475], [0.7, 0.8, 0.345], [0.95, 0.56, 0.308], [1.35, 0.16, 0.33], [1.9, -0.36, 0.55], [2.6, -0.89, 1.06]], 10);
/** From the middle to a rail: how far along, aside, and how much of the depth in the middle is left there. */
const ACROSS = curve([[0, 0, 1], [0.2, 0.185, 0.925], [0.4, 0.352, 0.8], [0.55, 0.462, 0.675], [0.68, 0.517, 0.5], [0.8, 0.528, 0.25], [0.9, 0.515, 0]], 8);
const along = (line: readonly (readonly number[])[], at: number): readonly number[] => {
  let i = 0;
  while (i < line.length - 2 && line[i + 1]![0]! < at) i++;
  const [p, q] = [line[i]!, line[i + 1]!];
  const k = Math.min(1, Math.max(0, (at - p[0]!) / (q[0]! - p[0]!)));
  return p.map((v, n) => v + (q[n]! - v) * k);
};
/** Where the bare sheet hangs, with nobody in it. */
export function hangs(a: number, b: number): Vec3 {
  const [, front, up] = along(DOWN, b) as [number, number, number];
  const [, aside, deep] = along(ACROSS, Math.abs(a)) as [number, number, number];
  const rail = 0.9 - 1.79 * Math.max(0, (b / LONG - 0.1) / 0.9) ** 1.15;
  const k = smooth(0.25, HALF, Math.abs(a)) ** 1.5;
  // Its lowest point hangs a little to its right, where the head lies.
  return [Math.sign(a) * aside - 0.09 * deep * smooth(0.7, 0.35, up), RAIL - (RAIL - up) * deep, front + (rail - front) * k];
}
export const outOf = (a: number, b: number): Vec3 => {
  const [l, r, u, d] = [hangs(a - 0.02, b), hangs(a + 0.02, b), hangs(a, Math.max(0, b - 0.02)), hangs(a, Math.min(LONG, b + 0.02))];
  return norm(cross([d[0] - u[0], d[1] - u[1], d[2] - u[2]], [r[0] - l[0], r[1] - l[1], r[2] - l[2]]));
};
/** The place on the flat sheet that hangs at x, y in front. */
export function flatAt(x: number, y: number): [number, number] {
  let [a, b] = [x * 1.1, 1.0 - y];
  for (let i = 0; i < 12; i++) {
    const p = hangs(a, b);
    [a, b] = [a + (x - p[0]) * 0.9, Math.min(0.95, Math.max(0, b + (p[1] - y) * 0.8))];
  }
  return [a, b];
}

/** Where the bed-warmer has burnt itself a way out: a tear, seen from in front, about its middle. */
export const PAN: Vec3 = [0, 0.79, 0.955];
const TORN = [[0.035, 0.098], [0.082, 0.128], [0.094, 0.076], [0.176, 0.098], [0.112, 0.03], [0.142, -0.004], [0.088, -0.028], [0.096, -0.092], [0.034, -0.076], [0.004, -0.116], [-0.03, -0.078], [-0.098, -0.092], [-0.086, -0.036], [-0.162, -0.026], [-0.092, 0.02], [-0.104, 0.074], [-0.038, 0.076], [-0.012, 0.12]] as const;
/** The tear on the flat sheet, a point every centimetre or two. */
export const TEAR: readonly [number, number][] = TORN.flatMap(([x, y], i) => {
  const [u, v] = TORN[(i + 1) % TORN.length]!;
  return [0, 0.34, 0.68].map((k) => {
    const sag = 1 - 0.06 * Math.sin(k * Math.PI);
    return flatAt((x + (u - x) * k) * sag, PAN[1] + (y + (v - y) * k) * sag);
  });
});
export const inTear = (a: number, b: number): boolean => {
  let inside = false;
  TEAR.forEach(([x, y], i) => {
    const [u, v] = TEAR[(i + 1) % TEAR.length]!;
    if (y > b !== v > b && a < x + ((b - y) / (v - y)) * (u - x)) inside = !inside;
  });
  return inside;
};

/** Where the face lies on the flat sheet. */
export const A0 = flatAt(FACE.at[0], FACE.at[1]);
/** Folds as the pull lays them: from a place on the flat sheet to another, how wide, how high. */
type Fold = readonly [a0: number, b0: number, a1: number, b1: number, wide: number, high: number];
export const folds = (): Fold[] => {
  const all: Fold[] = [];
  const wild = (i: number): number => { const v = Math.sin(i * 91.7 + 3.1) * 4375.5; return v - Math.floor(v); };
  for (const s of [-1, 1]) {
    // A fan from each corner in front, to the hands, the tear, the head and under the bed.
    for (const [i, [a, b]] of ([[0.06 * s, 0.09], [0.2 * s, 0.17], [s > 0 ? 0.16 : -0.3, 0.42], [s > 0 ? 0.05 : -0.34, 0.6], [0.28 * s, 0.78], [0.42 * s, 0.86]] as const).entries())
      all.push([s * (0.87 - 0.05 * i), 0.01 + 0.014 * i, a, b, 0.028 + 0.012 * wild(i + s), 0.03 + 0.012 * wild(i * 3 + s)]);
    // All along the rails it hangs in long folds that run down and under to where he lies heaviest; no two are alike.
    for (let i = 0; i < 15; i++) {
      const b = 0.4 + i * 0.147 + 0.05 * (wild(i * 3 + s) - 0.5);
      const long = 0.3 + 0.34 * wild(i * 5 + s * 2);
      all.push([s * 0.895, b, s * (0.89 - long), b + (1.05 - b) * 0.42 * long + 0.06 * (wild(i + 7 * s) - 0.5), 0.024 + 0.014 * wild(i * 2 + s), (i % 3 === 1 ? 0.024 : 0.038) + 0.012 * wild(i * 7 + s)]);
    }
  }
  // And from the rail behind.
  for (let i = 0; i < 11; i++) {
    const a = -0.8 + i * 0.16 + 0.05 * (wild(i * 4) - 0.5);
    all.push([a, LONG - 0.005, a * 0.5, LONG - 0.85 - 0.45 * wild(i * 6), 0.03 + 0.012 * wild(i), (i % 3 === 1 ? 0.032 : 0.046) + 0.012 * wild(i * 5)]);
  }
  // Short ones that spring from the hands, the face and the tear.
  const star = (a: number, b: number, from: number, to: number, count: number, high: number, wide = 0.011): void => {
    for (let i = 0; i < count; i++) {
      const [w, far] = [((i + 0.6 * wild(i + a * 9)) / count) * Math.PI * 2, to * (0.7 + 0.6 * wild(i * 2 + b * 5))];
      all.push([a + Math.cos(w) * from, b + Math.sin(w) * from, a + Math.cos(w) * far, b + Math.sin(w) * far, wide * (0.8 + 0.6 * wild(i)), high]);
    }
  };
  star(A0[0], A0[1], 0.24, 0.42, 9, 0.011, 0.02);
  star(...flatAt(-0.38, 0.73), 0.13, 0.22, 6, 0.007, 0.013);
  star(...flatAt(0.35, 0.755), 0.13, 0.22, 6, 0.007, 0.013);
  star(...flatAt(0, PAN[1]), 0.13, 0.25, 8, 0.008, 0.013);
  return all;
};
