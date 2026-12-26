import { type Post, POSTS } from "../../../src/arena/place";
import { ATTACKS, BOSS, SLUMP } from "../../../src/arena/marionette-acts";
import { arc, type Brush, held, knot, mix, odd, PAINTS, pick, pulse, round, smooth, type Spot, TAU, type V } from "./brush";

/** The whirl: wind that winds itself up around it, as wide as it hurts; and its strings about a post when it runs into one. */

const { spins: [SPINS, STOPS], reach: REACH } = ATTACKS.whirl;
const { white, hot, ember, red, crimson, blood, wine, plum, mauve, violet, lilac, dust, ash } = PAINTS;

/** How far the wind has turned: it gathers speed, whirls, and runs out. */
export function windAt(at: number): number {
  const wind = 1.5 * Math.min(at, SPINS) ** 2 / SPINS;
  const whirls = Math.max(0, Math.min(at, STOPS) - SPINS) * 9.5;
  return wind * 2 + whirls + 9.5 * 0.1 * held((at - STOPS) / 0.2);
}

export function whirl(to: Brush, { x, z }: { x: number; z: number }, at: number): void {
  const spot: Spot = { x, z, heading: 0 };
  const on = smooth(0, 0.16, at) * (1 - smooth(STOPS - 0.05, STOPS + 0.17, at));
  if (on <= 0) return;
  /** As it dies its strokes draw together, so that no web of hairs is left. */
  const short = 0.15 + 0.85 * (1 - smooth(STOPS - 0.05, STOPS + 0.13, at));
  const wound = held(at / SPINS);
  const goes = smooth(SPINS - 0.05, SPINS + 0.1, at);
  const spin = windAt(at);
  /** Beats that run inwards while it winds itself up: the last one is when it goes off. */
  const beat = (r: number): number => (at < SPINS ? pulse(wound, 3, 0.25 * (r / REACH)) * wound : 0);
  // A maelstrom: broad arms that run in from outside, dark below, hot on their ridges, plum between them.
  for (let coat = 0; coat < 2; coat++) for (let arm = 0; arm < 8; arm++) for (let i = 0; i < 8; i++) {
    const k = coat * 80 + arm * 8 + i;
    const u = (i + 0.5 * odd(k, 11)) / 8;
    const wide = coat ? 0.022 + 0.042 * odd(k, 12) : 0.05 + 0.075 * odd(k, 12) * (0.4 + 0.6 * u);
    const far = REACH - wide - 0.03;
    const r = mix(0.6, far - 0.06, u ** 0.85);
    const turn = ((arm + 0.35 * odd(k, 13)) / 8) * TAU + spin * (1 + 0.12 * (1 - u)) - u * u * 1.3;
    const there = smooth(0, 0.4, wound * 1.5 - (1 - u) * 0.8);
    const half = (coat ? 0.3 : 0.42) * (0.7 + 0.6 * odd(k, 14)) * short / (r + 0.35);
    const cool = arm % 2 === 1;
    to.floor(round(spot, turn + half, Math.min(far, r - 0.14), coat ? 0.038 : 0.026), round(spot, turn, Math.min(far, r + 0.02), coat ? 0.038 : 0.026), round(spot, turn - half, Math.min(far, r + 0.2), coat ? 0.038 : 0.026), wide * there * on * (1 + 0.25 * beat(r)), coat ? pick(cool ? [mauve, plum, lilac] : [ember, red, hot], odd(k)) : pick(cool ? [violet, plum, wine] : [blood, crimson, wine], odd(k)), (coat ? (cool ? 0.95 : 1.4) : 0.95) + 0.4 * wound + 0.5 * beat(r), k, 0.5);
  }
  // The strokes of the floor itself are bent into it: broad dull ones that it has torn loose, lifted at one end.
  for (let k = 0; k < 46; k++) {
    const u = (k + odd(k, 31)) / 46;
    const r = mix(0.7, REACH - 0.2, Math.sqrt(u));
    const turn = odd(k, 32) * TAU + spin * (0.55 + 0.2 * odd(k, 33));
    const half = ((0.28 + 0.3 * odd(k, 34)) * short) / (r + 0.2);
    const up = (0.05 + 0.24 * odd(k, 35) * goes) * wound;
    to.curl(round(spot, turn + half, Math.max(0.4, r - 0.16), 0.03), round(spot, turn, r, 0.035 + up * 0.4), round(spot, turn - half, Math.min(REACH - 0.1, r + 0.12), 0.03 + up), (0.04 + 0.06 * odd(k, 36)) * on * smooth(0.1, 0.6, wound), pick([ash, violet, ash, dust], odd(k, 37)), 480 + k, 0.6);
  }
  // The edge itself.
  for (let k = 0; k < 40; k++) arc(to, spot, (k / 40) * TAU + spin * 0.6, (0.068 + 0.02 * odd(k, 15)) * short, REACH - 0.02 - 0.07 * (0.5 + 0.5 * odd(k, 16)), 0.047, (0.028 + 0.034 * odd(k, 16)) * on * smooth(0, 0.3, wound) * (1 + 0.3 * beat(REACH)), pick([ember, red, hot, crimson], odd(k, 17)), 1.35 + 0.5 * wound + 0.5 * beat(REACH), 200 + k);
  // Tongues that are blown flat along it.
  for (let k = 0; k < 44; k++) {
    const turn = ((k + odd(k)) / 44) * TAU + spin;
    const high = (0.12 + 0.24 * wound + 0.12 * beat(REACH)) * (0.4 + 1 * odd(k, 1));
    to.air(round(spot, turn + 0.05, REACH - 0.08, 0.03), round(spot, turn - 0.05, REACH - 0.02, high * 0.85), round(spot, turn - 0.26 - 0.1 * goes, REACH - 0.12, high), (0.022 + 0.026 * odd(k, 18)) * on * smooth(0, 0.35, wound), pick([ember, red, mauve, crimson], odd(k, 2)), 1.4 + 0.3 * goes, 250 + k, 0.3);
  }
  // It goes off with a burst along the floor.
  const burst = (at - SPINS) / 0.28;
  if (burst > 0 && burst < 1) for (let k = 0; k < 28; k++) {
    const turn = ((k + 0.6 * odd(k, 19)) / 28) * TAU + spin;
    const r = mix(0.6, REACH - 0.15, Math.sqrt(burst));
    to.air(round(spot, turn + 0.1, r, 0.25 * (1 - burst) + 0.1), round(spot, turn, Math.min(REACH - 0.03, r + 0.08), 0.35 * (1 - burst) + 0.15), round(spot, turn - 0.25, Math.max(0.3, r - 0.2), 0.05), (0.035 + 0.045 * odd(k, 20)) * (1 - burst), k % 3 ? hot : white, 2, 300 + k, 0.4);
  }
  // Ribbons of wind, in bands that climb round it: broad dark ones, and hot ones riding on them. Most fly low, so that it can still be seen and shot.
  const slows = smooth(STOPS - 0.2, STOPS + 0.17, at);
  for (let k = 0; k < 84; k++) {
    const [band, over] = [(k >> 1) % 13, k % 2];
    const u = (band + 0.5 * odd(k, 3)) / 13;
    const y = 0.14 + 2.3 * u ** 1.9;
    const there = smooth(u * 0.5, u * 0.5 + 0.4, wound);
    const r = (REACH - 0.14) * (0.74 + 0.26 * odd(k, 4)) * mix(0.5, 1, smooth(0.25, 1, wound)) * (y > 1.3 ? 0.9 : 1);
    const turn = odd(k >> 1, 5) * TAU + band * 0.7 + spin * (0.85 + 0.35 * odd(band, 6)) - over * 0.1;
    const long = (0.3 + 0.42 * odd(k, 7)) * (0.4 + 0.6 * goes) * (over ? 0.7 : 1) * short;
    const rise = 0.13 * (odd(k, 8) - 0.35);
    const wide = (over ? 0.014 + 0.024 * odd(k, 9) : 0.035 + 0.06 * odd(k, 9)) * there * on * (0.45 + 0.55 * goes) * (y > 1.3 ? 0.65 : 1);
    const color = over ? pick([ember, hot, red, mauve, ember], odd(k, 10)) : pick([plum, violet, crimson, wine, plum, red], odd(k, 10));
    const y_ = y + (over ? 0.02 : 0) - 0.5 * y * slows;
    to.ribbon(round(spot, turn + long, r, y_ + rise), round(spot, turn, r * (2 - Math.cos(long)), y_), round(spot, turn - long, r * 0.97, y_ - rise), wide, color, over ? 1.6 + 0.2 * goes : 1.1, 340 + k, 0.35);
  }
  // Four long rags of its coat and its strings wind up around it from the floor to over its head, turn upon turn.
  if (goes > 0) for (let rag = 0; rag < 4; rag++) {
    const parts = 9;
    const [turns, thick] = [1.35 + 0.3 * odd(rag, 41), rag % 2 ? 0.075 : 0.034];
    const p = (u: number): V => {
      const flutters = 0.12 * Math.sin(u * 13 + at * 11 + rag * 2);
      return round(spot, (rag / 4) * TAU + spin * 1.05 - u * turns * TAU * short, (REACH - 0.1) * (0.97 - 0.3 * u * u) + 0.06 * Math.sin(u * 9 - at * 8 + rag) - 0.06, Math.max(0.05, (0.12 + 3.5 * u ** 1.35) * mix(0.25, 1, goes) * (1 - 0.6 * slows) + flutters * Math.min(1, u * 4)));
    };
    for (let i = 0; i < parts; i++) {
      const [a, b] = [i / parts, (i + 1.12) / parts];
      const [from, middle, until] = [p(a), p((a + b) / 2), p(Math.min(1, b))];
      const fat = Math.sin(Math.PI * Math.min(1, 0.12 + 0.9 * ((i + 0.5) / parts))) ** 0.7 * goes * on;
      to.ribbon(from, [2 * middle[0] - (from[0] + until[0]) / 2, 2 * middle[1] - (from[1] + until[1]) / 2, 2 * middle[2] - (from[2] + until[2]) / 2], until, thick * fat, rag % 2 ? pick([plum, violet, wine, plum], odd(rag * 10 + i, 42)) : pick([ember, red, crimson, hot], odd(rag * 10 + i, 42)), rag % 2 ? 1.15 : 1.7, 540 + rag * 10 + i, 0.85);
    }
  }
  // Dust and splinters it carries round, and lets fall as it stops.
  for (let k = 0; k < 34; k++) {
    const p = (at * (0.7 + 0.5 * odd(k, 21)) + odd(k, 22)) % 1;
    const there = on * smooth(0.5, 1, wound) * Math.sin(Math.PI * p);
    const r = (REACH - 0.35) * (0.5 + 0.5 * odd(k, 23));
    const turn = odd(k, 24) * TAU + spin * (0.6 + 0.3 * odd(k, 25));
    const y = 0.06 + 0.9 * p * odd(k, 26);
    if (k % 3) to.curl(round(spot, turn + 0.3, r, y), round(spot, turn, r * 1.05, y + 0.09), round(spot, turn - 0.28, r * 0.95, y - 0.02), (0.03 + 0.05 * odd(k, 27)) * there, pick([dust, ash, lilac], odd(k, 28)), 440 + k, 0.4);
    else {
      const a = turn * 3 + at * 9;
      to.chip(round(spot, turn, r, y + 0.05), [Math.cos(a) * 0.07, 0.04 * Math.sin(a * 1.3), Math.sin(a) * 0.07], 0.024 * there, ash, 440 + k);
    }
  }
}

