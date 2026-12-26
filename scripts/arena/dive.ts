import { Matrix4, Quaternion, Vector3 } from "three";
import { DIVE, type DivePhase, type DiveState, type DiveStep, type Hero, lookOf, type V3 } from "../../src/arena/banisher";
import { turnTo } from "../../src/ui/campaign/town/motion";
import { BONES, type Bone, JOINT } from "../../src/ui/campaign/town/skeleton";
import { ANKLE, tipped } from "../../src/ui/campaign/town/steps";

/**
 * Two-stage decoupled 17-bone Max Payne shootdodge animation solver:
 * - Stage 1 poses hips, chest, head, and legs through all 5 phases (`launch`, `air`, `slide`, `prone`, `recover`),
 *   continuously rolling the body around its spine (`prone <-> side-flank <-> supine`) from live `turnTo(diveYaw, yaw)`
 *   so 360° mid-air and prone aiming never twists the waist past ±55°, and locking planted feet during get-up.
 * - Stage 2 solves world-space 2-bone arm + weapon Aim IK *after* torso orientation so `heldR` tracks
 *   `lookOf(hero.yaw, hero.pitch)` within reach (with recoil), `handL` grips `spec.support` for two-handed weapons or
 *   braces off the floor during one-handed get-up, and all joints stay cleanly above the floor.
 */

const RAD = Math.PI / 180;
const UP = new Vector3(0, 1, 0);
const ZERO = new Vector3(0, 0, 0);

/**
 * Calibrated key-pose parameters for the 5 shootdodge phases.
 * Calibrated directly to the measured `omni-1.2-flash` mannequin reference clips in `docs/arena/reference/dive/`:
 * - `d1.mp4`: forward shootdodge (arched flight +32°->+53°->+59°, pelvis-first landing hipY 0.51 m -> prone 0.28 m)
 * - `d2.mp4`: combat get-up (chest press +88°->+62°, tripod hip pike 0.28->0.59 m, near foot plant, crouch rise)
 * - `d3.mp4`: backward supine shootdodge (reclined flight -18°->-36°->-47°, glutes landing 0.26 m, propped supine -69°)
 */
export const DIVE_KEYS = {
  /** Hip height (m) calibrated to `d1.mp4` (forward), `d3.mp4` (supine), and `d2.mp4` (get-up), scaled to 0.94 m stand. */
  hipStand: 0.94,
  hipCoilFwd: 0.8,
  hipCoilBack: 0.83,
  hipTakeoffFwd: 0.88,
  hipTakeoffBack: 0.92,
  hipAirApexFwd: 1.06,
  hipAirApexBack: 1.08,
  hipLandFwd: 0.48,
  hipLandBack: 0.25,
  hipSlideMidFwd: 0.28,
  hipProneFwd: 0.21,
  hipProneBack: 0.22,
  /** Hips spine pitch from vertical (deg): 0 = upright, 90 = flat horizontal. */
  pitchLaunchFwd: 32,
  pitchLaunchBack: 18,
  pitchAirApexFwd: 56,
  pitchAirApexBack: 48,
  pitchAirLateFwd: 64,
  pitchAirLateBack: 58,
  pitchSlideFwd: 87,
  pitchSlideBack: 78,
  /** Target chest/torso pitch from vertical (deg) matching measured `d1`/`d3` torso curves. */
  torsoTakeoffFwd: 30,
  torsoTakeoffBack: 18,
  torsoApexFwd: 48,
  torsoApexBack: 35,
  torsoLateFwd: 54,
  torsoLateBack: 40,
  torsoLandFwd: 54,
  torsoLandBack: 45,
  torsoSlideMidFwd: 68,
  torsoSlideMidBack: 52,
  torsoProneFwd: 68,
  torsoProneBack: 54,
  torsoSideProne: 64,
  /** Maximum axial waist twist between hips and chest (deg); strictly inside ±55°. */
  maxWaistTwistDeg: 46,
  /** Half-life (s) for hips roll chasing live aim delta. */
  rollHalfLife: 0.042,
  /** Air scissor leg angles (deg), calibrated to `d1` arched flight, `d3` raised supine legs, and sideways trail knee bend. */
  airLeadHipFlex: 12,
  airLeadKneeBend: 30,
  airTrailHipFlex: -8,
  airTrailKneeBend: 20,
  supineAirLeadHipFlex: 50,
  supineAirTrailHipFlex: 38,
  supineAirLeadKneeBend: 60,
  supineAirTrailKneeBend: 50,
  sideTrailExtraKneeBend: 25,
  airFootPoint: 32,
  airAbduct: 7.5,
  /** Prone/slide leg angles (deg): thighs angled gently down to floor + flat grounded shins/boots in prone (`d1`); flexed knees + planted heels in supine (`d3`). */
  groundLeadKneeBend: 12,
  groundTrailKneeBend: 10,
  supineGroundLeadHipFlex: 42,
  supineGroundTrailHipFlex: 36,
  supineGroundLeadKneeBend: 70,
  supineGroundTrailKneeBend: 62,
  groundAbduct: 9.5,
  /** Normalized `recover` phase [0..1] for asymmetric runner's-lunge lead foot plant & rear step-up (`d2.mp4`). */
  recoverPlantLead: 0.46,
  recoverPlantTrail: 0.78,
  /** Entry/exit blend durations (s). */
  blendIn: 0.115,
  blendOutTail: 0.09,
  /** Floor clearance pads (m). */
  padHips: 0.11,
  padChest: 0.135,
  padHead: 0.135,
  padHip: 0.095,
  padKnee: 0.08,
  padAnkle: 0.075,
  padShoulder: 0.1,
  padElbow: 0.085,
  padWrist: 0.08,
  padBrace: 0.065,
} as const;

export interface DiveWeaponContext {
  /** Forend support offset in `heldR` local metres `[up, along, left]`, or null for one-handed pistol. */
  support: V3 | null;
  /** Right-wrist forward reach along the aim ray (m). */
  reach: number;
  /** Recoil pullback distance along the aim ray (m). */
  kickBack: number;
  /** Remaining recoil impulse, 0..1. */
  kick: number;
  /** Weapon switch lowering blend, 0..1. */
  down: number;
  /** Optional `uDrag` vector updated in-place for trench coat trailing. */
  drag?: { x: number; y: number; z: number };
}

