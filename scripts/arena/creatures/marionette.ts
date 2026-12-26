import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { ATTACKS } from "../../../src/arena/marionette-acts";
import { ACTS, cutAt, goneAt, postureAt, wakeAt } from "./marionette-acts";
import { take } from "./marionette-rig";
import { BONES, marionetteParts, PALM } from "./marionette-shape";
import { tornAt, wear, wornAt } from "./marionette-wear";
import { type Creature, type Moment, type Rig, Rig as Bones, smooth, strike, through } from "./rig";

/**
 * The Marionette, the boss: a puppet of porcelain, wood and silver on red strings. Its shape is in `marionette-shape.ts`,
 * how it hangs in `marionette-rig.ts`, what it does in `marionette-acts.ts`, by the seconds of the rules, and how it
 * breaks down with each part of the fight in `marionette-wear.ts`.
 */
export const marionette: Creature = {
  name: "marionette",
  height: 4,
  shadow: 0.8,
  bones: BONES,
  parts: marionetteParts,
  acts: Object.fromEntries(Object.entries(ACTS).map(([name, { seconds, loops }]) => [name, { seconds, loops }])),
  // From the feet up: the light in its head goes last.
  burns: [0, 4],
  rim: 1,
  pose(rig, act, t, moment) {
    const worn = wornAt(moment);
    const posture = postureAt(act, t, moment, (p, name, at, seconds) => wear(p, name, at, seconds, worn, moment));
    take(rig, posture, moment.time, tornAt(worn, cutAt(moment.act, moment.t)), wakeAt(act, t, moment));
  },
  glow(act, t, moment) {
    const { time } = moment;
    const worn = wornAt(moment);
    const beat = 0.5 + 0.5 * Math.sin(time * 2.6);
    const weak = act === "slump" ? through([[0, 1], [0.6, 1.7], [2.1, 1.7], [3, 1]], t) + 0.35 * beat : act === "death" ? through([[0, 1.8], [1.6, 1.4], [1.85, 0.7], [2, 1.5], [2.25, 0.5], [2.4, 1.1], [2.85, 0]], t) : 0.95 + 0.2 * beat;
    return { weak, threat: threatOf(act, t, time), gone: act === "death" ? goneAt(t) : 0, cracks: worn * (1 + 0.05 * Math.sin(time * 5) + 0.04 * Math.sin(time * 23)) };
  },
};

/** Its eyes, its fingertips and the cords in its arms: they burn up before a blow and are dark after it. */
function threatOf(act: string, t: number, time: number): number {
  const shiver = 0.2 * Math.sin(time * 40);
  const until = (blow: number, over: number): number => 0.5 + 1.5 * smooth(0.1, blow, t) * (1 - smooth(over, over + 0.4, t)) + (t > blow - 0.3 && t < over ? shiver : 0);
  const { sweep, drop, hand, strings, snare, whirl } = ATTACKS;
  switch (act) {
    case "sweep": return until(sweep.blow[0], sweep.blow[1]);
    case "drop": return until(drop.up, drop.lands + 0.1);
    case "hand": return until(hand.out[0], hand.back[1]);
    case "strings": return until(strings.marks[0], strings.marks[2] + strings.falls);
    case "snare": return until(snare.throws, snare.throws + 0.4);
    case "whirl": return until(whirl.spins[0], whirl.spins[1]);
    case "slump": return through([[0, 0.6], [0.3, 0], [2.3, 0], [2.8, 0.6]], t);
    case "rise": return through([[2.4, 0], [2.8, 1.6], [3, 0.6]], t);
    case "death": return 0.6 * (1 - smooth(0.2, 1, t));
    default: return 0.5;
  }
}

const rig: Rig = new Bones(BONES);
/** Where its left palm is, in its own metres: the noose hangs from there. */
export function leftPalm(moment: Moment): Vec3 {
  strike(marionette, rig, moment);
  return rig.point("handL", PALM);
}
