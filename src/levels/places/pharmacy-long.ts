import { kindOf } from "../bars";
import { footing, pushOut } from "../ground";
import { type Beat, flatGap, type Floor, type Gift, headingTo, type Leap, moodOf, type Orders, type Pose, sees, tell, type Wall, type World } from "../world";
import type { Section } from "./pharmacy-common";
import { garden, type Garden } from "./pharmacy-garden";
import { lab, type Lab } from "./pharmacy-lab";
import * as rules from "./pharmacy-rules";
import { type Scales, scales } from "./pharmacy-scales";
import { stacks, type Stacks } from "./pharmacy-stacks";
import { deepOf, type Tops, tops } from "./pharmacy-tops";
import { tubes, type Tubes } from "./pharmacy-tubes";
import { type Watched, watched } from "./pharmacy-watched";
import { PART } from "./pharmacy-way";

/** The stretches that he seeks and collects in, put together with the rules of the first one. */

export interface LongOwn extends rules.PharmacyOwn {
  stacks: Stacks;
  tubes: Tubes;
  lab: Lab;
  scales: Scales;
  tops: Tops;
  garden: Garden;
  watched: Watched;
  /** For nightmares out of his sight, by number: seconds since they were seen last. */
  hidden: Record<number, number>;
}
const SECTIONS = { stacks, tubes, lab, scales, tops, garden, watched } as const;
type Name = keyof typeof SECTIONS;
const all = Object.entries(SECTIONS) as [Name, Section<any>][];

export const floors: readonly Floor[] = all.flatMap(([, one]) => one.floors);
export const walls: readonly Wall[] = all.flatMap(([, one]) => one.walls);
export const movers: Readonly<Record<string, Pose>> = Object.assign({}, rules.movers, ...all.map(([, one]) => one.movers));
export const leaps: readonly Leap[] = all.flatMap(([, one]) => one.leaps ?? []);
export const gifts: readonly Gift[] = all.flatMap(([, one]) => one.gifts);
export const beatsOf = (name: Name): readonly Beat[] => SECTIONS[name].beats;

/** Those who stood in the hall at first have gone by the time he looks into it again; others stand there then. */
const FIRST = /^(standing|behind|called) /;
function clears(w: World): void {
  for (const { id } of w.level.walls) if (id && FIRST.test(id)) w.off.add(id);
}

/** The share of a shot that nightmares feel, by part, unless a beat says otherwise: he comes with a gift more every second part, and they stand up to it. */
const GUARD: Readonly<Partial<Record<number, number>>> = { [PART.stacks]: 0.9, [PART.tubes]: 0.88, [PART.lab]: 0.85, [PART.scales]: 0.85, [PART.windows]: 0.82, [PART.tops]: 0.8, [PART.store]: 0.8, [PART.glass]: 0.78, [PART.watched]: 0.75, [PART.cold]: 0.75, [PART.round]: 0.75 };

const BOSS_GUARD = 0.6;

