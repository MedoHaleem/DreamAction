import { expect, test } from "vitest";
import { createWorld } from "../play";
import { street } from "./street";
import { PART } from "./street-beats";
import { ALLEY, inFrame, SHEETS } from "./street-plan";

test("the laundry alley is named as he comes into it, and whoever falls there has all of the washing before him again", () => {
  const from = street.parts[PART.alley]!.at;
  const first = street.beats.find(({ id }) => id === "sheets")!.at!;
  expect(first - from).toBeGreaterThan(0);
  expect(first - from).toBeLessThan(4);
  const w = createWorld(street, { part: PART.alley });
  expect(inFrame(ALLEY, w.hero).forth).toBeLessThan(SHEETS[0]!.forth);
  for (const { id } of SHEETS) expect(w.off.has(id)).toBe(false);
});
