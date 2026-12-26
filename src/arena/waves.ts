import type { Kind } from "./fight";

/** The run: four waves of nightmares from eight o'clock on, an hour each, and at midnight the Marionette. */

export interface Wave {
  /** Who comes, in this order. */
  comes: readonly Kind[];
  /** How many may be there at once. */
  most: number;
}
const of = (kind: Kind, count: number): Kind[] => Array.from({ length: count }, () => kind);

export const WAVES: readonly Wave[] = [
  { comes: of("intruder", 8), most: 3 },
  { comes: [...of("intruder", 3), "phone", ...of("intruder", 3), "phone", ...of("intruder", 3), "phone"], most: 5 },
  { comes: [...of("teeth", 5), "phone", ...of("teeth", 4), ...of("intruder", 2), "phone", ...of("teeth", 6), ...of("intruder", 2), "phone"], most: 7 },
  { comes: [...of("intruder", 3), "pursuer", ...of("teeth", 4), "phone", ...of("intruder", 3), "pursuer", ...of("teeth", 2), "phone", ...of("intruder", 2)], most: 6 },
];
/** The hour on the clock when the run begins. */
export const FIRST_HOUR = 8;

/** Seconds: the hour is called, then they come; and the breath after the last of them, with what it gives back. */
export const RUN = { starts: 2.2, rest: 3.2, pause: 0.7, pack: 0.22, heals: 25, stars: 1 } as const;

/**
 * What happens at midnight, in seconds since it began. The clock strikes twelve times, faster and faster, holds its breath
 * and strikes once more; then it opens, and the Marionette is let down out of it. While nobody looks at him, at `stages`,
 * the banisher is set where the fight begins. `rises` is when the boss begins to come down: its own `rise` takes 3 s, and then it hangs there and looks at him until the scene `ends`.
 */
export const MIDNIGHT = {
  strikes: [1.5, 2.4, 3.2, 3.9, 4.5, 5, 5.42, 5.78, 6.1, 6.38, 6.62, 7.6],
  stages: 1.5, opens: 7.6, rises: 8.9, lands: 11.3, ends: 12.5,
  hero: { x: 0, z: -3.4 }, boss: { x: 0, z: 2.6 },
} as const;

export type RunPhase = "starts" | "fight" | "rest" | "midnight" | "boss";
export interface Run {
  /** 0 for the first; as many as there are waves once they are over. */
  wave: number;
  phase: RunPhase;
  /** Seconds in this phase. */
  t: number;
  /** Who is still to come, and when the next may. */
  queue: Kind[];
  next: number;
  /** How many of this wave have fallen. */
  fell: number;
}

export const createWave = (wave: number): Run => ({ wave, phase: wave < WAVES.length ? "starts" : "midnight", t: 0, queue: [...(WAVES[wave]?.comes ?? [])], next: 0, fell: 0 });

/** What the clock shows, 8 to 12: its short hand goes on by an hour with every wave, and its long hand once around. It only reaches twelve at midnight. */
export function hourOf({ wave, phase, fell }: Run): number {
  if (phase === "boss" || wave >= WAVES.length) return 12;
  const done = phase === "midnight" || phase === "rest" ? 1 : fell / WAVES[wave]!.comes.length;
  return Math.min(FIRST_HOUR + wave + done, FIRST_HOUR + WAVES.length - 1 / 12);
}
