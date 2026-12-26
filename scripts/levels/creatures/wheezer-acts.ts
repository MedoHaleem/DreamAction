import { WHEEZER, wheezer } from "../../../src/levels/foes/wheezer";
import { lerp, type Moment } from "../../arena/creatures/rig";
import { drift, ease, flow } from "./motion";
import { type Timing, TURN } from "./terror-kit";

/** How the Mouth-Bellows holds himself in every act: what his trunk and his head want at a second. `wheezer-moves.ts` lets the parts follow one after another. */

export const timing: Timing = { tune: wheezer.tune, gait: "walk", strike: "cough", gather: WHEEZER.inhales, hits: WHEEZER.coughs, broken: WHEEZER.broken, round: 0.62 };
export const STRIDE = 1.36;
const { windup: WARNS, lunge: BLOWS } = wheezer.tune;

export interface Body {
  /** Hips: aside, up and ahead in metres; then nodding, turning and tipping. */
  x: number; y: number; z: number; tilt: number; twist: number; roll: number;
  /** Chest, against the hips. */
  bow: number; wring: number; lean: number;
  /** How far the bellows are drawn out, and how high the shoulders stand; `load` is how much more the left one bears. */
  wide: number; shrug: number; load: number;
  /** Neck: out of its hole, and up or down. Skull: nod, look, cock. Jaw: above 0 wider than modelled. */
  out: number; crane: number; nod: number; look: number; cock: number; jaw: number;
}
const STILL: Body = { x: 0, y: 0, z: 0, tilt: 0, twist: 0, roll: 0, bow: 0, wring: 0, lean: 0, wide: 0, shrug: 0, load: 0, out: 0, crane: 0, nod: 0, look: 0, cock: 0, jaw: 0 };

/** A cough: sharp, and slowly out of it. */
const pulse = (t: number): number => flow([[0, 0], [0.1, 1], [0.2, 0.62], [0.42, 0]], t);

// ---------- Alone ----------

export const BREATH = 2.6;
/** His breath leaks out, stays away too long, and comes back with a gasp. 0 empty, 1 full; one round of it joins the next. */
const air = (u: number): number => flow([[-1.32, 1], [-1.05, 0.95], [0, 0.5], [0.5, 0.26], [0.9, 0.16], [1.28, 1], [1.55, 0.95], [2.6, 0.5], [3.1, 0.26]], u);
function idle(t: number, time: number, seed: number): Body {
  const a = air(((t % BREATH) + BREATH) % BREATH) - 0.5;
  const deep = 1 + 0.35 * drift(time, seed, 0.09);
  // He never finds a side to stand on.
  const side = drift(time, seed + 2, 0.13), slow = drift(time, seed + 5, 0.21);
  return {
    ...STILL, x: 0.075 * side, y: 0.046 * a * deep - 0.014 * side * side, z: 0.018 * slow - 0.02 * a, tilt: -0.03 * a, twist: 0.05 * slow, roll: -0.07 * side,
    bow: 0.05 - 0.19 * a * deep + 0.03 * slow, wring: 0.07 * drift(time, seed + 1, 0.1), lean: 0.045 * side,
    wide: 0.15 * a * deep, shrug: 0.06 * a, load: 0.055 * side,
    out: 0.02 * a, crane: -0.05 * a + 0.05 * slow, nod: 0.06 - 0.2 * a * deep, look: 0.34 * drift(time, seed + 3, 0.12), cock: 0.16 * drift(time, seed + 4, 0.16), jaw: -0.16 + 0.32 * a,
  };
}

// ---------- On his way ----------

/**
 * Both crutches go down ahead, his weight hangs on them, and his body swings through between. `p` is how many strides he has gone; the
 * crutches come down at every whole one, the boots half a stride later.
 */
