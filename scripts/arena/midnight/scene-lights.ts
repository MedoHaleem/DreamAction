import type { Block } from "../../../src/arena/fight";
import { MIDNIGHT } from "../../../src/arena/waves";
import { marionette } from "../creatures/marionette";
import { Rig, strike } from "../creatures/rig";
import { held, mix, smooth, soft, struck } from "./scene-cameras";
import { GREAT } from "./clock";
import { AHEAD, windAt } from "./scene-hero";
import { cloudAt } from "./scene-storm";
import { add, along, DUST, LIGHT, odd, PAINTS as P, STRING, type Strokes, TAU, type V } from "./scene-strokes";

/** What midnight is lit and torn by, laid down in strokes: the hours in the floor, the wind, the red strings, and the landing. */

const { strikes: S, opens, rises, lands, ends } = MIDNIGHT;
/** Everything has burnt down by the time he has his weapon up. */
const fades = (t: number): number => 1 - smooth(ends - 0.62, ends - 0.04, t);

// ---------- The hours in the floor ----------

/** Which way the hour lies, 1 to 12: twelve towards the great clock, and round as on a dial that one looks down on. */
export const hourAt = (hour: number): number => (-hour / 12) * TAU;
const onFloor = (turn: number, r: number, y: number): V => [Math.sin(turn) * r, y, Math.cos(turn) * r];
/** Seconds since that hour was struck; null before. */
export const litFor = (hour: number, t: number): number | null => (t < S[hour - 1]! ? null : t - S[hour - 1]!);

/** The hours as the great dial writes them. */
const NUMERALS = ["I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"] as const;
/** The bars of every numeral, from the middle of its foot: across to the right of whoever stands inside and reads it, and outwards. */
export const BARS = NUMERALS.map((word): readonly (readonly [number, number, number, number])[] => {
  const wide = (letter: string): number => (letter === "I" ? 0.46 : 0.98);
  let x = -[...word].reduce((sum, letter) => sum + wide(letter), 0) / 2;
  const ends_ = -x;
  const bars = [...word].flatMap((letter): [number, number, number, number][] => {
    const m = (x += wide(letter)) - wide(letter) / 2;
    if (letter === "I") return [[m, 0, m, 2.2]];
    return letter === "V" ? [[m - 0.36, 2.2, m, 0], [m + 0.36, 2.2, m, 0]] : [[m - 0.36, 2.2, m + 0.36, 0], [m + 0.36, 2.2, m - 0.36, 0]];
  });
  return [...bars, [-ends_ + 0.04, 0, ends_ - 0.04, 0], [-ends_ + 0.04, 2.2, ends_ - 0.04, 2.2]];
});
const FOOT = 9.75;
/** A place on the floor by an hour: `across` to the right of whoever looks outwards, `r` from the middle. */
const byHour = (turn: number, across: number, r: number, y: number): V => [Math.sin(turn) * r - Math.cos(turn) * across, y, Math.cos(turn) * r + Math.sin(turn) * across];

