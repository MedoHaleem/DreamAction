import type { Rig } from "../../arena/creatures/rig";
import { ease, flow, swing } from "./motion";
import { JOINTS } from "./nightwatch-kit";
import {
  asym,
  envelope,
  floatShutter,
  hangBedframe,
  headLockWorld,
  plantBothFeet,
  ratchet,
  softPos,
  solveArm,
  stutter,
  tremor,
  twitch,
} from "./nightwatch-rig-kit";

/**
 * Telekinetic & architectural horror attack posers for Stage 3 boss "The Night Watch":
 * `shutterClap` (3.2 s) and `bellowsInhale` (4.0 s).
 */

// ---------- Attack 3: Telekinetic Iron Shutter Clap (`shutterClap`, 3.2 s) ----------

const clapSide = (t: number, s: 1 | -1): { spread: number; clap: number; bite: number } => {
  // 1. Asymmetric psychic pry-open (L leads R by 0.11s) into dead-air dread freeze (1.05–1.28s).
  const tPry = asym(t, s, 0.11);
  const pry = flow([[0, 0], [0.22, 0.24], [0.58, 0.74], [0.94, 1.0], [1.28, 1.0]], tPry);
  // 2. Violent 0.03s staggered guillotine jaw-bite snap (L: 1.28->1.54s, R: 1.31->1.57s).
  const bite = ease(1.28, 1.54, asym(t, s, 0.03));
  // 3. Asymmetric clinging peel-open recovery (L peels first, R trails by 0.10s -> clean 0 at 3.12s).
  const release = ease(1.92, 3.02, asym(t, s, 0.10));
  return {
    spread: pry * (1 - bite),
    clap: bite * (1 - release),
    bite,
  };
};

const CLAP_LEAD = (t: number): number => {
  const l = clapSide(t, 1);
  const r = clapSide(t, -1);
  return 0.5 * (l.clap + r.clap) - 0.5 * (l.spread + r.spread);
};

