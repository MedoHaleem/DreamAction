import { Matrix4, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { clock, sweepHeading } from "./clock";
import { HANDS, JOINT, MIDDLE, PIVOT, TIP } from "./clock-shape";
import { cornersOf, type Moment, Rig, strike } from "./rig";

const rig = new Rig(clock.bones);
const parts = clock.parts();
const at = (act: string, t: number, more: Partial<Moment> = {}): void => strike(clock, rig, { act, t, time: t + 3.3, seed: 2, way: 0, speed: { ahead: 0, left: 0 }, ...more });
const lowest = (): [cm: number, bone: string] => cornersOf(clock, rig, parts).reduce<[number, string]>((low, { part, points }) => {
  const y = Math.min(...points.map((p) => p[1])) * 100;
  return y < low[0] ? [y, part.bone] : low;
}, [Infinity, ""]);
const steps = (seconds: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => (seconds * i) / n);

describe("the clock", () => {
  it("stays within its triangles", () => expect(parts.reduce((sum, { mesh }) => sum + mesh.triangles, 0)).toBeLessThanOrEqual(3000));

  it.each(Object.keys(clock.acts).filter((act) => act !== "rise"))("goes nowhere below the floor in %s", (act) => {
    for (const t of steps(clock.acts[act]!.seconds, 40)) {
      at(act, t);
      const [low, bone] = lowest();
      expect(low, `${bone} at ${t}`).toBeGreaterThan(-2);
    }
  });

  it("goes nowhere below the floor between one act and the next", () => {
    for (const before of Object.keys(clock.acts)) for (const act of Object.keys(clock.acts)) {
      if ([before, act].includes("rise") || before === "death") continue;
      for (const t of steps(0.7, 7)) {
        at(act, t, { before: { act: before, t: clock.acts[before]!.seconds } });
        const [low, bone] = lowest();
        expect(low, `${bone}, ${before} to ${act} at ${t}`).toBeGreaterThan(-2);
      }
    }
  }, 60_000);

  it("keeps the scythe on its rod in every act", () => {
    for (const [act, { seconds }] of Object.entries(clock.acts)) for (const t of steps(seconds, 20)) {
      at(act, t, { before: { act: "stuck", t: 2 } });
      if (t < 0.12) continue;
      const [end, joint] = [rig.point("rod", JOINT), rig.point("blade", JOINT)];
      expect(Math.hypot(...end.map((v, i) => v - joint[i]!)), `${act} at ${t}`).toBeLessThan(0.01);
    }
  });

  it("mows low from its left to its right, through what stands in front of it", () => {
    const seen = steps(0.5, 50).map((t) => {
      at("swing", t);
      return { t, joint: rig.point("blade", JOINT), tip: rig.point("tip", TIP) };
    });
    expect(seen[0]!.joint[0]).toBeGreaterThan(2);
    expect(seen.at(-1)!.joint[0]).toBeLessThan(-2);
    const front = seen.filter(({ joint }) => joint[2] > 0.5);
    expect(front.length).toBeGreaterThan(5);
    for (const { joint, tip } of front) for (const [, y] of [joint, tip]) {
      expect(y).toBeGreaterThan(0.2);
      expect(y).toBeLessThan(0.6);
    }
  });

  it("does not move the stuck blade while the clock pulls at it", () => {
    at("stuck", 0.2);
    const [joint, tip] = [rig.point("blade", JOINT), rig.point("blade", TIP)];
    const bodies = new Set<string>();
    for (const t of steps(3.2, 32).filter((t) => t >= 0.2)) {
      at("stuck", t);
      rig.point("blade", JOINT).forEach((v, i) => expect(v).toBeCloseTo(joint[i]!, 4));
      rig.point("blade", TIP).forEach((v, i) => expect(v).toBeCloseTo(tip[i]!, 4));
      bodies.add(rig.point("body", [0, MIDDLE, 0]).map((v) => v.toFixed(1)).join());
    }
    expect(bodies.size).toBeGreaterThan(2);
  });

  it("sweeps both hands six metres out at a height that hits, where the rules expect them", () => {
    for (const t of steps(6, 24)) {
      at("flat", t);
      expect(rig.point("body", [0, MIDDLE, 0])[1]).toBeCloseTo(1.1, 1);
      for (const which of ["long", "short"] as const) {
        const bone = `${which} hand`;
        const z = clock.bones[rig.at(bone)]!.at[2];
        const point = rig.point(bone, [0, MIDDLE + HANDS[which], z]);
        expect(Math.hypot(point[0], point[2])).toBeGreaterThan(5.8);
        const turn = Math.atan2(point[0], point[2]) - sweepHeading(which, t);
        expect(Math.abs(Math.sin(turn / 2))).toBeLessThan(0.02);
        for (const share of [0.6, 1]) {
          const y = rig.point(bone, [0, MIDDLE + HANDS[which] * share, z])[1];
          expect(y).toBeGreaterThan(0.75);
          expect(y).toBeLessThan(1.3);
        }
      }
    }
  });

  it("bares the heart in front of everything while it is stunned", () => {
    at("stunned", 2);
    const front = (bone: string, z: number): number => rig.point(bone, [0, MIDDLE, z])[2];
    expect(front("heart", 0.36)).toBeGreaterThan(front("inner", 0.4) + 0.3);
    expect(front("heart", 0.36)).toBeGreaterThan(front("long hand", 0.89) + 0.3);
    expect(rig.point("body", PIVOT)[1]).toBeLessThan(3);
  });

  it("swings its rod behind the rings and never through them", () => {
    for (const act of ["idle", "windup", "swing", "stuck", "spit", "turnback", "stunned"]) for (const t of steps(clock.acts[act]!.seconds, 40)) {
      at(act, t);
      const dial = rig.world("body", new Matrix4()).invert();
      const [hook, joint] = [PIVOT, JOINT].map((p) => new Vector3(...rig.point("rod", p)));
      for (const k of steps(1, 20)) {
        const p = hook!.clone().lerp(joint!, k).applyMatrix4(dial);
        if (Math.hypot(p.x, p.y) < 2.5) expect(p.z, `${act} at ${t}`).toBeLessThan(-0.22);
      }
    }
  });

  it("lets no cloth, and no hand after the whirl, jump from one frame to the next", () => {
    const watched = (): number[][] => cornersOf(clock, rig, parts).filter(({ part }) => /cloth|ribbon/.test(part.bone)).map(({ points }) => points.flat());
    for (const [before, act] of [["flat", "idle"], ["swing", "stuck"], ["idle", "stunned"], ["idle", "flat"], ["turnback", "flat"], ["turnback", "idle"]] as const) {
      let last: { cloth: number[][]; hand: readonly number[] } | undefined;
      for (let i = 0; i <= 50; i++) {
        at(act, i / 60, { time: 5 + i / 60, before: { act: before, t: clock.acts[before]!.seconds } });
        const now = { cloth: watched(), hand: rig.point("long hand", [0, MIDDLE + HANDS.long, 0.89]) };
        const was = last;
        if (was) {
          const far = Math.max(...now.cloth.flatMap((part, n) => part.map((v, k) => Math.abs(v - was.cloth[n]![k]!))));
          expect(far, `cloth, ${before} to ${act}, frame ${i}`).toBeLessThan(0.9);
          expect(Math.hypot(...now.hand.map((v, k) => v - was.hand[k]!)), `hand, ${before} to ${act}, frame ${i}`).toBeLessThan(1);
        }
        last = now;
      }
    }
  });

  it("shows its blue crown only while time runs backwards", () => {
    const wide = (act: string): number => {
      at(act, 1);
      const { points } = cornersOf(clock, rig, parts).find(({ part }) => part.bone === "crown")!;
      const middle = rig.point("body", [0, MIDDLE, 0]);
      return Math.max(...points.map((p) => Math.hypot(...p.map((v, i) => v - middle[i]!))));
    };
    expect(wide("turnback")).toBeGreaterThan(2.8);
    expect(wide("idle")).toBeLessThan(0.5);
  });
});
