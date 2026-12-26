import type { V3 } from "../../src/arena/fight";
import { TUNE } from "../../src/arena/fight";
import type { WeaponName } from "../../src/arena/weapons";
import { along, RUN_ARM, RUN_DROP } from "../../src/ui/campaign/town/gait";
import { type Halt, HALT_FADE, planHalt, strideOf } from "../../src/ui/campaign/town/halt";
import { followLaunch, type Launch, launchDone, planLaunch } from "../../src/ui/campaign/town/launch";
import { ease } from "../../src/ui/campaign/town/motion";
import type { HandPlace } from "../../src/ui/campaign/town/pose";
import { crossed, smoothstep, unit } from "../../src/ui/campaign/town/sdf";
import { strideLength } from "../../src/ui/campaign/town/steps";

/**
 * Shooter sprint animation controller: adapts the measured campaign run gait (`gait.ts`, `steps.ts`, `launch.ts`,
 * `halt.ts`, `pose.ts`) to the banisher's sprint speed and weapons so his legs run with planted steps, flight phase,
 * launch push-off and halt braking while his hands carry the active weapon in tactical low-ready.
 */

/** Upper speed cap fed to `pose()` while sprinting so stride cadence matches ground speed without foot slip. */
export const SPRINT_SPEED_CAP = 7.0;
/** Standard combat gait cap when not sprinting. */
export const COMBAT_SPEED_CAP = 5.2;
/** Shooter stopping decay constant: `near(v, 0, TUNE.hero.quick)` covers `v * STOP_TIME` metres. */
const STOP_TIME = TUNE.hero.quick / Math.LN2;

export interface SprintInput {
  sprinting: boolean;
  /** Actual horizontal ground speed in m/s. */
  speed: number;
  /** Whether the legs are stepping backwards. */
  back: boolean;
  dodging: boolean;
  aiming: boolean;
  firing: boolean;
  reloading: boolean;
  casting: boolean;
  diving: boolean;
  staring: boolean;
  dt: number;
}

export interface SprintFrame {
  /** 0..1 blend into tactical sprint carry and torso release. */
  blend: number;
  /** Stride phase, 0..1 (left lands at 0, right at 0.5). */
  stride: number;
  /** Whether a footfall happened on this frame (including launch landing & halt steps). */
  landed: boolean;
  /** Speed to feed `pose()` so stride length and ground travel stay matched. */
  poseSpeed: number;
  /** Launch/brake lean surge (-1..1) fed to `pose()`. */
  surge: number;
  /** Planned launch steps while setting off into sprint from a stand, or undefined. */
  launch: Launch | undefined;
  /** Planned halt steps while pulling up from sprint to a stand, or undefined. */
  halt: Halt | undefined;
  /** Whether a planned halt is currently driving the feet. */
  halting: boolean;
}

export interface SprintGait {
  update(input: SprintInput): SprintFrame;
  readonly stride: number;
  readonly blend: number;
  reset(): void;
}

export function createSprintGait(): SprintGait {
  let stride = 0;
  let blend = 0;
  let surge = 0;
  let ran = 0;
  let launch: Launch | null = null;
  let halt: Halt | null = null;
  let lastSpeed = 0;

  return {
    get stride() {
      return stride;
    },
    get blend() {
      return blend;
    },
    reset() {
      stride = 0;
      blend = 0;
      surge = 0;
      ran = 0;
      launch = null;
      halt = null;
      lastSpeed = 0;
    },
    update({ sprinting, speed, back, dodging, aiming, firing, reloading, casting, diving, staring, dt }) {
      const busy = dodging || diving || staring;
      const combat = busy || aiming || firing || reloading || casting;
      const active = sprinting && !busy;
      if (dt <= 0) {
        const cap = active || ran > 0.25 ? SPRINT_SPEED_CAP : COMBAT_SPEED_CAP;
        return {
          blend, stride, landed: false, poseSpeed: Math.min(speed, cap), surge,
          launch: launch ?? undefined, halt: halt ?? undefined, halting: false,
        };
      }

      ran = active && speed > 2.2
        ? Math.max(smoothstep(2.2, 5.2, speed), ease(ran, 0, 0.28, dt))
        : ease(ran, 0, 0.28, dt);

      // Launch from standing/slow speed straight into a measured campaign run push-off.
      if (!launch && active && lastSpeed < 1.2 && speed < 2.2) {
        ({ launch, stride } = planLaunch(stride));
      }

      // Pulling up to a stand from a sprint triggers planned braking steps; dropping to combat jog (> 4.5 m/s) does not.
      if (!halt && !active && !combat && ran > 0.45 && speed > 0.15 && speed < 3.8 && speed < lastSpeed - 0.03) {
        const from = Math.min(3.8, Math.max(2.6, lastSpeed));
        halt = planHalt(from, stride);
        halt.left = Math.min(halt.left, speed * STOP_TIME);
      }

      const halting = halt !== null && !active && !combat && !halt.dropped && speed <= lastSpeed + 0.05;
      const moved = speed * dt;
      const cap = active || ran > 0.25 ? SPRINT_SPEED_CAP : COMBAT_SPEED_CAP;
      const gaitSpeed = Math.min(speed, cap);
      const was = stride;

      if (!dodging && !diving) {
        if (halting && halt) {
          stride = (halt.stride + strideOf(halt, halt.t + dt)) % 1;
        } else {
          stride = (((stride + ((back ? -1 : 1) * gaitSpeed * dt) / strideLength(gaitSpeed)) % 1) + 1) % 1;
        }
      }

      if (launch) {
        followLaunch(launch, moved, (stride - was + 1) % 1, Math.max(gaitSpeed, 1.8));
        if (launch.dropped > 0 || !active || speed < lastSpeed - 0.15) launch.dropped += dt;
        if (launchDone(launch)) launch = null;
      }

      if (halt) {
        halt.t += dt;
        halt.gone += moved;
        halt.left = Math.max(0, halt.left - moved);
        if (halting) halt.left = ease(halt.left, speed * STOP_TIME, 0.04, dt);
        else halt.dropped += dt;
        if (halt.dropped > HALT_FADE || halt.t >= halt.closed) halt = null;
      }

      let targetSurge = 0;
      if (!halting && !busy) {
        if (active) targetSurge = Math.min(1, Math.max(0, (TUNE.hero.sprint - speed) / 2.2));
        else if (!aiming && ran > 0.25 && speed < lastSpeed - 0.02) targetSurge = -ran * Math.min(1, (lastSpeed - speed) / (dt * 14));
      }
      surge = ease(surge, targetSurge, 0.06, dt);

      const wantBlend = active && !combat ? 1 : 0;
      blend = ease(blend, wantBlend, wantBlend > blend ? 0.07 : 0.045, dt);
      if (blend < 0.001 && wantBlend === 0) blend = 0;

      const landed = !dodging && !diving && (speed > 0.3 || halting) && Math.floor(was * 2) !== Math.floor(stride * 2);
      lastSpeed = speed;

      return {
        blend,
        stride,
        landed,
        poseSpeed: gaitSpeed,
        surge,
        launch: launch ?? undefined,
        halt: halt ?? undefined,
        halting,
      };
    },
  };
}

