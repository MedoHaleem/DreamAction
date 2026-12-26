import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import { DUST, LIGHT, odd, type Strokes, TAU, type V } from "../../arena/midnight/scene-strokes";

/**
 * What sounds round the Silent Scream, laid in brush strokes for every picture. Her voice is pearl, violet, pink and ice;
 * ember is kept for what hurts. Everything here follows from the second it is asked for, so it is the same at any speed.
 */

export const [EMBER, HOT, PEARL, VIOLET, PINK, ICE, GOLD, NIGHT, HAZE] = ["#ff4a22", "#ff9a63", "#f3ecff", "#a38aff", "#ff8dcb", "#9adfff", "#ffc85a", "#35205c", "#8d7bb4"].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];
const HUES = [PEARL, VIOLET, PINK, ICE];

/** Where she stands, and a point beside her: to her left, up from the floor, ahead of her. */
export interface Stand { x: number; y: number; z: number; heading: number }
export type Out = (left: number, up: number, forth: number) => V;
export const outOf = ({ x, y, z, heading }: Stand): Out => {
  const [s, c] = [Math.sin(heading), Math.cos(heading)];
  return (left, up, forth) => [x + s * forth + c * left, y + up, z + c * forth - s * left];
};
const between = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** A piece of any line, from `u` on, as one stroke. */
const piece = (to: Strokes, line: (u: number) => V, u: number, long: number, wide: number, color: Rgb, glow: number, seed: number, kind = LIGHT, taper = 0.5, lies = false): void => {
  const [a, m, c] = [line(u), line(u + long / 2), line(u + long)];
  // The middle point only pulls at a stroke; this one makes it pass through the line.
  to.add(a, [2 * m[0] - (a[0] + c[0]) / 2, 2 * m[1] - (a[1] + c[1]) / 2, 2 * m[2] - (a[2] + c[2]) / 2], c, wide, color, glow, seed, kind, taper, lies);
};
type Along<T> = T | ((k: number, i: number) => T);
/** An unbroken line from `u` to `end`. A stroke is thin at both ends, so each lies well over the next: laid end to end they would be beads. */
function chain(to: Strokes, line: (u: number) => V, u: number, end: number, count: number, wide: Along<number>, color: Along<Rgb>, glow: Along<number>, seed: number, lies = false): void {
  const each = (end - u) / count;
  if (each === 0) return;
  for (let i = 0; i < count; i++) {
    const k = (i + 0.5) / count;
    const own = <T>(value: Along<T>): T => (typeof value === "function" ? (value as (k: number, i: number) => T)(k, i) : value);
    piece(to, line, u + (i - 0.42) * each, each * 1.84, own(wide), own(color), own(glow), seed + i, LIGHT, 1, lies);
  }
}
/** A circle, or part of one, laid on the floor. */
function ring(to: Strokes, at: V, r: number, wide: number, color: Rgb, glow: number, seed: number, count: number, turn = 0): void {
  if (r < 0.05) return;
  chain(to, (a) => [at[0] + Math.sin(a) * r, at[1], at[2] + Math.cos(a) * r], turn, turn + TAU, count, wide, color, glow, seed, true);
}

// ---------- Before the note ----------

/** Slivers of light are drawn from the air before her into her mouth, faster and faster. */
export function breathIn(to: Strokes, out: Out, mouth: V, t: number, k: number): void {
  if (k <= 0) return;
  for (let i = 0; i < 64; i++) {
    const where = (odd(i, 3) + t * (0.7 + 0.5 * odd(i, 4)) * (0.6 + k)) % 1;
    // From below and from both sides: her face stays clear.
    const turn = Math.PI * (0.94 + 1.12 * odd(i, 2)) + 0.12 * Math.sin(t * 2 + i);
    const [far, forth] = [0.9 + 2.6 * odd(i, 5), 1.2 + 3.4 * odd(i, 6)];
    const line = (u: number): V => {
      const left = Math.max(0, 1 - u);
      const curl = 0.5 * Math.sin(u * Math.PI) * (i % 2 ? 1 : -1);
      const [l, up, f] = [Math.cos(turn + curl) * far * left ** 1.2, Math.sin(turn + curl) * far * 0.8 * left ** 1.2, forth * left];
      const at = out(l, 0, f);
      const base = out(0, 0, 0);
      return [mouth[0] + at[0] - base[0], Math.max(at[1] + 0.1, mouth[1] + up), mouth[2] + at[2] - base[2]];
    };
    piece(to, line, where, 0.1 + 0.12 * k, 0.05 * k * Math.min(1, where * 5, (1 - where) * 3), i % 3 ? ICE : PINK, 1.45, i, LIGHT, 0.3);
  }
}

