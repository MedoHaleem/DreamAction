import { type Creature, lerp, smooth } from "../../arena/creatures/rig";
import { actsOf, lightOf } from "./terror-kit";
import { pictureOf, timing } from "./warder-acts";
import { bones } from "./warder-bones";
import { bulbAt, HIDDEN } from "./warder-limbs";
import { hang, leadsOver, stands } from "./warder-cloth";
import type { Finish } from "./finish";
import { type Joint, placeOf } from "./warder-pictures";
import { parts } from "./warder-shape";

/** The Night-Nurse: her neck hangs over to one side, her face lies the wrong way up in its wimple, and she moves in pictures, six to the second. */

const TURNED: readonly Joint[] = ["chest", "neck", "head", "arm1", "fore1", "hand1", "arm-1", "fore-1", "hand-1"];

/** Cloth and bone keep the broad planes they are painted with; china, neck and glass are smooth. */
export const finish: Finish = { crease: (bone) => (bone === "head" ? 84 : bone === "gown" ? 48 : /^(hips|arm|chest|nape|veil)/.test(bone) ? 30 : /^(head|neck|vial)/.test(bone) ? 68 : 46), wear: 0.42, hollow: 0.68, grain: 0.12, rim: 0.22 };
export const loose = /^(arm|fore|hand|veil|cuff)/;
export const creature: Creature = {
  name: "warder", height: 2.5, shadow: 0.45, bones: [...bones, { name: "mercury", parent: "hand-1", at: bulbAt }], parts, acts: actsOf(timing),
  pose(rig, act, t, moment) {
    const now = pictureOf(act, t, moment);
    const at = (joint: Joint, n: number): number => now[placeOf(joint) + n]!;
    // Turning and speeding up are not hers to cut up into pictures: she is carried, and leans.
    const [turning, surge] = [moment.turning ?? 0, moment.surge?.ahead ?? 0];
    rig.move("hips", at("hips", 0), at("hips", 1), at("hips", 2));
    rig.turn("hips", at("hips", 3) + 0.012 * surge, at("hips", 4), at("hips", 5) - 0.02 * turning);
    rig.turn("nape", at("nape", 0), at("nape", 1) + 0.03 * turning, at("nape", 2));
    for (const joint of TURNED) rig.turn(joint, at(joint, 0), at(joint, 1), at(joint, 2));
    stands(rig, now, Math.min(0, at("hips", 1) + 0.85));
    hang(rig, moment);
    // Without a threat the ember lies hidden, and the dull quicksilver in the glass is what one sees.
    rig.size("mercury", lerp(1, 1 / HIDDEN, smooth(0, 0.12, lightOf(timing, act, t).threat)));
  },
  blend: leadsOver,
  glow: (act, t) => lightOf(timing, act, t),
};

export { effects } from "./warder-effects";
