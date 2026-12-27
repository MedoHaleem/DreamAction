import { describe, expect, it } from "vitest";
import { ATTACKERS } from "./kinds";
import { playArenaEndless, playArenaRun } from "./pilot";

describe("arena automated soak pilot", () => {
  it("plays endless dream mode cleanly with zero out-of-bounds, zero stuck blocks, and strict attacker caps", () => {
    const report = playArenaEndless({ seed: 7, seconds: 45, dream: true });
    expect(report.mode).toBe("endless");
    expect(report.outOfBounds).toBe(0);
    expect(report.stuckBlocks).toBe(0);
    expect(report.maxMeleeAttackers).toBeLessThanOrEqual(ATTACKERS);
    expect(report.maxRangedAttackers).toBeLessThanOrEqual(1);
    expect(report.felled).toBeGreaterThanOrEqual(10);
  });

  it("plays the four-wave run cleanly, reaches midnight/boss, and is deterministic for the same seed", () => {
    const a = playArenaRun({ seed: 3, maxSeconds: 220 });
    const b = playArenaRun({ seed: 3, maxSeconds: 220 });
    expect(a).toEqual(b);
    expect(a.mode).toBe("run");
    expect(a.outOfBounds).toBe(0);
    expect(a.stuckBlocks).toBe(0);
    expect(a.maxMeleeAttackers).toBeLessThanOrEqual(ATTACKERS);
    expect(a.maxRangedAttackers).toBeLessThanOrEqual(1);
    expect(a.waveReached).toBeGreaterThanOrEqual(3);
    expect(a.bossReached).toBe(true);
    expect(a.won).toBe(true);
    expect(a.bossBeaten).toBe(true);
  });

  it("holds invariants across multiple seeds in endless mode", () => {
    for (const seed of [1, 11, 23]) {
      const report = playArenaEndless({ seed, seconds: 35, dream: true });
      expect(report.outOfBounds, `seed ${seed}`).toBe(0);
      expect(report.stuckBlocks, `seed ${seed}`).toBe(0);
      expect(report.maxMeleeAttackers, `seed ${seed}`).toBeLessThanOrEqual(ATTACKERS);
      expect(report.maxRangedAttackers, `seed ${seed}`).toBeLessThanOrEqual(1);
      expect(report.felled, `seed ${seed}`).toBeGreaterThanOrEqual(8);
    }
  });
});
