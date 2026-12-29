import { describe, expect, test } from "vitest";
import { DIVE_BAR } from "../arena/banisher";
import { KINDS } from "../arena/kinds";
import { createPilot, SKILLS, steer } from "./pilot";
import { LEVELS } from "./index";
import { PERFECT, stepBrink, watchBrink } from "./perfect";
import { advance, bring, createWorld } from "./play";
import { type Level, moodOf, type Orders, STAND, STEP, throwBolt, type World } from "./world";

const plain = (more: Partial<Level> = {}): Level => ({
  name: "train", title: "", about: "", parts: [{ name: "a", at: 0, line: "" }, { name: "b", at: 30, line: "" }], path: [{ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 30 }],
  floors: [{ shape: "box", x: 0, z: 0, hw: 20, hd: 40, y: 0 }], walls: [], beats: [{ id: "end", part: 1, at: 39, idea: "", until: "now" }], ...more,
});
const press = (more: Partial<Orders> = {}): Orders => ({ ...STAND, eye: [0, 1.6, -3], ...more });

/** An intruder before him whose leap would land in so many seconds, if he stood still. */
function threatened(seconds: number, more: Partial<Level> = {}): World {
  const w = createWorld(plain(more), { skipUpgradeOffer: true });
  const foe = bring(w, { who: "intruder", x: w.hero.x, z: w.hero.z + 1.2, heading: Math.PI }, "end");
  moodOf(foe, "windup");
  foe.t = KINDS.intruder.windup - seconds;
  w.events.length = 0;
  return w;
}
/** Dives now, and says when it was called perfect. */
function dive(w: World, orders: Partial<Orders> = { right: 1 }): number | null {
  advance(w, press({ ...orders, dodge: true }));
  let at: number | null = null;
  for (let i = 0; w.hero.diving; i++) {
    if (w.events.some(({ kind }) => kind === "perfect")) at ??= i * STEP;
    w.events.length = 0;
    advance(w, press(orders));
  }
  return at;
}

describe("a perfect dive", () => {
  test("is one in the last moment before a blow; it costs no bullet time and gives a little light", () => {
    const w = threatened(0.1);
    const { lucidity } = w.hero;
    expect(dive(w)).not.toBeNull();
    expect(w.hero.diveBar).toBe(DIVE_BAR.max);
    expect(w.hero.lucidity).toBeCloseTo(lucidity + PERFECT.stars);
    expect(w.hero.health).toBe(100);
  });
  test("also for whoever dives from a stand, or without a direction", () => {
    expect(dive(threatened(0.1), { ahead: -1 })).not.toBeNull();
    expect(dive(threatened(0.1), {})).not.toBeNull();
  });
  test("most of all when the blow would have been his last", () => {
    const w = threatened(0.1);
    w.hero.health = 1;
    expect(dive(w)).not.toBeNull();
    expect([w.over, w.hero.health]).toEqual([false, 1]);
  });
  test("too early is a dive like any other", () => {
    const w = threatened(0.5);
    const { lucidity } = w.hero;
    expect(dive(w)).toBeNull();
    expect(w.hero.diveBar).toBe(DIVE_BAR.max - DIVE_BAR.cost);
    expect(w.hero.lucidity).toBe(lucidity);
  });
  test("with nobody there it is nothing special", () => {
    expect(dive(createWorld(plain(), { skipUpgradeOffer: true }))).toBeNull();
  });
  test("whoever is safe already has escaped nothing", () => {
    const w = threatened(0.1);
    w.hero.safe = 1;
    expect(dive(w)).toBeNull();
  });
  test("with an empty bar it gives back what bullet time would have cost", () => {
    const w = threatened(0.1);
    w.hero.diveBar = 0;
    expect(dive(w)).not.toBeNull();
    expect(w.hero.diveBar).toBeCloseTo(DIVE_BAR.cost, 5);
  });
  test("counts for something thrown, and not for what flies past", () => {
    for (const beside of [0, 2]) {
      const w = createWorld(plain(), { skipUpgradeOffer: true });
      const foe = bring(w, { who: "intruder", x: w.hero.x, z: w.hero.z + 15, heading: Math.PI }, "end");
      throwBolt(w, foe, { x: w.hero.x + beside, y: w.hero.y + 1.2, z: w.hero.z + 1.6 }, { vx: 0, vy: 0, vz: -10 }, { kind: "test", damage: 5 });
      expect(dive(w, { ahead: -1 }) !== null, `${beside} m beside him`).toBe(beside === 0);
    }
  });
  test("counts for what only the level itself does", () => {
    const falls = { create: () => ({ t: 0 }), step: (w: World<{ t: number }>, dt: number) => void ((w.own.t += dt) > 0.12 && w.own.t < 0.16 && w.zones.length === 0 && w.zones.push({ id: w.ids++, kind: "x", by: -1, x: 0, y: 0, z: -10, r: 1.5, warn: 0, lasts: 0.1, damage: 10, every: null, t: 0, hit: null })) };
    expect(dive(createWorld(plain({ rules: falls }), { skipUpgradeOffer: true }))).not.toBeNull();
  });
});

test("the look into the next moment is never felt in the world itself", () => {
  const flat = (w: World): string => JSON.stringify({ ...w, level: 0, floors: 0, walls: 0, brink: 0 }, (_, v) => (v instanceof Map || v instanceof Set ? [...v] : v));
  for (const name of ["train", "midnight", "stairwell"] as const) {
    const level = LEVELS[name];
    const w = createWorld(level, { seed: 3, part: level.parts.length - 1, skipUpgradeOffer: true });
    const pilot = createPilot(w, SKILLS.good);
    for (let i = 0; i < 25 * 60 && !w.over; i++) {
      const orders = steer(w, pilot);
      if (i % 90 === 0 && !w.meet) {
        const before = flat(w);
        const kept = w.brink;
        w.brink = watchBrink(w, orders);
        for (let k = 0; k < 12; k++) if (w.brink) stepBrink({ ...w, hero: { ...w.hero, diving: {} as never } }, advance);
        w.brink = kept;
        expect(flat(w) === before, `${name}, step ${i}`).toBe(true);
      }
      advance(w, orders);
      w.events.length = 0;
    }
  }
});
