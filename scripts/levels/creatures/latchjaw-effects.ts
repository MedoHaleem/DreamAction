import { LATCHJAW, latchjaw } from "../../../src/levels/foes/latchjaw";
import { KNOCKS, timing } from "./latchjaw-acts";
import { litter } from "./latchjaw-litter";
import { leapLane, voiced } from "./terror-kit";

/** Latch-Jaw, apart from its body: what it sounds like and what flies off it. */
export const effects = voiced({
  who: "latchjaw", timing,
  cues: {
    walk: [[0.02, "pursuer-step", 0.55, 0.8], [0.29, "pursuer-step", 0.55, 0.7]], idle: [[1.4, "boss-creak", 0.2, 1.7], [2.1, "clock-tick", 0.25, 0.6]],
    rise: [[0, "rise", 0.8, 0.7], [0.4, "boss-creak", 0.9, 0.7], [1, "pursuer-slam", 0.7, 0.9]],
    windup: [...KNOCKS.flatMap((at) => [[at, "strike", 0.9, 0.62], [at, "stone", 0.8, 0.6]] as const), [0.38, "boss-snap", 0.8, 0.8], [0.4, "boss-creak", 1, 1.5]],
    grab: [[0, "pursuer-charge", 0.6, 1.1], [0.11, "teeth-bite", 0.9, 0.7]], rest: [[0.3, "boss-creak", 0.5, 1.6], [0.44, "pursuer-slam", 0.9, 0.85], [0.55, "clock-tick", 0.6, 0.5]],
    broken: [[0.45, "boss-creak", 0.8, 1.2], [0.98, "stone", 0.7, 0.9], [1.4, "boss-creak", 0.8, 1.35], [1.69, "stone", 0.7, 0.8], [LATCHJAW.jams - 0.1, "pursuer-slam", 0.8, 0.9]],
    death: [[0.61, "boss-fall", 0.8, 1.1], [0.79, "pursuer-slam", 0.6, 1.2]],
  },
  breaks: [[0, "pursuer-slam", 1, 1.1], [0, "boss-snap", 1, 0.8]],
  warns: (quick, foe, done) => leapLane(quick, foe, latchjaw.tune, done),
  more: litter,
});
