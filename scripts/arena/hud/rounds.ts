import type { WeaponName } from "../../../src/arena/weapons";

/** What the rack of ammunition knows, from what the rules say in every picture. Nothing here is drawn. */

export interface Round {
  full: boolean;
  /** Seconds since it was fired or loaded. */
  since: number;
}
export interface Held {
  weapon: WeaponName;
  upgraded: boolean;
  shots: number;
  most: number;
  /** How far the loading has come, 0..1, or null. */
  loading: number | null;
}
export interface Rack {
  weapon: WeaponName | null;
  upgraded: boolean;
  rounds: Round[];
  /** Seconds since this weapon came up. */
  up: number;
}
export const createRack = (): Rack => ({ weapon: null, upgraded: false, rounds: [], up: 0 });

/** Brings the rack up to date and answers which rounds were fired just now and which were loaded. Another weapon only shows what it has. */
export function follow(rack: Rack, { weapon, upgraded, shots, most }: Held, dt: number): { fired: number[]; loaded: number[] } {
  const news = { fired: [] as number[], loaded: [] as number[] };
  rack.up += dt;
  if (rack.weapon !== weapon || rack.upgraded !== upgraded || rack.rounds.length !== most) {
    Object.assign(rack, { weapon, upgraded, up: 0, rounds: Array.from({ length: most }, (_, i) => ({ full: i < shots, since: 99 })) });
    return news;
  }
  rack.rounds.forEach((round, i) => {
    round.since += dt;
    const full = i < shots;
    if (full === round.full) return;
    [round.full, round.since] = [full, 0];
    (full ? news.loaded : news.fired).push(i);
  });
  return news;
}

/** How far round `i` has slid in while he loads, 0..1. They come one after another, and those he still has stay. */
export function arrives(i: number, held: Held): number {
  if (held.loading === null || i < held.shots) return 0;
  const [turn, count] = [i - held.shots, held.most - held.shots];
  // The last one lies in its place a moment before the weapon is ready.
  const start = (turn / count) * 0.72;
  return Math.max(0, Math.min(1, (held.loading - start) / 0.2));
}
