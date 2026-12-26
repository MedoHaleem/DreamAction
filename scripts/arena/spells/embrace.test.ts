import { Matrix4 } from "three";
import { describe, expect, it } from "vitest";
import type { V3 } from "../../../src/arena/banisher";
import { KINDS } from "../../../src/arena/kinds";
import { SPELLS } from "../../../src/arena/cards";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { CREATURES } from "../creatures";
import { Rig } from "../creatures/rig";
import { createEmbrace } from "./embrace";
import { bowAt, drawKeeper } from "./embrace-keeper";
import { ARM, ARRIVES, beatAt, type Body, BONES, chestOf, END, goneAt, homeAt, lifts, poolAt, poseArm, sizeFor, starAt, starWay, warmthAt, waveAt } from "./embrace-pose";
import { armShape } from "./embrace-shape";
import { drawStars, MOST_STARS } from "./embrace-stars";
import { MOST_STROKES, Strokes } from "./embrace-strokes";

const { closes, bursts, lasts } = SPELLS.embrace;
const STEP = 1 / 60;
const bodies = (["teeth", "intruder", "phone", "pursuer"] as const).map((kind): [string, Body] => [kind, { height: CREATURES[kind]!.height, radius: KINDS[kind].radius }]);
const HOME: V3 = [0.4, 1.15, 6];
const PALM: V3 = [0.15, 1.3, 5.6];
const rig = new Rig(BONES);
const shape = armShape();

/** Every third corner of an arm at a moment, as the shader puts it. */
function skin(side: 1 | -1, t: number, body: Body): V3[] {
  poseArm(rig, side, t, body);
  const bones = new Float32Array(BONES.length * 12);
  rig.write(bones, 0, new Matrix4());
  const points: V3[] = [];
  for (let i = 0; i < shape.position.length / 3; i += 3) {
    const [x, y, z] = shape.position.slice(i * 3, i * 3 + 3) as V3;
    const [a, b, k] = shape.joint.slice(i * 4, i * 4 + 3) as V3;
    const row = (bone: number, r: number): number => bones[bone * 12 + r * 4]! * x + bones[bone * 12 + r * 4 + 1]! * y + bones[bone * 12 + r * 4 + 2]! * z + bones[bone * 12 + r * 4 + 3]!;
    points.push([0, 1, 2].map((r) => row(a, r) * (1 - k) + row(b, r) * k) as unknown as V3);
  }
  return points;
}
const gap = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const wristAt = (side: 1 | -1, t: number, body: Body): V3 => {
  poseArm(rig, side, t, body);
  return rig.point("hand", [0, ARM.wrist, 0]);
};

