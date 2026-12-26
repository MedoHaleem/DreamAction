// First, or the rules of one nightmare would be asked for before the list of all is there.
import "../../../src/levels/foes";
import { BARS, BREAKS, DEATH, GASP, RISE, STAGGER, STOMP } from "../../../src/levels/foes/sleeper";
import { LULLABY, POUNCE, SCISSOR, UNDER } from "../../../src/levels/foes/sleeper-under";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { KEPT, SLEPT } from "../../../src/levels/meets/shuttered";
import { BLEND, type Creature, type Glow, type Part, type Rig, smooth, through } from "../../arena/creatures/rig";
import { BED_ACTS, poseBed, poseUnder, UNDER_ACTS } from "./shuttered-sleeper-moves";
import { BED_BONES, parts, skin, UNDER_BONES } from "./shuttered-sleeper-skin";
export { effects } from "./shuttered-sleeper-effects";

const [BED, UNDERNEATH] = [BED_BONES[0]!, UNDER_BONES[0]!];
const [HEART, LANTERN]: [Vec3, Vec3] = [[0, 3, 1.45], [0, 1.35, 0.55]];
/** The form that it does not have is no larger than a crumb, in the heart of the one that it has. */
function hide(rig: Rig, root: string, at: Vec3, [x, y, z]: readonly number[]): void {
  rig.size(root, 1e-4).move(root, x! - at[0], y! - at[1], z! - at[2]);
}
const REST = 0.12;

