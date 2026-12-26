import { describe, expect, it } from "vitest";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { cornersOf, type Moment, Rig, strike } from "./rig";
import { telescope } from "./telescope";

const moment = (act: string, t: number, before?: Moment["before"]): Moment => ({
  act, t, time: 0, seed: 1, way: 0, speed: { ahead: 0, left: 0 }, ...(before && { before }),
});
const rig = new Rig(telescope.bones);
const parts = telescope.parts();

const pointsAt = (m: Moment, bone?: string): Vec3[] => {
  strike(telescope, rig, m);
  return cornersOf(telescope, rig, parts)
    .filter(({ part }) => !bone || part.bone === bone)
    .flatMap(({ points }) => points);
};

const apart = (a: readonly Vec3[], b: readonly Vec3[]): number =>
  Math.max(...a.map((p) => Math.min(...b.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])))));

const centerOf = (pts: readonly Vec3[]): Vec3 =>
  [0, 1, 2].map((k) => pts.reduce((sum, p) => sum + p[k]!, 0) / pts.length) as unknown as Vec3;

/** Signed rotation of the bolt around the barrel axis (+y), in radians. */
const boltAngle = (m: Moment): number => {
  strike(telescope, rig, m);
  const { y, w } = rig.turns[rig.at("bolt")]!;
  return 2 * Math.atan2(y, w);
};

describe("the Telescope", () => {
  it("lies in the hand, with its muzzle, length, and grip wrist on the mark", () => {
    const points = pointsAt(moment("idle", 0));
    const maxAlong = Math.max(...points.map((p) => p[1]));
    const minAlong = Math.min(...points.map((p) => p[1]));
    expect(maxAlong).toBeCloseTo(0.573, 4);
    expect(maxAlong - minAlong).toBeCloseTo(0.885, 3);
    const end = points.filter((p) => p[1] > 0.5725);
    expect((Math.min(...end.map((p) => p[0])) + Math.max(...end.map((p) => p[0]))) / 2).toBeCloseTo(0.0646, 3);
    expect((Math.min(...end.map((p) => p[2])) + Math.max(...end.map((p) => p[2]))) / 2).toBeCloseTo(-0.012, 4);
    // Around the palm and wrist below the receiver, thickness stays slim enough for the fingers to close round it.
    const grip = points.filter(([up, along]) => up < 0.02 && along > -0.09 && along < 0.04);
    expect(grip.length).toBeGreaterThan(20);
    for (const p of grip) expect(Math.abs(p[2] + 0.012)).toBeLessThanOrEqual(0.0171);
  });

  it("stays cleanly within the triangle budget (450 to 1200)", () => {
    const triangles = parts.reduce((sum, { mesh }) => sum + mesh.triangles, 0);
    expect(triangles).toBeGreaterThanOrEqual(450);
    expect(triangles).toBeLessThanOrEqual(1200);
  });

  it("returns cleanly to idle geometry and glow at the end of every non-looping act", () => {
    const rest = pointsAt(moment("idle", 0));
    const idleGlow = telescope.glow("idle", 0, moment("idle", 0));
    for (const [act, { seconds, loops }] of Object.entries(telescope.acts)) {
      if (loops) continue;
      const m = moment(act, seconds);
      expect(apart(pointsAt(m), rest), act).toBeLessThan(0.001);
      const endGlow = telescope.glow(act, seconds, m);
      expect(endGlow.weak, `${act} weak`).toBeCloseTo(idleGlow.weak, 2);
      expect(endGlow.threat, `${act} threat`).toBeCloseTo(idleGlow.threat, 2);
    }
  });

  it("lifts the bolt handle upward and slides rearward to open the breech during reload", () => {
    const restBolt = pointsAt(moment("idle", 0), "bolt");
    const restFront = Math.max(...restBolt.map((p) => p[1]));
    const restHandleUp = Math.min(...restBolt.map((p) => p[0]));

    // Unlocked & rotated up ~72 deg around barrel axis.
    expect(boltAngle(moment("reload", 0.24))).toBeLessThan(-1.15);
    const liftedBolt = pointsAt(moment("reload", 0.24), "bolt");
    expect(Math.max(...liftedBolt.map((p) => p[0]))).toBeGreaterThan(0.072);
    expect(Math.min(...liftedBolt.map((p) => p[0]))).toBeGreaterThan(restHandleUp + 0.015);

    // Fully pulled rearward with breech open.
    const openBolt = pointsAt(moment("reload", 0.6), "bolt");
    const openFront = Math.max(...openBolt.map((p) => p[1]));
    expect(restFront - openFront).toBeGreaterThan(0.07);
    expect(openFront).toBeLessThan(0.032);

    // Locked home at start and end.
    for (const t of [0.02, 1.35]) expect(Math.abs(boltAngle(moment("reload", t))), `${t}`).toBeLessThan(0.05);
  });

  it("arcs a glowing starlight cartridge into the open breech and pushes it home with the bolt", () => {
    const inFlight = centerOf(pointsAt(moment("reload", 0.5), "cartridge"));
    expect(inFlight[0]).toBeGreaterThan(0.09);
    expect(inFlight[2]).toBeGreaterThan(0.02);

    const seated = centerOf(pointsAt(moment("reload", 0.78), "cartridge"));
    expect(Math.hypot(seated[0] - 0.0646, seated[1] - 0.065, seated[2] + 0.012)).toBeLessThan(0.004);

    const pushed = centerOf(pointsAt(moment("reload", 0.94), "cartridge"));
    expect(pushed[1]).toBeGreaterThan(seated[1] + 0.012);
  });

  it("bursts golden starlight past the muzzle on frame 1 of fire even through BLEND, then collapses back inside", () => {
    const radius = (t: number): number =>
      Math.max(...pointsAt(moment("fire", t, { act: "idle", t: 1 }), "burst").map((p) => Math.hypot(p[0] - 0.0646, p[2] + 0.012)));
    for (const t of [1 / 60, 2 / 60]) {
      expect(radius(t), `radius ${t}`).toBeGreaterThan(0.055);
      expect(Math.max(...pointsAt(moment("fire", t, { act: "idle", t: 1 }), "burst").map((p) => p[1])), `tip ${t}`).toBeGreaterThan(0.573);
    }
    expect(radius(0.16)).toBeLessThan(0.015);
  });

  it("flares on fire, dims while breech is open, ignites on bolt lock-in, and flickers dim on empty", () => {
    const light = (act: string, t: number): number => telescope.glow(act, t, moment(act, t)).weak;
    const idle = light("idle", 0);

    expect(light("fire", 0)).toBeGreaterThan(2.5 * idle);
    expect(light("reload", 0.45)).toBeLessThan(0.25);
    expect(light("reload", 0.78)).toBeGreaterThan(light("reload", 0.45) + 0.15);
    expect(light("reload", 1.21)).toBeGreaterThan(2 * idle);
    expect(light("empty", 0.11)).toBeLessThan(0.25);
    // Dry-fire bolt twitch.
    expect(Math.abs(boltAngle(moment("empty", 0.055)))).toBeGreaterThan(0.08);
  });
});
