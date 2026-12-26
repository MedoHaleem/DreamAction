import type { Creature, Moment } from "../../arena/creatures/rig";
import { ACTS, plainOf, postureAt, rolls, shineAt } from "./bell-acts";
import { ballAt } from "../../../src/levels/foes/bell";

export { effects } from "./bell-effects";
import { limbsAt } from "./bell-meet";
import { LAG, PAST, take } from "./bell-rig";
import { bellParts, BONES, SPLIT } from "./bell-shape";

/** The Toll: a church bell with a face of its own, on the arms and legs of a gargoyle. */
export const creature: Creature = {
  name: "bell", height: 4.2, shadow: 1.5, bones: BONES, parts: bellParts,
  acts: Object.fromEntries(Object.entries(ACTS).map(([name, { seconds, loops }]) => [name, { seconds, loops }])),
  // From the yoke down.
  burns: [4.2, 0],
  pose(rig, act, t, moment) {
    const at = (ago: number): Moment => ({ ...moment, t: t - ago, time: moment.time - ago, way: moment.way - moment.speed.ahead * ago });
    const past = Array.from({ length: PAST }, (_, i) => (i + 1) * LAG).map((ago) => postureAt(act, t - ago, at(ago)));
    const { name, worn } = plainOf(act, t);
    take(rig, postureAt(act, t, moment), past, moment, name === "clapper" ? ballAt(t) : null, worn, name === "death" ? rolls(t) : null);
    const limbs = limbsAt(act, t);
    if (!limbs) return;
    for (const bone of ["seal", "gap"] as const) {
      const out = 1 + limbs[bone] * (1 / SPLIT.hidden - 1);
      rig.size(bone, out, 1, out);
    }
    for (const [i, side] of (["L", "R"] as const).entries()) rig.size(`arm${side}`, Math.max(0.001, limbs.arms[i]!)).size(`thigh${side}`, Math.max(0.001, limbs.legs));
  },
  glow: (act, t, { time, seed }) => shineAt(act, t, time, seed),
};
/** What a shot does not meet as a body. */
export const loose = /piece|seal|gap|arm|stub|fore|fist|grip|cord|tassel|ball|hot|line|clapper/;
/** It comes down on him from above. */
export const leaps = true;
