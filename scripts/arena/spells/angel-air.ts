import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import { RADIUS_UP, waveAt } from "./angel-light";
import { add, bodyAt, held, LANDS, LASTS, LEAPS, mix, odd, RADIUS, root, smooth, times, unit, type V } from "./angel-pose";
import type { Paint } from "./angel-strokes";

/** What her light does in the air: the shaft she comes down in, whirls and a river of strokes behind her, spray, and feathers that linger. */

const [CREAM, SUN, GOLD, ORANGE, PALE, SKY] = ["#ffe9a8", "#ffcb4a", "#ffa61c", "#ff7f12", "#cfe6c4", "#6fb4c8"].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];
const STORM_CYAN = hex("#58e0ff");
const STORM_COBALT = hex("#266ae6");
const pick = (list: readonly Rgb[], k: number): Rgb => list[Math.min(list.length - 1, Math.floor(k * list.length))]!;
const TAU = Math.PI * 2;

/** The shaft of light over the place: half its width, how much of it is there, and between which heights. */
export function shaftAt(t: number, upgraded = false): { wide: number; fill: number; low: number; high: number; heat: number } | null {
  const since = t - LANDS;
  if (t <= 0.03 || since >= (upgraded ? 0.82 : 0.62)) return null;
  const wMul = upgraded ? 1.28 : 1;
  if (since < 0) {
    // It comes down out of the sky, thin, and widens as she comes nearer.
    return { wide: (0.5 + 0.35 * smooth(0.15, 0.6, t) + 0.35 * smooth(0.6, LANDS, t)) * wMul, fill: (0.78 + 0.2 * smooth(0.55, LANDS, t)) * (upgraded ? 1.18 : 1), low: 17 * (1 - smooth(0.02, 0.24, t)), high: 17, heat: upgraded ? 0.92 : 0.75 };
  }
  // The blow fills it, and it is drawn up again.
  const end = upgraded ? 0.82 : 0.62;
  const goes = smooth(0.16, end, since);
  return { wide: mix(1.1, 2.3, 1 - (1 - held((since + 0.05) / 0.16)) ** 2) * (1 - 0.35 * goes) * wMul, fill: (1.15 * (1 - goes) + 0.05) * (upgraded ? 1.2 : 1), low: 13 * goes ** 1.7, high: 17, heat: 1 - 0.6 * goes };
}

/** Where the air turns: place, size, which way, and how long after the blow it starts. */
const WHIRLS: readonly { at: V; size: number; way: 1 | -1; late: number }[] = [
  { at: [4.9, 4.4, -2.1], size: 1.4, way: 1, late: 0.13 },
  { at: [-5.1, 3.9, -2], size: 1.35, way: -1, late: 0.16 },
  { at: [-2.2, 6.1, -2.4], size: 0.95, way: 1, late: 0.21 },
  { at: [7.4, 2.3, -1.8], size: 0.8, way: -1, late: 0.26 },
  { at: [-7.2, 1.7, -1.7], size: 0.62, way: 1, late: 0.25 },
];
function whirls({ suns }: Paint, t: number): void {
  const since = t - LANDS;
  WHIRLS.forEach(({ at, size, way, late }, i) => {
    const age = since - late;
    if (age <= 0) return;
    const [opens, shuts] = [smooth(0, 0.4, age), smooth(0.75 + 0.1 * (i % 3), 1.35, age)];
    if (shuts >= 1) return;
    // They ride up a little, wind themselves out and come apart.
    suns.add(add(at, [0, 0.35 * age, 0]), size * (0.35 + 0.65 * opens + 0.25 * shuts), {
      rings: (3.2 + 2.9 * size) * way, fill: 1.25 * Math.min(1, age * 9) * (1 - shuts), heat: 1 - 0.7 * smooth(0, 1, age), spin: way * (0.9 * (1 - (1 - held(age / 1.4)) ** 2)), seed: 41 + i * 3, look: "whirl",
    });
  });
}

