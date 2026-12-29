import { barOf, isBetween, kindOf } from "./bars";
import { clamp, lengthOf, type World } from "./world";

/** How far he came in a part before he fell, for the screen that says so. */

export interface Mark {
  /** 0 is the way through the part, 1 the boss, 2 its second form. */
  stage: number;
  /** How much of that he had behind him, 0 to 1. */
  share: number;
  /** What the boss is called in that form. */
  boss?: string;
}

export function markOf(w: World): Mark {
  const { level, part } = w;
  const boss = w.foes.find((foe) => kindOf(foe).boss);
  if (boss) {
    const { title, health } = barOf(boss);
    return { stage: 1 + Number(boss.own.form ?? 0), share: isBetween(boss) ? 1 : clamp(1 - boss.health / health, 0, 1), boss: title };
  }
  const { at } = level.parts[part]!;
  const end = level.parts[part + 1]?.at ?? level.beats.find(({ id }) => id === level.meeting?.beat)?.at ?? lengthOf(level);
  return { stage: 0, share: clamp((w.most - at) / Math.max(1, end - at), 0, 1) };
}

export const isFurther = (a: Mark, b: Mark): boolean => a.stage > b.stage || (a.stage === b.stage && a.share > b.share);

/** Never that all is done: it was not. */
const percent = (share: number): number => Math.min(99, Math.floor(share * 100));
const said = ({ share, boss }: Mark): string => (boss ? `${boss}: ${100 - percent(share)}% health left` : `${percent(share)}% of the way through`);

export interface FallWords {
  /** Where he fell, and the bar that shows it. */
  said: string;
  share: number;
  /** His best try before this one, on the same bar; null where there was none, or this one was better. */
  best: { said: string; share: number } | null;
  /** This try went further than any before it. */
  record: boolean;
}
/** What the screen says; `before` is the furthest he had come in this part until now. */
export function fallWords(now: Mark, before: Mark | null): FallWords {
  const record = before !== null && isFurther(now, before);
  // A best that lies in a later stage stands at the end of this one.
  const best = before && !record ? { said: `Best: ${before.stage === now.stage && now.stage === 0 ? `${percent(before.share)}%` : said(before)}`, share: before.stage > now.stage ? 1 : before.share } : null;
  return { said: said(now), share: now.share, best, record };
}
