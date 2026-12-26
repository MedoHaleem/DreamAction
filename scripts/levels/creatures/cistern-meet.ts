import { CISTERN_MEETS as T } from "../../../src/levels/meets/rooftops";
import { STANCE } from "../../../src/levels/foes/cistern";
import { lerp, smooth } from "../../arena/creatures/rig";

/** How the Cistern gets up in the scene in which he meets it: slower than its `rise`, narrow and far too tall, and then down on him with both forefeet. */

/** Seconds of this act, which are those of the scene, at which each foot has come out of the roof: front left, front right, back left, back right. */
export const LANDS = [T.feet[0], T.feet[1], T.feet[3], T.feet[2]] as const;
const { wakes: WAKES, top: TOP, stamps: STAMPS, roars: ROARS, face: FACE } = T;
export const MEET_SECONDS = T.ends;

const DOWN = -1.69;
/** Its postures, as `cistern-acts.ts` has them: only what changes. */
export const MEET_KEYS = [
  [0, { base: [0, DOWN, 0], eye: [0, -0.1] }],
  [WAKES, { base: [0, DOWN, 0] }],
  // It is wrenched up on the side of each foot that gets free.
  [LANDS[0] - 0.12, { base: [0.06, DOWN + 0.02, 0], lean: [0, 0, -0.03] }],
  [LANDS[0] + 0.06, { base: [0.03, DOWN + 0.26, 0], lean: [-0.05, 0, 0.07], tank: [0, 0, 0.03], lid: [0.1, 0.02, 0] }],
  [LANDS[1] + 0.06, { base: [-0.03, DOWN + 0.52, 0], lean: [-0.04, 0, -0.06], tank: [0, 0, -0.03], lid: [0.02, 0, 0], arm: [-0.15, 0.1] }],
  [LANDS[3] + 0.06, { base: [-0.02, DOWN + 0.76, 0], lean: [0.05, 0, -0.03], tank: [0.02, 0, 0.02] }],
  [LANDS[2] + 0.08, { base: [0, DOWN + 1.02, 0], lean: [0.02, 0, 0.02], lid: [0.08, 0, 0], arm: [0.1, 0.12], fore: [0.1, 0.1] }],
  // Then all four push, slowly, for it is full: up to where its legs end.
  [LANDS[2] + 0.3, { base: [0, DOWN + 1.0, 0], lean: [0.05, 0, 0], tank: [0.03, 0, 0], lid: [0, 0, 0], arm: [-0.05, 0.02] }],
  [TOP - 0.28, { base: [0, 0.3, 0], lean: [-0.02, 0, 0], tank: [-0.02, 0, 0], arm: [-0.12, 0.12], fore: [-0.1, 0.1] }],
  [TOP - 0.05, { base: [0, 0.55, -0.02], lean: [-0.08, 0, 0], tank: [-0.03, 0, 0], arm: [-0.3, 0.25], fore: [-0.15, 0.2], eye: [0, 0] }],
  // Its lid goes back. It rears, and both forefeet are in the air.
  [TOP + 0.45, { base: [0, 0.58, -0.02], lean: [-0.08, 0, 0], arm: [-0.34, 0.3] }],
  [TOP + 0.72, { base: [0, 0.5, -0.22], lean: [-0.22, 0, 0], tank: [-0.06, 0, 0], lid: [0.16, -0.05, 0.02], arm: [-0.75, 0.5], fore: [-0.3, 0.4], swell: [0.8] }],
  [STAMPS - 0.12, { base: [0, 0.4, -0.3], lean: [-0.3, 0, 0], lid: [0.12, -0.04, 0], arm: [-0.9, 0.6] }],
  [STAMPS + 0.05, { base: [0, -0.62, 0.34], lean: [0.2, 0, 0], tank: [0.1, 0, 0], lid: [0.05, 0.08, 0], arm: [0.5, 0.2], fore: [0.3, 0.1], swell: [0] }],
  [STAMPS + 0.2, { base: [0, -0.5, 0.26], lean: [0.13, 0, 0], tank: [0.03, 0, 0], swell: [1.5] }],
  // The call, down into his face.
  [ROARS, { base: [0, 0.02, 0.1], lean: [-0.22, 0, 0], tank: [-0.06, 0, 0], swell: [-0.7], lid: [0.62, -0.16, 0], arm: [-0.75, 0.9], fore: [-0.3, 0.8], nose: [-0.3, 0.2], valve: [1], eye: [0, 0.06] }],
  [ROARS + 0.5, { base: [0, -0.04, 0.12], lean: [-0.16, 0, 0], lid: [0.52, -0.12, 0.03], arm: [-0.66, 0.8], fore: [-0.25, 0.7] }],
  // It shuts its lid and bends down to look at what is left of him.
  [FACE - 0.05, { base: [0, -0.3, 0.2], lean: [0.1, 0, 0], tank: [0.03, 0, 0], lid: [0, 0, 0], arm: [0.12, 0.06], fore: [0.12, 0.05], nose: [0, 0], valve: [0], swell: [0], eye: [0, -0.02] }],
  [FACE + 0.65, { base: [0, -0.34, 0.24], lean: [0.16, 0, 0.03], tank: [0.02, 0.03, 0], eye: [0, -0.1] }],
  [MEET_SECONDS, { base: [0, -0.12, 0], lean: [0, 0, 0], tank: [0, 0, 0], arm: [0, 0], fore: [0, 0], eye: [0, 0] }],
] as const;

