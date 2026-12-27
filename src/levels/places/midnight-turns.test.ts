import { expect, test } from "vitest";
import { advance, bring, createWorld } from "../play";
import { flatGap, moodOf, STAND, STEP } from "../world";
import { midnight, type MidnightOwn } from "./midnight";
import { BAR, CLOUD, CROSS, HIGH, SPOOL } from "./midnight-above-plan";
import { BALL, CANNON, cannonAt, DEEP, FLATS, FOLLOWS, sceneAt, SCENE, SHIP, TRAP, TROUGHS, WAVE, waveAt, WAVES } from "./midnight-under-plan";
import { FOLDS, HALTS_AT, KEY, PINS, pinsAt, POOLS, SHOP, STAIR, TIN, TINS, TRAIN_RIDES, trainAt } from "./midnight-west-plan";
import { P } from "./midnight-way";

/** The new rules of the second and the third turn. What the first turn does is in `midnight.test.ts`, and that every gate holds in `midnight-gates.test.ts`. */

type Midnight = ReturnType<typeof createWorld> & { own: MidnightOwn };
const opened = (part: number): Midnight => createWorld(midnight, { part }) as Midnight;
const steps = (w: Midnight, seconds: number, each?: () => void): void => {
  for (let i = 0; i < seconds / STEP; i++) {
    each?.();
    advance(w, STAND);
  }
};
/** As if this beat had just begun; its last player never comes, so it does not end by itself. */
function playing(w: Midnight, beat: string): void {
  Object.assign(w.beats[beat]!, { begun: w.time, done: null, queue: [{ who: "teeth", x: 0, z: 0, after: 9999 }] });
}
const shootAway = (w: Midnight, kind: string): void => void (w.bolts = w.bolts.filter((bolt) => bolt.kind !== kind));

test("the train waits for him, goes round by its halts, and stands at the docks for whoever begins behind it", () => {
  const w = opened(P.carousel);
  playing(w, "b-train");
  steps(w, 2);
  expect(w.own.west.ride).toBeNull();
  const at = w.movers.train!.now;
  Object.assign(w.hero, { x: at.x, y: at.y, z: at.z, on: null });
  steps(w, HALTS_AT[0]! + 1.5);
  const halt = trainAt(HALTS_AT[0]! + 0.1);
  expect(flatGap(w.hero, halt)).toBeLessThan(1.5);
  expect(opened(P.shop).movers.train!.now).toMatchObject({ x: trainAt(TRAIN_RIDES).x, z: trainAt(TRAIN_RIDES).z });
});

test("the paint line stands still once its three pots are broken, and no blank doll wakes any more", () => {
  const w = opened(P.shop);
  Object.assign(w.beats["b-line"]!, { begun: w.time, done: null, queue: [{ who: "nestdoll", x: 80.3, z: -119, after: 9999 }, { who: "nestdoll", x: 80.3, z: -119, after: 9999 }] });
  steps(w, 2);
  expect(w.foes.filter(({ who }) => who === "nestdoll")).toHaveLength(1);
  expect(w.bolts.filter(({ kind }) => kind === "pot")).toHaveLength(3);
  shootAway(w, "pot");
  steps(w, 0.1);
  expect(w.own.west.broken).toEqual([true, true, true]);
  expect(w.beats["b-line"]!.queue).toHaveLength(0);
});

test("whoever runs on to the wet colour slides on", () => {
  const w = opened(P.shop);
  Object.assign(w.beats["b-line"]!, { begun: 0, done: 0, queue: [] });
  const pool = POOLS[0];
  Object.assign(w.hero, { x: pool.x - 2, y: SHOP.y, z: pool.z, vx: 4.8, vz: 0 });
  steps(w, 0.5);
  expect(w.hero.x).toBeGreaterThan(pool.x - 2 + 0.8);
});

test("a tin sinks under him, never out of reach, and rises again", () => {
  const w = opened(P.shop);
  Object.assign(w.hero, { ...TINS[0]!, on: null });
  steps(w, 8);
  expect(w.hero.y).toBeCloseTo(TINS[0]!.y - TIN.most, 1);
  Object.assign(w.hero, { x: SHOP.x, y: SHOP.y, z: SHOP.z, on: null });
  steps(w, 3);
  expect(w.movers["tin-0"]!.now.y).toBeCloseTo(TINS[0]!.y, 1);
});

