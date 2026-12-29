import { describe, expect, test } from "vitest";
import { DIVE, DIVE_BAR, divePaceOf, type DiveState, HERO } from "../arena/banisher";
import { paceOf, SPELLS } from "../arena/cards";
import { SWITCH, WEAPON_NAMES, WEAPONS } from "../arena/weapons";
import { footing, type Ground, pushOut, walk, type Walker } from "./ground";
import { LEVELS } from "./index";
import { playThrough, SKILLS } from "./pilot";
import { clearBolts } from "./hits";
import { advance, bring, createWorld } from "./play";
import { type Bolt, inZone, type Level, moodOf, type Orders, STAND, STEP, type World } from "./world";

const plain = (more: Partial<Level> = {}): Level => ({
  name: "train", title: "", about: "", parts: [{ name: "a", at: 0, line: "" }, { name: "b", at: 20, line: "" }], path: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 40 }],
  floors: [{ shape: "box", x: 0, z: 20, hw: 3, hd: 21, y: 0 }], walls: [], beats: [{ id: "end", part: 1, at: 39, idea: "", until: "now" }], ...more,
});
const press = (more: Partial<Orders>): Orders => ({ ...STAND, eye: [0, 1.6, -3], ...more });
const run = (w: World, orders: Partial<Orders>, seconds: number): void => {
  for (let i = 0; i < seconds / STEP; i++) advance(w, press(orders));
};
const ground = (more: Partial<Ground>): Ground => ({ floors: [], walls: [], movers: {}, off: new Set(), ...more });

describe("the ground", () => {
  test("a floor may lie above another, and one stands on the highest that is not over one's head", () => {
    const g = ground({ floors: [{ shape: "box", x: 0, z: 0, hw: 5, hd: 5, y: 0 }, { shape: "box", x: 0, z: 0, hw: 5, hd: 5, y: 4 }] });
    expect(footing(g, { x: 0, y: 0, z: 0 })?.y).toBe(0);
    expect(footing(g, { x: 0, y: 4.2, z: 0 })?.y).toBe(4);
  });
  test("a winding stair rises evenly round its middle", () => {
    const g = ground({ floors: [{ shape: "ring", x: 0, z: 0, r0: 2, r1: 4, from: 0, to: Math.PI, y: 0, rise: 6 }] });
    expect(footing(g, { x: 3, y: 3, z: 0 })?.y).toBeCloseTo(3);
    expect(footing(g, { x: -3, y: 9, z: 0 })).toBeNull();
  });
  test("a wall holds a body, and one above its head does not", () => {
    const at = { x: 0.2, y: 0, z: 0 };
    expect(pushOut(ground({ walls: [{ shape: "box", x: 1, z: 0, hw: 0.6, hd: 2, low: 0, high: 3 }] }), at, 0.3, 1.75)).toBe(true);
    expect(at.x).toBeCloseTo(0.1);
    expect(pushOut(ground({ walls: [{ shape: "box", x: 0, z: 0, hw: 0.6, hd: 2, low: 2, high: 3 }] }), at, 0.3, 1.75)).toBe(false);
  });
  test("one does not walk off a kept edge, but off an open one", () => {
    for (const open of [false, true]) {
      const g = ground({ floors: [{ shape: "box", x: 0, z: 0, hw: 1, hd: 1, y: 0, open }] });
      const body: Walker = { x: 0, y: 0, z: 0, vy: 0, on: g.floors[0]! };
      for (let i = 0; i < 60; i++) walk(g, body, 0, 4, 0.3, 1.75, STEP, true);
      expect(body.on === null).toBe(open);
    }
  });
});

