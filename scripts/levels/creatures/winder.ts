// The list goes first: a foe that is loaded before the list of all foes finds it half made.
import "../../../src/levels/foes";
import { WINDER } from "../../../src/levels/foes/winder";
import { type Creature, lerp, smooth, through } from "../../arena/creatures/rig";
import { ACTS, gearsAt, postureAt } from "./winder-acts";
import { take } from "./winder-rig";
import { BONES, winderParts } from "./winder-shape";

export { effects } from "./winder-effects";

/** His arms are thin and always moving, and his key is met by itself: none of them counts as his body. */
export const loose = /arm|hand|key|coil/;

/** The Winder, a clockwork swordsman. What drives him is in `src/levels/foes/winder.ts`, how he moves in `winder-acts.ts`. */
export const creature: Creature = {
  name: "winder",
  height: 2.1,
  shadow: 0.5,
  bones: BONES,
  parts: winderParts,
  acts: Object.fromEntries(Object.entries(ACTS).map(([name, { seconds, loops }]) => [name, { seconds, loops }])),
  burns: [0, 2.1],
  pose: (rig, act, t, moment) => take(rig, postureAt(act, t, moment), { gears: gearsAt(act, t, moment.time) }),
  glow(act, t, { time, seed }) {
    const beat = 0.5 + 0.5 * Math.sin(time * 6 + seed * 1.9);
    const [, second, third] = WINDER.slower;
    const warns = (slow: number): number => through([[0, 0.9], [0.25, 1.3], [0.42, 2.4], [0.6, 2.6]], t / slow) + (t / slow > 0.42 ? 0.3 * Math.sin(time * 46) : 0);
    const burns = act === "windup" ? warns(1) : act === "draw" ? warns(second) : act === "coil" ? warns(third)
      : act === "thrust" || act === "cut" || act === "back" ? 2.6 - 1.7 * smooth(0.16, 0.34, t)
        : act === "stop" ? through([[0, 0.8], [0.12, 0.5], [0.4, 0.45], [0.5, 0.22], [0.8, 0.2]], t) : act === "turn" ? 0.2
          : act === "wind" ? 0.2 + 0.9 * smooth(0.3, 1.85, t) : act === "ready" ? 1.1 + 1.2 * smooth(0, 0.2, t) * (1 - smooth(0.3, 0.5, t))
            : act === "wild" ? 1.6 + smooth(0, 0.4, t) + 0.4 * Math.sin(time * 40) : act === "daze" ? through([[0, 1.4], [0.3, 0.25], [1, 0.25], [1.4, 0.8]], t)
              : act === "tired" || act === "trudge" ? 0.7 : act === "death" ? through([[0, 1.4], [0.75, 2.4], [0.9, 0.3], [1.3, 0]], t) : act === "rise" ? smooth(0.7, 1.2, t) : 0.95;
    // Brighter than this, ember turns to amber, and amber is where to shoot.
    const threat = 1.05 * (1 - Math.exp(-1.1 * burns));
    // His key says when: hardly alight while he can keep it behind him, and aglow as soon as he is down.
    const DIM = 0.38;
    const weak = act === "stop" ? lerp(DIM, 1 + 0.18 * beat, smooth(0.1, 0.5, t)) : act === "turn" ? 1 + 0.18 * beat : act === "wind" ? 1.12 + 0.2 * Math.sin(time * 9) : act === "ready" ? lerp(1.1, DIM, smooth(0, 0.4, t))
      : act === "wild" ? 1.25 : act === "daze" ? lerp(1.2, DIM, smooth(1, 1.5, t)) : act === "death" ? 1.25 * (1 - smooth(1, 1.7, t)) : act === "stagger" ? lerp(1.15, DIM, smooth(0.5, 0.9, t)) : DIM;
    return { weak, threat, gone: act === "death" ? smooth(1.15, 1.9, t) : 0 };
  },
};