function hours(to: Strokes, t: number, clock: number): void {
  const still = fades(t);
  if (still <= 0) return;
  // In the held breath the fires duck.
  const ducks = 1 - 0.68 * smooth(S[10] + 0.05, S[10] + 0.4, t) * (1 - smooth(opens, opens + 0.05, t));
  // At twelve all of them burn up once more, and in red: midnight is not his hour.
  const burns = t < opens ? 0 : 1;
  const flares = burns * (Math.exp(-(t - opens) * 3) + 1.2 * Math.exp(-(((t - lands - 0.08) / 0.16) ** 2)));
  const written = smooth(S[0] + 0.1, S[1], t) * still;
  // The track of the dial, on which the numerals stand.
  for (let i = 0; i < 48; i++) {
    const [turn, reached] = [((i + 0.5) / 48) * -TAU, handAt(t).hour * 4 > i];
    const at = (on: number): V => onFloor(turn + on, 9.3, 0.02);
    to.add(at(0.056), onFloor(turn, 9.31, 0.02), at(-0.056), (i % 4 ? 0.06 : 0.1) * written, reached ? (burns ? P.ember : P.gold) : P.bronze, reached ? 1 : 0.45, i * 3 + 9, LIGHT, 0.9, true);
  }
  for (let hour = 1; hour <= 12; hour++) {
    const since = litFor(hour, t);
    const turn = hourAt(hour);
    const fresh = since === null ? 0 : Math.exp(-since * 5) + flares;
    const [main, core] = burns ? [P.ember, P.hot] : [P.gold, P.pale];
    // Its numeral stands dimly in the stone, and burns once it has been struck.
    BARS[hour - 1]!.forEach(([x0, y0, x1, y1], i) => {
      const seed = hour * 17 + i;
      const serif = i >= BARS[hour - 1]!.length - 2;
      const lie = (k: number, y: number): V => byHour(turn, mix(x0, x1, k), FOOT + mix(y0, y1, k), y);
      const wide = (serif ? 0.1 : 0.155) * written;
      if (since === null) {
        to.add(lie(-0.03, 0.03), lie(0.5, 0.03), lie(1.03, 0.03), wide * 0.8, P.bronze, 0.5, seed, LIGHT, 0.9, true);
        return;
      }
      const lit = smooth(0, 0.07, since);
      to.add(lie(-0.04, 0.034), lie(0.5, 0.034), lie(1.04, 0.034), wide * (1 + 0.35 * fresh), main, 1.15 + 1.1 * fresh * lit + 0.1 * Math.sin(clock * 6 + seed), seed, LIGHT, 0.9, true);
      if (!serif) to.add(lie(0.05, 0.05), lie(0.5, 0.05), lie(0.95, 0.05), wide * 0.42 * lit, core, 1.5 + 1.2 * fresh, seed + 5, LIGHT, 0.8, true);
    });
    if (since === null) continue;
    // Its light lies around it on the stones in broken rings, as around a star in the sky.
    if (t < rises) for (let i = 0; i < 20; i++) {
      const seed = hour * 20 + i;
      const outer = i >= 8;
      const [way, r, half] = outer ? [((i - 8) / 12) * TAU + 0.2, 2.25, 0.17] : [(i / 8) * TAU, 1.65, 0.25];
      const lie = (k: number, far = r): V => byHour(turn, Math.sin(way + k) * far, Math.min(13.3, FOOT + 1.1 + Math.cos(way + k) * far), 0.016 + i * 0.001);
      to.add(lie(-half), lie(0, r * 1.03), lie(half), (outer ? 0.07 : 0.1) * (0.8 + 0.4 * odd(seed, 3)) * still * ducks * smooth(outer ? 0.05 : 0, 0.16, since), burns ? P.crimson : outer ? P.umber : P.honey, (outer ? 0.65 : 0.8) + 0.8 * fresh, seed, LIGHT, 0.8, true);
    }
    // Light stands up out of it like a low fire, and leaps as the bell strikes.
    const big = hour % 3 === 0 ? 1.35 : 1;
    const high = (0.8 + 2.7 * fresh) * big * still * ducks;
    for (let i = 0; i < 6; i++) {
      const seed = hour * 40 + i;
      const flicker = 0.65 + 0.35 * Math.sin(clock * (8 + 5 * odd(seed, 1)) + seed);
      const foot = onFloor(turn + (odd(seed, 2) - 0.5) * 0.15, 12.3 + 1.1 * odd(seed, 3), 0.05);
      const tall = high * (0.45 + 0.75 * odd(seed, 4)) * flicker;
      const lean = 0.25 * windAt(t) * tall * (odd(seed, 6) - 0.2);
      to.add(foot, add(foot, [0.1 * Math.sin(seed), tall * 0.55, -lean * 0.3]), add(foot, [0.06 * Math.sin(seed * 2 + clock * 3), tall, -lean]), (0.075 + 0.06 * odd(seed, 5) + 0.07 * fresh) * still * smooth(0, 0.06, since), i % 3 ? main : core, 1.1 + 0.6 * fresh, seed, LIGHT, 0.2);
    }
    // And the rim takes fire up to the next hour.
    for (let i = 0; i < 6; i++) {
      const seed = hour * 60 + i;
      const at = turn + ((i + 0.5) / 6) * (TAU / 12);
      const lit = smooth(i * 0.02, i * 0.02 + 0.08, since);
      const half = 0.038 * lit;
      to.add(onFloor(at + half, 13.6, 0.24), onFloor(at, 13.6 * 1.0006, 0.24), onFloor(at - half, 13.6, 0.24), 0.16 * lit * still, i % 2 ? main : core, 1 + 0.8 * fresh, seed, LIGHT, 0.8, true);
    }
  }
}

