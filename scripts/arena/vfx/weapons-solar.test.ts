import * as THREE from "three";
import { RenderMode, TrailParticle } from "three.quarks";
import { describe, expect, it } from "vitest";
import type { QuarksStage } from "./pool";
import { createQuarksStage } from "./pool";
import { createSolarWeaponVfx, SOLAR_PALETTE, type SolarVfxContext } from "./weapons-solar";

function makeCtx(overrides: Partial<SolarVfxContext> = {}): SolarVfxContext {
  return {
    muzzle: [-0.26, 1.42, 0.5],
    muzzleLeft: [0.26, 1.42, 0.5],
    eye: [0, 2.2, -3],
    pitch: 0,
    yaw: 0,
    floorY: 0,
    ...overrides,
  };
}

/** Collects every live particle across all registered ParticleSystems in the stage's BatchedRenderer. */
function assertAllParticlesFinite(stage: QuarksStage): {
  total: number;
  byMode: Record<number, number>;
  trailVertices: number;
} {
  let total = 0;
  let trailVertices = 0;
  const byMode: Record<number, number> = {};

  for (const batch of stage.batchRenderer.batches) {
    const mode = batch.settings.renderMode;
    for (const sys of batch.systems) {
      const ps = sys as unknown as {
        particleNum: number;
        particles: Array<{
          position: { x: number; y: number; z: number };
          velocity: { x: number; y: number; z: number };
          size: { x: number; y: number; z: number };
          color: { x: number; y: number; z: number; w: number };
        }>;
      };
      for (let i = 0; i < ps.particleNum; i++) {
        const p = ps.particles[i];
        total++;
        byMode[mode] = (byMode[mode] ?? 0) + 1;
        expect(Number.isFinite(p.position.x) && Number.isFinite(p.position.y) && Number.isFinite(p.position.z)).toBe(true);
        expect(Number.isFinite(p.velocity.x) && Number.isFinite(p.velocity.y) && Number.isFinite(p.velocity.z)).toBe(true);
        expect(Number.isFinite(p.size.x) && Number.isFinite(p.size.y) && Number.isFinite(p.size.z)).toBe(true);
        expect(
          Number.isFinite(p.color.x) &&
            Number.isFinite(p.color.y) &&
            Number.isFinite(p.color.z) &&
            Number.isFinite(p.color.w),
        ).toBe(true);

        if (p instanceof TrailParticle) {
          trailVertices += p.previous.length;
          for (const rec of p.previous.values()) {
            expect(Number.isFinite(rec.position.x) && Number.isFinite(rec.position.y) && Number.isFinite(rec.position.z)).toBe(true);
            expect(Number.isFinite(rec.size)).toBe(true);
          }
        }
      }
    }
  }
  return { total, byMode, trailVertices };
}

/** Collects world positions of active emitters & particles in the stage. */
function collectLivePositions(stage: QuarksStage): Array<[number, number, number]> {
  const pts: Array<[number, number, number]> = [];
  const tmp = new THREE.Vector3();
  for (const batch of stage.batchRenderer.batches) {
    for (const sys of batch.systems) {
      const ps = sys as unknown as {
        particleNum: number;
        worldSpace: boolean;
        emitter: THREE.Object3D;
        particles: Array<{ position: { x: number; y: number; z: number } }>;
      };
      for (let i = 0; i < ps.particleNum; i++) {
        const p = ps.particles[i];
        tmp.set(p.position.x, p.position.y, p.position.z);
        if (!ps.worldSpace) {
          tmp.applyMatrix4(ps.emitter.matrixWorld);
        }
        pts.push([tmp.x, tmp.y, tmp.z]);
      }
    }
  }
  return pts;
}

