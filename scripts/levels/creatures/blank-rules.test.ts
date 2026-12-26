import "../../../src/levels/foes";
import { describe, expect, it } from "vitest";
import { BLANK, type Blank } from "../../../src/levels/foes/blank";
import { strike } from "../../../src/levels/hits";
import { createPilot, SKILLS, steer } from "../../../src/levels/pilot";
import { advance, createWorld } from "../../../src/levels/play";
import { trialOf } from "../../../src/levels/trial";
import { type Foe, inZone, type Orders, STAND, type World } from "../../../src/levels/world";

/** What the Blank does in a fight, by its rules alone. */

function play(seconds: number, orders: (w: World) => Partial<Orders>, { seed = 1, count = 1 } = {}): World {
  const w = createWorld(trialOf({ who: "blank", count }), { seed });
  while (w.time < seconds && !w.over && w.won === null) {
    w.hero.health = 100;
    advance(w, { ...STAND, ...orders(w) });
  }
  return w;
}
const itself = (w: World): Foe<Blank> => w.foes[0]!;

describe("the Blank's rules", () => {
  it("strokes whoever is near, flicks at whoever is not, and leaves white behind", () => {
    const [seen, zones] = [new Set<string>(), new Set<string>()];
    const w = play(24, (world) => {
      for (const foe of world.foes) seen.add(`${foe.mood} ${(foe.own as Blank).does}`);
      for (const zone of world.zones) zones.add(zone.r === undefined ? "stroke" : "splash");
      const run = world.time % 6 < 2.5 ? 1 : 0;
      // Back and forth, so that he does not end at a wall.
      return { ahead: world.time % 12 < 6 ? -run : run };
    });
    expect([...seen]).toEqual(expect.arrayContaining(["windup stroke", "lunge stroke", "windup flick"]));
    expect([...zones].sort()).toEqual(["splash", "stroke"]);
    expect(w.lostHealth).toBeGreaterThan(20);
  });

  it("halves his speed in its white", () => {
    // He stands until a stroke has painted the floor under him, and then runs along it for a moment.
    const runs = (white: boolean): number => {
      const w = createWorld(trialOf({ who: "blank" }), { seed: 1 });
      while (w.time < 40 && !w.zones.some((zone) => zone.kind === "blank-patch" && zone.r === undefined && inZone(zone, w.hero, -0.1))) {
        w.hero.health = 100;
        advance(w, STAND);
      }
      const zone = w.zones.find(({ kind, r }) => kind === "blank-patch" && r === undefined)!;
      expect(zone).toBeDefined();
      // Without the last nightmare the trial would be won, and its floor clean.
      Object.assign(itself(w), { mood: "held", x: w.hero.x + 6 });
      if (!white) w.zones.length = 0;
      Object.assign(w.hero, { x: zone.x, z: zone.z, vx: 0, vz: 0, kx: 0, kz: 0 });
      for (let i = 0; i < 14; i++) advance(w, { ...STAND, yaw: zone.turn! + Math.PI / 2, ahead: 1 });
      return Math.hypot(w.hero.x - zone.x, w.hero.z - zone.z);
    };
    const [white, bare] = [runs(true), runs(false)];
    console.info(`in the same time he comes ${bare.toFixed(2)} m, and ${white.toFixed(2)} m in white`);
    expect(white / bare).toBeGreaterThan(0.42);
    expect(white / bare).toBeLessThan(0.58);
  });

  it("fills itself up in its own white, three times and no more", () => {
    let [fills, best] = [0, 0];
    let was = "";
    play(60, (w) => {
      const foe = itself(w);
      if (!foe) return {};
      const now = `${foe.mood} ${foe.own.does}`;
      if (now === "rest fill" && was !== now) fills++;
      if (now === "rest fill") best = Math.max(best, foe.own.got);
      if (now !== "rest fill") foe.health = 60;
      was = now;
      return {};
    });
    expect(fills).toBe(BLANK.fill.times);
    expect(best).toBeGreaterThan(8);
    expect(best).toBeLessThanOrEqual(BLANK.fill.most + 1e-6);
  });

  it("goes to the great white of a level when it is hurt, and stops there", () => {
    const w = createWorld(trialOf({ who: "blank" }), { seed: 2 });
    let deep = Infinity;
    while (w.time < 14) {
      w.hero.health = 100;
      advance(w, STAND);
      const foe = itself(w);
      if (!foe) continue;
      foe.own.fresh = false; // as if it had its first stroke behind it
      foe.own.clear = (_, at) => 8 - at.z;
      if (foe.mood === "chase" && foe.own.waits === 0) foe.own.waits = 9; // no paint of its own
      foe.health = 30;
      deep = Math.min(deep, 8 - foe.z);
    }
    expect(deep).toBeLessThan(-0.4);
    expect(deep).toBeGreaterThan(-1.5);
  });

  it("can be walked away from, sideways or back, and hits whoever stands", () => {
    const costs = (["stands", "left", "back"] as const).map((how) => {
      let hits = 0;
      for (const seed of [1, 2, 3]) {
        const w = play(20, (world) => {
          const foe = itself(world);
          const warned = foe && foe.own.does === "stroke" && ((foe.mood === "windup" && foe.t > 0.45) || (foe.mood === "lunge" && foe.t < 0.12));
          const yaw = foe ? Math.atan2(foe.x - world.hero.x, foe.z - world.hero.z) : 0;
          // He gets his room back after every stroke, for whoever stands with his back to a wall is hit.
          if (foe?.mood === "rest" && how !== "stands") Object.assign(world.hero, { x: 0, z: -7 }), Object.assign(foe, { x: 0, z: -3 });
          for (const event of world.events.splice(0)) if (event.kind === "hurt" && event.damage === BLANK.stroke.damage) hits++;
          return how === "stands" || !warned ? { yaw } : how === "left" ? { yaw, right: -1, dodge: foe!.t > 0.6 } : { yaw, ahead: -1, dodge: foe!.t > 0.6 };
        }, { seed });
        void w;
      }
      return hits;
    });
    console.info("strokes that hit whoever stands, dodges aside, dodges back:", costs.join(" "));
    expect(costs[0]).toBeGreaterThan(8);
    expect(costs[1]! + costs[2]!).toBeLessThan(costs[0]! / 4);
  });

  it("lays its paint where its mark was drawn, and on whoever stands there, from any distance", () => {
    for (const gap of [0.8, 1, 1.2, 1.6, 2, 2.7, 2.85, 3.4, 4, 4.28]) {
      const w = createWorld(trialOf({ who: "blank" }), { seed: 1 });
      while (itself(w)?.mood !== "chase") advance(w, STAND);
      const foe = itself(w);
      Object.assign(foe, { x: 0, z: 0, heading: Math.PI, was: { x: 0, y: 0, z: 0 } });
      Object.assign(w.hero, { x: 0, z: -gap, vx: 0, vz: 0, kx: 0, kz: 0, health: 100 });
      while (foe.mood !== "lunge") advance(w, STAND);
      // What the ember outline is drawn from.
      const mark = { ...foe.own.mark! };
      while (foe.mood === "lunge" && !w.zones.some(({ kind }) => kind === "blank-patch")) advance(w, STAND);
      const patch = w.zones.find(({ kind }) => kind === "blank-patch")!;
      expect(Math.hypot(patch.x - mark.x, patch.z - mark.z), `mark and paint from ${gap} m`).toBeLessThan(0.05);
      expect(Math.hypot(patch.x - foe.x, patch.z - foe.z), `its brush and the paint from ${gap} m`).toBeCloseTo(BLANK.stroke.out, 1);
      expect(w.hero.health, `he stood ${gap} m away`).toBe(100 - BLANK.stroke.damage);
      // He stands inside of what was drawn, and in the middle of it unless he is at the far end of its reach.
      expect(Math.abs(Math.hypot(patch.x, patch.z) - gap), `the middle from ${gap} m`).toBeLessThan(gap < 3.8 ? 0.05 : BLANK.stroke.deep);
    }
  });

  it("gives the machine a fight", () => {
    const report = [1, 2, 3, 4, 5, 6].map((seed) => {
      const w = createWorld(trialOf({ who: "blank", count: 2 }), { seed });
      const pilot = createPilot(w, SKILLS.fair, seed);
      const did = new Map<string, number>();
      const was = new Map<number, string>();
      while (!w.over && w.won === null && w.time < 120) {
        advance(w, steer(w, pilot));
        for (const foe of w.foes) {
          const now = `${foe.mood} ${(foe.own as Blank).does}`;
          if (was.get(foe.id) !== now && /windup|rest fill/.test(now)) did.set(now, (did.get(now) ?? 0) + 1);
          was.set(foe.id, now);
        }
      }
      expect(w.won).not.toBeNull();
      expect(did.get("windup stroke") ?? 0).toBeGreaterThan(0);
      return `${w.time.toFixed(0)} s, cost ${w.lostHealth}, ${[...did].map((one) => one.join(" ")).join(", ")}`;
    });
    console.info(report.join("\n"));
  });
});

