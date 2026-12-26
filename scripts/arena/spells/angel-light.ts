import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import { STAR } from "./angel-figure";
import { add, BACK, bodyAt, cross, FALLS, held, LANDS, LASTS, LEAPS, mix, odd, poseAt, RADIUS, root, seenAt, smooth, sub, times, unit, type V } from "./angel-pose";
import type { Paint, Strokes } from "./angel-strokes";

/** The light around her: the ring that warns, the comet, the blow and what it throws up, the flakes, the star. In her own metres. */

const [CREAM, SUN, GOLD, ORANGE, EMBER, PALE] = ["#ffe9a8", "#ffcb4a", "#ffa61c", "#ff7f12", "#e8480c", "#a8d8bc"].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];
const STONE = ["#8f93c4", "#5f68a8", "#a9a4cf", "#46549c"].map(hex);
const pick = (list: readonly Rgb[], k: number): Rgb => list[Math.min(list.length - 1, Math.floor(k * list.length))]!;
const UP: V = [0, 1, 0];
const TAU = Math.PI * 2;
const round = (turn: number, r: number, y: number): V => [Math.sin(turn) * r, y, Math.cos(turn) * r];

/** A dab that lies on the floor along a circle, or leans out of it. */
function arc(to: Strokes, turn: number, half: number, r: number, y: number, wide: number, color: Rgb, glow: number, seed: number, lean = 0): void {
  if (r < 0.02) return;
  to.add(round(turn - half, r - lean, y), round(turn, r / Math.cos(half), y), round(turn + half, r + lean, y), wide, UP, color, glow, seed, "light");
}

/** How far the blow has run: exactly to `RADIUS` (6.5 m when upgraded), and no further. */
export const REACHED = LANDS + 0.34;
export const RADIUS_UP = 6.5;
export const shockAt = (t: number, upgraded = false): number =>
  (upgraded ? RADIUS_UP : RADIUS) * (1 - (1 - held((t - LANDS) / (REACHED - LANDS))) ** 1.8);
/** Seconds after the blow at which the wave comes by `r`. */
const passes = (r: number, maxR = RADIUS): number => (REACHED - LANDS) * (1 - (1 - Math.min(1, r / maxR)) ** (1 / 1.8));

/** The wave that runs along the floor: tall at first, low at the edge, where it breaks. */
export function waveAt(t: number, upgraded = false): { far: number; high: number; spent: number } | null {
  const spent = smooth(REACHED - 0.05, REACHED + 0.24, t);
  if (t < LANDS || spent >= 1) return null;
  const maxR = upgraded ? RADIUS_UP : RADIUS;
  const far = shockAt(t, upgraded);
  const tall = upgraded ? 1.62 : 1.3;
  return { far, high: tall * smooth(0.7, 2.3, far) * (1 - 0.5 * (far / maxR) ** 1.5) * (1 - 0.75 * spent), spent };
}
/** The second ring follows the first, lower. */
export const BEHIND = 0.13;

/** Before: a ring as wide as the blow will be, and one that closes in until she is there. */
function warning(to: Strokes, t: number, upgraded = false): void {
  if (t >= LANDS + 0.12) return;
  const maxR = upgraded ? RADIUS_UP : RADIUS;
  const on = smooth(0, 0.16, t);
  const off = 1 - smooth(LANDS, LANDS + 0.12, t);
  const near = held(t / LANDS);
  for (let k = 0; k < 80; k++) {
    // It is painted round, one dab after the other, in two strokes that overlap.
    const inner = k % 2;
    const share = k / 80;
    const drawn = smooth(share, share + 0.25, on * 1.25);
    const turn = share * TAU + t * 0.21 * (inner ? -1 : 1);
    arc(to, turn, 0.062 + 0.03 * odd(k), maxR - 0.07 - inner * 0.15, 0.035 + inner * 0.006, (inner ? 0.035 : 0.062) * drawn * off, inner ? (upgraded ? PALE : ORANGE) : k % 8 ? GOLD : CREAM, 1.5 + near, k);
  }
  // It winds inwards, faster and faster.
  const closing = 0.92 * maxR * (1 - near ** 1.7);
  for (let k = 0; k < 34; k++) arc(to, ((k - t * 3 - near * near * 5) / 34) * TAU, 0.1 * Math.min(1, 0.6 + closing), closing + 0.2 + 0.1 * odd(k), 0.047, (0.05 + 0.03 * odd(k, 1)) * on * off, pick([CREAM, SUN, GOLD, ORANGE], odd(k, 2)), 1.6 + near, k + 100, -0.12 - 0.05 * closing);
  // Light gathers in the middle.
  for (let k = 0; k < 18; k++) {
    const turn = (k / 18) * TAU + t * 0.8;
    const [from, far] = [0.3 + 0.1 * odd(k), 0.35 + (0.5 + 0.9 * odd(k, 1)) * near];
    to.add(round(turn, from, 0.04), round(turn + 0.2, (from + far) / 2, 0.04), round(turn + 0.55, far, 0.04), 0.05 * near * off, UP, k % 2 ? SUN : GOLD, 1.4 + near, k + 150, "light");
  }
}

