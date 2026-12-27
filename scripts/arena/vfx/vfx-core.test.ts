import * as THREE from "three";
import {
  ConstantColor,
  ConstantValue,
  PointEmitter,
  RenderMode,
  SphereEmitter,
  TrailParticle,
} from "three.quarks";
import { describe, expect, it } from "vitest";
import {
  ATLAS_TILES_U,
  ATLAS_TILES_V,
  createVfxAtlas,
  Tile,
} from "./atlas";
import {
  createQuarksStage,
  hdr3,
  hdr4,
  makeGradient,
  orientAlong,
  q3,
  q4,
  QVec3,
  QVec4,
  SAFE_MIN_SPEED,
  safeConstantSpeed,
  safeIntervalSpeed,
  safeSpeed,
} from "./pool";

function assertValidIndexedMesh(geo: THREE.BufferGeometry, name: string): void {
  const pos = geo.getAttribute("position");
  const norm = geo.getAttribute("normal");
  const uv = geo.getAttribute("uv");
  const index = geo.getIndex();

  expect(pos, `${name}: missing position`).toBeDefined();
  expect(norm, `${name}: missing normal`).toBeDefined();
  expect(uv, `${name}: missing uv`).toBeDefined();
  expect(index, `${name}: missing index`).not.toBeNull();

  expect(pos.itemSize).toBe(3);
  expect(norm.itemSize).toBe(3);
  expect(uv.itemSize).toBe(2);
  expect(pos.count).toBeGreaterThanOrEqual(8);
  expect(norm.count).toBe(pos.count);
  expect(uv.count).toBe(pos.count);

  const idx = index!;
  expect(idx.count).toBeGreaterThan(0);
  expect(idx.count % 3).toBe(0);
  for (let i = 0; i < idx.count; i++) {
    const v = idx.getX(i);
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThan(pos.count);
  }

  for (let i = 0; i < pos.count; i++) {
    expect(Number.isFinite(pos.getX(i))).toBe(true);
    expect(Number.isFinite(pos.getY(i))).toBe(true);
    expect(Number.isFinite(pos.getZ(i))).toBe(true);

    const nx = norm.getX(i);
    const ny = norm.getY(i);
    const nz = norm.getZ(i);
    expect(Number.isFinite(nx) && Number.isFinite(ny) && Number.isFinite(nz)).toBe(true);
    const nLen = Math.hypot(nx, ny, nz);
    expect(nLen).toBeGreaterThan(0.95);
    expect(nLen).toBeLessThan(1.05);

    expect(Number.isFinite(uv.getX(i))).toBe(true);
    expect(Number.isFinite(uv.getY(i))).toBe(true);
  }

  expect(geo.boundingBox).not.toBeNull();
  expect(geo.boundingSphere).not.toBeNull();
  const sphere = geo.boundingSphere!;
  expect(Number.isFinite(sphere.radius)).toBe(true);
  expect(sphere.radius).toBeGreaterThan(0.35);
  expect(sphere.radius).toBeLessThan(0.75);
  expect(sphere.center.length()).toBeLessThan(0.25);
}

