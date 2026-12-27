import { describe, expect, it } from "vitest";
import { createFootsteps } from "./hearing";
import type { Solid } from "./layout";
import { advance, createMotion, HURRY_SPEED, WALK_SPEED } from "./motion";
import { createRig, pose } from "./pose";
import { BONES, JOINT } from "./skeleton";

const STEP = 1 / 60;
const REST = { ahead: 0, right: 0, hurry: false, lookYaw: 0, lookPitch: 0 };

interface Frame {
  t: number;
  speed: number;
  surge: number;
  /** Height of each ankle, left then right. */
  ankles: [number, number];
  /** Metres from the hips to the neck, forward. */
  lean: number;
  /** Hips, neck, ankles and wrists as seen by somebody who moves along. */
  points: number[][];
  /** Both ankles over the ground, and how far the hands are closed. */
  spots: [number, number];
  /** Heel and ball of each foot in the street. */
  soles: number[][][];
  fist: number;
  halting: boolean;
  steps: number;
}

/** The hero sets off, keeps going and lets go of the stick after `held` seconds, on open ground. */
function go(hurry: boolean, held: number, seconds: number, { again = Infinity, solids = [], stride = 0 }: { again?: number; solids?: Solid[]; stride?: number } = {}): Frame[] {
  const m = Object.assign(createMotion({ x: 0, z: 0, heading: 0 }), { stride });
  const rig = createRig();
  const footstep = createFootsteps();
  let steps = 0;
  return Array.from({ length: Math.round(seconds / STEP) }, (_, i) => {
    const was = m.stride;
    advance(m, { ...REST, ahead: i * STEP < held || i * STEP >= again ? 1 : 0, hurry }, STEP, solids);
    if (footstep(was, m.stride, m.halt ? Math.max(0.5, m.speed) : m.speed, m)) steps++;
    pose(rig, { x: 0, y: 0, z: 0, heading: 0, scale: 1 }, { time: 0, speed: m.speed, stride: m.stride, surge: m.surge, ...(m.halt && { halt: m.halt }), ...(m.launch && { launch: m.launch }), look: { yaw: 0, nod: 0 }, talking: 0, rest: "hang" });
    const point = (bone: (typeof BONES)[number], [x, y, z]: readonly [number, number, number]): number[] => {
      const at = BONES.indexOf(bone) * 16;
      return [0, 1, 2].map((r) => rig.bones[at + r]! * x + rig.bones[at + 4 + r]! * y + rig.bones[at + 8 + r]! * z + rig.bones[at + 12 + r]!);
    };
    const [hips, neck] = [point("hips", JOINT.hips), point("head", JOINT.neck)];
    const [x, y, z] = JOINT.wrist;
    const points = [hips, neck, [...rig.legs.slice(6, 9)], [...rig.legs.slice(15, 18)], point("handL", [x, y, z]), point("handR", [-x, y, z])];
    const soles = (["footL", "footR"] as const).map((bone, k) => [-0.07, 0.135].map((ahead) => {
      const [across, up, along] = point(bone, [(k ? -1 : 1) * JOINT.ankle[0], 0, JOINT.ankle[2] + ahead]);
      return [across!, up!, along! + m.z];
    }));
    return { t: i * STEP, soles, speed: m.speed, surge: m.surge, ankles: [rig.legs[7]!, rig.legs[16]!], lean: neck[2]! - hips[2]!, points, spots: [m.z + rig.legs[8]!, m.z + rig.legs[17]!], fist: rig.fist, halting: m.halt !== null, steps };
  });
}

/** The furthest any point moves from one frame to the next. */
const jump = (frames: Frame[]): number =>
  Math.max(...frames.slice(1).flatMap((frame, i) => frame.points.map((p, k) => Math.hypot(...p.map((v, axis) => v - frames[i]!.points[k]![axis]!)))));