/** Which way the hand of light points, as an hour, and how fresh its last stroke is. It sweeps on just before the bell, and slams. */
export function handAt(t: number): { hour: number; fresh: number } {
  const done = S.filter((when) => when <= t).length;
  const next = S[done];
  const sweep = next === undefined ? 0 : held(1 - (next - t) / 0.24) ** 3;
  return { hour: done + sweep, fresh: done ? Math.exp(-(t - S[done - 1]!) * 5) : 0 };
}

/** He is what the hand of the floor turns about, and his shadow falls away from the light. */
function handAndShadow(to: Strokes, t: number, { x, z }: { x: number; z: number }): void {
  const above = t >= S[2] && t < S[4];
  const { hour, fresh } = handAt(t);
  const much = smooth(S[0], S[0] + 0.1, t) * fades(t);
  if (much <= 0) return;
  const me: V = [x, 0, z + AHEAD * (t < lands ? 1 : 0)];
  const goal = onFloor(hourAt(hour), 9.4, 0);
  const [dx, dz] = above ? [goal[0] - me[0], goal[2] - me[2]] : [GREAT.x - me[0], GREAT.z - me[2]];
  const long = Math.hypot(dx, dz);
  const [ux, uz] = [dx / long, dz / long];
  const lie = (ahead: number, aside: number, y: number): V => [me[0] + ux * ahead + uz * aside, y, me[2] + uz * ahead - ux * aside];
  if (above) {
    for (let i = 0; i < 6; i++) {
      const [a, b] = [0.8 + ((long - 0.8) * i) / 6, 0.8 + ((long - 0.8) * (i + 1.35)) / 6];
      // Like the hands of the dial it is broadest a third of the way out.
      const wide = 0.13 + 0.3 * Math.exp(-(((i - 1.6) / 1.5) ** 2));
      to.add(lie(a, 0, 0.06 + i * 0.002), lie((a + b) / 2, 0.03 * Math.sin(i * 3), 0.06 + i * 0.002), lie(Math.min(b, long), 0, 0.06 + i * 0.002), wide * (0.7 + 0.5 * fresh), P.gold, 1 + 1.3 * fresh, i * 5 + 3, LIGHT, 0.85, true);
      to.add(lie(a + 0.1, 0.03, 0.08), lie((a + b) / 2, 0, 0.08), lie(Math.min(b, long) - 0.1, 0, 0.08), wide * 0.36, P.pale, 1.5 + 1.4 * fresh, i * 5 + 4, LIGHT, 0.8, true);
    }
  }
  // Legs, coat, shoulders, hat: longer than he is.
  const dark = (above ? 1 : smooth(S[4], S[10], t)) * much;
  const [reach, slim] = above ? [1, 1] : [0.92, 0.72];
  for (const [from, till, wide, aside, seed] of [[0.1, 1.9, 0.15, -0.16, 1], [0.1, 1.9, 0.15, 0.16, 2], [1.2, 3.7, 0.42, 0.04, 3], [1.4, 4, 0.36, -0.1, 4], [3.6, 4.6, 0.34, 0, 5], [4.35, 4.85, 0.44, 0, 6], [4.6, 5.3, 0.24, 0, 7]] as const) {
    to.add(lie(-from * reach, aside, 0.022 + seed * 0.001), lie((-(from + till) / 2) * reach, aside * 1.1, 0.022 + seed * 0.001), lie(-till * reach, aside, 0.022 + seed * 0.001), wide * slim * dark, P.shade, 0, seed, DUST, 1, true);
  }
}