/** A river of light through the sky behind her, as over his village: the blow sends it out to both sides from her back. */
function river({ dabs }: Paint, t: number): void {
  const since = t - LANDS - 0.1;
  if (since <= 0 || since > 1.35) return;
  const runs = 7.6 * (1 - (1 - held(since / 0.5)) ** 2.4);
  for (let k = 0; k < 96; k++) {
    const s = k % 2 ? 1 : -1;
    const lane = odd(k, 1);
    // Every stroke goes along with the current.
    const far = 1 + 7 * odd(k) + 1.1 * since;
    if (far > runs) continue;
    const old = held((since - 0.45 - 0.35 * odd(k, 2)) / 0.5);
    const on = Math.min(1, (runs - far) * 1.6) * (1 - old) * smooth(8.9, 6.6, far);
    if (on <= 0) continue;
    const at = (x: number): V => {
      const bend = Math.sin(x * 0.95 + (s > 0 ? 0.3 : 0.9));
      return [s * x, 2.55 + 0.17 * x + 0.85 * bend + (lane - 0.5) * (0.5 + 0.13 * x) * 1.5, -1.9 - 0.4 * lane];
    };
    const half = 0.3 + 0.34 * odd(k, 3);
    dabs.add(at(far - half), at(far), at(far + half), (0.034 + 0.034 * odd(k, 4)) * on, null, pick(lane > 0.3 && lane < 0.7 ? [CREAM, SUN, CREAM, PALE] : [PALE, SKY, GOLD, SKY, SUN], odd(k, 5)), 1.75, k + 1900, "light", 0.7);
  }
}

/** The lip of the wave curls into spirals here and there, and drops fly off it. */
function spray({ dabs }: Paint, t: number, upgraded = false): void {
  const maxR = upgraded ? RADIUS_UP : RADIUS;
  const wave = waveAt(t, upgraded);
  const since = t - LANDS;
  if (wave && wave.far > 1.2) {
    const { far, high, spent } = wave;
    for (let k = 0; k < 26; k++) {
      const turn = ((k + 0.7 * odd(k)) / 26) * TAU + 0.12 * since;
      const size = (0.13 + 0.17 * odd(k, 1)) * Math.min(1, high * 1.3) * (1 - spent) ** 0.5;
      const [sx, cz] = [Math.sin(turn), Math.cos(turn)];
      const [middle, up] = [Math.min(maxR - size * 1.1, far - size * 0.5), Math.max(size * 1.1 + 0.04, high * (0.62 + 0.3 * odd(k, 2)))];
      // One spiral in three strokes, rolling over with the wave.
      const roll = -since * 9 + k;
      const at = (a: number): V => {
        const r = size * (1 - a / 8.4);
        return [sx * (middle + Math.cos(roll - a) * r), Math.max(0.05, up + Math.sin(roll - a) * r), cz * (middle + Math.cos(roll - a) * r)];
      };
      const ctrl = (a: number, b: number): V => {
        const [p, m, q] = [at(a), at((a + b) / 2), at(b)];
        return [2 * m[0] - (p[0] + q[0]) / 2, Math.max(0.05, 2 * m[1] - (p[1] + q[1]) / 2), 2 * m[2] - (p[2] + q[2]) / 2];
      };
      for (let n = 0; n < 3; n++) dabs.add(at(n * 2.1), ctrl(n * 2.1, n * 2.1 + 2.2), at(n * 2.1 + 2.2), size * (0.2 - 0.04 * n), null, pick([CREAM, SUN, CREAM, PALE], odd(k * 3 + n, 3)), 2.2, k * 3 + n + 2000, "light", 0.8);
    }
  }
  if (since <= 0.05 || since > 1) return;
  for (let k = 0; k < 90; k++) {
    const born = 0.07 + 0.27 * odd(k);
    const age = since - born;
    const [from, up] = [waveAt(LANDS + born)!, 1.4 + 2.6 * odd(k, 1)];
    const y = from.high * 0.9 + up * age - 6.5 * age * age;
    if (age <= 0 || y < 0.05) continue;
    const turn = odd(k, 2) * TAU;
    const r = Math.min(maxR - 0.12, from.far + (0.6 + 1.4 * odd(k, 3)) * age);
    const at: V = [Math.sin(turn) * r, y, Math.cos(turn) * r];
    const size = (0.035 + 0.075 * odd(k, 4) ** 2) * Math.min(1, age * 25) * (1 - smooth(0.25, 0.75, age));
    const way = unit([Math.sin(turn) * 1.2, up - 13 * age, Math.cos(turn) * 1.2]);
    const low = (p: V): V => [p[0], Math.max(0.05, p[1]), p[2]];
    dabs.add(low(add(at, way, -size * 2)), at, low(add(at, way, size)), size * 0.3, null, pick([CREAM, CREAM, SUN, GOLD], odd(k, 5)), 2.2, k + 2100, "light", 1.5);
  }
}

