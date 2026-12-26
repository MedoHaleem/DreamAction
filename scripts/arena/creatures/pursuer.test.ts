import { describe, expect, it } from "vitest";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { CHARGE, pursuer, WALK } from "./pursuer";
import { ANKLE, HEEL, pursuerParts, TOE } from "./pursuer-shape";
import { cornersOf, type Moment, Rig, strike } from "./rig";

const rig = new Rig(pursuer.bones);
const parts = pursuerParts();
const moment = (act: string, t: number, more: Partial<Moment> = {}): Moment => ({ act, t, time: t, seed: 1, way: 0, speed: { ahead: 0, left: 0 }, ...more });
const acts = Object.entries(pursuer.acts);
const corners = (m: Moment) => {
  strike(pursuer, rig, m);
  return cornersOf(pursuer, rig, parts);
};

describe("the Pursuer", () => {
  it("has the acts and seconds that the game's rules count on", () => {
    expect(Object.fromEntries(acts.map(([name, { seconds }]) => [name, seconds]))).toEqual({
      idle: 3.2, walk: 1.4, rise: 1.6, windup: 1, charge: 0.5, raise: 0.8, slam: 0.35, kneel: 2.5, flinch: 0.2, stagger: 0.9, death: 1.6,
    });
  });

  it("is as tall and as heavy as planned", () => {
    rig.reset();
    const all = cornersOf(pursuer, rig, parts).flatMap(({ points }) => points);
    expect(Math.max(...all.map((p) => p[1]))).toBeCloseTo(2.7, 2);
    expect(Math.min(...all.map((p) => p[1]))).toBeCloseTo(0, 2);
    expect(parts.reduce((sum, { mesh }) => sum + mesh.triangles, 0)).toBeLessThanOrEqual(3000);
  });

  it("turns every closed piece outwards", () => {
    for (const { bone, mesh: { data } } of parts.filter(({ bone }) => /hand|foot/.test(bone))) {
      const pieces = new Map<string, number>();
      const at = (i: number): Vec3 => [data[i]!, data[i + 1]!, data[i + 2]!];
      // Pieces that share a corner are one; six times the volume of each must not be below nothing.
      const names: number[] = [];
      const find = (i: number): number => (names[i] === i ? i : (names[i] = find(names[i]!)));
      for (let t = 0; t < data.length / 42; t++) {
        names[t] = t;
        for (let c = 0; c < 3; c++) {
          const key = at(t * 42 + c * 14).map((v) => v.toFixed(4)).join();
          const known = pieces.get(key);
          if (known === undefined) pieces.set(key, t);
          else names[find(t)] = find(known);
        }
      }
      const volume = new Map<number, number>();
      for (let t = 0; t < names.length; t++) {
        const [a, b, c] = [0, 14, 28].map((o) => at(t * 42 + o)) as [Vec3, Vec3, Vec3];
        const six = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
        volume.set(find(t), (volume.get(find(t)) ?? 0) + six);
      }
      for (const v of volume.values()) expect(v, bone).toBeGreaterThan(0);
    }
  });

  it("never goes through the floor, except where he climbs out of it", () => {
    for (const [act, { seconds }] of acts) {
      if (act === "rise") continue;
      for (let i = 0; i <= 20; i++) {
        const pace = act === "walk" ? 2.2 : act === "charge" ? 6.6 : 0;
        const low = Math.min(...corners(moment(act, (seconds * i) / 20, { way: (pace * seconds * i) / 20, speed: { ahead: pace, left: 0 } })).flatMap(({ points }) => points.map((p) => p[1])));
        expect(low, `${act} ${i}`).toBeGreaterThan(-0.02);
      }
    }
  });

  it.each([["walk", WALK, 2.2, 0], ["charge", CHARGE, 6.6, 0], ["walk", WALK, 1.5, 1.6]] as const)("keeps a foot where it stands: %s", (act, gait, ahead, left) => {
    const fast = Math.hypot(ahead, left);
    let stood = 0;
    for (const side of ["L", "R"] as const) {
      const sole = (z: number): Vec3 => [ANKLE[0] * (side === "L" ? 1 : -1), 0, z];
      let last: Vec3[] | undefined;
      for (let i = 0; i <= 240; i++) {
        const way = (i / 240) * gait.stride * 2;
        strike(pursuer, rig, moment(act, way / fast, { way, speed: { ahead, left } }));
        // Over the ground: what the body has come along is added again.
        const now = [HEEL, TOE].map((z): Vec3 => {
          const p = rig.point(`foot${side}`, sole(z));
          return [p[0] + (way * left) / fast, p[1], p[2] + (way * ahead) / fast];
        });
        now.forEach((p, k) => {
          const was = last?.[k];
          if (!was || p[1] > 0.002 || was[1] > 0.002) return;
          stood++;
          expect(Math.hypot(p[0] - was[0], p[2] - was[2]), `${side} at ${way.toFixed(2)} m`).toBeLessThan(0.004);
        });
        last = now;
      }
    }
    expect(stood).toBeGreaterThan(80);
  });

  it("does not drag a foot that stands while he slams or kneels", () => {
    for (const [act, side, from, to] of [["slam", "L", 0, 0.35], ["slam", "R", 0, 0.35], ["kneel", "L", 0.35, 2.5], ["kneel", "R", 0.62, 1.95], ["stagger", "L", 0, 0.9], ["windup", "R", 0.68, 1]] as const) {
      const heel = act === "kneel" && side === "R" ? TOE : act === "slam" && side === "R" ? TOE : act === "windup" ? TOE : HEEL;
      const places = Array.from({ length: 21 }, (_, i) => {
        strike(pursuer, rig, moment(act, from + ((to - from) * i) / 20));
        return rig.point(`foot${side}`, [ANKLE[0] * (side === "L" ? 1 : -1), 0, heel]);
      });
      for (const p of places) expect(Math.hypot(p[0] - places[0]![0], p[1] - places[0]![1], p[2] - places[0]![2]), `${act} ${side}`).toBeLessThan(0.01);
    }
  });

  it("goes over from the raised fists into the slam without a jump", () => {
    const [up, down] = [corners(moment("raise", 0.8, { time: 0 })), corners(moment("slam", 0, { time: 0 }))].map((all) => all.flatMap(({ points }) => points));
    expect(Math.max(...up!.map((p, i) => Math.hypot(p[0] - down![i]![0], p[1] - down![i]![1], p[2] - down![i]![2])))).toBeLessThan(0.02);
  });

  it("ends a round where it began", () => {
    for (const [act, seconds, stride] of [["idle", 3.2, 0], ["walk", 1, WALK.stride], ["charge", 0.5, CHARGE.stride]] as const) {
      const [a, b] = [0, 1].map((k) => corners(moment(act, k * seconds, { time: 5, way: 3 + k * stride, speed: { ahead: stride / seconds, left: 0 } })).flatMap(({ points }) => points));
      expect(Math.max(...a!.map((p, i) => Math.hypot(p[0] - b![i]![0], p[1] - b![i]![1], p[2] - b![i]![2]))), act).toBeLessThan(0.001);
    }
  });

  it("leads over between acts without sinking into the floor", () => {
    for (const [act, at, next, pace] of [["walk", 0.5, "windup", 0], ["windup", 1, "charge", 6.6], ["charge", 0.4, "kneel", 0], ["raise", 0.8, "slam", 0], ["slam", 0.35, "walk", 2.2], ["kneel", 2.5, "walk", 2.2]] as const) {
      for (let i = 0; i <= 12; i++) {
        const t = i / 100;
        const low = Math.min(...corners(moment(next, t, { before: { act, t: at }, way: 3 + pace * t, speed: { ahead: pace, left: 0 } })).flatMap(({ points }) => points.map((p) => p[1])));
        expect(low, `${act} to ${next} ${t}`).toBeGreaterThan(-0.02);
      }
    }
  });

  it("leads over from a slam into the middle of the kneel", () => {
    const at = (m: Moment) => corners(m).flatMap(({ points }) => points);
    let last = at(moment("slam", 0.35));
    for (let i = 0; i <= 12; i++) {
      const now = at(moment("kneel", 1.6 + i / 60, { since: i / 60, before: { act: "slam", t: 0.35 } }));
      expect(Math.max(...now.map((p, k) => Math.hypot(p[0] - last[k]![0], p[1] - last[k]![1], p[2] - last[k]![2]))), `step ${i}`).toBeLessThan(0.25);
      last = now;
    }
  });

  it("moves without a jump in any act", () => {
    for (const [act, { seconds }] of acts) {
      const pace = act === "walk" ? 2.2 : act === "charge" ? 6.6 : 0;
      let last: Vec3[] | undefined;
      for (let i = 0; i <= seconds * 120; i++) {
        const t = i / 120;
        const now = corners(moment(act, t, { way: pace * t, speed: { ahead: pace, left: 0 } })).flatMap(({ points }) => points);
        const was = last;
        // The fists of the slam are the fastest thing about him.
        if (was) expect(Math.max(...now.map((p, k) => Math.hypot(p[0] - was[k]![0], p[1] - was[k]![1], p[2] - was[k]![2]))) * 120, `${act} ${t.toFixed(2)}`).toBeLessThan(act === "slam" ? 65 : 20);
        last = now;
      }
    }
  });

  it("keeps the crack on his back, however wide it stands", () => {
    // As the chest is modelled: the torso is some 30 cm deep there, and the crack may stand 4 cm off it at most.
    for (const [act, t] of [["idle", 0], ["kneel", 0.62], ["kneel", 1.4], ["death", 1.6]] as const) {
      strike(pursuer, rig, moment(act, t));
      const back = rig.world("chest").invert();
      for (const { points } of cornersOf(pursuer, rig, parts.filter(({ lit }) => lit === "weak"))) {
        for (const p of points) {
          const z = back.elements[2]! * p[0] + back.elements[6]! * p[1] + back.elements[10]! * p[2] + back.elements[14]! - 0.02;
          expect(z, `${act} ${t}`).toBeGreaterThan(-0.355);
          expect(z, `${act} ${t}`).toBeLessThan(-0.2);
        }
      }
    }
  });

  it("winds up low, with the forearms crossed below his eyes", () => {
    strike(pursuer, rig, moment("windup", 1));
    const [left, right, eye] = [rig.point("handL", [0.585, 1.28, 0.01]), rig.point("handR", [-0.585, 1.28, 0.01]), rig.point("head", [0, 2.44, 0.25])];
    expect(left[0]).toBeLessThan(right[0]);
    for (const hand of [left, right]) {
      expect(eye[1] - hand[1]).toBeGreaterThan(0.08);
      expect(eye[1] - hand[1]).toBeLessThan(0.55);
      expect(hand[2]).toBeGreaterThan(eye[2]);
    }
    expect(eye[1]).toBeLessThan(2.1);
  });

  it("does not put a leg through the coat as he walks and charges", () => {
    for (const [act, stride, pace] of [["walk", WALK.stride, 2.2], ["charge", CHARGE.stride, 6.6]] as const) {
      for (let i = 0; i < 16; i++) {
        const way = (i / 16) * stride;
        const all = corners(moment(act, way / pace, { way, time: i * 0.37, speed: { ahead: pace, left: 0 } }));
        // Below the waist, where cloth hangs free.
        const cloth = all.filter(({ part }) => /^(front|back)[12]/.test(part.bone)).map(({ points }) => points);
        const legs = all.filter(({ part }) => /^(thigh|shin|foot)/.test(part.bone)).map(({ points }) => points);
        const cut = legs.reduce((sum, leg) => sum + cloth.reduce((n, one) => n + crossings(leg, one), 0), 0);
        expect(cut, `${act} ${i}`).toBe(0);
      }
    }
  });
});

/** How many edges of one piece go through the other. */
function crossings(leg: readonly Vec3[], cloth: readonly Vec3[]): number {
  const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  let count = 0;
  for (let c = 0; c < cloth.length; c += 3) {
    const [a, e1, e2] = [cloth[c]!, minus(cloth[c + 1]!, cloth[c]!), minus(cloth[c + 2]!, cloth[c]!)];
    for (let i = 0; i < leg.length; i++) {
      const from = leg[i]!;
      const d = minus(leg[i % 3 === 2 ? i - 2 : i + 1]!, from);
      const h = cross(d, e2);
      const det = dot(e1, h);
      if (Math.abs(det) < 1e-12) continue;
      const s = minus(from, a);
      const u = dot(s, h) / det;
      const q = cross(s, e1);
      const v = dot(d, q) / det;
      const t = dot(e2, q) / det;
      if (u >= 0 && v >= 0 && u + v <= 1 && t >= 0 && t <= 1) count++;
    }
  }
  return count;
}