/** Where her chest goes through the sky. */
const sky = (t: number): V => add(root(t), [0, 1.9, -0.5]);

/** The bow of light before her fist, as before a ship: shells that bend back around her. */
function comet(to: Strokes, t: number): void {
  const on = smooth(FALLS + 0.1, FALLS + 0.3, t);
  if (on <= 0 || t >= LANDS) return;
  const body = bodyAt(t);
  const { at, big } = seenAt(t, body);
  const way = unit(sub(root(t), root(t - 0.01)));
  const side = unit(cross(UP, way));
  const over = cross(way, side);
  const nose = add(at(body.arms[1]![2]), way, 0.45 * big);
  for (let k = 0; k < 42; k++) {
    const shell = k % 3;
    const turn = (k / 42) * TAU * 3.3 + t * (shell - 1) * 5;
    const out = add(times(side, Math.cos(turn)), over, Math.sin(turn));
    const flicker = 0.8 + 0.4 * odd(k, Math.floor(t * 30));
    const r = [0.3, 0.55, 0.85][shell]! * big * (0.85 + 0.3 * odd(k));
    const back = [1, 1.9, 3][shell]! * big * flicker * (0.4 + 0.6 * on);
    const from = add(nose, way, -0.12 * shell * big);
    const points = [add(from, out, r * 0.08), add(add(from, out, r * 0.95), way, -0.12 * back), add(add(from, out, r * 1.15), way, -back)] as const;
    for (const p of points) p[1] = Math.max(p[1], 0.06);
    to.add(...points, [0.075, 0.07, 0.055][shell]! * big * on, null, [CREAM, SUN, ORANGE][shell]!, 2.3, k + 1100, "light", 0.35);
  }
}

/** Her way through the sky stays there for a moment as long strokes that follow it and drift apart. */
const TRAIL = 170;
function trail(to: Strokes, t: number): void {
  if (t < FALLS || t > LANDS + 0.6) return;
  for (let k = 0; k < TRAIL; k++) {
    const span = 0.05 + 0.11 * odd(k, 4);
    const born = mix(FALLS + 0.08, LANDS, ((k + odd(k)) / TRAIL) ** 0.7);
    const age = (t - born) / (0.24 + 0.34 * odd(k, 1));
    if (t <= born - span + 0.01 || age >= 1) continue;
    // It grows along with her and stays behind when she is through.
    const [head, tail] = [Math.min(born, t - 0.008), born - span];
    if (head <= tail) continue;
    const old = Math.max(0, age);
    const way = unit(sub(sky(Math.min(LANDS - 0.005, born + 0.004)), sky(Math.min(LANDS - 0.013, born - 0.004))));
    const side = unit(cross(UP, way));
    const over = cross(way, side);
    const turn = odd(k, 2) * TAU + old * 1.4;
    const r = (0.12 + 0.95 * odd(k, 3) ** 1.4) * (0.55 + 1 * old);
    const off = (more: number): V => add(times(side, Math.cos(turn + more) * r), over, Math.sin(turn + more) * r);
    const [a, b, c] = [add(sky(tail), off(0), 1.25), add(sky((tail + head) / 2), off(0.5), 1.1), add(sky(head), off(0.9), 0.8)];
    for (const p of [a, b, c]) p[1] = Math.max(p[1], 0.12);
    const wide = (0.05 + 0.075 * odd(k, 6)) * (1 - old) ** 0.7 * (1.25 - Math.min(1, r) * 0.55) * (1 + 0.035 * Math.abs(sky(born)[2]));
    to.add(a, b, c, wide, null, r < 0.35 ? pick([CREAM, SUN, SUN], odd(k, 7)) : pick([SUN, GOLD, GOLD, ORANGE, ORANGE, EMBER, PALE], odd(k, 7)), mix(2.2, 1, old), k + 1200, "light", 1.3);
  }
}

