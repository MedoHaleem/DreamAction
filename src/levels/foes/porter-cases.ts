import { HERO } from "../../arena/banisher";
import type { WallBox } from "../ground";
import { ahead, clamp, flatGap, floorAt, type Foe, headingTo, layZone, leadOn, lob, roomTo, type Spot, throwBolt, type World, type Zone } from "../world";
import { CASES } from "./porter-stance";

/**
 * The Porter's luggage once it has left him: it flies in a bow to a circle that shows on the floor, and stays there on its edge
 * as a wall to the knee. Nobody walks through it, he least of all: when he rams into it, it bursts and he reels.
 */

export const LUGGAGE = {
  /** The circle in which it lands, what that costs, and what it stands before a shot breaks it in the air. */
  r: 1.15, damage: 12, push: 4, health: 20, weight: 14,
  /** Seconds it lies there, and how many of one Porter may. */
  stays: 7, most: 2,
  /** From how near and how far he throws. */
  near: 3.2, far: 13,
  /** Metres he needs above his cap to lift one. */
  room: 3.1,
} as const;
const [FLIES, LIES, LANDS, TAG] = ["porter-case-", "porter-lies-", "porter-lands", "porter-case"] as const;
export const CASE_KINDS = { flies: FLIES, lies: LIES, lands: LANDS } as const;

/** One that is on its way: its bolt, the circle it goes to, and where it was last seen. */
export interface Flying {
  bolt: number;
  circle: number;
  at: Spot;
}

/** It stands on its long edge, across his throw: half its width and thickness, and its height. Nobody steps over it. */
const sizeOf = (which: number): { hw: number; hd: number; high: number } => ({ hw: CASES[which]!.hw, hd: CASES[which]!.hh + 0.02, high: Math.max(0.4, CASES[which]!.hd * 2) });
const isLying = (zone: Zone): boolean => zone.kind.startsWith(LIES);
const wallOf = (zone: Zone): WallBox => {
  const { hw, hd, high } = sizeOf(Number(zone.kind.slice(-1)));
  return { shape: "box", id: `${TAG}-${zone.id}`, tag: TAG, x: zone.x, z: zone.z, hw, hd, turn: zone.turn ?? 0, low: zone.y - 0.1, high: zone.y + high };
};
/** So that it is gone with the next step. */
const ends = (zone: Zone): void => void (zone.t = zone.warn + zone.lasts);

export const hasRoom = (w: World, foe: Foe): boolean => roomTo(w, { x: foe.x, y: foe.y + 1, z: foe.z }, [0, 1, 0], LUGGAGE.room - 1) >= LUGGAGE.room - 1.01;

/** Throws suitcase `which` to where he will be. */
export function throwCase(w: World, foe: Foe, which: number): Flying {
  const from = ahead(foe, 0.8, 0, 1.8);
  const seconds = clamp(0.5 + flatGap(from, w.hero) * 0.045, 0.6, 1.05);
  const goal = leadOn(w, seconds, 0.6);
  const gap = clamp(flatGap(from, goal), 1.6, LUGGAGE.far);
  const way = headingTo(from, goal);
  const at = { x: from.x + Math.sin(way) * gap, y: goal.y, z: from.z + Math.cos(way) * gap };
  at.y = floorAt(w, at);
  for (const zone of w.zones.filter((one) => isLying(one) && one.by === foe.id).slice(0, -(LUGGAGE.most - 1))) ends(zone);
  const circle = layZone(w, foe, at, { kind: LANDS, r: LUGGAGE.r, warn: seconds, lasts: 0.1, damage: LUGGAGE.damage, push: LUGGAGE.push });
  const { hw, hd } = sizeOf(which);
  const bolt = throwBolt(w, foe, from, lob(from, { ...at, y: at.y + 0.2 }, seconds, LUGGAGE.weight), {
    kind: `${FLIES}${which}`, damage: LUGGAGE.damage, push: LUGGAGE.push, r: 0.34, weight: LUGGAGE.weight, lasts: seconds + 1, health: LUGGAGE.health,
    leaves: { kind: `${LIES}${which}`, by: foe.id, warn: 0, lasts: LUGGAGE.stays, damage: 0, every: null, hw, hd, turn: way },
  });
  return { bolt: bolt.id, circle: circle.id, at: from };
}

/** Keeps up with one on its way: broken or caught in the air, its circle is nothing any more. Null as soon as it is down. */
export function follows(w: World, flying: Flying): Flying | null {
  const bolt = w.bolts.find(({ id }) => id === flying.bolt);
  if (bolt) return { ...flying, at: { x: bolt.x, y: bolt.y, z: bolt.z } };
  const circle = w.zones.find(({ id }) => id === flying.circle);
  if (circle && circle.t < circle.warn) {
    if (flatGap(circle, flying.at) < 0.9 && flying.at.y - circle.y < 0.9) circle.t = circle.warn;
    else w.zones.splice(w.zones.indexOf(circle), 1);
  }
  return null;
}

/** Whatever of it lies about stands in the way, and nothing that is gone. It closes on nobody: it waits until he has left the place. */
export function tidies(w: World): void {
  const lying = w.zones.filter(isLying);
  const walls = w.walls.filter((wall) => wall.tag !== TAG || lying.some((zone) => wall.id === `${TAG}-${zone.id}`));
  for (const zone of lying) {
    if (walls.some(({ id }) => id === `${TAG}-${zone.id}`) || flatGap(zone, w.hero) < (zone.hw ?? 0) + HERO.radius + 0.1) continue;
    walls.push(wallOf(zone));
  }
  if (walls.length !== w.walls.length || walls.some((wall, i) => wall !== w.walls[i])) w.walls = walls;
}
/** Whether something he rams into is a suitcase; then it bursts. */
export function bursts(w: World, what: { tag?: string; id?: string }): boolean {
  const zone = what.tag === TAG ? w.zones.find(({ id }) => what.id === `${TAG}-${id}`) : undefined;
  if (zone) ends(zone);
  return zone !== undefined;
}
/** With the last Porter his luggage goes as well. */
export function clears(w: World): void {
  if (w.foes.some(({ who }) => who === "porter")) return;
  for (const zone of w.zones) if (isLying(zone)) ends(zone);
  for (const bolt of w.bolts) if (bolt.kind.startsWith(FLIES)) bolt.leaves = null;
  w.walls = w.walls.filter(({ tag }) => tag !== TAG);
}
