import { isHand, type Spell } from "../../arena/cards";
import { UPGRADE_IDS, type UpgradeId } from "../../arena/upgrades";
import type { LevelName } from "../../levels/world";
import { type Act, isLevel, LEVEL_NAMES, nightAt, NIGHTS } from "./nights";
import type { Waking } from "./night-story";

/**
 * How far the campaign has come. The town and the levels are separate pages, so this is also how they tell each
 * other what happened: the town writes who he goes to (`entered`, or `resumed` for a dream that is still open), the
 * level writes how far he came (`reached`) and how it ended (`woke`), and the town plays that waking once (`told`).
 */

export const JOURNEY_KEY = "da_campaign";
const VERSION = 1;

/** `agreed` means they gave permission, so their dream can be entered. */
export type NightStatus = "new" | "agreed" | "won";

/** The part of a dream that he came to last, and what he had there. The first part is the beginning, and never kept. */
export interface Reached {
  /** Counted from 0, as the level does. */
  part: number;
  upgrades: UpgradeId[];
  /** The cards that were on the table when the page closed. */
  choices?: UpgradeId[];
  /** The cards he held, where he had changed any. */
  hand?: Spell[];
  /** Seconds of play and tries until then, for the words at the end. */
  spent: number;
  tries: number;
}

export interface NightProgress {
  status: NightStatus;
  /** How often he went in. */
  tries: number;
  /** The memory he last carried in. */
  gift?: UpgradeId;
  /** Their dream is still open, and goes on from here. */
  reached?: Reached;
}

export interface Journey {
  version: typeof VERSION;
  nights: Record<LevelName, NightProgress>;
  /** The dream he is in, or was in when the page was closed. */
  inside: LevelName | null;
  /** A waking that the town has not told yet; `news` is false when that night had been won before. */
  waking: { level: LevelName; how: Waking; news: boolean } | null;
  prologueSeen: boolean;
  /** The last act whose opening scene was seen. */
  actSeen: Act;
  endingSeen: boolean;
}

export type JourneyStorage = Pick<Storage, "getItem" | "setItem">;

const change = (journey: Journey, level: LevelName, next: Partial<NightProgress>): Journey =>
  ({ ...journey, nights: { ...journey.nights, [level]: { ...journey.nights[level], ...next } } });

// ---------- Transitions ----------

export const restart = (): Journey => ({
  version: VERSION,
  nights: Object.fromEntries(LEVEL_NAMES.map((level) => [level, { status: "new", tries: 0 }])) as Journey["nights"],
  inside: null, waking: null, prologueSeen: false, actSeen: 1, endingSeen: false,
});

export const agreed = (journey: Journey, level: LevelName): Journey =>
  journey.nights[level].status === "new" ? change(journey, level, { status: "agreed" }) : journey;

/** A new dream. One that was still open is given up. */
export const entered = (journey: Journey, level: LevelName, gift: UpgradeId): Journey =>
  ({ ...change(agreed(journey, level), level, { gift, tries: journey.nights[level].tries + 1, reached: undefined }), inside: level, waking: null });

/** Back into the dream that is still open. He never failed it, so it is no new try. */
export const resumed = (journey: Journey, level: LevelName): Journey => ({ ...journey, inside: level, waking: null });

/** He is not in that dream any more, as far as the save knows: the town, opened in a second tab meanwhile, has taken him for awake. */
const isLate = ({ inside, nights }: Journey, level: LevelName): boolean => inside === null && nights[level].status === "agreed" && nights[level].tries > 0;

/** He came to a part of the dream; null is its beginning. Ignored like a waking, but what is reached may come late as well. */
export const reached = (journey: Journey, level: LevelName, at: Reached | null): Journey =>
  journey.inside === level || isLate(journey, level) ? change(journey, level, { reached: at ?? undefined }) : journey;

/** Ignored unless he is in that dream, so that a page opened by hand changes nothing. Only a win may come late. */
export function woke(journey: Journey, level: LevelName, how: Waking): Journey {
  if (journey.inside !== level && !(how === "won" && isLate(journey, level))) return journey;
  const news = !isWon(journey, level);
  const next = how === "won" ? change(journey, level, { status: "won", reached: undefined }) : journey;
  return { ...next, inside: null, waking: { level, how, news } };
}