export interface DiveController {
  readonly active: boolean;
  /** True on a frame where a get-up foot plants onto the floor. */
  readonly landed: boolean;
  /** Active dive phase, `"blend"` during short post-dive settle, or `"idle"`. */
  readonly phase: DivePhase | "blend" | "idle";
  /** Last applied axial waist twist in radians (clamped within ±55°). */
  readonly waistTwist: number;
  reset(): void;
  apply(bones: Float32Array, legs: Float32Array, hero: Hero, at: { x: number; z: number }, dt: number, ctx?: DiveWeaponContext): void;
}

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const clamp01 = (v: number): number => clamp(v, 0, 1);
const smooth = (a: number, b: number, v: number): number => {
  if (a === b) return v >= b ? 1 : 0;
  const k = clamp01((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;

const v3 = (p: readonly [number, number, number], side: 1 | -1 = 1): Vector3 => new Vector3(p[0] * side, p[1], p[2]);

/** Precomputed rest joint positions and exact segment lengths from `JOINT`. */
const REST = {
  hips: v3(JOINT.hips),
  chest: v3(JOINT.chest),
  neck: v3(JOINT.neck),
  legs: ([1, -1] as const).map((side) => ({
    side,
    hip: v3(JOINT.hip, side),
    knee: v3(JOINT.knee, side),
    ankle: v3(JOINT.ankle, side),
    bones: (side > 0 ? ["thighL", "shinL", "footL"] : ["thighR", "shinR", "footR"]) as readonly [Bone, Bone, Bone],
  })),
  arms: ([1, -1] as const).map((side) => ({
    side,
    shoulder: v3(JOINT.shoulder, side),
    elbow: v3(JOINT.elbow, side),
    wrist: v3(JOINT.wrist, side),
    bones: (side > 0 ? ["armL", "foreL", "handL", "heldL"] : ["armR", "foreR", "handR", "heldR"]) as readonly [Bone, Bone, Bone, Bone],
  })),
} as const;

const THIGH_LEN = REST.legs[0]!.hip.distanceTo(REST.legs[0]!.knee);
const SHIN_LEN = REST.legs[0]!.knee.distanceTo(REST.legs[0]!.ankle);
const LEG_MAX = THIGH_LEN + SHIN_LEN;
const UPPER_ARM_LEN = REST.arms[0]!.shoulder.distanceTo(REST.arms[0]!.elbow);
const FOREARM_LEN = REST.arms[0]!.elbow.distanceTo(REST.arms[0]!.wrist);
const ARM_MAX = UPPER_ARM_LEN + FOREARM_LEN;

const HIPS_TO_CHEST = REST.chest.clone().sub(REST.hips);
const CHEST_TO_NECK = REST.neck.clone().sub(REST.chest);
const HEAD_TOP_LOCAL = new Vector3(0, 0.19, 0.02);

/** Modelled hand rest axes (matching `pose.ts` `FINGERS` and `PALM`). */
const FINGERS_REST = ([1, -1] as const).map((side) => new Vector3(0.407 * side, -0.914, 0).normalize());
const PALM_REST = ([1, -1] as const).map((side) => new Vector3(-0.72 * side, -0.321, -0.616).normalize());

/** Standing foot offsets in hero-local space (left, right), matching `pose.ts` and `dodge-step.ts`. */
const STAND_FEET = [
  [0.112, 0.045],
  [-0.112, -0.035],
] as const;
const TURNED_OUT = 0.16;

const SOLE_OFFSETS = [-0.07, 0.135, 0.19] as const;

const BONE_INDEX: Readonly<Record<Bone, number>> = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<Bone, number>;

const DEFAULT_CTX: DiveWeaponContext = {
  support: null,
  reach: 0.45,
  kickBack: 0.05,
  kick: 0,
  down: 0,
};

interface BonePose {
  /** World-space position of the bone's anchor joint. */
  p: Vector3;
  /** World-space orientation of the bone. */
  q: Quaternion;
}

/** Builds a right-handed orthonormal quaternion from basis columns `(x, y, z)`. */
function quatFromBasis(x: Vector3, y: Vector3, z: Vector3): Quaternion {
  const m = new Matrix4().makeBasis(x, y, z);
  return new Quaternion().setFromRotationMatrix(m);
}

/** Builds a quaternion whose columns match `axes(y = fingers, z = palm)` in `pose.ts`. */
function handAxesQuat(fingers: Vector3, palm: Vector3): Quaternion {
  const y = fingers.clone().normalize();
  const x = new Vector3().crossVectors(y, palm);
  if (x.lengthSq() < 1e-8) {
    const fallback = Math.abs(y.y) < 0.9 ? UP : new Vector3(1, 0, 0);
    x.crossVectors(y, fallback);
  }
  x.normalize();
  const z = new Vector3().crossVectors(x, y).normalize();
  return quatFromBasis(x, y, z);
}

const REST_HAND_INV = ([0, 1] as const).map((i) => handAxesQuat(FINGERS_REST[i]!, PALM_REST[i]!).invert());

/** World orientation of a modelled hand (`sideIdx: 0 = L, 1 = R`) matching `pose.ts` `grasp()`. */
function graspWorld(fingers: Vector3, palm: Vector3, sideIdx: 0 | 1): Quaternion {
  return handAxesQuat(fingers, palm).multiply(REST_HAND_INV[sideIdx]!);
}

/** Computes the carried `heldL`/`heldR` pose from a hand pose, matching `pose.ts` `carried()`. */
function carriedWorld(hand: BonePose, sideIdx: 0 | 1): BonePose {
  const fingers = FINGERS_REST[sideIdx]!.clone().applyQuaternion(hand.q).normalize();
  const palm = PALM_REST[sideIdx]!.clone().applyQuaternion(hand.q).normalize();
  const x = new Vector3().crossVectors(fingers, palm);
  if (x.lengthSq() < 1e-8) x.crossVectors(fingers, UP);
  x.normalize();
  const z = new Vector3().crossVectors(x, fingers).normalize();
  const p = hand.p.clone().addScaledVector(fingers, 0.128).addScaledVector(palm, 0.029);
  return { p, q: quatFromBasis(x, fingers, z) };
}

/** Shortest rotation from unit vector `from` to unit vector `to`, safe even at 180°. */
function quatFromTo(from: Vector3, to: Vector3): Quaternion {
  const a = from.clone().normalize();
  const b = to.clone().normalize();
  const d = a.dot(b);
  if (d < -0.9999) {
    const ortho = Math.abs(a.x) < 0.8 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
    const axis = new Vector3().crossVectors(a, ortho).normalize();
    return new Quaternion().setFromAxisAngle(axis, Math.PI);
  }
  return new Quaternion().setFromUnitVectors(a, b);
}

/**
 * Advances a limb's 2-bone IK pole smoothly around the limb axis `dir`, eliminating 180° pole flips
 * when a target sweeps 360° or crosses the pole plane, and always choosing the higher-Y arc away from the floor.
 */
function advancePole(
  prev: Vector3 | null,
  desired: Vector3,
  dir: Vector3,
  maxStepRad: number,
): Vector3 {
  const desOut = desired.clone().addScaledVector(dir, -desired.dot(dir));
  const desValid = desOut.lengthSq() > 1e-6;
  if (desValid) desOut.normalize();

  if (!prev) {
    if (desValid) return desOut;
    const fb = Math.abs(dir.y) < 0.9 ? UP : new Vector3(1, 0, 0);
    return new Vector3().crossVectors(dir, fb).normalize();
  }

  const prevOut = prev.clone().addScaledVector(dir, -prev.dot(dir));
  if (prevOut.lengthSq() < 1e-6) {
    return desValid ? desOut : prev.clone().normalize();
  }
  prevOut.normalize();
  if (!desValid) return prevOut;

  const cosA = clamp(prevOut.dot(desOut), -1, 1);
  const cross = new Vector3().crossVectors(prevOut, desOut);
  const sinA = dir.dot(cross);
  let ang = Math.atan2(sinA, cosA);

  // If desired pole is nearly opposite previous pole, pick the direction that swings UPWARD (away from the floor).
  if (Math.abs(ang) > 2.75) {
    const qPlus = new Quaternion().setFromAxisAngle(dir, Math.PI * 0.5);
    const qMinus = new Quaternion().setFromAxisAngle(dir, -Math.PI * 0.5);
    const midPlusY = prevOut.clone().applyQuaternion(qPlus).y;
    const midMinusY = prevOut.clone().applyQuaternion(qMinus).y;
    ang = midPlusY >= midMinusY ? Math.abs(ang) : -Math.abs(ang);
  }

  const stepAng = clamp(ang, -maxStepRad, maxStepRad);
  return prevOut.clone().applyQuaternion(new Quaternion().setFromAxisAngle(dir, stepAng)).normalize();
}

/**
 * Exact 2-bone IK solver in world space.
 * Preserves exact rest bone lengths `|restB - restA|` and `|restC - restB|`.
 */
function solveTwoBone(
  start: Vector3,
  goal: Vector3,
  restA: Vector3,
  restB: Vector3,
  restC: Vector3,
  pole: Vector3,
  refQuat: Quaternion,
): { mid: Vector3; end: Vector3; first: Quaternion; second: Quaternion } {
  const rest1 = restB.clone().sub(restA);
  const rest2 = restC.clone().sub(restB);
  const l1 = rest1.length();
  const l2 = rest2.length();

  const to = goal.clone().sub(start);
  const rawDist = to.length();
  const minDist = Math.max(Math.abs(l1 - l2) + 1e-3, (l1 + l2) * 0.26);
  const maxDist = (l1 + l2) * 0.9995;
  const d = clamp(rawDist, minDist, maxDist);
  const dir = rawDist > 1e-6 ? to.multiplyScalar(1 / rawDist) : new Vector3(0, -1, 0);

  const along = (d * d + l1 * l1 - l2 * l2) / (2 * d);
  const perp = Math.sqrt(Math.max(0, l1 * l1 - along * along));

  const out = pole.clone().addScaledVector(dir, -pole.dot(dir));
  if (out.lengthSq() < 1e-6) {
    const fallback = Math.abs(dir.y) < 0.9 ? UP : new Vector3(1, 0, 0);
    out.crossVectors(dir, fallback);
  }
  out.normalize();

  const mid = start.clone().addScaledVector(dir, along).addScaledVector(out, perp);
  const end = start.clone().addScaledVector(dir, d);

  const ref1 = rest1.clone().applyQuaternion(refQuat).normalize();
  const ref2 = rest2.clone().applyQuaternion(refQuat).normalize();
  const seg1 = mid.clone().sub(start).normalize();
  const seg2 = end.clone().sub(mid).normalize();

  const first = quatFromTo(ref1, seg1).multiply(refQuat);
  const second = quatFromTo(ref2, seg2).multiply(refQuat);
  return { mid, end, first, second };
}

/**
 * Computes the orthonormal world-space weapon frame `(up, along, left)` aligned to `lookOf(yaw, pitch)`
 * with recoil pitch kick, switch lowering, and optional stylish dive cant around the barrel axis.
 */
export function diveWeaponFrame(
  yaw: number,
  pitch: number,
  kick = 0,
  down = 0,
  cant = 0,
): { up: Vector3; along: Vector3; left: Vector3 } {
  const effPitch = pitch * (1 - down) + down * 1.05 - kick * 0.22;
  const [ax, ay, az] = lookOf(yaw, effPitch);
  const along = new Vector3(ax, ay, az).normalize();

  const rawLeft = new Vector3().crossVectors(UP, along);
  if (rawLeft.lengthSq() < 1e-6) {
    rawLeft.set(Math.cos(yaw), 0, -Math.sin(yaw));
  }
  const baseLeft = rawLeft.normalize();
  const baseUp = new Vector3().crossVectors(along, baseLeft).normalize();

  if (Math.abs(cant) < 1e-5) {
    return { up: baseUp, along, left: baseLeft };
  }
  const c = Math.cos(cant);
  const s = Math.sin(cant);
  const up = baseUp.clone().multiplyScalar(c).addScaledVector(baseLeft, s).normalize();
  const left = baseLeft.clone().multiplyScalar(c).addScaledVector(baseUp, -s).normalize();
  return { up, along, left };
}

/** Extracts a bone's world joint position and rotation quaternion from a packed 17x16 `Float32Array`. */
function readBonePose(bones: Float32Array, bone: Bone, restJoint: Vector3): BonePose {
  const m = new Matrix4().fromArray(bones, BONE_INDEX[bone] * 16);
  const q = new Quaternion().setFromRotationMatrix(m);
  const p = restJoint.clone().applyMatrix4(m);
  return { p, q };
}

/** Writes a bone's world matrix into `bones` so that `restJoint` lands at `pose.p` with orientation `pose.q`. */
function writeBonePose(bones: Float32Array, bone: Bone, restJoint: Vector3, pose: BonePose): void {
  const offset = restJoint.clone().applyQuaternion(pose.q);
  const origin = pose.p.clone().sub(offset);
  new Matrix4().makeRotationFromQuaternion(pose.q).setPosition(origin).toArray(bones, BONE_INDEX[bone] * 16);
}

/** Extracts all 17 bone poses from a `Float32Array` buffer. */
function readAllPoses(bones: Float32Array): Record<Bone, BonePose> {
  return {
    hips: readBonePose(bones, "hips", REST.hips),
    chest: readBonePose(bones, "chest", REST.chest),
    head: readBonePose(bones, "head", REST.neck),
    thighL: readBonePose(bones, "thighL", REST.legs[0]!.hip),
    shinL: readBonePose(bones, "shinL", REST.legs[0]!.knee),
    footL: readBonePose(bones, "footL", REST.legs[0]!.ankle),
    armL: readBonePose(bones, "armL", REST.arms[0]!.shoulder),
    foreL: readBonePose(bones, "foreL", REST.arms[0]!.elbow),
    handL: readBonePose(bones, "handL", REST.arms[0]!.wrist),
    thighR: readBonePose(bones, "thighR", REST.legs[1]!.hip),
    shinR: readBonePose(bones, "shinR", REST.legs[1]!.knee),
    footR: readBonePose(bones, "footR", REST.legs[1]!.ankle),
    armR: readBonePose(bones, "armR", REST.arms[1]!.shoulder),
    foreR: readBonePose(bones, "foreR", REST.arms[1]!.elbow),
    handR: readBonePose(bones, "handR", REST.arms[1]!.wrist),
    heldL: readBonePose(bones, "heldL", ZERO),
    heldR: readBonePose(bones, "heldR", ZERO),
  };
}

/** Writes all 17 bone poses into `bones` and syncs `legs` (`uLegs`). */
function writeAllPoses(bones: Float32Array, legs: Float32Array, poses: Record<Bone, BonePose>): void {
  writeBonePose(bones, "hips", REST.hips, poses.hips);
  writeBonePose(bones, "chest", REST.chest, poses.chest);
  writeBonePose(bones, "head", REST.neck, poses.head);

  for (let i = 0; i < 2; i++) {
    const leg = REST.legs[i]!;
    const [thigh, shin, foot] = leg.bones;
    writeBonePose(bones, thigh, leg.hip, poses[thigh]);
    writeBonePose(bones, shin, leg.knee, poses[shin]);
    writeBonePose(bones, foot, leg.ankle, poses[foot]);
    poses[thigh].p.toArray(legs, i * 9);
    poses[shin].p.toArray(legs, i * 9 + 3);
    poses[foot].p.toArray(legs, i * 9 + 6);

    const arm = REST.arms[i]!;
    const [upper, fore, hand, held] = arm.bones;
    writeBonePose(bones, upper, arm.shoulder, poses[upper]);
    writeBonePose(bones, fore, arm.elbow, poses[fore]);
    writeBonePose(bones, hand, arm.wrist, poses[hand]);
    writeBonePose(bones, held, ZERO, poses[held]);
  }
}

/**
 * Hierarchically blends two 17-bone poses (`a -> b` by `k in [0, 1]`):
 * slerps every bone's orientation and rebuilds child sockets from exact rest offsets so bone lengths
 * remain 100% invariant at every blend factor.
 */
function blendPosesHierarchical(a: Record<Bone, BonePose>, b: Record<Bone, BonePose>, k: number): Record<Bone, BonePose> {
  if (k <= 0) return a;
  if (k >= 1) return b;

  const slerp = (qa: Quaternion, qb: Quaternion): Quaternion => qa.clone().slerp(qb, k);
  const lerpP = (pa: Vector3, pb: Vector3): Vector3 => pa.clone().lerp(pb, k);

  const hipsQ = slerp(a.hips.q, b.hips.q);
  const hipsP = lerpP(a.hips.p, b.hips.p);

  const chestQ = slerp(a.chest.q, b.chest.q);
  const chestP = hipsP.clone().add(HIPS_TO_CHEST.clone().applyQuaternion(hipsQ));

  const headQ = slerp(a.head.q, b.head.q);
  const headP = chestP.clone().add(CHEST_TO_NECK.clone().applyQuaternion(chestQ));

  const out = {
    hips: { p: hipsP, q: hipsQ },
    chest: { p: chestP, q: chestQ },
    head: { p: headP, q: headQ },
  } as Record<Bone, BonePose>;

  for (let i = 0; i < 2; i++) {
    const leg = REST.legs[i]!;
    const [thigh, shin, foot] = leg.bones;
    const thighP = hipsP.clone().add(leg.hip.clone().sub(REST.hips).applyQuaternion(hipsQ));
    const goalAnkle = lerpP(a[foot].p, b[foot].p);
    const poleA = a[shin].p.clone().sub(a[thigh].p);
    const poleB = b[shin].p.clone().sub(b[thigh].p);
    const legPole = poleA.lerp(poleB, k);
    if (legPole.lengthSq() < 1e-6) legPole.set(0, 0, 1).applyQuaternion(hipsQ);
    else legPole.normalize();
    const solvedLeg = solveTwoBone(thighP, goalAnkle, leg.hip, leg.knee, leg.ankle, legPole, hipsQ);
    const footQ = slerp(a[foot].q, b[foot].q);
    out[thigh] = { p: thighP, q: solvedLeg.first };
    out[shin] = { p: solvedLeg.mid, q: solvedLeg.second };
    out[foot] = { p: solvedLeg.end, q: footQ };

    const arm = REST.arms[i]!;
    const [upper, fore, hand, held] = arm.bones;
    const upperP = chestP.clone().add(arm.shoulder.clone().sub(REST.chest).applyQuaternion(chestQ));
    const goalWrist = lerpP(a[hand].p, b[hand].p);
    const armPoleA = a[fore].p.clone().sub(a[upper].p);
    const armPoleB = b[fore].p.clone().sub(b[upper].p);
    const armPole = armPoleA.lerp(armPoleB, k);
    if (armPole.lengthSq() < 1e-6) armPole.set(arm.side, -0.5, -0.3).applyQuaternion(chestQ);
    else armPole.normalize();
    const solvedArm = solveTwoBone(upperP, goalWrist, arm.shoulder, arm.elbow, arm.wrist, armPole, chestQ);
    const handQ = slerp(a[hand].q, b[hand].q);
    out[upper] = { p: upperP, q: solvedArm.first };
    out[fore] = { p: solvedArm.mid, q: solvedArm.second };
    out[hand] = { p: solvedArm.end, q: handQ };
    out[held] = carriedWorld(out[hand], i as 0 | 1);
  }

  return out;
}

/** Shifts all 17 bones vertically by `dy`, preserving exact bone lengths. */
function shiftAll(poses: Record<Bone, BonePose>, dy: number): void {
  if (Math.abs(dy) < 1e-6) return;
  for (const b of BONES) poses[b].p.y += dy;
}

/** Ensures no sole or joint dips below `y = 0` after hierarchical pose blending. */
function liftAboveFloor(poses: Record<Bone, BonePose>): void {
  let minY = Infinity;
  for (const b of BONES) minY = Math.min(minY, poses[b].p.y);
  for (let i = 0; i < 2; i++) {
    const leg = REST.legs[i]!;
    const footPose = poses[leg.bones[2]];
    for (const zOff of SOLE_OFFSETS) {
      const worldSole = footPose.p.clone().add(new Vector3(0, -leg.ankle.y, zOff).applyQuaternion(footPose.q));
      minY = Math.min(minY, worldSole.y);
    }
  }
  if (minY < 0.001) shiftAll(poses, 0.001 - minY);
}

/** Shifts all Stage-1 torso & leg bones vertically by `dy`. */
function shiftStage1(poses: Record<Bone, BonePose>, dy: number): void {
  if (Math.abs(dy) < 1e-6) return;
  for (const b of ["hips", "chest", "head", "thighL", "shinL", "footL", "thighR", "shinR", "footR"] as const) {
    poses[b].p.y += dy;
  }
}

/** Computes minimum floor clearance across Stage-1 torso, head, shoulders, and leg/sole joints. */
function stage1FloorMargin(poses: Record<Bone, BonePose>): number {
  let margin = Infinity;
  margin = Math.min(margin, poses.hips.p.y - DIVE_KEYS.padHips);
  margin = Math.min(margin, poses.chest.p.y - DIVE_KEYS.padChest);
  margin = Math.min(margin, poses.head.p.y - DIVE_KEYS.padHead);

  const headTop = poses.head.p.clone().add(HEAD_TOP_LOCAL.clone().applyQuaternion(poses.head.q));
  margin = Math.min(margin, headTop.y - 0.09);

  for (let i = 0; i < 2; i++) {
    const leg = REST.legs[i]!;
    const [thigh, shin, foot] = leg.bones;
    margin = Math.min(margin, poses[thigh].p.y - DIVE_KEYS.padHip);
    margin = Math.min(margin, poses[shin].p.y - DIVE_KEYS.padKnee);
    margin = Math.min(margin, poses[foot].p.y - DIVE_KEYS.padAnkle);

    // Check sole heel, ball, and toe points on the foot bone.
    const footPose = poses[foot];
    for (const zOff of SOLE_OFFSETS) {
      const localSole = new Vector3(0, -leg.ankle.y, zOff);
      const worldSole = footPose.p.clone().add(localSole.applyQuaternion(footPose.q));
      margin = Math.min(margin, worldSole.y - 0.002);
    }

    // Check world shoulder height on the posed chest.
    const arm = REST.arms[i]!;
    const sho = poses.chest.p.clone().add(arm.shoulder.clone().sub(REST.chest).applyQuaternion(poses.chest.q));
    margin = Math.min(margin, sho.y - DIVE_KEYS.padShoulder);
  }
  return margin;
}

/**
 * Computes calibrated Stage-1 hip height, hips spine pitch, and chest torso pitch (radians)
 * from dive time `t`, vertical arc `dive.y`, and continuous prone-to-supine orientation `cosRoll` (`+1` prone, `-1` supine).
 */
function phaseKinematics(
  dive: DiveState,
  cosRoll: number,
): { hipY: number; hipsPitchRad: number; chestPitchRad: number } {
  const { t, y } = dive;
  /** 0 = supine (`d3.mp4`), 1 = prone (`d1.mp4`), smooth across all 360° rolls. */
  const fwd = 0.5 + 0.5 * cosRoll;
  const sideShare = 1 - cosRoll * cosRoll;

  const hipCoil = mix(DIVE_KEYS.hipCoilBack, DIVE_KEYS.hipCoilFwd, fwd);
  const hipTakeoff = mix(DIVE_KEYS.hipTakeoffBack, DIVE_KEYS.hipTakeoffFwd, fwd);
  const hipApex = mix(DIVE_KEYS.hipAirApexBack, DIVE_KEYS.hipAirApexFwd, fwd);
  const hipLand = mix(DIVE_KEYS.hipLandBack, DIVE_KEYS.hipLandFwd, fwd);
  const hipProne = mix(DIVE_KEYS.hipProneBack, DIVE_KEYS.hipProneFwd, fwd);

  const pitchLaunch = mix(DIVE_KEYS.pitchLaunchBack, DIVE_KEYS.pitchLaunchFwd, fwd);
  const pitchApex = mix(DIVE_KEYS.pitchAirApexBack, DIVE_KEYS.pitchAirApexFwd, fwd);
  const pitchLate = mix(DIVE_KEYS.pitchAirLateBack, DIVE_KEYS.pitchAirLateFwd, fwd);
  const pitchSlide = mix(DIVE_KEYS.pitchSlideBack, DIVE_KEYS.pitchSlideFwd, fwd);

  const torsoTakeoff = mix(DIVE_KEYS.torsoTakeoffBack, DIVE_KEYS.torsoTakeoffFwd, fwd);
  const torsoApex = mix(DIVE_KEYS.torsoApexBack, DIVE_KEYS.torsoApexFwd, fwd);
  const torsoLate = mix(DIVE_KEYS.torsoLateBack, DIVE_KEYS.torsoLateFwd, fwd);
  const torsoLand = mix(DIVE_KEYS.torsoLandBack, DIVE_KEYS.torsoLandFwd, fwd);
  const torsoSlideMid = mix(DIVE_KEYS.torsoSlideMidBack, DIVE_KEYS.torsoSlideMidFwd, fwd);
  const torsoProneBase = mix(DIVE_KEYS.torsoProneBack, DIVE_KEYS.torsoProneFwd, fwd);
  const torsoProne = mix(torsoProneBase, DIVE_KEYS.torsoSideProne, sideShare * 0.5);

  if (t < DIVE.launch) {
    const u = clamp01(t / DIVE.launch);
    // Crisp 0.10 s athletic coil dip -> launch push-off (`d1`/`d3`).
    const hipY = u < 0.55
      ? mix(DIVE_KEYS.hipStand, hipCoil, smooth(0, 0.55, u))
      : mix(hipCoil, hipTakeoff, smooth(0.55, 1, u));
    const k = smooth(0, 1, u);
    const hipsPitchRad = pitchLaunch * 0.72 * RAD * k;
    const chestPitchRad = torsoTakeoff * 0.72 * RAD * k;
    return { hipY, hipsPitchRad, chestPitchRad };
  }
  if (t < DIVE.air) {
    const u = clamp01((t - DIVE.launch) / (DIVE.air - DIVE.launch));
    // Parabolic flight arc calibrated to `d1` (0.88 -> 1.08 -> 0.51 m) and `d3` (0.92 -> 1.10 -> 0.26 m),
    // C0/C1-continuous at `t = DIVE.launch` (`arcBoost = 0` at u = 0 and u = 1).
    const arcBoost = Math.sin(Math.PI * u) * Math.max(0.25, y / Math.max(DIVE.height, 1e-4));
    const linearY = mix(hipTakeoff, hipLand, smooth(0.15, 1, u));
    const apexExtra = Math.max(0, hipApex - mix(hipTakeoff, hipLand, 0.38));
    const hipY = linearY + apexExtra * arcBoost;

    const hipsPitchDeg = u < 0.52
      ? mix(pitchLaunch * 0.72, pitchApex, smooth(0, 0.52, u))
      : mix(pitchApex, pitchLate, smooth(0.52, 1, u));
    const chestPitchDeg = u < 0.44
      ? mix(torsoTakeoff * 0.72, torsoApex, smooth(0, 0.44, u))
      : u < 0.74
        ? mix(torsoApex, torsoLate, smooth(0.44, 0.74, u))
        : mix(torsoLate, torsoLand, smooth(0.74, 1, u));
    return { hipY, hipsPitchRad: hipsPitchDeg * RAD, chestPitchRad: chestPitchDeg * RAD };
  }
  if (t < DIVE.slide) {
    const u = clamp01((t - DIVE.air) / (DIVE.slide - DIVE.air));
    // `d1`: pelvis touchdown 0.51 -> chest lowering 0.32 -> prone 0.28; `d3`: glutes 0.26 -> supine 0.24.
    const hipMid = mix(hipProne + 0.01, DIVE_KEYS.hipSlideMidFwd, fwd);
    const hipY = u < 0.5
      ? mix(hipLand, hipMid, smooth(0, 0.5, u))
      : mix(hipMid, hipProne, smooth(0.5, 1, u));
    const hipsPitchDeg = mix(pitchLate, pitchSlide, smooth(0, 0.85, u));
    const chestPitchDeg = u < 0.5
      ? mix(torsoLand, torsoSlideMid, smooth(0, 0.5, u))
      : mix(torsoSlideMid, torsoProne, smooth(0.5, 1, u));
    return { hipY, hipsPitchRad: hipsPitchDeg * RAD, chestPitchRad: chestPitchDeg * RAD };
  }
  if (t < DIVE.prone) {
    return { hipY: hipProne, hipsPitchRad: pitchSlide * RAD, chestPitchRad: torsoProne * RAD };
  }

  // Grounded asymmetric combat get-up:
  // 1) Push-up press (u 0..0.22): chest presses up (68°->52°) while hips stay low (0.21->0.24 m) so left palm stays firmly planted on floor.
  // 2) Lead-knee drive & runner's-lunge plant (u 0.22..0.40): hips rise modestly (0.24->0.38 m) while chest stays ~48° so shoL stays within arm reach of floor palm until lead foot plants!
  // 3) Drive up off planted front foot (u 0.40..0.90): continuous athletic stand-up while left hand returns crisply to weapon and bent rear leg steps forward into combat stance.
  const uRec = clamp01((t - DIVE.prone) / (DIVE.total - DIVE.prone));
  const proneHipY = uRec < 0.22
    ? mix(hipProne, 0.24, smooth(0, 0.22, uRec))
    : uRec < 0.4
      ? mix(0.24, 0.38, smooth(0.22, 0.4, uRec))
      : mix(0.38, DIVE_KEYS.hipStand, smooth(0.4, 0.88, uRec));
  const supineHipY = uRec < 0.3
    ? mix(hipProne, 0.26, smooth(0, 0.3, uRec))
    : uRec < 0.48
      ? mix(0.26, 0.45, smooth(0.3, 0.48, uRec))
      : mix(0.45, DIVE_KEYS.hipStand, smooth(0.48, 0.92, uRec));
  const hipY = mix(supineHipY, proneHipY, fwd);

  const hipsPitchDeg = uRec < 0.22
    ? mix(pitchSlide, 75, smooth(0, 0.22, uRec))
    : uRec < 0.42
      ? mix(75, 50, smooth(0.22, 0.42, uRec))
      : mix(50, 0, smooth(0.42, 0.9, uRec));
  const chestPitchDeg = uRec < 0.22
    ? mix(torsoProne, 52, smooth(0, 0.22, uRec))
    : uRec < 0.42
      ? mix(52, 46, smooth(0.22, 0.42, uRec))
      : mix(46, 0, smooth(0.42, 0.9, uRec));
  return { hipY, hipsPitchRad: hipsPitchDeg * RAD, chestPitchRad: chestPitchDeg * RAD };
}

interface RecoverFoot {
  startAnkle: Vector3;
  startFootQ: Quaternion;
  startPole: Vector3;
  /** Intermediate grounded rear-lunge push-off spot for the trailing foot while the lead foot plants first. */
  lungeAnkle: Vector3;
  lungeFootQ: Quaternion;
  /** World-space ball/ankle anchor once planted; frozen after touchdown so slide stays < 6 cm. */
  plantX: number;
  plantZ: number;
  plantYaw: number;
  plantAt: number;
  planted: boolean;
}

export function createDive(): DiveController {
  let activeDive = false;
  let lastT = -1;
  let diveYaw = 0;
  let stepKind: DiveStep = "forward";
  let hipsRoll = 0;
  let lastWaistTwist = 0;
  let landed = false;
  let currentPhase: DivePhase | "blend" | "idle" = "idle";

  /** Recover planted-foot latch & world-space off-hand push-up brace spot. */
  let recoverFeet: [RecoverFoot, RecoverFoot] | null = null;
  let braceAnchor: Vector3 | null = null;
  /** Persistent continuous 2-bone IK pole vectors (L/R legs, L/R arms) preventing 180° flips on 360° sweeps. */
  let legPoles: [Vector3 | null, Vector3 | null] = [null, null];
  let armPoles: [Vector3 | null, Vector3 | null] = [null, null];
  /** Last solved dive pose for smooth post-dive tail blend when `hero.diving` clears. */
  let tailPose: Record<Bone, BonePose> | null = null;
  let tailTime: number = DIVE_KEYS.blendOutTail;
  let tailPos = { x: 0, z: 0 };

  const reset = (): void => {
    activeDive = false;
    lastT = -1;
    hipsRoll = 0;
    lastWaistTwist = 0;
    landed = false;
    currentPhase = "idle";
    recoverFeet = null;
    braceAnchor = null;
    legPoles = [null, null];
    armPoles = [null, null];
    tailPose = null;
    tailTime = DIVE_KEYS.blendOutTail;
  };

  return {
    get active() {
      return activeDive || tailTime < DIVE_KEYS.blendOutTail;
    },
    get landed() {
      return landed;
    },
    get phase() {
      return currentPhase;
    },
    get waistTwist() {
      return lastWaistTwist;
    },
    reset,
    apply(bones, legs, hero, at, dt, ctx = DEFAULT_CTX) {
      landed = false;
      const dive = hero.diving ?? null;
      const basePoses = readAllPoses(bones);

      // Post-dive smooth blend-out tail if `hero.diving` just ended.
      if (!dive) {
        if (activeDive) {
          activeDive = false;
          recoverFeet = null;
          braceAnchor = null;
          tailTime = 0;
          tailPos = { x: at.x, z: at.z };
        }
        if (tailPose && tailTime < DIVE_KEYS.blendOutTail) {
          tailTime += Math.max(0, dt);
          const k = smooth(0, DIVE_KEYS.blendOutTail, tailTime);
          // Carry tail pose horizontally with any slight post-dive hero step so feet don't yank backward.
          const dx = at.x - tailPos.x;
          const dz = at.z - tailPos.z;
          tailPos = { x: at.x, z: at.z };
          if (Math.abs(dx) > 1e-6 || Math.abs(dz) > 1e-6) {
            for (const b of BONES) {
              tailPose[b].p.x += dx;
              tailPose[b].p.z += dz;
            }
          }
          const blended = blendPosesHierarchical(tailPose, basePoses, k);
          liftAboveFloor(blended);
          writeAllPoses(bones, legs, blended);
          currentPhase = tailTime < DIVE_KEYS.blendOutTail ? "blend" : "idle";
          if (ctx.drag) {
            const fade = 1 - k;
            ctx.drag.x *= fade;
            ctx.drag.y *= fade;
            ctx.drag.z *= fade;
          }
        } else {
          currentPhase = "idle";
          tailPose = null;
          lastWaistTwist = 0;
        }
        return;
      }

      const starting = !activeDive || dive.t < lastT - 1e-4;
      if (starting) {
        activeDive = true;
        diveYaw = Math.atan2(dive.dx, dive.dz);
        stepKind = dive.step;
        hipsRoll = turnTo(diveYaw, hero.yaw);
        recoverFeet = null;
        braceAnchor = null;
        legPoles = [null, null];
        armPoles = [null, null];
        tailTime = DIVE_KEYS.blendOutTail;
      }
      lastT = dive.t;
      currentPhase = dive.phase;
      const poleStepLeg = Math.max(0.1, Math.min(0.22, Math.max(dt, 1 / 120) * 7.5));
      const poleStepArm = Math.max(0.11, Math.min(0.24, Math.max(dt, 1 / 120) * 8));

      // ---------- STAGE 1: HIPS, CHEST, HEAD, AND LEGS ----------

      const targetRoll = turnTo(diveYaw, hero.yaw);

      // Continuously chase live `turnTo(diveYaw, hero.yaw)` with hips while clamping waist twist strictly inside ±55°.
      const maxTwist = DIVE_KEYS.maxWaistTwistDeg * RAD;
      const rollDiff = turnTo(hipsRoll, targetRoll);
      const stepFactor = dt > 0 ? 1 - Math.exp((-Math.LN2 * dt) / DIVE_KEYS.rollHalfLife) : 1;
      hipsRoll = turnTo(0, hipsRoll + rollDiff * stepFactor);
      let residual = turnTo(hipsRoll, targetRoll);
      if (Math.abs(residual) > maxTwist) {
        const excess = residual - Math.sign(residual) * maxTwist;
        hipsRoll = turnTo(0, hipsRoll + excess);
        residual = Math.sign(residual) * maxTwist;
      }
      const waistTwist = clamp(residual, -maxTwist, maxTwist);
      lastWaistTwist = waistTwist;

      const chestRoll = hipsRoll + waistTwist;
      const cosRoll = Math.cos(chestRoll);
      const fwd = 0.5 + 0.5 * cosRoll;
      const { hipY, hipsPitchRad: pitchRad, chestPitchRad } = phaseKinematics(dive, cosRoll);

      const qDiveYaw = new Quaternion().setFromAxisAngle(UP, diveYaw);
      const qPitch = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), pitchRad);
      const qHipsRoll = new Quaternion().setFromAxisAngle(UP, hipsRoll);
      let hipsQ = qDiveYaw.clone().multiply(qPitch).multiply(qHipsRoll);

      const qChestPitch = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), chestPitchRad);
      const qChestRoll = new Quaternion().setFromAxisAngle(UP, chestRoll);
      let chestQ = qDiveYaw.clone().multiply(qChestPitch).multiply(qChestRoll);

      // Slight horizontal offset so the pelvis shifts back over the legs during push-up press and drives forward over the planted foot.
      let hipsOffX = 0;
      let hipsOffZ = 0;
      if (dive.phase === "recover") {
        const uRec = clamp01((dive.t - DIVE.prone) / (DIVE.total - DIVE.prone));
        const aimAhead = new Vector3(Math.sin(hero.yaw), 0, Math.cos(hero.yaw));
        const aimLeft = new Vector3(Math.cos(hero.yaw), 0, -Math.sin(hero.yaw));
        const qAimYaw = new Quaternion().setFromAxisAngle(UP, hero.yaw);

        // End-of-prone/side/supine starting torso orientation along `diveYaw` for C0-continuous entry at `uRec = 0`.
        const sideShare = 1 - cosRoll * cosRoll;
        const startHipsPitch = mix(DIVE_KEYS.pitchSlideBack, DIVE_KEYS.pitchSlideFwd, fwd) * RAD;
        const startChestPitch = mix(
          mix(DIVE_KEYS.torsoProneBack, DIVE_KEYS.torsoProneFwd, fwd),
          DIVE_KEYS.torsoSideProne,
          sideShare * 0.5,
        ) * RAD;
        const hipsQStart = qDiveYaw
          .clone()
          .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), startHipsPitch))
          .multiply(qHipsRoll);
        const chestQStart = qDiveYaw
          .clone()
          .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), startChestPitch))
          .multiply(qChestRoll);

        // Weight-shift roll dips left shoulder toward the floor-braced left palm (-12° prone, -16° supine technical stand-up post).
        const braceRoll = -mix(16, 12, fwd) * RAD * smooth(0.05, 0.2, uRec) * (1 - smooth(0.38, 0.62, uRec));
        const supineHipsDeg = 22 * (1 - smooth(0.5, 0.92, uRec));
        const supineChestDeg = 26 * (1 - smooth(0.5, 0.92, uRec));
        const lungeHipsRad = mix(supineHipsDeg * RAD, pitchRad, fwd);
        const lungeChestRad = mix(supineChestDeg * RAD, chestPitchRad, fwd);
        const hipsQLunge = qAimYaw
          .clone()
          .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), lungeHipsRad))
          .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), braceRoll));
        const chestQLunge = qAimYaw
          .clone()
          .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), lungeChestRad))
          .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), braceRoll));

        // Prone aligns with `hero.yaw` quickly; supine stays reclined slightly longer onto the bracing left palm before crunching forward over `0.06..0.52`.
        const orientK = smooth(mix(0.06, 0, fwd), mix(0.52, 0.14, fwd), uRec);
        hipsQ = hipsQStart.slerp(hipsQLunge, orientK);
        chestQ = chestQStart.slerp(chestQLunge, orientK);

        // Keep hips positioned over/slightly ahead of the planted right foot (`z = -0.035`) during mid-lunge so `thighR` angles cleanly downward inside the coat instead of punching out horizontally!
        const proneShift = uRec < 0.3
          ? mix(0, -0.03, smooth(0.06, 0.3, uRec))
          : uRec < 0.56
            ? mix(-0.03, 0.03, smooth(0.3, 0.56, uRec))
            : mix(0.03, 0, smooth(0.56, 0.88, uRec));
        const supineShift = uRec < 0.36
          ? mix(0, -0.06, smooth(0, 0.36, uRec))
          : mix(-0.06, 0, smooth(0.36, 0.86, uRec));
        const shiftAhead = mix(supineShift, proneShift, fwd);
        // Subtle lateral shift toward the planted right foot as weight transfers off the bracing left hand.
        const shiftLeft = -0.035 * smooth(0.32, 0.5, uRec) * (1 - smooth(0.68, 0.9, uRec));
        hipsOffX = aimAhead.x * shiftAhead + aimLeft.x * shiftLeft;
        hipsOffZ = aimAhead.z * shiftAhead + aimLeft.z * shiftLeft;
      }

      const hipsP = new Vector3(at.x + hipsOffX, hipY, at.z + hipsOffZ);
      const chestP = hipsP.clone().add(HIPS_TO_CHEST.clone().applyQuaternion(hipsQ));
      const neckP = chestP.clone().add(CHEST_TO_NECK.clone().applyQuaternion(chestQ));

      // Head tracks live 3D crosshair aim within natural neck limits relative to chest.
      const [aimX, aimY, aimZ] = lookOf(hero.yaw, hero.pitch);
      const aimDir = new Vector3(aimX, aimY, aimZ).normalize();
      const invChestQ = chestQ.clone().invert();
      const localAim = aimDir.clone().applyQuaternion(invChestQ);
      const localUp = UP.clone().applyQuaternion(invChestQ);
      const headYaw = clamp(Math.atan2(localAim.x, Math.max(0.15, localAim.z)), -55 * RAD, 55 * RAD);
      const headPitch = clamp(-Math.asin(clamp(localAim.y, -0.96, 0.96)), -68 * RAD, 42 * RAD);
      const headRoll = clamp(Math.atan2(-localUp.x, Math.max(0.2, localUp.y)) * 0.45, -24 * RAD, 24 * RAD);
      const headQ = chestQ
        .clone()
        .multiply(new Quaternion().setFromAxisAngle(UP, headYaw))
        .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), headPitch))
        .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), headRoll));

      const poses = {
        hips: { p: hipsP, q: hipsQ },
        chest: { p: chestP, q: chestQ },
        head: { p: neckP, q: headQ },
      } as Record<Bone, BonePose>;

      // Determine lead/trail leg asymmetry from dive direction.
      const leadIdx: 0 | 1 = stepKind === "left" ? 0 : 1;

      if (dive.phase !== "recover") {
        recoverFeet = null;
        if (dive.t < DIVE.prone - 0.065) braceAnchor = null;
        // Direct anatomical leg pose in hips-local space (auto-rolls with prone/side/supine), then floor-safe IK if low.
        const airU = dive.phase === "air" ? clamp01((dive.t - DIVE.launch) / (DIVE.air - DIVE.launch)) : 0;
        const launchU = dive.phase === "launch" ? clamp01(dive.t / DIVE.launch) : 1;
        const scissorDrift = dive.phase === "air" ? Math.sin(airU * Math.PI) * 5 * RAD : 0;
        const supineBlend = smooth(0.25, -0.85, cosRoll);
        const sideShare = 1 - cosRoll * cosRoll;

        for (let i = 0; i < 2; i++) {
          const leg = REST.legs[i]!;
          const isLead = i === leadIdx;
          const [thighB, shinB, footB] = leg.bones;
          const hipWorld = hipsP.clone().add(leg.hip.clone().sub(REST.hips).applyQuaternion(hipsQ));

          let hipFlexDeg: number;
          let kneeBendDeg: number;
          let abductDeg: number;
          let footTipDeg: number;

          const airHipTarget = mix(
            isLead ? DIVE_KEYS.airLeadHipFlex : DIVE_KEYS.airTrailHipFlex,
            isLead ? DIVE_KEYS.supineAirLeadHipFlex : DIVE_KEYS.supineAirTrailHipFlex,
            supineBlend,
          );
          const airKneeTarget =
            mix(
              isLead ? DIVE_KEYS.airLeadKneeBend : DIVE_KEYS.airTrailKneeBend,
              isLead ? DIVE_KEYS.supineAirLeadKneeBend : DIVE_KEYS.supineAirTrailKneeBend,
              supineBlend,
            ) + (isLead ? 12 : DIVE_KEYS.sideTrailExtraKneeBend) * sideShare;
          const airFootTarget = mix(DIVE_KEYS.airFootPoint, 8, supineBlend);

          if (dive.phase === "launch") {
            const k = smooth(0, 1, launchU);
            // Keep feet near ground during launch coil, sweeping smoothly into air scissor across launch -> early air.
            hipFlexDeg = mix(isLead ? 18 : 6, mix(isLead ? 16 : -2, isLead ? 28 : 16, supineBlend), k);
            kneeBendDeg = mix(22, mix(isLead ? 26 : 16, isLead ? 38 : 30, supineBlend), k);
            abductDeg = mix(3, DIVE_KEYS.airAbduct, k);
            footTipDeg = mix(4, mix(18, 6, supineBlend), k);
          } else if (dive.phase === "air") {
            const airIn = smooth(0, 0.5, airU);
            const launchEndFlex = mix(isLead ? 16 : -2, isLead ? 28 : 16, supineBlend);
            const launchEndKnee = mix(isLead ? 26 : 16, isLead ? 38 : 30, supineBlend);
            const targetFlex = airHipTarget + (isLead ? 1 : -1) * (scissorDrift / RAD);
            hipFlexDeg = mix(launchEndFlex, targetFlex, airIn);
            kneeBendDeg = mix(launchEndKnee, airKneeTarget, airIn);
            abductDeg = DIVE_KEYS.airAbduct;
            footTipDeg = mix(mix(18, 6, supineBlend), airFootTarget, airIn);
          } else {
            // `slide` or `prone`: forward prone lies flat with grounded boots (`d1`); supine flexes hips + knees with planted heels (`d3`).
            const settle = dive.phase === "slide" ? smooth(DIVE.air, DIVE.slide, dive.t) : 1;
            const groundHip = mix(
              isLead ? 12 : 10,
              isLead ? DIVE_KEYS.supineGroundLeadHipFlex : DIVE_KEYS.supineGroundTrailHipFlex,
              supineBlend,
            ) + (isLead ? 6 : -4) * sideShare;
            const groundKnee =
              mix(
                isLead ? DIVE_KEYS.groundLeadKneeBend : DIVE_KEYS.groundTrailKneeBend,
                isLead ? DIVE_KEYS.supineGroundLeadKneeBend : DIVE_KEYS.supineGroundTrailKneeBend,
                supineBlend,
              ) + (isLead ? 14 : DIVE_KEYS.sideTrailExtraKneeBend) * sideShare;
            const groundFoot = mix(64, -14, supineBlend);
            hipFlexDeg = mix(airHipTarget, groundHip, settle);
            kneeBendDeg = mix(airKneeTarget, groundKnee, settle);
            abductDeg = mix(DIVE_KEYS.airAbduct, DIVE_KEYS.groundAbduct, settle);
            footTipDeg = mix(airFootTarget, groundFoot, settle);
          }

          const qHipLocal = new Quaternion()
            .setFromAxisAngle(new Vector3(0, 0, 1), leg.side * abductDeg * RAD)
            .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -hipFlexDeg * RAD));
          const thighQ = hipsQ.clone().multiply(qHipLocal);
          const kneeWorld = hipWorld.clone().add(leg.knee.clone().sub(leg.hip).applyQuaternion(thighQ));

          const shinQ = thighQ.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), kneeBendDeg * RAD));
          const ankleWorld = kneeWorld.clone().add(leg.ankle.clone().sub(leg.knee).applyQuaternion(shinQ));

          // Continuous floor-safe 2-bone IK: reproduces exact FK when airborne and smoothly clears the floor when low.
          const minAnkleY = DIVE_KEYS.padAnkle + 0.015;
          const safeAnkle = ankleWorld.clone();
          if (safeAnkle.y < minAnkleY + 0.08) {
            const liftAmt = smooth(minAnkleY + 0.08, minAnkleY - 0.08, safeAnkle.y);
            safeAnkle.y = mix(safeAnkle.y, Math.max(safeAnkle.y, minAnkleY), liftAmt);
            safeAnkle.y = Math.max(safeAnkle.y, minAnkleY);
          }
          const line = ankleWorld.clone().sub(hipWorld).normalize();
          const fkBend = kneeWorld.clone().sub(hipWorld);
          fkBend.addScaledVector(line, -fkBend.dot(line));
          const fkPole = fkBend.lengthSq() > 1e-6
            ? fkBend.normalize()
            : new Vector3(0, 0, 1).applyQuaternion(hipsQ).normalize();
          const hipsSide = new Vector3(leg.side, 0, 0).applyQuaternion(hipsQ);
          const kneeLow = smooth(DIVE_KEYS.padKnee + 0.1, DIVE_KEYS.padKnee - 0.05, kneeWorld.y);
          const desiredLegPole = fkPole
            .clone()
            .addScaledVector(hipsSide, 0.45 * kneeLow)
            .addScaledVector(UP, 1.35 * kneeLow)
            .normalize();
          const legDir = safeAnkle.clone().sub(hipWorld).normalize();
          const pole = advancePole(legPoles[i]!, desiredLegPole, legDir, poleStepLeg);
          legPoles[i] = pole;
          const solved = solveTwoBone(hipWorld, safeAnkle, leg.hip, leg.knee, leg.ankle, pole, hipsQ);
          const footQ = solved.second.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), footTipDeg * RAD));
          poses[thighB] = { p: hipWorld, q: solved.first };
          poses[shinB] = { p: solved.mid, q: solved.second };
          poses[footB] = { p: solved.end, q: footQ };
        }

        // Keep entire Stage-1 body cleanly above the floor while preserving exact bone lengths.
        const margin = stage1FloorMargin(poses);
        if (margin < 0) shiftStage1(poses, -margin);
      } else {
        // ---------- PHASE 5: RECOVER (ASYMMETRIC RUNNER'S-LUNGE / HALF-KNEEL COMBAT GET-UP) ----------
        const uRec = clamp01((dive.t - DIVE.prone) / (DIVE.total - DIVE.prone));
        const aimAhead = new Vector3(Math.sin(hero.yaw), 0, Math.cos(hero.yaw));
        const aimLeft = new Vector3(Math.cos(hero.yaw), 0, -Math.sin(hero.yaw));
        // Right leg (`i = 1`, contralateral to bracing left hand) drives forward and plants first into a half-kneel lunge;
        // Left leg (`i = 0`) supports from the rear lunge and steps forward into `STAND_FEET[0]` as the body drives upright.
        const recLeadIdx: 0 | 1 = 1;

        // Latch starting prone/side/supine ankles, rear-lunge push-off target, and world-space standing plant spots on recover entry.
        if (!recoverFeet) {
          const prev = tailPose ?? basePoses;
          const makeFoot = (i: 0 | 1): RecoverFoot => {
            const leg = REST.legs[i]!;
            const [thighB, shinB, footB] = leg.bones;
            const startAnkle = prev[footB].p.clone();
            const startFootQ = prev[footB].q.clone();
            const line = startAnkle.clone().sub(prev[thighB].p);
            const lineLen = line.length();
            const bend = prev[shinB].p.clone().sub(prev[thighB].p);
            if (lineLen > 1e-5) {
              line.multiplyScalar(1 / lineLen);
              bend.addScaledVector(line, -bend.dot(line));
            }
            const startPole = bend.lengthSq() > 1e-6 ? bend.normalize() : aimAhead.clone().addScaledVector(UP, 0.4).normalize();
            const [outX, fwdZ] = STAND_FEET[i]!;
            const plantX = at.x + aimLeft.x * outX + aimAhead.x * fwdZ;
            const plantZ = at.z + aimLeft.z * outX + aimAhead.z * fwdZ;
            const plantYaw = hero.yaw + leg.side * TURNED_OUT;
            const plantAt = i === recLeadIdx ? DIVE_KEYS.recoverPlantLead : DIVE_KEYS.recoverPlantTrail;

            // Grounded half-kneel lunge anchor for the trailing leg before its forward step-up (`u 0.48..0.78`):
            // - Prone (`fwd -> 1`): gathers into a bent athletic half-kneel (`z ≈ -0.50 m`, heel lifted on toes at `y = ANKLE + 0.08 m` matching `d2.mp4 f031/f036`) so the rear knee bends cleanly (~95°) without a stiff straight plank or rear coat fin.
            // - Sideways (`fwd ≈ 0.5`): gathers gently ~32% from `startAnkle` toward standing without dragging across the pelvis.
            // - Supine (`fwd -> 0`): stays staggered wider/forward on the left (`+0.26, +0.20`) so knees don't punch symmetrically through the closed coat front.
            const proneLunge = new Vector3(
              at.x + aimLeft.x * (leg.side * 0.14) - aimAhead.x * 0.5,
              ANKLE + 0.075,
              at.z + aimLeft.z * (leg.side * 0.14) - aimAhead.z * 0.5,
            );
            const supineLunge = new Vector3(
              at.x + aimLeft.x * (leg.side * 0.26) + aimAhead.x * 0.2,
              ANKLE + 0.01,
              at.z + aimLeft.z * (leg.side * 0.26) + aimAhead.z * 0.2,
            );
            const sideGather = startAnkle.clone().lerp(new Vector3(plantX, ANKLE + 0.015, plantZ), 0.32);
            sideGather.y = ANKLE + 0.015;
            const sideW = 1 - Math.abs(cosRoll);
            const lungeAnkle = supineLunge.clone().lerp(proneLunge, fwd).lerp(sideGather, smooth(0.25, 0.85, sideW));
            // Toes planted, heel lifted into push-off angle (`+42°` plantarflexed in prone half-kneel, flat-ish in supine).
            const lungeTip = mix(8, 42, fwd) * RAD;
            const lungeFootQ = new Quaternion()
              .setFromAxisAngle(UP, plantYaw)
              .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), lungeTip));
            return { startAnkle, startFootQ, startPole, lungeAnkle, lungeFootQ, plantX, plantZ, plantYaw, plantAt, planted: false };
          };
          recoverFeet = [makeFoot(0), makeFoot(1)];
        }

        // Keep torso above floor using exact prone clearances so `prone -> recover` has zero vertical jump.
        const headTopR = poses.head.p.clone().add(HEAD_TOP_LOCAL.clone().applyQuaternion(poses.head.q));
        const shoLY = poses.chest.p.clone().add(REST.arms[0]!.shoulder.clone().sub(REST.chest).applyQuaternion(poses.chest.q)).y;
        const shoRY = poses.chest.p.clone().add(REST.arms[1]!.shoulder.clone().sub(REST.chest).applyQuaternion(poses.chest.q)).y;
        const torsoMargin = Math.min(
          poses.hips.p.y - DIVE_KEYS.padHips,
          poses.chest.p.y - DIVE_KEYS.padChest,
          poses.head.p.y - DIVE_KEYS.padHead,
          headTopR.y - 0.09,
          shoLY - DIVE_KEYS.padShoulder,
          shoRY - DIVE_KEYS.padShoulder,
        );
        if (torsoMargin < 0) {
          poses.hips.p.y -= torsoMargin;
          poses.chest.p.y -= torsoMargin;
          poses.head.p.y -= torsoMargin;
        }

        // Compute staggered asymmetric ankle goals:
        // - Lead foot (right): stays grounded during initial push-up (`0..0.10`), swings cleanly forward with slight outward knee clearance (`0.10..0.42`), then locks flat on floor.
        // - Trail foot (left): gathers into a grounded rear lunge (`0..0.46`) supporting weight on toes behind the hip, then steps forward (`0.46..0.76`) to its forward standing spot.
        const footGoals: { ankle: Vector3; footQ: Quaternion; planted: boolean; isTrailLunge: boolean }[] = [];
        for (let i = 0; i < 2; i++) {
          const rf = recoverFeet[i]!;
          const isLead = i === recLeadIdx;

          if (!rf.planted && uRec >= rf.plantAt) {
            rf.planted = true;
            landed = true;
          }

          if (rf.planted) {
            // Foot stays anchored at its exact planted world `(plantX, plantZ)` while the body rises (`< 1 cm` slide).
            const tipDeg = -10 * (1 - smooth(rf.plantAt, Math.min(0.92, rf.plantAt + 0.16), uRec));
            const sole = tipped(0, tipDeg, 0);
            const anklePos = new Vector3(
              rf.plantX + Math.sin(rf.plantYaw) * sole.z,
              sole.y,
              rf.plantZ + Math.cos(rf.plantYaw) * sole.z,
            );
            const footQ = new Quaternion()
              .setFromAxisAngle(UP, rf.plantYaw)
              .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -tipDeg * RAD));
            footGoals.push({ ankle: anklePos, footQ, planted: true, isTrailLunge: false });
          } else if (isLead) {
            // Delay lead-leg forward drive until the push-up has lifted the chest (`u >= 0.16` in prone) so legs stay quiet during initial press.
            const swingStart = mix(0.08, 0.16, fwd);
            const k = smooth(swingStart, rf.plantAt, uRec);
            const targetSole = tipped(0, -10, 0);
            const targetAnkle = new Vector3(
              rf.plantX + Math.sin(rf.plantYaw) * targetSole.z,
              targetSole.y,
              rf.plantZ + Math.cos(rf.plantYaw) * targetSole.z,
            );
            const anklePos = rf.startAnkle.clone().lerp(targetAnkle, k);
            // Keep the lead leg tracking straight forward through the coat's front split in prone, and slightly staggered outside in supine.
            const outSwing = -mix(0.08, 0.0, fwd) * Math.sin(Math.PI * k);
            anklePos.addScaledVector(aimLeft, outSwing);
            const arcLift = mix(0.02, 0.045, fwd) * Math.sin(Math.PI * k);
            anklePos.y = Math.max(ANKLE + 0.005, anklePos.y + arcLift);
            const targetFootQ = new Quaternion()
              .setFromAxisAngle(UP, rf.plantYaw)
              .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 10 * RAD));
            const footQ = rf.startFootQ.clone().slerp(targetFootQ, k);
            footGoals.push({ ankle: anklePos, footQ, planted: false, isTrailLunge: false });
          } else {
            const stepStart = 0.48;
            if (uRec < stepStart) {
              // Gather rear foot smoothly into the compact half-kneel lunge (`z ≈ -0.50 m`) synced with hip rise (`u 0.16..0.48`)!
              const g = smooth(0.16, stepStart, uRec);
              const anklePos = rf.startAnkle.clone().lerp(rf.lungeAnkle, g);
              anklePos.y = Math.max(ANKLE + 0.006, anklePos.y);
              const footQ = rf.startFootQ.clone().slerp(rf.lungeFootQ, g);
              footGoals.push({ ankle: anklePos, footQ, planted: false, isTrailLunge: true });
            } else {
              // Forward step-up: trail foot pushes off rear toes and steps smoothly forward to `STAND_FEET[0]`.
              const k = smooth(stepStart, rf.plantAt, uRec);
              const targetSole = tipped(0, -10, 0);
              const targetAnkle = new Vector3(
                rf.plantX + Math.sin(rf.plantYaw) * targetSole.z,
                targetSole.y,
                rf.plantZ + Math.cos(rf.plantYaw) * targetSole.z,
              );
              const anklePos = rf.lungeAnkle.clone().lerp(targetAnkle, k);
              const arcLift = mix(0.035, 0.075, fwd) * Math.sin(Math.PI * k);
              anklePos.y = Math.max(ANKLE + 0.006, anklePos.y + arcLift);
              const targetFootQ = new Quaternion()
                .setFromAxisAngle(UP, rf.plantYaw)
                .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 10 * RAD));
              const footQ = rf.lungeFootQ.clone().slerp(targetFootQ, k);
              footGoals.push({ ankle: anklePos, footQ, planted: false, isTrailLunge: false });
            }
          }
        }

        // Ensure hips stay within natural leg reach of planted feet while rising.
        for (let i = 0; i < 2; i++) {
          if (!footGoals[i]!.planted) continue;
          const leg = REST.legs[i]!;
          const hipOffset = leg.hip.clone().sub(REST.hips).applyQuaternion(hipsQ);
          const hipW = poses.hips.p.clone().add(hipOffset);
          const ank = footGoals[i]!.ankle;
          const horizSq = (ank.x - hipW.x) ** 2 + (ank.z - hipW.z) ** 2;
          const maxReach = LEG_MAX * 0.992;
          if (horizSq < maxReach * maxReach) {
            const maxHipY = ank.y + Math.sqrt(maxReach * maxReach - horizSq) - hipOffset.y;
            if (poses.hips.p.y > maxHipY) {
              const drop = poses.hips.p.y - maxHipY;
              poses.hips.p.y -= drop;
              poses.chest.p.y -= drop;
              poses.head.p.y -= drop;
            }
          }
        }

        const facingAim = new Quaternion().setFromAxisAngle(UP, hero.yaw);
        for (let i = 0; i < 2; i++) {
          const leg = REST.legs[i]!;
          const rf = recoverFeet[i]!;
          const isLead = i === recLeadIdx;
          const [thighB, shinB, footB] = leg.bones;
          const hipWorld = poses.hips.p.clone().add(leg.hip.clone().sub(REST.hips).applyQuaternion(hipsQ));
          const goal = footGoals[i]!;

          // Lead knee drives cleanly forward (+Z) through the coat's front split; rear lunge knee ALWAYS bends anatomically forward/down (NEVER flipping backward!).
          const standPole = aimAhead
            .clone()
            .addScaledVector(aimLeft, leg.side * 0.16)
            .addScaledVector(UP, isLead ? 0.12 * (1 - uRec) : 0.06 * (1 - uRec))
            .normalize();
          let desiredPole: Vector3;
          if (isLead) {
            const pb = smooth(0.06, 0.38, uRec);
            const arcLift = Math.sin(Math.PI * pb);
            desiredPole = rf.startPole
              .clone()
              .lerp(standPole, pb)
              .addScaledVector(UP, 0.22 * arcLift)
              .addScaledVector(aimLeft, leg.side * 0.12 * arcLift);
          } else {
            // Trail knee in rear lunge points strictly FORWARD (`+aimAhead`, slight `+UP`): projected perpendicular to a
            // back-angled leg, `+aimAhead` automatically bends the knee anatomically forward-down without opposing `startPole`!
            const lungePole = aimAhead
              .clone()
              .multiplyScalar(0.95)
              .addScaledVector(aimLeft, leg.side * 0.14)
              .addScaledVector(UP, mix(0.28, 0.08, fwd))
              .normalize();
            const toLunge = smooth(0.04, 0.34, uRec);
            const toStand = smooth(0.48, 0.78, uRec);
            desiredPole = rf.startPole.clone().lerp(lungePole, toLunge).lerp(standPole, toStand);
          }
          if (desiredPole.lengthSq() < 1e-6) desiredPole.copy(standPole);
          else desiredPole.normalize();

          // Keep the knee cleanly above the floor WITHOUT flipping it backward behind the hip:
          // when the rear leg is trailing (`isTrailLunge`), extend `goal.ankle` slightly further back/down if needed
          // instead of flipping the knee pole to `+UP` (which would hyperextend the knee backward!).
          const goalAnkle = goal.ankle.clone();
          const rearExtW = goal.isTrailLunge ? smooth(0.25, 0.55, fwd) * (1 - smooth(0.36, 0.48, uRec)) : 0;
          if (rearExtW > 1e-4) {
            const probeRear = solveTwoBone(hipWorld, goalAnkle, leg.hip, leg.knee, leg.ankle, desiredPole, facingAim);
            if (probeRear.mid.y < DIVE_KEYS.padKnee + 0.01) {
              // Gently extend rear lunge only as much as needed while hips are still low so the anatomical knee stays >= padKnee without stiffening into a plank.
              const hdx = goalAnkle.x - hipWorld.x;
              const hdz = goalAnkle.z - hipWorld.z;
              const hlen = Math.hypot(hdx, hdz) || 1;
              const needDist = Math.min(LEG_MAX * 0.9, hipWorld.distanceTo(goalAnkle) + (DIVE_KEYS.padKnee + 0.012 - probeRear.mid.y) * 0.95 * rearExtW);
              const dy = goalAnkle.y - hipWorld.y;
              const wantHoriz = Math.sqrt(Math.max(0.04, needDist * needDist - dy * dy));
              if (wantHoriz > hlen) {
                const s = wantHoriz / hlen;
                goalAnkle.x = hipWorld.x + hdx * s;
                goalAnkle.z = hipWorld.z + hdz * s;
              }
            }
          }
          const finalLegDir = goalAnkle.clone().sub(hipWorld).normalize();
          let pole = advancePole(legPoles[i]!, desiredPole, finalLegDir, poleStepLeg);
          let solved = solveTwoBone(hipWorld, goalAnkle, leg.hip, leg.knee, leg.ankle, pole, facingAim);
          if (!goal.isTrailLunge && solved.mid.y < DIVE_KEYS.padKnee) {
            pole = advancePole(pole, UP, finalLegDir, 0.07);
            solved = solveTwoBone(hipWorld, goalAnkle, leg.hip, leg.knee, leg.ankle, pole, facingAim);
          }
          legPoles[i] = pole;
          poses[thighB] = { p: hipWorld, q: solved.first };
          poses[shinB] = { p: solved.mid, q: solved.second };
          poses[footB] = { p: solved.end, q: goal.footQ };
        }
      }

      // ---------- STAGE 2: WORLD-SPACE 2-BONE ARM + WEAPON AIM IK ----------

      const shoL = poses.chest.p.clone().add(REST.arms[0]!.shoulder.clone().sub(REST.chest).applyQuaternion(poses.chest.q));
      const shoR = poses.chest.p.clone().add(REST.arms[1]!.shoulder.clone().sub(REST.chest).applyQuaternion(poses.chest.q));
      const chestLeft = new Vector3(1, 0, 0).applyQuaternion(poses.chest.q);
      const chestUp = new Vector3(0, 1, 0).applyQuaternion(poses.chest.q);
      const chestFront = new Vector3(0, 0, 1).applyQuaternion(poses.chest.q);

      // Subtle Max Payne cant around barrel axis during sideways airborne/prone roll; barrel direction stays exact.
      const sideRollSin = Math.sin(chestRoll);
      const cant = -sideRollSin * 14 * RAD * smooth(20 * RAD, 75 * RAD, pitchRad);
      const gun = diveWeaponFrame(hero.yaw, hero.pitch, ctx.kick, ctx.down, cant);

      // Place right wrist in front of right shoulder along exact `gun.along`, within reach & clear of chest/floor.
      const supineAim = smooth(0.15, -0.85, cosRoll) * smooth(20 * RAD, 70 * RAD, pitchRad);
      const sideAim = (1 - cosRoll * cosRoll) * smooth(20 * RAD, 70 * RAD, pitchRad);
      const baseReach = clamp(ctx.reach - ctx.kick * ctx.kickBack + 0.1 * supineAim + 0.11 * sideAim, 0.18, 0.52);
      const inward = ctx.support ? 0.055 : 0.095;
      const drop = (ctx.support ? 0.035 : 0.01) + ctx.down * 0.1;
      const anchorR = shoR
        .clone()
        .addScaledVector(gun.left, inward)
        .addScaledVector(gun.up, -drop)
        .addScaledVector(UP, 0.15 * supineAim)
        .addScaledVector(gun.along, 0.06 * supineAim);
      const wristR = anchorR.clone().addScaledVector(gun.along, baseReach);

      // Keep weapon hand clear of torso cylinder.
      const chestCenter = poses.chest.p.clone().addScaledVector(chestUp, 0.18);
      const fromChest = wristR.clone().sub(chestCenter);
      const minTorsoDist = 0.2;
      if (fromChest.length() < minTorsoDist) {
        wristR.copy(chestCenter).addScaledVector(gun.along, minTorsoDist);
      }

      // Clamp right wrist above floor and within exact right-arm reach.
      wristR.y = Math.max(wristR.y, DIVE_KEYS.padWrist + 0.015);
      const toR = wristR.clone().sub(shoR);
      const maxArmR = ARM_MAX * 0.965;
      if (toR.length() > maxArmR) {
        wristR.copy(shoR).addScaledVector(toR.normalize(), maxArmR);
        wristR.y = Math.max(wristR.y, DIVE_KEYS.padWrist + 0.015);
      }

      // For two-handed weapons, if the forend support target exceeds left-arm reach, pull `wristR` gently closer to `shoL`.
      const computeSupportWristL = (wR: Vector3): { wrist: Vector3; fingers: Vector3; palm: Vector3 } => {
        const heldPos = wR.clone().addScaledVector(gun.along, 0.128).addScaledVector(gun.left, 0.029);
        const [supUp, supAlong, supLeft] = ctx.support!;
        const supWorld = heldPos
          .clone()
          .addScaledVector(gun.up, supUp)
          .addScaledVector(gun.along, supAlong)
          .addScaledVector(gun.left, supLeft);
        const fingersL = gun.along.clone().multiplyScalar(0.78).addScaledVector(gun.left, -0.62).normalize();
        const palmL = gun.up.clone().multiplyScalar(0.94).addScaledVector(gun.left, -0.25).normalize();
        const wrist = supWorld.clone().addScaledVector(fingersL, -0.095).addScaledVector(palmL, -0.024);
        return { wrist, fingers: fingersL, palm: palmL };
      };

      if (ctx.support) {
        const sup = computeSupportWristL(wristR);
        const distL = sup.wrist.distanceTo(shoL);
        const maxArmL = ARM_MAX * 0.965;
        if (distL > maxArmL) {
          const pullDir = shoL.clone().sub(sup.wrist).normalize();
          const pull = Math.min(distL - maxArmL + 0.01, 0.16);
          wristR.addScaledVector(pullDir, pull);
          wristR.y = Math.max(wristR.y, DIVE_KEYS.padWrist + 0.015);
          const recheckR = wristR.clone().sub(shoR);
          if (recheckR.length() > maxArmR) {
            wristR.copy(shoR).addScaledVector(recheckR.normalize(), maxArmR);
          }
        }
      }

      // Solve arm 2-bone IK with C1-smooth floor-safe elbow pole flaring and continuous pole tracking.
      const solveFloorSafeArm = (
        sideIdx: 0 | 1,
        shoulder: Vector3,
        wristGoal: Vector3,
        basePole: Vector3,
      ): { elbow: Vector3; wrist: Vector3; upperQ: Quaternion; foreQ: Quaternion } => {
        const arm = REST.arms[sideIdx]!;
        const armDir = wristGoal.clone().sub(shoulder);
        const armDirUnit = armDir.lengthSq() > 1e-6 ? armDir.normalize() : new Vector3(0, -1, 0);

        let desiredPole = basePole.clone();
        const probe = solveTwoBone(shoulder, wristGoal, arm.shoulder, arm.elbow, arm.wrist, desiredPole, poses.chest.q);
        const flare = smooth(DIVE_KEYS.padElbow + 0.14, DIVE_KEYS.padElbow - 0.06, probe.mid.y);
        if (flare > 1e-4) {
          desiredPole = basePole
            .clone()
            .addScaledVector(chestLeft, arm.side * 0.85 * flare)
            .addScaledVector(UP, 1.85 * flare)
            .normalize();
          const probe2 = solveTwoBone(shoulder, wristGoal, arm.shoulder, arm.elbow, arm.wrist, desiredPole, poses.chest.q);
          if (probe2.mid.y < DIVE_KEYS.padElbow) {
            const extra = smooth(DIVE_KEYS.padElbow + 0.04, DIVE_KEYS.padElbow - 0.08, probe2.mid.y);
            desiredPole = desiredPole.clone().lerp(UP, extra).normalize();
          }
        }

        let trackedPole = advancePole(armPoles[sideIdx]!, desiredPole, armDirUnit, poleStepArm);
        let solved = solveTwoBone(shoulder, wristGoal, arm.shoulder, arm.elbow, arm.wrist, trackedPole, poses.chest.q);
        if (solved.mid.y < DIVE_KEYS.padElbow) {
          // If rate-limited pole still lets elbow dip below floor, nudge upward toward world UP without flipping.
          trackedPole = advancePole(trackedPole, UP, armDirUnit, 0.18);
          solved = solveTwoBone(shoulder, wristGoal, arm.shoulder, arm.elbow, arm.wrist, trackedPole, poses.chest.q);
        }
        armPoles[sideIdx] = trackedPole;
        return { elbow: solved.mid, wrist: solved.end, upperQ: solved.first, foreQ: solved.second };
      };

      const poleR = chestLeft
        .clone()
        .multiplyScalar(-0.75)
        .addScaledVector(UP, mix(-0.55, -0.2, supineAim))
        .addScaledVector(chestFront, mix(-0.25, 0.45, supineAim))
        .normalize();
      const armR = solveFloorSafeArm(1, shoR, wristR, poleR);
      const handRQ = graspWorld(gun.along, gun.left, 1);
      poses.armR = { p: shoR, q: armR.upperQ };
      poses.foreR = { p: armR.elbow, q: armR.foreQ };
      poses.handR = { p: armR.wrist, q: handRQ };
      poses.heldR = carriedWorld(poses.handR, 1);

      // Left arm: two-handed forend support (`crescent`/`telescope`/etc.) or pistol support + get-up ground brace (`lamplighter`).
      let wristL: Vector3;
      let fingersL: Vector3;
      let palmL: Vector3;

      if (ctx.support) {
        const sup = computeSupportWristL(armR.wrist);
        wristL = sup.wrist;
        fingersL = sup.fingers;
        palmL = sup.palm;
      } else {
        // One-handed pistol: raised Weaver support grip cupped cleanly on the revolver handle, relaxing to balance or push-up brace.
        const weaverWrist = armR.wrist
          .clone()
          .addScaledVector(gun.left, 0.088)
          .addScaledVector(gun.up, -0.01)
          .addScaledVector(gun.along, 0.005);
        const weaverFingers = gun.along.clone().multiplyScalar(0.9).addScaledVector(gun.left, -0.45).normalize();
        const weaverPalm = gun.left
          .clone()
          .multiplyScalar(-0.9)
          .addScaledVector(gun.up, -0.1)
          .addScaledVector(gun.along, -0.42)
          .normalize();

        // When aiming far across the right flank, relax left arm into an athletic counterbalance pose rather than hyper-crossing chest.
        const crossBody = smooth(-0.35, -0.8, gun.along.dot(chestLeft));
        const balanceWrist = shoL
          .clone()
          .addScaledVector(chestLeft, 0.28)
          .addScaledVector(chestFront, 0.16)
          .addScaledVector(UP, -0.08);
        balanceWrist.y = Math.max(balanceWrist.y, DIVE_KEYS.padWrist + 0.04);
        const balanceFingers = chestLeft.clone().multiplyScalar(0.55).addScaledVector(chestFront, 0.75).addScaledVector(UP, -0.35).normalize();
        const balancePalm = UP.clone().multiplyScalar(-0.85).addScaledVector(chestLeft, -0.5).normalize();

        wristL = weaverWrist.lerp(balanceWrist, crossBody);
        fingersL = weaverFingers.lerp(balanceFingers, crossBody).normalize();
        palmL = weaverPalm.lerp(balancePalm, crossBody).normalize();
      }

      // Grounded off-hand floor push-up brace during `recover` (both one-handed and two-handed weapons):
      // Plants firmly flat on the floor beside the left shoulder (or behind-left hip in supine) through the
      // entire push-up press AND lead-foot plant (`u 0..0.44`), then pushes off smoothly back to the weapon (`u 0.44..0.74`).
      let braceW = 0;
      const aimAheadL = new Vector3(Math.sin(hero.yaw), 0, Math.cos(hero.yaw));
      const aimLeftL = new Vector3(Math.cos(hero.yaw), 0, -Math.sin(hero.yaw));
      if (dive.phase === "recover") {
        const uRec = clamp01((dive.t - DIVE.prone) / (DIVE.total - DIVE.prone));
        if (!braceAnchor) {
          const proneSpot = new Vector3(
            at.x + aimLeftL.x * 0.22 + aimAheadL.x * 0.16,
            DIVE_KEYS.padBrace + 0.004,
            at.z + aimLeftL.z * 0.22 + aimAheadL.z * 0.16,
          );
          const supineSpot = new Vector3(
            at.x + aimLeftL.x * 0.3 - aimAheadL.x * 0.18,
            DIVE_KEYS.padBrace + 0.004,
            at.z + aimLeftL.z * 0.3 - aimAheadL.z * 0.18,
          );
          braceAnchor = supineSpot.lerp(proneSpot, fwd);
        }
        const braceIn = smooth(0, 0.21, uRec);
        const braceOut = 1 - smooth(0.37, 0.67, uRec);
        braceW = braceIn * braceOut;
        if (braceW > 1e-4) {
          const bracePos = braceAnchor.clone();
          const braceToSho = bracePos.clone().sub(shoL);
          if (braceToSho.length() > ARM_MAX * 0.96) {
            bracePos.copy(shoL).addScaledVector(braceToSho.normalize(), ARM_MAX * 0.96);
            bracePos.y = Math.max(bracePos.y, DIVE_KEYS.padBrace);
          }
          const braceFingers = aimAheadL.clone().multiplyScalar(0.8).addScaledVector(aimLeftL, 0.6).normalize();
          const bracePalm = new Vector3(0, -1, 0);
          wristL.lerp(bracePos, braceW);
          fingersL.lerp(braceFingers, braceW).normalize();
          palmL.lerp(bracePalm, braceW).normalize();
        }
      }

      const minWristLY = dive.phase === "recover" ? DIVE_KEYS.padBrace : DIVE_KEYS.padWrist;
      wristL.y = Math.max(wristL.y, minWristLY);
      const toL = wristL.clone().sub(shoL);
      const maxArmL = ARM_MAX * 0.97;
      if (toL.length() > maxArmL) {
        wristL.copy(shoL).addScaledVector(toL.normalize(), maxArmL);
        wristL.y = Math.max(wristL.y, minWristLY);
      }

      const basePoleL = chestLeft
        .clone()
        .multiplyScalar(0.75)
        .addScaledVector(UP, mix(-0.5, -0.2, supineAim))
        .addScaledVector(chestFront, mix(-0.25, 0.45, supineAim))
        .normalize();
      const bracePoleL = aimLeftL
        .clone()
        .multiplyScalar(0.55)
        .addScaledVector(aimAheadL, -0.65)
        .addScaledVector(UP, 0.45)
        .normalize();
      const poleL = basePoleL.lerp(bracePoleL, braceW).normalize();
      const armL = solveFloorSafeArm(0, shoL, wristL, poleL);
      const handLQ = graspWorld(fingersL, palmL, 0);
      poses.armL = { p: shoL, q: armL.upperQ };
      poses.foreL = { p: armL.elbow, q: armL.foreQ };
      poses.handL = { p: armL.wrist, q: handLQ };
      poses.heldL = carriedWorld(poses.handL, 0);

      // ---------- SMOOTH ENTRY & RECOVER-EXIT BLENDING ----------

      const enterK = smooth(0, DIVE_KEYS.blendIn, dive.t);
      const exitK = dive.phase === "recover" ? smooth(DIVE.total - 0.1, DIVE.total, dive.t) : 0;
      const diveWeight = enterK * (1 - exitK);
      const finalPoses = blendPosesHierarchical(basePoses, poses, diveWeight);
      liftAboveFloor(finalPoses);

      writeAllPoses(bones, legs, finalPoses);
      tailPose = finalPoses;

      // ---------- COAT DRAG (`uDrag`) ----------

      if (ctx.drag) {
        const vx = hero.vx;
        const vz = hero.vz;
        const speed = Math.hypot(vx, vz);
        if (dive.phase === "air" || dive.phase === "launch") {
          const trail = Math.min(0.24, speed * 0.028) / (speed || 1);
          const airLiftDrag = dive.phase === "air" ? 0.06 * smooth(DIVE.launch, DIVE.launch + 0.1, dive.t) : 0.02;
          ctx.drag.x = -vx * trail;
          ctx.drag.y = airLiftDrag;
          ctx.drag.z = -vz * trail;
        } else if (dive.phase === "slide") {
          const trail = Math.min(0.14, speed * 0.02) / (speed || 1);
          ctx.drag.x = -vx * trail;
          ctx.drag.y = 0.025 * (1 - smooth(DIVE.air, DIVE.slide, dive.t));
          ctx.drag.z = -vz * trail;
        } else {
          ctx.drag.x = 0;
          ctx.drag.y = 0;
          ctx.drag.z = 0;
        }
      }
    },
  };
}
