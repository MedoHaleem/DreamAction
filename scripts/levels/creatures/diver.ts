import "../../../src/levels/foes";
import type { Diver } from "../../../src/levels/foes/diver";
import type { Foe } from "../../../src/levels/world";
import type { Creature } from "../../arena/creatures/rig";
import { ACTS, blend, glow, pose, type Told } from "./diver-acts";
import { BONES } from "./diver-rig";
import { diverParts } from "./diver-shape";
import { finished } from "./finish";

/** The Diver: wet canvas, brass and lead, with one lit window, and a hook on a rope that is only sometimes in his hand. */
export const creature: Creature = finished(
  { name: "diver", height: 2.3, shadow: 0.62, bones: BONES, parts: diverParts, acts: ACTS, pose, glow, blend },
  { crease: (bone) => (/foot|hook/.test(bone) ? 48 : 60), melt: 0.4, hollow: 0.6, around: 0.3, wear: 0.34, ground: 0.14, rim: 0.36 },
);
export const tells = ({ own }: Foe<Diver>): Told => ({ out: own.hook !== null, holds: own.grabbed });
/** The hook, what grows on him and the torn hose stop no shot. */
export const loose = /hook|line|coil|weed|hose/;
export { effects } from "./diver-effects";
