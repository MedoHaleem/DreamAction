import type { Moment } from "../../arena/creatures/rig";
import { timing } from "./crone-effects";
import { leansInto, rocks, type Told } from "./crone-gait";
import { drift, ease, flow } from "./motion";

/** What the body of the Needle-Crone does in each act, as numbers that run through their keys. The warning, the thrust and the rest are one line of time, so that nothing starts anew where one leads over into the next. */

const { tune, broken } = timing;
type Keys = readonly (readonly [number, number])[];

/** How far she is in each picture, 0 to 1, and how her body stands. Turns in radians. */
export interface Beat {
  /** The chair, tipped forward; off the floor; and slid along it. */
  lean: number;
  up: number;
  along: number;
  /** How far the chair has turned aside as it lies on its back. */
  slews: number;
  /** Her chest forward, round to her left, and over to one side. */
  bow: number;
  twist: number;
  tips: number;
  neck: number;
  nod: number;
  /** Doors of a cupboard: 0 shut, 1 wide open about the heart. */
  open: number;
  jaw: number;
  /** Hands: drawn in, held up about the heart, thrust, thrown up by a hit, flailing, swung forward, limp, stuck up through the floor, propped on it. */
  gather: number;
  held: number;
  thrust: number;
  flung: number;
  wild: number;
  heave: number;
  limp: number;
  climb: number;
  prop: number;
  /** She comes undone and sinks into her own lap. */
  undone: number;
}
const NONE: Beat = { lean: 0, up: 0, along: 0, slews: 0, bow: 0.17, twist: 0, tips: 0, neck: 0, nod: 0, open: 0, jaw: 0, gather: 0, held: 0, thrust: 0, flung: 0, wild: 0, heave: 0, limp: 0, climb: 0, prop: 0, undone: 0 };

/** Seconds before and after the thrust begins by the rules. Her weight is let go a moment earlier: an arm this long needs it. */
const blowAt = (act: string, t: number): number => (act === "windup" ? t - tune.windup : act === "rest" ? t + tune.lunge : t);
const TIPS: Keys = [[-0.8, 0], [-0.64, 0.12], [-0.3, -0.45], [-0.09, -0.5], [0.13, 0.03], [0.3, 0.24], [0.44, 0.27], [0.6, 0.16], [0.95, -0.2], [1.36, 0.09], [1.74, 0]];
const BOWS: Keys = [[-0.8, 0.17], [-0.6, 0.34], [-0.3, -0.12], [-0.09, -0.16], [0.13, 0.3], [0.3, 0.5], [0.5, 0.5], [0.95, 0.24], [1.4, 0.13], [1.74, 0.17]];
const [GATHERS, HOLDS, THRUSTS]: Keys[] = [[[-0.8, 0], [-0.58, 1], [-0.4, 0.4], [-0.28, 0]], [[-0.64, 0], [-0.3, 1], [-0.09, 1.03], [0.1, 0]], [[-0.09, 0], [0.13, 0.95], [0.22, 1], [0.56, 1], [1.2, 0]]];
const OPENS: Keys = [[-0.6, 0], [-0.3, 0.92], [-0.09, 1], [0.13, 0.7], [0.6, 0.62], [1.5, 0]];
const JAWS: Keys = [[-0.8, 0], [-0.6, -0.16], [-0.28, 0.2], [-0.05, 0.22], [0.13, -0.3], [0.3, -0.24], [0.8, 0.08], [1.4, 0]];

function blows(tau: number, more: Beat): Beat {
  const air = Math.min(1, Math.max(0, (tau + 0.05) / 0.48));
  const held = flow(HOLDS, tau);
  return {
    ...more, lean: flow(TIPS, tau) + 0.006 * held * Math.sin(tau * 46), up: 0.16 * Math.sin(Math.PI * air) ** 2, bow: flow(BOWS, tau), open: flow(OPENS, tau), jaw: flow(JAWS, tau),
    // Her face stays on him while the rest of her tips.
    neck: flow([[-0.8, 0], [-0.3, 0.42], [-0.09, 0.46], [0.13, -0.12], [0.5, -0.2], [1.2, 0.05], [1.74, 0]], tau), nod: flow([[-0.8, 0], [-0.55, 0.12], [-0.25, 0.02], [0.15, -0.2], [0.4, 0.12], [0.7, -0.05], [1.3, 0]], tau),
    gather: flow(GATHERS, tau), held, thrust: flow(THRUSTS, tau), twist: 0.07 * flow(GATHERS, tau),
  };
}

