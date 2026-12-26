import { mix, smooth, TURN } from "./sight-pose";
import { AMBER, GOLD, mixed, type P2, type Painter, type Rgb, SPINE, type Strokes, swirl } from "./sight-shape";

/**
 * The night and the clouds around the eye of Lucid Sight, on the same plane: long banks that flow around it, billows of
 * every size that roll on their crests, and wisps that trail off into the sky.
 */

const { atan2, cos, floor, hypot, max, min, PI, sin } = Math;
/** The middle line of the banks. It lies low and thin underneath, where the nightmares' heads are. */
const RING = { wide: 7.5, up: 4.75, low: 3.55 } as const;
const VIOLET: readonly Rgb[] = [[0.03, 0.016, 0.1], [0.085, 0.035, 0.2], [0.24, 0.1, 0.42], [0.52, 0.29, 0.72], [0.98, 0.72, 1.02]];
const TEAL: readonly Rgb[] = [[0.012, 0.03, 0.09], [0.02, 0.1, 0.18], [0.04, 0.27, 0.36], [0.17, 0.55, 0.58], [0.6, 0.98, 0.88]];
const NIGHT: readonly Rgb[] = [[0.003, 0.003, 0.016], [0.009, 0.004, 0.028], [0.002, 0.008, 0.024], [0.005, 0.005, 0.03]];

const ramp = (colors: readonly Rgb[], k: number): Rgb => {
  const at = max(0, min(0.9999, k)) * (colors.length - 1);
  return mixed(colors[floor(at)]!, colors[floor(at) + 1]!, at % 1);
};
const ringAt = (a: number, k = 1): P2 => [cos(a) * RING.wide * k, sin(a) * (sin(a) > 0 ? RING.up : RING.low) * k];

/** Night behind the eye, laid around it in rings, so that gold stands against dark wherever the sky is light. */
function night(next: () => number): Painter {
  const all = Array.from({ length: 8 }, (_, ring) => {
    const count = Math.round(8 + ring * 4.6);
    return Array.from({ length: count }, (_, i) => ({
      k: (ring + 0.7) / 7.6 + (next() - 0.5) * 0.05, a: ((i + next() * 0.6) / count) * TURN, arc: (2.5 / count) * PI, half: 0.42 + next() * 0.14, color: NIGHT[floor(next() * 4)]!,
      light: next() > 0.8 ? 5 : 0.7 + next() * 0.8, seed: next(), z: -1.5 - next() * 0.25,
    }));
  }).flat();
  return (out, { clouds }) => {
    const grow = mix(0.62, 1, clouds) * smooth(0, 0.3, clouds);
    for (const { k, a, arc, half, color, light, seed, z } of all) out.through(ringAt(a - arc, k * grow), ringAt(a, k * grow), ringAt(a + arc, k * grow), half * grow, z, color, light, seed, 0, 0.2);
  };
}

