import type { Spot } from "../world";

/**
 * The way through the Endless Pharmacy, in the stretches it is walked in. He comes through the waiting hall and over the
 * narrow aisle a second time, so a place is told by its stretch as well: `metres("tops", x, z, y)`.
 */

const spots = (list: readonly (readonly number[])[]): readonly Spot[] => list.map(([x, y, z]) => ({ x: x!, y: y!, z: z! }));

export const STRETCHES = {
  /** He waits: street, hall, long aisle, the aisle that narrows, as far as the grille. */
  front: spots([[0, 0, -7], [0, 0, 11], [1.4, 0, 18], [1.4, 0, 31], [0, 0, 40], [0, 0, 44.6], [0, 0, 65], [0, 0, 94.4]]),
  /** He seeks: stacks, ladders, tubes. */
  seeks: spots([[0, 0, 94.4], [14, 0, 94.4], [16.6, 0, 91.35], [26.8, 0, 91.35], [28, 0, 97.05], [38, 0, 97.05], [46, 0, 97.4], [46, 0, 95], [46, 2.5, 89], [43, 2.5, 86.8], [43, 2.5, 85], [43, 5, 79], [46, 5, 76], [46, 5, 71], [50.6, 5, 64], [49.6, 5, 56.6], [46, 5, 50], [46, 0, 37]]),
  /** The laboratory, the scales, and behind the windows. */
  lab: spots([[46, 0, 37], [46, 0, 30], [42, 0, 24], [38, 0, 24], [28, 0, 24], [26.6, 0, 22], [19.1, 0, 22], [19.1, 0, 17.4], [21, 0, 15], [21, 0, 9], [29, 0, -1], [23, 0, -5.5], [16.4, 0, 3.6], [11.6, 0, 7], [11.6, 0, 36]]),
  /** The hall again, and over the shelves back to the grille. */
  tops: spots([[11.6, 0, 36], [9, 0, 36], [4.8, 0, 35.6], [0.4, 0, 33], [0.4, 0, 14], [-4, 0, 11.6], [-7.6, 0, 11.8], [-7.6, 0, 13.5], [-7.6, 5.5, 27.5], [-7.6, 5.5, 39.4], [-3.8, 5.5, 42.4], [-3.7, 5.5, 54.2], [-2.1, 5.5, 55.4], [2.1, 5.5, 55.4], [3.7, 5.5, 57], [3.7, 5.5, 61], [0, 5.5, 63.6], [0, 5, 65.4], [0, 5, 90.3], [0, 0, 90.3], [0, 0, 94.4]]),
  store: spots([[0, 0, 94.4], [0, 0, 128.6], [-3, 0, 131.4], [-9.4, 0, 131.4], [-14, 0, 131.4]]),
  /** He collects: glass house, poppies, loft, watched shelves, ice. */
  collects: spots([[-14, 0, 131.4], [-20, 0, 130], [-25, 0, 123], [-34, 0, 119], [-38.4, 0, 119], [-42, 0, 119.8], [-43.3, 0, 118.9], [-47.2, 0, 118.3], [-50.6, 0, 120.4], [-51.8, 0, 124.2], [-50.3, 0, 127.9], [-47.6, 0, 129.8], [-46, 0, 132.6], [-46, 0, 139], [-39, 0, 142.5], [-36, 0, 142.5], [-29.6, 0, 144], [-29.6, 0, 150], [-27, 0, 154], [-23, 0, 157], [-17, 0, 157], [-13.8, -1, 157], [-12, -1, 155.4], [-12, -1, 145.4], [-4.9, -1, 145.4], [0, -1, 145.4]]),
  /** The cold room, the round counter, and what lies under it. */
  back: spots([[0, -1, 145.4], [0, -1, 149.4], [0, -1, 160.4], [0, 0, 164.6], [0, 0, 172], [0, 0, 178], [0, -2.7, 185], [0, -3.8, 191], [0, -3.8, 197], [0, -3.8, 210.5]]),
} as const;
export type Stretch = keyof typeof STRETCHES;

const longOf = (a: Spot, b: Spot): number => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
const sumOf = (list: readonly Spot[]): number => list.slice(1).reduce((sum, at, i) => sum + longOf(list[i]!, at), 0);
const NAMES = Object.keys(STRETCHES) as Stretch[];
export const path: readonly Spot[] = NAMES.flatMap((name, i) => STRETCHES[name].slice(i === 0 ? 0 : 1));
/** Metres along the way at which each stretch begins. */
export const BEGINS = Object.fromEntries(NAMES.map((name, i) => [name, NAMES.slice(0, i).reduce((sum, one) => sum + sumOf(STRETCHES[one]), 0)])) as Record<Stretch, number>;

/** Metres along the way of the place in this stretch that lies nearest. */
export function metres(stretch: Stretch, x: number, z: number, y = 0): number {
  const list = STRETCHES[stretch];
  let [best, least, sum] = [0, Infinity, BEGINS[stretch]];
  for (let i = 1; i < list.length; i++) {
    const [a, b] = [list[i - 1]!, list[i]!];
    const long = longOf(a, b);
    const k = Math.max(0, Math.min(1, ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y) + (z - a.z) * (b.z - a.z)) / (long * long)));
    const far = Math.hypot(x - a.x - (b.x - a.x) * k, y - a.y - (b.y - a.y) * k, z - a.z - (b.z - a.z) * k);
    if (far < least - 1e-9) [best, least] = [sum + long * k, far];
    sum += long;
  }
  return best;
}

/** The parts by their number. */
export const PART = { street: 0, hall: 1, aisle: 2, stacks: 3, tubes: 4, lab: 5, scales: 6, windows: 7, tops: 8, store: 9, glass: 10, watched: 11, cold: 12, round: 13 } as const;
