import { describe, expect, it } from "vitest";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { intruder } from "./intruder";
import { TIPS } from "./intruder-shape";
import { cornersOf, type Moment, Rig, strike } from "./rig";

const rig = new Rig(intruder.bones);
const parts = intruder.parts();
const SECONDS: Record<string, number> = { idle: 3, glide: 1.6, rise: 1, windup: 0.6, slash: 0.26, rest: 0.8, flinch: 0.16, stagger: 0.7, death: 0.9 };
const moment = (act: string, t: number, more: Partial<Moment> = {}): Moment => ({ act, t, time: t, seed: 1, way: 0, speed: { ahead: 0, left: 0 }, ...more });
const at = (act: string, t: number, more: Partial<Moment> = {}): Rig => {
  strike(intruder, rig, moment(act, t, more));
  return rig;
};
const span = (act: string, t: number, more: Partial<Moment> = {}): { low: number; high: number } => {
  at(act, t, more);
  const heights = cornersOf(intruder, rig, parts).flatMap(({ points }) => points.map((p) => p[1]));
  return { low: Math.min(...heights), high: Math.max(...heights) };
};
const point = (bone: string, p: Vec3): Vec3 => rig.point(bone, p);
const hand = (side: 1 | -1): Vec3 => point(side > 0 ? "handL" : "handR", [0.39 * side, 0.9, 0.04]);
const middle: Vec3 = [0, 1.45, 0.17];

