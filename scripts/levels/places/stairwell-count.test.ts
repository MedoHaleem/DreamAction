import { expect, it } from "vitest";
import { stairwell } from "../../../src/levels/places/stairwell";
import { place } from "./stairwell";

it("keeps the still scenery of the tower below 350,000 triangles", () => {
  const { triangles } = place.build(stairwell).mesh;
  if (process.env.TELL) process.stdout.write(`${triangles} triangles\n`);
  expect(triangles).toBeLessThan(350_000);
});
