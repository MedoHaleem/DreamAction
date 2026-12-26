import { describe, expect, test } from "vitest";
import { deal } from "../blows";
import { advance, bring, createWorld } from "../play";
import { trialOf } from "../trial";
import { type Foe, type FoeName, moodOf, NIGHT_TERRORS, type Orders, PINNED, STAND, STEP, type World } from "../world";
import { FOES } from "./index";
import type { Terror } from "./night-terror";

const meet = (who: FoeName, z = 3): { w: World; foe: Foe<Terror> } => {
  const w = createWorld(trialOf({ who }));
  w.beats.trial!.queue.length = 0;
  Object.assign(w.hero, { x: 0, y: 0, z: 0 });
  return { w, foe: bring(w, { who, x: 0, z, heading: Math.PI }, "trial") as Foe<Terror> };
};
const run = (w: World, seconds: number, orders: Partial<Orders> = {}): void => {
  for (let i = 0; i < seconds / STEP; i++) advance(w, { ...STAND, eye: [0, 1.6, -3], ...orders });
};
const hit = (w: World, foe: Foe, weak: boolean) => deal(w, foe, "shot", { points: 4, way: [0, 0, 1], weak });

describe.each([...NIGHT_TERRORS])("%s", (who) => {
  const { tune } = FOES[who];

  test("warns him long enough and costs him what a nightmare may", () => {
    expect(tune.windup).toBeGreaterThanOrEqual(0.6);
    expect(tune.damage).toBeGreaterThanOrEqual(8);
    expect(tune.damage).toBeLessThanOrEqual(14);
  });

  test("breaks where its amber glows as it gathers for the blow, lies open for a while and gets up again", () => {
    const { w, foe } = meet(who);
    moodOf(foe, "windup");
    foe.t = tune.windup - 0.05;
    hit(w, foe, false);
    expect(foe.own.cracked).toBe(false);
    hit(w, foe, true);
    expect(foe.own.cracked).toBe(true);
    foe.health = 1e4;
    advance(w, { ...STAND, eye: [0, 1.6, -3] });
    expect(w.events.some((event) => event.kind === "own" && event.what === `${who} breaks`)).toBe(true);
    expect(FOES[who].doing(foe, w).act).toBe("broken");
    const { health } = w.hero;
    run(w, 1.2);
    expect(FOES[who].doing(foe, w).act).toBe("broken");
    expect(w.hero.health).toBe(health);
    run(w, 3);
    expect(foe.own.down).toBeNull();
  });

  test("is not broken while it only comes on", () => {
    const { w, foe } = meet(who);
    moodOf(foe, "chase");
    hit(w, foe, true);
    expect(foe.own.cracked).toBe(false);
  });
});

describe("what they do to him", () => {
  test("a pinned shadow lets him go three metres, and a dive tears it loose", () => {
    const { w } = meet("stitcher", 12);
    w.foes.length = 0;
    w.hero.pinned = { x: 0, y: 0, z: 0, t: 9 };
    run(w, 2.5, { ahead: 1 });
    expect(Math.hypot(w.hero.x, w.hero.z)).toBeGreaterThan(PINNED - 0.4);
    expect(Math.hypot(w.hero.x, w.hero.z)).toBeLessThan(PINNED + 0.1);
    run(w, STEP, { dodge: true });
    expect(w.hero.pinned).toBeNull();
  });
  test("a covered weak spot cannot be hit until it is bared: the lid, the shutters", () => {
    for (const who of ["cloche", "confessor"] as const) {
      const { foe } = meet(who);
      moodOf(foe, "chase");
      expect(FOES[who].veils!(foe), who).toBe(true);
      moodOf(foe, "windup");
      foe.t = FOES[who].tune.windup - 0.05;
      expect(FOES[who].veils!(foe), who).toBe(false);
    }
  });
});
