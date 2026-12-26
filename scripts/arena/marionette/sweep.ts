import { ATTACKS, sweepAt } from "../../../src/arena/marionette-acts";
import { add, type Brush, flung, held, mix, odd, PAINTS, pick, pulse, round, smooth, type Spot, TAU, type V } from "./brush";

/** The sweep: a fan on the floor, exactly what the arm will mow, what its five fingers tear through the air, and what they tear out of the floor. */

const { blow: [STRIKES, ENDS], from: FROM, to: TO, reach: REACH, seconds: SECONDS } = ATTACKS.sweep;
const { white, hot, ember, red, crimson, blood, wine, plum, violet, night, wood, bark } = PAINTS;

/** The fan fills the way the arm will go, and is full when it strikes: the turn up to which it is. */
export const filledTo = (at: number): number => mix(FROM, TO, held((at - 0.12) / (STRIKES - 0.12)));
/** When the arm comes by a turn. */
export const mowsAt = (turn: number): number => mix(STRIKES, ENDS, (FROM - turn) / (FROM - TO));
/** Metres from its middle at which each finger passes: the last one is on the rim. */
const FINGERS = [3.7, 3.92, 4.13, 4.33, 4.5] as const;

/** Three coats, one over the other: how many strokes, how high, how wide and how long, and their colours. The lowest covers the floor. */
const COATS = [
  { many: 88, y: 0.024, wide: [0.15, 0.27], long: [1.1, 2.1], lit: [wine, blood, plum, wine], glow: 0.85 },
  { many: 96, y: 0.036, wide: [0.05, 0.12], long: [0.8, 1.7], lit: [crimson, blood, crimson, red], glow: 1.15 },
  { many: 64, y: 0.048, wide: [0.022, 0.06], long: [0.6, 1.4], lit: [ember, hot, ember, red], glow: 1.6 },
] as const;

function fan(to: Brush, spot: Spot, at: number): void {
  if (at > ENDS + 0.2) return;
  const on = smooth(0, 0.18, at);
  const front = filledTo(at);
  const near = held(at / STRIKES);
  /** Each stroke goes when the arm has come by, and is dragged along a little. */
  const gone = (turn: number): number => smooth(0, 0.18, at - mowsAt(turn));
  COATS.forEach(({ many, y, wide: [thin, thick], long: [short, far], lit, glow }, coat) => {
    for (let n = 0; n < many; n++) {
      const k = coat * 200 + n;
      const wide = mix(thin, thick, odd(k, 1) ** 1.3);
      const far_ = REACH - wide - 0.03;
      const r = Math.sqrt(mix(0.75 ** 2, far_ ** 2, (n + 0.5) / many));
      const place = mix(FROM, TO, (n * 0.61803 + 0.31 * coat) % 1);
      const half = Math.min(0.62, mix(short, far, odd(k, 2)) / (2 * r));
      const rests = Math.max(TO + half, Math.min(FROM - half, place));
      const full = smooth(-0.12, 0.16, rests - front);
      const crest = full * (1 - smooth(0.05, 0.55, rests - front)) * (1 - smooth(STRIKES - 0.05, STRIKES + 0.05, at));
      const left = 1 - gone(rests);
      const turn = Math.max(TO + half, rests - 0.35 * (1 - left));
      // The strokes run round in long waves, one beside the other, as the wind lies in his skies.
      const sway = 0.13 * Math.sin(rests * 2.2 + r * 1.5) + 0.05 * (odd(k, 3) - 0.5);
      const beat = pulse(near, 3, 0.45 * (1 - r / REACH)) * near;
      const ring = (k_: number): number => Math.max(0.7, Math.min(far_, k_));
      to.floor(
        round(spot, turn - half, ring(r + sway), y), round(spot, turn, ring(r * (2 - Math.cos(half))), y), round(spot, turn + half, ring(r - sway), y),
        wide * on * left * mix(coat ? 0.3 : 0.62, 1 + 0.25 * beat, full), full > 0.35 ? pick(crest > 0.5 && coat ? [ember, hot] : lit, odd(k, 4)) : pick([wine, blood], odd(k, 4)), mix(0.75, glow + 0.35 * near + 0.5 * beat, full) + 0.5 * crest, k,
      );
    }
  });
  // Its edge is there from the first moment: this far, and no further. A dark stroke, and a hot one that rides on it.
  for (let i = 0; i < 26; i++) {
    const turn = mix(FROM, TO, (i + 0.5) / 26);
    const half = 0.074 + 0.012 * odd(i, 5);
    const beat = pulse(near, 3) * near;
    const left = on * (1 - gone(turn));
    for (const [y, wide, color, glow] of [[0.052, 0.085, i % 3 ? crimson : blood, 1.2], [0.058, 0.03 + 0.022 * odd(i, 6), i % 4 ? ember : hot, 1.7]] as const) {
      const r = REACH - wide - 0.01;
      const [a, b] = [Math.max(TO, turn - half), Math.min(FROM, turn + half)];
      to.floor(round(spot, a, r - 0.02, y), round(spot, turn, r * 1.003, y), round(spot, b, r - 0.05 * odd(i, 7), y), wide * left * (0.75 + 0.35 * near + 0.2 * beat), color, glow + 0.3 * near + 0.5 * beat, 640 + i + (glow > 1.5 ? 40 : 0));
    }
  }
  for (const turn of [FROM, TO]) for (let i = 0; i < 7; i++) {
    const [a, b] = [0.75 + i * 0.54, 0.75 + i * 0.54 + 0.5 + 0.1 * odd(i, 8)];
    const bow = 0.012 * (i % 2 ? 1 : -1);
    to.floor(round(spot, turn, a, 0.05), round(spot, turn + bow, (a + b) / 2, 0.05), round(spot, turn, Math.min(REACH - 0.05, b), 0.05), (0.035 + 0.03 * odd(i, 9)) * on * (1 - gone(turn)), i % 3 ? red : ember, 1.35 + near * 0.5, 720 + i + (turn === TO ? 10 : 0));
  }
  // Low flames along it, blown the way the arm will go: they can be seen while he looks at its face.
  for (let i = 0; i < 54; i++) {
    const turn = mix(FROM - 0.05, TO + 0.24, (i + odd(i)) / 54);
    const beat = pulse(near, 3, 0.12 * odd(i, 3)) * near;
    const high = (0.1 + 0.2 * smooth(-0.1, 0.25, turn - front) + 0.12 * beat) * (0.5 + 0.9 * odd(i, 1)) * (0.88 + 0.12 * Math.sin(at * 19 + i * 2.1));
    const lean = (0.1 + 0.14 * near) * (0.6 + 0.8 * odd(i, 2)) + 0.2 * gone(turn);
    to.air(round(spot, turn, REACH - 0.09, 0.03), round(spot, turn - lean * 0.15, REACH - 0.07, high * 0.8), round(spot, Math.max(TO, turn - lean), REACH - 0.13, high), (0.03 + 0.035 * odd(i, 4)) * on * (1 - gone(turn)), pick([ember, red, crimson, hot], odd(i, 3)), 1.45 + near * 0.35 + 0.4 * beat, 760 + i, 0.3);
  }
}

