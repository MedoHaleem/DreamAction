import type { Pose } from "../../../src/levels/world";
import type { Mood } from "../mood";
import type { Borne } from "./stairwell-glass";

/** What a scene has a hold of in the tower while it lasts. Whatever it leaves out goes its own way. */
export interface Hold {
  /** Where a mover is drawn instead of where the rules have it. */
  mover?(name: string, own: Pose): Pose;
  /** How far the pendulum is out, in metres as in `swingAt`; null where something else hangs in its place. */
  swing?(own: number): number | null;
  /** Beats of the wheels that turn for nobody, from those that have gone by. */
  beats?(own: number): number;
  /** Seconds of the dust in the air, in the same way. */
  dust?(own: number): number;
  /** Fire behind the dial: 1 as from above, 0 as he sees it when he fights on it. */
  heat?(own: number): number;
  /** Whether the lamps shine; without it they do. */
  lamps?: boolean;
  /** Whether the purple smoke is there; without it it is. */
  smoke?: boolean;
  /** A shadow on the dial, cracks and rings of light in it. */
  glass?: Borne;
  /** The light of the tower, from that of the height from which it is seen. */
  mood?(own: Mood): Mood;
}
/**
 * The scene at the end of the level puts itself here; it is asked in every picture for its own second, so that the tower is
 * the level's again in the first one without it.
 */
export const staging: { at: ((t: number) => Hold) | null } = { at: null };
