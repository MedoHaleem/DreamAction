import { CISTERN_MEETS as T } from "../../../src/levels/meets/rooftops";
import { hex } from "../../../src/ui/campaign/town/mesh";
import type { Rgb } from "../../../src/ui/campaign/town/mesh";
import { LIGHT, odd, type Strokes, TAU } from "../../arena/midnight/scene-strokes";
import { meetUp } from "../creatures/cistern-meet";
import { held, mix, type P3, smooth } from "./camera";
import { CUTS as C } from "./rooftops-cameras";
import type { Drops } from "./rooftops-drops";
import type { Wave } from "./rooftops-wave";

/** Water that falls, all of it in arcs: a sheet where it leaves, then ropes, then drops, and a crown where it lands. */

interface Wet {
  t: number;
  strokes: Strokes;
  drops: Drops;
}
export const FLOOR = 4.43;
export const PULL = 9.8;
export const [X, Z] = [13.7, 177];
export const WET = { pale: hex("#dbe6ff"), blue: hex("#6f93e0"), deep: hex("#3a5cc4"), blood: hex("#ff4a2a"), gold: hex("#ffc061") };

/** A piece of a flight that began at `from`, between two of its seconds: a curve that touches the arc at both ends. */
function arc(strokes: Strokes, from: P3, way: P3, s0: number, s1: number, wide: number, color: Rgb, glow: number, seed: number, taper: number): void {
  const at = (s: number): P3 => [from[0] + way[0] * s, from[1] + way[1] * s - 0.5 * PULL * s * s, from[2] + way[2] * s];
  const [a, c, half] = [at(s0), at(s1), (s1 - s0) / 2];
  strokes.add(a, [a[0] + way[0] * half, a[1] + (way[1] - PULL * s0) * half, a[2] + way[2] * half], c, wide, color, glow, seed, LIGHT, taper);
}
/** Seconds until what leaves `from` is on the roof. */
const lands = (from: P3, way: P3): number => (way[1] + Math.sqrt(way[1] ** 2 + 2 * PULL * Math.max(0.01, from[1] - FLOOR))) / PULL;

/** One gush, `s` seconds after it left: it tears as it falls. */
function gush({ strokes, drops }: Wet, from: P3, way: P3, s: number, wide: number, color: Rgb, seed: number, lit = false): void {
  const [red, glow] = lit ? [1, 1.25] : [0.4, 0.85];
  const falls = lands(from, way);
  if (s < 0) return;
  if (s < falls + 0.16) {
    const [s0, s1] = [Math.max(0, s - 0.24), Math.min(falls, s)];
    const torn = held(s / Math.max(0.3, falls));
    if (s1 > s0 + 0.01) {
      arc(strokes, from, way, s0, s1, wide * (1.15 - 0.75 * torn), color, glow, seed, 0.75);
      // A second, thinner one beside it: water is never one line.
      const off: P3 = [way[0] * 1.16 + 0.25 * (odd(seed, 1) - 0.5), way[1] * 0.92, way[2] * 1.16 + 0.25 * (odd(seed, 2) - 0.5)];
      arc(strokes, from, off, Math.max(0, s0 - 0.05), Math.max(0.02, s1 - 0.07), wide * 0.45, lit || odd(seed, 3) > 0.5 ? color : WET.pale, glow, seed + 1, 0.6);
    }
  }
  if (!lit) for (let i = 0; i < 3; i++) {
    const late = s - 0.03 - 0.05 * i;
    if (late < 0.2 || late > falls) continue;
    const spread = 1 + 0.35 * (odd(seed, 5 + i) - 0.4);
    drops.add([from[0] + way[0] * late * spread, from[1] + way[1] * late - 0.5 * PULL * late * late, from[2] + way[2] * late * spread], 0.02 + 0.035 * odd(seed, 8 + i), [way[0] * 0.12, 0.25 + 0.05 * late * PULL, way[2] * 0.12], red);
  }
  const after = s - falls;
  if (after > 0 && after < 0.42) splash({ t: 0, strokes, drops }, [from[0] + way[0] * falls, FLOOR, from[2] + way[2] * falls], after / 0.42, 0.35 + wide * 1.6, color, seed, glow);
}
/** Where it lands: a ring that runs, a crown of short curls, and what jumps out of it. */
function splash({ strokes, drops }: Wet, [x, y, z]: P3, k: number, size: number, color: Rgb, seed: number, glow = 0.9): void {
  for (let i = 0; i < 5; i++) {
    const [a, r] = [((i + odd(seed, 20)) / 5) * TAU, size * (0.25 + 0.75 * k)];
    const spot = (turn: number, far: number, up: number): P3 => [x + Math.sin(a + turn) * far, y + up, z + Math.cos(a + turn) * far];
    strokes.add(spot(-0.5, r, 0.01), spot(0, r * 1.15, size * 0.7 * Math.sin(Math.PI * Math.min(1, k + 0.15))), spot(0.5, r * 1.1, 0.01), 0.075 * size * (1 - k) * 2, color, glow, seed * 3 + i, LIGHT, 0.7);
    const s = k * 0.42;
    const up = (1.4 + 1.6 * odd(seed, 24 + i)) * s - 0.5 * PULL * s * s;
    if (up > 0) drops.add(spot(0.3, r * 1.5, up), 0.018 + 0.02 * odd(seed, 30 + i), [0, 0.3, 0]);
  }
}