describe.each(bodies)("embrace around the %s", (_, body) => {
  const s = sizeFor(body);

  it("moves without a jump", () => {
    for (const side of [1, -1] as const) {
      let before = skin(side, 0, body);
      let steps = before.map(() => 0);
      for (let t = STEP; t <= lasts; t += STEP) {
        const now = skin(side, t, body);
        const far = now.map((p, i) => gap(p, before[i]!));
        // An arm of 2.7 units is out of the floor in 0.2 s. At the peak of that a fingertip makes 0.3 of its units in a picture.
        expect(Math.max(...far), `${side} at ${t}`).toBeLessThan(0.34 * s);
        // Nor does it start or stop dead: from one picture to the next it gains or loses a third of that at most.
        expect(Math.max(...far.map((v, i) => Math.abs(v - steps[i]!))), `${side} at ${t}`).toBeLessThan(0.12 * s);
        [before, steps] = [now, far];
      }
    }
  });

  it("lies around it from the moment it closes until it bursts, and never cuts into it", () => {
    for (let t = closes; t <= bursts; t += STEP) {
      for (const side of [1, -1] as const) {
        const [x, y, z] = wristAt(side, t, body);
        expect(z).toBeGreaterThan(body.radius);
        expect(z).toBeLessThan(body.radius + 0.25 * s);
        // Each hand reaches across to the other side.
        expect(x).toBeGreaterThan(0.1 * s);
        expect(x).toBeLessThan(0.4 * s);
        expect(Math.abs(y - lifts(t) - chestOf(body))).toBeLessThan(0.3 * s);
        const points = skin(side, t, body).filter((p) => p[1] > 0);
        // The hand itself stays off the floor, and off the face of whoever has one.
        expect(y - 0.17 * s).toBeGreaterThan(0);
        if (body.height > 1.5) expect(y + 0.17 * s - lifts(t)).toBeLessThan(body.height * 0.83);
        expect(Math.min(...points.map((p) => p[0]))).toBeLessThan(-body.radius * 0.8);
        for (const p of points) if (p[1] < body.height + lifts(t)) expect(Math.hypot(p[0], p[2]), `${side} at ${t}`).toBeGreaterThan(body.radius * 0.97);
      }
    }
  });

  it("breathes out and then holds it tighter before it bursts", () => {
    const wide = (t: number): number => wristAt(1, t, body)[2];
    expect(wide(0.92) - wide(1.15)).toBeGreaterThan(0.04 * s);
    expect(wide(0.92) - wide(0.58)).toBeGreaterThan(0.04 * s);
  });

  it("opens wide once it has burst", () => {
    expect(wristAt(1, bursts + 0.38, body)[0]).toBeGreaterThan(body.radius + 0.4 * s);
  });

  it("brings the star to him, never through the floor", () => {
    let before = starAt(0, body, HOME);
    expect(before.size).toBe(0);
    for (let t = STEP; t <= lasts; t += STEP) {
      const now = starAt(t, body, HOME);
      expect(now.at[1] - now.size).toBeGreaterThan(0);
      // Six metres in 0.4 s, eased, are half a metre a picture at the most.
      expect(gap(now.at, before.at)).toBeLessThan(0.62);
      expect(Math.abs(now.size - before.size)).toBeLessThan(0.12 * s);
      before = now;
    }
    expect(gap(starAt(ARRIVES, body, HOME).at, HOME)).toBeLessThan(0.01);
    expect(before.size).toBe(0);
  });

  it("bends its figure over the hug, and none of its strokes jump", () => {
    // Every stroke keeps its colour for good, so that is how it is found again.
    const at = (t: number): Map<number, { p: V3; wide: number }[]> => {
      const all = new Map<number, { p: V3; wide: number }[]>();
      drawKeeper(t, body, starWay(t, body, PALM), (p, wide, heat) => {
        const one = { p: [(p[3]! + p[6]!) / 2, (p[4]! + p[7]!) / 2, (p[5]! + p[8]!) / 2] as V3, wide };
        all.set(heat, [...(all.get(heat) ?? []), one]);
        for (let i = 0; i < 4; i++) expect(p[i * 3 + 1]).toBeGreaterThan(0);
        // It stays behind the one it holds until that one is gone.
        if (t < bursts) for (let i = 0; i < 4; i++) if (p[i * 3 + 1]! < body.height) expect(p[i * 3 + 2]).toBeLessThan(0);
      });
      return all;
    };
    let before = at(0);
    for (let t = STEP; t < END; t += STEP) {
      const now = at(t);
      for (const [heat, strokes] of before) for (const { p, wide } of strokes) {
        // One that is as thin as a hair may be gone in the next picture. The figure is 2.6 units high and stands within 0.3 s; that is 0.22 a picture at its fastest.
        if (wide > 0.009 * s) expect(Math.min(...(now.get(heat) ?? []).map((other) => gap(other.p, p))), `${heat} at ${t}`).toBeLessThan(0.3 * s);
      }
      before = now;
    }
    expect(bowAt(1.16) - bowAt(0.36)).toBeGreaterThan(0.6);
  });

  it("lets its little stars fly into his palm, and never through the floor", () => {
    let latest = Infinity;
    for (let t = 0; t <= lasts; t += STEP) {
      let count = 0;
      drawStars(t, body, HOME, PALM, (x, y, z, size, heat, turn) => {
        count++;
        expect(Number.isFinite(x + z + heat + turn)).toBe(true);
        expect(y - size).toBeGreaterThan(-0.01);
        if (t > ARRIVES) latest = Math.min(latest, gap([x, y, z], PALM));
      });
      expect(count).toBeLessThanOrEqual(MOST_STARS);
      if (t >= END) expect(count).toBe(0);
    }
    expect(latest).toBeLessThan(0.2);
  });

  it("keeps its loose strokes above the floor and within their number", () => {
    const strokes = new Strokes();
    for (let t = 0; t <= lasts; t += STEP) {
      let count = 0;
      strokes.draw(t, body, HOME, PALM, (p, wide, heat) => {
        count++;
        for (let i = 0; i < 4; i++) expect(p[i * 3 + 1]).toBeGreaterThan(0);
        expect(wide > 0 && Number.isFinite(p.reduce((sum, v) => sum + v, heat))).toBe(true);
      });
      expect(count).toBeLessThanOrEqual(MOST_STROKES);
      if (t >= END) expect(count).toBe(0);
    }
  });
});

