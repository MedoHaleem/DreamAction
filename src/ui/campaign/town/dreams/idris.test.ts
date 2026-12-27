import { readFileSync } from "node:fs";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { NIGHT_STORIES } from "../../../../game/campaign/night-stories";
import { stageDream } from "../dreams";
import { AT_REST, eyesOf, lookAt } from "../ending";
import { type PaintMesh, STRIDE } from "../mesh";
import type { CameraShot } from "../motion";
import { bridgeLamp, dream, riverSerpent } from "./idris";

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

/** Projects a 3D world point to NDC (-1..1) using the exact lens widening formula from `view.ts`. */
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

/** World position of the dream serpent's head/eye region given its Thing placement. */
function serpentHeadOf(at: Point, turn = 0): Point {
  // In dream mode, head sits at local (0, 7.45, 1.45) relative to the serpent's cut foot.
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const [lx, ly, lz] = [0, 7.45, 1.45];
  return [at[0] + lx * c + lz * s, at[1] + ly, at[2] - lx * s + lz * c];
}

/** World position of the dream serpent's rear upper horn tips (checks full-horn framing in wide & tall). */
function serpentHornTipsOf(at: Point, turn = 0): readonly Point[] {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  // Upper horn tips sit at local (±0.77, 5.995 + 2.4 = 8.395, -0.94 + 1.19 = 0.25).
  return ([1, -1] as const).map((side) => {
    const [lx, ly, lz] = [0.77 * side, 8.395, 0.25];
    return [at[0] + lx * c + lz * s, at[1] + ly, at[2] - lx * s + lz * c] as Point;
  });
}

describe("Idris's dream props and iron bridge room", () => {
  it("builds riverSerpent to nightmare-leviathan/parts.json within 1 cm, cleanly cut at y = 0", () => {
    const { size } = JSON.parse(readFileSync("docs/campaign/reference/views/nightmare-leviathan/parts.json", "utf8")) as {
      size: Record<"wide" | "high" | "deep", number>;
    };
    const mesh = riverSerpent();
    expect(mesh.data.every(Number.isFinite)).toBe(true);
    expect(mesh.rounds).toHaveLength(1);
    const { low, high } = bounds(mesh);
    expect(low[1]).toBeCloseTo(0, 3);
    for (const [k, side] of (["wide", "high", "deep"] as const).entries()) {
      expect(Math.abs((high[k]! - low[k]!) * 100 - size[side]), side).toBeLessThan(1);
    }
  });

  it("builds bridgeLamp in on, dim, and off states at 260 cm height with distinct glass glow", () => {
    const glowOf = (mesh: PaintMesh): number => {
      let maxGlow = 0;
      for (let i = 0; i < mesh.data.length; i += STRIDE) maxGlow = Math.max(maxGlow, mesh.data[i + 11]!);
      return maxGlow;
    };
    const [on, dim, off] = [bridgeLamp("on"), bridgeLamp("dim"), bridgeLamp("off")];
    for (const mesh of [on, dim, off]) {
      expect(mesh.data.every(Number.isFinite)).toBe(true);
      expect(mesh.rounds).toHaveLength(1);
      const { low, high } = bounds(mesh);
      expect(low[1]).toBeCloseTo(0, 3);
      expect(Math.abs((high[1] - low[1]) * 100 - 260)).toBeLessThan(1);
    }
    expect(glowOf(on)).toBeGreaterThan(glowOf(dim));
    expect(glowOf(dim)).toBeGreaterThan(glowOf(off));
    expect(glowOf(off)).toBe(0);
  });

  it("keeps the bridge room lamps inside the baked light field bounds and rounds at length 1", () => {
    const place = dream.room();
    expect(place.mesh.data.every(Number.isFinite)).toBe(true);
    expect(place.mesh.rounds).toHaveLength(1);
    for (const lamp of place.lamps) {
      expect(lamp.x).toBeGreaterThanOrEqual(-46);
      expect(lamp.x).toBeLessThanOrEqual(62);
      expect(lamp.z).toBeGreaterThanOrEqual(-42);
      expect(lamp.z).toBeLessThanOrEqual(42);
    }
  });
});

