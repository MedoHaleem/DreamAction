import type { V3 } from "../../../src/arena/banisher";
import { random } from "../../../src/ui/campaign/town/mesh";
import { createClouds } from "./sight-cloud";
import { type EyePose, mix, smooth, TURN } from "./sight-pose";

/**
 * Lucid Sight as brush strokes. The eye is painted in metres on its own plane: x to the right as he sees it, y up, z towards him.
 * Every stroke is worked out anew for each picture, from the pose alone.
 */

const { abs, atan2, cos, hypot, max, min, PI, sin } = Math;
export type Rgb = readonly [number, number, number];
export type P2 = readonly [number, number];

/** What the last number of its width says: a stroke that the lids hide, one that runs out to a point, or one with a point at both ends. */
export const INSIDE = 1;
export const POINTED = 2;
export const SPINE = 3;
/** Numbers of one stroke: middle, seed; half its length, bend; half its width, INSIDE, POINTED, SPINE or 0; colour, how dry the brush is. */
export const SIZE = 16;
export class Strokes {
  readonly data: Float32Array;
  count = 0;
  constructor(readonly most: number) {
    this.data = new Float32Array(most * SIZE);
  }
  /** `bend` is how far its ends lie off the line, in half widths, on the side `wide` points to. */
  add(at: V3, long: V3, wide: V3, bend: number, color: Rgb, light: number, seed: number, kind = 0, dry = 0.4): void {
    if (this.count >= this.most) return;
    const { data } = this;
    let i = this.count++ * SIZE;
    data[i++] = at[0]; data[i++] = at[1]; data[i++] = at[2]; data[i++] = seed;
    data[i++] = long[0]; data[i++] = long[1]; data[i++] = long[2]; data[i++] = bend;
    data[i++] = wide[0]; data[i++] = wide[1]; data[i++] = wide[2]; data[i++] = kind;
    data[i++] = color[0] * light; data[i++] = color[1] * light; data[i++] = color[2] * light; data[i] = dry;
  }
  /** A stroke on the plane of the eye through three points. */
  through([ax, ay]: P2, [mx, my]: P2, [bx, by]: P2, half: number, z: number, color: Rgb, light: number, seed: number, kind = 0, dry = 0.4): void {
    if (half <= 0.0005) return;
    const [dx, dy] = [(bx - ax) / 2, (by - ay) / 2];
    const long = hypot(dx, dy) || 1e-6;
    const [wx, wy] = [-dy / long, dx / long];
    const sag = ((ax + bx) / 2 - mx) * wx + ((ay + by) / 2 - my) * wy;
    this.add([mx, my, z], [dx, dy, 0], [wx * half, wy * half, 0], sag / half, color, light, seed, kind, dry);
  }
}

/** The opening: half its width, and how high the lids stand above and below the line between the corners. The shader has the same. */
export const LID = { half: 3.95, up: 1.95, low: 1.5, shut: 0.72, slant: 0.24 } as const;
const bow = (u: number): number => max(0, 1 - u * u);
const line = (u: number): number => LID.slant * u;
export const upper = (u: number, lids: number): number => line(u) + bow(u) * mix(-LID.shut, LID.up, lids);
export const lower = (u: number, lids: number): number => line(u) + bow(u) * mix(-LID.shut, -LID.low, lids);
/** Where the painted lids end, away from the opening. */
const brow = (u: number): number => line(u) + 2.85 * bow(u * 0.97) ** 0.78;
const cheek = (u: number): number => line(u) - 2.3 * bow(u * 0.97) ** 0.8;

export const IRIS = 1.68;

export const GOLD: Rgb = [1.5, 0.98, 0.26];
export const PALE: Rgb = [1.8, 1.36, 0.58];
export const AMBER: Rgb = [1.15, 0.56, 0.08];
const LASH: Rgb = [0.06, 0.022, 0.06];
/** The lids from their edge outwards, one color for a row: lash line, wet rim, light, fold, light again, dusk. */
const UPPER: readonly Rgb[] = [LASH, [1.75, 1.3, 0.5], [1.5, 0.92, 0.2], [0.5, 0.19, 0.06], [1.3, 0.74, 0.13], [0.95, 0.43, 0.07], [0.5, 0.17, 0.14], [0.3, 0.12, 0.34], [0.13, 0.06, 0.24]];
const LOWER: readonly Rgb[] = [LASH, [1.6, 1.12, 0.38], [1.12, 0.58, 0.1], [0.72, 0.29, 0.07], [0.34, 0.12, 0.2], [0.12, 0.05, 0.22]];

