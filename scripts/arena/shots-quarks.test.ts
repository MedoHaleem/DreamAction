import * as THREE from "three";
import { describe, expect, it } from "vitest";
import type { V3 } from "../../src/arena/banisher";
import type { TownView } from "../../src/ui/campaign/town/view";
import type { Boxes } from "./boxes";
import { createShotEffects, type ShotInput } from "./shots";
import { createCombatVfx } from "./vfx/combat";
import { createQuarksStage } from "./vfx/pool";

function createCountingBoxes(): { boxes: Boxes; count: () => number } {
  let added = 0;
  const boxes: Boxes = {
    meshes: [],
    clear: () => {
      added = 0;
    },
    add: () => {
      added++;
    },
    show: () => {},
    dispose: () => {},
  };
  return { boxes, count: () => added };
}

function makeMockView(): { view: TownView; vfxScene: THREE.Scene } {
  const vfxScene = new THREE.Scene();
  return {
    view: { vfx: vfxScene } as unknown as TownView,
    vfxScene,
  };
}

const MUZZLE: V3 = [0.25, 1.4, 0];
const MUZZLE_LEFT: V3 = [-0.25, 1.4, 0];
const EYE: V3 = [0, 2.2, -3.2];

function allTwelveWeaponShots(): ShotInput[] {
  return [
    // 1. Lamplighter (base + dual-wield upgraded left/right)
    { weapon: "lamplighter", from: MUZZLE, to: [0, 1.3, 8], hit: "weak" },
    { weapon: "lamplighter", from: MUZZLE_LEFT, to: [-0.4, 1.3, 9], hit: "block", upgraded: true, hand: "left" },
    { weapon: "lamplighter", from: MUZZLE, to: [0.4, 1.3, 9], hit: "weak", upgraded: true, hand: "right" },
    // 2. Crescent (base 9-pellet scatter + upgraded 14-pellet piercing eclipse wave)
    {
      weapon: "crescent",
      from: MUZZLE,
      to: [0, 1.25, 7],
      hit: "block",
      more: Array.from({ length: 8 }, (_, i) => ({ to: [(i - 3.5) * 0.35, 1.2, 7] as const, hit: "block" as const, id: i })),
    },
    {
      weapon: "crescent",
      from: MUZZLE,
      to: [0, 1.25, 8],
      hit: "weak",
      upgraded: true,
      more: Array.from({ length: 13 }, (_, i) => ({ to: [(i - 6) * 0.28, 1.2, 8] as const, hit: "block" as const, id: i })),
    },
    // 3. Telescope (base piercing rail + upgraded Constellation Resonance chains)
    {
      weapon: "telescope",
      from: MUZZLE,
      to: [0, 1.35, 18],
      hit: "weak",
      more: [{ to: [0, 1.35, 10], hit: "block", id: 1 }],
    },
    {
      weapon: "telescope",
      from: MUZZLE,
      to: [0, 1.35, 20],
      hit: "weak",
      upgraded: true,
      more: [{ to: [0, 1.35, 11], hit: "block", id: 2 }],
      resonance: [
        { from: [0, 1.35, 11], to: [3.2, 1.3, 12.5] },
        { from: [3.2, 1.3, 12.5], to: [-2.8, 1.25, 14] },
      ],
    },
    // 4. Nightlight (base flutter dart + upgraded aurora meteor shower)
    { weapon: "nightlight", from: MUZZLE, to: [0.4, 1.3, 9], hit: "block" },
    { weapon: "nightlight", from: MUZZLE, to: [-0.5, 1.35, 11], hit: "weak", upgraded: true },
    // 5. Favorite Toy (base lob + upgraded supernova lob)
    { weapon: "toy", from: MUZZLE, to: [0, 0.8, 10], hit: "block" },
    { weapon: "toy", from: MUZZLE, to: [1.2, 0.8, 11], hit: "weak", upgraded: true },
    // 6. Mirror (base 2-hop ricochet + upgraded 5-hop kaleidoscope prism web)
    {
      weapon: "mirror",
      from: MUZZLE,
      to: [0, 1.3, 9],
      hit: "block",
      bounces: [
        { from: [0, 1.3, 9], to: [4, 1.25, 12], hit: "block", id: 1 },
        { from: [4, 1.25, 12], to: [-2, 1.3, 15], hit: "weak", id: 2 },
      ],
    },
    {
      weapon: "mirror",
      from: MUZZLE,
      to: [0, 1.3, 8],
      hit: "block",
      upgraded: true,
      bounces: [
        { from: [0, 1.3, 8], to: [3.5, 1.3, 10], hit: "block", id: 1 },
        { from: [3.5, 1.3, 10], to: [-3.0, 1.3, 12], hit: "block", id: 2 },
        { from: [-3.0, 1.3, 12], to: [2.5, 1.3, 15], hit: "block", id: 3 },
        { from: [2.5, 1.3, 15], to: [-2.0, 1.3, 17], hit: "block", id: 4 },
        { from: [-2.0, 1.3, 17], to: [0.5, 1.3, 19], hit: "weak", id: 5 },
      ],
    },
  ];
}

