import { PATIENT_IDS, type PatientId } from "../../../game/campaign/story";
import type { NeighbourId } from "../../../game/campaign/nights";
import type { TownState } from "../town-stage";
import { ease } from "./motion";

/** Mariam and Kamal change their corner of the town once they are at peace: when that shows, and how near morning is. */

/** Seconds for the picture to go dark, to stay dark while things move, and to come back. */
const DARKEN = 0.22;
const DARK = 0.08;
const LIGHTEN = 0.3;
/** Half the way to the new light every so many seconds; the eye calls it done after about four of them. */
const DAWN_HALF = 1.3;

export interface Settling {
  /** Patients whose place has changed for good. */
  readonly settled: ReadonlySet<PatientId>;
  /** 0..1, how dark the picture is while something moves. */
  readonly dark: number;
  /** 0 is deep night, 1 the last hour before sunrise; it follows the state's. */
  readonly dawn: number;
  /** Starts from a saved state. `held` still looks as before their night was won until `settle`, and so does the sky until the next state. */
  reset(state: TownState, held?: NeighbourId | null): void;
  /** Lets go of the held patient, in the dark or `atOnce`. Anybody else has nothing to change. */
  settle(who: NeighbourId, atOnce: boolean): void;
  advance(dt: number): void;
  /** Completes a change that is still under way. */
  finish(): void;
}

const smooth = (t: number): number => t * t * (3 - 2 * t);

/** Darkness at a moment of the change, from 0 to 1 and back. */
export const dip = (t: number): number =>
  t < DARKEN ? smooth(t / DARKEN) : smooth(1 - Math.min(1, Math.max(0, t - DARKEN - DARK) / LIGHTEN));

/** `onChange` hears of every new arrangement; `moved` is the patient who has just settled, if any. */
export function createSettling(onChange: (moved: PatientId | null) => void): Settling {
  let settled = new Set<PatientId>();
  let held: PatientId | null = null;
  let moving: PatientId | null = null;
  let clock = Infinity;
  let goal = 0;
  let dawn: number | null = null;
  const place = (): void => {
    if (!moving) return;
    const moved = moving;
    moving = null;
    settled = new Set([...settled, moved]);
    onChange(moved);
  };
  return {
    get settled() {
      return settled;
    },
    get dark() {
      return dip(clock);
    },
    get dawn() {
      return dawn ?? 0;
    },
    reset({ people, dawn: next }, wait = null) {
      const atPeace = PATIENT_IDS.filter((id) => people[id] === "rests");
      held = atPeace.find((id) => id === wait) ?? null;
      settled = new Set(atPeace.filter((id) => id !== held));
      moving = null;
      clock = Infinity;
      goal = next;
      // The first sky has nothing to ease from, a waking shows its own at once, and no night runs backwards.
      if (dawn === null || wait || next < dawn) dawn = next;
      onChange(null);
    },
    settle(who, atOnce) {
      if (who !== held) return;
      moving = held;
      held = null;
      if (atOnce) place();
      else clock = 0;
    },
    advance(dt) {
      clock += dt;
      if (moving && clock >= DARKEN) {
        // However slow the device, the frame in which things move is a dark one.
        clock = DARKEN;
        place();
      }
      if (dawn !== null) dawn = Math.abs(goal - dawn) < 0.002 ? goal : ease(dawn, goal, DAWN_HALF, dt);
    },
    finish() {
      clock = Infinity;
      place();
    },
  };
}
