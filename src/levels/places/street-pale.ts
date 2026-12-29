import { flatGap, type Foe, type FoeName, moodOf, type Spot, type World } from "../world";

/**
 * Without colour. A wet sponge, or in the school the stroke of a Blank, takes the colour off him until it dries or paint
 * falls on him. His shots count for little then, and whoever hunts by colour loses him: it stands where it was and turns its
 * head, until he has his colour again, or until he shoots at it, for a shot tells where he is. He throws no shadow either.
 */
export interface Pale {
  /** Seconds left without colour; 0 while he has it. */
  left: number;
  /** How often it has happened to him: the first time he is told what it means. */
  times: number;
  /** Whoever has lost him, and which way it looked then. */
  lost: Map<number, { looks: number; health: number }>;
  /** Whom a shot has told where he is, and until when. */
  told: Map<number, number>;
  /** What a shot was worth to each before. */
  guards: Map<number, number>;
}
export const PALE = {
  lasts: 12,
  /** The share of a shot that is left. */
  shots: 0.4,
  /** Seconds for which a shot tells it where he is. */
  tells: 3,
  /** Seconds it needs until it has seen him again. */
  finds: 0.45,
} as const;
/** Who hunts by colour. All others find him all the same. */
export const HUNTS: ReadonlySet<FoeName> = new Set<FoeName>(["hound", "teeth", "clacker"]);

export const freshPale = (): Pale => ({ left: 0, times: 0, lost: new Map(), told: new Map(), guards: new Map() });
export const isPale = ({ left }: Pale): boolean => left > 0;

const say = (w: World, what: string, { x, y, z }: Spot): void => void w.events.push({ kind: "own", what, x, y, z });

/** Takes his colour, or takes it once more. */
export function bleach(w: World, pale: Pale, beat = ""): void {
  if (!isPale(pale)) {
    pale.times++;
    say(w, "pale", w.hero);
    if (pale.times === 1) w.events.push({ kind: "beat", beat, says: "Drained of colour—the hounds lose your scent, but your shots weaken." });
  }
  pale.left = PALE.lasts;
}
/** Paint falls on him. */
export function colour(w: World, pale: Pale): void {
  if (!isPale(pale)) return;
  pale.left = 0;
  say(w, "coloured", w.hero);
}

/** One step of it, before anybody moves. */
export function stepPale(w: World, pale: Pale, dt: number): void {
  if (isPale(pale) && (pale.left -= dt) <= 0) {
    pale.left = 0;
    say(w, "coloured", w.hero);
  }
  if (!isPale(pale)) return regain(w, pale);
  // The Stitcher finds no shadow to pin.
  if (w.hero.pinned) {
    w.hero.pinned = null;
    say(w, "no-shadow", w.hero);
  }
  for (const foe of w.foes) {
    if (!pale.guards.has(foe.id)) {
      pale.guards.set(foe.id, foe.guard ?? 1);
      foe.guard = (foe.guard ?? 1) * PALE.shots;
    }
    if (HUNTS.has(foe.who)) loses(w, pale, foe);
  }
}
function loses(w: World, pale: Pale, foe: Foe): void {
  const mind = pale.lost.get(foe.id);
  if (mind && foe.health < mind.health) {
    pale.lost.delete(foe.id);
    pale.told.set(foe.id, w.dream + PALE.tells);
    if (foe.mood === "rest") moodOf(foe, "chase");
    say(w, "told", foe);
    return;
  }
  if ((pale.told.get(foe.id) ?? 0) > w.dream) return;
  if (mind && foe.mood === "rest") {
    foe.heading = mind.looks + Math.sin(foe.t * 1.5) * 0.9;
    return;
  }
  // What it has begun it ends; it loses him as soon as it would look for him.
  if (foe.mood !== "chase") return;
  moodOf(foe, "rest");
  foe.rests = Infinity;
  pale.lost.set(foe.id, { looks: foe.heading, health: foe.health });
  if (!mind) say(w, "loses", foe);
}
function regain(w: World, pale: Pale): void {
  if (pale.guards.size === 0) return;
  for (const foe of w.foes) {
    const guard = pale.guards.get(foe.id);
    if (guard !== undefined) foe.guard = guard;
    // It has to turn to him first.
    if (pale.lost.has(foe.id) && foe.mood === "rest") foe.rests = foe.t + PALE.finds;
  }
  pale.lost.clear();
  pale.told.clear();
  pale.guards.clear();
}

/** Whether something wet has reached him: a stroke on the floor, or a cloth on a rail. */
export const touches = (w: World, at: Spot, r: number): boolean => flatGap(w.hero, at) < r + 0.3 && Math.abs(w.hero.y - at.y) < 1.6 && w.hero.dodging === null;
