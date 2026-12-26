import { WELL, wellwalker } from "../../../src/levels/foes/wellwalker";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Moment, smooth } from "../../arena/creatures/rig";
import { drift, ease, flow, swing } from "./motion";
import { TURN } from "./terror-kit";
import { HIGH, STONES } from "./wellwalker-rig";
import { between, coil, type Lash } from "./wellwalker-ropes";
import { dice } from "./wellwalker-stone";

/** What the Well-Crawler does in each act, as what is added to how it stands: worked out from the second alone. */

type Keys = readonly (readonly [number, number])[];
export interface Stance {
  /** The collar: forward, up, nose down, left side up, and how far its loose course is wrung against the others. */
  z: number; up: number; nose: number; side: number; twist: number;
  /** The hand that holds the lantern, away from where it hangs; how far the wrist bends; how far the lantern is out of plumb, forward and aside. */
  hook: Vec3; wrist: number; hang: readonly [number, number];
  /** How far what is left of the mortar under the loose course has crumbled away. */
  crumbles: number;
  /** A stone of the loose course: outwards, up, and how far it tips over inwards. */
  stone(i: number): readonly [out: number, up: number, tips: number];
  /** The end of a dragging rope: outwards, up, how far the rope is bunched, and how deep it still is below the floor. */
  end(i: number): readonly [out: number, up: number, bunch: number, under?: number];
  lash(s: number): Lash;
}
const { windup: WARNS, lunge: STRIKES, stagger: REELS } = wellwalker.tune;
const none = [0, 0, 0] as const;
const still: Stance = { z: 0, up: 0, nose: 0, side: 0, twist: 0, hook: none, wrist: 0, hang: [0, 0], crumbles: 0, stone: () => none, end: () => none, lash: coil };
/** Up and down again between two seconds, soft at both ends. */
const hop = (from: number, to: number, t: number): number => (t <= from || t >= to ? 0 : Math.sin((Math.PI * (t - from)) / (to - from)) ** 2);

// ---------- The two ropes ----------

/** Reared up on both sides of the lantern, their ends bent down at him like scorpions' tails. */
const REARED: Lash = { root: [0.42, 0.45, 0.02], heading: [1.35, 1.25, 1.1, 0.8, 0.5, 0.25, 0.1], up: [1.3, 1.12, 1.32, 1.5, 0.95, -0.05, -0.85], long: [0.5, 0.5, 0.46, 0.44, 0.42, 0.42, 0.46] };
/** Struck out flat over the rim, as far as the blow reaches. */
const STRUCK: Lash = { root: [0.3, 0.52, 0.34], heading: [0, 0, 0, 0, 0, 0, 0], up: [1.05, 0.42, 0.05, -0.1, -0.16, -0.18, -0.12], long: [0.48, 0.55, 0.56, 0.55, 0.53, 0.52, 0.56] };
/** Fallen on the floor in loose bends, its strength gone. */
const LIMP: Lash = { root: [0.3, 0.5, 0.2], heading: [0, 0, 0.05, 0.5, -0.75, 0.7, -0.5], up: [1.05, 0.5, 0, -0.75, -0.75, -0.15, -0.02], long: [0.46, 0.52, 0.5, 0.48, 0.48, 0.5, 0.54] };
/** Pulled down into the shaft by what lives there. */
const DROWNED: Lash = { root: [0.12, -2.6, -0.1], heading: [0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6], up: [1.5, 1.45, 1.5, 1.4, 1.5, 1.4, 1.5], long: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5] };

