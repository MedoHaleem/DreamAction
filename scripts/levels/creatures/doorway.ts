import "../../../src/levels/foes";
import type { Creature } from "../../arena/creatures/rig";
import { acts, blend, glow, pose } from "./doorway-acts";
import { limbs } from "./doorway-limbs";
import { bones } from "./doorway-rig";
import { doorParts } from "./doorway-shape";
import { finished } from "./finish";

export { tellsOf as tells } from "./doorway-acts";
export { effects } from "./doorway-effects";

/** The Doorway: a door that has got up and gone, frame and all, to let somebody in. */
export const loose = /^(arm|fore|hand|grip|comer|leaf|ring|lids)/;
export const creature: Creature = finished(
  { name: "doorway", height: 2.7, shadow: 0.8, bones, parts: () => [...doorParts(), ...limbs()], acts, pose, glow, blend },
  { crease: 26, melt: 0, hollow: 0.55, around: 0.26, wear: 0.34, grain: 0.1, ground: 0.12, rim: 0.3, flat: /^dark$/ },
);
