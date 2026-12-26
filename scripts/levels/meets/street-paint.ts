import type { Vector4 } from "three";
import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import type { TownView } from "../../../src/ui/campaign/town/view";
import type { Dome } from "../../arena/midnight/scene-dome";
import { add, along, DUST, LIGHT, odd, type Strokes, TAU, type V } from "../../arena/midnight/scene-strokes";
import type { Mood } from "../mood";
import { held, mix, smooth } from "./camera";
import { SINKS, sunkAt } from "./street-seat";
import { STRIKES } from "./street-stride";
import { whirl } from "./street-whirl";
import { around, bodyAt, by, CHAIR as T, GAP, HIM, SEAT, strawAt } from "./street-way";

/** How the paint of the night leaves the world for one chair, and how it comes back. The white itself is in `places/street-canvas.ts`. */

const paints = (colors: readonly string[]): readonly Rgb[] => colors.map(hex);
/** What the houses, the ground, the lamps and the stars are painted with. */
const NIGHT = paints(["#1d4a6e", "#2f6f78", "#26356f", "#3f7f86", "#5a4a6a", "#7c4a3c", "#1a2a5c", "#4a8f8c"]);
const GLOW = paints(["#ffd96b", "#f2b23c", "#ffe9a8"]);
const BLUES = paints(["#1f3fa8", "#2f66c8", "#16246e", "#4f9ad0", "#243a94", "#a9d4e4", "#2b8a9a"]);
const LAMP = paints(["#fff0b8", "#ffe08a", "#ffd25e"]);
const STRAW = paints(["#f0c04a", "#e09a2c", "#ffe08a"]);
const [INK, WOOD, SHADOW] = ["#141a4a", "#6a3d22", "#33449c"].map(hex) as [Rgb, Rgb, Rgb];

// ---------- How much of the world is painted ----------

/** Metres around the chair that are painted. */
function paintedAt(t: number): number {
  if (t < T.leaves) return 99;
  if (t < T.drives[0]) return mix(58, -3, held((t - T.leaves + 0.15) / (T.empty - 0.25 - T.leaves)) ** 0.62);
  if (t >= T.looks) return 99;
  // Every foot that comes down splashes a little of the night back on the canvas: it reaches his boots, and no farther.
  // Around him it is white until it lands.
  return T.drives.reduce((r, at, n) => r + (t < at || (n > 1 && t < T.stands) ? 0 : 1.5 * (1 - Math.exp(-(t - at) * 14))), -0.4) + 2.2 * smooth(T.lands, T.lands + 0.25, t);
}
/** The houses come home last, while the camera goes back to him. */
const housesAt = (t: number): number => (t < T.drives[0] ? Math.max(0.01, paintedAt(t)) : 0.01 + 38 * held((t - T.springs) / 0.46) + 60 * smooth(T.back - 0.04, T.ends - 0.24, t));
const voidAt = (t: number): number => (t < T.drives[0] ? smooth(T.near - 0.7, T.empty - 0.15, t) : 1 - smooth(T.ends - 0.24, T.ends - 0.04, t));
const skyAt = (t: number): number => (t < T.leaves ? 1 : t < T.drives[0] ? 1 - smooth(T.leaves - 0.75, T.near - 0.25, t) : t < T.looks ? 0 : 1);
/** On white there is light from everywhere, and it is warm. */
export const DAY: Partial<Omit<Mood, "sky">> = { air: "#fbf5e6", haze: { clear: 40, each: 0.004, most: 0.25 }, below: "#8f8a9e", above: "#a9adba", moon: "#cfc7b2", from: [0.5, 0.74, 0.4] };
export const dayAt = (t: number): number => (t < T.drives[0] ? smooth(T.near - 0.3, T.empty - 0.3, t) : t < T.looks ? 1 : 0);

/** Lays the white over the level's own. Called after the level itself has set its canvas. */
export function drain({ shared }: TownView, t: number | null): void {
  const at = shared.uDrain!.value as Vector4;
  if (t === null) {
    at.w = 0;
    shared.uVoid!.value = 0;
    return;
  }
  at.set(SEAT.x, SEAT.z, paintedAt(t), housesAt(t));
  shared.uVoid!.value = voidAt(t);
  shared.uSkyInk!.value = Math.min(shared.uSkyInk!.value as number, skyAt(t));
  // The red edge of the level's own white has no part in this.
  (shared.uClose!.value as Vector4).w *= smooth(T.ends - 0.8, T.ends, t);
}

