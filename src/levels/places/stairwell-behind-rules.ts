import type { Orders } from "../../arena/banisher";
import { deal } from "../blows";
import { hurries, type Sandglass } from "../foes/sandglass";
import type { Winder } from "../foes/winder";
import { kindOf } from "../bars";
import { isClear, outOf } from "../ground";
import { isAloft } from "../hits";
import { type Bolt, clamp, FETCHES, type Foe, headingTo, inZone, isLeftBy, layZone, moodOf, type Pose, smooth, type Spot, type World } from "../world";
import { hasBegun, isDone, isOn, marched, say, ticked } from "./stairwell-beat";
import { FOUNDRY, GUTTERS, HOURS, LEADS, LOWER, NECK, PARADE, placeOf, SACK, STREAM, TUBE, TUBES, TUNE, UPPER } from "./stairwell-behind-plan";
import { off, WHEELS } from "./stairwell-plan";
import { S } from "./stairwell-way";

/** What moves behind the wall: the tune of the eight tubes, molten brass, hours on a chain, sand that sinks and rises, weights, the parade, and the wheel that runs backwards. */

export interface Lead {
  /** The sacks that still hang there, and whether they were hung up at all. */
  sacks: Bolt[];
  hung: boolean;
  /** How far it has gone up, 0 to 1. */
  up: number;
}
export interface Works {
  /** Which tube rings on the next beat, and seconds since each last rang. */
  next: number;
  rung: number[];
  /** A heart on a tube beside which somebody hangs: a shot there rings it early. */
  hearts: (Bolt | null)[];
  /** Which pair of gutters runs next, and seconds since each pair began to run. */
  pair: number;
  runs: [number, number];
  /** Beats for which the floor of either glass has moved, or null; and who is still buried, and up to when on the clock of the tower. */
  sand: [number | null, number | null];
  /** The lower one has begun to rise without him, and sinks back until he stands on it. */
  waits: boolean;
  buried: Map<number, { x: number; z: number; from: number }>;
  /** Degrees of the hands of the lost clock, and how fast they go: 1 is its own pace. */
  lost: number;
  mad: number;
  leads: Lead[];
  /** Degrees of the third wheel, and beats at which it last moved. */
  third: number;
  /** Blows of the Overwound so far in this set, seconds since he last struck the bell, and whether it has cracked. */
  blows: number;
  struck: number | null;
}

/** The sound of a tube runs over the floor and hurts him; one that he rings himself hurts whoever hangs beside it. */
const CHIME = { damage: 13, push: 2.5, foes: 45, wide: 0.55, grows: 4.4, near: 2.6, heart: 10 } as const;
const MOLTEN = { warn: 1, lasts: 0.72, damage: 16, foes: 9 } as const;
/** Beats that a Winder needs to get free of the sand, and how deep he is in it at first. */
export const BURIED = { beats: 7, deep: 1.25 } as const;
/** The ring that runs out from the axle after every third blow of the Overwound. */
export const BELL = { warn: 0.8, grows: 5, lasts: 1.15, wide: 0.6, damage: 17, push: 4 } as const;
/** Whoever comes to hurry him comes after so many seconds: that is, not before half of his health is gone, and then by what is more than this. */
export const HURRIES = 900;
/** The share of every shot that the Overwound feels. */
export const OVERWOUND = 0.65;

export function createWorks(w: World): Works {
  const past = (beat: string): boolean => isDone(w, beat);
  return {
    next: 0, rung: TUBES.map(() => 99), hearts: TUBES.map(() => null), pair: 0, runs: [99, 99],
    sand: [past("sinks") ? UPPER.beats : null, past("rises") ? LOWER.beats : null], waits: false, buried: new Map(), lost: 300, mad: 1,
    leads: LEADS.map(() => ({ sacks: [], hung: past("weights"), up: past("weights") ? 1 : 0 })), third: 0, blows: 0, struck: null,
  };
}
const isBetween = (w: World, from: number, to: number): boolean => w.s > from && w.s < to;

