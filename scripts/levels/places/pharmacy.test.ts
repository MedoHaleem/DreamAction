import { expect, test } from "vitest";
import { pharmacy } from "../../../src/levels/places/pharmacy";
import { place } from "./pharmacy";

test("the still scenery of the pharmacy stays within what a frame can carry", () => {
  const { mesh } = place.build(pharmacy);
  expect(mesh.triangles).toBeLessThanOrEqual(650_000);
});
