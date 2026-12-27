import { describe, expect, it } from "vitest";
import { SPELLS } from "../arena/cards";
import { LEVELS } from "./index";
import {
  contextSteer,
  getNavGraph,
  hasLowCover,
  lodInterval,
  navWayTo,
  shapeMotion,
} from "./nav";
import { bring, createWorld } from "./play";
import { type Floor, type Level, moodOf, STEP, type Wall, type World } from "./world";

function makeLevel(
  floors: readonly Floor[],
  walls: readonly Wall[] = [],
  extra: Partial<Level> = {},
): Level {
  return {
    name: "train",
    title: "Nav Test",
    about: "",
    parts: [{ name: "Test", at: 0, line: "" }],
    path: [{ x: 0, y: 0, z: -8 }, { x: 0, y: 0, z: 8 }],
    floors,
    walls,
    beats: [{ id: "test", part: 0, at: 0, idea: "test", comes: [] }],
    ...extra,
  };
}

function spawn(w: World, who: Parameters<typeof bring>[1]["who"], x: number, z: number, y = 0) {
  const foe = bring(w, { who, x, z, y, heading: 0 }, "test");
  moodOf(foe, "chase");
  return foe;
}

describe("nav: hasLowCover and navWayTo", () => {
  it("detects 0.8 m low cover and routes around a U-shaped barrier", () => {
    const level = makeLevel(
      [{ shape: "box", x: 0, z: 0, hw: 12, hd: 12, y: 0 }],
      [
        { shape: "box", x: 0, z: 0, hw: 3, hd: 0.4, low: 0, high: 0.8 },
        { shape: "box", x: -3, z: -2, hw: 0.4, hd: 2.2, low: 0, high: 0.8 },
        { shape: "box", x: 3, z: -2, hw: 0.4, hd: 2.2, low: 0, high: 0.8 },
      ],
    );
    const w = createWorld(level);
    w.hero.x = 0;
    w.hero.y = 0;
    w.hero.z = 5;
    const foe = spawn(w, "intruder", 0, -2.5);

    expect(hasLowCover(w, foe, w.hero)).toBe(true);

    const way = navWayTo(w, foe, w.hero);
    expect(way).not.toBeNull();
    // Should route back out of the U-mouth (cos < 0) or sideways, NOT straight into the front wall (cos ~ 1).
    expect(Math.cos(way!)).toBeLessThan(0.5);
  });

  it("returns false for hasLowCover when wall is tall or absent", () => {
    const tallLevel = makeLevel(
      [{ shape: "box", x: 0, z: 0, hw: 10, hd: 10, y: 0 }],
      [{ shape: "box", x: 0, z: 0, hw: 3, hd: 0.4, low: 0, high: 2.2 }],
    );
    const wTall = createWorld(tallLevel);
    wTall.hero.x = 0;
    wTall.hero.z = 4;
    const foeTall = spawn(wTall, "intruder", 0, -4);
    expect(hasLowCover(wTall, foeTall, wTall.hero)).toBe(false);

    const clearLevel = makeLevel([{ shape: "box", x: 0, z: 0, hw: 10, hd: 10, y: 0 }]);
    const wClear = createWorld(clearLevel);
    wClear.hero.x = 0;
    wClear.hero.z = 4;
    const foeClear = spawn(wClear, "intruder", 0, -4);
    expect(hasLowCover(wClear, foeClear, wClear.hero)).toBe(false);
  });

  it("returns null from navWayTo when no path exists or floor is disabled", () => {
    const level = makeLevel(
      [
        { shape: "box", x: 0, z: -5, hw: 4, hd: 4, y: 0 },
        { shape: "box", id: "bridge", x: 0, z: 0, hw: 2, hd: 2, y: 0 },
        { shape: "box", x: 0, z: 5, hw: 4, hd: 4, y: 0 },
      ],
      [],
      { path: [{ x: 0, y: 0, z: -5 }, { x: 0, y: 0, z: -2 }], off: ["bridge"] },
    );
    const w = createWorld(level);
    w.hero.x = 0;
    w.hero.z = 6;
    const foe = spawn(w, "intruder", 0, -5);
    expect(navWayTo(w, foe, w.hero)).toBeNull();

    // Re-enabling the floor unlocks the path.
    w.off.delete("bridge");
    expect(navWayTo(w, foe, w.hero)).not.toBeNull();
  });

  it("skips edges blocked by dynamically activated walls", () => {
    const level = makeLevel(
      [{ shape: "box", x: 0, z: 0, hw: 10, hd: 10, y: 0 }],
      [{ shape: "box", id: "gate", x: 0, z: 0, hw: 10, hd: 0.5, low: 0, high: 2 }],
      { off: ["gate"] },
    );
    const w = createWorld(level);
    w.hero.x = 0;
    w.hero.z = 5;
    const foe = spawn(w, "intruder", 0, -5);
    expect(navWayTo(w, foe, w.hero)).not.toBeNull();

    // Closing the gate blocks every edge across z = 0.
    w.off.delete("gate");
    expect(navWayTo(w, foe, w.hero)).toBeNull();
  });
});

