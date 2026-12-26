import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { mirror, MIRROR_MUZZLE, MIRROR_SUPPORT } from "./mirror";
import { cornersOf, type Moment, Rig, strike } from "./rig";

const moment = (act: string, t: number, before?: Moment["before"]): Moment => ({
  act, t, time: 0, seed: 1, way: 0, speed: { ahead: 0, left: 0 }, ...(before && { before }),
});
const rig = new Rig(mirror.bones);
const parts = mirror.parts();

const pointsAt = (m: Moment, bone?: string): Vec3[] => {
  strike(mirror, rig, m);
  return cornersOf(mirror, rig, parts)
    .filter(({ part }) => !bone || part.bone === bone)
    .flatMap(({ points }) => points);
};

const apart = (a: readonly Vec3[], b: readonly Vec3[]): number =>
  Math.max(...a.map((p) => Math.min(...b.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])))));

const centerOf = (pts: readonly Vec3[]): Vec3 =>
  [0, 1, 2].map((k) => pts.reduce((sum, p) => sum + p[k]!, 0) / pts.length) as unknown as Vec3;

/** Maximum radial distance of a bone's vertices from the optical axis (up = 0.064, left = -0.012). */
const maxRadius = (pts: readonly Vec3[]): number =>
  Math.max(...pts.map((p) => Math.hypot(p[0] - MIRROR_MUZZLE[0], p[2] - MIRROR_MUZZLE[2])));

const partsSpec = JSON.parse(
  readFileSync(resolve("docs/arena/reference/views/mirror/parts.json"), "utf8"),
) as { size: { along: number; up: number; left: number } };

