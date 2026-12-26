import { FALLS, HOUR } from "../../../src/levels/meets/stairwell";
import { smooth, through } from "../../arena/creatures/rig";
import { arms, DOWNED, type Key, type Posture, posture, STAND } from "./bell-rig";

/** What the Toll does in the scene in which he meets it: a bell that falls, lies dead, puts out a fist, and gets up. Its seconds are those of the scene. */

const at = (second: number): number => second - FALLS;
export const MEETS = { seconds: 6.7, lands: at(HOUR.lands), fist: at(HOUR.fist), stands: at(HOUR.stands), cracks: at(HOUR.cracks), kindles: at(HOUR.kindles), wakes: at(HOUR.wakes), peals: at(HOUR.peals) } as const;
export const FALLING = 6;
/** The second fist only helps it up. */
const SECOND = MEETS.fist + 0.42;

/** How much of its limbs is to be seen, 0..1: until it puts out its fist it is a bell and nothing else, and a whole one. `gap` is its crack without a light in it. Null when it does not play there. */
export function limbsAt(act: string, t: number): { arms: readonly [left: number, right: number]; legs: number; seal: number; gap: number } | null {
  if (act === "meet-fall") return { arms: [0, 0], legs: 0, seal: 1, gap: 0 };
  if (act !== "meet-rise") return null;
  const out = (hits: number): number => smooth(hits - 0.36, hits - 0.2, t);
  return { arms: [out(MEETS.fist), out(SECOND)], legs: t < 2 ? 0 : 1, seal: t < MEETS.cracks ? 1 : 0, gap: t < MEETS.cracks ? 0 : 1 - smooth(MEETS.kindles - 0.04, MEETS.kindles + 0.06, t) };
}
/** Its feet stay where they were folded, until it has rung. */
const ROOTED: Partial<Posture> = { plant: [1, 1], footL: DOWNED.footL, footR: DOWNED.footR };
const SHUT: Partial<Posture> = { eyes: [0, 0], brow: [1] };
const SAT: Partial<Posture> = { ...arms([1.95, 0.86, 0.35]), eyes: [0, 0] };
const FISTS_DOWN: Partial<Posture> = { ...arms([2.0, 0.86, 0.6], [2.8, 1.8, -0.5]), eyes: [0, 0] };
const LEFT_DOWN: Partial<Posture> = { ...SAT, handL: [2.0, 0.86, 0.6], elbowL: [2.8, 1.8, -0.5], grip: [0.25, 0] };
export const MEETING: readonly Key[] = [
  [0, posture(DOWNED, { lift: [4.6], tip: [0.03, 0, 0.1], ...SAT })],
  [MEETS.lands, posture(DOWNED, SAT), "slam"],
  // Its weight rocks it twice, and it is a dead thing.
  [MEETS.lands + 0.16, posture(DOWNED, { tip: [0.03, 0, -0.07], ...SAT }), "slam"],
  [MEETS.lands + 0.36, posture(DOWNED, { tip: [-0.01, 0, 0.04], ...SAT })],
  [MEETS.lands + 0.58, posture(DOWNED, { tip: [0, 0, -0.012], ...SAT })],
  [MEETS.lands + 0.78, posture(DOWNED, SAT)],
  // An arm breaks out of its collar, goes up and comes down.
  [MEETS.fist - 0.42, posture(DOWNED, { ...SAT, handL: [2.2, 2.6, 0.1] })],
  [MEETS.fist - 0.15, posture(DOWNED, { tip: [0, 0.03, 0.05], ...SAT, handL: [2.15, 3.5, 0.45], elbowL: [3.2, 2.9, -0.5], floor: [0, 1], grip: [0.8, 0] })],
  [MEETS.fist, posture(DOWNED, { tip: [0.03, 0, -0.05], ...LEFT_DOWN }), "slam"],
  [MEETS.fist + 0.2, posture(DOWNED, { tip: [0, 0, 0.012], ...LEFT_DOWN })],
  // It sinks before it rises; the other fist strikes, and it goes up in one heave.
  [SECOND - 0.12, posture(DOWNED, { tip: [0.05, -0.03, -0.03], ...LEFT_DOWN, handR: [-2.1, 2.1, 0.45], elbowR: [-3.1, 2.5, -0.5], floor: [1, 0], grip: [0.25, 0.5] })],
  [SECOND, posture(DOWNED, { tip: [0.09, 0, 0.02], ...FISTS_DOWN }), "slam"],
  [SECOND + 0.12, posture(DOWNED, { bell: [0, -0.93, 0.04], sit: [0.6], tip: [0.15, 0, 0.01], ...FISTS_DOWN, ...SHUT })],
  [MEETS.stands, posture(STAND, { ...ROOTED, bell: [0, 0.05, -0.05], tip: [-0.13, 0, 0], ...arms([2.3, 1.85, 0.35], [3.1, 2.4, -0.8]), grip: [0.3, 0.3], ...SHUT })],
  // It settles, and holds still over him while its crack opens.
  [MEETS.stands + 0.38, posture(STAND, { ...ROOTED, bell: [0, -0.1, 0.02], tip: [0.14, 0, 0], ...arms([1.95, 1.2, 0.5]), ...SHUT })],
  [MEETS.kindles + 0.06, posture(STAND, { ...ROOTED, bell: [0, -0.09, 0.02], tip: [0.12, 0, 0], ...arms([1.95, 1.2, 0.5]), ...SHUT })],
  [MEETS.wakes - 0.09, posture(STAND, { ...ROOTED, bell: [0, -0.1, 0.03], tip: [0.15, 0, 0], ...arms([1.95, 1.18, 0.5]), ...SHUT })],
  [MEETS.wakes, posture(STAND, { ...ROOTED, bell: [0, -0.1, 0.03], tip: [0.13, 0, 0], ...arms([1.95, 1.2, 0.5]), eyes: [1.35, 1.35], brow: [1] })],
  // It leans back until one sees into its mouth; the clapper goes back once, and comes.
  [MEETS.peals - 0.13, posture(STAND, { ...ROOTED, bell: [0, 0, -0.12], tip: [-0.32, 0, 0], led: [1], clap: [-0.4, 0], ...arms([2.5, 2.5, 0.1], [3.3, 2.6, -1]), grip: [0.8, 0.8], eyes: [0.8, 0.8], brow: [1] })],
  [MEETS.peals, posture(STAND, { ...ROOTED, bell: [0, 0.03, -0.1], tip: [-0.38, 0, 0], led: [1], clap: [0.44, 0], ...arms([2.8, 2.95, -0.1], [3.3, 2.6, -1]), grip: [1, 1], eyes: [1.6, 1.6], brow: [0.8] }), "slam"],
  [MEETS.peals + 0.24, posture(STAND, { ...ROOTED, bell: [0, 0.02, -0.12], tip: [-0.34, 0, 0], led: [1], clap: [-0.12, 0], ...arms([2.85, 3.0, -0.2], [3.3, 2.6, -1]), grip: [1, 1], eyes: [1.5, 1.5], brow: [0.8] })],
  [MEETS.peals + 0.52, posture(STAND, { ...ROOTED, bell: [0, -0.03, -0.05], tip: [-0.16, 0, 0], led: [0.6], clap: [0.12, 0], ...arms([2.4, 2.1, 0.2], [3.1, 2.4, -0.9]), grip: [0.5, 0.5], eyes: [1.3, 1.3], brow: [1] })],
  // One foot after the other, it takes its stand.
  ...([["footL", 0.64, -0.05], ["footR", 0.84, 0.05]] as const).flatMap(([foot, from, over]) => [0, 0.15, 0.3, 0.5, 0.7, 0.85, 1].map((k): Key => {
    const [up, stays] = [Math.sin(Math.PI * k), 1 - smooth(0.15, 0.85, k)];
    return [MEETS.peals + from + 0.18 * k, posture(STAND, {
      footL: STAND.footL, footR: DOWNED.footR, [foot]: [DOWNED[foot][0], DOWNED[foot][1], (0.2 + 0.3 * k) * up, 0.12 * up],
      plant: foot === "footL" ? [stays, 1] : [0, stays], bell: [over * up, -0.12 + 0.05 * up, 0.02], tip: [0.05, 0, -over * 0.5 * up], brow: [0.8],
    })];
  })),
  [MEETS.seconds, STAND],
];
/** A bell in the air, before anybody knows that it is more: its clapper swings in it, 2 m above where its lip would stand. */
export const falling = (t: number): Posture => posture(DOWNED, { sit: [0], lift: [2], led: [1], clap: [0.2 * Math.sin(t * 4.2), 0.3 * Math.sin(t * 3.1 + 1)], ...SAT });

/** The crack is dark until light comes up in it; it ends as it shines when it stands and waits. */
export function meetsShine(act: string, t: number): { weak: number; threat: number; gone: number } {
  if (act === "meet-fall") return { weak: 0, threat: 0, gone: 0 };
  const { kindles, wakes, peals, seconds } = MEETS;
  return {
    weak: through([[0, 0.1], [kindles, 0.1], [kindles + 0.18, 1.1], [wakes, 0.85], [peals - 0.02, 0.9], [peals + 0.03, 1.22], [seconds - 0.4, 1], [seconds, 0.98]], t),
    threat: through([[0, 0], [wakes - 0.03, 0], [wakes + 0.03, 1.15], [peals, 0.95], [peals + 0.05, 1.2], [seconds - 0.4, 0.9], [seconds, 0.8]], t), gone: 0,
  };
}
