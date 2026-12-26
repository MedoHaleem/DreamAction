import { describe, expect, it } from "vitest";
import type { V3 } from "../../../src/arena/banisher";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { createStand } from "./stand";
import {
  clampOrigin,
  domeHeight,
  domePoint,
  domeSpent,
  innerWave,
  outerWave,
  PEAK,
  pulseAt,
  STAND_SPEC,
  sunburstAt,
  waveRadius,
} from "./stand-pose";
import { domeShape, drawStandSparks, drawStandStrokes, MOST_STARS, MOST_STROKES } from "./stand-strokes";

const STEP = 1 / 60;
const PALM: V3 = [0.22, 1.32, 0.45];
const CHEST: V3 = [0, 1.15, 0];

const gap = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

interface MockMesh {
  visible: boolean;
  geometry: {
    index: { count: number } | null;
    instanceCount?: number;
    attributes: Record<string, { array: Float32Array; itemSize: number }>;
    dispose: () => void;
  };
  material: { dispose: () => void };
}

function makeHarness() {
  const added: MockMesh[] = [];
  const removed: MockMesh[] = [];
  let layerRemoved = false;
  const view = {
    shared: {},
    scene: {
      add: (mesh: MockMesh) => added.push(mesh),
      remove: (mesh: MockMesh) => removed.push(mesh),
    },
  } as unknown as TownView;
  const layer = {
    dataset: {} as Record<string, string>,
    style: {} as Record<string, string>,
    innerHTML: "",
    remove: () => {
      layerRemoved = true;
    },
  };
  const root = {
    ownerDocument: { createElement: () => layer },
    prepend: () => {},
  } as unknown as HTMLElement;
  return {
    view,
    root,
    added,
    removed,
    layer,
    isLayerRemoved: () => layerRemoved,
  };
}

