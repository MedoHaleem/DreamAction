import { expect, test } from "vitest";
import { advance, bring, createWorld } from "../play";
import { flatGap, moodOf, STAND, STEP } from "../world";
import { crankAt, cranks, HALTS, liesAt, midnight, type MidnightOwn, STONE_AT } from "./midnight";
import { BENCH, DOMINO, DOMINOES, GALLERY, HAND, handAt, HORSES, horseAt, JACK, JACKS, LATCHES, LIMELIGHTS, limelightAt, PAPER, PAPERS, PENDULUMS, pendulumAt, POLES, QUAY, RING, round, STAGE, WAITS, WALK, Y } from "./midnight-plan";
import { LIT } from "./midnight-own";
import { P } from "./midnight-way";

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

test("a box warns, strikes along its lane once, and hits a nightmare harder than him", () => {
  const w = opened(2);
  const { x, z } = JACKS[0];
  playing(w, "b-jacks");
  const [he, foe] = [{ x: x + 5, z }, bring(w, { who: "intruder", x: x + 8, y: Y.bench, z }, "b-jacks")];
  moodOf(foe, "chase");
  const before = foe.health;
  const stay = (): void => void (Object.assign(w.hero, { ...he, y: Y.bench }), Object.assign(foe, { x: x + 8, z }));
  steps(w, JACKS[0].at + 0.2, stay);
  const lane = w.zones.find(({ kind }) => kind === "jack")!;
  expect(lane.warn).toBeGreaterThanOrEqual(0.6);
  steps(w, JACK.warn - 0.4, stay);
  expect([w.hero.health, foe.health]).toEqual([100, before]);
  steps(w, 0.6, stay);
  expect(w.hero.health).toBe(100 - JACK.damage);
  expect(foe.health).toBe(before - JACK.foes);
});

test("he can stand on the bench where no box reaches, and the lanes stay on it", () => {
  for (const { x, z, turn, reach } of JACKS) {
    const end = { x: x + Math.sin(turn) * (JACK.r + reach), z: z + Math.cos(turn) * (JACK.r + reach) };
    expect(Math.abs(end.x - BENCH.x)).toBeLessThanOrEqual(BENCH.hw);
    expect(Math.abs(end.z - BENCH.z)).toBeLessThanOrEqual(BENCH.hd);
  }
  expect(Math.abs(JACKS[0].z - JACKS[2].z)).toBeGreaterThan(2 * JACK.hw + 2.6);
});

test("whoever stands in the limelight feels every shot twice, and only there", () => {
  const w = opened(0);
  playing(w, "b-limelight");
  const foe = bring(w, { who: "teeth", x: 6, z: -130 }, "b-limelight");
  moodOf(foe, "chase");
  Object.assign(foe, limelightAt(0, w.dream));
  advance(w, STAND);
  expect(foe.guard).toBe(LIT);
  Object.assign(foe, { x: 3, z: -136 });
  advance(w, STAND);
  expect(foe.guard).toBeUndefined();
  for (let t = 0; t < 60; t += 0.5) {
    const at = limelightAt(0, t);
    expect(Math.abs(at.x - STAGE.x) + LIMELIGHTS[0].r).toBeLessThan(STAGE.hw);
    expect(Math.abs(at.z - STAGE.z) + LIMELIGHTS[0].r).toBeLessThan(STAGE.hd);
  }
});

test("three volleys tear a paper screen, and there is a way past each that still stands", () => {
  const w = opened(2);
  const { id, x, z } = PAPERS[0];
  const volley = (): void => {
    w.fired++;
    Object.assign(w.hero, { x: x - 4, y: Y.bench, z, yaw: Math.PI / 2, pitch: 0 });
    midnight.rules!.step!(w as never, STEP);
    w.events.length = 0;
  };
  for (let i = 1; i < PAPER.stands; i++) volley();
  expect(w.off.has(id)).toBe(false);
  volley();
  expect(w.off.has(id)).toBe(true);
  for (const paper of PAPERS) expect(Math.max(...[-1, 1].map((s) => GALLERY.hd - s * (paper.z - GALLERY.z) - paper.hw))).toBeGreaterThan(2.6);
});

test("the horses gallop only after a warning, and leave room inside their ring and outside it", () => {
  const w = opened(P.carousel);
  playing(w, "b-gallop");
  const at = horseAt(0, w.own.turned + 0.05);
  const stay = (): void => void Object.assign(w.hero, { x: at.x, y: Y.carousel, z: at.z });
  steps(w, HORSES.warn * 0.5, stay);
  expect(w.hero.health).toBe(100);
  steps(w, 6, stay);
  expect(w.hero.health).toBeLessThan(100);
  expect(HORSES.r - HORSES.reach - RING.drum).toBeGreaterThan(2.6);
  expect(RING.poles - HORSES.r - HORSES.reach).toBeGreaterThan(2.6);
  expect(POLES).toHaveLength(10);
});

test("the hand waits for him, carries him over the void, and lies at the quay for whoever begins there", () => {
  const w = opened(P.backwards);
  steps(w, 1);
  expect(w.own.ride).toBeNull();
  playing(w, "b-hand");
  Object.assign(w.hero, { ...HAND.from });
  steps(w, HAND.seconds / 2 + 0.7 + HALTS / 2);
  expect(w.hero.y).toBeGreaterThan(HAND.from.y + 1);
  expect(flatGap(w.hero, w.movers.hand!.now)).toBeLessThan(HAND.r);
  steps(w, HAND.seconds / 2 + 0.5 + HALTS / 2);
  expect(w.hero.y).toBeCloseTo(HAND.to.y, 1);
  expect(HAND.to.x - HAND.r).toBeLessThanOrEqual(QUAY.x + QUAY.hw + 0.4);
  expect(opened(P.dominoes).movers.hand!.now).toEqual(handAt(HAND.seconds));
});