/** Feathers that her wings lost when they were flung open. They rock down through the light and are still there when she goes. */
function drifting({ feathers }: Paint, t: number): void {
  for (let k = 0; k < 34; k++) {
    const born = LANDS + 0.16 + 0.25 * odd(k, 1);
    const age = t - born;
    if (age <= 0) continue;
    // None between him and her.
    const turn = mix(0.95, TAU - 0.95, odd(k));
    const out = 1.3 + 3.1 * odd(k, 2);
    // Thrown up and out, then the air takes them: falling, they swing from side to side like a leaf.
    const [thrown, falls] = [1 - Math.exp(-age * 3.4), Math.max(0, age - 0.3)];
    const beat = 2.7 + 1.1 * odd(k, 3);
    const rock = Math.sin(falls * beat + k) * Math.min(1, age * 2);
    const top = 2.3 + 2.9 * odd(k, 4);
    const y = mix(1.7, top, thrown) - (0.55 + 0.5 * odd(k, 5)) * falls - 0.16 * Math.abs(rock);
    const at: V = [Math.sin(turn) * out * thrown + 0.38 * rock * Math.cos(turn), Math.max(0.09, y), Math.cos(turn) * out * thrown * 0.75 - 0.6 - 0.38 * rock * Math.sin(turn)];
    // What reaches the floor glows out there; the rest goes up into the star with her.
    const goes = smooth(LEAPS + 0.35 + 0.2 * odd(k, 6), LASTS - 0.06, t);
    const size = (0.2 + 0.2 * odd(k, 7)) * Math.min(1, age * 7) * (1 - goes);
    if (size < 0.03) continue;
    const yaw = turn + age * (1 + odd(k, 8)) * (k % 2 ? 1 : -1);
    const tip = rock * 0.75 + 0.35;
    const way: V = [Math.cos(yaw) * Math.cos(tip), Math.sin(tip), Math.sin(yaw) * Math.cos(tip)];
    const face = unit([-Math.cos(yaw) * Math.sin(tip), Math.cos(tip), -Math.sin(yaw) * Math.sin(tip) + 0.8]);
    const [a, c] = [add(at, way, -size), add(at, way, size)];
    a[1] = Math.max(0.05, a[1]);
    c[1] = Math.max(0.05, c[1]);
    feathers.add(a, add(at, times(face, size * 0.35)), c, size * 0.26, face, pick([CREAM, SUN, CREAM, GOLD], odd(k, 9)), 1.35 + 0.5 * Math.sin(t * 7 + k), k + 6000, "paint", 0.45);
  }
}

/** Long strokes that run up the shaft's sides when it is struck, and sparks that rise in it before. */
function rising({ dabs }: Paint, t: number, upgraded = false): void {
  const shaft = shaftAt(t, upgraded);
  if (!shaft || t >= LANDS + (upgraded ? 0.65 : 0.4)) return;
  const count = upgraded ? 44 : 26;
  for (let k = 0; k < count; k++) {
    // Down before she comes, up after she struck.
    const life = held((t * 1.6 + odd(k)) % 1);
    const y = t < LANDS ? mix(9, 0.3, life) : mix(0.3, 10, life);
    if (y < shaft.low) continue;
    const turn = odd(k, 1) * TAU + y * 0.7;
    const r = shaft.wide * (0.9 + 0.35 * odd(k, 2));
    const at = (more: number): V => [Math.sin(turn + more * 0.7) * r, Math.max(0.06, y + more), Math.cos(turn + more * 0.7) * r * 0.5 - 0.8];
    const wide = (upgraded ? 0.065 : 0.045) * Math.sin(Math.PI * life) * Math.min(1, shaft.fill);
    const col = upgraded && k % 3 === 0 ? pick([STORM_CYAN, STORM_COBALT, CREAM], odd(k, 3)) : pick([CREAM, SUN, GOLD, ORANGE], odd(k, 3));
    dabs.add(at(-0.4), at(0), at(0.4), wide, null, col, upgraded ? 2.3 : 2, k + 2200, "light", 0.6);
  }
}

export function air(paint: Paint, t: number, upgraded = false): void {
  if (t <= 0 || t >= LASTS) return;
  rising(paint, t, upgraded);
  river(paint, t);
  whirls(paint, t);
  spray(paint, t, upgraded);
  drifting(paint, t);
}

/** The cracks in the stone: how far they have run, how wide they still are, and how far they may run. */
export function crackAt(t: number, upgraded = false): { far: number; wide: number; most: number } | null {
  const since = t - LANDS;
  if (since < 0 || t >= LASTS) return null;
  const most = upgraded ? 6.2 : 4.4;
  // They are there in a moment, and at the end they close.
  return { far: most * (0.3 + 0.7 * (1 - (1 - held(since / 0.2)) ** 2)), wide: (upgraded ? 1.35 : 1) * (1 - smooth(LASTS - LANDS - 0.6, LASTS - LANDS - 0.02, since)), most };
}

/** The point in the floor that her fist struck, where the cracks begin. */
export const STRUCK: V = (() => {
  const [x, , z] = bodyAt(LANDS + 0.05).arms[1]![2];
  return [x - root(LANDS)[0], 0, z];
})();
