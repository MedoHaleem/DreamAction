import type { Creature } from "../../arena/creatures/rig";
import type { Finish } from "./finish";
import { blend, pose, timing } from "./mourner-acts";
import { bones, parts } from "./mourner-shape";
import { actsOf, lightOf } from "./terror-kit";

/** The Bell-Shroud: a wet pall that walks with nobody in it. Its head hangs over on one shoulder, and a bell tolls where its heart would be. */

const HIGH = 2.6;

export const loose = /^(train|tail|side|fold|arm|cuff|rag|chain|bell|clapper)/;
/** Wet black cloth: the moon only grazes it. The rest of its coat is laid on in `sewn`. */
export const finish: Finish = { rim: 0.2 };
export const creature: Creature = {
  name: "mourner", height: HIGH, shadow: 0.6, bones, parts, acts: actsOf(timing),
  pose, blend,
  // A fire behind bronze ribs: brighter than this it would turn from amber to yellow.
  glow(act, t, { time }) {
    const light = lightOf(timing, act, t);
    return { ...light, weak: Math.min(1.05, 0.42 + 0.4 * light.weak) * (light.gone ? 1 - light.gone : 1) * (0.95 + 0.05 * Math.sin(time * 13) * Math.sin(time * 7.3)) };
  },
  burns: [HIGH, 0],
};

export { effects } from "./mourner-effects";
