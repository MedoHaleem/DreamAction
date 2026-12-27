import { describe, expect, test } from "vitest";
import { deal } from "../blows";
import { advance, bring, createWorld } from "../play";
import { trialOf } from "../trial";
import { type Foe, headingTo, type Level, type Orders, STAND, STEP, turnTo, type World } from "../world";
import { FOES } from "./index";
import { CHARGE, type CockOwn, HELD, type Wind, WHIRL } from "./weathercock";

type Cock = Foe<CockOwn>;
/** A roof 8 m wide and 24 m long, with whatever stands on it. */
const roof = (more: Partial<Level> = {}, open = true): Level => ({ ...trialOf({ who: "weathercock" }), floors: [{ shape: "box", x: 0, z: 0, hw: 4, hd: 12, y: 0, open }], walls: [], ...more });
function meet(level: Level, { hero = [0, -3], foe = [0, 3], own = {} }: { hero?: readonly [number, number]; foe?: readonly [number, number]; own?: Record<string, unknown> } = {}): { w: World; foe: Cock } {
  const w = createWorld(level);
  w.beats.trial!.queue.length = 0;
  Object.assign(w.hero, { x: hero[0], y: 0, z: hero[1] });
  return { w, foe: bring(w, { who: "weathercock", x: foe[0], z: foe[1], own }, "trial") as Cock };
}
const step = (w: World, orders: Partial<Orders> = {}): void => advance(w, { ...STAND, eye: [0, 1.6, -3], ...orders });
/** Goes on until something is so; the answer is after how many seconds, or null when it never was. */
function until(w: World, is: () => boolean, most = 12, each: () => void = () => {}): number | null {
  for (let t = 0; t < most; t += STEP) {
    if (is()) return t;
    each();
    step(w);
  }
  return null;
}
const runs = (foe: Cock) => (): boolean => foe.mood === "lunge" && !foe.own.whirls;
/** Out of its way as soon as its arrow rests, and to nowhere else. */
const aside = (w: World, foe: Cock, x: number, z: number) => (): void => {
  if (foe.mood === "windup" && foe.t > CHARGE.locks + 0.05) Object.assign(w.hero, { x, z });
};