const HIT = WARNS + WELL.lashes;
/** One sweep from the second its warning began, through blow and rest: the coil lets go of the rim, rears, whips across in front of it, falls and is hauled in. */
function sweep(s: number, t: number, time: number): Lash {
  const rears = between(coil(s), REARED, (i) => ease(0.02 + 0.03 * i, 0.5 + 0.022 * i, t));
  // The held picture quivers, more towards the ends.
  const held = ease(0.4, 0.62, t);
  const reared: Lash = { ...rears, up: rears.up.map((u, i) => u + held * 0.012 * i * (Math.sin(t * 43 + i + s) + drift(time, i * 0.4 + s, 1.1)) + held * 0.07 * (t - 0.6) * i) };
  if (t < 0.7) return reared;
  // The root goes first and the end last, as a whip does; all of it is stretched out as it hurts.
  const turn = (i: number): number => {
    const begins = 0.74 + 0.012 * i;
    const wide = 0.72 - 0.05 * i;
    if (t < begins) return wide;
    const long = HIT - begins;
    const fast = (2 * wide) / long;
    // Quicker and quicker up to him, through the middle, and slower and slower beyond.
    return t < HIT ? wide * (1 - ((t - begins) / long) ** 2) : -0.82 * (1 - Math.exp((-fast * (t - HIT)) / 0.82));
  };
  const out: Lash = { ...STRUCK, heading: STRUCK.heading.map((_, i) => turn(i)), up: STRUCK.up.map((u, i) => u + 0.035 * s * (i > 1 ? 1 : 0)) };
  const blow = between(reared, out, (i) => ease(0.74 + 0.012 * i, 0.99 + 0.007 * i, t));
  if (t < HIT + 0.1) return blow;
  const drops = between(blow, { ...LIMP, heading: LIMP.heading.map((h) => -0.82 + h * s * 0.8) }, (i) => ease(HIT + 0.1 + 0.02 * i, HIT + 0.62 + 0.03 * i, t));
  const reeled = between(drops, coil(s), (i) => ease(1.6 + 0.05 * i, 2.3 + 0.055 * i, t));
  // Hauled in it goes up and over the rim in an arch, not through the stones.
  const arch = hop(1.5, 2.55, t);
  return { ...reeled, root: [reeled.root[0], reeled.root[1] + 0.22 * arch, reeled.root[2]], up: reeled.up.map((u, i) => u + arch * [0.25, 0.4, 0.35, 0.1, -0.1, -0.1, 0][i]!) };
}

// ---------- Warning, blow and rest: one movement ----------

const Z: Keys = [[0, 0], [0.3, -0.07], [0.6, -0.17], [0.84, -0.21], [HIT, 0.15], [HIT + 0.1, 0.2], [1.5, 0.13], [2, 0.01], [2.4, -0.02], [2.85, 0]];
const NOSE: Keys = [[0, 0], [0.24, 0.045], [0.6, -0.1], [0.84, -0.125], [HIT, 0.07], [HIT + 0.12, 0.095], [1.45, 0.03], [1.85, -0.025], [2.3, 0.01], [2.85, 0]];
const LIFT: Keys = [[0, 0], [0.24, 0], [0.62, 0.11], [0.84, 0.13], [HIT + 0.04, 0], [1.5, 0], [1.9, 0.035], [2.25, 0], [2.85, 0]];
const TWIST: Keys = [[0, 0], [0.45, 0.2], [0.84, 0.27], [HIT + 0.04, -0.17], [1.4, -0.09], [1.95, 0.03], [2.5, 0]];
const HOOK_UP: Keys = [[0, 0], [0.28, -0.25], [0.62, 0.17], [0.84, 0.24], [HIT, -0.02], [HIT + 0.17, -0.16], [1.6, -0.1], [2.1, 0.03], [2.6, 0]];
const HOOK_ON: Keys = [[0, 0], [0.28, -0.1], [0.62, -0.06], [0.84, -0.09], [HIT, 0.08], [HIT + 0.17, 0.16], [1.6, 0.05], [2.2, 0]];
const OUT: Keys = [[0, 0], [0.34, -0.2], [0.62, 0.1], [0.84, 0.13], [HIT, 0.06], [1.6, 0], [2.85, 0]];
/** How far something that hangs `on` a moving hand is out of plumb. */
const plumb = (on: (t: number) => number, t: number, much: number): number => much * (swing((k) => on(Math.max(0, k)), t, { hz: 0.95, damp: 0.24 }) - on(t));

