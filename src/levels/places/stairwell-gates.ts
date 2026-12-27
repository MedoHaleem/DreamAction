import type { Pose, Spot, WallBox } from "../ground";
import { at, DEG, off, Y } from "./stairwell-plan";

/**
 * The bars of the new stretches. Each rises as soon as a beat is done, and some come down again behind him as another begins.
 * They let looks and shots through: he sees where he has to go, and nobody ever stands behind them.
 */

export interface Bars extends Pose {
  /** Half of how wide it is, and how high. */
  hw: number;
  high: number;
  /** The beat that opens it, and the one with which it falls shut for good. */
  opens: string;
  shuts?: string;
}
/** `turn` in degrees is the way that leads through. */
const bars = (spot: Spot, deg: number, hw: number, opens: string, shuts?: string, high = 2.95): Bars => ({ ...spot, turn: deg * DEG, hw, high, opens, ...(shuts ? { shuts } : {}) });

export const BARS = {
  works: bars(at(15.3, 60, Y.gears), 60, 1.6, "wheel", "chimes"),
  chimes: bars({ x: 35.2, y: -12, z: 14 }, 90, 1.8, "chimes", "foundry"),
  foundry: bars({ x: 53.5, y: -14, z: 8.5 }, 180, 2.3, "foundry"),
  numerals: bars({ x: 50, y: -14, z: -3.2 }, 180, 1.8, "numerals"),
  outside: bars(off({ x: 51, y: -14, z: -17 }, -60, 9.75), 120, 1.6, "outside"),
  sinks: bars({ x: 41.9, y: -18.5, z: -18.6 }, -100, 1.7, "sinks"),
  neck: bars({ x: 39.15, y: -18.5, z: -18.5 }, -90, 1.7, "neck"),
  rises: bars({ x: 30.5, y: -14.5, z: -29.2 }, 180, 1.7, "rises"),
  figures: bars({ x: 12.6, y: -8.65, z: -23.5 }, 31, 1.8, "figures"),
  wheel: bars(at(15.3, 120, Y.gears), 120, 1.6, "figures", "overwound"),
  gusts: bars(at(19.6, -157.5, -17.63), -247.5, 2.8, "gusts", undefined, 2.6),
  shadows: bars(at(12.2, -39.2, -33), -129.2, 3.7, "shadows"),
  sister: bars(at(14.35, -489, -36.4), -219, 1.55, "sister"),
  foot: bars(at(14.35, -557, -40.8), -647, 1.55, "sister", "escapement"),
  lift: bars(at(15.7, -120, -41), -120, 1.6, "unhook"),
} as const satisfies Record<string, Bars>;
export type BarsName = keyof typeof BARS;
export const BARS_NAMES = Object.keys(BARS) as BarsName[];
/** How far they rise: out of the way of his hat. */
export const RISES = 2.7;

export const barsWalls: readonly WallBox[] = BARS_NAMES.map((name) => ({ shape: "box", x: 0, z: 0, hw: BARS[name].hw, hd: 0.1, low: 0, high: BARS[name].high, see: true, mover: `bars-${name}`, tag: "bars" }));
export const barsMovers: Readonly<Record<string, Pose>> = Object.fromEntries(BARS_NAMES.map((name) => {
  const { x, y, z, turn } = BARS[name];
  return [`bars-${name}`, { x, y, z, turn }];
}));
