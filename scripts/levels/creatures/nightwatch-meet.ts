import { WATCH } from "../../../src/levels/meets/nightwatch";
import type { Glow, Moment, Rig } from "../../arena/creatures/rig";
import { drift, ease } from "./motion";
import {
  floatShutter,
  hangBedframe,
  headLockWorld,
  plantBothFeet,
  ratchet,
  stutter,
  tremor,
  twitch,
} from "./nightwatch-rig-kit";

/**
 * 15.60-second AAA horror boss awakening act (`nightwatch-wakes`) for Stage 3's intro cutscene.
 *
 * Dramatic arc (synced to `WATCH` cues in `src/levels/meets/nightwatch.ts`):
 *   0.00..5.45s : Deep shrouded crouch on the watch-dial plinth (knees splayed, head bowed dead still, shutters tucked).
 *   5.45..7.15s : Unnatural puppet-finger twitches, creeping asymmetric shoulder heave, bedframes subtly stirring.
 *   7.15..7.75s : Deep vacuum bellows inhale -> breathless 0.22s stillness right before ignition.
 *   7.75..9.15s : Blinding Watch-Lantern ignition + violent lantern chain swing -> 62 deg snapped porcelain head-cock!
 *   9.15..11.45s: 3 ratcheting puppet-string ascensions hoisting to full 5.8 m tower as ember shutters rip into orbit.
 *   11.45..12.80s: Monstrous 4-arm bellows roar with canopy wings thrown wide and chained bedframes lunging outward.
 *   12.80..15.60s: Settles smoothly into menacing upright vigil posture (zero hard pose switch; bounded 60 Hz jolts).
 */