/** Seen from above the stones lie in the dark, in great strokes that go round with the dial: gold and shadow stand out from them. */
function night(to: Strokes, t: number): void {
  if (t < S[2] || t >= S[4]) return;
  for (let i = 0; i < 230; i++) {
    // Thick on the rim and between him and the track; the numerals stand on bare stone.
    const inside = i < 150;
    const r = inside ? 6 + 3 * odd(i, 81) ** 0.7 : 12.35 + 1.1 * odd(i, 81);
    const turn = odd(i, 82) * TAU - 0.05 * (t - S[2]);
    const half = (0.6 + 0.75 * odd(i, 83)) / r;
    const at = (on: number, out: number): V => onFloor(turn + on, r + out, 0.011 + 0.00002 * i);
    to.add(at(half, 0.1), at(0, r * half * half * 0.5), at(-half, -0.12), 0.13 + 0.15 * odd(i, 84), [P.dusk, P.shade, P.dusk, P.slate, P.dusk][i % 5]!, 0, i, DUST, 0.7, true);
  }
}

/** In the held breath everything that flew hangs still in the air: not one of them moves. */
function hush(to: Strokes, t: number): void {
  if (t < S[10] || t >= opens) return;
  const lit = smooth(S[10] + 0.12, S[10] + 0.4, t);
  for (let i = 0; i < 46; i++) {
    const far = odd(i, 61);
    const z = -21 + 30 * far;
    const at: V = [(odd(i, 62) - 0.5) * (5 + 34 * far), 0.5 + (1.2 + 13 * far) * odd(i, 63) ** 1.3, z];
    const [way, long] = [odd(i, 64) * TAU, (0.03 + 0.012 * (z + 26)) * (0.4 + 0.6 * odd(i, 65))];
    const lean: V = [Math.cos(way) * long, Math.sin(way) * long, 0];
    to.add(add(at, lean, -1), add(at, [lean[1] * 0.2, -lean[0] * 0.2, 0]), add(at, lean), long * 0.27 * lit, i % 4 ? P.honey : P.pale, 1.1, i + 700, LIGHT, 0.6);
  }
}

/** The twelfth stroke runs over the floor as a wave of red light, under him and under whoever watches. */
function wave(to: Strokes, t: number): void {
  const since = t - opens;
  if (since < 0 || since > 0.6) return;
  for (let k = 0; k < 3; k++) {
    const z = 13 - 46 * (since - 0.07 * k);
    const reach = Math.sqrt(Math.max(0, 13.4 ** 2 - z * z));
    if (reach < 1) continue;
    for (let i = 0; i < 9; i++) {
      const x = ((i + 0.5) / 9 - 0.5) * 2 * reach;
      const half = (reach / 9) * (0.8 + 0.5 * odd(k * 9 + i, 71));
      const bow = (at: number): V => [at, 0.05 + 0.004 * k, z - 0.02 * at * at + 0.5 * odd(k * 9 + i, 72)];
      to.add(bow(x - half), bow(x), bow(x + half), (0.34 - 0.09 * k) * (0.6 + 0.6 * odd(k * 9 + i, 73)), [P.pale, P.hot, P.crimson][k]!, 1.9 - 0.4 * k, i + k * 9 + 800, LIGHT, 0.8, true);
    }
  }
}

// ---------- What the clock throws on them ----------

