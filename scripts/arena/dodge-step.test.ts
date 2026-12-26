import { Matrix4, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { DODGE_ENDS, dodgeSpeed } from "../../src/arena/banisher";
import { createRig, pose, strideLength } from "../../src/ui/campaign/town/pose";
import { BONES, JOINT } from "../../src/ui/campaign/town/skeleton";
import { createDodgeStep, STEPS, stillToGo, type Way } from "./dodge-step";

const DT = 1 / 120;
const WAYS = { back: [0, -1], left: [1, 0], right: [-1, 0] } as const;
const SOLES = (["footL", "footR"] as const).map((bone, i) => ({ bone, points: [-0.07, 0.135, 0.2].map((z) => new Vector3(i ? -JOINT.ankle[0] : JOINT.ankle[0], 0, JOINT.ankle[2] + z)) }));

/** A whole dodge out of one pose: every bone and sole at every moment, and where his middle is. */
function dodge(way: Way, speed: number, stride: number, after = 0) {
  const rig = createRig();
  const step = createDodgeStep();
  const [dx, dz] = WAYS[way];
  const at = { x: 0, z: 0 };
  let u = stride;
  const stand = (v: number): void => pose(rig, { ...at, y: 0, heading: 0, scale: 1 }, { time: 3, speed: v, stride: u, rest: "hang", look: { yaw: 0, nod: 0 }, talking: 0 });
  stand(speed);
  const frames: { t: number; x: number; z: number; soles: Vector3[][]; joints: Vector3[] }[] = [];
  const note = (t: number): void => {
    const matrix = (bone: string): Matrix4 => new Matrix4().fromArray(rig.bones, BONES.indexOf(bone as (typeof BONES)[number]) * 16);
    const joints = Array.from({ length: 6 }, (_, i) => new Vector3().fromArray(rig.legs, i * 3));
    frames.push({ t, ...at, soles: SOLES.map(({ bone, points }) => points.map((p) => p.clone().applyMatrix4(matrix(bone)))), joints });
  };
  note(0);
  step.begin(rig.bones, way, dx, dz);
  for (let i = 1; step.active; i++) {
    const t = i * DT;
    const v = t <= DODGE_ENDS ? dodgeSpeed(t - DT / 2) : after;
    at.x += dx * v * DT;
    at.z += dz * v * DT;
    u = (u + (after * DT) / strideLength(after || 1)) % 1;
    stand(t <= DODGE_ENDS ? speed * 2 ** (-t / 0.035) : after); // as `bearing.ts` lets his legs come to a stand
    step.apply(rig.bones, rig.legs, { ...at, yaw: 0 }, DT);
    note(t);
  }
  return frames;
}

describe("the dodge", () => {
  it("covers a long step, and is planned to the centimetre", () => {
    expect(stillToGo(0)).toBeGreaterThan(2.5);
    expect(stillToGo(0)).toBeLessThan(2.7);
    expect(stillToGo(DODGE_ENDS)).toBe(0);
    for (const way of ["back", "left", "right"] as const) expect(Math.hypot(dodge(way, 0, 0).at(-1)!.x, dodge(way, 0, 0).at(-1)!.z)).toBeCloseTo(stillToGo(0), 1);
  });

  for (const way of ["back", "left", "right"] as const) {
    it.each([[0, 0], [2.6, 0.2], [4.8, 0], [4.8, 0.25], [4.8, 0.5], [4.8, 0.8]])(`${way} plants its feet, out of ${"%d"} m/s at stride ${"%d"}`, (speed, stride) => {
      const frames = dodge(way, speed, stride);
      const lead = way === "left" ? 0 : 1;
      frames.forEach(({ t, soles, joints }, i) => {
        for (const point of soles.flat()) expect(point.y, `sole at ${t}`).toBeGreaterThan(-0.012);
        if (i === 0) return;
        const before = frames[i - 1]!;
        // A foot that has landed stays: its ball does not move over the ground.
        soles.forEach((points, foot) => {
          const down = foot === lead ? STEPS.reach[way] : STEPS.close;
          const slid = Math.hypot(points[1]!.x - before.soles[foot]![1]!.x, points[1]!.z - before.soles[foot]![1]!.z);
          if (before.t > down + DT) expect(slid, `foot ${foot} at ${t}`).toBeLessThan(0.004);
        });
        // Nothing jumps, seen from his own middle.
        joints.forEach((p, k) => expect(Math.hypot(p.x - frames[i]!.x - before.joints[k]!.x + before.x, p.y - before.joints[k]!.y, p.z - frames[i]!.z - before.joints[k]!.z + before.z), `joint ${k} at ${t}`).toBeLessThan(0.16));
        // Legs keep their length, and the feet their distance.
        for (const from of [0, 3]) expect(joints[from]!.distanceTo(joints[from + 1]!)).toBeCloseTo(0.435, 2);
        expect(joints[2]!.distanceTo(joints[5]!), `feet at ${t}`).toBeGreaterThan(0.075); // one shoe is about 9 cm wide; they pass at different heights
      });
    });
  }
});
