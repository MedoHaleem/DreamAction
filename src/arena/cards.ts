import { divePaceOf, type Hero, smooth } from "./banisher";

/** The cards he plays: what each costs and does, and what they do to the time of everybody else. How they are played is told by the fight he is in. */

export const SPELL_NAMES = ["sight", "embrace", "angel", "stand", "blanket", "collapse"] as const;
/** One of the six he begins with. The arena knows no others. */
export type FirstSpell = (typeof SPELL_NAMES)[number];
/** Each of these, and each of `THIRD_SPELLS`, can take the place of the one it stands beside in `SPELL_NAMES`: the same key and the same cost. Only the levels know them. */
export const NEW_SPELLS = ["walker", "thread", "lamp", "moon", "catcher", "sheep"] as const;
export const THIRD_SPELLS = ["minutes", "cranes", "wish", "kite", "milk", "musicbox"] as const;
export type SecondSpell = (typeof NEW_SPELLS)[number];
export type ThirdSpell = (typeof THIRD_SPELLS)[number];
export type NewSpell = SecondSpell | ThirdSpell;
export type Spell = FirstSpell | NewSpell;
const SETS: readonly (readonly Spell[])[] = [SPELL_NAMES, NEW_SPELLS, THIRD_SPELLS];
export const ALL_SPELLS: readonly Spell[] = SETS.flat();
export const isNew = (spell: Spell): spell is NewSpell => !(SPELL_NAMES as readonly Spell[]).includes(spell);
export const isThird = (spell: Spell): spell is ThirdSpell => (THIRD_SPELLS as readonly Spell[]).includes(spell);

/** The six cards in his hand, each in its place, in the order of `SPELL_NAMES`. */
export type Hand = readonly Spell[];
const PLACES: ReadonlyMap<Spell, number> = new Map(SETS.flatMap((set) => set.map((spell, i): [Spell, number] => [spell, i])));
export const placeOf = (spell: Spell): number => PLACES.get(spell)!;
/** All cards that share its key, itself among them. */
export const sharing = (spell: Spell): Spell[] => SETS.map((set) => set[placeOf(spell)]!);
/** The next one on the same key, round and round. */
export const nextOf = (spell: Spell): Spell => {
  const all = sharing(spell);
  return all[(all.indexOf(spell) + 1) % all.length]!;
};
/** The hand in which this card has taken the place of the one that was on its key. */
export const withCard = (hand: Hand, spell: Spell): Spell[] => hand.map((one, i) => (i === placeOf(spell) ? spell : one));
/** Whether something read from a save is a hand: one card for every key, each in its place. */
export const isHand = (hand: unknown): hand is Spell[] => Array.isArray(hand) && hand.length === SPELL_NAMES.length && hand.every((one, i) => PLACES.get(one) === i);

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
  /** Sleepwalker: a golden double walks ahead, and nightmares within `draws` go for it. A boss is fooled for `boss` seconds only; a shot fired within `wakes` of one shows it who is real. */
  walker: { cost: 1, lasts: 5, health: 60, speed: 2, draws: 12, wakes: 3, boss: 1.5, radius: 3, damage: 20, push: 7 },
  /** Golden Thread: `share` of what one of the sewn is dealt the others are dealt too, and a boss `boss` of it. */
  thread: { cost: 2, lasts: 6, reach: 13, most: 4, share: 0.5, boss: 0.25 },
  /** Leave the Light On: a street lamp grows, and its beam goes round once in `round` seconds. What it has touched shows its weak spot for `opens` seconds. */
  lamp: { cost: 3, lasts: 10, grows: 0.7, reach: 8, beams: 1, round: 2.5, damage: 14, opens: 2 },
  /** Moonstep: through a crescent moon to where he looks, in `goes` seconds; whoever stands within `wide` of the way is struck. */
  moon: { cost: 1, lasts: 0.9, goes: 0.2, reach: 10, wide: 1.1, damage: 22, push: 5 },
  /** Dreamcatcher: a web before him that turns with him and throws back up to `most` bolts. */
  catcher: { cost: 2, lasts: 5, wide: 3, most: 10, damage: 15 },
  /** Counting Sheep: `count` sheep of cloud, one every `every` seconds, along a lane. Whoever is counted `sleepsAt` times falls asleep; the first shot at a sleeper counts `dreams` times. */
  sheep: { cost: 3, count: 7, every: 0.2, speed: 13.5, long: 16, wide: 3, spread: 0.6, damage: 12, push: 5, sleepsAt: 3, sleeps: 3, dreams: 2 },
  /** Five More Minutes: over his own footsteps to where he stood `back` seconds ago, with the health he had there if that is more. `lasts` is how long he waits for the next one. */
  minutes: { cost: 1, back: 4, goes: 0.5, lasts: 12 },
  /** Paper Cranes: `count` of them circle him, and each dives `dives` times at a nightmare within `near`; the same one is struck again after `again` seconds. */
  cranes: { cost: 2, lasts: 10, count: 7, dives: 1, near: 4, damage: 16, push: 3, speed: 15, again: 0.7 },
  /** Make a Wish: after `falls` seconds a star comes down. Its ring goes with the target and stands still for the last `stills`; whoever is within `under` of the middle and nearest to it takes `damage`, all others `edge`. */
  wish: { cost: 3, falls: 1.5, stills: 0.4, lasts: 2.6, reach: 26, wide: 0.35, damage: 150, edge: 40, radius: 2.5, under: 1, push: 8 },
  /** The Kite: holds one nightmare `high` above its place, lower under a ceiling and not at all with less than `room`. A boss is only dazed. */
  kite: { cost: 1, lasts: 3.65, rises: 0.4, holds: 3, drops: 0.25, reach: 14, wide: 0.3, high: 1.7, room: 0.7, damage: 25, dazes: 1.3 },
  /** Warm Milk: within `radius` of the cup he heals `heals` a second; a blow stops that for `hush` seconds. */
  milk: { cost: 2, lasts: 6, radius: 2.5, heals: 8, hush: 1.5 },
  /** Music Box: whoever hears it dances on the spot, until `stops` of its health is lost. A boss only slows down. */
  musicbox: { cost: 3, lasts: 5, radius: 6, stops: 1 / 3, slows: 0.5, turns: 3.4, strides: 1 },
} as const;

