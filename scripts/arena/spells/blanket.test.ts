import type * as THREE from "three";
import { describe, expect, it } from "vitest";
import type { V3 } from "../../../src/arena/banisher";
import type { Cast } from "../../../src/arena/cards";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { BLANKET_SPEC, createBlanket } from "./blanket";
import { aimClearance, activeAt, breatheAt, enterAt, envelopeAt, leaveAt, radiusAt, warmthAt } from "./blanket-pose";
import { BlanketStrokes, MOST_MOTES, MOST_STROKES, RIBBON_PIECES } from "./blanket-strokes";
import type { SpellScene } from "./spell";

const STEP = 1 / 60;
const { lasts, radius, enter, leave } = BLANKET_SPEC;

function makeScene(overrides: Partial<SpellScene> = {}): SpellScene {
  const hero = overrides.hero ?? { x: 0, z: 0, yaw: 0 };
  const fx = Math.sin(hero.yaw);
  const fz = Math.cos(hero.yaw);
  return {
    hero,
    palm: overrides.palm ?? ([hero.x + fz * 0.25, 1.3, hero.z - fx * 0.25] as V3),
    eye: overrides.eye ?? ([hero.x - fx * 3.0, 1.65, hero.z - fz * 3.0] as V3),
    clock: overrides.clock ?? 0,
    dt: overrides.dt ?? STEP,
    pace: overrides.pace ?? 1,
    held: overrides.held ?? null,
  };
}

/** Evaluates the same 4-point Lagrange curve used in STROKE_VERTEX at parameter `u` in [0, 1]. */
function evalCurve(p: Float32Array, u: number): V3 {
  const x = u * 3;
  const w0 = ((1 - x) * (2 - x) * (3 - x)) / 6;
  const w1 = (x * (2 - x) * (3 - x)) / 2;
  const w2 = (x * (x - 1) * (3 - x)) / 2;
  const w3 = (x * (x - 1) * (x - 2)) / 6;
  return [
    p[0]! * w0 + p[3]! * w1 + p[6]! * w2 + p[9]! * w3,
    p[1]! * w0 + p[4]! * w1 + p[7]! * w2 + p[10]! * w3,
    p[2]! * w0 + p[5]! * w1 + p[8]! * w2 + p[11]! * w3,
  ];
}

interface MockEnv {
  view: TownView;
  root: HTMLElement;
  meshes: THREE.Mesh[];
  removedMeshes: THREE.Mesh[];
  layers: { dataset: Record<string, string>; style: Record<string, string>; innerHTML: string; removed: boolean }[];
}

function createMockEnv(): MockEnv {
  const meshes: THREE.Mesh[] = [];
  const removedMeshes: THREE.Mesh[] = [];
  const layers: MockEnv["layers"] = [];
  const view = {
    shared: {},
    scene: {
      add: (mesh: THREE.Mesh) => {
        meshes.push(mesh);
      },
      remove: (mesh: THREE.Mesh) => {
        removedMeshes.push(mesh);
      },
    },
  } as unknown as TownView;
  const root = {
    ownerDocument: {
      createElement: () => {
        const el = {
          dataset: {} as Record<string, string>,
          style: {} as Record<string, string>,
          innerHTML: "",
          removed: false,
          remove() {
            this.removed = true;
          },
        };
        layers.push(el);
        return el;
      },
    },
    prepend: () => {},
  } as unknown as HTMLElement;
  return { view, root, meshes, removedMeshes, layers };
}

function triangleCount(meshes: readonly THREE.Mesh[]): number {
  return meshes.reduce((sum, { geometry }) => {
    const idx = geometry.index ? geometry.index.count / 3 : 0;
    const inst = (geometry as THREE.InstancedBufferGeometry).instanceCount;
    const count = Number.isFinite(inst) ? inst : 1;
    return sum + idx * count;
  }, 0);
}