describe("the banisher on the way", () => {
  test("a mover carries him along", () => {
    const w = createWorld(plain({
      movers: { lift: { x: 0, y: 0, z: 0, turn: 0 } }, floors: [{ shape: "box", x: 0, z: 0, hw: 3, hd: 3, y: 0, mover: "lift" }, { shape: "box", x: 0, z: 30, hw: 3, hd: 12, y: 0 }],
      rules: { create: () => null, step: (w, dt) => void (w.movers.lift!.now.y += dt) },
    }));
    run(w, {}, 2);
    expect(w.hero.y).toBeCloseTo(2, 1);
  });
  test("he leaps a gap when he runs at it, and falls when he steps off beside it", () => {
    const level = plain({
      floors: [{ shape: "box", x: 0, z: 5, hw: 3, hd: 5, y: 0, open: true }, { shape: "box", x: 0, z: 26, hw: 3, hd: 13, y: 0 }],
      leaps: [{ from: { x: 0, y: 0, z: 9.6 }, to: { x: 0, y: 0, z: 13.8 } }],
    });
    const over = createWorld(level);
    run(over, { ahead: 1 }, 3.4);
    expect(over.hero.z).toBeGreaterThan(13);
    expect(over.hero.y).toBe(0);
    const beside = createWorld(level);
    run(beside, { right: 1 }, 0.35);
    run(beside, { ahead: 1 }, 3.6);
    expect(beside.lostHealth).toBe(15);
  });
  test("a part gives health back and is where he begins again", () => {
    const w = createWorld(plain());
    w.hero.health = 30;
    run(w, { ahead: 1 }, 5);
    expect([w.part, w.hero.health]).toEqual([1, 70]);
    expect(createWorld(plain(), { part: 1 }).hero.z).toBeCloseTo(20.6);
  });
  test("sprinting runs faster, leaps gaps, and cancels on aiming, firing, reloading, dodging, snaring or airborne", () => {
    const jog = createWorld(plain());
    run(jog, { ahead: 1 }, 1);
    const sprint = createWorld(plain());
    run(sprint, { ahead: 1, sprint: true }, 1);
    expect(sprint.hero.sprinting).toBe(true);
    expect(Math.hypot(sprint.hero.vx, sprint.hero.vz)).toBeCloseTo(HERO.sprint, 1);
    expect(sprint.hero.z).toBeGreaterThan(jog.hero.z + 1.3);

    // Backward or pure strafe does not sprint.
    const back = createWorld(plain());
    run(back, { ahead: -1, sprint: true }, 0.4);
    expect(back.hero.sprinting).toBe(false);

    // Aiming cancels sprint.
    advance(sprint, press({ ahead: 1, sprint: true, aim: true }));
    expect(sprint.hero.sprinting).toBe(false);
    expect(sprint.hero.aiming).toBe(true);

    // Firing cancels sprint and still fires.
    const fire = createWorld(plain());
    run(fire, { ahead: 1, sprint: true }, 0.4);
    advance(fire, press({ ahead: 1, sprint: true, fire: true }));
    expect(fire.hero.sprinting).toBe(false);
    expect(fire.fired).toBe(1);

    // Reloading cancels sprint.
    const reload = createWorld(plain());
    reload.hero.shots = 2;
    advance(reload, press({ ahead: 1, sprint: true, reload: true }));
    expect(reload.hero.sprinting).toBe(false);
    expect(reload.hero.reloading).toBeGreaterThan(0);

    // Snared and dodging cancel sprint.
    const snared = createWorld(plain());
    snared.hero.snared = 0.5;
    advance(snared, press({ ahead: 1, sprint: true }));
    expect(snared.hero.sprinting).toBe(false);
    snared.hero.snared = 0;
    advance(snared, press({ ahead: 1, sprint: true, dodge: true }));
    expect(snared.hero.sprinting).toBe(false);

    // Sprinting into a gap leap still leaps cleanly and clears sprinting mid-air.
    const gap = createWorld(plain({
      floors: [{ shape: "box", x: 0, z: 5, hw: 3, hd: 5, y: 0, open: true }, { shape: "box", x: 0, z: 26, hw: 3, hd: 13, y: 0 }],
      leaps: [{ from: { x: 0, y: 0, z: 9.6 }, to: { x: 0, y: 0, z: 13.8 } }],
    }));
    let sawLeap = false;
    for (let i = 0; i < 2.6 / STEP; i++) {
      advance(gap, press({ ahead: 1, sprint: true }));
      if (gap.hero.leap) {
        sawLeap = true;
        expect(gap.hero.sprinting).toBe(false);
      }
    }
    expect(sawLeap).toBe(true);
    expect(gap.hero.z).toBeGreaterThan(13);
  });
  test("shootdodge dives forward on neutral Space, allows mid-air shooting with bullet-time, and launches off open edges", () => {
    const w = createWorld(plain());
    advance(w, press({ dodge: true }));
    expect(w.hero.diving?.step).toBe("forward");
    expect(w.events.some(({ kind }) => kind === "dive")).toBe(true);
    run(w, { aim: true }, 0.2);
    expect(paceOf(w)).toBeCloseTo(DIVE.pace, 2);
    expect(w.hero.aiming).toBe(true);
    advance(w, press({ fire: true }));
    expect(w.fired).toBe(1);
    run(w, {}, DIVE.total);
    expect(w.hero.diving).toBeNull();
    expect(w.hero.z).toBeGreaterThan(3.5);
    expect(w.events.some(({ kind }) => kind === "diveLand")).toBe(true);
    expect(paceOf(w)).toBe(1);

    // Diving off an open edge launches into a gravity fall; a kept edge holds him.
    const openLevel = plain({ floors: [{ shape: "box", x: 0, z: 1, hw: 2, hd: 2, y: 0, open: true }] });
    const offEdge = createWorld(openLevel);
    advance(offEdge, press({ ahead: 1, dodge: true }));
    run(offEdge, {}, 0.8);
    expect(offEdge.hero.on).toBeNull();
    expect(offEdge.hero.y).toBeLessThan(-1);

    const keptLevel = plain({ floors: [{ shape: "box", x: 0, z: 1, hw: 2, hd: 2, y: 0, open: false }] });
    const onKept = createWorld(keptLevel);
    advance(onKept, press({ ahead: 1, dodge: true }));
    run(onKept, {}, 0.6);
    expect(onKept.hero.on).not.toBeNull();
    expect(onKept.hero.y).toBe(0);
  });

  test("dive slow-mo bar empties after 2 consecutive dives, 3rd dive shoots without slow-mo, and refills by time & kills", () => {
    const w = createWorld(plain(), { skipUpgradeOffer: true });
    const diving = (): DiveState | null => w.hero.diving;
    expect(w.hero.diveBar).toBe(DIVE_BAR.max);

    // Dive #1: 1.0 -> 0.5 with slow-mo.
    advance(w, press({ ahead: 1, dodge: true }));
    expect(diving()?.slowMo).toBe(true);
    while (diving() !== null) advance(w, press({}));
    expect(w.hero.diveBar).toBe(0.5);

    // Wait out dodgeWait while holding dodge -> Dive #2 starts at 0.5 with slow-mo and empties to 0.
    while (w.hero.dodgeWait > 0) {
      expect(w.hero.diveBar).toBe(0.5);
      advance(w, press({ ahead: 1, dodge: true }));
    }
    expect(diving()?.slowMo).toBe(true);
    while (diving() !== null) advance(w, press({}));
    expect(w.hero.diveBar).toBe(0);

    // Dive #3 with empty bar: still dives and fires, but slowMo is false and paceOf stays 1.
    while (w.hero.dodgeWait > 0) advance(w, press({ ahead: 1, dodge: true }));
    expect(diving()?.slowMo).toBe(false);
    expect(divePaceOf(diving())).toBe(1);
    expect(paceOf(w)).toBe(1);
    run(w, { aim: true }, 0.2);
    expect(w.hero.aiming).toBe(true);
    expect(paceOf(w)).toBe(1);
    advance(w, press({ fire: true }));
    expect(w.fired).toBe(1);
    while (diving() !== null) advance(w, press({}));
    expect(w.hero.diveBar).toBe(0);

    // Passive refill restores bar after cooldown and re-enables slow-mo once >= 0.5.
    run(w, {}, DIVE.wait + 12);
    expect(w.hero.diveBar).toBeGreaterThanOrEqual(DIVE_BAR.cost);
    advance(w, press({ ahead: 1, dodge: true }));
    expect(diving()?.slowMo).toBe(true);
    while (diving() !== null) advance(w, press({}));

    // Killing standard and heavy enemies adds diveBar charge (capped at 1.0).
    const k = createWorld(plain(), { skipUpgradeOffer: true });
    k.hero.diveBar = 0;
    const std = bring(k, { who: "intruder", x: 0, z: 4, heading: Math.PI }, "end");
    std.mood = "rest";
    std.health = 5;
    advance(k, press({ yaw: 0, pitch: 0.08, fire: true }));
    expect(k.foes).toHaveLength(0);
    expect(k.hero.diveBar).toBeCloseTo(DIVE_BAR.killGain + DIVE_BAR.refillPerSec * STEP, 5);

    k.hero.diveBar = 0.2;
    k.hero.cool = 0;
    const hvy = bring(k, { who: "pursuer", x: 0, z: 4, heading: 0 }, "end");
    hvy.mood = "rest";
    hvy.health = 5;
    advance(k, press({ yaw: 0, pitch: 0.08, fire: true }));
    expect(k.foes).toHaveLength(0);
    expect(k.hero.diveBar).toBeCloseTo(0.2 + DIVE_BAR.heavyKillGain + DIVE_BAR.refillPerSec * STEP, 5);

    // Caps at 1.0.
    k.hero.diveBar = 0.9;
    k.hero.cool = 0;
    const extra = bring(k, { who: "intruder", x: 0, z: 4, heading: Math.PI }, "end");
    extra.mood = "rest";
    extra.health = 5;
    advance(k, press({ yaw: 0, pitch: 0.08, fire: true }));
    expect(k.hero.diveBar).toBe(DIVE_BAR.max);
  });
});

