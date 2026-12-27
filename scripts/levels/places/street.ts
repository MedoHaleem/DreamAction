import type { Wall } from "../../../src/levels/ground";
import { BASIN, FOUNTAIN } from "../../../src/levels/places/street-plan";
import type { Mood } from "../mood";
import type { Place } from "../things";
import { longer } from "./street-grown";
import { heavyOnes } from "./street-canvas";
import { streetSet } from "./street-houses";
import { createStreet } from "./street-moving";

/** The Erased Street: teal and grey-green on bare canvas. The houses are in `street-houses.ts`, the white in `street-canvas.ts`, what moves in `street-moving.ts`; what lies behind doors comes in by `street-grown.ts`. */
const mood: Mood = {
  air: "#2f6a6c", haze: { clear: 13, each: 0.016, most: 0.72 }, below: "#3a3a54", above: "#3f5876", moon: "#6d86a4", from: [-0.55, 0.74, -0.35],
  sky: {
    low: "#37707a", high: "#15295a", pale: "#8fc0b8", dark: "#0e1c46", whirls: 0.9, whirl: "#a9d2cb", stars: 30, star: "#ffe098",
    moon: { heading: 0.95, up: 0.4, size: 0.085, color: "#ffd96b", ring: "#e6c273", full: false },
  },
};

/** The two bowls of the fountain: he can stand under them, the camera must not. */
const bowls = ([[1.12, 1.22, 1.66], [0.56, 2, 2.3]] as const).map(([r, low, high]): Wall => ({ shape: "post", x: FOUNTAIN.x, z: FOUNTAIN.z, r, low: low - BASIN.deep, high: high - BASIN.deep }));

export const place: Place = {
  mood,
  keeps: bowls,
  early: heavyOnes,
  build() {
    const { mesh, lamps, shades } = streetSet(longer.grown);
    return { mesh, lamps, shades, bounds: [-60, 136, -20, 232] };
  },
  create: (kit) => createStreet(kit, longer),
};
