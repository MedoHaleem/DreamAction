import { describe, expect, test } from "vitest";
import { type Ground, footing, isThere } from "../ground";
import { createWorld } from "../play";
import { pathAt } from "../world";
import { opera } from "./opera";
import { GLASS_DOOR } from "./opera-beyond";
import { GATES, HOUSE, LIFT, round, S } from "./opera-plan";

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

describe("a curtain that is down cannot be walked round, and one that is flown lets him through", () => {
  test.each(GATES.map(({ id }) => id))("%s", (id) => {
    const gate = GATES.find((one) => one.id === id)!;
    const w = createWorld(opera);
    for (const other of GATES) w.off.add(other.id);
    w.off.add(GLASS_DOOR.id);
    if (id === "silk-crossbeat") w.movers.lift!.now.y = LIFT.foot;
    // The first time that the way goes through it once its number has begun; 2 metres before it, and 2 behind it. Behind the singer the same curtain falls as before her.
    const begins = opera.beats.find((beat) => `silk-${beat.id}` === (id === "silk-silent-scream" ? "silk-wings" : id))!.at!;
    let [best, least] = [begins, Infinity];
    for (let s = begins - 1; s < Math.min(begins + 90, S.pit); s += 0.1) {
      const at = pathAt(opera, s);
      const gap = Math.hypot(at.x - gate.x, at.z - gate.z) + Math.abs(at.y - gate.y);
      if (gap < least - 0.02) [best, least] = [s, gap];
    }
    expect(least, `${id} hangs over the way`).toBeLessThan(3);
    // The one before the gap keeps him from its edge: the way itself turns off through the wall there.
    const [from, to] = id === "silk-strings" ? [round(HOUSE, HOUSE.mid, 217, 6), round(HOUSE, HOUSE.mid, HOUSE.lip - 0.6, 6)] : [pathAt(opera, best - 2), pathAt(opera, best + 2)];
    expect(canWalk(w, from, to), `${id} flown`).toBe(true);
    w.off.delete(id);
    expect(canWalk(w, from, to), `${id} down`).toBe(false);
  });
});
