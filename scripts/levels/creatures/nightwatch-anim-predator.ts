import type { Rig } from "../../arena/creatures/rig";
import { ease, flow, swing } from "./motion";
import { JOINTS } from "./nightwatch-kit";
import {
  asym,
  envelope,
  floatShutter,
  hangBedframe,
  headLockWorld,
  LEGS,
  plantBothFeet,
  ratchet,
  solveArm,
  solveLeg,
  stutter,
  tremor,
  twitch,
} from "./nightwatch-rig-kit";

/**
 * Hypnotic & predatory AAA horror attack posers for Stage 3 boss "The Night Watch":
 * `lanternLullaby` (3.8 s) and `stiltLunge` (3.5 s).
 */

// ---------- Attack 5: Watch-Lantern Lullaby Pulse (`lanternLullaby`, 3.8 s) ----------

// Ends cleanly at 3.56 s so even right-side `asym(t, -1, 0.18)` returns to exact neutral before 3.8 s.
const LULLABY_FRAME = (t: number): number =>
  flow([[0, 0], [0.42, 0.48], [0.96, 1.0], [2.62, 1.0], [3.22, 0.24], [3.56, 0], [3.8, 0]], t);

export const LULLABY_PULSE = (t: number): number =>
  flow([[0, 0], [1.06, 0], [1.36, 1.0], [1.56, 1.0], [1.84, 0.14], [2.14, 1.0], [2.36, 1.0], [2.76, 0.08], [3.24, 0], [3.8, 0]], t);

// Counter-rocking torso wave (leans OPPOSITE to the broken-neck porcelain head snaps on Pulse 1 & 2).
const LULLABY_ROCK = (t: number): number =>
  flow([[0, 0], [0.48, 0.24], [1.02, 0.26], [1.38, -1.0], [1.66, -0.94], [2.20, 1.0], [2.52, 0.92], [3.12, -0.16], [3.58, 0], [3.8, 0]], t);

// Broken-neck porcelain doll head roll (+65 deg on Pulse 1 -> dead-still hold -> whip-snap to -62 deg on Pulse 2).
const LULLABY_HEAD_ROLL = (u: number): number =>
  flow(
    [
      [0, 0],
      [0.42, -0.22],
      [1.08, -0.20],
      [1.28, 1.14],
      [1.70, 1.14],
      [1.94, -1.08],
      [2.50, -1.08],
      [2.92, 0.26],
      [3.12, 0.22],
      [3.54, 0],
      [3.8, 0],
    ],
    u,
  );

// Counter-depth orbital sweep for hovering ember shutters (reverses L/R depth planes between Pulse 1 & 2).
const LULLABY_ORBIT = (t: number): number =>
  flow([[0, 0], [0.55, 0.38], [1.42, 1.0], [1.72, 0.44], [2.25, -1.0], [2.62, -0.74], [3.36, 0], [3.8, 0]], t);