describe("Stand Tall timing and geometry", () => {
  it("expands across 0..6.5 m and peaks fast in 0.18..0.45 s", () => {
    expect(waveRadius(0)).toBeGreaterThan(0);
    expect(waveRadius(0)).toBeLessThan(1);
    expect(waveRadius(PEAK.start)).toBeGreaterThan(3.5);
    expect(waveRadius(PEAK.end)).toBeGreaterThan(5.5);
    expect(waveRadius(STAND_SPEC.lasts)).toBeCloseTo(STAND_SPEC.radius, 3);

    // Shield dome rises fast and peaks inside 0.18..0.45 s.
    expect(domeHeight(0.3)).toBeGreaterThan(domeHeight(0));
    expect(domeHeight(0.3)).toBeGreaterThan(domeHeight(0.9));
    expect(domeHeight(0.3)).toBeGreaterThan(2.0);

    // Pulse peaks early and cleanly hits 0 at ends.
    expect(pulseAt(0)).toBe(0);
    expect(pulseAt(0.22)).toBeGreaterThan(0.6);
    expect(pulseAt(STAND_SPEC.lasts)).toBe(0);
    expect(domeSpent(STAND_SPEC.lasts)).toBe(1);
  });

  it("moves dome vertices smoothly without jumps and keeps every point above the floor", () => {
    const sampleU = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875];
    const sampleV = [0, 0.25, 0.5, 0.75, 1];
    for (const layer of [0, 1] as const) {
      let prev = sampleU.flatMap((u) => sampleV.map((v) => domePoint(u, v, layer, 0)));
      let prevStep = prev.map(() => 0);
      for (let t = STEP; t <= STAND_SPEC.lasts; t += STEP) {
        const now = sampleU.flatMap((u) => sampleV.map((v) => domePoint(u, v, layer, t)));
        const dists = now.map((p, i) => gap(p, prev[i]!));
        for (const p of now) {
          expect(Number.isFinite(p[0] + p[1] + p[2])).toBe(true);
          expect(p[1]).toBeGreaterThanOrEqual(0.035);
          expect(Math.hypot(p[0], p[2])).toBeLessThanOrEqual(STAND_SPEC.radius + 1e-6);
        }
        // Fast punchy shockwave expansion: max ~0.55 m/frame, and smooth acceleration (no sudden teleport).
        expect(Math.max(...dists), `layer ${layer} at t=${t.toFixed(3)}`).toBeLessThan(0.65);
        expect(
          Math.max(...dists.map((d, i) => Math.abs(d - prevStep[i]!))),
          `accel layer ${layer} at t=${t.toFixed(3)}`,
        ).toBeLessThan(0.18);
        prev = now;
        prevStep = dists;
      }
    }
  });

  it("moves envelopes smoothly frame-to-frame without sudden jumps", () => {
    let prevOut = outerWave(0);
    let prevIn = innerWave(0);
    let prevSb = sunburstAt(0);
    let prevPulse = pulseAt(0);
    for (let t = STEP; t < STAND_SPEC.lasts; t += STEP) {
      const out = outerWave(t);
      const inn = innerWave(t);
      const sb = sunburstAt(t);
      const p = pulseAt(t);
      expect(out.radius).toBeGreaterThanOrEqual(prevOut.radius - 1e-6);
      expect(Math.abs(out.radius - prevOut.radius)).toBeLessThan(0.6);
      expect(Math.abs(out.height - prevOut.height)).toBeLessThan(0.4);
      expect(Math.abs(out.spent - prevOut.spent)).toBeLessThan(0.08);
      expect(Math.abs(inn.radius - prevIn.radius)).toBeLessThan(0.6);
      expect(Math.abs(sb.radius - prevSb.radius)).toBeLessThan(0.65);
      expect(Math.abs(sb.open - prevSb.open)).toBeLessThan(0.25);
      expect(Math.abs(p - prevPulse)).toBeLessThan(0.25);
      [prevOut, prevIn, prevSb, prevPulse] = [out, inn, sb, p];
    }
  });

  it("builds finite parametric dome geometry above zero", () => {
    const shape = domeShape();
    expect(shape.position.length % 3).toBe(0);
    expect(shape.index.length % 3).toBe(0);
    for (let i = 0; i < shape.position.length; i++) {
      expect(Number.isFinite(shape.position[i])).toBe(true);
      expect(shape.position[i]).toBeGreaterThanOrEqual(0);
    }
    expect(shape.index.length / 3).toBeLessThan(5_000);
  });

  it("keeps all loose brushstroke ribbons finite, above floor (y > 0.03), and within cap", () => {
    for (let t = 0; t <= STAND_SPEC.lasts + 0.1; t += STEP) {
      let count = 0;
      drawStandStrokes(t, PALM, CHEST, (p, wide, heat, flat) => {
        count++;
        expect(wide).toBeGreaterThan(0);
        expect(Number.isFinite(wide + heat)).toBe(true);
        for (let i = 0; i < 4; i++) {
          const [x, y, z] = [p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!];
          expect(Number.isFinite(x + y + z)).toBe(true);
          expect(y).toBeGreaterThan(0.03);
          if (flat) expect(y).toBeGreaterThanOrEqual(0.04);
        }
      });
      expect(count).toBeLessThanOrEqual(MOST_STROKES);
      if (t >= STAND_SPEC.lasts) expect(count).toBe(0);
    }
  });

  it("keeps all golden star-motes finite, above floor, and within cap", () => {
    for (let t = 0; t <= STAND_SPEC.lasts + 0.1; t += STEP) {
      let count = 0;
      drawStandSparks(t, PALM, CHEST, (x, y, z, size, heat, turn) => {
        count++;
        expect(size).toBeGreaterThan(0);
        expect(Number.isFinite(x + y + z + size + heat + turn)).toBe(true);
        expect(y - size).toBeGreaterThan(0.02);
      });
      expect(count).toBeLessThanOrEqual(MOST_STARS);
      if (t >= STAND_SPEC.lasts) expect(count).toBe(0);
    }
  });

  it("clamps invalid or distant local origins cleanly above the floor", () => {
    expect(clampOrigin([NaN, NaN, Infinity], 1.2)).toEqual([0, 1.2, 0]);
    expect(clampOrigin([0, -5, 0], 1.2)).toEqual([0, 0.32, 0]);
    const far = clampOrigin([10, 0.05, 0], 1.2, 1.25);
    expect(far[0]).toBeCloseTo(1.25, 5);
    expect(far[1]).toBeGreaterThanOrEqual(0.32);
  });
});