export function poseNightwatchWakes(rig: Rig, t: number, m: Moment, hasWeapons: boolean): void {
  const { seed } = m;

  // Smoothly settles into towering upright vigil posture across 14.0..15.6 s (no hard jump to poseIdle!)
  const toIdle = ease(WATCH.calms + 0.15, WATCH.ends, t);

  // ---------- Phase Envelopes ----------
  // 1. Deep shrouded crouch (1.0 until hoist, then uncoils across 3 distinct ratcheting puppet-string hitches!)
  const h0 = ease(WATCH.hitches[0] - 0.06, WATCH.hitches[0] + 0.34, t);
  const h1 = ease(WATCH.hitches[1] - 0.06, WATCH.hitches[1] + 0.34, t);
  const h2 = ease(WATCH.hitches[2] - 0.06, WATCH.hitches[2] + 0.42, t);
  const riseK = (h0 + h1 + h2) / 3; // 0 in crouch -> 1 towering upright by ~11.07 s
  const crouchK = 1 - riseK;

  // 2. Exaggerated unmistakable stirring delta across 5.45..7.15 s (heaving shoulders, creeping claw, head creak!)
  const stirRamp = ease(WATCH.stir + 0.15, WATCH.gasp - 0.05, t);
  const stirK = ease(WATCH.stir, WATCH.stir + 0.55, t) * (1 - ease(WATCH.hoist, WATCH.hoist + 0.5, t));
  const fingerTwitchL =
    twitch(t, WATCH.stir + 0.45, 0.44, 0.68, 22) +
    twitch(t, WATCH.stir + 1.25, 0.42, -0.56, 21);
  const fingerTwitchR =
    twitch(t, WATCH.stir + 0.85, 0.46, -0.62, 21) +
    twitch(t, WATCH.stir + 1.50, 0.40, 0.52, 22);

  // 3. Vacuum bellows inhale (7.15..7.52 s) -> breathless pause -> Watch-Lantern ignition shudder (7.75 s)
  const inhaleK = ratchet(t, WATCH.gasp, WATCH.hush, 2) * (1 - ease(WATCH.ignite + 0.05, WATCH.ignite + 0.55, t));
  const igniteKick = ease(WATCH.ignite - 0.04, WATCH.ignite + 0.10, t) * (1 - ease(WATCH.ignite + 0.12, WATCH.ignite + 0.85, t));
  const igniteTremor = igniteKick * tremor(t, seed + 5.1, 18);

  // 4. Terrifying 62 deg snapped porcelain head-cock at WATCH.snap = 8.45 s!
  const headSnapped = ease(WATCH.snap - 0.04, WATCH.snap + 0.16, t) * (1 - ease(WATCH.roar - 0.15, WATCH.roar + 0.15, t));
  const headSnapRecoil = twitch(t, WATCH.snap + 0.08, 0.44, 0.42, 24);

  // 5. Three puppet-hitch jerks (distinct recoil pulse on each hitch)
  const hitchJerk =
    twitch(t, WATCH.hitches[0] + 0.06, 0.36, 1.0, 18) +
    twitch(t, WATCH.hitches[1] + 0.06, 0.36, -0.9, 18) +
    twitch(t, WATCH.hitches[2] + 0.08, 0.40, 1.1, 18);

  // 6. Monstrous 4-arm bellows roar (11.45..13.85 s)
  const roarCoil = ease(WATCH.roar - 0.42, WATCH.roar - 0.04, t) * (1 - ease(WATCH.roar, WATCH.roar + 0.22, t));
  const roarPeak = ease(WATCH.roar - 0.04, WATCH.roar + 0.20, t) * (1 - ease(WATCH.calms - 0.35, WATCH.calms + 0.55, t));
  const roarShudder = roarPeak * tremor(t, seed + 11.3, 19);
  const roarShudderB = roarPeak * tremor(t, seed + 19.7, 17);

  // Subtle ambient sway once awake so it never freezes like a mannequin
  const awake = ease(WATCH.stir, WATCH.hoist, t);
  const sway = awake * drift(t, seed + 1.3, 0.24);

  // ---------- Pelvis & Spine ----------
  // Safe 0.80 m deep crouch sink (well within 1.89 m leg IK span -> deep praying-mantis knee bend, zero flip!)
  const sink =
    0.84 * crouchK -
    0.16 * stirRamp * crouchK +
    0.16 * roarCoil -
    0.04 * roarPeak +
    0.055 * (1 - riseK) * (1 - inhaleK) +
    0.06 * toIdle;

  const pelvisX = 0.06 * sway + 0.045 * hitchJerk + 0.025 * roarShudder;
  const pelvisZ = -0.14 * crouchK - 0.10 * roarCoil + 0.18 * roarPeak;
  rig
    .move("pelvis", pelvisX, -sink, pelvisZ)
    .turn(
      "pelvis",
      0.24 * crouchK - 0.08 * stirRamp * crouchK + 0.10 * roarCoil - 0.09 * roarPeak + 0.04 * igniteKick,
      0.08 * sway + 0.12 * stirRamp * crouchK + 0.06 * hitchJerk,
      0.04 * sway - 0.07 * stirRamp * crouchK + 0.055 * hitchJerk + 0.025 * roarShudderB,
    );

  // Hunched shrouded monolith spine visibly heaves & twists during stir -> uncoils jaggedly -> roars forward!
  const spinePitch =
    0.62 * crouchK -
    0.22 * stirRamp * crouchK -
    0.18 * inhaleK +
    0.18 * roarCoil -
    0.24 * roarPeak +
    0.09 * igniteKick +
    0.06 * toIdle;
  const spineYaw =
    0.08 * sway +
    0.20 * stirRamp * crouchK -
    0.11 * headSnapped +
    0.10 * hitchJerk +
    0.045 * roarShudderB;
  const spineRoll =
    -0.06 * sway -
    0.10 * stirRamp * crouchK +
    0.11 * headSnapped +
    0.075 * hitchJerk +
    0.035 * roarShudder;
  rig.turn("spine", spinePitch, spineYaw, spineRoll);
  rig.turn("neck", -0.22 * crouchK + 0.16 * roarPeak - 0.06 * toIdle, 0.06 * sway, 0.04 * headSnapped);

  // ---------- Head (World-Locked Bowed Shroud -> Creeping Lift -> 62 deg Porcelain Snap -> Roar Throwback) ----------
  const tHead = stutter(t, 7.0, 0.42);
  const headPitch =
    0.58 * (1 - ease(WATCH.stir + 0.25, WATCH.snap + 0.15, t)) -
    0.08 * igniteKick -
    0.04 * headSnapped -
    0.26 * roarPeak +
    0.06 * roarCoil +
    0.06 * awake * drift(tHead, seed + 2.1, 0.16);
  const headYaw =
    0.16 * awake * drift(tHead, seed + 3.4, 0.18) +
    0.22 * stirRamp * (1 - headSnapped) * crouchK -
    0.18 * headSnapped +
    0.06 * roarShudderB;
  const headRoll =
    0.06 * crouchK * (1 - stirRamp) -
    0.26 * stirRamp * (1 - headSnapped) * crouchK +
    1.04 * headSnapped +
    0.34 * headSnapRecoil +
    0.26 * ease(WATCH.hoist, WATCH.roar, t) * (1 - roarPeak) +
    0.16 * roarPeak * Math.sin(t * 2.6) +
    0.08 * roarShudder +
    0.22 * toIdle;
  headLockWorld(rig, headPitch, headYaw, headRoll, 1.0);

  // ---------- Ribcage Watch-Lantern Pendulum ----------
  const lanternSwingX =
    0.34 * crouchK +
    0.42 * igniteKick * Math.sin((t - WATCH.ignite) * 26) +
    0.24 * hitchJerk +
    0.32 * roarPeak * Math.sin(t * 14) +
    0.08 * Math.sin(t * 2.1);
  const lanternSwingZ =
    0.38 * igniteKick * Math.cos((t - WATCH.ignite) * 22) +
    0.22 * hitchJerk +
    0.26 * roarPeak * Math.cos(t * 12) +
    0.10 * Math.cos(t * 1.7);
  rig.turn("lantern", lanternSwingX, 0, lanternSwingZ);

  // ---------- Canopy Wings & Mourning Curtains ----------
  // Folded tightly shut over shoulders in crouch -> flare massively open during roar!
  const wingOpen = 0.22 * inhaleK + 0.35 * riseK + 0.62 * roarPeak - 0.18 * roarCoil;
  const wingClosed = 0.34 * crouchK * (1 - inhaleK);
  rig.turn("canopyRoot", -0.14 * wingOpen + 0.12 * wingClosed + 0.04 * roarShudder, 0.04 * hitchJerk, 0.03 * roarShudderB);
  rig.turn("wingL", -0.10 * wingOpen, -0.44 * wingOpen + 0.28 * wingClosed - 0.06 * roarShudder, -0.34 * wingOpen + 0.22 * wingClosed);
  rig.turn("wingR", -0.10 * wingOpen, 0.44 * wingOpen - 0.28 * wingClosed + 0.06 * roarShudderB, 0.34 * wingOpen - 0.22 * wingClosed);
  rig.turn("curtainL", 0.22 * wingOpen + 0.10 * roarPeak + 0.05 * Math.sin(t * 5.2), 0, 0.16 * roarPeak + 0.08 * Math.sin(t * 1.8));
  rig.turn("curtainR", 0.22 * wingOpen + 0.10 * roarPeak + 0.05 * Math.cos(t * 5.0), 0, -0.16 * roarPeak - 0.08 * Math.sin(t * 1.8 + 1.1));

  // ---------- Four Marionette Arms (Crouched Knotted Claws -> Puppet Hoist -> Crucifix Bellows Roar) ----------
  const sideTwitches = [fingerTwitchL, fingerTwitchR] as const;
  for (let i = 0; i < 2; i++) {
    const s: 1 | -1 = i === 0 ? 1 : -1;
    const tag = s > 0 ? "L" : "R";
    const wt = sideTwitches[i]!;
    const tr = (igniteKick + roarPeak) * tremor(t, seed + 8.5 + i * 3.7, 17);

    // Upper arms: hang forward/downward in crouch -> left arm creeps menacingly forward during stir -> fling wide in roar!
    const armUX =
      0.46 * crouchK -
      (i === 0 ? 0.52 : 0.18) * stirRamp * crouchK -
      0.16 * stirK -
      0.32 * roarCoil -
      0.56 * roarPeak +
      0.12 * hitchJerk * s -
      0.10 * toIdle;
    const armUY = s * (-0.18 * crouchK + 0.22 * roarCoil - 0.36 * roarPeak + 0.08 * sway);
    const armUZ = s * (-0.12 * crouchK + 0.18 * riseK + 0.72 * roarPeak - 0.22 * roarCoil + 0.08 * tr);
    rig.turn(`armU${tag}`, armUX, armUY, armUZ);
    rig.turn(`foreU${tag}`, -0.62 * crouchK - 0.38 * roarCoil - 0.18 * roarPeak - 0.22 * toIdle - 0.14 * wt, 0, s * 0.12 * roarPeak);
    rig.turn(
      `handU${tag}`,
      0.55 * crouchK + 0.65 * wt - 0.38 * roarPeak + 0.40 * toIdle + 0.10 * tr,
      s * (-0.18 + 0.22 * wt),
      -s * (0.58 * (1 - roarPeak) - 0.22 * roarPeak - 0.45 * wt),
    );

    // Lower arms: bear the heavy chained iron bedframes (low & crouched -> hoisted -> flung back & forward in roar)
    const armLX = 0.24 * crouchK - 0.18 * roarCoil - 0.34 * roarPeak + 0.10 * hitchJerk;
    const armLZ = s * (0.12 * crouchK + 0.16 * riseK + 0.46 * roarPeak + 0.06 * tr);
    rig.turn(`armL${tag}`, armLX, s * (-0.14 * roarPeak), armLZ);
    rig.turn(`foreL${tag}`, -0.44 * crouchK - 0.32 * roarCoil - 0.16 * roarPeak - 0.14 * toIdle, 0, 0);
    rig.turn(`handL${tag}`, 0.18 * crouchK + 0.08 * tr, 0, -s * (0.14 + 0.10 * roarPeak));

    if (hasWeapons) {
      // Hovering ember storm shutters: kept elevated cleanly on upper hunched back (`y >= +0.85 m`, NEVER submerged in water!)
      // until WATCH.hoist, then wrench outward into hovering telekinetic orbit on the 3 hitches and flare wide during roar!
      const orbitK = ease(WATCH.hitches[0] - 0.1, WATCH.hitches[2] + 0.35, t);
      const flareK = roarPeak;
      const shBob = orbitK * (0.18 * Math.sin(t * 2.1 + i * 2.2) + 0.42 * flareK);
      const tuckOffset: [number, number, number] = [
        -s * 0.62 * (1 - orbitK) + s * 0.62 * flareK,
        -0.32 * (1 - orbitK) + shBob,
        -0.68 * (1 - orbitK) + 0.38 * flareK,
      ];
      const tuckRot: [number, number, number] = [
        0.22 * (1 - orbitK) - 0.14 * flareK + 0.06 * orbitK * Math.sin(t * 2.6 + i),
        s * (0.62 * (1 - orbitK) - 0.32 * flareK),
        s * (-0.22 * (1 - orbitK) + 0.28 * flareK + 0.10 * hitchJerk),
      ];
      floatShutter(rig, s, tuckOffset, tuckRot);

      // Chained iron bedframes: level under gravity with strict >= 0.09 m floor clearance across deep crouch & roar!
      const swingX =
        0.04 * stirK * Math.sin(t * 4.5 + i * 1.4) +
        0.24 * hitchJerk * s +
        0.48 * roarPeak * Math.sin((t - WATCH.roar) * 7.2 + i * 1.1) +
        0.10 * Math.sin(t * 1.6 + i * 1.6);
      const swingZ =
        s * (0.08 * crouchK + 0.26 * roarPeak * Math.cos((t - WATCH.roar) * 6.4 + i) + 0.08 * igniteTremor);
      hangBedframe(rig, s, swingX, 0.10 * Math.sin(t * 1.2 + i), swingZ, 0.09);
    }
  }

  // Strictly plant both soles flat at y = 0.000 across the entire 15.60 s awakening!
  plantBothFeet(rig, 0.14 + 0.16 * crouchK);
}

