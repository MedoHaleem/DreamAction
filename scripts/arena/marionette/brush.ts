import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";

/** The strokes that the Marionette's warnings, strings and blows are made of, and a few hands to lay them with. No WebGL here. */

export type V = [number, number, number];
export const TAU = Math.PI * 2;
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
export const held = (k: number): number => Math.max(0, Math.min(1, k));
export const smooth = (from: number, to: number, t: number): number => {
  const k = held((t - from) / (to - from));
  return k * k * (3 - 2 * k);
};
export const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const between = (a: V, b: V, k: number): V => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
/** A number from 0 to 1 that is always the same for the same stroke. */
export function odd(k: number, more = 0): number {
  let t = Math.imul(k + 1, 0x9e3779b1) ^ Math.imul(more + 1, 0x85ebca6b);
  t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d);
  t = Math.imul(t ^ (t >>> 12), 0x297a2d39);
  return ((t ^ (t >>> 15)) >>> 0) / 4294967296;
}

/** From 0 to 1 and quickly back, `beats` times until `near` is 1, faster and faster; the last one is the blow. `late` lets it come later further away. */
export function pulse(near: number, beats: number, late = 0): number {
  const p = (beats * near * (1 + near)) / 2 - late;
  const f = p - Math.floor(p);
  return smooth(0, 0.14, f) * (1 - f) ** 1.6;
}
/** Something thrown up at `rise` metres a second: how high it is, how long it has travelled, and whether it lies. It leaps once more. */
export function flung(rise: number, age: number, weight = 9.8): { y: number; goes: number; lies: boolean } {
  const [first, again] = [(2 * rise) / weight, (0.6 * rise) / weight];
  if (age < first) return { y: age * (rise - (weight * age) / 2), goes: age, lies: false };
  const t = age - first;
  return t < again ? { y: t * (rise * 0.3 - (weight * t) / 2), goes: first + t * 0.5, lies: false } : { y: 0, goes: first + again * 0.5, lies: true };
}

/** Ember is the threat, amber the weak spot; its strings are crimson, its coat plum. */
export const PAINTS = {
  white: hex("#ffc2a6"), hot: hex("#ff6c4a"), ember: hex("#ff4a22"), red: hex("#e8201c"), crimson: hex("#d01030"), blood: hex("#8c0a24"), wine: hex("#5a0f3c"),
  amber: hex("#ffb02e"), honey: hex("#ff8a1c"),
  plum: hex("#7a2f7c"), mauve: hex("#b47cc8"), lilac: hex("#8d7fc0"), violet: hex("#4a3a80"), storm: hex("#2a2050"), night: hex("#0d0a22"),
  dust: hex("#9a92b8"), ash: hex("#5e5a80"), wood: hex("#7a4f34"), bark: hex("#4a2c22"), silver: hex("#8f8aa8"), steel: hex("#d4d6ee"),
} as const satisfies Record<string, Rgb>;
export const pick = (list: readonly Rgb[], k: number): Rgb => list[Math.min(list.length - 1, Math.floor(k * list.length))]!;

/** Twenty numbers a stroke: start and width, bend and glow, end and seed, the way it faces and what it is, colour and taper. */
export const SIZE = 20;
/** Light with the hairs of the brush in it; a twisted string; dust that the night lights; splintered wood; a whole cloud of dust. */
export const [LIGHT, STRING, MATTER, WOOD, PUFF] = [0, 1, 2, 3, 4];
const DRY = 0.02;
export class Strokes {
  readonly data: Float32Array;
  count = 0;
  /** Makes everything thinner: what is broken off dries up. */
  thin = 1;
  constructor(readonly most: number) {
    this.data = new Float32Array(most * SIZE);
  }
  /** A curve from `a` over `b` to `c`, `wide` metres to either side. Without a `face` it turns to whoever looks. */
  add(a: V, b: V, c: V, wide: number, face: V | null, color: Rgb, glow: number, seed: number, kind: number, taper: number): void {
    wide *= this.thin;
    if (this.count >= this.most || wide < 0.003) return;
    // What dries up grows shorter as well, or a web of hairs would be left.
    if (wide < DRY && kind !== STRING) {
      const k = wide / DRY;
      const middle: V = [a[0] / 4 + b[0] / 2 + c[0] / 4, a[1] / 4 + b[1] / 2 + c[1] / 4, a[2] / 4 + b[2] / 2 + c[2] / 4];
      [a, b, c] = [between(middle, a, k), between(middle, b, k), between(middle, c, k)];
    }
    const { data } = this;
    let i = this.count++ * SIZE;
    data[i++] = a[0]; data[i++] = a[1]; data[i++] = a[2]; data[i++] = wide;
    data[i++] = b[0]; data[i++] = b[1]; data[i++] = b[2]; data[i++] = glow;
    data[i++] = c[0]; data[i++] = c[1]; data[i++] = c[2]; data[i++] = seed;
    data[i++] = face ? face[0] : 0; data[i++] = face ? face[1] : 0; data[i++] = face ? face[2] : 0; data[i++] = kind;
    data[i++] = color[0]; data[i++] = color[1]; data[i++] = color[2]; data[i] = taper;
  }
}

