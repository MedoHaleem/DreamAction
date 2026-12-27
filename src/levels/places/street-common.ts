import { FOES } from "../foes";
import { bring } from "../play";
import { type Arrival, clamp, flatGap, type Foe, headingTo, moodOf, type Spot, tell, turnTo, type World } from "../world";
import type { Pale } from "./street-pale";
import { type Frame, put, ROPES } from "./street-plan";
import type { SchoolOwn } from "./street-school";
import type { SquareOwn } from "./street-square";
import type { WestOwn } from "./street-west";
import { clearOf, type White } from "./street-white";
import type { YardOwn } from "./street-yard";

/** What all stretches of the erased street share: what the level keeps in mind, who comes out where, and what hangs on ropes. */

/** What a drawn dog is: still chalk, awake, or smudged once nothing can wake it. */
export type Chalk = "drawn" | "awake" | "smudged";
export interface StreetOwn {
  white: White;
  /** Metres from the start up to which the street is painted, for whoever draws it. */
  drawn: number;
  /** Buckets by their place in `BUCKETS`: the bolts that stand for them, or null once they are empty. Two come down first, and then the other two. */
  buckets: (number | null)[];
  hung: boolean;
  /** The same of those over the round square; there are none before the Chair is at its last. */
  pails: (number | null)[];
  chalk: Chalk[];
  /** When the brush, or the chalk, is ready for its next piece. */
  ready: number;
  /** What each Blank was at a step ago, and how much it has filled itself up in the white. */
  brushes: Map<number, { lunges: boolean; aims: string | null; inside: boolean; times: number; got: number; sank: boolean }>;
  /** Where the bolts of a step ago were, by id: where one ends, something may be wiped. */
  flying: Map<number, Spot & { by: number }>;
  fired: number;
  /** Where shots have gone through a sheet that still hangs: metres to the left and up. */
  holes: Record<string, (readonly [side: number, high: number])[]>;
  was: Spot;
  /** Whoever the level itself has called, and has still to find a place for. */
  due: Coming[];
  /** Where each hound was when it last got on, and for how long it has not. */
  strays: Map<number, { x: number; z: number; t: number }>;
  pale: Pale;
  west: WestOwn;
  square: SquareOwn;
  school: SchoolOwn;
  yard: YardOwn;
}
/** Somebody who comes as soon as `w.time` is `at`, to the first of its places that lies before him and not too near. */
export interface Coming {
  who: Arrival["who"];
  beat: string;
  places: readonly Spot[];
  at: number;
  /** It has been heard behind him already. */
  heard: boolean;
}
export type Street = World<StreetOwn>;

/** Nobody comes out nearer to him than this. */
export const ROOM = 5.2;
/** Points of shots that a nightmare of a beat stands, whatever its own health is: enough of them live to do what they came for. */
const STANDS: Readonly<Record<string, Partial<Record<Foe["who"], number>>>> = {
  faceless: { blank: 200 }, cover: { blank: 245 }, dogs: { hound: 125 }, paint: { blank: 275, hound: 110 }, sheets: { blank: 275 },
  chalk: { hound: 70 }, terrace: { blank: 200, hound: 60 },
};
export const say = (w: Street, what: string, at: { x: number; y?: number; z: number }): void => void w.events.push({ kind: "own", what, x: at.x, y: at.y ?? 0, z: at.z });
export const running = (w: Street, beat: string): boolean => w.beats[beat]!.begun !== null && w.beats[beat]!.done === null;
/** Whether a beat is over; and whether somebody of it still lives or is still to come. */
export const isPast = (w: Street, beat: string): boolean => w.beats[beat]!.done !== null;
/** Nobody of a beat is left, and nobody is still to come. */
export const isQuiet = (w: Street, beat: string): boolean => w.beats[beat]!.queue.length === 0 && !w.own.due.some((one) => one.beat === beat) && !w.foes.some((foe) => foe.beat === beat);
export const isWhite = (w: Street, at: { x: number; z: number }): boolean => clearOf(w.own.white, at) < 0;