/** Uneven rays around a point, bent like those of his suns. */
function star(to: Strokes, at: V, size: number, t: number, seed: number): void {
  if (size < 0.05) return;
  for (let k = 0; k < 26; k++) {
    const turn = ((k + 0.7 * odd(k)) / 26) * TAU + t * 0.7;
    const far = size * (0.3 + 0.85 * odd(k, 1) ** 2);
    const bow = 0.35 + 0.5 * odd(k, 3);
    const ray = (r: number, more: number): V => add(at, [Math.sin(turn + more), Math.cos(turn + more), 0], r);
    to.add(ray(size * (0.12 + 0.12 * odd(k, 4)), 0), ray(far * 0.6, bow * 0.3), ray(far, bow), size * (0.02 + 0.024 * odd(k, 5)), null, pick([CREAM, SUN, GOLD, ORANGE], odd(k, 2)), 2.2, k + seed, "light", 0.35);
  }
}

/** The first moments: a sun stands up behind her, so that she is dark and golden against it, and flies open. */
function flash({ suns, dabs }: Paint, t: number): void {
  const since = t - LANDS;
  if (since < 0) return;
  // It is there at once: the picture stands still for a moment when she strikes, and that picture has to shine.
  const p = held((since + 0.05) / 0.42);
  if (p < 1) {
    const open = 1 - (1 - p) ** 3;
    suns.add([0, 1.15, 0], 2.7 + 1.9 * open, { push: 1.1, rings: 12, hole: smooth(0.2, 0.85, p) * 0.95, fill: 2.3 * (1 - smooth(0.2, 0.8, p)), heat: 1 - 0.75 * smooth(0.15, 0.9, p), spin: 0.5 * open, seed: 11, look: "blaze", swirl: 0.8 });
  }
  if (since < 0.5) {
    // Behind her and to the sides, never before her: rays that bend as they fly.
    for (let k = 0; k < 50; k++) {
      const turn = mix(-1.95, 1.95, (k + odd(k)) / 50);
      // Every third of them is a long one, and stays a little longer.
      const long = k % 3 === 0;
      const own = held((since + 0.045) / ((long ? 0.27 : 0.24) + (long ? 0.08 : 0.16) * odd(k, 1)));
      if (own >= 1) continue;
      const far = ((long ? 6 : 2.9) + 3 * odd(k, 2) ** 1.4) * (1 - (1 - own) ** 4);
      const near = Math.min(far * 0.93, 1.3 + (long ? 6 : 3.4) * own ** 1.6);
      const bend = (long ? 0.05 + 0.09 * odd(k, 3) : 0.16 + 0.3 * odd(k, 3)) * (k % 2 ? 1 : -1);
      const at = (r: number, more: number): V => [Math.sin(turn + more) * r, Math.max(0.07, 1 + Math.cos(turn + more) * r), -0.55 - 0.12 * r];
      const wide = (long ? 0.13 : 0.045 + 0.06 * odd(k, 4)) * (1 - own) ** 0.6;
      const split = mix(near, far, 0.45);
      dabs.add(at(near, 0), at((near + split) / 2, bend * 0.2), at(split, bend * 0.45), wide, null, pick([CREAM, CREAM, SUN], odd(k, 5)), 2.4, k + 1500, "light", 1.25);
      dabs.add(at(split * 0.96, bend * 0.4), at((split + far) / 2, bend * 0.7), at(far, bend * 1.25), wide * 1.2, null, pick([SUN, GOLD, GOLD, ORANGE], odd(k, 6)), 1.9, k + 1550, "light", 0.25);
    }
  }
  // Where the fist is in the floor it glows on.
  const { arms } = bodyAt(t);
  const fist = arms[1]![2];
  const hot = 1 - smooth(0.12, 0.62, since);
  if (hot > 0) {
    const pulse = 1 + 0.12 * Math.sin(since * 40);
    suns.add([fist[0], 0.05, fist[2]], 0.95 * pulse * Math.sqrt(hot), { face: UP, rings: 6, fill: 1.9 * hot + 0.2, heat: 0.4 + 0.6 * hot, spin: since * 0.5, seed: 17, look: "blaze", swirl: 1 });
    for (let k = 0; k < 14; k++) {
      const turn = ((k + odd(k)) / 14) * TAU + since;
      const high = (0.25 + 0.55 * odd(k, 1)) * hot * (0.8 + 0.3 * Math.sin(since * 30 + k * 2));
      const at = (r: number, y: number, more: number): V => add([fist[0], 0, fist[2]], round(turn + more, r, y));
      dabs.add(at(0.2, 0.05, 0), at(0.3, high * 0.4, 0.2), at(0.5, high, 0.6), 0.04 * hot, null, pick([CREAM, SUN, GOLD], odd(k, 2)), 2.3, k + 1650, "light", 0.3);
    }
  }
}

