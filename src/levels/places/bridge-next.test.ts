import { describe, expect, test } from "vitest";
import { type Ground, footing, isClear, isThere } from "../ground";
import { createPilot, SKILLS, steer } from "../pilot";
import { advance, bring, createWorld } from "../play";
import { flatGap, type Orders, pathAt, type World } from "../world";
import { bridge } from "./bridge";
import { BARGE, LEANS, THIRD_BARGE } from "./bridge-barges";
import { BED, HUMPS } from "./bridge-bed";
import { LEDGE, ledgeAt, wireAt } from "./bridge-girders";
import { type BridgeOwn, PART } from "./bridge-plan";
import { BOW } from "./bridge-ships";
import { HALL, PLINTH, WHEEL, WHEELS } from "./bridge-sluices";
import { DEEP, NICHES, SURGE, TUBE } from "./bridge-tram";
import { at } from "./bridge-way";

/** The stretches that came with the long way: what they threaten hurts where it says so and nowhere else, and nobody is kept waiting. */

const NOTHING: Orders = { ahead: 0, right: 0, yaw: 0, pitch: 0, eye: [0, 1.6, 0], aim: false, fire: false, dodge: false, reload: false };
type Bridge = World<BridgeOwn>;
/** A world in which one beat has just begun, all before it is done, and nobody comes. */
function from(beat: string, spot: { x: number; y: number; z: number }): Bridge {
  const part = bridge.beats.find(({ id }) => id === beat)!.part;
  const w = createWorld(bridge, { part, seed: 1 }) as Bridge;
  for (const { id } of bridge.beats) {
    if (id === beat) break;
    Object.assign(w.beats[id]!, { begun: 0, done: 0, queue: [] });
  }
  Object.assign(w.beats[beat]!, { begun: 0, queue: [{ who: "teeth", x: 0, z: 0, after: Infinity }] });
  Object.assign(w.hero, spot);
  return w;
}
/** How often he is hurt while he stands in one place for so many seconds. */
function hurtAt(w: Bridge, spot: { x: number; y: number; z: number }, seconds: number): number {
  let blows = 0;
  for (let i = 0; i < seconds * 60; i++) {
    w.hero.health = 100;
    Object.assign(w.hero, spot);
    w.events.length = 0;
    advance(w, NOTHING);
    blows += w.events.filter(({ kind }) => kind === "hurt").length;
  }
  return blows;
}

test("the third barge goes under with whoever waits on it, and is there again afterwards", () => {
  const spot = { x: 24, y: BARGE.y, z: (THIRD_BARGE.z0 + THIRD_BARGE.z1) / 2 };
  const w = from("pressed-down", spot);
  let gone = 0;
  for (let i = 0; i < (LEANS.sinks + 1) * 60; i++) {
    advance(w, NOTHING);
    if (w.off.has("barge-3")) gone++;
  }
  expect(gone).toBeGreaterThan(0);
  for (let i = 0; i < (LEANS.back + 1) * 60; i++) advance(w, NOTHING);
  expect(w.off.has("barge-3")).toBe(false);
});

test("the painters' plank leads from one platform of the foot bridge to the other, lower and out of sight", () => {
  const w = from("on-the-wire", { x: 25.2, y: wireAt(25.2), z: LEDGE.z });
  w.hero.yaw = -Math.PI / 2;
  let lowest = 99;
  for (let i = 0; i < 6 * 60 && w.hero.x > 14.6; i++) {
    advance(w, { ...NOTHING, ahead: 1, yaw: -Math.PI / 2 });
    lowest = Math.min(lowest, w.hero.y - wireAt(w.hero.x));
  }
  expect(w.hero.x).toBeLessThan(14.7);
  expect(lowest).toBeCloseTo(-LEDGE.down, 1);
  // Behind the cloth nobody on the bridge sees him.
  const [middle, high] = [(LEDGE.cloth.x0 + LEDGE.cloth.x1) / 2, 1.2];
  expect(isClear(w, [middle, ledgeAt(middle) + high, LEDGE.z], [middle, wireAt(middle) + 0.6, 52])).toBe(false);
});

test("the river takes whoever stands on its bed, and nobody on a hump", () => {
  const falls = (spot: { x: number; y: number; z: number }): number => {
    const w = from("mussels", spot);
    w.off.delete("bed");
    Object.assign(w.own.bed, { phase: "out", t: 0 });
    let count = 0;
    for (let i = 0; i < 8 * 60; i++) {
      w.events.length = 0;
      advance(w, NOTHING);
      count += w.events.filter(({ kind }) => kind === "fell").length;
    }
    return count;
  };
  expect(falls({ x: 60, y: BED, z: 23 })).toBeGreaterThan(0);
  expect(falls({ ...HUMPS[0] })).toBe(0);
});

