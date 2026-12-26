import { type Bone, type Creature, type Part } from "../../arena/creatures/rig";
import type { Finish } from "./finish";
import { actsOf, lightOf, SIDES } from "./terror-kit";
import { timing } from "./wheezer-acts";
import { ELBOW, FOOT, HIP, KNEE, limbs, SHOULDER, TIP } from "./wheezer-limbs";
import { pose } from "./wheezer-moves";
import { LINKS, TAP, trunk, VALVE } from "./wheezer-shape";
import { HINGE, skull } from "./wheezer-skull";

export { effects } from "./wheezer-effects";

/** Mouth-Bellows: an iron lung that has got up, with a skull pushed out of its porthole, hanging between two crutches of brass pipe. */

const bones: Bone[] = [
  { name: "hips", at: [0, 0.9, -0.1] }, { name: "guard", parent: "hips", at: VALVE }, { name: "chest", parent: "hips", at: [0, 1.06, -0.24] },
  { name: "cage", parent: "chest", at: [0, 1.36, -0.16] }, { name: "bellows", parent: "chest", at: [0, 1.46, -0.06] }, { name: "tap", parent: "chest", at: TAP.at },
  { name: "neck", parent: "chest", at: [0, 1.68, 0.2] }, { name: "skull", parent: "neck", at: [-0.2, 1.7, 0.46] }, { name: "jaw", parent: "skull", at: HINGE },
];
LINKS.forEach(([x, y, z], i) => bones.push({ name: `chain${i}`, parent: i ? `chain${i - 1}` : "hips", at: [-x, y, z] }));
/** Boots and crutches stand on the floor by themselves; the limbs reach for them. */
for (const s of SIDES) bones.push(
  { name: `boot${s}`, at: FOOT(s) }, { name: `thigh${s}`, parent: "hips", at: HIP(s) }, { name: `shin${s}`, parent: `thigh${s}`, at: KNEE(s) },
  { name: `crutch${s}`, at: TIP(s) }, { name: `pad${s}`, parent: "chest", at: SHOULDER(s) }, { name: `arm${s}`, parent: "chest", at: SHOULDER(s) }, { name: `fore${s}`, parent: `arm${s}`, at: ELBOW(s) },
);

function parts(): Part[] {
  const list: Part[] = [];
  trunk(list);
  skull(list);
  limbs(list);
  return list;
}

/** Iron, brass and bone are planes with hard edges; the shoulder caps are round, and leather flows but for its sharpest folds. */
const HARD = /^(chest|cage|hips|tap|guard|shin|boot|chain|skull|jaw|neck)/;
export const finish: Finish = { crease: (bone) => (HARD.test(bone) ? 34 : /^pad/.test(bone) ? 40 : 62), melt: 0, hollow: 0.8, around: 0.24, wear: 0.42, grain: 0.14, ground: 0.12, rim: 0.09 };
export const loose = /^(arm|fore|crutch|neck|pad|chain)/;
export const creature: Creature = {
  name: "wheezer", height: 2.1, shadow: 0.7, bones, parts, acts: actsOf(timing), pose,
  glow: (act, t) => lightOf(timing, act, t),
};
