import { Euler, Quaternion } from "three";
import "../../../src/levels/foes"; // first, so foe kinds initialize before stoker-second helpers
import { hookAngleAt, UNCOUPLED_TIMES } from "../../../src/levels/foes/stoker-second";
import { UNCOUPLED as U } from "../../../src/levels/meets/train";
import { type Act, type Glow, lerp, type Moment, type Rig, smooth, through } from "../../arena/creatures/rig";
import { JOINTS } from "./stoker-second-kit";

/**
 * Procedural 33-bone animation suite for Form 2 of The Stoker ("The Uncoupled Engine").
 * Every attack uses 4-phase timing (gather -> held silhouette -> explosive strike -> heavy overshoot + smooth recovery)
 * synced directly to `UNCOUPLED_TIMES`, plus `uncoupled-wakes` synced to `UNCOUPLED` cutscene seconds.
 *
 * Right-handed joint sign conventions (+x creature-left, +y up, +z forward):
 * - `u_shoulderL` (+x): +Z roll abducts OUTWARD/UP, -Z roll adducts INWARD across chest.
 * - `u_shoulderR` (-x): -Z roll abducts OUTWARD/UP, +Z roll adducts INWARD across chest.
 * - `u_halberd`: NEVER translated off `u_handL` (rotation-only grip lock so fist and shaft stay fused!).
 */

const TAU = Math.PI * 2;
const STRIDE = 2.15;

export const UNCOUPLED_ACTS: Readonly<Record<string, Act>> = {
  "uncoupled-idle": { seconds: 4.0, loops: true },
  "uncoupled-walk": { seconds: 1.0, loops: true },
  "uncoupled-stagger": { seconds: UNCOUPLED_TIMES.stagger, loops: false },
  "uncoupled-death": { seconds: UNCOUPLED_TIMES.death, loops: false },
  shows: { seconds: UNCOUPLED_TIMES.shows, loops: false },
  "uncoupled-wakes": { seconds: U.ends, loops: false },
  hookSweep: { seconds: UNCOUPLED_TIMES.hookSweep.seconds, loops: false },
  flailWhip: { seconds: UNCOUPLED_TIMES.flailWhip.seconds, loops: false },
  pistonVault: { seconds: UNCOUPLED_TIMES.pistonVault.seconds, loops: false },
  cinderBarrage: { seconds: UNCOUPLED_TIMES.cinderBarrage.seconds, loops: false },
  railCharge: { seconds: UNCOUPLED_TIMES.railCharge.seconds, loops: false },
  meltdownVent: { seconds: UNCOUPLED_TIMES.meltdownVent.seconds, loops: false },
};

/** Exact 2-link analytical knee bend: lowers pelvis by `drop` while keeping both 3-claw boots dead flat at y = 0.000 m. */
function crouchLegs(rig: Rig, drop: number, wheelSpinL: number, wheelSpinR: number, stanceZ = 0): void {
  const d = Math.max(0, Math.min(0.75, drop));
  // Segment lengths from JOINTS: hipY(1.84) - kneeY(1.04) = 0.80 m, kneeY(1.04) - footY(0.16) = 0.88 m -> L = 1.68 m.
  // With thigh = -alpha, knee = +2*alpha, foot = -alpha, vertical shortening is 1.68*(1 - cos(alpha)) === d!
  const alpha = Math.acos(Math.max(0.5, Math.min(1, 1 - d / 1.68)));
  rig.move("u_pelvis", 0, -d, stanceZ);
  rig.turn("u_hipL", -alpha, 0, 0);
  rig.turn("u_kneeL", 2 * alpha, 0, 0);
  rig.turn("u_footL", -alpha, 0, 0);
  rig.turn("u_wheelL", wheelSpinL, 0, 0);
  rig.turn("u_hipR", -alpha, 0, 0);
  rig.turn("u_kneeR", 2 * alpha, 0, 0);
  rig.turn("u_footR", -alpha, 0, 0);
  rig.turn("u_wheelR", wheelSpinR, 0, 0);
}

/** Rotation-only halberd grip — NEVER translates `u_halberd` off `u_handL` so the fist stays solidly locked on the shaft. */
function aimHalberd(rig: Rig, pitch = 0, yaw = 0, roll = 0): void {
  rig.turn("u_halberd", pitch, yaw, roll);
}

/**
 * Levels the halberd like a scythe: the fist goes `out` metres from its shoulder towards `aside`, at the height `up`, and the shaft
 * points towards `yaw` with its hook `down` below the level. Fist and shaft turn as one. `much` leads there from the arm at rest.
 */
function levelHalberd(rig: Rig, { aside, out, up, yaw, down, much }: Record<"aside" | "out" | "up" | "yaw" | "down" | "much", number>): void {
  const [x, , z] = rig.point("u_shoulderL", JOINTS.shoulderL);
  rig.reach("u_shoulderL", "u_elbowL", JOINTS.handL, [x + Math.sin(aside) * out, up, z + Math.cos(aside) * out], rig.point("u_chest", [2.2, 1.2, -0.8]));
  const grip = new Quaternion().setFromEuler(new Euler(Math.PI / 2 + down, yaw, 0, "ZYX"));
  rig.turns[rig.at("u_handL")]!.setFromRotationMatrix(rig.world("u_wristL")).invert().multiply(grip);
  // The shaft tilts before the arm comes down and stands up after it, so that its foot never strikes the floor: that would lift the whole body.
  for (const [bone, share] of [["u_shoulderL", much], ["u_elbowL", much], ["u_handL", 1 - (1 - much) ** 3]] as const) {
    const turn = rig.turns[rig.at(bone)]!;
    turn.copy(new Quaternion().slerp(turn, share));
  }
}

