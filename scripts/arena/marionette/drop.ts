import { ATTACKS } from "../../../src/arena/marionette-acts";
import { add, arc, type Brush, flung, held, odd, PAINTS, pick, pulse, round, smooth, type Spot, TAU, type V } from "./brush";

/** The drop: a ring that follows him, a second ring that closes in on it, a shadow that grows, the blow, and the strings it shakes out of the sky. */

const { up: UP, aims: AIMS, lands: LANDS, radius: RADIUS, seconds: SECONDS } = ATTACKS.drop;
const { white, hot, ember, red, crimson, blood, wine, plum, night, storm, violet, dust, ash, wood, bark } = PAINTS;

/** The second ring is on the first at the very moment of the blow. It comes evenly, so that he can count on it. */
export const closingAt = (at: number): number => RADIUS + 2.8 * (1 - held((at - UP) / (LANDS - UP)));
/** The blow runs outward and ends at the ring. */
const RUNS = 0.2;
export const shockAt = (at: number): number => RADIUS * (1 - (1 - held((at - LANDS) / RUNS)) ** 2);

/** It is snatched up: red strokes shoot into the sky where it stood, and dust is drawn in after it. */
function snatched(to: Brush, spot: Spot, at: number): void {
  const t = at - UP + 0.12;
  if (t < 0 || t > 0.75) return;
  for (let k = 0; k < 30; k++) {
    const own = t - 0.14 * odd(k);
    if (own <= 0 || own > 0.42) continue;
    const p = held(own / 0.42);
    const turn = odd(k, 1) * TAU;
    const [r, low] = [0.12 + 0.6 * odd(k, 2), 30 * own * own * (0.6 + 0.8 * odd(k, 3))];
    const at_ = (up: number, more: number): V => round(spot, turn + more, r * (1 - 0.4 * p), low + up);
    to.ribbon(at_(0.9 + 4 * own, 0.5), at_(0.5 + 2 * own, 0.1), at_(0, -0.2), (0.02 + 0.035 * odd(k, 5)) * Math.sin(Math.PI * Math.min(1, 0.15 + p * 0.85)), pick([crimson, red, ember, plum], odd(k, 4)), 1.6, k, 0.4);
  }
  for (let k = 0; k < 22; k++) {
    const p = held((t - 0.15 * odd(k, 6)) / 0.55);
    if (p <= 0 || p >= 1) continue;
    const [turn, r] = [odd(k, 7) * TAU + p * 2.6, 1.7 * (1 - p) ** 1.3 + 0.12];
    const y = 0.05 + 0.55 * p * p;
    to.curl(round(spot, turn - 0.45, r * 1.12, y * 0.8), round(spot, turn, r * 1.1, y), round(spot, turn + 0.45, r * 0.9, y * 1.15 + 0.05), (0.02 + 0.035 * odd(k, 8)) * Math.sin(Math.PI * p) * (1 - 0.5 * p), pick([dust, ash, violet], odd(k, 9)), 40 + k, 0.4);
  }
}