/** A place on a bank: where, and the way to its crest, which is its side away from the eye. */
type Bed = readonly [x: number, y: number, nx: number, ny: number];
const BED = 40;
/** Along the ring in waves, until its head turns outwards by `curl` radians on a roll `tight` metres wide. */
function bank(from: number, way: 1 | -1, long: number, wave: number, tight: number, curl: number): readonly Bed[] {
  let [x, y] = ringAt(from);
  const roll = curl * tight;
  const step = (long + roll) / BED;
  let [turn, a] = [0, from];
  return Array.from({ length: BED + 1 }, (_, i) => {
    const s = i * step;
    if (s <= long) {
      const [[px, py], [qx, qy]] = [ringAt(a), ringAt(a + way * 0.02)];
      turn = atan2(qy - py, qx - px) + wave * sin((s / long) * PI * 2.6);
      a += (way * step * 0.02) / hypot(qx - px, qy - py);
    } else turn -= way * (step / tight) * mix(0.5, 1.5, (s - long) / max(roll, 0.01));
    const here: Bed = [x, y, sin(turn) * way, -cos(turn) * way];
    x += cos(turn) * step;
    y += sin(turn) * step;
    return here;
  });
}
/** A wisp: loose streaks that leave the bank together, in one long shallow wave, and part from one another on the way. */
function wisp(next: () => number, [x0, y0]: P2, way: number, long: number, tones: readonly Rgb[], z: number): Painter {
  const streaks = Array.from({ length: 20 }, () => ({ s: next(), off: next() - 0.5, reach: 0.5 + 0.9 * next(), half: 0.07 + 0.13 * next(), tone: next(), seed: next() }));
  const [c, n] = [cos(way), sin(way)];
  return (out, { clouds: open, spin, push }) => {
    const k = smooth(0.3, 1, open);
    if (k <= 0) return;
    for (const { s: own, off, reach, half, tone, seed } of streaks) {
      const s = (own + spin * 0.035) % 1;
      const thin = smooth(0, 0.15, s) * (1 - smooth(0.55, 1, s)) * k;
      if (thin <= 0.03) continue;
      const at = (r: number): P2 => {
        const side = off * (0.9 + r * 0.16) + 0.5 * sin(r * 0.8 + 0.6);
        return [x0 + c * r - n * side, y0 + n * r + c * side];
      };
      const r = s * long * (1 + 0.3 * push) * mix(0.5, 1, k);
      out.through(at(r - reach), at(r), at(r + reach), half * thin, z + seed * 0.1, tone > 0.9 ? GOLD : ramp(tones, 0.45 + 0.4 * off + 0.35 * (tone - 0.4)), 0.7 + 0.5 * seed, seed, SPINE, 0.7);
    }
  };
}

interface Sheaf {
  bed: readonly Bed[];
  tones: readonly Rgb[];
  broad: number;
  dim: number;
  z: number;
  late: number;
  /** How far its paint runs along it with one radian of the galaxy. */
  flow: number;
  /** Where along it is broadest, and how much gold its edge towards the eye catches. */
  belly: number;
  gold: number;
  lanes: number;
  along: number;
}

/** Long strokes that run along a bed: pale on the crest, nearly black underneath. */
function sheaf(next: () => number, { bed, tones, broad, dim, z, late, flow, belly, gold, lanes, along }: Sheaf): Painter {
  const strokes = Array.from({ length: lanes }, (_, lane) => Array.from({ length: along }, (_, j) => ({
    lane, s: (j + next() * 0.8) / along, half: 0.7 + next() * 0.7, light: 0.7 + next() * 0.6, tone: next(), seed: next(), over: next() * 0.14, reach: (0.75 + 0.6 * next()) / along,
  }))).flat();
  const at = (to: number, side: number, near: number): P2 => {
    const f = max(0, min(0.9999, to)) * BED;
    const [p, q, m] = [bed[floor(f)]!, bed[floor(f) + 1]!, f % 1];
    return [(mix(p[0], q[0], m) + mix(p[2], q[2], m) * side) * near, (mix(p[1], q[1], m) + mix(p[3], q[3], m) * side) * near];
  };
  return (out, { clouds: open, spin, push }) => {
    const k = smooth(late, 0.7 + late, open);
    if (k <= 0) return;
    const near = mix(0.5, 1, k) * (1 + 0.3 * push);
    for (const { lane, s: own, half, light, tone, seed, over, reach } of strokes) {
      const s = (own + spin * flow) % 1;
      const thick = broad * smooth(-0.05, belly, s) * mix(1, 0.3, smooth(belly, 1, s));
      const k2 = lane / (lanes - 1);
      const side = (k2 - 0.42) * thick;
      const fade = smooth(0, 0.12, s) * (1 - smooth(0.86, 1, s)) * k;
      if (fade <= 0.02) continue;
      const lit = 0.06 + k2 * 0.72 + (tone - 0.5) * 0.42 - dim;
      const glows = lane === 0 && tone < gold;
      out.through(at(s - reach, side, near), at(s, side, near), at(s + reach, side, near), (glows ? 0.055 * smooth(0.1, 0.25, s) * (1 - smooth(0.6, 0.75, s)) : 0.045 + (thick / lanes) * 0.74) * half * fade,
        z + over + lane * 0.02 + (glows ? 0.2 : 0), glows ? mixed(AMBER, GOLD, seed) : ramp(tones, lit), light, seed, glows ? SPINE : 0, 0.6);
    }
  };
}