const UP: V = [0, 1, 0];
/** What one picture is painted with: many short dabs, and fewer long strokes that can bend. */
export class Brush {
  readonly dabs = new Strokes(2050);
  readonly longs = new Strokes(680);
  clear(): void {
    this.dabs.count = this.longs.count = 0;
  }
  set thin(k: number) {
    this.dabs.thin = this.longs.thin = k;
  }
  /** Lies on the floor. */
  floor(a: V, b: V, c: V, wide: number, color: Rgb, glow: number, seed: number, taper = 1): void {
    this.dabs.add(a, b, c, wide, UP, color, glow, seed, LIGHT, taper);
  }
  /** Stands in the air and faces whoever looks. */
  air(a: V, b: V, c: V, wide: number, color: Rgb, glow: number, seed: number, taper = 1): void {
    this.dabs.add(a, b, c, wide, null, color, glow, seed, LIGHT, taper);
  }
  /** The same, long and bent. */
  ribbon(a: V, b: V, c: V, wide: number, color: Rgb, glow: number, seed: number, taper = 1): void {
    this.longs.add(a, b, c, wide, null, color, glow, seed, LIGHT, taper);
  }
  /** The same, one paint only: thread too fine to be a string. */
  hair(a: V, b: V, c: V, wide: number, color: Rgb, glow: number, seed: number): void {
    this.dabs.add(a, b, c, wide, null, color, glow, seed, STRING, 1);
  }
  /** A splinter of wood around `p`: half of it is `way`. */
  chip(p: V, way: V, wide: number, color: Rgb, seed: number, face: V | null = null): void {
    this.dabs.add(add(p, way, -1), p, add(p, way), wide, face, color, 0, seed, WOOD, 0.75);
  }
  /** A cloud of dust around `p`, painted in many small strokes that curl about its middle; `thin` 0 is thick, 1 is gone. */
  puff(p: V, size: number, color: Rgb, thin: number, seed: number): void {
    if (thin < 1) this.dabs.add([p[0], p[1] - size, p[2]], p, [p[0], p[1] + size, p[2]], size * 1.25, null, color, thin, seed, PUFF, 1);
  }
  /** Dust that is drawn out: long and bent. */
  curl(a: V, b: V, c: V, wide: number, color: Rgb, seed: number, taper = 1): void {
    this.longs.add(a, b, c, wide, null, color, 0, seed, MATTER, taper);
  }
  /** A string through the points that `at` gives for 0 to 1. */
  string(at: (u: number) => V, parts: number, wide: number, color: Rgb, glow: number, seed: number): void {
    let from = at(0);
    for (let i = 0; i < parts; i++) {
      const [middle, to] = [at((i + 0.5) / parts), at((i + 1) / parts)];
      const bend: V = [2 * middle[0] - (from[0] + to[0]) / 2, 2 * middle[1] - (from[1] + to[1]) / 2, 2 * middle[2] - (from[2] + to[2]) / 2];
      this.longs.add(from, bend, to, wide, null, color, glow, seed, STRING, 1);
      from = to;
    }
  }
}

/** A knot at `p` on a string that runs along `way`: it is wound about itself `turns` times, and its frayed tail hangs down. */
export function knot(to: Brush, p: V, way: V, size: number, turns: number, color: Rgb, glow: number, seed: number): void {
  const long = Math.hypot(...way) || 1;
  const d: V = [way[0] / long, way[1] / long, way[2] / long];
  const flat = Math.hypot(d[0], d[2]);
  const side: V = flat > 0.05 ? [-d[2] / flat, 0, d[0] / flat] : [1, 0, 0];
  const over: V = [d[1] * side[2] - d[2] * side[1], d[2] * side[0] - d[0] * side[2], d[0] * side[1] - d[1] * side[0]];
  for (let i = 0; i < turns; i++) {
    const [at, r] = [(i - (turns - 1) / 2) * size * 0.62, size * (1 - 0.12 * Math.abs(i - (turns - 1) / 2))];
    to.string((u) => {
      const a = u * TAU + i;
      return add(add(add(p, d, at + 0.12 * size * Math.sin(a)), side, Math.sin(a) * r), over, Math.cos(a) * r);
    }, 3, size * 0.42, color, glow + (i % 2 ? 0.3 : 0), seed + i);
  }
  for (const k of [0, 1]) to.string((u) => add(add(p, d, -size * (turns * 0.35 + u)), [side[0] * size * (0.4 + 1.6 * u) * (k ? 1 : -0.6), -size * 4.2 * u * u, side[2] * size * (0.4 + 1.6 * u) * (k ? 1 : -0.6)]), 2, size * (0.3 - 0.1 * k), color, glow, seed + 10 + k);
}

/** The point to bend a stroke by so that it goes through `m` halfway. */
export const through = (a: V, m: V, c: V): V => [2 * m[0] - (a[0] + c[0]) / 2, 2 * m[1] - (a[1] + c[1]) / 2, 2 * m[2] - (a[2] + c[2]) / 2];

/** A place on the floor, and the way it faces. */
export interface Spot {
  x: number;
  z: number;
  heading: number;
}
/** `r` metres from a place, turned `turn` away from the way it faces, towards its own left. */
export const round = ({ x, z, heading }: Spot, turn: number, r: number, y: number): V => [x + Math.sin(heading + turn) * r, y, z + Math.cos(heading + turn) * r];
/** Metres ahead of a place and to its own left. */
export const beside = ({ x, z, heading }: Spot, ahead: number, left: number, y: number): V => {
  const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
  return [x + sin * ahead + cos * left, y, z + cos * ahead - sin * left];
};
/** A dab on the floor along a circle. Its ends and its middle lie on it. */
export function arc(to: Brush, spot: Spot, turn: number, half: number, r: number, y: number, wide: number, color: Rgb, glow: number, seed: number, lean = 0): void {
  to.floor(round(spot, turn - half, r - lean, y), round(spot, turn, r * (2 - Math.cos(half)), y), round(spot, turn + half, r + lean, y), wide, color, glow, seed);
}
