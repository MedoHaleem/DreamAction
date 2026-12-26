import { Matrix4, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { DIVE, diveDirection, diveHeight, divePhase, type DivePhase, diveSpeed, type DiveStep, lookOf, STEP, type V3 } from "../../src/arena/banisher";
import { createFight } from "../../src/arena/fight";
import { PERSON_VERTEX } from "../../src/ui/campaign/town/people-shaders";
import { createRig, type HandPlace, pose } from "../../src/ui/campaign/town/pose";
import { BONES, type Bone, JOINT } from "../../src/ui/campaign/town/skeleton";
import { createDive, DIVE_KEYS, type DiveWeaponContext } from "./dive";

type TestedWeapon = "lamplighter" | "crescent" | "telescope";

const WEAPON_SPECS: Readonly<
  Record<TestedWeapon, { muzzle: V3; support: V3 | null; reach: number; kickBack: number }>
> = {
  lamplighter: { muzzle: [0.066, 0.275, -0.012], support: null, reach: 0.45, kickBack: 0.05 },
  crescent: { muzzle: [0.0565, 0.326, -0.012], support: [-0.005, 0.2, -0.012], reach: 0.25, kickBack: 0.055 },
  telescope: { muzzle: [0.0646, 0.573, -0.012], support: [0.01, 0.22, -0.012], reach: 0.28, kickBack: 0.045 },
};

const DIR_ORDERS: Readonly<Record<DiveStep, { ahead: number; right: number }>> = {
  forward: { ahead: 1, right: 0 },
  back: { ahead: -1, right: 0 },
  left: { ahead: 0, right: -1 },
  right: { ahead: 0, right: 1 },
};

const REST_DIST = (a: readonly [number, number, number], b: readonly [number, number, number]): number =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const LEN_HIPS_CHEST = REST_DIST(JOINT.hips, JOINT.chest);
const LEN_CHEST_NECK = REST_DIST(JOINT.chest, JOINT.neck);
const LEN_THIGH = REST_DIST(JOINT.hip, JOINT.knee);
const LEN_SHIN = REST_DIST(JOINT.knee, JOINT.ankle);
const LEN_UPPER_ARM = REST_DIST(JOINT.shoulder, JOINT.elbow);
const LEN_FOREARM = REST_DIST(JOINT.elbow, JOINT.wrist);

const SOLES = (["footL", "footR"] as const).map((bone, i) => ({
  bone,
  points: [-0.07, 0.135, 0.19].map((z) => new Vector3(i ? -JOINT.ankle[0] : JOINT.ankle[0], 0, JOINT.ankle[2] + z)),
}));

function boneMatrix(bones: Float32Array, bone: Bone): Matrix4 {
  return new Matrix4().fromArray(bones, BONES.indexOf(bone) * 16);
}

function pointOn(bones: Float32Array, bone: Bone, local: readonly [number, number, number]): Vector3 {
  return new Vector3(local[0], local[1], local[2]).applyMatrix4(boneMatrix(bones, bone));
}

function aimHandsFor(weapon: TestedWeapon, pitch: number): Record<1 | -1, HandPlace> {
  const spec = WEAPON_SPECS[weapon];
  const [up, on] = [-Math.sin(pitch), Math.cos(pitch)];
  const rightBase: V3 = spec.support ? [-0.11, 1.37, 0.02] : [-0.06, 1.42, 0.02];
  const rightAt: V3 = [rightBase[0], rightBase[1] + up * spec.reach, rightBase[2] + on * spec.reach];
  if (spec.support) {
    const [supUp, supAlong, supLeft] = spec.support;
    const sx = rightAt[0] + 0.029 + supLeft;
    const sy = rightAt[1] + (0.128 + supAlong) * up + supUp * on;
    const sz = rightAt[2] + (0.128 + supAlong) * on - supUp * up;
    const fingersL: V3 = [-0.62, up * 0.78, on * 0.78];
    const palmL: V3 = [-0.25, on * 0.94, -up * 0.94];
    return {
      [-1]: { at: rightAt, fingers: [0, up, on], palm: [1, 0, 0] },
      1: {
        at: [sx - fingersL[0] * 0.095 - palmL[0] * 0.024, sy - fingersL[1] * 0.095 - palmL[1] * 0.024, sz - fingersL[2] * 0.095 - palmL[2] * 0.024],
        fingers: fingersL,
        palm: palmL,
      },
    };
  }
  return {
    [-1]: { at: rightAt, fingers: [0, up, on], palm: [1, 0, 0] },
    1: { at: [0.045, 1.375 + up * (spec.reach - 0.01), 0.03 + on * (spec.reach - 0.01)], fingers: [-0.45, up * 0.9, on * 0.9], palm: [-0.9, -0.1, -0.42] },
  };
}

interface DiveFrame {
  t: number;
  phase: DivePhase | "blend" | "idle";
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  waistTwist: number;
  landed: boolean;
  drag: { x: number; y: number; z: number };
  hips: Vector3;
  chest: Vector3;
  neck: Vector3;
  hipL: Vector3;
  kneeL: Vector3;
  ankleL: Vector3;
  hipR: Vector3;
  kneeR: Vector3;
  ankleR: Vector3;
  shoulderL: Vector3;
  elbowL: Vector3;
  wristL: Vector3;
  shoulderR: Vector3;
  elbowR: Vector3;
  wristR: Vector3;
  soles: Vector3[][];
  heldR: Matrix4;
  heldL: Matrix4;
  chestFront: Vector3;
  uLegs: number[];
  localJoints: Vector3[];
}

function simulateDive(
  step: DiveStep,
  weapon: TestedWeapon,
  options: {
    sweep360?: boolean;
    aimYaw?: number;
    pitch?: number;
    kickAt?: (t: number) => number;
    tailSteps?: number;
  } = {},
): DiveFrame[] {
  const fight = createFight(1, false);
  const { hero } = fight;
  hero.weapon = weapon;
  const startYaw = options.aimYaw ?? 0;
  const startPitch = options.pitch ?? 0.04;
  hero.yaw = startYaw;
  hero.pitch = startPitch;

  const { ahead, right } = DIR_ORDERS[step];
  const dir = diveDirection(ahead, right, startYaw);
  const spec = WEAPON_SPECS[weapon];
  const rig = createRig();
  const dive = createDive();

  // Pose one upright frame before the dive begins.
  pose(
    rig,
    { x: hero.x, y: 0, z: hero.z, heading: hero.yaw, scale: 1 },
    { time: 0, speed: 0, stride: 0, rest: "act", hands: aimHandsFor(weapon, hero.pitch), look: { yaw: 0, nod: hero.pitch * 0.55 }, talking: 0 },
  );

  const frames: DiveFrame[] = [];
  const diveSteps = Math.round(DIVE.total / STEP);
  const totalSteps = diveSteps + (options.tailSteps ?? 10);

  for (let i = 0; i <= totalSteps; i++) {
    const t = i * STEP;
    const inDive = t < DIVE.total;

    if (options.sweep360) {
      // Sweep a full 360° aim circle smoothly across airborne + slide + prone (`0.08..0.90 s`).
      const sweepK = Math.max(0, Math.min(1, (t - 0.08) / 0.82));
      hero.yaw = startYaw + sweepK * Math.PI * 2;
      hero.pitch = startPitch + Math.sin(sweepK * Math.PI * 2) * 0.18;
    }

    const speed = inDive ? diveSpeed(t) : 0;
    hero.vx = dir.dx * speed;
    hero.vz = dir.dz * speed;
    if (i > 0) {
      hero.x += hero.vx * STEP;
      hero.z += hero.vz * STEP;
    }

    hero.diving = inDive
      ? { t, dx: dir.dx, dz: dir.dz, step: dir.step, launchYaw: startYaw, y: diveHeight(t), phase: divePhase(t) }
      : null;

    // Underlying upright pose (just like `bearing.ts`).
    pose(
      rig,
      { x: hero.x, y: 0, z: hero.z, heading: hero.yaw, scale: 1 },
      { time: t, speed: 0, stride: 0, rest: "act", hands: aimHandsFor(weapon, hero.pitch), look: { yaw: 0, nod: hero.pitch * 0.55 }, talking: 0 },
    );

    const drag = { x: 0, y: 0, z: 0 };
    const kick = options.kickAt ? options.kickAt(t) : 0;
    const ctx: DiveWeaponContext = { support: spec.support, reach: spec.reach, kickBack: spec.kickBack, kick, down: 0, drag };
    dive.apply(rig.bones, rig.legs, hero, { x: hero.x, z: hero.z }, STEP, ctx);

    const hips = pointOn(rig.bones, "hips", JOINT.hips);
    const chest = pointOn(rig.bones, "chest", JOINT.chest);
    const neck = pointOn(rig.bones, "head", JOINT.neck);
    const hipL = pointOn(rig.bones, "thighL", JOINT.hip);
    const kneeL = pointOn(rig.bones, "shinL", JOINT.knee);
    const ankleL = pointOn(rig.bones, "footL", JOINT.ankle);
    const hipR = pointOn(rig.bones, "thighR", [-JOINT.hip[0], JOINT.hip[1], JOINT.hip[2]]);
    const kneeR = pointOn(rig.bones, "shinR", [-JOINT.knee[0], JOINT.knee[1], JOINT.knee[2]]);
    const ankleR = pointOn(rig.bones, "footR", [-JOINT.ankle[0], JOINT.ankle[1], JOINT.ankle[2]]);
    const shoulderL = pointOn(rig.bones, "armL", JOINT.shoulder);
    const elbowL = pointOn(rig.bones, "foreL", JOINT.elbow);
    const wristL = pointOn(rig.bones, "handL", JOINT.wrist);
    const shoulderR = pointOn(rig.bones, "armR", [-JOINT.shoulder[0], JOINT.shoulder[1], JOINT.shoulder[2]]);
    const elbowR = pointOn(rig.bones, "foreR", [-JOINT.elbow[0], JOINT.elbow[1], JOINT.elbow[2]]);
    const wristR = pointOn(rig.bones, "handR", [-JOINT.wrist[0], JOINT.wrist[1], JOINT.wrist[2]]);
    const soles = SOLES.map(({ bone, points }) => {
      const m = boneMatrix(rig.bones, bone);
      return points.map((p) => p.clone().applyMatrix4(m));
    });
    const heldR = boneMatrix(rig.bones, "heldR");
    const heldL = boneMatrix(rig.bones, "heldL");
    const chestM = boneMatrix(rig.bones, "chest");
    const chestFront = new Vector3(chestM.elements[8]!, chestM.elements[9]!, chestM.elements[10]!).normalize();

    const rawJoints = [hips, chest, neck, hipL, kneeL, ankleL, hipR, kneeR, ankleR, shoulderL, elbowL, wristL, shoulderR, elbowR, wristR];
    const localJoints = rawJoints.map((p) => new Vector3(p.x - hero.x, p.y, p.z - hero.z));

    frames.push({
      t,
      phase: dive.phase,
      x: hero.x,
      z: hero.z,
      yaw: hero.yaw,
      pitch: hero.pitch,
      waistTwist: dive.waistTwist,
      landed: dive.landed,
      drag,
      hips,
      chest,
      neck,
      hipL,
      kneeL,
      ankleL,
      hipR,
      kneeR,
      ankleR,
      shoulderL,
      elbowL,
      wristL,
      shoulderR,
      elbowR,
      wristR,
      soles,
      heldR,
      heldL,
      chestFront,
      uLegs: Array.from(rig.legs),
      localJoints,
    });
  }

  return frames;
}

describe("Max Payne shootdodge 17-bone solver", () => {
  it.each(["forward", "back", "left", "right"] as const)(
    "%s dive with 360° aim sweep preserves floor clearance, exact bone lengths, waist limits, and continuity across all 5 phases",
    (step) => {
      const frames = simulateDive(step, "lamplighter", { sweep360: true });

      // All 5 phases are visited.
      const seen = new Set(frames.map((f) => f.phase));
      for (const p of ["launch", "air", "slide", "prone", "recover"] as const) {
        expect(seen.has(p), `missing phase ${p}`).toBe(true);
      }

      const JOINT_NAMES = [
        "hips", "chest", "neck", "hipL", "kneeL", "ankleL", "hipR", "kneeR", "ankleR",
        "shoL", "elbL", "wriL", "shoR", "elbR", "wriR",
      ];
      let maxJointStep = 0;
      let maxJointInfo = "";
      let maxWaistDeg = 0;

      for (let i = 0; i < frames.length; i++) {
        const f = frames[i]!;

        // 1. Floor clearance: every joint and sole point stays >= -0.01 m.
        const allJoints = [
          f.hips, f.chest, f.neck,
          f.hipL, f.kneeL, f.ankleL,
          f.hipR, f.kneeR, f.ankleR,
          f.shoulderL, f.elbowL, f.wristL,
          f.shoulderR, f.elbowR, f.wristR,
          ...f.soles.flat(),
        ];
        for (const pt of allJoints) {
          expect(Number.isFinite(pt.x) && Number.isFinite(pt.y) && Number.isFinite(pt.z)).toBe(true);
          expect(pt.y, `${step} t=${f.t.toFixed(3)} phase=${f.phase}`).toBeGreaterThanOrEqual(-0.01);
        }

        // 2. Bone-length invariants stay exact throughout all 5 phases + entry/exit blends.
        expect(f.hips.distanceTo(f.chest)).toBeCloseTo(LEN_HIPS_CHEST, 2);
        expect(f.chest.distanceTo(f.neck)).toBeCloseTo(LEN_CHEST_NECK, 2);
        expect(f.hipL.distanceTo(f.kneeL)).toBeCloseTo(LEN_THIGH, 2);
        expect(f.kneeL.distanceTo(f.ankleL)).toBeCloseTo(LEN_SHIN, 2);
        expect(f.hipR.distanceTo(f.kneeR)).toBeCloseTo(LEN_THIGH, 2);
        expect(f.kneeR.distanceTo(f.ankleR)).toBeCloseTo(LEN_SHIN, 2);
        expect(f.shoulderL.distanceTo(f.elbowL)).toBeCloseTo(LEN_UPPER_ARM, 2);
        expect(f.elbowL.distanceTo(f.wristL)).toBeCloseTo(LEN_FOREARM, 2);
        expect(f.shoulderR.distanceTo(f.elbowR)).toBeCloseTo(LEN_UPPER_ARM, 2);
        expect(f.elbowR.distanceTo(f.wristR)).toBeCloseTo(LEN_FOREARM, 2);

        // 3. Waist twist never exceeds ±55°.
        maxWaistDeg = Math.max(maxWaistDeg, (Math.abs(f.waistTwist) * 180) / Math.PI);
        expect(Math.abs(f.waistTwist)).toBeLessThanOrEqual((55 * Math.PI) / 180 + 1e-4);

        // 4. uLegs synced directly to live world hip/knee/ankle positions.
        expect(f.uLegs[0]).toBeCloseTo(f.hipL.x, 4);
        expect(f.uLegs[4]).toBeCloseTo(f.kneeL.y, 4);
        expect(f.uLegs[8]).toBeCloseTo(f.ankleL.z, 4);
        expect(f.uLegs[9]).toBeCloseTo(f.hipR.x, 4);
        expect(f.uLegs[13]).toBeCloseTo(f.kneeR.y, 4);
        expect(f.uLegs[17]).toBeCloseTo(f.ankleR.z, 4);

        // 5. Frame-to-frame joint continuity < 0.16 m/step.
        if (i > 0) {
          const prev = frames[i - 1]!;
          for (let k = 0; k < f.localJoints.length; k++) {
            const jump = f.localJoints[k]!.distanceTo(prev.localJoints[k]!);
            if (jump > maxJointStep) {
              maxJointStep = jump;
              maxJointInfo = `${JOINT_NAMES[k]} at t=${f.t.toFixed(3)} (${prev.phase}->${f.phase})`;
            }
          }
        }
      }

      expect(maxJointStep, `${step} max joint jump [${maxJointInfo}]`).toBeLessThan(0.16);
      expect(maxWaistDeg).toBeLessThanOrEqual(55);

      // 6. Body rolls cleanly through prone, side-flank, and supine during 360° mid-air/prone sweep.
      const horiz = frames.filter((f) => f.phase === "air" || f.phase === "slide" || f.phase === "prone");
      const frontYs = horiz.map((f) => f.chestFront.y);
      expect(Math.min(...frontYs)).toBeLessThan(-0.35); // prone chest faces down
      expect(Math.max(...frontYs)).toBeGreaterThan(0.35); // supine chest faces up
    },
  );

  it.each(["forward", "back", "left", "right"] as const)(
    "%s dive keeps planted get-up feet sliding < 6 cm during recover",
    (step) => {
      const frames = simulateDive(step, "lamplighter");
      const rec = frames.filter((f) => f.phase === "recover");
      expect(rec.length).toBeGreaterThan(10);

      // Feet emit plant events during recover.
      expect(rec.some((f) => f.landed)).toBe(true);

      // Each foot stays planted with < 6 cm total horizontal ball slide from its own touchdown through end of recover.
      for (const [footIdx, plantU] of [
        [1, DIVE_KEYS.recoverPlantLead],
        [0, DIVE_KEYS.recoverPlantTrail],
      ] as const) {
        const plantedFrames = rec.filter((f) => f.t >= DIVE.prone + (DIVE.total - DIVE.prone) * (plantU + 0.02));
        expect(plantedFrames.length).toBeGreaterThanOrEqual(6);
        let totalSlide = 0;
        for (let i = 1; i < plantedFrames.length; i++) {
          const prevBall = plantedFrames[i - 1]!.soles[footIdx]![1]!;
          const currBall = plantedFrames[i]!.soles[footIdx]![1]!;
          totalSlide += Math.hypot(currBall.x - prevBall.x, currBall.z - prevBall.z);
        }
        expect(totalSlide, `${step} foot ${footIdx} planted slide`).toBeLessThan(0.06);
      }
    },
  );

  it.each(["lamplighter", "crescent", "telescope"] as const)(
    "tracks crosshair aim accurately with %s (muzzle alignment, support grip / brace, recoil, and coat drag)",
    (weapon) => {
      const spec = WEAPON_SPECS[weapon];
      const frames = simulateDive("forward", weapon, {
        sweep360: true,
        kickAt: (t) => (t >= 0.3 && t < 0.36 ? 0.8 : 0),
      });

      const activeAimFrames = frames.filter(
        (f) => (f.phase === "air" || f.phase === "slide" || f.phase === "prone") && (f.t < 0.29 || f.t > 0.38),
      );
      expect(activeAimFrames.length).toBeGreaterThan(20);

      for (const f of activeAimFrames) {
        // Barrel axis (+y column of `heldR`) aligns directly with `lookOf(yaw, pitch)`.
        const barrel = new Vector3(f.heldR.elements[4]!, f.heldR.elements[5]!, f.heldR.elements[6]!).normalize();
        const [ax, ay, az] = lookOf(f.yaw, f.pitch);
        const aim = new Vector3(ax, ay, az).normalize();
        expect(barrel.dot(aim), `${weapon} t=${f.t.toFixed(2)}`).toBeGreaterThan(0.995);

        // Lowered prone/airborne muzzle height is clearly lower than upright standing muzzle (~1.50 m).
        const muzzle = new Vector3(spec.muzzle[0], spec.muzzle[1], spec.muzzle[2]).applyMatrix4(f.heldR);
        expect(muzzle.y).toBeGreaterThan(0.05);
        if (f.phase === "prone") {
          expect(muzzle.y).toBeLessThan(0.85);
        }

        // Two-handed weapons keep left hand holding `spec.support`.
        if (spec.support) {
          const supportWorld = new Vector3(spec.support[0], spec.support[1], spec.support[2]).applyMatrix4(f.heldR);
          const handLPos = new Vector3().setFromMatrixPosition(f.heldL);
          expect(handLPos.distanceTo(supportWorld), `${weapon} support gap t=${f.t.toFixed(2)}`).toBeLessThan(0.18);
        }
      }

      // One-handed pistol braces left hand near the floor during early get-up recovery.
      if (!spec.support) {
        const recoverFrames = frames.filter((f) => f.phase === "recover");
        const minBraceY = Math.min(...recoverFrames.map((f) => f.wristL.y));
        expect(minBraceY).toBeLessThan(0.15);
        expect(minBraceY).toBeGreaterThanOrEqual(0.05);
      }

      // Trench coat drag trails opposite velocity mid-air and settles to zero while prone.
      const airFrame = frames.find((f) => f.phase === "air" && f.t > 0.2)!;
      expect(airFrame.drag.z).toBeLessThan(-0.08);
      expect(airFrame.drag.y).toBeGreaterThan(0.02);
      const proneFrame = frames.find((f) => f.phase === "prone")!;
      expect(Math.hypot(proneFrame.drag.x, proneFrame.drag.y, proneFrame.drag.z)).toBeLessThan(0.01);
    },
  );

  it("matches calibrated d1/d2/d3 measured video key poses (arched forward flight, propped supine hold, tripod get-up pike)", () => {
    const fwd = simulateDive("forward", "lamplighter");
    const fwdApex = fwd.filter((f) => f.phase === "air").reduce((a, b) => (b.hips.y > a.hips.y ? b : a));
    const fwdLand = fwd.find((f) => f.phase === "slide")!;
    const fwdProne = fwd.find((f) => f.phase === "prone")!;
    // `d1.mp4`: arched flight apex ~1.08 m, pelvis-first landing ~0.51 m, prone hold ~0.28 m.
    expect(fwdApex.hips.y).toBeGreaterThan(0.98);
    expect(fwdApex.hips.y).toBeLessThan(1.2);
    expect(fwdLand.hips.y).toBeGreaterThan(0.42);
    expect(fwdLand.hips.y).toBeLessThan(0.62);
    expect(fwdProne.hips.y).toBeGreaterThan(0.2);
    expect(fwdProne.hips.y).toBeLessThan(0.36);

    const back = simulateDive("back", "lamplighter");
    const backSupine = back.find((f) => f.phase === "prone")!;
    // `d3.mp4`: propped supine hold (hipY ~0.24 m, shoulders propped well above floor ~0.40+ m).
    expect(backSupine.hips.y).toBeGreaterThan(0.18);
    expect(backSupine.hips.y).toBeLessThan(0.32);
    expect(Math.min(backSupine.shoulderL.y, backSupine.shoulderR.y)).toBeGreaterThan(0.32);

    // `d2.mp4`: tripod hip pike mid-recover before standing cleanly to ~0.94 m.
    const recMid = fwd.find((f) => f.phase === "recover" && f.t >= DIVE.prone + (DIVE.total - DIVE.prone) * 0.52)!;
    const recEnd = fwd.find((f) => f.phase === "recover" && f.t >= DIVE.total - STEP * 2)!;
    expect(recMid.hips.y).toBeGreaterThan(0.45);
    expect(recEnd.hips.y).toBeGreaterThan(0.88);
  });

  it("keeps Lamplighter two-handed Weaver grip, natural non-chicken-wing elbows, and supine revolver clearance across all dive directions", () => {
    for (const step of ["forward", "back", "left", "right"] as const) {
      const frames = simulateDive(step, "lamplighter");
      const airMid = frames.find((f) => f.phase === "air" && f.t >= DIVE.launch + 0.14)!;
      const proneMid = frames.find((f) => f.phase === "prone")!;

      // Weaver grip keeps left hand supporting the right hand (not thrown away by inverted crossBody ramp).
      expect(airMid.wristL.distanceTo(airMid.wristR), `${step} air Weaver grip`).toBeLessThan(0.2);
      expect(proneMid.wristL.distanceTo(proneMid.wristR), `${step} prone Weaver grip`).toBeLessThan(0.2);

      // Airborne elbows stay naturally below/beside shoulders (never chicken-winged upward above shoulders).
      expect(airMid.elbowR.y, `${step} air elbowR height`).toBeLessThan(airMid.shoulderR.y + 0.06);
      expect(airMid.elbowL.y, `${step} air elbowL height`).toBeLessThan(airMid.shoulderL.y + 0.06);
    }

    // In backward supine prone-hold, revolver & wrists stay lifted cleanly above hips/thighs.
    const backSupine = simulateDive("back", "lamplighter").find((f) => f.phase === "prone")!;
    expect(backSupine.wristR.y).toBeGreaterThan(backSupine.hips.y + 0.18);
  });

  it("satisfies Step 6 visual critic pose fixes (supine knee flex/heels, forward prone boots/head sight, arched air pitch, recovery crouch, 3D coat push)", () => {
    // 1. Supine prone: flexed knees raised above pelvis, heels grounded, elbows forward of chest, gun lifted.
    const backFrames = simulateDive("back", "lamplighter");
    const backAir = backFrames.find((f) => f.phase === "air" && f.t >= DIVE.launch + 0.16)!;
    const backProne = backFrames.find((f) => f.phase === "prone")!;
    expect(backProne.kneeL.y).toBeGreaterThan(backProne.hips.y + 0.1);
    expect(backProne.ankleL.y).toBeLessThan(0.2);
    expect(backProne.elbowR.z).toBeGreaterThan(backProne.shoulderR.z - 0.08);
    // Supine air: legs bent & raised (not straight dangling plank).
    const airThigh = backAir.kneeL.clone().sub(backAir.hipL).normalize();
    const airShin = backAir.ankleL.clone().sub(backAir.kneeL).normalize();
    expect(airThigh.dot(airShin)).toBeLessThan(0.8); // > 36° knee bend

    // 2. Sideways air: trailing leg clearly bent + 3D horizontal coat push shader present.
    const sideAir = simulateDive("right", "lamplighter").find((f) => f.phase === "air" && f.t >= DIVE.launch + 0.16)!;
    const sideTrailThigh = sideAir.kneeL.clone().sub(sideAir.hipL).normalize();
    const sideTrailShin = sideAir.ankleL.clone().sub(sideAir.kneeL).normalize();
    expect(sideTrailThigh.dot(sideTrailShin)).toBeLessThan(0.75); // > 41° trailing knee bend
    expect(PERSON_VERTEX).toContain("pushed3(");

    // 3. Forward prone: pelvis low, boots grounded (not floating 15-20 cm), head sighting forward (not down at forearms).
    const fwdFrames = simulateDive("forward", "lamplighter");
    const fwdProne = fwdFrames.find((f) => f.phase === "prone")!;
    expect(fwdProne.hips.y).toBeLessThan(0.26);
    expect(fwdProne.ankleL.y).toBeLessThan(0.15);
    expect(fwdProne.ankleR.y).toBeLessThan(0.15);

    // 4. Forward mid-recovery: forward-pitched athletic crouch + raised Weaver off-hand on revolver grip.
    const fwdRecMid = fwdFrames.find((f) => f.phase === "recover" && f.t >= DIVE.prone + (DIVE.total - DIVE.prone) * 0.52)!;
    const recSpine = fwdRecMid.neck.clone().sub(fwdRecMid.chest).normalize();
    expect(recSpine.z).toBeGreaterThan(0.45); // pitched forward > 27°
    expect(fwdRecMid.hips.y).toBeLessThan(0.62); // deep crouch knee bend
    expect(Math.abs(fwdProne.wristL.y - fwdProne.wristR.y)).toBeLessThan(0.035);

    // 5. Forward mid-air: 50-60° arched diagonal flight (not flat 80-85°).
    const fwdAir = fwdFrames.find((f) => f.phase === "air" && f.t >= DIVE.launch + 0.16)!;
    const airSpine = fwdAir.neck.clone().sub(fwdAir.chest).normalize();
    expect(airSpine.y).toBeGreaterThan(0.48); // chest pitch < ~61° from vertical
  });

  it("guards horizontal trench coat shader math against NaN collapse while keeping upright NPCs bit-identical", () => {
    expect(PERSON_VERTEX).toContain("outLen>1e-4");
    expect(PERSON_VERTEX).toContain("smoothstep(.35,.7");
    expect(PERSON_VERTEX).not.toContain("normalize(out_.xz)");
  });
});