export const mixed = (a: Rgb, b: Rgb, k: number): Rgb => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

/** Star lines beside the eye, in metres off its middle: two in the night between lids and clouds, three out in the sky. */
export const STARS: readonly (readonly P2[])[] = [
  [[1.5, 3.35], [2.5, 2.75], [3.4, 3.05], [4.3, 2.2], [5.3, 2.35], [5.7, 1.35]],
  [[-6.0, 0.95], [-5.4, -0.55], [-5.7, -1.2], [-4.5, -1.55], [-3.9, -2.35], [-2.5, -2.55]],
  [[8.6, 3.6], [9.9, 4.5], [11.2, 3.9], [12.6, 4.6], [12.9, 3.1], [11.2, 3.9]],
  [[9.3, -1.2], [10.6, -0.5], [11.4, -1.7], [10.2, -2.5], [9.3, -1.2]],
  [[-8.9, 2.6], [-9.8, 3.8], [-11.3, 3.5], [-12.2, 4.6], [-11.9, 2.2], [-11.3, 3.5]],
];

/** Rolls everything from stroke `from` on around the eye and in behind its lids, like water down a drain; what is far out comes last. */
export function swirl({ data, count }: Strokes, from: number, drain: number, turns = 1): void {
  if (drain <= 0) return;
  // Rings around the eye are half as wide again as they are high.
  const flat = 1.5;
  for (let i = from * SIZE; i < count * SIZE; i += SIZE) {
    const r = hypot(data[i]! / flat, data[i + 1]!);
    const k = max(0, min(1, drain * 1.22 - r * 0.022)) ** 1.8;
    const [turn, small] = [(turns * 12 * k) / (r + 3), 1 - 0.82 * k];
    const [c, s] = [cos(turn) * small, sin(turn) * small];
    data[i + 2] = data[i + 2]! - 2 * k;
    for (const j of [i, i + 4, i + 8]) {
      const [x, y] = [data[j]!, data[j + 1]!];
      data[j] = x * c - y * s * flat;
      data[j + 1] = (x * s) / flat + y * c;
    }
  }
}

export type Painter = (out: Strokes, pose: EyePose) => void;

/** What the shader of the eyeball cannot do alone: stars that circle in the galaxy, and the wet light on the eye. */
function sparks(next: () => number): Painter {
  const stars = Array.from({ length: 36 }, () => ({ r: 0.2 + 0.8 * next() ** 0.75, a: next() * TURN, big: 0.028 + 0.06 * next() ** 3, seed: next() }));
  return (out, { spin, gaze: [gx, gy], pupil }) => {
    const wide = IRIS * min(1, pupil + 0.22);
    for (const { r, a, big, seed } of stars) {
      // Like planets: the nearer to the heart, the quicker.
      const turn = a + spin * 0.55 * r ** -0.6;
      const [x, y] = [gx + cos(turn) * r * wide, gy + sin(turn) * r * wide];
      const now = big * (0.75 + 0.35 * sin(spin * 5 + seed * 60));
      out.add([x, y, -0.3], [-sin(turn) * now * 1.5, cos(turn) * now * 1.5, 0], [cos(turn) * now, sin(turn) * now, 0], 0, seed > 0.4 ? PALE : GOLD, 1.15, seed, INSIDE, 0);
    }
    const glint = (x: number, y: number, long: number, half: number, seed: number): void =>
      out.through([x - long, y - long * 0.35], [x, y + long * 0.12], [x + long, y + long * 0.2], half, -0.24, [2.4, 2.25, 1.75], 1.1, seed, INSIDE, 0.2);
    glint(-0.72 + gx * 0.45, 0.95 + gy * 0.45, 0.3, 0.13, 0.31);
    glint(0.86 + gx * 0.45, -0.72 + gy * 0.45, 0.14, 0.06, 0.62);
  };
}

