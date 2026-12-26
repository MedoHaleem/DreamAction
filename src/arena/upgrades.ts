import { type Spell, SPELL_NAMES, UPGRADED_SPELLS } from "./spells";
import { UPGRADED_WEAPONS, WEAPON_NAMES, type WeaponName, weaponStats } from "./weapons";

/**
 * Single source of truth for the 12 level section-transition upgrades:
 * one awakened upgrade for each of the 6 weapons and 6 abilities.
 */

export type UpgradeId = WeaponName | Spell;

export const UPGRADE_IDS: readonly UpgradeId[] = [...WEAPON_NAMES, ...SPELL_NAMES] as const;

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
    pierceRange: 7,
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
    bounceRange: 8.5,
    bounceDecay: 0.82,
    forkOnFirst: true,
  },
} as const;

/** Special-mechanic tuning constants for all 6 upgraded abilities. */
export const SPELL_UPGRADE_TUNE = UPGRADED_SPELLS;

export const UPGRADE_TUNE = {
  weapons: WEAPON_UPGRADE_TUNE,
  spells: SPELL_UPGRADE_TUNE,
} as const;

export { UPGRADED_SPELLS, UPGRADED_WEAPONS, weaponStats };

export const UPGRADES: Readonly<Record<UpgradeId, UpgradeDef>> = {
  lamplighter: {
    id: "lamplighter",
    kind: "weapon",
    target: "lamplighter",
    name: "Twin Lamplighters",
    baseName: "Lamplighter",
    tagline: "Dual-wielded lantern revolvers.",
    detail: "Hold two Lamplighters with 12 rounds and rapid alternating fire. Weakspot hits erupt in a 1.6m lantern-flare splash.",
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
    detail: "4-shell drum firing 14 silver-gold grains with +25% damage, strong stagger, and a close-range 7m piercing wave.",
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
    detail: "65 base damage, 2.4x weakspots, and faster reload. Piercing shots arc constellation lightning across hit and nearby foes for +22 dmg.",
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
    detail: "36-round starlight drum with faster fire and wider aim forgiveness. Every 4th shot launches a 3-star meteor volley.",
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
    detail: "30 direct damage with a 4.4m blast radius. Impacts scatter 3 bouncing clockwork sub-munitions that detonate moments later.",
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
    detail: "Ricochets up to 5 times across 8.5m with 82% damage retention, and forks to a second nearby nightmare on the first bounce.",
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
    detail: "Lasts 9s and slows nightmares to 14% speed. While active, weakspot shots deal +35% damage and reloads run 1.4x faster.",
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
    detail: "Heals 30 HP, seizes a second nearby nightmare (or +60 damage to a staggered boss), and bursts in a 6m staggering astral nova.",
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
    detail: "6.5m slam for 80 damage, then unleashes chain lightning striking up to 6 nightmares outside the crater while clearing bolts.",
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
    detail: "9.5m twin shockwaves for heavy stagger, leaving a 4s sanctuary ring that destroys enemy bolts and cuts fire cooldown by 35%.",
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
    detail: "Lasts 9s, heals 25 HP, cuts damage by 65%, slows foes within 5.5m, and emits a knockback starlight pulse every 1.5s.",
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
    detail: "8.5m gravity well with stronger pull and 72-damage implosion, followed 0.35s later by a 9m supernova. Relights 1 candle on 2+ kills or boss hit.",
    art: "../assets/upgrades-raw/upgrade_collapse.jpg",
    accent: "#c490ff",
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
 */
export function rollUpgradeChoices(owned: ReadonlySet<UpgradeId>, rng: () => number, count = 3): UpgradeId[] {
  if (count <= 0) return [];
  const weapons = shuffle(WEAPON_NAMES.filter((id) => !owned.has(id)), rng);
  const spells = shuffle(SPELL_NAMES.filter((id) => !owned.has(id)), rng);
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