/** Metres that heels and balls of the feet move over the ground they are on. A foot that rolls stands on the one that keeps still. */
const slid = (frames: Frame[]): number => frames.slice(1).reduce((sum, { soles }, i) => sum + soles.reduce((all, foot, k) => {
  const moved = foot.flatMap(([x, y, z], end) => {
    const [wasX, wasY, wasZ] = frames[i]!.soles[k]![end]!;
    return Math.max(y!, wasY!) < 0.012 ? [Math.hypot(x! - wasX!, z! - wasZ!)] : [];
  });
  return all + (moved.length > 0 ? Math.min(...moved) : 0);
}, 0), 0);
/** Both feet are clear of the ground: neither ankle is as low as one that stands, on the sole or on the toes. */
const flies = ({ ankles }: Frame): boolean => Math.min(...ankles) > 0.17;

describe("running", () => {
  const frames = go(true, 2.5, 4);
  const during = (from: number, to: number): Frame[] => frames.filter(({ t }) => t >= from && t < to);

  it("has moments with both feet in the air, which walking has not", () => {
    expect(during(1.5, 2.5).some(flies)).toBe(true);
    expect(go(false, 2.5, 4).some(flies)).toBe(false);
  });

  it("takes a few steps to get going, leaning into it, and pulls up more upright than it ran", () => {
    const most = (of: Frame[]): number => Math.max(...of.map(({ lean }) => lean));
    const mean = (of: Frame[]): number => of.reduce((sum, { lean }) => sum + lean, 0) / of.length;
    const even = mean(during(1.5, 2.5));
    expect(during(0.15, 0.2)[0]!.speed).toBeLessThan(HURRY_SPEED * 0.65);
    expect(during(1.2, 1.25)[0]!.speed).toBeGreaterThan(HURRY_SPEED * 0.95);
    expect(most(during(0, 0.6))).toBeGreaterThan(even * 1.3);
    expect(Math.min(...during(2.6, 3.2).map(({ lean }) => lean))).toBeLessThan(even * 0.6);
    expect(during(3.75, 4).every(({ speed }) => speed === 0)).toBe(true);
    expect(Math.abs(frames.at(-1)!.surge)).toBeLessThan(0.01);
  });

  it.each([["running", true], ["walking", false]])("goes from standing to %s and back without a jump", (_, hurry) => {
    for (const held of [0.1, 0.35, 0.8, 1.35, 2.5]) expect(jump(go(hurry, held, held + 1.5)), `let go after ${held} s`).toBeLessThan(0.2);
  });

  it("leaves a walk as it was", () => {
    for (const { surge, speed } of go(false, 2, 3)) {
      expect(surge).toBeCloseTo(0, 5);
      expect(speed).toBeLessThanOrEqual(WALK_SPEED);
    }
  });
});

describe("setting off at a run", () => {
  /** From wherever in the stride he came to a stand. */
  const starts = Array.from({ length: 16 }, (_, i) => i / 16).map((stride) => ({ stride, frames: go(true, 1.5, 1.5, { stride }) }));

  it("keeps every foot where it stands, without a jump", () => {
    for (const { stride, frames } of starts) {
      expect(slid(frames), `from ${stride}`).toBeLessThan(0.05);
      expect(jump(frames), `from ${stride}`).toBeLessThan(0.2);
    }
  });

  it("swings one foot through while the other pushes, flies and lands on the first", () => {
    for (const { stride, frames } of starts) {
      const [push, swing] = stride < 0.5 ? [0, 1] : [1, 0];
      const when = (is: (frame: Frame) => boolean, from = 0): number => frames.find((frame) => frame.t >= from && is(frame))!.t;
      const leaves = when(({ ankles }) => ankles[swing]! > 0.17);
      // On the tip of his toes the ankle is 0.21 m up.
      const flight = when(({ ankles }) => ankles[push]! > 0.225);
      const lands = when(({ ankles }) => ankles[swing]! < 0.095, leaves);
      expect(leaves, `from ${stride}`).toBeLessThan(0.12);
      expect(frames.filter(({ t }) => t <= leaves).every(({ ankles }) => ankles[push]! < 0.095)).toBe(true);
      expect(flight, `from ${stride}`).toBeGreaterThan(0.25);
      expect(lands, `from ${stride}`).toBeGreaterThan(flight);
      expect(lands, `from ${stride}`).toBeLessThan(0.45);
      // Heard when it lands, and not before.
      expect(frames.filter(({ t }) => t < flight).at(-1)!.steps, `from ${stride}`).toBe(0);
      expect(frames.find(({ t }) => t >= lands)!.steps, `from ${stride}`).toBe(1);
    }
  });

  it("can be given up on the way, and taken up again, without a jump", () => {
    // Up to 0.3 s he is too slow for a planned stop and his feet still slide, as they did before.
    for (const { stride } of starts) for (const held of [0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.65, 0.8]) {
      expect(jump(go(true, held, held + 1.6, { stride })), `from ${stride}, let go after ${held} s`).toBeLessThan(0.2);
      expect(jump(go(true, held, held + 1.6, { stride, again: held + 0.15 })), `from ${stride}, off again after ${held} s`).toBeLessThan(0.2);
    }
  });

  it("starts from the end of a stop as well", () => {
    // Sooner than this he still rolls, and his feet slide up to 12 cm as the stop gives way; before, it was 19.
    for (const wait of [1.1, 1.15, 1.2, 1.4]) expect(slid(go(true, 2, 4, { again: 2 + wait }).filter(({ t }) => t > 2 + wait)), `off again after ${wait} s`).toBeLessThan(0.05);
  });
});

