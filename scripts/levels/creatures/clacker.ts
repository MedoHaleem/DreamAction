import type { Creature, Part } from "../../arena/creatures/rig";
import { pose } from "./clacker-acts";
import { tailcoat } from "./clacker-coat";
import { dummy } from "./clacker-dummy";
import { skull } from "./clacker-head";
import { mouth } from "./clacker-mouth";
import { bones, timing } from "./clacker-rig";
import type { Finish } from "./finish";
import { actsOf, lightOf } from "./terror-kit";

export { effects } from "./clacker-effects";

/** The Clack-Dummy: a tailcoat with nobody in it, and on its shoulders the one who does the talking. */

/** Every corner has a colour of its own, so none may run into another. The eyes shine by themselves and stay as they are. */
export const finish: Finish = { crease: (bone) => (/^(foot|coat|yoke|sleeve)/.test(bone) ? 74 : /^(torso|seat)/.test(bone) ? 50 : 62), melt: 0, hollow: 0.62, wear: 0.2, grain: 0.07, ground: 0.1, rim: 0.12, flat: /^eye/ };

function parts(): Part[] {
  const list: Part[] = [];
  tailcoat(list);
  dummy(list);
  skull(list);
  mouth(list);
  return list;
}

/** Seconds in which one act runs over into the next. The blow is one line with its warning and its rest, and needs next to none. */
const LEADS: Readonly<Record<string, number>> = { idle: 0.34, walk: 0.34, windup: 0.24, slap: 0.05, rest: 0.05, flinch: 0.15, stagger: 0.16, broken: 0.2, death: 0.3, rise: 0.05 };

export const loose = /^(sleeve|cuff|rod|arm|fore|palm|tips)/;
export const creature: Creature = {
  name: "clacker", height: 2.3, shadow: 0.7, bones, parts, acts: actsOf(timing), pose,
  blend: (act) => LEADS[act] ?? 0.2,
  glow: (act, t) => lightOf(timing, act, t),
};
