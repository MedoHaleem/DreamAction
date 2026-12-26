import { ATTACKS, handAt, SLUMP, sweepAt } from "../../../src/arena/marionette-acts";
import type { Cut, Foot, Posture, StringName, Three, Wake } from "./marionette-rig";
import { type Act, BLEND, lerp, type Moment, smooth, through } from "./rig";

/**
 * What the Marionette does. Each act is a list of postures and the seconds it is in them; the cross is read a little
 * ahead of the hands and the body a little behind them, so that everything seems to be pulled. The hand or the body
 * that hurts is put where the rules say, second by second.
 */

export const posture = (from: Posture, change: Partial<Posture>): Posture => ({ ...from, ...change });
export type Keys = readonly (readonly [second: number, posture: Posture])[];
type Name = keyof Posture;

/** It hangs as on the card: bent over, knees bent, toes just touching, elbows drawn up, long hands dangling, the head low. */
export const HANGING: Posture = {
  lift: [0], spin: [0], hips: [0, -0.2, -0.05], lean: [0.1, 0, 0], chest: [0.42, 0, 0.03], head: [0.06, 0.05, 0.12], jaw: [0.03], askew: [0, 0], drop: [0, 0], off: [0], fell: [0.55, 0.24, 1.2], rolled: [0, 0, 0],
  footL: [0.0, 0.1, 0, 0.3, 0.15], footR: [0.0, -0.14, 0, 0.6, 0.2],
  handL: [0.96, 2.36, 0.5], handR: [-0.92, 2.5, 0.42], elbowL: [1.8, 3.5, -0.5], elbowR: [-1.8, 3.6, -0.5],
  pointL: [0.1, -1, 0.1], pointR: [-0.1, -1, 0.1], palmL: [-1, 0, 0], palmR: [1, 0, 0], aim: [0, 0], knees: [0, 0], curl: [0.25, 0.3], claw: [0.15, 0.15], fan: [0.25, 0.2], play: [0, 0], big: [1.25, 1.25], split: [0.5, 0.5],
  cross: [0, 0, 0.1], tip: [-0.42, 0, 0], skirt: [0, 0, 0], scarf: [0, 0], slack: [0.09, 0.09, 0.06, 0.06, 0.05, 0.05],
};
/** At rest its strings hang through a little; before a limb moves, its string is pulled straight. */
export const TAUT: Posture["slack"] = [0, 0, 0, 0, 0, 0];
const NAMES = Object.keys(HANGING) as Name[];
/** Seconds that a part is ahead of the hands, or behind them. */
const AHEAD: Partial<Record<Name, number>> = { cross: 0.07, tip: 0.07, hips: -0.03, lean: -0.03, chest: -0.03, head: -0.06, skirt: -0.1, scarf: -0.12, slack: 0.1 };

/** The posture at a second, every part led from key to key at its own time, with no speed at a key. */
export function between(keys: Keys, t: number): Posture {
  const last = keys.length - 1;
  const now: Partial<Record<Name, readonly number[]>> = {};
  for (const name of NAMES) {
    const at = t + (AHEAD[name] ?? 0);
    let i = 0;
    while (i < last && keys[i + 1]![0] <= at) i++;
    const [[from, one], [to, two]] = [keys[i]!, keys[Math.min(last, i + 1)]!];
    const [old, next] = [one[name] as readonly number[], two[name] as readonly number[]];
    const k = at <= from || i === last ? 0 : smooth(from, to, at);
    now[name] = k === 0 || old === next ? old : old.map((v, n) => lerp(v, next[n]!, k));
  }
  return now as unknown as Posture;
}
export const mix = <T extends readonly number[]>(a: T, b: T, k: number): T => a.map((v, i) => lerp(v, b[i]!, k)) as unknown as T;
export const plus = <T extends readonly number[]>(a: T, b: readonly number[]): T => a.map((v, i) => v + (b[i] ?? 0)) as unknown as T;
const share = (from: number, to: number, x: number): number => Math.min(1, Math.max(0, (x - from) / (to - from)));
/** Dead weight that swings out after a jolt at `at`: from nothing, to about `much`, and to rest again. */
export const swing = (t: number, at: number, much: number, fast = 15, dies = 5): number => (t <= at ? 0 : much * Math.sin((t - at) * fast) * Math.exp(-(t - at) * dies));

// ---------- Sweep ----------
/** The arm's own metres to where the tips of the fingers are, as big as the hand is then. */
const SWEEP_HAND = 1.9;
function sweep(t: number): Posture {
  const p = between(SWEEP, t);
  const { blow: [from, to], reach } = ATTACKS.sweep;
  // Thrown out in one jerk, wound back in a second one; it shoots past the end of the blow and swings back.
  const turn = sweepAt(t) ?? (t < from ? through([[0.05, 0.5], [0.27, 1.62], [0.5, 1.68], [0.62, 2.12], [0.8, 2.25]], t) - 0.45 * share(0.8, from, t) ** 2 : ATTACKS.sweep.to - 0.6 * (1 - (1 - share(to, to + 0.2, t)) ** 2) + 0.35 * smooth(to + 0.2, to + 0.5, t));
  // The fingers' tips are on the rim of what it reaches.
  const wide = reach - 0.45 * SWEEP_HAND;
  const far = through([[0.05, 1.1], [0.27, 3.05], [0.34, 2.85], [0.5, 2.9], [0.62, 3.5], [0.9, wide], [1.3, wide], [1.5, wide - 0.35], [1.72, 1.9], [1.95, 1.2]], t);
  // Held up against the sky, and down to his chest with the blow.
  const up = through([[0.05, 2.2], [0.27, 2.85], [0.34, 2.7], [0.5, 2.7], [0.62, 2.95], [0.82, 2.7], [0.95, 1.2], [1.25, 1.05], [1.55, 1.0], [1.95, 1.9]], t);
  const k = smooth(0.03, 0.24, t) * (1 - smooth(1.5, 2.0, t));
  const [s, c] = [Math.sin(turn), Math.cos(turn)];
  return posture(p, { handL: mix(p.handL, [s * far, up, c * far], k), pointL: [s, -0.05, c], palmL: [-c, 0.1, s], aim: [k, p.aim[1]] });
}
/** All its weight away from the arm, and the head turned back over the shoulder to him. */
const REACHED = posture(HANGING, {
  hips: [-0.06, -0.42, -0.05], lean: [0.1, 0.3, 0.14], chest: [0.12, 0.6, 0.2], head: [-0.05, -0.85, -0.42], jaw: [0.2],
  footL: [0.24, -0.1, 0, 0.2, 0.5], footR: [0.2, 0.34, 0, 0, 0.1], handR: [-0.95, 3.05, 0.5], elbowR: [-2.2, 3.6, -0.3],
  curl: [0.05, 0.9], claw: [0.55, 0.5], fan: [1, 0.3], big: [SWEEP_HAND, 1.1], split: [0.52, 0.5], cross: [0.5, 0.05, 0], tip: [-0.42, 0.25, -0.42], slack: TAUT,
});
const COILED = posture(REACHED, { hips: [-0.02, -0.56, -0.08], lean: [0.12, 0.42, 0.08], chest: [0.22, 1.0, 0.16], head: [-0.12, -1.35, -0.3], handR: [-0.45, 3.45, 0.75], jaw: [0.35], cross: [0.35, 0.1, -0.1], tip: [-0.42, 0.45, -0.5] });
const SWEPT = posture(REACHED, {
  hips: [-0.04, -0.62, 0.04], lean: [0.16, -0.45, -0.04], chest: [0.42, -1.05, -0.12], head: [-0.2, 1.05, -0.1], jaw: [0.45], footL: [0.24, -0.1, 0, 0.35, 0.3],
  handR: [-0.95, 2.9, -0.95], elbowR: [-1.8, 3.6, -1], curl: [0.4, 0.4], cross: [-0.5, 0, 0.1], tip: [-0.3, -0.45, 0.55], skirt: [0.25, 0, 0],
});
const SWEEP: Keys = [
  [0, HANGING],
  // It gathers to the other side first.
  [0.1, posture(HANGING, { hips: [-0.05, -0.32, 0], chest: [0.42, -0.35, 0], head: [0, 0.3, 0], footL: [0.12, -0.04, 0.1, 0.5, 0.3], footR: [0.12, 0.14, 0.08, 0.4, 0.2], handR: [-0.85, 2.7, 0.6], cross: [0.3, 0, 0], tip: [-0.42, 0.1, -0.35], big: [1.2, 1], slack: TAUT })],
  [0.27, REACHED], [0.5, REACHED], [0.62, COILED], [0.9, COILED], [1.25, SWEPT],
  // Too far: the chest is twisted off the hips, and is let back.
  [1.36, posture(SWEPT, { chest: [0.45, -1.5, -0.2], head: [-0.1, 1.55, -0.2], hips: [-0.06, -0.66, 0.06] })], [1.56, posture(SWEPT, { chest: [0.5, -1.0, -0.05], head: [0.1, 0.9, -0.3], tip: [-0.35, -0.3, 0.3] })],
  [1.72, posture(HANGING, { hips: [0, -0.4, -0.04], chest: [0.5, -0.4, 0.05], head: [0.4, 0.2, 0.25], footL: [0.14, -0.02, 0.1, 0.6, 0.2], footR: [0.12, 0.12, 0.03, 0.3, 0.2], big: [1.3, 1] })],
  [1.88, posture(HANGING, { hips: [0, -0.08, -0.04], chest: [0.3, -0.1, 0], head: [0.2, 0, -0.1], footL: [0.05, 0.06, 0.07, 0.5, 0.2], footR: [0.05, -0.08, 0.06, 0.6, 0.2] })],
  [2.1, HANGING],
];