/** Five lines of a stave stand in an arch behind her head, and notes light up on them one after another. `flies` 0..1 throws them apart. */
export function halo(to: Strokes, out: Out, t: number, k: number, flies: number, phase: number): void {
  const up = k * (1 - flies);
  if (up <= 0.02) return;
  const reach = 1.75 * smooth(0, 0.7, k);
  for (let row = 0; row < 5; row++) {
    const line = (a: number): V => {
      const r = 1.72 + row * 0.2 + flies * (2.6 + row * 0.5) + (1 - k) * 0.5 + 0.045 * Math.sin(a * 9 + t * 3 + row);
      return out(Math.sin(a) * r, 4.12 + Math.cos(a) * r, -0.95 - 0.1 * row);
    };
    chain(to, line, -reach, reach, 15, (row % 2 ? 0.05 : 0.058) * up, row === 2 ? PEARL : row % 2 ? VIOLET : PINK, 1.05 + 0.5 * k, 100 + row * 20);
  }
  const notes = 7 + 3 * phase;
  for (let i = 0; i < notes; i++) {
    const lit = smooth((i / notes) * 0.85, (i / notes) * 0.85 + 0.12, k);
    const a = reach * ((2 * (i + 0.5)) / notes - 1);
    const r = 1.72 + (odd(i, 8) * 5 | 0) * 0.2 + flies * (3 + 2 * odd(i, 9)) + (1 - k) * 0.5;
    const [head, stem] = [(u: number) => out(Math.sin(a) * r + (u - 0.5) * 0.34, 4.12 + Math.cos(a) * r + (u - 0.5) * 0.07, -0.85), (u: number) => out(Math.sin(a) * r + 0.1, 4.12 + Math.cos(a) * r + u * 0.42, -0.85)];
    piece(to, head, 0, 1, 0.13 * lit * up, HOT, 1.9, 210 + i, LIGHT, 1);
    piece(to, stem, 0, 1, 0.05 * lit * up, PEARL, 1.5, 230 + i, LIGHT, 0.8);
  }
}

// ---------- The voice ----------

/** The held note: fluted rings run down the lane from her lips, and three ribbons wind about them. `s` is seconds since it began. */
export function voice(to: Strokes, out: Out, mouth: V, s: number, long: number): void {
  if (s < 0 || s > long) return;
  const fade = 1 - smooth(long * 0.6, long, s);
  const base = out(0, 0, 0);
  const at = (l: number, up: number, f: number): V => {
    const p = out(l, 0, f);
    // It sinks from her lips to the height of his chest.
    const y = base[1] + 1.35 + (mouth[1] - base[1] - 1.35) * Math.exp(-f * 0.2);
    return [p[0], Math.max(base[1] + 0.06, y + up), p[2]];
  };
  for (let wave = 0; wave < 8; wave++) {
    const since = s - wave * 0.075;
    const far = 0.9 + since * 36;
    if (since < 0 || far > 32) continue;
    const r = Math.min(1.5, 0.16 + far * 0.13);
    const line = (a: number): V => {
      const own = r * (1 + 0.03 * Math.sin(3 * a + since * 30));
      return at(Math.cos(a) * own, Math.sin(a) * own, far);
    };
    chain(to, line, 0, TAU, 22, (0.045 + 0.05 * Math.min(1, far / 12)) * fade, HUES[wave % 4]!, wave % 4 ? 1.35 : 1.9, 260 + wave * 20);
  }
  const reach = Math.min(32, 1 + s * 40);
  for (let arm = 0; arm < 3; arm++) {
    const line = (u: number): V => {
      const f = 0.7 + u * (reach - 0.7);
      const [a, r] = [arm * (TAU / 3) + f * 0.55 - s * 17, Math.min(0.95, 0.08 + f * 0.1)];
      return at(Math.cos(a) * r, Math.sin(a) * r, f);
    };
    chain(to, line, 0, 1, 26, (k) => (0.05 + 0.07 * Math.min(1, k * 4)) * (1 - 0.6 * k) * fade, [PEARL, PINK, VIOLET][arm]!, arm ? 1.4 : 1.9, 430 + arm * 30);
  }
}

