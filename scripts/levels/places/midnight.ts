import type { Mood } from "../mood";
import type { Place } from "../things";
import { midnightMoves } from "./midnight-moves";
import { buildMidnightScene } from "./midnight-parts";

/**
 * The Puppet Causeway (`midnight`): deep indigo painted night sky framing the colossal Great Clock straight ahead,
 * warm gilded theatre lanterns along the floating causeway, and the round clock-face arena at the end.
 */

const mood: Mood = {
  air: "#1d2750",
  haze: { clear: 18, each: 0.0085, most: 0.72 },
  below: "#2c2a4a",
  above: "#44548a",
  moon: "#7b91c4",
  from: [-0.45, 0.72, 0.45],
  sky: {
    low: "#1f3c6b",
    high: "#0d1a44",
    pale: "#7d9fc2",
    dark: "#0c143a",
    whirls: 0.92,
    whirl: "#9bb3d4",
    stars: 34,
    star: "#ffe098",
    moon: { heading: 0.85, up: 0.34, size: 0.072, color: "#ffd96b", ring: "#e6c273", full: false },
  },
};

export const place: Place = {
  mood,
  build() {
    return buildMidnightScene();
  },
  create: (kit) => midnightMoves(kit),
};
