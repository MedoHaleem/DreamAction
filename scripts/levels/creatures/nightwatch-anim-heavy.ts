import type { Rig } from "../../arena/creatures/rig";
import { ease, flow, late, swing } from "./motion";
import {
  asym,
  floatShutter,
  hangBedframe,
  headLockWorld,
  plantBothFeet,
  ratchet,
  softPos,
  stutter,
  tremor,
  twitch,
} from "./nightwatch-rig-kit";

/**
 * Heavy chained-bedframe attack posers for Stage 3 boss "The Night Watch":
 * `bedSweep` (3.6 s) and `bedSlam` (3.4 s).
 */

// ---------- Attack 1: Chained Bedframe Horizontal Sweep (`bedSweep`, 3.6 s) ----------

/** 3-notch straining ratchet coil-up into dead-still dread freeze (1.05..1.26 s). */
const SWEEP_WIND = (t: number): number =>
  0.26 * ease(0.04, 1.04, t) + 0.74 * ratchet(t, 0.06, 1.04, 3);

/** Explosive horizontal torso uncoil (-0.78 -> +0.86 rad spine yaw) with heavy dragging return. */
const SWEEP_YAW = (t: number): number => {
  const wind = SWEEP_WIND(t) * (1 - ease(1.26, 1.56, t));
  const strike = flow(
    [[1.26, 0], [1.58, 0.90], [1.86, 1.0], [2.08, 0.96], [2.62, 0.36], [3.16, 0.05], [3.46, 0]],
    t,
  );
  return -0.78 * wind + 0.86 * strike;
};

/** Deep coiled crouch (~0.46 m during dread hold, ~0.49 m through strike) dragging back to neutral. */
const SWEEP_CROUCH = (t: number): number =>
  0.46 * SWEEP_WIND(t) * (1 - ease(2.04, 3.48, t)) +
  flow([[1.26, 0], [1.56, 0.035], [1.90, -0.04], [2.52, -0.09], [3.48, 0]], t);

/** Staggered twin-flail arm curve evaluated per side via `asym(t, s, -0.10)` (right leads left). */
const SWEEP_ARM_REACH = (u: number): number => {
  const wind = (0.24 * ease(0.05, 1.00, u) + 0.76 * ratchet(u, 0.06, 1.00, 3)) * (1 - ease(1.24, 1.52, u));
  const strike = flow(
    [[1.24, 0], [1.54, 0.95], [1.80, 1.0], [2.04, 0.91], [2.58, 0.32], [3.14, 0.04], [3.42, 0]],
    u,
  );
  return -0.64 * wind + 1.06 * strike;
};