interface Billow {
  x: number;
  y: number;
  /** 0.5 to 2 m from side to side. */
  big: number;
  /** Which way its crown points, and which way round its paint runs. */
  faces: number;
  way: 1 | -1;
  tones: readonly Rgb[];
  dim: number;
  z: number;
  late: number;
}
/** A dome of long bows laid over one another: the outer ones catch the light, the base is nearly black. */
function billow(next: () => number, { x, y, big, faces, way, tones, dim, z, late }: Billow): Painter {
  const bows = big > 1.4 ? 6 : big > 0.8 ? 5 : 4;
  // Each bow is two or three long strokes, never many short ones, or it would look like a rose.
  const strokes = Array.from({ length: bows }, (_, n) => Array.from({ length: n > bows - 3 ? 3 : 2 }, (_, i) => ({
    n, s: (i + next() * 0.5) / (n > bows - 3 ? 3 : 2), seed: next(), light: 0.75 + next() * 0.5, tone: next(), wide: 0.8 + next() * 0.45, reach: (n > bows - 3 ? 0.24 : 0.32) * (0.8 + 0.4 * next()), slip: (next() - 0.5) * 0.12,
  }))).flat();
  return (out, { clouds: open, spin, push }) => {
    const k = smooth(late, 0.7 + late, open);
    if (k <= 0) return;
    const near = mix(0.5, 1, k) * (1 + 0.42 * push);
    const swell = (big / 2) * mix(0.55, 1, k) * (1 + 0.05 * sin(spin * 1.3 + x));
    const [fx, fy] = [cos(faces), sin(faces)];
    // Teal lies low and at the sides, where a bow that runs on past its base would hang down like a claw: it ends sooner, on a flat dark foot.
    const teal = tones === TEAL;
    const [round, trails] = teal ? [3.05, 0.5] : [3.9, 2];
    if (teal) for (let i = 0; i < 3; i++) {
      const [down, reach] = [swell * (0.02 + 0.16 * i), swell * (1.05 - 0.16 * i)];
      const foot = (side: number): P2 => [x * near - fx * (down + 0.1 * swell * side * side) - fy * side * reach, y * near - fy * (down + 0.1 * swell * side * side) + fx * side * reach];
      out.through(foot(-1), foot(0), foot(1), swell * (0.2 - 0.03 * i) * k, z + bows * 0.03 + 0.03 + i * 0.01, ramp(tones, 0.3 - 0.1 * i - dim * 0.5), 0.9, (strokes[i]!.seed * 3.7) % 1, SPINE, 0.6);
    }
    for (const { n, s: own, seed, light, tone, wide, reach, slip } of strokes) {
      const s = (own + spin * 0.035) % 1;
      const fade = smooth(-0.02, 0.2, s) * (1 - smooth(0.8, 1.02, s)) * k;
      if (fade <= 0.03) continue;
      const rise = (n + 0.7) / bows;
      const r = swell * (0.35 + 0.65 * rise + slip);
      // The base trails off to one side, the way the paint runs, like a wave that leans over.
      const on = (to: number): P2 => {
        const turn = way * (to - 0.45) * round;
        const [c, n1] = [cos(turn) * r - swell * 0.35 * (1 - rise), sin(turn) * r * 1.2 + way * swell * trails * max(0, to - 0.6) ** 2];
        return [x * near + fx * c - fy * n1, y * near + fy * c + fx * n1];
      };
      const top = sin(faces + way * (s - 0.45) * round);
      const lit = (teal ? 0.1 : 0.02) + 0.5 * rise ** 1.6 + 0.26 * top + (tone - 0.5) * 0.34 - dim;
      out.through(on(s - reach), on(s), on(s + reach), (swell / bows) * 0.62 * wide * fade, z + n * 0.03 + seed * 0.02, ramp(tones, lit), light, seed, 0, 0.55);
    }
  };
}