function strikes(t: number, { time }: Moment): Stance {
  const on = (k: number): number => flow(Z, k) + flow(HOOK_ON, k);
  const steady = ease(0.45, 0.65, t) * (1 - ease(0.8, 0.95, t));
  const clench = ease(0.05, 0.5, t) * (1 - ease(0.86, HIT, t));
  return {
    z: flow(Z, t), up: flow(LIFT, t), nose: flow(NOSE, t) + 0.003 * steady * Math.sin(t * 51), side: 0.012 * Math.sin(t * 5) * hop(0, 2.6, t), twist: flow(TWIST, t),
    hook: [0, flow(HOOK_UP, t), flow(HOOK_ON, t)], wrist: 0.9 * flow(HOOK_ON, t), hang: [plumb(on, t, 1.7) * (1 - 0.75 * steady), 0.05 * Math.sin(t * 3.7) * ease(HIT, HIT + 0.4, t) * (1 - ease(2, 2.8, t))],
    crumbles: 0,
    // Drawn together as it gathers; the blow shakes them loose, those in front first.
    stone(i) {
      const later = 0.05 * (1 - Math.cos(((i + 0.5) / STONES) * TURN)) + 0.05 * dice(i, 81);
      return [-0.022 * clench + 0.03 * hop(HIT - 0.05, HIT + 0.5, t), (0.04 + 0.05 * dice(i, 82)) * hop(HIT - 0.04 + later, HIT + 0.24 + later, t) + 0.02 * hop(HIT + 0.24 + later, HIT + 0.4 + later, t) + 0.018 * hop(0.12 + later * 3, 0.5 + later * 3, t), 0.16 * clench * dice(i, 83) * 0.5];
    },
    end: (i) => [flow(OUT, t - 0.02 * i), 0.1 * hop(0.08 + 0.03 * i, 0.36 + 0.03 * i, t) + 0.05 * hop(0.4 + 0.02 * i, 0.62 + 0.02 * i, t) + 0.035 * hop(1.5 + 0.06 * i, 1.8 + 0.06 * i, t), 0.7 * hop(0.05, 0.66, t)],
    lash: (s) => sweep(s, t, time),
  };
}

// ---------- What is done to it ----------

/** How its two ropes stood when it was hit. */
const stood = (s: number, { before, time }: Moment): Lash => (before ? sweepIn(s, before.act, before.t, time) : coil(s));
const sweepIn = (s: number, act: string, t: number, time: number): Lash => (act === "windup" ? sweep(s, t, time) : act === "lash" ? sweep(s, WARNS + t, time) : act === "rest" ? sweep(s, WARNS + STRIKES + t, time) : coil(s));

const flinches = (t: number, moment: Moment): Stance => {
  const h = flow([[0, 0], [0.055, 1], [0.18, 0.2]], t);
  return { ...still, z: -0.055 * h, nose: -0.035 * h, side: 0.02 * h, twist: 0.05 * h, hook: [0.03 * h, -0.05 * h, -0.05 * h], wrist: 0.2 * h, hang: [-0.24 * h, 0.12 * h], stone: (i) => [0.012 * h, 0.035 * h * dice(i, 84), 0], lash: (s) => stood(s, moment) };
};
/** Knocked off its bed it rolls round on its lower edge like a plate, quicker as it settles. */
const reels = (t: number, moment: Moment): Stance => {
  const much = smooth(0, 0.14, t) * Math.exp(-1.9 * t) * (1 - ease(0.55, REELS, t));
  const round = TURN * (1.5 * t + 0.9 * t * t);
  const on = (k: number): number => flow([[0, 0], [0.12, -0.16], [0.5, -0.05], [REELS, 0]], k);
  return {
    ...still, z: on(t) * 0.8, nose: -0.15 * much * Math.cos(round), side: 0.15 * much * Math.sin(round), twist: 0.2 * much * Math.sin(round + 1), up: 0.02 * much,
    hook: [0.12 * much * Math.sin(round - 0.7), -0.13 * much, on(t) * 0.5], wrist: -0.3 * much, hang: [plumb(on, t, 2.2) - 0.25 * much * Math.cos(round - 0.9), 0.3 * much * Math.sin(round - 0.9)],
    stone: (i) => [0, 0.07 * much * Math.max(0, Math.sin(round - ((i + 0.5) / STONES) * TURN)) ** 2, 0],
    end: (i) => [0.12 * hop(0.02 + 0.04 * i, 0.7, t), 0.14 * hop(0.02 + 0.04 * i, 0.3 + 0.04 * i, t), 0.3 * much], lash: (s) => between(stood(s, moment), coil(s), (i) => ease(0.03 + 0.03 * i, 0.6 + 0.04 * i, t)),
  };
};