// ---------- Drop ----------
/** How high it hangs: gone with a jerk, and down again as fast as a stone. */
const HIGH = 11;
export const dropped = (t: number): number => {
  const { up, lands } = ATTACKS.drop;
  return t < up ? 0.12 * smooth(0.55, up, t) : t < 1.5 ? 0.12 + (HIGH - 0.12) * share(up, 1.12, t) ** 1.5 : HIGH * (1 - share(1.5, lands, t) ** 2.4);
};
/** The strings go slack all at once and it sinks into a small heap, arms round its knees, under a cross that hangs low. */
const FOLDED = posture(HANGING, {
  hips: [0, -1.02, -0.3], lean: [0.55, 0, 0], chest: [0.62, 0, 0], head: [0.5, 0, 0.1], footL: [0.05, 0.16, 0, 0.3, 0.35], footR: [0.05, 0.02, 0, 0.45, 0.35],
  handL: [0.36, 0.95, 0.75], handR: [-0.36, 1.05, 0.72], elbowL: [2, 1.4, 0.4], elbowR: [-2, 1.4, 0.4], curl: [0.8, 0.8], cross: [0, -1.5, 0], tip: [-0.05, 0.2, 0.12], slack: [0.55, 0.5, 0.45, 0.5, 0.5, 0.5],
});
/** Snatched away by its wrists: everything else trails behind, and one knee folds the wrong way. */
const TRAILING = posture(HANGING, {
  hips: [0, 0.05, 0], lean: [0.12, 0.1, 0], chest: [-0.15, 0, 0.1], head: [0.75, 0.2, 0.35], jaw: [0.4], footL: [0.05, -0.1, 0.0, 1.15, 0.2], footR: [0.1, -0.05, 0.55, 1.3, 0.3], knees: [0, 1.2],
  handL: [0.55, 4.25, 0.1], handR: [-0.6, 4.05, 0.1], elbowL: [2, 3.6, 0], elbowR: [-2, 3.6, 0], cross: [0, 0.4, 0], skirt: [-0.1, 0, 0], slack: TAUT,
});
const FALLING = posture(HANGING, {
  hips: [0, -0.25, 0], lean: [0.3, 0, 0], chest: [0.35, 0.2, 0], head: [-0.35, 0, 0], jaw: [0.5], footL: [0.22, 0.32, 0.25, 0.2, 0.4], footR: [0.25, -0.3, 0.2, 0.5, 0.3],
  handL: [1.35, 3.6, -0.3], handR: [-0.3, 1.1, 0.95], elbowL: [1.6, 4, -1], elbowR: [-1.6, 2.2, 0.2], pointR: [0, -1, 0.05], palmR: [0.2, 0, -1], aim: [0, 1], curl: [0.1, 1.5], fan: [0.9, 0], big: [1.1, 1.5],
  cross: [0, 0.9, 0], skirt: [0.9, 0, 0], scarf: [-1.2, 1], slack: TAUT,
});
const CRUSHED = posture(HANGING, {
  hips: [0, -1.1, -0.18], lean: [0.45, 0.1, 0], chest: [0.62, 0.25, -0.05], head: [0.35, -0.2, 0], footL: [0.28, 0.3, 0, 0, 0.6], footR: [0.3, -0.42, 0, 0.7, 0.4],
  handL: [1.45, 1.5, -0.45], handR: [-0.32, 0.42, 0.95], elbowL: [1.6, 3, -1], elbowR: [-1.8, 1.8, 0], pointR: [0, -1, 0.05], palmR: [0.2, 0, -1], aim: [0, 1], curl: [0.2, 1.5], claw: [0.5, 0.2], fan: [0.9, 0], big: [1.1, 1.5],
  cross: [0, -0.9, 0], tip: [-0.1, 0.2, 0.25], skirt: [0.1, 0, 0], slack: [0.5, 0.35, 0.5, 0.35, 0.4, 0.4],
});
const LAND = ATTACKS.drop.lands;
const DROP: Keys = [
  [0, HANGING], [0.1, posture(HANGING, { hips: [0, -0.02, 0], chest: [0.1, 0, 0], head: [-0.25, 0, 0], cross: [0, 0.2, 0], slack: TAUT })],
  [0.28, FOLDED], [0.34, posture(FOLDED, { hips: [0, -0.96, -0.28], head: [0.7, 0, 0.15] })], [0.5, FOLDED],
  // The strings are straight again a moment before they tear it up.
  [0.66, posture(FOLDED, { hips: [0, -0.9, -0.24], lean: [0.4, 0, 0], head: [0.1, 0, 0], handL: [0.5, 1.7, 0.5], handR: [-0.5, 1.8, 0.5], cross: [0, 0.1, 0], slack: TAUT })],
  [0.84, TRAILING], [1.3, TRAILING], [1.55, FALLING], [LAND - 0.03, posture(CRUSHED, { hips: [0, -0.86, -0.1], skirt: [0.9, 0, 0], cross: [0, 0.2, 0], slack: TAUT })],
  // The cross comes down on top of it with all its strings, and the free arm is thrown up and slaps down after it.
  [LAND + 0.07, posture(CRUSHED, { hips: [0, -1.22, -0.2], chest: [0.85, 0.25, -0.05], head: [0.65, -0.2, 0.1], handL: [1.3, 2.5, -0.5], cross: [0, -1.9, 0.1], tip: [0.15, 0.3, 0.4], slack: [0.8, 0.6, 0.75, 0.6, 0.6, 0.6] })],
  [LAND + 0.2, posture(CRUSHED, { hips: [0, -1.04, -0.18], cross: [0, -0.8, 0] })], [LAND + 0.33, posture(CRUSHED, { handL: [1.45, 1.2, -0.4], cross: [0, -1.15, 0] })], [LAND + 0.45, CRUSHED], [2.5, CRUSHED],
  // Taken up by its shoulders, one jerk after the other; the head comes last.
  [2.72, posture(CRUSHED, { hips: [0, -0.8, -0.14], head: [0.75, 0, 0.3], handL: [1.1, 2.1, 0], cross: [0, -0.1, 0], tip: [-0.42, 0, 0], slack: TAUT, skirt: [0, 0, 0] })],
  [2.95, posture(HANGING, { hips: [0, -0.34, -0.08], chest: [0.5, 0, 0], head: [0.6, 0, -0.2], footL: [0.1, 0.16, 0.06, 0.3, 0.3], footR: [0.1, -0.24, 0.05, 0.6, 0.3], handR: [-0.7, 1.9, 0.6] })],
  [3.08, posture(HANGING, { hips: [0, -0.1, -0.04], head: [-0.2, 0, 0.06] })], [3.2, HANGING],
];
function drop(t: number): Posture {
  const p = between(DROP, t);
  // It shivers while it waits to be taken.
  const shiver = 0.02 * smooth(0.3, 0.6, t) * (1 - smooth(0.62, 0.7, t)) * Math.sin(t * 95);
  return posture(p, { lift: [dropped(t)], hips: plus(p.hips, [shiver, 0, 0]), chest: plus(p.chest, [swing(t, LAND, 0.14), 0, swing(t, LAND, 0.06, 11)]), head: plus(p.head, [swing(t, LAND, 0.3, 13, 6), 0, shiver * 4]), cross: plus(p.cross, [0, swing(t, LAND, 0.25, 9, 3.5), 0]) });
}

