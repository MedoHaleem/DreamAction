import { SPELLS, UPGRADED_SPELLS } from "../arena/cards";
import type { BossPlan } from "./boss";
import { FOES } from "./foes";
import { footing } from "./ground";
import { type Bar, type Foe, type FoeKind, type FoeTune, moodOf, type Spot, strikeUp, type World } from "./world";

/**
 * Bosses with more than one bar of health. As a bar is empty the boss does not fall: it breaks, nothing can hurt it or him,
 * and what it does then its own rules say (`BossPlan.breaks`). A later beat of the level says where it comes again in its
 * next form (`Beat.turns`); where no beat does, as in a trial, it turns after a while on the spot.
 */

/** Raised as the first bar is empty: the beat of the first arena ends with it. */
export const BROKEN = "boss-stage-1-broken";
export const FORM = {
  /** Seconds in which it shows its new form and its new weak spot, and does nothing else. */
  shows: 1.4,
  /** Seconds after which it turns where it stands, when no beat of the level tells it to. */
  alone: 3,
  /** The share of Lucid Sight or Weighted Blanket still left, from which on a star is given back. */
  spared: 0.4,
} as const;

const formOf = (foe: Foe): number => (foe.own as { form?: number }).form ?? 0;
/** Broken, and not yet there in its next form. */
export const isBetween = (foe: Foe): boolean => (foe.own as { between?: boolean }).between === true;
/** The bar a boss is on. */
export function barOf(foe: Foe): Bar {
  const { boss, tune } = FOES[foe.who];
  return boss?.bars?.[formOf(foe)] ?? { title: boss?.title ?? "", health: tune.health, marks: boss?.marks ?? [] };
}
/** Its numbers in the form it has now. */
export const tuneOf = (foe: Foe): FoeTune => FOES[foe.who].boss?.bars?.[formOf(foe)]?.tune ?? FOES[foe.who].tune;
/** All there is to know of a nightmare as it is now. `FOES` knows only what its kind arrives as: ask it where there is a name and nobody yet. */
export function kindOf(foe: Foe): FoeKind {
  const kind = FOES[foe.who];
  const tune = tuneOf(foe);
  return tune === kind.tune ? kind : { ...kind, tune };
}
/** What a boss does in the form it has now. */
export function planOf(foe: Foe): BossPlan {
  const { boss } = FOES[foe.who];
  return boss?.bars?.[formOf(foe)]?.plan ?? boss!.plan;
}

const isSpared = (cast: { t: number; lasts?: number | undefined } | null, lasts: number): boolean => cast !== null && 1 - cast.t / (cast.lasts ?? lasts) > FORM.spared;

/** Empties its bar when another one follows. Without another one it answers false, and the boss falls. */
export function breakBar(w: World, foe: Foe): boolean {
  if (isBetween(foe)) return true;
  if (!FOES[foe.who].boss?.bars?.[formOf(foe) + 1]) return false;
  // What was too much for the first bar is lost.
  foe.health = 1;
  strikeUp(w, foe, null);
  moodOf(foe, "rest");
  Object.assign(foe.own, { between: true, dazed: null });
  Object.assign(foe, { vx: 0, vz: 0, kx: 0, kz: 0 });
  [w.bolts, w.zones] = [[], []];
  if (isSpared(w.sight, SPELLS.sight.lasts) || isSpared(w.blanket, w.blanket?.upgraded ? UPGRADED_SPELLS.blanket.lasts : SPELLS.blanket.lasts)) w.hero.lucidity = Math.min(SPELLS.stars, w.hero.lucidity + 1);
  w.flags.add(BROKEN);
  w.events.push({ kind: "bar", who: foe.who, id: foe.id, step: "breaks", x: foe.x, y: foe.y, z: foe.z });
  return true;
}

/** It comes again in its next form, whole, and belongs to that beat from now on. */
export function takeForm(w: World, foe: Foe, at: Spot & { heading?: number }, beat: string): void {
  if (!isBetween(foe)) return;
  const { x, y, z } = at;
  Object.assign(foe, { x, y, z, was: { x, y, z }, home: { x, y, z }, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, beat, heading: at.heading ?? Math.atan2(w.hero.x - x, w.hero.z - z), lost: 0, struck: false });
  Object.assign(foe.own, { form: formOf(foe) + 1, between: false, shows: FORM.shows, phase: 0, last: null, sore: 0, dazed: null, wait: 0.6, pieces: {} });
  strikeUp(w, foe, null);
  moodOf(foe, "rest");
  foe.health = barOf(foe).health;
  foe.on = footing(w, foe, 1)?.floor ?? null;
  FOES[foe.who].boss!.turned?.(w, foe);
  w.events.push({ kind: "bar", who: foe.who, id: foe.id, step: "shows", x, y, z });
}
