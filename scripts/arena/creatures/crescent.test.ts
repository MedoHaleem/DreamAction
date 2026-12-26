import { describe, expect, it } from "vitest";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { crescent } from "./crescent";
import { cornersOf, type Moment, Rig, strike } from "./rig";

const moment = (act: string, t: number, before?: Moment["before"]): Moment => ({
  act, t, time: 0, seed: 1, way: 0, speed: { ahead: 0, left: 0 }, ...(before && { before }),
});
const rig = new Rig(crescent.bones);
const parts = crescent.parts();

const pointsAt = (m: Moment, bone?: string): Vec3[] => {
  strike(crescent, rig, m);
  return cornersOf(crescent, rig, parts).filter(({ part }) => !bone || part.bone === bone).flatMap(({ points }) => points);
};

const apart = (a: readonly Vec3[], b: readonly Vec3[]): number =>
  Math.max(...a.map((p) => Math.min(...b.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])))));

const centerOf = (pts: readonly Vec3[]): Vec3 =>
  [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k]!, 0) / pts.length) as unknown as Vec3;

describe("the Crescent", () => {
  it("lies in the hand at realistic scattergun scale, with symmetric twin barrels and grip neck at the palm", () => {
    const points = pointsAt(moment("idle", 0));
    const minAlong = Math.min(...points.map((p) => p[1]));
    const maxAlong = Math.max(...points.map((p) => p[1]));
    const length = maxAlong - minAlong;
    expect(length).toBeGreaterThanOrEqual(0.58);
    expect(length).toBeLessThanOrEqual(0.66);
    expect(maxAlong).toBeCloseTo(0.3805, 3);
    // Crescent horns are symmetric about MID = -1.2 cm and centered vertically around the barrel axis (5.65 cm).
    const horns = points.filter((p) => p[1] > 0.34);
    expect((Math.min(...horns.map((p) => p[2])) + Math.max(...horns.map((p) => p[2]))) / 2).toBeCloseTo(-0.012, 3);
    expect((Math.min(...horns.map((p) => p[0])) + Math.max(...horns.map((p) => p[0]))) / 2).toBeCloseTo(0.056, 2);
    // The pistol-grip neck behind the trigger fits cleanly inside the banisher's right hand.
    const grip = points.filter(([up, along]) => along < -0.025 && along > -0.09 && up < 0.02);
    expect(grip.length).toBeGreaterThan(0);
    for (const p of grip) expect(Math.abs(p[2] + 0.012)).toBeLessThanOrEqual(0.0175);
  });

  it("stays within the 450 to 1200 triangle budget", () => {
    const triangles = parts.reduce((sum, { mesh }) => sum + mesh.triangles, 0);
    expect(triangles).toBeGreaterThanOrEqual(450);
    expect(triangles).toBeLessThanOrEqual(1200);
  });

  it("looks like idle again at the end of every act, and glows like it", () => {
    const rest = pointsAt(moment("idle", 0));
    const restGlow = crescent.glow("idle", 0, moment("idle", 0)).weak;
    for (const [act, { seconds, loops }] of Object.entries(crescent.acts)) {
      if (loops) continue;
      const m = moment(act, seconds);
      expect(apart(pointsAt(m), rest), act).toBeLessThan(0.001);
      expect(crescent.glow(act, seconds, m).weak, act).toBeCloseTo(restGlow, 2);
    }
  });

  it("breaks open downward during reload clear of the standing breechblock, then snaps shut", () => {
    const open = pointsAt(moment("reload", 0.5), "barrel");
    // Standing breech face sits at along = 0.111 m; every barrel/forend vertex must swing strictly forward of it.
    expect(Math.min(...open.map((p) => p[1]))).toBeGreaterThan(0.111);
    // Muzzle end dips well downward while open.
    expect(Math.min(...open.map((p) => p[0]))).toBeLessThan(-0.10);
    // Chamber mouths at breech swing well clear of the breech face (opening gap > 2.5 cm).
    strike(crescent, rig, moment("reload", 0.5));
    const chamberMouth = rig.point("barrel", [0.0565, 0.112, -0.012]);
    expect(chamberMouth[1]).toBeGreaterThan(0.14);
    // Closed cleanly before opening and after lock-in.
    for (const t of [0.02, 1.15]) {
      const closed = pointsAt(moment("reload", t), "barrel");
      expect(Math.max(...closed.map((p) => p[1])), `${t}`).toBeCloseTo(0.3805, 3);
    }
  });

  it("loads two starlight shells one after the other into the left and right chambers", () => {
    // Hidden while breaking open before shell 0 leaves.
    for (const bone of ["shell0", "shell1"] as const) {
      const pts = pointsAt(moment("reload", 0.3), bone);
      const span = Math.max(...pts.map((p) => p[1])) - Math.min(...pts.map((p) => p[1]));
      expect(span, bone).toBeLessThan(0.002);
    }
    // Shell 0 is in flight while shell 1 hasn't left yet.
    const flying0 = centerOf(pointsAt(moment("reload", 0.42), "shell0"));
    strike(crescent, rig, moment("reload", 0.42));
    const chamber0AtFly = rig.point("barrel", [0.0565, 0.136, -0.012 + 0.0215]);
    expect(Math.hypot(flying0[0] - chamber0AtFly[0], flying0[1] - chamber0AtFly[1], flying0[2] - chamber0AtFly[2])).toBeGreaterThan(0.03);

    // Once seated, shell 0 sits cleanly in the left chamber and shell 1 in the right chamber of the open barrel.
    for (const [i, t] of [[0, 0.55], [1, 0.85]] as const) {
      const seat = centerOf(pointsAt(moment("reload", t), `shell${i}`));
      strike(crescent, rig, moment("reload", t));
      const expected = rig.point("barrel", [0.0565, 0.136, -0.012 + (i === 0 ? 0.0215 : -0.0215)]);
      expect(Math.hypot(seat[0] - expected[0], seat[1] - expected[1], seat[2] - expected[2]), `shell${i}`).toBeLessThan(0.005);
    }
  });

  it("dims while open, steps up per shell, flares on lock-in and firing, and is dim when empty", () => {
    const light = (act: string, t: number): number => crescent.glow(act, t, moment(act, t)).weak;
    const idle = light("idle", 0);
    const open = light("reload", 0.3);
    const one = light("reload", 0.58);
    const two = light("reload", 0.86);
    const lock = light("reload", 1.09);
    expect(open).toBeLessThan(0.3);
    expect(one).toBeGreaterThan(open + 0.15);
    expect(two).toBeGreaterThan(one + 0.15);
    expect(lock).toBeGreaterThan(idle * 1.8);
    expect(light("fire", 0)).toBeGreaterThan(idle * 2);
    expect(light("empty", 0.1)).toBeLessThan(0.2);
  });

  it("bursts with twin golden muzzle flashes on frame 1 of fire and retracts cleanly into the bores", () => {
    for (const [i, sign] of [[0, 1], [1, -1]] as const) {
      const left = -0.012 + sign * 0.0215;
      const spread = (t: number): { maxAlong: number; wide: number } => {
        const pts = pointsAt(moment("fire", t, { act: "idle", t: 1 }), `burst${i}`);
        return {
          maxAlong: Math.max(...pts.map((p) => p[1])),
          wide: Math.max(...pts.map((p) => Math.hypot(p[0] - 0.0565, p[2] - left))),
        };
      };
      for (const t of [1 / 60, 2 / 60]) {
        const s = spread(t);
        expect(s.maxAlong, `burst${i} @ ${t}`).toBeGreaterThan(0.36);
        expect(s.wide, `burst${i} @ ${t}`).toBeGreaterThan(0.05);
      }
      const after = spread(0.18);
      expect(after.maxAlong, `burst${i} retracted`).toBeLessThan(0.305);
      expect(after.wide, `burst${i} retracted`).toBeLessThan(0.012);
    }
  });
});
