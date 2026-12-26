import type { V3 } from "../../../src/arena/banisher";
import type { Cast } from "../../../src/arena/cards";
import { random } from "../../../src/ui/campaign/town/mesh";
import { createDial } from "./sight-dial";
import { flight, keysFor, mix, palmPoint, pathAt, passes, returns, smooth, TURN, waveOut, wavesAt, worldAt } from "./sight-pose";
import { AMBER, GOLD, mixed, PALE, POINTED, type Rgb, SPINE, type Strokes } from "./sight-shape";

/** What Lucid Sight does to the arena: waves of golden breakers over the floor, and all that hangs in the air while time is slow. */

const { cos, exp, floor, hypot, max, min, PI, sin } = Math;
/** Bright things hang this close to his eye at the least. */
const CLEAR = 3.2;
export const AIR_MOST = 3000;
/** Motes fill the air around him wherever he goes: a block of so many metres that repeats, seen as far as this. */
const BLOCK = 15;
const FAR = 7.4;
const EMBER: Rgb = [0.5, 0.2, 0.32];
const CHIP: readonly Rgb[] = [[0.3, 0.26, 0.62], [0.16, 0.34, 0.6], [0.5, 0.4, 0.78]];

export interface Place {
  x: number;
  z: number;
}
export type Walker = Place & { yaw: number };

/**
 * One breaker, seen from the side, 1 m of it: it runs along the floor, rises, and rolls up tighter and tighter to its lip.
 * Its strokes follow this line, and lanes further in lie towards the hollow.
 */
const ROLL = 24;
const HOOK: readonly (readonly [x: number, y: number, turn: number])[] = (() => {
  let [x, y] = [0, 0];
  return Array.from({ length: ROLL + 1 }, (_, i) => {
    const turn = 0.12 + 4.5 * (i / ROLL) ** 2.5;
    const here = [x, y, turn] as const;
    x += cos(turn) / ROLL;
    y += sin(turn) / ROLL;
    return here;
  });
})();
const hook = (s: number, lane: number): readonly [number, number] => {
  const f = max(0, min(0.9999, s)) * ROLL;
  const [p, q, m] = [HOOK[floor(f)]!, HOOK[floor(f) + 1]!, f % 1];
  const turn = mix(p[2], q[2], m);
  return [mix(p[0], q[0], m) - sin(turn) * lane, max(0, mix(p[1], q[1], m) + cos(turn) * lane)];
};
/** Lanes of a breaker from its back to its hollow: where along it they start and end, how broad they are, their color. */
const RUST: Rgb = [0.6, 0.2, 0.05];
const LANES = [
  { lane: 0, from: 0.2, to: 1, parts: 4, half: 0.017, color: PALE },
  { lane: 0.032, from: 0, to: 0.9, parts: 3, half: 0.021, color: GOLD },
  { lane: 0.07, from: 0.05, to: 0.74, parts: 2, half: 0.022, color: AMBER },
] as const;

/** His outline on one side, seen from behind, in a few strokes: from, over, to, in metres outwards and up, and half the width. */
const GHOST: readonly (readonly [number, number, number, number, number, number, number])[] = [
  [-0.03, 1.87, 0.1, 1.84, 0.12, 1.71, 0.016], [0.02, 1.7, 0.13, 1.7, 0.24, 1.66, 0.02], [0.05, 1.57, 0.22, 1.53, 0.31, 1.3, 0.026], [0.3, 1.45, 0.37, 1.14, 0.25, 0.84, 0.03],
  [0.24, 1.06, 0.26, 0.7, 0.38, 0.38, 0.032], [0.12, 1.3, 0.16, 0.95, 0.2, 0.62, 0.012], [0.34, 0.46, 0.2, 0.4, 0.04, 0.42, 0.014], [0.12, 0.44, 0.15, 0.25, 0.11, 0.07, 0.018],
];

