import * as THREE from "three";
import { RenderMode, type ParticleSystem } from "three.quarks";
import { describe, expect, it } from "vitest";
import { hex } from "../../../src/ui/campaign/town/mesh";
import {
  COMBAT_MESH_COLORS,
  createCombatVfx,
  type BoltSyncItem,
  type ClusterSyncItem,
  type ImpactBurstKind,
  type RingSyncItem,
} from "./combat";
import { createQuarksStage, type QuarksStage } from "./pool";

function assertAllParticlesFinite(stage: QuarksStage): number {
  let total = 0;
  for (const batch of stage.batchRenderer.batches) {
    for (const ps of batch.systems as Set<ParticleSystem>) {
      expect(ps.softParticles).toBe(false);
      expect(ps.autoDestroy).toBe(false);
      for (let i = 0; i < ps.particleNum; i++) {
        const p = ps.particles[i]!;
        total++;
        expect(Number.isFinite(p.position.x)).toBe(true);
        expect(Number.isFinite(p.position.y)).toBe(true);
        expect(Number.isFinite(p.position.z)).toBe(true);
        expect(Number.isFinite(p.velocity.x)).toBe(true);
        expect(Number.isFinite(p.velocity.y)).toBe(true);
        expect(Number.isFinite(p.velocity.z)).toBe(true);
        expect(Number.isFinite(p.size.x)).toBe(true);
        expect(Number.isFinite(p.size.y)).toBe(true);
        expect(Number.isFinite(p.size.z)).toBe(true);
        expect(Number.isFinite(p.color.x)).toBe(true);
        expect(Number.isFinite(p.color.y)).toBe(true);
        expect(Number.isFinite(p.color.z)).toBe(true);
        expect(Number.isFinite(p.color.w)).toBe(true);

        if (ps.renderMode === RenderMode.StretchedBillBoard) {
          const speed = Math.hypot(p.velocity.x, p.velocity.y, p.velocity.z);
          expect(speed).toBeGreaterThan(0.01);
        }
      }
    }
  }
  return total;
}

function stepFrames(stage: QuarksStage, updateCombat: (dt: number) => void, frames: number, dt = 1 / 60): void {
  for (let i = 0; i < frames; i++) {
    updateCombat(dt);
    stage.update(dt);
    assertAllParticlesFinite(stage);
  }
}

