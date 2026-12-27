import { readFileSync } from "node:fs";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { NIGHT_STORIES } from "../../../../game/campaign/night-stories";
import { dreamShots, stageDream, type DreamStaging } from "../dreams";
import { AT_REST, eyesOf } from "../ending";
import { type PaintMesh, STRIDE } from "../mesh";
import type { CameraShot } from "../motion";
import { runShare } from "../steps";
import { dream, HERO_CLOCKS, SALMA_STOP_AT, salmaRunAt, stairAt, towerBell, wallClock, WATCHERS, watcherHeadAt } from "./salma";

type Point = readonly [number, number, number];
const FRAME = 1 / 30;
const PICTURES = [[16 / 9, false], [390 / 844, true]] as const;
const apart = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function bounds({ data }: PaintMesh): { low: number[]; high: number[] } {
  const [low, high] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
  for (let i = 0; i < data.length; i += STRIDE) for (let k = 0; k < 3; k++) {
    low[k] = Math.min(low[k]!, data[i + k]!);
    high[k] = Math.max(high[k]!, data[i + k]!);
  }
  return { low, high };
}

function framed(cam: CameraShot, aspect: number, point: Point): { x: number; y: number; ahead: boolean } {
  const lens = 2 * Math.atan(Math.tan((cam.fov * Math.PI) / 360) * Math.min(1.45, 1 / Math.sqrt(Math.min(1, aspect / 1.25))));
  const camera = new THREE.PerspectiveCamera((lens * 180) / Math.PI, aspect, 0.12, 700);
  camera.position.set(...cam.eye);
  camera.up.set(...(cam.up ?? [0, 1, 0]));
  camera.lookAt(...cam.at);
  camera.updateMatrixWorld();
  const ahead = new THREE.Vector3(...point).applyMatrix4(camera.matrixWorldInverse).z < 0;
  const { x, y } = new THREE.Vector3(...point).project(camera);
  return { x, y, ahead };
}