/** Both lids: rows of thick strokes laid over one another like shingles. As they close, the rows spread and the lid comes down like skin. */
function lids(next: () => number): Painter {
  const row = (edge: typeof upper, low: boolean, colors: readonly Rgb[]) => colors.flatMap((color, n) => {
    const count = n === 0 ? 14 : 19 - Math.floor(n / 2);
    return Array.from({ length: count }, (_, i) => ({
      edge, low, n, color: n === 0 && i % 4 === 1 ? ([0.3, 0.09, 0.07] as Rgb) : color, last: colors.length - 1, v: n === 0 ? 0 : (n - 0.4 + (n > 1 ? (next() - 0.5) * 0.7 : 0)) / (colors.length - 0.7), u: -1 + ((i + 0.5 + (next() - 0.5) * 0.8) / count) * 2,
      seed: next(), light: 0.62 + next() * 0.7, reach: n === 0 ? 0.15 + 0.12 * ((i * 0.618) % 1) : 0.1 + next() * 0.12, thick: 0.7 + next() * 0.6, stray: (next() - 0.5) * 0.34, z: next(),
    }));
  });
  // The lash line is broken, and so is the dusk around the lids: one even outline would look printed.
  const all = [...row(lower, true, LOWER), ...row(upper, false, UPPER)].filter(({ n, last, seed }) => (n > 0 || seed > 0.2) && (n < last - 1 || seed > 0.34));
  // Thin bristles over them, which follow the bend of the lid: light on its swell, rust and dusk between.
  const bristles = Array.from({ length: 150 }, (_, i) => ({ low: i % 3 === 0, v: 0.16 + 0.78 * next(), u: -0.98 + 1.96 * next(), reach: 0.05 + 0.13 * next(), seed: next(), half: 0.018 + 0.03 * next(), tone: next() }));
  // Creases of the upper lid. The nearer it is to shut, the deeper the outer ones are drawn.
  const creases = [0.3, 0.44, 0.6].flatMap((v, n) => Array.from({ length: 9 }, (_, i) => ({ v: v + (next() - 0.5) * 0.03, n, u: -0.86 + ((i + 0.5) / 9) * 1.72, seed: next(), reach: 0.12 + 0.08 * next() })));
  return (out, { lids: open }) => {
    const on = (edge: typeof upper, low: boolean, v: number) => (to: number, off = 0): P2 => {
      const k = max(-1, min(1, to));
      return [k * (LID.half + v * 0.9) + (to - k) * 2.6, mix(edge(k, open), low ? cheek(k) : brow(k), v) + off + (to - k) * (low ? -0.7 : 0.5) * v];
    };
    for (const { edge, low, n, last, color, v, u, seed, light, reach, thick, stray, z } of all) {
      const at = on(edge, low, v);
      const mid = at(u);
      const gap = abs(mid[1] - edge(max(-1, min(1, u)), open)) / max(0.6, n - 0.4);
      const half = n === 0 ? (low ? 0.8 : 1) * (0.035 + 0.1 * ((seed * 7.3) % 1)) : (0.05 + gap * 0.62) * thick;
      const tilt = n > 1 ? stray * gap : 0;
      out.through(at(u - reach, -tilt), mid, at(u + reach, tilt), half, n === 0 ? 0.7 : 0.3 + (1 - n / last) * 0.2 + z * 0.12, color, light * (n === 1 ? 1.1 : 1), seed, n === 0 || n >= last - 1 ? SPINE : 0, n === 0 ? 0.5 : 0.6);
    }
    for (const { v, n, u, seed, reach } of creases) {
      const at = on(upper, false, v);
      const deep = n === 0 ? 1 : 1 - 0.8 * smooth(0.45, 0.95, open);
      out.through(at(u - reach), at(u), at(u + reach), 0.055 * deep * (0.5 + 0.5 * bow(u)), 0.62, seed > 0.5 ? [0.42, 0.13, 0.07] : [0.3, 0.08, 0.16], 0.9, seed, SPINE, 0.6);
    }
    for (const { low, v, u, reach, seed, half, tone } of bristles) {
      const at = on(low ? lower : upper, low, v);
      out.through(at(u - reach), at(u), at(u + reach), half, 0.68, v > 0.74 ? mixed(AMBER, [0.7, 0.4, 0.85], tone) : tone > 0.6 ? PALE : tone > 0.36 ? GOLD : tone > 0.16 ? AMBER : [0.62, 0.2, 0.08], 0.7 + 0.5 * seed, seed, SPINE, 0.5);
    }
  };
}