export function poseLanternLullaby(rig: Rig, t: number, hasWeapons: boolean): void {
  const actEnv = envelope(t, 3.8, 0.20, 0.30);
  const frame = LULLABY_FRAME(t);
  const pulse = LULLABY_PULSE(t);
  const rock = LULLABY_ROCK(t);
  const sway = Math.sin(t * 2.35) * 0.045 * frame;

  // Pelvis stays comfortably crouched so both ankles stay 0.00 cm planted while the torso counter-rocks.
  rig.move("pelvis", -0.085 * rock, -0.11 * frame - 0.035 * pulse + 0.015 * sway, -0.06 * frame + 0.04 * pulse)
    .turn("pelvis", -0.05 * frame, -0.09 * rock, 0.08 * rock);

  // Spine arches backward to thrust the glowing amber lantern forward while tilting OPPOSITE to the head snap!
  const spineSnap = twitch(t, 1.32, 0.28, -0.035, 22) + twitch(t, 2.00, 0.28, 0.038, 22);
  rig.turn("spine", -0.10 * frame - 0.16 * pulse, -0.15 * rock, 0.18 * rock + spineSnap);
  rig.turn("neck", -0.06 * frame + 0.04 * pulse, -0.06 * rock, -0.14 * rock);

  // Extreme broken-neck porcelain doll head: world-locked + stop-motion stutter + whip-snap twitches!
  const headStutterEnv = envelope(t, 3.8, 0.24, 0.34);
  const tHead = stutter(t, 10, 0.55 * headStutterEnv);
  const preSnapTrem = ease(0.78, 1.02, t) * (1 - ease(1.12, 1.24, t)) * tremor(t, 1.7, 17);
  const headRoll =
    LULLABY_HEAD_ROLL(tHead) +
    twitch(t, 1.28, 0.26, 0.16, 26) +
    twitch(t, 1.96, 0.28, -0.18, 26) +
    twitch(t, 2.94, 0.24, 0.10, 22) +
    0.045 * preSnapTrem;
  const headPitch =
    flow([[0, 0], [0.50, 0.12], [1.10, 0.14], [1.32, -0.15], [1.74, -0.14], [2.04, -0.17], [2.56, -0.15], [3.52, 0], [3.8, 0]], tHead) +
    0.05 * twitch(t, 1.32, 0.26, -1.0, 24);
  const headYaw =
    flow([[0, 0], [0.55, -0.08], [1.30, 0.14], [1.72, 0.14], [2.02, -0.16], [2.54, -0.16], [3.52, 0], [3.8, 0]], tHead) +
    0.03 * preSnapTrem;
  headLockWorld(rig, headPitch, headYaw, headRoll, envelope(t, 3.8, 0.22, 0.26));

  // Watch-lantern thrusts boldly out of the ribcage on each hypnotic pulse with malevolent shiver.
  const lanternPulseTwitch = twitch(t, 1.36, 0.28, 0.14, 24) + twitch(t, 2.16, 0.28, 0.16, 24);
  rig.move("lantern", -0.05 * rock, 0.05 * pulse, 0.12 * frame + 0.22 * pulse)
    .turn("lantern", -0.20 * frame - 0.26 * pulse - lanternPulseTwitch, 0, 0.28 * rock + 0.05 * tremor(t, 4.3, 15) * pulse);

  // Asynchronous bellows canopy wings & billowing mourning curtains (L leads R by 0.14 s).
  for (const s of [1, -1] as const) {
    const tag = s > 0 ? "L" : "R";
    const tWing = asym(t, s, 0.14);
    const fW = LULLABY_FRAME(tWing);
    const pW = LULLABY_PULSE(tWing);
    const wTrem = tremor(t, s > 0 ? 2.1 : 6.8, 14) * 0.028 * pW * actEnv;
    rig.turn(
      `wing${tag}`,
      -0.05 * fW - 0.06 * pW,
      -s * (0.20 * fW + 0.34 * pW + wTrem),
      -s * (0.12 * fW + 0.20 * pW),
    );
    rig.turn(
      `curtain${tag}`,
      0.10 * fW + 0.26 * pW + 0.04 * Math.sin(t * 2.1 + s * 0.9) * frame,
      0,
      0.14 * rock + s * (0.08 * pW + sway),
    );
  }

  // Staggered candelabra arms (`asym(..., 0.18)`) with limp drooped marionette wrists that twitch-bloom upward!
  const pendEnv = envelope(t, 3.8, 0.30, 0.46);
  const orbit = LULLABY_ORBIT(t);
  const tShut = stutter(t, 9, 0.42 * actEnv);
  const orbitStut = LULLABY_ORBIT(tShut);

  for (const s of [1, -1] as const) {
    const tag = s > 0 ? "L" : "R";
    const ts = asym(t, s, 0.18);
    const frameS = LULLABY_FRAME(ts);
    const pulseS = LULLABY_PULSE(ts);
    const droopS = frameS * (1 - pulseS);
    const bloomTwitch = twitch(ts, 1.36, 0.28, 1.0, 24) + twitch(ts, 2.16, 0.28, 1.0, 24);
    const handTrem = tremor(t, s > 0 ? 3.1 : 7.4, 15) * (0.045 * droopS + 0.07 * pulseS) * actEnv;

    // Wide gothic candelabra sweep: hunched marionette cradle -> bold outer flaring arc (`handUL.y >> foreUL.y + 0.15`), clear of curtains!
    rig.turn(
      `armU${tag}`,
      -0.38 * frameS + 0.14 * pulseS - 0.05 * bloomTwitch,
      -s * (0.24 * frameS - 0.50 * pulseS - 0.08 * bloomTwitch),
      s * (0.12 * frameS + 0.40 * pulseS + 0.06 * bloomTwitch),
    );
    rig.turn(
      `foreU${tag}`,
      -0.66 * frameS - 0.20 * pulseS - 0.07 * bloomTwitch,
      -s * (0.18 * frameS - 0.14 * pulseS),
      s * (0.20 * frameS + 0.70 * pulseS + 0.09 * bloomTwitch),
    );
    // Limp broken-marionette wrists droop heavily between pulses, then snap-bloom skyward on each pulse!
    rig.turn(
      `handU${tag}`,
      0.92 * droopS - 0.44 * pulseS - 0.22 * bloomTwitch + handTrem,
      s * (0.28 * droopS - 0.22 * pulseS),
      s * (-0.78 * droopS + 0.56 * pulseS + 0.30 * bloomTwitch) + handTrem * 1.3,
    );

    // Lower arms sway asynchronously with bent marionette wrists; chained bedframes swing in hypnotic 0.22 rad pendulums.
    const lowPend = Math.sin(t * 2.15 + (s > 0 ? 0 : 0.42)) * pendEnv;
    rig.turn(
      `armL${tag}`,
      -0.18 * frameS + 0.08 * pulseS + 0.07 * lowPend,
      -s * (0.14 * frameS - 0.08 * pulseS),
      -s * (0.10 * frameS - 0.14 * pulseS) + 0.10 * lowPend,
    );
    rig.turn(`foreL${tag}`, -0.28 * frameS - 0.06 * pulseS, 0, s * 0.08 * rock);
    rig.turn(`handL${tag}`, 0.28 * droopS - 0.20 * pulseS, 0, -s * 0.18 * droopS);

    if (hasWeapons) {
      // Counter-depth orbiting shutters gliding opposite depth/height planes between Pulse 1 and Pulse 2!
      const shutTrem = tremor(t, s > 0 ? 5.2 : 9.1, 14) * 0.05 * pulseS * actEnv;
      floatShutter(
        rig,
        s,
        [
          s * (0.26 * frame + 0.48 * pulseS + 0.14 * Math.abs(orbit)),
          s * (0.44 * orbit) + 0.20 * pulseS + 0.10 * Math.sin(t * 2.2 + s) * frame,
          s * (0.66 * orbit) + 0.22 * pulseS,
        ],
        [
          s * 0.18 * orbitStut + 0.08 * pulseS,
          -s * (0.08 * frame - 0.30 * pulseS) + 0.26 * orbitStut,
          s * (0.16 * frame + 0.26 * orbitStut) + shutTrem,
        ],
      );

      // Slow hypnotic pendulum iron bedframes (0.22 rad lateral swing + out-of-phase fore-aft drift).
      const pendZ = 0.22 * lowPend - s * 0.06 * rock;
      const pendX = 0.16 * Math.cos(t * 2.15 + (s > 0 ? 0.18 : -0.32)) * pendEnv + 0.06 * pulseS;
      const pendY = s * 0.16 * Math.sin(t * 1.55) * pendEnv;
      hangBedframe(rig, s, pendX, pendY, pendZ, 0.08);
    }
  }

  plantBothFeet(rig, 0.12);
}

