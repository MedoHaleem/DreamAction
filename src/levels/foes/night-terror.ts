import type { Doing } from "../../arena/shape";
import { kindOf } from "../bars";
import { deal } from "../blows";
import { isAloft } from "../hits";
import { gapTo, go } from "../minds";
import { type Blow, chance, type Foe, type FoeTune, flatGap, headingTo, hurt, moodOf, sees, shove, type Spot, turnTo, type World } from "../world";

/**
 * What the Night Terrors have in common. Each lays its weak spot bare as it gathers for its blow: whoever hits it there in that
 * moment breaks it, and it lies open for a while and does harm to its own kind instead of to him.
 */

export interface Terror {
  /** It was hit where it breaks, and has not answered to it yet. */
  cracked: boolean;
  /** Seconds since it broke, or null while it is whole. */
  down: number | null;
}
export const whole = (): Terror => ({ cracked: false, down: null });

interface Breaking {
  /** Seconds it lies open. */
  lasts: number;
  /** As it breaks. */
  breaks?(w: World, foe: Foe): void;
  /** In every step while it is broken; it stands still unless this moves it. */
  writhes?(w: World, foe: Foe, dt: number, t: number): void;
}

/** Whether it gathers for a blow, or is in it and has not struck yet. `from` leaves out the first seconds of the warning. */
export const isOpen = (foe: Foe, from = 0): boolean => (foe.mood === "windup" && foe.t >= from) || (foe.mood === "lunge" && !foe.struck);
/** For `takes`: notes a hit that breaks it. */
export function cracks(foe: Foe<Terror>, { weak }: Blow, from = 0): void {
  if (weak && foe.own.down === null && isOpen(foe, from)) foe.own.cracked = true;
}
/** For `think`: whether it is broken in this step, and has nothing else in mind. */
export function isBroken(w: World, foe: Foe<Terror>, dt: number, { lasts, breaks, writhes }: Breaking): boolean {
  const { own } = foe;
  if (own.cracked) {
    [own.cracked, own.down] = [false, 0];
    w.events.push({ kind: "own", what: `${foe.who} breaks`, x: foe.x, y: foe.y + 1, z: foe.z });
    breaks?.(w, foe);
  } else if (own.down !== null) own.down += dt;
  if (own.down === null) return false;
  if (own.down >= lasts) {
    own.down = null;
    moodOf(foe, "chase");
    return false;
  }
  // Whatever else strikes it now, it goes on lying there.
  if (foe.mood !== "stagger") moodOf(foe, "stagger");
  [foe.vx, foe.vz] = [0, 0];
  writhes?.(w, foe, dt, own.down);
  return true;
}

/** Hurts and throws the other nightmares about a place. `met` keeps those that have had their share. */
export function rupture(w: World, foe: Foe, at: Spot, radius: number, points: number, push: number, met?: number[]): void {
  for (const other of [...w.foes]) {
    if (other === foe || other.mood === "held" || isAloft(other) || met?.includes(other.id) || Math.abs(other.y - at.y) > 2.5) continue;
    if (flatGap(at, other) > radius + kindOf(other).tune.radius) continue;
    met?.push(other.id);
    const way = headingTo(at, other);
    deal(w, other, "rupture", { points, way: [Math.sin(way), 0, Math.cos(way)], push });
  }
}

/** For whom something bright or loud goes off beside: it stands dazed for so long, also when it is heavy. No boss does. */
export function stun(foe: Foe, seconds: number): void {
  const { boss, tune } = kindOf(foe);
  if (boss || foe.mood === "held" || foe.mood === "rise") return;
  moodOf(foe, "stagger");
  foe.t = Math.min(0, tune.stagger - seconds);
}

/** Broken ones that lose their head: they run blindly, turn at every beat of `every` seconds, and strike whoever of their own kind is near. */
export interface Thrash {
  every: number;
  /** Seconds after which it runs no more. */
  until: number;
  reach: number;
  points: number;
  push: number;
  speed: number;
}
export function thrash(w: World, foe: Foe, dt: number, t: number, { every, until, reach, points, push, speed }: Thrash): void {
  if (t > until) return;
  if (Math.floor(t / every) !== Math.floor((t - dt) / every)) {
    foe.heading += (chance(w) - 0.5) * 3.4;
    rupture(w, foe, foe, reach, points, push);
  }
  if (t > 0.3) go(foe, foe.heading, 1, 0, speed * Math.abs(Math.sin((t * Math.PI) / every)));
}

/** Whether he stands before it, within `half` radians of where it looks, not too far off and behind nothing. */
export function isBefore(w: World, foe: Foe, reach: number, half: number): boolean {
  const gap = gapTo(w, foe);
  return gap < reach && Math.abs(turnTo(foe.heading, headingTo(foe, w.hero))) < half + Math.min(0.5, 0.3 / gap) && Math.abs(w.hero.y - foe.y) < 1.9 && sees(w, foe, w.hero);
}

/** Half as wide as the strip of floor that a leap covers, and how far it goes: what is drawn as its warning. */
export const LEAP_HALF = 0.75;
export const leapOf = ({ lungeSpeed, lunge, reach }: FoeTune): number => lungeSpeed * lunge + reach - 0.3;
/** One step of a leap that ends short of him. The answer says whether it caught him in this step: whoever stands beside its strip is safe. */
export function leapsOn(w: World, foe: Foe, push = 0): boolean {
  const { tune } = kindOf(foe);
  const gap = gapTo(w, foe);
  go(foe, foe.heading, gap > tune.stops ? 1 : 0, 0, tune.lungeSpeed);
  const beside = Math.abs(Math.sin(turnTo(foe.heading, headingTo(foe, w.hero)))) * gap;
  const caught = !foe.struck && gap < tune.reach && beside < LEAP_HALF + 0.3 && Math.abs(w.hero.y - foe.y) < 1.4 && hurt(w, tune.damage, foe, push);
  if (caught) foe.struck = true;
  if (foe.t >= tune.lunge) rests(foe);
  return caught;
}
/** One step of a blow from where it stands: true in the step that reaches second `at`. */
export function strikesAt(foe: Foe, at: number): boolean {
  const now = !foe.struck && foe.t >= at;
  if (now) foe.struck = true;
  if (foe.t >= kindOf(foe).tune.lunge) rests(foe);
  else [foe.vx, foe.vz] = [0, 0];
  return now;
}
/** Brings him so near, over the ground between: a push wears off by half in 0.09 s, and so carries him 0.13 m for every metre a second. */
export function haul(w: World, foe: Foe, nearTo: number): void {
  shove(w, foe, -Math.max(0, gapTo(w, foe) - nearTo) / 0.13);
}
function rests(foe: Foe): void {
  foe.rests = kindOf(foe).tune.rest;
  moodOf(foe, "rest");
}

/** Seconds until its blow falls, `at` seconds into it. */
export const dangerOf = (windup: number, at: number) => (foe: Foe): number | null => (foe.mood === "windup" ? windup + at - foe.t : foe.mood === "lunge" && !foe.struck ? at - foe.t : null);

/** The act of its mood: `gait` while it goes, `strike` for its blow. */
export function doingOf(foe: Foe<Terror>, gait: string, strike: string): Doing {
  const { mood, t, pace, own } = foe;
  if (own.down !== null) return { act: "broken", t: own.down };
  if (mood === "held" || mood === "chase") return { act: mood === "chase" && Math.hypot(pace.ahead, pace.left) > 0.25 ? gait : "idle", t: null };
  return { act: mood === "lunge" ? strike : mood, t };
}
