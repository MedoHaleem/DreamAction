import type { Meeting } from "../meet";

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

const HOME = { x: 0, y: 0, z: 186.5, heading: Math.PI };
/** The scene draws him itself, as wide as his fire needs it; until he is at home the one of the rules waits far below the line. */
const BELOW = { ...HOME, y: -90 };
/** From here on it is he himself: he stands in the same place, in the same way. */
export const HIMSELF = FURNACE.ends - 0.42;
/** The last moment of his arrival, in which he only stands. */
const STANDS = 3.18;

export const meeting: Meeting = {
  beat: "stoker", lasts: FURNACE.ends, stages: FURNACE.whistles, rises: FURNACE.bursts, again: FURNACE.bursts,
  hero: { x: 0, y: 0, z: 177.5, heading: 0 },
  doing: () => ({ act: "rise", t: STANDS }),
  place: (t) => (t < HIMSELF ? BELOW : HOME),
};
