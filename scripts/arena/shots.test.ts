import * as THREE from "three";
import { describe, expect, it } from "vitest";
import type { Rgb } from "../../src/ui/campaign/town/mesh";
import type { Boxes } from "./boxes";
import {
  createShotEffects,
  FLARE_DURATION,
  MAX_SHOT_BOXES,
  mirrorHelixPoint,
  nightlightFlutterPoint,
  SHARD_DURATION,
  SHOT_DURATIONS,
  SPLASH_DELAY,
  SPLASH_DURATION,
  toyArcPoint,
} from "./shots";

interface RecordedBox {
  pos: [number, number, number];
  scale: [number, number, number];
  color: Rgb;
  glow: number;
}

function mockBoxes(): { boxes: Boxes; items: RecordedBox[] } {
  const items: RecordedBox[] = [];
  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const boxes: Boxes = {
    meshes: [],
    clear: () => {
      items.length = 0;
    },
    add(matrix, color, glow = 0) {
      matrix.decompose(p, q, s);
      items.push({ pos: [p.x, p.y, p.z], scale: [s.x, s.y, s.z], color: [...color] as Rgb, glow });
    },
    show: () => {},
    dispose: () => {},
  };
  return { boxes, items };
}

const isFiniteBox = (box: RecordedBox): boolean =>
  box.pos.every(Number.isFinite) && box.scale.every(Number.isFinite) && box.color.every(Number.isFinite) && Number.isFinite(box.glow);