/** A low bank of light behind the far edge, before which he and the posts stand dark, and its glitter on the floor, which leads up to him. */
function glare(to: Strokes, t: number, clock: number): void {
  const bell = struck(t);
  const breath = smooth(S[10] + 0.05, S[10] + 0.45, t) * (1 - smooth(opens, opens + 0.06, t));
  const much = smooth(S[0] - 0.02, S[0] + 0.08, t) * fades(t) * (t < opens ? 0.62 + 0.38 * smooth(S[0], S[10], t) : 1);
  if (much <= 0) return;
  const red = smooth(S[7], opens, t);
  const glow = (0.62 + 0.75 * bell) * (1 - 0.4 * breath);
  for (let i = 0; i < 120; i++) {
    const turn = (odd(i, 1) + odd(i, 8) - 1) * 0.72;
    const up = odd(i, 2) ** 1.7;
    const thin = 1 - (turn / 0.76) ** 2;
    const r = 15.3 + 2.4 * up + 0.3 * odd(i, 4);
    const half = (0.05 + 0.045 * odd(i, 3)) * (1 - 0.35 * up);
    const at = (on: number, rise: number): V => onFloor(turn + on + 0.012 * Math.sin(clock * 0.6 + i * 2), r, -0.75 + 3.3 * up * thin * (0.85 + 0.3 * bell) + rise);
    const low = 1 - up;
    const color = low > 0.86 ? (red > 0.6 ? P.hot : P.pale) : low > 0.6 ? (odd(i, 6) < red ? P.ember : P.gold) : odd(i, 6) < red ? P.crimson : low > 0.3 ? P.honey : P.ember;
    to.add(at(half, 0), at(0, 0.16 * (odd(i, 7) - 0.5)), at(-half, 0.05), (0.15 + 0.16 * odd(i, 5)) * much * (0.4 + 0.6 * thin) * (0.55 + 0.45 * low), color, glow * (0.7 + 0.6 * low), i * 3 + 1, LIGHT, 0.6);
  }
  if (t < S[2] || t >= S[4]) for (let i = 0; i < 46; i++) {
    const far = odd(i, 11);
    const z = 13.2 - 14.5 * far;
    const wide = 0.5 + 2.6 * (1 - far);
    const x = (odd(i, 12) - 0.5) * 2 * wide;
    const long = 0.35 + 0.7 * odd(i, 13);
    const twinkle = 0.55 + 0.45 * Math.sin(clock * (3 + 4 * odd(i, 14)) + i * 5);
    to.add([x - long, 0.026 + i * 0.0002, z], [x, 0.026 + i * 0.0002, z + 0.12 * Math.sin(i)], [x + long, 0.026 + i * 0.0002, z + 0.05], (0.05 + 0.08 * odd(i, 15)) * much * twinkle, odd(i, 16) < red ? P.ember : i % 3 ? P.honey : P.gold, glow * (1.1 - 0.5 * far), i * 7 + 2, LIGHT, 0.6, true);
  }
}

// ---------- The wind ----------

function wind(to: Strokes, t: number, clock: number): void {
  const much = windAt(t) * fades(t);
  if (much < 0.05) return;
  for (let i = 0; i < 26; i++) {
    const per = 1.1 + 0.8 * odd(i, 1);
    const run = clock / per + odd(i, 2);
    const [n, k] = [Math.floor(run), run - Math.floor(run)];
    const seed = i * 31 + (n % 97);
    // Out from the clock over the floor, and drawn into the whirl.
    const x = (odd(seed, 3) - 0.5) * 24;
    const y = 0.12 + 3.2 * odd(seed, 4) ** 2;
    const at = (u: number): V => {
      const z = 16 - 34 * u;
      const curl = 0.9 * Math.sin(u * 5 + seed);
      return [x + curl + 1.6 * u * Math.sin(seed), y + 0.25 * Math.sin(u * 7 + seed * 2), z];
    };
    const wide = 0.034 * much * Math.sin(Math.PI * k);
    to.add(at(k), at(k + 0.045), at(k + 0.09), wide * (t < opens ? 1 : 0.7), t >= opens ? (i % 3 ? P.crimson : P.rose) : i % 4 ? P.wind : P.lilac, t < opens ? 0.62 : 0.9, seed, LIGHT, 0.4);
  }
}

// ---------- The strings ----------

