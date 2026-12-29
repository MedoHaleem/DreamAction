import { noThirdCards, type ThirdCards } from "./third-cards-state";
import type { Banisher, CastUp, Spot } from "./world";

/** What a world remembers of the second six cards, which can take the place of the first six. Their rules are in `new-cards.ts`. */

/** One golden double. Whoever is fooled takes `body` for him: it has his shape, and a health of its own. */
export interface Double {
  body: Banisher;
  /** Seconds since it burst, or null while it walks. */
  ended: number | null;
  /** Dangers on the floor that have hurt it already. */
  burnt: number[];
}
export interface WalkerUp extends CastUp {
  lasts: number;
  doubles: Double[];
  /** Those who have seen through it. */
  awake: number[];
  /** Shots he had fired when it was last looked at. */
  fired: number;
}
export interface MoonUp extends CastUp {
  lasts: number;
  /** Where he comes out. `x`, `y` and `z` are where he went in. */
  to: Spot;
  landed: boolean;
  /** Full Moon: the way back is still open. */
  open: boolean;
}
export interface ThreadUp extends CastUp {
  lasts: number;
  ids: number[];
  /** What they have been dealt since the last step, and who of them has fallen: the others feel it in the next one. */
  owed: { from: number; points: number }[];
  fallen: number[];
}
export interface CatcherUp extends CastUp {
  lasts: number;
  wide: number;
  /** How many more it can catch. */
  left: number;
  /** Web of Dawn: when it last threw each of them back, on his own clock. */
  shoved: Record<number, number>;
}
/** A bolt that flies back. */
export interface Flung extends Spot {
  id: number;
  was: Spot;
  vx: number;
  vy: number;
  vz: number;
  t: number;
  damage: number;
  /** Whom it is after. */
  to: number;
}
export interface LampUp extends CastUp {
  lasts: number;
  reach: number;
  beams: number;
  /** Where its first beam points now. */
  turn: number;
  /** When the light last passed each of them, on his own clock. */
  touched: Record<number, number>;
}
export interface Runner {
  /** Seconds after the card was played at which it sets off, and metres it has come. */
  after: number;
  far: number;
  /** Metres to the left of the middle of the lane. */
  aside: number;
  ram: boolean;
  hit: number[];
}
export interface SheepUp extends CastUp {
  lasts: number;
  long: number;
  wide: number;
  herd: Runner[];
  /** How often each of them has been counted. */
  counts: Record<number, number>;
}

export interface NewCards extends ThirdCards {
  walker: WalkerUp | null;
  moon: MoonUp | null;
  thread: ThreadUp | null;
  catcher: CatcherUp | null;
  lamp: LampUp | null;
  sheep: SheepUp | null;
  flung: Flung[];
}
export const noNewCards = (): NewCards => ({ walker: null, moon: null, thread: null, catcher: null, lamp: null, sheep: null, flung: [], ...noThirdCards() });
