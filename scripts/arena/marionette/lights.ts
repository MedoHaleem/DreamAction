import { ATTACKS, handAt, type Lane, sweepAt } from "../../../src/arena/marionette-acts";
import { beside, held, mix, pulse, round, smooth, type Spot } from "./brush";
import { acrossFloor } from "./needles";

/** The light that its strings and blows throw on whatever is near: where, how strong and how wide. No WebGL here. */

export interface Shine {
  /** It shines from all along the way between two places, or from one. */
  x: number;
  z: number;
  x2: number;
  z2: number;
  /** Below nothing it swallows the light of the lamps instead: 1 is all of it. */
  power: number;
  /** Metres at which it has halved. */
  half: number;
  color: readonly [number, number, number];
}
const EMBER = [1, 0.13, 0.05] as const;
const HOT = [1, 0.2, 0.06] as const;
const AMBER = [1, 0.5, 0.06] as const;
const NONE = [0, 0, 0] as const;
const point = ({ x, z }: { x: number; z: number }, power: number, half: number, color: Shine["color"] = EMBER): Shine => ({ x, z, x2: x, z2: z, power, half, color });
const placed = ([x, , z]: readonly [number, number, number]): { x: number; z: number } => ({ x, z });

/** Of the attack it is in, `at` seconds in. */
export function attackShines(name: string, spot: Spot, at: number, target: { x: number; z: number }, reach: number): Shine[] {
  switch (name) {
    case "sweep": {
      const { blow: [from, to], from: a, to: b, reach: far } = ATTACKS.sweep;
      const near = held(at / from);
      const turn = sweepAt(at) ?? (at < from ? a : b);
      const own = at < from ? 0.16 * near ** 2 : 0.5 * (1 - smooth(to, to + 0.35, at));
      return [point(placed(round(spot, 0, far * 0.45, 0)), (0.07 * near + 0.07 * pulse(near, 3) * near) * (1 - smooth(from, to, at)), 2.2), point(placed(round(spot, turn, 3.7, 0)), own, 1.5, at < from ? EMBER : HOT)];
    }
    case "drop": {
      const { up, lands } = ATTACKS.drop;
      const since = at - lands;
      if (at < up) return [];
      if (since < 0) {
        const near = held((at - up) / (lands - up));
        return [point(target, -0.9 * smooth(0, 0.9, near), 0.5 + 1.3 * near ** 1.5, NONE), point(target, 0.05 * near, 3.2)];
      }
      return [point(target, 0.6 * Math.exp(-since * 5.5) + 0.1 * (1 - smooth(0.3, 1.1, since)), 2.4, HOT)];
    }
    case "hand": {
      const { out: [flies], back: [, home] } = ATTACKS.hand;
      const far = handAt(at, reach);
      if (far === null) return at < flies ? [point(placed(beside(spot, 1.6, 0, 0)), 0.12 * held(at / flies) ** 2, 1.6)] : [point(placed(beside(spot, 0.9, 0, 0)), 0.4 * (1 - smooth(home, home + 0.3, at)), 1.3, HOT)];
      return [point(placed(beside(spot, far, 0, 0)), 0.36 + 0.3 * Math.exp(-(at - flies) * 9), 1.25, HOT)];
    }
    case "whirl": {
      const { spins: [spins, stops] } = ATTACKS.whirl;
      const wound = held(at / spins);
      const power = (0.07 * wound ** 2 + 0.05 * smooth(spins - 0.05, spins + 0.1, at) + 0.5 * Math.exp(-Math.abs(at - spins) * 11)) * (1 - smooth(stops - 0.1, stops + 0.18, at));
      return [point(spot, power, 1.9)];
    }
    default: return [];
  }
}
/** A row: it glimmers while it is sewn, and blazes where the needles stab. */
export function laneShine(lane: Lane): Shine {
  const { falls } = ATTACKS.strings;
  const [from, until] = acrossFloor(lane);
  const [a, b] = [placed(beside(lane, from, 0, 0)), placed(beside(lane, until, 0, 0))];
  const near = held(lane.t / falls);
  const since = lane.t - falls;
  const power = since < 0 ? 0.02 + 0.09 * near ** 2 + 0.07 * pulse(near, 3) * near : 0.42 * Math.exp(-since * 7) + 0.09 * (1 - smooth(0.15, 0.42, since));
  return { x: a.x, z: a.z, x2: b.x, z2: b.z, power, half: mix(0.55, 1.15, smooth(-0.04, 0.05, since)), color: since < 0 ? EMBER : HOT };
}
export const nooseShine = (at: { x: number; z: number }, caught: boolean, clock: number): Shine => point(at, caught ? 0.16 + 0.05 * Math.sin(clock * 22) : 0.28, caught ? 0.9 : 1.1);
/** The pool under its coming. */
export const riseShine = (spot: Spot, t: number, comes: number): Shine => point(spot, 0.3 * smooth(0, 0.9, t) * (1 - smooth(comes - 0.4, comes, t)) * (0.85 + 0.15 * Math.sin(t * 7)), 1.7);
/** Amber: now it can be hurt. */
export const slackShine = (spot: Spot, open: number, beat: number): Shine => point(placed(round(spot, 0, 0.7, 0)), open * (0.1 + 0.2 * (1 - beat) ** 2), 1.6, AMBER);
