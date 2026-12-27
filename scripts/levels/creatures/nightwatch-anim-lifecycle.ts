import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Moment, Rig } from "../../arena/creatures/rig";
import { drift, ease, flow, stride } from "./motion";
import {
  asym,
  floatShutter,
  hangBedframe,
  headLockWorld,
  LEGS,
  NIGHTWATCH_ACTS,
  plantBothFeet,
  ratchet,
  solveLeg,
  stutter,
  tremor,
  twitch,
} from "./nightwatch-rig-kit";

/**
 * Lifecycle & locomotion act posers for Stage 3 boss "The Night Watch":
 * `idle`, `walk`, `rise`, `stagger`, and `death`.
 */

const IDLE_PERIOD = NIGHTWATCH_ACTS.idle!.seconds; // 8.0s

/**
 * Irregular sleepless breathing cycle over 8.0s:
 * 2-hitch strained inhale (0.12..4.60s) -> taut breathless hold (4.60..5.10s) -> slumped 2.80s sigh (5.10..7.88s).
 * Exact 0 with zero 1st/2nd derivatives near 0s and 8.0s so wrapping `time % 8.0` never pops!
 */
function sleeplessBreath(time: number): { air: number; hold: number; tau: number } {
  const tau = ((time % IDLE_PERIOD) + IDLE_PERIOD) % IDLE_PERIOD;
  const air = ratchet(tau, 0.12, 4.60, 2) * (1 - ease(5.10, 7.88, tau));
  const hold = ease(4.15, 4.65, tau) * (1 - ease(5.05, 5.65, tau));
  return { air, hold, tau };
}