describe("new arena weapons and cards in levels", () => {
  test("all 6 weapons initialize rounds and Toy splash + Mirror bounce work on level foes", () => {
    const w = createWorld(plain());
    for (const name of WEAPON_NAMES) expect(w.hero.rounds[name]).toBe(WEAPONS[name].shots);

    // Toy splash hits nearby foe and emits splash event.
    advance(w, press({ weapon: "toy" }));
    run(w, {}, SWITCH + 0.05);
    const a = bring(w, { who: "intruder", x: 0, z: 5, heading: Math.PI }, "end");
    const b = bring(w, { who: "intruder", x: 1.1, z: 5, heading: Math.PI }, "end");
    a.mood = "rest";
    b.mood = "rest";
    w.events.length = 0;
    advance(w, press({ yaw: 0, pitch: 0.08, fire: true }));
    expect(w.events.some((e) => e.kind === "splash")).toBe(true);
    expect(a.health).toBeLessThan(40);
    expect(b.health).toBeLessThan(40);
    expect(b.mood).toBe("stagger");

    // Mirror bounces to nearby foes in sight.
    const m = createWorld(plain());
    advance(m, press({ weapon: "mirror" }));
    run(m, {}, SWITCH + 0.05);
    const f1 = bring(m, { who: "intruder", x: 0, z: 5, heading: Math.PI }, "end");
    const f2 = bring(m, { who: "pursuer", x: 2.0, z: 5, heading: Math.PI }, "end");
    f1.mood = "rest";
    f2.mood = "rest";
    const hp2 = f2.health;
    m.events.length = 0;
    advance(m, press({ yaw: 0, pitch: 0.08, fire: true }));
    const shot = m.events.find((e) => e.kind === "shot");
    expect(shot && shot.kind === "shot" && shot.bounces?.length).toBe(1);
    expect(hp2 - f2.health).toBeCloseTo((40 - f1.health) * 0.7, 4);
  });

  test("the Toy's splash stops at a wall, and does not stagger what is heavy", () => {
    const splashed = (who: "intruder" | "pursuer", walls: Level["walls"]) => {
      const w = createWorld(plain({ walls }));
      advance(w, press({ weapon: "toy" }));
      run(w, {}, SWITCH + 0.05);
      const foe = bring(w, { who, x: 1.2, z: 3.4, heading: Math.PI }, "end");
      foe.mood = "windup";
      const { health } = foe;
      w.events.length = 0;
      // At the floor in front of it.
      advance(w, press({ yaw: 0, pitch: 0.28, fire: true }));
      expect(w.events.some(({ kind }) => kind === "splash")).toBe(true);
      return { lost: health - foe.health, mood: foe.mood };
    };
    const wall = { shape: "box", x: 0.5, z: 3, hw: 0.1, hd: 3, low: 0, high: 5 } as const;
    expect(splashed("intruder", [])).toMatchObject({ mood: "stagger" });
    expect(splashed("intruder", [wall])).toEqual({ lost: 0, mood: "windup" });
    const heavy = splashed("pursuer", []);
    expect(heavy.lost).toBeGreaterThan(0);
    expect(heavy.mood).toBe("windup");
  });

  test("a fall after the night is won costs nothing", () => {
    const w = createWorld(plain({ floors: [{ shape: "box", x: 0, z: 0, hw: 3, hd: 3, y: 0, open: true }], abyss: 3 }));
    w.won = 0.1;
    w.hero.health = 5;
    let fell = false;
    for (let i = 0; i < 60 * 10 && !w.over; i++) {
      advance(w, press({ ahead: 1 }));
      fell ||= w.events.some(({ kind }) => kind === "fell");
      expect(w.events.some(({ kind }) => kind === "over")).toBe(false);
    }
    expect(fell).toBe(true);
    expect(w.hero.health).toBe(5);
    expect(w.over).toBe(true);
  });

  test("Stand Tall, Weighted Blanket, and Collapse work in levels", () => {
    // Stand Tall hurts, staggers, and pushes nearby foes.
    const s = createWorld(plain());
    s.hero.lucidity = 3;
    const foe = bring(s, { who: "intruder", x: 0, z: 3, heading: Math.PI }, "end");
    foe.mood = "windup";
    advance(s, press({ cast: "stand" }));
    expect(s.stand).not.toBeNull();
    expect(foe.health).toBe(40 - SPELLS.stand.damage);
    expect(foe.mood).toBe("stagger");
    expect(foe.kz).toBeGreaterThan(0);

    // Weighted Blanket can be cast while bound, clears bound/snared, heals, halves damage, and emits blanket-ends.
    const b = createWorld(plain());
    b.hero.lucidity = 3;
    b.hero.health = 60;
    b.hero.bound = 3;
    b.hero.snared = 1;
    advance(b, press({ cast: "blanket" }));
    expect(b.blanket).not.toBeNull();
    expect(b.hero.bound).toBe(0);
    expect(b.hero.snared).toBe(0);
    expect(b.hero.health).toBe(60 + SPELLS.blanket.heals);
    run(b, {}, SPELLS.blanket.lasts + 0.05);
    expect(b.events.some((e) => e.kind === "blanket-ends")).toBe(true);
    expect(b.blanket).toBeNull();

    // Collapse pulls foes inward, bursts at 2.2 s, and refunds 0.5 Lucidity on 2+ kills.
    const c = createWorld(plain());
    c.hero.lucidity = 3;
    const f1 = bring(c, { who: "intruder", x: 0, z: 7, heading: Math.PI }, "end");
    const f2 = bring(c, { who: "intruder", x: 1.4, z: 7, heading: Math.PI }, "end");
    f1.mood = "rest";
    f2.mood = "rest";
    advance(c, press({ yaw: 0, pitch: 0.25, cast: "collapse" }));
    expect(c.collapse).not.toBeNull();
    expect(c.hero.lucidity).toBe(0);
    run(c, {}, SPELLS.collapse.pulls + 0.1);
    expect(c.events.some((e) => e.kind === "collapse-burst")).toBe(true);
    expect(c.foes).toHaveLength(0);
    expect(c.hero.lucidity).toBeCloseTo(SPELLS.collapse.refundOnMultiKill, 4);
  });
});

