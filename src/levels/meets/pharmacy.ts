import type { Meeting } from "../meet";
import type { PharmacyOwn } from "../places/pharmacy-rules";

/**
 * The Wrong Name. A bell rings and nobody is there; the lamps go out, every drawer opens and all the slips in them rise as
 * one swarm. It stops. One slip comes down to him: Mariam's name, struck out. Then the swarm closes over the counter like
 * a fist, and what stands up in it wears a name that is almost hers.
 */
export const CALL = {
  /** The bell on the counter rings by itself: while the lens is on its way to it, and on the cut. */
  rings: [0.45, 1.2],
  /** From when to when the lamps go out, the one over the counter last. */
  lamps: [0.5, 2],
  /** A drawer, another one, and then all of them, round the hall. */
  drawers: [2.25, 2.5, 2.72],
  /** Straight from above; his face; straight from below. */
  above: 4.25, face: 5.2, below: 6.05,
  /** All of it stands still in the air. */
  stops: 7.25, still: 7.5,
  /** The slip before his feet, and the stroke through the name. */
  slip: 8.4, lies: 8.66, struck: 8.94,
  /** The swarm closes over the counter, and is a fist. */
  bursts: 9.4, clench: 10.15,
  /** Blow upon blow, each sooner than the last: feet, trunk, shoulders, arms, head. The bottle comes in between. */
  stacks: [10.36, 10.65, 10.88, 11.07, 11.24], bottle: 10.98,
  /** The head stands the wrong way round, and turns. */
  turns: 11.34, faces: 11.58,
  /** An arm goes up out of the picture, waits there, and comes down on the bell. */
  rears: 11.82, up: 12.14, slams: 12.44,
  /** A fist on either side of him, and then the head. */
  leans: 13, fists: [13.12, 13.3], over: 13.72,
  back: 14.72, lands: 15.02,
  ends: 15.7,
} as const;
/** Within the round counter, as the clerk before him; and where the fight begins. */
const DESK = { x: 0, y: 0, z: 180.75, heading: Math.PI } as const;
const FIGHTS = { x: 0, y: 0, z: 188.9, heading: Math.PI } as const;

export const meeting: Meeting = {
  beat: "the wrong name", lasts: CALL.ends, stages: CALL.rings[1], rises: CALL.bursts, again: CALL.bursts,
  hero: { x: 0, y: 0, z: 176, heading: 0 },
  doing: (t) => ({ act: "meet", t: Math.max(0, t - CALL.bursts) }),
  place: (t) => (t < CALL.back ? DESK : FIGHTS),
  // The rules let its boxes gather by themselves as its beat begins. Here the scene does that, so they are told that the moment has gone by.
  begins(w) {
    const beat = w.beats[meeting.beat]!;
    if (beat.begun !== null) beat.begun -= 0.1;
    // The wall swings home: the lens waits for one of its drawers.
    const { ring } = w.own as PharmacyOwn;
    const home = Math.PI / 4;
    if (Math.abs(ring.turn - home) > 1e-3) Object.assign(ring, { from: ring.turn, to: home, t: 0 });
  },
  ends: (w) => void w.off.add("pile"),
};