export function poseBedSweep(rig: Rig, t: number, hasWeapons: boolean): void {
  // Active posture envelope fades smoothly BEFORE neutral recovery ends so upper arms never linger in a stiff T-pose.
  const postureEnv = ease(0.08, 0.55, t) * (1 - ease(2.20, 3.22, t));
  const endFade = 1 - ease(3.22, 3.56, t);
  const dreadEnv = ease(0.98, 1.07, t) * (1 - ease(1.24, 1.33, t));

  const crouch = SWEEP_CROUCH(t);
  const pelvisYaw = SWEEP_YAW(t);
  const spineYaw = late(SWEEP_YAW, t, 0.045);

  // Right arm snaps ahead of left (lag = -0.10 s) for a staggered twin-flail scythe.
  const tR = asym(t, -1, -0.10);
  const tL = asym(t, 1, -0.10);
  const armReachR = SWEEP_ARM_REACH(tR);
  const armReachL = SWEEP_ARM_REACH(tL);

  const sweepFwdR = softPos(armReachR, 0.16);
  const sweepBackR = softPos(-armReachR, 0.16);
  const sweepFwdL = softPos(armReachL, 0.16);
  const sweepBackL = softPos(-armReachL, 0.16);
  const sweepFwd = 0.5 * (sweepFwdL + sweepFwdR);
  const sweepBack = 0.5 * (sweepBackL + sweepBackR);

  // Low-damping chain & curtain recoil for wide, uncanny overshoot after the whip stops.
  const chainLag = swing(SWEEP_YAW, t, { hz: 1.55, damp: 0.24 }) * endFade;
  const curtainLagR = swing(SWEEP_YAW, t, { hz: 1.18, damp: 0.22 }) * endFade;
  const curtainLagL = swing(SWEEP_YAW, Math.max(0, t - 0.07), { hz: 1.12, damp: 0.22 }) * endFade;
  const whip = (chainLag - spineYaw) * endFade;

  // Dread-freeze micro-spasm + heavy taut-stop chain yank shockwave at 1.88 s.
  const lockTwitch = twitch(t, 1.08, 0.24, 1.0, 26);
  const yankMain = twitch(t, 1.88, 0.38, 1.0, 21);
  const yankTrail = twitch(t, 1.92, 0.42, 1.0, 19);
  const yankHead = twitch(t, 1.91, 0.34, 1.0, 24);
  const yankLantern = twitch(t, 1.89, 0.48, 1.0, 17);

  // Strained chain & knuckle tremor during dead-still anticipation freeze.
  const tremL = dreadEnv * tremor(t, 1.7, 16);
  const tremR = dreadEnv * tremor(t, 4.3, 16);
  const tremWristL = dreadEnv * tremor(t, 7.1, 18);
  const tremWristR = dreadEnv * tremor(t, 9.5, 18);
  const tremHead = dreadEnv * tremor(t, 11.3, 15);

  const pitch =
    flow([[0, 0], [0.98, 0.22], [1.28, 0.23], [1.60, 0.34], [2.10, 0.22], [3.05, 0.04], [3.52, 0]], t) +
    0.04 * yankMain;
  const absYaw = Math.sqrt(spineYaw * spineYaw + 0.04) - 0.2;

  // Deep coiled pelvis driving aggressively forward-left through the slash.
  rig
    .move(
      "pelvis",
      -0.14 * pelvisYaw - 0.025 * yankMain,
      -crouch + 0.02 * yankMain,
      0.16 * sweepFwd - 0.06 * sweepBack,
    )
    .turn(
      "pelvis",
      0.14 * crouch + 0.03 * yankMain,
      pelvisYaw * 0.34 + 0.04 * yankMain,
      -0.10 * pelvisYaw - 0.03 * yankMain,
    );

  // Spine twists hard (-0.78 -> +0.86 rad) with off-axis cant & taut-stop shoulder yank.
  rig.turn(
    "spine",
    pitch,
    spineYaw + 0.065 * yankMain,
    0.11 * spineYaw - 0.055 * yankMain + 0.015 * tremR,
  );

  // Neck absorbs half the counter-yaw so the porcelain mask sits cleanly above the collar.
  rig.turn("neck", -0.14 * pitch, -spineYaw * 0.42 - 0.04 * yankHead, -0.05 * spineYaw);
  rig.turn("head", 0, 0, 0);

  // Uncanny gyro-locked world stare: mask stays dead-ahead (-0.30 roll cant) during deep right coil & freeze,
  // snaps late with eerie stutter lag into a crooked +0.32 follow-through tilt, and gets jarred on the 1.88 s taut-stop.
  const headLockW = ease(0.06, 0.26, t) * (1 - ease(2.86, 3.52, t));
  const headTrackT = stutter(t, 9, 0.42 * ease(1.30, 1.48, t) * (1 - ease(1.86, 2.12, t)));
  const headWorldPitch =
    flow([[0, 0], [0.30, 0.07], [1.28, 0.09], [1.66, 0.11], [2.20, 0.06], [3.48, 0]], headTrackT) +
    0.08 * yankHead;
  const headWorldYaw =
    flow([[0, 0], [1.34, 0.02], [1.74, 0.20], [2.16, 0.14], [3.38, 0]], headTrackT) -
    0.06 * yankHead;
  const headWorldRoll =
    flow([[0, 0], [0.35, -0.26], [1.05, -0.30], [1.32, -0.29], [1.68, 0.32], [2.24, 0.22], [3.44, 0]], headTrackT) -
    0.065 * lockTwitch +
    0.18 * yankHead +
    0.025 * tremHead;
  headLockWorld(rig, headWorldPitch, headWorldYaw, headWorldRoll, headLockW);

  // Watch-Lantern swings wildly inside the open sternum on whip & taut-stop yank.
  rig.turn(
    "lantern",
    0.20 * pitch + 0.14 * yankLantern + 0.04 * tremR,
    0,
    -0.46 * whip + 0.36 * yankLantern + 0.05 * tremL,
  );

  // Asymmetric staggered canopy wings & low-damping lashing curtains.
  const wingR = Math.abs(SWEEP_YAW(asym(t, -1, -0.08)));
  const wingL = Math.abs(SWEEP_YAW(asym(t, 1, -0.08)));
  rig.turn(
    "wingL",
    -0.10 * pitch - 0.06 * sweepBackL + 0.06 * yankTrail,
    -0.12 * postureEnv - 0.22 * wingL - 0.10 * sweepFwdL - 0.09 * yankTrail,
    -0.10 * wingL - 0.08 * sweepBackL,
  );
  rig.turn(
    "wingR",
    -0.08 * pitch + 0.08 * sweepFwdR + 0.07 * yankMain,
    0.10 * postureEnv + 0.20 * wingR + 0.14 * sweepBackR + 0.11 * yankMain,
    0.12 * wingR + 0.06 * sweepFwdR,
  );
  rig.turn(
    "curtainL",
    0.30 * Math.abs(curtainLagL) + 0.14 * yankTrail + 0.04 * tremL,
    0,
    -0.38 * curtainLagL - 0.22 * yankTrail,
  );
  rig.turn(
    "curtainR",
    0.26 * Math.abs(curtainLagR) + 0.16 * yankMain + 0.04 * tremR,
    0,
    -0.34 * curtainLagR - 0.24 * yankMain,
  );

  // Asymmetric upper arms rise high & diagonally clear above the low bedframe sweep — zero parallel-stick stacking!
  // Wrists hang hyper-bent limp during the dread coil, then snap into splayed marionette talons on the whip!
  const uStrikeL = ease(1.26, 1.60, tL) * (1 - ease(2.20, 3.36, tL));
  const uStrikeR = ease(1.20, 1.54, tR) * (1 - ease(2.15, 3.32, tR));
  const uCoilL = sweepBackL * (1 - uStrikeL);
  const uCoilR = sweepBackR * (1 - uStrikeR);

  rig.turn(
    "armUL",
    -0.22 * uCoilL + 0.16 * sweepFwdL + 0.08 * yankTrail,
    0.18 * uCoilL - 0.24 * sweepFwdL,
    0.24 * postureEnv + 0.56 * uCoilL + 0.72 * sweepFwdL + 0.09 * yankTrail,
  );
  rig.turn("foreUL", -0.22 * postureEnv - 0.58 * uCoilL - 0.38 * sweepFwdL - 0.09 * yankTrail, 0, 0.15 * uCoilL);
  rig.turn(
    "handUL",
    0.50 * uCoilL - 0.44 * uStrikeL + 0.18 * yankTrail + 0.09 * tremWristL,
    -0.22 * uCoilL + 0.16 * uStrikeL,
    -0.90 * uCoilL + 0.38 * uStrikeL - 0.18 * postureEnv * (1 - uStrikeL) + 0.15 * yankTrail - 0.09 * lockTwitch,
  );

  rig.turn(
    "armUR",
    0.32 * uCoilR - 0.34 * sweepFwdR + 0.09 * yankMain,
    -0.20 * uCoilR - 0.22 * sweepFwdR,
    -0.20 * postureEnv - 0.22 * uCoilR - 0.60 * sweepFwdR - 0.09 * yankMain,
  );
  rig.turn("foreUR", -0.18 * postureEnv - 0.30 * uCoilR - 0.52 * sweepFwdR - 0.10 * yankMain, 0, -0.13 * sweepFwdR);
  rig.turn(
    "handUR",
    0.44 * uCoilR - 0.46 * uStrikeR + 0.20 * yankMain + 0.09 * tremWristR,
    0.18 * uCoilR - 0.16 * uStrikeR,
    0.84 * uCoilR - 0.40 * uStrikeR + 0.16 * postureEnv * (1 - uStrikeR) - 0.16 * yankMain + 0.09 * lockTwitch,
  );

  // Staggered wide lower arms: R snaps across FIRST as a wide centrifugal vanguard scythe,
  // L cracks through 0.10 s later wide outside the hips into the 1.88 s taut-stop!
  rig.turn(
    "armLR",
    0.22 * sweepBackR - 0.72 * sweepFwdR + 0.09 * yankMain + 0.025 * tremR,
    -0.54 * sweepBackR + 0.62 * sweepFwdR + 0.09 * yankMain,
    -0.58 * sweepBackR - 0.36 * sweepFwdR - 0.08 * yankMain,
  );
  rig.turn(
    "foreLR",
    -0.26 * sweepBackR - 0.18 * sweepFwdR - 0.08 * yankMain + 0.03 * tremR,
    0.38 * sweepFwdR - 0.20 * sweepBackR,
    0,
  );
  rig.turn(
    "handLR",
    0.34 * sweepBackR - 0.36 * sweepFwdR + 0.24 * yankMain + 0.08 * tremWristR,
    -0.20 * sweepBackR + 0.16 * sweepFwdR,
    0.24 * whip + 0.26 * yankMain,
  );

  rig.turn(
    "armLL",
    -0.64 * sweepFwdL - 0.28 * sweepBackL + 0.10 * yankTrail + 0.025 * tremL,
    -0.58 * sweepBackL + 0.42 * sweepFwdL + 0.10 * yankTrail,
    0.54 * sweepFwdL - 0.26 * sweepBackL + 0.09 * yankTrail,
  );
  rig.turn(
    "foreLL",
    -0.36 * sweepBackL - 0.18 * sweepFwdL - 0.09 * yankTrail + 0.03 * tremL,
    -0.30 * sweepBackL + 0.22 * sweepFwdL,
    0,
  );
  rig.turn(
    "handLL",
    0.36 * sweepBackL - 0.32 * sweepFwdL + 0.26 * yankTrail + 0.08 * tremWristL,
    0.18 * sweepBackL - 0.16 * sweepFwdL,
    0.24 * whip + 0.28 * yankTrail,
  );

  if (hasWeapons) {
    // Shutters float asynchronously high above the slash, canted predatorily with dread tremor & taut-stop recoil.
    const braceR = ease(0.18, 0.96, tR) * (1 - ease(2.30, 3.36, tR));
    const braceL = ease(0.18, 0.96, tL) * (1 - ease(2.30, 3.36, tL));
    floatShutter(
      rig,
      1,
      [
        0.58 * braceL + 0.16 * sweepFwdL + 0.10 * yankTrail,
        0.58 * braceL + 0.16 * sweepBackL + 0.035 * tremL,
        0.22 * sweepFwdL - 0.14 * sweepBackL,
      ],
      [
        0.08 * braceL - 0.10 * sweepFwdL + 0.05 * tremL,
        -0.14 * braceL - 0.14 * spineYaw + 0.08 * yankTrail,
        0.16 * braceL + 0.08 * sweepBackL + 0.08 * yankTrail,
      ],
    );
    floatShutter(
      rig,
      -1,
      [
        -0.50 * braceR - 0.16 * sweepBackR - 0.11 * yankMain,
        0.44 * braceR + 0.20 * sweepFwdR + 0.035 * tremR,
        0.18 * sweepFwdR + 0.12 * sweepBackR,
      ],
      [
        -0.06 * braceR + 0.12 * sweepFwdR + 0.05 * tremR,
        0.12 * braceR - 0.14 * spineYaw + 0.09 * yankMain,
        -0.14 * braceR - 0.10 * sweepFwdR - 0.09 * yankMain,
      ],
    );

    // Gravity-leveled chained iron bedframes: wide centrifugal whip arcs, dread-hold tremor, and 1.88 s taut-stop lash.
    hangBedframe(
      rig,
      1,
      -0.44 * sweepFwdL + 0.24 * sweepBackL + 0.13 * yankTrail + 0.045 * tremL,
      0.50 * spineYaw + 0.44 * whip + 0.20 * yankTrail,
      0.38 * sweepFwdL - 0.38 * whip - 0.22 * yankTrail + 0.04 * tremL,
      0.08,
    );
    hangBedframe(
      rig,
      -1,
      -0.50 * sweepFwdR + 0.28 * sweepBackR + 0.15 * yankMain + 0.045 * tremR,
      0.50 * spineYaw + 0.44 * whip + 0.22 * yankMain,
      -0.40 * sweepBackR - 0.34 * sweepFwdR - 0.38 * whip - 0.24 * yankMain + 0.04 * tremR,
      0.08,
    );
  }

  plantBothFeet(rig, 0.18 + 0.04 * absYaw);
}

