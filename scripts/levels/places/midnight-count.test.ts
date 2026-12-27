import { expect, it } from "vitest";
import { midnight } from "../../../src/levels/places/midnight";
import { place } from "./midnight";

it("keeps the still scenery of the causeway below 650,000 triangles", () => {
  const { triangles } = place.build(midnight).mesh;
  if (process.env.TELL) process.stdout.write(`${triangles} triangles\n`);
  expect(triangles).toBeLessThan(650_000);
});