/** A star at her lips on the first beat of every note, and a round front that runs out from it. */
export function outcry(to: Strokes, out: Out, mouth: V, s: number, much: number): void {
  if (s < 0 || s > 0.55) return;
  const [open, gone] = [1 - Math.exp(-s * 13), 1 - smooth(0.16, 0.55, s)];
  const base = out(0, 0, 0);
  const at = (l: number, up: number, f: number): V => { const p = out(l, 0, f); return [mouth[0] + p[0] - base[0], mouth[1] + up, mouth[2] + p[2] - base[2]]; };
  for (let i = 0; i < 18; i++) {
    const [a, long] = [(i / 18) * TAU + 0.2 * odd(i, 7), (0.7 + 1.5 * odd(i, 6)) * much];
    const line = (u: number): V => at(Math.cos(a) * (0.95 + u * long), 0.35 + Math.sin(a) * (1.05 + u * long), 0.3 + 0.9 * u);
    piece(to, line, 0.25 * open, 0.75 * open, 0.07 * gone * much, i % 3 ? HUES[i % 4]! : PEARL, 1.9, 500 + i, LIGHT, 0.15);
  }
  const r = 0.35 + 3 * open * much;
  const line = (a: number): V => at(Math.cos(a) * r * (1 + 0.03 * Math.sin(5 * a + s * 20)), Math.sin(a) * r * 0.9, 0.7 + 1.4 * open);
  chain(to, line, 0, TAU, 26, 0.05 * gone * much, (_, i) => (i % 6 < 3 ? VIOLET : PEARL), 1.5, 520);
}

/** The floor answers her: dust runs out from under the robe. */
export function floorDust(to: Strokes, out: Out, s: number, much: number): void {
  if (s < 0 || s > 0.9) return;
  const [far, gone] = [1 - Math.exp(-s * 4), 1 - smooth(0.25, 0.9, s)];
  for (let i = 0; i < 34; i++) {
    const [a, r] = [(i / 34) * TAU, 2.1 + far * (2 + 2.2 * odd(i, 11)) * much];
    const line = (u: number): V => out(Math.sin(a + u * 0.24) * r, 0.1 + 0.3 * odd(i, 12) * Math.sin(Math.min(1, s * 2) * Math.PI) + 0.07 * u, Math.cos(a + u * 0.24) * r * 0.8);
    piece(to, line, 0, 1, (0.1 + 0.13 * odd(i, 13)) * gone * much, HAZE, 0.8, 560 + i, DUST, 0.5);
  }
}

/** The one splinter that can be shot out of the chord wears a ring of gold. */
export function prize(to: Strokes, at: V, turn: number, t: number): void {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const r = 0.62 + 0.05 * Math.sin(t * 24);
  chain(to, (a) => [at[0] + c * Math.cos(a) * r, at[1] + Math.sin(a) * r, at[2] - s * Math.cos(a) * r], t * 4, t * 4 + TAU, 12, 0.055, GOLD, 1.8, 1140);
}

// ---------- Marks on the floor ----------

