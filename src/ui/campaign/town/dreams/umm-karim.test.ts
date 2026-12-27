import { readFileSync } from "node:fs";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { NIGHT_STORIES } from "../../../../game/campaign/night-stories";
import { stageDream } from "../dreams";
import { AT_REST, eyesOf } from "../ending";
import { X0, X1, Z0, Z1 } from "../light";
import { type PaintMesh, STRIDE } from "../mesh";
import type { CameraShot } from "../motion";
import { dream, laundryBasket, RED_MOON_AT, rooftopTank, shutterBeat } from "./umm-karim";

type Point = readonly [number, number, number];
const FRAME = 1 / 30;
const PICTURES = [[16 / 9, false], [390 / 844, true]] as const;
const apart = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function bounds({ data }: PaintMesh): { low: number[]; high: number[] } {
  const [low, high] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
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

describe("Umm Karim's dream (rooftops)", () => {
  it("stages one shot per line of ROOFTOPS dream answer", () => {
    const { answer } = NIGHT_STORIES.rooftops.questions.find(({ id }) => id === "dream")!;
    expect(dream.shots).toHaveLength(answer.length);
    expect(dream.shots).toHaveLength(4);
  });

  it("keeps the rooftop room and every prop inside the baked light grid with finite vertices and rounds.length === 1", () => {
    const builtRoom = dream.room();
    expect(builtRoom.mesh.data.every(Number.isFinite)).toBe(true);
    expect(builtRoom.mesh.rounds).toHaveLength(1);
    const rb = bounds(builtRoom.mesh);
    expect(rb.low[0]).toBeGreaterThanOrEqual(X0);
    expect(rb.high[0]).toBeLessThanOrEqual(X1);
    expect(rb.low[2]).toBeGreaterThanOrEqual(Z0);
    expect(rb.high[2]).toBeLessThanOrEqual(Z1);

    for (const [name, fn] of Object.entries(dream.things)) {
      const mesh = fn();
      expect(mesh.data.every(Number.isFinite), name).toBe(true);
      expect(mesh.rounds, name).toHaveLength(1);
    }
  });

  it("builds rooftopTank within 1 cm of docs/campaign/reference/views/rooftop-tank/parts.json and clean laundryBasket", () => {
    const { size } = JSON.parse(readFileSync("docs/campaign/reference/views/rooftop-tank/parts.json", "utf8")) as {
      size: Record<"wide" | "high" | "deep", number>;
    };
    const tankMesh = rooftopTank();
    expect(tankMesh.rounds).toHaveLength(1);
    const tb = bounds(tankMesh);
    expect(tb.low[1]).toBeCloseTo(0, 3);
    for (const [k, side] of (["wide", "high", "deep"] as const).entries()) {
      expect(Math.abs((tb.high[k]! - tb.low[k]!) * 100 - size[side]), `rooftop-tank ${side}`).toBeLessThan(1);
    }

    const basketMesh = laundryBasket();
    expect(basketMesh.rounds).toHaveLength(1);
    expect(basketMesh.data.every(Number.isFinite)).toBe(true);
    const bb = bounds(basketMesh);
    expect(bb.low[1]).toBeCloseTo(0, 3);
    expect((bb.high[1]! - bb.low[1]!) * 100).toBeCloseTo(42, 0);
  });

  it("frames Umm Karim and each line's focal subject in wide (16:9) and tall (390x844), clear of the dialogue box", () => {
    const check = (shotIdx: number, times: readonly number[], target: (now: ReturnType<typeof stageDream>) => Point, label: string): void => {
      for (const [aspect, tall] of PICTURES) {
        for (const t of times) {
          const now = stageDream("umm_karim", shotIdx, t, tall);
          const { x, y, ahead } = framed(now.camera, aspect, target(now));
          const where = `shot ${shotIdx} (${label}) at t=${t}, ${tall ? "tall" : "wide"}: (${x.toFixed(2)}, ${y.toFixed(2)})`;
          expect(ahead, where).toBe(true);
          expect(Math.abs(x), where).toBeLessThan(0.92);
          expect(y, where).toBeGreaterThan(-0.55);
          expect(y, where).toBeLessThan(0.90);
        }
      }
    };
    const ummFace = (now: ReturnType<typeof stageDream>): Point => {
      const { place } = now.cast.umm_karim!;
      return [place.x, place.y + eyesOf("umm_karim") * place.scale, place.z];
    };

    // Shot 0: Umm Karim taking in the washing + her laundry basket + red moon.
    check(0, [0.5, 2.0, 4.0, AT_REST], ummFace, "umm_karim");
    check(0, [0.5, 4.0, AT_REST], (now) => {
      const b = now.things.find(({ model }) => model === "basket")!;
      return [b.at[0], b.at[1] + 0.25, b.at[2]];
    }, "basket");
    check(0, [1.5, 4.0, AT_REST], () => RED_MOON_AT, "shot 0 red moon");

    // Shot 1: Umm Karim turning to look at the banging stairwell shutters + basket in frame.
    check(1, [0.5, 1.5, 3.4, 7.5, AT_REST], ummFace, "umm_karim");
    check(1, [0.5, 1.5, 3.4, AT_REST], (now) => {
      const s = now.things.find(({ model }) => model === "hutShutterA")!;
      return [s.at[0], s.at[1] + 0.45, s.at[2] + 0.45];
    }, "hut shutters");
    check(1, [1.1, 3.4, AT_REST], (now) => {
      const b = now.things.find(({ model }) => model === "basket")!;
      return [b.at[0], b.at[1] + 0.25, b.at[2]];
    }, "shot 1 basket");

    // Shot 2: Wide eerie roof with Umm Karim, looming water tank, and unclipped red moon.
    check(2, [0.5, 4.0, AT_REST], ummFace, "umm_karim");
    check(2, [0.5, 4.0, AT_REST], (now) => {
      const tk = now.things.find(({ model }) => model === "tank")!;
      return [tk.at[0], tk.at[1] + 2.8, tk.at[2]];
    }, "water tank");
    check(2, [0.5, 3.0, AT_REST], () => RED_MOON_AT, "shot 2 red moon");

    // Shot 3: True low-angle upward reveal of the full leaning water tank, red moon & Umm Karim's full figure + basket clear of dialogue box.
    check(3, [0.5, 4.5, AT_REST], ummFace, "umm_karim face");
    check(3, [0.5, 4.5, AT_REST], (now) => {
      const { place } = now.cast.umm_karim!;
      return [place.x, place.y + 0.08, place.z];
    }, "umm_karim feet");
    check(3, [0.5, 4.5, AT_REST], (now) => {
      const b = now.things.find(({ model }) => model === "basket")!;
      return [b.at[0], b.at[1] + 0.25, b.at[2]];
    }, "shot 3 basket");
    check(3, [0.5, 4.5, AT_REST], (now) => {
      const tk = now.things.find(({ model }) => model === "tank")!;
      return [tk.at[0], tk.at[1] + 3.9, tk.at[2]];
    }, "tank lid rim");
    check(3, [0.5, 4.5, AT_REST], () => RED_MOON_AT, "shot 3 red moon");
    for (const tall of [false, true]) {
      const s3 = stageDream("umm_karim", 3, 4.5, tall);
      expect(s3.camera.eye[1], `shot 3 low-angle eye (${tall ? "tall" : "wide"})`).toBeLessThan(1.2);
      expect(s3.camera.at[1], `shot 3 upward pitch (${tall ? "tall" : "wide"})`).toBeGreaterThan(s3.camera.eye[1] + 0.6);
    }
  });

  it("drifts and bobs neighbouring rooftops like boats across the void", () => {
    const roofs = ["roofNearL", "roofFarL", "roofMidBack", "roofMidR", "roofNearR", "roofFarR", "roofFrontLow"] as const;
    const at0 = stageDream("umm_karim", 0, 0);
    const at3 = stageDream("umm_karim", 0, 3);
    const at10 = stageDream("umm_karim", 0, 10);
    for (const name of roofs) {
      const p0 = at0.things.find(({ model }) => model === name)!;
      const p3 = at3.things.find(({ model }) => model === name)!;
      const p10 = at10.things.find(({ model }) => model === name)!;
      expect(apart(p0.at, p10.at), `${name} drifts`).toBeGreaterThan(0.3);
      expect(Math.abs(p0.at[1] - p3.at[1]), `${name} bobs vertically`).toBeGreaterThan(0.02);
      expect(Math.abs(p3.tip ?? 0), `${name} tilts like a boat`).toBeGreaterThan(0.01);
    }
  });

  it("takes an unfamiliar pale garment off the washing line into the basket in Shot 0", () => {
    const start = stageDream("umm_karim", 0, 0.5).things.find(({ model }) => model === "clothTaken")!;
    const mid = stageDream("umm_karim", 0, 3.6).things.find(({ model }) => model === "clothTaken")!;
    const basket = stageDream("umm_karim", 0, 3.6).things.find(({ model }) => model === "basket")!;
    expect(mid.at[1]).toBeLessThan(start.at[1] - 0.5);
    expect(apart(mid.at, basket.at)).toBeLessThan(apart(start.at, basket.at));
    // Once gathered into the basket, it leaves the line.
    expect(stageDream("umm_karim", 0, 5.5).things.find(({ model }) => model === "clothTaken")).toBeUndefined();
  });

  it("bangs the shutters vigorously while she faces away and snaps them dead still every time she turns to look", () => {
    const shutterTurn = (t: number, name: "hutShutterA" | "neighShutterA"): number =>
      stageDream("umm_karim", 1, t).things.find(({ model }) => model === name)!.turn!;

    // Window 1 (t=0.5..1.8): facing away -> shutters actively banging (large angle range!).
    const bang1 = Array.from({ length: 14 }, (_, i) => shutterTurn(0.5 + i * 0.1, "hutShutterA"));
    expect(Math.max(...bang1) - Math.min(...bang1)).toBeGreaterThan(0.45);
    const neighBang = Array.from({ length: 14 }, (_, i) => shutterTurn(0.5 + i * 0.1, "neighShutterA"));
    expect(Math.max(...neighBang) - Math.min(...neighBang)).toBeGreaterThan(0.4);

    // Look 1 (t=3.0..4.2): she turns round to look -> shutters snap dead still & window dims!
    expect(shutterBeat(3.5).looking).toBeGreaterThan(0.95);
    expect(shutterBeat(3.5).activity).toBe(0);
    expect(stageDream("umm_karim", 1, 1.1).things.some(({ model }) => model === "hutPaneLit")).toBe(true);
    expect(stageDream("umm_karim", 1, 3.5).things.some(({ model }) => model === "hutPaneDim")).toBe(true);
    expect(stageDream("umm_karim", 1, 3.5).things.some(({ model }) => model === "hutPaneLit")).toBe(false);
    const still1 = Array.from({ length: 10 }, (_, i) => shutterTurn(3.0 + i * 0.1, "hutShutterA"));
    expect(Math.max(...still1) - Math.min(...still1)).toBeLessThan(1e-5);

    // Away again (t=5.2..6.1): shutters resume banging!
    const bang2 = Array.from({ length: 10 }, (_, i) => shutterTurn(5.2 + i * 0.09, "hutShutterA"));
    expect(Math.max(...bang2) - Math.min(...bang2)).toBeGreaterThan(0.35);

    // Look 2 (t >= 7.0 through AT_REST): she snaps back around -> dead still again!
    expect(shutterBeat(7.5).looking).toBe(1);
    expect(shutterBeat(7.5).activity).toBe(0);
    const still2 = Array.from({ length: 10 }, (_, i) => shutterTurn(7.2 + i * 0.15, "hutShutterA"));
    expect(Math.max(...still2) - Math.min(...still2)).toBeLessThan(1e-5);

    // Heading genuinely turns toward the shutters when looking.
    const hAway = stageDream("umm_karim", 1, 1.0).cast.umm_karim!.place.heading;
    const hLook = stageDream("umm_karim", 1, 3.5).cast.umm_karim!.place.heading;
    expect(Math.abs(hLook - hAway)).toBeGreaterThan(1.0);
  });

  it("shows empty washing line, dark shuttered roofs & tank shadow in Shot 2, and leaning brimming water tank in Shot 3", () => {
    const s2 = stageDream("umm_karim", 2, 3.0);
    expect(s2.things.some(({ model }) => model.startsWith("cloth"))).toBe(false);
    expect(s2.things.some(({ model }) => model === "tankShadow")).toBe(true);
    expect(s2.things.some(({ model }) => model === "tankWater")).toBe(false);
    expect(s2.things.filter(({ model }) => model.startsWith("roof")).every(({ model }) => model.endsWith("Dark"))).toBe(true);
    expect(s2.things.some(({ model }) => model.endsWith("Lit"))).toBe(false);

    const s3 = stageDream("umm_karim", 3, 4.5);
    const tank = s3.things.find(({ model }) => model === "tank")!;
    const water = s3.things.find(({ model }) => model === "tankWater")!;
    expect(tank.tip).toBeGreaterThan(0.04);
    expect(water.at).toEqual(tank.at);
    expect(water.tip).toBe(tank.tip);
    expect(s3.things.some(({ model }) => model === "tankPuddle")).toBe(true);
    expect(s3.things.filter(({ model }) => model.startsWith("roof")).every(({ model }) => model.endsWith("Dark"))).toBe(true);
  });

  it("moves smoothly with zero jumps and comes cleanly to rest at AT_REST", () => {
    for (let index = 0; index < dream.shots.length; index++) {
      for (const tall of [false, true]) {
        for (let t = 0; t < 16; t += FRAME) {
          const [a, b] = [stageDream("umm_karim", index, t, tall), stageDream("umm_karim", index, t + FRAME, tall)];
          expect(apart(a.camera.eye, b.camera.eye), `cam s${index} t=${t.toFixed(2)}`).toBeLessThan(0.06);
          for (const thing of a.things) {
            const later = b.things.find(({ model }) => model === thing.model);
            if (later) expect(apart(thing.at, later.at), `${thing.model} s${index} t=${t.toFixed(2)}`).toBeLessThan(0.06);
          }
        }
      }
      const restA = stageDream("umm_karim", index, AT_REST);
      const restB = stageDream("umm_karim", index, AT_REST + 1);
      expect(restA.camera, `rest cam s${index}`).toEqual(restB.camera);
      expect(restA.cast, `rest cast s${index}`).toEqual(restB.cast);
    }
  });
});