export function createClouds(next: () => number): Painter {
  const low = (a: number): boolean => sin(a) < -0.3;
  const painters: Painter[] = [night(next)];
  /** Violet and teal lie in patches around the ring; underneath it is teal, away from the violet of the nightmares. */
  const tonesAt = (a: number): readonly Rgb[] => (low(a) || sin(a * 2.3 + 1.1) + 0.5 * sin(a * 5 + 2) + (next() - 0.5) * 0.7 > 0.35 ? TEAL : VIOLET);
  for (let i = 0; i < 8; i++) {
    const from = ((i + next() * 0.4) / 8) * TURN;
    painters.push(sheaf(next, { bed: bank(from, i % 2 ? 1 : -1, 5.5 + next() * 2, 0.2, 0.8, 0.9), tones: tonesAt(from), broad: low(from) ? 0.7 : 1.7, dim: 0.34, z: -1.3 + i * 0.02, late: next() * 0.2, flow: 0.03, belly: 0.4, gold: 0, lanes: 5, along: 8 }));
  }
  /** Domes stand on the ring like heads of cloud: outwards above, more and more upright towards the sides, and towards the eye underneath. */
  const crown = (a: number, teal: boolean): number => PI / 2 - cos(a) * (teal ? 0.42 : sin(a) > 0 ? 1.15 : 0.75);
  /** Three storeys: great dark ones behind, then middling, then small bright ones on their shoulders. */
  const storeys = [
    { count: 17, least: 1.7, most: 2.6, out: 1.07, z: -1, dim: 0.22 },
    { count: 19, least: 1, most: 1.9, out: 1.02, z: -0.6, dim: 0.04 },
    { count: 15, least: 0.5, most: 1, out: 1.05, z: -0.2, dim: -0.08 },
  ];
  for (const { count, least, most, out: far, z, dim } of storeys) {
    for (let i = 0; i < count; i++) {
      const a = ((i + (next() - 0.5) * 0.8) / count) * TURN;
      const under = low(a);
      const [x, y] = ringAt(a, far + (next() - 0.5) * 0.12);
      const side = Math.abs(cos(a)) ** 3;
      const big = mix(least, most, next()) * (under ? 0.55 : 1);
      const [wide, lean, tones] = [1 + 0.1 * side * next(), (next() - 0.5) * 0.6, tonesAt(a)];
      painters.push(billow(next, { x: x * wide, y, big, faces: crown(a, tones === TEAL) + lean, way: cos(a) > 0 ? -1 : 1, tones, dim: dim + (under ? 0.12 : 0), z: z + ((i * 7) % count) * 0.02, late: next() * 0.3 }));
    }
  }
  // The rim of the clouds towards the eye runs in long strokes and catches its gold.
  for (let i = 0; i < 9; i++) {
    const from = ((i + (next() - 0.5) * 0.6) / 9) * TURN;
    const bed = bank(from, i % 3 ? 1 : -1, 3 + next() * 2.5, 0.3 + next() * 0.25, 0.6, 0.7).map(([x, y, nx, ny]): Bed => [x * 0.93, y * 0.92, nx, ny]);
    painters.push(sheaf(next, { bed, tones: tonesAt(from), broad: low(from) ? 0.42 : 0.62 + next() * 0.4, dim: low(from) ? 0.2 : 0.06, z: -0.2 + ((i * 4) % 9) * 0.04, late: next() * 0.3, flow: 0.045, belly: 0.3, gold: 0.42, lanes: 4, along: 8 }));
  }
  painters.push(wisp(next, [7.2, 2.7], 0.22, 7.5, VIOLET, -1), wisp(next, [-7.2, 1.2], PI - 0.12, 7, TEAL, -1), wisp(next, [7.4, -1.1], -0.06, 5, TEAL, -1.1), wisp(next, [-6.4, 3.3], PI - 0.34, 5, VIOLET, -1.1));
  return (out: Strokes, pose) => {
    painters.forEach((paint, i) => {
      const from = out.count;
      paint(out, pose);
      // The night goes last, and does not turn.
      swirl(out, from, i ? pose.drain : max(0, pose.drain * 1.3 - 0.3), i ? 1 : 0);
    });
  };
}