export const STRINGS = 46;
/** Seconds that a string is in the air. */
const FLIES = 0.3;
/** When each leaves the heart, and where in the clouds it catches. The first few go straight over whoever watches. */
export function stringOf(i: number): { leaves: number; end: V } {
  const turn = i < 10 ? Math.PI + (odd(i, 1) - 0.5) * 1.1 : odd(i, 1) * TAU;
  const r = i < 10 ? 6 + 6 * odd(i, 2) : 1.4 + 9.5 * odd(i, 2) ** 0.8;
  return { leaves: opens + 0.05 + 0.5 * (i / STRINGS) ** 0.8, end: [Math.sin(turn) * r, cloudAt(r, 1) + 0.6, Math.cos(turn) * r + 0.6] };
}
/** The jerks with which it is let down: at each of them the strings hum. */
const HAULS = [rises, rises + 0.55, rises + 1.2, rises + 1.95, lands] as const;
function strings(to: Strokes, t: number, heart: V): void {
  if (t < opens) return;
  const goes = smooth(ends - 0.75, ends - 0.12, t);
  const humming = HAULS.reduce((sum, when) => (t < when ? sum : sum + Math.exp(-(t - when) * 6)), 0);
  for (let i = 0; i < STRINGS; i++) {
    const { leaves, end } = stringOf(i);
    const since = t - leaves;
    if (since <= 0) continue;
    const head = held(since / FLIES);
    const caught = Math.max(0, since - FLIES);
    // Slack and whipping while it flies, taut with a hum once it has caught. At the end they are drawn back up into the clouds.
    const slack = 2.4 * (1 - 0.35 * head) * Math.exp(-caught * 9) * (head < 1 ? 1 : Math.cos(caught * 34));
    // The first ones swoop down over the floor, over him and over whoever watches, before they are pulled tight.
    const swoops = i < 10 ? (11 + 3 * odd(i, 8)) * Math.exp(-caught * 7) : 0;
    const hum = 0.12 * humming * Math.sin(t * 58 + i * 2);
    const [sx, sy] = [Math.sin(i * 2.4), Math.cos(i * 2.4) - 0.5];
    // They come from all round the heart, not out of its middle, so that it hangs there naked.
    const root: V = [heart[0] + 6 * Math.sin(i * 2.4), heart[1] + 6 * Math.cos(i * 2.4), heart[2]];
    const at = (s: number): V => {
      const u = head * mix(goes, 1, s * (1.6 - 0.6 * s));
      const p = along(root, end, u);
      const bow = Math.sin(Math.PI * held(u / Math.max(head, 0.01)));
      const whip = Math.sin(u * 13 - t * 26 + i) * 0.7 * Math.exp(-caught * 8);
      return [p[0] + (slack * sx + hum) * bow + whip * bow, p[1] + (slack * sy + hum * 0.6) * bow - swoops * Math.sin(Math.PI * u ** 4), p[2]];
    };
    const thick = (0.045 + 0.04 * odd(i, 3)) * (1 - 0.75 * goes) * (goes >= 1 ? 0 : 1);
    const glow = 1.05 + 1.1 * Math.exp(-caught * 4) + 0.45 * humming;
    const parts = 4;
    let from = at(0);
    for (let k = 0; k < parts; k++) {
      const [middle, next] = [at((k + 0.5) / parts), at((k + 1) / parts)];
      const bend: V = [2 * middle[0] - (from[0] + next[0]) / 2, 2 * middle[1] - (from[1] + next[1]) / 2, 2 * middle[2] - (from[2] + next[2]) / 2];
      to.add(from, bend, next, thick, i % 5 ? P.crimson : P.ember, glow, i * 7 + k, STRING);
      from = next;
    }
    if (head < 1) {
      const tail = along(root, end, Math.max(0, head - 0.07));
      to.add(tail, along(tail, from, 0.5), from, 0.1, P.hot, 2.2, i, LIGHT, 1.3);
    }
    // It strikes sparks out of the cloud.
    const burst = caught > 0 && caught < 0.3 ? caught / 0.3 : 0;
    if (burst > 0) for (let k = 0; k < 2; k++) {
      const way = odd(i * 3 + k, 5) * TAU;
      const out: V = [Math.cos(way) * 2.2, 0.8 * (odd(i, 6 + k) - 0.7), Math.sin(way) * 2.2];
      to.add(add(end, out, burst * 0.4), add(end, out, burst * 0.7), add(end, out, burst), 0.13 * (1 - burst), k ? P.ember : P.hot, 1.9, i * 9 + k, LIGHT, 0.4);
    }
  }
}

/** The strings that its cross hangs from, up into the hole in the clouds. */
const rig = new Rig(marionette.bones);
const CROSS = marionette.bones.find(({ name }) => name === "cross")!.at;
function hangs(to: Strokes, t: number, block: Block | null): void {
  if (!block || t < rises) return;
  const goes = soft(ends - 0.75, ends - 0.1, t);
  if (goes >= 1) return;
  strike(marionette, rig, { act: "rise", t: t - rises, time: t, seed: block.id, way: 0, speed: { ahead: 0, left: 0 } });
  const [sin, cos] = [Math.sin(block.heading), Math.cos(block.heading)];
  const humming = HAULS.reduce((sum, when) => (t < when ? sum : sum + Math.exp(-(t - when) * 5)), 0);
  for (let i = 0; i < 9; i++) {
    const own = rig.point("cross", [CROSS[0] + (i - 4) * 0.3, CROSS[1] + 0.12, CROSS[2] + (i % 2 ? 0.12 : -0.12)]);
    const foot: V = [block.x + own[0] * cos + own[2] * sin, own[1], block.z - own[0] * sin + own[2] * cos];
    const top: V = [block.x + (i - 4) * 0.42 * -cos, 19, block.z + 0.6 * Math.sin(i * 2)];
    const low = along(foot, top, goes);
    const hum = 0.05 * humming * Math.sin(t * 60 + i);
    to.add(low, add(along(low, top, 0.5), [hum, 0, hum]), top, 0.03 * (1 - 0.6 * goes), i % 3 ? P.crimson : P.ember, 1.3 + 0.6 * humming, i * 3, STRING);
  }
}