/** Out of every seam that opens as it stands up: from the edge of its walkway, and from under the lid. */
export function pours(wet: Wet): void {
  const { t } = wet;
  const much = smooth(T.feet[1], T.feet[3], t) * (1 - 0.55 * smooth(T.stamps, T.face, t)) * (1 - smooth(T.face, T.ends - 0.7, t));
  if (much <= 0) return;
  // Before the moon it is a few long threads with the light of it in them, and none across the dark of its body.
  const poster = t >= C.moon && t < C.stamps;
  // From over its shoulder there is only the wave to look at.
  if (t >= C.stamps && t < C.stays) return;
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * TAU + 0.1 * Math.sin(i * 7);
    if (odd(i, 11) > 0.35 + 0.65 * much) continue;
    const high = i % 3 === 0;
    // Its eye stays free, and at the end the lens before it.
    if (Math.cos(a) < (t > C.face ? -0.2 : -0.6) && (high || t > C.face)) continue;
    // And so does he, between its legs.
    if (t < C.moon && Math.abs(Math.sin(a)) < 0.6) continue;
    const every = 0.75 + 0.5 * odd(i, 12);
    for (let n = 0; n < 2; n++) {
      const phase = t / every + odd(i, 13) + n / 2;
      const s = (phase % 1) * every;
      // Where it was when this gush left it.
      const left = t - s;
      const [r, up] = [high ? 1.4 : 1.68, 4.4 + meetUp(left) + (high ? 4.34 : 2.62)];
      const [out, lift] = [(0.5 + 1.5 * odd(i, 14)) * (0.8 + 0.4 * odd(i + Math.floor(phase) * 40, 15)), 0.7 + 1.1 * odd(i, 16)];
      const color = poster ? (odd(i, 17) > 0.4 ? WET.blood : WET.gold) : odd(i, 17) > 0.62 ? WET.pale : odd(i, 17) > 0.2 ? WET.blue : WET.deep;
      gush(wet, [X + Math.sin(a) * r, up, Z + Math.cos(a) * r], [Math.sin(a) * out, lift, Math.cos(a) * out], s, (poster ? 0.085 : (0.07 + 0.09 * odd(i, 18))) * much, color, i * 9 + n * 4, poster);
    }
  }
}