export interface Lane extends Stand { half: number; long: number }
/** A stave on the floor: its edges in ember, its lines filling from the near end as the note comes. `from` is where along it the filling starts, -1..1. */
export function stave(to: Strokes, lane: Lane, near: number, on: boolean, t: number, seed: number, from: -1 | 0, rows: number): void {
  const out = outOf(lane);
  const { half, long } = lane;
  const beat = 1 + 0.45 * near + (near > 0.72 && !on ? 0.4 * Math.sin(t * 42) : 0);
  const steps = 9;
  for (const side of [-1, 1]) {
    chain(to, (u) => out(side * half, 0.045, -long + 2 * long * u), 0, 1, steps, 0.085, EMBER, beat, seed + side * 3, true);
    piece(to, (u) => out(-half + 2 * half * u, 0.045, side * long), 0, 1, 0.075, EMBER, beat, seed + 9, LIGHT, 1, true);
  }
  // Along the lane: 0 is where it fills from.
  const place = (u: number, sign: number): number => (from ? -long + 2 * long * u : sign * long * u);
  for (const sign of from ? [1] : [-1, 1]) {
    for (let row = 0; row < rows; row++) {
      const l = half * 0.8 * (rows === 1 ? 0 : (2 * row) / (rows - 1) - 1);
      const count = from ? 8 : 4;
      chain(to, (u) => out(l + 0.03 * Math.sin(u * 40 - t * 20), 0.04, place(u, sign)), 0, near, Math.max(1, Math.ceil(count * near)), 0.045 + 0.03 * near, on ? PEARL : HOT, 0.7 + 0.8 * near, seed + 20 + row * 9, true);
      // A note rides on each line, just behind the front.
      const ride = near * (0.55 + 0.4 * odd(row, seed));
      if (!on && near > 0.08) piece(to, (u) => out(l - 0.2 + 0.4 * u, 0.055, place(ride, sign) + 0.12 * (u - 0.5)), 0, 1, 0.15, EMBER, 1.5, seed + 70 + row, LIGHT, 1, true);
    }
    if (!on) piece(to, (u) => out(-half + 2 * half * u, 0.05, place(near, sign)), 0, 1, 0.11, HOT, 1.8, seed + 80, LIGHT, 1, true);
  }
}
/** What stands up out of a lane when it sounds: a curtain of pipes of light, high where the sound is strong. */
export function pipes(to: Strokes, lane: Lane, s: number, long: number, seed: number, high: number, from: -1 | 0): void {
  if (s < 0 || s > long) return;
  const out = outOf(lane);
  const count = Math.round(lane.long * 2.1);
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count;
    const along = from ? u : Math.abs(2 * u - 1);
    const since = s - along * 0.13;
    if (since < 0) continue;
    const power = Math.exp(-since * 5.5) * (1 - smooth(long * 0.7, long, s));
    const up = high * power * (0.55 + 0.45 * Math.sin(i * 1.9 + s * 26));
    const side = i % 2 ? 1 : -1;
    const [l, f] = [side * lane.half * (0.72 + 0.24 * odd(i, 14)), -lane.long + 2 * lane.long * u];
    piece(to, (v) => out(l + side * 0.12 * v * v, 0.03 + up * v, f), 0, 1, 0.12 * power + 0.012, i % 5 === 0 ? HOT : HUES[(i + seed) % 4]!, 1.6, seed + i, LIGHT, 0.35);
  }
}
/** The stroke of the baton: one long curve of light over the whole line, drawn in a tenth of a second. */
export function slash(to: Strokes, lane: Lane, s: number, long: number, seed: number, way: number, color: Rgb): void {
  if (s < 0 || s > long) return;
  const out = outOf(lane);
  const [head, tail] = [smooth(-0.02, 0.12, s), smooth(0.08, long, s)];
  if (head <= tail) return;
  for (let row = 0; row < 3; row++) {
    const line = (u: number): V => out((row - 1) * 0.34 * Math.sin(u * Math.PI), 0.2 + (1.75 - row * 0.4) * Math.max(0, Math.sin(u * Math.PI)) ** 0.8, way * lane.long * 0.85 * (2 * u - 1));
    chain(to, line, tail, head, 12, (k) => (0.13 - 0.035 * row) * Math.sin(k * Math.PI) ** 0.7 * (1 - 0.5 * tail), [color, PEARL, ICE][row]!, row === 1 ? 1.8 : 1.45, seed + row * 12);
  }
}

/** A wing closes like a blade: crescents of light sweep over the mark from one side to the other. */
export function crescent(to: Strokes, lane: Lane, s: number, long: number, seed: number, way: number): void {
  if (s < 0 || s > long) return;
  const out = outOf(lane);
  const [head, tail] = [smooth(-0.03, 0.14, s), smooth(0.07, long, s)];
  if (head <= tail) return;
  for (let row = 0; row < 5; row++) {
    const line = (u: number): V => {
      const a = way * (2 * u - 1) * 1.25;
      const r = lane.long * (2.05 - row * 0.2);
      return out(Math.sin(a) * r * 0.86, 0.28 + 0.34 * row + 0.5 * Math.sin(u * Math.PI), -lane.long * 1.05 + Math.cos(a) * r);
    };
    chain(to, line, tail, head, 12, (k) => (0.17 - 0.024 * row) * Math.sin(k * Math.PI) ** 0.6 * (1 - 0.5 * tail), [PEARL, VIOLET, PINK, ICE, VIOLET][row]!, row ? 1.5 : 1.9, seed + row * 12);
  }
}
/** A string as long as the hall is let go: it stands over its mark and trembles until it is still. */
export function pluck(to: Strokes, lane: Lane, s: number, long: number, seed: number): void {
  if (s < 0 || s > long) return;
  const out = outOf(lane);
  const [open, gone] = [smooth(0, 0.07, s), (1 - smooth(0.1, long, s)) * Math.exp(-s * 2)];
  for (let row = 0; row < 3; row++) {
    const line = (u: number): V => out(0.34 * Math.sin(u * Math.PI * (3 + row)) * Math.sin(s * 74 + row) * gone, 0.35 + row * 0.62 + 0.12 * Math.sin(u * 9 + s * 50) * gone, -lane.long + 2 * lane.long * u);
    chain(to, line, 0, open, 14, 0.1 * gone + 0.008, [PEARL, ICE, PINK][row]!, 1.8, seed + row * 14);
  }
}
/** Ribbons fly out all around her, and draw a whirl on the air as wide as their mark. */
export function whirl(to: Strokes, at: V, r: number, s: number, seed: number): void {
  if (s < 0 || s > 0.9) return;
  const [open, gone] = [1 - Math.exp(-s * 11), 1 - smooth(0.3, 0.9, s)];
  for (let arm = 0; arm < 8; arm++) {
    const line = (u: number): V => {
      const [a, own] = [(arm / 8) * TAU - s * 7 - u * 1.5, r * open * (0.3 + 0.7 * u)];
      return [at[0] + Math.sin(a) * own, at[1] + 0.25 + 1.15 * (1 - u) + 0.3 * Math.sin(u * 7 + s * 14), at[2] + Math.cos(a) * own];
    };
    chain(to, line, 0, 1, 9, (k) => (0.09 + 0.1 * k) * gone, [PINK, PEARL, VIOLET, ICE][arm % 4]!, 1.5, seed + arm * 9);
  }
}
/** Her robe comes undone: bands of light run down round her from the waist and fly apart. `s` runs 0..1. */
export function unlace(to: Strokes, out: Out, s: number): void {
  if (s <= 0 || s >= 1) return;
  const gone = Math.sin(s * Math.PI) ** 0.6;
  for (let arm = 0; arm < 9; arm++) {
    const line = (u: number): V => {
      const [a, r] = [(arm / 9) * TAU + u * 3.4 + s * 5, (0.5 + 1.5 * u) * (1 + 1.4 * s * s)];
      return out(Math.sin(a) * r, 2.6 - 2.45 * u + 0.5 * s * u, Math.cos(a) * r * 0.85);
    };
    chain(to, line, smooth(0.45, 1, s), smooth(0, 0.55, s), 14, 0.13 * gone, [PINK, PEARL, VIOLET][arm % 3]!, 1.5, 1300 + arm * 14);
  }
}

