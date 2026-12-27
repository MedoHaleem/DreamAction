import { expect, test } from "vitest";
import { BREATH, breathOf } from "../breath";
import { footing, type Ground, isClear } from "../ground";
import { advance, bring, createWorld } from "../play";
import { flatGap, type Foe, type Orders, type Spot, STAND, STEP, type World } from "../world";
import { shuttered } from "./shuttered";
import { BELLS, STACKS, SWEEP } from "./shuttered-bells";
import { BOLTS, ENGINE, ENGINE_Y, SLATS } from "./shuttered-lung";
import { S, Y } from "./shuttered-plan";
import { STOKES } from "./shuttered-night-3-rules";
import type { House } from "./shuttered-rules";

/** What the third night adds to the rules of the house. */

type Shut = World<House>;
/** Stands him somewhere, with that beat begun, all before it done and nobody there. */
function during(beat: string, spot: Spot): Shut {
  const list = shuttered.beats;
  const i = list.findIndex(({ id }) => id === beat);
  const w = createWorld(shuttered, { part: list[i]!.part, skipUpgradeOffer: true, met: true });
  for (const { id, first, then } of [...list.slice(0, i), { id: beat, first: list[i]!.first, then: undefined }]) {
    if (id !== beat) Object.assign(w.beats[id]!, { begun: 0, done: 0 });
    for (const change of [first, then]) {
      for (const one of change?.adds ?? []) w.off.delete(one);
      for (const one of change?.removes ?? []) w.off.add(one);
    }
  }
  Object.assign(w.beats[beat]!, { begun: 0, queue: [] });
  Object.assign(w.hero, spot, { was: { ...spot }, health: 100 });
  w.hero.on = footing(w, w.hero, 1)?.floor ?? null;
  w.s = list[i]!.at! + 0.5;
  return w;
}
const run = (w: Shut, seconds: number, each?: () => void, orders: Partial<Orders> = {}): void => {
  for (let i = 0; i < seconds / STEP; i++) {
    advance(w, { ...STAND, yaw: w.hero.yaw, ...orders });
    each?.();
  }
};
/** Somebody who is there already, and can be hurt. */
const awake = (w: Shut, who: "warder", at: Spot, beat: string): Foe => Object.assign(bring(w, { who, ...at }, beat), { mood: "chase" as const, guard: 1 });
/** Lets the house breathe, with him standing where he is, until that second of a breath. */
const until = (w: Shut, second: number): void => {
  while (Math.abs(breathOf(w) - second) > STEP) run(w, STEP);
};
const breaks = (w: Shut, kind: string): void => {
  const at = w.bolts.findIndex((bolt) => bolt.kind === kind);
  expect(at, kind).toBeGreaterThanOrEqual(0);
  w.bolts.splice(at, 1);
};

test("six doors are thrown open below him, one after the other, and nobody comes", () => {
  const w = during("six-doors-below", { x: 33, y: Y.chapel, z: 78 });
  const at: number[] = [];
  run(w, 9, () => {
    for (const event of w.events) if (event.kind === "own" && event.what === "fire-door") at.push(w.time);
    w.events.length = 0;
  });
  expect(at).toHaveLength(STOKES.count);
  expect(at[1]! - at[0]!).toBeCloseTo(STOKES.every, 1);
  expect(w.foes).toHaveLength(0);
});