/** How far the marks of its fingers reach back, as a turn, and how high its hand passes. */
const TAIL = 1.7;
const PASSES = 1.1;
function claws(to: Brush, spot: Spot, at: number): void {
  const spent = held((at - ENDS) / 0.42);
  if (at < STRIKES || spent >= 1) return;
  const hand = (sweepAt(Math.min(at, ENDS)) ?? TO) - 0.22 * Math.sqrt(spent);
  const tail = Math.min(TAIL, FROM + 0.1 - hand);
  const dry = (1 - spent) ** 0.7;
  /** Where the air was torn `back` ago: it rises and drifts apart, so that the slash hangs aslant. */
  const along = (back: number, r: number, off: number): V => {
    const old = back / TAIL;
    return round(spot, hand + back, r - 0.3 * old * old, PASSES + off * (1 + 1.1 * old) + 0.95 * old ** 1.4 + 0.25 * spent);
  };
  FINGERS.forEach((r, finger) => {
    const off = (finger - 2) * 0.115;
    const long = tail * (0.72 + 0.28 * Math.sin((finger + 0.6) * 1.9)) * (1 - 0.25 * spent);
    for (let i = 0; i < 9; i++) {
      const k = 1000 + finger * 12 + i;
      const [a, b] = [(i / 9) ** 1.25 * long, ((i + 1.45) / 9) ** 1.25 * long];
      const old = a / TAIL;
      // Further back it tears into strokes that stand alone.
      if (b - a < 0.02 || odd(k, 1) < 1.5 * old - 0.35 + 0.6 * spent) continue;
      const wide = (0.056 - 0.034 * old) * (0.6 + 0.75 * odd(k, 2)) * dry * smooth(0, 0.1, long);
      const color = old < 0.05 ? pick([white, hot], odd(k, 3)) : old < 0.25 ? pick([ember, hot, red], odd(k, 3)) : old < 0.5 ? pick([red, crimson, plum], odd(k, 3)) : pick([plum, wine, violet], odd(k, 3));
      const wave = 0.05 * Math.sin(k * 2.3) * old;
      to.ribbon(along(a, r, off), add(along((a + b) / 2, r * 1.012, off), [0, 0.03 + wave, 0]), along(b, r, off + wave), wide, color, mix(2.1, 1.05, held(old * 1.6)) * (1 - 0.3 * spent), k, 0.45);
    }
  });
  // Wind between the arm and the floor: few, thin and dark.
  for (let k = 0; k < 24; k++) {
    const back = odd(k, 4) * tail;
    const [r, off] = [1.5 + 1.9 * odd(k, 5), 0.5 * (odd(k, 6) - 0.5)];
    const long = (0.15 + 0.3 * odd(k, 7)) * Math.min(1, tail);
    to.ribbon(along(back, r, off), along(back + long / 2, r * 1.01, off + 0.04), along(back + long, r, off), (0.014 + 0.026 * odd(k, 8)) * dry, pick([plum, crimson, wine, violet], odd(k, 9)), 1.15, 1080 + k, 0.3);
  }
  // The crest that breaks over the hand.
  for (let k = 0; k < 9; k++) {
    const u = (k + 0.7 * odd(k, 21)) / 9;
    const [r, high] = [3.5 + 1.02 * u, 0.2 + 0.32 * Math.sin(Math.PI * u) * (0.7 + 0.6 * odd(k, 10))];
    const y = PASSES - 0.28 + 0.2 * u;
    to.air(round(spot, hand - 0.02, r, y), round(spot, hand - 0.07, r, y + high * 1.1), round(spot, hand + 0.12 + 0.1 * odd(k, 11), r - 0.05, y + high * 1.25), (0.03 + 0.03 * odd(k, 12)) * dry * smooth(STRIKES, STRIKES + 0.05, at), pick([hot, ember, red], odd(k, 22)), 1.8, 1110 + k, 0.3);
  }
}