/** Seconds without sight of him after which somebody whom he still has to fell comes out near to him instead, and how near. */
const STRAYS = { after: 7, near: [6.5, 5.5, 7.5, 4.6], turns: [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI] } as const;
/** Nobody is left behind a shelf that has shut, or lost in another room, while a beat waits for his fall. */
function bringsNear(w: World<LongOwn>, dt: number): void {
  const { hero, own } = w;
  if (w.meet || hero.leap || !hero.on) return;
  for (const foe of w.foes) {
    const { boss, tune } = kindOf(foe);
    // On top of the aisle what crawls cannot leap across as he does: it comes over the edge on his side.
    const cutOff = w.part === PART.tops && hero.y > 5.2 && !tune.flies && foe.x > 1.5 !== hero.x > 1.5;
    if (boss || tune.rooted || foe.mood === "held" || foe.mood === "rise" || (!cutOff && (sees(w, foe, hero) || sees(w, hero, foe)))) {
      delete own.hidden[foe.id];
      continue;
    }
    const hidden = (own.hidden[foe.id] ?? 0) + dt;
    own.hidden[foe.id] = hidden;
    if (hidden < STRAYS.after || Math.floor(hidden * 2) === Math.floor((hidden - dt) * 2)) continue;
    const places = STRAYS.near.flatMap((far) => STRAYS.turns.map((turn) => ({ x: hero.x + Math.sin(hero.yaw + turn) * far, z: hero.z + Math.cos(hero.yaw + turn) * far })));
    const at = places.find(({ x, z }) => {
      const under = footing(w, { x, y: hero.y, z }, 0.7);
      if (!under || Math.abs(under.y - hero.y) > 0.6) return false;
      const spot = { x, y: under.y, z };
      return !pushOut(w, { ...spot }, tune.radius + 0.1, tune.tall) && sees(w, hero, spot) && !w.foes.some((other) => other !== foe && flatGap(other, spot) < 1.4);
    });
    if (!at) continue;
    const y = footing(w, { ...at, y: hero.y }, 0.7)!.y + Math.max(0, tune.flies ? foe.y - foe.home.y : 0);
    Object.assign(foe, { ...at, y, was: { ...at, y }, home: { ...at, y }, heading: headingTo(at, hero), vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, lost: 0 });
    foe.on = footing(w, foe, 1)?.floor ?? null;
    moodOf(foe, "rise");
    tell(w, "rise", foe);
    delete own.hidden[foe.id];
  }
}

/** Doors that are shut again from a part on, as soon as he is through: he never goes back, neither by mistake nor in a fight. */
type Place = { x: number; z: number };
const SHUT: readonly (readonly [number, string, (hero: Place) => boolean])[] = [
  [PART.tubes, "ladder gate", ({ z }) => z < 73.5], [PART.lab, "slide hatch", ({ z }) => z < 49], [PART.scales, "drip door", ({ x }) => x < 37.4], [PART.windows, "scales door", ({ x }) => x < 14], [PART.tops, "staff door", ({ x }) => x < 8.8],
  [PART.glass, "side door", ({ x }) => x < -10], [PART.watched, "poppy door", ({ x }) => x < -35], [PART.watched, "loft door", ({ x }) => x > -38.2], [PART.cold, "shelves door", ({ x }) => x > -16.2],
];
function shuts(w: World): void {
  for (const [from, id, isPast] of SHUT) if (w.part >= from && w.off.has(id) && (w.part > from || isPast(w.hero))) w.off.delete(id);
}

export function create(w: World<LongOwn>): LongOwn {
  const own = rules.create(w) as LongOwn;
  Object.assign(own, { hidden: {} }, Object.fromEntries(all.map(([name, one]) => [name, one.create(w)])));
  if (w.part >= PART.scales) clears(w);
  shuts(w);
  if (w.part > PART.tops) rules.placePairs(w, deepOf(own.tops));
  for (const mover of Object.values(w.movers)) mover.was = { ...mover.now };
  return own;
}
export function step(w: World<LongOwn>, dt: number): void {
  const { own } = w;
  const guard = GUARD[w.part];
  if (guard !== undefined) for (const foe of w.foes) if (!kindOf(foe).boss && (w.part !== PART.scales || foe.who !== "pestle")) foe.guard ??= guard;
  // The last one meets somebody with seven gifts, where it once met somebody with five.
  if (w.part === PART.round) for (const foe of w.foes) if (kindOf(foe).boss) foe.guard ??= BOSS_GUARD;
  rules.step(w, dt);
  if (w.part === PART.scales) clears(w);
  shuts(w);
  for (const [name, one] of all) one.step(w, own[name], dt);
  bringsNear(w, dt);
  if (w.part !== PART.tops) return;
  own.tops.pairs.forEach((open, i) => (own.pairs[i]!.open = open));
  rules.placePairs(w, deepOf(own.tops));
}
export function pilot(w: World<LongOwn>, orders: Orders): Orders {
  for (const [name, one] of all) {
    const own = one.pilot(w, w.own[name], orders);
    if (own) return own;
  }
  return rules.pilot(w, orders);
}
