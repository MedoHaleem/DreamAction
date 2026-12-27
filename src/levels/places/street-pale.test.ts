import { describe, expect, test } from "vitest";
import { deal } from "../blows";
import { advance, bring, createWorld } from "../play";
import { type FoeName, STAND, STEP, type World } from "../world";
import { street } from "./street";
import { put, STREET } from "./street-plan";
import { bleach, colour, freshPale, isPale, PALE, type Pale, stepPale } from "./street-pale";

/** Without colour: who still finds him, and what his shots are worth. */
function meet(who: FoeName): { w: World; pale: Pale; run(seconds: number): void } {
  const w = createWorld(street, { part: 2, skipUpgradeOffer: true });
  w.foes.length = 0;
  // Only the last beat stays open, or the level would be won.
  for (const [id, beat] of Object.entries(w.beats)) if (id !== "chair") [beat.queue, beat.done] = [[], beat.done ?? 0];
  const at = put(STREET, -8.5, 58);
  Object.assign(w.hero, { x: at.x, y: 0, z: at.z });
  bring(w, { who, ...put(STREET, 0, 55) }, "none");
  const pale = freshPale();
  return { w, pale, run: (seconds) => {
    for (let i = 0; i < seconds / STEP; i++) {
      stepPale(w, pale, STEP);
      advance(w, STAND);
    }
  } };
}

describe("without colour", () => {
  for (const who of ["hound", "teeth", "clacker"] as const) test(`the ${who} loses him, and finds him again`, () => {
    const seen = meet(who);
    seen.run(9);
    expect(seen.w.lostHealth).toBeGreaterThan(0);
    const { w, pale, run } = meet(who);
    bleach(w, pale);
    run(9);
    expect(w.lostHealth).toBe(0);
    expect(w.foes[0]!.mood).toBe("rest");
    colour(w, pale);
    run(9);
    expect(w.lostHealth).toBeGreaterThan(0);
  });
  test("a Blank finds him all the same", () => {
    const { w, pale, run } = meet("blank");
    bleach(w, pale);
    run(11);
    expect(w.lostHealth).toBeGreaterThan(0);
  });
  test("a shot counts for less, and tells where he is", () => {
    const { w, pale, run } = meet("clacker");
    const foe = w.foes[0]!;
    run(1.5);
    const full = deal(w, foe, "shot", { points: 10 }).points;
    bleach(w, pale);
    run(1.5);
    expect(foe.mood).toBe("rest");
    expect(deal(w, foe, "shot", { points: 10 }).points).toBeCloseTo(full * PALE.shots, 5);
    run(0.5);
    expect(foe.mood).not.toBe("rest");
    colour(w, pale);
    run(STEP);
    expect(deal(w, foe, "shot", { points: 10 }).points).toBeCloseTo(full, 5);
  });
  test("it dries by itself, and there is no shadow to pin meanwhile", () => {
    const { w, pale, run } = meet("stitcher");
    bleach(w, pale);
    w.hero.pinned = { x: w.hero.x, y: 0, z: w.hero.z, t: 5 };
    run(STEP);
    expect(w.hero.pinned).toBeNull();
    w.foes.length = 0;
    run(PALE.lasts);
    expect(isPale(pale)).toBe(false);
  });
});
