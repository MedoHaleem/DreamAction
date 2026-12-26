import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { cornersOf, type Moment, Rig, strike } from "./rig";
import { toy, TOY_MUZZLE, TOY_SUPPORT } from "./toy";

const moment = (act: string, t: number, before?: Moment["before"]): Moment => ({
  act, t, time: 0, seed: 1, way: 0, speed: { ahead: 0, left: 0 }, ...(before && { before }),
});
const rig = new Rig(toy.bones);
const parts = toy.parts();

const pointsAt = (m: Moment, bone?: string): Vec3[] => {
  strike(toy, rig, m);
  return cornersOf(toy, rig, parts)
    .filter(({ part }) => !bone || part.bone === bone)
    .flatMap(({ points }) => points);
};

const apart = (a: readonly Vec3[], b: readonly Vec3[]): number =>
  Math.max(...a.map((p) => Math.min(...b.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])))));

const centerOf = (pts: readonly Vec3[]): Vec3 =>
  [0, 1, 2].map((k) => pts.reduce((sum, p) => sum + p[k]!, 0) / pts.length) as unknown as Vec3;

/** Tracks the cumulative signed Z-angle swept by a wing tip on the `key` bone across [t0, t1]. */
function sweptKeyAngle(act: string, t0: number, t1: number, steps = 80): number {
  const pivot: Vec3 = [0.062, 0.09, -0.068];
  const tip: Vec3 = [0.062, 0.138, -0.084];
  const angleAt = (t: number): number => {
    strike(toy, rig, moment(act, t));
    const p = rig.point("key", tip);
    const o = rig.point("key", pivot);
    return Math.atan2(p[1] - o[1], p[0] - o[0]);
  };
  let total = 0;
  let prev = angleAt(t0);
  for (let i = 1; i <= steps; i++) {
    const cur = angleAt(t0 + ((t1 - t0) * i) / steps);
    const delta = Math.atan2(Math.sin(cur - prev), Math.cos(cur - prev));
    total += delta;
    prev = cur;
  }
  return total;
}