let made: Part[] | undefined;
/** The Kept Bed, and what slept under it. */
export const creature: Creature = {
  name: "sleeper",
  height: 4.8,
  shadow: 1.7,
  bones: [...BED_BONES, ...UNDER_BONES],
  rim: 0.3,
  skin,
  parts: () => (made ??= parts([...BED_BONES, ...UNDER_BONES])),
  acts: Object.fromEntries(Object.entries({ ...BED_ACTS, ...UNDER_ACTS }).map(([name, { seconds, loops }]) => [name, { seconds, loops }])),
  burns: [0, 2.7],
  // Between its two bodies nothing leads over: there is a wreck between them.
  blend: (act, before) => (act in UNDER_ACTS !== before in UNDER_ACTS ? 0 : act.endsWith("wakes") || before.endsWith("wakes") ? 0.3 : act.startsWith("under") ? 0.16 : BLEND),
  pose(rig, act, t, moment) {
    if (act in UNDER_ACTS) {
      poseUnder(rig, act, t, moment);
      hide(rig, BED.name, BED.at, rig.point("lamp", LANTERN));
      return;
    }
    poseBed(rig, act, t, moment);
    hide(rig, UNDERNEATH.name, UNDERNEATH.at, rig.point("heart", HEART));
  },
  glow(act, t, { time, seed }): Glow {
    // A beat like that of somebody who sleeps.
    const beat = Math.max(0, Math.sin(time * 4.2 + seed)) ** 4;
    const open = (from: number, ends: number): number => 1.1 + 0.8 * smooth(from, from + 0.25, t) * (1 - smooth(ends - 0.5, ends, t)) + 0.25 * beat;
    const heat = (hits: number): number => REST + 1.6 * smooth(hits - 0.5, hits, t) * (1 - smooth(hits, hits + 0.4, t));
    switch (act) {
      // Before it wakes it is a bed, and only what lies behind the bars gives it away.
      case "rise": return { weak: through([[0, 0.25], [0.6, 0.6], [1.75, 2.4], [RISE, 1.1]], t), threat: REST, gone: 0 };
      case "stagger": case "under-stagger": return { weak: 1.9 + 0.5 * beat - 0.7 * smooth((act === "stagger" ? STAGGER : UNDER.stagger) - 0.5, STAGGER, t), threat: 0, gone: 0 };
      case "stomp": return { weak: open(STOMP.lands, STOMP.seconds), threat: heat(STOMP.lands), gone: 0 };
      case "gasp": return { weak: open(GASP.draws - 0.2, GASP.seconds) + 0.5 * smooth(GASP.draws, GASP.bites, t) * (1 - smooth(GASP.bites, GASP.bites + 0.3, t)), threat: heat(GASP.bites), gone: 0 };
      case "slats": return { weak: open(BARS.throws, BARS.seconds), threat: heat(BARS.throws), gone: 0 };
      case "breaks": return { weak: through([[0, 2.4], [BREAKS.leaps, 1.4], [BREAKS.crashes, 3], [BREAKS.crashes + 0.5, 0.5], [BREAKS.seconds, 1.4]], t), threat: 0, gone: 0 };
      case "shows": return { weak: through([[0, 0.4], [0.8, 2.6], [1.4, 1.2]], t), threat: 0, gone: 0 };
      // It breathes its own light out: in the dark the lantern is all there is.
      case "pounce": return { weak: through([[0, 1.3], [POUNCE.dark, 0.7], [1.1, 2.2], [POUNCE.light, 2.2], [POUNCE.lunges, 1.7], [POUNCE.arrives + 0.3, 2.1], [POUNCE.seconds, 1.2]], t), threat: heat(POUNCE.lunges), gone: 0 };
      case "scissor": return { weak: open(SCISSOR.thrusts, SCISSOR.seconds), threat: Math.max(heat(SCISSOR.sweeps), heat(SCISSOR.thrusts)), gone: 0 };
      case "lullaby": return { weak: through([[0, 1.2], [LULLABY.sings, 3], [LULLABY.sings + 0.3, 1.4], [LULLABY.seconds, 1.2]], t) + 0.15 * Math.sin(t * 30) * smooth(0.6, LULLABY.sings, t) * (1 - smooth(LULLABY.sings, LULLABY.sings + 0.2, t)), threat: heat(LULLABY.sings), gone: 0 };
      // Nothing but a bed, until its heart takes fire; and in the end that is all the light there is.
      case "kept-wakes": return { weak: through([[0, 0], [KEPT.kindles, 0], [KEPT.kindles + 0.08, 1.2], [KEPT.kindles + 0.2, 0.3], [KEPT.kindles + 0.45, 0.9], [KEPT.stands, 1.1], [KEPT.opens, 0.8], [KEPT.screams + 0.05, 3], [KEPT.calms, 2.4], [KEPT.ends, 1.1]], t) + (t > KEPT.kindles ? 0.2 * beat : 0), threat: REST, gone: 0 };
      case "under-wakes": return { weak: through([[0, 0.12], [SLEPT.hands, 0.3], [SLEPT.pulls, 0.7], [SLEPT.out - 0.35, 1.1], [SLEPT.out - 0.2, 0.3], [SLEPT.out - 0.1, 0.9], [SLEPT.out, 0], [SLEPT.kindles, 0], [SLEPT.kindles + 0.06, 1.4], [SLEPT.kindles + 0.16, 0.2], [SLEPT.kindles + 0.4, 1.7], [SLEPT.lunges, 2.6], [SLEPT.lunges + 0.1, 0], [SLEPT.rears, 0.4], [SLEPT.shrieks, 3], [SLEPT.falls, 2], [SLEPT.ends, 1.1]], t) + 0.2 * beat * smooth(0, 1, t) * (t < SLEPT.out || t > SLEPT.kindles + 0.4 ? 1 : 0), threat: 0, gone: 0 };
      case "death": return { weak: through([[0, 2.6], [1, 1.2], [2.2, 1.6], [3.4, 0]], t), threat: 0, gone: smooth(3, DEATH, t) };
      default: return { weak: 1 + 0.35 * beat, threat: REST, gone: 0 };
    }
  },
};
/** Limbs and hangings go past a shot; frame, back and hearts are met by the balls of the rules. */
export const loose = /^(post|stilt|sole|drape|bars|piece|tails|haunch|leg|arm|splint|digits)/;