const walk = (p: number, time: number, seed: number): Body => {
  const wave = (at: number, times = 1): number => Math.cos(TURN * times * (p - at));
  const bears = 0.5 + 0.5 * wave(0.24);
  return {
    ...STILL, x: 0.02 * wave(0.7) + 0.014 * wave(0.1, 0.5), y: -0.035 + 0.032 * wave(0.27) + 0.014 * wave(0.3, 2), z: -0.055 * wave(0.02), tilt: 0.08 * wave(0.02) - 0.02, twist: 0.05 * wave(0.6), roll: 0.035 * wave(0.72),
    bow: 0.09 + 0.085 * wave(0.0), wring: -0.05 * wave(0.62), lean: -0.03 * wave(0.7),
    // He is pressed empty as he hangs, and fills up as his feet carry him.
    wide: -0.075 * wave(0.22), shrug: 0.075 * bears - 0.01, load: 0.02 * wave(0.8),
    out: 0.018 * wave(0.05), crane: -0.05 - 0.035 * wave(0.0), nod: -0.1 - 0.1 * wave(0.02), look: 0.1 * drift(time, seed, 0.2) + 0.03 * wave(0.5), cock: 0.05 * wave(0.7) + 0.06 * drift(time, seed + 1, 0.15), jaw: -0.12 - 0.1 * wave(0.2),
  };
};

// ---------- The breath, the cough, and what is left of him afterwards: one second hand for all three ----------

const HIT = WARNS + WHEEZER.coughs;
export const ENDS = WARNS + BLOWS + wheezer.tune.rest;
/** How far his crutches are set apart: one after the other, before he lets go; and drawn in again when it is over. */
export const spread = (s: number, T: number): { k: number; up: number } => {
  const [a, b] = s < 0 ? [0.16, 2.42] : [0.26, 2.72];
  const [go, come] = [ease(a, a + 0.26, T), ease(b, b + 0.3, T)];
  return { k: go - come, up: 0.075 * (Math.sin(Math.PI * go) ** 2 + Math.sin(Math.PI * come) ** 2) };
};
function attack(T: number, time: number, seed: number): Body {
  const cave = flow([[0, 0], [0.22, 1], [0.34, 0.86], [0.64, 0]], T);
  const swell = flow([[0.18, 0], [0.5, 0.74], [0.76, 1], [1, 1.05], [1.13, 0.3], [1.22, 0]], T) + 0.014 * ease(0.7, 0.8, T) * (1 - ease(1, 1.06, T)) * Math.sin(T * 47);
  const draws = flow([[0, 0], [0.16, 1], [0.58, 1], [0.76, 0]], T);
  const blow = flow([[0.99, 0], [HIT, 0.82], [HIT + 0.09, 1.1], [HIT + 0.26, 0.95], [1.9, 0.84], [2.45, 0.42], [2.95, 0.03], [ENDS, 0]], T);
  const mouth = flow([[1.0, 0], [HIT, 1], [HIT + 0.2, 0.94], [1.75, 0.1], [2.2, 0]], T);
  // Three small coughs after the great one, each weaker; between them he fetches air.
  const after = pulse(T - 1.6) + 0.72 * pulse(T - 1.98) + 0.45 * pulse(T - 2.36);
  const gasp = ease(1.5, 1.7, T) * (1 - ease(2.5, 3, T)) * Math.cos((T - 1.7) * (TURN / 0.38));
  const calm = idle(T, time, seed), k = ease(2.5, ENDS, T);
  return {
    ...STILL, x: -0.03 * blow, y: -0.11 * cave + 0.085 * swell - 0.09 * blow - 0.025 * after + 0.012 * gasp, z: -0.05 * cave - 0.12 * swell + 0.1 * blow, tilt: 0.05 * cave - 0.07 * swell - 0.3 * blow, twist: 0.08 * swell - 0.06 * blow, roll: 0.03 * swell - 0.04 * blow,
    bow: 0.05 + 0.3 * cave - 0.42 * swell + 0.56 * blow + 0.07 * after - 0.05 * gasp, wring: -0.1 * swell + 0.1 * blow, lean: 0.05 * blow,
    wide: -0.2 * cave + 0.26 * swell - 0.2 * blow - 0.07 * after + 0.07 * gasp, shrug: -0.03 * cave + 0.085 * swell + 0.09 * blow + 0.02 * gasp, load: 0.04 * blow,
    out: 0.05 * cave - 0.05 * swell + 0.2 * blow + 0.03 * after, crane: -0.06 * cave - 0.3 * swell + 0.1 * blow, nod: 0.06 + 0.14 * cave - 0.2 * swell - 0.26 * blow + 0.14 * after - 0.05 * gasp,
    look: 0.2 * swell * Math.sin(T * 2) + calm.look * k, cock: -0.1 * swell + 0.12 * blow + calm.cock * k, jaw: -0.16 + 0.4 * draws - 0.3 * swell * (1 - draws) + 0.52 * mouth + 0.2 * after + 0.1 * gasp,
  };
}