describe("the Weathercock", () => {
  test("runs where its arrow has come to rest, long enough after it has", () => {
    const { w, foe } = meet(roof());
    expect(until(w, () => foe.mood === "windup" && foe.t >= CHARGE.locks)).not.toBeNull();
    step(w);
    const line = foe.heading;
    expect(Math.abs(turnTo(line, headingTo(foe, w.hero)))).toBeLessThan(0.05);
    w.hero.x = 3;
    expect(until(w, runs(foe))).toBeGreaterThan(0.35);
    expect(foe.heading).toBeCloseTo(line, 5);
    until(w, () => !runs(foe)());
    expect(w.hero.health).toBe(100);
    expect(CHARGE.warns).toBeGreaterThanOrEqual(0.8);
    expect(WHIRL.warns).toBeGreaterThanOrEqual(0.8);
  });

  test("hurts whoever stays in its way, once in each run", () => {
    const { w, foe } = meet(roof());
    until(w, runs(foe));
    until(w, () => !runs(foe)());
    expect(w.lostHealth).toBe(CHARGE.damage);
  });

  test("goes over an open edge for whoever lured it there, and is gone", () => {
    const { w, foe } = meet(roof(), { hero: [3.2, 0], foe: [-3, 0] });
    expect(until(w, () => foe.own.how === "over", 8, aside(w, foe, 1.5, 5))).not.toBeNull();
    expect(until(w, () => w.foes.length === 0, 4)).not.toBeNull();
    expect(w.hero.health).toBe(100);
  });

  test("keeps to the roof where he stood too far from the edge, where the edge is not open, and as one that holds", () => {
    for (const [level, own, hero] of [[roof({ floors: [{ shape: "box", x: 0, z: 0, hw: 9, hd: 12, y: 0, open: true }] }), {}, 1], [roof({}, false), {}, 3], [roof(), { holds: true }, 3]] as const) {
      const { w, foe } = meet(level, { hero: [hero, 0], foe: [-3, 0], own });
      const seen = new Set<unknown>();
      until(w, () => runs(foe)(), 8, aside(w, foe, 0, 6));
      until(w, () => foe.mood === "chase", 6, () => seen.add(foe.own.how));
      expect(seen.has("over")).toBe(false);
      expect(seen.has("brink")).toBe(hero === 3);
      expect(foe.on).not.toBeNull();
    }
  });

  test("lands on a lower roof, and pays for it", () => {
    const lower = { shape: "box", x: 9, z: 0, hw: 5, hd: 12, y: -4 } as const;
    const { w, foe } = meet(roof({ floors: [...roof().floors, lower] }), { hero: [3.2, 0], foe: [-3, 0] });
    expect(until(w, () => foe.own.how === "over", 8, aside(w, foe, 1.5, 5))).not.toBeNull();
    expect(until(w, () => foe.own.how === null, 3)).not.toBeNull();
    expect(foe.y).toBeCloseTo(-4, 5);
    expect(FOES.weathercock.tune.health - foe.health).toBeCloseTo(48, 0);
  });

  test("hangs in a wall by its arrow with its breast open, and gets out again", () => {
    const { w, foe } = meet(roof({ walls: [{ shape: "box", id: "chimney", x: 0, z: -6, hw: 1.5, hd: 0.5, low: 0, high: 3 }] }));
    expect(FOES.weathercock.veils!(foe)).toBe(true);
    expect(until(w, () => foe.own.how === "stuck", 8, aside(w, foe, 3, 2))).not.toBeNull();
    expect(foe.own.wall).toBe("chimney");
    // Its tip lies in the wall, wherever it swings.
    const off: number[] = [];
    until(w, () => foe.own.at > 0.3);
    expect(FOES.weathercock.veils!(foe)).toBe(false);
    until(w, () => foe.own.at > HELD.frees - 0.05, 4, () => off.push(Math.abs(foe.z + Math.cos(foe.heading) * CHARGE.tip + 5.5)));
    expect(Math.max(...off)).toBeLessThan(0.25);
    expect(until(w, () => foe.own.how === null, 2)).not.toBeNull();
    expect(foe.mood).toBe("chase");
  });

  test("comes loose when the level takes the wall away", () => {
    const { w, foe } = meet(roof({ walls: [{ shape: "box", id: "door", x: 0, z: -6, hw: 1.5, hd: 0.2, low: 0, high: 3 }] }));
    until(w, () => foe.own.how === "stuck", 8, aside(w, foe, 3, 2));
    w.off.add("door");
    expect(until(w, () => foe.own.how === null, 3)).toBeLessThan(0.6);
  });

  test("is turned by the wind, and by no more than a man can read", () => {
    const wind: Wind = { way: Math.PI / 2, force: 1 };
    for (const own of [{ wind }, { wind: () => wind }]) {
      const { w, foe } = meet(roof({ floors: [{ shape: "box", x: 0, z: 0, hw: 12, hd: 12, y: 0 }] }), { own });
      expect(until(w, () => foe.mood === "windup" && !foe.own.whirls && foe.t > CHARGE.warns - 0.05)).not.toBeNull();
      const [to, off] = [headingTo(foe, w.hero), turnTo(headingTo(foe, w.hero), foe.heading)];
      // It got to windward first; whatever is left between him and the wind, its arrow is drawn towards the wind.
      expect(Math.abs(turnTo(foe.heading, wind.way))).toBeLessThanOrEqual(Math.abs(turnTo(to, wind.way)) + 0.02);
      expect(Math.abs(off)).toBeLessThan(0.9);
    }
  });

  test("sweeps away whoever stays beside it, and nobody who steps back", () => {
    for (const back of [false, true]) {
      const { w, foe } = meet(roof(), { hero: [0, 1.6] });
      expect(until(w, () => foe.mood === "windup" && foe.own.whirls)).not.toBeNull();
      until(w, () => foe.mood === "rest", 3, () => {
        if (back && foe.mood === "windup" && foe.t > 0.6) w.hero.z = foe.z - 2;
      });
      expect(w.lostHealth).toBe(back ? 0 : WHIRL.damage);
    }
  });

  test("is not stopped by shots, feels little of them on its iron, and all of them in its breast", () => {
    const { w, foe } = meet(roof());
    until(w, () => foe.mood === "windup");
    deal(w, foe, "shot", { points: 10, way: [0, 0, 1], weak: false });
    expect(foe.mood).toBe("windup");
    expect(FOES.weathercock.tune.health - foe.health).toBeCloseTo(6.5, 5);
    deal(w, foe, "shot", { points: 10, way: [0, 0, 1], weak: true });
    expect(FOES.weathercock.tune.health - foe.health).toBeCloseTo(16.5, 5);
  });

  test.each([["a wide floor", roof({ floors: [{ shape: "ring", x: 0, z: 0, r0: 0, r1: 13, y: 0 }] })], ["a corridor", roof({
    floors: [{ shape: "box", x: 0, z: 0, hw: 1.75, hd: 14, y: 0 }], walls: [-1.9, 1.9].map((x) => ({ shape: "box", x, z: 0, hw: 0.15, hd: 14, low: 0, high: 3 })),
  })]])("never stays in one mood, on %s", (_, level) => {
    const { w, foe } = meet(level);
    let [last, since, runsSeen] = ["", 0, 0];
    for (let t = 0; t < 60; t += STEP) {
      w.hero.health = 100;
      // He walks up and down, and never leaves.
      step(w, { ahead: Math.sin(t) > 0 ? 1 : -1, yaw: 0 });
      const now = `${foe.mood} ${foe.own.how}`;
      if (now !== last) {
        if (runs(foe)()) runsSeen++;
        [last, since] = [now, t];
      }
      expect(t - since, `${now} at ${t.toFixed(1)}`).toBeLessThan(6);
      expect([foe.x, foe.y, foe.z, foe.heading].every(Number.isFinite)).toBe(true);
    }
    expect(runsSeen).toBeGreaterThan(6);
  });
});
