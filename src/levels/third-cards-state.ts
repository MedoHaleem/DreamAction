import type { Walker } from "./ground";
import type { CastUp, Spot } from "./world";

/** What a world remembers of the six cards that came last, the third choice on every key. Their rules are in `third-cards.ts`. */

/** Where he stood a while ago, and how he was. On something that moves it is kept in that thing's own metres. */
export interface Footstep extends Spot {
  /** On his own clock. */
  at: number;
  health: number;
  mover?: string;
}
/** It stays for as long as he has to wait for the next one. */
export interface MinutesUp extends CastUp {
  lasts: number;
  /** The way he goes back, from where he was to where he comes out. */
  path: Spot[];
  /** The health he has again there. */
  health: number;
  landed: boolean;
}
export interface Crane extends Spot {
  was: Spot;
  /** `rings`: with him; `dives`: at somebody; `returns`: back to him; `gone`: it has done what it could. */
  does: "rings" | "dives" | "returns" | "gone";
  /** Seconds it has been doing so. */
  t: number;
  /** How often it can still dive, and at whom it does. */
  left: number;
  to: number;
}
export interface CranesUp extends CastUp {
  lasts: number;
  flock: Crane[];
  /** When one last struck each of them. */
  struck: Record<number, number>;
}
export interface WishUp extends CastUp {
  lasts: number;
  /** Whom it is meant for. `x`, `y` and `z` are where it comes down. */
  to: number;
  landed: boolean;
  /** Three Wishes: where the two small ones come down, and when. */
  small: (Spot & { at: number })[];
}
/** One that hangs on the kite. */
export interface Lifted {
  id: number;
  /** Where it would stand, and how high above that it is held. */
  base: Walker;
  high: number;
}
export interface KiteUp extends CastUp {
  lasts: number;
  held: Lifted[];
}
export interface MilkUp extends CastUp {
  lasts: number;
  radius: number;
  /** Seconds for which a blow has stopped it. */
  still: number;
}
export interface MusicboxUp extends CastUp {
  lasts: number;
  radius: number;
  /** Who dances, and with how much health each of them stops. */
  dancers: Record<number, number>;
  /** Who has stopped, and who never began: a boss, and whoever does not reel. */
  stopped: number[];
  slowed: number[];
}

export interface ThirdCards {
  minutes: MinutesUp | null;
  cranes: CranesUp | null;
  wish: WishUp | null;
  kite: KiteUp | null;
  milk: MilkUp | null;
  musicbox: MusicboxUp | null;
  /** His last few seconds, the oldest first; kept only while he holds Five More Minutes. */
  footsteps: Footstep[];
}
export const noThirdCards = (): ThirdCards => ({ minutes: null, cranes: null, wish: null, kite: null, milk: null, musicbox: null, footsteps: [] });
