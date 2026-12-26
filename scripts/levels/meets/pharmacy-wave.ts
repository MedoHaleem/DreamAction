import { CALL } from "../../../src/levels/meets/pharmacy";

/** The wave that opens the drawers: it starts at one of them, before the lens, and runs both ways round the hall until it meets itself. */

/** The heading at which the first drawer opens, and how long the wave takes to the other side. */
export const FIRST = 0.96;
const LASTS = 1.75;
const PACE = 0.7;
/** Radians between a heading and the first drawer, the shorter way round. */
export const apart = (a: number): number => Math.abs(Math.atan2(Math.sin(a - FIRST), Math.cos(a - FIRST)));
/** When the wave comes by a heading: it gathers speed. */
export const waveAt = (a: number): number => CALL.drawers[2] + LASTS * (apart(a) / Math.PI) ** PACE;
/** How far it has come, in radians. */
export const frontAt = (t: number): number => Math.PI * Math.min(1, Math.max(0, (t - CALL.drawers[2]) / LASTS)) ** (1 / PACE);
