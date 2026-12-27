import { describe, expect, test } from "vitest";
import { footing, pushOut } from "../ground";
import { createWorld } from "../play";
import { type Level, pathAt } from "../world";
import { street } from "./street";
import { atCorner, LONG, NEXT_FLOORS, NEXT_OFF, NEXT_WALLS, WAY } from "./street-way";

/** The way of the street with its two loops: ground under every step, and nothing in it but what a rule takes away. */
const level = { ...street, path: WAY, floors: NEXT_FLOORS, walls: NEXT_WALLS, off: [...(street.off ?? []), ...NEXT_OFF] } as Level;
describe("the way of the erased street", () => {
  const w = createWorld({ ...level, rules: undefined, beats: [], parts: [{ name: "", at: 0, line: "" }], gifts: [] } as unknown as Level);
  w.off.clear();
  test("it lies on ground", () => {
    const bad: string[] = [];
    for (let s = 0; s <= LONG; s += 0.5) {
      const at = pathAt(level, s);
      const under = footing(w, { ...at, y: at.y + 0.1 }, 0.5);
      if (!under || Math.abs(under.y - at.y) > 0.4) bad.push(`${s} ${at.x.toFixed(1)} ${at.y.toFixed(1)} ${at.z.toFixed(1)}: ${under?.y.toFixed(2)}`);
    }
    expect(bad).toEqual([]);
  });
  test("no wall without a name stands in it", () => {
    const bad: string[] = [];
    const bare = { ...w, walls: w.walls.filter(({ id }) => id === undefined) };
    for (let s = 0; s <= LONG; s += 0.5) {
      const at = { ...pathAt(level, s) };
      const was = { ...at };
      if (pushOut(bare, at, 0.32, 1.8) && Math.hypot(at.x - was.x, at.z - was.z) > 0.12) bad.push(`${s} ${was.x.toFixed(1)} ${was.y.toFixed(1)} ${was.z.toFixed(1)}`);
    }
    expect(bad).toEqual([]);
  });
  test("it is long enough", () => {
    console.info(`${LONG.toFixed(0)} m; ${(["street", "taken", "out", "up", "square", "bridge", "alley", "yard", "gate", "school", "leads", "soles", "terrace"] as const).map((leg) => `${leg} ${atCorner(leg, 0).toFixed(0)}`).join(", ")}`);
    expect(LONG).toBeGreaterThan(2.85 * 254);
  });
});
