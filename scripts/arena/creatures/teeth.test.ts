import { describe, expect, it } from "vitest";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { cornersOf, type Moment, Rig, strike } from "./rig";
import { STRIDE, teeth } from "./teeth";
import { LEGS } from "./teeth-shape";

const rig = new Rig(teeth.bones);
const parts = teeth.parts();
const pose = (act: string, t: number, more: Partial<Moment> = {}): Rig => {
  strike(teeth, rig, { act, t, time: t, seed: 0, way: 0, speed: { ahead: 0, left: 0 }, ...more });
  return rig;
};
const tips = (): Vec3[] => LEGS.map(({ name, foot }) => rig.point(`knee${name}`, foot));
const points = (): Vec3[] => cornersOf(teeth, rig, parts).flatMap((own) => own.points);
const low = (): number => points().reduce((least, p) => Math.min(least, p[1]), Infinity);
const high = (): number => points().reduce((most, p) => Math.max(most, p[1]), -Infinity);

describe("the Teeth", () => {
  it("has the size, the six legs and the seconds that the fight counts on", () => {
    rig.reset();
    expect(high()).toBeCloseTo(0.75, 2);
    const jaws = cornersOf(teeth, rig, parts.filter(({ bone }) => /^(cap|lower$)/.test(bone))).flatMap((own) => own.points.map((p) => p[0]));
    expect(Math.max(...jaws) - Math.min(...jaws)).toBeCloseTo(0.61, 1);
    expect(LEGS.map(({ side }) => side)).toEqual([1, 1, 1, -1, -1, -1]);
    expect(Object.fromEntries(Object.entries(teeth.acts).map(([name, { seconds }]) => [name, seconds]))).toEqual({
      idle: 1.8, scuttle: 0.4, rise: 0.7, windup: 0.4, leap: 0.35, bite: 0.3, rest: 0.5, flinch: 0.16, flip: 0.9, stagger: 0.7, death: 0.9,
    });
  });

  it("runs without sliding, ahead and sideways, with three feet down", () => {
    for (const [ahead, left] of [[3.8, 0], [0, 3.8], [-2, 1.5]] as const) {
      const pace = Math.hypot(ahead, left);
      const at = (way: number): Vec3[] => {
        pose("scuttle", (way / pace) % 0.4, { way, time: way / pace, seed: 3, speed: { ahead, left } });
        return tips();
      };
      const by = 0.004;
      let [steps, held] = [0, 0];
      for (let way = 0; way < STRIDE * 2; way += 0.013) {
        const [now, next] = [at(way), at(way + by)];
        const down = now.map((p, i) => p[1] < 0.001 && next[i]![1] < 0.001);
        steps++;
        if (down.filter(Boolean).length >= 3) held++;
        now.forEach((p, i) => {
          if (!down[i]) return;
          expect(next[i]![0] - p[0] + (by * left) / pace).toBeCloseTo(0, 3);
          expect(next[i]![2] - p[2] + (by * ahead) / pace).toBeCloseTo(0, 3);
        });
      }
      // Only at the moment when one three hands over to the other may there be fewer.
      expect(held / steps).toBeGreaterThan(0.9);
    }
  });

  it("keeps its feet where they are while it stands, crouches, bites or is hit", () => {
    for (const [act, from] of [["idle", 0], ["windup", 0.16], ["bite", 0], ["flinch", 0]] as const) {
      pose(act, from);
      const first = tips();
      for (let t = from; t <= teeth.acts[act]!.seconds; t += 0.01) {
        pose(act, t);
        tips().forEach((p, i) => p[1] < 0.001 && first[i]![1] < 0.001 && expect(Math.hypot(p[0] - first[i]![0], p[2] - first[i]![2]), `${act} ${t}`).toBeLessThan(0.005));
      }
    }
  });

  it("does not slide while it climbs out, and no knee turns over from one frame to the next", () => {
    const knees = (): Vec3[] => LEGS.map(({ name, knee }) => rig.point(`knee${name}`, knee));
    for (const [act, most] of [["rise", 0.3], ["windup", 0.12], ["leap", 0.2], ["bite", 0.12], ["rest", 0.12], ["stagger", 0.15]] as const) {
      for (const seed of [0, 1, 4]) {
        let before: { feet: Vec3[]; knees: Vec3[] } | undefined;
        for (let i = 0; i <= teeth.acts[act]!.seconds * 60; i++) {
          pose(act, i / 60, { seed });
          const now = { feet: tips(), knees: knees() };
          now.knees.forEach((p, n) => before && expect(Math.hypot(...p.map((v, k) => v - before!.knees[n]![k]!)), `${act} ${i} ${seed}`).toBeLessThan(most));
          if (act === "rise") {
            now.feet.forEach(([x, y, z], n) => {
              const last = before?.feet[n];
              if (last && Math.abs(y) < 0.001 && Math.abs(last[1]) < 0.001) expect(Math.hypot(x - last[0], z - last[2]), `${i} ${seed}`).toBeLessThan(0.002);
            });
          }
          before = now;
        }
      }
    }
  });

  it("never goes through the floor, except when it comes out of it", () => {
    for (const [act, { seconds }] of Object.entries(teeth.acts)) {
      if (act === "rise") continue;
      for (const seed of [0, 1, 4]) {
        for (let i = 0; i <= 40; i++) {
          const t = (seconds * i) / 40;
          pose(act, t, { seed, ...(act === "scuttle" && { way: t * 3.8, speed: { ahead: 3.8, left: 0 } }) });
          expect(low(), `${act} ${t} ${seed}`).toBeGreaterThan(-0.02);
        }
      }
    }
  });

  it("starts each act where the one before it ended", () => {
    const joints = (): Vec3[] => teeth.bones.filter(({ name }) => !/^chip/.test(name)).map(({ name, at }) => rig.point(name, at));
    const [still, end] = [{ time: 0 }, (act: string) => teeth.acts[act]!.seconds];
    for (const [a, b] of [["rise", "idle"], ["windup", "leap"], ["leap", "bite"], ["bite", "rest"], ["rest", "idle"], ["flinch", "idle"], ["flip", "idle"], ["stagger", "idle"]] as const) {
      pose(a, end(a), still);
      const last = joints();
      pose(b, 0, still);
      const worst = Math.max(...joints().map((p, i) => Math.hypot(...p.map((v, k) => v - last[i]![k]!))));
      expect(worst, `${a} to ${b}`).toBeLessThan(0.07);
    }
  });

  it("warns with low hips and a mouth as wide as it goes, and leaps half a metre up", () => {
    const gap = (): number => rig.point("upperL0", [0, 0.5, 0.27])[1] - rig.point("lowerL0", [0, 0.5, 0.25])[1];
    pose("idle", 0);
    const [shut, hip] = [gap(), rig.point("body", [0, 0.42, 0])[1]];
    pose("windup", 0.4);
    expect(gap()).toBeGreaterThan(shut + 0.35);
    expect(rig.point("body", [0, 0.42, 0])[1]).toBeLessThan(hip - 0.1);
    expect(teeth.glow("windup", 0.4, { act: "windup", t: 0.4, time: 0.4, seed: 0, way: 0, speed: { ahead: 0, left: 0 } }).threat).toBeGreaterThan(1.5);
    pose("leap", 0.175);
    expect(rig.point("body", [0, 0.42, 0])[1]).toBeCloseTo(0.92, 1);
    expect(low()).toBeGreaterThan(0.25);
  });

  it("lies on its back with its legs in the air, and falls into more than eight loose teeth", () => {
    pose("flip", 0.4);
    expect(tips().every((p) => p[1] > 0.35)).toBe(true);
    pose("death", 0.7);
    const loose = teeth.bones.filter(({ name }) => /^(upper|lower)[LR]/.test(name)).map(({ name, at }) => rig.point(name, at));
    expect(loose.length).toBeGreaterThanOrEqual(8);
    expect(loose.every((p) => p[1] < 0.25)).toBe(true);
  });
});
