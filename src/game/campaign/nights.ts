import type { UpgradeId } from "../../arena/upgrades";
import type { LevelName } from "../../levels/world";
import type { PatientId } from "./story";
import type { TownspersonId } from "./townspeople";

/** Whose nightmare each level is, and in which order the town lets the banisher in. */

/** Somebody in the street who can be spoken to. */
export type NeighbourId = PatientId | TownspersonId;
export type Act = 1 | 2 | 3 | 4;

export interface Night {
  level: LevelName;
  /** Who the banisher talks to before it, and wakes beside. */
  who: NeighbourId;
  /** The nights of an act are open together; the next act opens when all of them are won. */
  act: Act;
  /** They lend him one of two good memories. Each is an upgrade that he has from the first minute. */
  gifts: readonly [UpgradeId, UpgradeId];
}

export const NIGHTS = [
  { level: "train", who: "sayed", act: 1, gifts: ["lamplighter", "blanket"] },
  { level: "street", who: "kamal", act: 1, gifts: ["telescope", "embrace"] },
  { level: "pharmacy", who: "mariam", act: 1, gifts: ["nightlight", "sight"] },
  { level: "rooftops", who: "umm_karim", act: 2, gifts: ["crescent", "stand"] },
  { level: "stairwell", who: "salma", act: 2, gifts: ["toy", "sight"] },
  { level: "bridge", who: "idris", act: 2, gifts: ["telescope", "collapse"] },
  { level: "midnight", who: "hamada", act: 3, gifts: ["mirror", "blanket"] },
  { level: "opera", who: "samira", act: 3, gifts: ["crescent", "angel"] },
  { level: "shuttered", who: "esmat", act: 4, gifts: ["lamplighter", "embrace"] },
] as const satisfies readonly Night[];

export const LEVEL_NAMES: readonly LevelName[] = NIGHTS.map(({ level }) => level);
export const nightAt = (level: LevelName): Night => NIGHTS.find((night) => night.level === level)!;
export const nightOf = (who: string | null): Night | undefined => NIGHTS.find((night) => night.who === who);
export const isLevel = (name: string | null): name is LevelName => (LEVEL_NAMES as readonly (string | null)[]).includes(name);
