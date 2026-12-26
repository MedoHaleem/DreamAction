import type { V3 } from "../../src/arena/banisher";
import type { HandPlace } from "../../src/ui/campaign/town/pose";
import { BONES, type Bone, JOINT } from "../../src/ui/campaign/town/skeleton";

/**
 * Pure kinematics for the banisher's arena dodge roll.
 * Pass 2: true tucked shoulder combat roll with hierarchical leg/spine curl,
 * low ground-hugging pivot, diagonal roll axis, and chest-tucked revolver.
 * World axes: +x left, +y up, +z forward.
 */

/** Full visual roll + spring-up recovery (gameplay dodge lasts 0.28s). */
export const ROLL_DURATION = 0.46;
/** End of the 360-degree tumble; the remainder rises out of the crouch into aim. */
export const ROLL_SPIN_END = 0.35;

export interface DodgeState {
  /** Seconds elapsed in the current visual roll, or null when idle. */
  time: number | null;
  /** Normalized world direction of the roll (dx, dz). */
  dx: number;
  dz: number;
}

export interface RollFrame {
  /** Normalized progress across the full roll animation, 0..1. */
  u: number;
  /** Full rotation angle around the roll axis, 0..2π. */
  angle: number;
  /** How tightly the body curls into a ball (legs, spine, head), 0..1. */
  tuck: number;
  /** Small launch lift at dive entry before ground clamping, in metres. */
  hop: number;
  /** Local height of the rotation pivot above ground (pre-clamp), in metres. */
  pivotY: number;
  /** Unit world axis of rotation for the roll direction (with subtle shoulder tilt). */
  axis: V3;
  /** Local forward yaw of the body when rolling, for athletic shoulder lead. */
  shoulderTilt: number;
}

const rad = Math.PI / 180;
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const norm3 = (x: number, y: number, z: number): V3 => {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
};

/**
 * Right-handed horizontal roll axis: `up × (dx, 0, dz) = (dz, 0, -dx)`.
 * Pure cardinal rolls tilt slightly across the right shoulder-to-left-hip diagonal
 * so the roll reads like an athletic tactical shoulder roll instead of a stiff plank.
 */
export function axisFor(dx: number, dz: number, diagonal = 0): V3 {
  const len = Math.hypot(dx, dz) || 1;
  const nx = dx / len;
  const nz = dz / len;
  const ax = nz;
  const az = -nx;
  if (diagonal === 0) return [ax, 0, az];
  // Rotate the horizontal roll axis by `diagonal` radians around Y for a diagonal shoulder roll.
  const c = Math.cos(diagonal);
  const s = Math.sin(diagonal);
  return norm3(ax * c + az * s, 0, -ax * s + az * c);
}

/** Advances the visual dodge-roll tracker from `hero.dodging` and direction. */
export function stepDodgeState(state: DodgeState, heroDodging: number | null, heroDx: number, heroDz: number, dt: number): DodgeState {
  if (heroDodging !== null) {
    const starting = state.time === null || heroDodging <= dt + 1e-4;
    return {
      time: heroDodging,
      dx: starting ? heroDx : state.dx,
      dz: starting ? heroDz : state.dz,
    };
  }
  if (state.time === null) return state;
  const next = state.time + dt;
  if (next >= ROLL_DURATION) return { time: null, dx: state.dx, dz: state.dz };
  return { time: next, dx: state.dx, dz: state.dz };
}

/** Evaluates the current roll angle, tuck amount, pivot height, and tilted axis. */
export function rollFrame(state: DodgeState): RollFrame | null {
  if (state.time === null) return null;
  const t = Math.max(0, Math.min(ROLL_DURATION, state.time));
  const u = t / ROLL_DURATION;

  // Snappy dive entry, steady athletic momentum over the shoulder, smooth foot plant.
  const s = Math.max(0, Math.min(1, t / ROLL_SPIN_END));
  const easedSpin = s < 0.42
    ? 2.2 * s * s
    : s < 0.85
      ? 0.388 + ((s - 0.42) / 0.43) * 0.54
      : 0.928 + (1 - (1 - (s - 0.85) / 0.15) ** 2) * 0.072;
  const angle = Math.min(1, Math.max(0, easedSpin)) * Math.PI * 2;

  // Fast tuck in, hold tight through inversion (u: 0.14..0.64), crisp spring-up exit.
  const tuckIn = smooth(0.0, 0.14, u);
  const tuckOut = 1 - smooth(0.64, 1.0, u);
  const tuck = tuckIn * tuckOut;

  // Tiny launch hop only at dive entry (keeps roll hugging the stone floor!).
  const hop = u < 0.32 ? Math.sin((u / 0.32) * Math.PI) * 0.055 : 0;

  // Low center of mass when tucked so the shoulder rides right along the floor.
  const pivotY = 0.88 - 0.44 * tuck;

  // Subtle ~15 deg shoulder-to-hip diagonal for a natural parkour/combat roll.
  const shoulderTilt = 0.24 * Math.sin(u * Math.PI);
  const axis = axisFor(state.dx, state.dz, 15 * rad);

  return { u, angle, tuck, hop, pivotY, axis, shoulderTilt };
}

