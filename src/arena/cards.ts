import { divePaceOf, type Hero, smooth } from "./banisher";

/** The six cards he plays: what each costs and does, and what they do to the time of everybody else. How they are played is told by the fight he is in. */

export const SPELL_NAMES = ["sight", "embrace", "angel", "stand", "blanket", "collapse"] as const;
export type Spell = (typeof SPELL_NAMES)[number];

/** Metres, seconds, points and stars. */
export const SPELLS = {
  stars: 3,
  /** What a point of damage gives, at the body and at the weak spot, and the most that one shot can. */
  gain: { body: 0.012, weak: 0.015, most: 0.8 },
  /** His hand is up for this long, and no second card is played meanwhile. */
  hand: 0.55,
  /** Lucid Sight: everything but him goes at `pace`. `enter` and `leave` are how long the change takes. */
  sight: { cost: 1, lasts: 5, pace: 0.22, enter: 0.3, leave: 0.6 },
  /** Embrace: two arms of starlight close around one nightmare, and it is gone, whatever it had left. */
  embrace: { cost: 2, reach: 9, wide: 0.45, closes: 0.6, bursts: 1.25, lasts: 2.2, heals: 15 },
  /** Guardian Angel: called, she falls out of the sky, lands with a blow, stands, and rises again. */
  angel: { cost: 3, lands: 0.95, lasts: 3, radius: 5, core: 2.2, damage: 60, edge: 30, push: 9, near: 2.5, far: 11 },
  /** Stand Tall: shockwave around him that clears rings, hurts and throws nightmares back, and slumps the Marionette. */
  stand: { cost: 1, lasts: 1.2, radius: 6.5, damage: 18, push: 11 },
  /** Weighted Blanket: heals, frees him from snare, halves incoming damage, slows nearby nightmares, and boosts reload. */
  blanket: { cost: 2, lasts: 6.0, radius: 3.5, heals: 10, armor: 0.5, auraSlow: 0.55, reloadBoost: 1.3 },
  /** Collapse: draws nightmares and rings inward before imploding; refunds Lucidity on multi-kill. */
  collapse: { cost: 3, lasts: 3.2, pulls: 2.2, radius: 5.5, core: 2.0, dps: 12, pullSpeed: 4.5, damage: 48, edge: 22, push: 7, near: 2.5, far: 11, refundOnMultiKill: 0.5 },
} as const;

/** Upgraded spell tuning values used by `paceOf`, `slowOf`, and level card execution. */
export const UPGRADED_SPELLS = {
  sight: { ...SPELLS.sight, lasts: 9, pace: 0.14, weakBonus: 1.35, reloadBoost: 1.4 },
  embrace: { ...SPELLS.embrace, heals: 30, novaRadius: 6, novaDamage: 32, extraRange: 8, bossBonus: 60 },
  angel: { ...SPELLS.angel, radius: 6.5, core: 3.0, damage: 80, edge: 45, push: 11, chainCount: 6, chainFirstRange: 18, chainHopRange: 9, chainDamage: 38, chainBossDamage: 55, chainBoltClear: 1.6 },
  stand: { ...SPELLS.stand, radius: 9.5, damage: 32, push: 13, secondAt: 0.28, secondDamage: 16, secondPush: 9, sanctuaryLasts: 4, sanctuaryRadius: 5, sanctuaryCoolScale: 0.65 },
  blanket: { ...SPELLS.blanket, lasts: 9.0, radius: 5.5, heals: 25, armor: 0.35, auraSlow: 0.32, reloadBoost: 1.6, pulseEvery: 1.5, pulseDamage: 12, pulsePush: 7 },
  collapse: { ...SPELLS.collapse, lasts: 3.8, radius: 8.5, core: 3.0, dps: 20, pullSpeed: 7.0, damage: 72, edge: 36, push: 9, aftershockDelay: 0.35, aftershockRadius: 9, aftershockDamage: 32, aftershockPush: 8, refundOnMultiKill: 1.0 },
} as const;

/** A card at work: seconds since it was played, and where. */
export interface Cast {
  t: number;
  x: number;
  z: number;
  /** Which way he looked when he played it. */
  heading: number;
  /** Whether this cast was empowered by its section upgrade. */
  upgraded?: boolean;
  /** Optional override duration / pace / aura values when upgraded. */
  lasts?: number;
  pace?: number;
  radius?: number;
  auraSlow?: number;
}
/** How fast time goes for everything but him: 1, or less while Lucid Sight or a shootdodge lasts. */
export function paceOf(
  { sight, hero, upgrades }: { sight: Cast | null; hero?: Pick<Hero, "diving">; upgrades?: ReadonlySet<string> },
  upgraded?: boolean,
): number {
  const isUp = upgraded ?? sight?.upgraded ?? upgrades?.has("sight") ?? false;
  const lasts = sight?.lasts ?? (isUp ? UPGRADED_SPELLS.sight.lasts : SPELLS.sight.lasts);
  const pace = sight?.pace ?? (isUp ? UPGRADED_SPELLS.sight.pace : SPELLS.sight.pace);
  const { enter, leave } = SPELLS.sight;
  const sightPace = sight ? 1 - (1 - pace) * Math.min(smooth(0, enter, sight.t), 1 - smooth(lasts - leave, lasts, sight.t)) : 1;
  return Math.min(sightPace, divePaceOf(hero?.diving));
}

/** Multiplier on one nightmare's pace from the Weighted Blanket aura (multiplicative with `paceOf`). */
export function slowOf(
  { hero, blanket, upgrades }: { hero: { x: number; z: number }; blanket: Cast | null; upgrades?: ReadonlySet<string> },
  at: { x: number; z: number },
  upgraded?: boolean,
): number {
  if (!blanket) return 1;
  const isUp = upgraded ?? blanket.upgraded ?? upgrades?.has("blanket") ?? false;
  const radius = blanket.radius ?? (isUp ? UPGRADED_SPELLS.blanket.radius : SPELLS.blanket.radius);
  const auraSlow = blanket.auraSlow ?? (isUp ? UPGRADED_SPELLS.blanket.auraSlow : SPELLS.blanket.auraSlow);
  return Math.hypot(at.x - hero.x, at.z - hero.z) <= radius ? auraSlow : 1;
}