// ---------- The flying hand ----------
const FLOWN = 2.1;
/** Metres over the ground, at the height of his chest. */
const CHEST = 1.22;
/** The right hand has come off its wrist and hangs huge over the stump, on nothing but its cord; the left one points at him. */
const AIMING = posture(HANGING, {
  hips: [0.06, -0.24, -0.16], lean: [-0.04, -0.28, -0.08], chest: [-0.05, -0.55, 0.24], head: [0.12, 0.8, -0.3], jaw: [0.1],
  footL: [0.12, 0.42, 0, 0, 0.0], footR: [0.2, -0.62, 0, 0.35, 0.7], handL: [0.72, 2.3, 1.15], elbowL: [2.2, 2.0, 0.2], pointL: [-0.15, -0.05, 1], palmL: [0, -1, 0],
  handR: [-1.5, 3.85, -0.3], elbowR: [-2.6, 2.6, -0.6], pointR: [-0.12, 0.95, 0.05], palmR: [0.05, -0.12, 1], aim: [1, 1], curl: [0.3, 0.1], claw: [0.1, 0.55], fan: [0.2, 1], big: [1.25, 3], split: [0.5, 0],
  cross: [-0.2, 0.1, -0.35], tip: [-0.62, -0.3, 0.25], slack: TAUT,
});
/** It closes once and bursts open again: now. */
const CLOSED = posture(AIMING, { handR: [-1.5, 4.0, -0.35], curl: [0.3, 1.35], claw: [0.1, 1.2], fan: [0.2, 0], head: [0.0, 0.85, -0.45], hips: [0.06, -0.3, -0.2] });
const OPENED = posture(AIMING, { handR: [-1.62, 3.95, -0.6], curl: [0.3, -0.15], claw: [0.1, 0.75], fan: [0.2, 1.15], big: [1.25, 3.2], hips: [0.08, -0.42, -0.3], chest: [-0.12, -0.8, 0.26], head: [0.2, 1.05, -0.3], jaw: [0.35], cross: [-0.2, 0.1, -0.5], tip: [-0.75, -0.3, 0.25] });
const SHOT = posture(HANGING, {
  hips: [0, -0.62, 0.18], lean: [0.3, 0.3, 0], chest: [0.34, 0.65, 0], head: [-0.3, -0.9, 0], jaw: [0.45],
  footL: [0.12, 0.42, 0, 0, 0.0], footR: [0.2, -0.62, 0, 0.6, 0.7], handL: [1.25, 2.3, -0.8], elbowL: [1.6, 3.2, -1], handR: [0, 1.0, 0.8], elbowR: [-1.5, 2.6, -0.2],
  pointR: [0, 0.95, 0.12], palmR: [0, -0.12, 1], aim: [0, 1], curl: [0.4, 0.05], claw: [0.3, 0.6], fan: [0.6, 1], big: [1, FLOWN], split: [0.5, 0], cross: [0, 0, 0.5], tip: [-0.05, 0.2, 0], skirt: [0.1, 0, 0], slack: TAUT,
});
const HAND: Keys = [
  [0, HANGING],
  [0.1, posture(HANGING, { hips: [0, -0.3, 0], chest: [0.4, 0.25, 0], footL: [0.06, 0.26, 0.09, 0.2, 0.1], footR: [0.12, -0.4, 0.08, 0.5, 0.4], handR: [-0.75, 2.1, 0.7], big: [1, 1.3], aim: [0.3, 0.3], cross: [-0.1, 0.1, 0.15], slack: TAUT })],
  [0.24, posture(AIMING, { handR: [-1.0, 3.35, -0.3], big: [1.25, 2] })],
  // Torn off its wrist with a jerk.
  [0.35, posture(AIMING, { handR: [-1.55, 4.0, -0.3], head: [0.05, 0.9, -0.42] })], [0.42, AIMING], [0.48, AIMING], [0.55, CLOSED], [0.71, CLOSED], [0.78, OPENED], [0.85, OPENED], [0.95, SHOT],
  // Out there it gropes for him by itself, while the head tilts to see what it does.
  [1.32, SHOT], [1.45, posture(SHOT, { curl: [0.4, 0.55], play: [0, 0.4], head: [-0.15, -0.85, 0.5], jaw: [0.15] })], [1.6, posture(SHOT, { curl: [0.4, 1.0], play: [0, 0.2], head: [-0.15, -0.85, 0.55], jaw: [0.15] })], [1.95, posture(SHOT, { curl: [0.4, 1.2] })],
  // It snaps back on, and throws the body back.
  [2.14, posture(SHOT, { hips: [0, -0.4, -0.2], lean: [-0.12, -0.15, 0], chest: [-0.05, -0.35, 0.1], head: [0.35, 0.1, 0.2], handR: [-0.85, 2.7, 0.45], big: [1, 1.3], curl: [0.3, 0.8], aim: [0, 0.4], cross: [0, 0, -0.2], tip: [-0.6, 0, 0.15] })],
  [2.32, posture(HANGING, { hips: [0, -0.3, -0.02], footL: [0.05, 0.25, 0.08, 0.3, 0.1], footR: [0.08, -0.32, 0.07, 0.6, 0.3], chest: [0.46, 0, 0], head: [0.2, 0, -0.1] })],
  [2.5, HANGING],
];
export function flying(t: number, reach: number): Posture {
  const p = between(HAND, t);
  const [out, back] = [ATTACKS.hand.out[0], ATTACKS.hand.back[1]];
  const far = handAt(t, reach) ?? 0.9;
  const k = t < out ? smooth(0.83, out, t) : 1 - smooth(back, back + 0.16, t);
  const d = Math.hypot(...p.pointR);
  // The middle of the hand flies where the rules say, so the wrist is below it.
  const under = 0.23 * p.big[1];
  const at: Three = [-(p.pointR[0] / d) * under, CHEST - (p.pointR[1] / d) * under, far - (p.pointR[2] / d) * under];
  // Its string is thrown wide of whoever stands in the way.
  const slack = mix(p.slack, [0, 0.22 * (far - 0.9), 0, 0, 0, 0] as Posture["slack"], k);
  // As it reaches the end of its cord the body is jerked after it.
  const there = ATTACKS.hand.out[1];
  return posture(p, { handR: mix(p.handR, at, k), hips: plus(p.hips, [0, 0, swing(t, there, 0.12, 14, 6)]), chest: plus(p.chest, [swing(t, out, -0.12) + swing(t, there, 0.2, 14, 6), 0, 0]), head: plus(p.head, [swing(t, there, -0.3, 14, 6), 0, 0]), slack });
}

// ---------- Rows of strings ----------
/** Hoisted off the floor by both wrists, legs dangling: now it is the one who plays. */
const RAISED = posture(HANGING, {
  lift: [0.34], hips: [0, -0.02, 0], lean: [-0.06, 0, 0], chest: [-0.16, 0, 0], head: [-0.22, 0, 0], jaw: [0.4], footL: [0.02, 0.04, 0.0, 1.0, 0.15], footR: [0.02, -0.12, 0.1, 1.15, 0.15],
  handL: [1.12, 4.0, 0.35], handR: [-1.12, 4.0, 0.35], elbowL: [2.4, 2.9, 0], elbowR: [-2.4, 2.9, 0], pointL: [0.3, 1, 0.15], pointR: [-0.3, 1, 0.15], palmL: [0, -0.15, 1], palmR: [0, -0.15, 1], aim: [1, 1],
  curl: [0.2, 0.2], claw: [0.7, 0.7], fan: [1, 1], play: [0.4, 0.4], big: [1.8, 1.8], cross: [0, 0.1, 0.1], tip: [-0.6, 0, 0], slack: [0, 0, 0, 0, 0.1, 0.1],
});
const STRUNG: Keys = [
  [0, HANGING], [0.09, posture(HANGING, { hips: [0, -0.34, 0], chest: [0.5, 0, 0], head: [0.3, 0, 0], handL: [0.7, 2.1, 0.6], handR: [-0.7, 2.1, 0.6], cross: [0, -0.2, 0.1], slack: TAUT })],
  [0.27, posture(RAISED, { lift: [0.42], head: [-0.4, 0, 0] })], [0.34, RAISED], [2.2, RAISED],
  // Let go: it lands on soft knees and the hands swing out.
  [2.42, posture(HANGING, { hips: [0, -0.5, -0.02], chest: [0.6, 0, 0], head: [0.55, 0, 0.2], handL: [0.9, 1.9, 0.6], handR: [-0.9, 1.8, 0.6], play: [0, 0], slack: [0.25, 0.25, 0.2, 0.2, 0.15, 0.15] })],
  [2.66, posture(HANGING, { hips: [0, -0.06, -0.04], chest: [0.3, 0, 0], head: [0.3, 0, -0.1], handL: [0.98, 2.55, 0.5], handR: [-0.94, 2.6, 0.42] })], [3, HANGING],
];
function strung(t: number): Posture {
  const p = between(STRUNG, t);
  const { marks, falls } = ATTACKS.strings;
  // For each row one hand plucks its strings upwards; as the row falls, both tear them down.
  const pluck = (at: number): number => (t < at ? 0 : Math.exp(-(t - at) * 9) * smooth(at, at + 0.05, t));
  const tear = (at: number): number => smooth(at - 0.08, at + 0.01, t) * (1 - smooth(at + 0.03, at + 0.18, t));
  let [handL, handR, tip, chest, head, hips, cross]: Three[] = [p.handL, p.handR, p.tip, p.chest, p.head, p.hips, p.cross];
  let lift = p.lift[0];
  marks.forEach((mark, i) => {
    const w = i % 2 ? -1 : 1;
    const [up, down] = [pluck(mark), tear(mark + falls) * (i === 2 ? 1.25 : 1)];
    handL = plus(handL!, [-0.1 * down, (w > 0 ? 0.34 : -0.12) * up - 0.95 * down, 0.45 * down]);
    handR = plus(handR!, [0.1 * down, (w < 0 ? 0.34 : -0.12) * up - 0.95 * down, 0.45 * down]);
    tip = plus(tip!, [0.4 * down, 0, -w * 0.34 * up]);
    chest = plus(chest!, [0.45 * down, 0, w * 0.2 * up]);
    head = plus(head!, [0.25 * down, 0, -w * 0.5 * up]);
    hips = plus(hips!, [w * 0.05 * up, -0.1 * down, 0]);
    cross = plus(cross!, [0, -0.35 * down + 0.12 * up, 0]);
    lift = Math.max(0, lift - 0.26 * down + 0.08 * up);
  });
  return posture(p, { lift: [lift], handL: handL!, handR: handR!, tip: tip!, chest: chest!, head: head!, hips: hips!, cross: cross! });
}