describe("a mark that a level has hung up", () => {
  const mark = (x: number, y: number, z: number): Bolt => ({ id: 900, kind: "bell", by: -1, x, y, z, was: { x, y, z }, vx: 0, vy: 0, vz: 0, r: 0.3, damage: 0, t: 0, lasts: Infinity, weight: 0, homes: 0, health: 5, leaves: null, ghost: true, push: 0 });
  test("is not shot by whoever only touches it, and does not hurt him", () => {
    const w = createWorld(plain());
    w.bolts.push(mark(w.hero.x, w.hero.y + 1, w.hero.z));
    run(w, {}, 0.5);
    expect(w.bolts).toHaveLength(1);
    expect(w.events.filter(({ kind }) => kind === "hurt" || kind === "bolt")).toEqual([]);
    expect(w.hero.safe).toBe(0);
  });
  test("is cleared away by no card, while what is thrown at him is", () => {
    const w = createWorld(plain());
    const thrown = { ...mark(1, 1, 3), id: 901, by: 7, damage: 10, health: null };
    w.bolts.push(mark(1, 1, 2), mark(-1, 1, 2), thrown);
    clearBolts(w, w.hero, 9);
    expect(w.bolts.map(({ id }) => id)).toEqual([900, 900]);
    w.bolts.push(thrown);
    clearBolts(w, w.hero, 9, { segment: [[1, 1, 0], [1, 1, 5]] });
    expect(w.bolts.map(({ id }) => id)).toEqual([900, 900]);
  });
});