describe("VfxAtlas procedural textures, shared materials, and 3D meshes", () => {
  it("exports all 16 contiguous tile indices (0..15)", () => {
    const values = Object.values(Tile).sort((a, b) => a - b);
    expect(values).toEqual(Array.from({ length: 16 }, (_, i) => i));
    expect(Tile.GLOW_ORB).toBe(0);
    expect(Tile.STAR_4).toBe(1);
    expect(Tile.STAR_8).toBe(2);
    expect(Tile.FLAME_WISP).toBe(3);
    expect(Tile.SPARK_STREAK).toBe(4);
    expect(Tile.CRESCENT_ARC).toBe(5);
    expect(Tile.PRISM_SHARD).toBe(6);
    expect(Tile.SMOKE_DAB).toBe(7);
    expect(Tile.SHOCK_RING).toBe(8);
    expect(Tile.CLOCK_GEAR).toBe(9);
    expect(Tile.LIGHTNING_BOLT).toBe(10);
    expect(Tile.CONFETTI_DIAMOND).toBe(11);
    expect(Tile.BEAM_CORE).toBe(12);
    expect(Tile.FIREFLY_BOKEH).toBe(13);
    expect(Tile.KALEIDOSCOPE_HEX).toBe(14);
    expect(Tile.STARLIGHT_MOTE).toBe(15);
  });

  it("constructs valid NoColorSpace textures, 5 shared MeshBasicMaterials, and 5 valid sculpted 3D geometries", () => {
    const atlas = createVfxAtlas();

    expect(atlas.atlas).toBeInstanceOf(THREE.Texture);
    expect(atlas.trailTex).toBeInstanceOf(THREE.Texture);
    expect(atlas.atlas.colorSpace).toBe(THREE.NoColorSpace);
    expect(atlas.trailTex.colorSpace).toBe(THREE.NoColorSpace);

    expect(atlas.matAdd).toBeInstanceOf(THREE.MeshBasicMaterial);
    expect(atlas.matAdd.map).toBe(atlas.atlas);
    expect(atlas.matAdd.blending).toBe(THREE.AdditiveBlending);
    expect(atlas.matAdd.transparent).toBe(true);
    expect(atlas.matAdd.depthWrite).toBe(false);
    expect(atlas.matAdd.side).toBe(THREE.DoubleSide);

    expect(atlas.matAlpha.map).toBe(atlas.atlas);
    expect(atlas.matAlpha.blending).toBe(THREE.NormalBlending);
    expect(atlas.matAlpha.transparent).toBe(true);
    expect(atlas.matAlpha.depthWrite).toBe(false);

    expect(atlas.matTrailAdd.map).toBe(atlas.trailTex);
    expect(atlas.matTrailAdd.blending).toBe(THREE.AdditiveBlending);
    expect(atlas.matTrailAdd.transparent).toBe(true);
    expect(atlas.matTrailAdd.depthWrite).toBe(false);

    expect(atlas.matMeshAdd.map).toBeNull();
    expect(atlas.matMeshAdd.blending).toBe(THREE.AdditiveBlending);
    expect(atlas.matMeshAdd.depthWrite).toBe(false);

    expect(atlas.matMeshSolid.map).toBeNull();
    expect(atlas.matMeshSolid.blending).toBe(THREE.NormalBlending);
    expect(atlas.matMeshSolid.depthWrite).toBe(true);

    assertValidIndexedMesh(atlas.geoCrescentBlade, "geoCrescentBlade");
    assertValidIndexedMesh(atlas.geoAstrolabeRing, "geoAstrolabeRing");
    assertValidIndexedMesh(atlas.geoClockGear, "geoClockGear");
    assertValidIndexedMesh(atlas.geoMirrorPrism, "geoMirrorPrism");
    assertValidIndexedMesh(atlas.geoSonicRing, "geoSonicRing");

    // Dispose must be clean and idempotent.
    expect(() => {
      atlas.dispose();
      atlas.dispose();
    }).not.toThrow();
  });
});

