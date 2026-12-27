import type { Spot } from "../world";
import { SACKS, THUNDER } from "./opera-plan";

/** Where sacks and balls are at any moment of the dream: for the rules, for the picture, and for the roof above them. */

export function sackAt(i: number, dream: number): Spot & { angle: number } {
  const { x, z, pivot, long, swing, period, phase } = SACKS[i]!;
  const angle = Math.sin((dream / period) * Math.PI * 2 + phase) * swing;
  return { x: x + Math.sin(angle) * long, y: pivot - Math.cos(angle) * long, z, angle };
}
/** Where the ball of a lane is, the seconds until it comes, and how far it has rolled; its place is null while it is behind the wall. */
export function ballAt(lane: number, dream: number): { at: Spot | null; in: number; way: number } {
  const { lanes, from, to, speed, period, r } = THUNDER;
  const t = (dream + (lane * period) / 2) % period;
  const rolls = (to - from) / speed;
  const starts = period - rolls;
  if (t < starts) return { at: null, in: starts - t, way: 0 };
  const way = (t - starts) * speed;
  return { at: { x: lane % 2 ? to - way : from + way, y: -5 + r, z: lanes[lane]! }, in: 0, way };
}
