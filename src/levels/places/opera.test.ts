import { expect, test } from "vitest";
import { advance, bring, createWorld } from "../play";
import { flatGap, moodOf, STAND, STEP } from "../world";
import { ballAt, type House, opera } from "./opera";
import { DECK, HOUSE, HUNG, LIFT, round, SACKS, THUNDER, TRAP } from "./opera-plan";

type Opera = ReturnType<typeof createWorld> & { own: House };
const opened = (part: number): Opera => createWorld(opera, { part }) as Opera;
const steps = (w: Opera, seconds: number): void => {
  for (let i = 0; i < seconds / STEP; i++) advance(w, STAND);
};
/** As if this number had just begun; its last player never comes, so it does not end by itself. */
function playing(w: Opera, beat: string): void {
  Object.assign(w.beats[beat]!, { begun: w.time, done: null, queue: [{ who: "drum", x: 0, z: 0, after: 9999 }] });
}

test("a late entrance clears the player without moving the mark in the next run", () => {
  const w = opened(1);
  Object.assign(w.hero, round(HOUSE, HOUSE.mid, 200, 6));
  advance(w, STAND);
  const state = w.beats.strings!;
  expect(state.begun).not.toBeNull();
  const mark = { ...state.queue.at(-1)! };
  Object.assign(w.hero, { x: mark.x, z: mark.z });
  w.time = state.begun! + mark.after!;
  w.foes.length = 0;
  advance(w, STAND);
  const arrivals = w.foes.filter((foe) => foe.t === 0);
  expect(arrivals.length).toBeGreaterThan(0);
  for (const foe of arrivals) expect(flatGap(foe, w.hero)).toBeGreaterThanOrEqual(4);
  expect(opened(1).beats.strings!.queue).toContainEqual(mark);
});

test("a red key warns, strikes the grounded instrument only once and spares the one above it", () => {
  const w = opened(1);
  const at = round(HOUSE, HOUSE.mid, 245, 6);
  Object.assign(w.hero, at);
  playing(w, "downbeat");
  const drum = bring(w, { who: "drum", ...at }, "downbeat");
  const horn = bring(w, { who: "horn", ...at, y: 7.8 }, "downbeat");
  for (const foe of [drum, horn]) moodOf(foe, "chase");
  const before = [drum.health, horn.health];
  w.own.wait = 0;
  advance(w, STAND);
  const key = w.zones.find((zone) => zone.kind === "ivory")!;
  expect(key.warn).toBeGreaterThanOrEqual(0.6);
  expect([drum.health, horn.health]).toEqual(before);
  key.t = key.warn - STEP / 2;
  for (let i = 0; i < 6; i++) advance(w, STAND);
  expect([drum.health, horn.health]).toEqual([before[0]! - 38, before[1]]);
  expect(w.hero.health).toBe(88);
});

test("the lift carries him down under the stage and stays there", () => {
  const w = opened(2);
  Object.assign(w.hero, { x: LIFT.x, y: LIFT.top, z: LIFT.z });
  playing(w, "crossbeat");
  steps(w, LIFT.seconds / 2);
  expect(w.hero.y).toBeLessThan(LIFT.top - 3);
  expect(w.hero.y).toBeCloseTo(w.movers.lift!.now.y, 1);
  steps(w, LIFT.seconds / 2 + 1);
  expect(w.hero.y).toBeCloseTo(LIFT.foot, 2);
  expect(opened(3).movers.lift!.now.y).toBe(LIFT.foot);
});

test("the dancing floor turns him with it, first one way, then the other", () => {
  const turned = (beat: string): number => {
    const w = opened(3);
    Object.assign(w.hero, { x: 0, y: 0, z: 413 });
    playing(w, beat);
    steps(w, 3);
    return w.hero.x;
  };
  expect(turned("unmasked")).toBeGreaterThan(1);
  expect(turned("canon")).toBeLessThan(-1);
});

test("a shot knot drops the chandelier on whoever stands under it, once", () => {
  const w = opened(0);
  const thing = HUNG[0]!;
  playing(w, "tempo");
  const foe = bring(w, { who: "drum", x: thing.x, y: thing.y, z: thing.z }, "tempo");
  moodOf(foe, "chase");
  const before = foe.health;
  advance(w, STAND);
  const knot = w.bolts.find(({ kind }) => kind === "knot")!;
  expect(knot.y).toBeCloseTo(thing.y + thing.up + thing.knot);
  w.bolts.splice(w.bolts.indexOf(knot), 1);
  Object.assign(foe, { x: thing.x, z: thing.z });
  let crashes = 0;
  for (let i = 0; i < 2 / STEP; i++) {
    Object.assign(foe, { x: thing.x, z: thing.z });
    w.events.length = 0;
    advance(w, STAND);
    crashes += w.events.filter((event) => event.kind === "own" && event.what === "crash").length;
  }
  expect(crashes).toBe(1);
  expect(foe.health).toBe(before - thing.points);
});

test("thunder announces itself, and there is room to stand between its lanes and beside the sacks", () => {
  for (const lane of [0, 1]) {
    const heard = Array.from({ length: 480 }, (_, i) => ballAt(lane, i / 60));
    expect(heard.some(({ at, in: soon }) => !at && soon <= THUNDER.warn && soon > 0)).toBe(true);
    for (const { at } of heard) if (at) expect(Math.abs(at.x - TRAP.x)).toBeLessThanOrEqual(TRAP.hw);
  }
  expect(THUNDER.lanes[1] - THUNDER.lanes[0] - 2 * THUNDER.r).toBeGreaterThan(3);
  for (const { long, swing } of SACKS) expect(DECK.hw - Math.sin(swing) * long).toBeGreaterThan(1.5);
});

test("a piece of the balcony is gone once the great chandelier has fallen, and only then can he leap", () => {
  const w = opened(1);
  expect(w.off.has("piece")).toBe(false);
  expect(w.off.has("gap")).toBe(true);
  const later = opened(2);
  expect(later.off.has("piece")).toBe(true);
  expect(later.off.has("gap")).toBe(false);
});