/** A round mark: ember rim, a second one closing on it, and rays like those of a struck string between them. */
export function target(to: Strokes, at: V, r: number, near: number, on: boolean, t: number, seed: number): void {
  const glow = 1.05 + 0.6 * near + (near > 0.72 && !on ? 0.4 * Math.sin(t * 42) : 0);
  const low: V = [at[0], at[1] + 0.045, at[2]];
  ring(to, low, r, 0.085, EMBER, glow, seed, 16, t * 0.4);
  ring(to, low, r * near, 0.05, HOT, glow, seed + 20, 12, -t);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU - t * 0.7;
    piece(to, (u) => [low[0] + Math.sin(a + 0.35 * u) * r * u * near, low[1], low[2] + Math.cos(a + 0.35 * u) * r * u * near], 0.2, 0.75, 0.05 * near, i % 2 ? HOT : EMBER, 0.9, seed + 40 + i, LIGHT, 0.6, true);
  }
}
/** A staccato note lands: a splash of light, spikes round it, and one tall string that goes on trembling. */
export function chime(to: Strokes, at: V, r: number, s: number, seed: number): void {
  if (s < 0 || s > 0.75) return;
  const [open, gone] = [1 - Math.exp(-s * 12), 1 - smooth(0.12, 0.7, s)];
  for (let i = 0; i < 16; i++) {
    const [a, long] = [(i / 16) * TAU, 0.6 + 0.9 * odd(i, seed)];
    const from = r * (0.25 + 0.7 * open);
    piece(to, (u) => [at[0] + Math.sin(a) * (from + 0.35 * u), at[1] + 0.04 + long * u * Math.sin(Math.min(1, s * 3.4) * Math.PI), at[2] + Math.cos(a) * (from + 0.35 * u)], 0, 1, 0.1 * gone, HUES[i % 4]!, 1.7, seed + i, LIGHT, 0.2);
  }
  for (const side of [-1, 1]) {
    const line = (u: number): V => [at[0] + side * 0.13 * Math.sin(u * Math.PI * 3) * Math.sin(s * 60) * gone, at[1] + u * 5.2, at[2]];
    chain(to, line, 0, 1, 9, (k) => 0.1 * (1 - 0.8 * k) * gone, side > 0 ? PEARL : PINK, 1.8, seed + 20);
  }
  ring(to, [at[0], at[1] + 0.05, at[2]], r * (0.6 + 0.9 * open), 0.12 * gone, VIOLET, 1.5, seed + 40, 14);
}

