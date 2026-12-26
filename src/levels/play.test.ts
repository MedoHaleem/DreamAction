import { describe, expect, test } from "vitest";
import { DIVE, DIVE_BAR, divePaceOf, type DiveState, TUNE } from "../arena/fight";
import { paceOf, SPELLS } from "../arena/spells";
import { SWITCH, WEAPON_NAMES, WEAPONS } from "../arena/weapons";
import { footing, type Ground, pushOut, walk, type Walker } from "./ground";
import { LEVELS } from "./index";
import { playThrough, SKILLS } from "./pilot";
import { advance, bring, createWorld } from "./play";
import { type Level, type Orders, STAND, STEP, type World } from "./world";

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
    expect(Math.hypot(sprint.hero.vx, sprint.hero.vz)).toBeCloseTo(TUNE.hero.sprint, 1);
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

describe("a whole level", () => {
  test("the machine plays the stand-ins to their end", () => {
    const report = playThrough(LEVELS.train, { skill: SKILLS.good });
    console.info(JSON.stringify(report));
    expect(report.stuck).toBeNull();
    expect(report.won).toBe(true);
  });
});
