import { blend, cross, hex, norm, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import { type Field, grid } from "./sculpt";
import { face, FACE, handOf, HANDS, LUMPS, MOUTH, opening } from "./tucked-body";
import { A0, flatAt, folds, HALF, hangs, LONG, outOf, TEAR } from "./tucked-lay";

/**
 * The sheet under the bed, before a single triangle of it exists: how whoever lies in it pushes it out, what it clings to, and its
 * colours. `tucked-lay.ts` says how it is laid out.
 */
const lines = (near: readonly (readonly [number, number, number])[], fine: number, wide: number) => (at: number): number => {
  const far = Math.min(...near.map(([from, to, fade]) => smooth(0, fade, Math.max(from - at, at - to))));
  return fine + (wide - fine) * far;
};
const [L, R] = [flatAt(HANDS[-1].at[0], 0.7)[0], flatAt(HANDS[1].at[0], 0.7)[0]];
const AS = grid(-HALF, HALF, lines([[A0[0] - 0.13, A0[0] + 0.13, 0.05], [L - 0.12, L + 0.11, 0.04], [R - 0.11, R + 0.12, 0.04]], 0.0082, 0.02)).slice(0, -1).concat(HALF);
const BS = grid(0, LONG, lines([[0.08, 0.78, 0.12]], 0.0085, 0.022)).slice(0, -1).concat(LONG);
export const [COLS, ROWS] = [AS.length, BS.length];

export interface Cloth {
  places: Vec3[];
  normals: Vec3[];
  colours: Rgb[];
  /** 0 to 1: how much of him is right behind the cloth there, by face and hands. */
  flesh: Float64Array;
}
/** The same for any place on the flat sheet. */
export function between<V extends Vec3 | Rgb>(all: readonly V[], [a, b]: readonly [number, number]): V {
  const [i, j] = [Math.max(0, AS.findIndex((x) => x > a) - 1), Math.max(0, BS.findIndex((x) => x > b) - 1)];
  const [u, v] = [(a - AS[i]!) / (AS[i + 1]! - AS[i]!), (b - BS[j]!) / (BS[j + 1]! - BS[j]!)];
  return [0, 1, 2].map((k) => (all[nodeAt(i, j)]![k]! * (1 - u) + all[nodeAt(i + 1, j)]![k]! * u) * (1 - v) + (all[nodeAt(i, j + 1)]![k]! * (1 - u) + all[nodeAt(i + 1, j + 1)]![k]! * u) * v) as unknown as V;
}
export const nodeAt = (i: number, j: number): number => j * COLS + i;
export const flatOf = (n: number): [number, number] => [AS[n % COLS]!, BS[Math.floor(n / COLS)]!];

/** Wet linen: grey-white where it is stretched, a cool grey-brown wherever it turns away. The night adds blue enough of its own. */
const [LINEN, LIGHT, DEEP, DIRTY, WET] = ["#676759", "#9b9b88", "#22221b", "#3b3a2f", "#4d4e43"].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb];
const [SKIN, PALE, SHADE, SOCKET, SORE, BLACK] = ["#d3bca6", "#f3e2cc", "#7d6656", "#150e10", "#a2705f", "#0a070a"].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];
const [CHAR, BURNT] = ["#140d0b", "#5a3a22"].map(hex) as [Rgb, Rgb];
const bell = (at: number, middle: number, wide: number): number => Math.exp(-(((at - middle) / wide) ** 2));

