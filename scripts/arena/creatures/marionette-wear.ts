import { ATTACKS } from "../../../src/arena/marionette-acts";
import { mix, MORE, plus, STANDS, STRIDE } from "./marionette-acts";
import type { Cut, Foot, Posture, StringName } from "./marionette-rig";
import { lerp, type Moment, smooth } from "./rig";

/**
 * How the Marionette breaks down with each part of the fight. `worn` is a number from 0, whole, over 1 to 2: strings tear, a
 * shoulder comes out of its joint, the head rolls off its neck, cracks open; at 2 its right arm hangs dead between
 * attacks and its right leg drags. In an attack the strings that are left pull the arm up, and all is where the rules say.
 */

/** Seconds of the slump in which it goes from one part to the next. */
const BREAKS = [0.04, 0.58] as const;

interface Seen { phase: number; from: number; now: number }
/**
 * Every part begins with a slump, but not every slump begins a part: after a whirl it is as worn as before. A moment does not
 * tell which one it is, so what each one looked like last is kept here, by its seed.
 */
const seen = new Map<number, Seen>();
export function wornAt({ act, t, phase, seed }: Moment): number {
  if (phase === undefined) return 0;
  let own = seen.get(seed);
  if (!own || phase < own.phase) seen.set(seed, (own = { phase, from: phase, now: phase }));
  // It may break further before it has done breaking.
  if (phase > own.phase) Object.assign(own, { phase, from: own.now });
  if (act !== "slump" && act !== "crash") own.from = phase;
  own.now = own.from === phase ? phase : lerp(own.from, phase, smooth(BREAKS[0], BREAKS[1], t));
  return own.now;
}

const share = (from: number, to: number, x: number): number => Math.min(1, Math.max(0, (x - from) / (to - from)));
/** How far it is worn when each string tears; the others hold to the end. */
const TEARS: Partial<Record<StringName, readonly [number, number]>> = { ShoulderR: [0.1, 0.4], ElbowR: [0.5, 0.85], KneeR: [1.1, 1.4], ElbowL: [1.5, 1.85] };
export const tornAt = (worn: number, cut: Cut): Cut => (worn === 0 ? cut : (name) => Math.max(cut(name), TEARS[name] ? share(...TEARS[name], worn) : 0));

/** The second at which each act has let go of its arms again; the others do so a third of a second before their end. */
const DONE: Readonly<Record<string, number>> = { whirl: ATTACKS.whirl.spins[1] };
/** How far its limbs are left to themselves: wholly while it waits, and not at all while it does something. */
export function free(act: string, t: number, seconds: number): number {
  if (act === "idle" || act === "walk") return 1;
  if (MORE[act] && !MORE[act]!.limp) return 0;
  if (act === "death") return 1 - smooth(0, 0.2, t);
  return Math.max(1 - smooth(0.02, 0.24, t), smooth(DONE[act] ?? seconds - 0.33, seconds, t));
}

/** A jerk now and then, at no beat that one could learn: 0 most of the time, and dead before the next one. */
function twitch(time: number, seed: number): number {
  const cell = Math.floor(time / 0.8);
  const dice = Math.abs(Math.sin(cell * 127.1 + seed * 311.7) * 43758.5453) % 1;
  const t = time - cell * 0.8 - 0.1 * dice;
  return dice < 0.45 || t <= 0 ? 0 : (dice < 0.7 ? 1 : -1) * Math.sin(t * 34) * Math.exp(-t * 9) * (1 - smooth(0.55, 0.68, t));
}

/** Its posture in an act, as worn as it is. */
export function wear(p: Posture, act: string, t: number, seconds: number, worn: number, { time, seed, way, speed }: Moment): Posture {
  if (worn === 0) return p;
  const [one, two] = [Math.min(1, worn), Math.max(0, worn - 1)];
  const loose = free(act, t, seconds);
  const jolt = twitch(time, seed) * two;
  const out: { -readonly [K in keyof Posture]: Posture[K] } = { ...p };
  // Not any more once the head has come off: then it lies as it fell.
  const on = 1 - p.off[0];
  out.askew = [on * (0.26 * one + 0.18 * two + 0.05 * jolt), on * (0.08 * one + 0.16 * two)];
  out.jaw = [p.jaw[0] + on * (0.2 * one + 0.18 * two + 0.08 * Math.abs(jolt))];
  if (loose === 0) return out;
  out.drop = [0, loose * (0.13 * one + 0.03 * two)];
  // First the elbow falls, since its string is torn and the wrist still hangs on its own; then the whole arm.
  const [falls, dead] = [loose * one, loose * two * 0.94];
  const swings = -0.5 * p.chest[1] + 0.05 * Math.sin(time * 2.1 + seed);
  out.elbowR = mix(p.elbowR, [-1.5, 1.9, -0.6], falls);
  out.handR = mix(plus(p.handR, [0.04 * falls, -0.16 * falls, -0.05 * falls]), [-0.8 + 0.4 * p.hips[0] + 0.05 * jolt, 1.46, 0.36 + swings], dead);
  out.aim = [p.aim[0], p.aim[1] * (1 - dead)];
  out.play = [p.play[0], p.play[1] * (1 - dead)];
  out.curl = [p.curl[0], lerp(p.curl[1], 0.35, dead)];
  out.fan = [p.fan[0], lerp(p.fan[1], 0.15, dead)];
  out.handL = plus(p.handL, [0, 0.24 * jolt * loose, 0.08 * jolt * loose]);
  out.tip = plus(p.tip, [0.06 * jolt * loose, 0, 0.09 * loose * one + 0.1 * jolt * loose]);
  out.slack = p.slack.map((v, i) => (i === 1 ? v + 0.5 * dead : v)) as unknown as Posture["slack"];
  if (act === "walk") out.footR = mix<Foot>(p.footR, dragged(way, speed.ahead, time), two);
  else if (act !== "slump") out.footR = mix<Foot>(p.footR, LAME, two * smooth(0.82, 1, loose));
  return out;
}

/** Its right foot lies behind it on its toes, turned out. */
const LAME: Foot = [0.1, -0.29, 0, 1.1, 0.65];
/** It is pulled along over the floor and never lifted: it hangs back while the left one steps, and is hauled after. */
function dragged(way: number, ahead: number, time: number): Foot {
  const phase = way / STRIDE - Math.floor(way / STRIDE);
  const hauled = smooth(STANDS * 0.5, STANDS * 1.4, phase) * (1 - smooth(0.6, 1, phase));
  const go = smooth(0.2, 1.2, Math.abs(ahead));
  return [0.1, -0.29 + go * (0.4 * hauled - 0.2), 0, 1.1 + 0.12 * go * hauled + 0.03 * Math.sin(time * 9), 0.65 - 0.2 * go * hauled];
}