// ---------- Attack 6: Gaunt Stilt-Leg Scissor Lunge (`stiltLunge`, 3.5 s) ----------

// Stalking crouch with subtle insectoid hitch (0.40..0.58 s) -> dead-still coil freeze (1.10..1.30 s) -> explosive drop (1.30..1.56 s).
const LUNGE_CROUCH = (t: number): number =>
  flow([[0, 0], [0.40, 0.20], [0.58, 0.23], [1.10, 0.42], [1.30, 0.42], [1.56, 0.60], [2.10, 0.54], [2.78, 0.18], [3.24, 0], [3.5, 0]], t);

const LUNGE_FWD = (t: number): number =>
  flow([[0, 0], [0.40, -0.10], [0.58, -0.11], [1.10, -0.22], [1.30, -0.22], [1.56, 0.94], [2.10, 0.90], [2.72, 0.30], [3.24, 0], [3.5, 0]], t);

// Mantis cock curve: stays at 1.0 through strike onset so `solveArm` slerps directly from full V into X-scissor, then clears behind the IK lock.
const LUNGE_COCK = (u: number): number =>
  flow([[0, 0], [0.38, 0.46], [0.56, 0.50], [1.02, 1.0], [1.56, 1.0], [1.84, 0], [3.5, 0]], u);

// Mantis wrist-hook envelope (snaps immediately from hooked scythe to extended talon on strike).
const LUNGE_WRIST_COCK = (u: number): number =>
  flow([[0, 0], [0.38, 0.48], [0.56, 0.52], [1.02, 1.0], [1.28, 1.0], [1.50, 0], [3.5, 0]], u);

