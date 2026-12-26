// The list goes first: a foe that is loaded before the list of all foes finds it half made.
import "../../../src/levels/foes";
import { type Creature, lerp, smooth, through } from "../../arena/creatures/rig";
import { ACTS, DIES, postureAt, take } from "./tin_hussar-acts";
import { BONES, hussarParts } from "./tin_hussar-shape";

export { effects } from "./tin_hussar-effects";

/** His arms, musket and plume are thin and always moving, and his key is met by itself: none of them counts as his body. */
export const loose = /arm|fore|gun|cork|stick|plume|key/;

/** The Tin Hussar, a drummer-soldier of painted lead. What drives him is in `src/levels/foes/tin_hussar.ts`, how he moves in `tin_hussar-acts.ts`. */
export const creature: Creature = {
  name: "tin_hussar",
  height: 1.95,
  shadow: 0.45,
  bones: BONES,
  parts: hussarParts,
  acts: ACTS,
  burns: [0, 1.95],
  pose: (rig, act, t, moment) => take(rig, postureAt(act, t, moment)),
  glow(act, t, { time, seed }) {
    const beat = 0.5 + 0.5 * Math.sin(time * 6 + seed * 1.9);
    const burns = act === "aim" ? through([[0, 0.9], [0.42, 1.5], [0.6, 2.5], [0.85, 2.8]], t) : act === "windup" ? through([[0, 0.9], [0.26, 1.6], [0.5, 2.5], [0.72, 2.8]], t)
      : act === "shoot" ? 2.6 - 1.8 * smooth(0.05, 0.3, t) : act === "charge" ? 2.6 : act === "skid" ? 2.4 - 2.1 * smooth(0, 0.3, t) : act === "wind" ? lerp(0.25, 0.9, smooth(1.5, 1.75, t))
        : act === "frozen" ? 0.05 : act === "wakes" ? through([[0, 0.05], [0.42, 0.05], [0.5, 2.2], [0.95, 0.9]], t) : act === "rise" ? 0.9 * smooth(0.9, 1.15, t)
          : act === "whirl" || act === "daze" || act === "reload" ? 0.5 : act === "death" ? through([[0, 1.6], [0.35, 0.1], [2, 0]], t) : 0.9;
    // Brighter than this, ember turns to amber, and amber is where to shoot.
    const threat = 1.05 * (1 - Math.exp(-1.1 * burns));
    // The key says when: dim while he can keep it behind him, aglow while it winds him.
    const DIM = 0.32;
    const weak = act === "wind" ? 1.15 + 0.22 * Math.sin(time * 9) : act === "skid" ? lerp(DIM, 1.1, smooth(0.1, 0.35, t)) : act === "whirl" ? 1.3 : act === "daze" ? lerp(1.2, DIM, smooth(0.75, 1.1, t))
      : act === "stagger" ? lerp(1.2, DIM, smooth(0.5, 0.85, t)) : act === "death" ? 1.2 * (1 - smooth(0.2, 0.5, t)) : act === "frozen" ? 0.35 + 0.1 * beat : DIM + 0.08 * beat;
    return { weak, threat, gone: act === "death" ? smooth(DIES.burns, 2, t) : 0 };
  },
};