describe("a whole level", () => {
  test("the machine plays the stand-ins to their end", () => {
    const report = playThrough(LEVELS.train, { skill: SKILLS.good });
    console.info(JSON.stringify(report));
    expect(report.stuck).toBeNull();
    expect(report.won).toBe(true);
  });
});

describe("whoever has lost him", () => {
  test.each([[false, 1], [true, -1]] as const)("comes out before him, and behind him where a gate is shut (%s)", (shut, side) => {
    const w = createWorld(plain({
      path: [{ x: 0, y: 0, z: -40 }, { x: 0, y: 0, z: 40 }], floors: [{ shape: "box", x: 0, z: 0, hw: 3, hd: 60, y: 0 }],
      // Behind the first wall it cannot see him; the second is the gate before him.
      walls: [-30, ...(shut ? [2] : [])].map((z) => ({ shape: "box", x: 0, z, hw: 3, hd: 0.1, low: 0, high: 3 })), beats: [{ id: "end", part: 1, at: 79, idea: "", until: "now" }],
    }), { seed: 1 });
    Object.assign(w.hero, { x: 0, y: 0, z: 0 });
    w.s = 40;
    run(w, {}, 0.1);
    // The gift of the new part would hold the world.
    w.pendingChoices = null;
    const foe = bring(w, { who: "intruder", x: 0, y: 0, z: -35 }, "end");
    Object.assign(foe, { mood: "chase", lost: 1e3 });
    run(w, {}, STEP * 2);
    expect(Math.sign(foe.z - w.hero.z)).toBe(side);
    expect(Math.abs(foe.z - w.hero.z)).toBeLessThan(6);
  });
});