/** What stays on the floor under the hand: five furrows, open and glowing, that cool and close again. */
function furrows(to: Brush, spot: Spot, at: number): void {
  if (at < STRIKES) return;
  const parts = 11;
  FINGERS.forEach((r, finger) => {
    const [first, last] = [FROM - 0.1 - 0.3 * odd(finger, 41), TO + 0.12 + 0.35 * odd(finger, 42)];
    const step = (first - last) / parts;
    for (let i = 0; i < parts; i++) {
      const k = 1300 + finger * 24 + i;
      const turn = first - (i + 0.5) * step;
      const age = at - mowsAt(turn);
      if (age <= 0) continue;
      const shut = 1 - smooth(SECONDS - 0.5 + 0.25 * odd(k, 43), SECONDS - 0.04, at);
      const heat = 1 - smooth(0.08, 0.6, age);
      const open = smooth(0, 0.05, age) * shut;
      const [half, own] = [step * (0.56 + 0.1 * odd(k, 44)), r - 0.02 + 0.07 * (odd(k, 45) - 0.5)];
      const line = (y: number, off: number): readonly [V, V, V] => [round(spot, turn + half, own + off, y), round(spot, turn, (own + off) * (2 - Math.cos(half)), y), round(spot, Math.max(TO, turn - half), own - 0.03 + off, y)];
      to.floor(...line(0.028, 0), (0.05 + 0.03 * odd(k, 46)) * open, night, 1, k, 0.6);
      if (heat > 0) to.floor(...line(0.034, 0.012), (0.03 + 0.014 * odd(k, 47)) * open * (0.35 + 0.65 * heat), heat > 0.6 ? pick([hot, white, ember], odd(k, 48)) : pick([ember, red], odd(k, 48)), 0.8 + 1.3 * heat, k + 12, 0.5);
    }
  });
}

/** Strokes of the floor that the hand peels off: they stand up behind it, curl over and are gone. */
function peels(to: Brush, spot: Spot, at: number): void {
  for (let k = 0; k < 64; k++) {
    const turn = mix(FROM - 0.05, TO + 0.45, (k + odd(k, 51)) / 64);
    const p = (at - mowsAt(turn)) / (0.34 + 0.22 * odd(k, 52));
    if (p <= 0 || p >= 1) continue;
    const r = 2.2 + 2.2 * Math.sqrt(odd(k, 53));
    const high = (0.2 + 0.6 * odd(k, 54) ** 1.6) * Math.sin(Math.PI * Math.min(1, 0.18 + p * 0.82));
    const lean = (0.22 + 0.34 * p) * (0.7 + 0.6 * odd(k, 55));
    const foot = Math.max(TO, turn - 0.12 * p);
    to.ribbon(round(spot, foot, r, 0.03 + 0.25 * p * p), round(spot, foot - lean * 0.25, r, high * 1.15), round(spot, foot - lean, r - 0.12, high * (1 - 0.35 * p)), (0.018 + 0.05 * odd(k, 56) ** 1.7) * (1 - p) ** 0.6, p < 0.3 ? pick([ember, hot, red], odd(k, 57)) : pick([crimson, red, plum, wine], odd(k, 57)), 1.8 - 0.8 * p, 1450 + k, 0.55);
  }
}

