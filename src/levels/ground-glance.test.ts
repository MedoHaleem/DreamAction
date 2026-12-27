import { describe, expect, it } from "vitest";
import "./foes";
import { castRay, footing, type Ground, pushOut } from "./ground";
import { LEVELS } from "./index";
import { createWorld } from "./play";
import type { LevelName } from "./world";

/**
 * Walls and floors that lie too far away are passed over at a glance (`ground.ts`). What rides on a mover is asked in full, so the same
 * level on a mover that stands still has to give the same answers.
 */
describe.each(Object.keys(LEVELS) as LevelName[])("the ground of %s", (name) => {
  it("answers the same at a glance as in full", () => {
    const w = createWorld(LEVELS[name], { seed: 1 });
    const quick: Ground = { floors: w.floors, walls: w.walls, movers: w.movers, off: w.off };
    const still = { x: 0, y: 0, z: 0, turn: 0 };
    const rides = <T extends { mover?: string }>(one: T): T => (one.mover === undefined ? { ...one, mover: "still" } : one);
    const full: Ground = { ...quick, floors: w.floors.map(rides), walls: w.walls.map(rides), movers: { ...w.movers, still: { now: still, was: still } } };
    let state = 7;
    const chance = (): number => (state = (state * 16807) % 2147483647) / 2147483647;
    let struck = 0;
    for (let i = 0; i < 4000; i++) {
      const near = w.floors[Math.floor(chance() * w.floors.length)]!;
      const at = { x: near.x + (chance() - 0.5) * 12, y: near.y + chance() * 2.5, z: near.z + (chance() - 0.5) * 12 };
      const [yaw, pitch, range] = [chance() * Math.PI * 2, (chance() - 0.5) * (i % 3 ? 0.4 : 3), i % 5 ? chance() * 40 : 0.05];
      const way = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)] as const;
      for (const solid of [false, true]) {
        const [a, b] = [quick, full].map((g) => castRay(g, [at.x, at.y, at.z], [...way], range, { solid }).far);
        expect(Math.abs(a! - b!), `ray ${i}`).toBeLessThan(1e-6);
        if (a! < range) struck++;
      }
      expect(footing(quick, at)?.y ?? null).toBe(footing(full, at)?.y ?? null);
      const [one, two] = [{ ...at }, { ...at }];
      expect(pushOut(quick, one, 0.4, 1.8)).toBe(pushOut(full, two, 0.4, 1.8));
      expect(Math.hypot(one.x - two.x, one.z - two.z)).toBeLessThan(1e-9);
    }
    expect(struck).toBeGreaterThan(500);
  });
});
