import { Matrix4, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { near, STEP, TUNE, type V3 } from "../../src/arena/fight";
import { createRig, type HandPlace, pose } from "../../src/ui/campaign/town/pose";
import { BONES, type Bone, JOINT } from "../../src/ui/campaign/town/skeleton";
import { createSprintGait, sprintCarry } from "./sprint";

type TestedWeapon = "lamplighter" | "crescent" | "telescope";

const SUPPORTS: Readonly<Record<TestedWeapon, V3 | null>> = {
  lamplighter: null,
  crescent: [-0.005, 0.2, -0.012],
  telescope: [0.01, 0.22, -0.012],
};

const AIM_HANDS: Readonly<Record<TestedWeapon, Record<1 | -1, HandPlace>>> = {
  lamplighter: {
    [-1]: { at: [-0.06, 1.42, 0.47], fingers: [0, 0, 1], palm: [1, 0, 0] },
    1: { at: [0.045, 1.375, 0.47], fingers: [-0.45, 0, 0.9], palm: [-0.9, -0.1, -0.42] },
  },
  crescent: {
    [-1]: { at: [-0.11, 1.37, 0.27], fingers: [0, 0, 1], palm: [1, 0, 0] },
    1: { at: [-0.02, 1.35, 0.52], fingers: [-0.62, 0, 0.78], palm: [-0.25, 0.94, 0] },
  },
  telescope: {
    [-1]: { at: [-0.11, 1.38, 0.3], fingers: [0, 0, 1], palm: [1, 0, 0] },
    1: { at: [-0.02, 1.37, 0.57], fingers: [-0.62, 0, 0.78], palm: [-0.25, 0.94, 0] },
  },
};

const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const mixed = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const between = (a: HandPlace, b: HandPlace, k: number): HandPlace => {
  const wa = a.weight ?? 1;
  const wb = b.weight ?? 1;
  if (wa === 0 && wb === 0) return a;
  if (wb === 0) return { ...a, weight: mix(wa, 0, k) };
  if (wa === 0) return { ...b, weight: mix(0, wb, k) };
  return { at: mixed(a.at, b.at, k), fingers: mixed(a.fingers, b.fingers, k), palm: mixed(a.palm, b.palm, k), weight: mix(wa, wb, k) };
};

const ARM_MAX =
  Math.hypot(JOINT.elbow[0] - JOINT.shoulder[0], JOINT.elbow[1] - JOINT.shoulder[1], JOINT.elbow[2] - JOINT.shoulder[2]) +
  Math.hypot(JOINT.wrist[0] - JOINT.elbow[0], JOINT.wrist[1] - JOINT.elbow[1], JOINT.wrist[2] - JOINT.elbow[2]);

interface Sample {
  t: number;
  z: number;
  speed: number;
  blend: number;
  halting: boolean;
  launching: boolean;
  landed: boolean;
  ankles: [number, number];
  lean: number;
  hipY: number;
  soles: Vector3[][];
  points: Vector3[];
  wristL: Vector3;
  wristR: Vector3;
  shoulderL: Vector3;
  shoulderR: Vector3;
  heldR: Matrix4;
}

const SOLES = (["footL", "footR"] as const).map((bone, i) => ({
  bone,
  points: [-0.07, 0.135].map((z) => new Vector3(i ? -JOINT.ankle[0] : JOINT.ankle[0], 0, JOINT.ankle[2] + z)),
}));

function pointOn(bones: Float32Array, bone: Bone, local: readonly [number, number, number]): Vector3 {
  const m = new Matrix4().fromArray(bones, BONES.indexOf(bone) * 16);
  return new Vector3(local[0], local[1], local[2]).applyMatrix4(m);
}

/** Simulates a shooter hero accelerating, sprinting, and transitioning (stopping, aiming, or dropping to jog). */
function simulate(
  weapon: TestedWeapon,
  seconds: number,
  plan: (t: number) => { sprinting: boolean; targetSpeed: number; aiming?: boolean; firing?: boolean; dodging?: boolean },
): Sample[] {
  const rig = createRig();
  const gait = createSprintGait();
  let speed = 0;
  let z = 0;
  const frames: Sample[] = [];
  const count = Math.round(seconds / STEP);

  for (let i = 0; i < count; i++) {
    const t = i * STEP;
    const cmd = plan(t);
    const quick = cmd.sprinting && speed < cmd.targetSpeed ? TUNE.hero.sprintQuick : TUNE.hero.quick;
    speed = near(speed, cmd.targetSpeed, quick, STEP);
    if (cmd.targetSpeed === 0 && speed < 0.02) speed = 0;
    z += speed * STEP;

    const frame = gait.update({
      sprinting: cmd.sprinting,
      speed,
      back: false,
      dodging: Boolean(cmd.dodging),
      aiming: Boolean(cmd.aiming),
      firing: Boolean(cmd.firing),
      reloading: false,
      casting: false,
      diving: false,
      staring: false,
      dt: STEP,
    });

    const carry = sprintCarry(weapon, frame.stride, SUPPORTS[weapon]);
    const aim = AIM_HANDS[weapon];
    const handL = frame.blend > 0 ? between(aim[1], carry[1], frame.blend) : aim[1];
    const handR = frame.blend > 0 ? between(aim[-1], carry[-1], frame.blend) : aim[-1];

    pose(
      rig,
      { x: 0, y: 0, z, heading: 0, scale: 1 },
      {
        time: t,
        speed: frame.poseSpeed,
        stride: frame.stride,
        surge: frame.surge,
        ...(frame.launch && { launch: frame.launch }),
        ...(frame.halt && { halt: frame.halt }),
        rest: "act",
        hands: { 1: handL, [-1]: handR },
        look: { yaw: 0, nod: 0 },
        talking: 0,
        bow: 0.09 * frame.blend - 0.04 * (1 - frame.blend),
      },
    );

    const hips = pointOn(rig.bones, "hips", JOINT.hips);
    const neck = pointOn(rig.bones, "head", JOINT.neck);
    const wristL = pointOn(rig.bones, "handL", JOINT.wrist);
    const wristR = pointOn(rig.bones, "handR", [-JOINT.wrist[0], JOINT.wrist[1], JOINT.wrist[2]]);
    const shoulderL = pointOn(rig.bones, "armL", JOINT.shoulder);
    const shoulderR = pointOn(rig.bones, "armR", [-JOINT.shoulder[0], JOINT.shoulder[1], JOINT.shoulder[2]]);
    const ankleL = new Vector3().fromArray(rig.legs, 6);
    const ankleR = new Vector3().fromArray(rig.legs, 15);
    const soles = SOLES.map(({ bone, points }) => {
      const m = new Matrix4().fromArray(rig.bones, BONES.indexOf(bone) * 16);
      return points.map((p) => p.clone().applyMatrix4(m));
    });
    const heldR = new Matrix4().fromArray(rig.bones, BONES.indexOf("heldR") * 16);

    frames.push({
      t,
      z,
      speed,
      blend: frame.blend,
      halting: frame.halting,
      launching: Boolean(frame.launch),
      landed: frame.landed,
      ankles: [ankleL.y, ankleR.y],
      lean: neck.z - hips.z,
      hipY: hips.y,
      soles,
      // Body-local tracking points for continuity checks.
      points: [hips, neck, ankleL, ankleR, wristL, wristR].map((p) => new Vector3(p.x, p.y, p.z - z)),
      wristL: new Vector3(wristL.x, wristL.y, wristL.z - z),
      wristR: new Vector3(wristR.x, wristR.y, wristR.z - z),
      shoulderL: new Vector3(shoulderL.x, shoulderL.y, shoulderL.z - z),
      shoulderR: new Vector3(shoulderR.x, shoulderR.y, shoulderR.z - z),
      heldR,
    });
  }
  return frames;
}

const maxJump = (frames: Sample[]): number =>
  Math.max(...frames.slice(1).flatMap((f, i) => f.points.map((p, k) => p.distanceTo(frames[i]!.points[k]!))));

const totalSlide = (frames: Sample[]): number =>
  frames.slice(1).reduce((sum, { soles }, i) => sum + soles.reduce((all, foot, k) => {
    const moved = foot.flatMap((pt, end) => {
      const prev = frames[i]!.soles[k]![end]!;
      return Math.max(pt.y, prev.y) < 0.012 ? [Math.hypot(pt.x - prev.x, pt.z - prev.z)] : [];
    });
    return all + (moved.length > 0 ? Math.min(...moved) : 0);
  }, 0), 0);

describe("shooter sprint gait & carry animation", () => {
  it("reuses the campaign run gait: launch push-off, flight phase, hip bounce, planted steps, forward lean and halt braking", () => {
    const frames = simulate("lamplighter", 3.6, (t) =>
      t < 2.0 ? { sprinting: true, targetSpeed: TUNE.hero.sprint } : { sprinting: false, targetSpeed: 0 },
    );
    const steady = frames.filter(({ t }) => t >= 0.8 && t < 1.9);
    const stop = frames.filter(({ t }) => t >= 2.0);

    // Campaign launch and halt both engage.
    expect(frames.some(({ launching }) => launching)).toBe(true);
    expect(stop.some(({ halting }) => halting)).toBe(true);

    // True running flight phase: both feet clear of ground at peak swing.
    expect(steady.some(({ ankles }) => Math.min(ankles[0], ankles[1]) > 0.16)).toBe(true);

    // Measurable hip bounce from RUN_DROP.
    const hipYs = steady.map(({ hipY }) => hipY);
    expect(Math.max(...hipYs) - Math.min(...hipYs)).toBeGreaterThan(0.04);

    // Forward sprint lean clearly exceeds upright aiming jog lean.
    const aimedJog = simulate("lamplighter", 1.5, () => ({ sprinting: false, targetSpeed: TUNE.hero.aimed, aiming: true }));
    const sprintLean = steady.reduce((s, f) => s + f.lean, 0) / steady.length;
    const aimLean = aimedJog.slice(30).reduce((s, f) => s + f.lean, 0) / (aimedJog.length - 30);
    expect(sprintLean).toBeGreaterThan(aimLean + 0.06);

    // Footfalls fire cleanly during sprint (roughly 4-5 steps/s at 6.8 m/s).
    const sprintSteps = steady.filter(({ landed }) => landed).length;
    expect(sprintSteps).toBeGreaterThanOrEqual(4);
    expect(sprintSteps).toBeLessThanOrEqual(7);

    // Soles stay above ground and planted feet stay anchored (< 3 cm average slide per footfall across 6.8 m/s sprint).
    for (const f of frames) {
      for (const pt of f.soles.flat()) expect(pt.y, `sole at ${f.t.toFixed(2)}s`).toBeGreaterThan(-0.015);
    }
    expect(totalSlide(steady) / Math.max(1, sprintSteps)).toBeLessThan(0.03);

    // Smooth continuity across launch -> steady sprint -> halt -> stand.
    expect(maxJump(frames)).toBeLessThan(0.22);
  });

  it("transitions smoothly from sprint into aiming, firing, and combat jog without jumps or false halts", () => {
    const toAim = simulate("crescent", 2.0, (t) =>
      t < 1.0 ? { sprinting: true, targetSpeed: TUNE.hero.sprint } : { sprinting: false, targetSpeed: TUNE.hero.aimed, aiming: true },
    );
    expect(maxJump(toAim)).toBeLessThan(0.22);
    expect(toAim.filter(({ t }) => t >= 1.0).some(({ halting }) => halting)).toBe(false);
    expect(toAim.at(-1)!.blend).toBe(0);

    const toJog = simulate("telescope", 2.0, (t) =>
      t < 1.0 ? { sprinting: true, targetSpeed: TUNE.hero.sprint } : { sprinting: false, targetSpeed: TUNE.hero.run },
    );
    expect(maxJump(toJog)).toBeLessThan(0.22);
    expect(toJog.filter(({ t }) => t >= 1.0).some(({ halting }) => halting)).toBe(false);
  });

  it.each(["lamplighter", "crescent", "telescope"] as const)("keeps %s cleanly carried with valid arm reach and no torso clipping", (weapon) => {
    const frames = simulate(weapon, 1.8, () => ({ sprinting: true, targetSpeed: TUNE.hero.sprint }));
    const steady = frames.filter(({ t }) => t >= 0.7);
    const support = SUPPORTS[weapon];

    for (const f of steady) {
      // Arms never over-extend beyond natural length.
      expect(f.wristR.distanceTo(f.shoulderR)).toBeLessThan(ARM_MAX + 0.01);
      expect(f.wristL.distanceTo(f.shoulderL)).toBeLessThan(ARM_MAX + 0.01);
      // Right wrist stays clear of chest/hips in front-right carry zone.
      expect(f.wristR.z).toBeGreaterThan(0.05);
      expect(f.wristR.y).toBeGreaterThan(0.85);
      expect(f.wristR.y).toBeLessThan(1.38);

      if (support) {
        // Two-handed carry: left wrist stays right beside the weapon's forend support point on every stride frame.
        const forendWorld = new Vector3(support[0], support[1], support[2]).applyMatrix4(f.heldR);
        const forendLocal = new Vector3(forendWorld.x, forendWorld.y, forendWorld.z - f.z);
        expect(f.wristL.distanceTo(forendLocal)).toBeLessThan(0.16);
        // Left wrist stays in front of the torso (no chest clipping).
        expect(f.wristL.z).toBeGreaterThan(0.12);
      }
    }

    if (!support) {
      // One-handed lamplighter releases the left arm to the campaign RUN_ARM swing (substantial fore/aft pump).
      const leftZs = steady.map(({ wristL }) => wristL.z);
      expect(Math.max(...leftZs) - Math.min(...leftZs)).toBeGreaterThan(0.25);
    }
  });
});