/** Prevents boots, wheels, halberd butt/tip, or flail head from ever clipping below y = 0 floor during any extreme act. */
function keepAboveFloor(rig: Rig): void {
  const samples: readonly [string, readonly [number, number, number]][] = [
    ["u_footL", [JOINTS.footL[0], 0, 0.44]],
    ["u_footL", [JOINTS.footL[0], 0, -0.22]],
    ["u_footR", [JOINTS.footR[0], 0, 0.44]],
    ["u_footR", [JOINTS.footR[0], 0, -0.22]],
    ["u_wheelL", [JOINTS.wheelL[0], JOINTS.wheelL[1] - 0.49, JOINTS.wheelL[2]]],
    ["u_wheelR", [JOINTS.wheelR[0], JOINTS.wheelR[1] - 0.49, JOINTS.wheelR[2]]],
    ["u_halberd", [JOINTS.halberd[0], 0, JOINTS.halberd[2]]],
    ["u_halberd", [JOINTS.halberd[0] + 0.12, 4.05, JOINTS.halberd[2]]],
    ["u_flailHead", [JOINTS.flailHead[0], 0.27, JOINTS.flailHead[2]]],
  ];
  let low = 0;
  for (const [bone, pt] of samples) {
    const y = rig.point(bone, pt)[1];
    if (y < low) low = y;
  }
  if (low < 0) {
    const cur = rig.moves[rig.at("u_root")]!;
    rig.move("u_root", cur.x, cur.y - low, cur.z);
  }
}

/** Smooth 0..1..0 envelope between [a, b] rising and [c, d] falling. */
const env = (t: number, a: number, b: number, c: number, d: number): number => smooth(a, b, t) * (1 - smooth(c, d, t));

export function poseUncoupled(rig: Rig, act: string, t: number, moment: Moment): void {
  if (act === "rest") return;
  poseBody(rig, act, t, moment);
  keepAboveFloor(rig);
}

