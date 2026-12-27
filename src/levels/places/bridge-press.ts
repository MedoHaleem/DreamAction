import { footing } from "../ground";
import { flatGap, type FoeName, isClear, moodOf, type Spot, type World } from "../world";
import { type BridgeOwn, isOpen, PART } from "./bridge-plan";

/**
 * How hard the fights on the Storm Bridge press him: what shots are worth against whom, and where those come out who join later.
 * Whoever has a place of its own (an Eel its lamp, a Latchjaw its door, a Telephone its hook) keeps it.
 */

/** What shots are worth in each beat; the two Eels in the gap have a rule of their own, and the shells under water. */
export const GUARDS: Readonly<Record<string, Partial<Record<FoeName, number>>>> = {
  "lamp-too-many": { lampeel: 0.75 }, "one-walks": { crab: 0.75 }, waves: { lampeel: 0.75 }, "under-the-lamps": { lampeel: 0.75, diver: 0.85, wellwalker: 0.8 }, "one-listens": { earhorn: 0.75, diver: 0.8, wellwalker: 0.75, cloche: 0.75 },
  "on-the-wire": { earhorn: 0.75, phone: 0.75, cloche: 0.75 }, "two-lamps": { phone: 0.75, wellwalker: 0.75, cloche: 0.75 }, turns: { crab: 0.75, wheezer: 0.75, cloche: 0.8, diver: 0.8 }, "last-stop": { queuer: 0.8, diver: 0.8, wellwalker: 0.8, cloche: 0.75 }, "breath-in-the-tube": { mourner: 0.8, queuer: 0.8 }, "third-door": { queuer: 0.8, latchjaw: 0.75, diver: 0.8, wellwalker: 0.8, cloche: 0.75 },
  sluices: { diver: 0.8, wellwalker: 0.75, cloche: 0.75, lampeel: 0.75 }, "under-water": { lampeel: 0.75, cloche: 0.75, diver: 0.8, wellwalker: 0.75, earhorn: 0.75 }, hammer: { crab: 0.75, cloche: 0.75, diver: 0.8 }, "who-put-it-out": { cloche: 0.75 },
};

/** In these fights whoever comes after so many seconds comes out near him, to one side of him and the other by turns: nobody is shot on a long way to him. */
const CLOSER: Readonly<Record<string, number>> = { "first-hook": 5, "under-the-lamps": 3, "one-listens": 2, "on-the-wire": 3, "two-lamps": 5, turns: 3, "last-stop": 0.5, "breath-in-the-tube": 1.5, "third-door": 0.5, sluices: 5, "under-water": 2, hammer: 3, "who-put-it-out": 2 };
const WALKS: ReadonlySet<FoeName> = new Set<FoeName>(["diver", "wellwalker", "cloche", "queuer", "wheezer", "mourner", "crab"]);
const NEARBY = { wish: 5, least: 4.4, turns: 14 } as const;

export function closer(w: World<BridgeOwn>): void {
  for (const [id, first] of Object.entries(CLOSER)) {
    if (!isOpen(w, id)) continue;
    const { queue, begun } = w.beats[id]!;
    queue.forEach((one, i) => {
      const after = one.after ?? 0;
      if (!WALKS.has(one.who) || after <= first || !Number.isFinite(after) || after > w.time - begun! + 0.05 || flatGap(one, w.hero) < NEARBY.wish + 1.5) return;
      const spot = nearHim(w, queue.length % 2 ? 1 : -1, one.who === "crab" ? 7 : NEARBY.wish);
      if (spot) queue[i] = { ...one, ...spot, y: spot.y + (one.who === "mourner" ? 0.3 : 0) };
    });
  }
}
/** The nearer the far bank, the shorter they rest between two blows: from no change to so much faster at the sunken deck. The shells on the river bed go by the water. */
const HASTE = { from: PART.barges, to: PART.sunken, most: 2.4 } as const;
export function hastens(w: World<BridgeOwn>, dt: number): void {
  if (w.part <= HASTE.from || w.part > HASTE.to) return;
  const more = (HASTE.most * (w.part - HASTE.from)) / (HASTE.to - HASTE.from);
  for (const foe of w.foes) if (foe.mood === "rest" && foe.beat !== "mussels") foe.t += dt * more;
}

/**
 * Whoever of these walks has lost him, off an edge or far away behind something, comes out again where he can be met: or its beat
 * would never end, and he would stand before nothing.
 */
const STRAYS = { after: 6, far: 13, lower: 1.6 } as const;
export function strays(w: World<BridgeOwn>, dt: number): void {
  const { hero, own: { lost } } = w;
  for (const foe of w.foes) {
    if (!WALKS.has(foe.who) || CLOSER[foe.beat] === undefined || foe.mood !== "chase") continue;
    const away = flatGap(foe, hero) > STRAYS.far || Math.abs(foe.y - hero.y) > STRAYS.lower || !isClear(w, [hero.x, hero.y + 1.2, hero.z], [foe.x, foe.y + 1.2, foe.z]);
    const t = away ? (lost.get(foe.id) ?? 0) + dt : 0;
    lost.set(foe.id, t);
    if (t < STRAYS.after) continue;
    // On a slope or a narrow way also a little higher or lower than he is.
    const spot = nearHim(w, foe.id % 2 ? 1 : -1, foe.who === "crab" ? 7 : NEARBY.wish, 1.5);
    if (!spot) continue;
    lost.set(foe.id, 0);
    Object.assign(foe, spot, { was: { ...foe.was, ...spot }, on: null, kx: 0, kz: 0 });
    moodOf(foe, "rise");
  }
}
/** A place that he can see, as high as he stands, and nothing between them: first to the side that is asked for, before him rather than behind. */
function nearHim(w: World<BridgeOwn>, side: 1 | -1, wish: number, step = 0.9): Spot | null {
  const { hero } = w;
  if (hero.leap) return null;
  for (let i = 0; i < NEARBY.turns; i++) {
    const a = hero.yaw + side * 0.9 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * ((Math.PI * 2) / NEARBY.turns);
    const spot = { x: hero.x + Math.sin(a) * wish, y: hero.y, z: hero.z + Math.cos(a) * wish };
    const under = footing(w, { ...spot, y: hero.y + 0.6 }, 0.5);
    if (under && Math.abs(under.y - hero.y) < step && isClear(w, [hero.x, hero.y + 1.2, hero.z], [spot.x, under.y + 1.2, spot.z])) return { ...spot, y: under.y };
  }
  return null;
}