function rings(to: Brush, spot: Spot, at: number, eye: V | null): void {
  if (at <= UP || at > LANDS + 0.16) return;
  const on = smooth(UP, UP + 0.18, at) * (1 - smooth(LANDS, LANDS + 0.16, at));
  const near = held((at - UP) / (LANDS - UP));
  /** From here on it stands still: the ring snaps tight. */
  const set = smooth(AIMS, AIMS + 0.07, at);
  const snap = set * (1 - smooth(AIMS + 0.07, AIMS + 0.3, at));
  // What lies further away is painted broader, or the far side of the ring would be a hair.
  const broad = (p: V): number => (eye ? 1 + 1.1 * smooth(3, 8, Math.hypot(p[0] - eye[0], p[2] - eye[2])) : 1);
  // The shadow: dark strokes that turn like water over a drain, closer and closer.
  const dark = 0.35 + 1.5 * near ** 1.5;
  for (let k = 0; k < 110; k++) {
    const r = Math.max(0.05, dark * Math.sqrt((k + 0.5) / 110) * (0.9 + 0.12 * odd(k)));
    const turn = k * 2.39996 + at * (1.6 - r * 0.4);
    const half = Math.min(1, (0.16 + 0.2 * odd(k, 1)) / r);
    to.floor(round(spot, turn - half, r * 1.12, 0.024), round(spot, turn, r * (2 - Math.cos(half)), 0.024 + 0.006 * odd(k, 2)), round(spot, turn + half, r * 0.86, 0.024), (0.05 + 0.08 * odd(k, 3)) * (0.6 + 0.42 * dark) * on, pick([night, night, storm, night, wine], odd(k, 4)), 0.7, 1200 + k, 0.6);
  }
  // The ring itself is as wide as the blow: dark broad strokes, hot ones on them. Until it is set it hangs loose and turns.
  for (let k = 0; k < 96; k++) {
    const under = k % 2 === 0;
    const loose = (1 - set) * 0.09 * Math.sin(k * 2.4 + at * 9);
    const beat = pulse(near, 4) * near;
    const turn = (k / 96) * TAU + at * 0.5;
    const spread = broad(round(spot, turn, RADIUS, 0));
    const wide = (under ? 0.06 + 0.012 * set : 0.022 + 0.022 * odd(k, 5) + 0.012 * set) * Math.min(1.8, spread) * (0.8 + 0.25 * near + 0.2 * beat + 0.25 * snap);
    const r = RADIUS - Math.max(under ? 0.01 + wide : 0.03 + wide, 0.05) - Math.abs(loose);
    arc(to, spot, turn, 0.066 + 0.022 * odd(k), Math.max(RADIUS - 0.2, r), under ? 0.036 : 0.046, wide * on, under ? pick([crimson, blood, red], odd(k, 6)) : pick([ember, hot, ember], odd(k, 7)), (under ? 1.15 : 1.65) + 0.45 * set + 0.5 * beat, 100 + k, loose * 0.4);
  }
  // The other ring closes in on it: comets that run round it and inward, one behind the other, low over the floor.
  const far = closingAt(at);
  /** Then it is driven into the first one. */
  const sunk = 1 - smooth(LANDS, LANDS + 0.1, at);
  const beat_ = pulse(near, 4) * near;
  for (let i = 0; i < 34; i++) {
    const turn = ((i + 0.3 * odd(i, 30)) / 34) * TAU - at * 0.9;
    const spread = broad(round(spot, turn, far, 0));
    const own = on * smooth(UP, UP + 0.3, at) * sunk * (0.8 + 0.3 * near + 0.25 * beat_);
    const long = 0.62 * (0.8 + 0.4 * odd(i, 31));
    // Its head is on the ring; its tail is behind it and further out, and comes down to the floor.
    const p = (back: number, y: number): V => round(spot, turn + back / far, far + 0.36 * (Math.max(0, back) / long) ** 1.6, y);
    const high = 0.05 + 0.07 * near + 0.05 * beat_;
    to.floor(p(0, 0.03), p(long * 0.6, 0.03), p(long * 1.35, 0.03), 0.11 * own * spread, pick([blood, wine, crimson], odd(i, 32)), 0.9, 200 + i, 0.35);
    to.air(p(-0.04, high), p(long * 0.4, high * 1.15), p(long, 0.045), 0.05 * own * Math.sqrt(spread), i % 4 ? pick([ember, red], odd(i, 33)) : hot, 1.5 + 0.4 * near + 0.4 * beat_, 240 + i, 0.2);
    // What it leaves on the floor: scratches that run outward from it.
    for (const n of [0, 1]) {
      const k = i * 2 + n;
      const [from, side] = [0.14 + 0.5 * n + 0.2 * odd(k, 33), (odd(k, 34) - 0.5) * 0.5];
      const q = (out: number, more: number): V => round(spot, turn + (side + more) / far, far + out, 0.04);
      to.floor(q(from, 0), q(from + 0.45, 0.12), q(from + 0.8 + 0.5 * odd(k, 35), 0.34), (0.06 - 0.018 * n) * own * spread, pick(n ? [wine, plum, blood] : [red, crimson], odd(k, 36)), 1.4 - 0.35 * n, 280 + k, 0.3);
    }
  }
  // Flames that lie flat along the ring, blown round it, for eyes that look ahead.
  for (let k = 0; k < 64; k++) {
    const turn = ((k + 0.7 * odd(k)) / 64) * TAU + at * 0.5;
    const beat = pulse(near, 4, 0.1 * odd(k, 9)) * near;
    const high = (0.05 + 0.09 * near + 0.09 * set + 0.1 * beat) * (0.5 + 0.9 * odd(k, 1)) * (0.88 + 0.12 * Math.sin(at * 21 + k));
    const long = (0.14 + 0.13 * odd(k, 11)) * (1 + 0.3 * set);
    to.air(round(spot, turn, RADIUS - 0.07, 0.03), round(spot, turn + long * 0.55, RADIUS - 0.03, high * 0.5), round(spot, turn + long, RADIUS - 0.16, high), (0.026 + 0.028 * odd(k, 3)) * on * Math.sqrt(broad(round(spot, turn, RADIUS, 0))), pick([ember, red, crimson, hot], odd(k, 2)), 1.4 + 0.35 * set + 0.4 * beat, 1100 + k, 0.25);
  }
  // At the end strokes fall with it.
  const falls = held((at - LANDS + 0.3) / 0.3);
  if (falls > 0 && falls < 1) for (let k = 0; k < 26; k++) {
    const p = round(spot, odd(k, 5) * TAU, 0.75 + 0.6 * odd(k, 6), Math.max(0.1, 12 * (1 - falls ** 2) + 3 * odd(k, 7)));
    to.ribbon(p, [p[0], p[1] + 1.2, p[2]], [p[0], p[1] + 2 + 1.4 * odd(k, 9), p[2]], (0.02 + 0.04 * odd(k, 10)) * smooth(0, 0.3, falls), pick([crimson, red, violet, plum], odd(k, 8)), 1.4, 380 + k, 0.4);
  }
}

