import { FORMALIN } from "../../../src/levels/foes/formalin";
import type { Foe } from "../../../src/levels/world";
import { type Creature, type Part, smooth } from "../../arena/creatures/rig";
import type { Finish } from "./finish";
import { pose } from "./formalin-acts";
import { ampoules, bubbles, jars } from "./formalin-glass";
import { flame, iron, limbs } from "./formalin-iron";
import { bones, HIGH, timing } from "./formalin-rig";
import { sleepers } from "./formalin-sleepers";
import { actsOf, lightOf } from "./terror-kit";
import { ease } from "./motion";

/** The Formalin-Totem: three jars one upon the other, and in each somebody who has not quite gone. The flame below keeps them awake. */

function parts(): Part[] {
  const list: Part[] = [];
  iron(list);
  limbs(list);
  sleepers(list);
  jars(list);
  bubbles(list);
  flame(list);
  ampoules(list);
  return list.filter(({ mesh }) => mesh.data.length > 0);
}

export { effects } from "./formalin-effects";
export const loose = /^(leg|shin|cork|shard|limb|tip|tail|tide|bubbles|ampoule)/;
export const finish: Finish = { crease: 64, hollow: 0.55, around: 0.16, wear: 0.28, grain: 0.12, ground: 0.1, rim: 0.1, flat: /^flame/ };
export const tells = (foe: Foe): { jars: number } => ({ jars: foe.own?.jars ?? 0 });
export const creature: Creature = {
  name: "formalin", height: HIGH, shadow: 0.65, bones, parts, acts: actsOf(timing), pose,
  // As long as its own weight takes to change its mind; the blow and the answer to a hit do not wait.
  blend: (act) => (act === "pour" ? 0.02 : act === "flinch" ? 0.07 : act === "stagger" || act === "death" ? 0.12 : act === "broken" ? 0.14 : act === "windup" ? 0.16 : 0.26),
  glow(act, t, { time, seed }) {
    const light = lightOf(timing, act, t);
    const gone = act === "death" ? smooth(0.72, 1.28, t) : 0;
    // How bright the murk is, for all that is painted on the glass: 1 is dim, 2 as bright as the flame can make it.
    const flares = act === "windup" ? ease(0.45, 0.8, t) : act === "pour" ? 1 - ease(0.1, 0.4, t) : act === "broken" ? ease(0, 0.2, t) * (1 - ease(FORMALIN.broken - 0.5, FORMALIN.broken, t)) : 0;
    const cracks = 1.36 + 0.02 * Math.sin(time * 9 + seed) + 0.26 * flares - (act === "death" ? 0.34 * ease(0.45, 0.8, t) : 0);
    return { ...light, weak: act === "broken" ? Math.max(light.weak, 1.3 * (1 - smooth(0, 0.3, FORMALIN.broken - t))) : light.weak, gone, cracks };
  },
};
