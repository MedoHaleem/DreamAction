import { kindOf } from "../bars";
import { deal } from "../blows";
import type { Spot, World } from "../world";
import type { AboveOwn } from "./midnight-above";
import type { UnderOwn } from "./midnight-under";
import type { WestOwn } from "./midnight-west";

/** What the rules of the Puppet Causeway keep in mind, and what all of them do. */

export interface MidnightOwn {
  /** Which phase of the arena finale we are in. */
  phase: "before" | "midnight" | "boss" | "won";
  /** Seconds elapsed in the Midnight cutscene (`0..MIDNIGHT.ends`). */
  sceneT: number;
  /** Number of midnight bell strokes already sounded (0..12). */
  struck: number;
  /** Last integer hour struck while approaching (8..11). */
  hour: number;
  /** True once `MIDNIGHT.staged` placed the banisher at `MIDNIGHT.hero`. */
  stagedHero: boolean;
  /** True once the Marionette has been summoned. */
  summoned: boolean;
  /** True after a skip request from the page (Space/Enter). */
  skipAsked: boolean;
  /** When a toy last struck a nightmare, by its number. */
  knocked: Map<number, number>;
  /** Who stands in a limelight. */
  lit: Set<number>;
  /** Seconds for which the boxes on the bench have been cranked. */
  jacks: number;
  /** Which of them are jammed, and what stands for their cranks while they can be shot. */
  jammed: boolean[];
  cranks: Target[];
  /** Latches that have sprung, from where the last one was struck and when, and seconds until the next nightmare comes down the bridge. */
  latches: number;
  sprung: { from: Spot; at: number } | null;
  lures: number;
  /** Seconds for which he has leant against the first domino. */
  leans: number;
  /** Volleys that each paper screen has taken. */
  torn: Record<string, number>;
  /** Shots he had fired when the screens last looked. */
  fired: number;
  /** How far the carousel has turned, and how fast it does, in radians; below 0 it runs backwards. */
  turned: number;
  gallop: number;
  /** Seconds for which he has stood on the hand, and since it set off; null before. `halt` is how long it still stops for breath. */
  boards: number;
  ride: number | null;
  halt: number;
  /** Seconds since the first domino was pushed; null before. */
  falling: number | null;
  west: WestOwn;
  under: UnderOwn;
  above: AboveOwn;
}
export type Midnight = World<MidnightOwn>;

export const isDone = (w: Midnight, beat: string): boolean => w.beats[beat]!.done !== null;
export const isOn = (w: Midnight, beat: string): boolean => w.beats[beat]!.begun !== null && !isDone(w, beat);
export const say = (w: Midnight, what: string, { x, y, z }: Spot): void => void w.events.push({ kind: "own", what, x, y, z });

/** What a toy does to a nightmare in its way, at most once in `each` seconds. The answer says whom it met. */
export function strikeFoes(w: Midnight, meets: (foe: World["foes"][number]) => boolean, points: number, push: { x: number; z: number }, what: string, each = 0.9): World["foes"] {
  const met: World["foes"] = [];
  for (const foe of [...w.foes]) {
    if (kindOf(foe).boss || foe.mood === "rise" || foe.mood === "held" || !meets(foe) || w.dream - (w.own.knocked.get(foe.id) ?? -9) < each) continue;
    w.own.knocked.set(foe.id, w.dream);
    met.push(foe);
    say(w, what, { x: foe.x, y: foe.y + 1, z: foe.z });
    deal(w, foe, "mass", { points, way: [push.x, 0, push.z], push: Math.hypot(push.x, push.z) });
  }
  return met;
}

/** Something that can be shot like what flies: the number of what stands for it in the air, or null while it cannot. It has to hang where he cannot touch it. */
export type Target = number | null;
/** Puts it there, moves it along or takes it away. `shot` is true in the step after somebody has shot it. */
export function stepTarget(w: Midnight, target: Target, there: boolean, at: Spot, own: { kind: string; r: number; health: number }): { target: Target; shot: boolean } {
  const mine = target === null ? undefined : w.bolts.find(({ id }) => id === target);
  if (target !== null && !mine) return { target: null, shot: true };
  if (mine && !there) {
    w.bolts.splice(w.bolts.indexOf(mine), 1);
    return { target: null, shot: false };
  }
  if (mine) Object.assign(mine, { was: { x: mine.x, y: mine.y, z: mine.z }, x: at.x, y: at.y, z: at.z });
  if (mine || !there) return { target, shot: false };
  const id = w.ids++;
  w.bolts.push({ ...own, x: at.x, y: at.y, z: at.z, was: { x: at.x, y: at.y, z: at.z }, id, by: -1, vx: 0, vy: 0, vz: 0, damage: 0, t: 0, lasts: Infinity, weight: 0, homes: 0, leaves: null, ghost: true, push: 0 });
  return { target: id, shot: false };
}

/** Lets the next of a beat in that has waited for a rule: `after` is then now. */
export function letIn(w: Midnight, beat: string, count = 1): void {
  const { queue } = w.beats[beat]!;
  for (let i = 0; i < Math.min(count, queue.length); i++) queue[i] = { ...queue[i]!, after: 0 };
}
/** Seconds after which nobody comes: until a rule lets them in. */
export const HELD = 9999;
/** What a nightmare feels of every shot, by the part in which it comes: he brings up to six gifts to the last of them. Mixtures and overlapping waves come first; this comes last. */
const HARDENS = [1, 1, 1, 0.9, 0.85, 0.8, 0.8, 0.75, 0.75, 0.75, 0.75, 0.75, 0.75, 1] as const;
export function harden(w: Midnight): void {
  const share = HARDENS[w.part] ?? 1;
  if (share < 1) for (const foe of w.foes) if (!kindOf(foe).boss) foe.guard ??= share;
}
/** Whoever stands in the light feels every shot so many times. */
export const LIT = 2;
export function shine(w: Midnight, at: { x: number; z: number } | null, r: number): void {
  const { lit } = w.own;
  for (const foe of w.foes) {
    if (kindOf(foe).boss) continue;
    if (at && Math.hypot(foe.x - at.x, foe.z - at.z) < r + kindOf(foe).tune.radius * 0.5) {
      if (!lit.has(foe.id)) say(w, "limelit", foe);
      lit.add(foe.id);
      foe.guard = LIT;
    } else if (lit.delete(foe.id)) delete foe.guard;
  }
}