function blow(to: Brush, spot: Spot, at: number): void {
  const since = at - LANDS;
  if (since < 0 || at >= SECONDS) return;
  const front = shockAt(at);
  /** The wave stands at the ring for a moment, breaks and washes back. */
  const breaks = smooth(RUNS * 0.8, RUNS + 0.34, since);
  // The flash: a star of the hottest paint under it.
  const flash = 1 - held(since / 0.15);
  if (flash > 0) for (let k = 0; k < 30; k++) {
    const turn = ((k + 0.7 * odd(k)) / 30) * TAU;
    const [a, b] = [0.2 + front * 0.25, Math.min(RADIUS, 0.5 + front * (0.55 + 0.5 * odd(k, 1)))];
    to.floor(round(spot, turn, a, 0.06), round(spot, turn + 0.03, (a + b) / 2, 0.06), round(spot, turn, b, 0.06), (0.05 + 0.1 * odd(k, 2)) * flash, k % 3 ? white : hot, 2.3, 400 + k, 0.35);
  }
  if (breaks < 1) {
    const [r, stands] = [Math.max(0.3, front - 0.12 - 0.5 * breaks), (0.42 + 0.5 * Math.sin(Math.PI * Math.min(1, 0.25 + 0.6 * (front / RADIUS)))) * (1 - breaks)];
    // The crest: every stroke is blown round as it climbs, and breaks over outward at the top, ragged and uneven.
    for (let k = 0; k < 104; k++) {
      const turn = (k / 104) * TAU + 0.08 * odd(k, 3);
      const high = stands * (0.3 + 1.05 * odd(k, 4) ** 1.4) * (0.8 + 0.2 * Math.sin(turn * 5 + 1));
      const lag = 0.3 * odd(k, 5);
      const slant = 0.22 + 0.3 * odd(k, 15);
      const out = (k_: number): number => Math.max(0.05, Math.min(RADIUS, k_));
      to.ribbon(round(spot, turn - slant, out(r + 0.16 - lag), high * (0.75 + 0.4 * odd(k, 16))), round(spot, turn - slant * 0.35, out(r - 0.02 - lag), high * 1.2), round(spot, turn + slant * 0.5, out(r - 0.42 - lag), 0.04), (0.022 + 0.05 * odd(k, 6) ** 1.5) * (1 - breaks) ** 0.7, pick(lag < 0.06 ? [hot, ember, hot] : lag < 0.17 ? [ember, red, red, crimson] : [crimson, wine, plum, red], odd(k, 7)), 2 - 2.6 * lag - 0.6 * breaks, 440 + k, 0.8);
    }
    // Its tips tear off and fly.
    for (let k = 0; k < 40; k++) {
      const turn = ((k + odd(k, 17)) / 40) * TAU;
      const own = Math.max(0.1, Math.min(RADIUS - 0.1, r + 0.1 * odd(k, 18)));
      const y = stands * (0.7 + 0.9 * odd(k, 19)) + 0.05;
      to.air(round(spot, turn - 0.12, own, y + 0.08), round(spot, turn - 0.05, own, y + 0.05), round(spot, turn, own - 0.08, y - 0.03), (0.016 + 0.026 * odd(k, 20)) * (1 - breaks), k % 3 ? ember : white, 2, 1180 + k, 0.4);
    }
    // Its foot, and what runs behind it.
    for (let k = 0; k < 44; k++) arc(to, spot, (k / 44) * TAU, 0.085, Math.max(0.2, front - 0.1), 0.05, (0.05 + 0.04 * odd(k, 8)) * (1 - breaks), pick([ember, hot, red], odd(k, 9)), 1.9, 530 + k);
    for (let k = 0; k < 70; k++) {
      const turn = odd(k, 10) * TAU;
      const [b, long] = [front * Math.sqrt(odd(k, 11)) * 0.95, 0.25 + 0.4 * odd(k, 12)];
      to.floor(round(spot, turn, Math.max(0.1, b), 0.042), round(spot, turn + 0.05, Math.max(0.1, b - long / 2), 0.042), round(spot, turn, Math.max(0.08, b - long), 0.042), (0.03 + 0.07 * odd(k, 13)) * (1 - breaks), pick([red, crimson, blood, plum], odd(k, 14)), 1.5 - 0.5 * breaks, 580 + k, 0.4);
    }
  }
  // Cracks that glow and go out.
  const heat = 1 - smooth(0.3, SECONDS - LANDS - 0.15, since);
  const shut = 1 - smooth(SECONDS - LANDS - 0.4, SECONDS - LANDS - 0.05, since);
  for (let k = 0; k < 12; k++) {
    let turn = ((k + 0.7 * odd(k, 5)) / 12) * TAU;
    let [r, from] = [0.35, round(spot, turn, 0.35, 0.03)];
    for (let part = 0; part < 4; part++) {
      const long = (0.32 + 0.36 * odd(k * 5 + part, 6)) * held((since / 0.12) * 4 - part + 0.4);
      if (long <= 0.02) break;
      turn += (odd(k * 5 + part, 7) - 0.5) * 0.8 / (0.6 + r);
      r = Math.min(RADIUS - 0.1, r + long);
      const next = round(spot, turn, r, 0.03);
      const middle: V = [(from[0] + next[0]) / 2, 0.03, (from[2] + next[2]) / 2];
      to.floor(from, middle, next, (0.085 - part * 0.015) * shut, night, 1, 660 + k * 5 + part, 0.8);
      to.floor([from[0], 0.036, from[2]], [middle[0], 0.036, middle[2]], [next[0], 0.036, next[2]], (0.042 - part * 0.007) * heat, part < 2 ? ember : red, 0.7 + 1.3 * heat, 730 + k * 5 + part, 0.8);
      from = next;
    }
  }
  // Dust: clouds that roll outward, rise and thin out. They do not leave the ring.
  for (let k = 0; k < 40; k++) {
    const p = since / (0.55 + 0.65 * odd(k, 8));
    if (p >= 1) continue;
    const size = (0.17 + 0.18 * odd(k, 12)) * (0.45 + 0.85 * Math.sqrt(p));
    const r = Math.min(RADIUS - size * 1.3, (0.8 + 2 * odd(k, 10)) * (1 - (1 - p) ** 3));
    const y = size * 0.7 + 0.45 * odd(k, 11) * Math.sin(Math.PI * Math.min(1, p * 0.75)) * (1.2 - 0.28 * r);
    to.puff(round(spot, ((k + 0.8 * odd(k, 9)) / 40) * TAU * 3 + p * 0.25, r, y), size, pick([dust, ash, dust, ash], odd(k, 13)), smooth(0.12, 0.95, p), 800 + k);
  }
  // Splintered planks: thrown up, they fall, leap once more and lie there until it is taken up again.
  const lie = 1 - smooth(SECONDS - LANDS - 0.4, SECONDS - LANDS - 0.05, since);
  for (let k = 0; k < 44; k++) {
    const { y, goes, lies } = flung(2.4 + 3.2 * odd(k, 14), since, 13);
    const p = round(spot, odd(k, 15) * TAU, 0.5 + (1.4 + 2.6 * odd(k, 16)) * goes, 0.045 + y);
    const [spin, roll] = [odd(k, 17) * TAU + goes * (6 + 9 * odd(k, 18)), odd(k, 19) * TAU + goes * 3];
    const long = 0.07 + 0.25 * odd(k, 20) ** 1.7;
    const tilt = lies ? 0 : Math.sin(spin) * Math.min(1, y / long);
    const flat = Math.sqrt(1 - tilt * tilt);
    const way: V = [Math.cos(roll) * long * flat, tilt * long, Math.sin(roll) * long * flat];
    to.chip(p, way, (0.02 + 0.045 * odd(k, 21)) * smooth(0, 0.04, since) * lie, pick([wood, bark, wood, bark], odd(k, 24)), 930 + k, y < 0.02 ? [0, 1, 0] : null);
  }
  // Sparks among them.
  for (let k = 0; k < 26; k++) {
    const own = since - 0.03 * odd(k, 25);
    const life = 0.5 + 0.5 * odd(k, 26);
    if (own <= 0 || own > life) continue;
    const { y, goes } = flung(2 + 3 * odd(k, 27), own, 12);
    const p = round(spot, odd(k, 28) * TAU, Math.min(RADIUS - 0.15, 0.4 + 2.8 * goes * odd(k, 29)), 0.05 + y);
    to.air(p, [p[0], p[1] - 0.03, p[2]], add(p, [0.02, -0.09 - 0.05 * y, 0.02]), 0.028 * (1 - own / life), k % 3 ? ember : hot, 1.8, 980 + k, 0.4);
  }
}

