import { smooth, type Spot, type World } from "../world";

/** The beat that everything in the clock tower keeps, and how fast it goes. */

/** Beats gone by, with the pause of an escapement in each: it jerks on, and then stands. */
export const ticked = (t: number): number => Math.floor(t) + smooth(0, 0.8, t - Math.floor(t));
/** The same for whatever goes on with three beats and stands still on every fourth: three steps in four beats. */
export const marched = (t: number): number => Math.floor(t / 4) * 3 + Math.min(3, ticked(((t % 4) + 4) % 4));

export const say = (w: World, what: string, { x, y, z }: Spot, loud = 1): void => void w.events.push({ kind: "own", what, x, y, z, loud });
export const isDone = (w: World, beat: string): boolean => w.beats[beat]!.done !== null;
export const isOn = (w: World, beat: string): boolean => w.beats[beat]!.begun !== null && !isDone(w, beat);
export const hasBegun = (w: World, beat: string): boolean => w.beats[beat]!.begun !== null;

/** Four beats in three seconds: the clock makes up for the time for which it stood. */
export const HURRY = 4 / 3;
/** Beats a second. The clock stops as the Overwound falls, runs again, and too fast, from the hanging stair on, and is right again on the dial. */
export function rateOf(w: World): number {
  if (hasBegun(w, "chains")) return isDone(w, "lift") ? 1 : HURRY;
  return isDone(w, "overwound") ? 0 : 1;
}