/** Sets the movers of this stretch where the clock has them. */
export function placeWorks(w: World, works: Works, t: number): void {
  const set = (name: string, pose: Partial<Pose>): void => void Object.assign(w.movers[name]!.now, pose);
  set("hours", { x: HOURS.first + (((marched(t) / 3) * HOURS.apart) % HOURS.apart) });
  // In the slots of the walls, where they come from and go to, they push nobody.
  for (let i = 0; i < HOURS.count; i++) {
    if (Math.abs(w.movers.hours!.now.x + i * HOURS.apart - FOUNDRY.x) < FOUNDRY.hw - HOURS.hw - 0.15) w.off.delete(`hour-${i}`);
    else w.off.add(`hour-${i}`);
  }
  for (const [i, glass] of [UPPER, LOWER].entries()) set(i ? "sand-b" : "sand-a", { y: glass.from + (glass.to - glass.from) * clamp(ticked(works.sand[i] ?? 0) / glass.beats, 0, 1) });
  for (const [i, { y, lifts }] of LEADS.entries()) set(`lead-${i}`, { y: y + lifts * smooth(0, 1, works.leads[i]!.up) });
  set("parade", { turn: marched(t) * PARADE.turn * (Math.PI / 180) });
  set("wheel-c", { turn: works.third * (Math.PI / 180) });
}

/** One step; `was` is the clock of the tower a step ago. */
export function stepWorks(w: World, works: Works, t: number, was: number, dt: number): void {
  const beat = Math.floor(t) > Math.floor(was);
  // As the Overwound comes the third wheel runs the other way.
  works.third += WHEELS.c.beat * (ticked(t) - ticked(was)) * (hasBegun(w, "overwound") ? -1 : 1);
  tune(w, works, beat, dt);
  gutters(w, works, beat, dt);
  sands(w, works, t, t - was);
  // It is hurried by the first of them, and shows what that does before anybody else has to.
  const lends = isOn(w, "sandglass") && w.foes.some((foe) => foe.who === "sandglass" && hurries(foe as Foe<Sandglass>));
  if (lends !== works.mad > 20) if (lends) say(w, "clock-mad", { x: UPPER.x, y: UPPER.from + 2, z: UPPER.z - 2 }, 1.1);
  works.mad += ((lends ? 60 : 1) - works.mad) * Math.min(1, dt * 4);
  works.lost += works.mad * 12 * dt;
  weights(w, works, dt);
  if (isOn(w, "figures")) figures(w, t);
  overwound(w, works, dt);
}

/** One tube on each beat, always in the same order. */
function tune(w: World, works: Works, beat: boolean, dt: number): void {
  works.rung.forEach((s, i) => (works.rung[i] = s + dt));
  const plays = isBetween(w, S.balcony + 4, S.foundry) && !isOn(w, "wheel");
  const foes = plays ? w.foes.filter((foe) => foe.beat === "chimes" && foe.mood !== "rise") : [];
  for (const [i, tube] of TUBES.entries()) {
    const heart = works.hearts[i]!;
    if (heart && !w.bolts.includes(heart)) {
      works.hearts[i] = null;
      works.rung[i] = 0;
      say(w, `tube-${i}`, { ...tube, y: tube.y + 3 }, 1.5);
      for (const foe of foes) if (Math.hypot(foe.x - tube.x, foe.z - tube.z) < TUBE.far) deal(w, foe, "trap", { points: CHIME.foes, way: [Math.sin(headingTo(tube, foe)), 0, Math.cos(headingTo(tube, foe))], push: 1.2 });
      continue;
    }
    const beside = foes.some((foe) => Math.hypot(foe.x - tube.x, foe.z - tube.z) < CHIME.near);
    if (heart && !beside) {
      w.bolts = w.bolts.filter((bolt) => bolt !== heart);
      works.hearts[i] = null;
    } else if (!heart && beside && works.rung[i]! > 2.5) works.hearts[i] = target(w, "tube-heart", { x: tube.x, y: tube.y + TUBE.heart, z: tube.z }, 0.34, CHIME.heart);
  }
  if (!beat || !plays) return;
  // The one that has glowed for a beat rings now, and the next one begins to glow.
  works.rung[TUNE[works.next]!] = 0;
  const now = TUBES[TUNE[works.next]!]!;
  say(w, `tube-${TUNE[works.next]}`, { ...now, y: now.y + 3 });
  works.next = (works.next + 1) % TUNE.length;
  layZone(w, null, TUBES[TUNE[works.next]!]!, { kind: "chime", r: CHIME.wide, inner: 0, grows: CHIME.grows, warn: 1, lasts: (TUBE.far - CHIME.wide) / CHIME.grows, damage: CHIME.damage, push: CHIME.push, tall: 0.8 });
}
/** Something to shoot at that hurts nobody: it hangs there until it is broken. */
export function target(w: World, kind: string, at: Spot, r: number, health: number): Bolt {
  const bolt: Bolt = { id: w.ids++, kind, by: -1, ...at, was: { ...at }, vx: 0, vy: 0, vz: 0, r, damage: 0, t: 0, lasts: Infinity, weight: 0, homes: 0, health, leaves: null, ghost: true, push: 0 };
  w.bolts.push(bolt);
  return bolt;
}

