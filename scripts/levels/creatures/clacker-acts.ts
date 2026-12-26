import type { Moment, Rig } from "../../arena/creatures/rig";
import { blow, RESTS, SLAP } from "./clacker-blow";
import { broken, death, flinch, rise, stagger } from "./clacker-fall";
import { idle, walk } from "./clacker-gait";
import { apply, type Shape } from "./clacker-pose";

/** Which movement belongs to which act. */
const ACTS: Readonly<Record<string, (t: number, moment: Moment) => Shape>> = {
  idle, flinch, stagger, broken, rise, death,
  walk: (_, moment) => walk(moment),
  windup: (t, { time, seed }) => blow(t, time, seed),
  slap: (t, { time, seed }) => blow(SLAP + t, time, seed),
  rest: (t, { time, seed }) => blow(RESTS + t, time, seed),
};
export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  apply(rig, (ACTS[act] ?? idle)(t, moment));
}
