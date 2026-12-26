import { describe, expect, it } from "vitest";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lamplighter } from "./lamplighter";
import { cornersOf, type Moment, Rig, strike } from "./rig";

const moment = (act: string, t: number, before?: Moment["before"]): Moment => ({ act, t, time: 0, seed: 1, way: 0, speed: { ahead: 0, left: 0 }, ...(before && { before }) });
const rig = new Rig(lamplighter.bones);
const parts = lamplighter.parts();
const pointsAt = (m: Moment, bone?: string): Vec3[] => {
  strike(lamplighter, rig, m);
  return cornersOf(lamplighter, rig, parts).filter(({ part }) => !bone || part.bone === bone).flatMap(({ points }) => points);
};
/** How far each point is from the nearest one of another pose: a lantern turned by a sixth counts as the same. */
const apart = (a: readonly Vec3[], b: readonly Vec3[]): number => Math.max(...a.map((p) => Math.min(...b.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])))));
/** Which way the lantern is turned, in radians. */
const turned = (m: Moment): number => {
  strike(lamplighter, rig, m);
  const { y, w } = rig.turns[rig.at("drum")]!;
  return 2 * Math.atan2(y, w);
};

describe("the Lamplighter", () => {
  it("lies in the hand, with its muzzle where the shots come from", () => {
    const points = pointsAt(moment("idle", 0));
    const end = points.filter((p) => p[1] > 0.2745);
    expect(Math.max(...points.map((p) => p[1]))).toBeCloseTo(0.275, 5);
    expect((Math.min(...end.map((p) => p[0])) + Math.max(...end.map((p) => p[0]))) / 2).toBeCloseTo(0.066, 4);
    expect((Math.min(...end.map((p) => p[2])) + Math.max(...end.map((p) => p[2]))) / 2).toBeCloseTo(-0.012, 4);
    // Below the frame there is only the grip and the guard, and the fingers close round them.
    for (const p of points.filter(([up, along]) => up < -0.008 && along < 0)) expect(Math.abs(p[2] + 0.012)).toBeLessThanOrEqual(0.0171);
  });

  it("has 300 to 900 triangles", () => {
    const triangles = parts.reduce((sum, { mesh }) => sum + mesh.triangles, 0);
    expect(triangles).toBeGreaterThan(300);
    expect(triangles).toBeLessThanOrEqual(900);
  });

  it("looks like idle again at the end of every act, and glows like it", () => {
    const rest = pointsAt(moment("idle", 0));
    for (const [act, { seconds, loops }] of Object.entries(lamplighter.acts)) {
      if (loops) continue;
      const m = moment(act, seconds);
      const points = pointsAt(m);
      expect(apart(points, rest), act).toBeLessThan(0.001);
      expect(lamplighter.glow(act, seconds, m).weak, act).toBeCloseTo(lamplighter.glow("idle", 0, moment("idle", 0)).weak, 2);
    }
  });

  it("turns by a sixth with every shot, and never back while one act leads over to the next", () => {
    expect(turned(moment("fire", 0.24))).toBeCloseTo(Math.PI / 3, 5);
    for (const [act, before] of [["idle", 0.24], ["fire", 0.24], ["fire", 0.3], ["reload", 0.24]] as const) {
      for (let t = 0; t <= 0.12; t += 0.01) expect(turned(moment(act, t, { act: "fire", t: before })), `${act} ${t}`).toBeGreaterThan(Math.PI / 3 - 0.05);
    }
  });

  it("lets the lantern out to the left for loading, clear of the frame", () => {
    const open = pointsAt(moment("reload", 0.5), "drum");
    expect(Math.min(...open.map((p) => p[2]))).toBeGreaterThan(-0.012 + 0.017);
    for (const t of [0.05, 1]) expect(Math.max(...pointsAt(moment("reload", t), "drum").map((p) => p[2]))).toBeLessThan(0.025);
  });

  it("lights up with every star, flares with a shot and is nearly dark when empty", () => {
    const light = (act: string, t: number): number => lamplighter.glow(act, t, moment(act, t)).weak;
    const seen = [0.25, 0.42, 0.6, 0.78].map((t) => light("reload", t));
    seen.slice(1).forEach((v, i) => expect(v).toBeGreaterThan(seen[i]!));
    expect(light("fire", 0)).toBeGreaterThan(2 * light("idle", 0));
    expect(light("empty", 0.1)).toBeLessThan(0.2);
  });

  it("bursts with light in the first frame of a shot, wide enough to be seen past the hand, and shows nothing of it later", () => {
    const wide = (t: number): number => Math.max(...pointsAt(moment("fire", t, { act: "idle", t: 1 }), "star0").map((p) => Math.hypot(p[0] - 0.049, p[2] + 0.012)));
    for (const t of [1 / 60, 2 / 60]) expect(wide(t), `${t}`).toBeGreaterThan(0.05);
    expect(wide(0.14)).toBeLessThan(0.028);
  });

  it("takes every star in at the same place, one after the other", () => {
    const middle = (i: number, t: number): Vec3 => {
      const points = pointsAt(moment("reload", t), `star${i}`);
      return [0, 1, 2].map((k) => points.reduce((sum, p) => sum + p[k]!, 0) / points.length) as unknown as Vec3;
    };
    const first = middle(0, 0.35);
    for (let n = 1; n < 6; n++) {
      const home = middle((6 - n) % 6, 0.35 + n * 0.09);
      expect(Math.hypot(home[0] - first[0], home[1] - first[1], home[2] - first[2]), `${n}`).toBeLessThan(0.002);
    }
  });
});