/** What the blow leaves on the floor: a whirl of light that turns, slows and goes out in patches. The cracks under it are `CRACK_FRAGMENT`. */
function floor({ suns }: Paint, t: number, upgraded = false): void {
  const since = t - LANDS;
  if (since < 0) return;
  const cool = smooth(0.12, 1.15, since);
  suns.add([0, 0.034, 0], Math.max((upgraded ? 2.8 : 2.3) * held((since + 0.05) / 0.12), shockAt(t, upgraded) - mix(0.8, 0.25, smooth(REACHED - 0.08, REACHED + 0.12, t))), { face: UP, rings: upgraded ? 13 : 11, fill: (upgraded ? 1.12 : 0.98) * (1 - cool) ** 0.9, heat: 1 - 0.8 * smooth(0, 0.9, since), spin: 0.3 * (1 - (1 - held(since / 1.5)) ** 2), seed: 23, look: "wheel" });
}

const FALL = 15;
/** Strokes of the floor go up where the wave comes by, and come down again, turning. None of them before her. */
function thrown(paint: Paint, t: number): void {
  const since = t - LANDS;
  if (since <= 0 || since > 1.35) return;
  for (let k = 0; k < 110; k++) {
    const start = 0.7 + 4 * odd(k, 1) ** 0.8;
    const turn = start < 2.6 ? mix(0.95, TAU - 0.95, odd(k)) : odd(k) * TAU;
    const age = since - passes(start);
    const up = (2.6 + 4.4 * odd(k, 2)) * (1.2 - start * 0.13);
    const y = 0.08 + up * age - (FALL / 2) * age * age;
    if (age <= 0 || y < 0.05) continue;
    const at = round(turn, start + (0.6 + 1.2 * odd(k, 3)) * age, y);
    const [spin, roll] = [odd(k, 4) * TAU + age * (5 + 7 * odd(k, 5)), odd(k, 6) * TAU + age * 6];
    const half = 0.07 + 0.17 * odd(k, 7) ** 2;
    const way: V = [Math.cos(spin) * Math.cos(roll) * half, Math.sin(spin) * half, Math.cos(spin) * Math.sin(roll) * half];
    at[1] -= Math.min(0, y - Math.abs(way[1]) - 0.03);
    const wide = 0.045 * Math.min(1, age * 20) * (0.7 + 0.6 * odd(k, 8)) * smooth(0.02, 0.2, y + (age < up / FALL ? 1 : 0));
    const bow = add(at, unit([way[1], half, -way[0]]), half * 0.35);
    if (k % 3 === 0) paint.dabs.add(add(at, way, -1), bow, add(at, way), wide, null, pick([SUN, GOLD, ORANGE], odd(k, 9)), 2, k + 1000, "light", 0.5);
    else paint.feathers.add(add(at, way, -1), bow, add(at, way), wide * 1.5, unit([way[1], half, -way[0]]), pick(STONE, odd(k, 9)), 0.35, k + 1000, "paint", 0.5);
  }
}