describe("Salma's dream (stairwell)", () => {
  it("matches tower-bell parts.json dimensions to under 1 cm and keeps valid finite meshes", () => {
    const { size } = JSON.parse(readFileSync("docs/campaign/reference/views/tower-bell/parts.json", "utf8")) as {
      size: Record<"wide" | "high" | "deep", number>;
    };
    const bell = towerBell();
    expect(bell.data.every(Number.isFinite)).toBe(true);
    expect(bell.rounds).toHaveLength(1);
    const { low, high } = bounds(bell);
    expect(low[1]).toBeCloseTo(0, 3);
    for (const [k, axis] of (["wide", "high", "deep"] as const).entries()) {
      expect(Math.abs((high[k]! - low[k]!) * 100 - size[axis]), axis).toBeLessThan(1);
    }

    const clock = wallClock();
    expect(clock.data.every(Number.isFinite)).toBe(true);
    expect(clock.rounds).toHaveLength(1);
    const cb = bounds(clock);
    expect(cb.low[1]).toBeCloseTo(0, 3);
    expect((cb.high[0]! - cb.low[0]!) * 100).toBeCloseTo(90, 0);
    expect((cb.high[1]! - cb.low[1]!) * 100).toBeCloseTo(90, 0);
  });

  it("keeps the entire stone clock tower inside the baked light grid with rounds.length === 1", () => {
    const room = dream.room();
    expect(room.mesh.data.every(Number.isFinite)).toBe(true);
    expect(room.mesh.rounds).toHaveLength(1);
    const { low, high } = bounds(room.mesh);
    expect(low[0]).toBeGreaterThan(-46);
    expect(high[0]).toBeLessThan(62);
    expect(low[2]).toBeGreaterThan(-42);
    expect(high[2]).toBeLessThan(42);
    expect(high[1]).toBeGreaterThan(12);
  });

  it("has 4 shots matching STAIRWELL dream answer lines, smooth motion, and AT_REST idempotency", () => {
    const { answer } = NIGHT_STORIES.stairwell.questions.find(({ id }) => id === "dream")!;
    expect(dreamShots("salma")).toBe(4);
    expect(answer).toHaveLength(4);
    for (let idx = 0; idx < 4; idx++) {
      for (const tall of [false, true]) {
        for (let t = 0; t < 16; t += FRAME) {
          const [a, b] = [stageDream("salma", idx, t, tall), stageDream("salma", idx, t + FRAME, tall)];
          expect(apart(a.camera.eye, b.camera.eye), `shot ${idx} t=${t.toFixed(2)}`).toBeLessThan(0.06);
          for (const th of a.things) {
            const later = b.things.find(({ model }) => model === th.model);
            if (later) expect(apart(th.at, later.at), `shot ${idx} ${th.model}`).toBeLessThan(0.06);
          }
        }
      }
      const restA = stageDream("salma", idx, AT_REST);
      const restB = stageDream("salma", idx, AT_REST + 1);
      expect(restA.camera).toEqual(restB.camera);
      expect(restA.cast).toEqual(restB.cast);
      expect(restA.things).toEqual(restB.things);
    }
  });

  it("sends Salma genuinely running rapidly down the winding stairs in Shot 1", () => {
    const start = salmaRunAt(0);
    const mid = salmaRunAt(2.2);
    const end = salmaRunAt(7.0);
    expect(mid.y).toBeLessThan(start.y - 0.9);
    expect(end.y).toBeLessThan(mid.y - 0.8);
    expect(mid.speed).toBeGreaterThan(2.5);
    expect(runShare(mid.speed)).toBeGreaterThan(0.75);
    expect(end.speed).toBe(0);
    for (let i = 0; i < 10; i++) {
      expect(stairAt((i + 1) / 10).y).toBeLessThan(stairAt(i / 10).y);
    }
  });

  it("knocks and rocks the cracked bronze bell with clapper strike and crack flare while clock hands creep toward 12", () => {
    const tips1 = Array.from({ length: 40 }, (_, i) => stageDream("salma", 1, i * 0.2).things.find((x) => x.model === "bell")!.tip ?? 0);
    expect(Math.max(...tips1)).toBeGreaterThan(0.07);
    expect(Math.min(...tips1)).toBeLessThan(-0.07);
    const tips2 = Array.from({ length: 40 }, (_, i) => stageDream("salma", 2, i * 0.15).things.find((x) => x.model === "bell")!.tip ?? 0);
    expect(Math.max(...tips2)).toBeGreaterThan(0.11);
    const hasFlare = Array.from({ length: 40 }, (_, i) => stageDream("salma", 1, i * 0.15).things.some((x) => x.model === "crackFlare")).some(Boolean);
    expect(hasFlare).toBe(true);
    const hasClapper2 = Array.from({ length: 40 }, (_, i) => stageDream("salma", 2, i * 0.15).things.some((x) => x.model === "strikeClapper")).some(Boolean);
    expect(hasClapper2).toBe(true);

    const minHand = (shotIdx: number, t: number): number =>
      stageDream("salma", shotIdx, t).things.find((x) => x.model === "cHero_m")!.tip!;
    const a0 = minHand(0, 0);
    const a1 = minHand(1, 5);
    const a2 = minHand(2, 6);
    expect(a0).toBeGreaterThan(a1);
    expect(a1).toBeGreaterThan(a2);
    expect(a2).toBeGreaterThan(0.02);
    expect(a2).toBeLessThan(0.08);
  });

  it("stages 5 varied watchers turning their heads markedly upward to stare at Salma in Shot 3", () => {
    expect(WATCHERS.length).toBeGreaterThanOrEqual(5);
    const heights = WATCHERS.map((w) => w.height);
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.18);
    for (const w of WATCHERS) {
      const before = watcherHeadAt(w, 0);
      const after = watcherHeadAt(w, 4.5);
      expect(after.pitchUp, `${w.id} tilts noticeably upward`).toBeGreaterThan(0.4);
      expect(after.pitchUp, `${w.id} rises from rest`).toBeGreaterThan(before.pitchUp + 0.45);
      expect(after.thing.tip!).toBeLessThan(-0.4);
    }
    const shot3 = stageDream("salma", 3, 4.0);
    expect(shot3.things.some((x) => x.model === "watchers")).toBe(true);
    for (const w of WATCHERS) {
      expect(shot3.things.some((x) => x.model === `head_${w.id}`)).toBe(true);
    }
  });

  it("frames Salma, full bell lip/rim, flush clock, and all watchers clear of the dialogue box in BOTH 16:9 wide and 390x844 tall", () => {
    const checkSeen = (index: number, times: readonly number[], point: (now: DreamStaging) => Point, label: string, maxX = 0.88): void => {
      for (const [aspect, tall] of PICTURES) for (const t of times) {
        const now = stageDream("salma", index, t, tall);
        const { x, y, ahead } = framed(now.camera, aspect, point(now));
        const where = `shot ${index} ${label} t=${t} ${tall ? "tall" : "wide"} -> (${x.toFixed(2)}, ${y.toFixed(2)})`;
        expect(ahead, where).toBe(true);
        expect(Math.abs(x), where).toBeLessThan(maxX);
        expect(y, where).toBeGreaterThan(-0.52);
        expect(y, where).toBeLessThan(0.86);
      }
    };
    const salmaFace = ({ cast }: DreamStaging): Point => {
      const { place } = cast.salma!;
      return [place.x, place.y + eyesOf("salma") * place.scale, place.z];
    };
    const bellLip: Point = [0, 0.18, 0];
    const heroClock = HERO_CLOCKS.find((c) => c.id === "cHero")!;

    // Shot 0: Salma on top landing + full bell below
    checkSeen(0, [0.5, 4, AT_REST], salmaFace, "salma-top");
    checkSeen(0, [0.5, 4, AT_REST], () => [0, 1.35, 0], "bell-below");
    // Shot 1: Salma sprinting + FULL bell lip cleanly above dialogue box (-0.52)
    checkSeen(1, [0.5, 1.9, 4.5, AT_REST], salmaFace, "salma-running");
    checkSeen(1, [0.5, 1.9, 4.5, AT_REST], () => bellLip, "bell-lip-s1");
    // Shot 2: Distinct oblique angle — monumental flush ENE clock + FULL bell lip cleanly above dialogue box (-0.52)
    checkSeen(2, [0.5, 2.4, AT_REST], () => [heroClock.x, heroClock.y, heroClock.z], "hero-clock");
    checkSeen(2, [0.5, 2.4, AT_REST], () => bellLip, "bell-lip-s2");
    // Shot 3: Salma head-to-feet + ALL 5 unobstructed watchers (strictly to the right of Salma!) + FULL bell including right rim in BOTH wide & tall!
    checkSeen(3, [0.5, 4.0, AT_REST], salmaFace, "salma-stopped-head");
    checkSeen(3, [0.5, 4.0, AT_REST], () => SALMA_STOP_AT, "salma-stopped-feet");
    for (const w of WATCHERS) {
      checkSeen(3, [0.5, 4.0, AT_REST], () => [w.x, w.height * 1.56, w.z], `watcher-${w.id}`);
    }
    for (const [aspect, tall] of PICTURES) {
      const now = stageDream("salma", 3, 4.0, tall);
      const sx = framed(now.camera, aspect, salmaFace(now)).x;
      for (const w of WATCHERS) {
        const wx = framed(now.camera, aspect, [w.x, w.height * 1.56, w.z]).x;
        expect(wx, `${w.id} unobstructed right of Salma (${tall ? "tall" : "wide"})`).toBeGreaterThan(sx + 0.14);
      }
    }
    checkSeen(3, [0.5, 4.0, AT_REST], () => [0.95, 0.45, 0.9], "bell-right-edge-s3", 0.92);
  });
});