/** A Blank looks for the white to fill itself up: `clear` tells how many metres a place lies outside it. It heals there by the level's own rule. */
export const blank = { clear: (w: Street, at: Spot): number => clearOf(w.own.white, at) };
export const arrive = (who: Arrival["who"], frame: Frame, side: number, forth: number, more: Partial<Arrival> = {}): Arrival => {
  const { x, z } = put(frame, side, forth);
  return { who, x, z, ...(who === "blank" && { own: blank }), ...more };
};
/** The same for places that are told with their height. */
export const arriveAt = (who: Arrival["who"], { x, y, z }: Spot, more: Partial<Arrival> = {}): Arrival => ({ who, x, z, ...(y !== 0 && { y }), ...(who === "blank" && { own: blank }), ...more });

/** Calls somebody by the level's own reasons, in so many seconds. */
export const callTo = (w: Street, who: Arrival["who"], beat: string, places: readonly Spot[], wait = 0): void => void w.own.due.push({ who, beat, places, at: w.time + wait, heard: false });
export const call = (w: Street, who: Arrival["who"], beat: string, frame: Frame, places: readonly (readonly [side: number, forth: number])[], wait = 0): void => callTo(w, who, beat, places.map(([side, forth]) => put(frame, side, forth)), wait);
export function placeFor({ hero }: Street, places: readonly Spot[]): { at: Spot | undefined; seen: boolean } {
  const free = places.filter((at) => flatGap(at, hero) > ROOM);
  const seen = free.find((at) => Math.abs(turnTo(hero.yaw, headingTo(hero, at))) < 1);
  return { at: seen ?? free[0], seen: seen !== undefined };
}
/** They get up where he can see them; if only the place behind him is free, they are heard first. */
export function comeOut(w: Street): void {
  const { own } = w;
  for (const one of [...own.due]) {
    if (w.time < one.at) continue;
    const { at, seen } = placeFor(w, one.places);
    if (!at) continue;
    if (!seen && !one.heard) {
      [one.heard, one.at] = [true, w.time + 0.8];
      say(w, "growls", at);
      continue;
    }
    own.due.splice(own.due.indexOf(one), 1);
    bring(w, { who: one.who, x: at.x, z: at.z, ...(at.y !== 0 && { y: at.y }), ...(one.who === "blank" && { own: blank }) }, one.beat);
  }
}
/** It is gone from where it was, and gets up elsewhere. */
export function getUp(w: Street, foe: Foe, at: Spot): void {
  Object.assign(foe, { ...at, home: { ...at }, was: { ...at }, vx: 0, vz: 0, kx: 0, kz: 0, lost: 0, heading: headingTo(at, w.hero) });
  moodOf(foe, "rise");
  tell(w, "rise", foe);
}
/** He brings more gifts than the boss was once made for. */
const BOSS_GUARD = 0.75;
/** What the nightmares of the new stretches feel of a shot: a little less, the further he has come. */
const LATER = [1, 1, 1, 0.85, 0.75, 0.75, 0.75, 0.75, 0.75, 0.75, 0.75, 0.75, 0.75, 0.75] as const;
/** What a point of a shot is worth to it. */
export function guardOf(w: Street, { who, beat }: Foe): number {
  if (FOES[who].boss) return BOSS_GUARD;
  const stands = STANDS[beat]?.[who];
  return stands ? FOES[who].tune.health / stands : (LATER[w.part] ?? 1);
}

export function wipe(w: Street, id: string, at: Spot, how: "wiped" | "faded" | "torn" = "wiped"): void {
  if (w.off.has(id)) return;
  w.off.add(id);
  say(w, how, at);
}

/** Lets a bucket down on its rope; the answer is who it is. */
export function rope(w: Street, { x, z }: { x: number; z: number }, y = ROPES, kind = "bucket"): number {
  const id = w.ids++;
  w.bolts.push({ id, kind, by: -1, x, y, z, was: { x, y, z }, vx: 0, vy: 0, vz: 0, r: 0.42, damage: 0, t: 0, lasts: Infinity, weight: 0, homes: 0, health: 1, leaves: null, ghost: true, push: 0 });
  return id;
}
/** Where it hangs just now: it comes down in a second, and then swings a little. False once it has been shot. */
export function swings(w: Street, id: number, at: Spot, i: number, from = ROPES): boolean {
  const bolt = w.bolts.find((one) => one.id === id);
  if (!bolt) return false;
  bolt.y = at.y + (from - at.y) * (1 - clamp(bolt.t / 1.1, 0, 1)) ** 2;
  [bolt.x, bolt.z] = [at.x + Math.sin(w.dream * 1.3 + i * 2) * 0.22, at.z + Math.cos(w.dream * 1.1 + i) * 0.16];
  return true;
}
