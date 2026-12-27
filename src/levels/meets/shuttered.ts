import type { Meeting } from "../meet";
import { BED, CISTERN, UNDER, Y } from "../places/shuttered-plan";

/**
 * The two scenes of the Kept Bed. In the first the house shuts itself floor by floor around him, and a bed gets up. In the
 * second he looks for what was in it, and it has already found him.
 */

/** The first. Everything in the pictures, the acts and the music keeps to these seconds. */
export const KEPT = {
  /** The house, which has breathed since he came in, holds its breath. */
  hush: 0.55, cut: 1.5,
  /** The shutters of its five floors, from the roof down to him. */
  slams: [1.95, 2.5, 3, 3.42, 3.76],
  /** Moonlight and a bed. */
  room: 4.35,
  /** Close by, the sheet goes up and down; then it does not; then somebody sits up under it. */
  sheet: 6.75, stops: 7.65, sits: 8.2, kindles: 8.62,
  /** Four crutches find the floor, one after the other. */
  floor: 9.05, stilts: [9.4, 9.85, 10.25, 10.6], stands: 11,
  towers: 11.35, opens: 11.75, screams: 12.05, name: 12.75, calms: 13.6, ends: 15.7,
} as const;
/** The second. */
export const SLEPT = {
  /** The gate falls shut behind him. */
  gate: 0.5, cut: 1.5, hums: 1.9,
  /** One hand comes out from under the wreck, then the other, and they pull. */
  hands: 4.4, lays: [5.05, 5.85], pulls: 6.35,
  /** His face; the lantern before him goes out, and lights up behind him. */
  him: 6.95, out: 7.55, kindles: 8.75, leans: 9.1,
  /** Its own face, which turns further than a face can. */
  face: 10.15, cracks: [10.5, 10.85, 11.15], lunges: 11.42,
  rears: 11.85, shrieks: 12.2, name: 12.8, falls: 13.75, ends: 15.8,
} as const;
/** Where he stands when the second scene begins, and where it stands behind him. */
export const SECOND_HERO = { x: 0, y: Y.cistern, z: CISTERN.z0 + 4.7, heading: 0 } as const;
export const BEHIND = { x: 0.35, y: Y.cistern, z: SECOND_HERO.z - 2.65, heading: 0 } as const;

const later = (t: number, from: number, step: number): number => 1 - Math.min(1, Math.max(0, (t - from) / step));
/** How much of the lamplight each scene leaves, 0 to 1: the page's lamps go by it. */
export function lampsIn(beat: string, t: number): number {
  if (beat === meeting.beat) return 1 - KEPT.slams.filter((at) => t >= at).length / KEPT.slams.length;
  return later(t, SLEPT.gate, 0.35);
}

export const meeting: Meeting = {
  beat: "kept-bed", lasts: KEPT.ends, stages: KEPT.cut, rises: KEPT.cut, again: KEPT.towers,
  hero: { x: 0, y: Y.court, z: BED.z - 7.6, heading: 0 },
  doing: (t) => ({ act: "kept-wakes", t }),
  cues: [
    { at: KEPT.hush, what: "hush" }, ...KEPT.slams.map((at) => ({ at, what: "slam" })), { at: KEPT.room, what: "siren" }, { at: KEPT.stops, what: "stops" }, { at: KEPT.sits, what: "sits" }, { at: KEPT.kindles, what: "kindles" },
    ...KEPT.stilts.map((at) => ({ at, what: "stilt" })), { at: KEPT.stands, what: "stands" }, { at: KEPT.opens, what: "opens" }, { at: KEPT.screams, what: "screams" }, { at: KEPT.name, what: "name" },
  ],
};
/** The second begins with a boss that has broken: `takeForm` has just made it whole again. */
export const second: Meeting = {
  beat: "what-slept-under", lasts: SLEPT.ends, stages: SLEPT.cut, rises: 0, again: SLEPT.rears,
  hero: SECOND_HERO,
  doing: (t) => ({ act: "under-wakes", t }),
  place: (t) => (t >= SLEPT.out + 0.25 && t < SLEPT.rears ? BEHIND : UNDER),
  cues: [
    { at: SLEPT.gate, what: "gate" }, { at: SLEPT.hums, what: "hums" }, ...SLEPT.lays.map((at) => ({ at, what: "hand" })), { at: SLEPT.pulls, what: "pulls" }, { at: SLEPT.out, what: "out" }, { at: SLEPT.kindles, what: "kindles" },
    ...SLEPT.cracks.map((at) => ({ at, what: "crack" })), { at: SLEPT.lunges, what: "lunges" }, { at: SLEPT.shrieks, what: "shrieks" }, { at: SLEPT.name, what: "name" }, { at: SLEPT.falls, what: "falls" },
  ],
};
