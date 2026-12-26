import * as THREE from "three";
import { describe, expect, it } from "vitest";
import type { V3 } from "../../../src/arena/banisher";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { buildShardGeometry, COLLAPSE_SPEC, createCollapse } from "./collapse";
import { glowAt } from "./collapse-glow";
import { coreAt, LASTS, PULLS, pulseAt, RADIUS, shardsAt, shockAt, vortexAt, WAVE_LAG, waveAt } from "./collapse-pose";
import { createCanvas, DISC, paintCollapse, SHARD_STRIDE, SIZE } from "./collapse-strokes";
import type { SpellScene } from "./spell";

const STEP = 1 / 60;
const moments = (from: number, to: number): number[] =>
  Array.from({ length: Math.floor((to - from) / STEP + 1e-6) + 1 }, (_, i) => from + i * STEP);

const SCENE: SpellScene = {
  hero: { x: 0, z: 0, yaw: 0 },
  palm: [0.2, 1.25, 0.5] as V3,
  eye: [0, 1.65, -3] as V3,
  clock: 0,
  dt: STEP,
  pace: 1,
  held: null,
};

interface MockLayer {
  dataset: Record<string, string>;
  style: Record<string, string>;
  innerHTML: string;
  removed: boolean;
  remove(): void;
}

function createHarness() {
  const meshes: THREE.Mesh[] = [];
  const removedMeshes: THREE.Mesh[] = [];
  const layers: MockLayer[] = [];
  const view = {
    shared: {},
    scene: {
      add: (mesh: THREE.Mesh) => meshes.push(mesh),
      remove: (mesh: THREE.Mesh) => {
        removedMeshes.push(mesh);
        const idx = meshes.indexOf(mesh);
        if (idx >= 0) meshes.splice(idx, 1);
      },
    },
  } as unknown as TownView;
  const root = {
    ownerDocument: {
      createElement: () => {
        const layer: MockLayer = {
          dataset: {},
          style: {},
          innerHTML: "",
          removed: false,
          remove() {
            this.removed = true;
          },
        };
        layers.push(layer);
        return layer;
      },
    },
    prepend: () => {},
  } as unknown as HTMLElement;
  return { view, root, meshes, removedMeshes, layers };
}

function triangleCount(meshes: readonly THREE.Mesh[]): number {
  let total = 0;
  for (const mesh of meshes) {
    if (!mesh.visible) continue;
    const geo = mesh.geometry;
    const baseTris = geo.index ? geo.index.count / 3 : geo.attributes.position!.count / 3;
    const instances =
      geo instanceof THREE.InstancedBufferGeometry && Number.isFinite(geo.instanceCount)
        ? geo.instanceCount
        : 1;
    total += baseTris * instances;
  }
  return total;
}