describe("under the river", () => {
  test("the water in the tube strikes from wall to wall, and passes by a niche", () => {
    const x = NICHES[1]!;
    expect(hurtAt(from("breath-in-the-tube", { x, y: DEEP, z: TUBE.middle }), { x, y: DEEP, z: TUBE.middle }, SURGE.every * 1.5)).toBeGreaterThan(0);
    for (const z of [TUBE.z0 - 0.7, TUBE.z1 + 0.7]) expect(hurtAt(from("breath-in-the-tube", { x, y: DEEP, z }), { x, y: DEEP, z }, SURGE.every * 2)).toBe(0);
  });
  test("a wheel that is turned floods the hall, and the plinth stays dry", () => {
    const flooded = (spot: { x: number; y: number; z: number }): number => {
      const w = from("sluices", { ...WHEELS[0], y: DEEP });
      const before = hurtAt(w, { x: WHEELS[0].x, y: DEEP, z: WHEELS[0].z }, WHEEL.seconds + 0.2);
      expect(before).toBe(0);
      expect(w.own.hall.flush).not.toBeNull();
      return hurtAt(w, spot, 4);
    };
    expect(flooded({ x: HALL.x0 + 1.4, y: DEEP, z: 150 })).toBeGreaterThan(0);
    expect(flooded({ x: PLINTH.x0 + 0.6, y: PLINTH.y, z: 146 })).toBe(0);
  });
});

test("whoever fell off an edge comes out again where he can meet it", () => {
  const spot = { x: 47, y: BOW.y, z: 3.5 };
  const w = from("one-listens", spot);
  bring(w, { who: "wellwalker", x: 40, y: -1.3, z: 9 }, "one-listens");
  let near = false;
  for (let i = 0; i < 12 * 60; i++) {
    w.hero.health = 100;
    Object.assign(w.hero, spot);
    advance(w, NOTHING);
    near ||= w.foes.some((foe) => foe.beat === "one-listens" && Math.abs(foe.y - BOW.y) < 0.3 && flatGap(foe, w.hero) < 7);
  }
  expect(near).toBe(true);
});

test("nobody comes out right beside him", () => {
  const w = createWorld(bridge, { part: PART.span, seed: 2 }) as Bridge;
  const pilot = createPilot(w, SKILLS.fair, 2);
  const known = new Set<number>();
  for (let i = 0; i < 150 * 60 && w.part < PART.sunken; i++) {
    w.hero.health = 100;
    advance(w, steer(w, pilot));
    for (const foe of w.foes) {
      if (known.has(foe.id)) continue;
      known.add(foe.id);
      expect(Math.hypot(foe.x - w.hero.x, foe.y - w.hero.y, foe.z - w.hero.z), `${foe.who} in ${foe.beat}`).toBeGreaterThan(3.8);
    }
  }
  expect(known.size).toBeGreaterThan(20);
}, 60_000);

/** Whether somebody of his width can walk from one place to another over floors that lie still. */
function canWalk(g: Ground, start: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }, within = 14): boolean {
  const CELL = 0.15;
  const seen = new Set<string>();
  const next = [{ ...start }];
  const blocked = (x: number, y: number, z: number): boolean => g.walls.some((wall) => {
    if (wall.mover !== undefined || !isThere(g, wall) || y + 0.35 >= wall.high || y + 1.7 <= wall.low) return false;
    const [dx, dz] = [x - wall.x, z - wall.z];
    if (wall.shape === "post") return Math.hypot(dx, dz) < wall.r + 0.25;
    const [c, s] = [Math.cos(wall.turn ?? 0), Math.sin(wall.turn ?? 0)];
    return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - wall.hw), Math.max(0, Math.abs(dx * s + dz * c) - wall.hd)) < 0.25;
  });
  while (next.length) {
    const here = next.pop()!;
    if (Math.hypot(here.x - to.x, here.z - to.z) < 0.6 && Math.abs(here.y - to.y) < 1) return true;
    for (const [dx, dz] of [[CELL, 0], [-CELL, 0], [0, CELL], [0, -CELL]] as const) {
      const [x, z] = [here.x + dx, here.z + dz];
      const key = `${Math.round((x - start.x) / CELL)} ${Math.round((z - start.z) / CELL)} ${Math.round(here.y / 2)}`;
      if (seen.has(key) || Math.hypot(x - start.x, z - start.z) > within) continue;
      seen.add(key);
      const under = footing(g, { x, y: here.y, z }, 0.6);
      if (under && under.y >= here.y - 0.6 && !blocked(x, under.y, z)) next.push({ x, y: under.y, z });
    }
  }
  return false;
}
describe("a gate that is shut cannot be walked round, and one that is open lets him through", () => {
  test.each([["hull-net", at("hull")], ["bow-net", at("ladder")], ["tube-door", at("door", -2)], ["sluice-door", at("panes")], ["south-gate", at("out", 4.1)], ["yard-gate", at("slope")]] as const)("%s", (id, metre) => {
    const w = createWorld(bridge) as Bridge;
    for (const other of ["hull-net", "bow-net", "hut-door", "tube-door", "sluice-door", "south-gate", "yard-gate"]) w.off.add(other);
    const [before, behind] = [pathAt(bridge, metre - 1.6), pathAt(bridge, metre + 1.6)];
    expect(canWalk(w, before, behind), `${id} open`).toBe(true);
    w.off.delete(id);
    // The yard is reached through the south gate as well as from the hut: with both ways open the other one is no way round.
    expect(canWalk(w, before, behind), `${id} shut`).toBe(false);
  });
});
