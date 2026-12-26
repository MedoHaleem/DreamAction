import { HOUR, meeting } from "../../../src/levels/meets/stairwell";
import { createStrokes } from "../../arena/midnight/scene-strokes";
import { staging } from "../places/stairwell-hold";
import { blows, held, type P3, smooth, soft, track } from "./camera";
import { stareOf } from "./hero";
import type { Meet } from "./meet";
import { CUTS, shotAt } from "./stairwell-cameras";
import { byHim, CUT } from "./stairwell-fall";
import { createBurst } from "./stairwell-burst";
import { createGlow } from "./stairwell-glow";
import { holdAt } from "./stairwell-light";
import { layStrokes } from "./stairwell-strokes";
import { createThings } from "./stairwell-things";

/** He meets the Toll. The story is told in `src/levels/meets/stairwell.ts`; the files beside this one draw it. */

const { hero: HIM, stages, lasts } = meeting;

/** At the pendulum; straight up at what comes; and at what gets up in the middle. */
function looksAt(t: number): P3 {
  if (t < CUT.shaft) return [0, HIM.y + 5.5, 0];
  if (t < HOUR.lands) return byHim(6, 0, track(t, [CUT.shade, 2], [CUT.face, 3], [CUT.face + 0.7, 7]));
  return byHim(8, 0, track(t, [HOUR.meets, 1.2], [CUT.fist, 1.6], [HOUR.stands, 5], [CUT.wakes, 2.4]));
}
/** One step towards it. How far he is ahead of his place, until nobody sees him go back to it. */
const DARES = [HOUR.dares, HOUR.dares + 0.52] as const;
const daring = (t: number): number => (t < CUT.wakes ? 0.62 * soft(...DARES, t) : 0);

export const meet: Meet = {
  plan: {
    cuts: CUTS,
    shot: shotAt,
    stare(t, at, clock) {
      const stare = stareOf(t, at, clock, { stages, ends: lasts }, {
        looks: looksAt(t),
        hat: soft(CUT.face + 0.15, CUT.face + 0.65, t) * (1 - soft(CUT.still + 0.05, CUT.still + 0.45, t)),
        // Not a breath of air once the clocks stand; then what the bell drives before it, and what it sends out.
        wind: 0.3 * (1 - smooth(1, 1.5, t)) + 0.35 * smooth(CUT.shade, CUT.shade + 0.6, t) * (1 - smooth(HOUR.hush - 0.5, HOUR.hush, t)) + (t < HOUR.lands ? 0.9 * smooth(CUT.mouth, CUT.blow, t) : 0.35 * (1 - smooth(CUT.still, CUT.still + 0.3, t)) + blows(t, [[HOUR.meets, 2.4]], 1.2) * held((t - HOUR.meets) / 0.05)) + blows(t, [[HOUR.peals + 0.1, 1.1]], 1.8),
        blows: HIM.heading + Math.PI, bow: 0.22 * soft(HOUR.meets - 0.12, HOUR.meets + 0.12, t) * (1 - soft(CUT.still - 0.1, CUT.still + 0.4, t)) + 0.1 * blows(t, [[HOUR.peals + 0.1, 1]], 2) * held((t - HOUR.peals - 0.1) / 0.06), shies: HOUR.meets,
      });
      const [from, to] = DARES;
      return { ...stare, ahead: stare.ahead + daring(t), treads: stare.treads + 1.2 * smooth(from - 0.04, from + 0.12, t) * (1 - smooth(to - 0.14, to + 0.02, t)) };
    },
    title: {
      word: "THE TOLL", from: HOUR.peals, color: "#f3ecdf", shine: "#c8421e", line: "#ff7a3c", waits: 0.04, order: "left", takes: 0.5,
      flash: "radial-gradient(circle at 50% 56%, #ffffff 0 5%, #cfdcff 26%, #6f86d8 55%, #0000)",
      // Each letter is struck, and shivers until it has rung out.
      letter(k, i, _count, t) {
        const rings = Math.exp(-Math.max(0, t - i * 0.04) * 4.2);
        const shiver = Math.sin(t * 88 + i * 1.9) * 0.085 * rings;
        return { opacity: smooth(0, 0.1, k), transform: `translate(${shiver.toFixed(4)}em, ${(0.03 * rings * Math.cos(t * 71 + i)).toFixed(4)}em) scale(${(1 + 0.34 * (1 - k) ** 4).toFixed(3)}, ${(1 + 0.1 * shiver * 10).toFixed(3)})` };
      },
    },
    score: "meet-toll",
    curtain: {
      // The bars close in as he holds his breath, and spring as it rings.
      squeeze: (t) => 0.22 * soft(CUT.face, HOUR.hush, t) * (1 - soft(HOUR.lands, HOUR.lands + 0.15, t)) - 0.4 * blows(t, [[HOUR.peals, 1]], 3.4) * Math.cos((t - HOUR.peals) * 24),
      flash: (t) => blows(t, [[HOUR.lands, 0.9]], 13) + blows(t, [[HOUR.rips, 0.22]], 9) + blows(t, [[HOUR.fist, 0.1]], 12),
    },
  },
  create(kit) {
    const layer = createStrokes(kit.view);
    const things = createThings(kit);
    const [burst, glow] = [createBurst(kit), createGlow(kit.view)];
    staging.at = holdAt;
    return {
      show({ t, w }) {
        layer.strokes.clear();
        layStrokes(layer.strokes, t);
        layer.show();
        things.show(t, w);
        burst.show(t);
        glow.show(t);
      },
      hide() {
        layer.strokes.clear();
        layer.show();
        things.hide();
        burst.hide();
        glow.hide();
      },
    };
  },
};
