import type { Spot } from "../world";

/**
 * How the Doorway holds itself, second by second. Its rules put its lock and its boards where these numbers say, and its body is
 * put there by the same ones, so that a shot meets what is seen.
 */

type Keys = readonly (readonly [second: number, value: number])[];
/** One flow through all keys: it stops only where it turns back, and never shoots beyond a key. */
export function flows(keys: Keys, t: number): number {
  const last = keys.length - 1;
  if (t <= keys[0]![0]) return keys[0]![1];
  if (t >= keys[last]![0]) return keys[last]![1];
  let i = 0;
  while (keys[i + 1]![0] <= t) i++;
  const rise = (n: number): number => (keys[n + 1]![1] - keys[n]![1]) / (keys[n + 1]![0] - keys[n]![0]);
  const speed = (n: number): number => {
    if (n === 0 || n === last) return 0;
    const [a, b] = [rise(n - 1), rise(n)];
    if (a * b <= 0) return 0;
    const [p, q] = [keys[n]![0] - keys[n - 1]![0], keys[n + 1]![0] - keys[n]![0]];
    return (3 * (p + q)) / ((2 * q + p) / a + (q + 2 * p) / b);
  };
  const long = keys[i + 1]![0] - keys[i]![0];
  const x = (t - keys[i]![0]) / long;
  const [x2, x3] = [x * x, x * x * x];
  return keys[i]![1] * (2 * x3 - 3 * x2 + 1) + speed(i) * long * (x3 - 2 * x2 + x) + keys[i + 1]![1] * (3 * x2 - 2 * x3) + speed(i + 1) * long * (x3 - x2);
}

/** Metres from its own height down to where its frame stands on the floor, and radians by which its leaf stands open. */
export const SITS = 0.585;
export const AJAR = 1.26;

/** Seconds of its acts, and what happens at which. */
export const DOORWAY_ACTS = {
  rise: { lasts: 1.6, door: 0.72 },
  /** It is down on the floor at `sits`, and knocks three times. */
  knock: { sits: 0.5, raps: [1, 1.38, 1.76], lasts: 2.2 },
  /** The leaf is wide open at `wide`; it never stands open for longer than `most`. */
  open: { wide: 0.42, most: 5.6 },
  shut: { bangs: 0.32, lasts: 1.2 },
  slammed: { bangs: 0.09, wakes: 2.15, lasts: 2.8 },
  windup: 1, shove: { hits: 0.14, lasts: 0.5 }, rest: 1.35, stagger: 0.95, flinch: 0.25, death: 1.6,
} as const;

