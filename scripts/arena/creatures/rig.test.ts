import { describe, expect, it } from "vitest";
import { CREATURES } from ".";
import { cornersOf, type Moment, Rig, strike } from "./rig";

const moment = (act: string, t: number, more: Partial<Moment> = {}): Moment => ({ act, t, time: t, seed: 1, way: 0, speed: { ahead: 0, left: 0 }, ...more });

describe("a rig", () => {
  const rig = new Rig([{ name: "hip", at: [0.2, 1, 0] }, { name: "knee", parent: "hip", at: [0.25, 0.55, 0.1] }]);
  const end = [0.2, 0.1, 0] as const;

  it("brings the end of a limb to where it should be, with the knee on the side of the pole", () => {
    for (const target of [[0.3, 0.2, 0.3], [0.1, 0.4, -0.3], [0.7, 0.8, 0.2]] as const) {
      rig.reset();
      rig.reach("hip", "knee", end, target, [target[0], target[1] + 0.3, target[2] + 3]);
      rig.point("knee", end).forEach((v, i) => expect(v).toBeCloseTo(target[i]!, 4));
      expect(rig.point("knee", [0.25, 0.55, 0.1])[2]).toBeGreaterThan(Math.min(0, target[2]));
    }
  });

  it("does the same on a body that has turned and moved", () => {
    const carried = new Rig([{ name: "body", at: [0, 1, 0] }, { name: "hip", parent: "body", at: [0.2, 1, 0] }, { name: "knee", parent: "hip", at: [0.25, 0.55, 0.1] }]);
    carried.turn("body", 0.4, 0.9, -0.3).move("body", 0.1, 0.05, 0.2);
    carried.reach("hip", "knee", end, [0.4, 0.3, 0.3], [0.4, 0.8, 4]);
    carried.point("knee", end).forEach((v, i) => expect(v).toBeCloseTo([0.4, 0.3, 0.3][i]!, 4));
  });
});

describe.each(Object.entries(CREATURES))("%s", (_name, creature) => {
  it("has a shape whose every number is a number, in every act and between any two", () => {
    const rig = new Rig(creature.bones);
    const parts = creature.parts();
    const acts = Object.entries(creature.acts);
    for (const [act, { seconds }] of acts) {
      for (const [before] of acts) {
        for (const t of [0, 0.06, seconds / 2, seconds]) {
          strike(creature, rig, moment(act, t, { before: { act: before, t: 0.3 } }));
          for (const { points } of cornersOf(creature, rig, parts)) expect(points.every((p) => p.every(Number.isFinite))).toBe(true);
        }
      }
      const glow = creature.glow(act, seconds, moment(act, seconds));
      expect(Object.values(glow).every(Number.isFinite)).toBe(true);
    }
  });

  it("ends a round where the next one begins", () => {
    const rig = new Rig(creature.bones);
    const parts = creature.parts();
    for (const [act, { seconds, loops }] of Object.entries(creature.acts)) {
      if (!loops) continue;
      const at = (t: number) => {
        strike(creature, rig, moment(act, t, { time: 0 }));
        return cornersOf(creature, rig, parts).flatMap(({ points }) => points);
      };
      const [first, last] = [at(0), at(seconds)];
      const worst = Math.max(...first.map((p, i) => Math.hypot(p[0] - last[i]![0], p[1] - last[i]![1], p[2] - last[i]![2])));
      expect(worst, act).toBeLessThan(0.02);
    }
  });
});
