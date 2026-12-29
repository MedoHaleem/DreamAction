import { describe, expect, test } from "vitest";
import { footing, isThere } from "../ground";
import { createPilot, SKILLS, steer } from "../pilot";
import { advance, createWorld } from "../play";
import { type Foe, STAND, STEP, type World } from "../world";
import { pharmacy } from "./pharmacy";
import { bedAt, GLASS, POPPIES } from "./pharmacy-garden";
import type { LongOwn } from "./pharmacy-long";
import { CHAMPION, PANS, SCALES_BEAT } from "./pharmacy-scales";
import { ARCHIVE, BANKS, gapAt, stackNames } from "./pharmacy-stacks";
import { LOOKS, STARE, WATCHERS } from "./pharmacy-watched";
import { RAMP, SHELF, TOPS_BEAT } from "./pharmacy-tops";
import { PART } from "./pharmacy-way";

type Pharmacy = World<LongOwn>;
type Place = { x: number; y: number; z: number };
const begun = (part: number): Pharmacy => createWorld(pharmacy, { part }) as unknown as Pharmacy;
/** Nobody comes: these are questions about the ground and the machines. */
function empty(part: number): Pharmacy {
  const w = begun(part);
  for (const beat of Object.values(w.beats)) beat.queue.length = 0;
  w.foes.length = 0;
  return w;
}
const wait = (w: Pharmacy, seconds: number, orders = STAND): void => {
  for (let i = 0; i < seconds / STEP; i++) advance(w, orders);
};
const shoot = (w: Pharmacy, kind: string): void => {
  const amber = w.bolts.find((bolt) => bolt.kind === kind);
  expect(amber, `${kind} hangs there`).toBeDefined();
  w.bolts = w.bolts.filter((bolt) => bolt !== amber);
};

/** Whether somebody of his width can walk from one place to another without a wall or a gate in his way. */
function canWalk(w: Pharmacy, from: Place, to: Place, within = 13): boolean {
  const CELL = 0.15;
  const seen = new Set<string>();
  const next = [from];
  const blocked = (x: number, y: number, z: number): boolean => w.level.walls.some((wall) => {
    if (wall.mover !== undefined || !isThere(w, wall) || y + 0.35 >= wall.high || y + 1.7 <= wall.low) return false;
    const [dx, dz] = [x - wall.x, z - wall.z];
    if (wall.shape === "post") return Math.hypot(dx, dz) < wall.r + 0.25;
    const [c, s] = [Math.cos(wall.turn ?? 0), Math.sin(wall.turn ?? 0)];
    return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - wall.hw), Math.max(0, Math.abs(dx * s + dz * c) - wall.hd)) < 0.25;
  });
  while (next.length) {
    const at = next.pop()!;
    if (Math.hypot(at.x - to.x, at.z - to.z) < 0.6 && Math.abs(at.y - to.y) < 1) return true;
    for (const [dx, dz] of [[CELL, 0], [-CELL, 0], [0, CELL], [0, -CELL]] as const) {
      const [x, z] = [at.x + dx, at.z + dz];
      const key = `${Math.round((x - from.x) / CELL)} ${Math.round((z - from.z) / CELL)} ${Math.round(at.y / 2)}`;
      if (seen.has(key) || Math.hypot(x - from.x, z - from.z) > within) continue;
      seen.add(key);
      const under = footing(w, { x, y: at.y, z }, 0.6);
      if (under && under.y >= at.y - 0.6 && !blocked(x, under.y, z)) next.push({ x, y: under.y, z });
    }
  }
  return false;
}