// ---------- Attack 2: Overhead Double Bedframe Crush (`bedSlam`, 3.4 s) ----------

/**
 * Per-side asymmetric time for `bedSlam`:
 * - Hoist (0.00..1.14 s): L leads R by 0.12 s for struggling off-axis weight haul.
 * - Drop (1.32..1.86 s): tight 0.03 s stagger for a devastating twin-thud guillotine crush.
 * - Peel-up (2.12..3.40 s): R trails L heavily by 0.14 s as the boss rips each frame off the floor.
 */
const slamSideTime = (t: number, side: 1 | -1): number => {
  const hoistLag = 0.12 * (1 - ease(1.14, 1.32, t));
  const dropLag = 0.03 * ease(1.14, 1.32, t) * (1 - ease(1.86, 2.12, t));
  const peelLag = 0.14 * ease(1.86, 2.12, t);
  return asym(t, side, hoistLag + dropLag + peelLag);
};

interface SlamSide {
  dip: number;
  rise: number;
  drop: number;
  peel: number;
  hoist: number;
  up: number;
  down: number;
  midSwing: number;
}

const sampleSlamSide = (u: number): SlamSide => {
  const dip = ease(0.04, 0.14, u) * (1 - ease(0.14, 0.30, u));
  const rise = 0.20 * ease(0.10, 1.00, u) + 0.80 * ratchet(u, 0.10, 1.00, 3);
  const drop = ease(1.34, 1.62, u);
  const peel = 0.34 * ease(2.10, 3.22, u) + 0.66 * ratchet(u, 2.10, 3.22, 2);
  const hoist = -0.15 * dip + rise * (1 - 2 * drop) * (1 - peel);
  return {
    dip,
    rise,
    drop,
    peel,
    hoist,
    up: softPos(hoist, 0.18),
    down: softPos(-hoist, 0.18),
    midSwing: 4 * drop * (1 - drop),
  };
};

