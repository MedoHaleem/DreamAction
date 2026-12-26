import type { V3 } from "../../../src/arena/fight";
import type { Cast } from "../../../src/arena/spells";
import { TUNE } from "../../../src/arena/fight";
import { random } from "../../../src/ui/campaign/town/mesh";
import { hourAt, keysFor, passes, smooth, TURN, wavesAt, worldAt } from "./sight-pose";
import { AMBER, GOLD, mixed, PALE, type Rgb, SPINE, type Strokes } from "./sight-shape";

/**
 * The floor of the arena is laid out like the face of a clock, and Lucid Sight lights it up: numerals and minutes that go out
 * as the hand of light passes them, and slow ripples of time. XII is the hour he looked towards when he played the card.
 */

const { cos, floor, hypot, max, min, PI, round, sin } = Math;
/** The joints between the rings of stones that carry the numerals and the minutes; see `floor.ts`. */
const [INNER, OUTER] = [5.4, 7.6];
const HAND = 9.4;
const EDGE = TUNE.floor - 0.6;
/** Spent hours stay as burnt marks. */
const SPENT: Rgb = [0.15, 0.06, 0.36];
/** Ripples: teal and violet light on their crests, and a shadow behind them. */
const CRESTS: readonly Rgb[] = [[0.3, 0.66, 1], [0.52, 0.44, 1.12], [0.4, 0.55, 1.1]];
const TROUGH: Rgb = [0.13, 0.1, 0.4];

/** The way of an hour from the middle, 0..12, clockwise as seen from above. */
export const hourTurn = ({ heading }: Pick<Cast, "heading">, hour: number): number => (round((heading / TURN) * 12) - hour) * (TURN / 12);