// ---------- The landing ----------

function landing(to: Strokes, t: number): void {
  const since = t - lands;
  if (since < 0) return;
  const { x, z } = MIDNIGHT.boss;
  const left = fades(t);
  // The floor cracks from where it lands out to every hour, and light comes through.
  for (let hour = 1; hour <= 12; hour++) {
    const goal = onFloor(hourAt(hour), 11.6, 0);
    const runs = held(since / 0.16);
    const point = (k: number): V => {
      const j = Math.sin(k * 9 + hour * 5) * 0.32 * Math.sin(Math.PI * k) + (odd(hour, Math.round(k * 6)) - 0.5) * 0.5 * (k > 0 && k < 1 ? 1 : 0);
      const [dx, dz] = [goal[0] - x, goal[2] - z];
      const l = Math.hypot(dx, dz);
      return [mix(x + (dx / l) * 0.7, goal[0], k) + (dz / l) * j, 0.03, mix(z + (dz / l) * 0.7, goal[2], k) - (dx / l) * j];
    };
    for (let i = 0; i < 6; i++) {
      const [a, b] = [i / 6, (i + 1) / 6];
      if (a > runs) break;
      const [from, next] = [point(a), point(b)];
      const wide = (0.17 - 0.012 * i) * left * (0.7 + 0.6 * odd(hour * 7 + i, 1));
      to.add(from, along(from, next, 0.5), next, wide, P.ember, 1.5 + 1.2 * Math.exp(-since * 6), hour * 9 + i, LIGHT, 0.9, true);
      to.add([from[0], 0.045, from[2]], along(from, next, 0.5), [next[0], 0.045, next[2]], wide * 0.42, P.pale, 2 + Math.exp(-since * 5), hour * 11 + i, LIGHT, 0.8, true);
    }
  }
  // A ring of light runs over the floor and off its edge.
  const runs = 1 + 15 * (1 - Math.exp(-since * 5));
  const shine = left * Math.exp(-since * 4.5);
  if (shine > 0.03) for (let i = 0; i < 48; i++) {
    const turn = (i / 48) * TAU + 0.1 * odd(i, 9);
    const r = runs * (0.94 + 0.12 * odd(i, 10));
    const at = (on: number): V => [x + Math.sin(turn + on) * r, 0.07, z + Math.cos(turn + on) * r];
    if (Math.hypot(at(0)[0], at(0)[2]) < 13.6) to.add(at(-0.075), at(0), at(0.075), 0.3 * shine * (0.6 + 0.8 * odd(i, 11)), i % 3 ? P.ember : P.pale, 1 + 1.6 * shine, i + 300, LIGHT, 0.7, true);
  }
  // Dust rolls out in a ring; splinters of the floor fly up, lit from the cracks, and fall again.
  const [out, thin] = [1 - Math.exp(-since * 3.4), 1 - smooth(0.35, ends - lands - 0.05, since)];
  for (let i = 0; i < 120; i++) {
    const turn = (i / 120) * TAU + 0.3 * odd(i, 1);
    // Towards whoever watches it does not come as far: there every dab of it would be a slab.
    const r = 0.8 + 5.2 * out * (0.5 + 0.65 * odd(i, 2)) * (1 - 0.62 * Math.max(0, -Math.cos(turn)) ** 0.7);
    const up = 0.07 + (0.1 + 0.85 * odd(i, 3) ** 3) * out * (1 - 0.35 * out);
    const curl = (0.34 + 0.3 * odd(i, 5)) * (0.35 + 0.65 * thin);
    const at = (dr: number, dy: number, da: number): V => [x + Math.sin(turn + da) * (r + dr), Math.max(0.05, up + dy), z + Math.cos(turn + da) * (r + dr)];
    to.add(at(-0.36 * thin, -0.14 * thin, -curl * 0.5), at(0.24 * thin, 0.16 * thin, 0), at(0.05, -0.05, curl * 0.5), (0.026 + 0.034 * odd(i, 4)) * thin * smooth(0, 0.05, since), [P.haze, P.dust, P.lilac, P.rose][i % 4]!, 0, i, DUST, 0.8);
  }
  for (let i = 0; i < 40; i++) {
    const turn = odd(i, 21) * TAU;
    const [fast, high] = [2 + 6.5 * odd(i, 22), 3.2 + 5.2 * odd(i, 23)];
    const at = (s: number): V => [x + Math.sin(turn) * (0.4 + fast * s), 0.06 + high * s - 7.5 * s * s, z + Math.cos(turn) * (0.4 + fast * s)];
    const [a, c] = [at(Math.max(0, since - 0.045)), at(since)];
    if (c[1] <= 0.06) continue;
    const glows = i % 3 === 0;
    to.add(a, along(a, c, 0.5), c, (glows ? 0.045 : 0.075) * (0.6 + 0.7 * odd(i, 24)) * left, glows ? P.hot : [P.ash, P.dust][i % 2]!, 2, i + 500, glows ? LIGHT : DUST, 0.5);
  }
}

