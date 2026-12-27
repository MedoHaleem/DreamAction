import { expect, test } from "vitest";
import { advance, bring, createWorld } from "../play";
import { flatGap, moodOf, STAND, STEP } from "../world";
import { type House, opera } from "./opera";
import { BOWLS, PAST } from "./opera-goals";
import { CHAMBER, DECK, HOUSE, HUNG, LIFT, PIT, round, S, SACKS, TARGETS, THUNDER, TRAP, TROUGHS, WHIRL, WINGS } from "./opera-plan";
import { ballAt } from "./opera-thunder";

type Opera = ReturnType<typeof createWorld> & { own: House };
/** The part to which a number belongs. */
const partOf = (beat: string): number => opera.beats.find(({ id }) => id === beat)!.part;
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
  const w = opened(partOf("downbeat"));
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
  const w = opened(partOf("crossbeat"));
  Object.assign(w.hero, { x: LIFT.x, y: LIFT.top, z: LIFT.z });
  playing(w, "crossbeat");
  steps(w, LIFT.seconds / 2);
  expect(w.hero.y).toBeLessThan(LIFT.top - 3);
  expect(w.hero.y).toBeCloseTo(w.movers.lift!.now.y, 1);
  steps(w, LIFT.seconds / 2 + 1);
  expect(w.hero.y).toBeCloseTo(LIFT.foot, 2);
  expect(opened(partOf("mask")).movers.lift!.now.y).toBe(LIFT.foot);
});

test("the dancing floor turns him with it, first one way, then the other", () => {
  const turned = (beat: string): number => {
    const w = opened(partOf(beat));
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
  expect(w.bolts.some(({ kind }) => kind === "knot"), "not before the player has heard the beat").toBe(false);
  Object.assign(w.beats.tempo!, { begun: w.time - 6, queue: [] });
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

test("the falling chandelier takes a piece of the balcony with it and bursts the wall, and only from its wreck can he leap", () => {
  const w = opened(partOf("gap"));
  for (const id of ["piece", "burst"]) expect(w.off.has(id), id).toBe(false);
  Object.assign(w.hero, round(HOUSE, HOUSE.mid, 210, 6));
  playing(w, "gap");
  steps(w, 6);
  expect(w.beats.gap!.done).not.toBeNull();
  for (const id of ["piece", "burst"]) expect(w.off.has(id), id).toBe(true);
  expect(w.off.has("crown-leap")).toBe(true);
  expect(opened(partOf("fugue")).off.has("crown-leap")).toBe(false);
});

test("mirrors and bellows end their number once the last of them is broken, and whoever still plays falls silent", () => {
  for (const [part, beat] of [[partOf("mask"), "mask"], [partOf("pipes"), "pipes"]] as const) {
    const w = opened(part);
    playing(w, beat);
    bring(w, { who: "drum", x: TARGETS[beat].at[0].x - 8, z: TARGETS[beat].at[0].z }, beat);
    advance(w, STAND);
    const { kind } = TARGETS[beat];
    for (let left = TARGETS[beat].at.length; left > 0; left--) {
      expect(w.beats[beat]!.done).toBeNull();
      expect(w.bolts.filter((bolt) => bolt.kind === kind)).toHaveLength(left);
      w.bolts.splice(w.bolts.findIndex((bolt) => bolt.kind === kind), 1);
      advance(w, STAND);
    }
    expect(w.beats[beat]!.done).not.toBeNull();
    expect(w.foes.filter((foe) => foe.beat === beat)).toHaveLength(0);
  }
});

test("the harps are over as he is past them, the waltz after its seconds on the floor, and the thunder after two drums", () => {
  const past = opened(partOf("strings"));
  playing(past, "strings");
  Object.assign(past.hero, round(HOUSE, HOUSE.mid, 218, 6));
  past.s = PAST;
  steps(past, 0.1);
  expect(past.beats.strings!.done).not.toBeNull();

  const waltz = opened(partOf("unmasked"));
  playing(waltz, "unmasked");
  Object.assign(waltz.hero, { x: 0, y: 0, z: 408 });
  steps(waltz, WHIRL - 0.5);
  expect(waltz.beats.unmasked!.done).toBeNull();
  steps(waltz, 1);
  expect(waltz.beats.unmasked!.done).not.toBeNull();

  const thunder = opened(partOf("countertime"));
  Object.assign(thunder.hero, { x: -30, y: -5, z: 366 });
  thunder.s = S.trap + 1;
  playing(thunder, "countertime");
  const drums = THUNDER.lanes.map((z) => bring(thunder, { who: "drum", x: TRAP.x, y: -5, z }, "countertime"));
  for (let i = 0; i < 12 / STEP && thunder.own.goals.bowled < BOWLS; i++) {
    drums.forEach((drum, lane) => {
      Object.assign(drum, { x: TRAP.x, z: THUNDER.lanes[lane] });
      if (drum.mood !== "chase") moodOf(drum, "chase");
    });
    thunder.hero.health = 100;
    advance(thunder, STAND);
  }
  expect(thunder.own.goals.bowled).toBe(BOWLS);
  steps(thunder, 0.1);
  expect(thunder.beats.countertime!.done).not.toBeNull();
});

test("the call light lets him on to the stage after a while in the wings", () => {
  const w = opened(partOf("wings"));
  Object.assign(w.hero, WINGS);
  w.s = S.wings + 5;
  steps(w, WINGS.waits - 0.5);
  expect(w.off.has("silk-wings")).toBe(false);
  steps(w, 1);
  expect(w.off.has("silk-wings")).toBe(true);
});

test("the lift of the stage takes him down, two gifts wait on it, and thunder leaves room between its troughs", () => {
  const w = opened(partOf("wings"));
  Object.assign(w.beats["silent-scream"]!, { begun: 0, done: 0 });
  Object.assign(w.beats.wings!, { begun: 0, done: 0 });
  Object.assign(w.hero, { x: 13, y: 0, z: 340 });
  const shown = w.level.gifts!.map((_, i) => i).filter((i) => !w.taken.has(i));
  steps(w, 4);
  expect(w.hero.x, "he is swept on to it").toBeLessThan(PIT.hw);
  expect(w.hero.y).toBeCloseTo(w.movers.pit!.now.y, 1);
  steps(w, PIT.seconds);
  expect(w.hero.y).toBeCloseTo(CHAMBER.y, 2);
  expect(w.flags.has("pit")).toBe(true);
  expect(w.level.gifts!.map((_, i) => i).filter((i) => !w.taken.has(i)).length).toBe(shown.length + 2);
  expect(TROUGHS.lanes[1] - TROUGHS.lanes[0] - 2 * TROUGHS.r).toBeGreaterThan(5);
});
