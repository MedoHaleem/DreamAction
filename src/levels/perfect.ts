import { DODGE } from "../arena/banisher";
import type { Level, Orders, World } from "./world";

/**
 * A perfect dive: he throws himself aside in the last moment before a blow that would have landed. It costs no bullet time and
 * gives a little light. Whether one would have is not guessed: as he dives, the next moment is played beside this one on a copy of
 * the world in which he does not. So it holds for every nightmare, every boss and whatever a place itself does, without any of them knowing of it.
 */
export const PERFECT = {
  /** Seconds of the dream within which the blow would have landed. */
  within: 0.2,
  /** Of a star. */
  stars: 0.25,
} as const;

/** What a level is made of never changes while it is played, so a copy of the world shares it. */
const plans = new WeakMap<Level, ReadonlySet<object>>();
function planOf(level: Level): ReadonlySet<object> {
  let all = plans.get(level) as Set<object> | undefined;
  if (all) return all;
  all = new Set();
  const open: unknown[] = [level];
  while (open.length > 0) {
    const one = open.pop();
    if (one === null || typeof one !== "object" || all.has(one)) continue;
    all.add(one);
    open.push(...Object.values(one));
  }
  plans.set(level, all);
  return all;
}

/** A world of its own that goes on from here; nothing that happens in it is felt in the other. */
export function copyWorld(w: World): World {
  const shared = planOf(w.level);
  const made = new Map<object, unknown>();
  const copy = (one: unknown): unknown => {
    if (one === null || typeof one !== "object" || shared.has(one)) return one;
    const there = made.get(one);
    if (there) return there;
    if (one instanceof Map) {
      const map = new Map();
      made.set(one, map);
      for (const [key, value] of one) map.set(copy(key), copy(value));
      return map;
    }
    if (one instanceof Set) {
      const set = new Set();
      made.set(one, set);
      for (const value of one) set.add(copy(value));
      return set;
    }
    const next: Record<string, unknown> | unknown[] = Array.isArray(one) ? [] : {};
    made.set(one, next);
    for (const [key, value] of Object.entries(one)) (next as Record<string, unknown>)[key] = copy(value);
    return next;
  };
  // What has happened already, and the notes on how nightmares thought, are of no use to it.
  const { events, ai, brink, ...rest } = w;
  return copy({ ...rest, events: [], ...(ai && { ai: { ...ai, trace: [], maxTrace: 0 } }) }) as World;
}

/** The moment after he dived, in worlds in which he did not. */
export interface Brink {
  others: { w: World; orders: Orders }[];
  /** Seconds of the dream, and of his own, at which it is over. */
  until: number;
  ends: number;
}
type Advance = (w: World, orders: Orders) => void;

/** To be called before he is in the air: in one world he stands where he is, in the other he goes on as he goes. */
export function watchBrink(w: World, orders: Orders): Brink | null {
  if (w.meet || w.won !== null) return null;
  const stays: Orders = { ...orders, ahead: 0, right: 0, sprint: false, dodge: false, dive: false, fire: false, cast: null, weapon: null };
  const goes = orders.ahead !== 0 || orders.right !== 0;
  return {
    others: [stays, ...(goes ? [{ ...stays, ahead: orders.ahead, right: orders.right }] : [])].map((instead) => ({ w: copyWorld(w), orders: instead })),
    until: w.dream + PERFECT.within,
    // While the dream is slowed, he is long out of the dive before it is over.
    ends: w.time + DODGE.safe,
  };
}

/** Goes on by one step in the other worlds, so that no single picture has to wait for all of it. True as soon as he is hurt in one. */
export function stepBrink(w: World, advance: Advance): boolean {
  const { brink } = w;
  if (!brink) return false;
  for (const { w: other, orders } of brink.others) {
    advance(other, orders);
    if (other.events.some(({ kind }) => kind === "hurt")) {
      w.brink = null;
      return true;
    }
    other.events.length = 0;
  }
  brink.others = brink.others.filter(({ w: other }) => !other.over && other.dream < brink.until && other.time < brink.ends);
  if (brink.others.length === 0 || !w.hero.diving) w.brink = null;
  return false;
}
