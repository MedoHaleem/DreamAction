import { kindOf } from "../bars";
import { fell } from "../blows";
import { clamp, flatGap, headingTo, isClear, type Orders, passes, pathAt, type Spot, STEP, turnTo, type World } from "../world";
import type { House } from "./opera";
import { FLATS, HOUSE, HUNG, LIFT, round, S, TARGETS, WHIRL, WINGS } from "./opera-plan";

/**
 * What a number of the programme is over with, where that is not simply its last player: a weight that falls, a bar that
 * is reached, a floor that has come down or gone round, glass and bellows that are shot to pieces.
 */
type Opera = World<House>;
export interface Goals {
  /** Of each target of a number, in the order of the plan: its bolt, or the seconds since it broke. */
  targets: Record<string, ({ bolt: number } | { gone: number })[]>;
  /** Drums that the thunder has bowled over. */
  bowled: number;
  /** Seconds for which he has stood on the turning floor, and in the wings under the call light. */
  turned: number;
  stood: number;
  /** Seconds since the scenery of the canon sank again, as only the last two were left; null before. */
  sunk: number | null;
}
export const goals = (): Goals => ({ targets: {}, bowled: 0, turned: 0, stood: 0, sunk: null });

/** How many drums must be bowled over, and the metre at which the harps are behind him. */
export const BOWLS = 2;
export const PAST = S.ring + (219 - 180) * (Math.PI / 180) * HOUSE.mid;
/** Seconds for which the great chandelier only groans. */
export const GROANS = 4.5;

const isOn = (w: Opera, beat: string): boolean => w.beats[beat]!.begun !== null && w.beats[beat]!.done === null;
const say = (w: Opera, what: string, { x, y, z }: Spot): void => void w.events.push({ kind: "own", what, x, y, z });
/** The number is over: whoever is still playing falls silent. */
function reached(w: Opera, beat: string): void {
  if (w.flags.has(beat)) return;
  w.flags.add(beat);
  silence(w, beat);
  say(w, "goal", w.hero);
}
function silence(w: Opera, beat: string): void {
  w.beats[beat]!.queue.length = 0;
  for (const foe of w.foes.filter((one) => one.beat === beat)) fell(w, foe, false, "away");
}

/** Something amber that can be shot. */
export function tie(w: Opera, at: Spot, kind = "knot", health = 1, r = 0.3): number {
  const id = w.ids++;
  w.bolts.push({ id, kind, by: -1, ...at, was: { ...at }, vx: 0, vy: 0, vz: 0, r, damage: 0, t: 0, lasts: Infinity, weight: 0, homes: 0, health, leaves: null, ghost: true, push: 0 });
  return id;
}
function playTargets(w: Opera, beat: keyof typeof TARGETS, dt: number): void {
  const { kind, health, r, at: spots } = TARGETS[beat];
  const own = w.own.goals.targets;
  if (!own[beat]) {
    if (!isOn(w, beat)) return;
    own[beat] = spots.map((spot) => ({ bolt: tie(w, spot, kind, health, r) }));
  }
  own[beat]!.forEach((state, i) => {
    if ("gone" in state) return void (state.gone += dt);
    if (w.bolts.some(({ id }) => id === state.bolt)) return;
    own[beat]![i] = { gone: 0 };
    say(w, `${kind}-breaks`, spots[i]!);
  });
  if (isOn(w, beat) && own[beat]!.every((state) => "gone" in state)) reached(w, beat);
}

export function playGoals(w: Opera, dt: number): void {
  const own = w.own.goals;
  for (const { beat, id } of HUNG) {
    if (!["tempo", "fortissimo"].includes(beat) || !isOn(w, beat)) continue;
    const state = w.own.hung[HUNG.findIndex((thing) => thing.id === id)];
    // The crash itself strikes first; then the number is over.
    if (state && "fell" in state && state.fell > 0.95) reached(w, beat);
  }
  if (isOn(w, "strings") && w.s >= PAST) reached(w, "strings");
  if (isOn(w, "crossbeat") && (w.own.lift ?? 0) >= LIFT.seconds) reached(w, "crossbeat");
  if (isOn(w, "countertime")) {
    const { queue } = w.beats.countertime!;
    if (own.bowled >= BOWLS || (!queue.length && !w.foes.length)) reached(w, "countertime");
  }
  playTargets(w, "mask", dt);
  playTargets(w, "pipes", dt);
  if (isOn(w, "unmasked") && w.hero.on?.mover === "revolve") {
    if (passes(own.turned, dt, WHIRL)) reached(w, "unmasked");
    own.turned += dt;
  }
  if (own.sunk !== null) own.sunk += dt;
  else if (isOn(w, "canon") && w.time - w.beats.canon!.begun! > 3 && !w.beats.canon!.queue.length && w.foes.length <= 2) {
    // Nobody has to look for the last two behind the scenery.
    own.sunk = 0;
    for (const { id } of FLATS) w.off.add(id);
  }
  if (isOn(w, "wings") && !w.flags.has("wings") && flatGap(w.hero, WINGS) < WINGS.r && Math.abs(w.hero.y - WINGS.y) < 1) {
    if (own.stood === 0) say(w, "call", WINGS);
    own.stood += dt;
    if (own.stood >= WINGS.waits) {
      w.flags.add("wings");
      say(w, "called", WINGS);
    }
  }
}

