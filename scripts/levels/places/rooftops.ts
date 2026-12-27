import { rooftops as level } from "../../../src/levels/places/rooftops";
import type { Level } from "../../../src/levels/world";
import type { Mood } from "../mood";
import type { Place } from "../things";
import { createMoves } from "./rooftops-moves";
import { type Built, buildParts } from "./rooftops-parts";
import { hangHalos, layWater, paintSky } from "./rooftops-sky";

const mood: Mood = {
  air: "#28478a", haze: { clear: 16, each: 0.0075, most: 0.72 }, below: "#262d58", above: "#36447a", moon: "#7d86b8", from: [0.45, 0.66, -0.6],
  sky: {
    low: "#3a62a4", high: "#0b1650", pale: "#7fa5d2", dark: "#080f3c", whirls: 0, whirl: "#7fa5d2", stars: 0, star: "#ffe08a", moon: null,
  },
};
/** Two storeys of light: the crane yard and the scaffold lie above all other roofs, and the hanging cellars far below them. */
const STOREYS = { from: -10, each: 20.8, count: 2 } as const;
let once: Built | null = null;
const built = (of: Level): Built => (once ??= buildParts(of));
export const place: Place = {
  mood,
  build(level) {
    const { mesh, lamps, shades } = built(level);
    return { mesh, lamps, shades, bounds: [-42, 128, -30, 206], storeys: STOREYS };
  },
  create(kit) {
    paintSky(kit.view);
    layWater(kit.view);
    hangHalos(kit.view, built(level).halos);
    return createMoves(kit, built(level));
  },
};
