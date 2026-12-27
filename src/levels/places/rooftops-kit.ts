import { type FloorBox, footing, isClear, type Spot, type Wall } from "../ground";
import { type Foe, headingTo, moodOf, type Orders, STEP, strikeUp, tell, turnTo, type World } from "../world";
import { fell } from "../blows";

/** What all stretches of the Loose Rooftops are made with, and the places that more than one of them needs. */

// ---------- Floors and walls ----------

type Side = "x0" | "x1" | "z0" | "z1";
/** Where a parapet is left out: on which side, and from where to where along it. */
export type Hole = readonly [side: Side, from: number, to: number];
export interface Edges {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y: number;
}
export const flat = ({ x0, x1, z0, z1, y }: Edges, more: Partial<FloorBox> = {}): FloorBox => ({ shape: "box", x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, y, ...more });
/** A slope or a bridge from one place to another, which lie on its two ends. */
export function slope(from: Spot, to: Spot, hw: number, more: Partial<FloorBox> = {}): FloorBox {
  return { shape: "box", x: (from.x + to.x) / 2, z: (from.z + to.z) / 2, hw, hd: Math.hypot(to.x - from.x, to.z - from.z) / 2, turn: headingTo(from, to), y: from.y, rise: to.y - from.y, ...more };
}
export const PARAPET = { wide: 0.3, high: 0.55 };
/** Low walls along the edges of a roof, except for its holes. */
export function parapets({ x0, x1, z0, z1, y }: Edges, holes: readonly Hole[] = [], more: { id?: string; mover?: string } = {}): Wall[] {
  const half = PARAPET.wide / 2;
  return (["x0", "x1", "z0", "z1"] as const).flatMap((side) => {
    const across = side[0] === "x";
    let [from, to] = across ? [z0, z1] : [x0, x1];
    const runs: [number, number][] = [];
    for (const [, a, b] of holes.filter((hole) => hole[0] === side).sort((p, q) => p[1] - q[1])) {
      if (a > from) runs.push([from, a]);
      from = Math.max(from, b);
    }
    if (from < to) runs.push([from, to]);
    const on = { x0: x0 + half, x1: x1 - half, z0: z0 + half, z1: z1 - half }[side];
    return runs.map(([a, b]): Wall => ({
      shape: "box", tag: "parapet", low: y - 0.2, high: y + PARAPET.high, ...more,
      ...(across ? { x: on, z: (a + b) / 2, hw: half, hd: (b - a) / 2 } : { x: (a + b) / 2, z: on, hw: (b - a) / 2, hd: half }),
    }));
  });
}
export const block = (tag: string, x: number, z: number, hw: number, hd: number, y: number, tall: number): Wall => ({ shape: "box", tag, x, z, hw, hd, low: y - 0.1, high: y + tall });
export const post = (tag: string, x: number, z: number, r: number, y: number, tall: number): Wall => ({ shape: "post", tag, x, z, r, low: y - 0.1, high: y + tall });

// ---------- Places that more than one stretch needs ----------

/** The roof of the loft, on which he stands twice; its eastern rim is made of pieces of its own, for the second time. */
export const LOFT: Edges = { x0: 18.5, x1: 33.5, z0: 55.6, z1: 69.6, y: 2.6 };
export const TERRACE: Edges = { x0: 20.5, x1: 31.5, z0: 74.2, z1: 80.6, y: 3.2 };
export const TIPPING = { x: 13.7, z: 155.3, half: 4.5, y: 3.8 };

// ---------- For their rules ----------

export const say = (w: World, what: string, at: { x: number; y?: number; z: number }, loud = 1): void => void w.events.push({ kind: "own", what, x: at.x, y: at.y ?? w.hero.y, z: at.z, loud });
export const swap = (w: World, id: string, there: boolean): void => void (there ? w.off.delete(id) : w.off.add(id));
export const isPast = (w: World, beat: string): boolean => w.beats[beat]!.done !== null;
/** It has begun, and is not over. */
export const isLive = (w: World, beat: string): boolean => w.beats[beat]!.begun !== null && w.beats[beat]!.done === null;
/** Moves him, or a nightmare, by so much a second, as a push that is renewed in every step. */
export const drags = (body: { kx: number; kz: number }, vx: number, vz: number, fades: number, dt: number): void => {
  const share = (1 - 2 ** (-STEP / fades)) * (dt / STEP);
  body.kx += vx * share;
  body.kz += vz * share;
};
/** A push of so many metres a second carries whoever stands so near an edge over it. */
export const SHOVED = { fast: 6, far: 2.4 };
/** Whoever is pushed hard enough near the edge of a floor goes over it, `x` and `z` being its middle: that is what Stand Tall is for up here. */
export function shovesOver(w: World, foe: Foe, { x, z }: { x: number; z: number }, hw: number, hd: number, says = "slides-off"): boolean {
  const push = Math.hypot(foe.kx, foe.kz);
  if (push <= SHOVED.fast || foe.mood === "rise" || foe.mood === "held") return false;
  const [lx, lz] = [foe.x - x, foe.z - z];
  const [tx, tz] = [lx + (foe.kx / push) * SHOVED.far, lz + (foe.kz / push) * SHOVED.far];
  if (Math.abs(lx) > hw || Math.abs(lz) > hd || (Math.abs(tx) <= hw && Math.abs(tz) <= hd)) return false;
  say(w, says, foe);
  if (foe.who === "teeth") {
    Object.assign(foe, { x: x + tx, z: z + tz, on: null, vy: 2.2, kx: (foe.kx / push) * 9, kz: (foe.kz / push) * 9 });
    moodOf(foe, "stagger");
  } else fell(w, foe, false, "stand");
  return true;
}

