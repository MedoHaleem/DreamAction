import { expect, test } from "vitest";
import { advance, createWorld } from "../play";
import { STAND, STEP } from "../world";
import { pharmacy } from "./pharmacy";
import { CELLAR, COLD, DESK, type PharmacyOwn } from "./pharmacy-rules";

type Pharmacy = ReturnType<typeof createWorld> & { own: PharmacyOwn };
const opened = (part: number): Pharmacy => {
  const w = createWorld(pharmacy, { part }) as Pharmacy;
  // Nobody comes: these are questions about the ground and the machines.
  for (const beat of Object.values(w.beats)) beat.queue.length = 0;
  w.foes.length = 0;
  return w;
};

/** Walks him straight from one place towards another, and tells the heights he was at. */
function walk(w: Pharmacy, from: { x: number; y: number; z: number }, to: { x: number; z: number }, most = 14): number[] {
  Object.assign(w.hero, from);
  const heights: number[] = [];
  for (let i = 0; i < most / STEP && Math.hypot(to.x - w.hero.x, to.z - w.hero.z) > 0.4; i++) {
    advance(w, { ...STAND, ahead: 1, yaw: Math.atan2(to.x - w.hero.x, to.z - w.hero.z) });
    heights.push(w.hero.y);
  }
  expect(Math.hypot(to.x - w.hero.x, to.z - w.hero.z)).toBeLessThan(0.5);
  return heights;
}

test("the desk above the belt is reached over one ramp and left over the other", () => {
  const x = (DESK.x0 + DESK.ramp.x1) / 2;
  const heights = walk(opened(9), { x, y: 0, z: DESK.ramp.z0 - 0.6 }, { x, z: DESK.ramp.z1 + 0.6 });
  expect(Math.max(...heights)).toBeCloseTo(DESK.y, 1);
  expect(heights.at(-1)).toBeCloseTo(0, 1);
});

test("the floor of the cold room goes down by a metre and comes up again", () => {
  const w = opened(12);
  const down = walk(w, { x: 0, y: 0, z: COLD.down[0] - 0.4 }, { x: 0, z: COLD.down[1] + 1 });
  expect(down.at(-1)).toBeCloseTo(COLD.y, 2);
});

test("a belt in the cellar carries him, one each way", () => {
  for (const side of [-1, 1] as const) {
    const w = opened(13);
    const z = (CELLAR.belts.z0 + CELLAR.belts.z1) / 2;
    Object.assign(w.hero, { x: (side * (CELLAR.belts.from + CELLAR.belts.to)) / 2, y: CELLAR.y + CELLAR.belts.up, z });
    for (let i = 0; i < 1 / STEP; i++) advance(w, STAND);
    expect(w.hero.z - z).toBeGreaterThan(side > 0 ? 2 : -3);
    expect(w.hero.z - z).toBeLessThan(side > 0 ? 3 : -2);
  }
});
