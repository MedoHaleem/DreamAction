import { readFileSync } from "node:fs";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { AT_REST, eyesOf, lookAt } from "../ending";
import { type PaintMesh, STRIDE } from "../mesh";
import type { CameraShot } from "../motion";
import { createRig, pose } from "../pose";
import { BONES } from "../skeleton";
import { CAR, dream, OVEN_MOUTH, SHOT2_TRUNKS, steamerTrunk, trainOven } from "./sayed";
import type { DreamStaging, Thing } from "./shared";

type Point = readonly [number, number, number];
const FRAME = 1 / 30;
const PICTURES = [[16 / 9, false], [390 / 844, true]] as const;
const apart = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function bounds({ data }: PaintMesh): { low: [number, number, number]; high: [number, number, number] } {
  const low: [number, number, number] = [Infinity, Infinity, Infinity];
  const high: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < data.length; i += STRIDE) {
    for (let k = 0; k < 3; k++) {
      low[k] = Math.min(low[k]!, data[i + k]!);
      high[k] = Math.max(high[k]!, data[i + k]!);
    }
  }
  return { low, high };
}

function framed(shot: CameraShot, aspect: number, point: Point): { x: number; y: number; ahead: boolean } {
  const lens = 2 * Math.atan(Math.tan((shot.fov * Math.PI) / 360) * Math.min(1.45, 1 / Math.sqrt(Math.min(1, aspect / 1.25))));
  const camera = new THREE.PerspectiveCamera((lens * 180) / Math.PI, aspect, 0.12, 700);
  camera.position.set(...shot.eye);
  camera.up.set(...(shot.up ?? [0, 1, 0]));
  camera.lookAt(...shot.at);
  camera.updateMatrixWorld();
  const ahead = new THREE.Vector3(...point).applyMatrix4(camera.matrixWorldInverse).z < 0;
  const { x, y } = new THREE.Vector3(...point).project(camera);
  return { x, y, ahead };
}

function rightGrip(now: DreamStaging, time: number): Point {
  const acting = now.cast.sayed!;
  const { place, rest, leaving, hands: held, bow } = acting;
  const rig = createRig();
  pose(rig, place, {
    time, speed: acting.speed, stride: acting.stride, rest, leaving, talking: 0,
    look: lookAt(acting, eyesOf("sayed")), ...(held && { hands: held }), ...(bow !== undefined && { bow }),
  });
  const at = BONES.indexOf("heldR") * 16 + 12;
  return [rig.bones[at]!, rig.bones[at + 1]!, rig.bones[at + 2]!];
}

const stage = (index: number, t: number, tall = false): DreamStaging => dream.shots[index]!(t, tall);
const thingOf = (now: DreamStaging, model: string): Thing | undefined => now.things.find((item) => item.model === model);
const sayedFace = ({ cast }: DreamStaging): Point => {
  const { place } = cast.sayed!;
  return [place.x, place.y + eyesOf("sayed") * place.scale, place.z];
};