test("the folding stair rattles before it lies flat, and its free time is long enough to climb it", () => {
  expect(FOLDS.warn).toBeGreaterThanOrEqual(0.8);
  expect(FOLDS.every - FOLDS.warn - FOLDS.flat + FOLDS.warn).toBeGreaterThan((STAIR.hd * 2) / 4.8 + 1);
  const w = opened(P.house);
  playing(w, "b-folding-stair");
  w.own.west.folds = FOLDS.warn;
  const mid = { x: STAIR.x, y: 5, z: STAIR.z };
  Object.assign(w.hero, { ...mid, on: null });
  steps(w, FOLDS.flat);
  expect(w.hero.z).toBeGreaterThan(mid.z + 3);
});

test("every row of pins has a gap on the barrel that he fits through", () => {
  for (let t = 0; t < 40; t += 0.7) for (const { gap } of pinsAt(t)) expect(Math.abs(gap - -42.4) + PINS.half).toBeLessThan(5.4);
  expect(PINS.half * 2).toBeGreaterThan(2.6);
});

test("the great key only winds under his feet, and runs back without him", () => {
  const w = opened(P.works);
  playing(w, "b-wind");
  Object.assign(w.hero, { x: KEY.x + 2.8, y: 7.6, z: KEY.z, on: null });
  steps(w, 5);
  const wound = w.own.west.wound;
  expect(wound).toBeGreaterThan(4.5);
  Object.assign(w.hero, { x: KEY.x + 7.5, z: KEY.z, on: null });
  steps(w, 2);
  expect(w.own.west.wound).toBeLessThan(wound);
  expect(w.own.west.wound).toBeGreaterThan(wound - 1);
});

test("the Drum Major feels little until his own horses ride him down", () => {
  const w = opened(P.backwards);
  playing(w, "b-major");
  const major = bring(w, { who: "tin_hussar", x: 31, z: -58, y: 6 }, "b-major");
  steps(w, 0.1);
  expect(major.guard).toBe(0.65);
  w.own.west.downs = w.dream + 2;
  steps(w, 0.1);
  expect(major.guard).toBe(2);
});

test("the trap lets him down to the paper sea, slowly, and nobody is hurt", () => {
  const w = opened(P.dominoes);
  playing(w, "b-trap");
  Object.assign(w.hero, { x: TRAP.x, y: 0, z: TRAP.z, on: null });
  steps(w, TRAP.waits + TRAP.seconds + 0.5);
  expect(w.hero.y).toBeCloseTo(DEEP, 1);
  expect(w.hero.health).toBe(100);
});

test("each wave sweeps whoever is not in its gap, and the gaps stay on the sea", () => {
  WAVES.forEach((_, i) => {
    for (let t = 0; t < 12; t += 0.5) expect(Math.abs(waveAt(i, t).x - 5) + WAVE.half).toBeLessThan(8);
  });
  const w = opened(P.sea);
  const at = { x: 5, y: DEEP, z: WAVES[1].z };
  let moved = 0;
  for (let i = 0; i < 300; i++) {
    const gap = waveAt(1, w.dream + STEP).x;
    if (Math.abs(gap - at.x) < 2) {
      Object.assign(w.hero, { ...at, on: null });
      advance(w, STAND);
      continue;
    }
    Object.assign(w.hero, { ...at, on: null, kx: 0 });
    advance(w, STAND);
    moved = Math.max(moved, Math.abs(w.hero.kx));
  }
  expect(moved).toBeGreaterThan(1);
});

test("the cannon fires where it looks, and what stands there flies", () => {
  const w = opened(P.sea);
  playing(w, "b-cannon");
  Object.assign(w.hero, { x: CANNON.x - 3, y: SHIP.y, z: CANNON.z + 6, on: null });
  steps(w, CANNON.loads + 0.2);
  expect(w.bolts.some(({ kind }) => kind === "fuse")).toBe(true);
  const looks = cannonAt(w.dream);
  const foe = bring(w, { who: "teeth", x: CANNON.x + Math.sin(looks) * 3, y: SHIP.y, z: CANNON.z + Math.cos(looks) * 3 }, "b-cannon");
  moodOf(foe, "chase");
  shootAway(w, "fuse");
  steps(w, 0.05);
  expect(w.foes.includes(foe) && foe.health > 0).toBe(false);
});

