import { describe, expect, it } from "vitest";
import { STEP } from "../arena/banisher";
import { createPilot, playThrough, SKILLS, steer } from "./pilot";
import { advance, bring, createWorld } from "./play";
import { ensureAi } from "./ai";
import { ensureDirector } from "./director";
import { type Foe, type Level, moodOf, type Wall, type World } from "./world";

function makeTestLevel(walls: Wall[] = [], foeArrival = true): Level {
  return {
    name: "train",
    title: "Pilot Test Arena",
    about: "",
    parts: [{ name: "Start", at: 0, line: "Start" }],
    path: [
      { x: 0, y: 0, z: -15 },
      { x: 0, y: 0, z: 25 },
    ],
    floors: [{ shape: "box", x: 0, z: 5, hw: 30, hd: 30, y: 0 }],
    walls,
    beats: [
      {
        id: "b1",
        part: 0,
        at: 0,
        idea: "pilot test beat",
        comes: foeArrival ? [{ who: "intruder", x: 0, z: 7, heading: Math.PI }] : [],
        most: 4,
      },
    ],
  };
}

function makeWorld(walls: Wall[] = []): World {
  const w = createWorld(makeTestLevel(walls, false), { seed: 7, skipUpgradeOffer: true });
  w.hero.x = 0;
  w.hero.y = 0;
  w.hero.z = 0;
  w.hero.yaw = 0; // Facing +z
  return w;
}

function spawnFoe(w: World, who: Foe["who"], x: number, z: number, mood: Foe["mood"] = "chase"): Foe {
  const foe = bring(w, { who, x, z, y: 0, heading: Math.atan2(w.hero.x - x, w.hero.z - z) }, "b1");
  moodOf(foe, mood);
  return foe;
}

describe("Pilot fair-view mode", () => {
  it("does not acquire or fire at a foe directly behind the banisher at 10 m, while classic does, and turning yaw acquires it", () => {
    const wClassic = makeWorld();
    spawnFoe(wClassic, "intruder", 0, -10);
    const pClassic = createPilot(wClassic, SKILLS.good, 7, false, "classic");

    let classicTurnedOrFired = false;
    for (let i = 0; i < 40; i++) {
      const orders = steer(wClassic, pClassic);
      if (Math.abs(pClassic.yaw) > 0.5 || orders.fire) classicTurnedOrFired = true;
      advance(wClassic, orders);
    }
    expect(classicTurnedOrFired).toBe(true);

    const wFair = makeWorld();
    spawnFoe(wFair, "intruder", 0, -10);
    const pFair = createPilot(wFair, SKILLS.good, 7, false, "fair-view");
    expect(pFair.mode).toBe("fair-view");

    for (let i = 0; i < 20; i++) {
      const orders = steer(wFair, pFair);
      expect(orders.fire).toBe(false);
      expect(Math.abs(pFair.yaw)).toBeLessThan(0.2);
      advance(wFair, orders);
    }

    // Turning the pilot's view toward the foe (-z, yaw = PI) brings it into the frustum
    pFair.yaw = Math.PI;
    wFair.hero.yaw = Math.PI;
    const turnedOrders = steer(wFair, pFair);
    expect(turnedOrders.fire).toBe(true);
  });

  it("acquires a close foe (< 3.2 m) behind the hero by audible proximity and aims off-axis at body center", () => {
    const w = makeWorld();
    // Foe at (-2.0, 0, -1.5): gap = 2.5 m < 3.2 m, angle = atan2(-2, -1.5) ≈ -2.21 rad (> 0.65 rad off-axis)
    spawnFoe(w, "intruder", -2.0, -1.5);
    const p = createPilot(w, SKILLS.good, 7, false, "fair-view");
    const yawBefore = p.yaw;
    steer(w, p);
    // Pilot turns toward the close audible foe (-x side -> yaw decreases)
    expect(p.yaw).toBeLessThan(yawBefore);
  });

  it("does not auto-dodge an early off-screen windup or bolt that classic dodges, while still dodging threats in view", () => {
    const skill = { ...SKILLS.fair, sure: 1 };

    // Behind-the-back foe with ~0.10 s until hit (windup 0.6 - t 0.50 = 0.10 s; within classic 0.132 s, outside fair-view off-screen 0.052 s)
    const wClassic = makeWorld();
    const foeClassic = spawnFoe(wClassic, "intruder", 0, -1.35, "windup");
    foeClassic.t = 0.5;
    const pClassic = createPilot(wClassic, skill, 7, false, "classic");
    expect(steer(wClassic, pClassic).dodge).toBe(true);

    const wFairOff = makeWorld();
    const foeFairOff = spawnFoe(wFairOff, "intruder", 0, -1.35, "windup");
    foeFairOff.t = 0.5;
    const pFairOff = createPilot(wFairOff, skill, 7, false, "fair-view");
    expect(steer(wFairOff, pFairOff).dodge).toBe(false);

    // Same windup directly in view IS dodged in fair-view
    const wFairIn = makeWorld();
    const foeFairIn = spawnFoe(wFairIn, "intruder", 0, 1.35, "windup");
    foeFairIn.t = 0.5;
    const pFairIn = createPilot(wFairIn, skill, 7, false, "fair-view");
    expect(steer(wFairIn, pFairIn).dodge).toBe(true);

    // Ranged foe (`phone`) windup parity via dangerOf (travel = 0 even at 8 m > reach)
    const wRanged = makeWorld();
    const phone = spawnFoe(wRanged, "phone", 0, 8, "windup");
    phone.t = 0.82; // windup 0.9 - 0.82 = 0.08 s < 0.132 s
    const pRanged = createPilot(wRanged, skill, 7, false, "fair-view");
    expect(steer(wRanged, pRanged).dodge).toBe(true);

    // Off-screen incoming bolt at 0.15 s away: classic dodges (< 0.22 s), fair-view does not (>= 0.052 s)
    const wBoltClassic = makeWorld();
    wBoltClassic.bolts.push({
      id: 99, kind: "ember", by: 1, x: 0, y: 1, z: -1.5, was: { x: 0, y: 1, z: -1.5 },
      vx: 0, vy: 0, vz: 10, r: 0.25, damage: 10, t: 0, lasts: 4, weight: 0, homes: 0,
      health: null, leaves: null, ghost: false, push: 0,
    });
    expect(steer(wBoltClassic, createPilot(wBoltClassic, skill, 7, false, "classic")).dodge).toBe(true);

    const wBoltFair = makeWorld();
    wBoltFair.bolts.push({
      id: 100, kind: "ember", by: 1, x: 0, y: 1, z: -1.5, was: { x: 0, y: 1, z: -1.5 },
      vx: 0, vy: 0, vz: 10, r: 0.25, damage: 10, t: 0, lasts: 4, weight: 0, homes: 0,
      health: null, leaves: null, ghost: false, push: 0,
    });
    expect(steer(wBoltFair, createPilot(wBoltFair, skill, 7, false, "fair-view")).dodge).toBe(false);
  });
});

