import { PHOROPTER, phoropter } from "../../../src/levels/foes/phoropter";
import { type Moment, smooth } from "../../arena/creatures/rig";
import { ease, flow } from "./motion";

/** The seconds of the Oculist's Rig, and how its wheels turn: counted in glasses tried, and carried on from one act into the next. */

/** Seconds in the warning at which a glass falls into place, and at which both wings lock. */
export const CLICKS = [0.12, 0.25, 0.38] as const;
export const LOCKS = [0.55, 0.62] as const;
/** The same while it waits, and as it goes back to where it began. */
export const IDLE = [0.3, 1.2, 2.1] as const;
export const REST = [0.5, 0.75, 1.0] as const;
export const ROUND = 2.6;
export const BEAM = phoropter.tune.windup, AFTER = BEAM + phoropter.tune.lunge, SHINES = BEAM + PHOROPTER.shines;

type Keys = readonly (readonly [number, number])[];
/** One whole attack, by its seconds from the first of the warning: it cowers, opens click by click, stretches, is thrown back, and winds itself up again. */
export const ATTACK = {
  up: [[0, 0], [0.34, -0.17], [0.5, -0.185], [0.73, 0.125], [0.84, 0.1], [SHINES, 0.09], [1.05, -0.05], [1.2, 0.045], [1.34, 0.03], [1.62, -0.085], [1.95, -0.06], [2.4, 0.008], [2.6, 0]],
  far: [[0, 0], [0.36, -0.08], [0.52, -0.09], [0.75, 0.03], [0.86, 0.035], [SHINES - 0.01, 0.06], [1.06, -0.2], [1.24, -0.1], [1.42, -0.08], [1.8, 0.01], [2.1, 0]],
  pitch: [[0, 0], [0.32, 0.1], [0.5, 0.12], [0.74, -0.06], [0.86, -0.03], [SHINES - 0.01, 0.02], [1.05, -0.24], [1.21, -0.04], [1.36, -0.07], [1.64, 0.07], [2.2, 0]],
  nod: [[0, 0], [0.38, 0.2], [0.54, 0.22], [0.77, -0.05], [0.86, -0.02], [SHINES, 0.06], [1.07, -0.34], [1.24, -0.02], [1.38, -0.08], [1.68, 0.34], [1.86, 0.31], [2.02, 0.2], [2.12, 0.18], [2.36, 0.02], [2.6, 0]],
  /** Each glass that falls into place lets the wings open one notch further, and the last two throw them wide. */
  open: [[0, 0], [0.04, 0], [0.15, 0.18], [0.18, 0.17], [0.28, 0.34], [0.31, 0.33], [0.42, 0.48], [0.5, 0.46], [0.6, 0.9], [0.64, 0.9], [0.71, 1.05], [0.8, 1], [1.56, 1], [1.8, -0.03], [1.88, 0.05], [2, 0]],
  slide: [[0, 0], [0.5, 0], [0.67, 1.05], [0.76, 1], [SHINES - 0.02, 1.08], [1.03, 0.42], [1.17, 0.95], [1.3, 0.88], [1.5, 0.9], [1.72, 0]],
  kick: [[0, 0], [SHINES - 0.01, 0], [1.0, 1], [1.12, 0.1], [1.25, 0]],
  tried: [[0, 0], [0.15, 0.92], [0.19, 1.1], [0.28, 1.9], [0.32, 2.1], [0.44, 2.97], [0.5, 3], [1.6, 3], [1.78, 2.08], [1.85, 1.92], [2.03, 1.08], [2.1, 0.92], [2.3, 0.04], [2.4, 0]],
} as const satisfies Record<string, Keys>;

export const luck = (n: number): number => { const v = Math.sin(n * 91.7 + 13.1) * 43758.5; return v - Math.floor(v); };
/** How many glasses it has tried since the act began. */
function tries(act: string, t: number): number {
  switch (act) {
    case "windup": return flow(ATTACK.tried, t);
    case "beam": return 3;
    case "rest": return flow(ATTACK.tried, AFTER + t);
    case "walk": return Math.floor(t / 0.7) + ease(0.35, 1, (t / 0.7) % 1);
    case "idle": { const x = t % ROUND; return 3 * Math.floor(t / ROUND) + IDLE.reduce((sum, at) => sum + ease(at - 0.24, at + 0.1, x), 0); }
    case "rise": return 3 * ease(0.42, 1.08, t);
    // Let go, the wheels run out and stand where they stood.
    case "broken": return 6 * smooth(0, 0.45, t) * (1 - (1 - Math.min(1, t / PHOROPTER.broken)) ** 1.9);
    case "death": return 4 * smooth(0, 0.3, t) * (1 - (1 - Math.min(1, t / 1.2)) ** 2);
    default: return 0;
  }
}
/** The wheels turn on from where they were as one act follows another, by the shorter way to the next glass: worked out as a number, for a turn led over bone by bone might flip round. */
export function wound({ act, t, since = t, before }: Moment): number {
  const now = tries(act, t);
  if (!before) return now;
  const from = tries(act, t - since);
  const stop = 0.12 * (1 - Math.exp(-since / 0.12));
  const [then, last] = [tries(before.act, before.t), tries(before.act, before.t + (before.act === "windup" && act === "beam" ? since : stop))];
  const whole = Math.round(then - from);
  return now + whole + (last - from - whole) * (1 - ease(0, 0.34, since));
}