/** Both forefeet: the water of the roof stands up round them as a wall, runs to him and breaks over him. */
const RUNS = 1.3;
export function waveAt(t: number): Wave | null {
  const k = (t - T.stamps) / RUNS;
  if (k <= 0 || k >= 1) return null;
  return { wide: 1.1 + 9.2 * (1 - (1 - k) ** 1.5), high: 1.75 * smooth(0, 0.16, k) * (1 - smooth(0.55, 1.05, k)), torn: smooth(0.2, 0.75, k) };
}
/** What the wind tears off its crest, and what flies up where it meets him. */
export function stamps({ t, strokes, drops }: Wet): void {
  if (t < T.stamps || t > T.face) return;
  for (let i = 0; i < 230; i++) {
    const left = T.stamps + 0.04 + 0.8 * odd(i, 40);
    const s = t - left;
    const wave = s > 0 && s < 0.75 ? waveAt(left) : null;
    if (!wave) continue;
    // Most of it is on his side.
    const a = Math.PI + (odd(i, 41) - 0.5) * (i % 4 ? 2.4 : TAU);
    const [sin, cos] = [Math.sin(a), Math.cos(a)];
    const [out, up] = [3.2 + 3 * odd(i, 42), 0.8 + 3 * odd(i, 43)];
    const from: P3 = [X + sin * (wave.wide + 0.5), FLOOR + wave.high * 0.95, 174.9 + cos * (wave.wide + 0.5)];
    const way: P3 = [sin * out + odd(i, 44) - 0.5, up, cos * out];
    if (s > lands(from, way)) continue;
    // None between the lens and his face.
    if (t >= C.stays && from[2] + way[2] * s > 168) continue;
    if (i % 3 === 0) arc(strokes, from, way, Math.max(0, s - 0.05), s, 0.02 + 0.03 * odd(i, 45), odd(i, 46) > 0.4 ? WET.pale : WET.blue, 0.95, 1700 + i, 0.6);
    else drops.add([from[0] + way[0] * s, from[1] + way[1] * s - 0.5 * PULL * s * s, from[2] + way[2] * s], 0.012 + 0.022 * odd(i, 47), [way[0] * 0.08, 0.3, way[2] * 0.08], 0.2);
  }
  const hit = T.stamps + 0.6;
  if (t > hit) for (let i = 0; i < 120; i++) {
    const s = t - hit - 0.22 * odd(i, 48);
    const side = (odd(i, 49) - 0.5) * 2;
    // Round him and up behind him: he is dark before it.
    const from: P3 = [13.7 + side * 1.1, FLOOR + 0.3, 167.6 - 0.5 * odd(i, 50)];
    const way: P3 = [side * 2.6, 3.2 + 3.2 * odd(i, 51) * (1 - 0.4 * Math.abs(side)), -0.8 * odd(i, 52)];
    if (s <= 0 || s > lands(from, way)) continue;
    // Ropes at first, and beads as soon as they tear.
    if (s < 0.22) arc(strokes, from, way, Math.max(0, s - 0.14), s, 0.045 * (1 - 2 * s), odd(i, 53) > 0.45 ? WET.pale : odd(i, 53) > 0.15 ? WET.blue : WET.deep, 0.95, 1950 + i, 0.7);
    else drops.add([from[0] + way[0] * s, from[1] + way[1] * s - 0.5 * PULL * s * s, from[2] + way[2] * s], 0.012 + 0.024 * odd(i, 54), [0, 0.35, 0], 0.15);
  }
}

/** The lid is up, and all its water goes into the air and opens like a palm; and comes down as rain. */
export function roars(wet: Wet): void {
  const { t, strokes, drops } = wet;
  if (t < T.roars) return;
  const from: P3 = [X, 4.4 + 4.3 + meetUp(t), Z];
  for (let i = 0; i < 120; i++) {
    const s = t - T.roars - 0.45 * odd(i, 50);
    if (s < 0 || s > 1.5) continue;
    const [a, out] = [odd(i, 51) * TAU, 1 + 2.6 * odd(i, 52)];
    const way: P3 = [Math.sin(a) * out, 6.6 - 0.9 * out + 1.3 * odd(i, 53), Math.cos(a) * out];
    const start: P3 = [from[0] + Math.sin(a) * 0.5 * odd(i, 54), from[1], from[2] + Math.cos(a) * 0.5 * odd(i, 54)];
    const torn = held(s / 1.1);
    const y = start[1] + way[1] * s - 0.5 * PULL * s * s;
    // What falls between its eye and the lens is spent before it is there: he is to be seen in it.
    const left = t >= C.face && Math.cos(a) < 0.3 ? smooth(from[1] - 0.1, from[1] + 0.7, y + (s < 0.3 ? 1 : 0)) : 1;
    if (left <= 0) continue;
    if (s < 1.15) arc(strokes, start, way, Math.max(0, s - 0.36), s, left * mix(0.065, 0.028, torn), odd(i, 55) > 0.55 ? WET.pale : odd(i, 55) > 0.2 ? WET.blue : WET.deep, 1, 2000 + i, 0.6);
    if (y > FLOOR && (t < C.stays || t >= C.face)) drops.add([start[0] + way[0] * s, y, start[2] + way[2] * s], left * (0.03 + 0.05 * odd(i, 56)), [way[0] * 0.15, 0.5 + 0.08 * Math.abs(way[1] - PULL * s), way[2] * 0.15], odd(i, 57));
  }
}