export function poseShutterClap(rig: Rig, t: number, hasWeapons: boolean): void {
  const env = envelope(t, 3.2, 0.14, 0.26);

  // Telekinetic 12 fps stop-motion micro-ticks during pry-open & early recovery (off during snap & boundaries).
  const stutEnv =
    ease(0.10, 0.28, t) * (1 - ease(1.14, 1.26, t)) +
    0.32 * ease(2.04, 2.24, t) * (1 - ease(2.80, 2.98, t));
  const tTick = stutter(t, 12, 0.45 * stutEnv);

  const smoothL = clapSide(t, 1);
  const smoothR = clapSide(t, -1);
  const spreadBody = 0.5 * (smoothL.spread + smoothR.spread);
  const clapBody = 0.5 * (smoothL.clap + smoothR.clap);
  // Asymmetric torsion driver: + during left-leading pry & left-first snap, - during right-clinging release.
  const asymTorq = (smoothL.spread - smoothR.spread) + 0.85 * (smoothL.clap - smoothR.clap);

  // Dead-air dread freeze (1.05–1.28s) escalating multi-harmonic tremor.
  const dreadEnv = ease(0.84, 1.06, t) * (1 - ease(1.26, 1.35, t));
  const dreadRamp = dreadEnv * (0.45 + 0.55 * ease(1.04, 1.26, t));
  const dreadT1 = tremor(t, 2.1, 16) * dreadRamp;
  const dreadT2 = tremor(t, 5.7, 16) * dreadRamp;

  // Concussive shockwave @ 1.58s (right as the second jaw bites shut) rippling across the whole frame.
  const shockSpine = twitch(t, 1.58, 0.34, 0.11, 22);
  const shockHead = twitch(t, 1.58, 0.36, -0.34, 24);
  const shockLantern = twitch(t, 1.58, 0.42, 0.36, 20);
  const shockCurtain = twitch(t, 1.58, 0.44, 0.32, 18);
  const shockShutter = twitch(t, 1.58, 0.28, 0.14, 28);

  // Low-damping reactive whip for mourning curtains, lantern, and iron bedframes.
  const curtainWhip = swing(CLAP_LEAD, t, { hz: 1.45, damp: 0.24 }) * env;
  const lanternSwing = swing(CLAP_LEAD, t, { hz: 1.75, damp: 0.28 }) * env;
  const chainWhipL = swing(CLAP_LEAD, t, { hz: 1.50, damp: 0.24 }) * env;
  const chainWhipR = swing(CLAP_LEAD, asym(t, -1, 0.05), { hz: 1.42, damp: 0.26 }) * env;

  // Coiled pelvis & asymmetric torsional spine (sink always covers horizontal/roll offset so ankles stay planted).
  const pelvisRoll = 0.055 * asymTorq - 0.03 * spreadBody + 0.025 * shockSpine;
  const sink = 0.16 * spreadBody + 0.26 * clapBody + 0.05 * Math.abs(asymTorq);
  rig
    .move("pelvis", 0.04 * asymTorq, -sink, -0.11 * spreadBody + 0.13 * clapBody)
    .turn("pelvis", -0.07 * spreadBody + 0.10 * clapBody + 0.04 * shockSpine, 0.11 * asymTorq, pelvisRoll);

  rig.turn(
    "spine",
    -0.18 * spreadBody + 0.26 * clapBody + shockSpine + 0.025 * dreadT1,
    0.22 * asymTorq + 0.08 * clapBody * Math.sin(Math.min(1, clapBody) * 0.6) - 0.05 * shockSpine,
    -0.08 * spreadBody + 0.09 * asymTorq + 0.035 * dreadT2,
  );
  rig.turn("neck", -0.06 * spreadBody + 0.11 * clapBody, -0.06 * asymTorq, 0.04 * spreadBody);

  // Possessed broken-doll head: snaps to 38° (+0.66 rad) cock @ 0.62s via headLockWorld, shivers in dead-air freeze,
  // whips violently on the 1.58s bite impact, then glares crookedly over the closed jaws before snapping upright.
  const headLockEnv = ease(0.14, 0.44, t) * (1 - ease(2.58, 3.08, t));
  const dollCock = ease(0.46, 0.72, t) * (1 - ease(2.38, 2.74, t));
  const cockSnap = twitch(t, 0.62, 0.28, 0.24, 26);
  const recoverSnap = twitch(t, 2.48, 0.30, -0.16, 22);
  const postBiteHold = ease(1.52, 1.72, t) * (1 - ease(2.36, 2.72, t));
  const headWorldPitch = -0.08 * spreadBody + 0.11 * postBiteHold + 0.18 * shockHead + 0.04 * dreadT1;
  const headWorldYaw = -0.06 * spreadBody + 0.05 * postBiteHold + 0.05 * dreadT2 + 0.10 * cockSnap;
  const headWorldRoll =
    (0.66 - 0.20 * postBiteHold) * dollCock +
    cockSnap +
    shockHead +
    recoverSnap +
    0.065 * dreadT2;
  headLockWorld(rig, headWorldPitch, headWorldYaw, headWorldRoll, headLockEnv);

  // Watch-Lantern swings & rattles violently on the jaw-bite concussion.
  rig
    .move("lantern", 0.02 * shockLantern, 0.02 * spreadBody - 0.02 * clapBody, 0.07 * clapBody)
    .turn("lantern", 0.24 * lanternSwing + shockLantern + 0.05 * dreadT1, 0, -0.14 * asymTorq + 0.22 * shockLantern);

  // Canopy wings pry unevenly & slam inward with staggered concussive shockwave.
  const shockWingL = twitch(t, 1.58, 0.38, 0.22, 22);
  const shockWingR = twitch(t, 1.61, 0.38, 0.20, 21);
  rig.turn("canopyRoot", -0.08 * spreadBody + 0.12 * clapBody + 0.05 * shockSpine, 0.08 * asymTorq, 0);
  rig.turn(
    "wingL",
    -0.10 * smoothL.spread + 0.08 * smoothL.clap + 0.10 * shockWingL,
    -0.32 * smoothL.spread + 0.20 * smoothL.clap + shockWingL + 0.04 * dreadT1,
    -0.20 * smoothL.spread + 0.08 * smoothL.clap + 0.14 * shockWingL,
  );
  rig.turn(
    "wingR",
    -0.07 * smoothR.spread + 0.06 * smoothR.clap + 0.09 * shockWingR,
    0.26 * smoothR.spread - 0.18 * smoothR.clap - shockWingR + 0.04 * dreadT2,
    0.16 * smoothR.spread - 0.07 * smoothR.clap - 0.13 * shockWingR,
  );

  // Mourning curtains lash violently forward & outward on the clap shockwave.
  rig.turn(
    "curtainL",
    -0.50 * curtainWhip - 0.34 * shockCurtain + 0.05 * dreadT1,
    0,
    -0.16 * smoothL.spread + 0.34 * softPos(curtainWhip, 0.18) + 0.28 * shockCurtain,
  );
  rig.turn(
    "curtainR",
    -0.46 * curtainWhip - 0.32 * shockCurtain + 0.05 * dreadT2,
    0,
    0.14 * smoothR.spread - 0.32 * softPos(curtainWhip, 0.18) - 0.26 * shockCurtain,
  );

  for (const s of [1, -1] as const) {
    const tag = s > 0 ? "L" : "R";
    const sh = s > 0 ? JOINTS.shoulderUL : JOINTS.shoulderUR;
    const el = s > 0 ? JOINTS.elbowUL : JOINTS.elbowUR;
    const wr = s > 0 ? JOINTS.wristUL : JOINTS.wristUR;

    const tick = clapSide(tTick, s);
    const smooth = s > 0 ? smoothL : smoothR;
    const sideTrem = tremor(t, s > 0 ? 3.4 : 8.1, 16) * dreadRamp;
    const sideShock = s > 0 ? twitch(t, 1.58, 0.34, 1.0, 24) : twitch(t, 1.61, 0.34, 1.0, 23);

    // Subtle L/R silhouette skew so the psychic pry looks crooked & organic (never Xerox-mirrored).
    const skewY = s > 0 ? 0.12 : -0.05;
    const skewRoll = s > 0 ? 0.09 : -0.06;

    // Upper arms: crooked telekinetic pry-open with stutter ticks -> world-space IK presses hands cleanly behind shutters.
    rig.turn(
      `armU${tag}`,
      (0.16 + 0.05 * s) * tick.spread + 0.05 * sideTrem,
      s * (0.34 * tick.spread + 0.05 * sideTrem),
      s * ((0.74 + skewRoll) * tick.spread + 0.07 * sideTrem),
    );
    rig.turn(`foreU${tag}`, -(0.28 + 0.08 * s) * tick.spread - 0.06 * sideTrem, s * 0.10 * tick.spread, 0);

    // Expressive broken-doll marionette claws: drooped/crooked during pry-open -> snapped splayed taut behind shutters on bite.
    rig.turn(
      `handU${tag}`,
      0.46 * tick.spread - 0.22 * smooth.clap + 0.18 * sideTrem + 0.20 * sideShock,
      s * (0.24 * tick.spread - 0.12 * smooth.clap),
      s * (-0.54 * tick.spread + 0.32 * smooth.clap + 0.16 * sideTrem + 0.22 * sideShock),
    );

    // Shutter trajectory: crooked asymmetric pry-open + dread tremor -> razor-tight twin-jaw kiss at ±0.365 m (gate @ 1.75s!).
    const sx = s * ((0.96 + 0.08 * s) * tick.spread - 2.215 * smooth.clap + 0.065 * sideTrem);
    const sy = (0.24 + skewY) * tick.spread - 0.04 * smooth.clap + 0.045 * sideTrem;
    const sz = (-0.24 - 0.06 * s) * tick.spread + 1.06 * smooth.clap + 0.09 * shockShutter + 0.04 * sideTrem;
    const shutterWorldZ = JOINTS.shutterL[2] + sz; // ~1.62 m at clap peak

    // C² smooth IK tracks well inside arm reach behind the shutter during snap & peel (zero pole flip, zero protrusion).
    const ikW = ease(1.22, 1.48, asym(t, s, 0.03)) * (1 - ease(2.08, 2.92, asym(t, s, 0.10)));
    const targetX = s * (0.44 + 0.72 * (1 - smooth.clap));
    const targetZ = shutterWorldZ - 0.28 - 0.22 * (1 - smooth.clap);
    solveArm(
      rig,
      `armU${tag}`,
      `foreU${tag}`,
      sh,
      el,
      wr,
      [targetX, 2.98 + 0.03 * s * (1 - smooth.clap), targetZ],
      [s * (1.35 + 0.55 * (1 - smooth.clap)), 2.68, 0.22 - 0.55 * (1 - smooth.clap)],
      ikW,
    );

    // Lower arms & wrists: coiled asymmetric counter-brace during pry -> tense inward recoil + chain yank on clap!
    rig.turn(
      `armL${tag}`,
      (0.22 + 0.06 * s) * smooth.spread - 0.24 * smooth.clap + 0.10 * sideShock,
      s * (0.16 * smooth.spread - 0.14 * smooth.clap),
      s * (0.24 * smooth.spread + 0.08 * smooth.clap + 0.06 * sideTrem),
    );
    rig.turn(`foreL${tag}`, -0.22 * smooth.spread - 0.34 * smooth.clap - 0.12 * sideShock, 0, 0);
    rig.turn(
      `handL${tag}`,
      0.34 * smooth.spread - 0.26 * smooth.clap + 0.16 * sideShock,
      0,
      s * (-0.30 * smooth.spread + 0.22 * smooth.clap + 0.10 * sideTrem),
    );

    if (hasWeapons) {
      const syaw = -s * (-0.30 * tick.spread + 0.18 * smooth.clap + 0.34 * shockShutter);
      const spitch = 0.06 * smooth.clap + 0.08 * s * tick.spread + 0.22 * shockShutter;
      const sroll = s * ((0.16 + 0.06 * s) * tick.spread + 0.03 * smooth.clap + 0.30 * shockShutter + 0.08 * sideTrem);
      floatShutter(rig, s, [sx, sy, sz], [spitch, syaw, sroll]);

      const chainWhip = s > 0 ? chainWhipL : chainWhipR;
      const frameShock = s > 0 ? twitch(t, 1.59, 0.42, 0.28, 19) : twitch(t, 1.62, 0.42, 0.25, 18);
      hangBedframe(
        rig,
        s,
        0.22 * chainWhip + frameShock + 0.04 * sideTrem,
        s * (0.14 * smooth.spread - 0.10 * smooth.clap),
        s * (0.14 * smooth.spread + 0.10 * smooth.clap + 0.45 * frameShock),
        0.08,
      );
    }
  }

  plantBothFeet(rig, 0.15);
}

