// First, or the rules of one nightmare would be asked for before the list of all is there.
import "../../../src/levels/foes";
import { type Creature, smooth, through } from "../../arena/creatures/rig";
import { BOXES, BREAKS, COLLAPSE, HAMMER, LABEL, RAIN, SWAT } from "../../../src/levels/foes/wrongname";
import { ACTS, actOf, DEATH, nears, pose } from "./wrongname-acts";
import { MEETS } from "./wrongname-meet";
import { BONES, wrongnameParts } from "./wrongname-shape";
export { effects } from "./wrongname-effects";

/** The scene in which one meets him draws him itself, in a light of its own; as long as this is on, he is not drawn a second time. */
export const veil = { on: false };

/** How bright the embers are while he threatens nobody: faint dying coals at rest, rising slightly after each mark. */
const RESTS = [0.55, 0.72, 0.9] as const;
/** The Wrong Name: a giant of medicine boxes, stacked on embers, with a bottle in the one that is open. */
export const creature: Creature = {
  name: "wrongname",
  height: 4.6,
  shadow: 1.9,
  bones: BONES,
  parts: wrongnameParts,
  acts: Object.fromEntries(Object.entries(ACTS).map(([name, { seconds, loops }]) => [name, { seconds, loops }])),
  // The head goes last, with the name on it.
  burns: [0, 4.6],
  pose(rig, act, t, moment) {
    // Another act leads over from the end of the scene, also when somebody has skipped it half built.
    const leaves = act === "meet" && moment.act !== "meet";
    pose(rig, act, leaves ? MEETS.seconds : t, moment);
    if (veil.on && moment.act === "meet") rig.size("hips", 1e-4);
  },
  glow(called, t, { time, seed }) {
    const { name: act, mark } = actOf(called);
    const REST = RESTS[mark]!;
    const beat = 0.5 + 0.5 * Math.sin(time * 2.6 + seed);
    // Deep red as long as nothing threatens; it flares only in the last moments before a blow.
    const heat = (hits: number, fades = 0.5): number => REST + (2.1 - REST) * nears(t, hits, fades) + (t > hits - 0.3 && t < hits ? 0.25 * Math.sin(t * 50) : 0);
    const open = (from: number, to: number, ends: number): number => 1 + 0.75 * smooth(from, to, t) * (1 - smooth(ends - 0.5, ends, t)) + 0.2 * beat;
    switch (act) {
      case "hammer": return { weak: open(HAMMER.hits, HAMMER.hits + 0.3, HAMMER.seconds), threat: heat(HAMMER.hits), gone: 0 };
      case "swat": return { weak: open(SWAT.blows[1].to, SWAT.blows[1].to + 0.3, SWAT.seconds), threat: Math.max(...SWAT.blows.map(({ from }) => heat(from + 0.1))), gone: 0 };
      case "boxes": return { weak: open(BOXES.throws[2].at, BOXES.throws[2].at + 0.4, BOXES.seconds), threat: Math.max(...BOXES.throws.map(({ at }) => heat(at, 0.3))), gone: 0 };
      case "rain": return { weak: open(RAIN.stamps + 0.2, RAIN.stamps + 0.6, RAIN.seconds), threat: heat(RAIN.stamps), gone: 0 };
      case "label": return { weak: open(LABEL.strokes[1], LABEL.strokes[1] + 0.4, LABEL.seconds), threat: Math.max(...LABEL.strokes.map((at) => heat(at))), gone: 0 };
      case "collapse": return { weak: through([[0, 1], [COLLAPSE.falls, 1.4], [COLLAPSE.falls + 0.6, 2], [COLLAPSE.bursts, 2], [COLLAPSE.seconds, 1]], t) + 0.25 * beat, threat: through([[0, REST], [0.4, 1.2], [1, 0.4], [3, 0.6], [COLLAPSE.bursts, 2.3], [4.4, 0.9], [COLLAPSE.seconds, REST]], t), gone: 0 };
      case "stagger": return { weak: 1.7 + 0.4 * beat, threat: through([[0, 1.2], [0.4, 0.2], [2.3, 0.2], [3, REST]], t), gone: 0 };
      case "breaks": return { weak: 1.7 + 0.4 * beat, threat: through([[0, REST], [0.2, 0.5], [BREAKS.bursts - 0.1, 2], [BREAKS.bursts + 0.1, 2.6], [BREAKS.seconds, REST]], t) + (t < BREAKS.bursts ? 0.3 * Math.sin(t * 60) * smooth(0.2, 0.7, t) : 0), gone: 0 };
      case "rise": return { weak: smooth(1.4, 2.6, t), threat: through([[1.3, 0.05], [2.2, 1.9], [2.6, 1.1], [3.9, REST]], t), gone: 0 };
      case "meet": return {
        weak: through([[MEETS.bottle - 0.2, 1.4], [MEETS.bottle, 3], [MEETS.rears + 0.2, 1.4], [MEETS.seconds, 1]], t),
        threat: through([[0, 2.4], [MEETS.head, 1.6], [MEETS.rears, 1.2], [MEETS.slams, 2.2], [MEETS.leans, 1.4], [MEETS.over, 1.7], [MEETS.back - 0.1, 2], [MEETS.lands, 2.1], [MEETS.seconds, REST]], t), gone: 0,
      };
      // The bottle burns up once more in his hands, and goes out on the heap.
      case "death": return { weak: through([[0, 2.2], [0.6, 1.2], [DEATH.crumbles, 2.6], [2.4, 1.6], [3.2, 0.25]], t) + (t < 1.3 ? 0.4 * Math.sin(t * 40) : 0), threat: through([[0, 2], [0.5, 0.9], [DEATH.crumbles, 1.7], [DEATH.crumbles + 0.9, 0.25], [DEATH.seconds, 0.2]], t), gone: smooth(DEATH.burns, DEATH.seconds, t) };
      default: return { weak: 0.9 + 0.2 * beat, threat: REST + 0.06 * beat, gone: 0 };
    }
  },
};
/** Arms go past a shot; the trunk is met by its boxes. */
export const loose = /^(b|e)-(upper|band|foreA|foreB|fist|fingers|thumb|arm|fore|hand)|^c-(elbow|cuff)|^crack-(upper|fore|fist)|^spare|^straps|^lid/;
