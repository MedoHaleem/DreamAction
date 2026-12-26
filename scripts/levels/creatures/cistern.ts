// The list of all rules has to come before the rules of one, or their circle does not close.
import "../../../src/levels/foes";
import type { Creature } from "../../arena/creatures/rig";
import { acts, glow, pose } from "./cistern-acts";
import { BONES, cisternParts } from "./cistern-shape";

export { effects } from "./cistern-effects";

/** The Cistern: a water tower that walks. Its shape, its movements and its water are in the files beside this one. */
export const creature: Creature = { name: "cistern", height: 5.2, shadow: 2.4, bones: BONES, parts: cisternParts, acts, pose, glow, burns: [5.2, 0] };
/** Legs and pipes are too thin to stop a shot. */
export const loose = /thigh|shin|foot|arm|fore|nose|wheel/;