/** The wave of the bell: a low wall of light that rolls out, ember where it touches the floor, its crest bending over. */
export function toll(to: Strokes, at: V, r: number, inner: number, left: number, t: number, seed: number): void {
  const low: V = [at[0], at[1] + 0.05, at[2]];
  const count = Math.min(44, Math.round(16 + r * 2));
  ring(to, low, r, 0.11, EMBER, 1.6 * left + 0.3, seed, count, t);
  ring(to, low, inner, 0.055, HOT, 1.1 * left + 0.2, seed + 50, Math.round(count * 0.7), -t);
  const middle = (r + inner) / 2;
  const rim = (a: number, u: number): V => {
    const high = (0.62 + 0.24 * Math.sin(Math.round(4 + r) * a + t * 9)) * left * u;
    const own = middle - 0.3 + 0.75 * u * u;
    return [at[0] + Math.sin(a) * own, at[1] + 0.05 + high, at[2] + Math.cos(a) * own];
  };
  // Two crests, one behind the other, and thin strings that hold them up.
  const wide = Math.min(0.12, 0.05 + r * 0.008) * left;
  chain(to, (a) => rim(a, 1), 0, TAU, count + 14, wide, (_, i) => (i % 8 < 4 ? PEARL : ICE), 1.6, seed + 100);
  chain(to, (a) => rim(a + 0.2, 0.62), 0, TAU, count, wide * 0.8, (_, i) => (i % 8 < 4 ? VIOLET : PINK), 1.35, seed + 170);
  const strings = Math.min(110, Math.round(26 + r * 7));
  for (let i = 0; i < strings; i++) piece(to, (u) => rim((i / strings) * TAU, u), 0, 1, 0.05 * left, i % 5 === 0 ? HOT : HUES[i % 4]!, 1.3, seed + 240 + i, LIGHT, 0.6);
}
/** A bell drawn in light hangs over her, swings with her, and rings. `swing` is its slant, `rings` 0..1 how hard it sounds. */
export function bell(to: Strokes, out: Out, k: number, swing: number, rings: number, t: number): void {
  if (k <= 0.02) return;
  const shape = [[0, 0.12], [0.1, 0.5], [0.4, 0.72], [0.75, 0.86], [0.93, 1.12], [1, 1.34]] as const;
  const wide = (u: number): number => {
    const i = Math.max(1, shape.findIndex(([at]) => at >= Math.min(1, u)));
    const [[a, p], [b, q]] = [shape[i - 1]!, shape[i]!];
    return p + (q - p) * ((Math.min(1, u) - a) / (b - a));
  };
  const at = (a: number, u: number): V => {
    const r = wide(u) * (1.15 + rings * 0.09 * Math.sin(3 * a + t * 55)) * (0.8 + 0.2 * k);
    const [x, y] = [Math.sin(a) * r, -u * 2];
    return out(x * Math.cos(swing) - y * Math.sin(swing), 8.35 + x * Math.sin(swing) + y * Math.cos(swing), -0.7 + Math.cos(a) * r);
  };
  for (let i = 0; i < 14; i++) chain(to, (u) => at((i / 14) * TAU + 0.12 * t, u), 0, k, 5, 0.05 * k * (1 + rings), i % 2 ? VIOLET : PEARL, 1.2 + rings, 620 + i * 5);
  for (const [n, u] of [0.36, 0.9, 1].entries()) chain(to, (a) => at(a, u), 0, TAU, 18, 0.07 * k * smooth(u - 0.2, u, k), n === 2 ? GOLD : PINK, 1.3 + rings, 700 + n * 18);
  // The clapper comes a little after the bell.
  const hang = (u: number): V => out(Math.sin(swing * 2.1) * 2.1 * u, 8.1 - Math.cos(swing * 2.1) * 2.1 * u, -0.7);
  piece(to, hang, 0, 0.9, 0.045 * k, GOLD, 1.3, 740, LIGHT, 1);
  piece(to, hang, 0.86, 0.2, 0.16 * k, GOLD, 1.7, 741, LIGHT, 1);
}

