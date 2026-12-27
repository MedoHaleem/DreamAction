import type { NeighbourId } from "../../game/campaign/nights";
import type { AmbienceMix } from "../ambience";
import type { Footstep } from "./town/hearing";

/**
 * How the banisher stands with somebody: `later` while their act is still closed, `waiting` before the first talk,
 * `agreed` once he may enter their dream, `rests` when it is won.
 */
export type Standing = "later" | "waiting" | "agreed" | "rests";

export interface TownState {
  people: Record<NeighbourId, Standing>;
  /** 0 is deep night, 1 the last hour before sunrise. */
  dawn: number;
  /** Share of the lights across the river that are still on, besides the one in his own window. */
  awake: number;
  /** Whether that one still burns. */
  lamp: boolean;
}

/**
 * The walkable 3D town as the campaign screen sees it. Dialogue, saves and
 * dreams stay outside; the town only reports who the player wants to talk to.
 */
export interface TownStage {
  /**
   * Show the town and let the player walk. `beside` places the hero next to somebody, wherever their stroll has
   * them, and null takes him back to where the night began. With `hold` that person still looks as they did before
   * their night was won, until `settle()`.
   */
  resume(state: TownState, options?: { beside?: NeighbourId | null; hold?: boolean }): void;
  /** The moment in the talk when somebody's place in town changes for good. Only Mariam and Kamal have such a change; others ignore it. */
  settle(who: NeighbourId): void;
  /** Stop drawing and ignore input while another screen is up. */
  suspend(): void;
  /** Close-up on somebody while a conversation runs; null gives walking back. */
  focus(who: NeighbourId | null): void;
  /** Whose mouth moves while a line is being written out. */
  speak(who: NeighbourId | "banisher" | null): void;
  /**
   * Plays the scene by the river wall instead of the street: the shot with this number, from 0, or the closing
   * picture for any number past the last. Each call cuts to its shot; `resume()` gives the street back.
   */
  playRiver(shot: number): void;
  /**
   * Shows what a neighbour sees in their sleep while they tell it: the shot for this line of the answer, counted
   * from 0. The talk waits behind it, and null gives it back as it was.
   */
  playDream(who: NeighbourId, line: number | null): void;
  /** Eyes close and the picture winds up; resolves when it is dark, or at once if the town is not moving. */
  fallAsleep(): Promise<void>;
  dispose(): void;
}

export interface TownStageOptions {
  /** Element that receives the canvas and the walking controls. */
  root: HTMLElement;
  onTalk(who: NeighbourId): void;
  /** The graphics card gave up on the town; it has to be disposed of. */
  onLost?(): void;
  /** One foot landed: his own, or with `away` that of somebody near by. */
  onStep?(step: Footstep): void;
  /** What the player hears where they stand, a few times a second. */
  onHear?(mix: AmbienceMix): void;
  /** The player walks up to somebody whose night is `waiting`, `agreed` or won. `side` is -1 left to 1 right. */
  onApproach?(who: NeighbourId, side: number): void;
}

/** Resolves to null when this device cannot draw the town; the notebook is used instead. */
export type TownStageFactory = (options: TownStageOptions) => Promise<TownStage | null>;