/** Light that runs around the lids in broken strokes, gold near them, then rust, violet and night, and ties them to the clouds. */
function streams(next: () => number): Painter {
  const all = Array.from({ length: 84 }, (_, i) => ({ low: i % 5 > 2, s: next(), v: next() ** 1.25, reach: 0.09 + 0.15 * next(), half: 0.03 + 0.075 * next(), tone: next(), seed: next() }));
  const tones: readonly Rgb[] = [GOLD, AMBER, [0.62, 0.2, 0.1], [0.42, 0.16, 0.5], [0.12, 0.1, 0.42], [0.05, 0.2, 0.34]];
  return (out, { clouds, spin, push, drain }) => {
    const k = smooth(0.35, 0.9, clouds);
    if (k <= 0) return;
    const from = out.count;
    for (const { low, s: own, v, reach, half, tone, seed } of all) {
      const s = (own + spin * 0.022 * (1.2 - v)) % 1;
      const thin = smooth(0, 0.16, s) * (1 - smooth(0.84, 1, s)) * k;
      if (thin < 0.04) continue;
      const at = (to: number): P2 => {
        const u = (to * 2 - 1) * (low ? -1 : 1);
        const [x, y] = [u * (5 + v * 1.7), max(0, 1 - u * u) ** 0.72 * (low ? -2.4 - v * 0.75 : 2.95 + v * 1.15)];
        return [x * (1 + 0.12 * push), (y + LID.slant * u) * (1 + 0.12 * push)];
      };
      const f = min(0.999, max(0, v * 0.9 + (tone - 0.5) * 0.25)) * (tones.length - 1);
      out.through(at(s - reach / 2), at(s), at(s + reach / 2), half * thin * (1 + v), -0.55 + seed * 0.3, mixed(tones[Math.floor(f)]!, tones[Math.floor(f) + 1]!, f % 1), 0.75 + 0.45 * tone, seed, SPINE, 0.7);
    }
    swirl(out, from, max(0, drain * 1.15 - 0.15), 0.4);
  };
}

/** The back of it, which only shows while it is small and near his palm: a rim of gold, and clouds that run around it. */
function backs(next: () => number): Painter {
  const all = Array.from({ length: 34 }, (_, i) => ({ rim: i < 16, a: ((i < 16 ? i / 16 : (i - 16) / 18) + next() * 0.04) * TURN, k: i < 16 ? 1 : 0.25 + 0.6 * next(), tone: next(), seed: next() }));
  return (out, { size, clouds }) => {
    if (size > 0.4 || clouds <= 0) return;
    for (const { rim, a, k, tone, seed } of all) {
      const at = (turn: number): P2 => [cos(turn) * 4.9 * k, sin(turn) * 3 * k];
      const reach = rim ? 0.26 : 0.62;
      out.through(at(a - reach), at(a), at(a + reach), (rim ? 0.1 : 0.2) * smooth(0, 0.3, clouds), -2 - seed * 0.2, rim ? mixed(AMBER, PALE, tone) : tone > 0.5 ? [0.4, 0.2, 0.62] : tone > 0.2 ? [0.1, 0.42, 0.5] : [0.05, 0.03, 0.16], 1, seed, SPINE, 0.6);
    }
  };
}