describe("shared weapon shot visuals", () => {
  it("renders The Lamplighter street-lantern flame bolt, rising wick embers, and 4-point impact star bloom", () => {
    const start = [0, 1.4, 0] as const;
    const end = [0, 1.2, 8] as const;
    const shots = createShotEffects(11);
    shots.fire({ weapon: "lamplighter", from: start, to: end, hit: "weak" });

    expect(shots.active.flares).toBe(1);
    expect(shots.active.motes).toBeGreaterThanOrEqual(5);

    const { boxes, items } = mockBoxes();
    const eye = [0, 2.2, -3] as const;
    // Flight frame: warm halo muzzle + teardrop flame bolt + wick-ember flecks.
    shots.show(boxes, 0.02, start, eye, 0, 0, 0);
    items.length = 0;
    shots.show(boxes, 0.03, start, eye, 0, 0, 0);
    expect(items.length).toBeGreaterThan(20);
    expect(items.length).toBeLessThanOrEqual(MAX_SHOT_BOXES);
    expect(items.every(isFiniteBox)).toBe(true);

    // Impact bloom & buoyant rising embers.
    items.length = 0;
    shots.show(boxes, 0.06, start, eye, 0, 0, 0);
    const nearImpact = items.filter((b) => Math.hypot(b.pos[0] - end[0], b.pos[2] - end[2]) < 0.8);
    expect(nearImpact.length).toBeGreaterThanOrEqual(5);
    // Warm amber/gold palette (red > blue).
    expect(nearImpact.every((b) => b.color[0] >= b.color[2])).toBe(true);
  });

  it("renders The Crescent twin lunar muzzle blast arcs, 9 tumbling crescent slivers, and moon-glint slashes", () => {
    const start = [0, 1.4, 0] as const;
    const more = Array.from({ length: 8 }, (_, i) => ({
      to: [(i - 3.5) * 0.35, 1.15 + ((i % 3) - 1) * 0.15, 6] as const,
      hit: (i < 4 ? "block" : "air") as "block" | "air",
      id: i < 4 ? i + 1 : null,
    }));
    const shots = createShotEffects(22);
    shots.fire({ weapon: "crescent", from: start, to: [0, 1.2, 6], hit: "block", more });

    expect(shots.active.shots).toBe(9);
    expect(shots.active.flares).toBeGreaterThanOrEqual(4);

    const { boxes, items } = mockBoxes();
    const eye = [0, 2.2, -3] as const;
    shots.show(boxes, 0.05, start, eye, 0, 0, 0);
    expect(items.length).toBeGreaterThan(30);
    expect(items.length).toBeLessThanOrEqual(MAX_SHOT_BOXES);
    expect(items.every(isFiniteBox)).toBe(true);

    // Distinct gold + moon-silver highlights present.
    const moonSilver = items.filter((b) => b.color[2] > 0.85 && b.color[0] > 0.8);
    expect(moonSilver.length).toBeGreaterThanOrEqual(5);
  });

  it("renders The Telescope celestial orrery beam, spinning astrolabe rings, and 5-point pierce flares at every hit", () => {
    const start = [0, 1.4, 0] as const;
    const p1 = [0, 1.2, 4.5] as const;
    const p2 = [0, 1.2, 7.5] as const;
    const p3 = [0, 1.2, 10.5] as const;
    const shots = createShotEffects(33);
    shots.fire({
      weapon: "telescope",
      from: start,
      to: [0, 1.2, 40],
      hit: "air",
      more: [
        { to: p1, hit: "block", id: 1 },
        { to: p2, hit: "weak", id: 2 },
        { to: p3, hit: "block", id: 3 },
      ],
    });

    // Piercing Telescope emits ONE unified celestial orrery beam + 3 pierce compass-star flares!
    expect(shots.active.shots).toBe(1);
    expect(shots.active.flares).toBe(3);

    const { boxes, items } = mockBoxes();
    const eye = [0, 2.2, -3] as const;
    shots.show(boxes, 0.06, start, eye, 0, 0, 0);
    expect(items.length).toBeGreaterThan(55);
    expect(items.length).toBeLessThanOrEqual(MAX_SHOT_BOXES);
    expect(items.every(isFiniteBox)).toBe(true);

    // Verify cobalt orbital aura + 5-point compass-star flares appear right at all 3 pierced enemy positions.
    const cobaltBoxes = items.filter((b) => b.color[2] > 0.7 && b.color[0] < 0.35);
    expect(cobaltBoxes.length).toBeGreaterThanOrEqual(6);
    for (const pt of [p1, p2, p3]) {
      const near = items.filter((b) => Math.hypot(b.pos[0] - pt[0], b.pos[2] - pt[2]) < 0.85);
      expect(near.length).toBeGreaterThanOrEqual(4);
    }
  });

  it("renders The Nightlight fluttering nursery-star darts and firefly motes lightly across rapid-fire bursts", () => {
    const start = [0, 1.4, 0] as const;
    const end = [0, 1.2, 7] as const;
    const flutter = nightlightFlutterPoint(start, end, 0.5, 0.5);
    expect(flutter[2]).toBeCloseTo(3.5, 2);
    expect(Math.hypot(flutter[0], flutter[1] - 1.3)).toBeGreaterThan(0.01);

    const shots = createShotEffects(44);
    // Fire 3 consecutive rapid shots to verify tint cycling (buttercup, peach, moonlight-aqua) & low box budget.
    for (let i = 0; i < 3; i++) {
      shots.fire({ weapon: "nightlight", from: start, to: [i * 0.2 - 0.2, 1.2, 7], hit: "block" });
    }

    const { boxes, items } = mockBoxes();
    const eye = [0, 2.2, -3] as const;
    shots.show(boxes, 0.03, start, eye, 0, 0, 0);
    // Crisp and light per shot even with 3 darts + muzzle + fireflies active simultaneously.
    expect(items.length).toBeGreaterThan(18);
    expect(items.length).toBeLessThan(80);
    expect(items.every(isFiniteBox)).toBe(true);

    // Moonlight-aqua tint appears among the cycled nursery tints.
    const aqua = items.filter((b) => b.color[2] > 0.9 && b.color[1] > 0.85 && b.color[0] < 0.75);
    expect(aqua.length).toBeGreaterThanOrEqual(2);
  });

  it("flies The Favorite Toy star-marble along a parabolic lob arc and expands a 3D starburst splash ring", () => {
    const start = [0, 1.4, 0] as const;
    const end = [0, 1.2, 8] as const;
    const mid = toyArcPoint(start, end, 0.5);
    expect(mid[2]).toBeCloseTo(4, 4);
    expect(mid[1]).toBeGreaterThan(1.3 + 0.25);

    const shots = createShotEffects(101);
    shots.fire({ weapon: "toy", from: start, to: end, hit: "block" });
    shots.splash({ x: end[0], y: end[1], z: end[2], radius: 2.6 });

    const { boxes, items } = mockBoxes();
    const eye = [0, 2.2, -3] as const;
    shots.show(boxes, 0.02, start, eye, 0, 0, 0);
    items.length = 0;
    shots.show(boxes, 0.03, start, eye, 0, 0, 0);
    expect(items.length).toBeGreaterThan(15);
    expect(items.every(isFiniteBox)).toBe(true);

    items.length = 0;
    shots.show(boxes, SPLASH_DELAY + 0.05, start, eye, 0, 0, 0);
    expect(items.length).toBeGreaterThan(35);
    expect(items.length).toBeLessThanOrEqual(MAX_SHOT_BOXES);
    expect(items.every(isFiniteBox)).toBe(true);

    const distinctColors = new Set(items.map((b) => b.color.map((c) => Math.round(c * 20)).join(",")));
    expect(distinctColors.size).toBeGreaterThanOrEqual(4);

    items.length = 0;
    shots.show(boxes, 0.16, start, eye, 0, 0, 0);
    const maxRadialFromSplash = Math.max(...items.map((b) => Math.hypot(b.pos[0] - end[0], b.pos[2] - end[2])));
    expect(maxRadialFromSplash).toBeGreaterThan(1.8);
  });

  it("renders The Mirror prismatic chromatic split beams and floating reflection shards on ricochet bounces", () => {
    const from = [0, 1.4, 0] as const;
    const hit1 = [0, 1.2, 6] as const;
    const hit2 = [3, 1.2, 8] as const;
    const hit3 = [-2, 1.2, 9] as const;

    const pA = mirrorHelixPoint(from, hit1, 0.5, 0, 0.08);
    const pB = mirrorHelixPoint(from, hit1, 0.5, Math.PI, 0.08);
    expect(Math.hypot(pA[0] - pB[0], pA[1] - pB[1], pA[2] - pB[2])).toBeCloseTo(0.16, 4);

    const shots = createShotEffects(202);
    shots.fire({
      weapon: "mirror",
      from,
      to: hit1,
      hit: "weak",
      bounces: [
        { from: hit1, to: hit2, hit: "block", id: 2 },
        { from: hit2, to: hit3, hit: "weak", id: 3 },
      ],
    });

    expect(shots.active.shards).toBe(3);
    expect(shots.active.shots).toBe(3);

    const { boxes, items } = mockBoxes();
    const eye = [0, 2.2, -3] as const;
    shots.show(boxes, 0.04, from, eye, 0, 0, 0);

    expect(items.length).toBeGreaterThan(40);
    expect(items.length).toBeLessThanOrEqual(MAX_SHOT_BOXES);
    expect(items.every(isFiniteBox)).toBe(true);

    const coolBoxes = items.filter((b) => b.color[2] > 0.75);
    expect(coolBoxes.length).toBeGreaterThan(20);

    for (const vertex of [hit1, hit2, hit3]) {
      const near = items.some((b) => Math.hypot(b.pos[0] - vertex[0], b.pos[1] - vertex[1], b.pos[2] - vertex[2]) < 0.65);
      expect(near).toBe(true);
    }
  });

  it("keeps instance count strictly bounded under heavy rapid fire across all 6 weapons and expires cleanly to zero", () => {
    const shots = createShotEffects(303);
    const muzzle = [0, 1.4, 0] as const;
    const eye = [0, 2.2, -3] as const;

    for (let i = 0; i < 42; i++) {
      const weapon = (["lamplighter", "crescent", "telescope", "nightlight", "toy", "mirror"] as const)[i % 6]!;
      shots.fire({ weapon, from: muzzle, to: [(i % 5) - 2, 1.1, 5 + (i % 4)], hit: "block" });
      if (weapon === "toy") shots.splash({ x: 0, y: 1, z: 6, radius: 2.6 });
    }

    const { boxes, items } = mockBoxes();
    shots.show(boxes, 0.02, muzzle, eye, 0, 0, 0);
    expect(items.length).toBeLessThanOrEqual(MAX_SHOT_BOXES);
    expect(items.every(isFiniteBox)).toBe(true);

    const longest = Math.max(...Object.values(SHOT_DURATIONS), SPLASH_DELAY + SPLASH_DURATION, SHARD_DURATION, FLARE_DURATION, 1.2);
    for (let t = 0; t < longest + 0.5; t += 0.05) {
      items.length = 0;
      shots.show(boxes, 0.05, muzzle, eye, 0, 0, 0);
    }
    expect(shots.active).toEqual({ shots: 0, splashes: 0, shards: 0, flares: 0, motes: 0 });
    expect(items.length).toBe(0);
  });
});
