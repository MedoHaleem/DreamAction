import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { nightlight, NIGHTLIGHT_MUZZLE, NIGHTLIGHT_SUPPORT } from "./nightlight";
import { cornersOf, type Moment, Rig, strike } from "./rig";

const moment = (act: string, t: number, before?: Moment["before"]): Moment => ({
  act, t, time: 0, seed: 1, way: 0, speed: { ahead: 0, left: 0 }, ...(before && { before }),
});
const rig = new Rig(nightlight.bones);
const parts = nightlight.parts();

const pointsAt = (m: Moment, bone?: string): Vec3[] => {
  strike(nightlight, rig, m);
  return cornersOf(nightlight, rig, parts).filter(({ part }) => !bone || part.bone === bone).flatMap(({ points }) => points);
};

/** Max nearest-neighbour distance from pose `a` to pose `b` (a 6-sided drum turned by sixths matches seamlessly). */
const apart = (a: readonly Vec3[], b: readonly Vec3[]): number =>
  Math.max(...a.map((p) => Math.min(...b.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])))));

const centerOf = (pts: readonly Vec3[]): Vec3 =>
  [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k]!, 0) / pts.length) as unknown as Vec3;

/** Signed rotation of the lantern drum around the barrel (+y) axis, in radians. */
const drumAngle = (m: Moment): number => {
  strike(nightlight, rig, m);
  const { y, w } = rig.turns[rig.at("drum")]!;
  return 2 * Math.atan2(y, w);
};