describe("createStand SpellView lifecycle and budget", () => {
  it("stays hidden when cast is null, visible across 0..1.15, hidden at t >= 1.2, under 25_000 triangles, and disposes cleanly", () => {
    const { view, root, added, removed, layer, isLayerRemoved } = makeHarness();
    const spell = createStand(view, root);
    const scene = {
      hero: { x: 2, z: -3, yaw: 0.7 },
      palm: [2.2, 1.35, -2.6] as V3,
      eye: [2, 1.65, -3] as V3,
      clock: 1,
      dt: STEP,
      pace: 1,
      held: null,
    };

    const anyVisible = (): boolean => added.some((m) => m.visible);
    const totalTriangles = (): number =>
      added.reduce((sum, { visible, geometry }) => {
        if (!visible || !geometry.index) return sum;
        const count = Number.isFinite(geometry.instanceCount) ? geometry.instanceCount! : 1;
        return sum + (geometry.index.count / 3) * count;
      }, 0);

    // Hidden initially and when cast is null.
    expect(anyVisible()).toBe(false);
    spell.show(null, scene);
    expect(anyVisible()).toBe(false);
    expect(layer.style.visibility).not.toBe("visible");

    // Visible across the entire active window 0..1.15, under triangle budget, finite & above floor.
    let peakTriangles = 0;
    for (let t = 0; t <= 1.15 + 1e-6; t += STEP) {
      spell.show({ t, x: 2, z: -3, heading: 0.7 }, scene);
      expect(anyVisible(), `visible at t=${t.toFixed(3)}`).toBe(true);
      const tris = totalTriangles();
      peakTriangles = Math.max(peakTriangles, tris);
      expect(tris, `triangles at t=${t.toFixed(3)}`).toBeLessThan(25_000);

      // Verify every active instanced attribute is finite and above floor.
      for (const mesh of added) {
        if (!mesh.visible) continue;
        const n = Number.isFinite(mesh.geometry.instanceCount) ? mesh.geometry.instanceCount! : 0;
        const { pa, pb, pc, pd, at, mood } = mesh.geometry.attributes;
        if (pa && pb && pc && pd) {
          for (const attr of [pa, pb, pc, pd]) {
            for (let i = 0; i < n; i++) {
              const [x, y, z] = [attr.array[i * 3]!, attr.array[i * 3 + 1]!, attr.array[i * 3 + 2]!];
              expect(Number.isFinite(x + y + z)).toBe(true);
              expect(y).toBeGreaterThan(0.03);
            }
          }
        }
        if (at) {
          for (let i = 0; i < n; i++) {
            const [x, y, z, w] = [at.array[i * 4]!, at.array[i * 4 + 1]!, at.array[i * 4 + 2]!, at.array[i * 4 + 3]!];
            expect(Number.isFinite(x + y + z + w)).toBe(true);
            expect(y - w).toBeGreaterThan(0);
          }
        }
        if (mood) {
          for (let i = 0; i < n; i++) {
            const y = mood.array[i * 4 + 3]!;
            expect(Number.isFinite(y)).toBe(true);
            expect(y).toBeGreaterThan(0.03);
          }
        }
      }
    }
    expect(peakTriangles).toBeGreaterThan(2_000);
    expect(peakTriangles).toBeLessThan(25_000);

    // Hidden at t >= 1.2 and negative t.
    for (const t of [1.2, 1.25, 2.0, -0.05]) {
      spell.show({ t, x: 2, z: -3, heading: 0.7 }, scene);
      expect(anyVisible(), `hidden at t=${t}`).toBe(false);
      expect(layer.style.visibility).toBe("hidden");
      expect(layer.style.opacity).toBe("0.000");
    }

    // Active then cast becomes null -> hides cleanly.
    spell.show({ t: 0.25, x: 2, z: -3, heading: 0.7 }, scene);
    expect(anyVisible()).toBe(true);
    expect(layer.style.visibility).toBe("visible");
    spell.show(null, scene);
    expect(anyVisible()).toBe(false);
    expect(layer.style.visibility).toBe("hidden");

    // Clean dispose removes all meshes and DOM layer.
    let geoDisposed = 0;
    let matDisposed = 0;
    for (const mesh of added) {
      const origGeo = mesh.geometry.dispose.bind(mesh.geometry);
      const origMat = mesh.material.dispose.bind(mesh.material);
      mesh.geometry.dispose = () => {
        geoDisposed++;
        origGeo();
      };
      mesh.material.dispose = () => {
        matDisposed++;
        origMat();
      };
    }
    spell.dispose();
    expect(removed.length).toBe(added.length);
    expect(isLayerRemoved()).toBe(true);
    expect(geoDisposed).toBe(added.length);
    expect(matDisposed).toBe(added.length);
  });
});
