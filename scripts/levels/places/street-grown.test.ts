import { expect, test } from "vitest";
import { STRIDE } from "../../../src/ui/campaign/town/mesh";
import { longer } from "./street-grown";
import { streetSet } from "./street-houses";
import { createSet } from "./street-kit";
import { schoolSet } from "./street-school-set";
import { westSet } from "./street-west-set";

/** What stands still in the long street has to stay light enough to be drawn at once. */
test("the scenery that stands still keeps its number of triangles", () => {
  const [west, inside] = [createSet(), createSet()];
  westSet(west, () => true);
  schoolSet(inside);
  const all = streetSet(longer.grown);
  const count = (data: readonly number[]): number => data.length / STRIDE / 3;
  console.info(`west ${count(west.mesh.data)}, school ${count(inside.mesh.data)}, all ${count(all.mesh.data)}; pencil ${all.pencil.length}, lamps ${all.lamps.length}, shades ${all.shades.length}`);
  expect(count(all.mesh.data)).toBeLessThanOrEqual(650_000);
  expect(all.mesh.data.every(Number.isFinite)).toBe(true);
});
