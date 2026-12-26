// First, or the rules of one nightmare would be asked for before the list of all is there.
import "../../../src/levels/foes";
import { type Creature, type Glow, type Moment, smooth, through } from "../../arena/creatures/rig";
import { BOXES, BREAKS, COLLAPSE, CRACKS, HAMMER, LABEL, RAIN, SWAT } from "../../../src/levels/foes/wrongname";
import { AMPOULES, DISPENSE, OVERDOSE, SHEARS } from "../../../src/levels/foes/wrongname-dose";
import { ACTS, actOf, nears, pose, scatter } from "./wrongname-acts";
import { away, DOSE_ACTS, DOSE_DEATH, poseDose } from "./wrongname-dose-acts";
import { DOSE_BONES, doseParts, HEART } from "./wrongname-dose-shape";
import { MEETS } from "./wrongname-meet";
import { BONES, BOTTLE, wrongnameParts } from "./wrongname-shape";
export { effects } from "./wrongname-effects";

/** The scene in which one meets him draws him itself, in a light of its own; as long as this is on, he is not drawn a second time. */
export const veil = { on: false };

/** How bright the embers are while he threatens nobody: faint dying coals at rest, rising slightly after the mark. */
const RESTS = [0.55, 0.85] as const;
const GLASS_AT = [BOTTLE.x / 100, (BOTTLE.low + 17) / 100, BOTTLE.z / 100] as const;

/** What shines on the thing without its boxes: the bottle always, its blades just before they cut. */
function glowOfDose(act: string, t: number, { time, seed }: Moment): Glow {
  const beat = 0.5 + 0.5 * Math.sin(time * 3.4 + seed);
  const REST = 0.35;
  const heat = (hits: number): number => REST + 2 * nears(t, hits, 0.4) + (t > hits - 0.35 && t < hits ? 0.3 * Math.sin(t * 55) : 0);
  const open = (from: number, ends: number): number => 1.25 + 0.85 * smooth(from, from + 0.3, t) * (1 - smooth(ends - 0.5, ends, t)) + 0.2 * beat;
  switch (act) {
    case "dispense": return { weak: open(DISPENSE.opens, DISPENSE.seconds) + 0.7 * smooth(DISPENSE.dark - 0.1, DISPENSE.dark, t) * (1 - smooth(DISPENSE.light, DISPENSE.light + 0.2, t)), threat: t < DISPENSE.light ? REST : heat(DISPENSE.lunges), gone: 0 };
    case "ampoules": return { weak: open(AMPOULES.throws + 0.2, AMPOULES.seconds), threat: heat(AMPOULES.throws), gone: 0 };
    case "shears": return { weak: open(SHEARS.springs[1], SHEARS.seconds), threat: heat(SHEARS.closes), gone: 0 };
    case "overdose": return { weak: open(OVERDOSE.bursts, OVERDOSE.seconds), threat: heat(OVERDOSE.bursts), gone: 0 };
    case "dose-stagger": return { weak: 2 + 0.4 * beat, threat: 0.15, gone: 0 };
    case "shows": return { weak: through([[0, 1.6], [0.7, 2.8], [1.4, 1.3]], t), threat: through([[0, 0], [0.5, 0.2], [0.8, 1.6], [1.4, REST]], t), gone: 0 };
    // What was never collected goes out last, on the floor before him.
    case "death": return { weak: through([[0, 2.4], [0.6, 1.4], [DOSE_DEATH.offers, 2.4], [DOSE_DEATH.lies, 1.8], [4, 0.6]], t), threat: 0.1, gone: 0.4 * smooth(DOSE_DEATH.burns, DOSE_DEATH.seconds, t) };
    default: return { weak: 1.2 + 0.25 * beat, threat: REST, gone: 0 };
  }
}