// ---------- Hit, broken, up out of the floor, gone ----------

function flinch(t: number): Body {
  const h = flow([[0, 0], [0.07, 1], [0.12, 0.85], [0.3, 0]], t);
  return { ...STILL, y: -0.03 * h, z: -0.05 * h, tilt: -0.05 * h, roll: 0.03 * h, bow: 0.05 - 0.17 * h, wring: 0.2 * h, lean: 0.05 * h, wide: -0.08 * h, shrug: 0.05 * h, crane: -0.05 * h, nod: 0.06 - 0.24 * h, look: 0.2 * h, cock: 0.12 * h, jaw: -0.16 + 0.3 * h };
}
function stagger(t: number): Body {
  const r = flow([[0, 0], [0.13, 1], [0.24, 0.94], [0.55, 0.3], [0.9, 0]], t);
  // His head is thrown back later than he is, and falls forward when he has caught himself.
  const falls = flow([[0.22, 0], [0.46, 1], [0.9, 0]], t);
  return {
    ...STILL, x: -0.05 * r, y: -0.08 * r - 0.05 * falls, z: -0.17 * r, tilt: -0.1 * r + 0.06 * falls, twist: 0.14 * r, roll: 0.07 * r, bow: 0.05 - 0.4 * r + 0.24 * falls, wring: 0.2 * r - 0.06 * falls, lean: 0.12 * r,
    wide: -0.12 * r + 0.08 * falls, shrug: 0.08 * r + 0.03 * falls, load: 0.05 * r, out: 0.05 * falls, crane: -0.12 * r + 0.1 * falls, nod: 0.06 - 0.36 * r + 0.26 * falls, look: 0.3 * r, cock: 0.2 * r - 0.1 * falls, jaw: -0.16 + 0.42 * r - 0.1 * falls,
  };
}

/** Three times the furnace goes off in him: when, how far it throws him back, and to which side it turns him. */
export const BANGS = [[0, 0.17, 1], [0.5, 0.13, -1], [0.95, 0.1, 0.8]] as const;
/** How far he has been thrown by now, until he drags himself up to where he stood. */
export const thrown = (t: number): number => BANGS.reduce((sum, [at, far]) => sum + far * ease(at, at + 0.24, t), 0) * (1 - ease(1.42, 1.94, t));
/** He breaks out of his deepest breath, so the first one finds him bent back already. */
export const bang = (t: number): number => BANGS.reduce((sum, [at]) => sum + (at && t < at ? 0 : flow([[0, at ? 0 : 0.7], [0.14, 1], [0.21, 0.9], [0.46, 0]], t - at)), 0);
function broken(t: number): Body {
  const [turned, jolt] = [BANGS.reduce((sum, [at, , way]) => sum + way * flow([[0, 0], [0.13, 1], [0.48, 0]], t - at), 0), bang(t)];
  const spent = flow([[0.1, 0], [0.45, 0.35], [0.55, 0.2], [0.95, 0.5], [1.05, 0.3], [1.4, 1], [1.6, 0.9], [2, 0]], t);
  return {
    ...STILL, x: 0.06 * turned, y: 0.05 * jolt - 0.14 * spent, z: -thrown(t) - 0.04 * jolt, tilt: -0.13 * jolt - 0.06 * spent, twist: 0.16 * turned, roll: 0.07 * turned,
    bow: 0.05 - 0.55 * jolt + 0.36 * spent, wring: 0.2 * turned, lean: 0.1 * turned, wide: 0.16 * jolt - 0.16 * spent, shrug: 0.1 * jolt + 0.07 * spent, load: 0.05 * turned,
    out: 0.05 * spent, crane: -0.3 * jolt + 0.05 * spent, nod: 0.06 - 0.25 * jolt + 0.12 * spent, look: 0.25 * turned, cock: 0.22 * turned, jaw: -0.16 + 0.36 * jolt + 0.12 * spent,
  };
}

