import { describe, expect, it } from "vitest";
import { createRig, pose } from "../../src/ui/campaign/town/pose";
import { strideLength } from "../../src/ui/campaign/town/steps";
import { BLADE } from "./acting";
import { createFooting, feetOf } from "./footing";

const DT = 1 / 60;

/** Poses him by hand as `bearing.ts` does, and tells where his feet were drawn. */
function stage() {
  const [rig, footing] = [createRig(), createFooting()];
  let [hips, stride] = [0, 0];
  return {
    footing, rig,
    draw(at: { x: number; z: number }, aim: number, speed: number, heading = aim) {
      const faces = footing.turn(rig.bones, at, aim, hips, speed < 0.35, DT) ?? heading;
      hips = faces - aim;
      stride = (stride + (speed * DT) / strideLength(speed)) % 1;
      pose(rig, { ...at, y: 0, heading: faces, scale: 1 }, { time: 0, speed, stride, look: { yaw: 0, nod: 0 }, talking: 0, rest: "hang" });
      footing.apply(rig.bones, rig.legs, faces, DT);
      return feetOf(rig.bones).map(({ at: p }) => p);
    },
    hips: () => hips,
  };
}

describe("his feet", () => {
  it("stay where they are while he aims a little to the side, and step round when he turns further", () => {
    const { draw, hips } = stage();
    for (let i = 0; i < 90; i++) draw({ x: 0, z: 0 }, 0, 0);
    const stood = draw({ x: 0, z: 0 }, 0, 0);
    for (let i = 0; i < 40; i++) for (const [k, p] of draw({ x: 0, z: 0 }, 0.3, 0).entries()) expect(p.distanceTo(stood[k]!)).toBeLessThan(1e-4);

    let last = draw({ x: 0, z: 0 }, 1.8, 0);
    let moved = 0;
    for (let i = 0; i < 120; i++) {
      const now = draw({ x: 0, z: 0 }, 1.8, 0);
      // One foot at a time, and only through the air.
      const going = now.filter((p, k) => Math.hypot(p.x - last[k]!.x, p.z - last[k]!.z) > 0.004);
      expect(going.length).toBeLessThan(2);
      moved += going.length;
      last = now;
    }
    expect(moved).toBeGreaterThan(8);
    expect(hips()).toBeCloseTo(-BLADE, 1);
  });

  it.each([["straight on", 0], ["half sideways", 0.6]])("do not slide while he runs %s, sets off and stops", (_, off) => {
    const { draw } = stage();
    let [z, speed] = [0, 0];
    let last = draw({ x: 0, z }, 0, 0);
    let slid = 0;
    for (let i = 0; i < 260; i++) {
      speed += ((i > 20 && i < 150 ? 4.8 : 0) - speed) * 0.2;
      z += speed * DT;
      const now = draw({ x: 0, z }, 0, speed, off);
      now.forEach((p, k) => {
        if (p.y < 0.095 && last[k]!.y < 0.095) slid += Math.hypot(p.x - last[k]!.x, p.z - last[k]!.z);
      });
      last = now;
    }
    expect(z).toBeGreaterThan(8);
    expect(slid).toBeLessThan(off ? 0.4 : 0.15);
  });
});