/** Seen from above he is a hat: a ring of gold on the stones says where he stands. */
function ring(to: Strokes, t: number, clock: number, { x, z }: { x: number; z: number }): void {
  if (t < S[2] || t >= S[4]) return;
  for (let i = 0; i < 9; i++) {
    const turn = (i / 9) * TAU + 0.2 * Math.sin(clock + i);
    const at = (on: number, r = 0.66): V => [x + Math.sin(turn + on) * r, 0.03, z + AHEAD + Math.cos(turn + on) * r];
    to.add(at(-0.26), at(0, 0.7), at(0.26), 0.075, i % 2 ? P.gold : P.honey, 1.2 + 0.3 * Math.sin(clock * 5 + i * 2), i + 40, LIGHT, 0.7, true);
  }
}

/** Where he is small he stands dark in rings of gold, as a star does in this sky. In the held breath they shrink. */
function halo(to: Strokes, t: number, clock: number, { x, z }: { x: number; z: number }): void {
  const breath = t >= S[10] && t < opens;
  if (!breath && (t < S[0] || t >= S[2])) return;
  const size = breath ? 1 - 0.22 * smooth(S[10] + 0.1, S[10] + 0.6, t) : 0.85 + 0.15 * smooth(S[0], S[0] + 0.3, t) + 0.12 * struck(t);
  for (let k = 0; k < 4; k++) {
    const [r, count] = [(0.42 + 0.4 * k) * size, 5 + 3 * k];
    for (let i = 0; i < count; i++) {
      const seed = k * 40 + i;
      const turn = ((i + 0.3 * odd(seed, 1)) / count) * TAU + clock * (k % 2 ? 0.25 : -0.2);
      const half = (2.75 / count) * (0.8 + 0.3 * odd(seed, 2));
      const at = (on: number, far = r): V => [x + Math.sin(turn + on) * far, 1.12 + Math.cos(turn + on) * far * 1.12, z + AHEAD + 0.7];
      if (at(0)[1] < 0.12) continue;
      to.add(at(-half), at(0, r * (1 + half * half * 0.5)), at(half), [0.17, 0.095, 0.08, 0.07][k]! * size, [P.pale, P.gold, P.honey, P.honey][k]!, [1.15, 1, 0.8, 0.62][k]!, seed, LIGHT, 0.8);
    }
  }
}

/** Everything that is laid in strokes at this moment. `heart` is where the strings leave the clock. */
export function layMidnight(to: Strokes, { t, clock, hero, block, heart }: { t: number; clock: number; hero: { x: number; z: number }; block: Block | null; heart: V }): void {
  night(to, t);
  glare(to, t, clock);
  hours(to, t, clock);
  handAndShadow(to, t, hero);
  ring(to, t, clock, hero);
  halo(to, t, clock, hero);
  wind(to, t, clock);
  strings(to, t, heart);
  hangs(to, t, block);
  landing(to, t);
  hush(to, t);
  wave(to, t);
}