function torn(to: Brush, spot: Spot, at: number): void {
  // It sets off with a flash.
  const flash = held((at - STRIKES) / 0.13);
  if (flash > 0 && flash < 1) for (let k = 0; k < 14; k++) {
    const a = ((k + 0.6 * odd(k)) / 14) * TAU;
    const p = round(spot, FROM - 0.05, 4, PASSES);
    const out = (r: number): V => [p[0] + Math.cos(spot.heading) * Math.cos(a) * r, p[1] + Math.sin(a) * r, p[2] - Math.sin(spot.heading) * Math.cos(a) * r];
    const far = 0.25 + (0.45 + 0.5 * odd(k, 1)) * flash;
    to.air(out(far * 0.35), out(far * 0.7), out(far * 1.2), 0.07 * (1 - flash), k % 2 ? white : hot, 2.2, 1130 + k, 0.3);
  }
  // Boards that are ripped up and thrown after the hand; they tumble, leap once and lie there.
  for (let k = 0; k < 34; k++) {
    const turn = mix(FROM - 0.1, TO + 0.3, (k + 0.8 * odd(k, 61)) / 34);
    const age = at - mowsAt(turn);
    if (age <= 0) continue;
    const { y, goes, lies } = flung(2.2 + 2.6 * odd(k, 62), age, 12);
    const long = 0.1 + 0.26 * odd(k, 63) ** 1.5;
    const p = round(spot, Math.max(TO - 0.5, turn - goes * (0.5 + 0.7 * odd(k, 64))), Math.min(REACH - long, 2.7 + 1.6 * odd(k, 65) + goes * 0.5 * (odd(k, 66) - 0.3)), 0.045 + y);
    const [spin, roll] = [odd(k, 67) * TAU + goes * (7 + 9 * odd(k, 68)), odd(k, 69) * TAU + goes * 3];
    const tilt = lies ? 0 : Math.sin(spin) * Math.min(1, y / long);
    const flat = Math.sqrt(1 - tilt * tilt);
    const off = smooth(0, 0.04, age) * (1 - smooth(SECONDS - 0.42 + 0.2 * odd(k, 70), SECONDS - 0.03, at));
    to.chip(p, [Math.cos(roll) * long * flat, tilt * long, Math.sin(roll) * long * flat], (0.026 + 0.045 * odd(k, 71)) * off, pick([wood, bark, wood], odd(k, 72)), 1520 + k, y < 0.02 ? [0, 1, 0] : null);
  }
  // Sparks fall back, lie there and go out.
  for (let k = 0; k < 40; k++) {
    const turn = mix(FROM, TO, odd(k, 13));
    const age = at - mowsAt(turn);
    if (age <= 0) continue;
    const { y, goes, lies } = flung(1.4 + 2.2 * odd(k, 14), age);
    const cold = smooth(0.15, 0.6, age);
    const off = smooth(0, 0.05, age) * (1 - smooth(SECONDS - 0.4 + 0.2 * odd(k, 15), SECONDS - 0.02, at));
    const p = round(spot, Math.max(TO - 0.5, turn - goes * (0.7 + odd(k, 16))), Math.min(REACH - 0.2, 1.6 + 2.8 * odd(k, 17)) + goes * 0.4, 0.04 + y);
    const spin = odd(k, 18) * TAU + goes * 12;
    const s = 0.04 + 0.08 * odd(k, 19);
    const way: V = [Math.sin(spin) * s, lies ? 0 : Math.cos(spin * 0.7) * s * 0.8, Math.cos(spin) * s];
    const [a, c]: [V, V] = [add(p, way, -1), add(p, way)];
    a[1] = Math.max(0.03, a[1]);
    c[1] = Math.max(0.03, c[1]);
    const color = cold > 0.6 ? pick([wine, plum, violet], odd(k, 20)) : pick([ember, red, crimson], odd(k, 20));
    if (lies) to.floor(a, p, c, s * 0.4 * off, color, mix(1.6, 0.8, cold), 1150 + k, 0.4);
    else to.air(a, p, c, s * 0.4 * off, color, mix(1.8, 0.9, cold), 1150 + k, 0.4);
  }
}

export function sweep(to: Brush, spot: Spot, at: number): void {
  if (at >= SECONDS) return;
  fan(to, spot, at);
  furrows(to, spot, at);
  claws(to, spot, at);
  peels(to, spot, at);
  torn(to, spot, at);
}
