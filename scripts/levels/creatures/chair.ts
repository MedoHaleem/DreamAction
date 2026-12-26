import type { Creature } from "../../arena/creatures/rig";
import { acts, glow, pose } from "./chair-acts";
import { MORE_BONES, moreParts } from "./chair-more";
import { BONES, chairParts } from "./chair-shape";

export { tells } from "./chair-acts";
export { effects } from "./chair-effects";

/** The Empty Chair. Its shape, its movements and what it throws and lays on the floor are in the files beside this one. */
export const creature: Creature = { name: "chair", height: 4, shadow: 1.7, bones: [...BONES, ...MORE_BONES], parts: () => [...chairParts(), ...moreParts()], acts, pose, glow, burns: [4.1, -0.1] };

export const loose = /sleeve|fore|cuff|hem|thigh|shin|tip|lamp|tail|horn|ends|splint|piece|sitter/;
/** It comes down on him from above. */
export const leaps = true;