describe("AI, navigation, and director integration", () => {
  test("routes around 0.8 m low cover without triggering the 9s lost teleport", () => {
    const level = plain({
      parts: [{ name: "a", at: 0, line: "" }],
      path: [{ x: 0, y: 0, z: -8 }, { x: 0, y: 0, z: 8 }],
      floors: [{ shape: "box", x: 0, z: 0, hw: 8, hd: 10, y: 0 }],
      walls: [
        { shape: "box", x: 0, z: 0, hw: 3, hd: 0.4, low: 0, high: 0.8 },
      ],
      beats: [{ id: "end", part: 0, at: 99, idea: "", until: { reach: 999 } }],
    });
    const w = createWorld(level, { seed: 3, skipUpgradeOffer: true });
    Object.assign(w.hero, { x: 0, y: 0, z: 5 });
    const foe = bring(w, { who: "intruder", x: 0, z: -2.5, heading: 0 }, "end");
    moodOf(foe, "chase");

    for (let i = 0; i < 8 / STEP; i++) {
      advance(w, press({ yaw: Math.PI }));
    }

    expect(w.ai?.teleports).toBe(0);
    expect(foe.z).toBeGreaterThan(2);
  });

  test("steers around active hazard zones during chase", () => {
    const level = plain({
      path: [{ x: 0, y: 0, z: -12 }, { x: 0, y: 0, z: 12 }],
      floors: [{ shape: "box", x: 0, z: 0, hw: 12, hd: 14, y: 0 }],
      beats: [{ id: "end", part: 0, at: 99, idea: "", until: { reach: 999 } }],
    });
    const w = createWorld(level, { seed: 5, skipUpgradeOffer: true });
    Object.assign(w.hero, { x: 0, y: 0, z: 8 });
    const foe = bring(w, { who: "intruder", x: 0, z: -4, heading: 0 }, "end");
    moodOf(foe, "chase");
    const zone = {
      id: 999,
      kind: "fire",
      by: -1,
      x: 0.5,
      y: 0,
      z: 0,
      r: 1.8,
      warn: 0,
      lasts: 15,
      damage: 15,
      every: 0.5,
      t: 0.5,
      hit: null,
    };
    w.zones.push(zone);

    let enteredZone = false;
    for (let i = 0; i < 5 / STEP; i++) {
      advance(w, press({ yaw: Math.PI }));
      if (inZone(zone, foe, 0)) enteredZone = true;
    }

    expect(enteredZone).toBe(false);
    expect(foe.z).toBeGreaterThan(2);
  });

  test("caps concurrent near/far attackers and enforces attack cadence buffer", () => {
    const level = plain({
      parts: [{ name: "a", at: 0, line: "" }],
      path: [{ x: 0, y: 0, z: -20 }, { x: 0, y: 0, z: 20 }],
      floors: [{ shape: "box", x: 0, z: 0, hw: 20, hd: 22, y: 0 }],
      beats: [{ id: "end", part: 0, at: 99, idea: "", until: { reach: 999 } }],
    });
    const w = createWorld(level, { seed: 2, skipUpgradeOffer: true });
    Object.assign(w.hero, { x: 0, y: 0, z: 0, yaw: 0 });

    const melees = [
      bring(w, { who: "intruder", x: -0.8, z: 1.8, heading: Math.PI }, "end"),
      bring(w, { who: "intruder", x: 0.8, z: 1.8, heading: Math.PI }, "end"),
      bring(w, { who: "intruder", x: 0, z: 2.0, heading: Math.PI }, "end"),
      bring(w, { who: "intruder", x: -1.5, z: 1.6, heading: Math.PI }, "end"),
      bring(w, { who: "intruder", x: 1.5, z: 1.6, heading: Math.PI }, "end"),
    ];
    const rangeds = [
      bring(w, { who: "phone", x: -2, z: 6, heading: Math.PI }, "end"),
      bring(w, { who: "phone", x: 0, z: 6.5, heading: Math.PI }, "end"),
      bring(w, { who: "phone", x: 2, z: 6, heading: Math.PI }, "end"),
    ];
    for (const f of [...melees, ...rangeds]) {
      moodOf(f, "chase");
      f.t = 1.0;
    }

    // On the very first step, cadence buffer ensures at most 1 melee and 1 ranged start windup simultaneously.
    advance(w, press({}));
    const firstStepNearWindup = melees.filter((f) => f.mood === "windup").length;
    const firstStepFarWindup = rangeds.filter((f) => f.mood === "windup").length;
    expect(firstStepNearWindup).toBe(1);
    expect(firstStepFarWindup).toBe(1);

    let maxNear = 0;
    let maxFar = 0;
    for (let i = 0; i < 4 / STEP; i++) {
      advance(w, press({}));
      const nearActive = melees.filter((f) => f.mood === "windup" || f.mood === "lunge").length;
      const farActive = rangeds.filter((f) => f.mood === "windup" || f.mood === "lunge").length;
      maxNear = Math.max(maxNear, nearActive);
      maxFar = Math.max(maxFar, farActive);
      expect(nearActive).toBeLessThanOrEqual(2);
      expect(farActive).toBeLessThanOrEqual(1);
    }
    expect(maxNear).toBeGreaterThanOrEqual(1);
    expect(maxFar).toBe(1);
    expect(Object.keys(w.ai?.attacks ?? {}).length).toBeGreaterThan(0);
    expect(w.ai?.trace.some((e) => e.kind === "reject")).toBe(true);
  });

  test("tracks director pacing, ai telemetry, off-screen phone warning shot, and static director opt-out", () => {
    const level = plain({
      path: [{ x: 0, y: 0, z: -20 }, { x: 0, y: 0, z: 20 }],
      floors: [{ shape: "box", x: 0, z: 0, hw: 20, hd: 22, y: 0 }],
      beats: [{ id: "end", part: 0, at: 99, idea: "", until: { reach: 999 } }],
    });

    const wStatic = createWorld(level, { directorStatic: true, skipUpgradeOffer: true });
    expect(wStatic.director?.static).toBe(true);
    expect(wStatic.ai).toBeDefined();
    wStatic.hero.health = 20;
    run(wStatic, {}, 1);
    expect(wStatic.director?.intensity).toBe(0);
    expect(wStatic.director?.phase).toBe("buildup");

    // Dynamic director progresses phases and off-screen phone first shot misses laterally.
    const w = createWorld(level, { seed: 4, skipUpgradeOffer: true });
    expect(w.director?.static).toBe(false);
    Object.assign(w.hero, { x: 0, y: 0, z: 0, yaw: 0 });
    const phoneFoe = bring(w, { who: "phone", x: 0, z: -8, heading: 0 }, "end");
    moodOf(phoneFoe, "chase");
    phoneFoe.t = 1.0;

    let firstBoltVx: number | null = null;
    for (let i = 0; i < 2 / STEP; i++) {
      advance(w, press({}));
      if (firstBoltVx === null && w.bolts.length > 0) {
        firstBoltVx = w.bolts[0]!.vx;
      }
    }
    expect(firstBoltVx).not.toBeNull();
    expect(Math.abs(firstBoltVx!)).toBeGreaterThan(0.5);

    // Trigger intensity spike to drive director through buildup -> sustain -> fade -> relax.
    w.hero.health = 30;
    run(w, {}, 0.2);
    expect(w.director?.phase).toBe("sustain");
    w.foes.length = 0;
    run(w, {}, 8);
    expect(w.director?.peakCount).toBeGreaterThanOrEqual(1);
    expect(["fade", "relax", "buildup"]).toContain(w.director?.phase);
  });

  test("logs traceTeleport on 9s lost failsafe and trickles beat arrivals without delaying bosses", () => {
    const w = createWorld(plain({
      parts: [{ name: "a", at: 0, line: "" }],
      path: [{ x: 0, y: 0, z: -40 }, { x: 0, y: 0, z: 40 }],
      floors: [{ shape: "box", x: 0, z: 0, hw: 3, hd: 60, y: 0 }],
      walls: [{ shape: "box", x: 0, z: -20, hw: 3, hd: 0.2, low: 0, high: 3 }],
      beats: [{
        id: "b1",
        part: 0,
        at: 0,
        idea: "trickle",
        most: 5,
        until: { reach: 999 },
        comes: [
          { who: "intruder", x: 0, z: -34 },
          { who: "intruder", x: 1, z: -34 },
          { who: "intruder", x: -1, z: -34 },
          { who: "intruder", x: 0, z: -32 },
        ],
      }],
    }), { seed: 1, skipUpgradeOffer: true });

    // During fade phase, moveBeats spawns the first arrival and caps trickle arrivals at max(3, ceil(most * 0.6)).
    w.director!.phase = "fade";
    w.director!.intensity = 0.5;
    advance(w, press({}));
    expect(w.foes.length).toBeLessThanOrEqual(3);
    expect(w.beats.b1!.queue.length).toBe(1);

    // Genuine 9s lost failsafe behind a tall wall logs traceTeleport in w.ai.
    w.foes.length = 0;
    const stuckFoe = bring(w, { who: "intruder", x: 0, z: 10 }, "b1");
    Object.assign(stuckFoe, { mood: "chase", lost: 9.1 });
    advance(w, press({}));
    expect(w.ai?.teleports).toBe(1);
    expect(w.ai?.trace.some((e) => e.kind === "teleport" && e.id === stuckFoe.id && e.reason === "lost-failsafe")).toBe(true);
  });
});
