import { lerp, type Moment, smooth } from "../../arena/creatures/rig";
import { ARC, LIFTED, ROLLS } from "./rocker-basket";
import { timing } from "./rocker-effects";
import { STRIDE } from "./rocker-legs";
import { drift, ease, flow } from "./motion";
import { TURN } from "./terror-kit";

/** Where the basket of the Cradle-Spider is at any second of an act. All that hangs on it asks for the seconds before as well, and comes after. */

/** Metres from where it stands; `p` nods, `w` turns to its left, `r` tips its left side up; `hood` is how far the hood is shut, below 0 flung open. */
export interface Hold { x: number; y: number; z: number; p: number; w: number; r: number; hood: number }

/** How far it sinks until its rockers are on the floor. */
export const SITS = ARC - ROLLS;
const { tune, broken: LIES } = timing;
type Keys = readonly (readonly [number, number])[];

/** Rolled over, it stands on the ball of a hinder hip instead of its rockers, which is a little higher. */
const HIP = [0.546, 0.698] as const;
const rolled = (r: number): number => Math.max(0, HIP[0] * Math.cos(HIP[1] - Math.min(HIP[1], Math.abs(r))) - ROLLS);

/** The round of what it does while nobody is near, 0 to 1, and the clock it goes by. */
const ROUND = 7.3;
export const spellOf = (time: number, seed: number): number => { const k = time / ROUND + seed * 0.37; return k - Math.floor(k); };

/** Its crouch, its rearing up, and the blow: basket first, hood a moment later. */
const WARNS: Readonly<Record<"y" | "z" | "p" | "hood", Keys>> = {
  y: [[0, 0], [0.32, -0.25], [0.39, -0.245], [0.57, 0.13], [0.64, 0.112], [0.7, 0.115]],
  z: [[0, 0], [0.32, -0.1], [0.4, -0.1], [0.57, -0.05], [0.7, -0.055]],
  p: [[0, 0], [0.32, 0.12], [0.39, 0.115], [0.58, -0.35], [0.65, -0.31], [0.7, -0.32]],
  hood: [[0, 0.1], [0.34, 0.42], [0.42, 0.41], [0.62, -0.56], [0.67, -0.5], [0.7, -0.5]],
};
const CASTS: typeof WARNS = {
  y: [[0, 0.115], [0.12, -0.12], [0.16, -0.14], [0.25, -0.08], [0.34, -0.06]],
  z: [[0, -0.055], [0.12, 0.15], [0.15, 0.155], [0.25, -0.03], [0.34, 0]],
  p: [[0, -0.32], [0.12, 0.19], [0.15, 0.21], [0.25, -0.1], [0.34, -0.03]],
  hood: [[0, -0.5], [0.16, 0.34], [0.2, 0.38], [0.3, 0.18], [0.34, 0.2]],
};
const RESTS: typeof WARNS = { y: [[0, -0.06], [0.35, -0.03], [0.65, 0.012], [1, 0]], z: [[0, 0], [1, 0]], p: [[0, -0.03], [0.3, 0.03], [0.7, -0.01], [1, 0]], hood: [[0, 0.2], [0.35, 0.02], [0.7, 0.13], [1, 0.1]] };
const REELS: typeof WARNS = {
  y: [[0, 0], [0.11, -0.16], [0.3, -0.09], [0.52, 0.015], [0.7, 0]], z: [[0, 0], [0.11, -0.16], [0.36, -0.1], [0.7, 0]],
  p: [[0, 0], [0.13, -0.28], [0.32, 0.07], [0.5, -0.03], [0.7, 0]], hood: [[0, 0.1], [0.18, -0.42], [0.37, 0.32], [0.54, 0.04], [0.7, 0.1]],
};
const led = (keys: typeof WARNS, t: number): Hold => ({ x: 0, y: flow(keys.y, t), z: flow(keys.z, t), p: flow(keys.p, t), w: 0, r: 0, hood: flow(keys.hood, t) });