/** How far from him the later ones come up, and where they look for a place: before him first, then to the sides, by turns left and right. */
const NEAR = { far: 5, turns: 14 } as const;
/** Those of these beats who walk, and come later than so many seconds, come up near him and in his sight, from two sides by turns: shot on a long way they would be no danger. */
export function comeNear(w: World, beats: Readonly<Record<string, number>>): void {
  const { hero } = w;
  if (!hero.on || hero.leap) return;
  for (const [id, first] of Object.entries(beats)) {
    if (!isLive(w, id)) continue;
    const { queue, begun } = w.beats[id]!;
    queue.forEach((one, i) => {
      const after = one.after ?? 0;
      if (!WALKS.has(one.who) || after <= first || after > w.time - begun! + 0.05 || Math.hypot(one.x - hero.x, one.z - hero.z) < NEAR.far + 1.5) return;
      const spot = nearHim(w, queue.length % 2 ? 1 : -1);
      if (spot) queue[i] = { ...one, ...spot };
    });
  }
}
/** A place in his sight, a leap away from him: where there is a floor as high as his, and nothing between them. */
function nearHim(w: World, side: 1 | -1): (Spot & { heading: number }) | null {
  const { hero } = w;
  for (let k = 0; k < NEAR.turns; k++) {
    const way = hero.yaw + side * 0.9 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * ((Math.PI * 2) / NEAR.turns);
    const [x, z] = [hero.x + Math.sin(way) * NEAR.far, hero.z + Math.cos(way) * NEAR.far];
    const under = footing(w, { x, y: hero.y + 0.6, z }, 0.5);
    if (under && Math.abs(under.y - hero.y) < 0.9 && isClear(w, [hero.x, hero.y + 1.2, hero.z], [x, under.y + 1.2, z])) return { x, y: under.y, z, heading: way + Math.PI };
  }
  return null;
}
/** Seconds after which somebody whom he cannot see comes up again where he can be met: or a beat would never end. */
const STRAYS = 6;
const away = new WeakMap<Foe, number>();
/** And after which somebody who neither strikes nor is hit does. */
const IDLES = 12;
const idle = new WeakMap<Foe, { health: number; t: number }>();
/** Who hid behind a hut, a chimney or a stack of bricks, or hangs under a roof, in one of these beats, is brought back to him. */
export function bringBack(w: World, beats: readonly string[], dt: number): void {
  const { hero } = w;
  for (const foe of w.foes) {
    if (!foe.beat || !beats.includes(foe.beat) || !COMES_BACK.has(foe.who)) continue;
    const meets = foe.mood === "rise" || foe.mood === "held" || (Math.abs(foe.y - hero.y) < 3.4 && isClear(w, [hero.x, hero.y + 1.5, hero.z], [foe.x, foe.y + 1.1, foe.z]));
    const gone = meets ? 0 : (away.get(foe) ?? 0) + dt;
    away.set(foe, gone);
    // Nor does anybody stand at a corner for ever, seen and never hit.
    const last = idle.get(foe);
    const calm = last?.health === foe.health && foe.mood !== "windup" && foe.mood !== "lunge" && foe.mood !== "held" ? last.t + dt : 0;
    idle.set(foe, { health: foe.health, t: calm });
    if ((gone < STRAYS && calm < IDLES) || hero.leap || !hero.on) continue;
    const spot = nearHim(w, foe.id % 2 ? 1 : -1);
    if (!spot) continue;
    Object.assign(foe, { ...spot, was: { x: spot.x, y: spot.y, z: spot.z }, vx: 0, vy: 0, vz: 0, kx: 0, kz: 0, lost: 0 });
    foe.on = footing(w, foe, 1)?.floor ?? null;
    strikeUp(w, foe, null);
    moodOf(foe, "rise");
    tell(w, "rise", foe);
    away.set(foe, 0);
    idle.delete(foe);
  }
}
const COMES_BACK: ReadonlySet<string> = new Set(["teeth", "swaddler", "latchjaw", "rocker", "wheezer", "washing"]);
const WALKS: ReadonlySet<string> = new Set(["teeth", "sootling", "swaddler", "latchjaw", "rocker"]);

// ---------- For the machine that plays it ----------

export const STANDS = { ahead: 0, right: 0, dodge: false } as const;
/** It walks somewhere, whatever it looks at. */
export const walkTo = (w: World, draft: Orders, to: { x: number; z: number }, stops = 0.15): Orders => {
  const { hero } = w;
  if (Math.hypot(to.x - hero.x, to.z - hero.z) < stops) return { ...draft, ahead: 0, right: 0 };
  const d = headingTo(hero, to) - draft.yaw;
  return { ...draft, ahead: Math.cos(d), right: -Math.sin(d) };
};
/** It leans against a wind that blows towards the other side. */
export const against = (draft: Orders, way: number): Orders => {
  const d = turnTo(draft.yaw, way);
  return { ...draft, ahead: Math.cos(d), right: -Math.sin(d), dodge: false };
};