test("the dominoes lie down one after another and make one bridge without a gap to leap", () => {
  const w = opened(P.dominoes);
  Object.assign(w.beats["b-quay"]!, { begun: 0, done: 0, queue: [] });
  playing(w, "b-dominoes");
  Object.assign(w.hero, { x: QUAY.x, y: Y.quay, z: QUAY.z });
  expect(w.off.has("stone")).toBe(false);
  steps(w, 1);
  expect(w.own.falling).toBeNull();
  // He walks up to the first, and leans on it until it gives way.
  Object.assign(w.hero, { x: STONE_AT.x, z: STONE_AT.z - 1 });
  steps(w, WAITS.push + liesAt(4) - 0.1);
  expect(w.off.has("stone")).toBe(true);
  expect(DOMINOES.map(({ id }) => w.off.has(id))).toEqual(DOMINOES.map((_, i) => i >= 4));
  steps(w, 6 * DOMINO.beat + 0.3);
  expect(DOMINOES.some(({ id }) => w.off.has(id))).toBe(false);
  DOMINOES.slice(1).forEach((one, i) => expect(flatGap(one, DOMINOES[i]!)).toBeLessThan(DOMINO.long));
});

test("each pendulum leaves the way free long enough to pass, and none swings with its neighbour", () => {
  for (const plan of PENDULUMS) {
    let [free, best] = [0, 0];
    for (let t = 0; t < plan.period * 2; t += STEP) {
      free = Math.abs(pendulumAt(plan, t).aside) > plan.hw + 0.32 ? free + STEP : 0;
      best = Math.max(best, free);
    }
    // At his run he crosses the depth of a bob in far less.
    expect(best).toBeGreaterThan(((plan.hd + 0.32) * 2) / 4.8 + 0.4);
  }
  expect(new Set(PENDULUMS.slice(0, 3).map(({ phase }) => phase)).size).toBe(3);
  expect(WALK.r1 - WALK.r0).toBeGreaterThan(2.6);
});

test("each nightmare that a pendulum strikes springs a latch, and the second one opens the gate and sweeps the rest away", () => {
  const w = opened(1);
  Object.assign(w.beats["b-lured"]!, { begun: w.time, queue: [] });
  w.off.delete("gate-walk");
  const [low, high] = [PENDULUMS[0]!, PENDULUMS[2]!];
  const struck = (plan: typeof low): void => {
    const foe = bring(w, { who: "teeth", ...round(WALK, WALK.mid, 5, Y.bench) }, "b-lured");
    moodOf(foe, "chase");
    const before = w.own.latches;
    for (let i = 0; i < 400 && w.own.latches === before; i++) {
      Object.assign(foe, { x: plan.x, y: plan.y, z: plan.z });
      advance(w, STAND);
    }
    expect(w.own.latches).toBe(before + 1);
  };
  struck(low);
  expect(w.beats["b-lured"]!.done).toBeNull();
  struck(high);
  steps(w, 0.1);
  expect(w.beats["b-lured"]!.done).not.toBeNull();
  expect(w.off.has("gate-walk")).toBe(true);
  expect(w.foes.filter(({ beat }) => beat === "b-lured")).toHaveLength(0);
  expect(LATCHES).toHaveLength(2);
});

test("a crank can be shot only while its box is at work, and a jammed box strikes no more", () => {
  const w = opened(2);
  playing(w, "b-jacks");
  Object.assign(w.hero, { x: -30, y: Y.bench, z: -89 });
  const crank = () => w.bolts.find(({ kind }) => kind === "crank");
  steps(w, 0.5);
  expect(crank()).toBeUndefined();
  steps(w, JACKS[0].at);
  expect(crank()).toMatchObject(crankAt(0));
  // As a shot does it.
  w.bolts = w.bolts.filter(({ kind }) => kind !== "crank");
  steps(w, 0.1);
  expect(w.own.jammed).toEqual([true, false, false]);
  let lanes = 0;
  steps(w, JACK.period * 1.5, () => void (cranks(w.own, 0) && lanes++, (w.hero.health = 100)));
  expect(lanes).toBe(0);
  expect(w.zones.some(({ kind, x }) => kind === "jack" && Math.abs(x - JACKS[0].x) < 7 && Math.abs(w.zones[0]!.z - JACKS[0].z) < 0.1)).toBe(false);
  for (const i of [1, 2]) {
    for (let k = 0; k < 900 && w.own.cranks[i] === null; k++) advance(w, STAND);
    w.bolts = w.bolts.filter(({ id }) => id !== w.own.cranks[i]);
    steps(w, 0.05);
  }
  expect(w.beats["b-jacks"]!.done).not.toBeNull();
});

test("the old nightmares are guests: at most a third of all who come, and never alone but on the way", () => {
  const old = ["intruder", "teeth", "phone", "pursuer"];
  const all = midnight.beats.flatMap(({ comes = [] }) => comes);
  expect(all.filter(({ who }) => old.includes(who)).length).toBeLessThan(all.length / 3);
  for (const { comes = [] } of midnight.beats) if (comes.some(({ who }) => old.includes(who))) expect(comes.some(({ who }) => !old.includes(who))).toBe(true);
});

test("no fight mixes more than four kinds, and the large doll comes alone the first time", () => {
  for (const { id, comes = [] } of midnight.beats) expect(new Set(comes.map(({ who }) => who)).size, id).toBeLessThanOrEqual(4);
  const first = midnight.beats.find(({ comes = [] }) => comes.some(({ who }) => who === "nestdoll"))!;
  expect(first.comes).toHaveLength(1);
});
