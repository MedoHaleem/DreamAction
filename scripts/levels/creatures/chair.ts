import type { Creature } from "../../arena/creatures/rig";
import { acts, glow, pose } from "./chair-acts";
import { BONES, chairParts } from "./chair-shape";

export { effects } from "./chair-effects";

/** The Empty Chair. Its shape, its movements and what it throws and lays on the floor are in the files beside this one. */
export const creature: Creature = { name: "chair", height: 4, shadow: 1.7, bones: BONES, parts: chairParts, acts, pose, glow, burns: [4.1, -0.1] };

export const loose = /sleeve|fore|cuff|hem|thigh|shin|tip|lamp|tail|horn|ends|splint/;
