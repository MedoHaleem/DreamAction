import { expect, it } from "vitest";
import { shuttered } from "../../../src/levels/places/shuttered";
import { place } from "./shuttered";

it("keeps the still scenery of the house below 900,000 triangles, and nowhere without a number", () => {
  const { mesh, lamps } = place.build(shuttered);
  if (process.env.TELL) process.stdout.write(`${mesh.triangles} triangles, ${lamps.length} lights\n`);
  expect(mesh.triangles).toBeLessThan(900_000);
  expect(mesh.data.every(Number.isFinite)).toBe(true);
});
