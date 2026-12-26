/** The banisher's six weapons: what each can do, in metres, seconds and points. */

export const WEAPON_NAMES = ["lamplighter", "crescent", "telescope", "nightlight", "toy", "mirror"] as const;
export type WeaponName = (typeof WEAPON_NAMES)[number];

export interface Weapon {
  /** Shots before it has to be loaded, and how long that takes. */
  shots: number;
  reload: number;
  /** Seconds from one shot to the next. */
  every: number;
  /** Points of one grain of light, how many leave at once, and how far apart they fly, in radians. */
  damage: number;
  grains: number;
  spread: number;
  /** How many times as much the weak spot costs. */
  weak: number;
  /** From how far on a grain gets weaker, and where it has only a quarter left. */
  fades: readonly [from: number, to: number] | null;
  /** How hard it pushes, next to the revolver. */
  push: number;
  /** Goes through everybody in line, and through the Pursuer's iron. */
  pierces: boolean;
  /** Points in one blow that break an attack, wherever it hits. */
  breaks: number;
  /** Metres by which a near miss still counts. */
  forgive: number;
  /** Radius in metres of concussive splash burst on impact, if any. */
  splash?: number;
  /** Number of ricochet bounces to nearby nightmares on hit, if any. */
  bounces?: number;
  /** Max distance in metres for piercing (unlimited when omitted). */
  pierceRange?: number;
  /** Max ricochet hop distance in metres (6.5 when omitted). */
  bounceRange?: number;
  /** Ricochet damage retention per hop (0.7 when omitted). */
  bounceDecay?: number;
}

export const WEAPONS: Readonly<Record<WeaponName, Weapon>> = {
  // Quick and exact: for weak spots at any distance.
  lamplighter: { shots: 6, reload: 1.1, every: 0.24, damage: 10, grains: 1, spread: 0, weak: 2, fades: null, push: 1, pierces: false, breaks: Infinity, forgive: 0.12 },
  // Two barrels: fells an Intruder in arm's reach and throws back what is left, and tickles whoever is far away.
  crescent: { shots: 2, reload: 1.3, every: 0.38, damage: 6, grains: 9, spread: 0.075, weak: 1.5, fades: [4.5, 12], push: 2.6, pierces: false, breaks: 24, forgive: 0 },
  // One slow shot through all that stand in line.
  telescope: { shots: 1, reload: 1.25, every: 0.2, damage: 45, grains: 1, spread: 0, weak: 2, fades: null, push: 1.8, pierces: true, breaks: Infinity, forgive: 0.12 },
  // Rapid-fire starlight projector carbine.
  nightlight: { shots: 24, reload: 1.35, every: 0.09, damage: 4, grains: 1, spread: 0.035, weak: 1.75, fades: [7, 16], push: 0.45, pierces: false, breaks: Infinity, forgive: 0.1 },
  // Wind-up brass star-cannon with concussive splash burst.
  toy: { shots: 4, reload: 1.45, every: 0.55, damage: 22, grains: 1, spread: 0, weak: 1.5, fades: null, push: 2.2, pierces: false, breaks: 20, forgive: 0.16, splash: 2.6 },
  // Silver-brass prism focus with ricocheting beam.
  mirror: { shots: 5, reload: 1.2, every: 0.34, damage: 16, grains: 1, spread: 0, weak: 2.25, fades: null, push: 0.8, pierces: false, breaks: Infinity, forgive: 0.14, bounces: 2 },
};

/** Upgraded weapon statistics for the level section-transition upgrade system. */
export const UPGRADED_WEAPONS: Readonly<Record<WeaponName, Weapon>> = {
  lamplighter: { ...WEAPONS.lamplighter, shots: 12, reload: 1.25, every: 0.13 },
  crescent: { ...WEAPONS.crescent, shots: 4, damage: 7.5, grains: 14, spread: 0.105, push: 3.4, pierces: true, pierceRange: 7, breaks: 14 },
  telescope: { ...WEAPONS.telescope, reload: 1.05, damage: 65, weak: 2.4 },
  nightlight: { ...WEAPONS.nightlight, shots: 36, every: 0.075, forgive: 0.22 },
  toy: { ...WEAPONS.toy, damage: 30, splash: 4.4 },
  mirror: { ...WEAPONS.mirror, bounces: 5, bounceRange: 8.5, bounceDecay: 0.82 },
};

/** Effective weapon stats for base or upgraded state. */
export const weaponStats = (name: WeaponName, upgraded = false): Weapon => (upgraded ? UPGRADED_WEAPONS[name] : WEAPONS[name]);

/** How long it takes to put one away and have the other up. */
export const SWITCH = 0.36;
