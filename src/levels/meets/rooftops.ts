import type { Meeting } from "../meet";

/**
 * The Cistern. What he took for a building has been looking at him all along: drops fall in the beat of a heart, the water
 * of the whole roof runs to the tower and makes an eye of it, the drops hang still, and in the puddle it stands up first.
 */

/** Seconds of the scene that its pictures and its music share. Every one of them is seen and heard. */
export const CISTERN_MEETS = {
  /** A drop that he hardly notices. The tower does: it shuts its eye, and is a tower. */
  first: 0.95,
  /** Drops into the puddle before him: on the first of them the picture cuts to it. */
  drops: [1.6, 2.2],
  /** One on the brim of his hat. */
  hat: 3.1,
  /** The heart of the roof, seen from above: faster and faster. */
  beats: [4.2, 4.95, 5.55, 6],
  /** A drop stands still in the air, and then goes up again. */
  hangs: 6.45, lifts: 7.2,
  /** The puddle knows it first, and there it opens its eye. */
  mirror: 7.85, sees: 8.4,
  /** Each of its four feet comes out of the roof, and every time he is smaller. */
  wakes: 8.9, feet: [9.12, 9.45, 9.75, 10.05],
  /** Before the moon, up and up, until it has put it out. */
  moon: 10.4, top: 11.15,
  /** Its forefeet come down before him, it roars, and he leans into it. */
  stamps: 12.4, roars: 12.68, stays: 12.9,
  /** Its eye finds him. */
  face: 13.5, name: 13.75, finds: 14.1, ends: 15.4,
} as const;
const T = CISTERN_MEETS;

export const meeting: Meeting = {
  beat: "cistern", lasts: T.ends, stages: T.drops[0], rises: 0, again: T.wakes,
  hero: { x: 13.7, y: 4.4, z: 168.4, heading: 0 },
  cues: [{ at: T.first, what: "drop" }, { at: T.wakes, what: "wakes" }, { at: T.stamps, what: "stamps" }, { at: T.roars, what: "roars" }],
  doing: (t) => ({ act: "meet", t }),
};
