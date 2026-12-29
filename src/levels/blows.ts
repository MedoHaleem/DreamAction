import { addDiveBar, DIVE_BAR, type V3 } from "../arena/banisher";
import { SPELLS } from "../arena/cards";
import type { Mood } from "../arena/kinds";
import { breakBar, isBetween, kindOf } from "./bars";
import { type Blow, type DeflectVerdict, type Foe, moodOf, type ReelKind, type World } from "./world";

/**
 * What a blow does to a nightmare, whoever deals it: what it costs, whether it is pushed, whether it reels, and how it falls.
 * Whatever hurts a nightmare goes through `deal`; nobody else takes from its health. A new kind of blow is a new row of `BLOWS`.
 */

/** Whose doing its fall was. `away`: it fell or got lost, and nobody felled it. */
export type FelledBy = "shot" | "angel" | "embrace" | "stand" | "collapse" | "away";

interface Manner {
  /** As what its own rules (`FoeKind.takes`) see it. Without it they are not asked, and it costs what it costs. */
  as?: Blow["by"];
  /** Goes past whatever it holds before itself. */
  bypasses?: true;
  /** Its `guard` counts, the share of every shot that it feels. */
  guarded?: true;
  /** How much more a boss takes, and the least share of it that gets through, whatever his own rules say. */
  boss?: number;
  least?: number;
  /** What `push` is counted in: its own `kick`, or metres a second. Those hold what is `rooted`, and the third kind does not. */
  push: "kick" | "speed" | "throws";
  /** The share of the push that something heavy feels. */
  heavy?: number;
  reels: ReelKind;
  fells: FelledBy;
}

/** Every kind of blow there is. Where two rows differ, the game plays differently: they are here to be compared. */
export const BLOWS = {
  /** A grain or a bullet, from the weapon in his hand (`strike`). */
  shot: { as: "shot", guarded: true, push: "kick", reels: "shot", fells: "shot" },
  /** Whatever bursts, and the Telescope's echo. */
  burst: { as: "shot", bypasses: true, guarded: true, push: "kick", heavy: 0.35, reels: "open", fells: "shot" },
  /** The cards. None of them asks for its guard, and a boss always feels at least half of them. */
  stand: { as: "stand", boss: 1.5, least: 0.5, push: "speed", heavy: 0.35, reels: "always", fells: "stand" },
  slam: { as: "angel", boss: 1.6, least: 0.5, push: "speed", heavy: 0.35, reels: "always", fells: "angel" },
  lightning: { as: "angel", bypasses: true, least: 0.5, push: "speed", reels: "always", fells: "angel" },
  shock: { as: "collapse", boss: 1.8, least: 0.5, push: "speed", heavy: 0.35, reels: "always", fells: "collapse" },
  pulse: { as: "stand", least: 0.5, push: "speed", heavy: 0.35, reels: "light", fells: "stand" },
  nova: { as: "stand", least: 0.5, push: "speed", reels: "always", fells: "embrace" },
  /** The second six cards. A double bursts, the moon cuts, light burns, wool shoves; what flies back is only as heavy as it was. */
  double: { as: "stand", least: 0.5, push: "speed", heavy: 0.35, reels: "always", fells: "stand" },
  moon: { as: "stand", least: 0.5, push: "speed", heavy: 0.35, reels: "always", fells: "stand" },
  light: { as: "angel", least: 0.5, push: "speed", reels: "light", fells: "angel" },
  web: { as: "stand", least: 0.5, push: "speed", heavy: 0.35, reels: "always", fells: "stand" },
  flung: { as: "stand", least: 0.5, push: "speed", heavy: 0.35, reels: "light", fells: "stand" },
  wool: { as: "stand", least: 0.5, push: "speed", heavy: 0.35, reels: "always", fells: "stand" },
  /** What runs along a golden thread. */
  sewn: { as: "stand", push: "speed", reels: "never", fells: "stand" },
  jolt: { as: "stand", push: "speed", reels: "always", fells: "stand" },
  /** The six that came last: what he leaves behind, a paper crane, a star, the fall from the kite, a note. */
  bell: { as: "stand", least: 0.5, push: "speed", heavy: 0.35, reels: "always", fells: "stand" },
  crane: { as: "stand", least: 0.5, push: "speed", heavy: 0.35, reels: "always", fells: "stand" },
  star: { as: "angel", least: 0.5, push: "speed", heavy: 0.35, reels: "always", fells: "angel" },
  kite: { as: "stand", least: 0.5, push: "speed", heavy: 0.35, reels: "always", fells: "stand" },
  chime: { as: "collapse", least: 0.5, push: "speed", reels: "always", fells: "collapse" },
  /** What the Collapse takes while it pulls, and what the arms take. Nothing keeps these off. */
  pull: { push: "speed", reels: "never", fells: "collapse" },
  hug: { push: "speed", reels: "never", fells: "embrace" },
  /** What a level or another nightmare does to it: a clock's hand, a mowing hussar. */
  trap: { as: "shot", guarded: true, push: "kick", reels: "shot", fells: "shot" },
  /** The same, for whom its own rules shall see something bigger than a shot. */
  ram: { as: "angel", guarded: true, push: "kick", reels: "shot", fells: "shot" },
  /** What bursts out of a Night Terror as its weak spot breaks, or what it drags others into. */
  rupture: { as: "shot", bypasses: true, push: "speed", heavy: 0.35, reels: "open", fells: "shot" },
  /** Something heavy on its way through a room: it throws everything, and nobody felled what it fells. */
  mass: { push: "throws", reels: "always", fells: "away" },
  /** What only hurts whoever stands in it. */
  scald: { push: "throws", reels: "never", fells: "away" },
} as const satisfies Record<string, Manner>;
export type BlowName = keyof typeof BLOWS;

