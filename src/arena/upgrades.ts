import { ALL_SPELLS, type Hand, sharing, type Spell, SPELL_NAMES } from "./cards";
import { UPGRADED_WEAPONS, WEAPON_NAMES, type WeaponName } from "./weapons";

/**
 * Single source of truth for the 24 level section-transition upgrades:
 * one awakened upgrade for each of the 6 weapons and 18 cards, of which he holds six at a time.
 */

export type UpgradeId = WeaponName | Spell;

export const UPGRADE_IDS: readonly UpgradeId[] = [...WEAPON_NAMES, ...ALL_SPELLS] as const;

export interface UpgradeDef {
  id: UpgradeId;
  kind: "weapon" | "spell";
  target: WeaponName | Spell;
  name: string;
  baseName: string;
  tagline: string;
  detail: string;
  art: string;
  accent: string;
}

/** Special-mechanic tuning constants for all 6 upgraded weapons. */
export const WEAPON_UPGRADE_TUNE = {
  lamplighter: {
    ...UPGRADED_WEAPONS.lamplighter,
    flareRadius: 1.6,
    flareDamage: 8,
  },
  crescent: {
    ...UPGRADED_WEAPONS.crescent,
  },
  telescope: {
    ...UPGRADED_WEAPONS.telescope,
    resonanceRange: 6,
    resonanceExtra: 2,
    resonanceDamage: 22,
  },
  nightlight: {
    ...UPGRADED_WEAPONS.nightlight,
    volleyEvery: 4,
    volleyGrains: 3,
    volleySpread: 0.025,
    volleyDamage: 6,
  },
  toy: {
    ...UPGRADED_WEAPONS.toy,
    clusterCount: 3,
    clusterFuse: 0.35,
    clusterRadius: 2.2,
    clusterDamage: 14,
    clusterSpeed: 3.8,
    clusterUp: 3.2,
  },
  mirror: {
    ...UPGRADED_WEAPONS.mirror,
    forkOnFirst: true,
  },
} as const;