/** How wide it stands while it is too tall. */
const NARROW = 0.8;
/** Where a foot is, in its own metres: aside, up, ahead. */
export function meetFoot(i: number, t: number): readonly [number, number, number] {
  const [x, z] = STANCE[i]!;
  const lands = LANDS[i]!;
  const takes = Math.min(0.3, lands - WAKES);
  const out = smooth(lands - takes, lands, t);
  // Up out of the roof with a jerk, and down as if dropped.
  const k = Math.max(0, Math.min(1, (t - lands + takes) / takes));
  let [wide, up] = [lerp(0.76, NARROW, out) + 0.22 * Math.sin(Math.PI * k), 1.25 * Math.sin(Math.PI * k ** 0.62)];
  if (i < 2) {
    const [lifts, falls] = [smooth(TOP + 0.45, STAMPS - 0.3, t), Math.max(0, Math.min(1, (t - STAMPS + 0.14) / 0.14))];
    wide = lerp(wide, 1, smooth(TOP + 0.6, STAMPS, t));
    up += (1.7 - 0.25 * i) * lifts * (1 - falls ** 2);
  } else {
    const step = STAMPS + 0.3 + (i - 2) * 0.22;
    const goes = smooth(step, step + 0.24, t);
    wide = lerp(wide, 1, goes);
    up += 0.3 * Math.sin(Math.PI * goes);
  }
  return [x * wide, Math.max(0, up), z * wide];
}

type Keys = readonly (readonly [number, number])[];
/** Its eye is out until it wakes; the crack in its belly warms up later. */
export const MEET_EYE: Keys = [[0, 0], [WAKES + 0.3, 0.1], [TOP, 2], [STAMPS, 2.2], [ROARS, 2.7], [ROARS + 0.5, 2.3], [FACE, 1.6], [MEET_SECONDS, 1.05]];
export const MEET_CRACK: Keys = [[0, 0], [WAKES + 1.2, 0.1], [TOP, 0.8], [ROARS, 1.35], [FACE, 1.35], [MEET_SECONDS, 0.95]];
/** How hard it strains on its way up, and how hard it calls. */
export const meetStrains = (t: number): number => smooth(T.feet[3] + 0.3, T.moon + 0.3, t) * (1 - smooth(TOP - 0.1, TOP + 0.05, t));
export const meetCalls = (t: number): number => smooth(ROARS - 0.04, ROARS + 0.04, t) * (1 - smooth(FACE - 0.3, FACE - 0.1, t));

/** How far over where it stands its body is at that second of the scene: so its water knows where to come from. */
export function meetUp(t: number): number {
  const ups = MEET_KEYS.flatMap(([at, key]) => ("base" in key ? [[at, key.base[1]] as const] : []));
  const i = ups.findIndex(([at]) => at > t);
  if (i < 0) return ups.at(-1)![1];
  if (i === 0) return ups[0]![1];
  const [[a, up], [b, next]] = [ups[i - 1]!, ups[i]!];
  return lerp(up, next, smooth(a, b, t));
}