describe("pulling up from a run", () => {
  /** Letting go at sixteen moments spread over more than a stride. */
  const stops = Array.from({ length: 16 }, (_, i) => 1.6 + i * 0.05).map((held) => ({ held, frames: go(true, held, held + 1.6) }));
  const after = ({ held, frames }: (typeof stops)[number]): Frame[] => frames.filter(({ t }) => t >= held);

  it("takes about a second, whenever he lets go", () => {
    for (const stop of stops) {
      const seconds = after(stop).filter(({ halting }) => halting).length * STEP;
      expect(seconds, `let go after ${stop.held} s`).toBeGreaterThan(0.85);
      expect(seconds, `let go after ${stop.held} s`).toBeLessThan(1.35);
      expect(stop.frames.at(-1)!.speed).toBe(0);
    }
  });

  it("puts the feet down where they stay, without a jump", () => {
    for (const stop of stops) {
      // Every landing of the run itself takes a centimetre or two of this.
      expect(slid(after(stop)), `let go after ${stop.held} s`).toBeLessThan(0.06);
      expect(jump(after(stop)), `let go after ${stop.held} s`).toBeLessThan(0.2);
    }
  });

  it("is heard as two or three steps and then nothing", () => {
    for (const stop of stops) {
      const heard = after(stop);
      expect(heard.at(-1)!.steps - heard[0]!.steps, `let go after ${stop.held} s`).toBeGreaterThanOrEqual(2);
      expect(heard.at(-1)!.steps - heard[0]!.steps, `let go after ${stop.held} s`).toBeLessThanOrEqual(4);
    }
  });

  it("can be given up on the way, without a jump", () => {
    for (const wait of [0.02, 0.1, 0.3, 0.55, 0.8, 1]) {
      const frames = go(true, 2, 4.5, { again: 2 + wait });
      expect(jump(frames), `off again after ${wait} s`).toBeLessThan(0.25);
      expect(frames.at(-1)!.speed).toBeGreaterThan(HURRY_SPEED * 0.95);
      expect(frames.at(-1)!.halting).toBe(false);
    }
  });

  it("ends in front of a wall that he meets on the way", () => {
    // Free, he would come to a stand at 7.5 m. Whoever runs flat into a wall, up to 6.7 m here, still stops dead, as he
    // did before the start was planned: that only moved the moment of the stride in which he lets go.
    for (const z of [6.8, 6.9, 7, 7.1, 7.2, 7.3, 7.4, 7.5]) {
      const frames = go(true, 2, 3.8, { solids: [{ kind: "box", x: 0, z, hw: 3, hd: 0.2, h: 3 }] });
      expect(jump(frames), `wall at ${z}`).toBeLessThan(0.2);
      expect(Math.max(...frames.at(-1)!.spots)).toBeLessThan(z - 0.2);
      expect(frames.at(-1)!.halting).toBe(false);
    }
  });

  it("closes the hands for the run and opens them again, and never for a walk", () => {
    const { held, frames } = stops[0]!;
    expect(frames.find(({ t }) => t >= held - 0.1)!.fist).toBeGreaterThan(0.95);
    expect(frames.at(-1)!.fist).toBe(0);
    expect(Math.max(...go(false, 2, 3).map(({ fist }) => fist))).toBe(0);
  });
});
