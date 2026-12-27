import { readFileSync } from "node:fs";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { NIGHT_STORIES } from "../../../../game/campaign/night-stories";
import { stageDream } from "../dreams";
import { AT_REST, eyesOf, lookAt } from "../ending";
import { X0, X1, Z0, Z1 } from "../light";
import { type PaintMesh, STRIDE } from "../mesh";
import type { CameraShot } from "../motion";
import { createRig, pose } from "../pose";
import { BONES } from "../skeleton";
import { BANISHER_AT, BED_AT, dream, GALLERY_YS, lockedDoor, shutteredBed, TOP_Y, WATCH_LAMP_AT } from "./esmat";

type Point = readonly [number, number, number];
const FRAME = 1 / 30;
const PICTURES = [
  [16 / 9, false],
  [390 / 844, true],
] as const;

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

describe("esmat dream (shuttered — the banisher's own dream)", () => {
  it("builds shutteredBed within 1 cm of docs/campaign/reference/views/shuttered-bed/parts.json", () => {
    const { size } = JSON.parse(readFileSync("docs/campaign/reference/views/shuttered-bed/parts.json", "utf8")) as {
      size: Record<"wide" | "high" | "deep", number>;
    };
    const mesh = shutteredBed();
    expect(mesh.data.every(Number.isFinite)).toBe(true);
    expect(mesh.rounds).toHaveLength(1);
    const { low, high } = bounds(mesh);
    expect(low[1]).toBeCloseTo(0, 3);
    for (const [k, side] of (["wide", "high", "deep"] as const).entries()) {
      expect(Math.abs((high[k]! - low[k]!) * 100 - size[side]), side).toBeLessThan(1);
    }
  });

  it("builds lockedDoor grounded, finite, and with no extra round-stroke entries", () => {
    const mesh = lockedDoor();
    expect(mesh.data.every(Number.isFinite)).toBe(true);
    expect(mesh.rounds).toHaveLength(1);
    const { low, high } = bounds(mesh);
    expect(low[1]).toBeCloseTo(0, 3);
    expect((high[1] - low[1]) * 100).toBeCloseTo(215, 0);
  });

  it("builds the six-storey shaft inside the baked light grid with finite vertices and rounds length 1", () => {
    const built = dream.room();
    expect(built.mesh.data.every(Number.isFinite)).toBe(true);
    expect(built.mesh.rounds).toHaveLength(1);
    expect(built.river).toBe(false);
    const { low, high } = bounds(built.mesh);
    expect(low[0]).toBeGreaterThanOrEqual(X0);
    expect(high[0]).toBeLessThanOrEqual(X1);
    expect(low[2]).toBeGreaterThanOrEqual(Z0);
    expect(high[2]).toBeLessThanOrEqual(Z1);
    expect(GALLERY_YS).toHaveLength(5);
    expect(high[1]).toBeGreaterThan(TOP_Y + 2.5);
    for (const [name, fn] of Object.entries(dream.things)) {
      const m = fn();
      expect(m.data.every(Number.isFinite), name).toBe(true);
      expect(m.rounds, name).toHaveLength(1);
    }
  });

  it("stages four shots matching SHUTTERED dream lines and keeps the banisher motionless on the top gallery", () => {
    const { answer } = NIGHT_STORIES.shuttered.questions.find(({ id }) => id === "dream")!;
    expect(dream.shots).toHaveLength(answer.length);

    for (let index = 0; index < answer.length; index++) {
      for (const t of [0, 2, 5, 10, AT_REST]) {
        const now = stageDream("esmat", index, t);
        expect(Object.keys(now.cast)).toEqual(["banisher"]);
        const banisher = now.cast.banisher!;
        expect(banisher.place.y, `shot ${index} at ${t}`).toBe(TOP_Y);
        expect(banisher.place.x, `shot ${index} at ${t}`).toBe(BANISHER_AT.x);
        expect(banisher.place.z, `shot ${index} at ${t}`).toBe(BANISHER_AT.z);
        expect(banisher.speed, `shot ${index} at ${t}`).toBe(0);
      }
    }
  });

  it("places both of the banisher's hands squarely on the top gallery banister rail", () => {
    const now = stageDream("esmat", 3, 2);
    const acting = now.cast.banisher!;
    const rig = createRig();
    pose(rig, acting.place, {
      time: 2,
      speed: 0,
      stride: 0,
      rest: acting.rest,
      leaving: acting.leaving,
      talking: 0,
      look: lookAt(acting, eyesOf("banisher")),
      ...(acting.hands && { hands: acting.hands }),
      ...(acting.bow !== undefined && { bow: acting.bow }),
    });
    for (const bone of ["heldL", "heldR"] as const) {
      const at = BONES.indexOf(bone) * 16 + 12;
      const [gx, gy, gz] = [rig.bones[at]!, rig.bones[at + 1]!, rig.bones[at + 2]!];
      expect(Math.abs(gy - (TOP_Y + 0.96)), `${bone} height`).toBeLessThan(0.1);
      expect(Math.abs(gz - -3.15), `${bone} rail z`).toBeLessThan(0.12);
      expect(Math.abs(gx), `${bone} rail x`).toBeLessThan(0.5);
    }
  });

  it("animates the breathing shutters and swirling downward dust smoothly in Shot 1 and settles cleanly by AT_REST", () => {
    const shutterNames = Object.keys(dream.things).filter((n) => n.startsWith("shutter"));
    const dustNames = Object.keys(dream.things).filter((n) => n.startsWith("dust"));
    expect(shutterNames.length).toBeGreaterThanOrEqual(16);
    expect(dustNames.length).toBe(3);
    for (const name of shutterNames) {
      let minTurn = Infinity;
      let maxTurn = -Infinity;
      let prev = stageDream("esmat", 1, 0).things.find((t) => t.model === name)!.turn ?? 0;
      for (let t = FRAME; t <= 12; t += FRAME) {
        const cur = stageDream("esmat", 1, t).things.find((x) => x.model === name)!.turn ?? 0;
        expect(Math.abs(cur - prev), `${name} step at ${t.toFixed(2)}`).toBeLessThan(0.06);
        minTurn = Math.min(minTurn, cur);
        maxTurn = Math.max(maxTurn, cur);
        prev = cur;
      }
      expect(maxTurn - minTurn, `${name} breath swing`).toBeGreaterThan(0.45);
    }
    for (const name of dustNames) {
      let prev = stageDream("esmat", 1, 0).things.find((t) => t.model === name)!;
      for (let t = FRAME; t <= 12; t += FRAME) {
        const cur = stageDream("esmat", 1, t).things.find((x) => x.model === name)!;
        expect(apart(prev.at, cur.at), `${name} pos step at ${t.toFixed(2)}`).toBeLessThan(0.06);
        prev = cur;
      }
    }
    for (let index = 0; index < dream.shots.length; index++) {
      const a = stageDream("esmat", index, AT_REST);
      const b = stageDream("esmat", index, AT_REST + 1);
      expect(a.camera).toEqual(b.camera);
      expect(a.cast).toEqual(b.cast);
      expect(a.things).toEqual(b.things);
    }
  });

  it("moves cameras smoothly without jumps in both wide and tall framing", () => {
    for (let index = 0; index < dream.shots.length; index++) {
      for (const tall of [false, true]) {
        for (let t = 0; t < 16; t += FRAME) {
          const a = stageDream("esmat", index, t, tall);
          const b = stageDream("esmat", index, t + FRAME, tall);
          expect(apart(a.camera.eye, b.camera.eye), `shot ${index} ${tall ? "tall" : "wide"} at ${t.toFixed(2)}`).toBeLessThan(0.06);
        }
      }
    }
  });

  it("frames the banisher, breathing shutters, nailed bed, and under-bed amber glow clear of the dialogue box in wide and tall", () => {
    const checkSeen = (index: number, times: readonly number[], point: Point, label: string, maxY = 0.88): void => {
      for (const [aspect, tall] of PICTURES) {
        for (const t of times) {
          const { camera } = stageDream("esmat", index, t, tall);
          const { x, y, ahead } = framed(camera, aspect, point);
          const where = `shot ${index} ${label} at ${t}, ${tall ? "tall" : "wide"}: (${x.toFixed(2)}, ${y.toFixed(2)})`;
          expect(ahead, where).toBe(true);
          expect(Math.abs(x), where).toBeLessThan(0.9);
          expect(y, where).toBeGreaterThan(-0.55);
          expect(y, where).toBeLessThan(maxY);
        }
      }
    };

    const banisherHead: Point = [BANISHER_AT.x, TOP_Y + eyesOf("banisher"), BANISHER_AT.z];
    const banisherRail: Point = [BANISHER_AT.x, TOP_Y + 0.96, -3.15];
    const bedCenter: Point = [BED_AT.x, 0.85, BED_AT.z];
    const watchLampCenter: Point = [WATCH_LAMP_AT[0], 0.12, WATCH_LAMP_AT[2]];

    // Shot 0: Banisher overlooking the windowless bricked shaft
    checkSeen(0, [0.5, 4, AT_REST], banisherHead, "banisherHead");
    checkSeen(0, [0.5, 4, AT_REST], banisherRail, "banisherRail");

    // Shot 1: Early painting-matched high-shaft view with Banisher's hands & sleeves at top rail edge,
    // full uncropped North Gallery 3 breathing shutter pair in upper third, AND bed clear of dialogue box; then late bed & watch-lamp
    for (const [aspect, tall] of PICTURES) {
      for (const t of [0.5, 1.08, 3.25]) {
        const { camera } = stageDream("esmat", 1, t, tall);
        const handR = framed(camera, aspect, [-0.19, TOP_Y + 0.96, -3.13]);
        const shutTop = framed(camera, aspect, [0, GALLERY_YS[3] + 1.68, -4.14]);
        const shutBot = framed(camera, aspect, [0, GALLERY_YS[3] + 0.36, -4.14]);
        expect(handR.ahead && Math.abs(handR.x) < 0.85 && handR.y > 0.65 && handR.y < 0.99, `shot 1 handR at ${t} ${tall}`).toBe(true);
        expect(shutTop.ahead && Math.abs(shutTop.x) < 0.85 && shutTop.y < 0.92 && shutBot.y > 0.15, `shot 1 northShutter3 at ${t} ${tall}`).toBe(true);
      }
    }
    checkSeen(1, [0.5, 3.25, 12.5, AT_REST], bedCenter, "bedCenter");
    checkSeen(1, [12.5, AT_REST], watchLampCenter, "watchLamp");

    // Shot 2: Low push-in framing ALL 4 bed posts/finials + strapped mattress + amber watch-lamp cleanly above dialogue box
    checkSeen(2, [0.5, 5, AT_REST], bedCenter, "bedCenter");
    checkSeen(2, [0.5, 5, AT_REST], watchLampCenter, "watchLamp");
    for (const [sx, sz] of [[-0.86, -0.86], [0.86, -0.86], [-0.86, 0.86], [0.86, 0.86]] as const) {
      const [c, s] = [Math.cos(BED_AT.heading), Math.sin(BED_AT.heading)];
      const [px, pz] = [sx * c + sz * s, -sx * s + sz * c];
      checkSeen(2, [0.5, 5, AT_REST], [px, 2.08, pz], `finial(${sx},${sz})`, 0.96);
    }

    // Shot 3: High gallery beside motionless Banisher with full torso/shoulders & hands on rail
    checkSeen(3, [0.5, 5, AT_REST], banisherHead, "banisherHead");
    checkSeen(3, [0.5, 5, AT_REST], [BANISHER_AT.x + 0.24, TOP_Y + 1.35, BANISHER_AT.z], "banisherLeftShoulder");
    checkSeen(3, [0.5, 5, AT_REST], banisherRail, "banisherRail");
  });
});