describe("the Nightlight", () => {
  it("matches parts.json dimensions to 1 cm, aligns muzzle/support exports, and clears the right-hand grip", () => {
    const spec = JSON.parse(readFileSync("docs/arena/reference/views/nightlight/parts.json", "utf8")) as {
      size: { along: number; up: number; left: number };
    };
    const points = pointsAt(moment("idle", 0));
    const span = (axis: 0 | 1 | 2): number =>
      (Math.max(...points.map((p) => p[axis])) - Math.min(...points.map((p) => p[axis]))) * 100;

    expect(Math.abs(span(1) - spec.size.along)).toBeLessThanOrEqual(1);
    expect(Math.abs(span(0) - spec.size.up)).toBeLessThanOrEqual(1);
    expect(Math.abs(span(2) - spec.size.left)).toBeLessThanOrEqual(1);
    // Compact carbine length sits cleanly in the 50-56 cm range.
    expect(span(1)).toBeGreaterThanOrEqual(50);
    expect(span(1)).toBeLessThanOrEqual(56);

    // Muzzle export matches the front lip of the flared octagonal projector barrel.
    const maxAlong = Math.max(...points.map((p) => p[1]));
    expect(maxAlong).toBeCloseTo(NIGHTLIGHT_MUZZLE[1], 3);
    const muzzleRing = points.filter((p) => p[1] > maxAlong - 0.001);
    expect((Math.min(...muzzleRing.map((p) => p[0])) + Math.max(...muzzleRing.map((p) => p[0]))) / 2).toBeCloseTo(NIGHTLIGHT_MUZZLE[0], 3);
    expect((Math.min(...muzzleRing.map((p) => p[2])) + Math.max(...muzzleRing.map((p) => p[2]))) / 2).toBeCloseTo(NIGHTLIGHT_MUZZLE[2], 3);

    // Forend left-hand support sits cleanly on the underside of the forend along the centerline.
    expect(NIGHTLIGHT_SUPPORT[2]).toBeCloseTo(-0.012, 4);
    const forendAtSupport = points.filter(([, along]) => Math.abs(along - NIGHTLIGHT_SUPPORT[1]) < 0.025);
    expect(Math.min(...forendAtSupport.map((p) => p[0]))).toBeCloseTo(NIGHTLIGHT_SUPPORT[0], 2);

    // Pistol-grip neck fits cleanly inside the banisher's right hand at (0,0,0), with trigger in the finger zone.
    const grip = points.filter(([up, along]) => along < -0.025 && along > -0.09 && up < 0.02);
    expect(grip.length).toBeGreaterThan(0);
    for (const p of grip) expect(Math.abs(p[2] + 0.012)).toBeLessThanOrEqual(0.0175);
    const triggerPts = pointsAt(moment("idle", 0), "trigger");
    expect(Math.min(...triggerPts.map((p) => p[1]))).toBeGreaterThanOrEqual(0.001);
    expect(Math.max(...triggerPts.map((p) => p[1]))).toBeLessThanOrEqual(0.02);
    expect(Math.min(...triggerPts.map((p) => p[0]))).toBeGreaterThanOrEqual(-0.017);
    expect(Math.max(...triggerPts.map((p) => p[0]))).toBeLessThanOrEqual(0.008);
  });

  it("stays strictly within the 450 to 1200 triangle budget", () => {
    const triangles = parts.reduce((sum, { mesh }) => sum + mesh.triangles, 0);
    expect(triangles).toBeGreaterThanOrEqual(450);
    expect(triangles).toBeLessThanOrEqual(1200);
  });

  it("returns cleanly to idle pose and glow at the end of every non-looping act", () => {
    const rest = pointsAt(moment("idle", 0));
    const restGlow = nightlight.glow("idle", 0, moment("idle", 0)).weak;
    for (const [act, { seconds, loops }] of Object.entries(nightlight.acts)) {
      if (loops) continue;
      const m = moment(act, seconds);
      expect(apart(pointsAt(m), rest), act).toBeLessThan(0.001);
      expect(nightlight.glow(act, seconds, m).weak, act).toBeCloseTo(restGlow, 2);
    }
  });

  it("spins the 6-sided shade drum rapidly during fire without unwinding across BLEND", () => {
    expect(drumAngle(moment("fire", 0.08))).toBeGreaterThan(Math.PI / 2);
    expect(drumAngle(moment("fire", nightlight.acts.fire!.seconds))).toBeCloseTo((2 * Math.PI) / 3, 4);
    for (const [act, before] of [["idle", 0.16], ["fire", 0.16], ["reload", 0.16]] as const) {
      for (let t = 0; t <= 0.12; t += 0.02) {
        expect(drumAngle(moment(act, t, { act: "fire", t: before })), `${act} ${t}`).toBeGreaterThan((2 * Math.PI) / 3 - 0.06);
      }
    }
  });

  it("flips the hinged top hood open clear of receiver/drum and drops a fresh glowing bulb into the core during reload", () => {
    const hoodOpen = pointsAt(moment("reload", 0.6), "hood");
    // Receiver top sits at up <= 0.086 m and drum top at up <= 0.0885 m; open hood lifts strictly clear above both.
    expect(Math.min(...hoodOpen.map((p) => p[0]))).toBeGreaterThan(0.0885);
    expect(Math.max(...hoodOpen.map((p) => p[0]))).toBeGreaterThan(0.16);
    // Hood is shut cleanly before opening and after latching.
    for (const t of [0.02, 1.2]) {
      const closed = pointsAt(moment("reload", t), "hood");
      expect(Math.max(...closed.map((p) => p[0])), `hood @ ${t}`).toBeCloseTo(0.102, 3);
    }

    // Old bulb clears out while open, fresh bulb drops from well above, then seats cleanly in the lantern core.
    const emptyBulb = pointsAt(moment("reload", 0.44), "bulb");
    const emptySpan = Math.max(...emptyBulb.map((p) => p[1])) - Math.min(...emptyBulb.map((p) => p[1]));
    expect(emptySpan).toBeLessThan(0.002);

    const dropping = centerOf(pointsAt(moment("reload", 0.64), "bulb"));
    expect(dropping[0]).toBeGreaterThan(0.085);

    const restBulb = centerOf(pointsAt(moment("idle", 0), "bulb"));
    const seated = centerOf(pointsAt(moment("reload", 0.94), "bulb"));
    expect(Math.hypot(seated[0] - restBulb[0], seated[1] - restBulb[1], seated[2] - restBulb[2])).toBeLessThan(0.003);
  });

  it("flares the starlight muzzle burst on frame 1 of fire and retracts cleanly into the bore", () => {
    const spread = (t: number): { maxAlong: number; wide: number } => {
      const pts = pointsAt(moment("fire", t, { act: "idle", t: 1 }), "burst");
      return {
        maxAlong: Math.max(...pts.map((p) => p[1])),
        wide: Math.max(...pts.map((p) => Math.hypot(p[0] - NIGHTLIGHT_MUZZLE[0], p[2] - NIGHTLIGHT_MUZZLE[2]))),
      };
    };
    for (const t of [1 / 60, 2 / 60]) {
      const s = spread(t);
      expect(s.maxAlong, `burst @ ${t}`).toBeGreaterThan(NIGHTLIGHT_MUZZLE[1] + 0.02);
      expect(s.wide, `burst @ ${t}`).toBeGreaterThan(0.05);
    }
    const retracted = spread(0.13);
    expect(retracted.maxAlong).toBeLessThan(0.32);
    expect(retracted.wide).toBeLessThan(0.012);
  });

  it("follows the starlight glow curve across idle, reload, fire, and empty", () => {
    const light = (act: string, t: number): number => nightlight.glow(act, t, moment(act, t)).weak;
    const idle = light("idle", 0);
    const open = light("reload", 0.4);
    const dropping = light("reload", 0.72);
    const seated = light("reload", 0.9);
    const latch = light("reload", 1.15);

    expect(open).toBeLessThan(0.25);
    expect(dropping).toBeGreaterThan(open + 0.2);
    expect(seated).toBeGreaterThan(dropping + 0.2);
    expect(latch).toBeGreaterThan(idle * 1.8);
    expect(light("fire", 0)).toBeGreaterThan(idle * 2.5);
    expect(light("empty", 0.14)).toBeLessThan(0.22);
  });
});
