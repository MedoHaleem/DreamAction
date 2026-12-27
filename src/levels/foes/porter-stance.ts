import type { Spot } from "../world";

/**
 * How the Porter holds himself, second by second. His rules put his guard and his badge where these numbers say, and his body
 * is put there by the same ones, so that a shot meets what is seen.
 */

export const PORTER = {
  cases: 4,
  /** `leaves`: the second of the throw at which the suitcase leaves his hands; `bares`: from when on in the heave his badge lies open. */
  heave: 1.15, toss: 0.5, leaves: 0.11, bares: 0.36, rest: 1.05,
  windup: 0.85, ram: 0.74, spent: 1.3, crash: 1.7,
  /** The tower lands on him, he throws what is left of it off, and he stands again. */
  buried: { lands: 0.36, off: 2.05, lasts: 2.6 },
} as const;

/** Metres: up and forth from where he was modelled. Radians, forward above 0: hips, chest, and the tower on his shoulders. */
export interface Stance {
  up: number;
  forth: number;
  lean: number;
  chest: number;
  rack: number;
}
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

/** Behind his luggage: the tower lies forward over his cap, and the badge looks at the floor. In degrees, as all below. */
const GUARD = { up: -0.1, forth: 0, lean: 26, chest: 34, rack: 12 } as const;
const LOWERED = { up: -0.17, lean: 33, chest: 38, rack: 15 } as const;

const STANCES: Readonly<Record<string, Readonly<Record<keyof Stance, Keys>>>> = {
  idle: { up: [[0, 0]], forth: [[0, 0]], lean: [[0, 0]], chest: [[0, 0]], rack: [[0, 0]] },
  guard: { up: [[0, GUARD.up]], forth: [[0, 0]], lean: [[0, GUARD.lean]], chest: [[0, GUARD.chest]], rack: [[0, GUARD.rack]] },
  // A shrug from the knees throws the topmost one up; he catches it before him and lifts it, and stands there drawn like a bow.
  heave: {
    up: [[0, GUARD.up], [0.24, -0.19], [0.44, 0.01], [0.62, -0.03], [0.82, 0.02], [1.15, -0.02]], forth: [[0, 0], [0.24, 0.03], [0.62, -0.05], [1.15, -0.1]],
    lean: [[0, GUARD.lean], [0.24, 20], [0.5, -4], [0.82, -9], [1.15, -11]], chest: [[0, GUARD.chest], [0.24, 24], [0.5, 0], [0.82, -10], [1.15, -13]], rack: [[0, GUARD.rack], [0.24, 14], [0.46, -8], [0.7, -2], [1.15, -3]],
  },
  toss: {
    up: [[0, -0.02], [0.11, -0.05], [0.26, -0.16], [0.5, -0.12]], forth: [[0, -0.1], [0.11, 0.06], [0.26, 0.15], [0.5, 0.12]],
    lean: [[0, -11], [0.11, 8], [0.26, 25], [0.5, 19]], chest: [[0, -13], [0.11, 6], [0.24, 28], [0.5, 17]], rack: [[0, -3], [0.11, 0], [0.3, 14], [0.5, 3]],
  },
  rest: {
    up: [[0, -0.12], [0.35, -0.05], [0.7, -0.03], [1.05, GUARD.up]], forth: [[0, 0.12], [0.5, 0], [1.05, 0]],
    lean: [[0, 19], [0.32, 4], [0.7, 4], [1.05, GUARD.lean]], chest: [[0, 17], [0.32, -2], [0.7, 3], [1.05, GUARD.chest]], rack: [[0, 3], [0.35, -5], [0.7, 0], [1.05, GUARD.rack]],
  },
  // Up with the tower first, then down with it like a barrier, and back on his hind foot.
  windup: {
    up: [[0, GUARD.up], [0.22, -0.02], [0.42, -0.21], [0.55, -0.17], [0.85, -0.19]], forth: [[0, 0], [0.22, 0.02], [0.45, -0.17], [0.85, -0.27]],
    lean: [[0, GUARD.lean], [0.22, 13], [0.42, 34], [0.85, 32]], chest: [[0, GUARD.chest], [0.22, 14], [0.42, 40], [0.85, 37]], rack: [[0, GUARD.rack], [0.24, 0], [0.44, 20], [0.56, 13], [0.85, 15]],
  },
  ram: { up: [[0, -0.19], [0.12, LOWERED.up]], forth: [[0, -0.27], [0.14, 0.08]], lean: [[0, 32], [0.12, LOWERED.lean + 3], [0.3, LOWERED.lean]], chest: [[0, 37], [0.12, LOWERED.chest]], rack: [[0, LOWERED.rack]] },
  spent: {
    up: [[0, LOWERED.up], [0.14, -0.2], [0.45, -0.04], [0.9, -0.05], [1.3, GUARD.up]], forth: [[0, 0.08], [0.16, 0.14], [0.5, -0.04], [1.3, 0]],
    lean: [[0, LOWERED.lean], [0.14, 36], [0.45, 3], [0.95, 5], [1.3, GUARD.lean]], chest: [[0, LOWERED.chest], [0.14, 40], [0.48, -8], [0.95, 2], [1.3, GUARD.chest]], rack: [[0, LOWERED.rack], [0.16, 24], [0.5, -9], [0.8, 3], [1.3, GUARD.rack]],
  },
  crash: {
    up: [[0, LOWERED.up], [0.07, -0.12], [0.24, -0.02], [0.5, -0.16], [1.2, -0.12], [1.7, GUARD.up]], forth: [[0, 0.08], [0.07, 0.12], [0.3, -0.12], [1.2, -0.06], [1.7, 0]],
    lean: [[0, LOWERED.lean], [0.07, 30], [0.28, -12], [0.55, 3], [0.85, -5], [1.25, 4], [1.7, GUARD.lean]], chest: [[0, LOWERED.chest], [0.07, 44], [0.3, -18], [0.6, 4], [0.9, -6], [1.25, 4], [1.7, GUARD.chest]],
    rack: [[0, LOWERED.rack], [0.08, 34], [0.34, -18], [0.65, 10], [0.95, -7], [1.25, 3], [1.7, GUARD.rack]],
  },
  // Hit in the badge with his arms up: his knees go, he sits down, and it all comes down on him.
  buried: {
    up: [[0, -0.02], [0.1, 0.01], [0.38, -0.46], [0.5, -0.41], [0.62, -0.45], [1.75, -0.45], [1.92, -0.5], [2.12, -0.2], [2.35, -0.03], [2.6, 0]], forth: [[0, -0.1], [0.38, -0.2], [1.8, -0.2], [2.2, -0.02], [2.6, 0]],
    lean: [[0, -11], [0.14, -20], [0.38, -2], [0.52, -9], [1.8, -8], [1.96, 14], [2.15, 10], [2.6, 0]], chest: [[0, -13], [0.14, -20], [0.4, 12], [0.56, 2], [1.75, 4], [1.94, 26], [2.12, -14], [2.35, -5], [2.6, 0]], rack: [[0, -3], [0.2, -10], [2.6, 0]],
  },
  flinch: { up: [[0, GUARD.up], [0.08, -0.14], [0.3, GUARD.up]], forth: [[0, 0], [0.08, -0.07], [0.3, 0]], lean: [[0, GUARD.lean], [0.08, 18], [0.3, GUARD.lean]], chest: [[0, GUARD.chest], [0.08, 26], [0.3, GUARD.chest]], rack: [[0, GUARD.rack], [0.08, 4], [0.3, GUARD.rack]] },
  stagger: {
    up: [[0, -0.05], [0.12, -0.02], [0.4, -0.15], [0.7, -0.06], [1, GUARD.up]], forth: [[0, 0], [0.12, -0.16], [0.5, -0.1], [1, 0]],
    lean: [[0, 10], [0.12, -13], [0.4, 3], [0.65, -4], [1, GUARD.lean]], chest: [[0, 12], [0.13, -19], [0.42, 5], [0.68, -3], [1, GUARD.chest]], rack: [[0, 6], [0.15, -17], [0.45, 9], [0.72, -4], [1, GUARD.rack]],
  },
  death: {
    up: [[0, -0.1], [0.12, -0.03], [0.42, -0.36], [0.55, -0.33], [0.8, -0.46], [1.4, -0.48]], forth: [[0, 0], [0.14, -0.08], [0.45, 0], [0.85, 0.16], [1.4, 0.18]],
    lean: [[0, 6], [0.14, -10], [0.42, 6], [0.6, 14], [0.86, 50], [1.4, 52]], chest: [[0, 8], [0.14, -14], [0.44, 14], [0.6, 16], [0.88, 42], [1.4, 44]], rack: [[0, 6], [0.16, -14], [0.45, 14], [0.8, 0], [1.4, -6]],
  },
};
const RUNS = { up: -0.07, lean: 12, chest: 10 } as const;
/** While he comes up out of the floor, he already stands behind his tower. */
const LIKE: Readonly<Record<string, string>> = { walk: "guard", rise: "guard" };