describe("pool math, HDR gradient, speed clamp, and orientation helpers", () => {
  it("constructs quarks.core QVec3/QVec4 linear HDR colors and Gradients", () => {
    const v3 = q3(1, 2, 3);
    const v4 = q4(0.5, 1.5, 2.5, 0.8);
    expect(v3).toBeInstanceOf(QVec3);
    expect(v4).toBeInstanceOf(QVec4);
    expect([v3.x, v3.y, v3.z]).toEqual([1, 2, 3]);
    expect([v4.x, v4.y, v4.z, v4.w]).toEqual([0.5, 1.5, 2.5, 0.8]);

    const h3 = hdr3([1, 0.5, 0.25], 3.0);
    const h4 = hdr4([1, 0.5, 0.25], 2.0, 0.75);
    expect([h3.x, h3.y, h3.z]).toEqual([3.0, 1.5, 0.75]);
    expect([h4.x, h4.y, h4.z, h4.w]).toEqual([2.0, 1.0, 0.5, 0.75]);

    const grad = makeGradient(
      [
        [hdr3([1, 0.8, 0.2], 3), 0],
        [[0.8, 0.2, 0.05], 1],
      ],
      [
        [1, 0],
        [0, 1],
      ],
    );
    const out = new QVec4();
    const mem: unknown[] = [];
    grad.startGen(mem);
    grad.genColor(mem, out, 0);
    expect(out.x).toBeCloseTo(3, 4);
    expect(out.w).toBeCloseTo(1, 4);
    grad.genColor(mem, out, 1);
    expect(out.x).toBeCloseTo(0.8, 4);
    expect(out.w).toBeCloseTo(0, 4);
  });

  it("clamps StretchedBillBoard speeds >= SAFE_MIN_SPEED and orients +Z along any vector", () => {
    expect(safeSpeed(0)).toBe(SAFE_MIN_SPEED);
    expect(safeSpeed(-5)).toBe(SAFE_MIN_SPEED);
    expect(safeSpeed(Number.NaN)).toBe(SAFE_MIN_SPEED);
    expect(safeSpeed(4.2)).toBe(4.2);
    expect(safeConstantSpeed(0).value).toBe(SAFE_MIN_SPEED);
    const iv = safeIntervalSpeed(0, 0.01);
    expect(iv.a).toBe(SAFE_MIN_SPEED);
    expect(iv.b).toBe(SAFE_MIN_SPEED);

    const probe = new THREE.Vector3();
    // Arbitrary direction (+X, +Y, +Z).
    const q = orientAlong([0, 0, 0], [3, 4, 0], new THREE.Quaternion());
    probe.set(0, 0, 1).applyQuaternion(q);
    expect(probe.x).toBeCloseTo(0.6, 5);
    expect(probe.y).toBeCloseTo(0.8, 5);
    expect(probe.z).toBeCloseTo(0, 5);

    // Antiparallel (-Z).
    const qBack = orientAlong([0, 0, 5], [0, 0, 0], new THREE.Quaternion());
    probe.set(0, 0, 1).applyQuaternion(qBack);
    expect(probe.z).toBeCloseTo(-1, 5);

    // Degenerate zero length -> identity.
    const qZero = orientAlong([2, 3, 4], [2, 3, 4], new THREE.Quaternion());
    expect(qZero.w).toBeCloseTo(1, 5);
  });
});

