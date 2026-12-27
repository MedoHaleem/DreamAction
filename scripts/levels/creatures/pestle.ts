// The list goes first: a foe that is loaded before the list of all foes finds it half made.
import "../../../src/levels/foes";
import { type Mortar, PESTLE } from "../../../src/levels/foes/pestle";
import type { Foe } from "../../../src/levels/world";
import { type Creature, lerp, smooth, through } from "../../arena/creatures/rig";
import { finished } from "./finish";
import { ACTS, DIES, pose, type Told } from "./pestle-acts";
import { bones, HIGH } from "./pestle-rig";
import { parts } from "./pestle-shape";

/** The Pestle: an apothecary's mortar that has got up on its lion feet. Its rules: `src/levels/foes/pestle.ts`. */

export { effects } from "./pestle-effects";
/** Its arms and what they carry are thin and always moving: only the bowl, its powder and its feet count as its body. */
export const loose = /^(arm|fore|sleeve|rod|hand|pestle)/;
export const tells = ({ own }: Foe<Mortar>, _: unknown, k: number): Told => ({ hopped: own.trod - (1 - k) * own.step, powder: lerp(0.3, 1, smooth(PESTLE.spill.back * 0.5, PESTLE.spill.back, own.spilt)) });

const { stamp, grind, broken, sneezes } = PESTLE;
export const creature: Creature = finished({
  name: "pestle", height: HIGH, shadow: 0.85, bones, parts, acts: ACTS, pose,
  // As long as so much stone takes to change its mind; blows and the answer to a hit do not wait.
  blend: (act) => (act === "stamp" || act === "puff" ? 0.03 : act === "flinch" ? 0.07 : act === "broken" ? 0.08 : act === "stagger" || act === "death" ? 0.12 : act === "idle" || act === "hop" ? 0.24 : 0.18),
  glow(act, t, { time, seed }) {
    const calm = 0.8 + 0.06 * Math.sin(time * 2.3 + seed);
    const wide = 2 + 0.2 * Math.sin(time * 17);
    const weak = act === "grind" ? lerp(calm, wide, smooth(grind.opens - 0.15, grind.opens + 0.08, t)) : act === "puff" ? lerp(wide, calm, smooth(0.16, 0.34, t))
      : act === "broken" ? through([[0, 2.4], [0.1, 1.2], [0.8, 1.7], [sneezes, 1.7], [1.3, 1.35], [broken - 0.3, 1.3], [broken, 0.85]], t) : act === "rest" ? 1.1 : calm;
    const threat = act === "windup" ? 1.9 * smooth(0.25, stamp.warn, t) : act === "stamp" ? 2 * (1 - smooth(stamp.hits + 0.04, stamp.hits + 0.25, t)) : 0;
    const gone = act === "death" ? smooth(DIES.burns, DIES.seconds, t) : 0;
    return { weak: weak * (1 - gone), threat, gone };
  },
}, { crease: (bone) => (/^(bowl|heap|pestle)$/.test(bone) ? 12 : 34), melt: 0.2, hollow: 0.5, around: 0.3, wear: 0.3, grain: 0.07, ground: 0.12, rim: 0.22 });
