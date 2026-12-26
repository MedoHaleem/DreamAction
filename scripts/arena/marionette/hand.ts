import { toDrum } from "../../../src/arena/banisher";
import type { Block } from "../../../src/arena/fight";
import { POSTS } from "../../../src/arena/place";
import { ATTACKS, handAt } from "../../../src/arena/marionette-acts";
import { WRIST } from "./joints";
import { add, beside, between, type Brush, held, mix, odd, PAINTS, pick, pulse, round, smooth, type Spot, TAU, type V } from "./brush";

/** The flying hand: a lane on the floor as wide as it hits and as long as it flies, arrows along it, what its fingers tear, and its string. */

const { out: [FLIES, THERE], back: [PULLED, HOME], radius: RADIUS, reach: REACH } = ATTACKS.hand;
const { white, hot, ember, red, crimson, blood, wine, plum, violet } = PAINTS;
/** Where the lane begins: at its toes. */
const NEAR = 0.9;
/** How high the hand flies: the height at which the rules ask whether a post stops it. */
export const HAND_UP = 1.2;

/** How far it will fly if it goes off now. The rules decide the same, the moment it does. */
export function reachOf({ x, z, heading }: Pick<Block, "x" | "z" | "heading">): number {
  const way = [Math.sin(heading), 0, Math.cos(heading)] as const;
  return Math.max(1.5, Math.min(REACH, ...POSTS.filter(({ h }) => h > HAND_UP).map((post) => toDrum([x, HAND_UP, z], way, post.x, post.z, post.r, 0, post.h) - 0.3)));
}

function lane(to: Brush, spot: Spot, at: number, reach: number): void {
  if (at > HOME + 0.18) return;
  const on = smooth(0, 0.16, at) * (1 - smooth(HOME, HOME + 0.18, at));
  const near = held(at / FLIES);
  /** It fills away from the puppet, and empties again as the hand comes home. */
  const full = mix(NEAR, reach + RADIUS, held((at - 0.1) / (FLIES - 0.1)));
  const hand = handAt(at, reach);
  const last = at >= HOME ? NEAR : at >= PULLED ? (hand ?? 0) + RADIUS : Infinity;
  const left = (ahead: number): number => on * (1 - smooth(0, 0.7, ahead - last));
  /** Beats run along it, away from the puppet. */
  const beat = (ahead: number): number => pulse(near, 3, 0.05 * ahead) * near;
  // A road, painted in long strokes the way the hand will come: broad and dark, and redder ones on them.
  for (let k = 0; k < 104; k++) {
    const over = k >= 52;
    const long = (over ? 0.35 : 0.6) + 0.7 * odd(k, 7);
    const a = mix(NEAR, reach + 0.2 - long, ((k % 52) + odd(k, 8)) / 52);
    const lit = smooth(-0.3, 0.3, full - a);
    const wide = over ? 0.02 + 0.035 * odd(k, 10) : 0.05 + 0.065 * odd(k, 10);
    const most = RADIUS - wide - 0.05;
    const side = ((((k * 7) % 11) / 10 - 0.5) * 2 + 0.1 * (odd(k, 11) - 0.5)) * most;
    const bow = Math.max(-most, Math.min(most, side + 0.12 * (odd(k, 12) - 0.5)));
    to.floor(beside(spot, a + long, Math.max(-most, Math.min(most, side)), over ? 0.034 : 0.025), beside(spot, a + long / 2, bow, over ? 0.034 : 0.025), beside(spot, a, side * 0.97, over ? 0.034 : 0.025), wide * mix(0.45, 1, lit) * left(a), pick(over ? [crimson, red, crimson, plum] : [blood, wine, plum, blood], odd(k, 9)), mix(0.7, over ? 1.15 : 0.9, lit) + 0.4 * beat(a), 400 + k, 0.7);
  }
  // Two rails.
  const count = Math.ceil((reach - NEAR) / 0.52);
  const step = (reach - NEAR) / count;
  for (let i = 0; i < count; i++) for (const side of [-1, 1]) {
    const k = i * 2 + (side > 0 ? 1 : 0);
    const a = NEAR + i * step;
    const lit = smooth(-0.2, 0.2, full - a);
    const wide = (0.03 + 0.03 * lit * (0.5 + odd(k, 13)) + 0.014 * beat(a)) * left(a);
    const rail = RADIUS - 0.01 - Math.max(0.035, wide);
    to.floor(beside(spot, a + step * 1.12, side * rail, 0.044), beside(spot, a + step * 0.55, side * (rail - 0.03 * odd(k, 14)), 0.044), beside(spot, a, side * rail, 0.044), wide, lit > 0.5 ? (k % 5 ? ember : hot) : red, 1.1 + lit * (0.4 + 0.5 * near) + 0.5 * beat(a), k, 0.6);
    const high = (0.06 + 0.17 * lit + 0.12 * beat(a)) * (0.5 + 0.9 * odd(k));
    to.air(beside(spot, a + step * odd(k, 1), side * (RADIUS - 0.06), 0.03), beside(spot, a + step * odd(k, 1) + 0.1, side * (RADIUS - 0.05), high * 0.85), beside(spot, a + step * odd(k, 1) + 0.34 + 0.12 * near, side * (RADIUS - 0.07), high), (0.022 + 0.022 * odd(k, 15)) * left(a), pick([ember, red, crimson], odd(k, 16)), 1.45 + 0.35 * near + 0.4 * beat(a), 60 + k, 0.3);
  }
  // It ends in a half circle, as far as the hand comes.
  const end: Spot = { ...spot, x: spot.x + Math.sin(spot.heading) * reach, z: spot.z + Math.cos(spot.heading) * reach };
  for (let i = 0; i < 7; i++) {
    const turn = mix(-Math.PI / 2, Math.PI / 2, (i + 0.5) / 7);
    const r = RADIUS - 0.07;
    to.floor(round(end, turn - 0.24, r, 0.045), round(end, turn, r * 1.02, 0.045), round(end, turn + 0.24, r, 0.045), 0.056 * left(reach), i % 3 ? ember : hot, 1.4 + 0.5 * near + 0.4 * beat(reach), 120 + i);
  }
  // Arrow heads that run along it, faster and faster.
  const run = (at * 1.6 + at * at * 3) % 1.3;
  for (let i = 0; i < 10; i++) {
    const tip = NEAR + 0.35 + i * 1.3 + run;
    if (tip > reach + RADIUS - 0.1) break;
    const lit = smooth(-0.2, 0.3, full - tip);
    const wide = (0.04 + 0.055 * lit) * left(tip) * smooth(NEAR, NEAR + 0.5, tip) * (1 - smooth(reach + RADIUS - 0.5, reach + RADIUS - 0.1, tip));
    for (const side of [-1, 1]) to.floor(beside(spot, tip, side * 0.03, 0.05), beside(spot, tip - 0.3, side * 0.26, 0.05), beside(spot, Math.max(NEAR, tip - 1), side * 0.45, 0.05), wide, lit > 0.5 ? (i % 2 ? ember : red) : crimson, 1.1 + lit * (0.4 + 0.5 * near), 140 + i * 2 + (side > 0 ? 1 : 0), 0.45);
  }
}

