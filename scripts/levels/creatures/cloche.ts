import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Bone, Creature, Part } from "../../arena/creatures/rig";
import { blend, pose, timing } from "./cloche-acts";
import { dish, fire, FIRE, TONGUES } from "./cloche-dish";
import { HINGE, lid, NECK } from "./cloche-dome";
import { legBones, limbs } from "./cloche-legs";
import type { Finish } from "./finish";
import { actsOf, lightOf } from "./terror-kit";

export { effects } from "./cloche-effects";

/**
 * The Silver-Cloche: a serving dish that goes on its own cutlery. What is kept warm under the lid is its throat. Its parts are in
 * `cloche-dome.ts`, `-chasing`, `-teeth`, `-dish` and `-legs`, its silver in `-paint`, its movements in `-acts`, what it throws in `-effects`.
 */

const HIGH = 0.95;
const at = (a: number, r: number, y: number): Vec3 => [Math.sin(a) * r, y, Math.cos(a) * r + FIRE];
const bones: Bone[] = [
  { name: "body", at: [0, 0.4, 0] }, { name: "dome", parent: "body", at: HINGE }, { name: "grip", parent: "dome", at: NECK }, { name: "burner", parent: "body", at: [0, 0.41, FIRE] },
  { name: "heart", parent: "burner", at: at(0, 0, 0.422) }, ...TONGUES.map(({ bone, a, r }): Bone => ({ name: bone, parent: "burner", at: at(a, r, 0.432) })), ...legBones,
];
function parts(): Part[] {
  const list: Part[] = [];
  lid(list, dish(list));
  fire(list);
  limbs(list);
  return list;
}

export const finish: Finish = { rim: 0.3 };
export const loose = /^(leg|shin|grip)/;
export const creature: Creature = {
  name: "cloche", height: HIGH, shadow: 0.5, bones, parts, acts: { ...actsOf(timing), spit: { seconds: timing.tune.lunge, loops: false } },
  pose, blend,
  glow: (act, t) => {
    const light = lightOf(timing, act === "spit" ? "snap" : act, t);
    // Overheated: as bright as in the warning, for it can be hit all the while.
    return act === "broken" ? { ...light, weak: 1.7 + 0.2 * Math.sin(t * 23) } : light;
  },
};

