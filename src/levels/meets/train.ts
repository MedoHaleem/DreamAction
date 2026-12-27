import type { Meeting } from "../meet";
import type { Train } from "../places/train-kit";
import { RUN } from "../places/train-kit";
import { SHIFT } from "../places/train-plan";

/**
 * The engine's furnace shuts its mouth, and the train runs away with him through the night. Behind the doors something
 * breathes, and looks at him. Then the Stoker tears them out, and stands up in the fire.
 */

/** The seconds that picture, rules and music have in common. */
export const FURNACE = {
  /** The doors run together before the fire, and the lamps go out. */
  shuts: 1.1,
  whistles: 1.55,
  /** The train from far above: one line of fire through a dark country. */
  country: 2.85,
  /** The smoke closes over him. */
  swallows: 4.7,
  breathes: 5.9,
  /** Two eyes burn through the iron, and the light behind the doors goes out. */
  eyes: 6.75,
  /** They grow narrow: they have found him. */
  finds: 7.75,
  /** Iron fingers come round the edge of the door, one after the other, and a thumb. The first of them taps on the iron, twice. */
  grips: 8.2,
  fingers: [8.23, 8.28, 8.33, 8.38],
  thumb: 8.4,
  taps: [8.88, 9],
  /** The other hand, all at once; and the fire draws in the air. */
  other: 9.09,
  draws: 9.16,
  bursts: 9.5,
  /** He stands up in the burning wall, black, and stays there. */
  looms: 10.35,
  stood: 10.95,
  opens: 11.1,
  /** He comes out; his first foot sends the whole car down on its springs. */
  comes: 12,
  lands: 12.32,
  over: 13.05,
  steps: [13.2, 13.62],
  /** He draws breath, and roars with an open belly. */
  faces: 13.85,
  roars: 14.3,
  names: 14.62,
  ends: 15.95,
} as const;

const HOME = { x: 0, y: 0, z: 186.5 + SHIFT, heading: Math.PI };
/** The scene draws him itself, as wide as his fire needs it; until he is at home the one of the rules waits far below the line. */
const BELOW = { ...HOME, y: -90 };
/** From here on it is he himself: he stands in the same place, in the same way. */
export const HIMSELF = FURNACE.ends - 0.42;
/** The last moment of his arrival, in which he only stands. */
const STANDS = 3.18;

export const meeting: Meeting = {
  beat: "stoker", lasts: FURNACE.ends, stages: FURNACE.whistles, rises: FURNACE.bursts, again: FURNACE.bursts,
  hero: { x: 0, y: 0, z: 177.5 + SHIFT, heading: 0 },
  doing: () => ({ act: "rise", t: STANDS }),
  place: (t) => (t < HIMSELF ? BELOW : HOME),
};

/**
 * Second-stage cutscene ("The Uncoupled Engine"): the Stoker's cracked iron boiler shell blows open into twin
 * boiler-drum wings, exposing its glowing amber firebox core and twin brass collar governor orbs as it rises onto
 * vertical 12-spoke locomotive driving wheels wielding the clinker-hook halberd and spiked coupling flail.
 */
export const UNCOUPLED = {
  /** Cracked iron shell shudders on the bare tender as red furnace heat spills forward. */
  tremor: 0.45,
  /** Cut 1: tight low angle on the boiler chest splitting open vertically. */
  split: 1.35,
  cracks: 1.75,
  bursts: 2.35,
  /** Cut 2: blown-open boiler halves peel back into twin canted boiler-drum wings. */
  wings: 2.95,
  locks: 3.55,
  /** Cut 3: reverse close-up on the Banisher bracing against the scorching golden updraft. */
  him: 4.30,
  /** Cut 4: tight macro across the splayed ribs onto the amber core and brass collar governor orbs. */
  core: 5.55,
  orbs: 6.15,
  ignite: 6.55,
  /** Cut 5: low deck tracking shot as the vertical 12-spoke driving wheels spin and slam onto the tender steel. */
  wheels: 7.15,
  slams: 7.75,
  /** Cut 6 (`again`): heroic low 3/4 reveal of the upright clinker-hook halberd and hanging spiked coupling flail. */
  weapons: 8.60,
  halberd: 8.95,
  flail: 9.45,
  /** Cut 7: towering low-angle confrontation, flared boiler-wing whistle roar, forged iron title card, smooth return. */
  roars: 10.30,
  blasts: 10.85,
  names: 11.45,
  aims: 12.10,
  ends: 14.80,
} as const;

export const second: Meeting = {
  beat: "stoker-second",
  lasts: UNCOUPLED.ends,
  stages: UNCOUPLED.split,
  rises: 0,
  again: UNCOUPLED.weapons,
  hero: { x: 0, y: 0, z: 177.5 + SHIFT, heading: 0 },
  doing: (t) => ({ act: "uncoupled-wakes", t }),
  place: () => HOME,
  begins(w) {
    const t = w as Train;
    for (const id of ["coal left", "coal right", "coal air"]) t.off.add(id);
    if (t.own.opens === null || t.own.opens < RUN.opens.gone) t.own.opens = RUN.opens.gone + 1;
  },
  cues: [
    { at: UNCOUPLED.tremor, what: "tremor" },
    { at: UNCOUPLED.split, what: "split" },
    { at: UNCOUPLED.bursts, what: "bursts" },
    { at: UNCOUPLED.locks, what: "locks" },
    { at: UNCOUPLED.orbs, what: "orbs" },
    { at: UNCOUPLED.ignite, what: "ignite" },
    { at: UNCOUPLED.slams, what: "slams" },
    { at: UNCOUPLED.halberd, what: "halberd" },
    { at: UNCOUPLED.flail, what: "flail" },
    { at: UNCOUPLED.blasts, what: "blasts" },
    { at: UNCOUPLED.names, what: "names" },
  ],
};
