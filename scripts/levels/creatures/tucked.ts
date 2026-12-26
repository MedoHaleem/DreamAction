import { TUCKED, tucked } from "../../../src/levels/foes/tucked";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, type Creature, type Part } from "../../arena/creatures/rig";
import { pose } from "./tucked-acts";
import { FACE, HANDS } from "./tucked-body";
import { linenOf } from "./tucked-effects";
import { bedding } from "./tucked-bedding";
import { frame, HIGH, legs as ironLegs } from "./tucked-frame";
import type { Finish } from "./finish";
import { pan } from "./tucked-pan";
import { sheet } from "./tucked-shape";
import { PAN } from "./tucked-lay";
import { actsOf, leapLane, type Leg, lightOf, SIDES, type Timing, voiced } from "./terror-kit";

/** The Tucked-In: an iron bed on six bent legs of its own, and somebody in the wet sheet that hangs below it. */

const timing: Timing = { tune: tucked.tune, gait: "crawl", strike: "pounce", gather: 0.5, hits: 0.12, broken: TUCKED.broken, round: 0.62 };
const bones: Bone[] = [
  { name: "bed", at: [0, 1, 0] }, { name: "pillow", parent: "bed", at: [-0.22, 1.32, 0.65] }, { name: "drape-1", parent: "bed", at: [-0.56, 1.3, -0.2] }, { name: "drape1", parent: "bed", at: [0.56, 1.3, -0.2] },
  { name: "belly", parent: "bed", at: [0, 1.03, 0.1] }, { name: "face", parent: "belly", at: FACE.at }, { name: "jaw", parent: "face", at: [FACE.at[0], FACE.at[1] - 0.03, FACE.at[2] - 0.02] },
  { name: "hand-1", parent: "belly", at: HANDS[-1].at }, { name: "hand1", parent: "belly", at: HANDS[1].at }, { name: "pan", parent: "belly", at: PAN },
];
const legs: Leg[] = [];
for (const s of SIDES) for (const [i, z] of [0.6, 0, -0.6].entries()) {
  const [upper, lower] = [`leg${s}${i}`, `shin${s}${i}`];
  const out = z * 1.32;
  bones.push({ name: upper, parent: "bed", at: [s * 0.46, 0.93, z] }, { name: lower, parent: upper, at: [s * 1.03, 0.4, out] });
  legs.push({ upper, lower, foot: [s * 1.05, 0.02, out * 1.16], pole: [s * 2.4, 1.3, out * 1.5], phase: ((i + (s > 0 ? 1 : 0)) % 2 ? 0.5 : 0) + 0.05 * i });
}
const jointOf = (bone: string): Vec3 => bones.find(({ name }) => name === bone)!.at;

function parts(): Part[] {
  const list: Part[] = [];
  frame(list);
  bedding(list);
  sheet(list);
  pan(list);
  ironLegs(list, legs, jointOf);
  return list;
}

/** Iron keeps its facets a little, cloth does not; both are old. */
export const finish: Finish = { melt: 0.3, hollow: 0.7, wear: 0.42, grain: 0.13 };
export const loose = /^(leg|shin)/;
export const creature: Creature = {
  name: "tucked", height: HIGH, shadow: 0.95, bones, parts, acts: actsOf(timing),
  pose: pose(legs, jointOf, timing),
  glow: (act, t) => lightOf(timing, act, t),
  burns: [HIGH, 0],
};

export const effects = voiced({
  who: "tucked", timing,
  cues: {
    crawl: [[0.04, "step", 0.5, 0.62], [0.35, "step", 0.5, 0.55]], idle: [[0.5, "meet-toll", 0.12, 1.6]],
    rise: [[0, "rise", 0.8, 0.8], [0.7, "boss-creak", 0.7, 1.2]], windup: [[0, "boss-creak", 0.95, 0.85], [0.44, "embrace-call", 0.6, 0.8]],
    pounce: [[0, "blanket-cast", 1, 0.8], [0.11, "stone", 0.9, 0.7]], rest: [[0.55, "boss-creak", 0.6, 1.4]], broken: [[0.5, "stone", 0.7, 0.9], [1, "stone", 0.7, 0.8], [1.5, "boss-creak", 0.9, 0.7]],
  },
  breaks: [[0, "boss-snap", 1, 0.9], [0, "blanket-end", 1, 0.7]],
  warns: (quick, foe, done) => leapLane(quick, foe, tucked.tune, done),
  more: linenOf,
});
