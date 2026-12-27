import type { Glow, Moment, Rig } from "../../arena/creatures/rig";
import { ease, flow } from "./motion";
import { poseBedSlam, poseBedSweep } from "./nightwatch-anim-heavy";
import { poseBellowsInhale, poseShutterClap } from "./nightwatch-anim-horror";
import { poseDeath, poseIdle, poseRise, poseStagger, poseWalk } from "./nightwatch-anim-lifecycle";
import { LULLABY_PULSE, poseLanternLullaby, poseStiltLunge } from "./nightwatch-anim-predator";
import { glowNightwatchWakes, poseNightwatchWakes } from "./nightwatch-meet";

export { NIGHTWATCH_ACTS, NIGHTWATCH_ATTACK_ACTS, NIGHTWATCH_LOOSE } from "./nightwatch-rig-kit";

/**
 * Modular animation dispatcher for Stage 3 of Level 9's final boss ("The Night Watch").
 *
 * Act modules (all sharing `nightwatch-rig-kit.ts`):
 *   - `nightwatch-anim-lifecycle.ts`: idle, walk, rise, stagger, death
 *   - `nightwatch-anim-heavy.ts`: bedSweep, bedSlam
 *   - `nightwatch-anim-horror.ts`: shutterClap, bellowsInhale
 *   - `nightwatch-anim-predator.ts`: lanternLullaby, stiltLunge
 */

export function poseNightwatch(rig: Rig, act: string, t: number, m: Moment): void {
  if (act === "rest") return;
  const hasWeapons = rig.bones.some((b) => b.name === "shutterL");

  switch (act) {
    case "walk":
      poseWalk(rig, t, m, hasWeapons);
      return;
    case "rise":
      poseRise(rig, t, hasWeapons);
      return;
    case "stagger":
      poseStagger(rig, t, hasWeapons);
      return;
    case "death":
      poseDeath(rig, t, hasWeapons);
      return;
    case "bedSweep":
      poseBedSweep(rig, t, hasWeapons);
      return;
    case "bedSlam":
      poseBedSlam(rig, t, hasWeapons);
      return;
    case "shutterClap":
      poseShutterClap(rig, t, hasWeapons);
      return;
    case "bellowsInhale":
      poseBellowsInhale(rig, t, hasWeapons);
      return;
    case "lanternLullaby":
      poseLanternLullaby(rig, t, hasWeapons);
      return;
    case "stiltLunge":
      poseStiltLunge(rig, t, hasWeapons);
      return;
    case "nightwatch-wakes":
      poseNightwatchWakes(rig, t, m, hasWeapons);
      return;
    case "idle":
    default:
      poseIdle(rig, m, hasWeapons);
      return;
  }
}

export function glowNightwatch(act: string, t: number, { time }: Moment): Glow {
  if (act === "nightwatch-wakes") return glowNightwatchWakes(t, time);
  const beat = Math.max(0, Math.sin(time * 3.8)) ** 3;
  let weak = 1.15 + 0.24 * beat;
  let threat = 1.10 + 0.20 * beat;
  let gone = 0;

  if (act === "stagger") {
    const open = ease(0, 0.2, t) * (1 - ease(1.8, 2.4, t));
    weak = 1.2 + 0.95 * open;
    threat = 0.55 + 0.55 * (1 - open);
  } else if (act === "death") {
    weak = 1.15 * (1 - ease(0.25, 1.45, t));
    threat = 1.10 * (1 - ease(0.35, 1.55, t));
    // Collapse finishes at t = 1.48s; burn upward cleanly afterward!
    gone = ease(1.50, 3.15, t);
  } else if (act === "shutterClap") {
    const surge = flow([[0, 0], [1.15, 0.75], [1.54, 1.25], [1.90, 0.9], [2.6, 0], [3.2, 0]], t);
    threat = 1.15 + surge;
  } else if (act === "bellowsInhale") {
    const inh = flow([[0, 0], [1.45, 1.0], [1.84, 1.0], [2.22, 0.25], [3.2, 0], [4.0, 0]], t);
    const exh = flow([[0, 0], [1.84, 0], [2.22, 1.0], [2.65, 0.5], [3.4, 0], [4.0, 0]], t);
    weak = 1.15 + 0.95 * inh;
    threat = 1.15 + 0.90 * exh;
  } else if (act === "lanternLullaby") {
    const p = LULLABY_PULSE(t);
    weak = 1.15 + 1.20 * p;
    threat = 0.95 + 0.45 * p;
  } else if (act === "bedSlam" || act === "bedSweep" || act === "stiltLunge") {
    const hot = flow([[0, 0], [1.0, 0.45], [1.60, 0.85], [2.1, 0.35], [3.2, 0]], t);
    threat = 1.15 + hot;
  }

  return { weak, threat, gone };
}