/** Molten brass: two gutters on one beat, and two on the next. */
function gutters(w: World, works: Works, beat: boolean, dt: number): void {
  works.runs[0] += dt;
  works.runs[1] += dt;
  if (!isBetween(w, S.foundry - 9, S.glasses)) return;
  for (const foe of w.foes) {
    const zone = w.zones.find((one) => one.kind === "molten" && one.t >= one.warn && one.t - dt < one.warn && inZone(one, foe, 0.1));
    if (zone && !isAloft(foe)) deal(w, foe, "scald", { points: MOLTEN.foes, way: [0, 0, 1], push: 0 });
  }
  if (!beat) return;
  works.runs[works.pair] = 0;
  say(w, "pours", { x: FOUNDRY.x, y: FOUNDRY.y, z: 16 }, 0.8);
  works.pair = 1 - works.pair;
  for (const { x, z, hw, hd, pair } of GUTTERS) if (pair === works.pair) layZone(w, null, { x, y: FOUNDRY.y, z }, { kind: "molten", hw: hw - 0.1, hd, turn: 0, warn: MOLTEN.warn, lasts: MOLTEN.lasts, damage: MOLTEN.damage, tall: 0.5 });
}

/** Whether he stands on the lower sand, but still in the door that he came in by: its lintel would hold him there as the sand rises. */
const isInDoor = ({ hero }: World): boolean => hero.on?.mover === "sand-b" && hero.x > LOWER.x && Math.abs(hero.z - NECK.to.z) < NECK.hw + 0.3 && Math.hypot(hero.x - LOWER.x, hero.z - LOWER.z) > LOWER.r - 0.4;
/** The floor of the upper glass sinks, and then that of the lower one rises. What was buried in the first comes out of it. */
function sands(w: World, works: Works, t: number, on: number): void {
  // The gallery goes round over his head, and is nearer to him at the edge of the sunken sand than the way out: but he is in the glass, and past it.
  if (hasBegun(w, "sinks") && w.hero.y < UPPER.from + 1 && Math.hypot(w.hero.x - UPPER.x, w.hero.z - UPPER.z) < UPPER.r) w.s = Math.max(w.s, S.sinks);
  for (const [i, beat] of (["sinks", "rises"] as const).entries()) {
    if (!hasBegun(w, beat) || works.sand[i] === LOWER.beats + 1) continue;
    // Whoever is not on the lower sand as it rises could never get on to it again: it sinks back, and waits for him and for the next beat.
    if (i === 1 && (works.waits ||= works.sand[1] !== null && works.sand[1] < LOWER.beats && (isInDoor(w) || isLeftBy(w, ["sand-b"], { ...LOWER, y: LOWER.from }, { ...LOWER, y: LOWER.to })))) {
      works.sand[1] = Math.max(0, works.sand[1]! - on * FETCHES);
      if (works.sand[1] > 0 || w.hero.on?.mover !== "sand-b" || isInDoor(w) || Math.floor(t) === Math.floor(t - on)) continue;
      works.waits = false;
    }
    if (works.sand[i] === null) say(w, `sand-${beat}`, w.hero, 1.2);
    // It moves with the beats of the tower.
    works.sand[i] = works.sand[i] === null ? t - Math.floor(t) : Math.min(LOWER.beats + 1, works.sand[i]! + on);
  }
  if (isOn(w, "rises") || (hasBegun(w, "rises") && works.sand[1]! < LOWER.beats)) {
    const y = w.movers["sand-b"]!.now.y;
    const falls = w.zones.find(({ kind }) => kind === "sandfall") ?? layZone(w, null, { x: LOWER.x, y, z: LOWER.z }, { kind: "sandfall", r: STREAM.r, warn: 0, lasts: Infinity, damage: 0, slows: STREAM.slows });
    falls.y = y;
  } else if (w.zones.some(({ kind }) => kind === "sandfall")) w.zones = w.zones.filter(({ kind }) => kind !== "sandfall");
  // Whoever is felled before he is free is not buried any more.
  for (const id of works.buried.keys()) if (!w.foes.some((foe) => foe.id === id)) works.buried.delete(id);
  if (!isOn(w, "sinks")) return;
  const y = w.movers["sand-a"]!.now.y;
  for (const foe of w.foes) {
    if (foe.beat !== "sinks" || foe.who !== "winder") continue;
    const own = foe.own as Winder & { freed?: boolean };
    if (own.freed) continue;
    const held = works.buried.get(foe.id) ?? { x: foe.x, z: foe.z, from: t };
    if (!works.buried.has(foe.id)) say(w, "buried", foe);
    works.buried.set(foe.id, held);
    const gone = t - held.from;
    if (gone >= BURIED.beats) {
      works.buried.delete(foe.id);
      own.freed = true;
      Object.assign(foe, { y, was: { x: foe.x, y, z: foe.z } });
      moodOf(foe, "chase");
      own.phase = "ready";
      say(w, "unburied", foe);
      continue;
    }
    // Down to his waist: he can be hit, and cannot come. He frees himself by jerks.
    own.phase = "stop";
    Object.assign(foe, { x: held.x, z: held.z, y: y - BURIED.deep * (1 - (ticked(gone) / BURIED.beats) * 0.8), vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, mood: "rest", rests: 9, t: 0, lost: 0 });
  }
}
/** For the picture: how deep somebody is in the sand. */
export const isBuried = (w: World<{ works: Works }>, foe: Foe): boolean => w.own.works.buried.has(foe.id);