/** The blow shakes strings out of the sky. They come down all about it, fold up on the floor, and are drawn up again as it is. */
function shaken(to: Brush, spot: Spot, at: number): void {
  const since = at - LANDS;
  if (since <= 0 || at >= SECONDS) return;
  const up = smooth(SECONDS - LANDS - 0.34, SECONDS - LANDS, since);
  for (let k = 0; k < 13; k++) {
    const own = since - 0.01 - 0.14 * odd(k, 71);
    if (own <= 0) continue;
    const [turn, far, long, way] = [((k + 0.8 * odd(k, 72)) / 13) * TAU, 1.15 + 1.15 * odd(k, 73), 2.6 + 1.8 * odd(k, 74), odd(k, 75) * TAU];
    const low = 4.9 + 1.4 * odd(k, 76) - 9 * own * own - 7.5 * own;
    const still = smooth(0.35, 0.7, own);
    to.string((u) => {
      const h = low + u * long;
      const lain = Math.max(0, -h);
      const p = round(spot, turn, far, 0);
      const whips = 0.3 * (1 - still) * Math.min(1, own * 5);
      const curl = 0.2 * Math.min(1, lain * 2);
      const q: V = [p[0] + Math.sin(way) * lain * 0.16 + curl * Math.sin(lain * 4.4 + k) + whips * Math.sin(u * 8 + at * 17 + k), Math.max(0.045 + 0.03 * u, h) + 4 * up * up * u, p[2] + Math.cos(way) * lain * 0.16 + curl * Math.cos(lain * 4.4 + k) + whips * Math.cos(u * 7 + at * 15 + k)];
      // None of it lies outside the ring.
      const r = Math.hypot(q[0] - spot.x, q[2] - spot.z);
      return r > RADIUS - 0.05 ? [spot.x + ((q[0] - spot.x) * (RADIUS - 0.05)) / r, q[1], spot.z + ((q[2] - spot.z) * (RADIUS - 0.05)) / r] : q;
    }, 8, 0.017 * (1 - up), k % 3 ? crimson : red, 1.7 - 0.8 * still, 1240 + k);
  }
}

/** `from` is where it stands, `target` where it will come down. */
export function drop(to: Brush, from: Spot, target: { x: number; z: number }, at: number, eye: V | null = null): void {
  const spot: Spot = { ...target, heading: 0 };
  if (at < UP + 0.65) snatched(to, from, at);
  rings(to, spot, at, eye);
  blow(to, spot, at);
  shaken(to, spot, at);
}