test("a ball rumbles before it rolls, strikes both, and leaves room between the troughs", () => {
  expect(BALL.warn).toBeGreaterThanOrEqual(1);
  const lanes = TROUGHS.map(({ z }) => z).sort((a, b) => a - b);
  expect(lanes[1]! - lanes[0]! - 2 * BALL.r).toBeGreaterThan(2.6);
  expect(lanes[2]! - lanes[1]! - 2 * BALL.r).toBeGreaterThan(2.6);
  const w = opened(P.cellar);
  playing(w, "b-thunder");
  const stay = (): void => void Object.assign(w.hero, { x: 14, y: DEEP, z: TROUGHS[0].z, kx: 0, kz: 0, on: null });
  steps(w, TROUGHS[0].at + BALL.warn - 0.1, stay);
  expect(w.hero.health).toBe(100);
  steps(w, 2, stay);
  expect(w.hero.health).toBe(100 - BALL.damage);
});

test("with every scene the flats change their places, and a bell tells of it a second before", () => {
  const w = opened(P.cellar);
  playing(w, "b-scene");
  Object.assign(w.hero, { x: 36, y: 0, z: -149.6, on: null });
  const heard: string[] = [];
  steps(w, SCENE.every - 0.05, () => heard.push(...w.events.flatMap((e) => (e.kind === "own" ? [e.what] : []))));
  expect(heard.indexOf("scene-bell")).toBeGreaterThanOrEqual(0);
  expect(heard.indexOf("scene-bell")).toBeLessThan(heard.indexOf("scene-slides"));
  steps(w, 0.1);
  FLATS.forEach(({ b }, i) => expect(w.movers[`flat-${i}`]!.now.x).toBeCloseTo(b, 1));
  expect(sceneAt(SCENE.every + 1).nth).toBe(1);
});

test("the light goes after him, slower than he runs, and lights them too", () => {
  expect(FOLLOWS.pace).toBeLessThan(4.8 * 0.7);
  const w = opened(P.wings);
  playing(w, "b-benefit");
  Object.assign(w.hero, { x: 14, y: 0, z: -130, on: null });
  steps(w, 4);
  expect(flatGap(w.own.under.light!, w.hero)).toBeLessThan(0.5);
  const foe = bring(w, { who: "teeth", x: 15, z: -130 }, "b-benefit");
  moodOf(foe, "chase");
  steps(w, 0.05);
  expect(foe.guard).toBe(2);
});

test("cloud and string wait for him, and carry him up and down unhurt", () => {
  const w = opened(P.wings);
  playing(w, "b-cloud");
  w.off.delete("cloud");
  steps(w, CLOUD.comes + 2);
  expect(w.own.above.rises).toBeNull();
  Object.assign(w.hero, { ...CLOUD.way[0], on: null });
  steps(w, CLOUD.waits + CLOUD.seconds + 0.5);
  expect(w.hero.y).toBeCloseTo(HIGH, 0);
  const v = opened(P.crosses);
  playing(v, "b-last-string");
  Object.assign(v.hero, { ...BAR.way[0], on: null });
  steps(v, BAR.waits + BAR.seconds + 0.5);
  expect([v.hero.y, v.hero.health]).toEqual([expect.closeTo(0, 0), 100]);
});

test("a knot shot through drops its puppet, and the reel pulls after a click and only a step", () => {
  const w = opened(P.crosses);
  playing(w, "b-knots");
  Object.assign(w.hero, { x: CROSS.x + 5, y: HIGH, z: CROSS.z, on: null });
  const foe = bring(w, { who: "tin_hussar", x: CROSS.x - 4, y: HIGH, z: CROSS.z }, "b-knots");
  moodOf(foe, "chase");
  steps(w, 0.1);
  expect(w.bolts.filter(({ kind }) => kind === "knot")).toHaveLength(1);
  shootAway(w, "knot");
  steps(w, 0.05);
  expect(w.foes).not.toContain(foe);
  expect(SPOOL.warn).toBeGreaterThanOrEqual(0.8);
  // From the rim nobody is drawn as far as the drum.
  expect(SPOOL.r - SPOOL.speed * SPOOL.pulls).toBeGreaterThan(SPOOL.drum + SPOOL.reach);
});
