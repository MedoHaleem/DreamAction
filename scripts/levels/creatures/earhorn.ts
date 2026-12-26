import type { Foe } from "../../../src/levels/world";
import { type Creature, type Part } from "../../arena/creatures/rig";
import { robe, sleeves, tail } from "./earhorn-cloth";
import { horn } from "./earhorn-horn";
import { cane, hands, legs } from "./earhorn-limbs";
import { pose, type Told } from "./earhorn-moves";
import { letDown } from "./earhorn-rags";
import { bones, HIGH, timing } from "./earhorn-rig";
import { shawl } from "./earhorn-shawl";
import type { Finish } from "./finish";
import { actsOf, lightOf } from "./terror-kit";

export { effects } from "./earhorn-effects";

/** The Eavesdropper: a stooped old coat, and where a head should be, the horn of a gramophone. It turns towards whatever makes a sound. */

function parts(): Part[] {
  const list: Part[] = [];
  for (const build of [shawl, robe, tail]) build(list);
  letDown(list);
  for (const build of [sleeves, horn, hands, legs, cane]) build(list);
  return list;
}

export const tells = (foe: Foe): Told => ({ heard: (foe.own as Partial<Told> | undefined)?.heard ?? 0 });
/** Cloth folds softly but keeps the ridges of its folds; brass keeps its seams. Every corner has its colour already. */
export const finish: Finish = { crease: (bone) => (/^(horn|wax)/.test(bone) ? 58 : /^(hand|finger|foot|shin|fore)/.test(bone) ? 78 : 42), melt: 0, hollow: 0.6, around: 0.3, wear: 0.26, grain: 0.12, ground: 0.14, rim: 0.06 };
export const loose = /^(arm|fore|cuff|hand|finger|tip|cane|tail)/;
export const creature: Creature = {
  name: "earhorn", height: HIGH, shadow: 0.55, bones, parts, acts: actsOf(timing), pose,
  // Broken out of its song it has a hand at its horn and must first bring it down; else it leads over as they all do.
  blend: (act, before) => (act === "broken" ? (/^(windup|play|rest)$/.test(before) ? 0.24 : 0.12) : act === "rest" ? 0.2 : act === "windup" ? 0.2 : /^(flinch|stagger|death)$/.test(act) ? 0.11 : /^(idle|walk)$/.test(act) ? 0.34 : 0.08),
  glow: (act, t, { own }) => { const light = lightOf(timing, act, t); return { ...light, weak: light.weak + 0.4 * ((own as Told | undefined)?.heard ?? 0) * (1 - light.gone) }; },
};