/** Hand targets tucked tightly against the sternum so elbows and revolver stay inside the roll ball. */
export function rollHandTargets(): Record<1 | -1, HandPlace> {
  return {
    [-1]: { at: [-0.05, 1.08, 0.15], fingers: [0.45, -0.15, 0.88], palm: [0.92, 0.1, -0.3] },
    1: { at: [0.06, 1.07, 0.17], fingers: [-0.4, -0.15, 0.9], palm: [-0.92, 0.1, -0.3] },
  };
}

/** Builds a Rodrigues 3x3 rotation matrix (row-major) for unit axis (ux, uy, uz) and angle. */
function rodrigues(ux: number, uy: number, uz: number, angle: number): readonly number[] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = 1 - c;
  return [
    t * ux * ux + c, t * ux * uy - s * uz, t * ux * uz + s * uy,
    t * ux * uy + s * uz, t * uy * uy + c, t * uy * uz - s * ux,
    t * ux * uz - s * uy, t * uy * uz + s * ux, t * uz * uz + c,
  ];
}

/** Transforms a bone's local rest point into its current world position from `bones`. */
function worldPoint(bones: Float32Array, bone: Bone, local: V3): V3 {
  const b = BONES.indexOf(bone) * 16;
  return [
    bones[b]! * local[0] + bones[b + 4]! * local[1] + bones[b + 8]! * local[2] + bones[b + 12]!,
    bones[b + 1]! * local[0] + bones[b + 5]! * local[1] + bones[b + 9]! * local[2] + bones[b + 13]!,
    bones[b + 2]! * local[0] + bones[b + 6]! * local[1] + bones[b + 10]! * local[2] + bones[b + 14]!,
  ];
}

/**
 * Rotates a subset of bones in-place around an arbitrary world pivot `(px, py, pz)`
 * along a unit world axis `axis` by `angle`.
 */
function rotateBonesAround(bones: Float32Array, subset: readonly Bone[], px: number, py: number, pz: number, axis: V3, angle: number): void {
  if (Math.abs(angle) < 1e-5) return;
  const r = rodrigues(axis[0], axis[1], axis[2], angle);
  for (const bone of subset) {
    const base = BONES.indexOf(bone) * 16;
    for (let col = 0; col < 4; col++) {
      const i = base + col * 4;
      const isPos = col === 3;
      const dx = bones[i]! - (isPos ? px : 0);
      const dy = bones[i + 1]! - (isPos ? py : 0);
      const dz = bones[i + 2]! - (isPos ? pz : 0);
      bones[i] = (isPos ? px : 0) + r[0]! * dx + r[1]! * dy + r[2]! * dz;
      bones[i + 1] = (isPos ? py : 0) + r[3]! * dx + r[4]! * dy + r[5]! * dz;
      bones[i + 2] = (isPos ? pz : 0) + r[6]! * dx + r[7]! * dy + r[8]! * dz;
    }
  }
}

const UPPER_TUCK: readonly Bone[] = ["chest", "head", "armL", "foreL", "handL", "heldL", "armR", "foreR", "handR", "heldR"];
const HEAD_ONLY: readonly Bone[] = ["head"];
const LEG_L: readonly Bone[] = ["thighL", "shinL", "footL"];
const SHIN_L: readonly Bone[] = ["shinL", "footL"];
const FOOT_L: readonly Bone[] = ["footL"];
const LEG_R: readonly Bone[] = ["thighR", "shinR", "footR"];
const SHIN_R: readonly Bone[] = ["shinR", "footR"];
const FOOT_R: readonly Bone[] = ["footR"];

/**
 * Curls the banisher into a tight athletic combat-roll ball BEFORE tumbling:
 * drops the pelvis, folds the thighs up to the chest (slightly staggered L/R),
 * bends the knees sharply with heels tucked in, curls the spine & tucks the chin.
 */