describe("CombatVfx — enemy projectiles, clusters, boss trails, and universal impact bursts", () => {
  it("syncRings adds, moves, widens, and cleanly retires Phone sonic rings with a shatter pop", () => {
    const stage = createQuarksStage(new THREE.Scene());
    const combat = createCombatVfx(stage);

    expect(combat.active).toEqual({ rings: 0, bolts: 0, clusters: 0 });

    const ringA: RingSyncItem = { id: 1, pos: [0, 1.35, 2], heading: 0, radius: 0.25, age: 0.03 };
    const ringB: RingSyncItem = { id: "r-2", pos: [3, 1.35, -1], heading: Math.PI / 2, radius: 0.5, age: 0.2 };

    combat.syncRings([ringA, ringB]);
    expect(combat.active.rings).toBe(2);
    stepFrames(stage, combat.update, 6);
    expect(stage.stats.particles).toBeGreaterThan(10);

    // Move and widen ring A, drop ring B (must release ring B and trigger sonic shatter burst).
    combat.syncRings([
      { id: 1, pos: [0, 1.35, 5.5], heading: 0.1, radius: 0.55, age: 0.45 },
    ]);
    expect(combat.active.rings).toBe(1);
    stepFrames(stage, combat.update, 4);
    expect(stage.stats.particles).toBeGreaterThan(10);

    // Remove remaining ring and let trails + shatter pops dissipate completely.
    combat.syncRings([]);
    expect(combat.active.rings).toBe(0);
    stepFrames(stage, combat.update, 45, 1 / 30);
    expect(stage.stats.particles).toBe(0);

    stage.dispose();
  });

  it("syncBolts strictly skips static shootable goals (by < 0) and emits zero particles for them", () => {
    const stage = createQuarksStage(new THREE.Scene());
    const combat = createCombatVfx(stage);

    const staticGoals: BoltSyncItem[] = [
      { id: 100, kind: "crank", by: -1, pos: [2, 1.2, 4], vel: [0, 0, 0], radius: 0.4, age: 1.0, hasCustomMesh: true },
      { id: 101, kind: "relay", by: -1, pos: [-2, 1.5, 6], vel: [0, 0, 0], radius: 0.35, age: 2.0 },
      { id: 102, kind: "clock-heart", by: -2, pos: [0, 2.0, 8], vel: [0, 0, 0], radius: 0.5, age: 3.0 },
      { id: 103, kind: "ring", by: -1, pos: [1, 1.0, 1], vel: [0, 0, 1], radius: 0.5, age: 0.2 },
    ];

    combat.syncBolts(staticGoals);
    expect(combat.active.bolts).toBe(0);
    stepFrames(stage, combat.update, 5);
    expect(stage.stats.particles).toBe(0);

    // Removing them also must not trigger any detonation pop.
    combat.syncBolts([]);
    stepFrames(stage, combat.update, 3);
    expect(stage.stats.particles).toBe(0);

    stage.dispose();
  });

  it("syncBolts routes ring, upgrades horn-peal & fallback bolts, and attaches themed wakes to all 21 bespoke enemy bolts", () => {
    const stage = createQuarksStage(new THREE.Scene());
    const combat = createCombatVfx(stage);

    // 1. Ring + 5-way Horn Peal + generic fallback orb + mixed static goal (skipped).
    const initialBolts: BoltSyncItem[] = [
      { id: 1, kind: "ring", by: 3, pos: [0, 1.3, 0], vel: [0, 0, 8], radius: 0.52, age: 0.2 },
      { id: 2, kind: "horn-peal", by: 4, pos: [-1, 1.4, 2], vel: [-2, 0, 9], radius: 0.28, age: 0.1 },
      { id: 3, kind: "horn-peal", by: 4, pos: [0, 1.4, 2], vel: [0, 0, 9], radius: 0.28, age: 0.1 },
      { id: 4, kind: "horn-peal", by: 4, pos: [1, 1.4, 2], vel: [2, 0, 9], radius: 0.28, age: 0.1 },
      { id: 5, kind: "ember", by: 7, pos: [2, 1.1, 3], vel: [4, 0.5, 6], radius: 0.26, age: 0.15 },
      { id: 99, kind: "seal-bar", by: -1, pos: [5, 1.0, 5], vel: [0, 0, 0], radius: 0.4, age: 5.0 },
    ];

    combat.syncBolts(initialBolts);
    expect(combat.active.bolts).toBe(5);
    stepFrames(stage, combat.update, 6);
    expect(stage.stats.particles).toBeGreaterThan(20);

    // Advance positions across a frame.
    combat.syncBolts(
      initialBolts.map((b) => ({
        ...b,
        pos: [b.pos[0] + b.vel[0] * 0.05, b.pos[1] + b.vel[1] * 0.05, b.pos[2] + b.vel[2] * 0.05],
        age: b.age + 0.05,
      })),
    );
    expect(combat.active.bolts).toBe(5);
    stepFrames(stage, combat.update, 4);

    // Retire all and verify shatter / bolt-pop bursts finish cleanly.
    combat.syncBolts([]);
    expect(combat.active.bolts).toBe(0);
    stepFrames(stage, combat.update, 45, 1 / 30);
    expect(stage.stats.particles).toBe(0);

    // 2. All 21 bespoke enemy bolt kinds (hasCustomMesh: true, by >= 0).
    const bespokeKinds = [
      // Fire / Heat
      "lampeel-ember", "stoker-coal", "organ-shell", "tallow-wax", "leviathan-spit",
      // Sonic / Arcane / Glass
      "earhorn-ring", "scream-glass", "formalin-ampoule", "wrong-vial", "ticket",
      // Liquid / Paint / Organic
      "blank-paint", "cistern-drop", "cloche-glob",
      // Clockwork / Debris
      "pill", "chair-splinter", "rocker-hook", "sleeper-bar", "cork", "cork-back", "wrong-box", "wrong-crate",
    ];

    // Feed in waves so every single kind gets live wake frames & clean retirement.
    for (let offset = 0; offset < bespokeKinds.length; offset += 7) {
      const slice = bespokeKinds.slice(offset, offset + 7);
      const wave: BoltSyncItem[] = slice.map((kind, i) => ({
        id: `bespoke-${offset + i}`,
        kind,
        by: 10 + i,
        pos: [i * 1.5, 1.3, 0],
        vel: [0, 0, 7],
        radius: 0.25,
        age: 0.05,
        hasCustomMesh: true,
      }));
      combat.syncBolts(wave);
      expect(combat.active.bolts).toBe(slice.length);
      stepFrames(stage, combat.update, 5);
      expect(stage.stats.particles).toBeGreaterThan(0);

      // Move forward so trails record multiple history vertices.
      combat.syncBolts(
        wave.map((b) => ({
          ...b,
          pos: [b.pos[0], b.pos[1], b.pos[2] + 1.2],
          age: b.age + 0.12,
        })),
      );
      stepFrames(stage, combat.update, 4);

      combat.syncBolts([]);
      expect(combat.active.bolts).toBe(0);
      stepFrames(stage, combat.update, 35, 1 / 30);
      expect(stage.stats.particles).toBe(0);
    }

    stage.dispose();
  });

  it("syncClusters tracks spinning brass cluster bomblets and pops firework bursts on detonation", () => {
    const stage = createQuarksStage(new THREE.Scene());
    const combat = createCombatVfx(stage);

    const clusters: ClusterSyncItem[] = [
      { id: "c1", pos: [-1, 0.35, 3], age: 0.05 },
      { id: "c2", pos: [0, 0.6, 4], age: 0.12 },
      { id: "c3", pos: [1.2, 0.25, 3.5], age: 0.18 },
    ];

    combat.syncClusters(clusters);
    expect(combat.active.clusters).toBe(3);
    stepFrames(stage, combat.update, 6);
    const liveWhileFlying = stage.stats.particles;
    expect(liveWhileFlying).toBeGreaterThan(15);

    // Bounce along floor, then detonate c2 and c3.
    combat.syncClusters([
      { id: "c1", pos: [-1.4, 0.18, 3.8], age: 0.22 },
    ]);
    expect(combat.active.clusters).toBe(1);
    stepFrames(stage, combat.update, 2);
    // Detonation burst (ring + confetti + sparks + star) emits substantial fresh particles.
    expect(stage.stats.particles).toBeGreaterThan(30);

    // Detonate final cluster and let firework confetti + sparks settle to 0.
    combat.syncClusters([]);
    expect(combat.active.clusters).toBe(0);
    stepFrames(stage, combat.update, 50, 1 / 30);
    expect(stage.stats.particles).toBe(0);

    stage.dispose();
  });

  it("emits valid NaN-free particles for every ImpactBurstKind variant and bossTrail within tight draw-call budget", () => {
    const stage = createQuarksStage(new THREE.Scene());
    const combat = createCombatVfx(stage);

    const kinds: readonly ImpactBurstKind[] = [
      "hit",
      "weak",
      "stone",
      "mirror",
      "fall",
      "dust",
      "slam",
      "bolt-pop",
      "needle-slam",
      "boss-snap",
    ];

    for (const kind of kinds) {
      // Default radial spawn
      combat.burst([0, 1.2, 4], kind);
      stepFrames(stage, combat.update, 3);
      expect(stage.stats.particles, `${kind} default burst should emit particles`).toBeGreaterThan(0);

      // Directional + custom tint + scale + count override
      combat.burst([2, 1.0, 5], kind, {
        dir: [-0.6, 0.5, -0.62],
        color: hex("#7ce8ff"),
        scale: 1.35,
        count: 14,
      });
      stepFrames(stage, combat.update, 4);

      // Drain to zero between variants to verify bounded finite lifetimes.
      stepFrames(stage, combat.update, 50, 1 / 30);
      expect(stage.stats.particles, `${kind} particles should expire cleanly`).toBe(0);
    }

    // bossTrail with and without velocity
    combat.bossTrail([0, 2.2, 6], [6, -1, 4], 1.2);
    combat.bossTrail([1, 2.0, 6.5], undefined, 0.9);
    stepFrames(stage, combat.update, 5);
    expect(stage.stats.particles).toBeGreaterThan(0);
    stepFrames(stage, combat.update, 35, 1 / 30);
    expect(stage.stats.particles).toBe(0);

    // Verify draw-call batch discipline across the ENTIRE combat module (<= 8 batches; no extra solid-prism batch!).
    expect(stage.stats.batches).toBeGreaterThan(0);
    expect(stage.stats.batches).toBeLessThanOrEqual(8);

    stage.dispose();
  });

  it("preserves rich ruby-amber sonic ring and hammered-brass cluster gear hue ratios after GRADE tonemapping", () => {
    // Exact per-channel GRADE shoulder + sRGB gamma from src/ui/campaign/town/shaders.ts:432-445.
    const gradeChannel = (x: number): number => {
      const v = 1.62 * x;
      const s = (v * (1 + 0.12 * v)) / (1 + 0.62 * v);
      const clamped = Math.max(0, Math.min(1, s));
      return clamped ** (1 / 2.2);
    };
    const gradeRgb = (r: number, g: number, b: number): [number, number, number] => [
      gradeChannel(r),
      gradeChannel(g),
      gradeChannel(b),
    ];

    // 1. Check exported calibrated palette stops directly through GRADE.
    const [sr, sg, sb] = gradeRgb(...COMBAT_MESH_COLORS.sonicRing);
    expect(sr).toBeGreaterThanOrEqual(0.9);
    expect(sr - sg).toBeGreaterThanOrEqual(0.35);
    expect(sg - sb).toBeGreaterThanOrEqual(0.25);

    const [gr, gg, gb] = gradeRgb(...COMBAT_MESH_COLORS.clusterGear);
    expect(gr - gg).toBeGreaterThanOrEqual(0.15);
    expect(gg - gb).toBeGreaterThanOrEqual(0.3);

    // 2. Verify live emitted 3D Mesh particle instance colors on the stage match GRADE hue ratios.
    const stage = createQuarksStage(new THREE.Scene());
    const combat = createCombatVfx(stage);

    combat.syncRings([{ id: "grade-ring", pos: [0, 1.35, 2], heading: 0, radius: 0.55, age: 0.1 }]);
    combat.syncClusters([{ id: "grade-cluster", pos: [1, 0.35, 3], age: 0.1 }]);
    stepFrames(stage, combat.update, 3);

    let checkedSonicRing = false;
    let checkedClusterGear = false;
    for (const batch of stage.batchRenderer.batches) {
      if (batch.settings.renderMode !== RenderMode.Mesh) continue;
      for (const ps of batch.systems as Set<ParticleSystem>) {
        if (ps.particleNum === 0) continue;
        const p = ps.particles[0]!;
        const [r, g, b] = gradeRgb(p.color.x, p.color.y, p.color.z);
        if (batch.settings.instancingGeometry === stage.atlas.geoSonicRing) {
          checkedSonicRing = true;
          expect(r).toBeGreaterThanOrEqual(0.9);
          expect(r - g).toBeGreaterThanOrEqual(0.35);
          expect(g - b).toBeGreaterThanOrEqual(0.25);
        } else if (batch.settings.instancingGeometry === stage.atlas.geoClockGear) {
          checkedClusterGear = true;
          expect(r - g).toBeGreaterThanOrEqual(0.15);
          expect(g - b).toBeGreaterThanOrEqual(0.3);
        }
      }
    }

    expect(checkedSonicRing).toBe(true);
    expect(checkedClusterGear).toBe(true);

    stage.dispose();
  });

  it("clear() resets all active counts and stops all pools cleanly, and rapid saturation recycles safely", () => {
    const stage = createQuarksStage(new THREE.Scene());
    const combat = createCombatVfx(stage);

    // Saturate pools beyond capacity to verify LRU wrap-around has zero crashes or NaNs.
    const manyRings: RingSyncItem[] = Array.from({ length: 16 }, (_, i) => ({
      id: `ring-${i}`,
      pos: [i * 0.5, 1.35, i],
      heading: i * 0.3,
      radius: 0.45,
      age: 0.1 + i * 0.02,
    }));
    const manyBolts: BoltSyncItem[] = Array.from({ length: 22 }, (_, i) => ({
      id: `bolt-${i}`,
      kind: i % 2 === 0 ? "horn-peal" : "lampeel-ember",
      by: i,
      pos: [-i * 0.4, 1.2, 3],
      vel: [0, 0, 8],
      radius: 0.3,
      age: 0.1,
      hasCustomMesh: i % 2 !== 0,
    }));
    const manyClusters: ClusterSyncItem[] = Array.from({ length: 15 }, (_, i) => ({
      id: `cluster-${i}`,
      pos: [i * 0.3, 0.4, -2],
      age: 0.08 * i,
    }));

    combat.syncRings(manyRings);
    combat.syncBolts(manyBolts);
    combat.syncClusters(manyClusters);
    for (let i = 0; i < 20; i++) {
      combat.burst([i * 0.2, 1.2, 2], i % 2 === 0 ? "weak" : "needle-slam");
      combat.bossTrail([i * 0.2, 2.0, 2], [2, 0, 5]);
    }
    stepFrames(stage, combat.update, 5);
    expect(combat.active).toEqual({ rings: 16, bolts: 22, clusters: 15 });
    expect(stage.stats.particles).toBeGreaterThan(50);

    // clear() must zero all active tracking and clear all live particles immediately.
    combat.clear();
    expect(combat.active).toEqual({ rings: 0, bolts: 0, clusters: 0 });
    expect(stage.stats.particles).toBe(0);

    // Subsequent emissions after clear() must continue working smoothly.
    combat.burst([0, 1.5, 3], "weak");
    combat.syncRings([{ id: "fresh", pos: [0, 1.35, 1], heading: 0, radius: 0.5, age: 0.1 }]);
    stepFrames(stage, combat.update, 3);
    expect(combat.active.rings).toBe(1);
    expect(stage.stats.particles).toBeGreaterThan(10);

    combat.clear();
    expect(combat.active).toEqual({ rings: 0, bolts: 0, clusters: 0 });
    expect(stage.stats.particles).toBe(0);

    stage.dispose();
  });
});