/** Twelve rays like the hours. Each goes out as the hand on the floor comes to its hour, and the one at the top is the last. */
export const RAYS = 12;
function rays(next: () => number): Painter {
  const all = Array.from({ length: RAYS }, (_, i) => ({
    a: PI / 2 - (i / RAYS) * TURN + (i % 3 ? (next() - 0.5) * 0.12 : 0), long: i === RAYS / 2 ? 3.4 : i === 0 ? 4.1 : [5.6, 3.2, 4.3][i % 3]!,
    // One long spine, and hairs that leave the same root and part from it on the way.
    strands: Array.from({ length: 6 }, (_, j) => ({
      part: j ? (j % 2 ? 1 : -1) * (0.055 + 0.055 * Math.floor((j + 1) / 2)) * (0.75 + 0.5 * next()) : 0, far: j === 0 ? 1 : 0.8 - 0.1 * j + next() * 0.2,
      from: j ? 0.14 * j * next() : -0.15, half: j === 0 ? 0.095 : 0.036 + 0.02 * next(), seed: next(), light: 0.85 + next() * 0.4,
    })),
  }));
  return (out, { rays: left, lids: open, push, spin }) => {
    all.forEach(({ a, long, strands }, i) => {
      const k = smooth(0, 1, left - (RAYS - 1 - ((i + RAYS - 1) % RAYS)));
      if (k <= 0) return;
      const [c, s] = [cos(a), sin(a)];
      const from: P2 = [c * 4.55, s * (s > 0 ? mix(2.35, 2.72, open) : 2.02) + LID.slant * c];
      const way = atan2(s * 0.82, c);
      const [wx, wy] = [cos(way), sin(way)];
      const reach = long * (1 + 0.65 * push) * (1 + 0.05 * sin(spin * 2.2 + i * 1.7));
      for (const { part, far, from: start, half, seed, light } of strands) {
        // One that goes out leaves the lid behind and flies off as a thread.
        const [near, end] = [start + (1 - k) * reach * 0.8, start + reach * far * mix(1.25, 1, k)];
        const at = (r: number): P2 => [from[0] + wx * r - wy * part * (1.6 + r * 0.55), from[1] + wy * r + wx * part * (1.6 + r * 0.55)];
        out.through(at(near), at((near + end) / 2), at(max(near + 0.01, end)), half * k * (1 + 0.5 * max(0, push)), 0.95 + seed * 0.05, part ? GOLD : PALE, light * 1.1, seed, SPINE, 0.35);
      }
    });
  };
}

/** Star lines, drawn star by star; every star has four points. */
function lines(next: () => number): Painter {
  const seeds = STARS.map((points) => points.map(() => next()));
  return (out, { lines: drawn, spin, drain }) => {
    const from = out.count;
    STARS.forEach((points, n) => points.forEach(([x, y], i) => {
      const seed = seeds[n]![i]!;
      const k = smooth(0, 1, drawn * (points.length + 1) - i);
      if (k <= 0) return;
      const to = points[i + 1];
      if (to) {
        const [ex, ey] = [mix(x, to[0], k), mix(y, to[1], k)];
        out.through([x, y], [(x + ex) / 2, (y + ey) / 2], [ex, ey], 0.035, 1, GOLD, 0.8, seed, 0, 0.5);
      }
      // The last one of a closed figure is its first.
      if (i === points.length - 1 && points.some(([px, py], j) => j < i && px === x && py === y)) return;
      const big = (0.15 + 0.2 * seed * seed) * k * (1 + 0.25 * sin(spin * 3 + seed * 40));
      out.add([x, y, 1.05], [big * 0.42, 0, 0], [0, big * 0.42, 0], 0, PALE, 1.1, seed, 0, 0);
      out.add([x, y, 1.06], [big * 1.7, 0, 0], [0, big * 0.17, 0], 0, PALE, 1.2, seed, SPINE, 0);
      out.add([x, y, 1.06], [0, big * 1.7, 0], [big * 0.17, 0, 0], 0, PALE, 1.2, seed, SPINE, 0);
    }));
    swirl(out, from, drain * 0.96);
  };
}

/** Strokes that fly off it: a whole ring when it is flung open, and gold shaken from the lashes when it falls shut. */
function blows(next: () => number): Painter {
  const ring = Array.from({ length: 60 }, (_, i) => ({ a: ((i + next() * 0.7) / 60) * TURN, far: 0.75 + next() * 0.5, seed: next(), across: i % 3 === 0 }));
  const shaken = Array.from({ length: 26 }, () => ({ u: -0.95 + 1.9 * next(), vx: (next() - 0.5) * 3, vy: 1.5 - 5 * next(), seed: next() }));
  return (out, { burst, slam }) => {
    if (burst > 0 && burst < 0.55) {
      const k = 1 - (1 - burst / 0.55) ** 3;
      const thin = smooth(0, 0.05, burst) * (1 - smooth(0.25, 0.55, burst));
      for (const { a, far, seed, across } of ring) {
        const at = (r: number, turn = a): P2 => [cos(turn) * (3.6 + r), sin(turn) * (2.3 + r * (sin(turn) > 0 ? 0.72 : 0.42)) + LID.slant * cos(turn)];
        const r = 7.5 * k * far;
        const [half, light] = [(0.05 + 0.1 * seed) * thin, 1.2];
        if (across) out.through(at(r, a - 0.12), at(r), at(r, a + 0.12), half, 1.1, PALE, light, seed, SPINE, 0.5);
        else out.through(at(r - 0.5 - 1.7 * (1 - k)), at(r), at(r + 0.6 + 1.4 * (1 - k)), half, 1.1, seed > 0.5 ? GOLD : PALE, light, seed, SPINE, 0.5);
      }
    }
    if (slam > 0 && slam < 0.26) {
      const thin = 1 - smooth(0.08, 0.26, slam);
      for (const { u, vx, vy, seed } of shaken) {
        const [x, y] = [u * LID.half + vx * slam, lower(u, 0) - 0.1 + vy * slam];
        out.through([x - vx * 0.05, y - vy * 0.05], [x, y], [x + vx * 0.05, y + vy * 0.05 - 0.05], 0.07 * thin, 1.1, seed > 0.5 ? GOLD : AMBER, 1.2, seed, SPINE, 0.3);
      }
    }
  };
}