export function poseIdle(rig: Rig, m: Moment, hasWeapons: boolean): void {
  const { time, seed } = m;
  const bL = sleeplessBreath(time);
  const bR = sleeplessBreath(time - 0.36); // Asymmetric right-lung lag across 8.0s loop
  const air = 0.55 * bL.air + 0.45 * bR.air;
  const airDiff = bL.air - bR.air;
  const hold = bL.hold;
  const tau = bL.tau;

  const sway = drift(time, seed + 1.1, 0.19);
  const peakShudder = hold * tremor(time, seed + 3.7, 14);
  const peakShudderB = hold * tremor(time, seed + 8.3, 13);

  // Subtle porcelain micro-snaps around ~2.15s & ~6.05s (exact 0 outside [at - dur/2, at + dur/2] -> zero seam pop).
  const headSnapRoll = twitch(tau, 2.15, 0.54, 0.30, 19) + twitch(tau, 6.05, 0.56, -0.34, 18);
  const headSnapYaw = twitch(tau, 2.15, 0.50, -0.18, 19) + twitch(tau, 6.05, 0.52, 0.20, 18);
  const headSnapPitch = twitch(tau, 2.15, 0.48, 0.10, 20) + twitch(tau, 6.05, 0.50, -0.11, 19);

  const sink = 0.115 * (1 - air) + 0.022 * Math.sin(time * (Math.PI / 4) - 0.4);
  rig
    .move("pelvis", 0.078 * sway + 0.024 * airDiff, -sink, -0.032 * (1 - air))
    .turn("pelvis", 0.055 * (1 - air) + 0.016 * peakShudder, 0.068 * sway + 0.055 * airDiff, 0.048 * sway + 0.045 * airDiff);

  // Strained inhale lifts/unrolls chest; sigh slumps visibly forward off-axis with breathless apex tremor.
  rig.turn(
    "spine",
    0.145 * (1 - air) - 0.075 * air + 0.022 * peakShudder,
    0.070 * sway - 0.088 * airDiff + 0.018 * peakShudderB,
    -0.058 * sway - 0.065 * airDiff + 0.020 * peakShudder,
  );
  rig.turn("neck", -0.06 * air + 0.045 * (1 - air), 0.06 * sway, 0.05 * airDiff);

  // Unmistakable eerie world-locked porcelain head-cock tilt with stop-motion ticks & porcelain micro-snaps.
  const tHead = stutter(time, 6.5, 0.48);
  const headPitch = 0.095 * (1 - air) - 0.055 * air + 0.08 * drift(tHead, seed + 1.9, 0.14) + headSnapPitch;
  const headYaw = 0.24 * drift(tHead, seed + 2.7, 0.17) + headSnapYaw;
  const headRoll = 0.24 + 0.24 * drift(tHead, seed + 4.3, 0.14) + headSnapRoll + 0.042 * peakShudder;
  headLockWorld(rig, headPitch, headYaw, headRoll, 1.0);

  // Lantern breathes unevenly with faint apex chain shudder.
  const lanternX = 0.095 * Math.sin(time * 1.95 + seed) + 0.07 * (1 - air) + 0.045 * peakShudder;
  const lanternZ = 0.125 * Math.cos(time * 1.55 + seed + 0.6) - 0.065 * airDiff + 0.05 * peakShudderB;
  rig.turn("lantern", lanternX, 0, lanternZ);

  // Pronounced asynchronous bellows canopy wings & phase-lagged mourning curtains.
  rig.turn("canopyRoot", -0.075 * air + 0.028 * peakShudder, 0.036 * airDiff, 0.028 * airDiff);
  const curL = sleeplessBreath(time - 0.24).air;
  const curR = sleeplessBreath(time - 0.60).air;
  rig.turn("wingL", -0.065 * bL.air, -0.20 * bL.air - 0.032 * peakShudder, -0.17 * bL.air - 0.024 * peakShudderB);
  rig.turn("wingR", -0.065 * bR.air, 0.20 * bR.air + 0.032 * peakShudderB, 0.17 * bR.air + 0.024 * peakShudder);
  rig.turn("curtainL", 0.14 * curL + 0.065 * drift(time, seed + 5.9, 0.31), 0, 0.105 * Math.sin(time * 1.45 + seed) + 0.04 * peakShudder);
  rig.turn("curtainR", 0.14 * curR + 0.065 * drift(time, seed + 7.1, 0.29), 0, -0.105 * Math.sin(time * 1.45 + seed + 1.15) - 0.04 * peakShudderB);

  // Out-of-phase limp marionette upper arms & occasional broken-wrist twitch-curls.
  const wristTwitchL = twitch(tau, 1.65, 0.42, 0.44, 22) + twitch(tau, 5.15, 0.44, -0.38, 21);
  const wristTwitchR = twitch(tau, 3.65, 0.44, -0.42, 21) + twitch(tau, 6.95, 0.42, 0.36, 22);
  const sideBreath = [bL.air, bR.air] as const;
  const sideHold = [bL.hold, bR.hold] as const;
  const sideTwitch = [wristTwitchL, wristTwitchR] as const;

  for (let i = 0; i < 2; i++) {
    const s: 1 | -1 = i === 0 ? 1 : -1;
    const tag = s > 0 ? "L" : "R";
    const ab = sideBreath[i]!;
    const ah = sideHold[i]!;
    const wt = sideTwitch[i]!;
    const tr = ah * tremor(time, seed + 10.1 + i * 4.7, 15);
    const armPhase = time * 1.25 + seed + i * 2.05;

    // Expressive uneven marionette hunch & out-of-phase breathing drift on upper arms
    rig.turn(
      `armU${tag}`,
      -0.13 + 0.14 * (1 - ab) + 0.065 * Math.sin(armPhase) + 0.03 * tr,
      s * (0.065 * sway + 0.08 * ab),
      s * (0.09 + 0.12 * ab + (i === 0 ? 0.05 : -0.03)),
    );
    rig.turn(`foreU${tag}`, -0.22 - 0.14 * ab - 0.06 * Math.cos(armPhase) - 0.10 * wt, 0, s * 0.05 * ab);
    // Heavily drooped limp marionette wrists punctuated by creepy twitch-curls
    rig.turn(
      `handU${tag}`,
      0.40 + 0.14 * (1 - ab) + 0.10 * Math.sin(armPhase - 0.7) + 0.62 * wt + 0.07 * tr,
      s * (-0.14 + 0.18 * wt),
      -s * (0.68 + 0.12 * Math.cos(armPhase - 0.5) - 0.48 * wt) + 0.06 * tr,
    );

    // Lower arms & wrists carrying heavy iron chains asynchronously
    rig.turn(`armL${tag}`, -0.08 * ab + 0.05 * Math.sin(armPhase + 0.9), 0, s * (0.05 - 0.05 * sway + (i === 0 ? 0.03 : -0.02)));
    rig.turn(`foreL${tag}`, -0.14 - 0.08 * ab, 0, 0);
    rig.turn(`handL${tag}`, 0.09 * Math.sin(armPhase + 0.3) + 0.04 * tr, 0, -s * (0.08 + 0.06 * ab));

    if (hasWeapons) {
      // Unmistakable uneven haunted shutter bob (±0.22 m) & crooked cant (±0.15 rad)
      const shTime = stutter(time + i * 0.45, 7.5, 0.36);
      const shBob = 0.21 * Math.sin(time * 1.55 + seed + i * 2.35) + 0.09 * (ab - 0.5) + (i === 0 ? 0.08 : -0.06);
      const shSnap = i === 0 ? headSnapRoll * 0.25 : -headSnapRoll * 0.22;
      floatShutter(
        rig,
        s,
        [s * (0.08 * ab + 0.06 * Math.cos(shTime * 1.05)), shBob, 0.09 * Math.sin(time * 1.25 + i * 1.95)],
        [0.10 * ab + 0.08 * Math.sin(shTime * 1.35), -s * (0.09 + 0.08 * ab), s * (0.14 * Math.cos(shTime * 1.45) + 0.07 * (ab - 0.5)) + shSnap],
      );
      hangBedframe(
        rig,
        s,
        0.11 * Math.sin(time * 1.38 + seed + i * 1.65) + 0.04 * tr,
        0.06 * Math.sin(time * 0.95 + i * 2.1),
        s * (0.09 * Math.cos(time * 1.18 + seed + i * 1.25) + 0.035 * tr),
        0.08,
      );
    }
  }
  plantBothFeet(rig, 0.09);
}