/** Where it is `back` seconds before now. */
export function holdAt(act: string, now: number, moment: Moment, back = 0): Hold {
  const { seed, speed, trod = moment.way } = moment;
  const t = Math.max(0, now - back);
  const time = moment.time - back;
  const side = seed % 2 ? 1 : -1;
  const breath = Math.sin(time * 2.1 + seed * 1.7);
  if (act === "windup") {
    const hold = led(WARNS, t);
    const strains = ease(0.52, 0.62, t);
    return { ...hold, y: hold.y + strains * 0.005 * Math.sin(t * 46), r: 0.03 * side * ease(0, 0.3, t) + strains * 0.008 * Math.sin(t * 39 + 1), w: 0.05 * side * strains };
  }
  if (act === "cast") return { ...led(CASTS, t), r: flow([[0, 0.03 * side], [0.12, -0.08 * side], [0.34, 0]], t), w: flow([[0, 0.05 * side], [0.11, -0.09 * side], [0.34, 0]], t) };
  if (act === "rest") return { ...led(RESTS, t), y: flow(RESTS.y, t) + 0.006 * breath };
  if (act === "stagger") return { ...led(REELS, t), r: 0.17 * side * Math.exp(-4.5 * t) * Math.sin(t * 15), w: 0.12 * side * flow([[0, 0], [0.12, 1], [0.4, -0.3], [0.7, 0]], t) };
  if (act === "flinch") {
    const k = flow([[0, 0], [0.07, 1], [tune.flinch, 0]], t);
    return { x: 0, y: -0.035 * k, z: -0.04 * k, p: -0.1 * k, w: 0.05 * side * k, r: 0.05 * side * k, hood: 0.1 - 0.1 * k };
  }
  if (act === "broken") {
    // Its needles give way; it drops on its rockers, and they go on rocking it, less and less, until it has its feet again.
    const lies = flow([[0, 0], [0.18, 1], [LIES - 0.4, 1], [LIES, 0]], t);
    const wide = flow([[0.1, 0], [0.42, 0.4], [1.1, 0.33], [LIES - 0.5, 0.2], [LIES - 0.12, 0]], t);
    const r = side * wide * Math.sin((t - 0.14) * 5.1);
    const hop = 0.03 * flow([[0.18, 0], [0.24, 1], [0.31, 0]], t);
    return { x: -ROLLS * r * lies, y: -SITS * lies + hop + rolled(r) * lies, z: 0, p: -Math.atan(LIFTED / 0.4) * lies + 0.03 * Math.sin(t * 5.1 * 2), w: 0.1 * r, r, hood: 0.1 - 0.42 * lies + 0.3 * r * side };
  }
  if (act === "death") {
    // It starts up once more, sits down hard, tips on its side, and the hood falls shut.
    const lies = flow([[0.08, 0], [0.34, 1]], t);
    const r = side * flow([[0.26, 0], [0.62, 0.42], [0.76, 0.34], [0.92, 0.37]], t);
    const start = flow([[0, 0], [0.09, 1], [0.26, 0]], t);
    return { x: -ROLLS * r, y: 0.06 * start - SITS * lies + 0.03 * flow([[0.34, 0], [0.4, 1], [0.47, 0]], t) + rolled(r) * lies, z: -0.06 * lies, p: -0.2 * start - 0.13 * lies, w: 0.2 * r, r, hood: flow([[0, 0.1], [0.12, -0.42], [0.34, 0.1], [0.55, 1.3], [0.63, 1.17], [0.73, 1.27]], t) };
  }
  if (act === "rise") {
    const y = flow([[0, -1.62], [0.12, -1.3], [0.58, 0.09], [0.73, -0.06], [tune.rise, 0]], t);
    return { x: 0, y, z: 0, p: flow([[0.3, -0.25], [0.62, 0.08], [0.78, -0.03], [tune.rise, 0]], t), w: 0.5 * side * (1 - ease(0, 0.7, t)), r: 0.05 * side * Math.sin(t * 9) * (1 - ease(0.4, 0.9, t)), hood: flow([[0.2, 0.9], [0.62, -0.25], [0.78, 0.2], [tune.rise, 0.1]], t) };
  }
  if (act === timing.gait) {
    const fast = Math.min(1, Math.hypot(speed.ahead, speed.left) / 2);
    const round = ((trod - Math.hypot(speed.ahead, speed.left) * back) / STRIDE) * TURN;
    // It leans the way it goes, more while it gains speed, and into its turns.
    const [ahead, left] = [speed.ahead / tune.speed, speed.left / tune.speed];
    const surge = moment.surge ?? { ahead: 22 * ahead * Math.exp(-8 * t), left: 22 * left * Math.exp(-8 * t) };
    const push = (v: number): number => 0.13 * Math.tanh(v / 24);
    return {
      x: 0.013 * fast * Math.sin(round), y: -0.035 * fast + 0.009 * fast * Math.sin(round * 2 + 0.6), z: 0,
      p: 0.085 * ahead + push(surge.ahead) + 0.016 * fast * Math.sin(round * 2 + 1.7), w: 0.04 * fast * Math.sin(round + 0.5),
      r: -0.12 * left - push(surge.left) - 0.1 * Math.tanh((moment.turning ?? 0) / 4) + 0.028 * fast * Math.sin(round + 0.9), hood: 0.1 - 0.1 * ahead + 0.02 * fast * Math.sin(round * 2 - 0.6),
    };
  }
  // Nobody is there, and it rocks: a little, more, and lets go of a sudden. Then something in it stirs, and the hood bends down to look.
  const spell = spellOf(time, seed);
  const rocks = ease(0, 0.16, spell) * (1 - ease(0.47, 0.57, spell)) * 0.12 * Math.sin(time * TURN * 0.8);
  const looks = ease(0.57, 0.64, spell) * (1 - ease(0.8, 0.9, spell));
  // Its weight runs on when it stops.
  const runsOn = moment.before?.act === timing.gait ? Math.exp(-4.2 * t) * Math.sin(t * 8.5) : 0;
  return {
    x: 0.07 * rocks + 0.01 * drift(time, seed, 0.17), y: 0.006 * breath - 0.03 * looks - 0.02 * runsOn, z: 0.045 * runsOn + 0.008 * drift(time, seed + 2, 0.21),
    p: 0.012 * drift(time, seed + 1, 0.23) + 0.05 * looks + 0.11 * runsOn, w: 0.035 * drift(time, seed + 3, 0.12), r: rocks + 0.012 * drift(time, seed + 4, 0.19), hood: 0.1 + 0.022 * breath + 0.16 * looks + 0.03 * drift(time, seed + 5, 0.3) + 0.2 * runsOn,
  };
}