function poseBody(rig: Rig, act: string, t: number, moment: Moment): void {
  const { time, seed, way, speed } = moment;
  const breath = Math.sin(time * 2.4 + seed);
  const pulse = Math.sin(time * 7.5 + seed * 2);

  // Subtle ambient boiler life on core, governor orbs, and hanging flail
  rig.size("u_core", 1 + 0.025 * breath, 1 + 0.02 * breath, 1 + 0.025 * breath);
  rig.turn("u_flailChain", 0.04 * Math.sin(time * 2.1 + seed), 0, 0.05 * Math.cos(time * 1.7 + seed));
  rig.turn("u_flailHead", 0.05 * Math.sin(time * 2.1 + seed - 0.5), 0, 0.06 * Math.cos(time * 1.7 + seed - 0.5));
  rig.turn("piece-governor-left", 0, time * 1.4, 0);
  rig.turn("piece-governor-right", 0, -time * 1.4, 0);

  switch (act) {
    case "uncoupled-idle": {
      const drop = 0.03 + 0.025 * (0.5 + 0.5 * breath);
      crouchLegs(rig, drop, 0, 0);
      rig.turn("u_spine", 0.03 + 0.02 * breath, 0.03 * Math.sin(time * 1.1 + seed), 0);
      rig.turn("u_chest", 0.02 * breath, 0, 0);
      rig.turn("u_head", -0.04 - 0.02 * breath, 0.06 * Math.sin(time * 0.9 + seed), 0);
      rig.turn("u_wingL", -0.04 * breath, 0, 0.05 * breath);
      rig.turn("u_wingR", -0.04 * breath, 0, -0.05 * breath);
      // Lift left shoulder slightly with breath so halberd butt stays lightly clear of deck without detaching from fist
      rig.turn("u_shoulderL", 0.03 * breath, 0, 0.06 + drop * 0.6);
      rig.turn("u_shoulderR", -0.03 * breath, 0, -0.04);
      aimHalberd(rig, 0, 0, -(0.06 + drop * 0.6));
      return;
    }

    case "uncoupled-walk": {
      const phase = ((way / STRIDE) % 1 + 1) % 1;
      const a = phase * TAU;
      const moveScale = Math.min(1, Math.max(0.25, Math.hypot(speed.ahead, speed.left) / 2.2));
      // Vertical driving wheels roll forward continuously with travel distance!
      const wheelRot = way / 0.48;
      const bob = Math.abs(Math.sin(a)) * 0.09 * moveScale;
      const hipL = Math.sin(a) * 0.44 * moveScale;
      const hipR = -Math.sin(a) * 0.44 * moveScale;
      const liftL = Math.max(0, Math.cos(a)) * 0.55 * moveScale;
      const liftR = Math.max(0, -Math.cos(a)) * 0.55 * moveScale;
      rig.move("u_pelvis", Math.sin(a) * 0.05 * moveScale, -0.06 + bob, 0);
      rig.turn("u_pelvis", 0.06 * moveScale, Math.sin(a) * 0.09 * moveScale, Math.cos(a) * 0.04 * moveScale);
      rig.turn("u_hipL", -hipL - liftL * 0.65, 0, 0);
      rig.turn("u_kneeL", liftL * 1.15, 0, 0);
      rig.turn("u_footL", hipL - liftL * 0.5, 0, 0);
      rig.turn("u_wheelL", wheelRot, 0, 0);
      rig.turn("u_hipR", -hipR - liftR * 0.65, 0, 0);
      rig.turn("u_kneeR", liftR * 1.15, 0, 0);
      rig.turn("u_footR", hipR - liftR * 0.5, 0, 0);
      rig.turn("u_wheelR", wheelRot, 0, 0);

      rig.turn("u_spine", 0.14 * moveScale, -Math.sin(a) * 0.14 * moveScale, 0);
      rig.turn("u_chest", 0.05 * moveScale, -Math.sin(a) * 0.08 * moveScale, 0);
      rig.turn("u_head", -0.14 * moveScale, Math.sin(a) * 0.1 * moveScale, 0);
      rig.turn("u_wingL", -0.08 * moveScale, 0, 0.06 * Math.sin(a * 2));
      rig.turn("u_wingR", -0.08 * moveScale, 0, -0.06 * Math.sin(a * 2));
      // Left arm carries halberd slightly raised/canted forward clear of deck; right arm pumps flail
      rig.turn("u_shoulderL", -0.22 + Math.sin(a) * 0.14 * moveScale, 0, 0.24);
      rig.turn("u_elbowL", -0.18, 0, 0);
      aimHalberd(rig, 0.26, 0, -0.18);
      rig.turn("u_shoulderR", -Math.sin(a) * 0.34 * moveScale, 0, -0.12);
      rig.turn("u_elbowR", -0.22 - Math.max(0, Math.sin(a)) * 0.25, 0, 0);
      rig.turn("u_flailChain", -0.35 * Math.cos(a) * moveScale, 0, -0.12 * Math.sin(a));
      rig.turn("u_flailHead", -0.25 * Math.cos(a - 0.4) * moveScale, 0, -0.1);
      return;
    }

    case "uncoupled-stagger": {
      const k = env(t, 0, 0.22, 2.35, 3.0);
      const shudder = 0.05 * Math.sin(t * 28) * env(t, 0.05, 0.2, 1.8, 2.5);
      crouchLegs(rig, 0.42 * k, -t * 2.2 * (1 - smooth(0.4, 1.2, t)), -t * 2.2 * (1 - smooth(0.4, 1.2, t)), -0.18 * k);
      rig.turn("u_spine", -0.26 * k + shudder, 0.16 * k, 0.08 * k);
      rig.turn("u_chest", -0.18 * k, 0, -0.06 * k);
      rig.turn("u_head", -0.35 * k, -0.25 * k + shudder * 2, 0.18 * k);
      // Wings and arms fling WIDE OUTWARD (+Z on L, -Z on R) so firebox core & governor orbs stand completely exposed!
      rig.turn("u_wingL", -0.32 * k, -0.35 * k, 0.45 * k);
      rig.turn("u_wingR", -0.32 * k, 0.35 * k, -0.45 * k);
      rig.turn("u_shoulderL", 0.18 * k, -0.35 * k, 0.72 * k);
      rig.turn("u_elbowL", -0.15 * k, 0, 0);
      aimHalberd(rig, 0.18 * k, 0, -0.32 * k);
      rig.turn("u_shoulderR", 0.24 * k, 0.38 * k, -0.68 * k);
      rig.turn("u_elbowR", -0.15 * k, 0, 0);
      rig.turn("u_flailChain", 0.35 * k, 0, -0.38 * k);
      return;
    }

    case "shows": {
      // Quick explosive emergence for trial mode (1.4 s): coiled inward -> springs upright flaring wings & arms WIDE!
      const rise = smooth(0.15, 0.72, t);
      const flare = env(t, 0.35, 0.65, 1.05, 1.4);
      const drop = 0.55 * (1 - rise) + 0.05 * Math.sin(Math.PI * smooth(0.65, 1.1, t));
      crouchLegs(rig, drop, (1 - rise) * 8.0, (1 - rise) * 8.0);
      rig.turn("u_spine", 0.42 * (1 - rise) - 0.18 * flare, 0, 0);
      rig.turn("u_chest", 0.22 * (1 - rise) - 0.14 * flare, 0, 0);
      rig.turn("u_head", 0.3 * (1 - rise) - 0.32 * flare, 0, 0);
      rig.turn("u_wingL", -0.25 * flare, -0.28 * flare, 0.42 * flare - 0.45 * (1 - rise));
      rig.turn("u_wingR", -0.25 * flare, 0.28 * flare, -0.42 * flare + 0.45 * (1 - rise));
      rig.turn("u_shoulderL", -0.28 * flare, 0, 0.68 * flare - 0.25 * (1 - rise));
      aimHalberd(rig, 0.14 * flare, 0, -0.35 * flare);
      rig.turn("u_shoulderR", -0.22 * flare, 0, -0.62 * flare + 0.25 * (1 - rise));
      rig.turn("u_flailChain", 0.25 * flare, 0, -0.32 * flare);
      return;
    }

    case "uncoupled-wakes": {
      // Exact 14.8 s cutscene choreography synced to `UNCOUPLED` (`src/levels/meets/train.ts`)!
      const shake = (amp: number): number => amp * Math.sin(t * 58);
      const coiled = 1 - smooth(U.bursts - 0.05, U.bursts + 0.35, t);
      const blown = smooth(U.bursts, U.locks, t);
      const wingSpread = smooth(U.wings, U.locks, t);
      const slamDrop =
        0.34 * env(t, U.wheels + 0.1, U.slams - 0.1, U.slams, U.slams + 0.15) +
        0.24 * env(t, U.slams, U.slams + 0.12, U.slams + 0.3, U.weapons);
      const wheelLift = env(t, U.wheels + 0.08, U.wheels + 0.38, U.slams - 0.12, U.slams);
      const halberdWhip = env(t, U.weapons, U.halberd, U.roars - 0.2, U.roars + 0.15);
      const flailDrop = env(t, U.halberd + 0.1, U.flail, U.roars - 0.15, U.roars + 0.2);
      const gatherRoar = env(t, U.roars, U.blasts - 0.05, U.blasts, U.blasts + 0.08);
      const blastRoar = env(t, U.blasts - 0.02, U.blasts + 0.14, U.names + 0.9, U.ends - 0.4);
      const baseDrop = 0.54 * coiled + slamDrop + 0.22 * gatherRoar + 0.04;

      const spinWheel =
        t < U.wheels
          ? 0
          : t < U.slams
            ? (t - U.wheels) * 16
            : (U.slams - U.wheels) * 16 + Math.exp(-(t - U.slams) * 4) * 1.5;

      crouchLegs(rig, baseDrop, spinWheel, spinWheel);
      if (wheelLift > 0.01) {
        rig.move("u_root", 0, 0.38 * wheelLift, 0);
      }

      const tremor =
        (t < U.bursts ? 0.04 * smooth(U.tremor, U.bursts, t) : 0) +
        0.03 * env(t, U.roars, U.blasts, U.blasts + 0.1, U.blasts + 0.6);

      rig.turn(
        "u_spine",
        0.48 * coiled - 0.16 * env(t, U.bursts, U.wings, U.him, U.core) + 0.25 * gatherRoar - 0.24 * blastRoar + shake(tremor),
        0.18 * halberdWhip - 0.16 * flailDrop,
        shake(tremor * 0.7),
      );
      rig.turn("u_chest", 0.26 * coiled - 0.12 * blown * (1 - smooth(U.wheels, U.weapons, t)) + 0.18 * gatherRoar - 0.18 * blastRoar, 0, 0);
      rig.turn(
        "u_head",
        0.38 * coiled - 0.22 * env(t, U.core, U.ignite, U.wheels, U.weapons) + 0.24 * gatherRoar - 0.44 * blastRoar,
        0.12 * Math.sin(t * 2.1) * env(t, U.core, U.ignite, U.slams, U.weapons),
        shake(tremor),
      );

      const wingYaw = -0.72 * coiled + 0.25 * wingSpread * (1 - smooth(U.weapons, U.roars, t)) + 0.38 * blastRoar;
      const wingRoll = -0.68 * coiled + 0.28 * wingSpread * (1 - smooth(U.weapons, U.roars, t)) + 0.45 * blastRoar;
      rig.turn("u_wingL", -0.2 * blastRoar, -wingYaw, wingRoll);
      rig.turn("u_wingR", -0.2 * blastRoar, wingYaw, -wingRoll);

      const orbSpin = t < U.core ? 0 : (t - U.core) * (t > U.orbs ? 9.5 : 3.5);
      rig.turn("piece-governor-left", 0, orbSpin, 0);
      rig.turn("piece-governor-right", 0, -orbSpin, 0);

      // Left arm (+Z roll = outward): draws inward when coiled/gathering, flings WIDE proud on halberdWhip & blastRoar!
      rig.turn(
        "u_shoulderL",
        -0.25 * coiled - 0.55 * halberdWhip + 0.18 * gatherRoar - 0.22 * blastRoar,
        0.3 * coiled - 0.25 * blastRoar,
        -0.28 * coiled + 0.58 * halberdWhip - 0.22 * gatherRoar + 0.78 * blastRoar + baseDrop * 0.4,
      );
      rig.turn("u_elbowL", -0.55 * coiled - 0.25 * halberdWhip - 0.2 * gatherRoar, 0, 0);
      aimHalberd(rig, -0.35 * halberdWhip + 0.12 * blastRoar, 0, -0.45 * blastRoar - 0.25 * halberdWhip);

      // Right arm (-Z roll = outward): draws inward when coiled/gathering, flings WIDE proud on flailDrop & blastRoar!
      rig.turn(
        "u_shoulderR",
        -0.25 * coiled - 0.45 * flailDrop + 0.2 * gatherRoar - 0.22 * blastRoar,
        -0.3 * coiled + 0.25 * blastRoar,
        0.28 * coiled - 0.55 * flailDrop + 0.22 * gatherRoar - 0.78 * blastRoar,
      );
      rig.turn("u_elbowR", -0.48 * coiled - 0.22 * gatherRoar, 0, 0);
      const chainSwing = 0.55 * flailDrop * Math.sin((t - U.flail) * 11) * Math.exp(-Math.max(0, t - U.flail) * 2.5);
      rig.turn("u_flailChain", 0.28 * blastRoar + chainSwing, 0, -0.42 * blastRoar - 0.22 * flailDrop);
      rig.turn("u_flailHead", chainSwing * 0.6, 0, -0.2 * blastRoar);
      return;
    }

    case "uncoupled-death": {
      const shudder = env(t, 0, 0.2, 0.9, 1.35);
      const kneel = smooth(0.85, 1.85, t);
      const tip = smooth(1.75, 2.95, t);
      const settle = smooth(2.85, 3.6, t);
      const drop = 0.56 * kneel + 0.16 * tip;
      crouchLegs(rig, Math.min(0.72, drop), Math.sin(t * 25) * 0.4 * shudder, -Math.sin(t * 25) * 0.4 * shudder);
      rig.move("u_root", 0, 0, -0.35 * tip);
      rig.turn("u_pelvis", 0.42 * tip + 0.08 * settle, 0.15 * tip, 0.22 * tip);
      rig.turn("u_spine", 0.36 * kneel + 0.38 * tip + 0.06 * Math.sin(t * 48) * shudder, -0.2 * tip, 0.16 * tip);
      rig.turn("u_chest", 0.26 * kneel + 0.22 * tip, 0, 0.12 * tip);
      rig.turn("u_head", 0.52 * kneel + 0.32 * tip, -0.25 * tip, 0.25 * tip);
      rig.turn("u_wingL", 0.45 * tip, 0.2 * tip, -0.65 * tip);
      rig.turn("u_wingR", 0.45 * tip, -0.2 * tip, 0.65 * tip);
      rig.turn("u_shoulderL", 0.32 * kneel + 0.45 * tip, 0, 0.38 * tip);
      rig.turn("u_elbowL", -0.25 * kneel, 0, 0);
      aimHalberd(rig, 0.45 * tip, 0, -0.3 * tip);
      rig.turn("u_shoulderR", 0.35 * kneel + 0.48 * tip, 0, -0.35 * tip);
      rig.turn("u_flailChain", -0.35 * tip, 0, -0.2 * tip);
      return;
    }

    case "hookSweep": {
      // Attack 1 — Clinker-Hook Cleave (2.75 s: coiled gather 0..0.78, held 0.78..0.95, explosive horizontal waist cleave 0.95..1.25, follow-through + recovery 1.25..2.75)
      const { sweep, ends, seconds } = UNCOUPLED_TIMES.hookSweep;
      const gather = smooth(0, 0.72, t) * (1 - smooth(sweep, ends, t));
      const strike = smooth(sweep, ends, t) * (1 - smooth(ends + 0.35, seconds, t));
      const recover = smooth(ends + 0.3, seconds, t);
      const drop = 0.34 * gather + 0.28 * strike * (1 - recover);
      crouchLegs(rig, drop, -gather * 0.8 + strike * 1.4, -gather * 0.8 + strike * 1.4, 0.18 * strike);

      const torsoYaw = through(
        [[0, 0], [0.72, 0.92], [sweep, 0.98], [ends, -1.08], [ends + 0.28, -1.16], [seconds, 0]],
        t,
      );
      rig.turn("u_spine", 0.18 * gather + 0.24 * strike, torsoYaw * 0.62, -0.14 * gather + 0.16 * strike);
      rig.turn("u_chest", 0.08 * gather + 0.12 * strike, torsoYaw * 0.38, 0);
      rig.turn("u_head", -0.1 * (gather + strike), -torsoYaw * 0.45, 0);
      rig.turn("u_wingL", -0.18 * gather + 0.14 * strike, -0.25 * gather, 0.24 * gather + 0.18 * strike);
      rig.turn("u_wingR", -0.18 * gather + 0.14 * strike, 0.25 * gather, -0.24 * gather - 0.18 * strike);

      // Left arm draws the levelled halberd back to its left, then mows it across at the height of the hero, with the arc that hits.
      const sweepK = (hookAngleAt(t) - 1.85) / -3.7;
      levelHalberd(rig, {
        aside: lerp(1.05, -0.95, sweepK), out: 1.12, up: 2.05, yaw: lerp(0.82, -1.8, sweepK), down: 0.4,
        much: env(t, 0, 0.7, ends + 0.4, seconds),
      });

      // Right arm & chained flail counterbalance outward-back (-Z abducts outward)
      rig.turn("u_shoulderR", 0.28 * gather - 0.28 * strike, 0.25 * gather, -0.58 * gather - 0.42 * strike);
      rig.turn("u_flailChain", 0.32 * gather - 0.36 * strike, 0, -0.42 * gather - 0.35 * strike);
      rig.turn("u_flailHead", 0.22 * gather - 0.28 * strike, 0, -0.25 * (gather + strike));
      return;
    }

    case "flailWhip": {
      // Attack 2 — Coupling-Chain Lash & Slam (2.85 s: overhead whirl 0..0.85, held peak 0.85..1.05, forward downward slam 1.05, recovery 1.05..2.85)
      const { lands, seconds } = UNCOUPLED_TIMES.flailWhip;
      const gather = smooth(0, 0.78, t) * (1 - smooth(lands - 0.12, lands, t));
      const slam = smooth(lands - 0.12, lands + 0.04, t) * (1 - smooth(lands + 0.55, seconds, t));
      const drop = 0.12 * gather + 0.42 * slam;
      crouchLegs(rig, drop, -gather * 0.5, -gather * 0.5, 0.22 * slam);

      rig.turn("u_spine", -0.28 * gather + 0.44 * slam, -0.42 * gather + 0.32 * slam, 0.12 * gather - 0.1 * slam);
      rig.turn("u_chest", -0.18 * gather + 0.22 * slam, -0.22 * gather + 0.18 * slam, 0);
      rig.turn("u_head", -0.2 * gather - 0.15 * slam, 0.28 * gather - 0.18 * slam, 0);
      rig.turn("u_wingL", -0.24 * gather + 0.2 * slam, 0, 0.22 * gather);
      rig.turn("u_wingR", -0.24 * gather + 0.2 * slam, 0, -0.22 * gather);

      // Right arm whips high overhead (-Z roll keeps arm clear of head!), then smashes FORWARD-DOWN ahead of driving wheels!
      const armPitch = through([[0, 0], [0.45, -1.55], [0.82, -2.42], [lands - 0.1, -2.52], [lands + 0.04, -1.18], [lands + 0.38, -0.95], [seconds, 0]], t);
      const armRoll = through([[0, 0], [0.45, -0.52], [0.85, -0.32], [lands + 0.05, -0.18], [seconds, 0]], t);
      rig.turn("u_shoulderR", armPitch, -0.18 * gather, armRoll);
      rig.turn("u_elbowR", -0.32 * gather - 0.08 * slam, 0, 0);
      // Smooth continuous chain extension (no 90 deg kink overhead; projects cleanly forward ahead of wheel at slam!)
      const chainPitch = through([[0, 0], [0.45, -0.45], [0.85, -0.68], [lands - 0.08, -0.75], [lands + 0.05, -0.32], [lands + 0.35, -0.18], [seconds, 0]], t);
      rig.turn("u_flailChain", chainPitch, 0, -0.15 * gather);
      rig.turn("u_flailHead", chainPitch * 0.4, 0, -0.1 * gather);

      // Left arm abducts slightly outward (+Z) and dips halberd ~35 deg forward in counter-motion (matching `02-flail-whip-side`!)
      rig.turn("u_shoulderL", 0.22 * gather - 0.52 * slam, 0, 0.28 * gather + 0.34 * slam);
      aimHalberd(rig, -0.14 * gather + 0.45 * slam, 0, -0.18 * (gather + slam));
      return;
    }

    case "pistonVault": {
      // Attack 3 — Drive-Wheel Leap Slam (3.15 s: deep coiled crouch 0..0.65, airborne arc 0.65..1.25, crushing impact crouch 1.25..1.85, rise 1.85..3.15)
      const { jumps, lands, seconds } = UNCOUPLED_TIMES.pistonVault;
      const crouch = env(t, 0, 0.50, jumps - 0.12, jumps + 0.14);
      const airK = t >= jumps && t <= lands ? (t - jumps) / (lands - jumps) : 0;
      const airborne = t >= jumps && t <= lands ? Math.sin(airK * Math.PI) ** 1.45 : 0;
      const impact = env(t, lands - 0.08, lands + 0.16, lands + 0.55, seconds);
      const drop = 0.56 * crouch + 0.30 * airborne + 0.52 * impact;
      const wheelSpin = t < lands ? t * 14 : lands * 14;

      crouchLegs(rig, drop, wheelSpin, wheelSpin);
      if (airborne > 0.001) {
        rig.move("u_root", 0, 2.25 * airborne, 0);
      }

      rig.turn("u_spine", 0.44 * crouch - 0.22 * airborne + 0.48 * impact, 0, 0);
      rig.turn("u_chest", 0.24 * crouch - 0.15 * airborne + 0.22 * impact, 0, 0);
      rig.turn("u_head", -0.25 * crouch - 0.18 * airborne - 0.12 * impact, 0, 0);
      rig.turn("u_wingL", -0.28 * crouch - 0.42 * airborne + 0.28 * impact, -0.2 * airborne, 0.38 * airborne + 0.25 * impact);
      rig.turn("u_wingR", -0.28 * crouch - 0.42 * airborne + 0.28 * impact, 0.2 * airborne, -0.38 * airborne - 0.25 * impact);

      // Left arm hoists halberd high overhead (+Z abducts clear of helmet), then drives hard down beside boots on impact!
      rig.turn("u_shoulderL", -0.35 * crouch - 2.05 * airborne - 0.55 * impact, 0, 0.42 * crouch + 0.48 * airborne + 0.42 * impact);
      rig.turn("u_elbowL", -0.45 * crouch - 0.28 * airborne - 0.2 * impact, 0, 0);
      aimHalberd(rig, 0.42 * airborne + 0.28 * impact, 0, -0.25 * (crouch + impact));

      // Right arm & flail swing high/wide overhead (-Z abducts outward) then smash down on landing
      rig.turn("u_shoulderR", -0.35 * crouch - 1.65 * airborne - 0.42 * impact, 0, -0.35 * crouch - 0.52 * airborne - 0.42 * impact);
      rig.turn("u_flailChain", -0.58 * airborne + 0.28 * impact, 0, -0.35 * airborne);
      return;
    }

    case "cinderBarrage": {
      // Attack 4 — Boiler-Wing Slag Volleys (3.10 s: braced squat + crank boiler wings forward, twin artillery recoil jolts at 1.00 & 1.55)
      const [s0, s1] = UNCOUPLED_TIMES.cinderBarrage.salvos;
      const { seconds } = UNCOUPLED_TIMES.cinderBarrage;
      const brace = env(t, 0, 0.72, s1 + 0.45, seconds);
      const kick0 = env(t, s0 - 0.02, s0 + 0.08, s0 + 0.14, s0 + 0.42);
      const kick1 = env(t, s1 - 0.02, s1 + 0.08, s1 + 0.14, s1 + 0.45);
      const recoil = kick0 + kick1;
      const drop = 0.34 * brace + 0.20 * recoil;
      crouchLegs(rig, drop, 0, 0, -0.16 * recoil);

      rig.turn("u_spine", -0.24 * brace - 0.22 * recoil, 0.22 * kick0 - 0.22 * kick1, 0);
      rig.turn("u_chest", -0.20 * brace - 0.16 * recoil, 0.15 * kick0 - 0.15 * kick1, 0);
      rig.turn("u_head", 0.24 * brace + 0.18 * recoil, 0, 0);
      // Crank both half-boiler drum wings dramatically outward & forward over the shoulders like twin siege mortars!
      rig.turn("u_wingL", 0.62 * brace - 0.46 * kick0, -0.32 * brace, 0.48 * brace + 0.22 * kick0);
      rig.turn("u_wingR", 0.62 * brace - 0.46 * kick1, 0.32 * brace, -0.48 * brace - 0.22 * kick1);
      // Both arms brace WIDE OUTWARD (+Z on L, -Z on R) to absorb mortar recoil — zero shin/ankle pinching!
      rig.turn("u_shoulderL", 0.12 * brace - 0.18 * kick0, 0, 0.58 * brace + 0.18 * recoil);
      rig.turn("u_elbowL", -0.18 * brace, 0, 0);
      aimHalberd(rig, -0.12 * brace, 0, -0.45 * brace);
      rig.turn("u_shoulderR", 0.14 * brace - 0.18 * kick1, 0, -0.58 * brace - 0.18 * recoil);
      rig.turn("u_elbowR", -0.18 * brace, 0, 0);
      rig.turn("u_flailChain", 0.18 * recoil, 0, -0.32 * brace);
      return;
    }

    case "railCharge": {
      // Attack 5 — Runaway Piston Ram (3.85 s: bull crouch couching halberd dead horizontal forward like a lance, spinning wheels, skid brake!)
      const { goes, sticks, seconds } = UNCOUPLED_TIMES.railCharge;
      const crouch = env(t, 0, 0.65, sticks, sticks + 0.35);
      const charging = env(t, goes, goes + 0.12, sticks - 0.08, sticks + 0.05);
      const brake = env(t, sticks - 0.05, sticks + 0.18, sticks + 0.95, seconds);
      const drop = 0.48 * crouch + 0.24 * brake;
      const wheelSpin = t < goes ? t * 18 : t < sticks ? goes * 18 + (t - goes) * 28 : goes * 18 + (sticks - goes) * 28;
      const stridePump = charging * Math.sin((t - goes) * 22);
      crouchLegs(rig, drop, wheelSpin, wheelSpin, 0.12 * charging - 0.2 * brake);
      if (charging > 0.05) {
        rig.turn("u_hipL", -0.55 + stridePump * 0.42, 0, 0);
        rig.turn("u_hipR", -0.55 - stridePump * 0.42, 0, 0);
      }

      // Bull-like horizontal forward hinge lowering horned helmet & couching halberd straight ahead like a locomotive lance!
      rig.turn("u_spine", 0.62 * crouch - 0.26 * brake, 0, 0);
      rig.turn("u_chest", 0.32 * crouch - 0.14 * brake, 0, 0);
      rig.turn("u_head", -0.52 * crouch + 0.18 * brake, 0, 0);
      rig.turn("u_wingL", -0.35 * crouch + 0.22 * brake, -0.2 * crouch, 0.22 * crouch);
      rig.turn("u_wingR", -0.35 * crouch + 0.22 * brake, 0.2 * crouch, -0.22 * crouch);

      // Left arm thrusts forward with halberd solidly locked in fist (ZERO liftY detachment!)
      rig.turn("u_shoulderL", -1.18 * crouch - 0.25 * brake, 0, 0.24 * crouch + 0.18 * brake);
      rig.turn("u_elbowL", -0.28 * crouch, 0, 0);
      aimHalberd(rig, 1.34 * crouch, 0, -0.14 * crouch);

      // Right arm & flail trail smoothly straight backward during ram (zero sharp upward chain kink!), then whip forward on brake!
      rig.turn("u_shoulderR", 0.78 * crouch - 0.52 * brake, 0, -0.26 * crouch);
      rig.turn("u_elbowR", -0.12 * crouch, 0, 0);
      rig.turn("u_flailChain", 0.38 * crouch - 0.65 * brake, 0, -0.12 * crouch);
      rig.turn("u_flailHead", 0.25 * crouch - 0.42 * brake, 0, 0);
      return;
    }

    case "meltdownVent": {
      // Attack 6 — Overpressure Furnace Nova (3.45 s: tight INWARD chest huddle 0..1.25 -> WIDE OPEN back-arch detonation 1.25..2.05 -> exhausted slump 2.05..2.85 -> recovery 2.85..3.45)
      const { bursts, seconds } = UNCOUPLED_TIMES.meltdownVent;
      const hunch = env(t, 0, 0.85, bursts - 0.12, bursts + 0.08);
      const explode = env(t, bursts - 0.08, bursts + 0.14, bursts + 0.68, bursts + 1.0);
      const slump = env(t, bursts + 0.72, bursts + 1.05, seconds - 0.55, seconds);
      const shudder = 0.035 * Math.sin(t * 36) * env(t, 0.25, bursts - 0.12, bursts - 0.04, bursts + 0.06);
      const drop = 0.44 * hunch + 0.22 * explode + 0.36 * slump;
      crouchLegs(rig, drop, 0, 0, -0.14 * explode + 0.1 * slump);

      rig.size("u_core", 1 + 0.22 * hunch + 0.35 * explode, 1 + 0.14 * explode, 1 + 0.22 * hunch + 0.35 * explode);
      rig.turn("u_spine", 0.52 * hunch - 0.42 * explode + 0.48 * slump + shudder, 0, shudder * 0.7);
      rig.turn("u_chest", 0.32 * hunch - 0.28 * explode + 0.22 * slump, 0, 0);
      rig.turn("u_head", 0.45 * hunch - 0.56 * explode + 0.36 * slump, 0, shudder);
      // Boiler wings fold inward during hunch, blow WIDE OPEN on detonation, then droop slightly on slump
      rig.turn("u_wingL", 0.32 * hunch - 0.45 * explode + 0.18 * slump, 0.45 * hunch - 0.52 * explode, -0.55 * hunch + 0.62 * explode - 0.22 * slump);
      rig.turn("u_wingR", 0.32 * hunch - 0.45 * explode + 0.18 * slump, -0.45 * hunch + 0.52 * explode, 0.55 * hunch - 0.62 * explode + 0.22 * slump);

      // CORRECTED ABDUCTION SIGNS:
      // - During `hunch`: arms draw INWARD (-Z on L, +Z on R) protecting the surging chest core (never clipping smokestacks!).
      // - During `explode`: arms & weapons FLING VIOLENTLY WIDE OUTWARD (+Z on L, -Z on R) opening the glowing core 100% clear!
      rig.turn(
        "u_shoulderL",
        -0.48 * hunch - 0.18 * explode + 0.22 * slump,
        0.48 * hunch - 0.42 * explode,
        -0.36 * hunch + 1.02 * explode + 0.22 * slump,
      );
      rig.turn("u_elbowL", -0.68 * hunch - 0.12 * explode - 0.18 * slump, 0, 0);
      aimHalberd(rig, 0.18 * explode + 0.22 * slump, 0, 0.22 * hunch - 0.48 * explode);

      rig.turn(
        "u_shoulderR",
        -0.48 * hunch - 0.18 * explode + 0.25 * slump,
        -0.48 * hunch + 0.42 * explode,
        0.36 * hunch - 1.02 * explode - 0.18 * slump,
      );
      rig.turn("u_elbowR", -0.68 * hunch - 0.12 * explode - 0.15 * slump, 0, 0);
      rig.turn("u_flailChain", 0.32 * explode - 0.18 * slump, 0, -0.68 * explode);
      rig.turn("piece-governor-left", 0, time * (hunch > 0.1 ? 12 : 4), 0);
      rig.turn("piece-governor-right", 0, -time * (hunch > 0.1 ? 12 : 4), 0);
      return;
    }

    default: {
      const drop = 0.03 + 0.02 * (0.5 + 0.5 * pulse);
      crouchLegs(rig, drop, 0, 0);
      rig.turn("u_shoulderL", 0, 0, 0.06);
      aimHalberd(rig, 0, 0, -0.06);
    }
  }
}