/** Towering limping stilt-marionette walk with exact zero-slide ground-speed foot placement. */
const WALK_STRIDE = 2.2;
export function poseWalk(rig: Rig, t: number, m: Moment, hasWeapons: boolean): void {
  const dist = (m.trod ?? m.way) || (t * (WALK_STRIDE / 1.6));
  const phase = ((dist / WALK_STRIDE) % 1 + 1) % 1;
  const theta = phase * Math.PI * 2;
  const bob = Math.sin(theta * 2);
  const sway = Math.sin(theta); // +1 on L mid-stance (phase 0.25), -1 on R mid-stance (phase 0.75)
  const twist = Math.cos(theta); // +1 when left leg is planted forward (phase 0.0)

  // Uneven stilt limp: right stance (phase ~0.75, sway -> -1) drops deeper & rolls harder than left stance.
  const rLoad = 0.5 * (1 - Math.sin(theta - 0.22));
  const limp = rLoad * rLoad; // Smooth C^∞ periodic in [0, 1], peaking during damaged right-leg plant
  const sink = 0.165 + 0.055 * (1 - bob) + 0.095 * limp;

  // Pelvis lurches off-axis on right plant with uneven hip drop/roll (stays well inside 1.89 m leg reach!).
  rig
    .move("pelvis", 0.125 * sway - 0.045 * limp, -sink, 0.045 * bob - 0.035 * limp)
    .turn("pelvis", 0.12 + 0.035 * bob + 0.055 * limp, -0.21 * twist + 0.05 * limp, -0.055 * sway + 0.085 * limp);

  // Aggressive forward-hunched predator spine twisting hard over the limping hips.
  rig.turn(
    "spine",
    0.25 - 0.035 * bob + 0.075 * limp,
    0.34 * twist - 0.09 * limp,
    0.075 * sway - 0.095 * limp,
  );
  rig.turn("neck", -0.14 + 0.025 * bob, -0.07 * twist, -0.04 * sway);

  // Gyro-lock the bandaged mask dead-ahead with an unsettling -0.24 rad tilted stare over rocking shoulders!
  headLockWorld(
    rig,
    0.04 + 0.022 * bob - 0.02 * limp,
    0.025 * Math.sin(theta + 0.4),
    -0.24 + 0.028 * Math.sin(theta * 2 - 0.65),
    1.0,
  );

  // Heavy swinging amber lantern & hunched rocking canopy wings / trailing velvet curtains.
  rig.turn("lantern", 0.18 * bob + 0.08 * limp, 0, -0.19 * sway + 0.09 * limp);
  rig.turn("canopyRoot", -0.05 + 0.03 * bob, -0.04 * twist, 0);
  rig.turn("wingL", -0.06 * bob + 0.05 * limp, -0.12 - 0.08 * twist, -0.07 * sway - 0.04 * limp);
  rig.turn("wingR", -0.06 * Math.sin(theta * 2 - 0.45) - 0.04 * limp, 0.10 - 0.08 * twist, 0.06 * sway + 0.08 * limp);
  rig.turn("curtainL", 0.25 + 0.10 * Math.sin(theta * 2 - 0.55), 0, -0.11 * Math.sin(theta - 0.45));
  rig.turn("curtainR", 0.25 + 0.10 * Math.sin(theta * 2 - 0.85), 0, 0.11 * Math.sin(theta - 0.70));

  // Contralateral lurching arms with phase-lagged limp marionette wrists, heavy pendulum bedframes, & async shutters.
  for (const s of [1, -1] as const) {
    const tag = s > 0 ? "L" : "R";
    const sideLag = s > 0 ? 0 : 0.24; // Right side drags slightly behind left on the limp
    const opp = s * Math.cos(theta - sideLag);
    const oppFore = s * Math.cos(theta - sideLag - 0.50);
    const oppWrist = s * Math.cos(theta - sideLag - 1.05);
    const dragBias = s < 0 ? 0.06 * limp : -0.03 * limp;

    // Upper arms hunched slightly forward, swinging asymmetrically
    rig.turn(`armU${tag}`, 0.27 * opp - 0.18 + dragBias, s * (0.08 * opp + 0.04), s * (0.10 + 0.04 * limp));
    rig.turn(`foreU${tag}`, -0.26 - 0.17 * Math.max(0, -oppFore) - 0.06 * limp, 0, -s * 0.04 * oppFore);
    // Phase-lagged limp marionette wrists dangling like puppet claws
    rig.turn(
      `handU${tag}`,
      0.34 + 0.24 * oppWrist + 0.08 * limp,
      s * (-0.12 + 0.10 * oppWrist),
      -s * (0.62 + 0.16 * Math.sin(theta - sideLag - 0.9)),
    );

    // Lower arms & wrists hauling the chained bedframes with heavy phase lag
    const lowLag = s * Math.cos(theta - sideLag - 0.35);
    rig.turn(`armL${tag}`, 0.16 * lowLag - 0.04 + dragBias, s * 0.04 * lowLag, s * (0.09 + 0.04 * limp));
    rig.turn(`foreL${tag}`, -0.20 - 0.10 * Math.abs(lowLag), 0, 0);
    rig.turn(`handL${tag}`, 0.12 * oppWrist, 0, -s * (0.08 + 0.06 * limp));

    if (hasWeapons) {
      // Asynchronous haunted shutter bob & slight cant
      const shPhase = theta + (s > 0 ? -0.40 : 2.45);
      const shY = -0.06 + 0.14 * Math.sin(shPhase) + (s > 0 ? 0.05 : -0.05) * limp;
      floatShutter(
        rig,
        s,
        [s * (0.06 + 0.05 * Math.cos(shPhase)), shY, -0.12 * opp - 0.04 * limp],
        [0.06 + 0.08 * Math.sin(shPhase - 0.5), -s * (0.09 + 0.05 * opp), s * (0.08 * sway - 0.07 * limp)],
      );
      // Heavy phase-lagged iron bedframe pendulum swing
      const bedSwingX = -0.27 * (s * Math.cos(theta - sideLag - 0.78)) + 0.07 * limp;
      const bedSwingZ = -s * (0.10 * Math.sin(theta - 0.65) + 0.05 * limp);
      hangBedframe(rig, s, bedSwingX, s * 0.06 * opp, bedSwingZ, 0.08);
    }
  }

  // Exact ground-speed foot placement: planted stance foot travels linearly backward at WALK_SPEED (0.000 m/s slide!).
  for (const leg of LEGS) {
    const k = (phase + (leg.s > 0 ? 0 : 0.5)) % 1;
    let zOff: number;
    let yLift: number;
    let pitch = 0;
    if (k < 0.5) {
      zOff = (0.25 - k) * WALK_STRIDE;
      yLift = 0;
    } else {
      const sw = stride((k - 0.5) * 2);
      zOff = (-0.25 + 0.5 * sw.along) * WALK_STRIDE;
      // Left leg lifts slightly higher; damaged right stilt drags lower with crisp upward toe clearance
      yLift = (leg.s > 0 ? 0.36 : 0.27) * sw.up;
      pitch = (leg.s > 0 ? -0.18 : -0.13) * sw.up;
    }
    const target: Vec3 = [leg.ankle[0], leg.ankle[1] + yLift, leg.ankle[2] + zOff];
    solveLeg(rig, leg, target, [leg.s * 0.13, 0.10, 1.0], [pitch, 0, 0]);
  }
}

