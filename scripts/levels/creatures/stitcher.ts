import { type Creature, smooth } from "../../arena/creatures/rig";
import type { Finish } from "./finish";
import { pose, timing } from "./stitcher-acts";
import { bones, parts } from "./stitcher-threads";
import { actsOf, lightOf } from "./terror-kit";

export { effects } from "./stitcher-effects";

/** The Shadow-Stitcher: a tailor's dummy without a head, on two pairs of open shears. The inner blades stand, the outer ones cut. */

/** Threads, linen and rings are round; blades keep the ridges they were ground with. Every corner has a colour of its own, so none may run into another. */
export const finish: Finish = { crease: (bone) => (/^(haunch|shear|jaw)/.test(bone) ? 34 : /^(hips|bust)/.test(bone) ? 62 : 130), melt: 0, hollow: 0.66, wear: 0.24, grain: 0.07, ground: 0.12 };

/** Seconds in which one act leads over into the next: long into what it chooses to do, short where it answers a blow or strikes. */
const BLENDS: Readonly<Record<string, number>> = { idle: 0.32, stalk: 0.32, windup: 0.2, rest: 0.18, snip: 0.07, stagger: 0.17, broken: 0.15, flinch: 0.1, death: 0.12 };

export const loose = /^(jaw|bow|cord|wrap|ends|pins|loop|loose|tape|stray)/;
export const creature: Creature = {
  name: "stitcher", height: 2.2, shadow: 0.5, bones, parts, acts: actsOf(timing), pose,
  // It burns away only once it sits and leans over, from its points up to the cushion.
  glow: (act, t) => (act === "death" ? { weak: 1.3 * (1 - smooth(0.7, 1.1, t)), threat: 0, gone: Math.max(0, (t - 0.52) / 0.63) ** 1.3 } : lightOf(timing, act, t)),
  blend: (act) => BLENDS[act] ?? 0.1,
};
