import { describe, expect, it } from "vitest";
import "../../../src/levels/foes";
import { HUSSAR, type TinHussar } from "../../../src/levels/foes/tin_hussar";
import { strike as hit } from "../../../src/levels/hits";
import { advance, bring, createWorld } from "../../../src/levels/play";
import { trialOf } from "../../../src/levels/trial";
import { type Foe, type FoeName, headingTo, moodOf, STAND, STEP, type World } from "../../../src/levels/world";
import { cornersOf, Rig, strike } from "../../arena/creatures/rig";
import { creature } from "./tin_hussar";
import { MUZZLE } from "./tin_hussar-shape";

/** What the Tin Hussar promises: his drum, his key, his cork, his lane, and how he waits as a toy. */

const HP = 130;
/** A bare floor with him on it, the banisher where he is told to stand. */
function meet(own: Record<string, unknown> = {}, hero = { x: 0, z: -4 }, at = { x: 0, z: 3 }): { w: World; foe: Foe<TinHussar> } {
  const w = createWorld({ ...trialOf({ who: "tin_hussar" }), beats: [{ id: "never", part: 0, at: 99, idea: "" }] }, { seed: 5, skipUpgradeOffer: true });
  Object.assign(w.hero, hero);
  return { w, foe: bring(w, { who: "tin_hussar", ...at, own }, "never") };
}
const wait = (w: World, until: () => boolean, most = 12): number => {
  const from = w.time;
  while (!until() && w.time - from < most) {
    w.hero.health = 100;
    advance(w, STAND);
  }
  return w.time - from;
};
const shot = (w: World, foe: Foe, points: number, weak: boolean, from: "front" | "back"): number => {
  const way = foe.heading + (from === "front" ? Math.PI : 0);
  return hit(w, foe, { points, weak, by: "shot" }, [Math.sin(way), 0, Math.cos(way)]);
};
const own = (w: World, what: string): boolean => w.events.some((event) => event.kind === "own" && event.what === `hussar ${what}`);
const isIn = (foe: Foe<TinHussar>, phase: TinHussar["phase"]): boolean => foe.mood === "rest" && foe.own.phase === phase;

describe("his drum and his key", () => {
  it("lets half through from the front, and that does not stop him", () => {
    const { w, foe } = meet();
    wait(w, () => foe.mood === "windup");
    const { t } = foe;
    expect(shot(w, foe, 10, false, "front")).toBe(5);
    expect(shot(w, foe, 10, false, "back")).toBe(10);
    advance(w, STAND);
    expect(foe.mood).toBe("windup");
    expect(foe.t).toBeCloseTo(t + STEP, 5);
  });

  it("whirls when his key is hit as it winds him: the others lose 22, the banisher nothing", () => {
    const { w, foe } = meet({ only: "charge" }, { x: 0, z: -1.5 });
    wait(w, () => isIn(foe, "wind"));
    const others = (["intruder", "intruder"] as FoeName[]).map((who, i) => bring(w, { who, x: foe.x + (i ? 1.4 : -1.4), z: foe.z + 0.6 }, "never"));
    for (const other of others) moodOf(other, "held");
    for (const other of others) moodOf(other, "rest");
    const before = others.map(({ health }) => health);
    Object.assign(w.hero, { x: foe.x, z: foe.z - 1.2, health: 100, safe: 0 });
    shot(w, foe, 20, true, "back");
    const lost = w.lostHealth;
    for (let i = 0; i < 60; i++) {
      for (const other of others) other.t = 0;
      advance(w, STAND);
    }
    expect(others.map(({ health }, i) => before[i]! - health)).toEqual([HUSSAR.whirl.others, HUSSAR.whirl.others]);
    expect(w.lostHealth).toBe(lost);
    expect(foe.health).toBe(HP - 20);
    expect(wait(w, () => foe.mood === "chase")).toBeCloseTo(HUSSAR.whirl.lasts + HUSSAR.whirl.daze - 1, 1);
  });
});