function applyTuckPose(bones: Float32Array, yaw: number, tuck: number): void {
  if (tuck <= 1e-4) return;
  // Local left axis (+x rotated by yaw) pitches forward (+angle = forward flexion in this coord frame).
  const leftAxis: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)];

  // 1. Lower the whole body slightly into a crouched coil.
  const drop = 0.24 * tuck;
  for (let b = 0; b < BONES.length; b++) {
    bones[b * 16 + 13] = bones[b * 16 + 13]! - drop;
  }

  // 2. Curl upper torso forward toward knees & tuck chin down tight.
  const waist = worldPoint(bones, "hips", JOINT.hips);
  rotateBonesAround(bones, UPPER_TUCK, waist[0], waist[1], waist[2], leftAxis, 34 * rad * tuck);
  const neck = worldPoint(bones, "head", JOINT.neck);
  rotateBonesAround(bones, HEAD_ONLY, neck[0], neck[1], neck[2], leftAxis, 26 * rad * tuck);

  // 3. Fold left leg tightly (leading knee higher for athletic asymmetry).
  const hipL = worldPoint(bones, "thighL", JOINT.hip);
  rotateBonesAround(bones, LEG_L, hipL[0], hipL[1], hipL[2], leftAxis, -88 * rad * tuck);
  const kneeL = worldPoint(bones, "shinL", JOINT.knee);
  rotateBonesAround(bones, SHIN_L, kneeL[0], kneeL[1], kneeL[2], leftAxis, 118 * rad * tuck);
  const ankL = worldPoint(bones, "footL", JOINT.ankle);
  rotateBonesAround(bones, FOOT_L, ankL[0], ankL[1], ankL[2], leftAxis, 18 * rad * tuck);

  // 4. Fold right leg tightly (trailing slightly behind left knee).
  const hipR = worldPoint(bones, "thighR", [-JOINT.hip[0], JOINT.hip[1], JOINT.hip[2]]);
  rotateBonesAround(bones, LEG_R, hipR[0], hipR[1], hipR[2], leftAxis, -72 * rad * tuck);
  const kneeR = worldPoint(bones, "shinR", [-JOINT.knee[0], JOINT.knee[1], JOINT.knee[2]]);
  rotateBonesAround(bones, SHIN_R, kneeR[0], kneeR[1], kneeR[2], leftAxis, 108 * rad * tuck);
  const ankR = worldPoint(bones, "footR", [-JOINT.ankle[0], JOINT.ankle[1], JOINT.ankle[2]]);
  rotateBonesAround(bones, FOOT_R, ankR[0], ankR[1], ankR[2], leftAxis, 18 * rad * tuck);
}

/** Joint local positions and clearance radius used to keep the rolling body above y = 0. */
const CLEARANCE_JOINTS: readonly (readonly [Bone, V3, number])[] = [
  ["hips", JOINT.hips, 0.11],
  ["chest", JOINT.chest, 0.15],
  ["head", JOINT.neck, 0.24],
  ["thighL", [JOINT.hip[0], JOINT.hip[1], JOINT.hip[2]], 0.08],
  ["thighR", [-JOINT.hip[0], JOINT.hip[1], JOINT.hip[2]], 0.08],
  ["shinL", [JOINT.knee[0], JOINT.knee[1], JOINT.knee[2]], 0.08],
  ["shinR", [-JOINT.knee[0], JOINT.knee[1], JOINT.knee[2]], 0.08],
  ["footL", [JOINT.ankle[0], JOINT.ankle[1], JOINT.ankle[2]], 0.09],
  ["footR", [-JOINT.ankle[0], JOINT.ankle[1], JOINT.ankle[2]], 0.09],
  ["armL", [JOINT.shoulder[0], JOINT.shoulder[1], JOINT.shoulder[2]], 0.08],
  ["armR", [-JOINT.shoulder[0], JOINT.shoulder[1], JOINT.shoulder[2]], 0.08],
];

/**
 * Returns the minimum padded world Y across the body's clearance joints.
 * Values `< 0` mean a joint would sink below the floor.
 */
export function lowestJointY(bones: Float32Array): number {
  let minY = Infinity;
  for (const [bone, local, pad] of CLEARANCE_JOINTS) {
    const [, wy] = worldPoint(bones, bone, local);
    minY = Math.min(minY, wy - pad);
  }
  return minY;
}

/**
 * Curls the body into a combat-roll ball, rotates all bones around `(pivotX, frame.pivotY, pivotZ)`
 * along `frame.axis`, then clamps the lowest joint flush with `y = 0` so the roll hugs the floor.
 * Returns the vertical lift applied (in metres).
 */
export function applyRoll(bones: Float32Array, pivotX: number, pivotZ: number, yaw: number, frame: RollFrame): number {
  // 1. Curl into a tight ball before rotating.
  applyTuckPose(bones, yaw, frame.tuck);

  // 2. Re-center the roll pivot on the actual tucked pelvis height so the spin stays tight.
  const tuckedHips = worldPoint(bones, "hips", JOINT.hips);
  const py = Math.min(frame.pivotY + 0.14, Math.max(0.38, tuckedHips[1] + 0.04));

  // 3. Rotate the whole tucked body around the roll axis.
  rotateBonesAround(bones, BONES, pivotX, py, pivotZ, frame.axis, frame.angle);

  // 4. Add only a tiny launch hop early in the dive.
  if (frame.hop > 0) {
    for (let b = 0; b < BONES.length; b++) {
      bones[b * 16 + 13] = bones[b * 16 + 13]! + frame.hop;
    }
  }

  // 5. Clamp lowest body joint flush to the ground (y >= 0).
  const minY = lowestJointY(bones);
  const lift = minY < 0 ? -minY : 0;
  // Pull down gently during inversion if hovering above ground (keeps shoulder on the stone floor!).
  const pullDown = frame.tuck > 0.35 && minY > 0.02 + frame.hop ? -(minY - frame.hop) * 0.72 * frame.tuck : 0;
  const shift = lift > 0 ? lift : pullDown;
  if (shift !== 0) {
    for (let b = 0; b < BONES.length; b++) {
      bones[b * 16 + 13] = bones[b * 16 + 13]! + shift;
    }
  }
  return shift;
}