describe("a gate that is shut cannot be walked round, and one that is open lets him through", () => {
  const gates: Record<string, readonly [number, Place, Place]> = {
    "archive gate": [PART.stacks, { x: 38.5, y: 0, z: 97 }, { x: 41.8, y: 0, z: 97 }],
    "ladder gate": [PART.stacks, { x: 46, y: 5, z: 75.4 }, { x: 46, y: 5, z: 72.4 }],
    "slide hatch": [PART.tubes, { x: 46, y: 5, z: 51.6 }, { x: 46, y: 5, z: 49.4 }],
    "drip door": [PART.lab, { x: 40, y: 0, z: 24 }, { x: 35.6, y: 0, z: 24 }],
    "jar door": [PART.lab, { x: 21, y: 0, z: 18 }, { x: 21, y: 0, z: 14 }],
    "scales door": [PART.scales, { x: 16.4, y: 0, z: 3.6 }, { x: 12.6, y: 0, z: 6 }],
    "staff door": [PART.windows, { x: 11.6, y: 0, z: 36 }, { x: 8, y: 0, z: 36 }],
    "side door": [PART.store, { x: -7.6, y: 0, z: 131.4 }, { x: -11, y: 0, z: 131.4 }],
    "poppy door": [PART.glass, { x: -32.4, y: 0, z: 119 }, { x: -36, y: 0, z: 119 }],
    "loft door": [PART.glass, { x: -40.4, y: 0, z: 142.5 }, { x: -37.4, y: 0, z: 142.5 }],
    "shelves door": [PART.watched, { x: -18.4, y: 0, z: 157 }, { x: -15.6, y: -0.4, z: 157 }],
  };
  test.each(Object.keys(gates))("%s", (id) => {
    const [part, from, to] = gates[id]!;
    const w = empty(part);
    for (const other of Object.keys(gates)) w.off.add(other);
    expect(canWalk(w, from, to), "open").toBe(true);
    w.off.delete(id);
    expect(canWalk(w, from, to), "shut").toBe(false);
  });
});

test("the stacks let him through where their gap is, and nowhere before he has shot the wheel", () => {
  const w = empty(PART.stacks);
  const stands = (gap: number): boolean => stackNames.slice(0, ARCHIVE.count).every((name) => Math.abs(w.movers[name]!.now.z - gapAt(gap)) > (ARCHIVE.thick + ARCHIVE.gap) / 2 - 0.05);
  expect([0, 1, 2, 3, 4].some(stands)).toBe(false);
  Object.assign(w.hero, { x: 15.4, y: 0, z: 94 });
  wait(w, 1);
  shoot(w, "wheel");
  wait(w, 3);
  expect(stands(BANKS[0].home)).toBe(true);
  expect(w.flags.has("stacks part")).toBe(true);
});

test("a watched shelf opens behind his back, shuts under his eyes, and never on him", () => {
  const w = empty(PART.watched);
  const at = WATCHERS[0];
  const away = { ...STAND, yaw: Math.PI };
  Object.assign(w.hero, { x: at.x, y: 0, z: at.z - 2.4, yaw: Math.PI });
  wait(w, LOOKS.opens + 0.2, away);
  expect(w.own.watched.open[0]).toBe(1);
  wait(w, LOOKS.shuts + 0.4);
  expect(w.own.watched.open[0]).toBe(0);
  wait(w, LOOKS.opens + 0.4, away);
  Object.assign(w.hero, { x: at.x, z: at.z });
  wait(w, 1);
  expect(w.own.watched.open[0]).toBe(1);
});

test("a watched shelf warns whoever stares at it, throws its goods where he stood, and leaves the one alone who looks away", () => {
  const at = WATCHERS[0];
  const before = (yaw: number): Pharmacy => {
    const w = empty(PART.watched);
    Object.assign(w.hero, { x: at.x, y: 0, z: at.z - 4, yaw });
    return w;
  };
  const w = before(0);
  let warned: number | null = null;
  let thrown: number | null = null;
  for (let i = 0; i < 6 / STEP && w.hero.health === 100; i++) {
    advance(w, STAND);
    for (const event of w.events) if (event.kind === "own" && event.what === "shelf stares") warned ??= w.time;
    if (w.zones.some(({ kind }) => kind === "goods")) thrown ??= w.time;
  }
  expect(w.hero.health).toBeGreaterThan(80);
  expect(w.hero.health).toBeLessThan(100);
  expect(thrown! - warned!).toBeGreaterThan(1.2);
  expect(w.time - thrown!).toBeGreaterThan(0.9);
  // A step aside is enough.
  const quick = before(0);
  wait(quick, STARE.throws + 0.1);
  wait(quick, 0.6, { ...STAND, right: 1 });
  wait(quick, 0.6);
  expect(quick.hero.health).toBe(100);
  const turned = before(Math.PI);
  wait(turned, 8, { ...STAND, yaw: Math.PI });
  expect(turned.own.watched.stare).toEqual([0, 0]);
  expect(turned.hero.health).toBe(100);
});