describe("Solar Weapon VFX (Lamplighter, Crescent, Telescope — Base & Upgraded)", () => {
  it("packs all 6 weapon variants into <= 6 GPU draw-call batches, ignores non-solar weapons, and keeps clean invariants", () => {
    const scene = new THREE.Scene();
    const stage = createQuarksStage(scene);
    const solar = createSolarWeaponVfx(stage);

    // Must share exact materials/geometries so draw calls stay tightly batched (6 batches max).
    expect(stage.stats.batches).toBeLessThanOrEqual(6);
    expect(stage.stats.batches).toBe(6);
    expect(stage.stats.particles).toBe(0);
    expect(solar.active).toEqual({ shots: 0, flares: 0, motes: 0 });

    // Non-solar weapons must be ignored completely.
    solar.fire({ weapon: "nightlight", from: [0, 1.4, 0], to: [0, 1.2, 8], hit: "block" });
    solar.fire({ weapon: "toy", from: [0, 1.4, 0], to: [0, 1.2, 8], hit: "block" });
    solar.fire({ weapon: "mirror", from: [0, 1.4, 0], to: [0, 1.2, 8], hit: "weak" });
    expect(solar.active).toEqual({ shots: 0, flares: 0, motes: 0 });

    solar.update(1 / 60, makeCtx());
    stage.update(1 / 60);
    expect(stage.stats.particles).toBe(0);

    // Every registered system must respect autoDestroy=false, softParticles=false, and scene parentage.
    for (const batch of stage.batchRenderer.batches) {
      for (const sys of batch.systems) {
        const ps = sys as unknown as {
          autoDestroy: boolean;
          softParticles: boolean;
          emitter: THREE.Object3D;
        };
        expect(ps.autoDestroy).toBe(false);
        expect(ps.softParticles).toBe(false);
        expect(ps.emitter.parent).toBe(scene);
      }
    }

    stage.dispose();
  });

  it("renders The Lamplighter (Base): frame-1 filament, comet Trail, flame head, buoyant embers, and impact bloom/smoke", () => {
    const scene = new THREE.Scene();
    const stage = createQuarksStage(scene);
    const solar = createSolarWeaponVfx(stage);
    const ctx = makeCtx({ muzzle: [0, 1.4, 0] });
    const target = [0, 1.2, 9] as const;

    solar.fire({ weapon: "lamplighter", from: [99, 99, 99], to: target, hit: "weak" });
    expect(solar.active.shots).toBe(1);
    expect(solar.active.flares).toBe(1);
    expect(solar.active.motes).toBeGreaterThan(0);

    // Frame 1 (dt=0.016s): anchors to live ctx.muzzle (not stale [99,99,99]) & emits immediate muzzle + filament + trail!
    solar.update(1 / 60, ctx);
    stage.update(1 / 60);
    const f1 = assertAllParticlesFinite(stage);
    expect(f1.total).toBeGreaterThan(20);
    expect(f1.byMode[RenderMode.BillBoard]).toBeGreaterThan(0);
    expect(f1.byMode[RenderMode.StretchedBillBoard]).toBeGreaterThanOrEqual(15); // 14 sparks + instant core filament
    expect(f1.byMode[RenderMode.Trail]).toBeGreaterThanOrEqual(1);

    // Verify anchoring to ctx.muzzle (no particles stranded near stale [99, 99, 99]).
    const ptsF1 = collectLivePositions(stage);
    expect(ptsF1.some((p) => Math.hypot(p[0], p[1] - 1.4, p[2]) < 1.2)).toBe(true);
    expect(ptsF1.every((p) => p[0] < 50 && p[2] < 50)).toBe(true);

    // Advance through flight and impact arrival (~0.08s total).
    for (let i = 0; i < 4; i++) {
      solar.update(1 / 60, ctx);
      stage.update(1 / 60);
    }
    const mid = assertAllParticlesFinite(stage);
    expect(mid.trailVertices).toBeGreaterThanOrEqual(4);
    const ptsMid = collectLivePositions(stage);
    // Impact bloom + sparks + smoke cluster near target [0, 1.2, 9].
    const nearImpact = ptsMid.filter((p) => Math.hypot(p[0] - target[0], p[2] - target[2]) < 1.5);
    expect(nearImpact.length).toBeGreaterThanOrEqual(15);

    // Let all effects expire cleanly.
    for (let i = 0; i < 45; i++) {
      solar.update(1 / 30, ctx);
      stage.update(1 / 30);
    }
    expect(solar.active).toEqual({ shots: 0, flares: 0, motes: 0 });
    expect(stage.stats.particles).toBe(0);

    stage.dispose();
  });

  it("renders Upgraded Dual-Wield Lamplighter: anchors left hand to muzzleLeft, right to muzzle, with triple Trail helices", () => {
    const scene = new THREE.Scene();
    const stage = createQuarksStage(scene);
    const muzzleR = [-1.4, 1.42, 0.5] as const;
    const muzzleL = [1.4, 1.42, 0.5] as const;
    const ctx = makeCtx({ muzzle: muzzleR, muzzleLeft: muzzleL });
    const target = [0, 1.25, 10] as const;

    // 1. Left-hand shot must anchor strictly to ctx.muzzleLeft (+1.4 X), not ctx.muzzle (-1.4 X).
    const solar = createSolarWeaponVfx(stage);
    solar.fire({ weapon: "lamplighter", from: [0, 0, 0], to: target, hit: "weak", upgraded: true, hand: "left" });
    solar.update(1 / 60, ctx);
    stage.update(1 / 60);

    const f1 = assertAllParticlesFinite(stage);
    // Upgraded bolt acquires 3 Trails: thick molten core + 2 counter-orbiting gilded fire ribbons!
    expect(f1.byMode[RenderMode.Trail]).toBe(3);
    expect(f1.total).toBeGreaterThan(28);

    const ptsLeft = collectLivePositions(stage);
    const nearL = ptsLeft.filter((p) => Math.hypot(p[0] - muzzleL[0], p[2] - muzzleL[2]) < 1.0);
    const nearR = ptsLeft.filter((p) => Math.hypot(p[0] - muzzleR[0], p[2] - muzzleR[2]) < 0.7);
    expect(nearL.length).toBeGreaterThanOrEqual(12);
    expect(nearR.length).toBe(0);

    // Step through helical flight & explosive impact.
    for (let i = 0; i < 8; i++) {
      solar.update(1 / 60, ctx);
      stage.update(1 / 60);
    }
    const flight = assertAllParticlesFinite(stage);
    expect(flight.trailVertices).toBeGreaterThanOrEqual(15);

    // 2. Right-hand shot anchors cleanly to ctx.muzzle (-1.4 X).
    solar.clear();
    expect(solar.active).toEqual({ shots: 0, flares: 0, motes: 0 });
    expect(stage.stats.particles).toBe(0);

    solar.fire({ weapon: "lamplighter", from: [0, 0, 0], to: target, hit: "block", upgraded: true, hand: "right" });
    solar.update(1 / 60, ctx);
    stage.update(1 / 60);
    const ptsRight = collectLivePositions(stage);
    const nearR2 = ptsRight.filter((p) => Math.hypot(p[0] - muzzleR[0], p[2] - muzzleR[2]) < 1.0);
    const nearL2 = ptsRight.filter((p) => Math.hypot(p[0] - muzzleL[0], p[2] - muzzleL[2]) < 0.7);
    expect(nearR2.length).toBeGreaterThanOrEqual(12);
    expect(nearL2.length).toBe(0);

    stage.dispose();
  });

  it("renders The Crescent (Base 9-pellet scatter): throttles 9 calls to ONE muzzle blast, launches 9 3D Mesh blades & Trails", () => {
    const scene = new THREE.Scene();
    const stage = createQuarksStage(scene);
    const solar = createSolarWeaponVfx(stage);
    const ctx = makeCtx({ muzzle: [0, 1.4, 0] });

    // Simulate firing 9 individual pellet calls in the same tick!
    for (let i = 0; i < 9; i++) {
      solar.fire({
        weapon: "crescent",
        from: [0, 1.4, 0],
        to: [(i - 4) * 0.35, 1.2 + ((i % 3) - 1) * 0.14, 6.5],
        hit: i < 5 ? "block" : "air",
      });
    }

    expect(solar.active.shots).toBe(9);
    expect(solar.active.flares).toBe(5);

    solar.update(1 / 60, ctx);
    stage.update(1 / 60);
    const f1 = assertAllParticlesFinite(stage);

    // 9 tumbling 3D geoCrescentBlade Mesh pellets + 9 Trail wakes!
    expect(f1.byMode[RenderMode.Mesh]).toBe(9);
    expect(f1.byMode[RenderMode.Trail]).toBe(9);
    // Muzzle blast was throttled to ONE blast (22 sparks, NOT 9*22 = 198 sparks!).
    expect(f1.byMode[RenderMode.StretchedBillBoard]).toBeLessThan(40);
    expect(f1.byMode[RenderMode.StretchedBillBoard]).toBeGreaterThanOrEqual(20);

    // Advance to impact slashes and trail sweep.
    for (let i = 0; i < 6; i++) {
      solar.update(1 / 60, ctx);
      stage.update(1 / 60);
    }
    const mid = assertAllParticlesFinite(stage);
    expect(mid.trailVertices).toBeGreaterThanOrEqual(40);
    expect(mid.byMode[RenderMode.StretchedBillBoard]).toBeGreaterThan(30);

    // Also test single-call convention with `more` (1 + 8 pellets).
    solar.clear();
    const more = Array.from({ length: 8 }, (_, i) => ({
      to: [(i - 3.5) * 0.35, 1.2, 6] as const,
      hit: (i < 3 ? "block" : "air") as "block" | "air",
      id: i < 3 ? i + 1 : null,
    }));
    solar.fire({ weapon: "crescent", from: [0, 1.4, 0], to: [0, 1.2, 6], hit: "block", more });
    expect(solar.active.shots).toBe(9);
    solar.update(1 / 60, ctx);
    stage.update(1 / 60);
    const alt = assertAllParticlesFinite(stage);
    expect(alt.byMode[RenderMode.Mesh]).toBe(9);
    expect(alt.byMode[RenderMode.Trail]).toBe(9);

    stage.dispose();
  });

  it("renders Upgraded Crescent (14-pellet Piercing Eclipse + ONE Colossal Sweeping 3D Moon-Scythe Shockwave)", () => {
    const scene = new THREE.Scene();
    const stage = createQuarksStage(scene);
    const solar = createSolarWeaponVfx(stage);
    const ctx = makeCtx({ muzzle: [0, 1.4, 0] });

    const more = Array.from({ length: 13 }, (_, i) => ({
      to: [(i - 6) * 0.38, 1.2 + ((i % 3) - 1) * 0.16, 7.5] as const,
      hit: (i < 6 ? "block" : "air") as "block" | "air",
      id: i < 6 ? i + 1 : null,
    }));
    solar.fire({
      weapon: "crescent",
      from: [0, 1.4, 0],
      to: [0, 1.2, 7.5],
      hit: "weak",
      more,
      upgraded: true,
    });

    expect(solar.active.shots).toBe(14);
    expect(solar.active.flares).toBe(7);

    // Step across the sweeping moon-scythe arc.
    for (let i = 0; i < 6; i++) {
      solar.update(1 / 60, ctx);
      stage.update(1 / 60);
    }

    const res = assertAllParticlesFinite(stage);
    // 14 pellet 3D blades + 1 colossal sweeping 3D scythe = 15 Mesh particles!
    expect(res.byMode[RenderMode.Mesh]).toBe(15);
    // 14 pellet Trails + 3 sweeping scythe horn/spine Trails = 17 Trails!
    expect(res.byMode[RenderMode.Trail]).toBe(17);
    expect(res.trailVertices).toBeGreaterThanOrEqual(70);

    // Verify broad lateral sweep span across X from the colossal moon-scythe + horns (> 2.2m span).
    const pts = collectLivePositions(stage);
    const xs = pts.map((p) => p[0]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(2.2);

    // Verify the colossal 3D scythe Mesh keeps exact identity local particle quaternion (never randomized by PointEmitter).
    const crescentBatch = stage.batchRenderer.batches.find(
      (b) => b.settings.renderMode === RenderMode.Mesh && b.settings.instancingGeometry === stage.atlas.geoCrescentBlade,
    );
    expect(crescentBatch).toBeDefined();
    let foundScytheParticle = false;
    for (const sys of crescentBatch!.systems) {
      const ps = sys as unknown as {
        particleNum: number;
        emitter: THREE.Object3D;
        particles: Array<{ rotation: { x: number; y: number; z: number; w: number } }>;
      };
      if (ps.particleNum > 0 && ps.emitter.scale.x > 1.5) {
        foundScytheParticle = true;
        const q = ps.particles[0].rotation;
        expect(q.x).toBeCloseTo(0, 5);
        expect(q.y).toBeCloseTo(0, 5);
        expect(q.z).toBeCloseTo(0, 5);
        expect(Math.abs(q.w)).toBeCloseTo(1, 5);
      }
    }
    expect(foundScytheParticle).toBe(true);

    // Let wave + stardust + trails finish completely.
    for (let i = 0; i < 45; i++) {
      solar.update(1 / 30, ctx);
      stage.update(1 / 30);
    }
    expect(solar.active).toEqual({ shots: 0, flares: 0, motes: 0 });
    expect(stage.stats.particles).toBe(0);

    stage.dispose();
  });

  it("renders The Telescope (Base): 3D aperture + 5 brass orrery rings, twin helical Trails, starlight rail & pierce starbursts", () => {
    const scene = new THREE.Scene();
    const stage = createQuarksStage(scene);
    const solar = createSolarWeaponVfx(stage);
    const ctx = makeCtx({ muzzle: [0, 1.4, 0] });

    const p1 = [0, 1.2, 4.5] as const;
    const p2 = [0, 1.2, 8.0] as const;
    const p3 = [0, 1.2, 11.5] as const;
    solar.fire({
      weapon: "telescope",
      from: [0, 1.4, 0],
      to: [0, 1.2, 24],
      hit: "air",
      more: [
        { to: p1, hit: "block", id: 1 },
        { to: p2, hit: "weak", id: 2 },
        { to: p3, hit: "block", id: 3 },
      ],
    });

    // Piercing Telescope emits ONE unified celestial rail + 3 pierce starburst flares.
    expect(solar.active.shots).toBe(1);
    expect(solar.active.flares).toBe(3);

    solar.update(1 / 60, ctx);
    stage.update(1 / 60);
    const f1 = assertAllParticlesFinite(stage);

    // 1 muzzle brass aperture ring + 5 brass orrery rings along span = 6 3D geoAstrolabeRing Mesh particles!
    expect(f1.byMode[RenderMode.Mesh]).toBe(6);
    // 1 fast comet Trail + 2 counter-rotating cobalt & gold helical Trails = 3 Trails!
    expect(f1.byMode[RenderMode.Trail]).toBe(3);
    // Full-span BEAM_CORE rail segments + muzzle sparks + 3 * 18 radial pierce sparks!
    expect(f1.byMode[RenderMode.StretchedBillBoard]).toBeGreaterThan(60);

    // Advance mid-beam so helical ribbons spiral along the rail.
    for (let i = 0; i < 6; i++) {
      solar.update(1 / 60, ctx);
      stage.update(1 / 60);
    }
    const mid = assertAllParticlesFinite(stage);
    expect(mid.trailVertices).toBeGreaterThanOrEqual(15);

    // Confirm pierce impacts bloomed at all 3 pierced positions.
    const pts = collectLivePositions(stage);
    for (const hitPt of [p1, p2, p3]) {
      const near = pts.filter((p) => Math.hypot(p[0] - hitPt[0], p[2] - hitPt[2]) < 1.5);
      expect(near.length).toBeGreaterThanOrEqual(8);
    }

    stage.dispose();
  });

  it("renders Upgraded Telescope (Celestial Singularity + Constellation Resonance Lightning Chains & Node Supernovas)", () => {
    const scene = new THREE.Scene();
    const stage = createQuarksStage(scene);
    const solar = createSolarWeaponVfx(stage);
    const ctx = makeCtx({ muzzle: [0, 1.4, 0] });

    const p1 = [0, 1.2, 6] as const;
    const resA = [3.2, 1.3, 7.5] as const;
    const resB = [-2.8, 1.25, 9.0] as const;
    solar.fire({
      weapon: "telescope",
      from: [0, 1.4, 0],
      to: [0, 1.2, 22],
      hit: "weak",
      more: [{ to: p1, hit: "weak", id: 1 }],
      upgraded: true,
      resonance: [
        { from: p1, to: resA },
        { from: p1, to: resB },
      ],
    });

    expect(solar.active.shots).toBe(1);
    // Primary hit + pierced p1 + both resonance chained nodes (resA, resB) = 4 cosmic starburst flares!
    expect(solar.active.flares).toBe(4);

    // Step across multiple lightning flicker intervals.
    for (let i = 0; i < 6; i++) {
      solar.update(1 / 60, ctx);
      stage.update(1 / 60);
    }
    const res = assertAllParticlesFinite(stage);

    // 2 muzzle nested rings + 6 dual-gimbal (outer brass + inner cobalt) orreries = 14 3D Mesh rings!
    expect(res.byMode[RenderMode.Mesh]).toBe(14);
    // 1 comet + 3 helical Trails (cobalt, gold, cyan) + 2 resonance lightning core Trails = 6 Trails!
    expect(res.byMode[RenderMode.Trail]).toBe(6);
    expect(res.byMode[RenderMode.StretchedBillBoard]).toBeGreaterThan(80);

    // Verify crackling lightning & cosmic supernova bursts exist at BOTH off-axis resonance targets!
    const pts = collectLivePositions(stage);
    const nearA = pts.filter((p) => Math.hypot(p[0] - resA[0], p[2] - resA[2]) < 1.6);
    const nearB = pts.filter((p) => Math.hypot(p[0] - resB[0], p[2] - resB[2]) < 1.6);
    expect(nearA.length).toBeGreaterThanOrEqual(12);
    expect(nearB.length).toBeGreaterThanOrEqual(12);

    // Let all beams, resonance arcs, and sparks expire cleanly.
    for (let i = 0; i < 45; i++) {
      solar.update(1 / 30, ctx);
      stage.update(1 / 30);
    }
    expect(solar.active).toEqual({ shots: 0, flares: 0, motes: 0 });
    expect(stage.stats.particles).toBe(0);

    stage.dispose();
  });

  it("handles rapid-fire pool wrap-around, degenerate zero-length shots, and clean clear() without NaN or leaks", () => {
    const scene = new THREE.Scene();
    const stage = createQuarksStage(scene);
    const solar = createSolarWeaponVfx(stage);
    const ctx = makeCtx();

    // Degenerate zero-length shots & zero/NaN dt must never throw or generate NaN.
    solar.fire({ weapon: "lamplighter", from: [1, 1, 1], to: [1, 1, 1], hit: "block", upgraded: true, hand: "left" });
    solar.fire({ weapon: "crescent", from: [1, 1, 1], to: [1, 1, 1], hit: "block", upgraded: true });
    solar.fire({
      weapon: "telescope",
      from: [1, 1, 1],
      to: [1, 1, 1],
      hit: "weak",
      upgraded: true,
      resonance: [{ from: [1, 1, 1], to: [1, 1, 1] }],
    });
    solar.update(0, ctx);
    solar.update(Number.NaN, ctx);
    solar.update(1 / 60, ctx);
    stage.update(1 / 60);
    assertAllParticlesFinite(stage);

    // Heavy rapid-fire stress test cycling all 6 variants across 35 shots (forces LRU wrap-around on every pool!).
    for (let i = 0; i < 35; i++) {
      const yaw = (i * 0.45) % (Math.PI * 2);
      const tx = Math.sin(yaw) * 10;
      const tz = Math.cos(yaw) * 10;
      const frameCtx = makeCtx({ yaw, muzzle: [0, 1.4, 0], muzzleLeft: [0.4, 1.4, 0] });

      if (i % 3 === 0) {
        solar.fire({
          weapon: "lamplighter",
          from: [0, 1.4, 0],
          to: [tx, 1.2, tz],
          hit: "weak",
          upgraded: i % 2 === 0,
          hand: i % 2 === 0 ? "left" : "right",
        });
      } else if (i % 3 === 1) {
        solar.fire({
          weapon: "crescent",
          from: [0, 1.4, 0],
          to: [tx, 1.2, tz],
          hit: "block",
          upgraded: i % 2 === 1,
          more: Array.from({ length: 8 }, (_, k) => ({
            to: [tx + (k - 4) * 0.3, 1.2, tz + 0.5] as const,
            hit: (k < 4 ? "block" : "air") as "block" | "air",
            id: k,
          })),
        });
      } else {
        solar.fire({
          weapon: "telescope",
          from: [0, 1.4, 0],
          to: [tx, 1.2, tz],
          hit: "weak",
          upgraded: i % 2 === 0,
          resonance: i % 2 === 0 ? [{ from: [tx * 0.5, 1.2, tz * 0.5], to: [tx * 0.5 + 2.5, 1.2, tz * 0.5] }] : [],
        });
      }

      solar.update(1 / 30, frameCtx);
      stage.update(1 / 30);
      assertAllParticlesFinite(stage);
    }

    expect(stage.stats.batches).toBe(6);

    // clear() must zero all solar active counts and live particles immediately.
    solar.clear();
    expect(solar.active).toEqual({ shots: 0, flares: 0, motes: 0 });
    expect(stage.stats.particles).toBe(0);

    // Re-firing after clear() must work cleanly.
    solar.fire({ weapon: "telescope", from: [0, 1.4, 0], to: [0, 1.2, 12], hit: "weak", upgraded: true });
    solar.update(1 / 60, ctx);
    stage.update(1 / 60);
    expect(assertAllParticlesFinite(stage).total).toBeGreaterThan(25);

    stage.dispose();
  });

  it("preserves true brass, silver, amber, and cobalt hues through the exact GRADE tonemap formula", () => {
    // Exact per-channel GRADE formula from src/ui/campaign/town/shaders.ts:435-437
    const gradeChannel = (x: number): number => {
      const v = 1.62 * Math.max(0, x);
      const s = (v * (1 + 0.12 * v)) / (1 + 0.62 * v);
      return Math.pow(Math.max(0, Math.min(1, s)), 1 / 2.2);
    };
    const gradeRgb = (c: { x: number; y: number; z: number }): [number, number, number] => [
      gradeChannel(c.x),
      gradeChannel(c.y),
      gradeChannel(c.z),
    ];

    // 1. Verify exact post-GRADE hue ratios on all core solar palette constants.
    for (const brassStop of [SOLAR_PALETTE.SCOPE_BRASS, SOLAR_PALETTE.CRESCENT_GOLD]) {
      const [r, g, b] = gradeRgb(brassStop);
      expect(r - g).toBeGreaterThanOrEqual(0.18);
      expect(g - b).toBeGreaterThanOrEqual(0.3);
    }

    const [ar, ag, ab] = gradeRgb(SOLAR_PALETTE.LAMP_AMBER);
    expect(ar - ag).toBeGreaterThanOrEqual(0.25);
    expect(ag - ab).toBeGreaterThanOrEqual(0.3);

    const [sr, sg, sb] = gradeRgb(SOLAR_PALETTE.CRESCENT_SILVER);
    expect(sb - sr).toBeGreaterThanOrEqual(0.1);
    expect(sg).toBeLessThan(0.95);

    const [cr, cg, cb] = gradeRgb(SOLAR_PALETTE.SCOPE_COBALT);
    expect(cb - cr).toBeGreaterThanOrEqual(0.45);
    expect(cb - cg).toBeGreaterThanOrEqual(0.3);

    // 2. Verify live emitted particles across all 6 variants stay strictly GRADE-calibrated (no white-clipping).
    const scene = new THREE.Scene();
    const stage = createQuarksStage(scene);
    const solar = createSolarWeaponVfx(stage);
    const ctx = makeCtx({ muzzle: [0, 1.4, 0], muzzleLeft: [0.4, 1.4, 0] });

    const variants = [
      () => solar.fire({ weapon: "lamplighter", from: [0, 1.4, 0], to: [0, 1.25, 8], hit: "weak", upgraded: false }),
      () => solar.fire({ weapon: "lamplighter", from: [0.4, 1.4, 0], to: [0, 1.25, 8], hit: "weak", upgraded: true, hand: "left" }),
      () => solar.fire({ weapon: "crescent", from: [0, 1.4, 0], to: [0, 1.25, 6.5], hit: "block", upgraded: false }),
      () => solar.fire({ weapon: "crescent", from: [0, 1.4, 0], to: [0, 1.25, 6.5], hit: "weak", upgraded: true }),
      () =>
        solar.fire({
          weapon: "telescope",
          from: [0, 1.4, 0],
          to: [0, 1.25, 18],
          hit: "weak",
          more: [{ to: [0, 1.25, 6], hit: "weak", id: 1 }],
          upgraded: true,
          resonance: [{ from: [0, 1.25, 6], to: [3.0, 1.25, 7.5] }],
        }),
    ];

    for (const launch of variants) {
      solar.clear();
      launch();
      for (let f = 0; f < 4; f++) {
        solar.update(1 / 60, ctx);
        stage.update(1 / 60);
      }

      for (const batch of stage.batchRenderer.batches) {
        for (const sys of batch.systems) {
          const ps = sys as unknown as {
            particleNum: number;
            particles: Array<{ color: { x: number; y: number; z: number; w: number } }>;
          };
          for (let i = 0; i < ps.particleNum; i++) {
            const c = ps.particles[i].color;
            // Every live particle stays within GRADE-safe linear HDR (<= 1.65 max channel).
            expect(Math.max(c.x, c.y, c.z)).toBeLessThanOrEqual(1.65);
          }
        }
      }
    }

    // 3. Verify live Upgraded Telescope 3D astrolabes render true post-GRADE brass outer + royal-cobalt inner hues!
    const ringBatch = stage.batchRenderer.batches.find(
      (b) => b.settings.renderMode === RenderMode.Mesh && b.settings.instancingGeometry === stage.atlas.geoAstrolabeRing,
    );
    expect(ringBatch).toBeDefined();
    let brassCount = 0;
    let cobaltCount = 0;
    for (const sys of ringBatch!.systems) {
      const ps = sys as unknown as {
        particleNum: number;
        particles: Array<{ color: { x: number; y: number; z: number } }>;
      };
      for (let i = 0; i < ps.particleNum; i++) {
        const [r, g, b] = gradeRgb(ps.particles[i].color);
        if (r - g >= 0.18 && g - b >= 0.3) brassCount++;
        if (b - r >= 0.45) cobaltCount++;
      }
    }
    expect(brassCount).toBeGreaterThanOrEqual(6);
    expect(cobaltCount).toBeGreaterThanOrEqual(6);

    stage.dispose();
  });
});