const FALLS: Keys = [[0, 0], [0.05, 0.05], [0.34, -0.38], [0.42, -0.33], [0.5, -0.36]];
/** Its lantern has slipped into its own throat and burns there, caught in the mouth of it; three times the hand hauls, and then has it again. */
function breaks(t: number, moment: Moment): Stance {
  const { broken } = WELL;
  const { time } = moment;
  const down = ease(0, 0.3, t) * (1 - ease(broken - 0.5, broken - 0.06, t));
  const tugs = hop(0.6, 0.95, t) + 1.15 * hop(1, 1.35, t) + 1.35 * hop(1.4, 1.78, t);
  const boils = down * (0.7 + 0.3 * Math.sin(t * 5));
  const back = ease(broken - 0.52, broken - 0.1, t);
  return {
    ...still, z: -0.1 * hop(0, 0.6, t), up: 0.03 * boils, nose: down * (0.02 * Math.sin(t * 19) + 0.03 * drift(time, 1, 1.3)) - 0.035 * tugs, side: down * (0.018 * Math.sin(t * 23 + 1) + 0.045 * drift(time, 2, 1)), twist: down * 0.1 * Math.sin(t * 4.3) - 0.07 * tugs,
    hook: [0.1 * down * drift(time, 5, 1.1), flow(FALLS, t) * (1 - back) + 0.09 * tugs + 0.1 * hop(broken - 0.4, broken, t), 0.22 * down - 0.08 * tugs], wrist: 0.35 * down, hang: [down * (-0.55 + 0.12 * Math.sin(t * 8)) + 0.25 * tugs, down * (0.3 + 0.12 * Math.sin(t * 6.1))],
    // What boils up from below throws every stone by itself.
    stone: (i) => {
      const [fast, late] = [5.5 + 3 * dice(i, 85), dice(i, 86) * TURN];
      return [0.03 * down, (0.05 + 0.11 * dice(i, 90)) * hop(0.02 + 0.3 * dice(i, 87), 0.34 + 0.42 * dice(i, 87), t) + (0.03 + 0.05 * dice(i, 88)) * down * Math.sin(t * fast + late) ** 2, 0.14 * down * Math.sin(t * fast + late + 0.6) * dice(i, 89)];
    },
    end: (i) => [down * 0.1 * Math.sin(t * 6 + i * 2), down * 0.26 * Math.sin(t * 5.2 + i * 1.9) ** 2, 0.35 * down],
    lash(s) {
      const wild: Lash = {
        root: [0.4, 0.4, 0.05], long: REARED.long, heading: REARED.heading.map((_, i) => 1.25 - 0.1 * i + (0.25 + 0.06 * i) * Math.sin(t * 6.3 - i * 0.85 + s)),
        up: [1.3, 1.1, 0.95, 0.75, 0.5, 0.2, -0.1].map((u, i) => u + (0.12 + 0.07 * i) * Math.sin(t * 7.6 - i * 0.95 + s * 1.7)),
      };
      return between(between(stood(s, moment), wild, (i) => ease(0.02 * i, 0.55 + 0.02 * i, t)), coil(s), (i) => ease(1.5 + 0.03 * i, 2.08 + 0.03 * i, t));
    },
  };
}