/** The dark band: night runs round in it between two rims of ember, and stands up when it shuts. */
export function darkBand(to: Strokes, at: V, r: number, inner: number, near: number, s: number, t: number, seed: number): void {
  const low: V = [at[0], at[1] + 0.05, at[2]];
  const gone = s > 0 ? 1 - smooth(0.2, 0.75, s) : 1;
  if (s < 0.26) {
    const glow = 1.05 + 0.6 * near + (near > 0.72 && s <= 0 ? 0.4 * Math.sin(t * 42) : 0);
    ring(to, low, r, 0.085, EMBER, glow, seed, 40, t * 0.1);
    if (inner > 0.1) ring(to, low, inner, 0.085, EMBER, glow, seed + 40, 30, -t * 0.1);
  }
  // A pool of night that runs round, a few wisps over it; when it shuts, black strings leap up out of it.
  const count = 190;
  for (let i = 0; i < count; i++) {
    if (i / count > near) break;
    const own = inner + (r - inner) * (0.1 + 0.8 * odd(i, 21));
    const a = odd(i, 22) * TAU + t * (0.35 + 0.5 * odd(i, 23)) * (i % 2 ? 1 : -1);
    const pool = i % 5 < 3;
    if (pool || s <= 0) {
      const long = (pool ? 1.5 + odd(i, 26) : 1.1) / Math.max(2, own);
      piece(to, (u) => [at[0] + Math.sin(a + long * u) * own, at[1] + (pool ? 0.035 : 0.08 + 0.28 * odd(i, 24) * Math.sin(u * Math.PI)), at[2] + Math.cos(a + long * u) * own], 0, 1,
        (pool ? 0.2 + 0.14 * odd(i, 25) : 0.035) * gone, pool ? NIGHT : VIOLET, pool ? 0.8 : 1.2, seed + 100 + i, pool ? DUST : LIGHT, 0.7, pool);
    } else {
      const high = (0.8 + 1.7 * odd(i, 24)) * Math.sin(Math.min(1, s * 3.2) * Math.PI * 0.62);
      piece(to, (u) => [at[0] + Math.sin(a + 0.05 * u) * own, at[1] + 0.05 + high * u, at[2] + Math.cos(a + 0.05 * u) * own], 0, 1, 0.06 * gone, i % 5 === 3 ? NIGHT : VIOLET, 1.1, seed + 100 + i, i % 5 === 3 ? DUST : LIGHT, 0.3);
    }
  }
}
/** Threads of sound are pulled from all round into the jewel at her throat. */
export function steal(to: Strokes, out: Out, jewel: V, t: number, k: number): void {
  if (k <= 0) return;
  for (let i = 0; i < 34; i++) {
    const [a, far] = [(i / 34) * TAU + odd(i, 31), 4.5 + 4 * odd(i, 32)];
    const root = out(Math.sin(a) * far, 0.3 + 1.6 * odd(i, 33), Math.cos(a) * far);
    const line = (u: number): V => { const p = between(root, jewel, u); return [p[0], p[1] + 0.8 * Math.sin(u * Math.PI) + 0.1 * Math.sin(u * 14 - t * 12 + i), p[2]]; };
    const where = (odd(i, 34) + t * 0.95) % 1;
    piece(to, line, where * 0.85, 0.15, 0.04 * k * Math.sin(where * Math.PI), i % 4 ? VIOLET : PEARL, 1.3, 760 + i, LIGHT, 0.4);
  }
}
/** Silence is sewn round him: two loops of thread, and stitches across them. */
export function stitched(to: Strokes, at: V, t: number, k: number): void {
  for (let loop = 0; loop < 2; loop++) {
    const line = (a: number): V => [at[0] + Math.sin(a) * 0.5, at[1] + 1.32 + loop * 0.24 + 0.05 * Math.sin(a * 3 + t * 5), at[2] + Math.cos(a) * 0.5];
    chain(to, line, t, t + TAU, 14, 0.04 * k, loop ? PINK : VIOLET, 1.5, 800 + loop * 14);
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + t * 0.8;
    piece(to, (u) => [at[0] + Math.sin(a + (u - 0.5) * 0.3) * 0.53, at[1] + 1.27 + 0.35 * u, at[2] + Math.cos(a + (u - 0.5) * 0.3) * 0.53], 0, 1, 0.026 * k, PEARL, 1.4, 830 + i, LIGHT, 0.9);
  }
}

// ---------- Always about her ----------

