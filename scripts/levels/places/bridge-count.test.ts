import { expect, it } from "vitest";
import { bridge } from "../../../src/levels/places/bridge";
import { place } from "./bridge";

it("keeps the still scenery of the bridge below 650,000 triangles", () => {
  const { triangles } = place.build(bridge).mesh;
  if (process.env.TELL) process.stdout.write(`${triangles} triangles\n`);
  expect(triangles).toBeLessThan(650_000);
}, 60_000);