describe("nav: contextSteer", () => {
  it("steers grounded foes away from an open drop-off edge", () => {
    const level = makeLevel([{ shape: "box", x: 0, z: -6, hw: 8, hd: 6, y: 0 }]);
    const w = createWorld(level);
    w.hero.x = 0;
    w.hero.z = 5;
    const foe = spawn(w, "intruder", 0, -0.4);

    // Goal is straight +z (heading 0) over the ledge at z = 0.
    const steered = contextSteer(w, foe, 0);
    expect(Math.cos(steered)).toBeLessThan(0.25);
    expect(foe.steer?.map).toHaveLength(12);
    expect(foe.steer?.heading).toBe(steered);
  });

  it("allows flying foes to head across open drops", () => {
    const level = makeLevel([{ shape: "box", x: 0, z: -6, hw: 8, hd: 6, y: 0 }]);
    const w = createWorld(level);
    w.hero.x = 0;
    w.hero.z = 5;
    const flyer = spawn(w, "cuckoo", 0, -0.4, 1.5);

    const steered = contextSteer(w, flyer, 0);
    expect(Math.cos(steered)).toBeGreaterThan(0.9);
  });

  it("steers foes around lethal w.zones and active w.collapse zones", () => {
    const level = makeLevel([{ shape: "box", x: 0, z: 0, hw: 12, hd: 12, y: 0 }]);

    // Test w.zones avoidance
    const wZone = createWorld(level);
    const foe1 = spawn(wZone, "intruder", 0, -2.5);
    wZone.zones.push({
      id: 99,
      kind: "fire",
      by: -1,
      x: 0,
      y: 0,
      z: -0.5,
      r: 1.5,
      warn: 0,
      lasts: 5,
      damage: 15,
      every: 0.5,
      t: 0.5,
      hit: null,
    });
    const steeredZone = contextSteer(wZone, foe1, 0);
    expect(Math.abs(Math.sin(steeredZone))).toBeGreaterThan(0.35);

    // Opt-out via avoidZones: false ignores zones
    const foeOptOut = spawn(wZone, "intruder", 0, -2.5);
    const steeredNoAvoid = contextSteer(wZone, foeOptOut, 0, { avoidZones: false });
    expect(Math.cos(steeredNoAvoid)).toBeGreaterThan(0.9);

    // Test active w.collapse pull zone avoidance
    const wCol = createWorld(level);
    const foe2 = spawn(wCol, "intruder", 0, -8.5);
    wCol.collapse = {
      t: 0.5,
      x: 0,
      y: 0,
      z: -2,
      heading: 0,
      kills: 0,
    };
    const steeredCol = contextSteer(wCol, foe2, 0);
    expect(Math.abs(Math.sin(steeredCol))).toBeGreaterThan(0.35);
    expect(SPELLS.collapse.radius).toBeGreaterThan(0);

    // Test active w.angel strike zone avoidance
    const wAngel = createWorld(level);
    const foe3 = spawn(wAngel, "intruder", 0, -8);
    wAngel.angel = {
      t: 0.3,
      x: 0,
      y: 0,
      z: -2,
      heading: 0,
    };
    const steeredAngel = contextSteer(wAngel, foe3, 0);
    expect(Math.abs(Math.sin(steeredAngel))).toBeGreaterThan(0.35);
  });

  it("sidesteps laterally when ranged and a pursuer blocks line of fire", () => {
    const level = makeLevel([{ shape: "box", x: 0, z: 0, hw: 12, hd: 12, y: 0 }]);
    const w = createWorld(level);
    w.hero.x = 0;
    w.hero.z = 8;

    spawn(w, "pursuer", 0, 2);
    const ranged = spawn(w, "phone", 0, -2);

    const steered = contextSteer(w, ranged, 0, { ranged: true });
    expect(Math.abs(Math.sin(steered))).toBeGreaterThan(0.5);
  });

  it("lets a narrow short nestdoll (0.55 m wide) pass straight under a 0.95 m lintel and 0.7 m doorway", () => {
    const level = makeLevel(
      [{ shape: "box", x: 0, z: 0, hw: 10, hd: 10, y: 0 }],
      [
        // 0.95 m high lintel spanning the doorway
        { shape: "box", x: 0, z: 0, hw: 2, hd: 0.25, low: 0.95, high: 2.5 },
        // Left & right jambs leaving a 0.7 m clear opening (x in [-0.35, 0.35])
        { shape: "box", x: -1.35, z: 0, hw: 1.0, hd: 0.25, low: 0, high: 2.5 },
        { shape: "box", x: 1.35, z: 0, hw: 1.0, hd: 0.25, low: 0, high: 2.5 },
      ],
    );
    const w = createWorld(level);
    w.hero.x = 0;
    w.hero.z = 4;
    const doll = spawn(w, "nestdoll", 0, -0.7);

    // Clear straight through the 0.7 m wide x 0.95 m high doorway (heading ~ 0)
    const steered = contextSteer(w, doll, 0);
    expect(Math.cos(steered)).toBeGreaterThan(0.95);
  });
});