function flight(to: Brush, spot: Spot, at: number, reach: number, wrist: V): void {
  const far = handAt(at, reach);
  if (far !== null) {
    const home = at >= PULLED;
    const since = home ? PULLED : FLIES;
    /** Metres of air it has torn: on its way out only in the last moment, or they would lie across his picture when it has passed him. */
    const long = home ? 0.15 : 0.075;
    const was = (ago: number): number => handAt(Math.max(since, at - ago), reach) ?? NEAR;
    const fast = held(Math.abs(far - was(0.02)) / 0.36);
    // Seven furrows, one for each finger and two for the wrist, that turn slowly about its way. They cool as they grow old.
    if (fast > 0.02) for (let lane_ = 0; lane_ < 7; lane_++) for (let i = 0; i < 7; i++) {
      const k = 200 + lane_ * 8 + i;
      const [a, b] = [was(0.004 + long * (i / 7) ** 1.2), was(0.004 + long * ((i + 1.4) / 7) ** 1.2)];
      const old = i / 7;
      if (Math.abs(a - b) < 0.06 || odd(k, 3) < old - 0.45) continue;
      const turn = lane_ * (TAU / 7) + 0.4 * odd(lane_, 4);
      const r = (RADIUS - 0.14) * (0.55 + 0.45 * odd(lane_, 5));
      const p = (ahead: number, u: number): V => beside(spot, ahead, Math.cos(turn + u) * r * (1 - 0.25 * u), HAND_UP + 0.08 + Math.sin(turn + u) * r * (1 - 0.25 * u));
      to.ribbon(p(a, old), p((a + b) / 2, old + 0.12), p(b, old + 0.2), (0.07 - 0.05 * old) * (0.55 + 0.8 * odd(k, 6)) * fast, old < 0.16 ? pick([white, hot, ember], odd(k, 7)) : old < 0.45 ? pick([ember, red, hot], odd(k, 7)) : pick([crimson, plum, wine, violet], odd(k, 7)), mix(2, 1, old), k, 0.5);
    }
    // The floor under it is dragged along: strokes that stand up as it passes and lie down behind it.
    if (fast > 0.02) for (let k = 0; k < 30; k++) {
      const back = 0.1 + 2.4 * odd(k, 21);
      const on = far + (home ? back : -back);
      if (on < NEAR + 0.2 || on > reach + RADIUS - 0.4) continue;
      const [side, up] = [(odd(k, 22) - 0.5) * 2 * (RADIUS - 0.12), (0.12 + 0.4 * odd(k, 23)) * (1 - back / 2.7)];
      const lean = (home ? -1 : 1) * (0.25 + 0.3 * odd(k, 24));
      to.air(beside(spot, on, side, 0.03), beside(spot, on + lean * 0.3, side * 0.98, up * 1.1), beside(spot, on + lean, side * 0.9, up), (0.03 + 0.035 * odd(k, 25)) * fast * (1 - back / 3), pick([ember, red, crimson, plum], odd(k, 26)), 1.6, 420 + k, 0.4);
    }
    // The air it pushes before it.
    const ahead = home ? -1 : 1;
    for (let k = 0; k < 16; k++) {
      const turn = ((k + 0.6 * odd(k, 8)) / 16) * TAU + at * 6;
      const p = (out: number, on: number, more: number): V => beside(spot, far + ahead * on, Math.cos(turn + more) * out, HAND_UP + 0.05 + Math.sin(turn + more) * out);
      const wide = RADIUS - 0.08;
      to.air(p(wide * 0.45, 0.26, 0), p(wide * 0.95, 0.12, 0.12), p(wide, -0.3, 0.25), (0.018 + 0.026 * odd(k, 9)) * fast, k % 3 ? hot : white, 1.9, 260 + k, 0.3);
    }
    // Slack it curls about its cord; taut it lies along it and quivers.
    const taut = smooth(PULLED - 0.12, PULLED + 0.02, at);
    const jerk = Math.exp(-Math.max(0, at - PULLED) * 7) * taut;
    const hand = beside(spot, far - WRIST.back, 0, WRIST.up);
    for (const strand of [0, 1]) to.string((u) => {
      const p = between(wrist, hand, u);
      const free = Math.sin(Math.PI * u) ** 0.6 * (u > 0 && u < 1 ? 1 : 0);
      const a = u * (10 + 2 * strand) - at * (strand ? 17 : 21) + strand * 2.4;
      const r = mix(0.1 + 0.11 * Math.sin(u * 5 + at * 4 + strand), 0.018 + 0.09 * jerk * Math.abs(Math.sin(at * 95 + u * 9)), taut) * free;
      return add(p, [Math.cos(spot.heading) * Math.cos(a) * r, Math.sin(a) * r - 0.22 * free * (1 - taut), -Math.sin(spot.heading) * Math.cos(a) * r]);
    }, 11, (strand ? 0.009 : 0.014) + 0.004 * taut, strand ? red : crimson, 0.9 + 0.7 * taut, 300 + strand);
    // Pulled, light runs along it, home.
    if (taut > 0) for (let k = 0; k < 14; k++) {
      const u = 1 - ((odd(k, 6) + at * 2.6) % 1);
      const [p, q] = [between(wrist, hand, u), between(wrist, hand, Math.min(1, u + 0.05 + 0.04 * odd(k, 10)))];
      to.air(p, between(p, q, 0.5), q, 0.026 * taut * Math.sin(Math.PI * u), k % 2 ? hot : ember, 2, 320 + k, 0.3);
    }
  }
  // Rings burst from it where it stops, and where it snaps back onto the arm.
  for (const [when, ahead, seed, most] of [[FLIES, NEAR + 0.3, 340, 12], [THERE, reach, 360, 18], [HOME, NEAR + 0.2, 380, 14]] as const) {
    const p = (at - when) / 0.26;
    if (p <= 0 || p >= 1) continue;
    for (let k = 0; k < most; k++) {
      const turn = ((k + 0.5 * odd(k, 11)) / most) * TAU;
      const r = (RADIUS - 0.05) * (0.35 + 0.65 * Math.sqrt(p));
      const at_ = (out: number, more: number): V => beside(spot, ahead - 0.15 * p, Math.cos(turn + more) * r * out, HAND_UP + 0.05 + Math.sin(turn + more) * r * out);
      to.air(at_(1, 0), at_(0.9, 0.08), at_(0.5 + 0.3 * p, 0.2), (0.03 + 0.04 * odd(k, 12)) * (1 - p), pick([white, hot, ember, red], odd(k, 13) * 0.6 + 0.4 * p), 2 - 0.6 * p, seed + k, 0.4);
    }
  }
}

/** `wrist` is where its string comes from. */
export function hand(to: Brush, spot: Spot, at: number, reach: number, wrist: V): void {
  lane(to, spot, at, reach);
  flight(to, spot, at, reach, wrist);
}