export const told = (journey: Journey): Journey => ({ ...journey, waking: null });
export const prologueSeen = (journey: Journey): Journey => ({ ...journey, prologueSeen: true });
export const actSeen = (journey: Journey): Journey => ({ ...journey, actSeen: openAct(journey) });
export const endingSeen = (journey: Journey): Journey => ({ ...journey, endingSeen: true });

// ---------- Readings ----------

export const isWon = (journey: Journey, level: LevelName): boolean => journey.nights[level].status === "won";
export const wonCount = (journey: Journey): number => LEVEL_NAMES.filter((level) => isWon(journey, level)).length;

/** The latest act whose people can be helped: each opens when every night before it is won. */
export function openAct(journey: Journey): Act {
  const waiting = NIGHTS.find(({ level }) => !isWon(journey, level));
  return waiting?.act ?? 4;
}
export const isOpen = (journey: Journey, level: LevelName): boolean => nightAt(level).act <= openAct(journey);
export const actIsDue = (journey: Journey): boolean => openAct(journey) > journey.actSeen;
export const endingIsDue = (journey: Journey): boolean => !journey.endingSeen && wonCount(journey) === NIGHTS.length;
export const hasStarted = (journey: Journey): boolean => journey.prologueSeen || LEVEL_NAMES.some((level) => journey.nights[level].status !== "new");

// ---------- Save and load ----------

const isNight = (value: unknown): value is NightProgress => {
  if (!value || typeof value !== "object") return false;
  const { status, tries } = value as Record<string, unknown>;
  return ["new", "agreed", "won"].includes(status as string) && Number.isInteger(tries) && (tries as number) >= 0;
};

const isCount = (value: unknown, least: number): value is number => Number.isInteger(value) && (value as number) >= least;
const areUpgrades = (value: unknown): value is UpgradeId[] => Array.isArray(value) && value.every((one) => UPGRADE_IDS.includes(one));

/** Null when it makes no sense: then the dream begins at its beginning. */
function reachedIn(value: unknown): Reached | null {
  if (!value || typeof value !== "object") return null;
  const { part, upgrades, choices, hand, spent, tries } = value as Record<string, unknown>;
  if (!isCount(part, 1) || !areUpgrades(upgrades)) return null;
  const open = areUpgrades(choices) ? choices.filter((one) => !upgrades.includes(one)) : [];
  return {
    part, upgrades, ...(open.length > 0 ? { choices: open } : {}), ...(isHand(hand) ? { hand } : {}),
    spent: Number.isFinite(spent) && (spent as number) > 0 ? (spent as number) : 0,
    tries: isCount(tries, 1) ? tries : 1,
  };
}

/** Anything missing, damaged or from another version starts a new campaign. A memory, a waking or a part reached that makes no sense is only forgotten. */
export function loadJourney(storage: JourneyStorage | null): Journey {
  try {
    const saved = JSON.parse(storage?.getItem(JOURNEY_KEY) ?? "null") as Journey | null;
    if (saved?.version === VERSION && LEVEL_NAMES.every((level) => isNight(saved.nights?.[level]))) {
      const { nights, inside, waking } = saved;
      for (const level of LEVEL_NAMES) {
        const night = nights[level];
        if (night.gift !== undefined && !UPGRADE_IDS.includes(night.gift)) delete night.gift;
        const at = reachedIn(night.reached);
        if (at && night.gift) night.reached = at;
        else delete night.reached;
      }
      return {
        version: VERSION, nights,
        inside: isLevel(inside) ? inside : null,
        waking: waking && isLevel(waking.level) && ["won", "left"].includes(waking.how) ? { level: waking.level, how: waking.how, news: waking.news !== false } : null,
        prologueSeen: saved.prologueSeen === true,
        actSeen: ([1, 2, 3, 4] as const).find((act) => act === saved.actSeen) ?? 1,
        endingSeen: saved.endingSeen === true,
      };
    }
  } catch {
    // Unreadable storage or broken text: start over.
  }
  return restart();
}

/** Answers whether it was kept. */
export function saveJourney(storage: JourneyStorage | null, journey: Journey): boolean {
  try {
    storage?.setItem(JOURNEY_KEY, JSON.stringify(journey));
    return storage !== null;
  } catch {
    // Private mode or full storage. The level is another page, so without a save no dream can be entered.
    return false;
  }
}

/** The browser's own storage, or null where it is locked away. */
export function browserStorage(): JourneyStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
