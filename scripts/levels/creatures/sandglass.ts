import { hurries, type Sandglass } from "../../../src/levels/foes/sandglass";
import type { Foe } from "../../../src/levels/world";
import type { Creature, Part } from "../../arena/creatures/rig";
import { finished } from "./finish";
import { acts, blend, glow, pose, type Told } from "./sandglass-acts";
import { glass, plates, sand } from "./sandglass-cage";
import { limbs } from "./sandglass-limbs";
import { bones, HIGH } from "./sandglass-rig";

/**
 * The Sandglass: a servant of the clock who is all time and no body. Its measures are in `sandglass-rig.ts`, its plates, glass and sand in
 * `-cage`, what stands out of them in `-limbs`, its movements in `-acts`, and whom it helps is shown in `-effects`.
 */

function parts(): Part[] {
  const list: Part[] = [];
  plates(list);
  limbs(list);
  sand(list);
  glass(list);
  return list;
}

export { effects } from "./sandglass-effects";

export const loose = /^(arm|fore|hand|claw|tips|thumb|jaw|toes)/;
export const tells = (foe: Foe<Sandglass>): Told => ({ sand: foe.own.sand, runs: hurries(foe) });
export const creature: Creature = finished(
  { name: "sandglass", height: HIGH, shadow: 0.42, bones, parts, acts, pose, blend, glow },
  { crease: 34, melt: 0.3, hollow: 0.5, around: 0.12, wear: 0.42, grain: 0.1, ground: 0.12, rim: 0.14 },
);