/** Golden slivers that come off the hem all the time she is there, and here and there one that still burns, as on the card. */
const FLAKES = 110;
function flakes(to: Strokes, t: number): void {
  for (let k = 0; k < FLAKES; k++) {
    const born = mix(LANDS + 0.3, LEAPS + 0.05, k / FLAKES);
    const age = t - born;
    const life = 0.6 + 0.5 * odd(k, 1);
    if (age <= 0 || age >= life) continue;
    const p = age / life;
    const { px, py, pz } = poseAt(born);
    const from = add(root(born), [px, py, pz - BACK]);
    const turn = odd(k, 2) * TAU;
    const low = odd(k, 4);
    const r = 0.3 + 0.55 * (1 - low);
    // They go the way her hem drifts.
    const at: V = [from[0] + Math.sin(turn) * r + (0.3 + 0.9 * odd(k, 8)) * age, from[1] * (0.1 + 0.7 * low) - 0.15 * age - 0.8 * age * age + 0.05 * Math.sin(age * 8 + k), from[2] + Math.cos(turn) * r - 0.3 * age];
    const ember = k % 4 === 0;
    const size = (ember ? 0.042 : 0.06 + 0.07 * odd(k, 5)) * Math.sin(Math.PI * p ** 0.6);
    const [roll, spin] = [age * 7 + k, age * (4 + 5 * odd(k, 7)) + k * 2];
    const way: V = [Math.cos(roll) * Math.cos(spin) * size, Math.sin(spin) * size, Math.sin(roll) * Math.cos(spin) * size];
    at[1] = Math.max(0.05 + size, at[1]);
    to.add(add(at, way, -1), add(at, [0, size * 0.4, 0]), add(at, way), size * (ember ? 0.85 : 0.26), null, ember ? ORANGE : pick([SUN, GOLD, GOLD, CREAM], odd(k, 6)), ember ? 2.4 : 1.6 + 0.6 * Math.sin(t * 30 + k), k + 1700, "light", 0.6);
  }
}

/** Everything but herself at `t`. */
export function lights(paint: Paint, t: number, upgraded = false): void {
  if (t < 0 || t >= LASTS) return;
  const { dabs, suns } = paint;
  warning(dabs, t, upgraded);
  trail(dabs, t);
  comet(dabs, t);
  if (t < 0.6) {
    // The star she comes out of flies open behind her.
    const { chest } = bodyAt(t);
    const p = held(t / 0.6);
    const size = smooth(0, 0.12, t);
    suns.add(chest, size * (1.6 + 3.4 * p), { push: 1.5, rings: 11, hole: 0.94 * smooth(0.12, 0.7, p), fill: 2 * (1 - smooth(0.18, 0.75, p)), heat: 1 - 0.6 * p, spin: t * 0.4, seed: 29, look: "blaze", swirl: 0.6 });
    star(dabs, chest, 4.2 * size * (1 - smooth(0.08, 0.34, t)), t, 200);
  }
  if (t > LASTS - 0.55) {
    // It closes around the last of her, flares up once and is gone.
    const p = held((t - LASTS + 0.55) / 0.55);
    const size = smooth(0, 0.7, p) * (1 - smooth(0.84, 1, p));
    suns.add(STAR, 0.4 * size, { rings: 4, fill: 1.9, heat: 0.8 + 0.2 * p, spin: t * 0.5, seed: 31, look: "blaze", swirl: 0.8 });
    // The whirl that draws her in, wound tighter and tighter.
    suns.add(STAR, mix(2.5, 0.35, p ** 1.7) * smooth(0, 0.3, p), { push: 0.3, rings: 7.5, hole: 0.1, fill: 0.72 * smooth(0, 0.4, p) * (1 - smooth(0.8, 0.97, p)), heat: 1, spin: 1.6 * p * p, seed: 37, look: "whirl" });
    star(dabs, STAR, 1.7 * size * smooth(0.6, 0.86, p), t, 240);
  }
  flash(paint, t);
  floor(paint, t, upgraded);
  thrown(paint, t);
  flakes(dabs, t);
}
