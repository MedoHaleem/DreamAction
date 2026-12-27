import { describe, expect, test } from "vitest";
import { type Ground, footing, isThere } from "../ground";
import { createWorld } from "../play";
import { pathAt } from "../world";
import { midnight } from "./midnight";
import { ALL_GATES, PATH, S } from "./midnight-way";

/** Whether somebody of his width can walk from one place to another over floors that lie still, without a gate or a wall in his way. */
function canWalk(g: Ground, from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }, within = 16): boolean {
  const CELL = 0.15;
  const start = footing(g, { ...from, y: from.y + 0.3 }, 0.6);
  if (!start) return false;
  const seen = new Set<string>();
  const next = [{ x: from.x, y: start.y, z: from.z }];
  const blocked = (x: number, y: number, z: number): boolean => g.walls.some((wall) => {
    if (wall.mover !== undefined || !isThere(g, wall) || y + 0.35 >= wall.high || y + 1.7 <= wall.low) return false;
    const [dx, dz] = [x - wall.x, z - wall.z];
    if (wall.shape === "post") return Math.hypot(dx, dz) < wall.r + 0.25;
    const [c, s] = [Math.cos(wall.turn ?? 0), Math.sin(wall.turn ?? 0)];
    return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - wall.hw), Math.max(0, Math.abs(dx * s + dz * c) - wall.hd)) < 0.25;
  });
  while (next.length) {
    const at = next.pop()!;
    if (Math.hypot(at.x - to.x, at.z - to.z) < 0.6 && Math.abs(at.y - to.y) < 1) return true;
    for (const [dx, dz] of [[CELL, 0], [-CELL, 0], [0, CELL], [0, -CELL]] as const) {
      const [x, z] = [at.x + dx, at.z + dz];
      const key = `${Math.round((x - from.x) / CELL)} ${Math.round((z - from.z) / CELL)} ${Math.round(at.y / 2)}`;
      if (seen.has(key) || Math.hypot(x - from.x, z - from.z) > within) continue;
      seen.add(key);
      const under = footing(g, { x, y: at.y, z }, 0.6);
      if (under && under.y >= at.y - 0.6 && !blocked(x, under.y, z)) next.push({ x, y: under.y, z });
    }
  }
  return false;
}

describe("a gate that is shut cannot be walked round, and one that is open lets him through", () => {
  // The nearest places of the way before and behind each; the carousel and the bell hall are passed twice, so their marks say which visit is meant.
  const about: Record<string, number> = {
    "gate-wings": S.stage - 1, "gate-walk": S.terrace + 4, "gate-duel": S.bench, "gate-bench": S.gallery, "gate-paper": S.steps, "gate-gallop": S.pier, "arena-gate": S.gate, "gate-west": S.station - 1, "gate-ribbon": S.again - 2,
    "gate-shop": S.tins - 4, "gate-stair": S.stair - 2, "gate-nursery": S.window - 3, "gate-key": S.ribbon, "gate-ship": S.ship, "gate-mole": S.mole - 2, "gate-back": S.back - 5, "gate-hooks": S.hooks - 2, "gate-cross": S.spool - 8,
  };
  test.each(ALL_GATES.map(({ id }) => id))("%s", (id) => {
    const gate = ALL_GATES.find((one) => one.id === id)!;
    const w = createWorld(midnight);
    for (const { id: other } of ALL_GATES) w.off.add(other);
    w.off.add("curtain");
    // Along the way, where it goes through the gate: 2 metres before it, and 2 behind it.
    let [best, least] = [about[id]!, Infinity];
    for (let s = about[id]! - 9; s < about[id]! + 9; s += 0.1) {
      const at = pathAt(midnight, s);
      const gap = Math.hypot(at.x - gate.x, at.z - gate.z) + Math.abs(at.y - gate.y);
      if (gap < least) [best, least] = [s, gap];
    }
    const [from, to] = [pathAt(midnight, best - 2), pathAt(midnight, best + 2)];
    expect(canWalk(w, from, to), `${id} open`).toBe(true);
    w.off.delete(id);
    expect(canWalk(w, from, to), `${id} shut`).toBe(false);
  });
  test("they are all told", () => expect(Object.keys(about).sort()).toEqual(ALL_GATES.map(({ id }) => id).sort()));
  test("the way has no two corners in one place", () => expect(PATH.slice(1).every((at, i) => Math.hypot(at.x - PATH[i]!.x, at.y - PATH[i]!.y, at.z - PATH[i]!.z) > 0.01)).toBe(true));
});