/** The post it has wound itself around: the one it stands against. */
export function postOf({ x, z }: { x: number; z: number }): Post {
  return POSTS.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) - b.r < Math.hypot(a.x - x, a.z - z) - a.r ? b : a));
}

/** Its strings about the post while it hangs there. `t` counts from when it ran into it. */
export function wound(to: Brush, at: { x: number; z: number }, t: number, palm: V): void {
  const post = postOf(at);
  const left = BOSS.slack.post - t;
  const off = 1 - smooth(0.15, SLUMP.up, SLUMP.up - left);
  if (off <= 0) return;
  const on = smooth(0, 0.4, t);
  const loose = 0.35 * (1 - off);
  const faces = Math.atan2(at.x - post.x, at.z - post.z);
  const [low, high] = [0.28, Math.min(post.h - 0.12, 2.6)];
  const turns = post.h > 2 ? 6.5 : 4.5;
  // Two of them, wound against each other: bunched where they caught first, loose between, and some turns cross the others.
  for (const way of [1, -1]) {
    const parts = Math.max(1, Math.round(turns * 6 * on));
    const bunch = (u: number): number => u + (0.85 / TAU) * Math.sin(u * TAU * 2 + (way > 0 ? 0.6 : 3.4));
    to.string((u) => {
      const a = faces + way * u * turns * on * TAU;
      const r = post.r + 0.03 + loose + 0.014 * Math.sin(a * 3 + way) + (way > 0 ? 0 : 0.02);
      // Every turn is pulled askew its own way, some hardly and some by a hand or two.
      const slips = 0.42 * Math.sin(a + 1.4 * Math.sin(a * 0.21) + way * 1.2) * (0.5 + 0.5 * Math.sin(a * 0.33 + way * 2)) ** 1.5 + 0.06 * Math.sin(a * 0.5);
      return [post.x + Math.sin(a) * r, Math.max(0.05, mix(high, low, held(bunch(u * on))) + slips * (high - low) * 0.5 - loose * 0.3), post.z + Math.cos(a) * r];
    }, parts, (way > 0 ? 0.021 : 0.014) * off, way > 0 ? blood : wine, 0.75 + 0.8 * (1 - smooth(0, 0.8, t)), way > 0 ? 300 : 301);
  }
  // Where they are drawn over each other there is a knot.
  if (on > 0.9 && loose < 0.05) knot(to, [post.x + Math.sin(faces) * (post.r + 0.05), high - 0.22, post.z + Math.cos(faces) * (post.r + 0.05)], [Math.cos(faces), 0.5, -Math.sin(faces)], 0.05 * off, 3, crimson, 1, 302);
  // From there to the hand and up to where it hangs from: taut, for the post holds it.
  const from = (y: number, side: number): V => [post.x + Math.sin(faces + side) * (post.r + 0.04), y, post.z + Math.cos(faces + side) * (post.r + 0.04)];
  const pulls = 0.02 * Math.sin(t * 70) * Math.exp(-t * 2);
  const ends: readonly [V, V][] = [[from(high, 0.5), palm], [from(high * 0.8, -0.5), [at.x, 1.7, at.z]], [from(high, -0.2), [at.x, 7.5, at.z]], [from(high * 0.92, 0.9), [at.x + 0.5, 7.5, at.z + 0.3]]];
  ends.forEach(([a, b], i) => to.string((u) => [mix(a[0], b[0], u), mix(a[1], b[1], u) + (pulls - loose * 1.5) * Math.sin(Math.PI * u), mix(a[2], b[2], u)], 3, 0.017 * on * off, i % 2 ? red : crimson, 1.1, 310 + i));
  // The jerk with which it is stopped.
  if (t < 0.4) for (let k = 0; k < 26; k++) {
    const p = held(t / (0.2 + 0.2 * odd(k)));
    const turn = faces + (odd(k, 1) - 0.5) * 3;
    const r = post.r + 0.1 + 0.8 * p * odd(k, 2);
    const y = mix(low, high, odd(k, 3));
    const q = (more: number): V => [post.x + Math.sin(turn) * (r + more), y + more * (odd(k, 4) - 0.3), post.z + Math.cos(turn) * (r + more)];
    to.air(q(0), q(0.12), q(0.26), (0.025 + 0.04 * odd(k, 5)) * (1 - p), pick([white, ember, hot, crimson], odd(k, 6)), 1.9, 320 + k, 0.4);
  }
}