export const UPGRADES: Readonly<Record<UpgradeId, UpgradeDef>> = {
  lamplighter: {
    id: "lamplighter",
    kind: "weapon",
    target: "lamplighter",
    name: "Twin Lamplighters",
    baseName: "Lamplighter",
    tagline: "Dual-wielded lantern revolvers.",
    detail: "Wield two Lamplighters with 12 rounds and rapid alternating fire. Weak-spot hits erupt in a 1.6m lantern-flare splash for 8 damage.",
    art: "../assets/upgrades-raw/upgrade_lamplighter.jpg",
    accent: "#ffd75e",
  },
  crescent: {
    id: "crescent",
    kind: "weapon",
    target: "crescent",
    name: "Eclipse Barrels",
    baseName: "Crescent",
    tagline: "Piercing lunar blade volleys.",
    detail: "4-shell drum firing 14 silver-gold grains with +25% damage, heavy stagger, and a close-range 7m piercing wave.",
    art: "../assets/upgrades-raw/upgrade_crescent.jpg",
    accent: "#f6c97a",
  },
  telescope: {
    id: "telescope",
    kind: "weapon",
    target: "telescope",
    name: "Astral Rail-Lance",
    baseName: "Telescope",
    tagline: "Constellation-linked starlight beam.",
    detail: "65 base damage, a 2.4x weak-spot multiplier, and faster reloads. Piercing beams arc constellation lightning between struck and nearby nightmares for +22 damage.",
    art: "../assets/upgrades-raw/upgrade_telescope.jpg",
    accent: "#8ee6ff",
  },
  nightlight: {
    id: "nightlight",
    kind: "weapon",
    target: "nightlight",
    name: "Meteor Shower",
    baseName: "Nightlight",
    tagline: "Relentless falling-star carbine.",
    detail: "36-round starlight drum with faster fire and wider targeting forgiveness. Every 4th shot launches a 3-star meteor volley.",
    art: "../assets/expansion-raw/bmem_10.jpg",
    accent: "#ffb974",
  },
  toy: {
    id: "toy",
    kind: "weapon",
    target: "toy",
    name: "Clockwork Supernova",
    baseName: "Favorite Toy",
    tagline: "Cluster-burst brass star mortar.",
    detail: "30 direct damage across a 4.4m blast radius. Impacts scatter 3 bouncing clockwork bomblets that detonate moments later.",
    art: "../assets/upgrades-raw/upgrade_toy.jpg",
    accent: "#ff8c42",
  },
  mirror: {
    id: "mirror",
    kind: "weapon",
    target: "mirror",
    name: "Kaleidoscope Sovereign",
    baseName: "Mirror",
    tagline: "Forking five-bounce prism beam.",
    detail: "Ricochets up to 5 times within 8.5m with 82% damage retention, and forks to a second nearby nightmare on the first bounce.",
    art: "../assets/upgrades-raw/upgrade_mirror.jpg",
    accent: "#d5a6ff",
  },
  sight: {
    id: "sight",
    kind: "spell",
    target: "sight",
    name: "All-Seeing Zenith",
    baseName: "Lucid Sight",
    tagline: "Colossal sky-eye, deeper stillness.",
    detail: "Lasts 9s and slows nightmares to 14% speed. While active, weak-spot shots deal +35% damage and reloads run 1.4x faster.",
    art: "../assets/upgrades-raw/upgrade_sight.jpg",
    accent: "#ffe27a",
  },
  embrace: {
    id: "embrace",
    kind: "spell",
    target: "embrace",
    name: "Astral Chorus",
    baseName: "Embrace",
    tagline: "Twin starlight arms and radiant nova.",
    detail: "Restores 30 health, seizes a second nearby nightmare (or deals +60 damage to a staggered boss), and erupts in a 6m staggering astral nova.",
    art: "../assets/upgrades-raw/upgrade_embrace.jpg",
    accent: "#ffd1f0",
  },
  angel: {
    id: "angel",
    kind: "spell",
    target: "angel",
    name: "Seraph of the Tempest",
    baseName: "Guardian Angel",
    tagline: "Cataclysmic slam and chain lightning.",
    detail: "6.5m slam for 80 damage, then unleashes chain lightning across up to 6 nightmares beyond the crater while clearing incoming bolts.",
    art: "../assets/upgrades-raw/upgrade_angel.jpg",
    accent: "#7ce8ff",
  },
  stand: {
    id: "stand",
    kind: "spell",
    target: "stand",
    name: "Sovereign Bastion",
    baseName: "Stand Tall",
    tagline: "Double shockwave and golden sanctuary.",
    detail: "9.5m twin shockwaves with heavy stagger, leaving a 4s golden sanctuary that destroys incoming bolts and cuts fire cooldown by 35%.",
    art: "../assets/upgrades-raw/upgrade_stand.jpg",
    accent: "#ffcf56",
  },
  blanket: {
    id: "blanket",
    kind: "spell",
    target: "blanket",
    name: "Starlit Cocoon",
    baseName: "Weighted Blanket",
    tagline: "Enduring ward with starlight pulses.",
    detail: "Lasts 9s, restores 25 health, cuts incoming damage by 65%, slows nightmares within 5.5m, and emits a knockback starlight pulse every 1.5s.",
    art: "../assets/upgrades-raw/upgrade_blanket.jpg",
    accent: "#9cc4ff",
  },
  collapse: {
    id: "collapse",
    kind: "spell",
    target: "collapse",
    name: "Event Horizon",
    baseName: "Collapse",
    tagline: "Twin-detonation gravity singularity.",
    detail: "8.5m gravity well with stronger pull and a 72-damage implosion, followed 0.35s later by a 9m supernova. Relights 1 Candle on 2+ kills or a boss hit.",
    art: "../assets/upgrades-raw/upgrade_collapse.jpg",
    accent: "#c490ff",
  },
  walker: {
    id: "walker",
    kind: "spell",
    target: "walker",
    name: "Company of Sleepers",
    baseName: "Sleepwalker",
    tagline: "Two golden doubles that part ways.",
    detail: "Two doubles walk off to either side for 7s, each with 90 health, and burst for 36 damage within 4m. Your shots no longer give you away.",
    art: "../assets/upgrades-raw/upgrade_walker.jpg",
    accent: "#ffd98a",
  },
  thread: {
    id: "thread",
    kind: "spell",
    target: "thread",
    name: "Woven Fate",
    baseName: "Golden Thread",
    tagline: "Seven bound as one.",
    detail: "Sews up to 7 nightmares within 16m for 9s, and 65% of what one takes the others take too. When one of them falls, a jolt of 24 damage runs through all the rest.",
    art: "../assets/upgrades-raw/upgrade_thread.jpg",
    accent: "#ffc861",
  },
  lamp: {
    id: "lamp",
    kind: "spell",
    target: "lamp",
    name: "Every Light On",
    baseName: "Leave the Light On",
    tagline: "Twin beams and a circle of rest.",
    detail: "The lamp burns for 12s with two beams that reach 11m and deal 18 damage a pass. Standing within 3.5m of it restores 3 health a second.",
    art: "../assets/upgrades-raw/upgrade_lamp.jpg",
    accent: "#ffb84d",
  },
  moon: {
    id: "moon",
    kind: "spell",
    target: "moon",
    name: "Full Moon",
    baseName: "Moonstep",
    tagline: "A moonlit landing, and a way back.",
    detail: "Steps up to 13m, deals 36 damage along the way and lands with a 4m burst for 24. For 4.5s the moon behind you stays open: play it again to step back for free.",
    art: "../assets/upgrades-raw/upgrade_moon.jpg",
    accent: "#e8ecff",
  },
  catcher: {
    id: "catcher",
    kind: "spell",
    target: "catcher",
    name: "Web of Dawn",
    baseName: "Dreamcatcher",
    tagline: "A wider web that nothing walks through.",
    detail: "4.6m wide for 8s. Throws back up to 24 bolts for 24 damage each, and hurls back any nightmare that walks into it.",
    art: "../assets/upgrades-raw/upgrade_catcher.jpg",
    accent: "#8fe3df",
  },
  sheep: {
    id: "sheep",
    kind: "spell",
    target: "sheep",
    name: "The Endless Flock",
    baseName: "Counting Sheep",
    tagline: "A great ram and twelve sheep.",
    detail: "A ram charges ahead for 45 damage, then 12 sheep fill a lane 4.2m wide and 22m long. Two hits are enough to put a nightmare to sleep, for 5s.",
    art: "../assets/upgrades-raw/upgrade_sheep.jpg",
    accent: "#fff1d0",
  },
  minutes: {
    id: "minutes",
    kind: "spell",
    target: "minutes",
    name: "Another Hour",
    baseName: "Five More Minutes",
    tagline: "Further back, and ready for more.",
    detail: "Takes you 6s back instead of 4s, with every weapon loaded. Where you stood, a burst deals 24 damage within 3.5m.",
    art: "../assets/upgrades-raw/upgrade_minutes.jpg",
    accent: "#f3c969",
  },
  cranes: {
    id: "cranes",
    kind: "spell",
    target: "cranes",
    name: "A Thousand Cranes",
    baseName: "Paper Cranes",
    tagline: "Ten cranes that come back.",
    detail: "10 cranes circle you for 10s, and each one dives twice: 16 damage and a stagger every time.",
    art: "../assets/upgrades-raw/upgrade_cranes.jpg",
    accent: "#fff0c4",
  },
  wish: {
    id: "wish",
    kind: "spell",
    target: "wish",
    name: "Three Wishes",
    baseName: "Make a Wish",
    tagline: "A star that does not miss.",
    detail: "The great star follows its target to the very end for 150 damage. Two small stars fall after it for 40 damage each within 1.8m.",
    art: "../assets/upgrades-raw/upgrade_wish.jpg",
    accent: "#fff6d8",
  },
  kite: {
    id: "kite",
    kind: "spell",
    target: "kite",
    name: "The Dragon Kite",
    baseName: "The Kite",
    tagline: "A tail with room for three.",
    detail: "Lifts up to 2 more nightmares beside your target. The drop deals 25 damage to everything within 3m.",
    art: "../assets/upgrades-raw/upgrade_kite.jpg",
    accent: "#7fe0dc",
  },
  milk: {
    id: "milk",
    kind: "spell",
    target: "milk",
    name: "Milk and Honey",
    baseName: "Warm Milk",
    tagline: "More warmth than you can drink.",
    detail: "Heals 11 a second for 8s. What you do not need becomes a shield that takes up to 30 damage for you.",
    art: "../assets/upgrades-raw/upgrade_milk.jpg",
    accent: "#ffe9bf",
  },
  musicbox: {
    id: "musicbox",
    kind: "spell",
    target: "musicbox",
    name: "The Last Waltz",
    baseName: "Music Box",
    tagline: "A longer tune with a hard ending.",
    detail: "Everything within 8m dances for 7s, and the last note deals 30 damage to all who heard it.",
    art: "../assets/upgrades-raw/upgrade_musicbox.jpg",
    accent: "#ffc2b0",
  },
};