/**
 * Tactical low-ready sprint carry poses for each weapon, driven by the campaign run cadence (`RUN_ARM`, `RUN_DROP`):
 * - One-handed pistol (`lamplighter`, `support === null`): right hand carries low-ready beside the hip with subtle
 *   counter-phase pump; left hand returns `weight: 0` so `pose.ts` drives the free arm with the filmed `RUN_ARM` pump.
 * - Two-handed long guns (`crescent`, `telescope`): carried diagonally across the lower chest with the left hand
 *   anchored directly onto the weapon's forend `support` point in `heldR` coordinates.
 */
export function sprintCarry(weapon: WeaponName, stride: number, support: V3 | null): Record<1 | -1, HandPlace> {
  const drop = along(RUN_DROP, stride * 2, true) - 0.063;
  if (!support) {
    // One-handed revolver low-ready carry; left hand swings freely with the campaign run gait (`weight: 0`).
    const pumpR = (along(RUN_ARM.forward, stride + 0.5, true) + 26.5) / 33.5;
    const fingers = unit([0.16, -0.44 + pumpR * 0.08, 0.88]);
    const palm = unit([0.95, 0.18, -0.25]);
    return {
      [-1]: {
        at: [-0.25, 1.07 - drop * 0.45 + pumpR * 0.028, 0.21 + pumpR * 0.065],
        fingers,
        palm,
        weight: 1,
      },
      1: {
        at: [0.22, 1.08, 0.18],
        fingers: [0, 0, 1],
        palm: [-1, 0, 0],
        weight: 0,
      },
    };
  }

  // Two-handed across-chest low-ready carry; left hand stays locked onto the forend support throughout the stride.
  const sway = Math.cos(stride * Math.PI * 2);
  const bounce = drop * 0.5;
  const barrelAcross = weapon === "telescope" ? 0.76 : 0.73;
  const barrelDown = weapon === "telescope" ? -0.18 : -0.21;
  const rightAt: V3 = [-0.19 + sway * 0.014, 1.15 - bounce, 0.19 - sway * 0.015];
  const y = unit([barrelAcross, barrelDown - bounce * 0.5, 0.64]);
  const palmHint = unit([0.66, 0.12, -0.74]);
  const x = unit(crossed(y, palmHint));
  const z = crossed(x, y);

  const [supUp, supAlong, supLeft] = support;
  const sx = rightAt[0] + x[0] * supUp + y[0] * (0.128 + supAlong) + z[0] * (0.029 + supLeft);
  const sy = rightAt[1] + x[1] * supUp + y[1] * (0.128 + supAlong) + z[1] * (0.029 + supLeft);
  const sz = rightAt[2] + x[2] * supUp + y[2] * (0.128 + supAlong) + z[2] * (0.029 + supLeft);

  const fingersL = unit([y[0] * 0.78 - z[0] * 0.62, y[1] * 0.78 - z[1] * 0.62, y[2] * 0.78 - z[2] * 0.62]);
  const palmL = unit([x[0] * 0.94 - z[0] * 0.25, x[1] * 0.94 - z[1] * 0.25, x[2] * 0.94 - z[2] * 0.25]);
  const leftAt: V3 = [
    sx - fingersL[0] * 0.095 - palmL[0] * 0.024,
    sy - fingersL[1] * 0.095 - palmL[1] * 0.024,
    sz - fingersL[2] * 0.095 - palmL[2] * 0.024,
  ];

  return {
    [-1]: { at: rightAt, fingers: y, palm: palmHint, weight: 1 },
    1: { at: leftAt, fingers: fingersL, palm: palmL, weight: 1 },
  };
}