/** He comes up on his crutches: they first, then he hauls himself after them in two pulls. */
export const climbs = (t: number): number => flow([[0, -2.3], [0.3, -1.85], [0.52, -1.15], [0.64, -1], [0.98, 0.03], [1.12, 0.02], [1.3, 0]], t);
function rise(t: number): Body {
  const hauls = flow([[0.2, 0], [0.5, 1], [0.64, 0.8], [0.84, 1], [1.1, 0.16], [1.3, 0]], t);
  return { ...STILL, x: 0.05 * Math.sin(t * 7) * (1 - ease(0.9, 1.2, t)), y: climbs(t), z: -0.06 * hauls, tilt: 0.12 * hauls, roll: 0.06 * Math.sin(t * 7) * (1 - ease(0.8, 1.2, t)), bow: 0.05 + 0.3 * hauls, wring: 0.12 * Math.sin(t * 7) * (1 - ease(0.8, 1.2, t)), wide: 0.12 * ease(0.9, 1.1, t) * (1 - ease(1.1, 1.3, t)) - 0.08 * hauls, shrug: 0.12 * hauls, crane: -0.15 * ease(0.7, 1, t) * (1 - ease(1.05, 1.3, t)), nod: 0.06 + 0.4 * hauls - 0.2 * ease(0.75, 1, t) * (1 - ease(1.05, 1.3, t)), cock: 0.15 * hauls, jaw: -0.16 + 0.34 * ease(0.8, 1, t) * (1 - ease(1.05, 1.3, t)) };
}

/** The last breath goes in and does not come out: his crutches slide from under him, his knees go, and he folds up over them. */
export const slips = (s: number, t: number): number => ease(s < 0 ? 0.1 : 0.24, s < 0 ? 0.74 : 0.86, t);
function death(t: number): Body {
  const last = flow([[0, 0], [0.13, 1], [0.24, 0.8], [0.42, 0]], t);
  const down = flow([[0.12, 0], [0.42, 0.55], [0.66, 1], [0.74, 0.965], [0.84, 1]], t);
  const folds = flow([[0.2, 0], [0.5, 0.5], [0.76, 1], [0.86, 0.95], [1, 1]], t);
  return {
    ...STILL, x: -0.13 * down, y: 0.05 * last - 0.47 * down, z: -0.06 * last - 0.02 * down, tilt: -0.05 * last + 0.2 * folds, twist: 0.2 * down, roll: -0.14 * down, bow: 0.05 - 0.3 * last + 0.6 * folds, wring: -0.2 * folds, lean: -0.12 * folds,
    wide: 0.2 * last - 0.26 * folds, shrug: 0.08 * last + 0.1 * down * (1 - folds), out: 0.05 * folds, crane: -0.2 * last - 0.1 * folds, nod: 0.06 - 0.3 * last + 0.1 * folds, look: 0.3 * folds, cock: 0.1 * last - 0.4 * folds, jaw: -0.16 + 0.5 * last + 0.2 * folds,
  };
}

/** What he wanted `ago` seconds before now. */
export function wants(act: string, now: number, { time: clock, seed, way, trod = way, speed }: Moment, ago = 0): Body {
  const [t, time] = [now - ago, clock - ago];
  if (act === "windup" || act === "cough" || act === "rest") return attack(t + (act === "windup" ? 0 : act === "cough" ? WARNS : WARNS + BLOWS), time, seed);
  if (act === "walk") return walk((trod - Math.hypot(speed.ahead, speed.left) * ago) / STRIDE, time, seed);
  if (act === "flinch") return flinch(t);
  if (act === "stagger") return stagger(t);
  if (act === "broken") return broken(t);
  if (act === "rise") return rise(t);
  if (act === "death") return death(t);
  return idle(t, time, seed);
}
/** The second hand of breath, cough and rest. */
export const secondOf = (act: string, t: number): number => (act === "windup" ? t : act === "cough" ? WARNS + t : act === "rest" ? WARNS + BLOWS + t : -1);

/** Something that stands on the floor for `stands` of a round and is carried ahead in the rest: how far before him it is, in strides, and how high, 0 to 1. It leaves and lands at the speed of the floor. */
export function carried(p: number, stands: number): { along: number; up: number; k: number } {
  const k = p - Math.floor(p);
  if (k < stands) return { along: stands / 2 - k, up: 0, k };
  const a = (k - stands) / (1 - stands), m = -(1 - stands) / stands;
  return { along: stands * (lerp(0, 1, 3 * a * a - 2 * a ** 3) - 0.5 + m * (2 * a ** 3 - 3 * a * a + a)), up: Math.sin(Math.PI * a) ** 2 * (1.16 - 0.32 * a), k };
}
