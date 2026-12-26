import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import { LIGHT, odd, type Strokes, TAU, type V } from "../../arena/midnight/scene-strokes";
import { smooth } from "./camera";
import { by, CHAIR as T, foldedAt, GAP, TOWER } from "./street-way";

/** The one great whirl of the night that stands behind the chair like a halo. */

const paints = (colors: readonly string[]): readonly Rgb[] => colors.map(hex);
/** From its rim of light outwards: pale straw, gold, and then deeper and deeper blue. */
const RINGS = [paints(["#ffe9a0", "#f8cf58", "#fff3cc"]), paints(["#f0b434", "#e2932a", "#f8cf58"]), paints(["#8cc4e0", "#5a9fd4", "#cfe6e2"]), paints(["#2f66c8", "#3f7fd0", "#2559b4"]), paints(["#1f3fa8", "#16307c", "#2b56ba"]), paints(["#131f5c", "#1a2f86", "#101844"])];
/** Its middle, behind the head of what stands there, and how far its inner rim is from that. */
const [ACROSS, UP, FAR, RIM] = [0.4, 4.35 * TOWER, GAP + 15, 1.95 * TOWER];

export function whirl(to: Strokes, t: number): void {
  if (t < T.stands || t >= T.looks) return;
  const since = t - T.lands;
  // The landing flings it open.
  const reach = since < 0 ? 0 : 27 * (1 - Math.exp(-since * 3.4));
  const spun = 2.4 * (t - T.stands) + (since > 0 ? 3.2 * (1 - Math.exp(-since * 2.2)) : 0);
  // As it folds itself down the whirl draws together after it.
  const [tight, up] = [1 - 0.55 * foldedAt(t), UP * (1 - 0.6 * foldedAt(t))];
  const COUNT = 980;
  for (let i = 0; i < COUNT; i++) {
    const deep = (i / COUNT) ** 0.62;
    const out = 26 * deep;
    if (out > reach) break;
    const r = (RIM + out + 0.5 * odd(i, 71)) * tight;
    // The arms of a spiral: where they run the strokes lie close, and between them the canvas is seen.
    const turn = odd(i, 72) * TAU + (spun * 3.4) / (3.4 + out * 0.5);
    const arm = 0.5 + 0.5 * Math.sin(2 * turn + out * 0.55 - spun);
    if (arm < 0.05 + 0.2 * deep) continue;
    // Behind him it leaves the canvas white, so that he is seen from far.
    if (Math.hypot((ACROSS + Math.sin(turn) * r - 2) / 5.5, (up + Math.cos(turn) * r * 0.96 - 2) / 4.6) < 1) continue;
    const long = (2 + 1.9 * odd(i, 73) + out * 0.09) / r;
    const at = (a: number): V => by(ACROSS + Math.sin(a) * r * (1 + 0.012 * out), up + Math.cos(a) * r * 0.96, FAR + out * 0.12 + i * 0.0015);
    const ring = Math.min(RINGS.length - 1, Math.floor(deep * 6.4 + 0.7 * (odd(i, 74) - 0.5) + 0.35 * (1 - arm)));
    const colors = RINGS[Math.max(0, ring)]!;
    const fresh = smooth(0, 1.6, reach - out);
    to.add(at(turn - long), at(turn), at(turn + long), (0.38 + 0.26 * odd(i, 75) + 0.018 * out) * (0.35 + 0.65 * arm) * fresh, colors[i % 3]!, ring < 2 ? 1.15 : 1, i + 4000, LIGHT, 0.7);
  }
}