/** Weights: he is lighter than what hangs across from him, until he has shot the sacks off it. */
function weights(w: World, works: Works, dt: number): void {
  const near = isBetween(w, S.weights - 1, S.figures);
  for (const [i, lead] of works.leads.entries()) {
    if (near && !lead.hung && (i === 0 || works.leads[i - 1]!.up >= 1)) {
      lead.hung = true;
      lead.sacks = LEADS[i]!.sacks.map((at) => target(w, "sack", at, SACK.r, SACK.health));
    }
    lead.sacks = lead.sacks.filter((sack) => w.bolts.includes(sack) || (say(w, "sack-falls", sack), false));
    const { x, y, z, lifts } = LEADS[i]!;
    if (lead.up > 0 && (lead.up < 1 || isOn(w, "weights")) && isLeftBy(w, [`lead-${i}`], { x, y, z }, { x, y: y + lifts, z })) {
      // It has gone up without him: it comes down again, and waits.
      lead.up = Math.max(0, lead.up - (dt / 2.6) * FETCHES);
      continue;
    }
    if (!lead.hung || lead.sacks.length > 0 || lead.up >= 1 || (lead.up === 0 && w.hero.on?.mover !== `lead-${i}`)) continue;
    if (lead.up === 0) say(w, "lead-rises", LEADS[i]!, 1.2);
    lead.up = Math.min(1, lead.up + dt / 2.6);
  }
}

/** The three that are alive ride with the others until they wake. */
function figures(w: World, t: number): void {
  const pose: Pose = { x: PARADE.x, y: PARADE.y, z: PARADE.z, turn: marched(t) * PARADE.turn * (Math.PI / 180) };
  let i = 0;
  for (const one of w.beats.figures!.queue) {
    if (one.who !== "tin_hussar") continue;
    const at = outOf(pose, off({ x: 0, y: 0, z: 0 }, placeOf(PARADE.alive[i++ % 3]!), PARADE.stands));
    Object.assign(one, { ...at, heading: headingTo(PARADE, at) });
  }
}

