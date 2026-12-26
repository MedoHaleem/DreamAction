import { RIVER as R } from "../../../src/levels/meets/bridge";
import type { Dome } from "../../arena/midnight/scene-dome";
import { blend, hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import type { Mood } from "../mood";
import { flashAt, glowsAt } from "./bridge-stage";
import { held, mix, smooth, track } from "./camera";

/** The light of the river that gets up. Lightning stands behind it, so that all of it is dark before a white sky. */
const tint = (a: string, b: string, k: number): string => `#${[1, 3, 5].map((i) => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), Math.max(0, Math.min(1, k)))).toString(16).padStart(2, "0")).join("")}`;
export function moodAt(t: number): { towards: Partial<Omit<Mood, "sky">>; k: number } {
  const flash = flashAt(t);
  const k = smooth(0.2, 1.4, t) * (1 - smooth(R.ends - 0.75, R.ends - 0.05, t));
  return {
    k, towards: {
      air: tint("#123b3d", "#4f9a95", flash * 0.8), below: tint("#214547", "#0c1f2b", flash), above: tint("#3a706c", "#1b3d48", flash), moon: tint("#6fb8a8", "#d8fff4", Math.max(flash, glowsAt(t))),
      from: [-0.3, 0.55, -0.75], haze: { clear: 20, each: 0.006, most: 0.7 },
    },
  };
}
export function domeAt(t: number): Dome {
  return {
    much: 1.06 * smooth(0.3, 1.5, t), turned: 0.03 * t + 0.1 * Math.max(0, t - R.wave), red: 2.1 * flashAt(t) + 0.84 * glowsAt(t) + 0.12 * smooth(R.wave, R.strikes, t),
    blown: t < R.yields ? 0 : mix(0.42, 1.04, held((t - R.yields) / (R.ends - R.yields - 0.04))), rings: [0, 0, 0, 0], dark: track(t, [0, 0.8], [R.breath, 0.62], [R.wave, 1], [R.ends, 1]) + 1.5 * flashAt(t) - 0.42 * glowsAt(t), closes: 0,
  };
}
/** How much light lies on water in the air. */
export const lightAt = (t: number): number => (t < R.face ? 0.95 : t < R.breath ? 0.5 : 0.72) + 0.75 * flashAt(t);
/** The colours of the storm, from dark to pale; and those of the level's own sky, which they have taken on before they go. */
const [STORM, NIGHT] = [["#020d10", "#07272b", "#11494a", "#3b8a7d", "#a4d6c2"], ["#0b2f3a", "#123f49", "#1d4f53", "#3f7672", "#6fa598"]].map((all) => all.map(hex)) as [Rgb[], Rgb[]];
export const LIT = ["#1f6f78", "#5fb8b0", "#aee8dc", "#ecfff9", "#ffffff"];
export const paletteAt = (t: number): Rgb[] => STORM.map((from, i) => blend(from, NIGHT[i]!, smooth(R.name + 0.2, R.yields + 0.1, t)));
