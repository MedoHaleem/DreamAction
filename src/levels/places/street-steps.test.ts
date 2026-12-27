import { describe, expect, test } from "vitest";
import { FOES } from "../foes";
import { shoot } from "../hits";
import { advance, bring, createWorld } from "../play";
import { footing } from "../ground";
import type { Blank } from "../foes/blank";
import { type Foe, headingTo, moodOf, STAND } from "../world";
import { street } from "./street";
import { PART } from "./street-beats";
import { ALLEY, BASIN, basinAt, inFrame, put, SLANTS, STAIR, STEPS, STREET, YARD } from "./street-plan";

/** What goes up and down on the erased street. */

describe("heights of the erased street", () => {
  test("the fountain lies in a basin that slopes evenly on every side", () => {
    const w = createWorld(street, { part: PART.square });
    for (let side = -11; side <= 11; side += 0.5) for (let along = -11; along <= 11; along += 0.5) {
      const high = basinAt(side, along);
      expect(footing(w, { ...put(STREET, side, 65 + along), y: high + 0.1 })?.y, `${side} ${along}`).toBeCloseTo(high, 1);
    }
    expect(BASIN.deep / (BASIN.edge - BASIN.flat)).toBeLessThan(0.45);
  });
  test("a stroke from the rim of the basin is marked on its slope, not over his head", () => {
    const w = createWorld(street, { part: PART.square });
    w.foes.length = 0;
    const [rim, hero] = [put(STREET, -7.9, 65), put(STREET, -5.4, 65)];
    Object.assign(w.hero, { x: hero.x, y: basinAt(-5.4, 0), z: hero.z });
    const foe = bring(w, { who: "blank", ...rim, heading: headingTo(rim, w.hero), own: { clear: () => 9 } }, "none") as Foe<Blank>;
    moodOf(foe, "chase");
    let marks = 0;
    for (let i = 0; i < 240; i++) {
      advance(w, STAND);
      const { mark } = foe.own;
      if (!mark || foe.y < -0.3) continue;
      const { side, forth } = inFrame(STREET, mark);
      expect(mark.y).toBeCloseTo(basinAt(side, forth - 65), 1);
      if (mark.y < -0.2) marks++;
    }
    expect(marks).toBeGreaterThan(0);
  });
  test("the laundry stair leads up to its landing without a gap", () => {
    const w = createWorld(street, { part: PART.alley });
    let y = 0;
    for (let forth = 8.4; forth < STAIR.ends - 0.1; forth += 0.1) {
      const floor = footing(w, { ...put(ALLEY, 6.5, forth), y });
      expect(floor, `${forth}`).not.toBeNull();
      expect(Math.abs(floor!.y - y)).toBeLessThan(0.1);
      y = floor!.y;
    }
    expect(y).toBeCloseTo(STAIR.high, 5);
  });
  test("the stoop is not there before the chalk has drawn it", () => {
    const w = createWorld(street, { part: PART.yard });
    const top = { ...put(YARD, 8.7, 10), y: 1.5 };
    expect(footing(w, top)).toBeNull();
    for (const { id } of STEPS) w.off.delete(id);
    expect(footing(w, top)?.y).toBeCloseTo(1.4, 5);
  });
  test("a shot of the Mirror goes off the slanting walls and round behind the washing", () => {
    for (const slant of SLANTS) {
      const lost = (["mirror", "lamplighter"] as const).map((weapon) => {
        const w = createWorld(street, { part: PART.alley });
        w.foes.length = 0;
        const foe = bring(w, { who: "intruder", ...put(ALLEY, 1, slant.forth) }, "none");
        moodOf(foe, "chase");
        const [from, at] = [put(ALLEY, -2.9, 13.5), put(ALLEY, -3.4, slant.forth)];
        Object.assign(w.hero, { x: from.x, y: 0, z: from.z, yaw: Math.atan2(at.x - from.x, at.z - from.z), pitch: 0, weapon });
        const eye = put({ ...from, turn: w.hero.yaw }, 0, -3);
        shoot(w, [eye.x, 1.3, eye.z]);
        return FOES.intruder.tune.health - foe.health;
      });
      expect(lost[0], `at ${slant.forth}`).toBeGreaterThan(0);
      expect(lost[1]).toBe(0);
    }
  });
});