// Explosive X-scissor strike (staggered 0.04 s L->R via `asym`; both arms at 1.0 across 1.58..2.08 s including gate 1.75 s!).
const LUNGE_STRIKE = (u: number): number =>
  flow([[0, 0], [1.28, 0], [1.54, 1.0], [2.08, 1.0], [2.66, 0.24], [3.20, 0], [3.5, 0]], u);

// Stalking insectoid leg gather progress with subtle mechanical hitch (0 -> 1 over 0.06..1.10 s).
const STALK_LIFT = (t: number): number =>
  0.55 * ease(0.06, 1.10, t) + 0.45 * ratchet(t, 0.06, 1.10, 2);

export function poseStiltLunge(rig: Rig, t: number, hasWeapons: boolean): void {
  const actEnv = envelope(t, 3.5, 0.16, 0.26);
  const whipEnv = envelope(t, 3.5, 0.12, 0.36);

  const crouch = LUNGE_CROUCH(t);
  const fwd = LUNGE_FWD(t);
  const bodyCock = LUNGE_WRIST_COCK(t);
  const bodyStrike = LUNGE_STRIKE(t);

  // Dead-still coil freeze vibration (1.10..1.30 s) & predatory hold micro-quiver (1.68..2.08 s).
  const coilFreeze = ease(0.96, 1.12, t) * (1 - ease(1.28, 1.38, t));
  const holdQuiver = ease(1.68, 1.84, t) * (1 - ease(2.04, 2.20, t));

  // Visceral foot-slam shockwave @ 1.58 s!
  const slamShock = twitch(t, 1.58, 0.30, 1.0, 24);

  // Low-damping (0.26) trailing iron bedframes & mourning curtains whipping aggressively past on sudden stop!
  const chainWhipL = swing(LUNGE_FWD, t, { hz: 1.50, damp: 0.26 });
  const chainWhipR = swing(LUNGE_FWD, t, { hz: 1.66, damp: 0.26 });
  const curtainWhip = swing(LUNGE_FWD, t, { hz: 1.18, damp: 0.26 });

  // Torso pitches and twists aggressively below while `headLockWorld` keeps the mask laser-locked on prey!
  const retreatTwist = flow([[0, 0], [2.10, 0], [2.58, -0.16], [3.18, 0], [3.5, 0]], t);
  rig.move("pelvis", 0.04 * bodyCock - 0.03 * bodyStrike, -crouch - 0.038 * slamShock, fwd)
    .turn(
      "pelvis",
      0.22 * crouch + 0.15 * bodyStrike + 0.035 * slamShock,
      0.20 * bodyCock - 0.14 * bodyStrike + 0.65 * retreatTwist,
      -0.08 * bodyCock + 0.05 * bodyStrike,
    );
  rig.turn(
    "spine",
    0.24 * bodyCock + 0.42 * bodyStrike + 0.055 * slamShock,
    -0.22 * bodyCock + 0.16 * bodyStrike + retreatTwist,
    0.07 * bodyCock - 0.05 * bodyStrike,
  );
  rig.turn("neck", -0.12 * crouch - 0.16 * bodyStrike, 0.08 * bodyCock - 0.06 * bodyStrike, 0);

  // Laser-locked porcelain head: dead-level through gather/lunge -> eerie +0.40 rad roll-cock @ 1.88 s -> turns back LAST!
  const headStutterEnv = ease(1.72, 1.86, t) * (1 - ease(3.26, 3.44, t));
  const tHead = stutter(t, 11, 0.38 * headStutterEnv);
  const headRoll =
    flow([[0, 0], [1.74, 0], [1.92, 0.40], [2.98, 0.38], [3.34, 0], [3.5, 0]], tHead) +
    twitch(t, 1.88, 0.28, 0.15, 24) +
    twitch(t, 3.20, 0.24, -0.10, 22);
  const headYaw =
    flow([[0, 0], [1.82, 0], [2.14, 0.10], [2.66, 0.24], [3.00, 0.22], [3.34, 0], [3.5, 0]], t);
  const headPitch =
    flow([[0, 0], [0.55, 0.04], [1.30, 0.02], [1.58, -0.03], [1.90, 0.08], [2.96, 0.06], [3.32, 0], [3.5, 0]], t) +
    0.085 * slamShock;
  headLockWorld(rig, headPitch, headYaw, headRoll, envelope(t, 3.5, 0.18, 0.16));

  // Lantern & asynchronous canopy wings / trailing gale curtains.
  const lanternLag = ((chainWhipL + chainWhipR) * 0.5 - fwd) * whipEnv;
  rig.turn("lantern", 0.30 * bodyStrike + 0.24 * lanternLag + 0.26 * slamShock + 0.03 * tremor(t, 2.9, 16) * coilFreeze, 0, -0.10 * bodyCock);

  for (const s of [1, -1] as const) {
    const tag = s > 0 ? "L" : "R";
    const tW = asym(t, s, -0.10);
    const wCock = LUNGE_WRIST_COCK(tW);
    const wStrike = LUNGE_STRIKE(asym(t, s, 0.06));
    rig.turn(
      `wing${tag}`,
      0.12 * crouch + 0.06 * slamShock,
      -s * (0.28 * wCock - 0.18 * wStrike + 0.12 * slamShock),
      -s * (0.22 * wCock - 0.10 * wStrike),
    );
    const cTrail = Math.max(0, curtainWhip) * whipEnv;
    const cOvershoot = (curtainWhip - fwd) * whipEnv;
    rig.turn(
      `curtain${tag}`,
      0.40 * cTrail + 0.24 * Math.max(0, cOvershoot) + 0.16 * crouch + 0.16 * slamShock,
      0,
      -s * (0.18 * wCock - 0.10 * wStrike) + s * 0.08 * cOvershoot,
    );
  }

  for (const s of [1, -1] as const) {
    const tag = s > 0 ? "L" : "R";
    const sh = s > 0 ? JOINTS.shoulderUL : JOINTS.shoulderUR;
    const el = s > 0 ? JOINTS.elbowUL : JOINTS.elbowUR;
    const wr = s > 0 ? JOINTS.wristUL : JOINTS.wristUR;

    // Asymmetric mantis-cocked V (`asym(..., -0.14)`, R leads higher & further back on EVERY gather frame) -> 0.04 s staggered L->R X-scissor strike!
    const cockS = LUNGE_COCK(asym(t, s, -0.14));
    const wristCockS = LUNGE_WRIST_COCK(asym(t, s, -0.14));
    const strikeS = LUNGE_STRIKE(asym(t, s, 0.04));
    const clawTrem = tremor(t, s > 0 ? 4.1 : 8.7, 17) * (0.10 * coilFreeze + 0.045 * holdQuiver);
    const clawSnap = twitch(asym(t, s, 0.04), 1.54, 0.24, 0.24, 26);

    // Left arm poises lower/forward; Right arm rears high & deep back first like a venomous praying mantis!
    const armPitch = s > 0 ? -0.24 : -0.52;
    const armYaw = s > 0 ? 0.22 : -0.46;
    const armRoll = s > 0 ? 1.04 : -1.36;
    const forePitch = s > 0 ? -0.36 : -0.52;
    const foreRoll = s > 0 ? 0.14 : -0.24;

    rig.turn(`armU${tag}`, armPitch * cockS, armYaw * cockS, armRoll * cockS);
    rig.turn(`foreU${tag}`, forePitch * cockS + 0.25 * clawTrem, 0, foreRoll * cockS);

    // Sharply hooked mantis scythe wrists during coil -> razor-extended slashing talons with slam recoil on strike!
    const hookScale = s > 0 ? 1.0 : 1.16;
    rig.turn(
      `handU${tag}`,
      0.84 * hookScale * wristCockS - 0.30 * strikeS - clawSnap + clawTrem,
      s * (0.34 * wristCockS - 0.20 * strikeS),
      s * (-0.88 * hookScale * wristCockS + 0.38 * strikeS + 0.9 * clawSnap) + clawTrem * 1.2,
    );

    // Analytical world-space arm IK drives high elbows -> steep diagonal X-scissor cross (`handUL.x < -0.35`, `handUR.x > 0.35`, `foreUL.y - handUL.y > 0.55`).
    const crossX = -s * 0.70;
    const crossY = s > 0 ? 1.88 : 2.06;
    const crossZ = s > 0 ? 2.12 : 2.34;
    solveArm(
      rig,
      `armU${tag}`,
      `foreU${tag}`,
      sh,
      el,
      wr,
      [crossX, crossY - 0.04 * slamShock, crossZ],
      [s * 1.44, 3.48, 1.62],
      strikeS,
    );

    // Asymmetric trailing lower arms with bent marionette wrists gripping the whipping chains!
    const lowCock = LUNGE_WRIST_COCK(asym(t, s, -0.10));
    const lowStrike = LUNGE_STRIKE(asym(t, s, 0.08));
    rig.turn(
      `armL${tag}`,
      (s > 0 ? 0.32 : 0.44) * lowCock - 0.46 * lowStrike + 0.08 * slamShock,
      s * (0.20 * lowCock - 0.16 * lowStrike),
      s * (0.26 * lowCock + 0.16 * lowStrike),
    );
    rig.turn(`foreL${tag}`, -0.38 * lowCock - 0.40 * lowStrike, 0, 0);
    rig.turn(`handL${tag}`, 0.46 * lowCock - 0.22 * lowStrike + 0.5 * clawTrem, 0, -s * 0.28 * lowCock);

    if (hasWeapons) {
      // Hovering shutters poise high/wide with predatory `tremor` during coil freeze, then dart forward ahead of the X-scissor!
      const sTremX = tremor(t, s > 0 ? 1.3 : 5.9, 17) * 0.055 * coilFreeze;
      const sTremY = tremor(t, s > 0 ? 6.4 : 2.2, 16) * 0.045 * coilFreeze;
      const sYawJolt = twitch(t, 1.58, 0.28, -s * 0.14, 24);
      floatShutter(
        rig,
        s,
        [
          s * (0.54 * lowCock + 0.34 * lowStrike) + sTremX,
          (s > 0 ? 0.78 : 0.66) * lowCock + 0.16 * lowStrike + sTremY,
          (s > 0 ? -0.18 : -0.34) * lowCock + 0.84 * lowStrike,
        ],
        [
          0.14 * lowStrike + 0.08 * slamShock + sTremY * 1.4,
          -s * (0.08 * actEnv + 0.28 * lowStrike) + sYawJolt,
          s * (0.20 * lowCock - 0.08 * lowStrike) + sTremX * 1.8,
        ],
      );

      // Low-damping (0.26) out-of-sync iron bedframe whip trailing behind the explosive lunge and rattling on impact!
      const chainLag = ((s > 0 ? chainWhipL : chainWhipR) - fwd) * whipEnv;
      hangBedframe(
        rig,
        s,
        0.42 * lowCock - 0.34 * lowStrike - 0.42 * chainLag - 0.18 * slamShock,
        s * 0.16 * chainLag,
        s * (0.20 * lowCock + 0.16 * lowStrike + 0.12 * chainLag),
        0.08,
      );
    }
  }

  // Left stilt-leg: insectoid hitching high-knee gather -> dead-still coil -> explosive slam -> creepy dragged-toe step-back!
  let footLZ = 0;
  let footLY = 0;
  let footLPitch = 0;

  if (t < 1.56) {
    const stalk = STALK_LIFT(t);
    const slam = ease(1.30, 1.55, t);
    footLZ = 0.42 * stalk * (1 - slam) + 1.16 * slam;
    const rawLift = 0.78 * stalk * (1 - slam);
    // Droop toes sharply downward during high-knee mantis stalk, leveling flat right before slam impact.
    footLPitch = 0.38 * ease(0.22, 0.85, stalk) * (1 - ease(1.30, 1.52, t));
    const toeNeed = 0.150 * (Math.cos(footLPitch) - 1) + 0.392 * Math.sin(footLPitch);
    footLY = Math.max(rawLift, toeNeed + 0.015 * ease(0.06, 0.20, t) * (1 - slam));
  } else if (t < 2.12) {
    footLZ = 1.16;
    footLY = 0;
    footLPitch = 0;
  } else if (t < 3.24) {
    // Dragged-toe step-back: heel lifts just enough so downward-pitched skeletal toes skim ~1.8 cm over the floorboards!
    const dragBack = ease(2.12, 3.22, t);
    const dragBell = ease(2.12, 2.38, t) * (1 - ease(2.96, 3.24, t));
    footLZ = 1.16 * (1 - dragBack);
    footLPitch = 0.40 * dragBell;
    const toeNeed = 0.150 * (Math.cos(footLPitch) - 1) + 0.392 * Math.sin(footLPitch);
    footLY = toeNeed + 0.018 * dragBell;
  }

  const footL = LEGS[0]!;
  const footR = LEGS[1]!;
  solveLeg(
    rig,
    footL,
    [footL.ankle[0] + 0.05 * bodyStrike, footL.ankle[1] + footLY, footL.ankle[2] + footLZ],
    [0.24, 0.18, 1.0],
    [footLPitch, 0, 0],
  );
  solveLeg(rig, footR, [footR.ankle[0], footR.ankle[1], footR.ankle[2]], [-0.18, 0.10, 1.0], [0, 0, 0]);
}