/** Upgraded ("All-Seeing Zenith"): a halo of long strokes flows around the lids, warm within and night-blue at its edge. */
const IVORY: Rgb = [2.15, 1.88, 1.12];
const VIOLET: Rgb = [0.62, 0.34, 1.1];
const AZURE: Rgb = [0.26, 0.6, 1.2];
const INK: Rgb = [0.1, 0.08, 0.34];
/** From the lids outwards. */
const HALO: readonly Rgb[] = [IVORY, GOLD, AMBER, VIOLET, AZURE, INK];
function zenithHalo(next: () => number): Painter {
  const rows = HALO.map((color, row) => {
    const many = 26 + row * 3;
    return Array.from({ length: many }, (_, i) => ({
      a: ((i + 0.5 * next()) / many) * TURN,
      reach: (TURN / many) * (1.25 + 0.7 * next()),
      off: (next() - 0.5) * 0.12,
      half: 0.085 + 0.06 * next(),
      // Here and there a stroke of the next colour, so that the rows run into each other.
      color: next() > 0.8 ? HALO[min(row + 1, HALO.length - 1)]! : color,
      seed: next(),
    }));
  });
  return (out, { upgraded, clouds, spin, push, drain, lids: open }) => {
    if (!upgraded) return;
    const on = smooth(0.18, 0.85, clouds) * (1 - smooth(0.85, 1, drain));
    if (on <= 0.01) return;
    const from = out.count;
    const swell = 1 + 0.14 * push;
    rows.forEach((strokes, row) => {
      // The rows open one after the other, and each turns against the one before it.
      const there = smooth(0.18 + row * 0.08, 0.5 + row * 0.08, clouds) * on;
      if (there <= 0.01) return;
      const [rx, ry] = [5.15 + row * 0.56, 3.2 + 0.16 * open + row * 0.3];
      const turn = spin * (row % 2 ? -0.11 : 0.15);
      for (const { a, reach, off, half, color, seed } of strokes) {
        // Each stroke drifts outwards a little on its way, so that the whole of it whirls.
        const pt = (k: number): P2 => {
          const at = a + turn + reach * k;
          const far = swell * (1 + 0.05 * k) + off * 0.2;
          return [cos(at) * rx * far, sin(at) * ry * far + LID.slant * cos(at) * 0.6];
        };
        // Broad where the rows are far from each other, beside the eye, and slim above and below it.
        const broad = mix(0.8, 1.45, cos(a + turn) ** 2);
        out.through(pt(-0.5), pt(0), pt(0.5), half * broad * there, 0.98 - row * 0.02, color, row > 3 ? 1 : 1.12, seed, SPINE, 0.45);
      }
    });
    swirl(out, from, max(0, drain * 1.1 - 0.1), 0.75);
  };
}

export const EYE_MOST = 4800;
/** All that hangs in the sky but the eyeball, in metres on its own plane. */
export function createEye(): (out: Strokes, pose: EyePose) => void {
  const next = random(41);
  const painters = [createClouds(random(43)), sparks(next), lids(next), rays(next), zenithHalo(next), lines(next), blows(next), streams(next), backs(next)];
  return (out, pose) => {
    out.count = 0;
    if (pose.wide * pose.high > 1e-5) for (const paint of painters) paint(out, pose);
  };
}
