import { kindOf } from "../bars";
import { deal, fell } from "../blows";
import { flatGap, type Foe, type FoeName, hurt, passes, type Spot, type World } from "../world";
import type { House } from "./opera";

/** What the rules of all stretches of the opera house have in common. */

export type Opera = World<House>;
export const isDone = (w: Opera, beat: string): boolean => w.beats[beat]!.done !== null;
export const isOn = (w: Opera, beat: string): boolean => w.beats[beat]!.begun !== null && !isDone(w, beat);
export const say = (w: Opera, what: string, { x, y, z }: Spot): void => void w.events.push({ kind: "own", what, x, y, z });

/** The number is over: whoever is still playing falls silent. */
export function reached(w: Opera, beat: string): void {
  if (w.flags.has(beat)) return;
  w.flags.add(beat);
  silence(w, beat);
  say(w, "goal", w.hero);
}
export function silence(w: Opera, beat: string): void {
  w.beats[beat]!.queue.length = 0;
  for (const foe of w.foes.filter((one) => one.beat === beat)) fell(w, foe, false, "away");
}

/** Something amber that can be shot. */
export function tie(w: Opera, at: Spot, kind = "knot", health = 1, r = 0.3): number {
  const id = w.ids++;
  w.bolts.push({ id, kind, by: -1, ...at, was: { ...at }, vx: 0, vy: 0, vz: 0, r, damage: 0, t: 0, lasts: Infinity, weight: 0, homes: 0, health, leaves: null, ghost: true, push: 0 });
  return id;
}
/** A knot: not lit yet, lit, or the seconds since it was shot. */
export type Knot = { bolt: number } | { fell: number } | null;
export const isLit = (knot: Knot | undefined): knot is { bolt: number } => knot !== null && knot !== undefined && "bolt" in knot;
export const isShot = (knot: Knot | undefined): knot is { fell: number } => knot !== null && knot !== undefined && "fell" in knot;
/** Lets a knot go on by a step, and says with `true` that it has been shot just now. */
export function watch(w: Opera, knots: Knot[], i: number, at: Spot, dt: number): boolean {
  const knot = knots[i];
  if (isShot(knot)) knot.fell += dt;
  if (!isLit(knot) || w.bolts.some(({ id }) => id === knot.bolt)) return false;
  knots[i] = { fell: 0 };
  say(w, "knot", at);
  return true;
}
/** Takes a knot away that nobody has shot. */
export function untie(w: Opera, knots: Knot[], i: number): void {
  const knot = knots[i];
  if (isLit(knot)) w.bolts = w.bolts.filter(({ id }) => id !== knot.bolt);
  knots[i] = null;
}

/** Something heavy on its way through the room: it hurts whoever is in it, him or them. */
export function strikeAll(w: Opera, at: Spot, r: number, damage: number, points: number, push: { x: number; z: number }, bowls = false): void {
  const { hero, own } = w;
  if (Math.hypot(hero.x - at.x, hero.z - at.z) < r + 0.32 && at.y - r < hero.y + 1.7 && at.y + r > hero.y && hurt(w, damage, at)) {
    [hero.kx, hero.kz] = [push.x, push.z];
    say(w, "mass-hit", at);
  }
  for (const foe of [...w.foes]) {
    const { tune, boss } = kindOf(foe);
    if (boss || foe.mood === "rise" || foe.mood === "held" || Math.hypot(foe.x - at.x, foe.z - at.z) > r + tune.radius || at.y - r > foe.y + tune.tall || at.y + r < foe.y) continue;
    if (w.dream - (own.struck.get(foe.id) ?? -9) < 1) continue;
    own.struck.set(foe.id, w.dream);
    // Nothing stops a drum that has begun to roll, except something that rolls faster.
    const over = bowls && foe.who === "drum";
    if (over) own.goals.bowled++;
    say(w, "mass-hit", { x: foe.x, y: foe.y + 1, z: foe.z });
    deal(w, foe, "mass", { points: over ? tune.health : points, way: [push.x, 0, push.z], push: Math.hypot(push.x, push.z) });
  }
}

/** Seconds that something takes to fall so far. */
export const fallOf = (high: number): number => Math.sqrt((2 * high) / 18);
export interface Load extends Spot {
  up: number;
  knot: number;
  r: number;
}
export interface Weight {
  bolt: number | null;
  fell: number | null;
}
/** Counterweights whose knots are lit only while somebody stands under them. `lands` says what they do to him. */
export function hangOver<T extends Load>(w: Opera, loads: readonly T[], states: Weight[], whom: Foe | undefined, lit: boolean, dt: number, lands: (load: T) => void): void {
  loads.forEach((load, i) => {
    const state = states[i]!;
    const at = { x: load.x, y: load.y + load.up + load.knot, z: load.z };
    const under = whom !== undefined && flatGap(whom, load) < load.r + kindOf(whom).tune.radius;
    if (state.fell !== null) {
      const before = state.fell;
      state.fell += dt;
      if (!passes(before, dt, fallOf(load.up))) return;
      say(w, "crash", load);
      if (under) lands(load);
    } else if (state.bolt !== null && !w.bolts.some(({ id }) => id === state.bolt)) {
      [state.bolt, state.fell] = [null, 0];
      say(w, "knot", at);
    } else if (state.bolt !== null && !under) {
      w.bolts = w.bolts.filter(({ id }) => id !== state.bolt);
      state.bolt = null;
    } else if (state.bolt === null && under && lit) {
      state.bolt = tie(w, at);
      say(w, "knot-lit", at);
    }
  });
}
export const foeOf = (w: Opera, who: FoeName, beat: string): Foe | undefined => w.foes.find((foe) => foe.who === who && foe.beat === beat);
