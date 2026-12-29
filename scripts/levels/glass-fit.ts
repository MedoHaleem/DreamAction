import { clamp } from "../../src/levels/world";
import type { Settings } from "../../src/ui/settings";

/** How large what lies on the glass is drawn, and how far from the edges, for any window. */

export interface Fit {
  /** The size of the bars, cards and weapons; of the pause screen and the awakenings. */
  hud: number;
  menu: number;
  /** Pixels from the left and right edge of the window, and from its top and bottom. */
  side: number;
  foot: number;
}

/** Everything was drawn for a window this high. */
const TALL = 1080;
/** On a wider window than this his health would lie where he never looks, so the glass keeps to the middle. */
const WIDEST = 16 / 9;
/** Half the row of cards and the whole of the bars beside it, in pixels at size 1, and the least gap between them. */
const [HALF_HAND, BESIDE, GAP] = [301, 250, 10] as const;
/** The weapons with their rounds, one above the other, may take this much of the height. */
const [ARMS, SHARE] = [330, 0.6] as const;

export function fitGlass(width: number, height: number, { hud, text, edge }: Pick<Settings, "hud" | "text" | "edge">): Fit {
  const wide = Math.min(width, height * WIDEST);
  const margin = (wide * edge) / 100;
  const grows = clamp(height / TALL, 1, 2);
  const most = Math.min((wide / 2 - margin - GAP) / (HALF_HAND + BESIDE), (height * SHARE) / ARMS);
  return { hud: Math.max(1, Math.min(grows * hud, most)), menu: grows * text, side: (width - wide) / 2 + margin, foot: Math.max(16, (height * edge) / 100) };
}