export function poseRise(rig: Rig, t: number, hasWeapons: boolean): void {
  const dur = NIGHTWATCH_ACTS.rise!.seconds; // 2.2s

  // Stage 1 (0.00-0.88s): pelvis jacks up FIRST in 2 mechanical marionette ratchet hitches while torso/arms/head dangle limp.
  const pelvisUp = ratchet(t, 0.06, 0.88, 2);
  const pelvisDown = 1 - pelvisUp;

  // Stage 2 (0.68-1.62s): spine uncurls with corkscrew twist, wings bloom asynchronously, shutters stutter-wake.
  const spineUp = ratchet(t, 0.68, 1.62, 2);
  const spineDown = 1 - spineUp;
  const twistArc = ease(0.60, 1.18, t) * (1 - ease(1.25, 2.02, t));
  const stageTremor = ease(0.10, 0.35, t) * (1 - ease(1.55, 2.05, t)) * tremor(t, 4.1, 14);

  // Stage 3 (1.44-2.12s): slumped head snaps violently upright LAST with twitch roll overshoot as wrists flick to alert claws!
  const headUp = ease(1.44, 1.78, t);
  const headDown = 1 - headUp;
  const headSnapRoll = twitch(t, 1.78, 0.42, 0.32, 21);
  const headSnapPitch = twitch(t, 1.78, 0.38, -0.15, 20);
  const headSnapYaw = twitch(t, 1.78, 0.38, -0.11, 20);
  const endFade = 1 - ease(dur - 0.22, dur, t);

  rig
    .move("pelvis", -0.08 * pelvisDown + 0.04 * twistArc, -0.78 * pelvisDown - 0.06 * spineDown, -0.16 * pelvisDown)
    .turn("pelvis", 0.32 * pelvisDown + 0.08 * spineDown, -0.12 * pelvisDown + 0.09 * twistArc, 0.09 * pelvisDown - 0.05 * twistArc);

  // Spine stays heavily slumped during Stage 1 pelvis hoist, then corkscrews upright in Stage 2.
  rig.turn(
    "spine",
    0.46 * spineDown + 0.20 * pelvisUp * spineDown - 0.10 * twistArc,
    0.22 * twistArc - 0.10 * spineDown,
    -0.13 * twistArc + 0.08 * spineDown + 0.022 * stageTremor,
  );
  rig.turn("neck", 0.28 * headDown - 0.06 * twistArc, -0.08 * headDown, -0.06 * headDown);

  // Head remains dead-slumped chin-to-chest through Stages 1 & 2, then snaps violently upright with +0.32 rad roll overshoot!
  headLockWorld(
    rig,
    0.84 * headDown + headSnapPitch + 0.028 * stageTremor,
    -0.14 * headDown + headSnapYaw,
    -0.24 * headDown + headSnapRoll + 0.03 * stageTremor,
    endFade,
  );

  // Lantern dangles during hoist and recoils on the violent Stage 3 head snap.
  rig.turn(
    "lantern",
    -0.26 * spineDown + twitch(t, 1.78, 0.44, 0.20, 18) + 0.03 * stageTremor,
    0,
    0.14 * twistArc + twitch(t, 1.78, 0.44, -0.16, 17),
  );
  rig.turn("canopyRoot", -0.10 * spineDown, 0.08 * twistArc, 0);

  // Wings bloom asynchronously (left leads right by 0.16s) with stuttered curtain unfurl.
  for (const s of [1, -1] as const) {
    const tag = s > 0 ? "L" : "R";
    const wT = asym(t, s, 0.16);
    const wingDown = 1 - ease(0.72, 1.62, wT);
    const wingBloom = ease(0.84, 1.50, wT) * (1 - ease(1.52, dur - 0.08, wT));
    const curDown = 1 - ease(0.84, 1.76, wT);
    const wTr = wingBloom * tremor(t, 6.2 + s * 2.3, 14);

    rig.turn(
      `wing${tag}`,
      -0.16 * wingDown + 0.05 * wingBloom,
      s * (0.48 * wingDown - 0.26 * wingBloom + 0.04 * wTr),
      s * (0.24 * wingDown - 0.14 * wingBloom + 0.03 * wTr),
    );
    rig.turn(`curtain${tag}`, 0.42 * curDown + 0.12 * wingBloom, 0, s * (0.18 * curDown - 0.10 * wingBloom));

    // Arms dangle limp during Stage 1 hoist, rise asymmetrically in Stage 2, and wrists flick to alert claws in Stage 3!
    const aT = asym(t, s, 0.13);
    const armDown = 1 - ease(0.78, 1.68, aT);
    const armArc = ease(0.86, 1.56, aT) * (1 - ease(1.56, dur - 0.08, aT));
    const wrT = asym(t, s, 0.07);
    const wristLimp = 1 - ease(1.46, 1.84, wrT);
    const wristFlick = twitch(wrT, 1.80, 0.36, 1.0, 22);

    // Keep upper and lower arms visually separated and safely above y = 0 while crouched & slumped.
    rig.turn(
      `armU${tag}`,
      -0.46 * armDown - 0.16 * armArc + (s > 0 ? 0.06 : -0.05) * spineDown,
      -s * (0.20 * armDown - 0.12 * armArc),
      s * (-0.08 * armDown + 0.34 * armArc + 0.03 * stageTremor),
    );
    rig.turn(`foreU${tag}`, -0.56 * armDown - 0.18 * armArc + 0.12 * wristFlick, 0, -s * 0.06 * armDown);
    rig.turn(
      `handU${tag}`,
      0.58 * wristLimp - 0.34 * wristFlick,
      s * (-0.16 * wristLimp + 0.18 * wristFlick),
      -s * (0.72 * wristLimp - 0.38 * wristFlick),
    );

    rig.turn(`armL${tag}`, -0.48 * armDown - 0.08 * armArc, 0, s * (0.16 * armDown + 0.08 * armArc));
    rig.turn(`foreL${tag}`, -0.60 * armDown - 0.08 * armArc, 0, 0);
    rig.turn(`handL${tag}`, 0.24 * wristLimp - 0.14 * wristFlick, 0, -s * 0.18 * wristLimp);

    if (hasWeapons) {
      // Shutters stutter-wake asymmetrically off low crouched hover (clear of knees/thighs & well above y = 0.75 m).
      const shTime = stutter(asym(t, s, 0.14), 8.5, 0.45);
      const shDown = 1 - ease(0.72, 1.72, shTime);
      const shWake = ease(0.84, 1.62, shTime) * (1 - ease(1.62, dur - 0.08, shTime));
      const shKick = twitch(t, s > 0 ? 1.12 : 1.28, 0.30, 0.12, 21);
      floatShutter(
        rig,
        s,
        [-s * 0.34 * shDown + s * 0.18 * shWake, -0.78 * shDown + 0.24 * shWake + shKick, -0.16 * shDown + 0.10 * shWake],
        [0.20 * shDown - 0.08 * shWake, -s * (0.06 + 0.24 * shDown), s * (0.16 * shDown - 0.10 * shWake) + shKick],
      );
      hangBedframe(
        rig,
        s,
        0.16 * armDown + 0.14 * armArc + 0.12 * wristFlick,
        s * 0.08 * twistArc,
        s * (0.14 * armDown + 0.08 * stageTremor),
        0.07,
      );
    }
  }
  plantBothFeet(rig, 0.08 + 0.18 * pelvisDown);
}

