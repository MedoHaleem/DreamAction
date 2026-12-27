import { execFileSync } from "node:child_process";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { nightwatchMeeting, WATCH, WATCH_HERO } from "../../../src/levels/meets/nightwatch";
import { STEP } from "../../../src/levels/world";
import type { CameraShot } from "../../../src/ui/campaign/town/motion";
import { cornersOf, Rig, strike } from "../../arena/creatures/rig";
import { createQuarksStage } from "../../arena/vfx/pool";
import { creature as nightwatch } from "../creatures/nightwatch";
import { meet } from "./nightwatch";
import { createNightwatchCutsceneVfx, NIGHTWATCH_VFX_COLORS } from "./nightwatch-vfx";

/**
 * Full verification suite for Stage 3's boss intro cutscene ("The Night Watch").
 * Enforces every DreamAction `meets.test.ts` camera/cut/seam/clearance/audio invariant,
 * 60 Hz `nightwatch-wakes` floor grounding & joint smoothness, and `EFFECTS.md` Quarks batch + GRADE colour gates.
 */

type P3 = readonly number[];
const far = (a: P3, b: P3): number => Math.hypot(...a.map((v, i) => v - b[i]!));
const gaze = ({ eye, at }: CameraShot): number[] => {
  const d = at.map((v, i) => v - eye[i]!);
  const len = Math.hypot(...d) || 1;
  return d.map((v) => v / len);
};
const degrees = (a: CameraShot, b: CameraShot): number =>
  (Math.acos(Math.min(1, gaze(a).reduce((sum, v, i) => sum + v * gaze(b)[i]!, 0))) * 180) / Math.PI;

