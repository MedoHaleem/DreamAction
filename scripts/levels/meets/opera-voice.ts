import { HUSH as T } from "../../../src/levels/meets/opera";
import { hex } from "../../../src/ui/campaign/town/mesh";
import { LIGHT, odd, type Strokes, TAU, type V } from "../../arena/midnight/scene-strokes";
import { held, mix, smooth } from "./camera";

const PEARL = hex("#edeaff");
const VIOLET = hex("#a38aff");
const PINK = hex("#ff8dcb");
const ICE = hex("#9adfff");

/** Five curled ribbons of light. From above they trace a rose in the petals; from below they stand behind her like a ruff. */
function bloom(to: Strokes, t: number): void {
  const closes = smooth(T.above, T.opens, t);
  const open = smooth(T.opens, T.opens + 1.12, t);
  const wide = smooth(T.above - 0.55, T.above + 0.25, t) * (1 - smooth(T.opens + 1.34, T.jewel, t));
  const centre = 344 + 6 * closes;
  for (let arm = 0; arm < 5; arm++) {
    const point = (k: number): V => {
      const a = arm * TAU / 5 + k * 2.3 + closes * 3.8 + 0.53 + 1.8 * open;
      const r = 0.4 + k * mix(7.7, 2.2, closes) + open * (3 + 2.2 * k);
      const y = 0.31 + (1 - k) * closes * 2.3;
      return [Math.sin(a) * r, mix(y, 3.2 + Math.cos(a) * r, open), mix(centre + Math.cos(a) * r, 351.5, open)];
    };
    for (let i = 0; i < 21; i++) {
      const seed = arm * 21 + i;
      const at = i / 21;
      const width = (0.055 + 0.05 * odd(seed, 1)) * wide;
      to.add(point(at), point(at + 0.043), point(at + 0.086), width, i % 3 ? PINK : PEARL, 1.45, seed, LIGHT, 0.3);
    }
  }
}

/** Scalloped fan of arched lines behind the mask; the organ pipes pass through the spaces. */
function halo(to: Strokes, t: number): void {
  const after = t >= T.screams;
  const up = after ? smooth(T.hits, T.name, t) * (1 - smooth(T.name + 1, T.ends - 0.5, t)) : smooth(T.opens, T.opens + 1.4, t) * (1 - smooth(T.breath, T.still, t));
  if (!up) return;
  for (let line = 0; line < 5; line++) {
    const point = (a: number): V => {
      const r = 3.25 + line * 0.21 + (1 - up) * 1.8 + 0.34 * Math.cos(a * 12 + t * 1.1 + line * 0.25);
      return [Math.sin(a) * r, 3.74 + Math.cos(a) * r, 351.72 + 0.28 * Math.sin(4 * a + t)];
    };
    for (let i = 0; i < 44; i++) {
      const a = (i - 22) * 0.104;
      to.add(point(a), point(a + 0.086), point(a + 0.177), (line === 0 ? 0.079 : 0.052) * up, line % 2 ? VIOLET : line === 0 ? PEARL : PINK, 1.18, 110 + i + 44 * line, LIGHT, 0.48);
    }
  }
}

/** Bright slivers draw towards the throat, shortening to pinpoints before the sudden silence. */
function inhale(to: Strokes, t: number): void {
  const k = smooth(T.breath, T.still, t);
  const speed = 1 - smooth(T.still - 0.19, T.still, t);
  for (let i = 0; i < 118; i++) {
    const turn = odd(i, 2) * TAU + 1.08 * k;
    const where = (odd(i, 3) + k * (0.94 + 0.4 * odd(i, 4))) % 1;
    const point = (u: number): V => {
      const r = 0.52 + u * (1.85 + odd(i, 5) * 3.7);
      return [Math.cos(turn + u) * r, 4.13 + Math.sin(turn + u) * r * 0.77, 349.12 - 4.5 * u];
    };
    const length = (0.012 + speed * 0.24) * (0.5 + odd(i, 6));
    const width = 0.055 * Math.min(1, where * 5, (1 - where) * 5);
    to.add(point(where), point(where + length * 0.5), point(where + length), width, i % 3 ? ICE : PINK, 1.48, 350 + i, LIGHT, 0.28);
  }
}

/** Each pulse starts as a ring at the lips. It spreads into a fluted shell and runs out across the boards. */
function voice(to: Strokes, t: number): void {
  const age = t - T.screams;
  for (let wave = 0; wave < 5; wave++) {
    const s = age - 0.115 * wave;
    if (s < 0 || s > 1.28) continue;
    const r = 0.16 + 6.5 * s;
    const z = 348.76 - 10.3 * s / (T.hits - T.screams);
    const y = 3.69 - 2.18 * s;
    const life = (1 - smooth(0.79, 1.28, s)) * (1 - 0.1 * wave);
    const point = (a: number): V => {
      const radius = r * (1 + 0.076 * Math.sin(12 * a + 15 * s) + 0.023 * Math.cos(31 * a - 42 * s));
      const high = y + radius * Math.sin(a);
      return [radius * Math.cos(a), Math.max(0.05, high), z + 0.17 * radius * Math.sin(7 * a + 6 * s) - 0.45 * Math.min(0, high)];
    };
    for (let i = 0; i < 64; i++) {
      const seed = wave * 64 + i;
      const a = (i + 0.4 * odd(seed, 7)) * TAU / 64;
      const width = life * (0.045 + 0.11 * held(s * 2)) * (0.5 + odd(seed, 8));
      to.add(point(a), point(a + 0.085), point(a + 0.17), width, wave === 0 ? PEARL : wave % 2 ? VIOLET : ICE, wave ? 1.2 : 1.95, 490 + seed, LIGHT, 0.45);
    }
  }
  // The downstage rush lifts dust and cuts two bright wakes past his boots.
  for (let i = 0; i < 130; i++) {
    const s = age - 0.3 - odd(i, 9) * 0.84;
    if (s < 0 || s > 1.08) continue;
    const far = 0.5 + 6.2 * odd(i, 10);
    const x = (i % 2 ? -1 : 1) * far;
    const z = 345 - s * (11 + odd(i, 11) * 8);
    const y = 0.07 + (0.1 + odd(i, 12) ** 2) * Math.sin(s * 2.9);
    const wide = (0.024 + 0.055 * odd(i, 13)) * Math.sin(s * 2.9);
    to.add([x, y, z], [x * 1.1, y + 0.24, z - 1.15], [x * 1.16, y, z - 2.7], wide, i % 4 ? ICE : PINK, 1.5, 820 + i, LIGHT, 0.32);
  }
}

export function paint(to: Strokes, t: number): void {
  if (t >= T.above && t < T.jewel) bloom(to, t);
  if (t >= T.opens) halo(to, t);
  if (t >= T.breath && t < T.screams) inhale(to, t);
  if (t >= T.screams && t < T.screams + 2.22) voice(to, t);
}
