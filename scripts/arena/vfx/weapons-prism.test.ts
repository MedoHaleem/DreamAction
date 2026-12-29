import * as THREE from "three";
import { RenderMode, TrailParticle, type ParticleSystem } from "three.quarks";
import { describe, expect, it } from "vitest";
import { SHARD_DURATION, SHOT_DURATIONS, SPLASH_DELAY, SPLASH_DURATION } from "../shots";
import { createQuarksStage, SAFE_MIN_SPEED, type QuarksStage } from "./pool";
import { createPrismWeaponVfx, type PrismVfxContext } from "./weapons-prism";

const DEFAULT_CTX: PrismVfxContext = {
  muzzle: [0.15, 1.42, 0.35],
  eye: [0, 1.85, -2.5],
  pitch: 0,
  yaw: 0,
  floorY: 0,
};

function assertAllParticlesFinite(stage: QuarksStage): { totalParticles: number; trailVertices: number } {
  let totalParticles = 0;
  let trailVertices = 0;

  for (const batch of stage.batchRenderer.batches) {
    for (const rawSys of batch.systems) {
      const sys = rawSys as ParticleSystem;
      if (sys.autoDestroy !== false) throw new Error("Expected autoDestroy === false");
      if (sys.softParticles !== false) throw new Error("Expected softParticles === false");

      // Every registered emitter must remain rooted under a Scene (Gotcha #3).
      let root: THREE.Object3D = sys.emitter;
      while (root.parent) root = root.parent;
      if (root.type !== "Scene") throw new Error(`Expected emitter root Scene, got ${root.type}`);

      const isStretched = sys.renderMode === RenderMode.StretchedBillBoard;
      for (let i = 0; i < sys.particleNum; i++) {
        const p = sys.particles[i];
        totalParticles++;

        if (
          !Number.isFinite(p.position.x) ||
          !Number.isFinite(p.position.y) ||
          !Number.isFinite(p.position.z) ||
          !Number.isFinite(p.velocity.x) ||
          !Number.isFinite(p.velocity.y) ||
          !Number.isFinite(p.velocity.z) ||
          !Number.isFinite(p.size.x) ||
          !Number.isFinite(p.size.y) ||
          !Number.isFinite(p.size.z) ||
          !Number.isFinite(p.color.x) ||
          !Number.isFinite(p.color.y) ||
          !Number.isFinite(p.color.z) ||
          !Number.isFinite(p.color.w)
        ) {
          throw new Error(`Non-finite particle state in renderMode=${sys.renderMode}`);
        }

        if (isStretched) {
          const speed = Math.hypot(p.velocity.x, p.velocity.y, p.velocity.z);
          if (speed < SAFE_MIN_SPEED - 1e-4) {
            throw new Error(`StretchedBillBoard speed ${speed} fell below SAFE_MIN_SPEED (${SAFE_MIN_SPEED})`);
          }
        }

        if (p instanceof TrailParticle) {
          for (const rec of p.previous.values()) {
            trailVertices++;
            if (
              !Number.isFinite(rec.position.x) ||
              !Number.isFinite(rec.position.y) ||
              !Number.isFinite(rec.position.z) ||
              !Number.isFinite(rec.size) ||
              !Number.isFinite(rec.color.x) ||
              !Number.isFinite(rec.color.y) ||
              !Number.isFinite(rec.color.z) ||
              !Number.isFinite(rec.color.w)
            ) {
              throw new Error("Non-finite TrailParticle vertex");
            }
          }
        }
      }
    }
  }

  return { totalParticles, trailVertices };
}

function stepFrames(
  stage: QuarksStage,
  prism: ReturnType<typeof createPrismWeaponVfx>,
  frames: number,
  dt = 1 / 60,
  ctx: PrismVfxContext = DEFAULT_CTX,
): void {
  for (let i = 0; i < frames; i++) {
    prism.update(dt, ctx);
    stage.update(dt);
  }
}