describe("QuarksStage pooling, batching, mover fadeout, clear(), and dispose()", () => {
  it("registers BatchedRenderer in vfxScene, enforces gotchas, and merges compatible systems into one batch", () => {
    const vfxScene = new THREE.Scene();
    const stage = createQuarksStage(vfxScene);

    expect(vfxScene.children).toContain(stage.batchRenderer);
    expect(stage.stats).toEqual({ systems: 0, particles: 0, batches: 0 });

    // Register two pools sharing matAdd + BillBoard + 4x4 -> must merge into a single GPU batch.
    const poolA = stage.createPool(3, (a) => ({
      duration: 0.25,
      looping: false,
      autoDestroy: true, // intentionally violated -> stage must override to false
      softParticles: true, // intentionally violated -> stage must override to false
      worldSpace: true,
      shape: new SphereEmitter({ radius: 0.1 }),
      startLife: new ConstantValue(0.25),
      startSpeed: new ConstantValue(2),
      startSize: new ConstantValue(0.3),
      startColor: new ConstantColor(hdr4([1, 0.8, 0.2], 2.5)),
      startTileIndex: new ConstantValue(Tile.STAR_4),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(8), cycle: 1, interval: 0.01, probability: 1 }],
      material: a.matAdd,
      renderMode: RenderMode.BillBoard,
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }));

    const poolB = stage.createPool(2, (a) => ({
      duration: 0.25,
      looping: false,
      worldSpace: true,
      shape: new PointEmitter(),
      startLife: new ConstantValue(0.2),
      startSpeed: new ConstantValue(1),
      startSize: new ConstantValue(0.5),
      startColor: new ConstantColor(hdr4([0.3, 0.7, 1.0], 2.0)),
      startTileIndex: new ConstantValue(Tile.GLOW_ORB),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(4), cycle: 1, interval: 0.01, probability: 1 }],
      material: a.matAdd,
      renderMode: RenderMode.BillBoard,
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }));

    // Verify Gotcha #3, #4, #8 enforcement.
    for (const ps of [...poolA.systems, ...poolB.systems]) {
      expect(ps.emitter.parent).toBe(vfxScene);
      expect(ps.autoDestroy).toBe(false);
      expect(ps.softParticles).toBe(false);
      expect(ps.paused).toBe(true);
    }

    expect(stage.stats.systems).toBe(5);
    expect(stage.stats.particles).toBe(0);
    expect(stage.stats.batches).toBe(1);

    // StretchedBillBoard with speed=0 must be clamped to SAFE_MIN_SPEED (Gotcha #5).
    const stretched = stage.register({
      duration: 0.2,
      looping: false,
      worldSpace: true,
      shape: new PointEmitter(),
      startLife: new ConstantValue(0.2),
      startSpeed: new ConstantValue(0),
      startSize: new ConstantValue(0.2),
      startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(6), cycle: 1, interval: 0.01, probability: 1 }],
      material: stage.atlas.matAdd,
      renderMode: RenderMode.StretchedBillBoard,
      rendererEmitterSettings: { speedFactor: 0.3, lengthFactor: 2.0 },
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    });
    expect((stretched.startSpeed as ConstantValue).value).toBe(SAFE_MIN_SPEED);
    expect(stage.stats.batches).toBe(2);

    stage.dispose();
  });

  it("spawns bursts at world positions/orientations, steps cleanly without NaN, and recycles via LRU", () => {
    const vfxScene = new THREE.Scene();
    const stage = createQuarksStage(vfxScene);

    const pool = stage.createPool(2, (a) => ({
      duration: 0.2,
      looping: false,
      worldSpace: true,
      shape: new PointEmitter(),
      startLife: new ConstantValue(0.2),
      startSpeed: safeConstantSpeed(3.0),
      startSize: new ConstantValue(0.25),
      startColor: new ConstantColor(hdr4([1.0, 0.7, 0.2], 2.5)),
      startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(10), cycle: 1, interval: 0.01, probability: 1 }],
      material: a.matAdd,
      renderMode: RenderMode.StretchedBillBoard,
      rendererEmitterSettings: { speedFactor: 0.2, lengthFactor: 1.8 },
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }));

    const q1 = pool.orientAlong([0, 1, 0], [5, 1, 0]);
    const s1 = pool.spawn([1, 2, 3], q1, 1.5);
    expect(s1.emitter.position.toArray()).toEqual([1, 2, 3]);
    expect(s1.emitter.scale.x).toBeCloseTo(1.5, 5);

    const s2 = pool.spawn([4, 5, 6]);
    expect(s2).not.toBe(s1);

    stage.update(1 / 60);
    expect(stage.stats.particles).toBe(20);

    // Every emitted particle must have strictly finite transforms, velocities, sizes, and HDR colors.
    for (const ps of pool.systems) {
      for (let i = 0; i < ps.particleNum; i++) {
        const p = ps.particles[i];
        expect(Number.isFinite(p.position.x) && Number.isFinite(p.position.y) && Number.isFinite(p.position.z)).toBe(true);
        expect(Number.isFinite(p.velocity.x) && Number.isFinite(p.velocity.y) && Number.isFinite(p.velocity.z)).toBe(true);
        expect(Number.isFinite(p.size.x) && Number.isFinite(p.color.x)).toBe(true);
      }
    }

    // 3rd spawn saturates pool of 2 -> must recycle oldest slot (s1).
    const s3 = pool.spawn([9, 1, -2]);
    expect(s3).toBe(s1);
    expect(s3.emitter.position.toArray()).toEqual([9, 1, -2]);

    // Advancing past lifetime expires all particles naturally.
    for (let i = 0; i < 20; i++) stage.update(1 / 30);
    expect(stage.stats.particles).toBe(0);

    stage.dispose();
  });

  it("handles MoverPool continuous emission, natural fadeout on release(), and auto-recycling for both wakes and Trails", () => {
    const vfxScene = new THREE.Scene();
    const stage = createQuarksStage(vfxScene);

    // 1. World-space particle wake mover.
    const wakePool = stage.createMoverPool(2, (a) => ({
      duration: 1.0,
      looping: true,
      worldSpace: true,
      shape: new PointEmitter(),
      startLife: new ConstantValue(0.15),
      startSpeed: new ConstantValue(0.5),
      startSize: new ConstantValue(0.2),
      startColor: new ConstantColor(hdr4([1, 0.5, 0.1], 2.0)),
      startTileIndex: new ConstantValue(Tile.FLAME_WISP),
      emissionOverTime: new ConstantValue(120),
      material: a.matAdd,
      renderMode: RenderMode.BillBoard,
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }));

    const mover = wakePool.acquire([0, 1, 0]);
    expect(mover.active).toBe(true);

    for (let step = 1; step <= 4; step++) {
      mover.move([0, 1, step * 0.5]);
      stage.update(1 / 60);
    }
    const beforeRelease = mover.system.particleNum;
    expect(beforeRelease).toBeGreaterThan(0);

    // Release stops new emission via endEmit(), keeping live wake particles alive to fade out naturally.
    mover.release();
    expect(mover.active).toBe(false);
    expect(mover.system.particleNum).toBe(beforeRelease);

    // Further move() calls on released handle must be harmless no-ops.
    const posAtRelease = mover.system.emitter.position.clone();
    mover.move([99, 99, 99]);
    expect(mover.system.emitter.position.equals(posAtRelease)).toBe(true);

    // After startLife elapses, wake particles finish and slot auto-recycles back to idle.
    for (let i = 0; i < 20; i++) stage.update(1 / 60);
    expect(mover.system.particleNum).toBe(0);
    expect(mover.system.paused).toBe(true);

    // 2. Follow-origin Trail ribbon mover fades out gracefully on release().
    const trailPool = stage.createMoverPool(2, (a) => ({
      duration: 2.0,
      looping: true,
      worldSpace: true,
      shape: new PointEmitter(),
      startLife: new ConstantValue(5.0),
      startSpeed: new ConstantValue(0),
      startSize: new ConstantValue(0.14),
      startColor: new ConstantColor(hdr4([1.0, 0.9, 0.5], 3.0)),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
      material: a.matTrailAdd,
      renderMode: RenderMode.Trail,
      rendererEmitterSettings: {
        startLength: new ConstantValue(6),
        followLocalOrigin: true,
      },
      uTileCount: 1,
      vTileCount: 1,
    }));

    const trail = trailPool.acquire([0, 1.2, 0]);
    for (let step = 1; step <= 5; step++) {
      trail.move([0, 1.2, step * 0.8]);
      stage.update(1 / 60);
    }
    expect(trail.system.particleNum).toBe(1);
    const tp = trail.system.particles[0] as TrailParticle;
    expect(tp.previous.length).toBeGreaterThanOrEqual(4);

    trail.release();
    // Still alive right after release so trail reels in rather than popping out.
    expect(trail.system.particleNum).toBe(1);

    // After ~6-8 frames, TrailParticle dequeues all history points and auto-recycles to idle.
    for (let i = 0; i < 12; i++) stage.update(1 / 60);
    expect(trail.system.particleNum).toBe(0);
    expect(trail.system.paused).toBe(true);

    stage.dispose();
  });

  it("clear() zeroes all active particles and GPU draw counts immediately, and dispose() cleans up completely", () => {
    const vfxScene = new THREE.Scene();
    const stage = createQuarksStage(vfxScene);

    const meshPool = stage.createPool(2, (a) => ({
      duration: 0.5,
      looping: false,
      worldSpace: true,
      shape: new PointEmitter(),
      startLife: new ConstantValue(0.5),
      startSpeed: new ConstantValue(1.5),
      startSize: new ConstantValue(0.6),
      startColor: new ConstantColor(hdr4([1, 0.85, 0.3], 2.2)),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(5), cycle: 1, interval: 0.01, probability: 1 }],
      material: a.matMeshAdd,
      instancingGeometry: a.geoAstrolabeRing,
      renderMode: RenderMode.Mesh,
      uTileCount: 1,
      vTileCount: 1,
    }));

    meshPool.spawn([0, 1.5, 2]);
    stage.update(1 / 60);
    expect(stage.stats.particles).toBe(5);
    expect(stage.batchRenderer.batches.length).toBe(1);
    expect((stage.batchRenderer.batches[0].geometry as THREE.InstancedBufferGeometry).instanceCount).toBe(5);

    // clear() must zero both particle count AND batch GPU instanceCount immediately (no lingering ghost frame).
    stage.clear();
    expect(stage.stats.particles).toBe(0);
    expect((stage.batchRenderer.batches[0].geometry as THREE.InstancedBufferGeometry).instanceCount).toBe(0);

    // Re-spawning after clear() works cleanly.
    meshPool.spawn([2, 1.5, 4]);
    stage.update(1 / 60);
    expect(stage.stats.particles).toBe(5);

    // dispose() removes batchRenderer and all emitters from vfxScene, empties batches, and is idempotent.
    stage.dispose();
    expect(vfxScene.children.length).toBe(0);
    expect(stage.batchRenderer.batches.length).toBe(0);
    expect(stage.stats).toEqual({ systems: 0, particles: 0, batches: 0 });

    expect(() => {
      stage.update(1 / 60);
      stage.clear();
      stage.dispose();
    }).not.toThrow();
  });
});