test("the tall shelf leans before it falls, is a way only when it lies, and harms nobody beneath it", () => {
  const w = empty(PART.windows);
  const foot = { x: -7.6, y: 0, z: RAMP.z0 - 1 };
  const top = { x: -7.6, y: RAMP.y, z: RAMP.z1 - 0.5 };
  const isWay = (): boolean => canWalk(w, foot, top, 17);
  Object.assign(w.hero, { x: -6.6, y: 0, z: 18 });
  wait(w, 0.5);
  expect(isWay()).toBe(false);
  const turned = w.beats[TOPS_BEAT.turned]!;
  Object.assign(turned, { begun: w.time, done: w.time });
  wait(w, SHELF.warns);
  expect(w.own.tops.ramp).toBeGreaterThan(1.5);
  expect(isWay()).toBe(false);
  wait(w, SHELF.falls + 0.2);
  expect(isWay()).toBe(true);
  expect(w.hero.health).toBe(100);
  expect(w.hero.x).toBeGreaterThan(RAMP.x1);
});

test("the rain takes away powder and puddles, and the taps rest afterwards", () => {
  const w = begun(PART.glass);
  Object.assign(w.hero, { x: -22, y: 0, z: 127.2 });
  for (let i = 0; i < 12 / STEP && !w.bolts.some(({ kind }) => kind === "tap"); i++) {
    w.hero.health = 100;
    advance(w, STAND);
  }
  shoot(w, "tap");
  wait(w, 0.5);
  expect(w.own.garden.rain).toBeGreaterThan(4);
  expect(w.zones.filter(({ kind, x }) => kind === "pestle-cloud" && x > GLASS.x0)).toEqual([]);
  expect(w.own.garden.taps.some(({ wait: rest }) => rest > 10)).toBe(true);
});

test("over every bed of poppies there is a time without haze", () => {
  const w = empty(PART.glass);
  const hazy = POPPIES.beds.map(() => 0);
  // The first turn only begins.
  for (let i = 0; i < (POPPIES.every * 2) / STEP; i++) {
    Object.assign(w.hero, { x: -40, y: 0, z: 119.6, health: 100 });
    advance(w, STAND);
    if (i >= POPPIES.every / STEP) POPPIES.beds.forEach((_, k) => (hazy[k]! += w.zones.some((zone) => zone.kind === "poppy" && zone.t > zone.warn && Math.hypot(zone.x - bedAt(k).x, zone.z - bedAt(k).z) < 0.1) ? STEP : 0));
  }
  for (const seconds of hazy) {
    expect(seconds).toBeGreaterThan(0.8);
    expect(seconds).toBeLessThan(POPPIES.every - 2);
  }
});

test("a pan that falls strikes the champion hard, and then the catch rests", () => {
  const w = begun(PART.scales);
  Object.assign(w.hero, { x: 24, y: 0, z: 6 });
  const big = (): Foe | undefined => w.foes.find((foe) => foe.who === "pestle" && foe.beat === SCALES_BEAT.dispenser);
  for (let i = 0; i < 20 / STEP && (!big() || big()!.mood === "rise"); i++) {
    w.hero.health = 100;
    advance(w, STAND);
  }
  const foe = big()!;
  const before = foe.health;
  Object.assign(foe, { x: PANS[1].x, z: PANS[1].z });
  wait(w, 0.05);
  shoot(w, "catch");
  wait(w, 0.05);
  expect(before - foe.health).toBeGreaterThan(CHAMPION.points * 0.45);
  expect(w.own.scales.wait).toBeGreaterThan(CHAMPION.again - 1);
});

test("the machine that plays finds the slope again when it has come down from the gallery", () => {
  const w = empty(PART.tops);
  Object.assign(w.hero, { x: -7.6, y: 0, z: 34.8, was: { x: -7.6, y: 0, z: 34.8 } });
  const pilot = createPilot(w, SKILLS.good, 1);
  for (let i = 0; i < 40 * 60 && w.hero.y < RAMP.y - 0.5; i++) advance(w, steer(w, pilot));
  expect(w.hero.y).toBeGreaterThanOrEqual(RAMP.y - 0.5);
});