describe("Sayed's dream (train)", () => {
  it("builds trainOven within 1 cm of its measured parts.json and keeps room inside the baked light field", () => {
    const oven = trainOven();
    expect(oven.data.every(Number.isFinite)).toBe(true);
    expect(oven.rounds).toHaveLength(1);
    const { size } = JSON.parse(readFileSync("docs/campaign/reference/views/train-oven/parts.json", "utf8")) as {
      size: Record<"wide" | "high" | "deep", number>;
    };
    const { low, high } = bounds(oven);
    expect(low[1]).toBeCloseTo(0, 3);
    for (const [k, axis] of (["wide", "high", "deep"] as const).entries()) {
      expect(Math.abs((high[k]! - low[k]!) * 100 - size[axis]), `train-oven ${axis}`).toBeLessThan(1);
    }

    const trunk = steamerTrunk();
    expect(trunk.data.every(Number.isFinite)).toBe(true);
    expect(trunk.rounds).toHaveLength(1);
    expect(bounds(trunk).low[1]).toBeCloseTo(0, 3);

    const { mesh } = dream.room();
    expect(mesh.data.every(Number.isFinite)).toBe(true);
    expect(mesh.rounds).toHaveLength(1);
    const roomBox = bounds(mesh);
    expect(roomBox.low[0]).toBeGreaterThan(-46);
    expect(roomBox.high[0]).toBeLessThan(62);
    expect(roomBox.low[2]).toBeGreaterThan(-42);
    expect(roomBox.high[2]).toBeLessThan(42);
  });

  it("frames Sayed and each shot's story subject clearly in both wide and tall pictures", () => {
    const seen = (index: number, times: readonly number[], point: (now: DreamStaging) => Point, label: string): void => {
      for (const [aspect, tall] of PICTURES) {
        for (const t of times) {
          const now = stage(index, t, tall);
          const { x, y, ahead } = framed(now.camera, aspect, point(now));
          const where = `shot ${index} ${label} at ${t}s (${tall ? "tall" : "wide"}): (${x.toFixed(2)}, ${y.toFixed(2)})`;
          expect(ahead, where).toBe(true);
          expect(Math.abs(x), where).toBeLessThan(0.9);
          expect(y, where).toBeGreaterThan(-0.55);
          expect(y, where).toBeLessThan(0.86);
        }
      }
    };

    // Shot 0: Sayed walking down the middle + open iron oven ahead
    seen(0, [0.5, 4, AT_REST], sayedFace, "sayed face");
    seen(0, [0.5, 4, AT_REST], () => OVEN_MOUTH, "oven mouth");
    // Shot 1: Sayed throwing loaves + oven mouth + loaf in mid-air
    seen(1, [0.5, 2.0, 5.5, AT_REST], sayedFace, "sayed face");
    seen(1, [0.5, 2.0, 5.5, AT_REST], () => OVEN_MOUTH, "oven mouth");
    seen(1, [1.85, 2.2], (now) => thingOf(now, "loaf0")!.at, "flying loaf0");
    seen(1, [5.55, 5.9], (now) => thingOf(now, "loaf1")!.at, "flying loaf1");
    // Shot 2: Frozen Sayed + blazing oven mouth + ALL THREE tumbled fallen trunks clear of bottom dialogue box
    seen(2, [0.5, 3.5, AT_REST], sayedFace, "sayed face");
    seen(2, [0.5, 3.5, AT_REST], () => OVEN_MOUTH, "oven mouth");
    for (const model of ["trunk0", "trunk1", "trunk2"]) {
      seen(2, [0.5, 3.5, AT_REST], (now) => {
        const tr = thingOf(now, model)!;
        // Check the visible lid height of each fallen trunk stays safely above the dialogue bar (`y > -0.55`).
        return [tr.at[0], tr.at[1] + 0.16, tr.at[2]];
      }, `fallen ${model} lid`);
    }
    // Verify all 3 Shot 2 trunks have >= 8 cm of Z separation / non-overlapping clearance!
    const zPos = SHOT2_TRUNKS.map((tr) => tr.at[2]).sort((a, b) => a - b);
    expect(zPos[1]! - zPos[0]!).toBeGreaterThan(0.75);
    expect(zPos[2]! - zPos[1]!).toBeGreaterThan(0.85);
    // Shot 3: Empty brake wall + Sayed + blazing oven mouth all fit in BOTH wide & tall!
    seen(3, [0.5, 2.2], () => CAR.brakeAt, "empty brake bracket");
    seen(3, [0.5, 2.5, 6.5, AT_REST], sayedFace, "sayed face");
    seen(3, [0.5, 2.2, 6.5, AT_REST], () => OVEN_MOUTH, "oven mouth in shot 3");
  });

  it("throws two loaves with right-hand IK into the roaring oven mouth and intensifies streak speed", () => {
    // At throw wind-up/release, Sayed's right hand meets the loaf cleanly.
    for (const [model, grabT, releaseT, midT, endT] of [
      ["loaf0", 0.50, 1.46, 2.52, 3.05],
      ["loaf1", 4.20, 5.16, 6.22, 6.75],
    ] as const) {
      expect(thingOf(stage(1, grabT), model), `${model} grabbed from rack`).toBeDefined();
      const held = stage(1, releaseT);
      const loafHeld = thingOf(held, model);
      expect(loafHeld, `${model} at release`).toBeDefined();
      expect(apart(rightGrip(held, releaseT), loafHeld!.at), `${model} grip`).toBeLessThan(0.14);

      const mid = thingOf(stage(1, midT), model);
      expect(mid, `${model} mid-flight`).toBeDefined();
      expect(mid!.at[2]).toBeLessThan(loafHeld!.at[2]);
      expect(mid!.at[2]).toBeGreaterThan(OVEN_MOUTH[2] - 0.12);
      // Right before entry (~2.52s / 6.22s), loaf is 30-55 cm in front of the collar at grate height with sparks!
      const collarZ = CAR.ovenZ + 0.808;
      expect(mid!.at[2] - collarZ).toBeGreaterThan(0.28);
      expect(mid!.at[2] - collarZ).toBeLessThan(0.56);
      expect(mid!.at[1]).toBeGreaterThan(0.82);
      expect(mid!.at[1]).toBeLessThan(1.06);
      expect(thingOf(stage(1, midT), "loafTrail"), `${model} sparks`).toBeDefined();

      // Once inside the furnace mouth, the loaf vanishes into the fire.
      expect(thingOf(stage(1, endT), model), `${model} consumed`).toBeUndefined();
    }

    // Domed round baladi loaf mound crowns Sayed's rack in all 4 shots and has valid paint geometry.
    const rackMesh = dream.things.rackLoaves!();
    expect(rackMesh.data.every(Number.isFinite)).toBe(true);
    expect(rackMesh.rounds).toHaveLength(1);
    for (let i = 0; i < 4; i++) {
      expect(thingOf(stage(i, 1.0), "rackLoaves"), `shot ${i} rackLoaves`).toBeDefined();
    }

    // Exterior night streaks move steadily faster after the first loaf hits the fire.
    const speedAt = (t: number): number =>
      (thingOf(stage(1, t + 0.2), "streakL")!.at[2] - thingOf(stage(1, t), "streakL")!.at[2]) / 0.2;
    expect(speedAt(0.5)).toBeGreaterThan(0.9);
    expect(speedAt(5.0)).toBeGreaterThan(speedAt(0.5) + 0.35);
  });

  it("shakes heavy steamer trunks off the overhead racks onto the aisle floor behind Sayed", () => {
    for (const model of ["trunk0", "trunk1", "trunk2"]) {
      const start = thingOf(stage(1, 0), model)!;
      const landed = thingOf(stage(1, 6.5), model)!;
      expect(start.at[1], `${model} starts on overhead rack`).toBeGreaterThan(CAR.rackY);
      expect(landed.at[1], `${model} falls to aisle floor`).toBeLessThan(0.45);
      expect(Math.abs(landed.at[0]), `${model} lands in aisle`).toBeLessThan(0.55);
    }
  });

  it("turns Sayed from the empty brake wall back toward the furnace in shot 3", () => {
    const early = stage(3, 1.0).cast.sayed!;
    const late = stage(3, 7.5).cast.sayed!;
    expect(apart(early.watch, CAR.brakeAt)).toBeLessThan(0.05);
    expect(apart(late.watch, OVEN_MOUTH)).toBeLessThan(0.05);
    expect(Math.abs(late.place.heading - early.place.heading)).toBeGreaterThan(0.8);
  });

  it("moves smoothly without frame jumps and comes cleanly to rest at AT_REST", () => {
    for (let index = 0; index < dream.shots.length; index++) {
      const rest = stage(index, AT_REST);
      const after = stage(index, AT_REST + 1);
      expect(rest.camera, `shot ${index} camera AT_REST`).toEqual(after.camera);
      expect(rest.cast, `shot ${index} cast AT_REST`).toEqual(after.cast);

      for (const tall of [false, true]) {
        for (let t = 0; t < 16; t += FRAME) {
          const [a, b] = [stage(index, t, tall), stage(index, t + FRAME, tall)];
          expect(apart(a.camera.eye, b.camera.eye), `shot ${index} eye at ${t.toFixed(2)}`).toBeLessThan(0.06);
          for (const thing of a.things) {
            const later = thingOf(b, thing.model);
            if (later) expect(apart(thing.at, later.at), `shot ${index} ${thing.model} at ${t.toFixed(2)}`).toBeLessThan(0.06);
          }
        }
      }
    }
  });
});