/** The Wrong Name: a giant of medicine boxes, stacked on embers, with a bottle in the one that is open; and what is inside it. */
export const creature: Creature = {
  name: "wrongname",
  height: 4.6,
  shadow: 1.9,
  bones: [...BONES, ...DOSE_BONES],
  parts: () => [...wrongnameParts(), ...doseParts()],
  acts: Object.fromEntries(Object.entries({ ...ACTS, ...DOSE_ACTS }).map(([name, { seconds, loops }]) => [name, { seconds, loops }])),
  // What lies on the ground goes first.
  burns: [0, 4.6],
  pose(rig, act, t, moment) {
    // Another act leads over from the end of the scene, also when somebody has skipped it half built.
    const leaves = act === "meet" && moment.act !== "meet";
    if (!(act in DOSE_ACTS)) {
      pose(rig, act, leaves ? MEETS.seconds : t, moment);
      away(rig, rig.point("bottle", GLASS_AT));
      if (veil.on && moment.act === "meet") rig.size("hips", 1e-4);
      return;
    }
    const stood = act === "shows" ? (scatter(rig, t, moment), rig.point("bottle", GLASS_AT)) : null;
    poseDose(rig, act, t, moment);
    // The bottle that lay in the heap is the one that stands up with it.
    if (stood) {
      const own = rig.moves[rig.at("d-bottle")]!;
      const k = smooth(0.1, 0.6, t);
      own.set(...([0, 1, 2].map((i) => (stood[i]! - HEART[i]!) * (1 - k) + own.getComponent(i) * k) as [number, number, number]));
      if (t < 0.9) return;
    }
    const [x, y, z] = rig.point("d-bottle", HEART);
    const [hx, hy, hz] = rig.bones[rig.at("hips")]!.at;
    rig.size("hips", 1e-4).move("hips", x - hx, y - hy, z - hz);
  },
  glow(called, t, moment) {
    if (called in DOSE_ACTS) return glowOfDose(called, t, moment);
    const { time, seed } = moment;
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
      case "cracks": return { weak: 1.7 + 0.4 * beat, threat: through([[0, REST], [0.2, 0.5], [CRACKS.bursts - 0.1, 2], [CRACKS.bursts + 0.1, 2.6], [CRACKS.seconds, REST]], t) + (t < CRACKS.bursts ? 0.3 * Math.sin(t * 60) * smooth(0.2, 0.7, t) : 0), gone: 0 };
      // The bottle burns up in his hands, and shines on out of the heap that he is then.
      case "breaks": return { weak: through([[0, 2.2], [0.5, 1.2], [BREAKS.implodes, 3], [BREAKS.gone, 1.6]], t) + 0.25 * beat, threat: through([[0, 2], [0.4, 0.8], [BREAKS.implodes, 2.4], [BREAKS.implodes + 0.4, 0.3]], t), gone: 0 };
      case "rise": return { weak: smooth(1.4, 2.6, t), threat: through([[1.3, 0.05], [2.2, 1.9], [2.6, 1.1], [3.9, REST]], t), gone: 0 };
      case "meet": return {
        weak: through([[MEETS.bottle - 0.2, 1.4], [MEETS.bottle, 3], [MEETS.rears + 0.2, 1.4], [MEETS.seconds, 1]], t),
        threat: through([[0, 2.4], [MEETS.head, 1.6], [MEETS.rears, 1.2], [MEETS.slams, 2.2], [MEETS.leans, 1.4], [MEETS.over, 1.7], [MEETS.back - 0.1, 2], [MEETS.lands, 2.1], [MEETS.seconds, REST]], t), gone: 0,
      };
      default: return { weak: 0.9 + 0.2 * beat, threat: REST + 0.06 * beat, gone: 0 };
    }
  },
};
/** Arms go past a shot; the trunk is met by its boxes. */
export const loose = /^(b|e)-(upper|band|foreA|foreB|fist|fingers|thumb|arm|fore|hand)|^c-(elbow|cuff)|^crack-(upper|fore|fist)|^spare|^straps|^lid|^d-(arm|fore|hand|ribs|tail|end|ticket)/;