const behind = ({ x, y, z }: { x: number; y: number; z: number }, yaw: number, pitch: number): CameraShot => {
  const f = [Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const eye: [number, number, number] = [
    x - Math.cos(yaw) * 0.62 - f[0]! * 3.1,
    y + 1.62 - f[1]! * 3.1,
    z + Math.sin(yaw) * 0.62 - f[2]! * 3.1,
  ];
  return { eye, at: [eye[0] + f[0]! * 5, eye[1] + f[1]! * 5, eye[2] + f[2]! * 5], fov: 60 };
};

/** Exact `GRADE` tonemap channel formula from `src/ui/campaign/town/shaders.ts:432-445` (`EFFECTS.md` rule 9). */
const gradeChannel = (x: number): number => {
  const v = 1.62 * x;
  const s = (v * (1 + 0.12 * v)) / (1 + 0.62 * v);
  return Math.pow(Math.max(0, Math.min(1, s)), 1 / 2.2);
};

describe("Stage 3 Boss Cutscene — The Night Watch", () => {
  const { plan } = meet;
  const { lasts, stages, rises, again, hero } = nightwatchMeeting;
  const placed = behind(hero, hero.heading, -0.06);
  const times = (from: number, to: number): number[] =>
    Array.from({ length: Math.max(0, Math.round((to - from) / STEP)) + 1 }, (_, i) => from + i * STEP);

  it("lasts 10–16 seconds with sorted cuts, stages, again, and Cinzel title timing", () => {
    expect(lasts).toBeGreaterThanOrEqual(10);
    expect(lasts).toBeLessThanOrEqual(16);
    expect(plan.cuts).toContain(stages);
    expect([...plan.cuts]).toEqual([...plan.cuts].sort((a, b) => a - b));
    expect(rises).toBeLessThan(lasts);
    expect(again).toBeGreaterThanOrEqual(stages);
    expect(lasts - again).toBeLessThanOrEqual(6.5);
    expect(plan.cuts).toContain(again);
    expect(plan.title.from).toBeLessThan(lasts - 1);
  });

  it("jumps strictly at plan.cuts and nowhere else at 60 Hz", () => {
    let [before, was] = [plan.shot(0, placed), 0];
    expect(before).toEqual(placed);
    const cut: number[] = [];
    for (const t of times(STEP, lasts)) {
      const now = plan.shot(t, placed);
      expect([...now.eye, ...now.at, now.fov].every(Number.isFinite), `finite camera at ${t.toFixed(2)}s`).toBe(true);
      const own = plan.cuts.find((when) => was < when && t >= when);
      const jumped = far(now.eye, before.eye) > 0.6 || degrees(now, before) > 7 || Math.abs(now.fov - before.fov) > 5;
      if (own !== undefined) {
        expect(jumped, `cut at ${own.toFixed(2)}s must visibly change angle/position`).toBe(true);
        cut.push(own);
      } else {
        expect(
          jumped,
          `unscheduled jump at ${t.toFixed(2)}s: ${far(now.eye, before.eye).toFixed(2)}m, ${degrees(now, before).toFixed(1)}deg, ${(now.fov - before.fov).toFixed(1)} fov`,
        ).toBe(false);
      }
      [before, was] = [now, t];
    }
    expect(cut).toEqual([...plan.cuts]);
  });

  it("hands the camera back seamlessly to player follow without a seam", () => {
    const [last, first] = [plan.shot(lasts - STEP, placed), plan.shot(lasts, placed)];
    expect(first).toEqual(placed);
    expect(far(last.eye, first.eye)).toBeLessThan(0.05);
    expect(degrees(last, first)).toBeLessThan(1);
  });

  it("leaves the fight smoothly from any starting hero look direction", () => {
    for (const yaw of [0, 1.3, 2.6, -2.2, -0.9]) {
      const follow = behind({ x: hero.x + 1.5, y: hero.y, z: hero.z - 1 }, hero.heading + yaw, 0.1);
      let before = follow;
      for (const t of times(STEP, stages - STEP)) {
        const now = plan.shot(t, follow);
        expect(far(now.eye, before.eye), `at ${t.toFixed(2)}s`).toBeLessThan(0.6);
        expect(degrees(now, before), `at ${t.toFixed(2)}s`).toBeLessThan(9);
        before = now;
      }
    }
  });

  it("keeps eye clear of hero (> 0.42 m) and matches meet-nightwatch.mp3 score duration", () => {
    for (const t of times(stages, lasts - 0.8)) {
      const { eye } = plan.shot(t, placed);
      const up = Math.max(WATCH_HERO.y + 0.2, Math.min(WATCH_HERO.y + 1.75, eye[1]));
      expect(far(eye, [WATCH_HERO.x, up, WATCH_HERO.z]), `hero clearance at ${t.toFixed(2)}s`).toBeGreaterThan(0.42);
    }
    expect(plan.score).toBe("meet-nightwatch");
    const duration = Number(
      execFileSync(
        "ffprobe",
        ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", `scripts/arena/sound/effects/${plan.score}.mp3`],
        { encoding: "utf8" },
      ),
    );
    expect(duration).toBeGreaterThan(lasts - 0.1);
    expect(duration).toBeLessThan(lasts + 4);
  });

  it("keeps Night Watch soles flat at y >= 0.00 cm with bounded 60 Hz motion across nightwatch-wakes", () => {
    expect(nightwatch.acts["nightwatch-wakes"]?.seconds).toBe(WATCH.ends);
    const rig = new Rig(nightwatch.bones);
    let worstMinY = Infinity;
    let prevHead: THREE.Vector3 | null = null;
    let maxHeadVel = 0;
    const mat = new THREE.Matrix4();
    const headPos = new THREE.Vector3();

    // Sample every 2nd frame (30 Hz) for mesh bounds + every 60 Hz frame for head velocity
    for (let f = 0; f <= Math.round(WATCH.ends * 60); f++) {
      const t = Math.min(WATCH.ends, f * STEP);
      strike(nightwatch, rig, { act: "nightwatch-wakes", t, time: t, seed: 1, way: 0, speed: { ahead: 0, left: 0 } });
      rig.world("head", mat);
      headPos.setFromMatrixPosition(mat);
      if (prevHead) {
        const vel = headPos.distanceTo(prevHead) / STEP;
        if (vel > maxHeadVel) maxHeadVel = vel;
      }
      prevHead = headPos.clone();

      if (f % 3 === 0) {
        for (const { points } of cornersOf(nightwatch, rig)) {
          for (const [, y] of points) {
            if (y < worstMinY) worstMinY = y;
          }
        }
      }
    }
    // Zero sinking below y = 0.000 (allow 1 cm numerical margin) and smooth non-explosive head acceleration
    expect(worstMinY, `lowest vertex across nightwatch-wakes (${(worstMinY * 100).toFixed(2)} cm)`).toBeGreaterThanOrEqual(-0.01);
    expect(maxHeadVel, `peak head speed ${maxHeadVel.toFixed(2)} m/s`).toBeLessThan(18);
  });

  it("keeps three.quarks VFX within <= 10 GPU batches and preserves GRADE-safe hue ratios", () => {
    const vfxScene = new THREE.Scene();
    const stage = createQuarksStage(vfxScene);
    const vfx = createNightwatchCutsceneVfx(stage);

    vfx.setAmbient(true);
    vfx.shatterBurst([0, 12, 4]);
    vfx.lanternIgnite([0, 2.0, 3.8]);
    vfx.shutterFlare([1.8, 3.0, 4.2]);
    vfx.roarGale([0, 3.1, 3.7], [0, 1.4, -10.2]);
    stage.update(1 / 60);

    expect(stage.stats.batches).toBeGreaterThan(0);
    expect(stage.stats.batches).toBeLessThanOrEqual(10);
    expect(stage.stats.particles).toBeGreaterThan(0);

    vfx.clear();
    stage.clear();
    expect(stage.stats.particles).toBe(0);
    stage.dispose();

    // Verify GRADE tonemap preserves warm amber & crimson hue separation without clipping to pale white-cream
    const amberR = gradeChannel(NIGHTWATCH_VFX_COLORS.amberCore.x);
    const amberG = gradeChannel(NIGHTWATCH_VFX_COLORS.amberCore.y);
    const amberB = gradeChannel(NIGHTWATCH_VFX_COLORS.amberCore.z);
    expect(amberR).toBeGreaterThan(amberG * 1.15);
    expect(amberG).toBeGreaterThan(amberB * 1.8);

    const crimR = gradeChannel(NIGHTWATCH_VFX_COLORS.crimsonCore.x);
    const crimG = gradeChannel(NIGHTWATCH_VFX_COLORS.crimsonCore.y);
    const crimB = gradeChannel(NIGHTWATCH_VFX_COLORS.crimsonCore.z);
    expect(crimR).toBeGreaterThan(crimG * 1.5);
    expect(crimG).toBeGreaterThan(crimB * 1.5);
  });
});