/** Its ropes come up first and take hold; then it hauls itself out in two heaves, lantern foremost. */
const RISE: Keys = [[0, -HIGH - 0.25], [0.2, -HIGH - 0.2], [0.6, -1.05], [0.76, -0.95], [1.1, 0.1], [1.2, 0.09], [1.36, 0], [1.4, 0]];
const rises = (t: number): Stance => ({
  ...still, up: flow(RISE, t), nose: 0.12 * hop(0.3, 0.86, t) - 0.1 * hop(0.72, 1.3, t), side: 0.09 * hop(0.2, 0.75, t) - 0.07 * hop(0.68, 1.2, t), twist: 0.25 * hop(0.3, 1.3, t), hang: [0.16 * Math.sin(t * 6) * hop(0.3, 1.5, t), 0.1 * Math.sin(t * 5) * hop(0.3, 1.5, t)],
  stone: (i) => [0, 0.09 * dice(i, 90) * hop(1.12 + 0.1 * dice(i, 91), 1.38, t), 0],
  end(i) {
    const k = ease(0.03 * i, 0.46 + 0.03 * i, t);
    return [-0.5 * (1 - k), -0.45 * (1 - k) + 0.5 * Math.sin(Math.PI * k) ** 2, 0.4 * Math.sin(Math.PI * k) ** 2, 0.4 * (1 - ease(0.03 * i, 0.3 + 0.03 * i, t))];
  },
});

/** It is swallowed by itself: the rim falls in stone by stone, the lantern after it, and the ropes are drawn down last. */
function dies(t: number, moment: Moment): Stance {
  const falls = ease(0.18, 0.62, t);
  return {
    ...still, z: -0.08 * hop(0, 0.5, t), up: flow([[0, 0], [0.13, 0.06], [0.4, 0], [1.25, -0.85]], t), nose: flow([[0, 0], [0.13, -0.09], [0.5, 0.05], [1.2, 0.16]], t), side: flow([[0, 0], [0.16, 0.05], [0.6, -0.07], [1.2, -0.15]], t), twist: 0.5 * ease(0.1, 1.2, t),
    hook: [0, 0.16 * hop(0, 0.4, t) - 1.5 * falls, -0.05 * falls], wrist: 0.8 * falls, crumbles: 0.3 * ease(0.15, 0.6, t), hang: [-0.4 * hop(0, 0.5, t) + 0.25 * Math.sin(t * 9) * falls, 0.3 * Math.sin(t * 7) * falls],
    stone(i) {
      const begins = 0.1 + 0.34 * (((i * 7) % STONES) / STONES);
      const k = Math.max(0, t - begins);
      const gone = ease(begins, begins + 0.5, t);
      return [-0.62 * gone, 0.09 * hop(begins - 0.08, begins + 0.22, t) - 2.6 * k * k, 1.9 * gone + 1.2 * dice(i, 92) * gone];
    },
    end: (i) => [-0.62 * ease(0.15 + 0.05 * i, 0.95 + 0.03 * i, t), 0.22 * hop(0.03 * i, 0.4 + 0.03 * i, t) + 0.08 * hop(0.45, 0.9, t), 0.9 * hop(0.1, 1.3, t)],
    lash: (s) => between(stood(s, moment), DROWNED, (i) => ease(0.06 + 0.02 * (6 - i), 0.85 + 0.03 * (6 - i), t)),
  };
}

export const stanceOf = (act: string, t: number, moment: Moment): Stance =>
  act === "windup" ? strikes(t, moment) : act === "lash" ? strikes(WARNS + t, moment) : act === "rest" ? strikes(WARNS + STRIKES + t, moment)
    : act === "flinch" ? flinches(t, moment) : act === "stagger" ? reels(t, moment) : act === "broken" ? breaks(t, moment) : act === "rise" ? rises(t) : act === "death" ? dies(t, moment) : still;