const RADIANS = Math.PI / 180;
export function stanceOf(act: string, t: number): Stance {
  if (act === "run") return { up: RUNS.up, forth: 0, lean: RUNS.lean * RADIANS, chest: RUNS.chest * RADIANS, rack: 0 };
  const { up, forth, lean, chest, rack } = STANCES[LIKE[act] ?? act] ?? STANCES.idle!;
  return { up: flows(up, t), forth: flows(forth, t), lean: flows(lean, t) * RADIANS, chest: flows(chest, t) * RADIANS, rack: flows(rack, t) * RADIANS };
}

/** The joints as modelled, up and to the front. */
export const JOINTS = { hips: [0.8, 0], chest: [0.98, 0], rack: [1.45, -0.01] } as const;
/** His suitcases as modelled, the lowest first: middle, and half their size. */
export const CASES = [
  { x: 0.006, y: 1.62, z: -0.013, hw: 0.478, hh: 0.16, hd: 0.267 },
  { x: 0.012, y: 1.898, z: -0.012, hw: 0.38, hh: 0.117, hd: 0.227 },
  { x: 0.036, y: 2.118, z: 0, hw: 0.365, hh: 0.107, hd: 0.19 },
  { x: -0.125, y: 2.233, z: 0.002, hw: 0.362, hh: 0.094, hd: 0.163 },
] as const;
/** How far suitcases 3 and 4 are tipped, their left end up. */
export const TIPS = [0, 0, 0.09, 0.21] as const;
export const BADGE = { x: 0.18, y: 1.018, z: 0.37 } as const;

/** Where a point of his is now, in his own metres: `on` says what carries it. */
export function carried({ x, y, z }: Spot, on: "hips" | "chest" | "rack", { up, forth, lean, chest, rack }: Stance): Spot {
  const turns = on === "rack" ? ([["rack", rack], ["chest", chest], ["hips", lean]] as const) : on === "chest" ? ([["chest", chest], ["hips", lean]] as const) : ([["hips", lean]] as const);
  let [high, out] = [y, z];
  for (const [joint, by] of turns) {
    const [py, pz] = JOINTS[joint];
    const [dy, dz, c, s] = [high - py, out - pz, Math.cos(by), Math.sin(by)];
    [high, out] = [py + dy * c - dz * s, pz + dy * s + dz * c];
  }
  return { x, y: high + up, z: out + forth };
}
