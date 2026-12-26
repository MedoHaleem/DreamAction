import type { V3 } from "../../../src/arena/banisher";
import { lerp, smooth } from "../creatures/rig";

/**
 * Timing, envelopes, and geometry math for Stand Tall: a punchy golden starlight shockwave & shield-wall burst
 * erupting from the banisher's raised palm and chest across 0..6.5 m over 1.2 s.
 * Local coordinates: (0, 0, 0) is the floor under the banisher when cast, +z is cast.heading, +y is up.
 */

export const STAND_SPEC = { lasts: 1.2, radius: 6.5, upgradedRadius: 9.5 } as const;
/** Where the shockwave peaks in shield height and intensity so the repulse feels immediate. */
export const PEAK = { start: 0.18, end: 0.45 } as const;

export const chance = (n: number, salt: number): number => {
  const v = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

type Key = readonly [second: number, value: number];
/** Monotonic Hermite spline through keys: smooth acceleration with no overshoot or kinks. */
export function flow(keys: readonly Key[], t: number): number {
  const last = keys.length - 1;
  if (t <= keys[0]![0]) return keys[0]![1];
  if (t >= keys[last]![0]) return keys[last]![1];
  const i = keys.findIndex(([at]) => at > t) - 1;
  const slope = (n: number): number => (keys[n + 1]![1] - keys[n]![1]) / (keys[n + 1]![0] - keys[n]![0]);
  const speed = (n: number): number => {
    if (n === 0 || n === last) return 0;
    const [a, b] = [slope(n - 1), slope(n)];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const [[t0, a], [t1, b]] = [keys[i]!, keys[i + 1]!];
  const [h, k] = [t1 - t0, (t - t0) / (t1 - t0)];
  const [k2, k3] = [k * k, k * k * k];
  return (2 * k3 - 3 * k2 + 1) * a + (k3 - 2 * k2 + k) * h * speed(i) + (3 * k2 - 2 * k3) * b + (k3 - k2) * h * speed(i + 1);
}

/** Expanding radius of the outer shockwave in metres: bursts fast out to ~4.0 m by 0.18 s and sweeps to 6.5 m (9.5 m upgraded). */
export const waveRadius = (t: number, upgraded = false): number => {
  const scale = upgraded ? STAND_SPEC.upgradedRadius / STAND_SPEC.radius : 1;
  return flow(
    [
      [0, 0.45],
      [0.09, 1.82],
      [0.2, 4.18],
      [0.34, 5.52],
      [0.46, 6.08],
      [0.78, 6.42],
      [STAND_SPEC.lasts, STAND_SPEC.radius],
    ],
    t,
  ) * scale;
};

/** Height of the gilded shield-dome crest in metres: rises swiftly and holds proud across 0.18..0.45 s. */
export const domeHeight = (t: number, upgraded = false): number =>
  flow(
    [
      [0, 0.36],
      [0.1, 1.28],
      [0.22, 2.26],
      [0.33, 2.42],
      [0.46, 2.14],
      [0.78, 1.44],
      [STAND_SPEC.lasts, 0.85],
    ],
    t,
  ) * (upgraded ? 1.24 : 1);

/** How much of the outer shield-dome has broken apart stroke-by-stroke into starlight, 0..1. */
export const domeSpent = (t: number): number => smooth(0.38, STAND_SPEC.lasts - 0.02, t);

export interface WaveState {
  radius: number;
  height: number;
  spent: number;
}

/** Outer primary shockwave dome state at time `t`. */
export function outerWave(t: number, upgraded = false): WaveState {
  return { radius: waveRadius(t, upgraded), height: domeHeight(t, upgraded), spent: domeSpent(t) };
}

/** Trailing inner shield-wall arc slightly behind the main crest for layered 3D volume (stronger second concentric shockwave when upgraded). */
export function innerWave(t: number, upgraded = false): WaveState {
  const lag = Math.max(0, t - (upgraded ? 0.12 : 0.055));
  return {
    radius: lerp(0.32, waveRadius(lag, upgraded) * (upgraded ? 0.88 : 0.78), smooth(0, 0.12, t)),
    height: domeHeight(lag, upgraded) * (upgraded ? 0.92 : 0.74) * smooth(0.01, 0.14, t),
    spent: smooth(upgraded ? 0.42 : 0.32, STAND_SPEC.lasts - 0.05, t),
  };
}

export interface SunburstState {
  radius: number;
  open: number;
  spin: number;
  coreRadius: number;
  coreOpen: number;
}

/** Ground starlight sunburst ring and inner counter-swirl under the banisher's feet. */
export function sunburstAt(t: number, upgraded = false): SunburstState {
  if (t < 0 || t >= STAND_SPEC.lasts) return { radius: 0, open: 0, spin: 0, coreRadius: 0, coreOpen: 0 };
  const scale = upgraded ? STAND_SPEC.upgradedRadius / STAND_SPEC.radius : 1;
  const radius = flow(
    [
      [0, 0.7],
      [0.1, 2.85],
      [0.2, 4.75],
      [0.42, 6.12],
      [0.78, 6.46],
      [STAND_SPEC.lasts, STAND_SPEC.radius],
    ],
    t,
  ) * scale;
  const open = flow(
    [
      [0, 0.15],
      [0.1, 0.92],
      [0.22, 1.0],
      [0.46, 0.94],
      [0.85, 0.42],
      [STAND_SPEC.lasts - 0.02, 0.06],
      [STAND_SPEC.lasts, 0],
    ],
    t,
  );
  const coreRadius = flow(
    [
      [0, 0.55],
      [0.14, 1.85],
      [0.36, 2.55],
      [0.8, 2.85],
      [STAND_SPEC.lasts, 2.95],
    ],
    t,
  );
  const coreOpen = flow(
    [
      [0, 0.18],
      [0.09, 0.95],
      [0.28, 1.0],
      [0.62, 0.52],
      [STAND_SPEC.lasts - 0.04, 0.04],
      [STAND_SPEC.lasts, 0],
    ],
    t,
  );
  return { radius, open, spin: t * 0.65, coreRadius, coreOpen };
}

/** Subtle screen-edge gold pulse envelope, 0..0.85; strictly 0 at t <= 0 and t >= lasts. */
export function pulseAt(t: number): number {
  if (t <= 0 || t >= STAND_SPEC.lasts) return 0;
  return flow(
    [
      [0, 0],
      [0.07, 0.68],
      [0.2, 0.84],
      [0.36, 0.66],
      [0.68, 0.22],
      [1.04, 0.02],
      [STAND_SPEC.lasts, 0],
    ],
    t,
  );
}

/**
 * Clamps a local origin (like the banisher's raised palm or chest) into safe bounds above the floor
 * and near the cast origin so rapid player movement never stretches or sinks the burst.
 */
export function clampOrigin(local: V3, fallbackY: number, maxReach = 1.25): V3 {
  const [rawX, rawY, rawZ] = local;
  const x = Number.isFinite(rawX) ? rawX : 0;
  const y = Number.isFinite(rawY) ? rawY : fallbackY;
  const z = Number.isFinite(rawZ) ? rawZ : 0;
  const horiz = Math.hypot(x, z);
  const scale = horiz > maxReach ? maxReach / horiz : 1;
  return [x * scale, Math.max(0.32, Math.min(2.6, y)), z * scale];
}

/**
 * Exact base geometry of the expanding curved shockwave shield-dome at parametric (u, v, layer) and time `t`.
 * Matches `DOME_VERTEX` so tests can verify floor clearance, smoothness, and radius directly.
 * Forward (+z) stands taller like a raised shield-wall while wrapping full 360 degrees.
 */
export function domePoint(u: number, v: number, layer: 0 | 1, t: number): V3 {
  const w = layer === 0 ? outerWave(t) : innerWave(t);
  const turn = u * Math.PI * 2;
  const [sx, cz] = [Math.sin(turn), Math.cos(turn)];
  // Proud forward shield crest (+z) wrapping cleanly around all sides.
  const shieldBias = 0.84 + 0.24 * (0.5 + 0.5 * cz);
  const high = w.height * shieldBias;
  // Bellies outward at mid-height like a shield wall, curls softly inward at the top crown.
  const bow = 1 + 0.14 * Math.sin(v * Math.PI) - 0.2 * v * v;
  const r = Math.max(0.08, Math.min(STAND_SPEC.radius, w.radius * bow));
  const y = Math.max(0.04, 0.04 + high * Math.sin(v * Math.PI * 0.54));
  return [sx * r, y, cz * r];
}