export function poseStagger(rig: Rig, t: number, hasWeapons: boolean): void {
  const dur = NIGHTWATCH_ACTS.stagger!.seconds; // 2.4s

  // Violent off-axis impact whiplash followed by a strained 2-notch ratchet recovery!
  const hit = ease(0.00, 0.22, t) * (1 - ratchet(t, 1.26, 2.34, 2));
  const hitR = ease(0.05, 0.28, t) * (1 - ratchet(t, 1.34, 2.38, 2));
  const impactShake = twitch(t, 0.24, 0.42, 1.0, 22);
  const convulse = twitch(t, 0.85, 0.44, 1.0, 23); // Mid-hold convulsion twitch @ 0.85s
  const holdEnv = ease(0.18, 0.38, t) * (1 - ease(1.48, 2.12, t));
  const shudderA = holdEnv * tremor(t, 1.7, 15);
  const shudderB = holdEnv * tremor(t, 5.3, 14);

  // Off-axis diagonal back-left whiplash (pelvis & counter-twisted spine expose glowing amber Watch-Lantern!).
  rig
    .move("pelvis", 0.20 * hit + 0.04 * impactShake + 0.03 * convulse, -0.38 * hit - 0.035 * Math.abs(convulse), -0.28 * hit - 0.05 * impactShake)
    .turn("pelvis", -0.16 * hit, 0.28 * hit + 0.08 * impactShake + 0.06 * convulse, 0.16 * hit + 0.04 * shudderA);
  rig.turn(
    "spine",
    -0.34 * hit - 0.07 * convulse,
    -0.14 * hit - 0.10 * impactShake - 0.08 * convulse,
    -0.14 * hit + 0.05 * shudderB,
  );
  rig.turn("neck", -0.20 * hit - 0.05 * convulse, -0.10 * hit, 0.14 * hit);

  // Broken-neck head loll (+0.55 rad roll) + tremor + convulsion @ 0.85s + violent head-snap re-lock @ 2.05s!
  const headLoll = ease(0.00, 0.24, t) * (1 - ease(1.76, 2.06, t));
  const relockSnap = twitch(t, 2.05, 0.38, 1.0, 22);
  const headLockW = ease(0.00, 0.14, t) * (1 - ease(2.22, dur, t));
  headLockWorld(
    rig,
    -0.34 * headLoll + 0.14 * impactShake - 0.16 * convulse + 0.11 * relockSnap + 0.045 * shudderA,
    -0.22 * headLoll + 0.16 * impactShake + 0.15 * convulse - 0.10 * relockSnap + 0.045 * shudderB,
    0.55 * headLoll + 0.14 * impactShake + 0.22 * convulse - 0.22 * relockSnap + 0.065 * shudderA,
    headLockW,
  );

  // Amber Watch-Lantern exposed boldly and swinging wildly across whiplash, convulsion, and re-lock.
  rig.turn(
    "lantern",
    0.42 * hit + 0.26 * impactShake + 0.22 * convulse + 0.08 * shudderA + 0.10 * relockSnap,
    0,
    -0.22 * hit + 0.28 * impactShake - 0.20 * convulse + 0.09 * shudderB - 0.12 * relockSnap,
  );

  // Asymmetric wings & curtains thrown off-axis.
  rig.turn("canopyRoot", -0.14 * hit - 0.04 * convulse, -0.08 * hit, -0.06 * hit);
  rig.turn("wingL", -0.16 * hit, -0.42 * hit - 0.08 * convulse, -0.26 * hit - 0.05 * shudderA);
  rig.turn("wingR", -0.06 * hitR, 0.28 * hitR + 0.06 * convulse, 0.14 * hitR + 0.05 * shudderB);
  rig.turn("curtainL", -0.34 * hit - 0.08 * impactShake, 0, -0.24 * hit + 0.06 * shudderA);
  rig.turn("curtainR", -0.22 * hitR + 0.07 * convulse, 0, 0.16 * hitR - 0.06 * shudderB);

  // Asymmetric arm flail: L arm flung HIGH-WIDE, R arm twisted LOWER & swept wide-back — amber lantern stays unobstructed!
  rig.turn("armUL", 0.34 * hit + 0.08 * convulse, 0.46 * hit, 0.76 * hit + 0.07 * shudderA);
  rig.turn("foreUL", -0.28 * hit - 0.10 * convulse, 0, 0.18 * hit);
  rig.turn(
    "handUL",
    -0.34 * hit + 0.26 * convulse + 0.08 * shudderA,
    0.16 * hit,
    -0.48 * hit + 0.28 * impactShake - 0.16 * relockSnap,
  );

  rig.turn("armUR", 0.42 * hitR - 0.07 * convulse, -0.48 * hitR, -0.26 * hitR - 0.07 * shudderB);
  rig.turn("foreUR", -0.58 * hitR + 0.12 * convulse, 0, -0.14 * hitR);
  rig.turn(
    "handUR",
    0.48 * hitR - 0.24 * convulse + 0.08 * shudderB,
    -0.18 * hitR,
    0.58 * hitR - 0.24 * impactShake + 0.14 * relockSnap,
  );

  // Asymmetric lower arms & chain grip wrists.
  rig.turn("armLL", -0.06 * hit + 0.06 * convulse, 0.28 * hit, 0.44 * hit);
  rig.turn("foreLL", -0.34 * hit, 0, 0);
  rig.turn("handLL", 0.18 * impactShake + 0.14 * convulse, 0, -0.14 * hit);

  rig.turn("armLR", 0.16 * hitR - 0.05 * convulse, -0.24 * hitR, -0.24 * hitR);
  rig.turn("foreLR", -0.44 * hitR, 0, 0);
  rig.turn("handLR", -0.16 * impactShake - 0.14 * convulse, 0, 0.14 * hitR);

  if (hasWeapons) {
    // Drunkenly tilted shutters thrown wide & out-of-sync, kept strictly clear of arms and chained bedframes!
    floatShutter(
      rig,
      1,
      [0.92 * hit + 0.10 * convulse, 0.46 * hit + 0.08 * shudderA, -0.44 * hit],
      [-0.24 * hit - 0.08 * convulse, -0.06 + 0.28 * hit, 0.34 * hit + 0.12 * impactShake + 0.10 * convulse],
    );
    floatShutter(
      rig,
      -1,
      [-0.96 * hitR - 0.08 * convulse, -0.20 * hitR + 0.09 * shudderB, -0.26 * hitR],
      [0.26 * hitR + 0.09 * convulse, 0.06 - 0.34 * hitR, -0.42 * hitR - 0.12 * impactShake - 0.08 * convulse],
    );
    hangBedframe(rig, 1, 0.34 * hit + 0.22 * impactShake + 0.16 * convulse, 0.12 * hit, 0.18 * hit + 0.08 * shudderA, 0.06);
    hangBedframe(rig, -1, -0.24 * hitR + 0.20 * impactShake - 0.18 * convulse, -0.14 * hitR, -0.16 * hitR - 0.08 * shudderB, 0.06);
  }
  plantBothFeet(rig, 0.22);
}