type Spot = readonly [x: number, z: number];
type Bar = readonly [u0: number, v0: number, u1: number, v1: number, half: number];
const LETTERS: Record<string, { wide: number; bars: readonly Bar[] }> = {
  I: { wide: 0.2, bars: [[0.1, 0, 0.1, 1, 0.055]] },
  V: { wide: 0.56, bars: [[0.03, 1, 0.3, 0, 0.065], [0.53, 1, 0.3, 0, 0.035]] },
  X: { wide: 0.56, bars: [[0.03, 1, 0.53, 0, 0.065], [0.53, 1, 0.03, 0, 0.035]] },
};
/** The strokes of one numeral, 1 high, its middle at u = 0. */
export function numeral(word: string): readonly Bar[] {
  const wide = [...word].reduce((sum, letter) => sum + LETTERS[letter]!.wide, 0);
  let left = -wide / 2;
  const bars = [...word].flatMap((letter) => {
    const { wide: own, bars } = LETTERS[letter]!;
    const here = left;
    left += own;
    return bars.map(([a, b, c, d, half]): Bar => [a + here, b, c + here, d, half]);
  });
  return [...bars, [-wide / 2 - 0.08, 0, wide / 2 + 0.08, 0.02, 0.028], [-wide / 2 - 0.08, 1, wide / 2 + 0.08, 0.98, 0.028]];
}
const WORDS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export function createDial(): (out: Strokes, cast: Cast, eye: V3, hero: { x: number; z: number }, duration?: number, upgraded?: boolean) => void {
  const next = random(12);
  const numerals = WORDS.flatMap((word, i) => numeral(word).map((bar) => ({ hour: i + 1, bar, seed: next(), bend: (next() - 0.5) * 0.9 })));
  const minutes = Array.from({ length: 60 }, (_, i) => ({ hour: (i + 1) / 5, long: i % 5 === 4 ? 0.34 : 0.13 + 0.05 * next(), seed: next() }));
  const joints = [{ r: OUTER, count: 48, half: 0.045 }, { r: INNER, count: 34, half: 0.032 }].flatMap(({ r, count, half }) => Array.from({ length: count }, (_, i) => ({
    r: r + (next() - 0.5) * 0.09, hour: ((i + 0.5 + (next() - 0.5) * 0.4) / count) * 12, reach: (PI / count) * (0.75 + 0.45 * next()), half: half * (0.6 + 0.8 * next()), seed: next(),
  })));
  const hub = Array.from({ length: 27 }, (_, i) => ({ arm: i % 3, k: (floor(i / 3) + 0.6 * next()) / 9, seed: next() }));
  const ripples = Array.from({ length: 5 }, (_, n) => Array.from({ length: 40 }, (_, i) => ({
    n, a: ((i + next() * 0.7) / 40) * TURN, reach: (PI / 40) * (1 + 1.6 * next()), off: (next() - 0.5) * 0.2, half: 0.016 + 0.028 * next(), dark: i % 3 === 0, seed: next(),
  }))).flat();
  const glow = Array.from({ length: 30 }, () => ({ r: 1.7 + 7.4 * Math.sqrt(next()), back: next() ** 1.4, reach: 0.07 + 0.09 * next(), seed: next() }));
  const blade = [
    { from: 0.5, to: 4.4, off: 0, half: 0.06 }, { from: 2.6, to: HAND, off: 0, half: 0.1 }, { from: 1.4, to: 6.4, off: 0.13, half: 0.036 }, { from: 2.1, to: 7.6, off: -0.13, half: 0.034 },
    { from: 4.2, to: 8.7, off: 0.24, half: 0.024 }, { from: 0.9, to: 4.6, off: -0.23, half: 0.022 }, { from: 3.1, to: 5.7, off: 0.34, half: 0.016 },
  ].map((one) => ({ ...one, seed: next() }));

  return (out, cast, eye, hero, duration = 5, upgraded = false) => {
    const K = keysFor(duration);
    const { t } = cast;
    if (t <= K.wave || t >= K.gone) return;
    const hour = hourAt(t, duration);
    const now = worldAt(t, duration);
    const back = wavesAt(cast, hero, duration)[1].radius;
    const ends = smooth(K.ends, K.ends + 0.1, t);
    /** The wave out lights a place on the floor, and the wave in puts it out. */
    const live = (x: number, z: number): number => {
      if (hypot(x, z) > EDGE) return 0;
      const age = t - passes(hypot(x - cast.x, z - cast.z));
      return age <= 0 ? 0 : smooth(0, 0.16, age) * (1 - ends * smooth(-0.6, 1, hypot(x - hero.x, z - hero.z) - back));
    };
    /** Further away he sees the floor from nearly its edge: strokes that lie across his view are laid on broader there. */
    const flat = (x: number, z: number, nx: number, nz: number): number => {
      const [ex, ez] = [x - eye[0], z - eye[2]];
      const far = hypot(ex, ez) || 1;
      return 1 + 1.5 * smooth(4, 14, far) * ((ex * nx + ez * nz) / far) ** 2;
    };
    const arc = (r: number, a: number, reach: number, half: number, color: Rgb, light: number, seed: number, y = 0.035): void => {
      const [s, c] = [sin(a), cos(a)];
      const own = half * live(s * r, c * r) * flat(s * r, c * r, s, c);
      if (own < 0.003) return;
      const long = r * reach;
      out.add([s * r, y + seed * 0.012, c * r], [c * long, 0, -s * long], [s * own, 0, c * own], (-long * long) / (2 * r * own), color, light, seed, SPINE, 0.6);
    };
    /** A straight stroke that lies on the floor: `u` is to the right of one who stands in the middle and looks at `turn`, `v` away from him. */
    const bar = (turn: number, [u0, v0, u1, v1, half]: Bar, bend: number, color: Rgb, light: number, seed: number, y = 0.045): void => {
      const [s, c] = [sin(turn), cos(turn)];
      const [u, v, du, dv] = [(u0 + u1) / 2, (v0 + v1) / 2, (u1 - u0) / 2, (v1 - v0) / 2];
      const [x, z] = [s * v - c * u, c * v + s * u];
      const long = hypot(du, dv) || 1;
      const own = half * live(x, z) * flat(x, z, (s * du + c * dv) / long, (c * du - s * dv) / long);
      if (own < 0.003) return;
      const [nu, nv] = [(-dv / long) * own, (du / long) * own];
      out.add([x, y + seed * 0.012, z], [s * dv - c * du, 0, c * dv + s * du], [s * nv - c * nu, 0, c * nv + s * nu], bend, color, light, seed, SPINE, 0.5);
    };
    /** Gold until the hand has passed: then it flares up a little and burns down. */
    const spent = (at: number): number => smooth(at - 0.02, at + 0.45, hour);
    const flare = (at: number): number => smooth(at - 0.35, at, hour) * (1 - spent(at));

    for (const { n, a, reach, off, half, dark, seed } of ripples) {
      const r = 1.9 + ((n * 2.6 + now * 1.9) % 13);
      const thin = smooth(1.9, 3.4, r) * (1 - smooth(11, 13, r));
      if (thin < 0.05) continue;
      const wavy = r + off + 0.09 * sin(a * 5 + n * 2);
      arc(dark ? wavy - 0.13 : wavy, a, min(reach, 1.8 / r), half * thin * (dark ? 1.5 : 1), dark ? TROUGH : CRESTS[floor(seed * 3)]!, dark ? 0.9 : 0.75 + 0.3 * seed, seed, 0.02);
    }
    for (const { r, hour: at, reach, half, seed } of joints) {
      const k = spent(at);
      arc(r, hourTurn(cast, at), reach, half * (1 - 0.25 * k) * (1 + 0.5 * flare(at)), mixed(seed > 0.5 ? GOLD : AMBER, SPENT, k), 0.85, seed);
    }
    for (const { hour: at, long, seed } of minutes) {
      const k = spent(at);
      bar(hourTurn(cast, at), [0, OUTER + 0.16, 0, OUTER + 0.16 + long * 2, long > 0.3 ? 0.05 : 0.034], 0, mixed(GOLD, SPENT, k), 0.9 + 0.3 * flare(at), seed);
    }
    for (const { hour: at, bar: [u0, v0, u1, v1, half], seed, bend } of numerals) {
      const k = spent(at);
      const [wide, high, foot] = [1.42, 1.66, INNER + 0.27];
      bar(hourTurn(cast, at), [u0 * wide, foot + v0 * high, u1 * wide, foot + v1 * high, half * 1.5 * (1 - 0.2 * k) * (1 + 0.25 * flare(at))], bend, mixed(mixed(GOLD, AMBER, seed * 0.45), SPENT, k), 0.85 + 0.25 * flare(at), seed);
    }

    if (upgraded) {
      // Extra outer celestial zenith ring around the floor clock dial.
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * TURN - now * 0.25;
        arc(OUTER + 1.55, a, (PI / 36) * 1.1, 0.055, i % 3 === 0 ? PALE : GOLD, 1.15, (i * 0.37) % 1, 0.042);
      }
    }

    // The hand shoots out of the middle as the eye is flung open. When time comes back it is swept once around.
    const grown = smooth(K.flung - 0.05, K.flung + 0.14, t);
    if (grown <= 0) return;
    const whirl = t > K.ends ? 9 * ((t - K.ends) / (K.gone - K.ends)) ** 2 : 0;
    const way = hourTurn(cast, hour + whirl);
    // Where it sweeps past close to his eye it is thin, or it would fill the picture.
    const [ws, wc] = [sin(way), cos(way)];
    const along = max(0, min(HAND, eye[0] * ws + eye[2] * wc));
    const calm = 0.4 + 0.6 * smooth(0.5, 4, hypot(eye[0] - ws * along, eye[2] - wc * along));
    for (const { from, to, off, half, seed } of blade) bar(way, [off, from * grown, off * 0.3, to * grown, half * grown * calm], 0, off ? GOLD : PALE, 1, seed, 0.075);
    // A crescent near its tip, open towards the edge.
    for (const side of [-1, 1]) bar(way, [side * 0.08, 5.9 * grown, side * 0.46, 7 * grown, 0.06 * grown * calm], side * 3, PALE, 0.95, 0.4 + side * 0.1, 0.075);
    for (const { r, back: late, reach, seed } of glow) {
      const fan = 0.05 + late * 0.62 * smooth(K.flung, 1.9, t);
      arc(r * grown, way + fan, reach, (0.05 + 0.03 * seed) * (1 - late) * grown, mixed(GOLD, mixed(AMBER, [0.42, 0.2, 0.72], smooth(0.3, 0.8, late)), smooth(0, 0.35, late)), 0.9, seed, 0.055);
    }
    // Where it is fixed a small galaxy turns with it, as in the pupil of the eye.
    for (const { arm, k, seed } of hub) {
      const [p, m, q] = [-0.1, 0, 0.1].map((by) => {
        const r = (0.1 + 1.05 * max(0, k + by)) * grown;
        const a = way - (arm / 3) * TURN + 1.9 * Math.log(r + 0.3);
        return [sin(a) * r, cos(a) * r] as const;
      }) as [Spot, Spot, Spot];
      const [dx, dz] = [(q[0] - p[0]) / 2, (q[1] - p[1]) / 2];
      const long = hypot(dx, dz) || 1;
      const half = (0.036 - 0.02 * k) * (0.6 + 0.6 * seed) * grown * live(...m);
      if (half < 0.003) continue;
      const [nx, nz] = [-dz / long, dx / long];
      out.add([m[0], 0.06 + seed * 0.012, m[1]], [dx, 0, dz], [nx * half, 0, nz * half], (((p[0] + q[0]) / 2 - m[0]) * nx + ((p[1] + q[1]) / 2 - m[1]) * nz) / half, mixed(GOLD, AMBER, k * 0.7 + 0.3 * seed), 0.9, seed, SPINE, 0.6);
    }
  };
}