// ---------- Snare ----------
/** Side on, one arm straight up with the noose over its head, the other one stretched out for balance. */
const WHIRLING = posture(HANGING, {
  hips: [-0.04, -0.2, -0.1], lean: [-0.05, -0.25, 0.1], chest: [-0.15, -0.35, 0.16], head: [0.1, 0.5, -0.2], jaw: [0.15], footL: [0.12, 0.62, 0, 0, 0.1], footR: [0.14, -0.45, 0, 0.4, 0.5],
  handL: [0.45, 4.05, 0.05], elbowL: [2.4, 3.2, -0.2], handR: [-1.35, 2.35, 0.6], elbowR: [-1.8, 3.2, -0.6], curl: [1.2, 0.1], claw: [0.6, 0.6], fan: [0, 0.9], big: [1.6, 1.3], cross: [0.15, 0, -0.1], tip: [-0.5, 0, -0.15], slack: TAUT,
});
/** The whole body goes after the noose. */
const THROWN = posture(HANGING, {
  hips: [0.05, -0.62, 0.42], lean: [0.42, -0.35, -0.2], chest: [0.42, -0.75, -0.24], head: [-0.6, 0.85, 0.2], jaw: [0.5], footL: [0.12, 0.62, 0, 0, 0.1], footR: [0.14, -0.45, 0, 0.95, 0.5],
  handL: [0.62, 1.95, 1.75], elbowL: [2.0, 2.2, 0.4], pointL: [0.15, 0.1, 1], palmL: [0, -0.9, 0.4], handR: [-1.45, 3.5, -0.5], elbowR: [-1.8, 2.6, -1], pointR: [-0.8, 0.7, -0.2], palmR: [0.2, 0, 1], aim: [1, 0.8], curl: [0.0, 0.2], claw: [0.3, 0.6], fan: [1, 0.9], big: [1.7, 1.1], cross: [0, 0, 0.5], tip: [0.05, 0, -0.1], slack: TAUT,
});
const HAULING = posture(THROWN, {
  hips: [0, -0.52, -0.2], lean: [-0.2, 0.3, 0], chest: [0.0, 0.5, 0], head: [0.1, -0.7, 0.2], footR: [0.14, -0.45, 0, 0.2, 0.5], handL: [0.7, 2.35, 0.1], elbowL: [2.4, 2.8, -0.8], pointL: [-0.2, 0, 1], palmL: [-1, 0, 0],
  handR: [-0.05, 2.0, 0.95], elbowR: [-1.7, 2.4, 0], curl: [1.4, 1.4], claw: [0.9, 0.9], fan: [0, 0], aim: [1, 0], cross: [0, 0, -0.35], tip: [-0.7, 0, 0],
});
const PAID = posture(HAULING, { hips: [0, -0.5, 0.0], lean: [-0.05, 0.1, 0], chest: [0.2, 0.1, 0], head: [-0.05, -0.3, -0.15], handL: [0.35, 2.15, 0.75], handR: [-0.28, 2.06, 0.66] });
const SNARE: Keys = [
  [0, HANGING], [0.15, posture(WHIRLING, { footL: [0.06, 0.36, 0.1, 0.2, 0.1], footR: [0.08, -0.28, 0.05, 0.5, 0.4], handR: [-1.1, 2.6, 0.6] })], [0.28, WHIRLING], [0.6, WHIRLING],
  [0.71, posture(WHIRLING, { chest: [-0.34, 0.35, 0.14], hips: [-0.04, -0.3, -0.24], head: [0.15, -0.1, -0.2], handL: [0.6, 3.75, -0.55], pointL: [0, 0.5, -1], palmL: [0, 1, 0.4], aim: [0.6, 0], tip: [-0.75, 0, -0.1], cross: [0.1, 0, -0.35] })], [0.85, THROWN],
  [0.92, posture(THROWN, { hips: [0.05, -0.7, 0.48], chest: [0.5, -0.85, -0.28] })], [1.04, THROWN],
  // Hand over hand, in two jerks.
  [1.18, HAULING], [1.34, PAID], [1.46, HAULING], [1.5, HAULING],
  [1.62, posture(HANGING, { handR: [-0.2, 1.95, 0.85], hips: [0, -0.36, -0.12], chest: [0.42, 0, 0], head: [0.35, 0, 0.2], footL: [0.05, 0.36, 0.1, 0.4, 0.1], footR: [0.06, -0.28, 0.05, 0.6, 0.3] })],
  [1.76, posture(HANGING, { hips: [0, -0.14, -0.05], head: [0.1, 0, -0.08], footL: [0.02, 0.16, 0.05, 0.4, 0.15] })], [1.9, HANGING],
];
function snare(t: number): Posture {
  const p = between(SNARE, t);
  // Three rounds above its head, faster and faster; the hips go round against the hand.
  const k = smooth(0.1, 0.2, t) * (1 - smooth(0.58, 0.7, t));
  const round = -(t * 13 + t * t * 14);
  const [s, c] = [Math.sin(round) * k, Math.cos(round) * k];
  return posture(p, { handL: plus(p.handL, [s * 0.36, 0.06 * k * Math.cos(round * 2), c * 0.42]), tip: plus(p.tip, [0.15 * c, 0, 0.15 * s]), hips: plus(p.hips, [-0.07 * s, 0, -0.05 * c]), chest: plus(p.chest, [0.08 * c, 0, -0.1 * s]) });
}

// ---------- Whirl ----------
const WHIRL_HAND = 1.6;
/**
 * A dancer on a music box, wound up: legs wrung around each other, elbows wide, both long hands closed into a ring over
 * its head, which looks at him all the while. `k` is how far it is wound, and `to` where the cross is tipped by the click.
 */
