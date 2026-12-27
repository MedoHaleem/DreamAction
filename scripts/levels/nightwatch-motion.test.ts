import { describe, expect, it } from "vitest";
import { type Before, cornersOf, Rig, strike } from "../arena/creatures/rig";
import { creature } from "./creatures/nightwatch";
import { NIGHTWATCH_ATTACK_ACTS } from "./creatures/nightwatch-anim";

/**
 * 60 Hz kinematic, grounding, foot-slide, and transition jolt verification for Stage 3 Night Watch.
 */

const FRAME = 1 / 60;
const WALK_SPEED = 2.2 / 1.6;

interface Worst {
  jolt: number;
  bone: string;
  at: number;
}

describe("The Night Watch — rigging & 12-act procedural animation", () => {
  const parts = creature.parts();
  const rig = new Rig(creature.bones);
  const actNames = Object.keys(creature.acts);

  const sampleBones = (act: string, t: number, clock: number, before?: Before, gone = 0): number[][] => {
    const goes = act === "walk" ? WALK_SPEED : 0;
    strike(creature, rig, {
      act,
      t,
      time: clock,
      seed: 3,
      way: gone,
      trod: gone,
      speed: { ahead: goes, left: 0 },
      ...(before && { before }),
    });
    return creature.bones.map(({ name }) => {
      const e = rig.world(name).elements;
      return [e[12]! + 0.15 * e[4]!, e[13]! + 0.15 * e[5]!, e[14]! + 0.15 * e[6]!];
    });
  };

  const worstJolt = (frames: readonly number[][][]): Worst => {
    const found: Worst = { jolt: 0, bone: "", at: 0 };
    for (let i = 1; i + 1 < frames.length; i++) {
      creature.bones.forEach(({ name }, b) => {
        const [p, q, r] = [frames[i - 1]![b]!, frames[i]![b]!, frames[i + 1]![b]!];
        const jolt = Math.hypot(r[0]! - 2 * q[0]! + p[0]!, r[1]! - 2 * q[1]! + p[1]!, r[2]! - 2 * q[2]! + p[2]!) / FRAME;
        if (jolt > found.jolt) Object.assign(found, { jolt, bone: name, at: i * FRAME });
      });
    }
    return found;
  };

  it("stays within the 16,000-triangle boss cap and defines all 36 bones and 12 acts", () => {
    const tris = parts.reduce((sum, p) => sum + p.mesh.data.length / 42, 0);
    expect(tris).toBeLessThanOrEqual(16_000);
    expect(creature.bones.length).toBe(36);
    for (const req of ["idle", "walk", "rise", "stagger", "death", ...NIGHTWATCH_ATTACK_ACTS]) {
      expect(creature.acts[req]).toBeDefined();
    }
  });

  it("never produces NaN or floor penetration (< -1 cm) across any act at 60 Hz", () => {
    const floorReport: string[] = [];
    for (const name of actNames) {
      const { seconds } = creature.acts[name]!;
      const steps = Math.max(24, Math.ceil(seconds * 30));
      let minY = Infinity;
      let worstAt = 0;
      let worstBone = "";
      for (let i = 0; i <= steps; i++) {
        const t = (seconds * i) / steps;
        const way = name === "walk" ? t * WALK_SPEED : 0;
        const pts = sampleBones(name, t, 5 + t, undefined, way);
        for (const p of pts) {
          expect(Number.isFinite(p[0])).toBe(true);
          expect(Number.isFinite(p[1])).toBe(true);
          expect(Number.isFinite(p[2])).toBe(true);
        }
        for (const { part, points } of cornersOf(creature, rig, parts)) {
          for (const p of points) {
            if (p[1] < minY) {
              minY = p[1];
              worstAt = t;
              worstBone = part.bone;
            }
          }
        }
      }
      floorReport.push(`${name.padEnd(16)} minY = ${(minY * 100).toFixed(2)} cm (${worstBone} at ${worstAt.toFixed(2)}s)`);
    }
    console.log("Nightwatch floor clearance:\n" + floorReport.join("\n"));
    for (const line of floorReport) {
      const m = /minY = (-?\d+\.\d+) cm/.exec(line);
      expect(Number(m![1]), line).toBeGreaterThanOrEqual(-1.0);
    }
  });

  it("keeps joint jolts bounded inside every act and across key transitions", () => {
    const lines: string[] = [];
    const actWorst: [string, Worst][] = [];
    for (const name of actNames) {
      const { seconds, loops } = creature.acts[name]!;
      const dur = seconds * (loops ? 2 : 1);
      const frames = Array.from({ length: Math.floor(dur / FRAME) }, (_, i) =>
        sampleBones(name, i * FRAME, 5 + i * FRAME, undefined, name === "walk" ? WALK_SPEED * (5 + i * FRAME) : 0),
      );
      const w = worstJolt(frames);
      lines.push(`${name.padEnd(18)} jolt ${w.jolt.toFixed(2).padStart(6)} m/s  ${w.bone} at ${w.at.toFixed(2)}s`);
      actWorst.push([name, w]);
    }

    const transitions: readonly (readonly [string, number, string])[] = [
      ["idle", 1.2, "walk"],
      ["walk", 1.1, "idle"],
      ["idle", 0.8, "bedSweep"],
      ["bedSweep", 3.6, "idle"],
      ["idle", 0.8, "bedSlam"],
      ["bedSlam", 3.4, "idle"],
      ["idle", 0.8, "shutterClap"],
      ["shutterClap", 3.2, "idle"],
      ["idle", 0.8, "bellowsInhale"],
      ["bellowsInhale", 4.0, "idle"],
      ["idle", 0.8, "lanternLullaby"],
      ["lanternLullaby", 3.8, "idle"],
      ["idle", 0.8, "stiltLunge"],
      ["stiltLunge", 3.5, "idle"],
      ["bedSlam", 1.2, "stagger"],
      ["stagger", 2.4, "idle"],
    ];
    const transWorst: [string, Worst][] = [];
    for (const [from, after, to] of transitions) {
      const run = 24;
      const clock = 5;
      const gone = (i: number): number =>
        WALK_SPEED * (clock + (from === "walk" ? Math.min(i, run) : to === "walk" ? Math.max(i, run) : run) * FRAME);
      const frames = Array.from({ length: run * 2 }, (_, i) =>
        i < run
          ? sampleBones(from, Math.max(0, after - (run - i) * FRAME), clock + i * FRAME, undefined, gone(i))
          : sampleBones(to, (i - run) * FRAME, clock + i * FRAME, { act: from, t: after }, gone(i)),
      );
      const w = worstJolt(frames.slice(run - 3));
      lines.push(`${(from + " > " + to).padEnd(26)} jolt ${w.jolt.toFixed(2).padStart(6)} m/s  ${w.bone} at ${(w.at - 3 * FRAME).toFixed(2)}s`);
      transWorst.push([`${from} -> ${to}`, w]);
    }
    console.log("Nightwatch jolts:\n" + lines.join("\n"));
    for (const [name, w] of actWorst) expect(w.jolt, `${name} teleported on ${w.bone} at ${w.at.toFixed(2)}s`).toBeLessThan(24);
    for (const [label, w] of transWorst) expect(w.jolt, `transition ${label} popped on ${w.bone}`).toBeLessThan(28);
  });

  it("keeps planted feet virtually slide-free during walk and grounded attacks", () => {
    // 1. Walk ground slide check (matching motion.test.ts formula)
    const sampleFloor = (i: number): { points: number[][]; way: number } => {
      const way = WALK_SPEED * (5 + i * FRAME);
      sampleBones("walk", i * FRAME, 5 + i * FRAME, undefined, way);
      return { points: cornersOf(creature, rig, parts).flatMap(({ points }) => points) as unknown as number[][], way };
    };
    const slides: number[] = [];
    let prev = sampleFloor(0);
    for (let i = 1; i < 60; i++) {
      const now = sampleFloor(i);
      now.points.forEach((p, idx) => {
        const q = prev.points[idx]!;
        if (p[1]! < 0.012 && q[1]! < 0.012) {
          slides.push(Math.hypot(p[0]! - q[0]!, p[2]! + now.way - q[2]! - prev.way) / FRAME);
        }
      });
      prev = now;
    }
    slides.sort((a, b) => a - b);
    const med = slides.length ? slides[Math.floor(slides.length / 2)]! : 0;
    const p95 = slides.length ? slides[Math.floor(slides.length * 0.95)]! : 0;
    console.log(`Walk foot slide: median=${med.toFixed(3)} m/s, p95=${p95.toFixed(3)} m/s (at ${WALK_SPEED.toFixed(2)} m/s)`);
    expect(slides.length).toBeGreaterThan(0);
    expect(med).toBeLessThan(0.08);
    expect(p95).toBeLessThan(0.25);

    // 2. Grounded attacks must keep both ankles within 1.5 cm of neutral stance!
    for (const atk of ["bedSweep", "bedSlam", "shutterClap", "bellowsInhale", "lanternLullaby"] as const) {
      const { seconds } = creature.acts[atk]!;
      let maxDrift = 0;
      for (let i = 0; i <= 30; i++) {
        const t = (seconds * i) / 30;
        sampleBones(atk, t, 5 + t);
        for (const bone of ["footL", "footR"] as const) {
          const at = creature.bones[rig.at(bone)]!.at;
          const now = rig.point(bone, at);
          maxDrift = Math.max(maxDrift, Math.hypot(now[0] - at[0], now[1] - at[1], now[2] - at[2]));
        }
      }
      expect(maxDrift, `${atk} feet slid by ${(maxDrift * 100).toFixed(2)} cm`).toBeLessThan(0.015);
    }
  });

  it("hits exact world-space spatial silhouettes on key attack peaks", () => {
    // 1. stiltLunge peak strike (1.75s): wrists cleanly cross centerline with a steep diagonal X-scissor forearm slope!
    sampleBones("stiltLunge", 1.75, 6.75);
    const elL = rig.point("foreUL", creature.bones[rig.at("foreUL")]!.at);
    const wL = rig.point("handUL", creature.bones[rig.at("handUL")]!.at);
    const wR = rig.point("handUR", creature.bones[rig.at("handUR")]!.at);
    expect(wL[0], `stiltLunge left wrist did not cross right: ${wL[0].toFixed(2)}`).toBeLessThan(-0.35);
    expect(wR[0], `stiltLunge right wrist did not cross left: ${wR[0].toFixed(2)}`).toBeGreaterThan(0.35);
    expect(elL[1] - wL[1], `stiltLunge forearm too flat (${elL[1].toFixed(2)} -> ${wL[1].toFixed(2)})`).toBeGreaterThan(0.55);

    // 2. shutterClap peak clap (1.75s): shutters kiss at chest height (±0.36 m) and wrists stay behind shutters!
    sampleBones("shutterClap", 1.75, 6.75);
    const sL = rig.point("shutterL", creature.bones[rig.at("shutterL")]!.at);
    const sR = rig.point("shutterR", creature.bones[rig.at("shutterR")]!.at);
    const cWL = rig.point("handUL", creature.bones[rig.at("handUL")]!.at);
    expect(sL[0]).toBeLessThan(0.45);
    expect(sL[0]).toBeGreaterThan(0.30);
    expect(sR[0]).toBeGreaterThan(-0.45);
    expect(sL[1]).toBeGreaterThan(2.85);
    expect(cWL[2], `shutterClap hand protruded ahead of shutter (${cWL[2].toFixed(2)} vs ${sL[2].toFixed(2)})`).toBeLessThan(sL[2] - 0.10);

    // 3. bedSlam overhead hoist (1.15s): bedframe pivots hoist high (> 4.0 m) & shutters clear wide (> 3.5 m)!
    sampleBones("bedSlam", 1.15, 6.15);
    const bL = rig.point("bedframeL", creature.bones[rig.at("bedframeL")]!.at);
    const bsL = rig.point("shutterL", creature.bones[rig.at("shutterL")]!.at);
    expect(bL[0], `bedSlam hoist inside canopy wings: x=${bL[0].toFixed(2)}`).toBeGreaterThan(1.55);
    expect(bL[1], `bedSlam hoist too low: y=${bL[1].toFixed(2)}`).toBeGreaterThan(4.0);
    expect(bsL[0], `bedSlam hoist shutter too close to bedframe: x=${bsL[0].toFixed(2)}`).toBeGreaterThan(3.5);

    // 4. bellowsInhale peak inhale (1.65s): upper wrists flare clearly above shoulders!
    sampleBones("bellowsInhale", 1.65, 6.65);
    const biSh = rig.point("armUL", creature.bones[rig.at("armUL")]!.at);
    const biWr = rig.point("handUL", creature.bones[rig.at("handUL")]!.at);
    expect(biWr[1] - biSh[1], `bellowsInhale arms too flat (${biSh[1].toFixed(2)} -> ${biWr[1].toFixed(2)})`).toBeGreaterThan(0.55);

    // 5. lanternLullaby pulse (1.45s & 2.25s): wrists curve ABOVE elbows (candelabra arc, not flat T-pose)!
    for (const pt of [1.45, 2.25]) {
      sampleBones("lanternLullaby", pt, 5 + pt);
      const lEl = rig.point("foreUL", creature.bones[rig.at("foreUL")]!.at);
      const lWr = rig.point("handUL", creature.bones[rig.at("handUL")]!.at);
      expect(lWr[1], `lanternLullaby wrist (${lWr[1].toFixed(2)}) not above elbow (${lEl[1].toFixed(2)}) at ${pt}s`).toBeGreaterThan(lEl[1] + 0.15);
    }
  });
});
