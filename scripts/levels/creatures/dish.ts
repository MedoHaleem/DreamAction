import { SECONDS } from "../../../src/levels/foes/dish";
import type { Creature } from "../../arena/creatures/rig";
import { glow, pose } from "./dish-acts";
import { BONES, dishParts } from "./dish-shape";

export { effects } from "./dish-effects";

/** The Dishwatcher: a satellite dish on three masts for legs, that has begun to look back. */
export const creature: Creature = {
  name: "dish", height: 2.7, shadow: 0.85, bones: BONES, parts: dishParts,
  acts: SECONDS, pose, glow,
  // Its legs are gone last.
  burns: [2.75, 0],
};
export const loose = /arm|eye|core|shell|cable|loop|thigh|shin|foot|mast|tube/;