export interface Dealt {
  points: number;
  /** Its health is gone: it fell, or its bar broke. */
  ended: boolean;
}
export interface Hit {
  points: number;
  /** Where it goes. Whoever is pushed goes the same way along the ground. */
  way?: V3;
  /** How hard, in what the blow's row says. Left out, it stays where it is. */
  push?: number;
  weak?: boolean;
  /** Only for `shot` and `trap`: hard enough to break an attack also at the body. */
  breaks?: boolean;
  bypasses?: boolean;
  pieces?: Readonly<Record<string, number>>;
}

const NOWHERE: V3 = [0, 0, 0];

/** Deals one blow. */
export function deal(w: World, foe: Foe, name: BlowName, { points: raw, way = NOWHERE, push, weak = false, breaks = weak, bypasses, pieces }: Hit): Dealt {
  // Between two bars nothing can hurt it.
  if (isBetween(foe)) return { points: 0, ended: false };
  const manner: Manner = BLOWS[name];
  const { boss, takes, tune } = kindOf(foe);
  // A sleeper does not see the first shot coming, and whatever hurts it wakes it.
  const dreams = foe.asleep && name === "shot" ? SPELLS.sheep.dreams : 1;
  if (foe.asleep && name !== "wool") foe.asleep = 0;
  const worth = raw * dreams * (boss ? (manner.boss ?? 1) : 1);
  const past = bypasses ?? manner.bypasses;
  const blow: Blow | null = manner.as ? { points: worth, weak, by: manner.as, ...(past && { bypasses: true }), ...(pieces && { pieces }) } : null;
  const felt = blow && takes ? Math.max(takes(w, foe, blow, way), boss ? worth * (manner.least ?? 0) : 0) : worth;
  const points = Math.min(foe.health, felt * (manner.guarded ? (foe.guard ?? 1) : 1));
  foe.health -= points;
  // The others on the same thread feel it in the next step.
  if (w.thread && points > 0 && manner.fells !== "away" && name !== "sewn" && name !== "jolt" && w.thread.ids.includes(foe.id)) w.thread.owed.push({ from: foe.id, points });
  if (push !== undefined && !boss && (manner.push === "throws" || !tune.rooted)) {
    const speed = (manner.push === "kick" ? tune.kick * push : push) * (tune.heavy ? (manner.heavy ?? 1) : 1);
    const flat = Math.hypot(way[0], way[2]) || 1;
    [foe.kx, foe.kz] = [(way[0] / flat) * speed, (way[2] / flat) * speed];
  }
  if (foe.health <= 0) {
    // Whoever has another bar loses this one, also to what fells nobody by name.
    if (manner.fells !== "away" || !breakBar(w, foe)) fell(w, foe, weak, manner.fells);
    return { points, ended: true };
  }
  if (!boss) {
    const next = wouldReel(foe, manner.reels, tune.heavy === true, points > 0, breaks);
    if (next !== null) {
      const verdict: DeflectVerdict = blow !== null ? (kindOf(foe).canReel?.(w, foe, blow, manner.reels) ?? true) : true;
      if (verdict === true) {
        moodOf(foe, next, name, w, true);
      } else {
        const reason = typeof verdict === "string" ? verdict : verdict.reason;
        const noPush = reason === "stone" || (typeof verdict !== "string" && verdict.noPush);
        if (noPush) [foe.kx, foe.kz] = [0, 0];
        if (w.ai) w.ai.deflections++;
        w.events.push({ kind: "deflect", who: foe.who, id: foe.id, reason, x: foe.x, y: foe.y + tune.tall * 0.6, z: foe.z });
      }
    }
  }
  return { points, ended: false };
}
function wouldReel(foe: Foe, reels: ReelKind, heavy: boolean, felt: boolean, breaks: boolean): Mood | null {
  if (reels === "never" || (heavy && reels !== "always")) return null;
  if (reels === "always" || reels === "light") return "stagger";
  if (!felt || foe.mood === "lunge") return null;
  if (reels === "open") return "stagger";
  if (foe.mood === "held") return null;
  if (breaks) return "stagger";
  if (foe.mood === "chase" || foe.mood === "rest") return "flinch";
  return null;
}

/** Takes one out of the level. */
export function fell(w: World, foe: Foe, weak: boolean, by: FelledBy): void {
  if (!w.foes.includes(foe) || (by !== "away" && breakBar(w, foe))) return;
  w.felled++;
  w.foes.splice(w.foes.indexOf(foe), 1);
  if (by !== "away") {
    if (w.thread?.ids.includes(foe.id)) w.thread.fallen.push(foe.id);
    const { boss, tune } = kindOf(foe);
    addDiveBar(w.hero, tune.heavy || boss ? DIVE_BAR.heavyKillGain : DIVE_BAR.killGain);
  }
  kindOf(foe).falls?.(w, foe);
  w.events.push({ kind: "fall", who: foe.who, id: foe.id, x: foe.x, y: foe.y, z: foe.z, heading: foe.heading, way: foe.way, weak, by });
}
