import type { Creature } from "../../arena/creatures/rig";
import { ACTS, glow, pose } from "./stoker-acts";
import { BONES, stokerParts } from "./stoker-body";

export { effects } from "./stoker-effects";

/** The Stoker, boss of the Night Train: an iron boiler on two legs, with a fire in its belly and a shovel. */
export const creature: Creature = {
  name: "stoker",
  height: 3.4,
  shadow: 1.3,
  bones: BONES,
  parts: stokerParts,
  acts: Object.fromEntries(Object.entries(ACTS).map(([name, { seconds, loops }]) => [name, { seconds, loops }])),
  pose,
  glow,
  // From the chimney down.
  burns: [3.4, 0],
};
/** What a shot does not meet as a body: arms, shovel, door, box and coals. */
export const loose = /arm|fore|hand|shovel|cyl|rod|coal|door|heat|box|plate|valve|flame|gleam/;
