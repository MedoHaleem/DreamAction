import type { Foe } from "../../../src/levels/world";
import type { Bone, Creature, Part } from "../../arena/creatures/rig";
import type { Finish } from "./finish";
import { blend, type Own, pose, timing } from "./locket-acts";
import { braidBones, braidParts } from "./locket-braids";
import { caseParts, HINGE } from "./locket-case";
import { faceParts } from "./locket-face";
import { actsOf, lightOf } from "./terror-kit";

export { effects } from "./locket-effects";

/** The Hair-Locket: a brass locket on six braids of dead hair. Whoever is painted in it leans out of her picture when it strikes. */

const HIGH = 2.2;
const bones: Bone[] = [
  { name: "case", at: [0, 1, 0] }, { name: "ring", parent: "case", at: [0, 1.94, 0] }, { name: "lid", parent: "case", at: HINGE }, { name: "face", parent: "case", at: [0.02, 1.16, 0.05] },
  ...braidBones,
];
function parts(): Part[] {
  const list: Part[] = [];
  caseParts(list);
  faceParts(list);
  braidParts(list);
  return list;
}

/** Brass keeps its bevels sharp, hair runs round. */
export const finish: Finish = { crease: (bone) => (bone.startsWith("braid") ? 100 : bone === "ring" ? 75 : 42), hollow: 0.6, around: 0.2, wear: 0.2, grain: 0.08, ground: 0.12, rim: 0.09 };
export const loose = /^(braid|ring)/;

/** How far each has turned in all, so that its feet step round with it, and how hard it draws at one it keeps. */
const turned = new WeakMap<object, { heading: number } & Own>();
export function tells(foe: Foe): Own {
  const last = turned.get(foe) ?? { heading: foe.heading, spun: 0, draws: 0 };
  const by = Math.abs(Math.atan2(Math.sin(foe.heading - last.heading), Math.cos(foe.heading - last.heading)));
  const keeps = (foe.own as { holds?: number | null }).holds != null;
  const now = { heading: foe.heading, spun: last.spun + by, draws: Math.max(0, Math.min(1, last.draws + (keeps ? 0.04 : -0.04))) };
  turned.set(foe, now);
  return now;
}
export const creature: Creature = { name: "locket", height: HIGH, shadow: 0.85, bones, parts, acts: actsOf(timing), pose, blend, glow: (act, t) => lightOf(timing, act, t) };