const wound = (k: number, to: number): Posture => posture(HANGING, {
  lift: [0.1 * k], spin: [-0.3 * k], hips: [0, -0.12 - 0.1 * k, 0], lean: [0.02, -0.4 * k, 0], chest: [0.02, 0.35 * k, 0.05 * to], head: [0.1, 0.35 * k, -0.35 * to], jaw: [0.1 + 0.25 * k], footL: [-0.27, 0.16, 0, 0.75, -0.2], footR: [-0.27, -0.16, 0, 0.9, -0.2], knees: [-0.35 * k, -0.35 * k],
  handL: [0.8, 3.86 + 0.05 * k, 0.16], handR: [-0.8, 3.92 + 0.05 * k, 0.08], elbowL: [3, 3.1, 0.1], elbowR: [-3, 3.1, 0.1], pointL: [-0.72, 0.7, 0], pointR: [0.72, 0.7, 0], palmL: [-0.7, -0.72, 0], palmR: [0.7, -0.72, 0], aim: [1, 1],
  curl: [0.45, 0.45], claw: [0.45, 0.45], fan: [0.7, 0.7], big: [2.35, 2.35], cross: [0, -0.35 - 0.2 * k, 0.05], tip: [-0.3, -1.1 * k, 0.42 * to], skirt: [-0.05, 0, 0], slack: TAUT,
});
const ARM_OUT = ATTACKS.whirl.reach - 0.45 * WHIRL_HAND;
const SPUN = posture(HANGING, {
  hips: [0, -0.1, -0.05], lean: [0.03, 0, 0], chest: [0.05, 0, 0], head: [-0.12, 0, 0.1], jaw: [0.5], footL: [-0.04, 0.0, 0.14, 1.0, 0.1], footR: [0.06, -0.1, 0.34, 1.15, 0.1],
  handL: [ARM_OUT, 1.95, 0.05], handR: [-ARM_OUT, 1.95, 0.05], elbowL: [1.4, 3.6, -0.5], elbowR: [-1.4, 3.6, -0.5], pointL: [1, -0.1, 0], pointR: [-1, -0.1, 0], palmL: [0, 0.1, 1], palmR: [0, 0.1, -1], aim: [1, 1],
  curl: [0, 0], claw: [0.45, 0.45], fan: [0.9, 0.9], big: [WHIRL_HAND, WHIRL_HAND], split: [0.5, 0.5], cross: [0, 0.1, -0.05], tip: [-0.1, 0, 0], skirt: [1.18, 0, 0], scarf: [-1.3, 1.3], slack: TAUT,
});
const WHIRL: Keys = [
  [0, HANGING], [0.08, posture(HANGING, { hips: [0, -0.28, 0], chest: [0.35, 0.3, 0], handL: [0.95, 2.5, 0.6], handR: [-0.95, 2.5, 0.6], footL: [0, 0.14, 0.08, 0.5, 0], footR: [0, -0.12, 0.08, 0.6, 0], tip: [-0.42, 0.3, 0], slack: TAUT })],
  // Wound up in three clicks.
  [0.24, wound(0.5, 1)], [0.38, wound(0.45, 0.8)], [0.45, wound(0.8, -1)], [0.57, wound(0.75, -0.8)], [0.64, wound(1.1, 1)], [0.8, wound(1.05, 0.8)], [0.97, SPUN], [3.0, SPUN],
  // It runs down past him, comes back and staggers.
  [3.18, posture(SPUN, { spin: [0.25], skirt: [0.45, 0, 0], hips: [0.05, -0.24, -0.02], head: [0.1, 0.3, 0.5], handL: [1.45, 2.0, 0.3], handR: [-1.35, 2.3, -0.2], aim: [0.4, 0.4], jaw: [0.3], footL: [0.12, 0.12, 0, 0.4, 0.3], footR: [0.12, -0.1, 0, 0.5, 0.3] })],
  [3.32, posture(HANGING, { spin: [-0.2], hips: [-0.12, -0.42, 0.04], lean: [0.1, 0, 0.14], chest: [0.42, 0.1, 0.2], head: [0.4, -0.2, -0.4], footL: [0.12, 0.12, 0, 0.4, 0.3], footR: [0.12, -0.1, 0, 0.5, 0.3], handL: [1.2, 2.4, 0.45], handR: [-0.9, 1.9, 0.3], tip: [-0.3, 0, 0.35], skirt: [0.1, 0, 0] })],
  [3.4, posture(HANGING, { hips: [-0.03, -0.34, -0.02], chest: [0.42, 0.1, 0.05], head: [0.3, 0.1, 0.2], footL: [0.1, 0.12, 0, 0.4, 0.3], footR: [0.12, -0.1, 0, 0.5, 0.3], handL: [1.1, 2.2, 0.35], handR: [-1.0, 2.5, 0.2], tip: [-0.3, 0, 0.2] })],
];
const TURNS = 5 * Math.PI * 2;
function whirl(t: number): Posture {
  const p = between(WHIRL, t);
  const [from, to] = ATTACKS.whirl.spins;
  // Even turns, eased in and out; at the end it faces him again.
  const [a, b, all] = [0.26, 0.34, to - from + 0.1];
  const s = Math.min(all, Math.max(0, t - from));
  const gone = s < a ? (s * s) / (2 * a) : s < all - b ? s - a / 2 : all - a / 2 - b / 2 - (all - s) ** 2 / (2 * b);
  const spin = (gone / (all - a / 2 - b / 2)) * TURNS;
  // Like a top it does not stand quite upright.
  const on = smooth(0.95, 1.3, t) * (1 - smooth(2.85, 3.15, t));
  const [x, z] = [0.15 * on * Math.sin(t * 5.1), 0.15 * on * Math.cos(t * 5.1)];
  // Its head does not turn with it: it looks at him all the time and laughs.
  const turned = p.head[1] - spin;
  const laughs = 0.3 * on * Math.sin(t * 31);
  return posture(p, {
    spin: [p.spin[0] + spin], lean: plus(p.lean, [x, 0, z]), head: [p.head[0], turned - Math.round(turned / (Math.PI * 2)) * Math.PI * 2, p.head[2] + 0.35 * on * Math.sin(t * 4.3)], jaw: [p.jaw[0] + laughs],
    hips: plus(p.hips, [0, 0.07 * on * Math.sin(t * 11), 0]), handL: plus(p.handL, [0, 0.4 * on * Math.sin(t * 6), 0]), handR: plus(p.handR, [0, -0.4 * on * Math.sin(t * 6), 0]),
  });
}

// ---------- Slack ----------

/** On its knees, held by its shoulders alone, the crack turned to him. */
const SLUNG = posture(HANGING, {
  hips: [0, -1.22, -0.42], lean: [0.46, 0, 0], chest: [0.66, 0, 0], head: [-0.42, 0.3, 0.12], jaw: [0.35], footL: [0.05, -1.42, 0.055, 2.25, 0.05], footR: [0.07, -1.36, 0.06, 2.25, 0.05],
  handL: [0.85, 0.3, 0.5], handR: [-0.8, 0.27, 0.62], elbowL: [1.8, 1.2, -0.6], elbowR: [-1.8, 1.2, -0.6], pointL: [0.35, -0.06, 1], pointR: [-0.2, -0.06, 1], palmL: [0, 1, 0], palmR: [0, 1, 0], aim: [1, 1], curl: [0.7, 0.8], fan: [0.3, 0.3],
  cross: [0, -0.35, 0.1], tip: [-0.25, 0.1, 0.28], slack: [0.75, 0.6, 0.5, 0.6, 0.45, 0.45],
});
const { down: DOWN, up: UP, seconds: SLUNG_FOR } = SLUMP;
const SLACK: Keys = [
  [0, HANGING],
  // The strings let go: for a moment the knees fold the way they should not.
  [0.2, posture(HANGING, { hips: [0, -0.45, -0.1], lean: [-0.08, 0, 0], chest: [-0.05, 0, 0.1], head: [-0.4, 0.2, 0.25], jaw: [0.5], footL: [0.1, 0.0, 0, 0.7, 0.4], footR: [0.12, -0.3, 0, 0.9, 0.4], knees: [2.7, 2.9], handL: [1.05, 3.1, 0.3], handR: [-1.05, 3.0, 0.3], cross: [0, -0.3, 0.1], tip: [-0.2, 0, 0.35], slack: [0.4, 0.4, 0.4, 0.4, 0.4, 0.4] })],
  [0.38, posture(SLUNG, { knees: [0.3, 0.2], hips: [0, -0.95, -0.32], head: [0.1, 0.25, 0.2], footL: [0.05, -0.95, 0.12, 1.75, 0.1], footR: [0.07, -0.95, 0.12, 1.75, 0.1], handL: [0.95, 1.2, 0.5], handR: [-0.95, 1.1, 0.6] })],
  [DOWN - 0.1, SLUNG], [SLUNG_FOR - UP, SLUNG],
  [2.42, posture(SLUNG, { hips: [0, -0.78, -0.2], chest: [0.4, 0, 0], head: [0.3, 0.1, -0.1], jaw: [0.1], footL: [0.05, -0.75, 0.1, 1.5, 0.1], footR: [0.07, -0.6, 0.1, 1.4, 0.1], handL: [0.95, 1.6, 0.4], handR: [-0.95, 1.8, 0.4], pointL: [0.3, -0.9, 0.3], pointR: [-0.3, -0.9, 0.3], palmL: [-1, 0, 0.3], palmR: [1, 0, 0.3], aim: [0.6, 0.6], cross: [0, 0.1, 0.1], tip: [-0.42, 0, 0], slack: TAUT })],
  [2.7, posture(HANGING, { hips: [0, -0.06, -0.04], chest: [0.36, 0, 0], head: [0.5, 0, 0.15], footL: [0.02, 0.02, 0.06, 0.6, 0.15], footR: [0.02, -0.16, 0.05, 0.8, 0.2] })],
  [SLUNG_FOR, HANGING],
];
function slack(t: number): Posture {
  const p = between(SLACK, t);
  const on = smooth(DOWN, DOWN + 0.3, t) * (1 - smooth(SLUNG_FOR - UP - 0.2, SLUNG_FOR - UP, t));
  const breath = Math.sin((t - DOWN) * 4.2);
  return posture(p, { chest: plus(p.chest, [0.025 * on * breath + swing(t, DOWN, 0.07), 0, 0.05 * on * Math.sin((t - DOWN) * 2.1)]), head: plus(p.head, [swing(t, DOWN, 0.1, 12), 0, 0.06 * on * Math.sin((t - DOWN) * 2.1 + 0.6)]) });
}

