import type { V3 } from "../../../src/arena/banisher";
import type { Cast } from "../../../src/arena/cards";

/** What a spell may know when it is drawn. */
export interface SpellScene {
  hero: { x: number; z: number; yaw: number };
  /** The open palm of the hand he plays cards with. */
  palm: V3;
  /** Where his chest has taken him: a matrix by columns, from him standing at 0, 0 and facing +z. For what he wears. */
  chest?: ArrayLike<number>;
  eye: V3;
  /** Seconds on the clock that never slows, and since the last picture; 0 while the fight is paused. */
  clock: number;
  dt: number;
  /** How fast time goes for the nightmares, 0..1. */
  pace: number;
  /** For Embrace: the one in the arms, from the floor to its top, and how wide it is. Null once it has burst. */
  held: { x: number; z: number; height: number; radius: number } | null;
  /** True when the player owns the upgrade for this spell. */
  upgraded?: boolean;
  /** Actual duration when upgraded (e.g. 9s for Sight/Blanket), so animation curves stretch cleanly without vanishing early. */
  duration?: number;
  /** For Upgraded Guardian Angel: chain lightning arcs in the spell's local Y frame. */
  chains?: readonly { from: V3; to: V3; hop: number }[];
  /** For Upgraded Embrace: secondary target held simultaneously by ghostly twin arms. */
  extraHeld?: { x: number; z: number; height: number; radius: number } | null;
  /** For Upgraded Stand Tall: lingering golden sanctuary ring (in the spell's local Y frame). */
  sanctuary?: { x: number; z: number; t: number; lasts: number; radius: number } | null;
  /** For Upgraded Weighted Blanket: `scene.clock` timestamp (seconds) of the latest starlight pulse wave. */
  pulseAt?: number;
}

/** Draws one spell from the seconds since it was played. All that happens is in the rules (`src/arena/spells.ts`, `src/levels/cards.ts`); here it is only seen. */
export interface SpellView {
  /** Called for every picture; `cast` is null while it is not at work. */
  show(cast: Cast | null, scene: SpellScene): void;
  /** How far off the floor Embrace lifts the one it holds, in metres. */
  lifts?(t: number): number;
  dispose(): void;
}
