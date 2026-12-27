import "../../../src/levels/foes";
import type { Porter } from "../../../src/levels/foes/porter";
import type { Foe } from "../../../src/levels/world";
import type { Creature } from "../../arena/creatures/rig";
import { finished } from "./finish";
import { acts, blend, glow, type Load, pose } from "./porter-acts";
import { bones } from "./porter-rig";
import { porterParts } from "./porter-shape";

export { effects } from "./porter-effects";

/** The Porter: a coat without a face under a tower of luggage that nobody came back for. */
export const loose = /^(arm|fore|hand|fist|case)/;
export const tells = (foe: Foe<Porter>): Load => ({ cases: foe.own.cases });
export const creature: Creature = finished(
  { name: "porter", height: 2.4, shadow: 0.85, bones, parts: porterParts, acts, pose, glow, blend },
  { crease: 24, melt: 0, hollow: 0.55, around: 0.3, wear: 0.34, grain: 0.1, ground: 0.12, rim: 0.3 },
);
