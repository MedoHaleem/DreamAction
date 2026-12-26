import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fistOf } from "./fist";
import { unpack } from "./people";
import { BONES, JOINT } from "./skeleton";

const model = await unpack(`data:application/octet-stream;base64,${readFileSync("src/assets/campaign/people/banisher.bin").toString("base64")}`);
const fist = fistOf(model);
const moved = Array.from({ length: model.corners }, (_, c) => c).filter((c) => Math.hypot(...fist.move.subarray(c * 3, c * 3 + 3)) > 1e-4);

describe("the banisher's fist", () => {
  it("moves the ten digits and nothing else", () => {
    const hands = [BONES.indexOf("handL"), BONES.indexOf("handR")];
    expect(moved.length).toBeGreaterThan(600);
    for (const c of moved) expect(hands).toContain(model.joint[c * 4]);
    const left = moved.filter((c) => model.position[c * 3]! > 0);
    expect(left.length * 2).toBe(moved.length);
  });

  it("brings the fingertips up to the palm, so that the hand is much shorter", () => {
    const reach = (closed: boolean): number => Math.max(...moved.map((c) => Math.hypot(...[0, 1, 2].map((k) =>
      model.position[c * 3 + k]! + (closed ? fist.move[c * 3 + k]! : 0) - JOINT.wrist[k]! * (k === 0 ? Math.sign(model.position[c * 3]!) : 1)))));
    expect(reach(false)).toBeGreaterThan(0.17);
    expect(reach(true)).toBeLessThan(0.14);
  });

  it("keeps every finger as thick as it was", () => {
    for (let t = 0; t < model.corners; t += 3) {
      if (!moved.includes(t)) continue;
      const edge = (closed: boolean): number => Math.hypot(...[0, 1, 2].map((k) => model.position[t * 3 + k]! - model.position[t * 3 + 3 + k]! + (closed ? fist.move[t * 3 + k]! - fist.move[t * 3 + 3 + k]! : 0)));
      expect(edge(true)).toBeLessThan(0.05);
    }
  });
});