it("lifts smoothly and at most 0.35 m", () => {
  expect(lifts(0)).toBe(0);
  expect(lifts(closes)).toBe(0);
  for (let t = STEP; t <= lasts; t += STEP) {
    expect(lifts(t)).toBeLessThanOrEqual(0.35);
    expect(Math.abs(lifts(t) - lifts(t - STEP))).toBeLessThan(0.02);
  }
});

it("beats and shines without a jump", () => {
  for (let t = STEP; t <= lasts; t += STEP) {
    // A beat takes 0.06 s to come, which is four pictures.
    expect(Math.abs(beatAt(t) - beatAt(t - STEP)), String(t)).toBeLessThan(0.45);
    expect(beatAt(t)).toBeLessThanOrEqual(1.2);
    expect(Math.abs(bowAt(t) - bowAt(t - STEP)), String(t)).toBeLessThan(0.09);
  }
  // Where the wave comes on or goes out it is off the end of the arm.
  expect(waveAt(bursts - 0.02)[0]).toBeGreaterThan(2.7);
  expect(waveAt(bursts + 0.26)[0]).toBeLessThan(0);
});

it("is gone after its last second", () => {
  for (const much of [poolAt, homeAt, warmthAt]) expect(much(END)).toBe(0);
  expect(goneAt(END)).toBe(1);
});

it("has a skin whose normals look outwards", () => {
  expect([...shape.position, ...shape.normal, ...shape.brush, ...shape.joint].every(Number.isFinite)).toBe(true);
  // The limb is a tube about the upright axis, so away from that axis is outwards.
  for (let i = 0; i < 31 * 30; i++) {
    const [x, , z, nx, , nz] = [...shape.position.slice(i * 3, i * 3 + 3), ...shape.normal.slice(i * 3, i * 3 + 3)] as [number, number, number, number, number, number];
    expect(x * nx + z * nz).toBeGreaterThan(0);
  }
});

it("shows nothing without a cast, and stays small", () => {
  const meshes: { visible: boolean; geometry: { index: { count: number }; instanceCount?: number } }[] = [];
  const view = { shared: {}, scene: { add: (mesh: never) => meshes.push(mesh), remove: () => {} } } as unknown as TownView;
  const layer = { dataset: {}, style: {} as Record<string, string>, remove: () => {} };
  const root = { ownerDocument: { createElement: () => layer }, prepend: () => {} } as unknown as HTMLElement;
  const spell = createEmbrace(view, root);
  const scene = { hero: { x: 0, z: 0, yaw: 0 }, palm: [0, 1, 0] as V3, eye: [0, 1.6, -3] as V3, clock: 0, dt: STEP, pace: 1, held: { x: 0, z: 6, ...bodies[0]![1] } };
  const at = (t: number): void => spell.show({ t, x: 0, z: 6, heading: 0 }, scene);
  const seen = (): boolean => meshes.some(({ visible }) => visible);
  expect(seen()).toBe(false);
  for (let t = 0; t < END; t += STEP) {
    at(t);
    expect(seen()).toBe(true);
    const triangles = meshes.reduce((sum, { geometry }) => sum + (geometry.index.count / 3) * (Number.isFinite(geometry.instanceCount) ? geometry.instanceCount! : 1), 0);
    expect(triangles).toBeLessThan(40_000);
  }
  at(lasts - 0.01);
  expect(seen()).toBe(false);
  at(1);
  spell.show(null, scene);
  expect(seen()).toBe(false);
  expect(layer.style.visibility).not.toBe("visible");
});