export function poseDeath(rig: Rig, t: number, hasWeapons: boolean): void {
  // Snapped-strings asymmetric collapse FINISHING COMPLETELY by t = 1.48s (before 1.50s burn-away!).
  // Stage 1 (0.00-0.34s): death-agony upward/sideways seizure (+0.48 rad head snap + tremor).
  const seize = ease(0.00, 0.18, t) * (1 - ease(0.22, 0.42, t));
  const seizeTremor = ease(0.03, 0.12, t) * (1 - ease(0.26, 0.40, t)) * tremor(t, 9.1, 16);

  // Stage 2 (0.34-1.36s): left side buckles FIRST (asym lag 0.14s), deep diagonal crumple.
  const dropPelvis = flow([[0, 0], [0.20, 0.04], [0.34, 0.10], [0.80, 0.74], [1.18, 0.96], [1.44, 1.0], [3.2, 1.0]], t);
  const slump = ease(0.32, 1.26, t);
  const foldL = ease(0.32, 1.16, t);
  const foldR = ease(0.32, 1.16, asym(t, -1, 0.14)); // Right side trails left by 0.14s (finishes at 1.30s!)

  // Stage 3 (1.15-1.48s): final limp-wrist & head twitch @ 1.22s (strictly 0 for t >= 1.45s!).
  const deathTwitch = twitch(t, 1.22, 0.36, 1.0, 23); // Exact 0 outside [1.04, 1.40]
  const wristTwitchR = twitch(t, 1.28, 0.32, 1.0, 21); // Exact 0 outside [1.12, 1.44]

  // Pelvis twists & tilts diagonally deep (-1.28 m) as left hip gives way first.
  rig
    .move("pelvis", 0.16 * foldL - 0.04 * foldR + 0.03 * seizeTremor, -1.28 * dropPelvis, -0.22 * dropPelvis)
    .turn(
      "pelvis",
      0.54 * slump - 0.08 * seize,
      0.24 * foldL - 0.08 * foldR + 0.12 * seize,
      -0.14 * foldL + 0.05 * foldR - 0.07 * seize,
    );

  // Spine arches violently in agony seizure, then crumples diagonally left-forward.
  rig.turn(
    "spine",
    -0.26 * seize + 0.50 * slump,
    0.16 * seize - 0.20 * foldL + 0.06 * foldR + 0.04 * seizeTremor,
    -0.10 * seize - 0.14 * foldL + 0.06 * foldR + 0.04 * seizeTremor,
  );
  rig.turn("neck", -0.14 * seize + 0.26 * slump, 0.08 * seize - 0.12 * foldL, 0.10 * seize - 0.10 * foldL);

  // Head snaps +0.48 rad sideways-up in agony, drops broken-necked on collapse, and gives one last twitch @ 1.22s!
  const headLockW = ease(0.00, 0.12, t);
  headLockWorld(
    rig,
    -0.36 * seize + 0.86 * slump - 0.18 * deathTwitch + 0.05 * seizeTremor,
    0.18 * seize + 0.24 * foldL - 0.14 * deathTwitch + 0.06 * seizeTremor,
    0.52 * seize - 0.44 * foldL + 0.26 * deathTwitch + 0.07 * seizeTremor,
    headLockW,
  );

  rig.turn(
    "lantern",
    0.26 * seize - 0.30 * slump + 0.16 * seizeTremor + 0.14 * deathTwitch,
    0,
    -0.18 * seize + 0.22 * foldL + 0.12 * deathTwitch,
  );
  rig.turn("canopyRoot", -0.14 * seize + 0.12 * slump, -0.10 * foldL + 0.06 * foldR, -0.06 * foldL);

  // Crooked wing fold: keep separated broken-angel V-wings cleanly ABOVE fallen shutters (zero wingL/shutterL clip!).
  rig.turn("wingL", -0.16 * seize - 0.16 * foldL, -0.18 * seize + 0.18 * foldL, -0.14 * seize + 0.14 * foldL);
  rig.turn("wingR", -0.12 * seize - 0.22 * foldR, 0.14 * seize - 0.16 * foldR, 0.10 * seize + 0.28 * foldR);
  rig.turn("curtainL", -0.16 * seize + 0.42 * foldL, 0, -0.12 * seize + 0.18 * foldL);
  rig.turn("curtainR", -0.14 * seize + 0.46 * foldR, 0, 0.12 * seize - 0.18 * foldR);

  // Asymmetric arm collapse with extra upward/outward fold on low left side so hands clear y >= 0 cm cleanly!
  // Left upper arm (buckles FIRST, low side -> raised z & deep elbow crook keep handUL well above floor!)
  rig.turn(
    "armUL",
    0.28 * seize - 0.96 * foldL,
    0.26 * seize - 0.20 * foldL,
    0.38 * seize + 0.64 * foldL + 0.05 * seizeTremor,
  );
  rig.turn("foreUL", -0.22 * seize - 1.12 * foldL, 0, 0.10 * foldL);
  rig.turn(
    "handUL",
    -0.28 * seize + 0.42 * foldL + 0.32 * deathTwitch,
    -0.16 * foldL,
    -0.58 * foldL - 0.28 * deathTwitch,
  );

  // Right upper arm (buckles 0.14s AFTER left, higher side -> twisted crooked fold + delayed final wrist twitch!)
  rig.turn(
    "armUR",
    0.22 * seize - 0.84 * foldR,
    -0.22 * seize + 0.24 * foldR,
    -0.30 * seize - 0.48 * foldR - 0.05 * seizeTremor,
  );
  rig.turn("foreUR", -0.18 * seize - 0.98 * foldR, 0, -0.08 * foldR);
  rig.turn(
    "handUR",
    -0.24 * seize + 0.50 * foldR - 0.28 * wristTwitchR,
    0.18 * foldR,
    0.54 * foldR + 0.30 * wristTwitchR,
  );

  // Asymmetric lower arms (extra upward/outward lift on low left side so handLL & chained bedframeL stay strictly >= 0 cm!).
  rig.turn("armLL", 0.14 * seize - 0.98 * foldL, 0.14 * seize - 0.16 * foldL, 0.24 * seize + 0.78 * foldL);
  rig.turn("foreLL", -0.16 * seize - 1.12 * foldL, 0, 0);
  rig.turn("handLL", 0.18 * foldL + 0.16 * deathTwitch, 0, -0.14 * foldL);

  rig.turn("armLR", 0.12 * seize - 0.78 * foldR, -0.12 * seize + 0.14 * foldR, -0.20 * seize - 0.56 * foldR);
  rig.turn("foreLR", -0.14 * seize - 0.96 * foldR, 0, 0);
  rig.turn("handLR", 0.16 * foldR - 0.14 * wristTwitchR, 0, 0.12 * foldR);

  if (hasWeapons) {
    // Shutters flare in death agony, then tumble asymmetrically to crooked fallen angles cleanly outside & forward of wingL!
    floatShutter(
      rig,
      1,
      [0.24 * seize + 0.42 * foldL, 0.18 * seize - 1.72 * foldL, -0.14 * seize + 0.50 * foldL],
      [-0.18 * seize + 0.54 * foldL + 0.06 * seizeTremor, -0.06 - 0.28 * foldL, 0.18 * seize + 0.44 * foldL + 0.08 * deathTwitch],
    );
    floatShutter(
      rig,
      -1,
      [-0.22 * seize + 0.36 * foldR, 0.14 * seize - 1.32 * foldR, -0.12 * seize + 0.24 * foldR],
      [-0.14 * seize - 0.42 * foldR - 0.05 * seizeTremor, 0.06 + 0.44 * foldR, -0.16 * seize - 0.54 * foldR - 0.07 * wristTwitchR],
    );
    hangBedframe(rig, 1, 0.24 * seize + 0.22 * foldL + 0.14 * deathTwitch, 0.12 * foldL, 0.16 * foldL + 0.08 * seizeTremor, 0.10);
    hangBedframe(rig, -1, 0.18 * seize + 0.16 * foldR - 0.12 * wristTwitchR, -0.14 * foldR, -0.14 * foldR - 0.06 * seizeTremor, 0.10);
  }
  plantBothFeet(rig, 0.10 + 0.28 * dropPelvis);
}
