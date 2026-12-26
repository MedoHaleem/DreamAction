import type { BossOwn } from "../boss";
import type { Foe, World } from "../world";

/** What Silent Scream keeps in mind, in both of her forms. */
export interface Voice extends BossOwn {
  /** How often each phrase has sounded. */
  heard: Record<string, number>;
  /** Seconds until something of hers reaches him, or null. */
  due: number | null;
  /** Where she aims: the mark of a crossed chord, or where she comes down. */
  cross: { x: number; y: number; z: number; heading: number };
  /** A mark on her last bar was reached: the whole orchestra answers next. */
  calls: boolean;
  /** Whether the echo of the crossed chord is still to come; null outside of it. */
  flare: boolean | null;
}

export function silence(w: World, foe: Foe): void {
  w.zones = w.zones.filter((zone) => zone.by !== foe.id);
  w.bolts = w.bolts.filter((bolt) => bolt.by !== foe.id);
  w.hero.bound = 0;
}