describe("weapons-prism (Nightlight, Favorite Toy, Mirror — Base + Upgraded)", () => {
  it("batches all 6 prism weapon variants cleanly into <= 7 GPU draw calls (single unified solid-gear batch) and ignores non-prism weapons", () => {
    const vfxScene = new THREE.Scene();
    const stage = createQuarksStage(vfxScene);
    const prism = createPrismWeaponVfx(stage);

    expect(stage.stats.batches).toBeLessThanOrEqual(7);
    expect(stage.stats.batches).toBeGreaterThanOrEqual(6);
    expect(stage.stats.particles).toBe(0);

    // Every geoClockGear batch must be unified on matMeshSolid (no extra matMeshAdd+geoClockGear draw call).
    const gearBatches = stage.batchRenderer.batches.filter(
      (b) => b.settings.renderMode === RenderMode.Mesh && b.settings.instancingGeometry === stage.atlas.geoClockGear,
    );
    expect(gearBatches.length).toBe(1);
    expect(gearBatches[0]!.settings.material.blending).toBe(THREE.NormalBlending);

    // Non-prism weapons must be ignored cleanly.
    prism.fire({ weapon: "lamplighter", from: [0, 1.4, 0], to: [0, 1.2, 8], hit: "weak" });
    prism.fire({ weapon: "crescent", from: [0, 1.4, 0], to: [0, 1.2, 6], hit: "block" });
    prism.fire({ weapon: "telescope", from: [0, 1.4, 0], to: [0, 1.2, 20], hit: "weak" });

    expect(prism.active).toEqual({ shots: 0, splashes: 0, shards: 0, flares: 0, motes: 0 });
    stepFrames(stage, prism, 3);
    expect(stage.stats.particles).toBe(0);

    stage.dispose();
  });

  it("Favorite Toy: goes off where it hits, however far below him that is, and never under the floor there", () => {
    const heights = (y: number, floorY: number | undefined, his: number, upgraded: boolean): number[] => {
      const stage = createQuarksStage(new THREE.Scene());
      const prism = createPrismWeaponVfx(stage);
      prism.splash({ x: 0, y, z: 6, radius: 3, upgraded, ...(floorY !== undefined && { floorY }) });
      const found: number[] = [];
      for (let i = 0; i < 24; i++) {
        stepFrames(stage, prism, 1, 1 / 60, { ...DEFAULT_CTX, floorY: his });
        for (const batch of stage.batchRenderer.batches) for (const system of batch.systems as Set<ParticleSystem>) for (let k = 0; k < system.particleNum; k++) found.push(system.particles[k]!.position.y);
      }
      stage.dispose();
      expect(found.length).toBeGreaterThan(20);
      return found.sort((a, b) => a - b);
    };
    const middle = (all: number[]): number => all[all.length >> 1]!;
    for (const upgraded of [false, true]) {
      const level = heights(0.5, undefined, 0, upgraded);
      // Four metres below him, and four above.
      for (const floor of [-4, 4]) {
        const there = heights(floor + 0.5, floor, 0, upgraded);
        expect(Math.abs(middle(there) - floor - middle(level)), `floor ${floor}, upgraded ${upgraded}`).toBeLessThan(0.6);
      }
      expect(heights(-9, -4, 0, upgraded)[0]).toBeGreaterThan(-5.5);
    }
  });

  it("Nightlight Base: cycles pastel tints, anchors muzzle, emits flutter trails & firefly wakes, and expires cleanly", () => {
    const vfxScene = new THREE.Scene();
    const stage = createQuarksStage(vfxScene);
    const prism = createPrismWeaponVfx(stage);

    // Fire 3 consecutive rapid shots to exercise buttercup -> peach -> aqua tint cycling.
    for (let i = 0; i < 3; i++) {
      prism.fire({
        weapon: "nightlight",
        from: [0, 1.2, 0],
        to: [(i - 1) * 0.4, 1.2, 7.5],
        hit: "block",
      });
    }

    expect(prism.active.shots).toBe(3);
    expect(prism.active.flares).toBe(3);

    // First frame anchors muzzle and produces instant flutter ribbons + dart heads + muzzle glints.
    stepFrames(stage, prism, 1, 1 / 60);
    const frame1 = assertAllParticlesFinite(stage);
    expect(frame1.totalParticles).toBeGreaterThanOrEqual(12);
    expect(frame1.trailVertices).toBeGreaterThanOrEqual(15);

    // Step past 0.04s impact delay so starbursts and 6 fluttering firefly sparks burst at targets.
    stepFrames(stage, prism, 4, 1 / 60);
    const mid = assertAllParticlesFinite(stage);
    expect(mid.totalParticles).toBeGreaterThanOrEqual(25);
    expect(prism.active.motes).toBeGreaterThanOrEqual(10);

    // Step past full lifetimes -> everything decays cleanly to zero.
    stepFrames(stage, prism, 55, 1 / 40);
    expect(prism.active).toEqual({ shots: 0, splashes: 0, shards: 0, flares: 0, motes: 0 });
    expect(stage.stats.particles).toBe(0);

    stage.dispose();
  });

  it("Nightlight Upgraded (Aurora Meteor Shower): sweeps curving aurora ribbons, 8-point comet heads & pastel firework blooms", () => {
    const vfxScene = new THREE.Scene();
    const stage = createQuarksStage(vfxScene);
    const prism = createPrismWeaponVfx(stage);

    for (let i = 0; i < 4; i++) {
      prism.fire({
        weapon: "nightlight",
        from: [0, 1.2, 0],
        to: [(i - 1.5) * 0.6, 1.3, 8.5],
        hit: "weak",
        upgraded: true,
      });
    }

    expect(prism.active.shots).toBe(4);
    expect(prism.active.flares).toBe(4);

    // Frame 2: aurora trails + 8-point heads + stardust wake + muzzle glitter all live.
    stepFrames(stage, prism, 2, 1 / 60);
    const early = assertAllParticlesFinite(stage);
    expect(early.totalParticles).toBeGreaterThanOrEqual(45);
    expect(early.trailVertices).toBeGreaterThanOrEqual(48);

    // Past impact delay (0.04s): pastel 8-point firework blooms + shock rings + 12 fireflies per hit.
    stepFrames(stage, prism, 4, 1 / 60);
    const impact = assertAllParticlesFinite(stage);
    expect(impact.totalParticles).toBeGreaterThanOrEqual(80);
    expect(prism.active.motes).toBeGreaterThanOrEqual(40);

    stepFrames(stage, prism, 65, 1 / 40);
    expect(prism.active).toEqual({ shots: 0, splashes: 0, shards: 0, flares: 0, motes: 0 });
    expect(stage.stats.particles).toBe(0);

    stage.dispose();
  });

  it("Favorite Toy Base: arcs 3D clockwork gear + corkscrew trail, shows fuse flash during SPLASH_DELAY, then detonates confetti/gears/shockrings", () => {
    const vfxScene = new THREE.Scene();
    const stage = createQuarksStage(vfxScene);
    const prism = createPrismWeaponVfx(stage);

    const target = [0, 0.5, 8] as const;
    prism.fire({ weapon: "toy", from: [0, 1.4, 0], to: target, hit: "block" });
    prism.splash({ x: target[0], y: target[1], z: target[2], radius: 2.6 });

    expect(prism.active.shots).toBe(1);
    expect(prism.active.splashes).toBe(1);

    // During SPLASH_DELAY (t = 0.03s < 0.085s): projectile flying + pre-detonation fuse flash & sparks live!
    stepFrames(stage, prism, 2, 0.015);
    const preDet = assertAllParticlesFinite(stage);
    expect(preDet.totalParticles).toBeGreaterThanOrEqual(35);
    expect(prism.active.splashes).toBe(1);

    // Cross SPLASH_DELAY (t > 0.085s): full base detonation fires (30 confetti + 8 3D gears + 16 sparks + 16 smoke + 2 shock rings + core)!
    stepFrames(stage, prism, 5, 0.02);
    const det = assertAllParticlesFinite(stage);
    expect(det.totalParticles).toBeGreaterThanOrEqual(75);
    expect(prism.active.motes).toBeGreaterThanOrEqual(28);

    // Step past full splash & confetti duration -> zero live particles.
    stepFrames(stage, prism, 70, 1 / 40);
    expect(prism.active).toEqual({ shots: 0, splashes: 0, shards: 0, flares: 0, motes: 0 });
    expect(stage.stats.particles).toBe(0);

    stage.dispose();
  });

  it("Favorite Toy Upgraded (Clockwork Supernova): auto-inherits upgraded splash, orbits 3D satellite gears, and erupts a 3D hemispherical dome", () => {
    const vfxScene = new THREE.Scene();
    const stage = createQuarksStage(vfxScene);
    const prism = createPrismWeaponVfx(stage);

    const target = [0, 0.4, 8] as const;
    prism.fire({ weapon: "toy", from: [0, 1.4, 0], to: target, hit: "block", upgraded: true });
    // Omit `upgraded` on splash() to confirm auto-inheritance from last upgraded toy shot (matches shots.ts!).
    prism.splash({ x: target[0], y: target[1], z: target[2], radius: 4.4 });

    expect(prism.active.shots).toBe(1);
    expect(prism.active.splashes).toBe(1);

    // Flight frame: orbiting satellite 3D gears + blazing comet trail + fuse flash.
    stepFrames(stage, prism, 2, 0.02);
    const flight = assertAllParticlesFinite(stage);
    expect(flight.totalParticles).toBeGreaterThanOrEqual(45);

    // Detonate past SPLASH_DELAY and step to dome bloom peak (t ~ 0.14s post-detonation).
    stepFrames(stage, prism, 9, 0.02);
    const nova = assertAllParticlesFinite(stage);
    // Supernova packs 20 rays + 18 star tips + 44 confetti + 14 3D gears + 4 shock/dome rings + 16 smoke + core!
    expect(nova.totalParticles).toBeGreaterThanOrEqual(110);
    expect(prism.active.motes).toBeGreaterThanOrEqual(40);

    // Verify 3D hemispherical fountain, rising dome rings & 10 meridian canopy arcs climb high overhead (y > 2.0m).
    let highDomeParticles = 0;
    let tallCanopyPoints = 0;
    for (const batch of stage.batchRenderer.batches) {
      for (const rawSys of batch.systems) {
        const sys = rawSys as ParticleSystem;
        const originY = sys.worldSpace ? 0 : sys.emitter.position.y;
        const scaleY = sys.worldSpace ? 1 : sys.emitter.scale.y;
        for (let i = 0; i < sys.particleNum; i++) {
          const p = sys.particles[i];
          const wy = originY + p.position.y * scaleY;
          if (wy > 1.2) highDomeParticles++;
          if (wy > 2.0) tallCanopyPoints++;
          if (p instanceof TrailParticle) {
            for (const rec of p.previous.values()) {
              if (rec.position.y > 2.0) tallCanopyPoints++;
            }
          }
        }
      }
    }
    expect(highDomeParticles).toBeGreaterThanOrEqual(25);
    expect(tallCanopyPoints).toBeGreaterThanOrEqual(15);

    // Verify all active 3D clockwork gears pass GRADE tonemap as rich antique brass or painted crimson-tin (zero pale cream washout!).
    const gradeCh = (x: number): number => {
      const v = 1.62 * Math.max(0, x);
      const s = Math.min(1, Math.max(0, (v * (1 + 0.12 * v)) / (1 + 0.62 * v)));
      return s ** (1 / 2.2);
    };
    const gearBatch = stage.batchRenderer.batches.find(
      (b) => b.settings.renderMode === RenderMode.Mesh && b.settings.instancingGeometry === stage.atlas.geoClockGear,
    );
    expect(gearBatch).toBeDefined();
    let activeGears = 0;
    for (const rawSys of gearBatch!.systems) {
      const sys = rawSys as ParticleSystem;
      for (let i = 0; i < sys.particleNum; i++) {
        const c = sys.particles[i].color;
        const r = gradeCh(c.x);
        const g = gradeCh(c.y);
        const b = gradeCh(c.z);
        expect(r - g).toBeGreaterThanOrEqual(0.16);
        expect(g - b).toBeGreaterThanOrEqual(0.1);
        activeGears++;
      }
    }
    expect(activeGears).toBeGreaterThanOrEqual(12);

    // Clean expiry.
    stepFrames(stage, prism, 80, 1 / 40);
    expect(prism.active).toEqual({ shots: 0, splashes: 0, shards: 0, flares: 0, motes: 0 });
    expect(stage.stats.particles).toBe(0);

    stage.dispose();
  });

  it("Mirror Base (2-Hop Ricochet): renders full-span core + twin chromatic helices, bounce crystals, and preserves world bounce points", () => {
    const vfxScene = new THREE.Scene();
    const stage = createQuarksStage(vfxScene);
    const prism = createPrismWeaponVfx(stage);

    const from = [0, 1.2, 0] as const;
    const hit1 = [0, 1.2, 6] as const;
    const hit2 = [3, 1.2, 8] as const;
    const hit3 = [-2, 1.2, 9] as const;

    prism.fire({
      weapon: "mirror",
      from,
      to: hit1,
      hit: "weak",
      bounces: [
        { from: hit1, to: hit2, hit: "block", id: 2 },
        { from: hit2, to: hit3, hit: "weak", id: 3 },
      ],
    });

    expect(prism.active.shots).toBe(3);
    expect(prism.active.shards).toBe(3);

    // Frame 1: ALL 3 hops have instant core + 2 counter-twisting chromatic helices = 9 Trail ribbons + bounce crystals & sparks!
    stepFrames(stage, prism, 1, 0.02);
    const frame1 = assertAllParticlesFinite(stage);
    expect(frame1.totalParticles).toBeGreaterThanOrEqual(65);
    // 3 hops * (10 core verts + 2 * 14 helix verts) = 114 trail vertices on frame 1!
    expect(frame1.trailVertices).toBeGreaterThanOrEqual(100);

    // Verify primary hop anchored to ctx.muzzle while bounce hops stay anchored at hit1 -> hit2 -> hit3.
    const trailBatch = stage.batchRenderer.batches.find((b) => b.settings.renderMode === RenderMode.Trail);
    expect(trailBatch).toBeDefined();
    let nearMuzzle = false;
    let nearHit2 = false;
    let nearHit3 = false;
    for (const sys of trailBatch!.systems) {
      for (let i = 0; i < sys.particleNum; i++) {
        const tp = sys.particles[i];
        if (tp instanceof TrailParticle) {
          for (const rec of tp.previous.values()) {
            const p = rec.position;
            if (Math.hypot(p.x - DEFAULT_CTX.muzzle[0], p.y - DEFAULT_CTX.muzzle[1], p.z - DEFAULT_CTX.muzzle[2]) < 0.25) {
              nearMuzzle = true;
            }
            if (Math.hypot(p.x - hit2[0], p.y - hit2[1], p.z - hit2[2]) < 0.35) nearHit2 = true;
            if (Math.hypot(p.x - hit3[0], p.y - hit3[1], p.z - hit3[2]) < 0.35) nearHit3 = true;
          }
        }
      }
    }
    expect(nearMuzzle).toBe(true);
    expect(nearHit2).toBe(true);
    expect(nearHit3).toBe(true);

    // Step past mid-beam shatter (u >= 0.45) and then full expiry.
    stepFrames(stage, prism, 8, 0.02);
    assertAllParticlesFinite(stage);

    stepFrames(stage, prism, 65, 1 / 40);
    expect(prism.active).toEqual({ shots: 0, splashes: 0, shards: 0, flares: 0, motes: 0 });
    expect(stage.stats.particles).toBe(0);

    stage.dispose();
  });

  it("Mirror Upgraded (5-Hop Kaleidoscope Sovereign): emits triple rainbow helices, forked filaments, and octagonal 8-crystal portals at all 6 vertices", () => {
    const vfxScene = new THREE.Scene();
    const stage = createQuarksStage(vfxScene);
    const prism = createPrismWeaponVfx(stage);

    const p0 = [0, 1.4, 0] as const;
    const pts = [
      [0, 1.2, 5.5],
      [2.8, 1.2, 7.2],
      [-2.4, 1.2, 9.0],
      [3.1, 1.3, 11.2],
      [-1.8, 1.25, 13.0],
      [1.4, 1.2, 14.8],
    ] as const;

    prism.fire({
      weapon: "mirror",
      from: p0,
      to: pts[0],
      hit: "weak",
      upgraded: true,
      bounces: [
        { from: pts[0], to: pts[1], hit: "block", id: 2 },
        { from: pts[1], to: pts[2], hit: "weak", id: 3 },
        { from: pts[2], to: pts[3], hit: "block", id: 4 },
        { from: pts[3], to: pts[4], hit: "weak", id: 5 },
        { from: pts[4], to: pts[5], hit: "weak", id: 6 },
      ],
    });

    expect(prism.active.shots).toBe(6);
    expect(prism.active.shards).toBe(6);

    stepFrames(stage, prism, 2, 0.02);
    const frame = assertAllParticlesFinite(stage);
    // 6 hops * (1 core + 3 rainbow helices + 2 forked diffraction rays) = 36 Trail ribbons!
    // Plus 6 kaleidoscope portals * (hex + 8 orbiting 3D prisms + center crystal + supernova star + 10 prism rain + 12 sparks)!
    expect(frame.totalParticles).toBeGreaterThanOrEqual(250);
    expect(frame.trailVertices).toBeGreaterThanOrEqual(350);

    // Verify 3D Mesh Mirror Prism batch has abundant active instances (orbiting portals + splinters + rain).
    const prismMeshBatch = stage.batchRenderer.batches.find(
      (b) => b.settings.renderMode === RenderMode.Mesh && b.settings.instancingGeometry === stage.atlas.geoMirrorPrism,
    );
    expect(prismMeshBatch).toBeDefined();
    expect((prismMeshBatch!.geometry as THREE.InstancedBufferGeometry).instanceCount).toBeGreaterThanOrEqual(60);

    // Verify vivid chromatic separation (cyan, amethyst-violet, pale-gold) on rainbow helices without white blowout.
    const trailBatch = stage.batchRenderer.batches.find((b) => b.settings.renderMode === RenderMode.Trail);
    let cyanVerts = 0;
    let violetVerts = 0;
    let goldVerts = 0;
    for (const rawSys of trailBatch!.systems) {
      const sys = rawSys as ParticleSystem;
      for (let i = 0; i < sys.particleNum; i++) {
        const tp = sys.particles[i];
        if (tp instanceof TrailParticle) {
          for (const rec of tp.previous.values()) {
            const { x: r, y: g, z: b } = rec.color;
            if (b > 1.1 && g > 0.8 && r < 0.3) cyanVerts++;
            if (b > 1.1 && r > 0.55 && g < 0.45) violetVerts++;
            if (r > 0.9 && g > 0.6 && b < 0.45) goldVerts++;
          }
        }
      }
    }
    expect(cyanVerts).toBeGreaterThanOrEqual(30);
    expect(violetVerts).toBeGreaterThanOrEqual(30);
    expect(goldVerts).toBeGreaterThanOrEqual(30);

    stepFrames(stage, prism, 75, 1 / 40);
    expect(prism.active).toEqual({ shots: 0, splashes: 0, shards: 0, flares: 0, motes: 0 });
    expect(stage.stats.particles).toBe(0);

    stage.dispose();
  });

  it("handles heavy rapid-fire stress & pool recycling without NaNs and clears immediately on clear()", () => {
    const vfxScene = new THREE.Scene();
    const stage = createQuarksStage(vfxScene);
    const prism = createPrismWeaponVfx(stage);

    // Simulate 15+ shots/sec rapid-fire storm mixing all 6 prism variants.
    for (let i = 0; i < 60; i++) {
      const upgraded = i % 2 === 1;
      const mode = i % 3;
      const target: [number, number, number] = [((i % 7) - 3) * 0.9, 1.1, 6 + (i % 5)];
      if (mode === 0) {
        prism.fire({ weapon: "nightlight", from: [0, 1.4, 0], to: target, hit: "block", upgraded });
      } else if (mode === 1) {
        prism.fire({ weapon: "toy", from: [0, 1.4, 0], to: target, hit: "block", upgraded });
        prism.splash({ x: target[0], y: target[1], z: target[2], radius: upgraded ? 4.4 : 2.6, upgraded });
      } else {
        const b1: [number, number, number] = [target[0] + 2.2, 1.2, target[2] + 1.8];
        const b2: [number, number, number] = [target[0] - 1.8, 1.2, target[2] + 3.2];
        prism.fire({
          weapon: "mirror",
          from: [0, 1.4, 0],
          to: target,
          hit: "weak",
          upgraded,
          bounces: [
            { from: target, to: b1, hit: "block", id: 2 },
            { from: b1, to: b2, hit: "weak", id: 3 },
          ],
        });
      }
      if (i % 4 === 0) {
        prism.update(1 / 60, DEFAULT_CTX);
        stage.update(1 / 60);
      }
    }

    // Step across 15 frames of chaos and assert zero NaNs, finite vertices, and <= 7 batches.
    for (let f = 0; f < 15; f++) {
      prism.update(1 / 60, DEFAULT_CTX);
      stage.update(1 / 60);
      assertAllParticlesFinite(stage);
    }
    expect(stage.stats.batches).toBeLessThanOrEqual(7);
    expect(stage.stats.particles).toBeGreaterThan(0);

    // clear() must zero all active trackers AND all live pooled particles immediately!
    prism.clear();
    expect(prism.active).toEqual({ shots: 0, splashes: 0, shards: 0, flares: 0, motes: 0 });
    expect(stage.stats.particles).toBe(0);

    // Re-firing after clear() works cleanly and expires back to zero.
    prism.fire({ weapon: "nightlight", from: [0, 1.4, 0], to: [0, 1.2, 7], hit: "weak", upgraded: true });
    stepFrames(stage, prism, 2, 1 / 60);
    expect(stage.stats.particles).toBeGreaterThan(10);

    const longest = Math.max(
      SHOT_DURATIONS.mirror * 1.6,
      SPLASH_DELAY + SPLASH_DURATION * 1.5,
      SHARD_DURATION * 1.5,
      1.2,
    );
    stepFrames(stage, prism, Math.ceil((longest + 0.6) * 40), 1 / 40);
    expect(prism.active).toEqual({ shots: 0, splashes: 0, shards: 0, flares: 0, motes: 0 });
    expect(stage.stats.particles).toBe(0);

    stage.dispose();
  });
});