describe("the Mirror", () => {
  it("matches parts.json dimensions within 1 cm, aligns muzzle/support exports, and clears the hand grip", () => {
    const points = pointsAt(moment("idle", 0));
    const upSpan = (Math.max(...points.map((p) => p[0])) - Math.min(...points.map((p) => p[0]))) * 100;
    const alongSpan = (Math.max(...points.map((p) => p[1])) - Math.min(...points.map((p) => p[1]))) * 100;
    const leftSpan = (Math.max(...points.map((p) => p[2])) - Math.min(...points.map((p) => p[2]))) * 100;

    expect(Math.abs(alongSpan - partsSpec.size.along)).toBeLessThanOrEqual(1);
    expect(Math.abs(upSpan - partsSpec.size.up)).toBeLessThanOrEqual(1);
    expect(Math.abs(leftSpan - partsSpec.size.left)).toBeLessThanOrEqual(1);
    // Total length falls within the 38-44 cm one-handed prism focus silhouette.
    expect(alongSpan).toBeGreaterThanOrEqual(38);
    expect(alongSpan).toBeLessThanOrEqual(44);

    // Muzzle lies at the front focal emitter on the optical centerline; weapon is one-handed.
    expect(MIRROR_SUPPORT).toBeNull();
    expect(Math.max(...points.map((p) => p[1]))).toBeCloseTo(MIRROR_MUZZLE[1], 4);
    expect(MIRROR_MUZZLE[2]).toBeCloseTo(-0.012, 4);
    const tip = points.filter((p) => p[1] > MIRROR_MUZZLE[1] - 0.002);
    expect((Math.min(...tip.map((p) => p[2])) + Math.max(...tip.map((p) => p[2]))) / 2).toBeCloseTo(MIRROR_MUZZLE[2], 3);

    // Trigger falls cleanly inside along 0.1..2.0 cm, up -1.7..0.8 cm.
    const trig = pointsAt(moment("idle", 0), "trigger");
    expect(Math.min(...trig.map((p) => p[1])) * 100).toBeGreaterThanOrEqual(0.1);
    expect(Math.max(...trig.map((p) => p[1])) * 100).toBeLessThanOrEqual(2.0);
    expect(Math.min(...trig.map((p) => p[0])) * 100).toBeGreaterThanOrEqual(-1.7);
    expect(Math.max(...trig.map((p) => p[0])) * 100).toBeLessThanOrEqual(0.8);

    // Grip and guard stay slim enough for the banisher's right fingers to wrap cleanly around palm origin (0, 0, 0).
    const grip = points.filter(([up, along]) => up < 0.02 && along > -0.105 && along < 0.055);
    expect(grip.length).toBeGreaterThan(20);
    for (const p of grip) expect(Math.abs(p[2] + 0.012)).toBeLessThanOrEqual(0.0171);

    // Lower cradle spine seats solidly into the underside of the octagonal mirror dish with zero daylight gap.
    const joint = points.filter(([up, along, left]) => along >= 0.185 && along <= 0.198 && Math.abs(left + 0.012) < 0.013 && up < 0.046);
    expect(Math.max(...joint.map((p) => p[0])) * 100).toBeGreaterThanOrEqual(4.1);
  });

  it("stays strictly within the triangle budget (450 to 1200)", () => {
    const triangles = parts.reduce((sum, { mesh }) => sum + mesh.triangles, 0);
    expect(triangles).toBeGreaterThanOrEqual(450);
    expect(triangles).toBeLessThanOrEqual(1200);
  });

  it("returns cleanly to idle pose and glow at the end of every non-looping act, and loops idle seamlessly", () => {
    const rest = pointsAt(moment("idle", 0));
    const idleGlow = mirror.glow("idle", 0, moment("idle", 0));

    // Idle completes a full seamless loop.
    expect(apart(pointsAt(moment("idle", mirror.acts.idle!.seconds)), rest)).toBeLessThan(0.001);

    for (const [act, { seconds, loops }] of Object.entries(mirror.acts)) {
      if (loops) continue;
      const m = moment(act, seconds);
      expect(apart(pointsAt(m), rest), act).toBeLessThan(0.001);
      const endGlow = mirror.glow(act, seconds, m);
      expect(endGlow.weak, `${act} weak`).toBeCloseTo(idleGlow.weak, 2);
      expect(endGlow.threat, `${act} threat`).toBeCloseTo(idleGlow.threat, 2);
    }
  });

  it("flares all three reflector vanes symmetrically on fire and opens them wide with sweep during reload", () => {
    const restRadii = [0, 1, 2].map((i) => maxRadius(pointsAt(moment("idle", 0), `vane${i}`)));
    expect(Math.max(...restRadii) - Math.min(...restRadii)).toBeLessThan(0.0005);

    // On fire: all 3 vanes flare sharply outward by the exact same radial amount.
    const fireRadii = [0, 1, 2].map((i) => maxRadius(pointsAt(moment("fire", 0.055), `vane${i}`)));
    for (let i = 0; i < 3; i++) expect(fireRadii[i]!, `fire vane${i}`).toBeGreaterThan(restRadii[i]! + 0.04);
    expect(Math.max(...fireRadii) - Math.min(...fireRadii)).toBeLessThan(0.0005);

    // On reload: vanes fold slightly inward first, open even wider while prism swaps, then lock back in.
    const latchRadii = [0, 1, 2].map((i) => maxRadius(pointsAt(moment("reload", 0.06), `vane${i}`)));
    for (let i = 0; i < 3; i++) expect(latchRadii[i]!, `latch vane${i}`).toBeLessThan(restRadii[i]! - 0.004);

    const openRadii = [0, 1, 2].map((i) => maxRadius(pointsAt(moment("reload", 0.5), `vane${i}`)));
    for (let i = 0; i < 3; i++) expect(openRadii[i]!, `open vane${i}`).toBeGreaterThan(restRadii[i]! + 0.05);
    expect(Math.max(...openRadii) - Math.min(...openRadii)).toBeLessThan(0.001);

    // Locked back to rest at reload end.
    const endRadii = [0, 1, 2].map((i) => maxRadius(pointsAt(moment("reload", 1.2), `vane${i}`)));
    for (let i = 0; i < 3; i++) expect(endRadii[i]!, `end vane${i}`).toBeCloseTo(restRadii[i]!, 4);
  });

  it("spins the star-prism smoothly in idle, drops the dim prism and raises a fresh prism in reload", () => {
    const restPrism = pointsAt(moment("idle", 0), "prism");
    const restCenter = centerOf(restPrism);

    // Smooth continuous spin during idle (quarter-turn at t=0.25 is mid-rotation, full turn at t=2.0).
    const quarterSpin = pointsAt(moment("idle", 0.25), "prism");
    expect(apart(quarterSpin, restPrism)).toBeGreaterThan(0.004);

    // Reload: spent prism drops well below cradle by t=0.40, then fresh prism rises from below-left back into cradle.
    const dropping = centerOf(pointsAt(moment("reload", 0.4), "prism"));
    expect(dropping[0]).toBeLessThan(restCenter[0] - 0.04);

    const rising = centerOf(pointsAt(moment("reload", 0.65), "prism"));
    expect(rising[0]).toBeLessThan(restCenter[0] - 0.02);
    expect(rising[2]).toBeGreaterThan(restCenter[2] + 0.01);

    const seated = centerOf(pointsAt(moment("reload", 0.92), "prism"));
    expect(Math.hypot(seated[0] - restCenter[0], seated[1] - restCenter[1], seated[2] - restCenter[2])).toBeLessThan(0.002);
  });

  it("tucks burst inside the dish at rest, flares past the emitter on frame 1 of fire through BLEND, then retracts", () => {
    const restBurst = pointsAt(moment("idle", 0), "burst");
    expect(Math.max(...restBurst.map((p) => p[1]))).toBeLessThan(0.228);
    expect(maxRadius(restBurst)).toBeLessThan(0.015);

    for (const t of [1 / 60, 2 / 60]) {
      const fired = pointsAt(moment("fire", t, { act: "idle", t: 1 }), "burst");
      expect(maxRadius(fired), `burst radius ${t}`).toBeGreaterThan(0.06);
      expect(Math.max(...fired.map((p) => p[1])), `burst tip ${t}`).toBeGreaterThan(MIRROR_MUZZLE[1]);
    }

    const settled = pointsAt(moment("fire", 0.16, { act: "idle", t: 1 }), "burst");
    expect(maxRadius(settled)).toBeLessThan(0.015);
    expect(Math.max(...settled.map((p) => p[1]))).toBeLessThan(0.228);
  });

  it("drives glow cleanly across idle, fire, reload, and empty", () => {
    const weak = (act: string, t: number): number => mirror.glow(act, t, moment(act, t)).weak;
    const threat = (act: string, t: number): number => mirror.glow(act, t, moment(act, t)).threat;
    const idleWeak = weak("idle", 0);
    const idleThreat = threat("idle", 0);

    expect(idleWeak).toBeGreaterThan(0.7);
    expect(idleWeak).toBeLessThan(1.1);

    // Fire flares dramatically brighter than idle.
    expect(weak("fire", 0)).toBeGreaterThan(2.5 * idleWeak);
    expect(threat("fire", 0)).toBeGreaterThan(2 * idleThreat);

    // Reload dims as old prism drops, brightens as fresh prism rises, and flashes gold on vane lock-in.
    expect(weak("reload", 0.35)).toBeLessThan(0.2);
    expect(weak("reload", 0.85)).toBeGreaterThan(weak("reload", 0.35) + 0.5);
    expect(weak("reload", 1.03)).toBeGreaterThan(2 * idleWeak);

    // Empty flickers dim.
    expect(weak("empty", 0.1)).toBeLessThan(0.25);
  });
});