// ---------- Attack 4: The House's Great Inhale & Exhale Heave (`bellowsInhale`, 4.0 s) ----------

const bellowsSide = (t: number, s: 1 | -1): { inh: number; exh: number } => {
  // 1. 3-hitch ragged wheezing ratchet inhale (0.15–1.48s) with 0.07s L/R lung asymmetry -> both lock @ 1.55s apnea freeze!
  const inhRaw = ratchet(asym(t, s, 0.07), 0.15, 1.48, 3);
  // 2. Cataclysmic concussive deflate snap (1.86–2.16s, R slamming 0.04s after L for uneven wing/rib collapse).
  const tDef = asym(t, s, 0.04);
  const inhClear = ease(1.86, 2.06, tDef);
  const deflate = ease(1.86, 2.16, tDef);
  // 3. Strained asymmetric recovery (L: 2.58->3.80s, R lags by 0.08s -> clean 0 by 3.88s).
  const recover = ease(2.58, 3.80, asym(t, s, 0.08));
  return {
    inh: inhRaw * (1 - inhClear),
    exh: deflate * (1 - recover),
  };
};

const BELLOWS_LEAD = (t: number): number => {
  const l = bellowsSide(t, 1);
  const r = bellowsSide(t, -1);
  return 0.5 * (l.inh + r.inh) - 0.5 * (l.exh + r.exh);
};

