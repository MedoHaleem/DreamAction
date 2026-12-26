/** What the candles know: which burn, which are being filled with light, and what changed since the last picture. Nothing here is drawn. */

export interface Wick {
  lit: boolean;
  /** How full of light an unlit one is, 0..1. */
  full: number;
  /** Seconds since it was lit or went out. */
  since: number;
}
export interface Change {
  lit: number[];
  /** From the last to the first: that is how they go out. */
  out: number[];
}
export const createWicks = (count: number): Wick[] => Array.from({ length: count }, () => ({ lit: false, full: 0, since: 99 }));

/** Rounding leaves a full candle a hair short, and the rules let such a one be spent (`cost - 1e-6`). */
const HAIR = 1e-6;
export function burn(wicks: readonly Wick[], lucidity: number, dt: number): Change {
  const change: Change = { lit: [], out: [] };
  wicks.forEach((wick, i) => {
    wick.since += dt;
    wick.full = Math.max(0, Math.min(1, lucidity - i));
    const lit = wick.full >= 1 - HAIR;
    if (lit === wick.lit) return;
    [wick.lit, wick.since] = [lit, 0];
    if (lit) change.lit.push(i);
    else change.out.unshift(i);
  });
  return change;
}
