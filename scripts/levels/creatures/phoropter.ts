import type { Creature, Part } from "../../arena/creatures/rig";
import type { Finish } from "./finish";
import { blend, pose, timing } from "./phoropter-acts";
import { frame } from "./phoropter-frame";
import { bones, HIGH } from "./phoropter-shape";
import { wing } from "./phoropter-wing";
import { actsOf, lightOf, SIDES } from "./terror-kit";

/** The Oculist's Rig: two wings of lenses on four callipers. It tries one glass after the other until it has him sharp. */

function parts(): Part[] {
  const list: Part[] = [];
  frame(list);
  for (const s of SIDES) wing(list, s);
  return list;
}

export const loose = /^(leg|shin|strut|point|crank)/;
/** Its reflections are painted already, so shades that differ run into each other only a little; machined edges stay sharp. */
export const finish: Finish = { crease: 48, melt: 0.5, hollow: 0.72, around: 0.22, wear: 0.5, grain: 0.13, ground: 0.12, rim: 0.4 };
export const creature: Creature = {
  name: "phoropter", height: HIGH, shadow: 0.6, bones, parts, acts: actsOf(timing), pose, blend,
  // From the crown down, so that it lies on its own legs to the last.
  burns: [1.75, -0.05],
  glow: (act, t) => lightOf(timing, act, t),
};
export { effects } from "./phoropter-effects";