/** Dramatic glow choreography synced to `WATCH` cues (dark -> blinding amber ignition -> scorching crimson roar!). */
export function glowNightwatchWakes(t: number, time: number): Glow {
  const beat = Math.max(0, Math.sin(time * 3.8)) ** 3;
  // Monotonic lantern ramp during stir (6.95s unmistakably brighter than 5.85s!) -> blinding ignition -> blazing roar!
  const preGlow =
    0.05 +
    0.68 * ease(WATCH.stir + 0.35, WATCH.gasp, t) +
    0.34 * ease(WATCH.gasp, WATCH.hush, t);
  const hushDip = 1 - 0.85 * ease(WATCH.hush - 0.05, WATCH.hush + 0.06, t) * (1 - ease(WATCH.ignite - 0.03, WATCH.ignite + 0.02, t));
  const ignited = ease(WATCH.ignite - 0.03, WATCH.ignite + 0.12, t);
  const flash = Math.exp(-Math.max(0, t - WATCH.ignite) * 3.4) * (t >= WATCH.ignite - 0.02 ? 1.65 : 0);
  const roarBoost = ease(WATCH.roar - 0.08, WATCH.roar + 0.16, t) * (1 - ease(WATCH.calms, WATCH.ends, t));

  const weak = preGlow * hushDip * (1 - ignited) + ignited * (1.45 + 0.24 * beat + flash + 0.85 * roarBoost);

  // Piercing high-contrast crimson ember eye sockets & shutter slats blaze dramatically on WATCH.snap = 8.45 & roar!
  const snapOn = ease(WATCH.snap - 0.04, WATCH.snap + 0.10, t);
  const snapSpike = Math.exp(-Math.max(0, t - WATCH.snap) * 1.8) * (t >= WATCH.snap - 0.02 ? 2.4 : 0);
  const hitchPulse =
    Math.exp(-Math.max(0, t - WATCH.hitches[0]) * 5.0) * (t >= WATCH.hitches[0] ? 0.65 : 0) +
    Math.exp(-Math.max(0, t - WATCH.hitches[1]) * 5.0) * (t >= WATCH.hitches[1] ? 0.75 : 0) +
    Math.exp(-Math.max(0, t - WATCH.hitches[2]) * 5.0) * (t >= WATCH.hitches[2] ? 0.85 : 0);
  const threat = 0.05 + snapOn * (2.65 + 0.28 * beat + snapSpike + hitchPulse + 1.85 * roarBoost);

  return { weak, threat, gone: 0 };
}