export interface Spring { of(hold: Hold): number; hz: number; damp: number }
/**
 * What springs that hang on the basket are behind it by, each after its own `of`: below 0 as it runs away from them, and to and fro as it stops.
 * They are all worked out in one go from the last second, so that six pieces of cloth cost no more than one.
 */
export function lags(springs: readonly Spring[], lead: (back: number) => Hold): number[] {
  const [STEPS, dt] = [44, 1 / 45];
  const first = lead(STEPS * dt);
  const state = springs.map(({ of }) => [of(first), 0] as [number, number]);
  let now = first;
  for (let i = STEPS - 1; i >= 0; i--) {
    const next = lead(i * dt);
    springs.forEach(({ of, hz, damp }, n) => {
      const one = state[n]!;
      const w = hz * TURN;
      for (const k of [0.5, 1]) {
        one[1] += (w * w * (lerp(of(now), of(next), k) - one[0]) - 2 * damp * w * one[1]) * (dt / 2);
        one[0] += one[1] * (dt / 2);
      }
    });
    now = next;
  }
  return state.map(([x], n) => x - springs[n]!.of(now));
}
/** Between two seconds of its idle round, there and back. */
export const within = (spell: number, from: number, to: number): number => smooth(from, from + 0.02, spell) * (1 - smooth(to - 0.02, to, spell));