// ---------- Let down out of the sky ----------

const ARRIVES = 2.4;
const LIMP = posture(HANGING, {
  hips: [0, -0.02, 0], chest: [0.42, 0, 0.05], head: [0.55, 0, 0.3], footL: [0.02, 0.0, 0, 1.0, 0.15], footR: [0.02, -0.12, 0.08, 1.15, 0.2], handL: [0.85, 2.75, 0.4], handR: [-0.85, 2.6, 0.4],
});
const BOW = posture(HANGING, {
  hips: [0, -0.4, -0.22], lean: [0.4, 0, 0], chest: [0.95, 0, 0], head: [0.45, 0, 0.1], footL: [0.02, 0.16, 0, 0.1, 0.2], footR: [0.04, -0.5, 0, 0.7, 0.35],
  handR: [0.3, 1.75, 0.95], elbowR: [-2, 1.9, 1.2], handL: [1.45, 2.85, -0.35], elbowL: [1.6, 3.6, -1], pointL: [0.75, 0.5, -0.4], palmL: [0.3, 0.2, 1], pointR: [0.75, -0.65, 0.1], palmR: [0, 0, -1], aim: [1, 0.8], fan: [0.8, 0.3], cross: [0, -0.35, 0.3], tip: [0.05, 0, 0.1],
});
const RISE: Keys = [
  [0, LIMP], [1.9, LIMP], [ARRIVES - 0.1, posture(LIMP, { footL: [0.02, 0.1, 0.04, 0.6, 0.15], footR: [0.02, -0.12, 0.08, 0.9, 0.2], cross: [0, 0.1, 0.1] })],
  [ARRIVES, posture(LIMP, { hips: [0, -0.1, 0], footL: [0.0, 0.1, 0, 0.3, 0.15], footR: [0.0, -0.14, 0, 0.6, 0.2] })],
  [ARRIVES + 0.1, posture(HANGING, { hips: [0, -0.6, -0.05], lean: [0.14, 0, 0], chest: [0.55, 0, 0], head: [0.7, 0, 0.2], handL: [1.12, 2.25, 0.2], handR: [-0.55, 1.75, 0.75], elbowL: [1.7, 3.5, -0.8], elbowR: [-1.9, 2.8, 0.3], pointL: [0.5, -0.4, -0.1], palmL: [-0.5, 0, 0.7], pointR: [0.4, -0.85, 0.1], palmR: [0.6, 0, -0.6], aim: [0.6, 0.5], cross: [0, -0.2, 0.1], slack: [0.15, 0.15, 0.15, 0.15, 0.2, 0.2] })],
  // It bows, one arm flung out behind it, and stays there; looks up at him out of the bow, and is yanked upright at the last moment.
  [ARRIVES + 0.2, BOW], [ARRIVES + 0.36, posture(BOW, { hips: [0, -0.44, -0.25], chest: [1.0, 0, 0], handL: [1.42, 3.0, -0.4] })],
  [ARRIVES + 0.45, posture(BOW, { hips: [0, -0.43, -0.24], head: [-0.95, 0, 0.3], jaw: [0.45] })], [ARRIVES + 0.49, posture(BOW, { hips: [0, -0.43, -0.24], head: [-0.95, 0, 0.3], jaw: [0.45] })],
  // The lead-over to what it does next lets the arm fall the rest of the way.
  [3, posture(HANGING, { hips: [0, -0.22, -0.07], chest: [0.5, 0, 0], head: [-0.3, 0, 0.15], handL: [1.2, 2.6, 0.15], pointL: [0.6, -0.2, -0.2], palmL: [-0.3, 0, 0.9], aim: [0.6, 0.1] })],
];
function rise(t: number): Posture {
  const p = between(RISE, t);
  // Three times the strings are paid out and held.
  const high = through([[0, 9.4], [0.55, 6.6], [0.68, 6.7], [1.2, 3.6], [1.34, 3.7], [1.95, 0.75], [2.06, 0.82], [ARRIVES, 0]], t);
  const sway = high > 0 ? 0.1 * Math.min(1, high) : 0;
  return posture(p, { lift: [high], lean: plus(p.lean, [sway * Math.sin(t * 5), 0, sway * 0.8 * Math.sin(t * 3.7)]), tip: plus(p.tip, [0.8 * sway * Math.sin(t * 5 + 0.6), 0, sway * Math.sin(t * 3.7 + 0.6)]) });
}

// ---------- The end ----------

/** The second at which each string snaps. One hand is held up to the last. */
const SNAPS: Readonly<Record<string, number>> = { WristR: 0.08, KneeL: 0.28, ElbowR: 0.4, ShoulderR: 0.58, KneeR: 0.72, ElbowL: 0.88, ShoulderL: 1.0, Head: 1.18, WristL: 1.78 };
const HEAP = posture(HANGING, {
  hips: [0, -1.81, -0.1], lean: [1.25, 0.2, 0.1], chest: [0.25, 0.1, 0.15], head: [0.05, 0.75, 0.2], jaw: [0.6], off: [1], fell: [0.5, 0.275, 1.75], rolled: [0.15, 0.5, -1.45], footL: [0.35, -1.0, 0.06, 2.2, 0.5], footR: [0.3, -1.15, 0.065, 2.25, 0.4],
  handL: [1.5, 0.17, 1.15], handR: [-1.6, 0.17, 1.45], elbowL: [1.6, 1, 0.2], elbowR: [-1.6, 1, 0.6], pointL: [0.9, 0.0, 0.5], pointR: [-0.8, 0.0, 0.7], palmL: [0, 1, 0], palmR: [0, 1, 0], aim: [1, 1], curl: [0.5, 0.2], fan: [0.4, 0.5], split: [0.5, 0.4],
  cross: [0, 0.1, 0], tip: [-0.42, 0.1, -0.2],
});
/** The heap, with one long hand still up in the air on the last string. */
const HELD = posture(HEAP, { handL: [0.95, 1.75, 0.55], elbowL: [1.6, 1.0, -0.3], pointL: [0.15, 1, 0.1], palmL: [-0.3, 0, 1], curl: [0.35, 0.2], fan: [0.9, 0.5] });
/** On its knees, looking up at what lets go of it. */
const PLEADS = posture(HANGING, {
  hips: [-0.03, -1.1, -0.25], lean: [0.15, 0.1, 0.05], chest: [0.1, 0.25, 0.25], head: [-0.7, 0.1, -0.2], jaw: [0.35], footL: [0.1, -1.15, 0.06, 2.1, 0.2], footR: [0.12, -1.15, 0.06, 2.1, 0.2],
  handL: [0.75, 3.1, 0.35], elbowL: [1.8, 2.2, -0.2], pointL: [0.1, 1, 0.1], palmL: [-0.2, 0, 1], handR: [-0.85, 0.56, 0.45], elbowR: [-1.4, 1.2, -0.5], aim: [0.9, 0.2], fan: [0.9, 0.2], cross: [0, 0, 0.1], tip: [-0.42, 0, -0.35],
});
export const DEATH: Keys = [
  [0, HANGING],
  // Its right hand falls first, and it looks after it.
  [0.2, posture(HANGING, { chest: [0.3, -0.2, 0.1], head: [0.35, -0.6, 0.2], jaw: [0.4], handR: [-0.62, 1.8, 0.3], elbowR: [-1.4, 2.2, -0.6], tip: [-0.42, 0, -0.25] })],
  [0.44, posture(HANGING, { hips: [0.05, -0.4, -0.05], lean: [0.1, 0, 0.12], chest: [0.35, -0.1, 0.15], head: [0.5, -0.5, 0.25], jaw: [0.3], footL: [0.12, -0.35, 0, 1.1, 0.4], handR: [-0.55, 1.5, 0.3], elbowR: [-1.2, 1.8, -0.6], handL: [0.98, 2.7, 0.45], tip: [-0.35, 0.1, 0.15] })],
  [0.7, posture(HANGING, { hips: [-0.03, -0.75, -0.15], lean: [0.2, -0.1, 0.15], chest: [0.35, -0.2, 0.4], head: [0.1, 0.3, -0.3], jaw: [0.45], footL: [0.12, -0.75, 0.05, 1.6, 0.4], footR: [0.15, -0.5, 0, 1.3, 0.4], handR: [-0.8, 0.9, 0.5], elbowR: [-1.4, 1.5, -0.4], handL: [0.9, 2.9, 0.4], tip: [-0.3, 0.1, -0.3] })],
  [0.92, posture(PLEADS, { handR: [-0.85, 0.55, 0.45] })], [1.14, posture(PLEADS, { head: [-0.85, 0.15, -0.1], hips: [-0.03, -1.14, -0.27] })],
  // The head comes off, bounces once and rolls onto its cheek.
  [1.3, posture(HELD, { hips: [0, -1.3, -0.2], lean: [0.7, 0.2, 0], chest: [0.4, 0.1, 0], head: [0.6, 0.2, 0.2], off: [0.35], fell: [0.1, 1.2, 1.0], rolled: [0.8, 0.2, 0], footL: [0.2, -1.2, 0.05, 2.0, 0.4], footR: [0.2, -1.3, 0.05, 2.1, 0.4], handL: [0.85, 2.35, 0.5], handR: [-1.0, 0.62, 0.8], aim: [1, 0.35] })],
  [1.44, posture(HELD, { hips: [0, -1.88, -0.1], fell: [0.25, 0.36, 1.3], rolled: [1.6, 0.3, -0.5] })], [1.54, posture(HELD, { hips: [0, -1.8, -0.1], lean: [1.2, 0.2, 0.1], fell: [0.36, 0.52, 1.5], rolled: [1.2, 0.4, -1.0] })], [1.68, posture(HELD, { rolled: [0.15, 0.5, -1.6] })],
  // The last string: the hand drops, opens, and closes a little.
  [1.82, HELD], [1.98, posture(HEAP, { curl: [0.0, 0.2] })], [2.05, posture(HEAP, { handL: [1.5, 0.3, 1.15], curl: [0.2, 0.2] })], [2.12, HEAP], [2.4, posture(HEAP, { curl: [1.1, 0.2], claw: [0.8, 0.15] })], [2.8, posture(HEAP, { cross: [0, 9, 0], tip: [-0.42, 0.6, 0.9], curl: [1.1, 0.2], claw: [0.8, 0.15] })], [3, posture(HEAP, { cross: [0, 10, 0], curl: [1.1, 0.2], claw: [0.8, 0.15] })],
];
/** The strings are dead by then, and the cross goes back up into the clouds. */
const ALONE = 1.95;
export const cutAt = (act: string, t: number): Cut => {
  if (act === "death") return (name) => share(SNAPS[name]!, SNAPS[name]! + 0.16, t);
  const cut = MORE[act]?.cut;
  return cut ? (name) => cut(name, t) : () => 0;
};
/** How far it has burnt away. */
export const goneAt = (t: number): number => smooth(ALONE, 3, t);