/** The night that comes back is wilder than the one that went: it turns about the chair, blue and straw. */
export const SKY = { cold: ["#0a1238", "#16307c", "#2559b4", "#58a2d4", "#d4ecdc"], hot: ["#2c1c12", "#8a4f14", "#d8902a", "#f6c64c", "#fff0b0"] } as const;
export function domeAt(t: number): Dome | null {
  if (t < T.looks) return null;
  const since = t - T.looks;
  return {
    much: 1.04, turned: 0.6 + 0.26 * since, red: 0.28,
    blown: smooth(T.ends - 0.62, T.ends - 0.06, t), rings: [since * 0.7, 0.3 * Math.exp(-since * 2.4), 0, 0], dark: 1, closes: 0,
  };
}

// ---------- The strokes ----------

const pick = (from: readonly Rgb[], seed: number): Rgb => from[Math.floor(odd(seed, 90) * from.length)]!;
/** One stroke along a path, from `k` back over `long` of it. */
const trace = (to: Strokes, path: (k: number) => V, k: number, long: number, wide: number, color: Rgb, glow: number, seed: number, kind = LIGHT, lies = false): void =>
  to.add(path(Math.max(0, k - long)), path(Math.max(0, k - long / 2)), path(k), wide, color, glow, seed, kind, 0.55, lies);