/** Metres down and forward, and radians: leaning forward, tipped with its left side up, turned to its left, and its leaf. */
export interface Stance {
  down: number;
  forth: number;
  lean: number;
  tip: number;
  spin: number;
  leaf: number;
}
const [R1, R2, R3] = DOORWAY_ACTS.knock.raps;
const STANCES: Readonly<Record<string, Partial<Record<keyof Stance, Keys>>>> = {
  idle: {}, stalk: { down: [[0, 0.035]], lean: [[0, 0.04]] }, flinch: { lean: [[0, 0], [0.07, -0.07], [0.25, 0]] },
  /** Nothing but a door that stands there. */
  waits: { down: [[0, SITS]] },
  // An ordinary door comes up out of the floor, and stands there for a moment before it finds its feet.
  rise: { down: [[0, 2.85], [0.5, SITS - 0.03], [0.6, SITS], [0.86, SITS], [1.3, -0.035], [1.6, 0]], lean: [[0, 0], [0.86, 0], [1.08, 0.12], [1.34, -0.05], [1.6, 0]] },
  knock: {
    down: [[0, 0], [0.16, -0.045], [0.5, SITS], [2.2, SITS]], lean: [[0, 0], [0.16, -0.06], [0.42, 0.05], [0.6, 0], [R1, -0.01], [R1 + 0.06, -0.045], [R1 + 0.2, 0], [R2, -0.01], [R2 + 0.06, -0.05], [R2 + 0.2, 0], [R3, -0.01], [R3 + 0.06, -0.06], [R3 + 0.25, 0]],
    tip: [[0, 0], [0.5, 0], [0.56, 0.025], [0.68, 0]], leaf: [[0, 0], [R3 + 0.2, 0], [2.2, 0.05]],
  },
  open: { down: [[0, SITS]], leaf: [[0, 0.05], [0.12, 0.16], [0.36, 1.36], [0.52, 1.2], [0.7, AJAR]], lean: [[0, 0], [0.2, -0.03], [0.5, 0.015], [0.8, 0]] },
  shut: { down: [[0, SITS], [0.5, SITS], [0.98, -0.035], [1.2, 0]], leaf: [[0, AJAR], [0.1, AJAR + 0.06], [0.32, 0]], lean: [[0, 0], [0.32, 0], [0.38, -0.05], [0.55, 0], [0.75, 0.08], [1, -0.03], [1.2, 0]] },
  // The leaf flies to, springs open a little and stays shut, and all of it rocks on its foot.
  slammed: {
    down: [[0, SITS], [0.09, SITS], [0.18, SITS - 0.06], [0.3, SITS], [2.15, SITS], [2.58, -0.04], [2.8, 0]], leaf: [[0, AJAR], [0.09, 0], [0.2, 0.24], [0.33, 0], [0.42, 0.06], [0.5, 0]],
    lean: [[0, 0], [0.09, -0.04], [0.24, -0.2], [0.55, 0.13], [0.9, -0.1], [1.25, 0.07], [1.6, -0.03], [1.95, 0], [2.3, 0.1], [2.62, -0.04], [2.8, 0]],
    tip: [[0, 0], [0.12, 0], [0.38, 0.09], [0.75, -0.09], [1.1, 0.06], [1.5, -0.035], [1.9, 0]], spin: [[0, 0], [0.12, 0], [0.3, 0.12], [0.7, -0.07], [1.1, 0.03], [1.5, 0]],
  },
  windup: { down: [[0, 0], [0.3, 0.05], [0.62, 0.1], [1, 0.12]], forth: [[0, 0], [0.18, 0.02], [0.62, -0.14], [1, -0.17]], lean: [[0, 0], [0.2, 0.05], [0.62, -0.19], [1, -0.23]] },
  shove: { down: [[0, 0.12], [0.14, 0.05], [0.24, 0.1], [0.5, 0.08]], forth: [[0, -0.17], [0.14, 0.2], [0.24, 0.27], [0.5, 0.24]], lean: [[0, -0.23], [0.14, 0.2], [0.24, 0.27], [0.5, 0.22]] },
  rest: { down: [[0, 0.08], [0.45, 0.1], [1.35, 0]], forth: [[0, 0.24], [0.4, 0.2], [0.95, 0]], lean: [[0, 0.22], [0.35, 0.24], [0.8, -0.04], [1.15, 0]] },
  stagger: { forth: [[0, 0], [0.13, -0.1], [0.6, -0.04], [0.95, 0]], down: [[0, 0], [0.3, 0.12], [0.6, 0.03], [0.95, 0]], lean: [[0, 0], [0.13, -0.22], [0.4, 0.09], [0.66, -0.04], [0.95, 0]], tip: [[0, 0], [0.16, 0.08], [0.45, -0.06], [0.95, 0]] },
  // Its knees go, it sits down hard, and falls on its back like any door without a wall.
  death: {
    down: [[0, 0], [0.12, -0.03], [0.42, SITS], [0.5, SITS - 0.03], [0.6, SITS], [0.98, SITS - 0.17], [1.6, SITS - 0.17]], lean: [[0, 0], [0.12, 0.05], [0.42, -0.06], [0.62, -0.16], [0.98, -1.44], [1.08, -1.36], [1.18, -1.43], [1.6, -1.43]],
    leaf: [[0, 0], [0.36, 0], [0.55, 0.75], [0.8, 0.5], [1.02, 0], [1.12, 0.2], [1.24, 0]],
  },
};
export const stanceOf = (act: string, t: number): Stance => {
  const own = STANCES[act] ?? {};
  const at = (keys: Keys | undefined): number => (keys ? flows(keys, t) : 0);
  return { down: at(own.down), forth: at(own.forth), lean: at(own.lean), tip: at(own.tip), spin: at(own.spin), leaf: at(own.leaf) };
};

/** What its body turns about, on the lower edge of its frame, and what its leaf does. */
export const FOOT = { y: 0.6, z: 0 } as const;
export const HINGE = { x: -0.39, y: 0.61, z: 0.045 } as const;
/** The middle of its lock as modelled, on the front of the leaf. */
export const LOCK = { x: 0.33, y: 1.345, z: 0.075 } as const;

/** Where a point of its leaf as modelled goes as that opens. */
export function onLeaf({ x, y, z }: Spot, leaf: number): Spot {
  const [dx, dz, c, s] = [x - HINGE.x, z - HINGE.z, Math.cos(leaf), Math.sin(leaf)];
  return { x: HINGE.x + dx * c - dz * s, y, z: HINGE.z + dx * s + dz * c };
}
/** Where a point of its frame as modelled is now, in its own metres. */
export function onFrame({ x, y, z }: Spot, { down, forth, lean, tip, spin }: Stance): Spot {
  // As `Rig.turn` has it: x first, then y, then z.
  let [px, py, pz] = [x, y - FOOT.y, z - FOOT.z];
  [py, pz] = [py * Math.cos(lean) - pz * Math.sin(lean), py * Math.sin(lean) + pz * Math.cos(lean)];
  [px, pz] = [px * Math.cos(spin) + pz * Math.sin(spin), -px * Math.sin(spin) + pz * Math.cos(spin)];
  [px, py] = [px * Math.cos(tip) - py * Math.sin(tip), px * Math.sin(tip) + py * Math.cos(tip)];
  return { x: px, y: py + FOOT.y - down, z: pz + FOOT.z + forth };
}
