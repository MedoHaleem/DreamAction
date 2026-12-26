import { type Block, shapeOf } from "../../../src/arena/fight";
import { KINDS } from "../../../src/arena/kinds";
import { SLUMP, slumpAt } from "../../../src/arena/marionette-acts";
import { arc, type Brush, held, mix, odd, PAINTS, pick, round, smooth, type Spot, TAU, type V } from "./brush";

/** What is around it when it does not attack: its coming, its slump, and strings that snap. */

const { white, hot, ember, red, crimson, blood, wine, amber, honey, plum } = PAINTS;
const COMES = KINDS.marionette.rise;

/** A pool of red light lies where it will stand; the storm gathers above it by itself. */
export function rise(to: Brush, spot: Spot, t: number): void {
  if (t >= COMES) return;
  const off = 1 - smooth(COMES - 0.55, COMES, t);
  const on = smooth(0, 0.7, t) * off;
  const near = held(t / COMES);
  // The pool: rings of strokes that turn into each other, brightest in the middle.
  const wide = mix(0.6, 2.1, smooth(0, 1.6, t)) * (0.4 + 0.6 * off);
  for (let k = 0; k < 150; k++) {
    const u = Math.sqrt((k + 0.5) / 150);
    const r = Math.max(0.06, u * wide);
    const way = Math.floor(u * 6) % 2 ? 1 : -1;
    const turn = odd(k) * TAU + way * t * (0.5 + 0.9 * (1 - u));
    arc(to, spot, turn, Math.min(1, 0.21 / r), r, 0.028 + 0.012 * odd(k, 1), (0.045 + 0.1 * odd(k, 2) ** 1.5) * on, u < 0.35 ? pick([hot, ember], odd(k, 3)) : u < 0.75 ? pick([ember, red, crimson], odd(k, 3)) : pick([crimson, blood, plum, wine], odd(k, 3)), mix(1.8, 0.95, u) * (0.75 + 0.25 * Math.sin(t * 7 - u * 6)) + 0.4 * near, k, 0.05);
  }
  // Light rises out of it.
  for (let k = 0; k < 34; k++) {
    const p = (t * (0.5 + 0.5 * odd(k, 4)) + odd(k, 5)) % 1;
    const r = wide * (0.25 + 0.7 * odd(k, 6));
    const turn = odd(k, 7) * TAU + t * 0.8;
    const y = 0.05 + 1.5 * p * p;
    to.air(round(spot, turn + 0.2, r * 0.94, y + 0.32 + 0.2 * odd(k, 15)), round(spot, turn + 0.02, r, y + 0.16), round(spot, turn, r, y), (0.018 + 0.03 * odd(k, 16)) * Math.sin(Math.PI * p) * on, pick([ember, red, hot], odd(k, 8)), 1.6, 160 + k, 0.3);
  }
  // Its toes touch the floor: a last ring runs out.
  const down = (t - COMES + 0.62) / 0.6;
  if (down > 0 && down < 1) for (let k = 0; k < 40; k++) {
    const r = 0.4 + 1.7 * Math.sqrt(down);
    arc(to, spot, (k / 40) * TAU, 0.1, r, 0.045, (0.03 + 0.04 * odd(k, 18)) * Math.sin(Math.PI * Math.min(1, 0.25 + 0.75 * down)), pick([ember, red, crimson], odd(k, 19)), 1.7 - 0.6 * down, 460 + k, 0.05);
  }
}