export function beatOf(act: string, t: number, moment: Moment, told?: Told): Beat {
  const { time, seed } = moment;
  const idle = 0.075 * Math.sin(time * 1.9 + seed) + 0.03 * drift(time, seed + 0.3, 0.23);
  const quiet: Beat = { ...NONE, lean: idle, bow: NONE.bow + 0.022 * Math.sin(time * 1.9 + seed - 0.7), twist: 0.09 * drift(time, seed, 0.17), tips: 0.035 * drift(time, seed + 1.7, 0.2), jaw: 0.05 * Math.sin(time * 1.9 + seed - 1.6) };
  if (act === "windup" || act === "skewer" || act === "rest") return blows(blowAt(act, t), quiet);
  if (act === "rock" || (act === "idle" && told?.comes === true)) {
    const u = (told?.rocked ?? t) / timing.round, into = leansInto(moment);
    // Chest after the chair, neck after the chest: a tenth of a round each.
    const after = (by: number): number => Math.cos((u - by) * Math.PI * 2);
    const side = Math.cos((u - 0.62) * Math.PI);
    return { ...quiet, lean: rocks(u), bow: 0.17 + 0.14 * after(-0.06) + into.ahead, twist: quiet.twist - 0.14 * side, tips: 0.08 * side - into.side, neck: -0.26 - 0.5 * after(0.05), nod: -0.04 - 0.1 * after(0.12), jaw: 0.1 * after(0.3), open: 0.12 + 0.1 * after(0.4) };
  }
  if (act === "idle") return quiet;
  if (act === "flinch") {
    const hit = flow([[0, 0], [0.07, 1], [0.26, 0]], t);
    return { ...quiet, lean: -0.09 * hit, bow: quiet.bow - 0.2 * hit, twist: quiet.twist + 0.1 * hit, neck: 0.12 * hit, nod: -0.12 * hit, jaw: 0.12 * hit, flung: 0.16 * hit, open: 0.12 * hit };
  }
  if (act === "stagger") {
    const reel = flow([[0, 0], [0.18, 1], [0.34, 0.86], [0.8, 0]], t);
    return { ...quiet, lean: flow([[0, 0], [0.2, -0.44], [0.52, 0.2], [0.8, -0.04]], t), bow: quiet.bow - 0.34 * reel, twist: 0.3 * reel, tips: 0.16 * reel, neck: 0.3 * reel, nod: flow([[0, 0], [0.14, 0.16], [0.32, -0.22], [0.8, 0]], t), jaw: 0.2 * reel, flung: 0.85 * reel, open: 0.45 * reel };
  }
  if (act === "broken") {
    // Over backwards, a bounce, and she beats about her like a beetle; then she throws both arms forward and the chair comes up after them.
    const lies = flow([[0.04, 0], [0.44, 1], [broken - 0.78, 1], [broken - 0.2, 0]], t);
    const kicks = lies * (0.55 + 0.45 * Math.sin(t * 2.6 + 0.4) ** 2);
    return {
      ...quiet, lean: flow([[0, -0.44], [0.1, -0.56], [0.42, -1.56], [0.53, -1.44], [0.66, -1.55], [broken - 0.72, -1.55], [broken - 0.34, -0.46], [broken - 0.13, 0.13], [broken + 0.1, 0]], t) + 0.03 * kicks * Math.sin(t * 7.4),
      along: 0.75 * lies, slews: 1.4 * lies, bow: flow([[0, 0.02], [0.3, -0.2], [0.46, 0.22], [0.8, 0.16], [broken - 0.9, 0.1], [broken - 0.5, 0.72], [broken - 0.15, 0.3], [broken + 0.1, 0.17]], t), twist: 0.24 * kicks * Math.sin(t * 5.1), tips: 0.13 * kicks * Math.sin(t * 5.1 + 0.9),
      neck: 0.34 * lies, nod: 0.12 * kicks * Math.sin(t * 7.2), open: 0.75 * lies, jaw: 0.14 * lies + 0.1 * kicks * Math.sin(t * 15), wild: ease(0.05, 0.4, t) * (1 - ease(broken - 0.95, broken - 0.6, t)), heave: ease(broken - 0.95, broken - 0.56, t) * (1 - ease(broken - 0.42, broken + 0.05, t)),
    };
  }
  if (act === "death") {
    const undone = ease(0.24, 1, t);
    return {
      ...quiet, lean: flow([[0, 0], [0.26, -0.36], [0.62, 0.26], [0.94, -0.17], [1.25, 0.08]], t), bow: flow([[0, 0.17], [0.24, -0.34], [0.8, 0.86], [1.1, 0.98]], t), twist: flow([[0, 0], [0.25, -0.2], [1.1, 0.5]], t), tips: flow([[0, 0], [0.3, 0.1], [1, -0.22]], t),
      neck: flow([[0, 0], [0.24, 0.24], [0.9, 0.5]], t), nod: flow([[0, 0], [0.22, -0.26], [0.55, 0.2], [0.95, 0.42]], t), open: flow([[0, 0], [0.26, 1], [1, 0.6]], t), jaw: flow([[0, 0], [0.2, 0.26], [0.8, 0.1]], t),
      flung: flow([[0, 0], [0.26, 1], [0.7, 0]], t), limp: ease(0.3, 0.85, t), undone,
    };
  }
  // Out of the floor: first the needles, then they find a hold, then the chair.
  return {
    ...quiet, lean: flow([[0, -0.1], [0.3, -0.22], [0.66, 0.24], [0.95, -0.12], [tune.rise + 0.1, 0]], t), up: -2.36 * (1 - flow([[0, 0], [0.24, 0.09], [0.78, 1.015], [0.95, 1]], t)), bow: flow([[0, 0.6], [0.3, 0.1], [0.62, 0.66], [0.95, 0.1], [tune.rise + 0.1, 0.17]], t),
    neck: flow([[0, 0.3], [0.5, 0.1], [0.8, -0.5], [tune.rise + 0.1, 0]], t), nod: flow([[0, 0.3], [0.7, 0.2], [0.95, -0.14], [tune.rise + 0.1, 0]], t), jaw: flow([[0.5, -0.3], [0.9, 0.24], [tune.rise + 0.1, 0]], t), climb: 1 - ease(0.22, 0.46, t), prop: 1 - ease(0.72, 1.12, t), open: flow([[0.6, 0], [0.9, 0.3], [tune.rise + 0.1, 0]], t),
  };
}
