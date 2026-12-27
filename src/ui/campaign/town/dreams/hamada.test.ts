import { readFileSync } from "node:fs";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { NIGHT_STORIES } from "../../../../game/campaign/night-stories";
import { AT_REST, eyesOf } from "../ending";
import { type PaintMesh, STRIDE } from "../mesh";
import type { CameraShot } from "../motion";
import {
  cottonReel, dream as hamadaDream, marionetteCross, midnightHorse, midnightJackbox, midnightJackboxFull, wallClock,
} from "./hamada";
import type { DreamStaging } from "./shared";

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

const stage = (index: number, t: number, tall = false): DreamStaging => hamadaDream.shots[index]!(t, tall);
const STRING_MODELS = ["strWristL", "strWristR", "strKneeL", "strKneeR"] as const;

describe("Hamada's dream (midnight)", () => {
  it("matches the 4 lines of MIDNIGHT.questions dream answer", () => {
    const { answer } = NIGHT_STORIES.midnight.questions.find(({ id }) => id === "dream")!;
    expect(hamadaDream.shots).toHaveLength(answer.length);
    expect(hamadaDream.shots).toHaveLength(4);
  });

  it("builds the workbench room & nocturnal void inside the baked light grid with finite vertices and rounds.length === 1", () => {
    const { mesh, lamps, river } = hamadaDream.room();
    expect(river).toBe(false);
    expect(lamps.length).toBeGreaterThanOrEqual(4);
    expect(mesh.data.every(Number.isFinite)).toBe(true);
    expect(mesh.rounds).toHaveLength(1);
    const { low, high } = bounds(mesh);
    expect(low[0]).toBeGreaterThanOrEqual(-46);
    expect(high[0]).toBeLessThanOrEqual(62);
    expect(low[2]).toBeGreaterThanOrEqual(-42);
    expect(high[2]).toBeLessThanOrEqual(42);
  });

  it("builds every registered reference prop to within 1 cm of parts.json and grounded at y = 0", () => {
    expect(hamadaDream.models?.map((m) => m.name)).toEqual(
      expect.arrayContaining(["midnight-jackbox", "midnight-horse", "marionette-cross"]),
    );
    for (const { name, build } of hamadaDream.models ?? []) {
      const { size } = JSON.parse(readFileSync(`docs/campaign/reference/views/${name}/parts.json`, "utf8")) as {
        size: Record<"wide" | "high" | "deep", number>;
      };
      const mesh = build();
      expect(mesh.data.every(Number.isFinite), name).toBe(true);
      expect(mesh.rounds, name).toHaveLength(1);
      const { low, high } = bounds(mesh);
      expect(low[1], `${name} grounded`).toBeCloseTo(0, 3);
      for (const [k, side] of (["wide", "high", "deep"] as const).entries()) {
        expect(Math.abs((high[k]! - low[k]!) * 100 - size[side]), `${name} ${side}`).toBeLessThan(1);
      }
    }
    for (const fn of [midnightJackbox, midnightJackboxFull, midnightHorse, marionetteCross, cottonReel, wallClock]) {
      const m = fn();
      expect(m.data.every(Number.isFinite)).toBe(true);
      expect(m.rounds).toHaveLength(1);
    }
  });

  it("stages Hamada with his tray in a tight futile loop on the table, never reaching the towering door", () => {
    const positions: [number, number][] = [];
    for (let t = 0; t <= 16.5; t += 0.5) {
      const now = stage(1, t);
      const acting = now.cast.hamada!;
      expect(acting.rest).toBe("tray");
      expect(acting.place.y).toBe(0);
      expect(acting.place.scale).toBeCloseTo(0.97, 2);
      positions.push([acting.place.x, acting.place.z]);
      expect(Math.hypot(acting.place.x - 13.4, acting.place.z + 5.2)).toBeGreaterThan(9);
    }
    const xs = positions.map(([x]) => x);
    const zs = positions.map(([, z]) => z);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(3.4);
    expect(Math.max(...zs) - Math.min(...zs)).toBeGreaterThan(2.3);
  });

  it("ticks the moon clock, swings both pendulums, and wakes the giant jack-in-the-box & carousel horse in shot 1", () => {
    const minutes: number[] = [];
    const jackTips: number[] = [];
    const jackYs: number[] = [];
    const horseYs: number[] = [];
    const pendTips: number[] = [];
    for (let t = 0; t <= 6; t += 0.25) {
      const { things } = stage(1, t);
      minutes.push(things.find((x) => x.model === "clockMinute")!.tip!);
      const jack = things.find((x) => x.model === "jackSpring")!;
      jackTips.push(jack.tip!);
      jackYs.push(jack.at[1]);
      horseYs.push(things.find((x) => x.model === "heroHorse")!.at[1]);
      pendTips.push(things.find((x) => x.model === "pendulumL")!.tip!);
    }
    expect(minutes[minutes.length - 1]!).toBeGreaterThan(minutes[0]! + 0.05);
    expect(Math.max(...jackTips)).toBeGreaterThan(0.15);
    expect(Math.max(...jackYs) - Math.min(...jackYs)).toBeGreaterThan(0.2);
    expect(Math.min(...horseYs)).toBeGreaterThanOrEqual(1.7);
    expect(Math.max(...horseYs) - Math.min(...horseYs)).toBeGreaterThan(0.18);
    expect(Math.max(...pendTips)).toBeGreaterThan(0.14);
    expect(Math.min(...pendTips)).toBeLessThan(-0.14);
  });

  it("clearly differentiates shot 2 (mid-hurry under wrist/knee strings) from shot 3 (stopped, looking straight up, empty cross reveal)", () => {
    const s2 = stage(2, 2.5);
    const s3a = stage(3, 0.5);
    const s3b = stage(3, 14.3);
    // Shot 2: Hamada still hurrying forward, pitched forward, NOT looking up yet.
    expect(s2.cast.hamada!.speed).toBeGreaterThan(1.0);
    expect(s2.cast.hamada!.watch[1]).toBeLessThan(3);
    // Shot 3a: Hamada stopped dead still, craning straight up overhead.
    expect(s3a.cast.hamada!.speed).toBe(0);
    expect(s3a.cast.hamada!.watch[1]).toBeGreaterThan(15);
    // All 4 wrist & knee strings anchor cleanly onto Hamada's wrists (y ~ 0.72..1.30) and knees (y ~ 0.36..0.68).
    for (const now of [s2, s3a]) {
      const ham = now.cast.hamada!.place;
      for (const id of STRING_MODELS) {
        const str = now.things.find((x) => x.model === id)!;
        expect(Math.hypot(str.at[0] - ham.x, str.at[2] - ham.z), id).toBeLessThan(0.5);
        if (id.includes("Wrist")) {
          expect(str.at[1], id).toBeGreaterThan(0.70);
          expect(str.at[1], id).toBeLessThan(1.32);
        } else {
          expect(str.at[1], id).toBeGreaterThan(0.36);
          expect(str.at[1], id).toBeLessThan(0.68);
        }
      }
    }
    // Shot 3b: Empty marionette cross hovers high overhead (> 15 m), rocking in empty air with nobody holding it!
    const cross = s3b.things.find((x) => x.model === "cross")!;
    expect(cross.at[1]).toBeGreaterThan(15);
    expect(Object.keys(s3b.cast)).toEqual(["hamada"]);
    expect(s3b.cast.hamada!.place.y).toBe(0);
    const rocks = [1, 2, 3, 4, 5, 6].map((t) => stage(3, t).things.find((x) => x.model === "cross")!.tip!);
    expect(Math.max(...rocks) - Math.min(...rocks)).toBeGreaterThan(0.08);
    expect(s3b.camera.eye[1] - s3a.camera.eye[1]).toBeGreaterThan(13);
  });

  it("keeps the marionette cross hidden above the top edge in shots 0-2 (no reveal spoiler in wide or tall)", () => {
    for (const shotIdx of [0, 1, 2] as const) {
      for (const [aspect, tall] of PICTURES) {
        for (const t of [0.5, 3.5, AT_REST]) {
          const now = stage(shotIdx, t, tall);
          const cross = now.things.find((x) => x.model === "cross")!;
          const { y, ahead } = framed(now.camera, aspect, cross.at);
          const where = `spoiler check shot ${shotIdx} t=${t} (${tall ? "tall" : "wide"}): y=${y.toFixed(2)}`;
          if (ahead) expect(y, where).toBeGreaterThan(1.0);
        }
      }
    }
  });

  it("frames every shot's hero subject & Hamada's full body clearly above the subtitle band in both wide and tall", () => {
    const check = (shotIdx: number, times: readonly number[], point: (s: DreamStaging) => Point, label: string, minY = -0.54): void => {
      for (const [aspect, tall] of PICTURES) {
        for (const t of times) {
          const now = stage(shotIdx, t, tall);
          const { x, y, ahead } = framed(now.camera, aspect, point(now));
          const where = `${label} shot ${shotIdx} t=${t} (${tall ? "tall" : "wide"}): x=${x.toFixed(2)}, y=${y.toFixed(2)}`;
          expect(ahead, where).toBe(true);
          expect(Math.abs(x), where).toBeLessThan(0.88);
          expect(y, where).toBeGreaterThan(minY);
          expect(y, where).toBeLessThan(0.88);
        }
      }
    };
    const face = (now: DreamStaging): Point => {
      const { place } = now.cast.hamada!;
      return [place.x, place.y + eyesOf("hamada") * place.scale, place.z];
    };
    const feet = (now: DreamStaging): Point => {
      const { place } = now.cast.hamada!;
      return [place.x, place.y, place.z];
    };
    // Shot 0: Hamada (head & feet clear of subtitle band!) + moon-sized clock
    check(0, [0.5, 3, AT_REST], face, "hamada-face");
    check(0, [0.5, 3, AT_REST], feet, "hamada-feet");
    check(0, [0.5, 3, AT_REST], (now) => now.things.find((x) => x.model === "clockMinute")!.at, "moon-clock");
    // Shot 1: Hamada looping (head & feet clear!) + towering distant door
    check(1, [0.5, 3.5, 7, AT_REST], face, "hamada-face");
    check(1, [0.5, 3.5, 7, AT_REST], feet, "hamada-feet");
    check(1, [0.5, 3.5, AT_REST], () => [13.4, 4.4, -5.2], "door");
    // Shot 2: Full-body mid-stride Hamada (head & feet clear!) + taut rising strings
    check(2, [0.5, 3, AT_REST], face, "hamada-face");
    check(2, [0.5, 3, AT_REST], feet, "hamada-feet");
    // Shot 3: Hamada looking straight up (head & feet clear!) at start, empty cross at reveal & rest
    check(3, [0.2, 0.7], face, "hamada-looking-up-face");
    check(3, [0.2, 0.7], feet, "hamada-looking-up-feet");
    check(3, [14.3, AT_REST], (now) => {
      const c = now.things.find((x) => x.model === "cross")!.at;
      return [c[0], c[1] + 0.3, c[2]];
    }, "empty-cross");
  });

  it("moves smoothly without jumps across 0..16s and comes cleanly to rest at AT_REST", () => {
    for (let idx = 0; idx < hamadaDream.shots.length; idx++) {
      for (const tall of [false, true]) {
        for (let t = 0; t < 16; t += FRAME) {
          const [a, b] = [stage(idx, t, tall), stage(idx, t + FRAME, tall)];
          expect(apart(a.camera.eye, b.camera.eye), `shot ${idx} cam at ${t.toFixed(2)}`).toBeLessThan(0.06);
          for (const thing of a.things) {
            const later = b.things.find(({ model }) => model === thing.model);
            if (later) expect(apart(thing.at, later.at), `shot ${idx} ${thing.model} at ${t.toFixed(2)}`).toBeLessThan(0.06);
          }
        }
        const restA = stage(idx, AT_REST, tall);
        const restB = stage(idx, AT_REST + 1, tall);
        expect(restA.camera).toEqual(restB.camera);
        expect(restA.cast).toEqual(restB.cast);
        expect(restA.things).toEqual(restB.things);
      }
    }
  });
});