export function createAir(): (out: Strokes, cast: Cast, palm: V3, eye: V3, hero: Walker, duration?: number, upgraded?: boolean) => void {
  const next = random(77);
  const dial = createDial();
  // Great ones and small ones by turns, or they would stand like a fence.
  const breakers = Array.from({ length: 44 }, (_, i) => ({ a: ((i + next() * 0.8) / 44) * TURN, big: i % 3 ? 1.5 + 1 * next() : 2.6 + 1.5 * next(), lag: next(), seed: next() }));
  // The surf they rise out of: low strokes laid over one another, each a little steeper than the floor.
  const surf = Array.from({ length: 120 }, (_, i) => ({ a: ((i + next() * 1.2) / 120) * TURN, back: 0.15 + 0.85 * next(), long: 0.6 + 0.7 * next(), tall: 0.08 + 0.24 * next() ** 2, half: 0.045 + 0.05 * next(), tone: next(), seed: next() }));
  const crest = Array.from({ length: 56 }, (_, i) => ({ a: ((i + next() * 0.6) / 56) * TURN, seed: next(), lag: next() })).filter(({ lag }) => lag > 0.42);
  // Light that the wave leaves on the floor, in strokes that wind around the middle.
  const wake = Array.from({ length: 330 }, () => ({ r: 1 + 14.5 * Math.sqrt(next()), a: next() * TURN, seed: next(), long: 0.3 + 0.5 * next(), half: 0.045 + 0.06 * next() }));
  const trail = Array.from({ length: 80 }, (_, i) => ({ k: (i + 0.5) / 80, a: next() * TURN, off: 0.15 + next() * 0.95, seed: next() }));
  const motes = Array.from({ length: 360 }, (_, i) => ({
    x: next() * BLOCK, z: next() * BLOCK, y: 0.25 + 3 * next() ** 1.5, up: 0.5 + 2.1 * next(), away: (next() - 0.5) * 0.9, aside: (next() - 0.5) * 0.9,
    big: i % 18 === 0 ? 0.022 + 0.012 * next() : 0.012 + 0.015 * next(), halo: i % 18 === 0, chip: i % 8 === 2, seed: next(), tumbles: 2 + 5 * next(),
  }));

  function waves(out: Strokes, cast: Cast, hero: Place, duration: number): void {
    for (const { x, z, radius, power, way } of wavesAt(cast, hero, duration)) {
      if (power <= 0) continue;
      const grows = power * min(1, radius / 3.5);
      for (const { a, seed, big, lag } of breakers) {
        const r = radius - way * lag * 0.6;
        if (r < 0.3) continue;
        const [s, c] = [sin(a), cos(a)];
        // On its way back it stays lower: by then the nightmares stand close.
        const long = min(big * (way > 0 ? 1 : 0.7), r * 0.7) * grows;
        // The further up, the further it leans the way it runs.
        const place = ([u, v]: readonly [number, number]): V3 => [x + s * (r + way * v * long * 0.5) + c * (u - 0.3) * long, 0.05 + v * long, z + c * (r + way * v * long * 0.5) - s * (u - 0.3) * long];
        for (const { lane, from, to, parts, half: broad, color } of LANES) {
          for (let i = 0; i < parts; i++) {
            const [p, q] = [mix(from, to, i / parts), min(1, mix(from, to, (i + 1.35) / parts))];
            const [u0, u1] = [hook(p, lane), hook(q, lane)];
            const [du, dv] = [(u1[0] - u0[0]) / 2, (u1[1] - u0[1]) / 2];
            const chord = hypot(du, dv) || 1;
            const [nu, nv] = [-dv / chord, du / chord];
            const mid = hook((p + q) / 2, lane);
            const half = broad * (1.15 - 0.55 * p) * long * (0.8 + 0.4 * lag);
            if (half < 0.002) continue;
            const sag = ((u0[0] + u1[0]) / 2 - mid[0]) * nu + ((u0[1] + u1[1]) / 2 - mid[1]) * nv;
            const [px, py, pz] = place(mid);
            out.add([px, py + half + 0.01, pz], [(c * du + s * way * dv * 0.5) * long, dv * long, (-s * du + c * way * dv * 0.5) * long], [(c * nu + s * way * nv * 0.5) * half, nv * half, (-s * nu + c * way * nv * 0.5) * half], (sag * long) / half, mixed(color, GOLD, seed * 0.4), 0.8 + 0.35 * lag, seed + i * 0.17 + lane, SPINE, 0.45);
          }
        }
      }
      for (const { a, back, long: far, tall, half: broad, tone, seed } of surf) {
        const r = radius - way * back;
        if (r < 0.3) continue;
        const [s, c] = [sin(a), cos(a)];
        const long = min(far * (0.6 + r * 0.06), r * 0.4);
        const [up, half] = [tall * grows, broad * grows * (0.8 + r * 0.03)];
        if (half < 0.002) continue;
        // Bent along the ring it runs on, and rising towards the breakers' lips.
        const color = tone < 0.35 ? mixed(RUST, AMBER, tone / 0.35) : mixed(AMBER, GOLD, (tone - 0.35) / 0.65);
        out.add([x + s * r, 0.05 + half + up, z + c * r], [c * long, up, -s * long], [s * half * 0.9 * way, half * 0.18, c * half * 0.9 * way], ((-long * long) / (2 * r * half)) * way, color, 0.8 + 0.4 * seed, seed, SPINE, 0.6);
      }
      for (const { a, seed, lag } of crest) {
        const r = radius - way * lag * 0.25;
        if (r < 0.3) continue;
        const [s, c] = [sin(a), cos(a)];
        const long = ((r * PI) / 56) * (0.6 + 0.9 * seed);
        const half = (0.03 + 0.045 * seed) * grows;
        if (half < 0.002) continue;
        out.add([x + s * r, 0.05 + half, z + c * r], [c * long, 0, -s * long], [s * half, half * 0.5, c * half], (-long * long) / (2 * r * half), PALE, 0.9 + 0.3 * seed, seed, SPINE, 0.7);
      }
      for (const { r, a, seed, long, half } of wake) {
        const age = cast.t - (way > 0 ? passes(r) : returns(r, duration));
        const live = smooth(0, 0.03, age) * (1 - smooth(0.1, 0.28 + 0.3 * seed, age)) * min(1, r / 3);
        if (live <= 0.01 || r > waveOut(9)) continue;
        const turn = a + way * 0.35 * age;
        const [s, c] = [sin(turn), cos(turn)];
        const [tx, tz] = [c * 0.94 + s * 0.34 * way, -s * 0.94 + c * 0.34 * way];
        out.add([x + s * r, 0.035 + seed * 0.01, z + c * r], [tx * long, 0, tz * long], [tz * half * live, 0, -tx * half * live], (-long * long) / (2 * r * half), mixed(GOLD, mixed(AMBER, EMBER, smooth(0.45, 1, age / 0.5)), smooth(0.02, 0.2, age)), 0.95, seed, SPINE, 0.6);
      }
    }
  }

  function flightTrail(out: Strokes, cast: Cast, palm: V3, eye: V3, hero: Walker, duration: number, upgraded: boolean): void {
    const K = keysFor(duration);
    const { t } = cast;
    if (t <= K.flies || t >= K.hangs + 0.45) return;
    const gone = flight(t);
    const [fs, fc] = [sin(cast.heading), cos(cast.heading)];
    for (const { k, a, off, seed } of trail) {
      const wide = smooth(0, 0.04, gone - k) * (1 - smooth(K.flies + 0.3 + k * 0.45, K.flies + 0.62 + k * 0.5, t)) * (0.01 + 0.085 * k);
      if (wide <= 0.001) continue;
      const [p, q] = [pathAt(cast, palm, k, hero, eye, upgraded), pathAt(cast, palm, min(1, k + 0.03 + 0.06 * k), hero, eye, upgraded)];
      const spread = off * (0.1 + 2 * k);
      // They wind around the way it took.
      const turn = a + (gone - k) * 5;
      const [sx, sy] = [cos(turn) * spread, sin(turn) * spread * 0.7];
      out.add([p[0] + fc * sx, max(0.3, p[1] + sy), p[2] - fs * sx], [q[0] - p[0], q[1] - p[1], q[2] - p[2]], [-fc * wide, 0, fs * wide], 0, seed > 0.5 ? GOLD : PALE, 0.9 + seed * 0.3, seed, SPINE, 0.6);
    }
  }

  /** Where the eye was, a star goes off. */
  function star(out: Strokes, cast: Cast, palm: V3, eye: V3, hero: Walker, duration: number, upgraded: boolean): void {
    const K = keysFor(duration);
    const { t } = cast;
    const spark = smooth(K.shut + 0.06, K.line + 0.03, t) * (1 - smooth(K.line + 0.03, K.gone, t));
    if (spark <= 0) return;
    const [px, py, pz] = pathAt(cast, palm, 1, hero, eye, upgraded);
    const [fs, fc] = [sin(cast.heading), cos(cast.heading)];
    for (let i = 0; i < 16; i++) {
      const turn = (i / 16) * TURN;
      const long = (i % 4 === 0 ? 3.4 : i % 2 === 0 ? 1.6 : 0.8) * spark;
      const [dx, dy, half] = [-cos(turn), sin(turn), 0.12 * spark];
      out.add([px + fc * dx * long - fs, py + dy * long, pz - fs * dx * long - fc], [fc * dx * long, dy * long, -fs * dx * long], [fc * dy * half, -dx * half, -fs * dy * half], 0, i % 2 ? GOLD : PALE, 1.1, i / 16, SPINE, 0.3);
    }
  }

  /** The wave throws them up at once; then only the slow time of the nightmares moves them, and they hang at the top of their way. */
  function hanging(out: Strokes, cast: Cast, eye: V3, hero: Walker, duration: number, upgraded: boolean): void {
    const K = keysFor(duration);
    const { t } = cast;
    const back = wavesAt(cast, hero, duration)[1];
    for (const { x: ox, z: oz, y, up, away, aside, big, halo, chip, seed, tumbles } of motes) {
      let x = ox + BLOCK * Math.round((hero.x - ox) / BLOCK);
      let z = oz + BLOCK * Math.round((hero.z - oz) / BLOCK);
      const near = 1 - smooth(FAR - 1.8, FAR, hypot(x - hero.x, z - hero.z));
      if (near <= 0) continue;
      const born = passes(hypot(x - cast.x, z - cast.z));
      const age = t - born;
      if (age <= 0) continue;
      const slow = worldAt(t, duration) - worldAt(born, duration);
      let h = max(halo ? 0.2 : chip ? 0.1 : 0.09, y * (1 - exp(-age * 9)) + up * slow - 2.3 * slow * slow);
      x += away * slow;
      z += aside * slow;
      // He pushes them aside as he runs through.
      const [px, pz] = [x - hero.x, z - hero.z];
      const gap = hypot(px, pz) || 1;
      const shove = max(0, 0.75 - gap) * (1 - smooth(1.9, 2.4, h));
      [x, z] = [x + (px / gap) * shove, z + (pz / gap) * shove];
      // The wave that runs in takes them along.
      const caught = t > K.ends ? smooth(0, 2.2, gap - back.radius + 0.6) : 0;
      [x, z, h] = [x - px * caught * 0.4, z - pz * caught * 0.4, mix(h, 0.4, caught * 0.6)];
      const [ex, ey, ez] = [eye[0] - x, eye[1] - h, eye[2] - z];
      const far = hypot(ex, ey, ez) || 1;
      const size = big * (upgraded ? 1.45 : 1) * (1 - smooth(K.gone - 0.06, K.gone, t)) * near * smooth(0, 0.08, age) * (1 - caught) * smooth(CLEAR, CLEAR + 1.6, far) * (chip ? 1.5 : 1);
      if (size <= 0.002) continue;
      const flat = hypot(ex, ez) || 1;
      const [rx, rz] = [ez / flat, -ex / flat];
      if (chip) {
        // Flakes of the floor's own paint, turning in the air.
        const [rc, rs] = [cos(seed * 30 + slow * tumbles), sin(seed * 30 + slow * tumbles)];
        const thin = 0.35 + 0.65 * Math.abs(cos(seed * 9 + slow * tumbles * 0.7));
        out.add([x, h, z], [rx * rc * size * 1.7, rs * size * 1.7, rz * rc * size * 1.7], [-rx * rs * size * thin, rc * size * thin, -rz * rs * size * thin], 0.3, CHIP[floor(seed * 3)]!, 0.9 + seed * 0.5, seed, 0, 0.5);
        continue;
      }
      // A drop of light; the greater ones hang like small stars, with a ring of strokes that hardly turns.
      const color = seed > 0.55 ? PALE : GOLD;
      const tail = min(0.25, y * 0.27 * exp(-age * 9)) * (1 - caught);
      if (tail > size * 1.9) {
        // While it is thrown up and outwards it is one long drop that leans the way the wave ran.
        const from = hypot(x - cast.x, z - cast.z) || 1;
        const lean = 0.35 + 0.35 * ((seed * 11) % 1);
        const [lx, ly, lz] = [((x - cast.x) / from) * sin(lean) * tail, cos(lean) * tail, ((z - cast.z) / from) * sin(lean) * tail];
        out.add([x - lx, max(0.05 + tail, h - ly), z - lz], [-lx, -ly, -lz], [rx * size, 0, rz * size], 0, mixed(color, GOLD, seed), 1, seed, POINTED, 0.5);
      } else if (halo) out.add([x, h, z], [rx * size, 0, rz * size], [0, size, 0], 0, color, 1.2, seed, 0, 0);
      else {
        const [c, s] = [cos(seed * 40), sin(seed * 40)];
        out.add([x, h, z], [rx * c * size * 1.9, s * size * 1.9, rz * c * size * 1.9], [-rx * s * size * 0.8, c * size * 0.8, -rz * s * size * 0.8], 0.6, color, 1.2, seed, SPINE, 0.2);
      }
      // None of the greater ones between him and what he aims at.
      if (halo && Math.abs(cos(hero.yaw) * (x - eye[0]) - sin(hero.yaw) * (z - eye[2])) > 0.7) {
        for (let i = 0; i < 9; i++) {
          const outer = i > 3;
          const [turn, r] = [(outer ? (i - 4) / 5 : i / 4) * TURN + seed * 9 + slow * (outer ? 0.6 : 1), size * (outer ? 3.1 : 1.9)];
          const [c, s] = [cos(turn), sin(turn)];
          // A little out of the round, so that they wind outwards.
          const [tx, ty] = [-s * 0.95 + c * 0.3, c * 0.95 + s * 0.3];
          const [long, half] = [r * (outer ? 0.4 : 0.62), size * (outer ? 0.26 : 0.36)];
          out.add([x + rx * c * r, h + s * r, z + rz * c * r], [rx * tx * long, ty * long, rz * tx * long], [rx * c * half, s * half, rz * c * half], (-long * long) / (2 * r * half), outer ? AMBER : GOLD, 0.95, seed + i * 0.13, SPINE, 0.4);
        }
      }
    }
  }

  /** The first and the last tenth of a second: a crack of light at his palm, and strokes that close around him as time comes back. */
  const cracks = Array.from({ length: 18 }, (_, i) => ({ a: ((i + next() * 0.6) / 18) * TURN, far: 0.5 + 0.7 * next(), seed: next() }));
  const coil = Array.from({ length: 30 }, () => ({ a: next() * TURN, y: 0.12 + 1.7 * next(), far: 0.7 + 0.5 * next(), seed: next() }));
  function snaps(out: Strokes, cast: Cast, palm: V3, eye: V3, hero: Place, duration: number): void {
    const K = keysFor(duration);
    const { t } = cast;
    if (t < 0.24) {
      const [k, thin] = [1 - (1 - t / 0.24) ** 3, smooth(0, 0.04, t) * (1 - smooth(0.1, 0.24, t))];
      const [x, y, z] = palmPoint(cast, palm);
      const [ex, ez] = [eye[0] - x, eye[2] - z];
      const flat = hypot(ex, ez) || 1;
      const [rx, rz] = [ez / flat, -ex / flat];
      for (const { a, far, seed } of cracks) {
        const [c, s] = [cos(a), sin(a) * 0.75];
        const [r, long, half] = [0.12 + 0.62 * k * far, 0.05 + 0.16 * far * thin, 0.014 * thin * far];
        if (half > 0.001) out.add([x + rx * c * r, y + s * r, z + rz * c * r], [rx * c * long, s * long, rz * c * long], [-rx * s * half, c * half, -rz * s * half], 0, seed > 0.4 ? PALE : GOLD, 1.2, seed, SPINE, 0.2);
      }
    }
    const shut = smooth(K.gone - 0.2, K.gone, t);
    if (shut <= 0 || shut >= 1) return;
    for (const { a, y, far, seed } of coil) {
      const [r, turn] = [far * mix(1.05, 0.5, shut), a + 2.4 * shut];
      const [s, c] = [sin(turn), cos(turn)];
      const [long, half] = [r * 0.3, 0.013 * (0.5 + seed) * smooth(0, 0.3, shut) * (1 - smooth(0.6, 1, shut))];
      if (half > 0.001) out.add([hero.x + s * r, y + half + 0.16 * long, hero.z + c * r], [c * long, 0.16 * long, -s * long], [s * half * 0.3, half, c * half * 0.3], 0, seed > 0.5 ? GOLD : PALE, 1, seed, SPINE, 0.5);
    }
  }

  /**
   * Where he was a moment ago: he alone is quick. Eight times a second a picture of him stays behind, drawn in a few strokes
   * of light, and burns out from gold to violet; threads run from one to the next.
   */
  const PAST = 56;
  const BEAT = 0.12;
  const past = Array.from({ length: PAST }, () => ({ x: 0, z: 0, t: -9 }));
  const threads = Array.from({ length: 9 }, () => ({ y: 0.2 + 1.35 * next(), side: (next() - 0.5) * 0.5, seed: next(), late: 0.05 + next() * 0.1, long: 0.07 + 0.09 * next(), half: 0.004 + 0.007 * next() }));
  let [head, last] = [0, -1];
  const was = (t: number): Place => {
    let [a, b] = [past[head]!, past[head]!];
    for (let i = 1; i < PAST && a.t > t; i++) [b, a] = [a, past[(head - i + PAST) % PAST]!];
    const k = b.t > a.t ? max(0, min(1, (t - a.t) / (b.t - a.t))) : 0;
    return a.t < 0 ? b : { x: mix(a.x, b.x, k), z: mix(a.z, b.z, k) };
  };
  function wakeOfHim(out: Strokes, cast: Cast, eye: V3, hero: Place, duration: number): void {
    const K = keysFor(duration);
    const { t } = cast;
    if (t < last) for (const one of past) one.t = -9;
    // Not every picture of a very quick screen, or they would not reach back far enough.
    if (t < last || t - past[head]!.t > 0.012) {
      head = (head + 1) % PAST;
      Object.assign(past[head]!, { x: hero.x, z: hero.z, t });
    }
    last = t;
    const slow = smooth(0.3, 0.7, t) * (1 - smooth(K.ends, K.shut, t));
    if (slow <= 0) return;
    for (const { y, side, seed, late, long, half: broad } of threads) {
      const [a, b] = [was(t - late), was(t - late - long)];
      const [dx, dz] = [a.x - b.x, a.z - b.z];
      const gone = hypot(dx, dz);
      if (gone < 0.1) continue;
      const [nx, nz] = [dz / gone, -dx / gone];
      const [x, z] = [(a.x + b.x) / 2 + nx * side, (a.z + b.z) / 2 + nz * side];
      const [ex, ez] = [eye[0] - x, eye[2] - z];
      const far = hypot(ex, ez) || 1;
      // None across his own back, when he runs away from the camera.
      const beside = smooth(0.25, 0.6, Math.abs((x - hero.x) * ez - (z - hero.z) * ex) / far);
      const half = broad * slow * smooth(0.2, 0.6, gone) * beside * smooth(1.6, 2.5, far);
      if (half <= 0.001) continue;
      out.add([x, y, z], [dx / 2, 0, dz / 2], [nx * half * 0.5, half, nz * half * 0.5], sin(seed * 40) * 0.8, seed > 0.4 ? GOLD : AMBER, 0.95, seed, SPINE, 0.6);
    }
    const beat = floor(t / BEAT);
    for (let i = 0; i < 4; i++) {
      const at = (beat - i) * BEAT;
      const age = (t - at) / (BEAT * 3.4);
      if (at < 0.3 || age >= 1) continue;
      const [here, before] = [was(at), was(at - 0.05)];
      const quick = smooth(1.4, 3.2, hypot(here.x - before.x, here.z - before.z) / 0.05);
      const [px, pz] = [here.x - hero.x, here.z - hero.z];
      const [ex, ez] = [eye[0] - here.x, eye[2] - here.z];
      const far = hypot(ex, ez) || 1;
      const [rx, rz] = [ez / far, -ex / far];
      // One that lies straight behind him, before the camera, is only a hint, so that it never hides him or what he aims at.
      const beside = mix(0.3, 1, smooth(0.1, 0.55, Math.abs(px * rx + pz * rz)));
      const live = quick * slow * beside * smooth(0.3, 0.8, hypot(px, pz)) * smooth(1.6, 2.5, far) * (1 - age) ** 0.8 * smooth(0, 0.12, age);
      if (live < 0.06) continue;
      // Of a man who runs across the picture only the back is drawn: whole figures would stand there like a fence.
      const across = ((here.x - before.x) * rx + (here.z - before.z) * rz) / (hypot(here.x - before.x, here.z - before.z) || 1);
      for (const side of [-1, 1]) {
        const drawn = live * smooth(0.25, 0.75, 0.5 - 0.5 * side * across);
        if (drawn < 0.06) continue;
        GHOST.forEach(([au, av, mu, mv, bu, bv, broad], n) => {
          const [du, dv] = [(side * (bu - au)) / 2, (bv - av) / 2];
          const long = hypot(du, dv);
          const half = broad * drawn;
          const [nu, nv] = [-dv / long, du / long];
          const sag = ((side * (au + bu)) / 2 - side * mu) * nu + ((av + bv) / 2 - mv) * nv;
          const seed = (n * 0.37 + (beat - i) * 0.61 + (side + 1) * 0.11) % 1;
          out.add([here.x + rx * side * mu, mv, here.z + rz * side * mu], [rx * du, dv, rz * du], [rx * nu * half, nv * half, rz * nu * half], sag / half, mixed(seed > 0.4 ? GOLD : PALE, [0.5, 0.26, 0.95], smooth(0.15, 0.85, age)), 0.95, seed, SPINE, 0.6);
        });
      }
    }
  }

  /** Shimmering suspended golden time-motes & 4-point star flecks floating around the arena when upgraded. */
  const zenithMotes = Array.from({ length: 64 }, (_, i) => ({
    a: (i / 64) * TURN + next() * 0.2,
    r: 2.8 + 8.5 * Math.sqrt(next()),
    y: 0.65 + 4.4 * next(),
    size: 0.045 + 0.055 * next(),
    seed: next(),
  }));
  function zenithTimeMotes(out: Strokes, cast: Cast, eye: V3, hero: Walker, duration: number): void {
    const K = keysFor(duration);
    const { t } = cast;
    const env = smooth(0.35, 1.0, t) * (1 - smooth(K.ends, K.gone, t));
    if (env <= 0.01) return;
    for (const { a, r, y, size, seed } of zenithMotes) {
      const turn = a + t * 0.08 * (seed > 0.5 ? 1 : -1);
      const x = hero.x + sin(turn) * r;
      const z = hero.z + cos(turn) * r;
      const h = max(0.35, y + 0.22 * sin(t * 1.4 + seed * 31));
      const [ex, ey, ez] = [eye[0] - x, eye[1] - h, eye[2] - z];
      const far = hypot(ex, ey, ez) || 1;
      if (far < CLEAR) continue;
      // Keep direct crosshair corridor clear.
      if (Math.abs(cos(hero.yaw) * (x - eye[0]) - sin(hero.yaw) * (z - eye[2])) < 0.7 && h < 2.2) continue;
      const flat = hypot(ex, ez) || 1;
      const [rx, rz] = [ez / flat, -ex / flat];
      const twinkle = 0.7 + 0.55 * sin(t * 5.2 + seed * 47);
      const s = size * env * twinkle * smooth(CLEAR, CLEAR + 1.5, far);
      if (s <= 0.003) continue;
      out.add([x, h, z], [rx * s * 2.2, 0, rz * s * 2.2], [0, s * 0.34, 0], 0, PALE, 1.35, seed, SPINE, 0.15);
      out.add([x, h, z], [0, s * 2.2, 0], [rx * s * 0.34, 0, rz * s * 0.34], 0, GOLD, 1.35, seed + 0.17, SPINE, 0.15);
    }
  }

  return (out, cast, palm, eye, hero, duration = 5, upgraded = false) => {
    out.count = 0;
    waves(out, cast, hero, duration);
    dial(out, cast, eye, hero, duration, upgraded);
    snaps(out, cast, palm, eye, hero, duration);
    flightTrail(out, cast, palm, eye, hero, duration, upgraded);
    star(out, cast, palm, eye, hero, duration, upgraded);
    hanging(out, cast, eye, hero, duration, upgraded);
    wakeOfHim(out, cast, eye, hero, duration);
    if (upgraded) zenithTimeMotes(out, cast, eye, hero, duration);
  };
}
