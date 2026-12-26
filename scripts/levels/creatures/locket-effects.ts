import { LOCKET } from "../../../src/levels/foes/locket";
import type { Foe } from "../../../src/levels/world";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Quick } from "../things";
import { timing } from "./locket-acts";
import { tie } from "./locket-tie";
import { T, voiced } from "./terror-kit";

/** What the Hair-Locket sounds like, and the floor its braids will sweep. */

/** The floor its braids will sweep, drawn in loose hairs that comb outwards: the two outermost lie on the very edge of the blow, the rest say how soon it comes. */
const HAIRS = 9;
function strands(quick: Quick, { x, y, z, heading }: Foe, done: number): void {
  const { reach, half } = LOCKET;
  for (let i = 0; i < HAIRS; i++) {
    const edge = i === 0 || i === HAIRS - 1;
    const way = heading + half * ((2 * i) / (HAIRS - 1) - 1);
    // Every hair is of its own length and comes in its own time; in the end all are there.
    const long = edge ? 1 : Math.min(1, done * (1.05 + 0.3 * Math.sin(i * 2.4) ** 2)) * (0.93 + 0.07 * Math.cos(i * 5.1));
    const steps = 12;
    const at = (n: number): Vec3 => {
      const k = (n / steps) * long;
      const r = 0.45 + (reach - 0.45) * k;
      const aside = (edge ? 0.035 : 0.09) * Math.sin(k * 11 + i * 1.9 - done * 5) * Math.sin(Math.PI * Math.min(1, k * 1.1));
      return [x + Math.sin(way) * r + Math.cos(way) * aside, y + 0.045, z + Math.cos(way) * r - Math.sin(way) * aside];
    };
    for (let n = 0; n < steps; n++) {
      const thin = edge ? 1 : 1 - 0.75 * (n / steps);
      quick.beam(at(n), at(n + 1), (edge ? 0.03 + 0.02 * done : 0.012 + 0.02 * done) * thin, T.ember.color, (edge ? 0.8 : 0.45) + done);
    }
  }
  quick.hoop([x, y + 0.045, z], reach, 0.045 + 0.02 * done, T.ember.color, 0.7 + done, 16, heading - half, heading + half);
}

export const effects = voiced({
  who: "locket", timing,
  cues: {
    crawl: [[0.03, "blanket-cast", 0.32, 0.62], [0.3, "blanket-cast", 0.28, 0.56], [0.34, "boss-creak", 0.2, 1.3]], idle: [[0.6, "boss-creak", 0.22, 1.5], [2, "clock-tick", 0.2, 0.7]],
    rise: [[0, "rise", 0.9, 0.7], [0.82, "boss-snap", 0.6, 1.2], [0.9, "boss-creak", 0.8, 1]], windup: [[0, "boss-creak", 1, 1.1], [0.2, "blanket-cast", 0.7, 0.8], [0.5, "embrace-call", 0.55, 0.7]],
    lash: [[0.02, "slash", 1.1, 0.72], [0.12, "strike", 0.8, 1.1], [0.2, "blanket-cast", 0.9, 1.1], [0.34, "boss-snap", 0.7, 0.9]], rest: [[1.1, "boss-creak", 0.6, 1.2]],
    broken: [[0.34, "boss-snap", 0.6, 1.1], [0.7, "blanket-cast", 0.7, 1.2], [1.1, "stone", 0.6, 1.3], [1.5, "blanket-cast", 0.7, 1.3], [2, "boss-creak", 0.9, 0.9]],
  },
  breaks: [[0, "stone", 1.1, 0.8], [0, "clock-bell", 0.8, 0.62], [0.0, "boss-snap", 1, 0.7]],
  warns: strands,
  more: tie,
});