/** Dynamic amber (`weak`: firebox core + governor orbs) and ember (`threat`: clinker hooks, flail veins, helmet eyes) glow for Form 2. */
export function glowUncoupled(act: string, t: number, moment: Moment): Glow {
  const flicker = 0.09 * Math.sin(moment.time * 15 + moment.seed) + 0.05 * Math.sin(moment.time * 31);
  let weak = 1.25 + flicker;
  let threat = 0.95 + flicker * 0.9;

  switch (act) {
    case "hookSweep":
      threat = 1.0 + 1.15 * env(t, 0.2, UNCOUPLED_TIMES.hookSweep.sweep, UNCOUPLED_TIMES.hookSweep.ends + 0.1, UNCOUPLED_TIMES.hookSweep.seconds);
      break;
    case "flailWhip":
      threat = 1.0 + 1.1 * env(t, 0.25, UNCOUPLED_TIMES.flailWhip.lands, UNCOUPLED_TIMES.flailWhip.lands + 0.3, UNCOUPLED_TIMES.flailWhip.seconds);
      break;
    case "pistonVault":
      weak = 1.3 + 0.45 * env(t, 0.1, UNCOUPLED_TIMES.pistonVault.jumps, UNCOUPLED_TIMES.pistonVault.lands + 0.3, UNCOUPLED_TIMES.pistonVault.seconds);
      threat = 1.0 + 1.1 * env(t, 0.2, UNCOUPLED_TIMES.pistonVault.lands, UNCOUPLED_TIMES.pistonVault.lands + 0.35, UNCOUPLED_TIMES.pistonVault.seconds);
      break;
    case "cinderBarrage":
      weak = 1.35 + 0.65 * env(t, 0.15, UNCOUPLED_TIMES.cinderBarrage.salvos[0], UNCOUPLED_TIMES.cinderBarrage.salvos[1] + 0.35, UNCOUPLED_TIMES.cinderBarrage.seconds);
      threat = 1.1 + 0.8 * env(t, 0.3, UNCOUPLED_TIMES.cinderBarrage.salvos[0], UNCOUPLED_TIMES.cinderBarrage.salvos[1] + 0.4, UNCOUPLED_TIMES.cinderBarrage.seconds);
      break;
    case "railCharge":
      weak = 1.3 + 0.55 * env(t, 0.1, UNCOUPLED_TIMES.railCharge.goes, UNCOUPLED_TIMES.railCharge.sticks + 0.2, UNCOUPLED_TIMES.railCharge.seconds);
      threat = 1.05 + 1.15 * env(t, 0.15, UNCOUPLED_TIMES.railCharge.goes, UNCOUPLED_TIMES.railCharge.sticks + 0.15, UNCOUPLED_TIMES.railCharge.seconds);
      break;
    case "meltdownVent":
      weak = 1.4 + 1.35 * env(t, 0.1, UNCOUPLED_TIMES.meltdownVent.bursts, UNCOUPLED_TIMES.meltdownVent.bursts + 0.55, UNCOUPLED_TIMES.meltdownVent.seconds) + flicker * 1.4;
      threat = 1.05 + 1.25 * env(t, 0.25, UNCOUPLED_TIMES.meltdownVent.bursts, UNCOUPLED_TIMES.meltdownVent.bursts + 0.6, UNCOUPLED_TIMES.meltdownVent.seconds);
      break;
    case "uncoupled-stagger":
      weak = 1.95 + 0.35 * Math.sin(moment.time * 18);
      threat = 0.45 + flicker * 0.4;
      break;
    case "shows":
      weak = through([[0, 0.4], [0.4, 2.4], [1.4, 1.3]], t);
      threat = through([[0, 0.2], [0.55, 1.9], [1.4, 1.0]], t);
      break;
    case "uncoupled-wakes":
      weak =
        through(
          [
            [0, 0.5],
            [U.split, 0.9],
            [U.bursts - 0.05, 1.5],
            [U.bursts + 0.06, 2.8],
            [U.wings, 1.5],
            [U.core, 1.3],
            [U.ignite, 2.5],
            [U.wheels, 1.5],
            [U.blasts - 0.05, 1.8],
            [U.blasts + 0.08, 2.7],
            [U.ends, 1.3],
          ],
          t,
        ) + flicker;
      threat =
        through(
          [
            [0, 0.3],
            [U.bursts, 1.8],
            [U.wings, 1.1],
            [U.halberd, 2.1],
            [U.flail, 1.9],
            [U.blasts, 2.3],
            [U.ends, 1.0],
          ],
          t,
        ) + flicker * 0.8;
      break;
    case "uncoupled-death":
      weak = through([[0, 2.2], [0.9, 2.6], [1.8, 1.2], [3.0, 0.35], [4.0, 0.03]], t);
      threat = through([[0, 1.6], [1.1, 2.0], [2.4, 0.6], [3.4, 0.02]], t);
      return { weak, threat, gone: smooth(3.15, UNCOUPLED_TIMES.death, t) };
  }
  return { weak, threat, gone: 0 };
}

export const UNCOUPLED_CORE_AT = JOINTS.core;
