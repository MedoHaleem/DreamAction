import type { World } from "../../../src/levels/world";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";

/** What the scene in which he meets the Leviathan asks of rain, river and lamps. Without the scene nobody asks, and the storm does as it likes. */
export interface Weather {
  /** The second on the rain's own clock: while it stands still the drops hang in the air, and `hangs` rounds them, 0..1. */
  falls: number;
  hangs: number;
  /** The way the rain goes when it does not fall as usual. */
  wind?: Vec3;
  /** By how many metres the river has sunk wherever it has drawn back: behind `front`, which is a z. And by how much more it heaves. */
  low: number;
  front: number;
  swell: number;
  /** How much of its foam is gone, 0..1: a river without wind is black glass. */
  still: number;
  /** How far the coils that stand beside the landing in the fight are out of the water, 0..1. */
  coils: number;
  /** How bright one of the lamps on and before the landing still is, 0..1. */
  burns(x: number, z: number): number;
}
export const staging: { at: ((second: number) => Weather) | null } = { at: null };
export const weatherIn = (w: World): Weather | null => (w.meet && staging.at ? staging.at(w.meet.t) : null);
/** From here on the lamps are the scene's. */
export const HIS_LAMPS = { from: 55, to: 95 } as const;
