/** The nightmares that the arena brought up, and what each can take and do. The levels know four of them and the Marionette too. */

export type Kind = "block" | "intruder" | "teeth" | "phone" | "pursuer" | "marionette";

/** What one kind can take and do. Lengths in metres, times in seconds. */
export interface KindTune {
  radius: number;
  /** The weak spot's size, and the side it can be hit from: 1 the front, -1 the back, 0 any. Where it is depends on what the creature does. */
  weakRadius: number;
  faces: 1 | -1 | 0;
  health: number;
  speed: number;
  rise: number;
  /** From how near it attacks, and how far it keeps while it waits. */
  near: number;
  ring: number;
  windup: number;
  lunge: number;
  lungeSpeed: number;
  reach: number;
  damage: number;
  rest: number;
  flinch: number;
  stagger: number;
  kick: number;
  /** A leap ends this far from him, middle to middle, so that nobody ends up inside him. */
  stops: number;
}
export type Mood = "rise" | "chase" | "windup" | "lunge" | "rest" | "flinch" | "stagger" | "held";

/** What a grey block can do, which all the others change. */
export const PLAIN = {
  radius: 0.42, weakRadius: 0.25, health: 40, speed: 3.1,
  rise: 1, near: 2.3, ring: 4.4, windup: 0.6, lunge: 0.26, lungeSpeed: 9.5, reach: 0.95, damage: 12, rest: 0.8, flinch: 0.16, stagger: 0.7, kick: 3.2,
} as const;
/** How many may attack at the same time; the others circle. */
export const ATTACKERS = 2;

export const KINDS: Readonly<Record<Kind, KindTune>> = {
  block: { ...PLAIN, faces: 0, stops: 0 },
  intruder: { ...PLAIN, radius: 0.32, weakRadius: 0.22, faces: 1, reach: 1.35, stops: 1.25 },
  // One shot each: they come in packs, and leap from further away than they look.
  teeth: {
    ...PLAIN, radius: 0.36, weakRadius: 0.2, faces: 1, health: 10, speed: 3.8, rise: 0.7,
    near: 3, ring: 4, windup: 0.4, lunge: 0.35, lungeSpeed: 9.5, reach: 0.8, damage: 6, stops: 0,
  },
  // Keeps away and sends rings of sound.
  phone: {
    ...PLAIN, radius: 0.34, weakRadius: 0.24, faces: 1, health: 30, speed: 2,
    near: 11, ring: 7, windup: 0.9, lunge: 0.35, lungeSpeed: 0, damage: 10, rest: 2, flinch: 0.2, stagger: 1.2, stops: 0,
  },
  pursuer: {
    ...PLAIN, radius: 0.55, weakRadius: 0.32, faces: -1, health: 200, speed: 2.2, rise: 1.6,
    near: 8.5, ring: 5, windup: 1, lunge: 1.2, lungeSpeed: 8.5, reach: 1.15, damage: 25, rest: 0.9, flinch: 0.2, stagger: 0.9, kick: 0.6, stops: 0,
  },
  // The boss; its attacks are in `marionette-acts.ts`.
  marionette: { ...PLAIN, radius: 0.6, weakRadius: 0.34, faces: 0, health: 1800, speed: 2.4, rise: 3, windup: 0.9, kick: 0, stops: 0 },
};
/** The Pursuer's other rules: iron in front, a slam when he is close, and a long kneel after a charge that missed. */
export const PURSUER = { front: 0.4, close: 3, raise: 0.8, slam: 0.35, hurts: [0.12, 0.2], slamReach: 2.6, slamAhead: 1.3, kneel: 2.5 } as const;
export const RING = { speed: 9, up: 1.35, radius: 0.55, lasts: 3 } as const;
