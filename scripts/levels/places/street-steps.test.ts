import { describe, expect, test } from "vitest";
import { street } from "../../../src/levels/places/street";
import { PART } from "../../../src/levels/places/street-beats";
import { ALLEY, type Frame, put, STAIR, STEPS, STREET, YARD } from "../../../src/levels/places/street-plan";
import { createWorld } from "../../../src/levels/play";
import { footing } from "../../../src/levels/ground";
import { STRIDE } from "../../../src/ui/campaign/town/mesh";
import { longer } from "./street-grown";
import { streetSet } from "./street-houses";
import { stoopPieces } from "./street-steps";

/** The highest drawn surface that looks up at a place, between two heights. */
function drawnAt(data: readonly number[], x: number, z: number, low: number, high: number): number {
  let top = -Infinity;
  for (let i = 0; i < data.length; i += STRIDE * 3) {
    if (data[i + 4]! < 0.6) continue;
    const [a, b, c] = [0, 1, 2].map((k) => [data[i + k * STRIDE]!, data[i + k * STRIDE + 1]!, data[i + k * STRIDE + 2]!] as const) as [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]];
    const area = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
    if (Math.abs(area) < 1e-9) continue;
    const v = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / area;
    const w = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / area;
    if (v < -1e-6 || w < -1e-6 || v + w > 1 + 1e-6) continue;
    const y = a[1] + v * (b[1] - a[1]) + w * (c[1] - a[1]);
    if (y >= low && y <= high) top = Math.max(top, y);
  }
  return top;
}

describe("slopes and steps as they are drawn", () => {
  const still = streetSet(longer.grown).mesh.data;
  const w = createWorld(street, { part: PART.yard });
  for (const { id } of STEPS) w.off.delete(id);
  const compare = (data: readonly number[], frame: Frame, places: readonly (readonly [number, number])[]): void => {
    for (const [side, forth] of places) {
      const at = put(frame, side, forth);
      const floor = footing(w, { ...at, y: 1.9 });
      expect(floor, `${side} ${forth}`).not.toBeNull();
      expect(Math.abs(drawnAt(data, at.x, at.z, floor!.y - 0.4, floor!.y + 0.3) - floor!.y), `${side} ${forth}`).toBeLessThan(0.06);
    }
  };
  test("the scenery that stands still keeps its number of triangles", () => {
    expect(still.length / STRIDE / 3).toBeLessThanOrEqual(650_000);
  });
  test("the basin", () => compare(still, STREET, [[0.3, 59], [3.1, 60.2], [6.9, 65.3], [-5.2, 70.1], [-6.1, 59.3], [-3.4, 65.3], [2.2, 72.1], [-8.3, 65.2]]));
  test("the laundry stair", () => compare(still, ALLEY, [9, 11.7, 12.4, 13.3, 14.2, 15.1, 16.2, STAIR.ends - 0.3].map((forth) => [6.4, forth] as const)));
  test("the stoop", () => compare(stoopPieces().flatMap(({ data }) => data), YARD, [4, 4.9, 6.1, 7.2, 8.6, 11.1, 12.9, 13.8, 14.9, 16].map((forth) => [8.6, forth] as const)));
});