/** Beats of amber a second, and how far its weak spot stands open, by the seconds of its slump. */
export const BEATS = 1.5;
export const openAt = (s: number): number => smooth(0.35, SLUMP.down + 0.1, s) * (1 - smooth(SLUMP.seconds - SLUMP.up - 0.15, SLUMP.seconds - SLUMP.up + 0.25, s));
/** It hangs slack: strings lie about on the floor, and amber beats around the place where it can be hurt. */
export function slack(to: Brush, spot: Spot, block: Block, at?: readonly [up: number, out: number]): void {
  const s = slumpAt(block);
  const lies = smooth(0.2, SLUMP.down + 0.15, s);
  const up = smooth(SLUMP.seconds - SLUMP.up + 0.05, SLUMP.seconds - 0.05, s);
  if (lies <= 0 || up >= 1) return;
  for (let k = 0; k < 9; k++) {
    const turn = ((k + 0.6 * (odd(k) - 0.5)) / 9) * TAU;
    const far = 1.15 + 0.95 * odd(k, 1);
    to.string((u) => {
      // From its limb down to the floor, and there in loops.
      const r = 0.55 + (far - 0.55) * u + 0.2 * Math.sin(u * 11 + k * 2) * u;
      const a = turn + (0.55 / (0.5 + r)) * Math.sin(u * 8 + k) * (0.3 + u);
      const falls = 0.6 * Math.max(0, 1 - u * 4.5) ** 2;
      const high = (1 - lies) * (1.2 + 2.4 * u) + up * (1.5 + 3.5 * u);
      return round(spot, a, mix(r, 0.35, up * 0.7), 0.035 + 0.02 * (k % 3) + falls + high);
    }, 7, 0.016 * lies * (1 - up), k % 3 ? crimson : blood, 0.8, k);
  }
  const open = openAt(s);
  if (open <= 0) return;
  const beats = block.t * BEATS;
  const beat = beats % 1;
  // Six long uneven rays shoot out of the weak spot on each beat and fly off. They leave it free.
  const [y, out] = at ?? shapeOf(block);
  const weak = round(spot, 0, out, y);
  const [sin, cos] = [Math.sin(spot.heading), Math.cos(spot.heading)];
  const shot = 1 - (1 - held(beat / 0.55)) ** 3;
  const fades = smooth(0, 0.06, beat) * (1 - smooth(0.5, 1, beat));
  for (let k = 0; k < 6; k++) {
    const own = Math.floor(beats) * 7 + k;
    const a = ((k + 0.5 + 0.55 * (odd(own, 2) - 0.5)) / 6) * TAU;
    const long = (0.45 + 0.75 * odd(own, 3)) * open;
    const ray = (r: number, more: number): V => [weak[0] + cos * Math.sin(a + more) * r + sin * 0.1, weak[1] + Math.cos(a + more) * r, weak[2] - sin * Math.sin(a + more) * r + cos * 0.1];
    const [near, far] = [0.42 + 0.5 * shot * long, 0.42 + 0.25 * shot + 1.15 * shot * long];
    to.air(ray(near, 0), ray((near + far) / 2, 0.03), ray(far, 0.09), (0.05 + 0.03 * odd(own, 4)) * open * fades, amber, 2.1, 80 + k, 0.2);
    for (const side of [-1, 1]) to.air(ray(near + 0.06, side * 0.16), ray((near + far) / 2 - 0.05, side * 0.13), ray(mix(near, far, 0.7), side * 0.12 + 0.05), 0.026 * open * fades, k % 3 ? honey : amber, 1.5, 90 + k * 2 + (side > 0 ? 1 : 0), 0.3);
  }
  // Amber runs out over the floor with every beat: a wave with a crest, and a paler one behind it.
  for (const wave of [0, 1]) for (let k = 0; k < 36; k++) {
    const p = held(beat * 1.15 - wave * 0.15);
    if (p <= 0 || p >= 1) continue;
    const r = 0.65 + 1.75 * Math.sqrt(p) + 0.08 * odd(k, 16);
    const turn = (k / 36) * TAU + wave * 0.1;
    // It is painted broader the further it has run.
    const size = Math.sin(Math.PI * Math.min(1, 0.2 + p * 0.8)) * open * (0.8 + 0.55 * p);
    arc(to, spot, turn, 0.21 / r, r, 0.034, (wave ? 0.055 : 0.1 + 0.06 * odd(k, 17)) * size, wave ? honey : k % 3 ? amber : honey, wave ? 1.2 : 1.8, 110 + k + wave * 40, 0.04);
    if (!wave) to.air(round(spot, turn, r - 0.12, 0.03), round(spot, turn, r, 0.16), round(spot, turn + 0.06, r + 0.16, 0.13 + 0.16 * odd(k, 15)), (0.028 + 0.026 * odd(k, 18)) * size, k % 2 ? amber : honey, 1.6, 190 + k, 0.3);
  }
  for (let k = 0; k < 16; k++) {
    const p = (block.t * 0.7 + odd(k, 4)) % 1;
    const at = round(spot, odd(k, 5) * TAU, 0.5 + 0.7 * odd(k, 6), 0.1 + 1.6 * p);
    to.air(at, [at[0], at[1] + 0.05, at[2]], [at[0] + 0.03, at[1] + 0.12, at[2]], 0.026 * Math.sin(Math.PI * p) * open, amber, 1.7, 240 + k, 0.4);
  }
}

/** Seconds that snapped strings fall and lie there. */
export const SNAPPED = 3.4;
/** Strings snap: they spring apart high above, whip down, fold up on the floor, and fade. */
export function snapped(to: Brush, spot: Spot, t: number, many = 15): void {
  if (t >= SNAPPED) return;
  const off = 1 - smooth(SNAPPED - 0.8, SNAPPED, t);
  for (let k = 0; k < many; k++) {
    const own = t - 0.3 * odd(k);
    const [turn, far, long] = [((k + odd(k, 1)) / many) * TAU, 0.5 + 2.9 * odd(k, 2), 2.4 + 2.4 * odd(k, 3)];
    const way = odd(k, 4) * TAU;
    const low = 5.2 + 1.2 * odd(k, 5) - (own > 0 ? 7.5 * own * own + 1.5 * own : 0);
    if (own <= 0) continue;
    const still = smooth(0.7, 1.4, own);
    to.string((u) => {
      const h = low + u * long;
      const p = round(spot, turn, far, 0);
      // What has come down lies in curls; what still falls whips from side to side.
      const lain = Math.max(0, -h);
      const whips = Math.min(0.45, own * 1.2) * (1 - still);
      const curl = 0.22 * Math.min(1, lain * 2);
      return [
        p[0] + Math.sin(way) * lain * 0.42 + curl * Math.sin(lain * 5 + k) + whips * Math.sin(u * 9 + t * 11 + k),
        Math.max(0.04 + 0.03 * u, h),
        p[2] + Math.cos(way) * lain * 0.42 + curl * Math.cos(lain * 5 + k) + whips * Math.cos(u * 7 + t * 9 + k),
      ];
    }, 9, 0.019 * off, k % 3 ? crimson : red, 0.9 + 0.8 * (1 - still), 400 + k);
    // The frayed end flies apart where it broke.
    if (own < 0.35) for (let i = 0; i < 5; i++) {
      const [a, p] = [odd(k * 5 + i, 6) * TAU, own / 0.35];
      const from = round(spot, turn, far, 5.6 + 1.2 * odd(k, 5));
      const at = (r: number): V => [from[0] + Math.sin(a) * r, from[1] + Math.cos(a) * r, from[2] + 0.4 * r * (odd(k * 5 + i, 7) - 0.5)];
      to.air(at(0.1 + 0.9 * p), at(0.25 + p), at(0.45 + 1.1 * p), (0.03 + 0.04 * odd(k * 5 + i, 8)) * (1 - p), pick([white, hot, ember], odd(k * 5 + i, 9)), 2.1, 430 + k * 5 + i, 0.3);
    }
  }
}