describe("his two attacks", () => {
  it("fires a cork after 0.85 s, for 10 points, that bounces once and no more", () => {
    const { w, foe } = meet({ only: "cork" });
    wait(w, () => foe.mood === "windup");
    expect(wait(w, () => w.bolts.length > 0)).toBeCloseTo(HUSSAR.cork.warn, 1);
    expect(w.bolts[0]!.damage).toBe(10);
    // A bench of stone behind the banisher, who is not there any more.
    w.walls = [...w.walls, { shape: "box", x: 0, z: -7, hw: 6, hd: 0.3, low: 0, high: 3 }];
    Object.assign(w.hero, { x: 9, z: 6 });
    w.events.length = 0;
    wait(w, () => own(w, "bounce"), 3);
    expect(w.bolts[0]!.vz).toBeGreaterThan(0);
    expect(w.bolts[0]!.z).toBeGreaterThan(-6.75);
    wait(w, () => w.bolts.length === 0, 3);
    expect(w.bolts.length).toBe(0);
    expect(w.events.filter((event) => event.kind === "own" && event.what === "hussar bounce").length).toBe(1);
  });

  it("charges after 0.72 s, for 12 points, and then turns his back for 1.8 s", () => {
    const { w, foe } = meet({ only: "charge" });
    wait(w, () => foe.mood === "windup");
    expect(wait(w, () => foe.mood === "lunge")).toBeCloseTo(HUSSAR.charge.warn, 1);
    const lost = w.lostHealth;
    wait(w, () => isIn(foe, "wind"));
    expect(w.lostHealth - lost).toBe(12);
    // Whoever stands there sees his key.
    expect(Math.cos(foe.heading - headingTo(foe, w.hero))).toBeLessThan(-0.5);
    expect(wait(w, () => foe.mood === "chase")).toBeCloseTo(1.8, 1);
  });

  it.each([[0.6, true], [0.85, false]])("meets whoever stands %s m beside the middle of his lane: %s", (aside, meets) => {
    const { w, foe } = meet({ only: "charge" });
    wait(w, () => foe.mood === "lunge");
    const lost = w.lostHealth;
    Object.assign(w.hero, { x: foe.x + Math.cos(foe.heading) * aside + Math.sin(foe.heading) * 4, z: foe.z - Math.sin(foe.heading) * aside + Math.cos(foe.heading) * 4 });
    wait(w, () => foe.mood === "rest");
    expect(w.lostHealth > lost).toBe(meets);
  });
});

describe("as a toy on display", () => {
  const far = { x: 0, z: -11 };
  it("stands until somebody comes near", () => {
    const { w, foe } = meet({ frozen: true }, far);
    wait(w, () => false, 5);
    expect(isIn(foe, "frozen")).toBe(true);
    Object.assign(w.hero, { x: 0, z: foe.z - HUSSAR.wakes.near + 0.2 });
    expect(wait(w, () => foe.mood === "chase")).toBeLessThan(HUSSAR.wakes.lasts + HUSSAR.wakes.late + 0.1);
  });

  it("wakes when he is hit, and loses twice as much by his key even so", () => {
    const { w, foe } = meet({ frozen: true }, far);
    wait(w, () => false, 1);
    shot(w, foe, 20, true, "back");
    expect(foe.health).toBe(HP - 20);
    advance(w, STAND);
    expect(isIn(foe, "wakes")).toBe(true);
  });

  it("wakes when a shot is fired within earshot, and not beyond", () => {
    for (const [z, wakes] of [[foe11(), true], [-11, false]] as const) {
      const { w, foe } = meet({ frozen: true }, { x: 0, z });
      wait(w, () => false, 1);
      w.fired++;
      wait(w, () => false, HUSSAR.wakes.late + 0.1);
      expect(isIn(foe, "wakes")).toBe(wakes);
    }
  });
});
/** Within earshot of him, and further than he looks. */
const foe11 = (): number => 3 - HUSSAR.wakes.hears + 1;

describe("his body", () => {
  const rig = new Rig(creature.bones);
  const parts = creature.parts();
  const lowest = (act: string, t: number, way = 0): number => {
    strike(creature, rig, { act, t, time: t, seed: 1, way, speed: { ahead: 0, left: 0 } });
    return Math.min(...cornersOf(creature, rig, parts).map(({ points }) => points.reduce((least, p) => Math.min(least, p[1]), 9)));
  };

  it("keeps above the floor in every act but his rise, and within its triangles", () => {
    expect(parts.reduce((sum, { mesh }) => sum + mesh.triangles, 0)).toBeLessThanOrEqual(7000);
    for (const [act, { seconds }] of Object.entries(creature.acts)) {
      if (act === "rise") continue;
      for (let i = 0; i <= 24; i++) expect(lowest(act, (i / 24) * seconds, (i / 24) * HUSSAR.step * 2), `${act} ${((i / 24) * seconds).toFixed(2)} s`).toBeGreaterThan(-0.05);
    }
  });

  it("does not slide on a foot that stands, as he marches", () => {
    for (const side of ["L", "R"] as const) {
      let last: number | null = null;
      for (let i = 0; i <= 200; i++) {
        const way = (i / 100) * HUSSAR.step;
        strike(creature, rig, { act: "walk", t: 1, time: 0, seed: 1, way, speed: { ahead: 3.8, left: 0 } });
        const [, y, z] = rig.point(`foot${side}`, [side === "L" ? 0.115 : -0.115, 0, 0]);
        const now = y < 0.002 ? z + way : null;
        if (now !== null && last !== null) expect(Math.abs(now - last)).toBeLessThan(0.01);
        last = now;
      }
    }
  });

  it("fires the cork out of his muzzle", () => {
    strike(creature, rig, { act: "aim", t: HUSSAR.cork.warn, time: 0, seed: 1, way: 0, speed: { ahead: 0, left: 0 } });
    const [x, y, z] = rig.point("cork", MUZZLE);
    const { ahead, left, up } = HUSSAR.cork.from;
    expect(Math.hypot(x - left, y - up, z - ahead)).toBeLessThan(0.05);
  });
});
