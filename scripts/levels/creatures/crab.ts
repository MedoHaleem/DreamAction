import type { Creature } from "../../arena/creatures/rig";
import { acts, glow, pose, tells } from "./crab-acts";
import { effects } from "./crab-effects";
import { BONES, crabParts } from "./crab-shape";

/** The Crab. Its shell and its flesh, its movements and its effects are in the files beside this one. */
export const creature: Creature = { name: "crab", height: 1.75, shadow: 1.15, bones: BONES, parts: crabParts, acts, pose, glow, burns: [1.85, -0.05] };

export const loose = /arm|fore|hand|thumb|thigh|shin|tip|eye|jaw|bonnet|bumper/;
export { effects, tells };