test("in the throat the inhale drags him back, but not with a rib behind him", () => {
  for (const [x, dragged] of [[36, true], [34, false]] as const) {
    const w = during("the-throat", { x, y: Y.foundry, z: 2.3 });
    until(w, 0);
    const from = w.hero.z;
    run(w, BREATH.inhale);
    if (dragged) expect(w.hero.z - from).toBeGreaterThan(2);
    else expect(w.hero.z - from).toBeLessThan(0.5);
  }
});
test("the air holds him at the edge of a hanging bed on the inhale, and carries him over on the exhale", () => {
  for (const [second, over] of [[1.5, false], [5, true]] as const) {
    const w = during("leap-on-breath", { x: 58.6, y: Y.foundry, z: -20 });
    w.hero.yaw = Math.PI / 2;
    until(w, second);
    run(w, 1.7, undefined, { ahead: 1, yaw: Math.PI / 2 });
    expect(w.lostHealth).toBe(0);
    if (over) expect(w.hero.x).toBeGreaterThan(65);
    else expect(w.hero.x).toBeLessThan(61.2);
  }
});
test("the engine bares one bolt with each exhale, bites what comes to its slats, and stands still after the fourth", () => {
  const w = during("iron-lung", { x: 72, y: ENGINE_Y, z: 24 });
  until(w, 0);
  const warder = awake(w, "warder", { x: SLATS.x - 3.4, y: ENGINE_Y, z: 24 }, "iron-lung");
  const before = warder.health;
  run(w, BREATH.inhale, () => expect(w.bolts.some(({ kind }) => kind === "lung-bolt")).toBe(false));
  expect(warder.health).toBeLessThan(before);
  w.foes.length = 0;
  for (const _ of BOLTS) {
    until(w, 5.5);
    breaks(w, "lung-bolt");
    run(w, 0.2);
    expect(w.bolts.some(({ kind }) => kind === "lung-bolt")).toBe(false);
  }
  run(w, 0.3);
  expect(w.off.has("engine-door")).toBe(true);
  expect(ENGINE.him).toBeLessThan(4.8);
});
test("a night bell rings only when it is hit three times within one breath", () => {
  const w = during("first-night-bell", { x: -57, y: Y.well, z: -22 });
  for (const [hits, rings] of [[2, false], [3, true]] as const) {
    until(w, 0.5);
    for (let i = 0; i < hits; i++) {
      run(w, 0.4);
      breaks(w, "night-bell");
    }
    run(w, 0.5);
    expect(w.off.has("sleepers-door")).toBe(rings);
  }
});
test("in the held second the forty hear whoever moves, and nobody who stands", () => {
  for (const [ahead, wakes] of [[0, 0], [1, 1]] as const) {
    const w = during("forty-sleepers", { x: -62, y: Y.well, z: -8 });
    w.time = 3;
    until(w, 3.8);
    run(w, 1.4, undefined, { ahead, yaw: 0 });
    expect(w.foes.length).toBe(wakes);
  }
});
test("a heap of beds comes down on whoever stands under it", () => {
  const w = during("bone-stacks", { x: -61, y: Y.well, z: 84 });
  const under = { x: STACKS[0]!.x + 2, y: Y.well, z: STACKS[0]!.z };
  const warder = awake(w, "warder", under, "bone-stacks");
  const before = warder.health;
  run(w, 0.1);
  breaks(w, "heap-knot");
  run(w, 1.4, () => void (w.own.three.falls[0]! > 0 && Object.assign(warder, under)));
  expect(warder.health).toBeLessThan(before - 60);
  expect(w.off.has("stack-0")).toBe(true);
});
test("the third bell rings by itself, knocks over who is in its way, and gives the way free after three strokes", () => {
  const { x, z } = BELLS[2]!;
  const w = during("third-night-bell", { x: x + 12, y: Y.well, z });
  const there = { x: x + SWEEP.swings * 0.3, y: Y.well, z };
  const warder = awake(w, "warder", there, "third-night-bell");
  const before = warder.health;
  run(w, BREATH.every, () => {
    Object.assign(w.hero, { x: x + 12, z, health: 100 });
    if (warder.health === before) Object.assign(warder, there);
  });
  expect(warder.health).toBeLessThan(before);
  w.foes.length = 0;
  run(w, BREATH.every * 3);
  expect([w.off.has("bell-south"), w.off.has("landing-bars")]).toEqual([true, true]);
});
test("no door of the third night can be walked round while it is shut", () => {
  const ways: readonly (readonly [string, Spot, Spot])[] = ([
    ["foundry-gauntlet", [30, Y.foundry, 27], [36, Y.foundry, 12]],
    ["drifting-room", [45, Y.foundry, -20], [56, Y.foundry, -20]],
    ["iron-lung", [80, ENGINE_Y, 20], [80, Y.foundry, 50]],
    ["behind-you", [56, Y.foundry, 57], [38, Y.foundry, 52]],
    ["cold-flues", [30, Y.foundry, 40], [21, Y.linen, 3]],
    ["dry-well-court", [-24, Y.well, -5], [-18, Y.well, -20]],
    ["first-night-bell", [-58, Y.well, -20], [-62, Y.well, -5]],
    ["nursery-of-doors", [-70, Y.well, 25], [-62, Y.well, 50]],
    ["bone-stacks", [-63, Y.well, 68], [-44, Y.well, 94]],
    ["third-night-bell", [-20, Y.well, 94], [-4, Y.well, 56]],
    ["third-night-bell", [-24, Y.well, 5], [-5, Y.well, 12]],
  ] as const).map(([beat, a, b]) => [beat, { x: a[0], y: a[1], z: a[2] }, { x: b[0], y: b[1], z: b[2] }]);
  for (const [beat, from, to] of ways) {
    const w = during(beat, from);
    const solid: Ground = { floors: w.level.floors, walls: w.level.walls.map((wall) => ({ ...wall, see: false })), movers: w.movers, off: w.off };
    const seen = new Set<string>();
    let list: Spot[] = [from];
    let [through, least] = [false, Infinity];
    while (list.length) {
      const next: Spot[] = [];
      for (const at of list) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const [x, z] = [at.x + dx, at.z + dz];
        const name = `${Math.round(x)} ${Math.round(z)} ${Math.round(at.y / 3)}`;
        if (seen.has(name)) continue;
        const ground = footing(solid, { x, y: at.y + 0.3, z }, 1.1);
        if (!ground || !isClear(solid, [at.x, at.y + 0.9, at.z], [x, ground.y + 0.9, z])) continue;
        seen.add(name);
        const spot = { x, y: ground.y, z };
        least = Math.min(least, flatGap(spot, to));
        if (flatGap(spot, to) < 1.5 && Math.abs(spot.y - to.y) < 1.5) through = true;
        next.push(spot);
      }
      list = next;
    }
    expect(seen.size, beat).toBeGreaterThan(50);
    expect(through, `${beat}: he comes as near as ${least.toFixed(1)} m`).toBe(false);
  }
});

test("who has come out behind a gate that is still shut is soon on his side of it", () => {
  const w = during("behind-you", { x: 42.83, y: Y.foundry, z: 52 });
  w.s = S.coal + 4.1;
  // Where the general rule for the lost puts it: five metres on along the way, whatever stands there.
  const lost = awake(w, "warder", { x: 41.7, y: Y.foundry, z: 52 }, "behind-you");
  let came: number | null = null;
  run(w, 6, () => {
    w.hero.health = 100;
    if (came === null && lost.x > 42.5) came = w.time;
  }, { yaw: -Math.PI / 2, ahead: 0 });
  expect(came).not.toBeNull();
});