// ---------- How the machine goes about it ----------

/** It looks at a place, as fast as it can turn, and shoots once it does. */
export function aimed(w: Opera, draft: Orders, at: Spot): Orders {
  const { hero } = w;
  const far = Math.hypot(at.x - hero.x, at.z - hero.z);
  const [yaw, pitch] = [headingTo(hero, at), Math.atan2(hero.y + 1.65 - at.y, far)];
  const turned = turnTo(hero.yaw, yaw);
  const [now, up] = [hero.yaw + clamp(turned, -5.5 * STEP, 5.5 * STEP), hero.pitch + clamp(pitch - hero.pitch, -3.5 * STEP, 3.5 * STEP)];
  // It goes on walking the way it meant to.
  const way = draft.yaw + Math.atan2(-draft.right, draft.ahead);
  return {
    ...draft, yaw: now, pitch: up, eye: [hero.x - Math.sin(now) * Math.cos(up) * 2.6, hero.y + 1.65 + Math.sin(up) * 2.6, hero.z - Math.cos(now) * Math.cos(up) * 2.6],
    ...((draft.ahead || draft.right) && { ahead: Math.cos(way - now), right: -Math.sin(way - now) }), fire: Math.hypot(turnTo(now, yaw), up - pitch) < 0.03,
  };
}
/** It walks somewhere, whatever it looks at; a dodge or a danger underfoot comes first. */
function walks(w: Opera, draft: Orders, to: { x: number; z: number }): Orders {
  if (draft.dodge || w.zones.some((zone) => flatGap(zone, w.hero) < (zone.r ?? 3) + 0.6)) return draft;
  const d = headingTo(w.hero, to) - draft.yaw;
  return { ...draft, ahead: Math.cos(d), right: -Math.sin(d), aim: false };
}
export function goesFor(w: Opera, draft: Orders): Orders {
  const { hero } = w;
  const close = w.foes.some((foe) => flatGap(foe, hero) < 3.4 && kindOf(foe).tune.health > 0);
  const breast: [number, number, number] = [hero.x, hero.y + 1.5, hero.z];
  for (const beat of ["mask", "pipes"] as const) {
    if (!isOn(w, beat) || !w.own.goals.targets[beat]) continue;
    const left = TARGETS[beat].at.filter((_, i) => "bolt" in w.own.goals.targets[beat]![i]!);
    const next = left[0];
    if (!next) return draft;
    if (isClear(w, breast, [next.x, next.y, next.z]) && flatGap(next, hero) < 10) return close ? draft : aimed(w, draft, next);
    return walks(w, draft, next.from);
  }
  const knot = w.bolts.find(({ kind }) => kind === "knot");
  if (knot && (isOn(w, "silent-scream") || ((isOn(w, "tempo") || isOn(w, "fortissimo")) && flatGap(knot, hero) > 2.5 && isClear(w, breast, [knot.x, knot.y, knot.z])))) return aimed(w, draft, knot);
  // It does not run into the strings of a harp that still stands in its way.
  const barred = w.foes.some((foe) => foe.who === "harp" && flatGap(foe, hero) < 9);
  if ((isOn(w, "strings") && !barred) || (isOn(w, "gap") && !w.off.has("gap"))) return walks(w, draft, pathAt(w.level, w.s + 2.5));
  // Before the gap it waits where nothing breaks away.
  if (isOn(w, "gap")) return walks(w, draft, round(HOUSE, HOUSE.mid, 214, 6));
  if (isOn(w, "unmasked") && Math.hypot(hero.x, hero.z - 405) > 8.2) return walks(w, draft, { x: 0, z: 405 });
  return draft;
}
