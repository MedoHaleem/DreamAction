import { expect, test } from "vitest";
import { BREATH, breathOf } from "../breath";
import { footing } from "../ground";
import { advance, bring, createWorld } from "../play";
import { flatGap, STAND, STEP, type World } from "../world";
import { shuttered } from "./shuttered";
import { DRAIN, LUNG_AT, LUNG_WHEELS, NEEDLES, PLUNGE, POOL_FLOOR, VALVES } from "./shuttered-bath";
import { PLATES, STILL_KEY } from "./shuttered-keys";
import { Y } from "./shuttered-plan";
import type { House } from "./shuttered-rules";
import { S } from "./shuttered-way";

/** What the second night adds to the rules of the house. */

type Shut = World<House>;
/** Stands him somewhere, with that beat begun, all before it done and nobody there. */
function during(beat: string, spot: { x: number; y: number; z: number }): Shut {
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
const run = (w: Shut, seconds: number, each?: () => void): void => {
  for (let i = 0; i < seconds / STEP; i++) {
    advance(w, { ...STAND, yaw: w.hero.yaw });
    each?.();
  }
};
const breaks = (w: Shut, kind: string, near: { x: number; z: number }): void => {
  const one = w.bolts.filter((bolt) => bolt.kind === kind).sort((a, b) => flatGap(a, near) - flatGap(b, near))[0];
  expect(one, kind).toBeDefined();
  w.bolts.splice(w.bolts.indexOf(one!), 1);
};

test("a pane that has rung comes down with the next exhale, on him and on them", () => {
  const w = during("glass-rain", { x: 57, y: Y.ward, z: 24 });
  const crone = bring(w, { who: "warder", x: 57, y: Y.ward, z: 24.8 }, "glass-rain");
  const before = crone.health;
  w.own.two.rung.push({ x: 57, y: Y.ward, z: 24.4 });
  run(w, BREATH.every);
  expect(w.lostHealth).toBeGreaterThan(0);
  expect(crone.health).toBeLessThan(before);
});
test("whoever a plate shows stands there when the lamps come back", () => {
  const w = during("plates", { x: 77, y: Y.ward, z: 2 });
  w.beats["plates"]!.queue = [{ who: "tucked", ...PLATES[3]!.at, after: Infinity, own: { plate: 3 } }];
  let shown = false;
  run(w, BREATH.every, () => (shown ||= w.own.two.plate === 3));
  expect(shown).toBe(true);
  expect(w.foes.map(({ who }) => who)).toEqual(["tucked"]);
  expect(flatGap(w.foes[0]!, PLATES[3]!.at)).toBeLessThan(3);
});
test("the key that hangs still opens the way", () => {
  const w = during("still-key", { x: 60, y: STILL_KEY.y - 2.15, z: -29 });
  run(w, 0.2);
  breaks(w, "still-key", STILL_KEY);
  run(w, 2);
  expect(w.off.has("lock-door")).toBe(true);
});
test("the water of the plunge is out as the house is full, and slows him when it is back", () => {
  const w = during("cold-plunge", { x: -9, y: POOL_FLOOR, z: 95 });
  const low: number[] = [];
  const high: number[] = [];
  run(w, BREATH.every, () => (breathOf(w) > 4 && breathOf(w) < 5 ? low : breathOf(w) < 0.4 ? high : []).push(w.own.two.water));
  expect(Math.max(...low)).toBeLessThan(0.05);
  expect(Math.min(...high)).toBeGreaterThan(0.9);
  expect(PLUNGE.slows).toBeGreaterThan(0.5);
});
test("in the held second no ring of the needle bath shoots", () => {
  const w = during("needle-bath", { x: -44.4, y: Y.ward, z: 95 });
  const shot = new Set<number>();
  run(w, BREATH.every * 2, () => {
    for (const zone of w.zones) if (zone.kind === "house-jet" && zone.t > zone.warn) {
      shot.add(zone.x);
      expect(breathOf(w) < 4 || breathOf(w) > 5, `at ${breathOf(w)}`).toBe(true);
    }
  });
  expect(shot.size).toBe(NEEDLES.length);
});
test("three wheels, one after another, drain the stair and take with them whoever stands near", () => {
  const w = during("great-drain", { x: -48, y: Y.ward, z: 102 });
  const swaddler = bring(w, { who: "swaddler", x: DRAIN.x + 3, y: Y.ward, z: DRAIN.z }, "great-drain");
  const before = swaddler.health;
  for (const { at } of VALVES) {
    run(w, 0.2);
    breaks(w, "drain-wheel", at);
    run(w, DRAIN.lasts + 0.3);
  }
  expect(swaddler.health).toBeLessThan(before);
  w.foes.length = 0;
  run(w, 0.5);
  expect([w.off.has("flood"), w.off.has("wrong-door")]).toEqual([true, true]);
});
test("a damper takes the breath of the little lung, and stone shields him from its draught", () => {
  const w = during("little-lung", { x: -60, y: Y.ward, z: 16.4 });
  const lung = bring(w, { who: "wheezer", ...LUNG_AT }, "little-lung");
  run(w, 2);
  const before = lung.health;
  breaks(w, "damper-wheel", LUNG_WHEELS[0]!.at);
  run(w, 0.1);
  expect(lung.health).toBeLessThan(before - 30);
});
test("every door that shuts a fight in opens when that is over", () => {
  const all = shuttered.walls.flatMap(({ id }) => (id ? [id] : []));
  const opened = new Set(shuttered.beats.flatMap(({ first, then }) => [...(first?.removes ?? []), ...(then?.removes ?? [])]));
  for (const id of ["palm-door", "dark-door", "dark-south", "lock-door", "confession-door", "ward-south", "ward-door", "nursery-north", "needle-door", "wrong-door", "flood", "dome-north", "dome-south", "nursery-south"]) {
    expect(all, id).toContain(id);
    expect(opened.has(id), id).toBe(true);
  }
});
test("whoever runs back out of the chapel to the storey above finds the way down again", () => {
  const w = during("melted-nave", { x: 27.7, y: Y.flue, z: 54 });
  w.s = S.foundry;
  run(w, 0.6);
  expect(w.s).toBeLessThan(S.chapel);
  expect(w.s).toBeGreaterThan(S.over);
});