describe("Idris's 4-shot bridge dream choreography", () => {
  it("matches the 4 lines of BRIDGE.questions dream answer", () => {
    const { answer } = NIGHT_STORIES.bridge.questions.find(({ id }) => id === "dream")!;
    expect(dream.shots).toHaveLength(answer.length);
    expect(answer).toHaveLength(4);
  });

  it("extinguishes bridge lamps sequentially behind Idris and keeps dead lamps dark across Shots 0 -> 3", () => {
    const lampState = (shotIdx: number, t: number, idx: number): string => {
      const found = stageDream("idris", shotIdx, t).things.find(({ model }) => model.startsWith(`lamp${idx}`));
      expect(found, `shot ${shotIdx} lamp${idx} at ${t}`).toBeDefined();
      return found!.model.slice(`lamp${idx}`.length);
    };
    // Shot 0: lamp 0 is already out; lamps 1, 2, 3 dim then go out in order while front lamp 4 stays lit.
    expect(lampState(0, 0.2, 0)).toBe("Off");
    expect(lampState(0, 0.2, 1)).toBe("On");
    expect(lampState(0, 0.2, 2)).toBe("On");
    expect(lampState(0, 0.2, 3)).toBe("On");

    expect(lampState(0, 1.0, 1)).toBe("Dim");
    expect(lampState(0, 1.5, 1)).toBe("Off");
    expect(lampState(0, 1.5, 2)).toBe("On");

    expect(lampState(0, 2.6, 2)).toBe("Dim");
    expect(lampState(0, 3.1, 2)).toBe("Off");
    expect(lampState(0, 3.1, 3)).toBe("On");

    expect(lampState(0, 4.4, 3)).toBe("Dim");
    expect(lampState(0, 5.0, 3)).toBe("Off");
    expect(lampState(0, 5.0, 4)).toBe("On");

    // Monotonic lamp continuity: Shot 1 keeps 0..3 permanently off and kills last lamp 4 at t=2.4; Shots 2 & 3 stay dark.
    for (const idx of [0, 1, 2, 3]) expect(lampState(1, 0.5, idx)).toBe("Off");
    expect(lampState(1, 0.5, 4)).toBe("On");
    expect(lampState(1, 1.8, 4)).toBe("Dim");
    expect(lampState(1, 3.0, 4)).toBe("Off");
    for (const shotIdx of [2, 3]) {
      for (let idx = 0; idx < 5; idx++) expect(lampState(shotIdx, 2.0, idx)).toBe("Off");
    }

    // Idris walks forward and the dark horned serpent swims smoothly beside him.
    const zStart = stageDream("idris", 0, 0).cast.idris!.place.z;
    const zLater = stageDream("idris", 0, 4).cast.idris!.place.z;
    expect(zLater).toBeGreaterThan(zStart + 2);
    const swim0 = stageDream("idris", 0, 0.5).things.find(({ model }) => model === "serpentSwim")!;
    const swim1 = stageDream("idris", 0, 5.5).things.find(({ model }) => model === "serpentSwim")!;
    expect(swim1.at[2]).toBeGreaterThan(swim0.at[2] + 3);
  });

  it("raises the horned serpent slowly and unhurriedly beside the bridge in Shot 1 with anchored runoff streams", () => {
    const serpentAt = (t: number) => stageDream("idris", 1, t).things.find(({ model }) => model === "serpent")!;
    let prevY = serpentAt(0).at[1];
    for (let t = 0.2; t <= 8; t += 0.2) {
      const nowY = serpentAt(t).at[1];
      expect(nowY).toBeGreaterThanOrEqual(prevY - 1e-6);
      // Unhurried ascent: never jumps faster than 0.65 m/s.
      expect((nowY - prevY) / 0.2).toBeLessThan(0.65);
      prevY = nowY;
    }
    expect(serpentAt(7.5).at[1] - serpentAt(0).at[1]).toBeGreaterThan(1.8);
    // Turns its gaze steadily toward Idris on the deck.
    expect(serpentAt(7.5).turn!).toBeLessThan(serpentAt(0.5).turn! - 0.8);
    // Sheds clinging runoff streams & splash rings during the rise, then stops cleanly once poised (zero stray threads in Shots 2–3).
    const hasRunoff = (shotIdx: number, t: number): boolean =>
      stageDream("idris", shotIdx, t).things.some(({ model }) => model === "runoff");
    expect(hasRunoff(1, 2.5)).toBe(true);
    expect(hasRunoff(1, 9.0)).toBe(false);
    expect(hasRunoff(2, 2.5)).toBe(false);
    expect(hasRunoff(3, 4.0)).toBe(false);
    // Warm amber deck pools appear strictly under lit/dimming lamps and vanish when dead.
    const hasPool = (shotIdx: number, t: number, idx: number): boolean =>
      stageDream("idris", shotIdx, t).things.some(({ model }) => model.startsWith(`pool${idx}`));
    expect(hasPool(0, 0.2, 1)).toBe(true);
    expect(hasPool(0, 1.5, 1)).toBe(false);
    expect(hasPool(2, 2.0, 4)).toBe(false);
  });

  it("keeps Idris rigid facing forward in Shot 2 and deeply bowed with low waist-clasped hands looking at his shoes in Shot 3", () => {
    const s2 = stageDream("idris", 2, 3).cast.idris!;
    const look2 = lookAt(s2, eyesOf("idris"));
    expect(Math.abs(look2.yaw)).toBeLessThan(0.05);

    const s3 = stageDream("idris", 3, 5).cast.idris!;
    const look3 = lookAt(s3, eyesOf("idris"));
    expect(s3.bow).toBeGreaterThanOrEqual(0.45);
    expect(s3.rest).toBe("act");
    expect(s3.hands?.[1]?.at[1]).toBeGreaterThan(0.72);
    expect(s3.hands?.[1]?.at[1]).toBeLessThan(0.98);
    expect(s3.hands?.[-1]?.at[1]).toBeGreaterThan(0.72);
    expect(s3.hands?.[-1]?.at[1]).toBeLessThan(0.98);
    expect(look3.nod).toBeGreaterThan(0.38);
    expect(Math.abs(look3.yaw)).toBeLessThan(0.05);
  });

  it("frames Idris, the serpent head, and all horn tips cleanly in wide (16:9) and tall (390x844), clear of the dialogue box", () => {
    const checkSeen = (index: number, times: readonly number[], point: (now: ReturnType<typeof stageDream>) => Point, label: string, maxX = 0.92): void => {
      for (const [aspect, tall] of PICTURES) {
        for (const t of times) {
          const now = stageDream("idris", index, t, tall);
          const { x, y, ahead } = framed(now.camera, aspect, point(now));
          const where = `shot ${index} ${label} at t=${t} (${tall ? "tall" : "wide"}): x=${x.toFixed(2)}, y=${y.toFixed(2)}`;
          expect(ahead, where).toBe(true);
          expect(Math.abs(x), where).toBeLessThan(maxX);
          expect(y, where).toBeGreaterThan(-0.55);
          expect(y, where).toBeLessThan(0.95);
        }
      }
    };
    const idrisFace = (now: ReturnType<typeof stageDream>): Point => {
      const { place } = now.cast.idris!;
      return [place.x, place.y + eyesOf("idris") * place.scale, place.z];
    };
    const idrisShoes = (now: ReturnType<typeof stageDream>): Point => {
      const { place } = now.cast.idris!;
      return [place.x, place.y + 0.08, place.z];
    };
    const poisedHead = (now: ReturnType<typeof stageDream>): Point => {
      const s = now.things.find(({ model }) => model === "serpent")!;
      return serpentHeadOf(s.at, s.turn ?? 0);
    };
    const hornTip = (sideIdx: 0 | 1) => (now: ReturnType<typeof stageDream>): Point => {
      const s = now.things.find(({ model }) => model === "serpent")!;
      return serpentHornTipsOf(s.at, s.turn ?? 0)[sideIdx]!;
    };

    checkSeen(0, [0.5, 4.2, AT_REST], idrisFace, "idris-face");
    checkSeen(0, [0.5, 4.2, AT_REST], (now) => {
      const s = now.things.find(({ model }) => model === "serpentSwim")!;
      return [s.at[0], s.at[1] + 0.5, s.at[2] + 3.2];
    }, "serpent-swim");
    checkSeen(1, [1.5, 6.5, AT_REST], idrisFace, "idris-face");
    checkSeen(1, [2.0, 6.5, AT_REST], poisedHead, "serpent-rising");
    checkSeen(1, [6.5, AT_REST], hornTip(0), "serpent-horn-L", 0.96);
    checkSeen(1, [6.5, AT_REST], hornTip(1), "serpent-horn-R", 0.96);
    checkSeen(2, [0.5, 3.0, AT_REST], idrisFace, "idris-face");
    checkSeen(2, [0.5, 3.0, AT_REST], poisedHead, "serpent-head");
    checkSeen(2, [0.5, 3.0, AT_REST], hornTip(0), "serpent-horn-L", 0.96);
    checkSeen(2, [0.5, 3.0, AT_REST], hornTip(1), "serpent-horn-R", 0.96);
    checkSeen(3, [0.5, 4.0, AT_REST], idrisFace, "idris-bowed-face");
    checkSeen(3, [4.0, AT_REST], idrisShoes, "idris-shoes");
    checkSeen(3, [0.5, 4.0, AT_REST], poisedHead, "serpent-eye");
    checkSeen(3, [0.5, 4.0, AT_REST], hornTip(0), "serpent-horn-L", 0.96);
    checkSeen(3, [0.5, 4.0, AT_REST], hornTip(1), "serpent-horn-R", 0.96);
  });

  it("moves smoothly without jumps across all 4 shots and comes cleanly to rest by AT_REST", () => {
    for (let index = 0; index < 4; index++) {
      for (const tall of [false, true]) {
        for (let t = 0; t < 16; t += FRAME) {
          const [a, b] = [stageDream("idris", index, t, tall), stageDream("idris", index, t + FRAME, tall)];
          expect(apart(a.camera.eye, b.camera.eye), `shot ${index} eye at ${t.toFixed(2)}`).toBeLessThan(0.06);
          for (const thing of a.things) {
            const later = b.things.find(({ model }) => model === thing.model);
            if (later) expect(apart(thing.at, later.at), `shot ${index} ${thing.model} at ${t.toFixed(2)}`).toBeLessThan(0.06);
          }
        }
        const restA = stageDream("idris", index, AT_REST, tall);
        const restB = stageDream("idris", index, AT_REST + 1, tall);
        expect(restA.camera, `shot ${index} rest camera`).toEqual(restB.camera);
        expect(restA.cast, `shot ${index} rest cast`).toEqual(restB.cast);
        expect(restA.things, `shot ${index} rest things`).toEqual(restB.things);
      }
    }
  });
});