/** The champion on the third wheel: every third blow goes into the bell on the axle as well, and its ring runs out over the wheel. */
function overwound(w: World, works: Works, dt: number): void {
  if (works.struck !== null) works.struck += dt;
  if (!isOn(w, "overwound")) return;
  const champion = w.foes.find((foe): foe is Foe<Winder> => foe.beat === "overwound" && foe.who === "winder");
  const { queue } = w.beats.overwound!;
  const now = w.time - w.beats.overwound!.begun!;
  // At half his health somebody comes to hurry him; and also when one blow took all the rest of it, or they would never come and the way stay shut.
  const call = (): void => queue.forEach((one) => one.after! >= HURRIES && (one.after = now + one.after! - HURRIES));
  if (!champion) {
    // He is the only Winder of this beat.
    if (!queue.some(({ who }) => who === "winder")) call();
    return;
  }
  champion.guard = OVERWOUND;
  const { done } = champion.own;
  if (done === 3 && works.blows < 3) {
    works.struck = 0;
    const at = { x: WHEELS.c.x, y: WHEELS.c.y, z: WHEELS.c.z };
    say(w, "axle-bell", { ...at, y: at.y + 2.4 }, 1.4);
    layZone(w, champion, at, { kind: "axle-ring", r: 1.1, inner: 1.1 - BELL.wide, grows: BELL.grows, warn: BELL.warn, lasts: BELL.lasts, damage: BELL.damage, push: BELL.push, tall: 0.7 });
  }
  works.blows = done;
  if (champion.health <= kindOf(champion).tune.health / 2) call();
}

// ---------- The machine that plays ----------

type Goes = (heading: number | null) => Orders;
/** What it does behind the wall beyond walking on and fighting; null where that is enough. */
export function pilotWorks(w: World, works: Works, draft: Orders, goes: Goes): Orders | null {
  const { hero } = w;
  const flat = (at: Spot): number => Math.hypot(at.x - hero.x, at.z - hero.z);
  // It waits on the weight until that has gone up, and shoots at the sacks meanwhile.
  for (const [i, lead] of works.leads.entries()) {
    if (lead.up >= 1 || !lead.hung || !isBetween(w, S.weights, S.figures) || Math.abs(hero.y - w.movers[`lead-${i}`]!.now.y) > 0.6) continue;
    if (hero.on?.mover === `lead-${i}` || (lead.sacks.length === 0 && flat(LEADS[i]!) < 6)) {
      const free = goes(flat(LEADS[i]!) < 0.5 ? null : headingTo(hero, LEADS[i]!));
      return { ...free, fire: draft.fire, reload: draft.reload };
    }
  }
  // Whoever stands behind the lost clock is looked for beside it.
  const hidden = isOn(w, "sandglass") ? w.foes.find((foe) => foe.who === "sandglass") : undefined;
  if (hidden && w.time - w.beats.sandglass!.begun! > 2.5 && !isClear(w, [hero.x, hero.y + 1.5, hero.z], [hidden.x, hidden.y + 1.2, hidden.z])) return goes(headingTo(hero, { x: UPPER.x + 4.5, z: UPPER.z + 0.5 }));
  // At the foot of the glass it waits for the sand to bring it down, or up, to the door.
  const [a, b] = [w.movers["sand-a"]!.now, w.movers["sand-b"]!.now];
  if (w.foes.length === 0 && hero.on?.mover === "sand-a" && hasBegun(w, "sinks") && a.y > UPPER.to + 0.5) return goes(Math.hypot(UPPER.x - hero.x, UPPER.z - hero.z) < 3 ? null : headingTo(hero, UPPER));
  if (w.foes.length === 0 && hero.on?.mover === "sand-b" && hasBegun(w, "rises") && b.y < LOWER.to - 0.5) {
    const wait = { x: LOWER.x, y: 0, z: LOWER.z - 5 };
    return goes(flat(wait) < 0.8 ? null : headingTo(hero, wait));
  }
  // It does not run into brass that is about to pour.
  if (w.foes.length === 0 && Math.abs(hero.y - FOUNDRY.y) < 0.4 && hero.z > 9 && Math.abs(hero.x - FOUNDRY.x) < 8) {
    const next = GUTTERS.find(({ x, hw }) => x - hw > hero.x + 0.2 && x - hw - hero.x < 0.9);
    const hot = next && w.zones.some((zone) => zone.kind === "molten" && zone.x === next.x && zone.warn - zone.t < 0.45);
    if (hot && Math.abs(draft.ahead) + Math.abs(draft.right) > 0.1) return goes(null);
  }
  return null;
}