describe("the Intruder", () => {
  it("has the acts and seconds the rules count on", () => {
    expect(Object.fromEntries(Object.entries(intruder.acts).map(([name, { seconds }]) => [name, seconds]))).toEqual(SECONDS);
  });

  it("stands 2.05 m tall, with its cloth 0.1 m over the ground, in 600 to 3,000 triangles", () => {
    rig.reset();
    const heights = parts.flatMap(({ mesh }) => mesh.data.filter((_, i) => i % 14 === 1));
    expect(Math.max(...heights)).toBeCloseTo(2.05, 2);
    expect(Math.min(...heights)).toBeCloseTo(0.1, 2);
    const triangles = parts.reduce((sum, { mesh }) => sum + mesh.triangles, 0);
    expect(triangles).toBeGreaterThan(600);
    expect(triangles).toBeLessThan(3000);
  });

  it("never goes through the floor, at any pace and whatever act came before", () => {
    const speeds = [{ ahead: 0, left: 0 }, { ahead: 3.1, left: 0 }, { ahead: 1, left: 3 }, { ahead: -2, left: -2 }, { ahead: 5, left: 0 }];
    for (const act of Object.keys(SECONDS).filter((name) => name !== "rise")) {
      for (const seed of [0, 1, 5]) {
        for (const speed of act === "glide" ? speeds : speeds.slice(0, 1)) {
          for (let i = 0; i <= 12; i++) expect(span(act, (SECONDS[act]! * i) / 12, { seed, speed }).low, `${act} ${i} ${seed}`).toBeGreaterThan(-0.02);
        }
      }
      // Halfway between two low poses it is easily lower than in either.
      for (const before of Object.keys(SECONDS).filter((name) => name !== "rise" && name !== "death")) {
        for (const share of [0.4, 1]) {
          for (const t of [0.03, 0.06, 0.09]) {
            const from = { act: before, t: SECONDS[before]! * share };
            expect(span(act, t, { before: from, speed: { ahead: 3.1, left: 0 } }).low, `${before} to ${act}`).toBeGreaterThan(-0.02);
          }
        }
      }
    }
  });

  it("comes up from wholly below the floor", () => {
    for (const seed of [0, 1, 5]) expect(span("rise", 0, { seed }).high).toBeLessThan(0);
    expect(span("rise", 1).low).toBeGreaterThan(0);
  });

  it("rears with both hands above its hood and wide apart, then brings them down low in front", () => {
    at("windup", 0.45);
    const hood = point("head", [0, 2.05, 0])[1];
    for (const side of [1, -1] as const) {
      expect(hand(side)[1]).toBeGreaterThan(hood - 0.02);
      expect(hand(side)[0] * side).toBeGreaterThan(0.6);
    }
    at("slash", 0.2);
    for (const side of [1, -1] as const) {
      expect(hand(side)[1]).toBeLessThan(0.75);
      expect(hand(side)[2]).toBeGreaterThan(0.6);
    }
  });

  it("has its arms up before half of the warning is over, whatever it did before", () => {
    for (const before of ["idle", "glide", "rest"]) {
      at("windup", 0.28, { before: { act: before, t: 0.5 } });
      for (const side of [1, -1] as const) expect(hand(side)[1], before).toBeGreaterThan(point("head", [0, 1.85, 0])[1]);
    }
  });

  it("strikes out ahead of its hood, and keeps its crack to be hit", () => {
    at("slash", 0.16);
    for (const side of [1, -1] as const) expect(hand(side)[2]).toBeGreaterThan(point("head", [0, 1.9, 0.2])[2] + 0.05);
    for (const act of ["slash", "stagger"]) {
      for (const t of [0.16, 0.26]) {
        at(act, t);
        // How far the breast looks ahead: 1 straight, 0 down at the floor.
        expect(point("crack", [0, 1.45, 1.14])[2] - point("crack", [0, 1.45, 0.14])[2], `${act} ${t}`).toBeGreaterThan(0.6);
      }
    }
  });

  it("closes its loops without a jump", () => {
    for (const act of ["idle", "glide"]) {
      const speed = { ahead: 3.1, left: 0.5 };
      const [first, last] = [0, SECONDS[act]!].map((t) => (at(act, t, { time: 0, speed }), cornersOf(intruder, rig, parts).flatMap(({ points }) => points)));
      first!.forEach((p, i) => p.forEach((v, k) => expect(v).toBeCloseTo(last![i]![k]!, 5)));
    }
  });

  it("goes from the end of one act into the next without a jump: windup, slash, rest", () => {
    for (const [first, next] of [["windup", "slash"], ["slash", "rest"]] as const) {
      const old = (at(first, SECONDS[first]!), [hand(1), point("crack", middle)]);
      const now = (at(next, 0), [hand(1), point("crack", middle)]);
      old.forEach((p, i) => expect(Math.hypot(...p.map((v, k) => v - now[i]![k]!))).toBeLessThan(0.06));
    }
  });

  it("holds its crack where the player aims, and shows it brightest while it rears", () => {
    at("idle", 0);
    expect(point("crack", middle)[1]).toBeGreaterThan(1.35);
    expect(point("crack", middle)[1]).toBeLessThan(1.55);
    const weak = (act: string, t: number): number => intruder.glow(act, t, moment(act, t, { time: 0 })).weak;
    for (const act of ["idle", "glide", "rest"]) expect(weak("windup", 0.5)).toBeGreaterThan(weak(act, SECONDS[act]! / 2) * 1.5);
  });

  it("leans with its speed, and its robe trails behind and follows late", () => {
    const trail = (ahead: number): number => {
      at("glide", 0.4, { speed: { ahead, left: 0 } });
      return point("crack", middle)[2] - point("tail0", TIPS[0]!)[2];
    };
    expect(trail(3.1)).toBeGreaterThan(trail(1) + 0.3);
    // As it lunges the hem has yet to learn of it.
    const [early, late] = [0.1, 0.26].map((t) => (at("slash", t), point("robe3", [0, 0.4, 0])[2] - point("body", [0, 1.16, 0])[2]));
    expect(late!).toBeLessThan(early! - 0.2);
  });

  it("burns away whole, and shows gold at no other time", () => {
    for (const act of Object.keys(SECONDS)) {
      for (const t of [0, SECONDS[act]! / 2, SECONDS[act]!]) if (act !== "death") expect(intruder.glow(act, t, moment(act, t)).gone).toBe(0);
    }
    expect(intruder.glow("death", 0, moment("death", 0)).gone).toBe(0);
    expect(intruder.glow("death", 0.9, moment("death", 0.9)).gone).toBe(1);
  });

  it("does not move in step with another", () => {
    const [a, b] = [1, 2].map((seed) => (at("idle", 0.5, { seed }), hand(1)));
    expect(Math.hypot(...a!.map((v, k) => v - b![k]!))).toBeGreaterThan(0.005);
  });
});
