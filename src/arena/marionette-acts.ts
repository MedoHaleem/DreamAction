/** What the Marionette can do, in seconds, metres and points: one attack is one movement of the model. Its fight in the arena is in `marionette.ts`. */

export const ATTACKS = {
  /** Its left arm mows from its left to its right, all around its front: step back out of reach, or stand behind it. */
  sweep: { seconds: 2.1, aims: 0.7, blow: [0.95, 1.25], from: 1.8, to: -1.7, reach: 4.6, damage: 18, near: 0, far: 5.2 },
  /** The strings snatch it up out of sight, and it falls on the ring that follows him: leave the ring late. */
  drop: { seconds: 3.2, up: 0.7, aims: 1.55, lands: 1.95, radius: 2.9, damage: 26, near: 3, far: 30 },
  /** Its right hand flies out on its string, straight ahead, hangs there and comes back: step aside, and stay there. */
  hand: { seconds: 2.5, aims: 0.75, out: [0.95, 1.3], back: [1.6, 2.05], reach: 11, radius: 0.62, damage: 16, near: 3.2, far: 11 },
  /** Three rows of strings stab down across the floor, one after another, where a red line warned: find the gaps. */
  strings: { seconds: 3, marks: [0.35, 0.8, 1.25], falls: 0.85, stays: 0.45, wide: 0.5, damage: 12, near: 0, far: 30 },
  /** A noose: whom it catches is dragged in and cannot play cards. Hide behind a post, or tear loose with a dodge. */
  snare: { seconds: 1.9, aims: 0.75, throws: 0.85, speed: 12, reach: 13, up: 1.2, radius: 0.55, damage: 6, pulls: 1.3, drags: 5.2, binds: 4, near: 4.5, far: 13 },
  /** It whirls after him with both arms out. Lure it into a post and it winds its own strings around it. */
  whirl: { seconds: 3.4, spins: [0.85, 3.2], speed: 4.3, turns: 1.8, reach: 2.4, damage: 14, near: 0, far: 9 },
} as const;
export type Attack = keyof typeof ATTACKS;
export const ATTACK_NAMES = Object.keys(ATTACKS) as Attack[];

export const BOSS = {
  /** Shares of its health at which strings snap and it goes on harder; how long it waits between attacks then, and how fast they go. */
  phases: [0.7, 0.35], waits: [1.1, 0.75, 0.35], quick: [1, 1, 1.18],
  /** How near it comes while it waits. */
  keeps: 4.6,
  /** Seconds it hangs slack: after a whirl, wound around a post, when strings snap, and under spells. */
  slack: { whirl: 2.6, post: 4.6, snap: 4.2, angel: 3, stand: 2.4, collapse: 3.5 },
  /** What the cards do to it. Embrace only reaches it while it hangs slack. */
  angel: 2.5, embrace: 250, stand: 1.5, collapse: 1.8,
  /** It has so much health that a hit on it fills only this share of the stars a hit on another would. */
  stars: 0.35,
  /** It is so wide that all grains of a scattergun meet it; each does only this much. */
  grains: 0.6,
  /** What he gets back when strings snap. */
  heals: 25,
  /** Seconds from its end to the end of the fight. */
  ends: 5.4,
} as const;

/** The model's slump: it falls, hangs for as long as the rules say, and is pulled up again. */
export const SLUMP = { seconds: 3, down: 0.6, up: 0.9 } as const;

/** A row of strings that stab down along a line across the whole floor. */
export interface Lane {
  x: number;
  z: number;
  heading: number;
  t: number;
  struck: boolean;
}
export interface Snare {
  x: number;
  z: number;
  was: { x: number; z: number };
  heading: number;
  /** Metres it has come, and whether it holds him. */
  far: number;
  caught: boolean;
}
/** Seconds into the model's slump. */
export function slumpAt({ t, rests }: { t: number; rests: number }): number {
  const left = rests - t;
  return left < SLUMP.up ? SLUMP.seconds - Math.max(0, left) : Math.min(t, SLUMP.seconds - SLUMP.up);
}

/** Where the left hand is in its sweep, as a turn away from the way it faces, or null. */
export function sweepAt(at: number): number | null {
  const { blow: [from, to], from: a, to: b } = ATTACKS.sweep;
  return at < from || at > to ? null : a + ((b - a) * (at - from)) / (to - from);
}

/** How far ahead of its middle the flying hand is, in metres, or null while it is on its arm. */
export function handAt(at: number, reach: number): number | null {
  const { out: [a, b], back: [c, d] } = ATTACKS.hand;
  if (at < a || at > d) return null;
  const ease = (k: number): number => 1 - (1 - k) ** 2;
  const k = at < b ? ease((at - a) / (b - a)) : at < c ? 1 : 1 - ((at - c) / (d - c)) ** 2;
  return 0.9 + (reach - 0.9) * k;
}