describe("createShotEffects three.quarks integration", () => {
  it("routes all 6 weapons (base + upgraded) and splashes through owned QuarksStage when view is passed, emitting 0 boxes", () => {
    const { view, vfxScene } = makeMockView();
    const { boxes, count } = createCountingBoxes();
    const shots = createShotEffects(1337, view);

    // Owned stage mounted BatchedRenderer + emitter hierarchy inside view.vfx.
    expect(vfxScene.children.length).toBeGreaterThan(1);

    for (const input of allTwelveWeaponShots()) {
      shots.fire(input);
    }
    shots.splash({ x: 0, y: 0.4, z: 10, radius: 2.6, upgraded: false });
    shots.splash({ x: 1.2, y: 0.4, z: 11, radius: 4.4, upgraded: true });

    expect(shots.active.shots).toBeGreaterThanOrEqual(6);
    expect(shots.active.splashes).toBe(2);
    expect(shots.active.shards).toBeGreaterThanOrEqual(5);

    // Step across flight & delayed splash detonation (SPLASH_DELAY = 0.085s).
    for (let i = 0; i < 8; i++) {
      shots.show(boxes, 1 / 60, MUZZLE, EYE, 0, 0, 0, MUZZLE_LEFT);
    }

    // Quarks path must emit 0 legacy cubes to Boxes.
    expect(count()).toBe(0);
    expect(shots.active.motes).toBeGreaterThan(0);

    // clear() resets active counts across both solar & prism modules.
    shots.clear();
    expect(shots.active).toEqual({ shots: 0, splashes: 0, shards: 0, flares: 0, motes: 0 });

    // dispose() tears down the owned QuarksStage completely (removes BatchedRenderer & emitters from vfxScene).
    shots.dispose?.();
    expect(vfxScene.children.length).toBe(0);

    // Safe no-ops after dispose.
    expect(() => {
      shots.fire({ weapon: "lamplighter", from: MUZZLE, to: [0, 1.2, 8], hit: "block" });
      shots.splash({ x: 0, y: 0.5, z: 8, radius: 2.6 });
      shots.show(boxes, 1 / 60, MUZZLE, EYE, 0, 0, 0, MUZZLE_LEFT);
      shots.dispose?.();
    }).not.toThrow();
  });

  it("shares an external QuarksStage without double-updating or disposing caller-owned stage", () => {
    const { view, vfxScene } = makeMockView();
    const sharedStage = createQuarksStage(vfxScene);
    const { boxes, count } = createCountingBoxes();
    const shots = createShotEffects(1337, view, sharedStage);

    // Tight shared GPU draw-call budget across ALL 6 weapons combined.
    expect(sharedStage.stats.batches).toBeLessThanOrEqual(10);

    for (const input of allTwelveWeaponShots()) {
      shots.fire(input);
    }
    shots.splash({ x: 1.5, y: 0.3, z: 10.5, radius: 4.4, upgraded: true });

    // Calling shots.show() alone must NOT advance sharedStage; caller owns sharedStage.update(dt).
    shots.show(boxes, 1 / 60, MUZZLE, EYE, 0, 0, 0, MUZZLE_LEFT);
    expect(count()).toBe(0);

    // Stepping sharedStage drives all registered solar + prism systems cleanly.
    for (let i = 0; i < 10; i++) {
      shots.show(boxes, 1 / 60, MUZZLE, EYE, 0, 0, 0, MUZZLE_LEFT);
      sharedStage.update(1 / 60);
    }
    expect(sharedStage.stats.particles).toBeGreaterThan(0);

    // Every live particle on the shared stage must have finite coordinates and colors.
    for (const batch of sharedStage.batchRenderer.batches) {
      for (const sys of batch.systems) {
        for (let i = 0; i < sys.particleNum; i++) {
          const p = sys.particles[i];
          expect(Number.isFinite(p.position.x) && Number.isFinite(p.position.y) && Number.isFinite(p.position.z)).toBe(true);
          expect(Number.isFinite(p.color.x) && Number.isFinite(p.color.w)).toBe(true);
        }
      }
    }

    // Disposing shots with a sharedStage must clear shots WITHOUT disposing sharedStage or removing BatchedRenderer.
    shots.dispose?.();
    expect(shots.active).toEqual({ shots: 0, splashes: 0, shards: 0, flares: 0, motes: 0 });
    expect(vfxScene.children).toContain(sharedStage.batchRenderer);
    expect(sharedStage.stats.systems).toBeGreaterThan(0);

    // Caller still cleanly tears down sharedStage.
    sharedStage.dispose();
    expect(vfxScene.children.length).toBe(0);
  });

  it("enforces combined real-wiring draw-call budget (<= 10 GPU batches) across stage + shots + combatVfx", () => {
    const { view, vfxScene } = makeMockView();
    const stage = createQuarksStage(vfxScene);
    const shots = createShotEffects(1337, view, stage);
    const combat = createCombatVfx(stage);
    const { boxes, count } = createCountingBoxes();

    // Matches exact arena/page.ts & levels/page.ts shared-stage wiring: <= 10 GPU draw-call batches total!
    expect(stage.stats.batches).toBeLessThanOrEqual(10);

    for (const input of allTwelveWeaponShots()) {
      shots.fire(input);
    }
    shots.splash({ x: 1.0, y: 0.4, z: 10.0, radius: 4.4, upgraded: true });
    combat.syncRings([{ id: "r1", pos: [2, 1.3, 6], heading: 0.4, radius: 0.9, age: 0.2 }]);
    combat.syncBolts([
      { id: "b1", kind: "horn-peal", by: 1, pos: [-2, 1.4, 7], vel: [0, 0, -6], radius: 0.3, age: 0.1 },
      { id: "b2", kind: "lampeel-ember", by: 2, pos: [1, 1.4, 8], vel: [1, 0, -5], radius: 0.25, age: 0.1, hasCustomMesh: true },
      { id: "goal", kind: "crank", by: -1, pos: [0, 1, 9], vel: [0, 0, 0], radius: 0.4, age: 0 },
    ]);
    combat.syncClusters([{ id: "c1", pos: [0.5, 0.5, 9], age: 0.15 }]);
    combat.burst([0, 1.2, 8], "weak");
    combat.burst([1, 1.0, 8], "stone");
    combat.burst([-1, 0.2, 7], "needle-slam");
    combat.bossTrail([0, 1.6, 10], [0, 0, -4]);

    for (let i = 0; i < 6; i++) {
      shots.show(boxes, 1 / 60, MUZZLE, EYE, 0, 0, 0, MUZZLE_LEFT);
      combat.update(1 / 60);
      stage.update(1 / 60);
    }

    expect(count()).toBe(0);
    expect(stage.stats.batches).toBeLessThanOrEqual(10);
    expect(stage.stats.particles).toBeGreaterThan(0);

    shots.clear();
    combat.clear();
    stage.clear();
    expect(stage.stats.particles).toBe(0);

    shots.dispose?.();
    combat.clear();
    stage.dispose();
    expect(vfxScene.children.length).toBe(0);
  });
});