let made: Cloth | undefined;
export const cloth = (): Cloth => (made ??= weave());
function weave(): Cloth {
  const count = COLS * ROWS;
  const all = Array.from({ length: count }, (_, n) => n);
  const [bare, out] = [all.map((n) => hangs(...flatOf(n))), all.map((n) => outOf(...flatOf(n)))];
  /** 2 where the face lies behind it, 1 and 3 where his right and his left hand do. */
  const [pushed, high, flesh, core] = [new Float64Array(count).fill(-1), new Float64Array(count), new Float64Array(count), new Float64Array(count)];
  const bodies: [typeof FACE, Field, number][] = [[FACE, face, 0.36], [HANDS[-1], handOf(1), 0.32], [HANDS[1], handOf(-1), 0.32]];
  for (const n of all) {
    const [p, o, [a, b]] = [bare[n]!, out[n]!, flatOf(n)];
    const over = (k: number): Vec3 => [p[0] + o[0] * k, p[1] + o[1] * k, p[2] + o[2] * k];
    if (b < 1) for (const [body, field, near] of bodies) {
      if (Math.hypot(p[0] - body.at[0], p[1] - body.at[1], p[2] - body.at[2]) > near) continue;
      // From outside inwards until it meets him.
      let k = 0.2;
      for (let i = 0; i < 40 && k > -0.04; i++) {
        const d = field(...body.into(over(k))) * body.size;
        if (d < 0.0006) break;
        k -= d * 0.85;
      }
      if (k > -0.034 && k > pushed[n]!) [pushed[n], core[n]] = [k, body === FACE ? 2 : body === HANDS[1] ? 3 : 1];
    }
    for (const [middle, r, far] of LUMPS) {
      const d = Math.hypot(p[0] - middle[0], p[1] - middle[1], p[2] - middle[2]) / r;
      if (d < 1.2) pushed[n] = Math.max(pushed[n]!, far * (1 - d * d));
    }
    if (Math.abs(a) > HALF - 0.05 || b < 0.03 || b > LONG - 0.05) pushed[n] = Math.min(0, pushed[n]!);
  }
  // Pulled tight it touches only what stands out most; being wet, it sinks a little in between.
  const relax = (cling: number): void => {
    for (let turn = 0; turn < 170; turn++) for (let j = 1; j < ROWS - 1; j++) for (let i = 1; i < COLS - 1; i++) {
      const n = nodeAt(i, j);
      const [l, r, u, d] = [AS[i]! - AS[i - 1]!, AS[i + 1]! - AS[i]!, BS[j]! - BS[j - 1]!, BS[j + 1]! - BS[j]!];
      const [wl, wr, wu, wd] = [2 / (l * (l + r)), 2 / (r * (l + r)), 2 / (u * (u + d)), 2 / (d * (u + d))];
      const flat = (high[n - 1]! * wl + high[n + 1]! * wr + high[n - COLS]! * wu + high[n + COLS]! * wd - cling) / (wl + wr + wu + wd);
      high[n] = Math.max(pushed[n]!, high[n]! + (flat - high[n]!) * 1.6, 0);
    }
  };
  relax(2.4);
  // Stretched cloth never stands up like a wall: from head and hands it runs down to the rest in slopes, and closes every gap there.
  for (let turn = 0; turn < 14; turn++) for (let m = 0; m < count; m++) {
    const n = turn % 2 ? count - 1 - m : m;
    const [i, j] = [n % COLS, Math.floor(n / COLS)];
    if (!i || !j || i === COLS - 1 || j === ROWS - 1) continue;
    for (const [q, far] of [[n - 1, AS[i]! - AS[i - 1]!], [n + 1, AS[i + 1]! - AS[i]!], [n - COLS, BS[j]! - BS[j - 1]!], [n + COLS, BS[j + 1]! - BS[j]!]] as const) high[n] = Math.max(high[n]!, high[q]! - 0.72 * far);
  }
  const tight = Float64Array.from(high);
  for (const n of all) if (core[n]) {
    const gap = high[n]! - Math.max(-0.035, pushed[n]!);
    const deep = core[n] === 2 ? 0.03 : 0;
    flesh[n] = smooth(0.02 + deep, 0.005 + deep, gap);
    // Where it lies on skin it follows every hollow, and into the mouth it is sucked.
    high[n]! -= gap * 0.86 * smooth(0.055 + deep, 0.02 + deep, gap);
  }
  const mouth = new Float64Array(count);
  for (const n of all) {
    const [p, o] = [bare[n]!, out[n]!];
    if (flatOf(n)[1] > 1 || Math.hypot(p[0] - FACE.at[0], p[1] - FACE.at[1]) > 0.26) continue;
    const q = FACE.into([p[0] + o[0] * tight[n]!, p[1] + o[1] * tight[n]!, p[2] + o[2] * tight[n]!]);
    mouth[n] = smooth(0.35, -0.5, opening(q[0], q[1], 7.6));
    if (mouth[n]) [high[n], flesh[n]] = [tight[n]! - 0.055 * mouth[n]!, 1];
  }
  const calm = [[FACE, 7.6, 12, -1.6], [HANDS[-1], 8.5, 12, 1.5], [HANDS[1], 8.5, 12, 1.5]] as const;
  const list = folds().map(([a0, b0, a1, b1, wide, up]) => ({ a0, b0, da: a1 - a0, db: b1 - b0, long: Math.hypot(a1 - a0, b1 - b0), wide, up }));
  for (const n of all) {
    const [a, b] = flatOf(n);
    let lift = 0;
    for (const { a0, b0, da, db, long, wide, up } of list) {
      const s = ((a - a0) * da + (b - b0) * db) / (long * long);
      if (s < 0 || s > 1) continue;
      // A fold is a sharp crest with a groove on its lower side, narrow where it begins; it bends a little under its weight.
      const off = ((a - a0) * db - (b - b0) * da) / long + 0.035 * long * Math.sin(Math.PI * s) * Math.sign(da || 1);
      const w = wide * (0.45 + 0.9 * s);
      if (Math.abs(off) > w * 5) continue;
      const env = smooth(0, 0.08, s) * (1 - s) ** 0.7;
      lift += up * env * (1 / (1 + (off / w) ** 2) - 0.75 * bell(off, w * 1.9, w * 0.9) - 0.3 * bell(off, -w * 2.1, w));
    }
    const rim = Math.min(1, (HALF - Math.abs(a)) / 0.05, b / 0.02 + 0.25, (LONG - b) / 0.06);
    // Folds die away before they reach him: on face and palms the cloth lies smooth.
    const free = b > 1 ? 1 : calm.reduce((most, [body, wide, long, down]) => { const [x, y] = body.into(bare[n]!); return Math.min(most, smooth(0.95, 1.55, Math.hypot(x / wide, (y - down) / long))); }, 1);
    high[n]! += lift * rim * (0.05 + 0.95 * free);
  }
  const places = all.map((n): Vec3 => [0, 1, 2].map((k) => bare[n]![k]! + out[n]![k]! * high[n]!) as unknown as Vec3);
  const normals = all.map((n): Vec3 => {
    const [i, j] = [n % COLS, Math.floor(n / COLS)];
    const [l, r, u, d] = [places[nodeAt(Math.max(0, i - 1), j)]!, places[nodeAt(Math.min(COLS - 1, i + 1), j)]!, places[nodeAt(i, Math.max(0, j - 1))]!, places[nodeAt(i, Math.min(ROWS - 1, j + 1))]!];
    return norm(cross([d[0] - u[0], d[1] - u[1], d[2] - u[2]], [r[0] - l[0], r[1] - l[1], r[2] - l[2]]));
  });
  // How far a point stands out of what is around it: crests are worn light, grooves are dark and wet.
  const around = (n: number, reach: number): number => {
    const [i, j] = [n % COLS, Math.floor(n / COLS)];
    let [sum, hits] = [0, 0];
    for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]] as const) {
      const [x, y] = [Math.round(i + (u * reach) / 0.011), Math.round(j + (v * reach) / 0.011)];
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
      sum += high[nodeAt(x, y)]!;
      hits++;
    }
    return hits ? high[n]! - sum / hits : 0;
  };
  const dyed = all.map((n): Rgb => {
    const [[, b], p, o] = [flatOf(n), places[n]!, normals[n]!];
    const [fine, wide] = [around(n, 0.03), around(n, 0.075)];
    const stain = 0.5 + 0.5 * Math.sin(p[0] * 9 + 4 * Math.sin(p[1] * 7 + p[2] * 3)) * Math.sin(p[2] * 6 + p[1] * 11 + 1);
    let c = blend(LINEN, WET, 0.5 * smooth(0.45, 0.85, stain));
    c = blend(c, DIRTY, 0.5 * smooth(0.6, 0.3, p[1]));
    c = blend(c, LIGHT, 0.45 * smooth(0.001, 0.01, fine) + 0.45 * smooth(0.002, 0.018, wide));
    c = blend(c, DEEP, 0.4 * smooth(-0.001, -0.01, fine) + 0.45 * smooth(-0.002, -0.016, wide));
    // What looks down lies in the shade of the bed.
    c = blend(c, DEEP, 0.55 * smooth(0.95, 1.03, p[1]) + (0.62 - 0.34 * smooth(1, 1.5, b)) * smooth(-0.1, -0.9, o[1]));
    // The hollows of his face lie deeper than the cloth can follow, and belong to it all the same.
    const [fx, fy, fz] = FACE.into(p);
    const oval = b < 1 && fz > 0 ? smooth(1.08, 0.95, Math.hypot(fx / 7.6, (fy + 1.6) / 12)) : 0;
    if (flesh[n]! > 0 || oval > 0) {
      const isFace = oval > 0 || core[n] === 2;
      flesh[n] = Math.max(flesh[n]!, oval);
      const [x, y, z] = (isFace ? FACE : HANDS[core[n] === 1 ? -1 : 1]).into(p);
      // An oval of his face and no more; down the arms it is only cloth again.
      const thin = isFace ? oval : flesh[n]! * smooth(-17, -8, y);
      let s = blend(SKIN, PALE, 0.8 * smooth(0.15, 0.85, o[2]));
      if (isFace) {
        s = blend(s, SHADE, 0.55 * smooth(4.3, 7.6, Math.abs(x)) + 0.5 * bell(Math.abs(x), 4.9, 1.5) * bell(y, -7.6, 3));
        s = blend(s, SOCKET, 0.96 * smooth(1.45, 0.95, Math.hypot((Math.abs(x) - 3.25) / 2.75, (y + 0.05) / 2.2)));
        s = blend(s, SHADE, 0.6 * bell(Math.abs(x), 1.6, 0.7) * smooth(1, -1.5, y) * smooth(-4.6, -3, y));
        s = blend(s, SORE, 0.5 * bell(Math.hypot(x / 3.1, (y - MOUTH[1]) / 3.9), 1.05, 0.2));
      } else {
        s = blend(s, SHADE, 0.75 * smooth(0.55, 0.05, o[2]));
        // Knuckles are pressed white, fingertips sore.
        s = blend(s, SORE, 0.35 * smooth(8, 11, y) * smooth(0, 1.5, z));
      }
      // Where the cloth leaves him it lies in a soft crease.
      c = blend(blend(c, s, thin), DEEP, 0.45 * 4 * thin * (1 - thin));
    }
    return blend(c, BLACK, smooth(0.2, 0.7, mouth[n]!));
  });
  // Wet cloth has no hard edges in its colour, and the net that is laid over it later could not follow them.
  const soft = (from: readonly Rgb[]): Rgb[] => all.map((n) => {
    const [i, j] = [n % COLS, Math.floor(n / COLS)];
    if (!i || !j || i === COLS - 1 || j === ROWS - 1) return from[n]!;
    return [0, 1, 2].map((k) => (from[n]![k]! * 2 + from[n - 1]![k]! + from[n + 1]![k]! + from[n - COLS]![k]! + from[n + COLS]![k]!) / 6) as unknown as Rgb;
  });
  const colours = soft(soft(dyed)).map((c, n): Rgb => {
    const [a, b] = flatOf(n);
    if (b > 0.6 || Math.abs(a) > 0.42) return c;
    const burn = Math.min(...TEAR.map(([x, y]) => Math.hypot(a - x, b - y)));
    return burn < 0.1 ? blend(blend(c, BURNT, 0.85 * smooth(0.09, 0.02, burn) * (1 - 0.7 * flesh[n]!)), CHAR, smooth(0.03, 0.006, burn)) : c;
  });
  return { places, normals, colours, flesh };
}