// ---------- Hanging about ----------

const TAU = Math.PI * 2;
/** One round of its manners while it waits, in seconds, and the second at which its head is snapped upright. */
const [ROUND, SNAP] = [4, 1.9];
interface Manners { lolls: number; jerk: number; tilts: number; taps: number }
/**
 * Its head sinks to one side as if nobody held it while the fingers of its left hand play in the air; then it is snapped
 * upright. It looks at him, tilts its head slowly to the other side, and lifts its right hand and lets that one play.
 */
function manners(at: number): Manners {
  return {
    lolls: through([[0, 0], [0.3, 0], [SNAP - 0.3, 1], [SNAP, 1.08], [SNAP + 0.08, -0.22], [SNAP + 0.2, 0.08], [SNAP + 0.36, 0], [ROUND, 0]], at),
    jerk: swing(at, SNAP, 1, 13, 6) * (1 - smooth(ROUND - 0.5, ROUND, at)),
    tilts: through([[0, 0], [2.2, 0], [2.95, 1], [3.35, 1], [3.85, 0], [ROUND, 0]], at),
    taps: through([[0, 0], [0.3, 0], [0.7, 1], [1.4, 1], [1.8, 0], [ROUND, 0]], at),
  };
}
/** What the hands do meanwhile. */
const playing = ({ tilts, taps }: Manners): Partial<Posture> => ({
  pointR: [-0.1, -1 + 0.7 * tilts, 0.1 + 0.8 * tilts], palmR: [1 - tilts, -tilts, 0.001], aim: [0, 0.8 * tilts], curl: [0.25, 0.3 + 0.2 * tilts], claw: [0.15 + 0.3 * taps, 0.15 + 0.3 * tilts], fan: [0.25 + 0.4 * taps, 0.2 + 0.6 * tilts], play: [0.3 * taps, 0.34 * tilts],
});
function idle(t: number): Posture {
  const at = t - Math.floor(t / ROUND) * ROUND;
  const k = (at / ROUND) * TAU;
  const [slow, late, twice] = [Math.sin(k), Math.sin(k - 0.7), Math.sin(2 * k - 0.4)];
  const now = manners(at);
  const { lolls, jerk, tilts, taps } = now;
  return posture(HANGING, {
    hips: [0.04 * late, -0.2 + 0.022 * twice - 0.1 * lolls, -0.05], lean: [0.1, 0.04 * late, 0.04 * slow], chest: [0.42 + 0.03 * twice + 0.16 * lolls - 0.12 * tilts, 0.05 * late - 0.12 * tilts, 0.03 - 0.05 * late - 0.08 * tilts],
    head: [0.06 + 0.45 * lolls - 0.32 * tilts, 0.05 - 0.2 * lolls + 0.1 * tilts, 0.12 + 0.5 * lolls - 0.68 * tilts],
    handL: plus(HANGING.handL, [0.02 * late, 0.12 * slow + 0.12 * jerk + 0.3 * taps, 0.05 * late + 0.1 * taps]), handR: plus(HANGING.handR, [0.02 * late, -0.13 * slow + 0.06 * jerk + 0.55 * tilts, -0.04 * late + 0.25 * tilts]),
    ...playing(now),
    cross: [0.04 * slow, 0.03 * Math.sin(2 * k) - 0.12 * lolls, 0.1], tip: [-0.42 + 0.04 * twice - 0.1 * jerk, 0.05 * slow, 0.09 * Math.sin(k + 0.5)], jaw: [0.03 + 0.2 * Math.max(0, lolls) + Math.abs(0.25 * jerk)],
  });
}