/** Mist creeps out from under the hem, and is left behind as she glides. `vx`, `vz` is her speed. */
export function mist(to: Strokes, at: Stand, vx: number, vz: number, t: number, phase: number): void {
  const fast = Math.min(1, Math.hypot(vx, vz) / 2.3);
  for (let i = 0; i < 38; i++) {
    const life = (odd(i, 41) + t * (0.22 + 0.16 * odd(i, 42))) % 1;
    const round = Math.floor(odd(i, 41) + t * (0.22 + 0.16 * odd(i, 42)));
    const a = odd(i, 43 + (round % 7)) * TAU;
    const r = 1.75 + 1.5 * life;
    const back = life * 2.6;
    const [cx, cz] = [at.x + Math.sin(a) * r * 1.2 - vx * back * 0.5, at.z + Math.cos(a) * r - vz * back * 0.5];
    const line = (u: number): V => [cx + Math.cos(a) * (u - 0.5) * (1.1 + life), at.y + 0.1 + 0.3 * life + 0.14 * Math.sin(u * Math.PI), cz - Math.sin(a) * (u - 0.5) * (1.1 + life)];
    piece(to, line, 0, 1, (0.1 + 0.14 * odd(i, 44)) * Math.sin(life * Math.PI) * (0.75 + 0.35 * fast), i % 4 ? HAZE : VIOLET, i % 4 ? 0.8 : 0.75 + 0.15 * phase, 850 + i, i % 4 ? DUST : LIGHT, 0.6);
  }
}
/** Sparks go up from the seams of the robe; more of them the more she has lost. */
export function motes(to: Strokes, out: Out, t: number, much: number): void {
  const count = Math.round(8 + 16 * much);
  for (let i = 0; i < count; i++) {
    const life = (odd(i, 51) + t * (0.3 + 0.3 * odd(i, 52))) % 1;
    const side = i % 2 ? 1 : -1;
    const [l, f] = [side * (0.75 + 0.75 * odd(i, 53)), 1.05 + 0.25 * odd(i, 54)];
    const line = (u: number): V => out(l + 0.25 * Math.sin((life + u * 0.1) * 6 + i), 0.7 + (life + u * 0.05) * 3.4, f + 0.25 * life);
    piece(to, line, 0, 1, 0.034 * Math.sin(life * Math.PI), i % 3 ? HOT : GOLD, 1.9, 890 + i, LIGHT, 0.4);
  }
}
/** What a ribbon leaves in the air behind its tip: `line` runs from now into the past. */
export function wake(to: Strokes, line: readonly V[], k: number, color: Rgb, seed: number): void {
  if (k < 0.02) return;
  for (let i = 0; i + 4 < line.length; i += 2) {
    const left = 1 - i / line.length;
    to.add(line[i]!, line[i + 2]!, line[i + 4]!, 0.12 * left * k, color, 1.4 * left + 0.3, seed + i, LIGHT, 0.85);
  }
}
/** The jewel lies open after a note: a cross of light on it says where to shoot. */
export function flare(to: Strokes, out: Out, jewel: V, t: number, k: number): void {
  if (k <= 0.03) return;
  const base = out(0, 0, 0);
  const at = (l: number, up: number): V => { const p = out(l, 0, 0.16); return [jewel[0] + p[0] - base[0], jewel[1] + up, jewel[2] + p[2] - base[2]]; };
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const long = (i % 2 ? 0.42 : 0.85 + 0.12 * Math.sin(t * 17)) * k;
    piece(to, (u) => at(Math.cos(a) * (0.17 + u * long), Math.sin(a) * (0.2 + u * long)), 0, 1, (i % 2 ? 0.035 : 0.055) * k, i % 2 ? PEARL : GOLD, 2, 920 + i, LIGHT, 0.1);
  }
  const r = 0.4 + 0.5 * ((t * 1.3) % 1);
  chain(to, (a) => at(Math.cos(a) * r, Math.sin(a) * r), 0, TAU, 14, 0.045 * k * (1 - ((t * 1.3) % 1)), GOLD, 1.6, 930);
}
/** A rose of ribbons opens round her when the music changes. */
export function rose(to: Strokes, out: Out, s: number): void {
  if (s < 0 || s > 1.5) return;
  const [open, gone] = [1 - Math.exp(-s * 3.4), 1 - smooth(0.7, 1.5, s)];
  for (let arm = 0; arm < 7; arm++) {
    const line = (u: number): V => {
      const [a, r] = [arm * (TAU / 7) + u * 1.9 + s * 0.9, 1.1 + u * (1.2 + 3.6 * open)];
      return out(Math.sin(a) * r, 2.6 + Math.cos(a) * r * 0.85, -0.4 + 0.8 * u);
    };
    chain(to, line, 0, open, 12, (k) => 0.15 * gone * Math.sin(k * Math.PI) ** 0.7, [PINK, PEARL, VIOLET][arm % 3]!, 1.5, 950 + arm * 12);
  }
}
/** Her voice leaves her for good: it climbs out of the jewel in a widening spiral, and is gone. */
export function farewell(to: Strokes, out: Out, s: number): void {
  if (s < 0 || s > 4.6) return;
  for (let arm = 0; arm < 4; arm++) {
    const line = (u: number): V => {
      const [a, r] = [arm * (TAU / 4) + u * 7 + s * 1.6, 0.25 + 2.3 * u * smooth(0, 2, s)];
      return out(Math.sin(a) * r, 1.2 + u * (2 + 3.1 * s), Math.cos(a) * r);
    };
    chain(to, line, 0, 1, 24, (k) => 0.11 * Math.sin(k * Math.PI) * smooth(0, 0.5, s) * (1 - smooth(3.1, 4.6, s)), HUES[arm]!, 1.6, 1040 + arm * 24);
  }
}