describe("the Favorite Toy", () => {
  it("matches parts.json dimensions to within 1 cm, exports muzzle/support, and clears the right-hand grip", () => {
    const spec = JSON.parse(readFileSync("docs/arena/reference/views/toy/parts.json", "utf8")) as {
      size: { along: number; up: number; left: number };
    };
    const points = pointsAt(moment("idle", 0));
    const span = (k: 0 | 1 | 2): number => (Math.max(...points.map((p) => p[k])) - Math.min(...points.map((p) => p[k]))) * 100;

    expect(Math.abs(span(1) - spec.size.along)).toBeLessThanOrEqual(1);
    expect(Math.abs(span(0) - spec.size.up)).toBeLessThanOrEqual(1);
    expect(Math.abs(span(2) - spec.size.left)).toBeLessThanOrEqual(1);
    // Heavy wind-up star-cannon total length sits inside 54-60 cm.
    expect(span(1)).toBeGreaterThanOrEqual(54);
    expect(span(1)).toBeLessThanOrEqual(60);

    // Muzzle rim sits at TOY_MUZZLE and centers cleanly on BARREL = 6.2 cm, MID = -1.2 cm.
    const maxAlong = Math.max(...points.map((p) => p[1]));
    expect(maxAlong).toBeCloseTo(TOY_MUZZLE[1], 3);
    const muzzleRim = points.filter((p) => p[1] > maxAlong - 0.001);
    expect((Math.min(...muzzleRim.map((p) => p[0])) + Math.max(...muzzleRim.map((p) => p[0]))) / 2).toBeCloseTo(TOY_MUZZLE[0], 3);
    expect((Math.min(...muzzleRim.map((p) => p[2])) + Math.max(...muzzleRim.map((p) => p[2]))) / 2).toBeCloseTo(TOY_MUZZLE[2], 3);
    // Forend left-hand support lands beneath the walnut forend on weapon centerline.
    expect(TOY_SUPPORT[2]).toBeCloseTo(-0.012, 4);
    expect(TOY_SUPPORT[1]).toBeGreaterThanOrEqual(0.14);
    expect(TOY_SUPPORT[1]).toBeLessThanOrEqual(0.25);

    // Pistol-grip wrist fits cleanly inside the banisher's right hand at (0, 0, 0).
    const grip = points.filter(([up, along]) => up < 0.02 && along > -0.09 && along < 0.03);
    expect(grip.length).toBeGreaterThan(20);
    for (const p of grip) expect(Math.abs(p[2] + 0.012)).toBeLessThanOrEqual(0.017);

    // Trigger stays within the expected finger envelope along 0.1..2.0, up -1.7..0.8 cm.
    const trig = pointsAt(moment("idle", 0), "trigger");
    expect(Math.min(...trig.map((p) => p[1]))).toBeGreaterThanOrEqual(0.001);
    expect(Math.max(...trig.map((p) => p[1]))).toBeLessThanOrEqual(0.02);
    expect(Math.min(...trig.map((p) => p[0]))).toBeGreaterThanOrEqual(-0.017);
    expect(Math.max(...trig.map((p) => p[0]))).toBeLessThanOrEqual(0.008);
  });

  it("stays strictly within the 450 to 1200 triangle budget", () => {
    const triangles = parts.reduce((sum, { mesh }) => sum + mesh.triangles, 0);
    expect(triangles).toBeGreaterThanOrEqual(450);
    expect(triangles).toBeLessThanOrEqual(1200);
  });

  it("returns cleanly to idle pose and glow at the end of every non-looping act", () => {
    const rest = pointsAt(moment("idle", 0));
    const restGlow = toy.glow("idle", 0, moment("idle", 0));
    for (const [act, { seconds, loops }] of Object.entries(toy.acts)) {
      if (loops) continue;
      const m = moment(act, seconds);
      expect(apart(pointsAt(m), rest), act).toBeLessThan(0.001);
      const endGlow = toy.glow(act, seconds, m);
      expect(endGlow.weak, `${act} weak`).toBeCloseTo(restGlow.weak, 2);
      expect(endGlow.threat, `${act} threat`).toBeCloseTo(restGlow.threat, 2);
    }
  });

  it("spins the wind-up butterfly key forward on fire and winds 2 full turns backward during reload", () => {
    // Fire: key unwinds sharply forward (+1 full turn around +z) while body kicks back and pitches muzzle up.
    const fireSweep = sweptKeyAngle("fire", 0, toy.acts.fire!.seconds, 60);
    expect(fireSweep).toBeGreaterThan(Math.PI * 1.85);
    expect(fireSweep).toBeLessThan(Math.PI * 2.15);

    strike(toy, rig, moment("fire", 0.05));
    const kickedMuzzle = rig.point("body", TOY_MUZZLE);
    expect(kickedMuzzle[1]).toBeLessThan(TOY_MUZZLE[1] - 0.012);
    expect(kickedMuzzle[0]).toBeGreaterThan(TOY_MUZZLE[0] + 0.03);

    // Reload: key winds 2 full turns backward (-4 * pi around +z) once the hatch closes.
    const reloadSweep = sweptKeyAngle("reload", 0.68, 1.38, 120);
    expect(reloadSweep).toBeLessThan(-Math.PI * 3.85);
    expect(reloadSweep).toBeGreaterThan(-Math.PI * 4.15);

    // Empty: unwound key gives a small mechanical stutter twitch.
    const emptyRest = pointsAt(moment("idle", 0), "key");
    const emptyTwitch = pointsAt(moment("empty", 0.055), "key");
    expect(apart(emptyTwitch, emptyRest)).toBeGreaterThan(0.005);
  });

  it("opens the chute hatch and drops the glowing star-marble cleanly into the breech during reload", () => {
    const hatchClosed = pointsAt(moment("idle", 0), "hatch");
    const hatchOpen = pointsAt(moment("reload", 0.35), "hatch");
    // Front edge of hatch flips sharply upward (+x) clear of the chute mouth.
    expect(Math.max(...hatchOpen.map((p) => p[0]))).toBeGreaterThan(Math.max(...hatchClosed.map((p) => p[0])) + 0.035);

    // Marble arcs over the open chute, centers before entering the throat, and lands cleanly inside the breech.
    const aboveRim = centerOf(pointsAt(moment("reload", 0.32), "marble"));
    expect(aboveRim[0]).toBeGreaterThan(0.13);
    const inThroat = centerOf(pointsAt(moment("reload", 0.44), "marble"));
    expect(inThroat[0]).toBeGreaterThan(0.09);
    expect(inThroat[0]).toBeLessThan(0.125);
    expect(Math.abs(inThroat[1] - 0.09)).toBeLessThan(0.003);
    expect(Math.abs(inThroat[2] + 0.012)).toBeLessThan(0.003);
    const landed = centerOf(pointsAt(moment("reload", 0.65), "marble"));
    expect(Math.hypot(landed[0] - 0.062, landed[1] - 0.09, landed[2] + 0.012)).toBeLessThan(0.004);

    // Hatch closes back down before winding finishes.
    const hatchShut = pointsAt(moment("reload", 0.8), "hatch");
    expect(apart(hatchShut, hatchClosed)).toBeLessThan(0.002);
  });

  it("flares the golden muzzle burst past the bell rim on frame 1 of fire even through BLEND, then retracts cleanly into the bore", () => {
    const spread = (t: number): { maxAlong: number; wide: number; boreMaxAlong: number } => {
      const m = moment("fire", t, { act: "idle", t: 1 });
      const pts = pointsAt(m, "burst");
      strike(toy, rig, m);
      const boreCenter = rig.point("body", [TOY_MUZZLE[0], 0.342, TOY_MUZZLE[2]]);
      const boreRim = rig.point("body", TOY_MUZZLE);
      return {
        maxAlong: Math.max(...pts.map((p) => p[1])),
        wide: Math.max(...pts.map((p) => Math.hypot(p[0] - boreCenter[0], p[2] - boreCenter[2]))),
        boreMaxAlong: boreRim[1],
      };
    };
    for (const t of [1 / 60, 2 / 60]) {
      const s = spread(t);
      expect(s.maxAlong, `tip @ ${t}`).toBeGreaterThan(s.boreMaxAlong + 0.02);
      expect(s.wide, `wide @ ${t}`).toBeGreaterThan(0.075);
    }
    const after = spread(0.22);
    expect(after.maxAlong).toBeLessThan(after.boreMaxAlong - 0.015);
    expect(after.wide).toBeLessThan(0.018);
  });

  it("follows the expected glow curve across idle, reload, fire, and empty", () => {
    const glow = (act: string, t: number): number => toy.glow(act, t, moment(act, t)).weak;
    const idle = glow("idle", 0);
    const open = glow("reload", 0.25);
    const landed = glow("reload", 0.62);
    const turn1 = glow("reload", 1.0);
    const lock = glow("reload", 1.35);

    expect(open).toBeLessThan(0.25);
    expect(landed).toBeGreaterThan(open + 0.2);
    expect(turn1).toBeGreaterThan(landed + 0.2);
    expect(lock).toBeGreaterThan(idle * 1.8);
    expect(glow("fire", 0)).toBeGreaterThan(idle * 2.5);
    expect(glow("empty", 0.1)).toBeLessThan(0.22);
  });
});
