import type { Bone, Creature, Part } from "../../arena/creatures/rig";
import { armBones, arms } from "./crone-arms";
import { body } from "./crone-body";
import { chair } from "./crone-chair";
import { timing } from "./crone-effects";
import { head, headBones } from "./crone-face";
import { HEART } from "./crone-kit";
import { pose } from "./crone-moves";
import type { Finish } from "./finish";
import { actsOf, lightOf, SIDES } from "./terror-kit";

export { effects } from "./crone-effects";
export { tells } from "./crone-gait";

/** The Needle-Crone: wound into her rocking chair with yarn for so long that nobody can tell where she ends. She never leaves it; it comes along. */

const bones: Bone[] = [
  { name: "chair", at: [0, 0, 0] }, { name: "lap", parent: "chair", at: [0, 0.75, -0.06] }, { name: "skein", parent: "lap", at: [0, 0.72, -0.03] }, { name: "chest", parent: "lap", at: [0, 1.06, -0.16] }, { name: "heart", parent: "chest", at: HEART },
  ...headBones, ...SIDES.map((s): Bone => ({ name: `rib${s}`, parent: "chest", at: [s * 0.03, 1.36, -0.26] })), ...armBones(),
];

function parts(): Part[] {
  const list: Part[] = [];
  chair(list);
  body(list);
  head(list);
  arms(list);
  return list;
}

/** Yarn is soft, but her face and hands keep clear planes; wood shows its edges. */
export const finish: Finish = { crease: (bone) => (/^(head|jaw|hand)/.test(bone) ? 34 : bone === "chair" ? 40 : 56), melt: 0, hollow: 0.66, around: 0.3, wear: 0.4, grain: 0.1, ground: 0.1, rim: 0.1 };
export const loose = /^(arm|fore|hand|digit|needle|hair|tail)/;
export const creature: Creature = {
  name: "crone", height: 2.1, shadow: 0.75, bones, parts, acts: actsOf(timing), pose,
  glow: (act, t) => lightOf(timing, act, t),
  // Warning, thrust and rest are one movement, so they need none; whatever a hit begins needs time, because her arms are long.
  blend: (act) => (act === "skewer" ? 0.08 : act === "rest" ? 0.12 : /^(flinch|stagger)$/.test(act) ? 0.2 : /^(broken|death|windup)$/.test(act) ? 0.26 : 0.34),
};