function shuffle<T>(list: T[], rng: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}

/**
 * Roll up to `count` distinct un-owned upgrade IDs, biased to include both a weapon
 * and an ability upgrade whenever both categories still have un-owned upgrades.
 * Only cards that he holds are offered.
 */
export function rollUpgradeChoices(owned: ReadonlySet<UpgradeId>, rng: () => number, count = 3, hand: Hand = SPELL_NAMES): UpgradeId[] {
  if (count <= 0) return [];
  const weapons = shuffle(WEAPON_NAMES.filter((id) => !owned.has(id)), rng);
  const spells = shuffle(hand.filter((id) => !owned.has(id)), rng);
  const total = weapons.length + spells.length;
  if (total === 0) return [];
  if (total <= count) return shuffle([...weapons, ...spells], rng);

  const picked: UpgradeId[] = [];
  if (count >= 2 && weapons.length > 0 && spells.length > 0) {
    picked.push(weapons.pop()!, spells.pop()!);
  }
  const rest = shuffle([...weapons, ...spells], rng);
  while (picked.length < count && rest.length > 0) picked.push(rest.pop()!);
  return shuffle(picked, rng);
}

/**
 * What is on the table once a card has taken the place of another. The awakening of the one before makes room for the card's own, or,
 * when he has that already, for the next one he lacks: always the same one, so that swapping to and fro is no way to roll again.
 */
export function followHand(choices: readonly UpgradeId[], card: Spell, owned: ReadonlySet<UpgradeId>, hand: Hand): UpgradeId[] {
  const before = sharing(card).find((id) => id !== card && choices.includes(id));
  if (!before) return [...choices];
  const rest = choices.filter((id) => id !== before);
  const next = [card, ...hand, ...WEAPON_NAMES].find((id) => !owned.has(id) && !rest.includes(id));
  return choices.flatMap((id) => (id !== before ? [id] : next ? [next] : []));
}
