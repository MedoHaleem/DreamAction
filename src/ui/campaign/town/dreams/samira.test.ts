import { readFileSync } from "node:fs";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { stageDream } from "../dreams";
import { AT_REST, eyesOf } from "../ending";
import { X0, X1, Z0, Z1 } from "../light";
import { type PaintMesh, STRIDE } from "../mesh";
import type { CameraShot } from "../motion";
import { dream, GOWN_AT, LAST_ROW, operaChandelier, operaGown, operaSeat, ROWS, SAMIRA_PLACE } from "./samira";

type Point = readonly [number, number, number];
const PICTURES = [[16 / 9, false], [390 / 844, true]] as const;
const FRAME = 1 / 30;
const apart = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function bounds({ data }: PaintMesh): { low: [number, number, number]; high: [number, number, number] } {
  const low: [number, number, number] = [Infinity, Infinity, Infinity];
  const high: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < data.length; i += STRIDE) {
    for (let k = 0; k < 3; k++) {
      const v = data[i + k]!;
      if (v < low[k]!) low[k] = v;
      if (v > high[k]!) high[k] = v;
    }
  }
  return { low, high };
}

/** Projects a 3D point using the exact adaptive-FOV camera formula from `view.ts`. */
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

describe("Samira's opera dream", () => {
  it("keeps the opera auditorium inside the baked light grid with finite vertices and rounds.length === 1", () => {
    const room = dream.room();
    expect(room.mesh.data.every(Number.isFinite)).toBe(true);
    expect(room.mesh.rounds).toHaveLength(1);
    const { low, high } = bounds(room.mesh);
    expect(low[0]).toBeGreaterThanOrEqual(X0);
    expect(high[0]).toBeLessThanOrEqual(X1);
    expect(low[2]).toBeGreaterThanOrEqual(Z0);
    expect(high[2]).toBeLessThanOrEqual(Z1);
    expect(room.lamps.length).toBeGreaterThanOrEqual(6);
  });

  it("matches parts.json dimensions (<1 cm) for opera-gown and opera-chandelier and builds a grounded operaSeat", () => {
    for (const [name, build] of [["opera-gown", operaGown], ["opera-chandelier", operaChandelier]] as const) {
      const { size } = JSON.parse(readFileSync(`docs/campaign/reference/views/${name}/parts.json`, "utf8")) as {
        size: Record<"wide" | "high" | "deep", number>;
      };
      const mesh = build();
      expect(mesh.data.every(Number.isFinite), name).toBe(true);
      expect(mesh.rounds, name).toHaveLength(1);
      const { low, high } = bounds(mesh);
      expect(low[1], `${name} foot`).toBeCloseTo(0, 2);
      for (const [k, axis] of (["wide", "high", "deep"] as const).entries()) {
        expect(Math.abs((high[k]! - low[k]!) * 100 - size[axis]), `${name} ${axis}`).toBeLessThan(1);
      }
    }
    const seat = operaSeat();
    expect(seat.data.every(Number.isFinite)).toBe(true);
    expect(seat.rounds).toHaveLength(1);
    const sb = bounds(seat);
    expect(sb.low[1]).toBeCloseTo(0, 3);
    expect(sb.high[1]).toBeCloseTo(0.95, 1);
  });

  it("leaves the standing jewelled collar of operaGown genuinely hollow and empty above 165 cm", () => {
    const { data } = operaGown();
    let blockingTopTris = 0;
    let maxY = -Infinity;
    for (let i = 0; i < data.length; i += STRIDE * 3) {
      const ys = [data[i + 1]!, data[i + STRIDE + 1]!, data[i + STRIDE * 2 + 1]!];
      const xs = [data[i]!, data[i + STRIDE]!, data[i + STRIDE * 2]!];
      const zs = [data[i + 2]!, data[i + STRIDE + 2]!, data[i + STRIDE * 2 + 2]!];
      maxY = Math.max(maxY, ...ys);
      const avgY = (ys[0]! + ys[1]! + ys[2]!) / 3;
      const avgX = (xs[0]! + xs[1]! + xs[2]!) / 3;
      const avgZ = (zs[0]! + zs[1]! + zs[2]!) / 3;
      // Neck opening axis sits around (0, y, -0.025); nothing may cap or fill the hollow center above y = 1.50 m
      if (avgY > 1.50 && Math.hypot(avgX, avgZ + 0.025) < 0.035) blockingTopTris++;
    }
    expect(blockingTopTris).toBe(0);
    expect(maxY).toBeLessThanOrEqual(1.655);
  });

  it("frames the spotlighted gown, hollow collar, and Samira cleanly in both wide 16:9 and tall 390x844", () => {
    const gownMid: Point = [GOWN_AT[0], GOWN_AT[1] + 0.95, GOWN_AT[2]];
    const gownCollar: Point = [GOWN_AT[0], GOWN_AT[1] + 1.58, GOWN_AT[2]];
    const samiraHead: Point = [SAMIRA_PLACE.x, SAMIRA_PLACE.y + (eyesOf("samira") - 0.36) * SAMIRA_PLACE.scale, SAMIRA_PLACE.z];

    const checkPoint = (shotIndex: number, times: readonly number[], point: Point, yMin = -0.55): void => {
      for (const [aspect, tall] of PICTURES) {
        for (const t of times) {
          const { camera } = stageDream("samira", shotIndex, t, tall);
          const p = framed(camera, aspect, point);
          const tag = `shot ${shotIndex} t=${t} ${tall ? "tall" : "wide"} -> (${p.x.toFixed(2)}, ${p.y.toFixed(2)})`;
          expect(p.ahead, tag).toBe(true);
          expect(Math.abs(p.x), tag).toBeLessThan(0.92);
          expect(p.y, tag).toBeGreaterThan(yMin);
          expect(p.y, tag).toBeLessThan(0.88);
        }
      }
    };

    // Shot 0: full singing gown spotlighted on stage
    checkPoint(0, [0.5, 4, AT_REST], gownMid);
    checkPoint(0, [0.5, 4, AT_REST], gownCollar);
    // Shot 1: Samira in last row foreground (head & camel-coat shoulders clear of dialogue box) + singing gown on stage
    const samiraShoulder: Point = [SAMIRA_PLACE.x, SAMIRA_PLACE.y + 0.96, SAMIRA_PLACE.z];
    checkPoint(1, [0.5, 4.2, AT_REST], gownMid);
    checkPoint(1, [0.5, 4.2, AT_REST], samiraHead, -0.52);
    checkPoint(1, [0.5, 4.2, AT_REST], samiraShoulder, -0.55);
    // Shot 2: elevated 3/4 push-in toward gown shoulders, hollow jewelled collar & empty flared cuff
    checkPoint(2, [0.5, 4.5, AT_REST], gownCollar);
    // Shot 3: close reveal at hollow jewelled neckline + Samira readable in the far last row
    checkPoint(3, [0.5, 4.5, AT_REST], gownCollar);
    checkPoint(3, [0.5, 4.5, AT_REST], samiraHead, -0.55);
  });

  it("seats Samira upright in the last row while a chair scrapes and every audience row leans forward in unison on shot 1", () => {
    const furthestStallsZ = Math.max(...ROWS.map((r) => r.z));
    expect(LAST_ROW.z).toBeGreaterThan(furthestStallsZ);
    expect(SAMIRA_PLACE.z).toBeGreaterThan(furthestStallsZ);

    const early = stageDream("samira", 1, 0.4);
    const scraped = stageDream("samira", 1, 1.65);
    const leaned = stageDream("samira", 1, 4.2);

    // Samira sits quietly in her last-row seat and never leans forward with the crowd
    for (const st of [early, scraped, leaned]) {
      const samira = st.cast.samira!;
      expect(samira.rest).toBe("lap");
      expect(samira.bow ?? 0).toBe(0);
      expect(samira.place.z).toBeGreaterThan(furthestStallsZ);
    }

    // Scraping chair visibly shifts & twists before the crowd settles forward
    const scraperEarly = early.things.find((th) => th.model === "scraper")!;
    const scraperMid = scraped.things.find((th) => th.model === "scraper")!;
    expect(apart(scraperEarly.at, scraperMid.at)).toBeGreaterThan(0.10);
    expect(Math.abs((scraperMid.turn ?? 0) - (scraperEarly.turn ?? 0))).toBeGreaterThan(0.15);

    // Every audience row starts upright (+0.10 rad) and leans sharply forward in unison (-0.58 rad) by t = 4.2 s
    const rowNames = [...ROWS.map((_, i) => `row${i}`), "rowLast"];
    const earlyTips = rowNames.map((m) => early.things.find((th) => th.model === m)!.tip ?? 0);
    const leanedTips = rowNames.map((m) => leaned.things.find((th) => th.model === m)!.tip ?? 0);
    for (const tip of earlyTips) expect(tip).toBeGreaterThan(0.05);
    for (const tip of leanedTips) expect(tip).toBeLessThan(-0.50);
    // Exact unison across all rows
    for (const tip of leanedTips) expect(tip).toBeCloseTo(leanedTips[0]!, 5);
  });

  it("animates the singing gown's hollow sleeves smoothly and comes completely to rest by AT_REST", () => {
    // Sleeves breathe symmetrically in shot 0 and shot 3
    for (const shotIdx of [0, 2, 3]) {
      const tips = [0.2, 1.0, 2.0, 3.0].map((t) => stageDream("samira", shotIdx, t).things.find((th) => th.model === "gownSleeveL")!.tip ?? 0);
      expect(Math.max(...tips) - Math.min(...tips), `shot ${shotIdx} sleeve motion`).toBeGreaterThan(0.05);
    }

    // Smooth frame-to-frame motion and complete AT_REST idempotency across all 4 shots
    for (let idx = 0; idx < 4; idx++) {
      for (const tall of [false, true]) {
        for (let t = 0; t < 14; t += FRAME) {
          const a = stageDream("samira", idx, t, tall);
          const b = stageDream("samira", idx, t + FRAME, tall);
          expect(apart(a.camera.eye, b.camera.eye)).toBeLessThan(0.06);
          for (const th of a.things) {
            const next = b.things.find(({ model }) => model === th.model);
            if (next) expect(apart(th.at, next.at)).toBeLessThan(0.06);
          }
        }
        const restA = stageDream("samira", idx, AT_REST, tall);
        const restB = stageDream("samira", idx, AT_REST + 1, tall);
        expect(restA.camera).toEqual(restB.camera);
        expect(restA.cast).toEqual(restB.cast);
        expect(restA.things).toEqual(restB.things);
      }
    }
  });
});