export function poseBellowsInhale(rig: Rig, t: number, hasWeapons: boolean): void {
  const env = envelope(t, 4.0, 0.14, 0.28);

  const sideL = bellowsSide(t, 1);
  const sideR = bellowsSide(t, -1);
  const inhBody = 0.5 * (sideL.inh + sideR.inh);
  const exhBody = 0.5 * (sideL.exh + sideR.exh);
  const lungAsym = (sideL.inh - sideR.inh) + 0.9 * (sideL.exh - sideR.exh);

  // Peak apnea freeze (1.55–1.86s) vibrating tremor + subtle exhale gale flutter.
  const apneaEnv = ease(1.40, 1.57, t) * (1 - ease(1.84, 1.94, t));
  const apneaRamp = apneaEnv * (0.55 + 0.45 * ease(1.55, 1.84, t));
  const galeFlutter = ease(1.94, 2.16, t) * (1 - ease(2.56, 2.94, t));
  const tremA = tremor(t, 1.3, 16) * apneaRamp;
  const tremB = tremor(t, 4.9, 16) * apneaRamp;

  // Cataclysmic deflate impact shockwave @ 2.16s + lingering involuntary wheeze shudder @ 3.05s!
  const defShock = twitch(t, 2.16, 0.38, 1.0, 22);
  const wheezeCatch = ease(2.86, 3.03, t) * (1 - ease(3.05, 3.40, t));
  const wheezeTwitch = twitch(t, 3.05, 0.38, 1.0, 21);

  // Subtle stop-motion ratchet stutter on upper wrists & shutters during the 3-hitch inhale.
  const wristStutEnv = ease(0.14, 0.30, t) * (1 - ease(1.48, 1.60, t));
  const tTick = stutter(t, 10, 0.38 * wristStutEnv);

  // Low-damping gale-blasted curtains & wildly recoiling chained bedframes.
  const curtainTrailL = swing(BELLOWS_LEAD, t, { hz: 1.32, damp: 0.20 }) * env;
  const curtainTrailR = swing(BELLOWS_LEAD, asym(t, -1, 0.06), { hz: 1.24, damp: 0.22 }) * env;
  const chainTrailL = swing(BELLOWS_LEAD, t, { hz: 1.50, damp: 0.24 }) * env;
  const chainTrailR = swing(BELLOWS_LEAD, asym(t, -1, 0.05), { hz: 1.42, damp: 0.26 }) * env;

  // Pelvis & spine: ragged inhale arch -> cataclysmic forward spine heave (head stays dead-level via headLockWorld!).
  const pelvisRoll = 0.045 * lungAsym - 0.03 * exhBody;
  const sink = 0.16 * inhBody + 0.34 * exhBody + 0.06 * wheezeCatch + 0.04 * Math.abs(lungAsym);
  rig
    .move("pelvis", 0.035 * lungAsym, -sink, -0.14 * inhBody + 0.22 * exhBody - 0.04 * wheezeCatch)
    .turn(
      "pelvis",
      -0.05 * inhBody + 0.17 * exhBody + 0.04 * defShock - 0.03 * wheezeCatch,
      0.08 * lungAsym + 0.05 * exhBody,
      pelvisRoll,
    );
  rig.turn(
    "spine",
    -0.22 * inhBody + 0.38 * exhBody + 0.09 * defShock - 0.11 * wheezeCatch - 0.06 * wheezeTwitch + 0.03 * tremA,
    0.16 * lungAsym + 0.07 * exhBody + 0.04 * wheezeTwitch,
    -0.05 * inhBody + 0.08 * lungAsym - 0.06 * exhBody + 0.04 * tremB + 0.05 * wheezeTwitch,
  );
  rig.turn("neck", -0.07 * inhBody + 0.12 * exhBody - 0.04 * wheezeCatch, -0.05 * lungAsym, 0.04 * inhBody);

  // Possessed Head (headLockWorld):
  // - Inhale & apnea: tilted back (-0.34 rad -> skull stays boldly visible above collar & headboard!) + 28° (+0.49 rad) side-cock + twitch @ 1.68s!
  // - Cataclysmic deflate: eerily LEVEL (worldPitch ~0.02 rad) staring straight ahead while the entire spine heaves +0.67 rad forward!
  // - Recovery: lingering wheeze head-spasm @ 3.05s before cleanly releasing lock.
  const headLockEnv = ease(0.14, 0.42, t) * (1 - ease(3.48, 3.88, t));
  const apneaTwitch = twitch(t, 1.68, 0.30, 0.24, 24);
  const headWorldPitch =
    -0.34 * inhBody +
    0.02 * exhBody +
    0.07 * defShock -
    0.14 * wheezeCatch -
    0.07 * wheezeTwitch +
    0.04 * tremA;
  const headWorldYaw = 0.09 * inhBody + 0.05 * tremB + 0.08 * wheezeTwitch;
  const headWorldRoll =
    0.49 * inhBody -
    0.06 * exhBody +
    apneaTwitch -
    0.20 * defShock +
    0.22 * wheezeCatch +
    0.16 * wheezeTwitch +
    0.075 * tremB;
  headLockWorld(rig, headWorldPitch, headWorldYaw, headWorldRoll, headLockEnv);

  // Watch-Lantern heaves & rattles wildly on the bellows blast & aftershock wheeze.
  rig
    .move("lantern", 0.02 * lungAsym, 0.04 * inhBody - 0.02 * exhBody, -0.04 * inhBody + 0.16 * exhBody)
    .turn(
      "lantern",
      -0.18 * inhBody + 0.38 * exhBody + 0.26 * defShock - 0.10 * wheezeCatch - 0.14 * wheezeTwitch + 0.05 * tremA,
      0,
      -0.12 * lungAsym + 0.16 * defShock + 0.12 * wheezeTwitch,
    );

  // Bellows canopy: asymmetric 3-hitch rib inflation -> uneven concussive wing slam + lingering wheeze shudder!
  // Counter-pitch headboard slightly on exhale so the wrought-iron arch frames cleanly BEHIND the dead-level skull!
  const wingShockL = twitch(t, 2.15, 0.40, 0.24, 20);
  const wingShockR = twitch(t, 2.19, 0.40, 0.22, 19);
  const scaleL = 1 + 0.18 * sideL.inh - 0.12 * sideL.exh + 0.06 * wheezeCatch + 0.03 * tremA;
  const scaleR = 1 + 0.16 * sideR.inh - 0.11 * sideR.exh + 0.05 * wheezeCatch + 0.03 * tremB;
  rig.turn(
    "canopyRoot",
    -0.10 * inhBody + 0.05 * exhBody + 0.04 * defShock - 0.06 * wheezeCatch,
    0.07 * lungAsym,
    0.04 * lungAsym,
  );
  rig.turn("headboard", -0.22 * exhBody - 0.06 * defShock, 0, 0);
  rig
    .turn(
      "wingL",
      -0.08 * sideL.inh + 0.14 * sideL.exh + 0.10 * wingShockL - 0.06 * wheezeCatch,
      -0.38 * sideL.inh - 0.14 * sideL.exh + wingShockL - 0.14 * wheezeCatch - 0.10 * wheezeTwitch + 0.04 * tremA,
      -0.22 * sideL.inh - 0.12 * sideL.exh + 0.14 * wingShockL - 0.08 * wheezeCatch,
    )
    .size("wingL", scaleL, 1 + 0.06 * sideL.inh - 0.03 * sideL.exh, 1 + 0.10 * sideL.inh);
  rig
    .turn(
      "wingR",
      -0.06 * sideR.inh + 0.11 * sideR.exh + 0.09 * wingShockR - 0.05 * wheezeCatch,
      0.34 * sideR.inh + 0.18 * sideR.exh - wingShockR + 0.12 * wheezeCatch + 0.09 * wheezeTwitch + 0.04 * tremB,
      0.19 * sideR.inh + 0.09 * sideR.exh - 0.13 * wingShockR + 0.07 * wheezeCatch,
    )
    .size("wingR", scaleR, 1 + 0.05 * sideR.inh - 0.03 * sideR.exh, 1 + 0.09 * sideR.inh);

  // Mourning curtains: sucked inward on 3-hitch inhale -> blasted dramatically forward & outward like gale sails on deflate!
  const galeL = tremor(t, 6.2, 16) * 0.10 * galeFlutter;
  const galeR = tremor(t, 9.5, 16) * 0.10 * galeFlutter;
  rig.turn(
    "curtainL",
    0.18 * sideL.inh + 0.30 * curtainTrailL - 0.68 * sideL.exh - 0.28 * defShock + galeL,
    0,
    -0.18 * sideL.inh + 0.52 * sideL.exh + 0.28 * softPos(-curtainTrailL, 0.18) + 0.24 * defShock + galeL,
  );
  rig.turn(
    "curtainR",
    0.16 * sideR.inh + 0.28 * curtainTrailR - 0.64 * sideR.exh - 0.26 * defShock + galeR,
    0,
    0.16 * sideR.inh - 0.48 * sideR.exh - 0.26 * softPos(-curtainTrailR, 0.18) - 0.22 * defShock - galeR,
  );

  for (const s of [1, -1] as const) {
    const tag = s > 0 ? "L" : "R";
    const sd = s > 0 ? sideL : sideR;
    const tick = bellowsSide(tTick, s);
    const sideTrem = tremor(t, s > 0 ? 2.8 : 7.4, 16) * apneaRamp;
    const sideDefShock = s > 0 ? twitch(t, 2.15, 0.38, 1.0, 22) : twitch(t, 2.19, 0.38, 1.0, 21);

    // Subtle L/R silhouette asymmetry so inhale/exhale never reads as a mirrored yoga pose.
    const armAsymZ = s > 0 ? 0.06 : -0.05;
    const armAsymX = s > 0 ? -0.04 : 0.05;

    // Upper arms: 3-hitch ragged hoist well above shoulders (gate @ 1.65s: handUL.y - armUL.y > 0.55) -> slash forward-wide!
    rig.turn(
      `armU${tag}`,
      (-0.18 + armAsymX) * sd.inh - 1.22 * sd.exh - 0.14 * sideDefShock - 0.12 * wheezeCatch + 0.04 * sideTrem,
      s * (0.36 * sd.inh - 0.28 * sd.exh + 0.06 * wheezeCatch),
      s * ((1.48 + armAsymZ) * sd.inh + 0.36 * sd.exh + 0.10 * sideDefShock + 0.18 * wheezeCatch + 0.05 * sideTrem),
    );
    rig.turn(
      `foreU${tag}`,
      -0.22 * sd.inh - 0.50 * sd.exh - 0.12 * sideDefShock - 0.10 * wheezeCatch,
      -s * (0.06 * sd.inh + 0.24 * sd.exh),
      s * 0.08 * sd.inh,
    );

    // Hyper-splayed broken-doll wrists during apnea freeze -> snapped taut forward claws on deflate + wheeze twitch!
    rig.turn(
      `handU${tag}`,
      0.58 * tick.inh - 0.42 * sd.exh + 0.20 * sideDefShock + 0.22 * wheezeCatch + 0.18 * wheezeTwitch + 0.16 * sideTrem,
      s * (0.28 * tick.inh - 0.22 * sd.exh + 0.12 * wheezeTwitch),
      s * (-0.66 * tick.inh + 0.50 * sd.exh + 0.18 * sideDefShock - 0.22 * wheezeCatch + 0.14 * sideTrem),
    );

    // Lower arms & crooked wrists: wrench outward on inhale -> drive forward with gale recoil on deflate.
    rig.turn(
      `armL${tag}`,
      (0.22 + 0.04 * s) * sd.inh - 0.54 * sd.exh - 0.10 * sideDefShock - 0.08 * wheezeCatch,
      s * (0.26 * sd.inh - 0.20 * sd.exh),
      s * ((0.40 + 0.05 * s) * sd.inh + 0.16 * sd.exh + 0.05 * sideTrem),
    );
    rig.turn(`foreL${tag}`, -0.22 * sd.inh - 0.44 * sd.exh - 0.10 * sideDefShock, 0, 0);
    rig.turn(
      `handL${tag}`,
      0.38 * tick.inh - 0.32 * sd.exh + 0.16 * sideDefShock + 0.12 * wheezeTwitch,
      0,
      s * (-0.34 * tick.inh + 0.28 * sd.exh + 0.10 * sideTrem),
    );

    if (hasWeapons) {
      // Hovering shutters ratchet outward/high on 3-hitch inhale, vibrate in apnea, blast forward like storm louvers on deflate!
      floatShutter(
        rig,
        s,
        [
          s * ((0.68 + 0.08 * s) * tick.inh + 0.24 * sd.exh + 0.09 * wheezeCatch + 0.05 * sideTrem),
          (0.28 + 0.08 * s) * tick.inh - 0.10 * sd.exh + 0.07 * wheezeCatch + 0.04 * sideTrem,
          -0.34 * tick.inh + 1.04 * sd.exh + 0.12 * sideDefShock - 0.08 * wheezeCatch,
        ],
        [
          -0.16 * tick.inh + 0.22 * sd.exh + 0.18 * sideDefShock - 0.08 * wheezeCatch,
          -s * (-0.26 * tick.inh + 0.42 * sd.exh + 0.22 * sideDefShock + 0.10 * wheezeTwitch),
          s * ((0.18 + 0.06 * s) * tick.inh - 0.10 * sd.exh + 0.20 * sideDefShock + 0.08 * sideTrem),
        ],
      );

      const chainTrail = s > 0 ? chainTrailL : chainTrailR;
      const frameKick = s > 0 ? twitch(t, 2.16, 0.44, 0.30, 18) : twitch(t, 2.20, 0.44, 0.26, 17);
      hangBedframe(
        rig,
        s,
        -0.30 * chainTrail + frameKick - 0.10 * wheezeTwitch + 0.04 * sideTrem,
        s * (0.12 * sd.inh - 0.16 * sd.exh),
        s * (0.24 * sd.inh + 0.14 * sd.exh + 0.35 * frameKick),
        0.08,
      );
    }
  }

  plantBothFeet(rig, 0.22);
}