describe("nav: shapeMotion and lodInterval", () => {
  it("slows sharp-turn chase velocity without dampening lunge, retreat, or flying speed", () => {
    const level = makeLevel([{ shape: "box", x: 0, z: 0, hw: 12, hd: 12, y: 0 }]);
    const w = createWorld(level);
    const foe = spawn(w, "intruder", 0, 0);
    foe.heading = 0;
    foe.vx = 3.1;
    foe.vz = 0;

    shapeMotion(foe, STEP);
    expect(Math.hypot(foe.vx, foe.vz)).toBeLessThan(2.0);

    // Intentional backward retreat (angleOff ~ PI) must NOT be slowed
    const back = spawn(w, "intruder", 0, 0);
    back.heading = 0;
    back.vx = 0;
    back.vz = -3.1;
    shapeMotion(back, STEP);
    expect(back.vz).toBeCloseTo(-3.1, 5);

    // Flying foes must NOT be dampened
    const flyer = spawn(w, "cuckoo", 0, 0, 1.5);
    flyer.heading = 0;
    flyer.vx = 5;
    flyer.vz = 0;
    shapeMotion(flyer, STEP);
    expect(flyer.vx).toBe(5);

    // Lunge speed must remain untouched
    moodOf(foe, "lunge");
    foe.vx = 9.5;
    foe.vz = 0;
    shapeMotion(foe, STEP);
    expect(foe.vx).toBe(9.5);
    expect(foe.vz).toBe(0);
  });

  it("brakes cleanly to zero past the 95% threshold when desired speed drops", () => {
    const level = makeLevel([{ shape: "box", x: 0, z: 0, hw: 12, hd: 12, y: 0 }]);
    const w = createWorld(level);
    const heavy = spawn(w, "pursuer", 0, 0);
    heavy.heading = 0;
    heavy.vx = 0;
    heavy.vz = 2.2;
    shapeMotion(heavy, STEP);

    for (let i = 0; i < 40; i++) {
      heavy.vx = 0;
      heavy.vz = 0;
      shapeMotion(heavy, STEP);
    }
    expect(heavy.vx).toBe(0);
    expect(heavy.vz).toBe(0);
  });

  it("computes lodInterval from distance, view cone, mood, and boss status", () => {
    const level = makeLevel([{ shape: "box", x: 0, z: 0, hw: 50, hd: 50, y: 0 }]);
    const w = createWorld(level);
    w.hero.x = 0;
    w.hero.z = 0;
    w.hero.yaw = 0; // looking toward +z

    const closeBehind = spawn(w, "intruder", 0, -10);
    expect(lodInterval(w, closeBehind)).toBe(1);

    const midBehind = spawn(w, "intruder", 0, -20);
    expect(lodInterval(w, midBehind)).toBe(3);

    const farBehind = spawn(w, "intruder", 0, -30);
    expect(lodInterval(w, farBehind)).toBe(5);

    const farInFront = spawn(w, "intruder", 0, 30);
    expect(lodInterval(w, farInFront)).toBe(1);

    moodOf(farBehind, "windup");
    expect(lodInterval(w, farBehind)).toBe(1);

    const boss = spawn(w, "stoker", 0, -30);
    expect(lodInterval(w, boss)).toBe(1);
  });
});

describe("nav: getNavGraph caching and node budget on real levels", () => {
  it("caches per Level reference and caps nodes <= 320 on train and shuttered", () => {
    const gTrain1 = getNavGraph(LEVELS.train);
    const gTrain2 = getNavGraph(LEVELS.train);
    expect(gTrain1).toBe(gTrain2);
    expect(gTrain1.nodes.length).toBeGreaterThan(10);
    expect(gTrain1.nodes.length).toBeLessThanOrEqual(320);

    const gShuttered = getNavGraph(LEVELS.shuttered);
    expect(getNavGraph(LEVELS.shuttered)).toBe(gShuttered);
    expect(gShuttered.nodes.length).toBeGreaterThan(10);
    expect(gShuttered.nodes.length).toBeLessThanOrEqual(320);
  });
});
