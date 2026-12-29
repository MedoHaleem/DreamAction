import type { Creature, Part } from "../../arena/creatures/rig";
import { ACTS, glow, pose } from "./chimekeeper-acts";
import { BONES, load, parts } from "./chimekeeper-body";
export { effects } from "./chimekeeper-effects";

let made: Part[] | undefined;
/** The Chime-Keeper: a clock case on two brass hooves, with a dial for a face and one long arm. */
export const creature: Creature = {
  name: "chimekeeper", height: 2.4, shadow: 0.7, bones: BONES, load, parts: () => (made ??= parts()), acts: ACTS, pose, glow,
  // A blow follows a blow, and a run ends in a blow: there it must not hang back.
  blend: (act, before) => (act === "bashed" || act === "throw" || act === "volley" || act === "charge" ? 0.06 : before === "windup" ? 0.1 : 0.2),
};
/** Limbs, cloth and pendulum go past a shot. */
export const loose = /^(arm|hand|leg|foot|cloth|pendulum|door)/;
