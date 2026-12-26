import type { Meeting } from "../meet";
import type { Spot } from "../world";

/**
 * He meets the Empty Chair. All paint of the night runs into one small straw chair, until there is only white, him and it.
 * Its shadow is that of somebody who sits in it; it takes his, and stands up. The chair grows until it fills it, and the night comes back around it.
 */

/** The seconds of the scene; its cameras, its lights and its music are cut to them. */
export const CHAIR = {
  /** The paint begins to leave, it streams past his face, and then there is silence. */
  leaves: 1.55, near: 3.55, empty: 4.75,
  /** The seat sinks under nobody, a hand of shadow closes around his boots and takes his own shadow, he looks up, and nothing moves. */
  seat: 6.4, boots: 7.5, takes: 8.02, eyes: 8.36, holds: 9.32,
  /** What sat there stands up, and the chair leaps up after it: twice where it stood, three times towards him. */
  wakes: 9.92, drives: [10.36, 10.66, 10.98, 11.2, 11.42],
  /** It rears up, and all of its weight comes down. */
  stands: 11.64, lands: 12,
  /** It folds itself down to him, until it is no larger than it will be; it is named, and springs back as his weapon comes up. */
  folds: 12.92, looks: 13.2, name: 13.5, sits: 13.46, springs: 15.06, back: 15.46, ends: 15.8,
} as const;
const HERO = { x: 58.3, y: 0, z: 184.6, heading: 0.65 } as const;
/** How far in front of his place it stands. */
export const GAP = 8.5;
export const SEAT: Spot = { x: HERO.x + Math.sin(HERO.heading) * GAP, y: 0, z: HERO.z + Math.cos(HERO.heading) * GAP };
/** So much closer it comes to look at him. */
export const NEARER = 0.9;
/** In its act `rise` its first foot comes down after so many seconds. */
const FIRST = 1.08;
export const RISES = CHAIR.drives[0] - FIRST;

export const meeting: Meeting = {
  beat: "chair", lasts: CHAIR.ends, stages: CHAIR.leaves, rises: RISES, again: CHAIR.holds,
  hero: { ...HERO },
  doing: (t) => (t < CHAIR.folds ? { act: "rise", t: Math.max(0, t - RISES) } : { act: "meetBows", t: t - CHAIR.folds }),
  // Until it has its own size the picture shows another in its place; the real one waits far below.
  place: (t) => {
    const k = Math.max(0, Math.min(1, (t - CHAIR.springs) / (CHAIR.back - CHAIR.springs)));
    const near = NEARER * (1 - k);
    return { x: SEAT.x - Math.sin(HERO.heading) * near, y: t < CHAIR.sits ? -30 : 1.1 * k * (1 - k), z: SEAT.z - Math.cos(HERO.heading) * near, heading: HERO.heading + Math.PI };
  },
};