describe("Collapse (3-star painted gravity rift & implosion)", () => {
  it("matches the spell timing and geometry spec", () => {
    expect(COLLAPSE_SPEC).toEqual({ lasts: 3.2, pulls: 2.2, radius: 5.5, core: 2.0 });
    expect(LASTS).toBe(3.2);
    expect(PULLS).toBe(2.2);
    expect(RADIUS).toBe(5.5);
  });

  it("is hidden when cast is null, visible across 0..3.15, and hidden at t >= 3.2", () => {
    const { view, root, meshes, layers } = createHarness();
    const spell = createCollapse(view, root);
    const anyVisible = (): boolean => meshes.some((m) => m.visible);

    // Initially hidden before first show().
    expect(anyVisible()).toBe(false);

    // Hidden when cast === null.
    spell.show(null, SCENE);
    expect(anyVisible()).toBe(false);
    expect(layers[0]!.style.visibility).not.toBe("visible");

    // Visible throughout active duration 0..3.15 s.
    for (const t of [0, 0.05, 0.5, 1.2, 2.15, 2.2, 2.5, 2.9, 3.15]) {
      spell.show({ t, x: 2.5, z: -1.5, heading: 0.4 }, SCENE);
      expect(anyVisible(), `expected visible at t=${t}`).toBe(true);
    }

    // Hidden at t >= 3.2 and negative t.
    for (const t of [3.2, 3.25, 5.0, -0.1]) {
      spell.show({ t, x: 2.5, z: -1.5, heading: 0.4 }, SCENE);
      expect(anyVisible(), `expected hidden at t=${t}`).toBe(false);
      expect(layers[0]!.style.visibility).not.toBe("visible");
    }

    // Active then cleared back to cast === null hides cleanly.
    spell.show({ t: 2.22, x: 1, z: 2, heading: 0 }, SCENE);
    expect(anyVisible()).toBe(true);
    expect(layers[0]!.style.visibility).toBe("visible");
    spell.show(null, SCENE);
    expect(anyVisible()).toBe(false);
    expect(layers[0]!.style.visibility).not.toBe("visible");

    spell.dispose();
  });

  it("tightens dream-stone shards and spiral ribbons inward before 2.2 s, pinching the core", () => {
    const meanShardRadius = (t: number): number => {
      const list = shardsAt(t);
      expect(list.length).toBeGreaterThan(20);
      return list.reduce((sum, s) => sum + Math.hypot(s.at[0], s.at[2]), 0) / list.length;
    };

    const rEarly = meanShardRadius(0.65);
    const rMid = meanShardRadius(1.35);
    const rLate = meanShardRadius(2.15);
    expect(rEarly).toBeGreaterThan(rMid);
    expect(rMid).toBeGreaterThan(rLate);
    expect(rLate).toBeLessThan(COLLAPSE_SPEC.core);

    // Core hovers near ~1.2 m during pull and pinches tight right before 2.2 s.
    const cMid = coreAt(1.2)!;
    const cPinch = coreAt(2.18)!;
    expect(cMid.y).toBeGreaterThan(1.0);
    expect(cMid.y).toBeLessThan(1.45);
    expect(cPinch.radius).toBeLessThan(cMid.radius * 0.55);
    expect(cPinch.pinch).toBeGreaterThan(0.8);

    // Spiral ribbons also pull inward toward center as t -> 2.2 s.
    const meanRibbonRadius = (t: number): number => {
      const paint = createCanvas();
      paintCollapse(paint, t);
      let sum = 0;
      let n = 0;
      const { data, count } = paint.ribbons;
      for (let i = 0; i < count * SIZE; i += SIZE) {
        // Closing spiral rings & stream ribbons have seeds >= 300.
        if (data[i + 11]! < 300) continue;
        sum += Math.hypot(data[i + 4]!, data[i + 6]!);
        n++;
      }
      expect(n).toBeGreaterThan(40);
      return sum / n;
    };
    expect(meanRibbonRadius(0.4)).toBeGreaterThan(meanRibbonRadius(1.3));
    expect(meanRibbonRadius(1.3)).toBeGreaterThan(meanRibbonRadius(2.1));

    // Shock-ring and screen-edge pulse stay completely inactive during pull.
    expect(shockAt(2.19)).toBe(0);
    expect(waveAt(2.19)).toBeNull();
    expect(pulseAt(1.0)).toBe(0);
    expect(pulseAt(2.19)).toBe(0);
  });

  it("expands shock-ring and scattering shards outward after 2.2 s with an implosion pulse", () => {
    // Shock-ring starts at 0 at 2.2 s and expands smoothly to RADIUS = 5.5 m.
    expect(shockAt(PULLS)).toBe(0);
    expect(shockAt(PULLS + 0.15)).toBeGreaterThan(1.8);
    expect(shockAt(PULLS + 0.5)).toBeCloseTo(RADIUS, 4);
    for (const t of moments(PULLS, LASTS)) {
      expect(shockAt(t)).toBeLessThanOrEqual(RADIUS + 1e-6);
    }

    // 3D curling shock wave is active right after 2.2 s and gone by 3.2 s.
    expect(waveAt(PULLS + 0.12)).not.toBeNull();
    expect(waveAt(PULLS + 0.12)!.high).toBeGreaterThan(0.35);
    expect(waveAt(LASTS)).toBeNull();

    // Shards blast radially outward after 2.2 s.
    const meanShardRadius = (t: number): number => {
      const list = shardsAt(t);
      expect(list.length).toBeGreaterThan(10);
      return list.reduce((sum, s) => sum + Math.hypot(s.at[0], s.at[2]), 0) / list.length;
    };
    const rJustAfter = meanShardRadius(2.22);
    const rMidBurst = meanShardRadius(2.5);
    const rLateBurst = meanShardRadius(2.85);
    expect(rMidBurst).toBeGreaterThan(rJustAfter + 1.2);
    expect(rLateBurst).toBeGreaterThan(rMidBurst);
    expect(rLateBurst).toBeLessThanOrEqual(RADIUS);

    // Subtle screen-edge pulse fires at 2.2 s and decays cleanly.
    expect(pulseAt(2.23)).toBeGreaterThan(0.35);
    expect(pulseAt(2.23)).toBeLessThanOrEqual(0.8);
    expect(pulseAt(2.9)).toBe(0);
    expect(pulseAt(LASTS)).toBe(0);
  });

  it("keeps all vertices strictly above the floor (y >= 0) and all coordinates finite", () => {
    const paint = createCanvas();
    const shardMesh = buildShardGeometry();
    const pos = shardMesh.position.array as Float32Array;
    const vCount = pos.length / 3;
    const mat = new THREE.Matrix4();
    const euler = new THREE.Euler();
    const vec = new THREE.Vector3();

    for (const t of moments(0, LASTS)) {
      paintCollapse(paint, t);

      // 1. Check all stroke control points (ribbons & plumes) are finite and above floor.
      for (const strokes of [paint.ribbons, paint.plumes]) {
        const { data, count } = strokes;
        if (count > strokes.most) expect.fail(`stroke buffer overflow ${count} > ${strokes.most} at t=${t}`);
        for (let i = 0; i < count * SIZE; i += SIZE) {
          for (let j = 0; j < SIZE; j++) {
            if (!Number.isFinite(data[i + j]!)) expect.fail(`non-finite stroke at t=${t}`);
          }
          const wide = data[i + 3]!;
          const taper = data[i + 19]!;
          const hasFace = Math.hypot(data[i + 12]!, data[i + 13]!, data[i + 14]!) > 0.01;
          const margin = hasFace ? 0 : wide * Math.max(1, taper);
          for (const yOff of [1, 5, 9]) {
            if (data[i + yOff]! - margin < 0) expect.fail(`stroke below floor (${data[i + yOff]! - margin}) at t=${t}`);
          }
        }
      }

      // 2. Check all discs are finite and above floor.
      for (let i = 0; i < paint.discs.count * DISC; i += DISC) {
        for (let j = 0; j < DISC; j++) {
          if (!Number.isFinite(paint.discs.data[i + j]!)) expect.fail(`non-finite disc at t=${t}`);
        }
        if (paint.discs.data[i + 1]! < 0) expect.fail(`disc center below floor at t=${t}`);
      }

      // 3. Transform every vertex of every active faceted dream-stone shard and verify y >= 0.
      for (let i = 0; i < paint.shards.count * SHARD_STRIDE; i += SHARD_STRIDE) {
        for (let j = 0; j < SHARD_STRIDE; j++) {
          if (!Number.isFinite(paint.shards.data[i + j]!)) expect.fail(`non-finite shard at t=${t}`);
        }
        const [sx, sy, sz, scale] = [
          paint.shards.data[i]!,
          paint.shards.data[i + 1]!,
          paint.shards.data[i + 2]!,
          paint.shards.data[i + 3]!,
        ];
        const [rx, ry, rz] = [paint.shards.data[i + 4]!, paint.shards.data[i + 5]!, paint.shards.data[i + 6]!];
        const aspect = paint.shards.data[i + 9]!;
        euler.set(rx, ry, rz, "ZYX");
        mat.makeRotationFromEuler(euler);
        for (let v = 0; v < vCount; v++) {
          vec.set(pos[v * 3]! * aspect * scale, pos[v * 3 + 1]! * scale, pos[v * 3 + 2]! * aspect * scale);
          vec.applyMatrix4(mat);
          const wy = sy + vec.y;
          if (!Number.isFinite(sx + wy + sz) || wy < 0) {
            expect.fail(`shard vertex out of bounds (y=${wy}) at t=${t}`);
          }
        }
      }

      // 4. Core, vortex, wave, and glow stay finite and above floor.
      const core = coreAt(t);
      if (core) {
        expect(Number.isFinite(core.y + core.radius + core.spin + core.heat + core.fill)).toBe(true);
        expect(core.y - core.radius * 1.15, `core dips below floor at t=${t}`).toBeGreaterThan(0);
      }
      const vortex = vortexAt(t);
      if (vortex) {
        expect(Number.isFinite(vortex.radius + vortex.spin + vortex.pull + vortex.rupture + vortex.fill)).toBe(true);
      }
      const wave = waveAt(t);
      if (wave) {
        expect(Number.isFinite(wave.far + wave.high + wave.spent + wave.age)).toBe(true);
        expect(wave.high).toBeGreaterThanOrEqual(0);
      }
      const glow = glowAt(t);
      expect(Number.isFinite(glow.power + glow.half + glow.high + glow.ring + glow.far + glow.gold)).toBe(true);
    }

    // Empty at t >= LASTS.
    paintCollapse(paint, LASTS);
    expect(paint.ribbons.count + paint.plumes.count + paint.discs.count + paint.shards.count).toBe(0);
  });

  it("moves smoothly without discontinuities", () => {
    // Check shard continuity frame-to-frame (including across the t = 2.2 s transition!).
    const byId = (t: number): Map<number, V3> => new Map(shardsAt(t).map((s) => [s.id, s.at]));
    let prev = byId(0);
    for (const t of moments(STEP, LASTS - STEP)) {
      const next = byId(t);
      for (const [id, p] of prev) {
        const q = next.get(id);
        if (!q) continue;
        const jump = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
        expect(jump, `shard ${id} jumped ${jump} m at t=${t}`).toBeLessThan(0.45);
      }
      prev = next;
    }

    // Core position never jumps.
    let lastCore = coreAt(0)!;
    for (const t of moments(STEP, LASTS - 0.25)) {
      const c = coreAt(t);
      if (!c) break;
      expect(Math.abs(c.y - lastCore.y), `core y jumped at t=${t}`).toBeLessThan(0.12);
      lastCore = c;
    }
  });

  it("stays strictly within the 35,000 triangle budget on every frame", () => {
    const { view, root, meshes } = createHarness();
    const spell = createCollapse(view, root);
    let peakTriangles = 0;

    for (const t of moments(0, LASTS)) {
      spell.show({ t, x: 0, z: 0, heading: 0 }, SCENE);
      const tris = triangleCount(meshes);
      peakTriangles = Math.max(peakTriangles, tris);
      expect(tris, `triangle budget exceeded at t=${t}`).toBeLessThan(35_000);
    }

    // Ensure non-trivial visual geometry is actually rendered during the spell.
    expect(peakTriangles).toBeGreaterThan(4_000);
    // Double-check trailing wave stays bounded too.
    expect(waveAt(PULLS + WAVE_LAG + 0.08)).not.toBeNull();

    spell.dispose();
  });

  it("cleans up all meshes, geometries, materials, and DOM elements on dispose()", () => {
    const { view, root, meshes, removedMeshes, layers } = createHarness();
    const spell = createCollapse(view, root);
    const createdCount = meshes.length;
    expect(createdCount).toBeGreaterThan(0);

    const disposedGeos = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();
    for (const mesh of meshes) {
      const origGeoDispose = mesh.geometry.dispose.bind(mesh.geometry);
      mesh.geometry.dispose = () => {
        disposedGeos.add(mesh.geometry);
        origGeoDispose();
      };
      const mat = mesh.material as THREE.Material;
      const origMatDispose = mat.dispose.bind(mat);
      mat.dispose = () => {
        disposedMats.add(mat);
        origMatDispose();
      };
    }

    spell.show({ t: 2.22, x: 1, z: -2, heading: 0.3 }, SCENE);
    expect(layers[0]!.style.visibility).toBe("visible");

    spell.dispose();
    expect(meshes.length).toBe(0);
    expect(removedMeshes.length).toBe(createdCount);
    expect(disposedGeos.size).toBe(createdCount);
    expect(disposedMats.size).toBe(createdCount);
    expect(layers[0]!.removed).toBe(true);
    expect(layers[0]!.style.visibility).not.toBe("visible");
  });

  it("updates and cleanly restores arena floor lamp textures when present", () => {
    const { view, root } = createHarness();
    const mkTex = () =>
      new THREE.DataTexture(new Uint16Array(16 * 16 * 4), 16, 16, THREE.RGBAFormat, THREE.HalfFloatType);
    const ownLamp = mkTex();
    const ownDir = mkTex();
    const shared = view.shared as Record<string, THREE.IUniform>;
    shared.tLamp = { value: ownLamp };
    shared.tLampDir = { value: ownDir };
    shared.uField = { value: new THREE.Vector4(-16, -16, 1 / 32, 1 / 32) };

    const spell = createCollapse(view, root);
    spell.show({ t: 1.5, x: 0, z: 0, heading: 0 }, SCENE);
    expect(shared.tLamp.value).not.toBe(ownLamp);
    expect(shared.tLampDir.value).not.toBe(ownDir);

    spell.show({ t: 2.25, x: 0, z: 0, heading: 0 }, SCENE);
    expect(shared.tLamp.value).not.toBe(ownLamp);

    spell.show(null, SCENE);
    expect(shared.tLamp.value).toBe(ownLamp);
    expect(shared.tLampDir.value).toBe(ownDir);

    spell.show({ t: 1.0, x: 2, z: -2, heading: 0 }, SCENE);
    expect(shared.tLamp.value).not.toBe(ownLamp);
    spell.dispose();
    expect(shared.tLamp.value).toBe(ownLamp);
    expect(shared.tLampDir.value).toBe(ownDir);
  });
});