/** Centerline hoist driver for low-damping chain & curtain spring recoil. */
const SLAM_CENTER_HOIST = (t: number): number =>
  0.5 * (sampleSlamSide(slamSideTime(t, 1)).hoist + sampleSlamSide(slamSideTime(t, -1)).hoist);

export function poseBedSlam(rig: Rig, t: number, hasWeapons: boolean): void {
  const actEnv = ease(0.06, 0.28, t) * (1 - ease(2.85, 3.34, t));
  const endFade = 1 - ease(3.08, 3.38, t);
  const apexEnv = ease(1.00, 1.09, t) * (1 - ease(1.30, 1.37, t));
  const afterHoldEnv = ease(1.68, 1.80, t) * (1 - ease(2.08, 2.24, t));

  const tL = slamSideTime(t, 1);
  const tR = slamSideTime(t, -1);
  const L = sampleSlamSide(tL);
  const R = sampleSlamSide(tR);

  const up = 0.5 * (L.up + R.up);
  const down = 0.5 * (L.down + R.down);
  const hoist = 0.5 * (L.hoist + R.hoist);
  const strainDiff = (L.rise - R.rise) * (1 - L.drop); // L hauls ahead of R during 3-notch hoist
  const peelDiff = (L.peel - R.peel) * L.drop; // L peels up ahead of R by 0.14 s during recovery

  // Low-damping secondary swing for chains & curtains.
  const chainWhip = swing(SLAM_CENTER_HOIST, t, { hz: 1.55, damp: 0.25 }) * endFade;
  const curtainWhipL = swing(SLAM_CENTER_HOIST, t, { hz: 1.22, damp: 0.22 }) * endFade;
  const curtainWhipR = swing(SLAM_CENTER_HOIST, Math.max(0, t - 0.05), { hz: 1.15, damp: 0.22 }) * endFade;

  // Heavy impact shockwave cascading pelvis (1.63) -> bedframes (1.64/1.67) -> spine (1.65) -> head (1.67) -> curtains (1.69).
  const apexLockTwitch = twitch(t, 1.08, 0.24, 1.0, 26);
  const impactPelvis = twitch(t, 1.63, 0.28, 1.0, 22);
  const impactBedL = twitch(t, 1.64, 0.36, 1.0, 23);
  const impactBedR = twitch(t, 1.67, 0.36, 1.0, 23);
  const impactSpine = twitch(t, 1.65, 0.34, 1.0, 21);
  const impactHead = twitch(t, 1.67, 0.36, 1.0, 24);
  const impactCurtain = twitch(t, 1.69, 0.46, 1.0, 17);

  // Taut gallows-apex tremor + residual ground-strain shudder after impact.
  const shakeEnv = apexEnv + 0.45 * afterHoldEnv;
  const tremL = shakeEnv * tremor(t, 2.3, 16);
  const tremR = shakeEnv * tremor(t, 5.9, 16);
  const tremWristL = shakeEnv * tremor(t, 8.7, 18);
  const tremWristR = shakeEnv * tremor(t, 12.1, 18);
  const tremHead = apexEnv * tremor(t, 14.3, 15);

  // Pelvis stays slightly bent under heavy overhead weight (0.00 cm ankle drift) then plunges to -0.58 m on the smash.
  const pelvisDip = -0.18 * (0.5 * (L.dip + R.dip));
  const pelvisY =
    pelvisDip -
    0.02 * up -
    0.58 * down +
    0.045 * impactPelvis -
    0.03 * Math.abs(strainDiff);
  const pelvisX = -0.08 * strainDiff + 0.07 * peelDiff - 0.02 * impactPelvis;
  const pelvisZ = 0.26 * down - 0.07 * up + 0.035 * impactPelvis;

  rig
    .move("pelvis", pelvisX, pelvisY, pelvisZ)
    .turn(
      "pelvis",
      0.26 * down - 0.09 * up + 0.07 * impactPelvis,
      -0.08 * strainDiff + 0.07 * down + 0.09 * peelDiff,
      0.08 * strainDiff - 0.06 * down + 0.08 * peelDiff - 0.045 * impactPelvis,
    );

  // Spine arches unevenly back on hoist, slams violently forward on guillotine crush, and ripples on impact.
  const spinePitch = 0.42 * down - 0.28 * up + 0.11 * impactSpine;
  const spineYaw = -0.14 * strainDiff - 0.05 * up + 0.10 * down + 0.12 * peelDiff + 0.05 * impactSpine;
  const spineRoll = 0.16 * strainDiff + 0.06 * up - 0.08 * down + 0.14 * peelDiff - 0.06 * impactSpine;
  rig.turn("spine", spinePitch, spineYaw, spineRoll);

  rig.turn("neck", 0.12 * down - 0.12 * up + 0.06 * impactHead, -0.35 * spineYaw, -0.30 * spineRoll);
  rig.turn("head", 0, 0, 0);

  // Uncanny `headLockWorld`: tilted sideways (+0.38 roll) glaring down during the dead-still gallows apex,
  // whip-snapping violently at 1.67 s impact, then glaring dead-level straight ahead with a -0.28 crooked roll
  // from inside the low crouched crater!
  const headLockW = ease(0.08, 0.26, t) * (1 - ease(2.74, 3.34, t));
  const headPitch =
    0.28 * up -
    0.04 * down +
    0.26 * impactHead +
    0.025 * tremHead;
  const headYaw =
    -0.04 * up +
    0.06 * down -
    0.09 * impactHead;
  const headRoll =
    0.38 * up -
    0.28 * down +
    0.08 * apexLockTwitch -
    0.36 * impactHead +
    0.03 * tremHead;
  headLockWorld(rig, headPitch, headYaw, headRoll, headLockW);

  // Watch-Lantern pitches & lashes wildly inside the ribcage on the smash shockwave.
  rig.turn(
    "lantern",
    0.34 * down - 0.18 * up + 0.34 * impactSpine + 0.05 * tremL,
    0,
    -0.18 * strainDiff + 0.28 * impactSpine - 0.14 * (chainWhip - hoist),
  );

  // Asymmetric canopy wings & violently whipping low-damping curtains.
  rig.turn(
    "wingL",
    -0.18 * L.up + 0.18 * L.down + 0.10 * impactCurtain,
    -0.36 * L.up + 0.14 * L.down - 0.14 * impactCurtain,
    -0.22 * L.up + 0.10 * L.down - 0.08 * impactCurtain,
  );
  rig.turn(
    "wingR",
    -0.12 * R.up + 0.15 * R.down + 0.11 * impactCurtain,
    0.30 * R.up - 0.18 * R.down + 0.16 * impactCurtain,
    0.18 * R.up - 0.12 * R.down + 0.09 * impactCurtain,
  );
  rig.turn(
    "curtainL",
    -0.38 * curtainWhipL + 0.34 * impactCurtain + 0.045 * tremL,
    0,
    -0.16 * L.up - 0.24 * impactCurtain,
  );
  rig.turn(
    "curtainR",
    -0.34 * curtainWhipR + 0.36 * impactCurtain + 0.045 * tremR,
    0,
    0.14 * R.up + 0.26 * impactCurtain,
  );

  for (const s of [1, -1] as const) {
    const tag = s > 0 ? "L" : "R";
    const S = s > 0 ? L : R;
    const trem = s > 0 ? tremL : tremR;
    const tremW = s > 0 ? tremWristL : tremWristR;
    const impactBed = s > 0 ? impactBedL : impactBedR;

    // Upper arms stay cleanly separated BELOW the hoisted lower arms during gallows apex (limp broken-wrist claws),
    // then LASH HIGH & BACK behind the hunched torso like jagged mantis wings on the guillotine drop,
    // relaxing smoothly inward ahead of the shutters during peel-up recovery!
    const uDown = S.down * (1 - 0.45 * S.peel);
    const uUpX = s > 0 ? -0.22 : -0.10;
    const uBackX = s > 0 ? 0.78 : 0.64;
    const uSpreadUp = s > 0 ? 0.24 : 0.16;
    const uSpreadDown = s > 0 ? 0.70 : 0.56;
    rig.turn(
      `armU${tag}`,
      uUpX * S.up + uBackX * uDown + 0.11 * impactSpine,
      -s * (0.14 * S.up - 0.22 * uDown),
      s * (uSpreadUp * S.up + uSpreadDown * uDown + 0.09 * impactSpine),
    );
    rig.turn(
      `foreU${tag}`,
      (s > 0 ? -0.56 : -0.42) * S.up + (s > 0 ? -0.62 : -0.46) * uDown - 0.13 * impactSpine,
      0,
      s * (0.13 * S.up - 0.11 * uDown),
    );
    // Hyper-bent drooping marionette wrists at gallows apex -> razor-snapped splayed talons on guillotine lash-back!
    rig.turn(
      `handU${tag}`,
      0.54 * S.up - 0.50 * uDown + 0.22 * impactSpine + 0.09 * tremW,
      -s * (0.22 * S.up - 0.20 * uDown),
      s * (-0.90 * S.up + 0.40 * uDown + 0.18 * impactSpine - 0.09 * apexLockTwitch) + 0.07 * tremW,
    );

    // Lower arms: 3-notch ratchet hoist wide outside canopy wings (ZYX flip past |x| > pi/2),
    // then guillotine smash ahead of feet with heavy impact rattle & staggered peel-up!
    const apexArmX = s > 0 ? -2.42 : -2.32;
    const smashArmX = s > 0 ? -0.72 : -0.82;
    const armX =
      -0.16 * S.dip +
      S.rise * (apexArmX + (smashArmX - apexArmX) * S.drop) * (1 - S.peel) +
      0.10 * impactBed +
      0.025 * trem;

    rig.turn(
      `armL${tag}`,
      armX,
      s * (0.16 * S.up - (s > 0 ? 0.16 : 0.24) * S.down + 0.06 * impactBed),
      s * (-0.50 * S.up - (s > 0 ? 0.08 : 0.16) * S.down + 0.28 * S.midSwing - 0.08 * impactBed + 0.02 * trem),
    );
    rig.turn(
      `foreL${tag}`,
      -0.22 * S.up - (s > 0 ? 0.42 : 0.32) * S.down + 0.12 * impactBed + 0.03 * trem,
      s * (-0.10 * S.down),
      0,
    );
    rig.turn(
      `handL${tag}`,
      0.34 * S.up - 0.36 * S.down + 0.26 * impactBed + 0.09 * tremW,
      s * (0.10 * S.up - 0.14 * S.down),
      s * (0.18 * impactBed - 0.10 * S.up),
    );

    if (hasWeapons) {
      // Hovering shutters widen clear (> 3.5 m at 1.15 s) with subtle telekinetic stutter, surge clear during mid-downswing,
      // and recoil sharply on the ground impact shockwave!
      const sTick = stutter(s > 0 ? tL : tR, 10, 0.35 * S.up * (1 - S.drop));
      const Ssh = sampleSlamSide(sTick);
      const xWide = s > 0 ? 1.22 : 1.06;
      const yLift = s > 0 ? 0.60 : 0.44;
      floatShutter(
        rig,
        s,
        [
          s * (xWide * Ssh.up + 0.66 * S.down + 0.56 * S.midSwing + 0.14 * impactBed),
          yLift * Ssh.up + 0.22 * S.down + 0.44 * S.midSwing + 0.04 * trem,
          0.20 * S.down - 0.24 * S.midSwing - 0.08 * Ssh.up,
        ],
        [
          -0.18 * Ssh.up + 0.14 * S.down + 0.09 * impactBed + 0.04 * trem,
          -s * (0.08 * actEnv + 0.14 * S.down + 0.08 * impactBed),
          s * (0.18 * Ssh.up - 0.08 * S.down + 0.12 * impactBed),
        ],
      );

      // Gravity-leveled chained iron bedframes: hoisted high outside canopy wings (> 4.0 m at 1.15 s),
      // quivering at gallows apex, then smashing down with heavy ground rattle & guaranteed y >= 0.08 m clearance.
      const bedPitch =
        0.26 * S.up -
        (s > 0 ? 0.30 : 0.24) * S.down +
        0.20 * (chainWhip - hoist) +
        0.24 * impactBed +
        0.045 * trem;
      const bedYaw = -s * ((s > 0 ? 0.14 : 0.08) * S.down - 0.08 * S.up) + s * 0.16 * impactBed;
      const bedRoll = s * (0.30 * S.up - 0.10 * S.down) + s * 0.22 * impactBed + 0.04 * trem;
      hangBedframe(rig, s, bedPitch, bedYaw, bedRoll, 0.08);
    }
  }

  plantBothFeet(rig, 0.26);
}
