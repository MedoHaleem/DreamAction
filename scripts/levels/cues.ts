import type { Kit } from "./things";

/**
 * The clock of an act. A nightmare is drawn picture by picture, and what is heard and seen of its acts belongs to seconds
 * between two of them. Here is remembered how far each was in the last picture, so that every such second comes once:
 * also when an act begins again, when one is joined in the middle, and when a picture takes long.
 */

/** Heard as an act reaches that second. */
export type Cue = readonly [second: number, sound: string, loud: number, pace: number];
export type Cues = Readonly<Record<string, readonly Cue[]>>;

/** Rules and pictures do not run in step: an act that seems to go back by less than this still goes on. */
const JITTERS = 0.05;
/** Whoever is found further on in a new act than this, and than a picture takes, has not begun it now but goes on with it. */
const JOINS = 0.2;

/** Whether it still does what it did, or has begun something: another act, or the same one again. `t` is null for what goes round and round. */
export const goesOn = (last: { act: string; t: number } | undefined, act: string, t: number | null): boolean => last?.act === act && (t === null || t >= last.t - JITTERS);

/** What of an act lies between the last picture and this one. */
export interface Stretch<Own> {
  /** Seconds in the act. `from` lies before 0 as it begins, so that what is due at 0 comes as well. */
  from: number;
  now: number;
  /** Whether it was at the same act in the last picture, and whether it was there at all. */
  goes: boolean;
  known: boolean;
  /** Whether that second is reached in this picture. With `round`, an act that repeats itself so often, `ahead` seconds further on. */
  passes(second: number, round?: number, ahead?: number): boolean;
  /** What a creature notes for its next picture: steps, ticks. It is kept for as long as it is there. */
  own: Partial<Own>;
}
export function stretchOf<Own>(from: number, now: number, goes = true, known = goes, own: Partial<Own> = {}): Stretch<Own> {
  return { from, now, goes, known, own, passes: (second, round = Infinity, ahead = 0) => (round === Infinity ? from < second && now >= second : (from + ahead) % round < second && (now + ahead) % round >= second) };
}

export interface Acts<Own> {
  /** One picture of one of them: plays what is due, and says what lies in it. */
  hear(foe: { id: number; x: number; y: number; z: number }, act: string, t: number | null, dt: number, how?: {
    /** The name its cues have, when it is not the act's. */
    as?: string;
    /** For an act that waits: its cues come again after so many seconds. */
    round?: number;
    /** How much faster one cue sounds this time. */
    pace?(second: number, now: number): number;
  }): Stretch<Own>;
  /** The cues of whoever is no nightmare any more, as while it falls. */
  play(act: string, at: { x: number; y: number; z: number }, stretch: Pick<Stretch<Own>, "passes" | "now">): void;
  /** Forgets everybody but these; `leaves` is told of each. */
  keep(here: readonly { id: number }[], leaves?: (id: number) => void): void;
  /** What it noted in the last picture. */
  ownOf(id: number): Partial<Own>;
}

export function createActs<Own = object>(sound: Kit["sound"], cues: Cues): Acts<Own> {
  const last = new Map<number, { act: string; t: number; own: Partial<Own> }>();
  return {
    hear(foe, act, t, dt, { as = act, round, pace } = {}) {
      const before = last.get(foe.id);
      const goes = goesOn(before, act, t);
      const now = t ?? (goes ? before!.t : 0) + dt;
      const stretch = stretchOf(goes ? before!.t : now > dt + JOINS ? now - dt : -1e-3, now, goes, before !== undefined, before?.own);
      last.set(foe.id, { act, t: now, own: stretch.own });
      for (const [second, name, loud, fast] of cues[as] ?? []) if (stretch.passes(second, round)) sound(name, foe, loud, fast * (pace?.(second, now) ?? 1));
      return stretch;
    },
    play(act, at, { passes }) {
      for (const [second, name, loud, pace] of cues[act] ?? []) if (passes(second)) sound(name, at, loud, pace);
    },
    keep(here, leaves) {
      for (const id of last.keys()) if (!here.some((foe) => foe.id === id)) {
        last.delete(id);
        leaves?.(id);
      }
    },
    ownOf: (id) => last.get(id)?.own ?? {},
  };
}