describe("Weighted Blanket", () => {
  it("has smooth enter/leave envelopes without jumps and exact duration boundaries", () => {
    expect(activeAt(-0.01)).toBe(false);
    expect(activeAt(0)).toBe(true);
    expect(activeAt(5.95)).toBe(true);
    expect(activeAt(lasts)).toBe(false);
    expect(activeAt(lasts + 1)).toBe(false);

    expect(envelopeAt(0)).toBe(0);
    expect(envelopeAt(enter)).toBeCloseTo(1, 6);
    expect(envelopeAt(lasts - leave)).toBeCloseTo(1, 6);
    expect(envelopeAt(lasts)).toBe(0);
    expect(enterAt(0)).toBe(0);
    expect(enterAt(enter)).toBe(1);
    expect(leaveAt(lasts - leave)).toBe(0);
    expect(leaveAt(lasts)).toBe(1);
    expect(radiusAt(enter)).toBeCloseTo(radius, 5);
    expect(radiusAt(3.0)).toBeCloseTo(radius, 5);

    let prevEnv = envelopeAt(0);
    let prevWarmth = warmthAt(0, 0);
    let prevBreath = breatheAt(0, 0);
    for (let t = STEP; t <= lasts + STEP; t += STEP) {
      const env = envelopeAt(t);
      const warmth = warmthAt(t, t);
      const breath = breatheAt(t, t);
      expect(Number.isFinite(env + warmth + breath)).toBe(true);
      expect(env).toBeGreaterThanOrEqual(0);
      expect(env).toBeLessThanOrEqual(1);
      expect(Math.abs(env - prevEnv), `envelope jump at t=${t}`).toBeLessThan(0.08);
      expect(Math.abs(warmth - prevWarmth), `warmth jump at t=${t}`).toBeLessThan(0.08);
      expect(Math.abs(breath - prevBreath), `breath jump at t=${t}`).toBeLessThan(0.05);
      prevEnv = env;
      prevWarmth = warmth;
      prevBreath = breath;
    }
  });

  it("stays hidden when cast is null, visible across 0..5.95, and hidden at t >= 6.0", () => {
    const { view, root, meshes, layers } = createMockEnv();
    const spell = createBlanket(view, root);
    const scene = makeScene();
    const anyVisible = (): boolean => meshes.some((m) => m.visible);

    // Hidden initially and when cast === null.
    expect(anyVisible()).toBe(false);
    spell.show(null, scene);
    expect(anyVisible()).toBe(false);
    expect(layers[0]!.style.visibility).not.toBe("visible");

    // Visible across the active window [0, 5.95] and well within triangle budget.
    for (let t = 0; t <= 5.95 + 1e-6; t += STEP * 3) {
      spell.show({ t, x: 99, z: -99, heading: 0 }, makeScene({ clock: t }));
      expect(anyVisible(), `visible at t=${t}`).toBe(true);
      expect(triangleCount(meshes), `triangles at t=${t}`).toBeLessThan(25_000);
    }

    // Overlay is visible during sustained active window and keeps center transparent.
    spell.show({ t: 2.0, x: 0, z: 0, heading: 0 }, makeScene({ clock: 2.0 }));
    expect(layers[0]!.style.visibility).toBe("visible");
    expect(Number(layers[0]!.style.opacity)).toBeGreaterThan(0.7);
    expect(layers[0]!.style.cssText).toContain("#0000 62%");

    // Hidden at t >= 6.0.
    for (const t of [lasts, lasts + 0.01, lasts + 5]) {
      spell.show({ t, x: 0, z: 0, heading: 0 }, makeScene({ clock: t }));
      expect(anyVisible(), `hidden at t=${t}`).toBe(false);
      expect(layers[0]!.style.visibility).not.toBe("visible");
    }

    // Hidden again when cast returns to null.
    spell.show({ t: 1.5, x: 0, z: 0, heading: 0 }, scene);
    expect(anyVisible()).toBe(true);
    spell.show(null, scene);
    expect(anyVisible()).toBe(false);
    expect(layers[0]!.style.visibility).not.toBe("visible");

    spell.dispose();
  });

  it("follows scene.hero position cleanly (not static cast.x, cast.z)", () => {
    const { view, root, meshes } = createMockEnv();
    const spell = createBlanket(view, root);
    const painter = new BlanketStrokes();

    const staticCast: Cast = { t: 2.0, x: 50, z: -40, heading: 0.3 };
    const positions = [
      { x: -6.5, z: 4.2, yaw: 0.4 },
      { x: 12.0, z: -8.5, yaw: -1.1 },
      { x: 0.25, z: 15.75, yaw: Math.PI },
    ];

    for (const hero of positions) {
      const scene = makeScene({ hero, clock: 2.0 });
      spell.show(staticCast, scene);

      // Floor anchor disc centers exactly on scene.hero.
      const floorSpot = meshes[0]!.geometry.getAttribute("spot") as THREE.InstancedBufferAttribute;
      expect(floorSpot.getX(0)).toBeCloseTo(hero.x, 5);
      expect(floorSpot.getY(0)).toBeCloseTo(hero.z, 5);
      expect(floorSpot.getZ(0)).toBeCloseTo(radius, 4);

      // Average XZ of floor boundary strokes centers cleanly on scene.hero, at radius ~ 3.5 m.
      let sumX = 0;
      let sumZ = 0;
      let ringSamples = 0;
      painter.drawStrokes(staticCast.t, scene, (p, _w, _tone, flat) => {
        if (!flat) return;
        const midX = (p[3]! + p[6]!) * 0.5;
        const midZ = (p[5]! + p[8]!) * 0.5;
        const dist = Math.hypot(midX - hero.x, midZ - hero.z);
        // Every floor stroke stays within hero sanctuary + knot span.
        expect(dist).toBeLessThanOrEqual(radius + 0.45);
        if (dist > 3.1) {
          sumX += midX;
          sumZ += midZ;
          ringSamples++;
        }
      });
      expect(ringSamples).toBeGreaterThan(60);
      expect(sumX / ringSamples).toBeCloseTo(hero.x, 1);
      expect(sumZ / ringSamples).toBeCloseTo(hero.z, 1);
    }

    // Yaw wrap continuity: +PI and -PI produce identical stroke positions.
    const capture = (yaw: number): number[] => {
      const vals: number[] = [];
      painter.drawStrokes(2.0, makeScene({ hero: { x: 3, z: -2, yaw }, clock: 2.0 }), (p) => {
        vals.push(p[0]!, p[1]!, p[2]!);
      });
      return vals;
    };
    const posPi = capture(Math.PI);
    const negPi = capture(-Math.PI);
    expect(posPi.length).toBe(negPi.length);
    for (let i = 0; i < posPi.length; i++) expect(posPi[i]!).toBeCloseTo(negPi[i]!, 5);

    spell.dispose();
  });

  it("keeps all stroke and mote vertices strictly above the floor (y >= 0), finite, and within counts", () => {
    const painter = new BlanketStrokes();
    let maxStrokes = 0;
    let maxMotes = 0;
    let lowestVertex = Infinity;

    for (let t = 0; t <= lasts; t += STEP * 2) {
      const hero = { x: Math.sin(t * 0.5) * 4, z: Math.cos(t * 0.5) * 4, yaw: t * 0.4 };
      const scene = makeScene({ hero, clock: t });

      let strokeCount = 0;
      let frameFinite = true;
      let frameMinY = Infinity;
      let frameMinWidth = Infinity;
      painter.drawStrokes(t, scene, (p, halfWidth, tone, flat, seed) => {
        strokeCount++;
        frameMinWidth = Math.min(frameMinWidth, halfWidth);
        if (!Number.isFinite(halfWidth + tone + seed)) frameFinite = false;
        for (let i = 0; i < 12; i++) if (!Number.isFinite(p[i]!)) frameFinite = false;

        // Sample along the cubic ribbon as STROKE_VERTEX does, accounting for worst-case vertical expansion.
        for (let s = 0; s <= RIBBON_PIECES; s++) {
          const u = s / RIBBON_PIECES;
          const [x, y, z] = evalCurve(p, u);
          if (!Number.isFinite(x + y + z)) frameFinite = false;
          const lowest = flat ? y : y - halfWidth;
          frameMinY = Math.min(frameMinY, lowest);
        }
      });

      let moteCount = 0;
      let frameMinMoteSize = Infinity;
      painter.drawMotes(t, scene, (x, y, z, size, tone, turn) => {
        moteCount++;
        frameMinMoteSize = Math.min(frameMinMoteSize, size);
        if (!Number.isFinite(x + y + z + size + tone + turn)) frameFinite = false;
        // Rotated quad corner worst-case vertical reach is sqrt(2) * size.
        frameMinY = Math.min(frameMinY, y - size * Math.SQRT2);
      });

      expect(frameFinite, `non-finite value at t=${t}`).toBe(true);
      if (strokeCount > 0) expect(frameMinWidth, `non-positive stroke width at t=${t}`).toBeGreaterThan(0);
      if (moteCount > 0) expect(frameMinMoteSize, `non-positive mote size at t=${t}`).toBeGreaterThan(0);
      if (strokeCount > 0 || moteCount > 0) {
        lowestVertex = Math.min(lowestVertex, frameMinY);
        expect(frameMinY, `vertex below floor at t=${t}`).toBeGreaterThanOrEqual(0);
      }

      expect(strokeCount).toBeLessThanOrEqual(MOST_STROKES);
      expect(moteCount).toBeLessThanOrEqual(MOST_MOTES);
      maxStrokes = Math.max(maxStrokes, strokeCount);
      maxMotes = Math.max(maxMotes, moteCount);

      if (t >= lasts) {
        expect(strokeCount).toBe(0);
        expect(moteCount).toBe(0);
      }
    }

    expect(maxStrokes).toBeGreaterThan(200);
    expect(maxMotes).toBeGreaterThan(60);
    expect(lowestVertex).toBeGreaterThan(0.01);

    // Verify worst-case allocated triangle budget is strictly < 25_000.
    const maxAllocatedTriangles = 2 + MOST_STROKES * RIBBON_PIECES * 2 + MOST_MOTES * 2;
    expect(maxAllocatedTriangles).toBeLessThan(25_000);
  });

  it("animates smoothly frame-to-frame without sudden jumps and keeps crosshair center unobstructed", () => {
    const painter = new BlanketStrokes();
    const hero = { x: 1.5, z: -2.0, yaw: 0.6 };

    const sampleStrokes = (t: number): Map<number, V3> => {
      const map = new Map<number, V3>();
      painter.drawStrokes(t, makeScene({ hero, clock: t }), (p, halfWidth, _tone, _flat, seed) => {
        if (halfWidth > 0.008) map.set(seed, [(p[3]! + p[6]!) * 0.5, (p[4]! + p[7]!) * 0.5, (p[5]! + p[8]!) * 0.5]);
      });
      return map;
    };

    let prev = sampleStrokes(0.5);
    for (let t = 0.5 + STEP; t <= 5.2; t += STEP * 3) {
      const next = sampleStrokes(t);
      for (const [seed, pos] of prev) {
        const after = next.get(seed);
        if (!after) continue;
        const jump = Math.hypot(after[0] - pos[0], after[1] - pos[1], after[2] - pos[2]);
        expect(jump, `stroke seed=${seed} jumped at t=${t}`).toBeLessThan(0.25);
      }
      prev = next;
    }

    // Aiming corridor directly in front of hero at eye level stays clear.
    const scene = makeScene({ hero, clock: 2.0 });
    const [fx, fz] = [Math.sin(hero.yaw), Math.cos(hero.yaw)];
    expect(aimClearance(hero.x + fx * 1.2, 1.5, hero.z + fz * 1.2, hero, scene.eye)).toBeLessThan(0.05);
    // Floor anchor ring right in front of hero is NOT suppressed (well below eye height).
    expect(aimClearance(hero.x + fx * radius, 0.08, hero.z + fz * radius, hero, scene.eye)).toBeGreaterThan(0.95);
  });

  it("cleans up meshes, GPU resources, and DOM overlay on dispose()", () => {
    const { view, root, meshes, removedMeshes, layers } = createMockEnv();
    const spell = createBlanket(view, root);
    const scene = makeScene({ clock: 1.5 });
    spell.show({ t: 1.5, x: 0, z: 0, heading: 0 }, scene);

    const disposedGeos: boolean[] = [];
    const disposedMats: boolean[] = [];
    for (const mesh of meshes) {
      const origGeo = mesh.geometry.dispose.bind(mesh.geometry);
      mesh.geometry.dispose = () => {
        disposedGeos.push(true);
        origGeo();
      };
      const mat = mesh.material as THREE.Material;
      const origMat = mat.dispose.bind(mat);
      mat.dispose = () => {
        disposedMats.push(true);
        origMat();
      };
    }

    spell.dispose();

    expect(removedMeshes.length).toBe(meshes.length);
    expect(disposedGeos.length).toBe(meshes.length);
    expect(disposedMats.length).toBe(meshes.length);
    expect(layers.length).toBe(1);
    expect(layers[0]!.removed).toBe(true);
  });
});
