import type { Meeting } from "../meet";

/** A petal stops falling. The applause comes off the boards and opens like a rose.
 * When she draws breath she takes every sound with her; we hear the cry only when it reaches him. */
export const HUSH = {
  petal: 1.65, lifts: 2.67, above: 3.2, opens: 5.2, jewel: 7.45, eyes: 8.35,
  breath: 9.3, mouth: 10.35, still: 10.95, screams: 11.25, hits: 12.1, name: 12.95, ends: 15.6,
} as const;

export const meeting: Meeting = {
  beat: "silent-scream", lasts: HUSH.ends, stages: HUSH.petal, rises: HUSH.opens, again: HUSH.breath,
  hero: { x: 0, y: 0, z: 338, heading: 0 },
  doing: (t) => ({ act: "meet", t: Math.max(0, t - HUSH.opens) }),
  cues: [
    { at: HUSH.petal, what: "petal" }, { at: HUSH.lifts, what: "lift" }, { at: HUSH.above, what: "whirl" },
    { at: HUSH.opens, what: "bloom" }, { at: HUSH.jewel, what: "jewel" }, { at: HUSH.eyes, what: "pulse" },
    { at: HUSH.breath, what: "breath" }, { at: HUSH.hits, what: "blow" }, { at: HUSH.name, what: "name" },
  ],
};