describe("a hit on the heart", () => {
  it("breaks an attack, but not the very first, nor the one after it", () => {
    const w = createWorld(trialOf({ who: "blank" }), { seed: 3 });
    const ends: string[] = [];
    let was = "";
    while (ends.length < 4 && w.time < 60) {
      w.hero.health = 100;
      const foe = itself(w);
      if (foe?.mood === "windup" && foe.own.does === "stroke" && foe.t > 0.3 && foe.t < 0.3 + 1.5 / 60) strike(w, foe, { points: 5, weak: true, by: "shot" }, [0, 0, 1]);
      if (foe) foe.own.waits = 9;
      advance(w, STAND);
      const now = itself(w)?.mood ?? "";
      if (was === "windup" && now !== was) ends.push(now);
      was = now;
    }
    expect(ends).toEqual(["lunge", "stagger", "lunge", "stagger"]);
  });

  it("does not let a stroke hurt twice, however often it is shot meanwhile", () => {
    const w = createWorld(trialOf({ who: "blank" }), { seed: 3 });
    let [attacks, lunges, was] = [0, 0, ""];
    while (lunges < 3 && w.time < 60) {
      w.hero.health = 100;
      const foe = itself(w);
      if (foe) {
        foe.own.waits = 9;
        foe.health = 100;
        if (foe.mood === "lunge") strike(w, foe, { points: 1, weak: true, by: "shot" }, [0, 0, 1]);
      }
      advance(w, STAND);
      attacks += w.events.splice(0).filter(({ kind }) => kind === "attack").length;
      const now = itself(w)?.mood ?? "";
      if (was === "lunge" && now !== was) lunges++;
      was = now;
    }
    expect([attacks, lunges]).toEqual([3, 3]);
  });
});
