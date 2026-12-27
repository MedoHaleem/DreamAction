import { describe, expect, it } from "vitest";
import "../../../src/levels/foes";
import { hookAngleAt, UNCOUPLED_TIMES } from "../../../src/levels/foes/stoker-second";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { Rig } from "../../arena/creatures/rig";
import { poseUncoupled, STOKER_SECOND_BONES } from "./stoker-second";
import { JOINTS } from "./stoker-second-kit";

const { sweep, ends, seconds } = UNCOUPLED_TIMES.hookSweep;
const rig = new Rig(STOKER_SECOND_BONES);
/** A place on the shaft of its halberd, by its height while the halberd stands. */
const shaftAt = (t: number): ((high: number) => Vec3) => {
  rig.reset();
  poseUncoupled(rig, "hookSweep", t, { act: "hookSweep", t, time: t, seed: 1, way: 0, speed: { ahead: 0, left: 0 } });
  return (high) => rig.point("u_halberd", [JOINTS.halberd[0], high, JOINTS.halberd[2]]);
};
const BLADE = 4.05;
const every = (from: number, to: number, step: number): number[] => Array.from({ length: Math.floor((to - from) / step + 1e-6) + 1 }, (_, i) => from + i * step);

describe("the hook sweep of The Uncoupled Engine", () => {
  it("mows at the height of the hero, far out, on the side where it hurts", () => {
    for (const t of every(sweep, ends, 0.01)) {
      const [x, y, z] = shaftAt(t)(BLADE);
      expect(y, `height at ${t.toFixed(2)}`).toBeGreaterThan(0.9);
      expect(y, `height at ${t.toFixed(2)}`).toBeLessThan(1.6);
      expect(Math.hypot(x, z), `reach at ${t.toFixed(2)}`).toBeGreaterThan(2.7);
      expect(Math.abs(Math.atan2(x, z) - hookAngleAt(t)), `way at ${t.toFixed(2)}`).toBeLessThan(0.8);
    }
  });

  it("goes round its body and over the floor, and ends as it began", () => {
    for (const t of every(0, seconds, 0.05)) {
      const on = shaftAt(t);
      // Whatever strikes the floor lifts the body, and with it the places that can be shot.
      expect(rig.point("u_root", JOINTS.root)[1] - JOINTS.root[1], `lifted at ${t.toFixed(2)}`).toBeLessThan(0.02);
      const [cx, , cz] = rig.point("u_chest", JOINTS.chest);
      for (const high of every(0, BLADE, 0.05)) {
        const [x, y, z] = on(high);
        expect(y, `floor at ${t.toFixed(2)}`).toBeGreaterThan(-0.01);
        if (y > 1.9 && y < 3.4) expect(Math.hypot(x - cx, z - cz), `body at ${t.toFixed(2)}`).toBeGreaterThan(0.75);
      }
    }
    for (const t of [0, seconds]) shaftAt(t)(BLADE).forEach((v, i) => expect(v).toBeCloseTo([JOINTS.halberd[0], BLADE, JOINTS.halberd[2]][i]!, 1));
  });
});
