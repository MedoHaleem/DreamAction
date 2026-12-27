import { UPGRADE_IDS, type UpgradeId } from "../../arena/upgrades";
import type { LevelName } from "../../levels/world";
import { type Act, isLevel, LEVEL_NAMES, nightAt, NIGHTS } from "./nights";
import type { Waking } from "./night-story";

/**
 * How far the campaign has come. The town and the levels are separate pages, so this is also how they tell each
 * other what happened: the town writes who he goes to (`entered`), the level writes how it ended (`woke`), and
 * the town plays that waking once (`told`).
 */

export const JOURNEY_KEY = "da_campaign";
const VERSION = 1;

/** `agreed` means they gave permission, so their dream can be entered. */
export type NightStatus = "new" | "agreed" | "won";

export interface NightProgress {
  status: NightStatus;
  /** How often he went in. */
  tries: number;
  /** The memory he last carried in. */
  gift?: UpgradeId;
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

export const entered = (journey: Journey, level: LevelName, gift: UpgradeId): Journey =>
  ({ ...change(agreed(journey, level), level, { gift, tries: journey.nights[level].tries + 1 }), inside: level, waking: null });

/**
 * Ignored unless he is in that dream, so that a page opened by hand changes nothing. Only a win may come late: the
 * town, opened in a second tab meanwhile, has taken him for awake.
 */
export function woke(journey: Journey, level: LevelName, how: Waking): Journey {
  const { status, tries } = journey.nights[level];
  const late = how === "won" && journey.inside === null && status === "agreed" && tries > 0;
  if (journey.inside !== level && !late) return journey;
  const news = status !== "won";
  const next = how === "won" ? change(journey, level, { status: "won" }) : journey;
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

/** Anything missing, damaged or from another version starts a new campaign. A memory or a waking that makes no sense is only forgotten. */
export function loadJourney(storage: JourneyStorage | null): Journey {
  try {
    const saved = JSON.parse(storage?.getItem(JOURNEY_KEY) ?? "null") as Journey | null;
    if (saved?.version === VERSION && LEVEL_NAMES.every((level) => isNight(saved.nights?.[level]))) {
      const { nights, inside, waking } = saved;
      for (const level of LEVEL_NAMES) {
        const { gift } = nights[level];
        if (gift !== undefined && !UPGRADE_IDS.includes(gift)) delete nights[level].gift;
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
