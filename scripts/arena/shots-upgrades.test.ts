import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { WEAPON_NAMES } from "../../src/arena/weapons";
import type { Rgb } from "../../src/ui/campaign/town/mesh";
import type { Boxes } from "./boxes";
import { Rig, strike } from "./creatures/rig";
import { LEFT_GRIP_LOCAL, WEAPON_UPGRADES } from "./creatures/weapon-upgrades";
import {
  createShotEffects,
  FLARE_DURATION,
  MAX_SHOT_BOXES,
  nightlightMeteorPoint,
  SHARD_DURATION,
  SHOT_DURATIONS,
  SPLASH_DELAY,
  SPLASH_DURATION,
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

describe("upgraded weapon 3D models & dual-wield rig math", () => {
  it("keeps LEFT_GRIP_LOCAL rigid (det = +1) and mirrors the Lamplighter muzzle centerline symmetrically in heldL", () => {
    expect(LEFT_GRIP_LOCAL.determinant()).toBeCloseTo(1, 5);
    const muzzleRight = new THREE.Vector3(0.066, 0.275, -0.012);
    const inHeldL = muzzleRight.clone().applyMatrix4(LEFT_GRIP_LOCAL);
    // +x flips to -x (cancelling heldL's inverted +x = gun-down), +y stays +0.275 along barrel, z stays -0.012 along palmL.
    expect(inHeldL.x).toBeCloseTo(-0.066, 5);
    expect(inHeldL.y).toBeCloseTo(0.275, 5);
    expect(inHeldL.z).toBeCloseTo(-0.012, 5);
  });

  it("builds valid non-empty 3D painterly upgrade attachments with working animations for all 6 weapons", () => {
    for (const name of WEAPON_NAMES) {
      const creature = WEAPON_UPGRADES[name];
      expect(creature).toBeDefined();
      const rig = new Rig(creature.bones);
      const parts = creature.parts();
      expect(parts.length).toBeGreaterThanOrEqual(2);
      const totalFloats = parts.reduce((sum, part) => sum + part.mesh.data.length, 0);
      expect(totalFloats).toBeGreaterThan(200);
      for (const part of parts) {
        expect(() => rig.at(part.bone)).not.toThrow();
        for (let i = 0; i < part.mesh.data.length; i++) {
          expect(Number.isFinite(part.mesh.data[i]!)).toBe(true);
        }
      }
      for (const act of ["idle", "fire", "reload"] as const) {
        strike(creature, rig, { act, t: 0.08, time: 1.25, seed: 1, way: 0, speed: { ahead: 0, left: 0 } });
        const glow = creature.glow(act, 0.08, { act, t: 0.08, time: 1.25, seed: 1, way: 0, speed: { ahead: 0, left: 0 } });
        expect(Number.isFinite(glow.weak)).toBe(true);
      }
    }
  });
});

describe("upgraded weapon shot visuals & dual muzzle anchoring", () => {
  it("anchors dual-wield Lamplighter left-hand shots to muzzleLeft and emits double-helix ribbons + burst halo", () => {
    const muzzleR = [-0.28, 1.42, 0.5] as const;
    const muzzleL = [0.28, 1.42, 0.5] as const;
    const target = [0, 1.25, 8] as const;
    const eye = [0, 2.2, -3] as const;
    const shots = createShotEffects(101);

    shots.fire({ weapon: "lamplighter", from: muzzleL, to: target, hit: "weak", upgraded: true, hand: "left" });
    const { boxes, items } = mockBoxes();
    shots.show(boxes, 0.02, muzzleR, eye, 0, 0, 0, muzzleL);

    expect(items.length).toBeGreaterThan(30);
    expect(items.length).toBeLessThanOrEqual(MAX_SHOT_BOXES);
    expect(items.every(isFiniteBox)).toBe(true);

    // Muzzle flash & bolt origin should cluster near muzzleL (+0.28), not muzzleR (-0.28).
    const nearLeft = items.filter((b) => Math.hypot(b.pos[0] - muzzleL[0], b.pos[2] - muzzleL[2]) < 0.45);
    const nearRight = items.filter((b) => Math.hypot(b.pos[0] - muzzleR[0], b.pos[2] - muzzleR[2]) < 0.25);
    expect(nearLeft.length).toBeGreaterThanOrEqual(8);
    expect(nearRight.length).toBe(0);
  });

  it("sweeps a wide golden-silver Eclipse Crescent Energy Wave for upgraded Crescent", () => {
    const start = [0, 1.4, 0] as const;
    const more = Array.from({ length: 8 }, (_, i) => ({
      to: [(i - 3.5) * 0.4, 1.2, 7] as const,
      hit: (i < 3 ? "block" : "air") as "block" | "air",
      id: i < 3 ? i + 1 : null,
    }));
    const shots = createShotEffects(202);
    shots.fire({ weapon: "crescent", from: start, to: [0, 1.2, 7], hit: "block", more, upgraded: true });

    const { boxes, items } = mockBoxes();
    const eye = [0, 2.2, -3] as const;
    shots.show(boxes, 0.06, start, eye, 0, 0, 0);
    items.length = 0;
    shots.show(boxes, 0.05, start, eye, 0, 0, 0);

    expect(items.length).toBeGreaterThan(50);
    expect(items.length).toBeLessThanOrEqual(MAX_SHOT_BOXES);
    expect(items.every(isFiniteBox)).toBe(true);

    // Eclipse crescent wave fans broadly across X (> 1.4 m total lateral span).
    const xs = items.map((b) => b.pos[0]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(1.4);
  });

  it("renders upgraded Telescope Celestial Singularity Rail-Lance + crackling constellation resonance lightning arcs", () => {
    const start = [0, 1.4, 0] as const;
    const p1 = [0, 1.2, 6] as const;
    const resA = [2.6, 1.25, 7.2] as const;
    const resB = [-2.4, 1.25, 8.5] as const;
    const shots = createShotEffects(303);
    shots.fire({
      weapon: "telescope",
      from: start,
      to: [0, 1.2, 24],
      hit: "weak",
      more: [{ to: p1, hit: "weak", id: 1 }],
      upgraded: true,
      resonance: [
        { from: p1, to: resA },
        { from: p1, to: resB },
      ],
    });

    const { boxes, items } = mockBoxes();
    const eye = [0, 2.2, -3] as const;
    shots.show(boxes, 0.05, start, eye, 0, 0, 0);

    expect(items.length).toBeGreaterThan(100);
    expect(items.length).toBeLessThanOrEqual(MAX_SHOT_BOXES);
    expect(items.every(isFiniteBox)).toBe(true);

    // Resonance lightning arcs and star-flares must appear at both off-axis targets.
    const nearResA = items.filter((b) => Math.hypot(b.pos[0] - resA[0], b.pos[2] - resA[2]) < 1.0);
    const nearResB = items.filter((b) => Math.hypot(b.pos[0] - resB[0], b.pos[2] - resB[2]) < 1.0);
    expect(nearResA.length).toBeGreaterThanOrEqual(8);
    expect(nearResB.length).toBeGreaterThanOrEqual(8);
  });

  it("arcs upgraded Nightlight Meteor Shower shooting stars with glowing ribbons and firework bursts", () => {
    const start = [0, 1.4, 0] as const;
    const end = [0, 1.2, 8] as const;
    const mid = nightlightMeteorPoint(start, end, 0.5, 0.4);
    expect(mid[2]).toBeCloseTo(4, 1);
    expect(mid[1]).toBeGreaterThan(1.38);

    const shots = createShotEffects(404);
    for (let i = 0; i < 3; i++) {
      shots.fire({ weapon: "nightlight", from: start, to: [(i - 1) * 0.6, 1.2, 8], hit: "block", upgraded: true });
    }
    const { boxes, items } = mockBoxes();
    const eye = [0, 2.2, -3] as const;
    shots.show(boxes, 0.05, start, eye, 0, 0, 0);
    expect(items.length).toBeGreaterThan(30);
    expect(items.length).toBeLessThanOrEqual(MAX_SHOT_BOXES);
    expect(items.every(isFiniteBox)).toBe(true);
  });

  it("erupts a colossal 3D hemispherical Clockwork Supernova dome for upgraded Favorite Toy", () => {
    const start = [0, 1.4, 0] as const;
    const end = [0, 0.4, 8] as const;
    const shots = createShotEffects(505);
    shots.fire({ weapon: "toy", from: start, to: end, hit: "block", upgraded: true });
    // Deliberately omit `upgraded` on splash() to confirm auto-inheritance from upgraded toy fire.
    shots.splash({ x: end[0], y: end[1], z: end[2], radius: 3.0 });

    const { boxes, items } = mockBoxes();
    const eye = [0, 2.2, -3] as const;
    shots.show(boxes, SPLASH_DELAY + 0.06, start, eye, 0, 0, 0);
    items.length = 0;
    shots.show(boxes, 0.14, start, eye, 0, 0, 0);

    expect(items.length).toBeGreaterThan(75);
    expect(items.length).toBeLessThanOrEqual(MAX_SHOT_BOXES);
    expect(items.every(isFiniteBox)).toBe(true);

    // Supernova dome meridian ribs arch high above the splash center y (0.4 m -> > 1.3 m).
    const highDomeBoxes = items.filter((b) => Math.hypot(b.pos[0] - end[0], b.pos[2] - end[2]) < 4.0 && b.pos[1] > 1.3);
    expect(highDomeBoxes.length).toBeGreaterThanOrEqual(6);
  });

  it("renders upgraded Mirror Kaleidoscope Sovereign triple helices and floating glass portal diamonds", () => {
    const from = [0, 1.4, 0] as const;
    const hit1 = [0, 1.2, 6] as const;
    const hit2 = [3, 1.2, 8] as const;
    const hit3 = [-2.5, 1.2, 9.5] as const;
    const shots = createShotEffects(606);
    shots.fire({
      weapon: "mirror",
      from,
      to: hit1,
      hit: "weak",
      upgraded: true,
      bounces: [
        { from: hit1, to: hit2, hit: "block", id: 2 },
        { from: hit2, to: hit3, hit: "weak", id: 3 },
      ],
    });

    const { boxes, items } = mockBoxes();
    const eye = [0, 2.2, -3] as const;
    shots.show(boxes, 0.05, from, eye, 0, 0, 0);

    expect(items.length).toBeGreaterThan(100);
    expect(items.length).toBeLessThanOrEqual(MAX_SHOT_BOXES);
    expect(items.every(isFiniteBox)).toBe(true);

    // Rich portal frames & helices at bounce vertices (including linear pale gold + cyan + violet).
    const goldPortal = items.filter((b) => b.color[0] > 0.9 && b.color[1] > 0.78 && b.color[2] > 0.35 && b.color[2] < 0.65);
    expect(goldPortal.length).toBeGreaterThanOrEqual(8);
  });

  it("stays strictly within MAX_SHOT_BOXES under heavy upgraded stress across all 6 weapons and clears cleanly", () => {
    const shots = createShotEffects(707);
    const muzzleR = [-0.25, 1.4, 0.4] as const;
    const muzzleL = [0.25, 1.4, 0.4] as const;
    const eye = [0, 2.2, -3] as const;

    for (let i = 0; i < 36; i++) {
      const weapon = WEAPON_NAMES[i % WEAPON_NAMES.length]!;
      shots.fire({
        weapon,
        from: i % 2 === 0 ? muzzleR : muzzleL,
        to: [(i % 5) - 2, 1.2, 7],
        hit: "weak",
        upgraded: true,
        hand: i % 2 === 0 ? "right" : "left",
        ...(weapon === "telescope" && { resonance: [{ from: [0, 1.2, 7], to: [2.5, 1.2, 8] }] }),
      });
      if (weapon === "toy") shots.splash({ x: 0, y: 0.6, z: 7, radius: 3.2, upgraded: true });
    }

    const { boxes, items } = mockBoxes();
    shots.show(boxes, 0.02, muzzleR, eye, 0, 0, 0, muzzleL);
    expect(items.length).toBeLessThanOrEqual(MAX_SHOT_BOXES);
    expect(items.every(isFiniteBox)).toBe(true);

    const longest = Math.max(...Object.values(SHOT_DURATIONS), SPLASH_DELAY + SPLASH_DURATION * 1.5, SHARD_DURATION * 1.4, FLARE_DURATION, 1.4);
    for (let t = 0; t < longest + 0.6; t += 0.05) {
      items.length = 0;
      shots.show(boxes, 0.05, muzzleR, eye, 0, 0, 0, muzzleL);
    }
    expect(shots.active).toEqual({ shots: 0, splashes: 0, shards: 0, flares: 0, motes: 0 });
    expect(items.length).toBe(0);
  });
});