/** Metres to one round of both feet, and the share of it that each is on the ground. */
export const STRIDE = 3.84;
export const STANDS = 0.34;
const LANDS = 0.66;
/** One foot in its round, 0 as it lands. On the ground it goes back as fast as the body goes forward; then its string lifts it. */
function step(k: number): readonly [ahead: number, up: number, roll: number] {
  const back = LANDS - STRIDE * STANDS;
  if (k < STANDS) return [LANDS - STRIDE * k, 0, lerp(0.12, 0.85, smooth(0.35, 1, k / STANDS)) * smooth(0, 0.12, k / STANDS + 0.02)];
  const s = (k - STANDS) / (1 - STANDS);
  // It dangles behind, is jerked up by the knee, thrown forward and dropped.
  return [through([[0, back], [0.3, back - 0.12], [0.78, LANDS + 0.18], [1, LANDS]], s), through([[0, 0], [0.42, 0.5], [0.62, 0.56], [0.86, 0.16], [1, 0]], s), through([[0, 0.85], [0.35, 1.25], [0.7, 0.5], [1, 0]], s)];
}
const round = (v: number): number => v - Math.floor(v);
function walk({ way, speed: { ahead, left }, time }: Moment): Posture {
  const phase = round(way / STRIDE);
  const fast = Math.abs(ahead) + Math.abs(left);
  // Carried sideways or slowly, it does not step at all: it is lifted a little and its feet trail over the ground.
  const carried = 1 - smooth(0.45, 0.75, Math.abs(ahead) / Math.max(0.8, fast)) * smooth(0.5, 1.2, Math.abs(ahead));
  const foot = (k: number, w: number): Foot => {
    const [z, y, roll] = step(round(k));
    const trail: Foot = [0.02 - 0.1 * w * left / Math.max(1, fast), (w > 0 ? 0.0 : -0.16) + 0.1 * Math.sin(time * 4.3 + w), 0.1 + 0.04 * Math.sin(time * 5.1 + w * 2), 0.95 + 0.15 * Math.sin(time * 4.3 + w * 0.7), 0.15];
    return mix<Foot>([0, z, y, roll, 0.12], trail, carried);
  };
  const [bob, sway] = [Math.cos((phase * 2 - 0.16) * TAU), Math.cos((phase - 0.02) * TAU)];
  const k = 1 - carried;
  const own = manners(time - Math.floor(time / ROUND) * ROUND);
  const { jerk, tilts, taps } = own;
  const lolls = own.lolls * (0.6 + 0.4 * carried);
  // Each knee string is pulled up with the hand of the other side, as whoever holds the cross would do it.
  const [liftL, liftR] = [Math.max(0, Math.sin((phase - 0.32) * TAU)), Math.max(0, Math.sin((phase + 0.18) * TAU))];
  return posture(HANGING, {
    hips: [0.05 * k * Math.sin(phase * TAU), lerp(-0.14, -0.26 - 0.05 * bob, k) - 0.17 * lolls, 0], lean: [0.06 + 0.06 * k, -0.16 * k * sway, 0.05 * k * Math.sin(phase * TAU) - (0.12 * left) / 2.4], chest: [0.36 + 0.05 * k * bob + 0.22 * lolls - 0.12 * tilts, 0.28 * k * sway - 0.12 * tilts, -0.07 * k * Math.sin(phase * TAU)],
    head: [0.02 - 0.08 * k * bob + 0.5 * lolls - 0.25 * tilts, -0.12 * k * sway - 0.2 * lolls + 0.1 * tilts, 0.1 + 0.16 * Math.sin((phase - 0.1) * TAU) * k + 0.75 * lolls - 0.7 * tilts], jaw: [0.03 + 0.2 * Math.max(0, lolls) + Math.abs(0.25 * jerk)],
    footL: foot(phase, 1), footR: foot(phase + 0.5, -1),
    handL: plus(HANGING.handL, [0, k * (0.65 * liftR - 0.1) + 0.12 * jerk + 0.3 * taps, k * 0.3 * liftR + 0.1 * taps]), handR: plus(HANGING.handR, [0, k * (0.65 * liftL - 0.2) + 0.08 * jerk + 0.5 * tilts, k * 0.3 * liftL + 0.25 * tilts]), ...playing(own),
    tip: [-0.42 + 0.05 * bob * k, 0.08 * sway * k, (0.26 * Math.sin((phase - 0.36) * TAU)) * k - (0.2 * left) / 2.4], cross: [(0.18 * left) / 2.4, 0.04 * bob * k - 0.3 * lolls, 0.1 + (0.25 * ahead) / 2.4],
    skirt: [0.04, -0.16 * (ahead / 2.4), -0.16 * (left / 2.4)],
  });
}

// ---------- All of them ----------

export const ACTS: Readonly<Record<string, Act & { posture: (t: number, moment: Moment) => Posture }>> = {
  idle: { seconds: 4, loops: true, posture: idle },
  walk: { seconds: 1.6, loops: true, posture: (_, moment) => walk(moment) },
  rise: { seconds: 3, loops: false, posture: rise },
  sweep: { seconds: ATTACKS.sweep.seconds, loops: false, posture: sweep },
  drop: { seconds: ATTACKS.drop.seconds, loops: false, posture: drop },
  hand: { seconds: ATTACKS.hand.seconds, loops: false, posture: (t, { reach }) => flying(t, reach ?? ATTACKS.hand.reach) },
  strings: { seconds: ATTACKS.strings.seconds, loops: false, posture: strung },
  snare: { seconds: ATTACKS.snare.seconds, loops: false, posture: snare },
  whirl: { seconds: ATTACKS.whirl.seconds, loops: false, posture: whirl },
  slump: { seconds: SLUMP.seconds, loops: false, posture: slack },
  death: { seconds: 3, loops: false, posture: (t) => between(DEATH, t) },
};

/**
 * What only the Marionette of the levels does (`marionette-low.ts` adds it): the arena's knows nothing of it. `limp` says that
 * its worn limbs are let hang as in the acts above, and `cut` which strings are torn.
 */
export interface MoreAct extends Act {
  posture: (t: number, moment: Moment) => Posture;
  limp: boolean;
  cut?: (name: StringName, t: number) => number;
}
export const MORE: Record<string, MoreAct> = {};
const actOf = (name: string): Act & { posture: (t: number, moment: Moment) => Posture } => ACTS[name] ?? MORE[name] ?? ACTS.idle!;

/** Seconds back at which it is asked where the body was. */
const PAST = [0.05, 0.1, 0.17, 0.25, 0.35, 0.48] as const;
/**
 * What hangs on it swings after it: every bit of the way that the body has come of late gives a pull that dies away in
 * half a second and swings over once. Worked out from the time alone, like all that it does.
 */
function wakeOf(act: string, t: number, moment: Moment, now: Posture): Wake {
  const { posture: pose, loops } = actOf(act);
  const body = (p: Posture): readonly number[] => {
    const [s, c] = [Math.sin(p.spin[0]), Math.cos(p.spin[0])];
    return [c * p.hips[0] + s * p.hips[2], p.hips[1] + p.lift[0], c * p.hips[2] - s * p.hips[0], p.spin[0] + p.lean[1]];
  };
  const [sum, late] = [[0, 0, 0, 0], [0, 0, 0, 0]];
  let [last, at] = [body(now), 0];
  for (const back of PAST) {
    if (!loops && t - at <= 0) break;
    const was = body(pose(loops ? t - back : Math.max(0, t - back), { ...moment, time: moment.time - back, way: moment.way - moment.speed.ahead * back }));
    const mid = (at + back) / 2;
    const [soon, later] = [Math.exp(-5 * mid) * Math.cos(9 * mid), 1.5 * Math.exp(-4 * mid) * Math.sin(8 * mid)];
    for (let i = 0; i < 4; i++) {
      sum[i]! += (last[i]! - was[i]!) * soon;
      late[i]! += (last[i]! - was[i]!) * later;
    }
    [last, at] = [was, back];
  }
  const soft = (v: number, most: number): number => most * Math.tanh(v / most);
  return {
    ahead: soft(-1.7 * sum[2]!, 0.7), left: soft(-1.7 * sum[0]!, 0.7), rise: sum[1]! < 0 ? soft(-0.9 * sum[1]!, 0.5) : soft(-0.5 * sum[1]!, 0.2), twist: soft(0.45 * sum[3]!, 0.5),
    late: { ahead: soft(-2.2 * late[2]!, 0.9), left: soft(-2.2 * late[0]!, 0.9), twist: soft(0.6 * late[3]!, 0.6) },
  };
}
/** How what hangs on it swings at a moment, led over from the act before like the rest. */
export function wakeAt(act: string, t: number, moment: Moment): Wake {
  const { before, since = moment.t } = moment;
  const of = (name: string, at: number): Wake => wakeOf(name, at, moment, actOf(name).posture(at, moment));
  if (!before || since >= BLEND) return of(act, t);
  const [old, now, k] = [of(before.act, before.t + since), of(moment.act, moment.t), smooth(0, BLEND, since)];
  const over = (a: number, b: number): number => lerp(a, b, k);
  return { ahead: over(old.ahead, now.ahead), left: over(old.left, now.left), rise: over(old.rise, now.rise), twist: over(old.twist, now.twist), late: { ahead: over(old.late.ahead, now.late.ahead), left: over(old.late.left, now.late.left), twist: over(old.late.twist, now.late.twist) } };
}

/**
 * Its posture at a moment. Out of the act before it is led over here, posture by posture: led over bone by bone, as
 * `strike` would, a whirl that a post stops would leave its strings behind for a tenth of a second. `wear` is what the
 * fight has made of it.
 */
export function postureAt(act: string, t: number, moment: Moment, wear = (p: Posture, _act: string, _t: number, _seconds: number): Posture => p): Posture {
  const { before, since = moment.t } = moment;
  const of = (name: string, at: number): Posture => {
    const { posture: pose, seconds } = actOf(name);
    return wear(pose(at, moment), name, at, seconds);
  };
  if (!before || since >= BLEND) return of(act, t);
  const [old, now, k] = [of(before.act, before.t + since), of(moment.act, moment.t), smooth(0, BLEND, since)];
  const both = Object.fromEntries(NAMES.map((name) => [name, mix(old[name] as readonly number[], now[name] as readonly number[], k)])) as unknown as Posture;
  // The short way round.
  const far = now.spin[0] - old.spin[0];
  return posture(both, { spin: [old.spin[0] + (far - Math.round(far / TAU) * TAU) * k] });
}