/** The light of a lamp that nobody sees lies around it: rings of short warm strokes, until the paint runs off. */
function lamplight(to: Strokes, t: number): void {
  if (t > T.near) return;
  const lit = smooth(0.05, 0.5, t) * (1 - smooth(T.leaves + 0.2, T.near - 0.4, t));
  for (let i = 0; i < 130; i++) {
    const far = odd(i, 91) ** 0.7;
    const [r, turn] = [0.25 + 2.3 * far, odd(i, 92) * TAU];
    const long = (0.28 + 0.2 * odd(i, 93)) / (r + 0.3);
    to.add(around(turn - long, r, 0.03 + i * 0.0002), around(turn, r * 1.02, 0.03 + i * 0.0002), around(turn + long, r, 0.03 + i * 0.0002), (0.17 - 0.09 * far) * lit, pick(far < 0.55 ? LAMP : STRAW, i), 1.25 - 0.6 * far, i + 3000, LIGHT, 0.6, true);
  }
}
/** About where the camera is while the paint leaves. */
const LENS = by(1.6, 0.6, -4.2);
/** Off the sky, the houses, the lamps and the ground, round in a widening whirl, and down into the seat. */
function leaving(to: Strokes, t: number): void {
  // Until the picture changes nothing moves but he.
  if (t < T.leaves || t > T.empty) return;
  for (let i = 0; i < 760; i++) {
    const kind = i % 10;
    const high = kind < 3;
    const r0 = high ? 24 + 26 * odd(i, 1) : kind < 8 ? 9 + 15 * odd(i, 1) : 2 + 12 * odd(i, 1);
    const y0 = high ? 13 + 24 * odd(i, 2) : kind < 8 ? 1 + 12 * odd(i, 2) : 0.1;
    const leaves = T.leaves - 0.55 + (high ? 0 : 0.4) + 2.05 * odd(i, 3) ** 0.8;
    const k = (t - leaves) / (0.95 + 0.5 * odd(i, 4));
    if (k <= 0 || k >= 1.05) continue;
    const turn = odd(i, 5) * TAU;
    const path = (u: number): V => {
      const q = Math.min(1, u);
      return around(turn + 1.9 * q ** 1.7, r0 * (1 - q ** 1.6) + 0.12, mix(y0, 0.75, q ** 1.35) + (high ? 0 : 2.4 * Math.sin(Math.PI * q)) * (1 - q));
    };
    const lit = high ? i % 20 < 7 : i % 9 === 0;
    // Right before the lens a stroke would be a blot.
    const [x, y, z] = path(k);
    const clear = smooth(4, 8, Math.hypot(x - LENS[0], y - LENS[1], z - LENS[2]));
    trace(to, path, k, 0.13, (0.09 + 0.3 * odd(i, 6)) * (0.3 + r0 / 26) * (1 - 0.72 * held(k)) * smooth(0, 0.08, k) * clear, pick(lit ? GLOW : high ? BLUES : NIGHT, i), lit ? 1.25 : 0.95, i);
  }
}
/** The last of it streams past him, and takes his coat along. */
function streaming(to: Strokes, t: number): void {
  if (t < T.near - 0.05 || t > T.empty - 0.1) return;
  for (let i = 0; i < 170; i++) {
    const starts = T.near - 0.5 + 1.35 * odd(i, 11) ** 1.2;
    const k = (t - starts) / (0.5 + 0.35 * odd(i, 12));
    if (k <= 0 || k >= 1) continue;
    const side = (i % 2 ? 1 : -1) * (0.85 + 3.3 * odd(i, 13) ** 1.3);
    const up = 0.15 + 3.4 * odd(i, 14);
    const path = (u: number): V => by(side * (1 - 0.8 * smooth(0.55, 1, u)) + 0.16 * Math.sin(u * 7 + i), up + 0.3 * Math.sin(u * 5 + i * 2) * (1 - u), mix(-9, GAP - 1, u));
    trace(to, path, k, 0.15, (0.03 + 0.085 * odd(i, 15)) * Math.sin(Math.PI * k) ** 0.5, i % 6 ? pick(i % 3 ? BLUES : NIGHT, i) : pick(GLOW, i), i % 6 ? 1 : 1.3, i + 900);
  }
}
/** Where the straw gives way, a few stalks spring off. */
function stalks(to: Strokes, t: number): void {
  const since = t - SINKS;
  if (since < 0 || since > 0.75 || sunkAt(t) <= 0) return;
  for (let i = 0; i < 16; i++) {
    const turn = odd(i, 21) * TAU;
    const at = (s: number): V => around(turn, 0.18 + (0.35 + 0.75 * odd(i, 22)) * s, 0.6 + (1.3 + 1.1 * odd(i, 23)) * s - 4.6 * s * s);
    if (at(since)[1] > 0.04) trace(to, (k) => at(k), since, 0.045, 0.012, pick(STRAW, i), 1.1, i + 40);
  }
}
/** Where it leaps up, its feet drive into the canvas like piles: cracks, a splash of the night, straw and splinters. */
function piles(to: Strokes, t: number): void {
  if (t >= T.drives[2]) return;
  const FEET = [[-1, -1], [1, 1]] as const;
  FEET.forEach(([left, ahead], n) => {
    const when = T.drives[n]!;
    const since = t - when;
    if (since < 0) return;
    const now = bodyAt(when + 0.03) ?? { size: 0.4, ahead: GAP };
    const wide = 1.6 * now.size;
    const foot = by(left * wide, 0.03, now.ahead + ahead * wide);
    const out = 1 - Math.exp(-since * 9);
    const left_ = 1 - smooth(0.45, 0.95, since);
    for (let i = 0; i < 46; i++) {
      const seed = n * 60 + i;
      const turn = (i / 46) * TAU + 0.4 * odd(seed, 31);
      const flat = i % 2 === 0;
      const far = (flat ? 0.7 + 2.3 * odd(seed, 32) : 0.4 + 1.9 * odd(seed, 32)) * out;
      const high = flat ? 0 : (0.35 + 1.5 * odd(seed, 33)) * since * 3.2 - 5.2 * since * since;
      if (high < -0.02) continue;
      const at = (r: number, y: number): V => add(foot, [Math.sin(turn) * r, y, Math.cos(turn) * r]);
      const color = i % 5 === 0 ? pick(STRAW, seed) : i % 7 === 3 ? WOOD : pick(BLUES, seed);
      to.add(at(far * 0.45, high * 0.5 + 0.02 + i * 0.0004), at(far * 0.75, high * 0.85 + 0.02 + i * 0.0004), at(far, high + 0.02 + i * 0.0004), (flat ? 0.12 : 0.05) * left_ * (0.5 + odd(seed, 34)), color, 1.05, seed, LIGHT, flat ? 0.35 : 0.5, flat);
    }
    for (let i = 0; i < 7; i++) {
      const turn = (i / 7) * TAU + n + 0.5 * odd(i + n * 9, 35);
      const at = (r: number): V => add(foot, [Math.sin(turn + 0.3 * Math.sin(r * 5 + i)) * r, 0.012, Math.cos(turn + 0.3 * Math.sin(r * 5 + i)) * r]);
      const reach = (0.9 + 0.8 * odd(i + n * 9, 36)) * out;
      to.add(at(0.05), at(reach / 2), at(reach), 0.05 * left_, INK, 0, i + n * 9, DUST, 0.05, true);
    }
  });
}
/** One crown of the night around a leg that strikes, low and clean, and gone before the next one does. */
function crowns(to: Strokes, t: number): void {
  for (const { at: when, foot: [left, ahead] } of STRIKES) {
    const since = t - when;
    if (since < 0 || since > 0.2) continue;
    const foot = by(left, 0.03, ahead);
    const out = 1 - Math.exp(-since * 20);
    const stays = 1 - smooth(0.09, 0.2, since);
    for (let i = 0; i < 18; i++) {
      const turn = (i / 18) * TAU + 0.2 * odd(i, 37);
      const at = (r: number, y: number): V => add(foot, [Math.sin(turn) * r, y, Math.cos(turn) * r]);
      const [far, high] = [(0.7 + 0.5 * odd(i, 38)) * out, (0.45 + 0.4 * odd(i, 39)) * out];
      to.add(at(0.25 + far * 0.3, 0.05), at(0.25 + far * 0.75, high * 0.6), at(0.25 + far, high), 0.13 * stays, i % 6 ? BLUES[i % 3]! : STRAW[0]!, 1.05, i + 1900, LIGHT, 0.4);
    }
  }
}
/** What it becomes drinks the shadow behind it, and where the brown climbs up it, the last of its yellow flies off. */
function turning(to: Strokes, t: number): void {
  const since = t - T.drives[1];
  if (since < 0 || t >= T.drives[2]) return;
  const { size } = bodyAt(t)!;
  for (let i = 0; i < 90; i++) {
    const k = (since - 0.13 * odd(i, 81)) / 0.13;
    if (k <= 0 || k >= 1) continue;
    const from = by(-1, 1 + 5.6 * odd(i, 82), GAP + (odd(i, 83) - 0.5) * (i % 3 ? 2.2 : 6));
    const middle = by(0, 2.7 * size, GAP);
    trace(to, (u) => along(from, middle, u * u), k, 0.3, 0.09 * Math.sin(Math.PI * k), i % 3 ? SHADOW : INK, 0.9, i + 1500);
  }
  const front = 4.3 * size * smooth(0.02, 0.24, since);
  for (let i = 0; i < 60; i++) {
    const up = front + (odd(i, 85) - 0.6) * 0.8;
    const r = size * (up < 1.9 * size ? 1.7 : 1) * (0.8 + 0.4 * odd(i, 86));
    const turn = odd(i, 87) * TAU + since * 5;
    // They do not cover its face.
    if (up > 0.05 && up < 1.7 * size) to.add(around(turn - 0.22, r, up - 0.12), around(turn, r * 1.05, up), around(turn + 0.22, r * 1.2, up + 0.2), 0.07 * (0.4 + odd(i, 88)) * smooth(0.26, 0.2, since), i % 5 ? pick(STRAW, i) : WOOD, 1.05, i + 1700, LIGHT, 0.5);
  }
}
/** Behind its back the night goes round, all of it one way. */
function orbits(to: Strokes, t: number): void {
  if (t < T.looks || t > T.ends - 0.1) return;
  const goes = 1 - smooth(T.ends - 0.75, T.ends - 0.15, t);
  for (let i = 0; i < 230; i++) {
    const [r, high] = [7 + 12 * odd(i, 41), 0.4 + 11 * odd(i, 42)];
    const turn = odd(i, 43) * TAU + ((t - T.looks) * 7) / r + 2;
    const p = around(turn, r, high);
    // None of it flies between the lens and what looks into it.
    if ((p[0] - SEAT.x) * Math.sin(HIM.heading) + (p[2] - SEAT.z) * Math.cos(HIM.heading) < 2.5) continue;
    const long = 1.3 / r;
    to.add(around(turn - long, r, high - 0.25), p, around(turn + long, r, high + 0.25), (0.08 + 0.16 * odd(i, 44)) * goes, i % 4 ? pick(BLUES, i) : pick(STRAW, i), i % 4 ? 1 : 1.2, i + 2000, LIGHT, 0.6);
  }
}
/** It lands: a ring of paint runs over the ground, and the canvas splits towards him. */
function landing(to: Strokes, t: number): void {
  const since = t - T.lands;
  if (since < 0 || since > 1.4 || t >= T.looks) return;
  const around = (turn: number, r: number, up: number): V => by(Math.sin(turn) * r, up, bodyAt(T.lands)!.ahead + Math.cos(turn) * r);
  const runs = 6 + 15 * (1 - Math.exp(-since * 4.5));
  const shine = Math.exp(-since * 3.4);
  for (let i = 0; i < 96; i++) {
    const turn = (i / 96) * TAU;
    const r = runs * (0.9 + 0.2 * odd(i, 51));
    to.add(around(turn - 0.09, r, 0.05), around(turn, r * 1.01, 0.05), around(turn + 0.09, r, 0.05), 0.4 * shine * (0.5 + odd(i, 53)), i % 4 ? pick(BLUES, i) : pick(STRAW, i), 1 + 0.5 * shine, i + 300, LIGHT, 0.7, true);
  }
  const left = 1 - smooth(0.8, 1.4, since);
  for (let k = 0; k < 9; k++) {
    const turn = (k / 9) * TAU + 0.35;
    const at = (r: number): V => around(turn + 0.16 * Math.sin(r * 2.3 + k * 2), r, 0.028);
    for (let i = 0; i < 5; i++) {
      const [a, b] = [3 + i * 1.6, 3 + (i + 1.08) * 1.6];
      if (a < runs) to.add(at(a), at((a + b) / 2), at(b), (0.2 - 0.03 * i) * left, INK, 0, k * 9 + i, DUST, 0.7, true);
    }
  }
  for (let i = 0; i < 34; i++) {
    const turn = odd(i, 54) * TAU;
    const at = (s: number): V => around(turn, 5 + (2.5 + 5.5 * odd(i, 55)) * s, 0.06 + (3 + 5 * odd(i, 56)) * s - 7.5 * s * s);
    if (at(since)[1] > 0.06) trace(to, at, since, 0.05, 0.05 + 0.04 * odd(i, 57), i % 3 ? pick(STRAW, i) : WOOD, 1.05, i + 600);
  }
}
/** On the white it needs something to stand on: dabs of shade under what is growing. */
function shade(to: Strokes, t: number): void {
  if (t < T.drives[0] || t >= T.looks) return;
  // Before it lands its shade lies wide around him already.
  const now = bodyAt(t) ?? { size: 0.3 * strawAt(t), ahead: GAP, up: 0 };
  for (let i = 0; i < (t < T.drives[2] ? 30 : 14); i++) {
    const [r, turn] = [1.5 * now.size * odd(i, 61) ** 0.6, odd(i, 62) * TAU];
    const p = by(Math.sin(turn) * r, 0.05 + i * 0.0003, now.ahead + Math.cos(turn) * r);
    const q: V = add(p, [0.5 * now.size, 0, 0.3 * now.size]);
    to.add(p, along(p, q, 0.5), q, 0.09 * now.size, INK, 0, i + 800, DUST, 0.8, true);
  }
}

export function layPaint(to: Strokes, t: number): void {
  lamplight(to, t);
  leaving(to, t);
  streaming(to, t);
  stalks(to, t);
  shade(to, t);
  piles(to, t);
  crowns(to, t);
  turning(to, t);
  whirl(to, t);
  orbits(to, t);
  landing(to, t);
}