describe("Pilot cover-camp mode", () => {
  it("steers toward the far side of a nearby 0.8 m low wall away from an approaching foe and cycles campTime", () => {
    const lowWall: Wall = { shape: "box", x: 0, z: 4, hw: 2.5, hd: 0.4, low: 0, high: 0.8 };
    const w = makeWorld([lowWall]);
    // Place hero offset to the side so steering toward the cover spot behind the wall requires moving toward (-x, +z)
    w.hero.x = 3;
    w.hero.z = 2.5;
    spawnFoe(w, "intruder", 0, 10, "chase");

    const p = createPilot(w, SKILLS.fair, 7, false, "cover-camp");
    expect(p.mode).toBe("cover-camp");
    expect(p.campTime).toBe(0);

    const orders = steer(w, p);
    // Movement in world space from (ahead, right) and p.yaw:
    const worldVx = orders.ahead * Math.sin(orders.yaw) - orders.right * Math.cos(orders.yaw);
    const worldVz = orders.ahead * Math.cos(orders.yaw) + orders.right * Math.sin(orders.yaw);
    // Target cover spot is on the far side of z=4 wall from foe at z=10, near x=0, z<3.6 -> worldVx must pull toward x=0 (< 0)
    expect(worldVx).toBeLessThan(-0.3);
    expect(Math.hypot(worldVx, worldVz)).toBeGreaterThan(0.5);
    expect(p.campTime).toBeCloseTo(STEP, 5);

    // Advance campTime past 4.5 s to verify cycle moves into peek phase and wraps after 6.5 s
    p.campTime = 4.5;
    steer(w, p);
    expect(p.campTime).toBeGreaterThan(4.5);

    p.campTime = 6.5 - STEP * 0.5;
    steer(w, p);
    expect(p.campTime).toBeLessThan(0.1);
  });
});

describe("playThrough telemetry and defaults", () => {
  it("preserves classic default behavior and populates Report.ai telemetry", () => {
    const level = makeTestLevel([], true);
    const clean = playThrough(level, { seed: 1, most: 30 });
    expect(clean.won).toBe(true);
    expect(clean.ai).toEqual({ teleports: 0, oscillations: 0, deflections: 0, barks: 0, directorPeaks: 0 });

    let injected = false;
    const withTelemetry = playThrough(level, {
      seed: 1,
      most: 30,
      watch: (w) => {
        if (injected) return;
        injected = true;
        const ai = ensureAi(w);
        ai.teleports = 2;
        ai.oscillations = 3;
        ai.deflections = 4;
        ai.barks = 5;
        ensureDirector(w).peakCount = 6;
      },
    });
    expect(withTelemetry.won).toBe(true);
    expect(withTelemetry.ai).toEqual({ teleports: 2, oscillations: 3, deflections: 4, barks: 5, directorPeaks: 6 });
  });
});