/** Upgraded spell tuning values used by `paceOf`, `slowOf`, and level card execution. */
export const UPGRADED_SPELLS = {
  sight: { ...SPELLS.sight, lasts: 9, pace: 0.14, weakBonus: 1.35, reloadBoost: 1.4 },
  embrace: { ...SPELLS.embrace, heals: 30, novaRadius: 6, novaDamage: 32, extraRange: 8, bossBonus: 60 },
  angel: { ...SPELLS.angel, radius: 6.5, core: 3.0, damage: 80, edge: 45, push: 11, chainCount: 6, chainFirstRange: 18, chainHopRange: 9, chainDamage: 38, chainBossDamage: 55, chainBoltClear: 1.6 },
  stand: { ...SPELLS.stand, radius: 9.5, damage: 32, push: 13, secondAt: 0.28, secondDamage: 16, secondPush: 9, sanctuaryLasts: 4, sanctuaryRadius: 5, sanctuaryCoolScale: 0.65 },
  blanket: { ...SPELLS.blanket, lasts: 9.0, radius: 5.5, heals: 25, armor: 0.35, auraSlow: 0.32, reloadBoost: 1.6, pulseEvery: 1.5, pulseDamage: 12, pulsePush: 7 },
  collapse: { ...SPELLS.collapse, lasts: 3.8, radius: 8.5, core: 3.0, dps: 20, pullSpeed: 7.0, damage: 72, edge: 36, push: 9, aftershockDelay: 0.35, aftershockRadius: 9, aftershockDamage: 32, aftershockPush: 8, refundOnMultiKill: 1.0 },
  /** Company of Sleepers: two doubles that part ways, and shots no longer give him away. */
  walker: { ...SPELLS.walker, lasts: 7, health: 90, radius: 4, damage: 36, push: 9, apart: 0.6 },
  /** Woven Fate: when one of the sewn falls, `jolt` runs along the threads to all the others. */
  thread: { ...SPELLS.thread, lasts: 9, reach: 16, most: 7, share: 0.65, boss: 0.35, jolt: 24 },
  /** Every Light On: two beams, and he heals `heals` a second within `warms` of the lamp. */
  lamp: { ...SPELLS.lamp, lasts: 12, reach: 11, beams: 2, damage: 18, warms: 3.5, heals: 3 },
  /** Full Moon: he comes out with a blow, and until it sets the way back is open once, for nothing. */
  moon: { ...SPELLS.moon, lasts: 4.5, reach: 13, damage: 36, push: 7, radius: 4, burst: 24 },
  /** Web of Dawn: wider, and it throws back whoever walks into it. */
  catcher: { ...SPELLS.catcher, lasts: 8, wide: 4.6, most: 24, damage: 24, shoves: 10, shovePush: 9, shoveEvery: 0.8 },
  /** The Endless Flock: a great ram goes before twelve sheep, and two of them are enough to fall asleep. */
  sheep: { ...SPELLS.sheep, count: 12, every: 0.17, long: 22, wide: 4.2, sleepsAt: 2, sleeps: 5, ram: 45, ramPush: 12, ramWide: 1.8 },
  /** Another Hour: further back, with every weapon loaded; what he leaves bursts. */
  minutes: { ...SPELLS.minutes, back: 6, burstAt: 0.3, burst: 24, radius: 3.5, push: 8 },
  /** A Thousand Cranes: each comes back once. */
  cranes: { ...SPELLS.cranes, count: 10, dives: 2 },
  /** Three Wishes: the star follows its target to the end, and two small ones come down after it. */
  wish: { ...SPELLS.wish, lasts: 3.4, small: 40, smallRadius: 1.8, smallEvery: 0.35, smallReach: 6, smallPush: 5 },
  /** The Dragon Kite: its tail takes `more` of those `beside` it, and the drop hurts all around. */
  kite: { ...SPELLS.kite, more: 2, beside: 3.5, radius: 3, push: 6 },
  /** Milk and Honey: what is too much for him becomes a shield. */
  milk: { ...SPELLS.milk, lasts: 8, heals: 11, shield: 30 },
  /** The Last Waltz: the last note strikes all who heard it. */
  musicbox: { ...SPELLS.musicbox, lasts: 7, radius: 8, last: 30 },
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
