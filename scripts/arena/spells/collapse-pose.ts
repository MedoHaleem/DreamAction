/**
 * Motion and timing for Collapse (Reshape): a swirling starlit gravity rift that draws
 * dream-stone shards and ribbons inward for 2.2 s, pinches tight, then erupts outward
 * in a painted golden-cobalt shock-ring that dissolves into star-dust by 3.2 s.
 *
 * Local coordinates are in metres centered on `{cast.x, 0, cast.z}` with +y upward.
 */

export type V = [number, number, number];

export const COLLAPSE_SPEC = {
  lasts: 3.2,
  pulls: 2.2,
  radius: 5.5,
  core: 2.0,
} as const;

export const { lasts: LASTS, pulls: PULLS, radius: RADIUS, core: CORE } = COLLAPSE_SPEC;
export const UPGRADED_RADIUS = 8.5;
export const SUPERNOVA_DELAY = 0.35;
export const SUPERNOVA_RADIUS = 9.0;

export const TAU = Math.PI * 2;
export const UP: V = [0, 1, 0];

export const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const times = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
export const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const long = (a: V): number => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V): V => times(a, 1 / (long(a) || 1));
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
export const held = (v: number): number => Math.max(0, Math.min(1, v));
export const smooth = (a: number, b: number, v: number): number => {
  const k = held((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const round = (turn: number, r: number, y: number): V => [Math.sin(turn) * r, y, Math.cos(turn) * r];

/** Deterministic hash in [0, 1) keyed by index and channel. */
export const odd = (i: number, k = 0): number => {
  const v = Math.sin(i * 12.9898 + k * 78.233 + 7.3) * 43758.5453;
  return v - Math.floor(v);
};

/** Hovering golden-white singularity core state. */
export interface CoreState {
  y: number;
  /** Physical sphere radius in metres. */
  radius: number;
  /** 0..1 compression right before rupture. */
  pinch: number;
  /** 0..1 intense eruption flash right at t = 2.2 s. */
  flash: number;
  /** Accumulated swirl turns. */
  spin: number;
  /** 0 = deep indigo, 1 = molten gold / white-hot cream. */
  heat: number;
  /** Visibility / dissolve factor 0..1. */
  fill: number;
}

export function coreAt(t: number, upgraded = false): CoreState | null {
  const end = upgraded ? LASTS + 0.35 : LASTS;
  if (t < 0 || t >= end) return null;
  const scale = upgraded ? 1.38 : 1;
  const yLift = upgraded ? 0.28 : 0;
  if (t < PULLS) {
    const p = held(t / PULLS);
    const rise = smooth(0, 0.35, t);
    // Tightens sharply in the final 0.35 s before implosion.
    const pinch = smooth(PULLS - 0.38, PULLS, t);
    const wobble = Math.sin(t * 7.5) * 0.045 * (1 - pinch);
    const y = mix(0.65, 1.24, smooth(0, 0.55, t)) + yLift + wobble - 0.08 * pinch;
    const baseR = mix(0.14, 0.56, smooth(0, 0.45, t) * (0.65 + 0.35 * p)) * scale;
    const radius = mix(baseR, 0.16 * scale, pinch * pinch);
    return {
      y,
      radius,
      pinch,
      flash: 0.35 * pinch * pinch,
      spin: t * 0.85 + p * p * 2.2,
      heat: mix(0.45, 1.0, p ** 0.8),
      fill: rise,
    };
  }
  const since = t - PULLS;
  const spent = smooth(0.08, upgraded ? 1.15 : 0.82, since);
  if (spent >= 1) return null;
  const burst = 1 - (1 - held(since / 0.18)) ** 3;
  const flash1 = Math.max(0, 1 - since / 0.38) ** 1.6;
  const since2 = since - SUPERNOVA_DELAY;
  const flash2 = upgraded && since2 >= 0 ? Math.max(0, 1 - since2 / 0.45) ** 1.5 : 0;
  return {
    y: mix(1.16, 1.52, smooth(0, 0.6, since)) + yLift,
    radius: mix(0.16, 0.88, burst) * scale * (1 - 0.72 * spent) * (1 + 0.35 * flash2),
    pinch: 0,
    flash: Math.max(flash1, flash2),
    spin: PULLS * 0.85 + 2.2 + since * 3.4,
    heat: Math.max(0.2, 1 - 0.75 * smooth(0.12, upgraded ? 1.05 : 0.75, since)),
    fill: 1 - spent,
  };
}

/** Floor gravity-rift vortex state. */
export interface VortexState {
  radius: number;
  spin: number;
  /** 0..1 inward pull intensity during 0..2.2 s. */
  pull: number;
  /** 0..1 post-rupture radial shatter progress. */
  rupture: number;
  fill: number;
  heat: number;
}

export function vortexAt(t: number, upgraded = false): VortexState | null {
  const end = upgraded ? LASTS + 0.35 : LASTS;
  const maxR = upgraded ? UPGRADED_RADIUS : RADIUS;
  if (t < 0 || t >= end) return null;
  if (t < PULLS) {
    const p = held(t / PULLS);
    const open = smooth(0, 0.28, t);
    const pinch = smooth(PULLS - 0.32, PULLS, t);
    return {
      radius: maxR * mix(0.28, 1.0, open) * (1 - 0.08 * pinch),
      spin: t * 0.45 + p * p * 1.45,
      pull: p,
      rupture: 0,
      fill: open * (0.85 + 0.15 * p),
      heat: mix(0.32, 0.96, p ** 1.25),
    };
  }
  const since = t - PULLS;
  const fade = 1 - smooth(0.18, end - PULLS - 0.04, since);
  if (fade <= 0) return null;
  return {
    radius: maxR,
    spin: PULLS * 0.45 + 1.45 - since * 0.35,
    pull: 0,
    rupture: held(since / 0.75),
    fill: fade,
    heat: Math.max(0.1, 1 - smooth(0.05, 0.95, since)),
  };
}

/** How quickly the painted golden-and-cobalt shock-ring reaches the full radius. */
export const SHOCK_REACHED = PULLS + 0.44;

/** Current outer radius of the implosion shock-ring (0 before 2.2 s, up to 5.5 m or 8.5 m upgraded). */
export const shockAt = (t: number, upgraded = false): number => {
  if (t < PULLS) return 0;
  const maxR = upgraded ? UPGRADED_RADIUS : RADIUS;
  return maxR * (1 - (1 - held((t - PULLS) / (SHOCK_REACHED - PULLS))) ** 2.1);
};

/** 3D curling shock-ring wave state (active only during rupture). */
export interface WaveState {
  far: number;
  high: number;
  spent: number;
  age: number;
}

export function waveAt(t: number, upgraded = false): WaveState | null {
  const end = upgraded ? LASTS + 0.35 : LASTS;
  if (t < PULLS || t >= end) return null;
  const since = t - PULLS;
  const maxR = upgraded ? UPGRADED_RADIUS : RADIUS;
  const spent = smooth(SHOCK_REACHED - 0.08, LASTS - 0.14, t);
  if (spent >= 1) return null;
  const far = shockAt(t, upgraded);
  const rise = smooth(0.25, 1.85, far);
  const taper = 1 - 0.42 * (far / maxR) ** 1.4;
  return {
    far,
    high: (upgraded ? 1.65 : 1.42) * rise * taper * (1 - 0.82 * spent),
    spent,
    age: since,
  };
}

/** Second blazing golden supernova shockwave 0.35s after primary implosion (Upgraded Collapse, reaches 9.0 m). */
export function supernovaWaveAt(t: number): WaveState | null {
  const start = PULLS + SUPERNOVA_DELAY;
  const end = LASTS + 0.35;
  if (t < start || t >= end) return null;
  const since = t - start;
  const reachTime = 0.56;
  const far = SUPERNOVA_RADIUS * (1 - (1 - held(since / reachTime)) ** 2.0);
  const spent = smooth(reachTime - 0.1, end - start - 0.05, since);
  if (spent >= 1) return null;
  const rise = smooth(0.3, 2.2, far);
  const taper = 1 - 0.35 * (far / SUPERNOVA_RADIUS) ** 1.3;
  return {
    far,
    high: 2.08 * rise * taper * (1 - 0.78 * spent),
    spent,
    age: since,
  };
}

/** Second trailing cobalt-gold shock ripple behind the primary ring. */
export const WAVE_LAG = 0.11;

/** Subtle screen-edge pulse at the 2.2 s implosion moment (0 before 2.2 s and when inactive). */
export function pulseAt(t: number): number {
  if (t < PULLS || t >= LASTS) return 0;
  const since = t - PULLS;
  const up = smooth(0, 0.045, since);
  const down = Math.max(0, 1 - since / 0.52) ** 1.9;
  return up * down * 0.72;
}

/** One faceted low-poly dream-stone shard in world-local metres. */
export interface ShardState {
  id: number;
  at: V;
  /** Uniform-ish scale (max unit vertex distance from center is 1.0). */
  scale: number;
  /** Yaw, pitch, roll in radians. */
  rot: V;
  /** 0 = cobalt dream-stone, 1 = molten white-gold. */
  heat: number;
  /** Deterministic tint seed. */
  seed: number;
}

export const SHARD_COUNT = 72;

/**
 * Computes every active faceted dream-stone shard at time `t`.
 * - Pull (`0..2.2 s`): lifts off the arena floor and orbits inward along tightening spirals,
 *   accelerating smoothly as `t -> 2.2 s`.
 * - Implosion & Rupture (`2.2..3.2 s`): launches radially outward from its exact `2.2 s`
 *   position along a glowing ballistic arc and dissolves before `3.2 s`.
 */
export function shardsAt(t: number, upgraded = false): ShardState[] {
  const end = upgraded ? LASTS + 0.35 : LASTS;
  const maxR = upgraded ? UPGRADED_RADIUS : RADIUS;
  if (t < 0 || t >= end) return [];
  const out: ShardState[] = [];
  for (let k = 0; k < SHARD_COUNT; k++) {
    const born = 0.04 + 0.62 * odd(k, 1);
    if (t < born) continue;
    const r0 = mix(2.25, maxR - 0.25, odd(k, 2) ** 0.78);
    // Innermost pulled radius tightens right inside the core zone (`< CORE = 2.0 m`).
    const rEnd = mix(0.42, CORE * 0.74, odd(k, 3));
    const a0 = (k / SHARD_COUNT) * TAU * 3 + odd(k, 4) * 0.9;
    const dir = k % 7 === 0 ? -1 : 1;
    const baseScale = mix(0.085, 0.22, odd(k, 5) ** 1.45);
    const targetY = mix(0.58, 2.05, odd(k, 6));
    const pullSpan = Math.max(0.25, PULLS - born);

    // Helper for pull-phase position so t = PULLS is exact and continuous into rupture.
    const pullPos = (time: number): { r: number; ang: number; y: number; prog: number } => {
      const prog = held((time - born) / pullSpan);
      // Smooth inward tightening that accelerates toward the singularity.
      const tighten = prog ** 1.65;
      const r = mix(r0, rEnd, tighten);
      // Angular velocity ramps up as radius shrinks (conservation of angular momentum feel).
      const spin = dir * (2.6 * prog + 5.8 * prog ** 2.35);
      const ang = a0 + spin;
      const lift = smooth(0, 0.35, prog);
      const convergeY = mix(targetY, 1.18 + (odd(k, 7) - 0.5) * 0.55, prog ** 2.1);
      const y = mix(baseScale + 0.03, convergeY, lift);
      return { r, ang, y, prog };
    };

    const seed = k + 0.37 * odd(k, 8);
    if (t <= PULLS) {
      const { r, ang, y, prog } = pullPos(t);
      const appear = smooth(born, born + 0.16, t);
      const scale = baseScale * (0.25 + 0.75 * appear) * mix(1, 0.78, prog ** 3);
      const safeY = Math.max(scale + 0.025, y);
      const rotSpeed = 1.6 + 5.4 * prog * prog;
      out.push({
        id: k,
        at: round(ang, r, safeY),
        scale,
        rot: [
          odd(k, 9) * TAU + t * rotSpeed * dir,
          odd(k, 10) * TAU + t * (rotSpeed * 0.72),
          odd(k, 11) * TAU + t * (rotSpeed * 0.55),
        ],
        heat: mix(0.12, 0.96, prog ** 1.8),
        seed,
      });
    } else {
      const since = t - PULLS;
      const life = mix(0.68, end - PULLS - 0.04, odd(k, 12));
      if (since >= life) continue;
      const ep = held(since / life);
      const start = pullPos(PULLS);
      // Radial explosion outward toward the shock-ring edge!
      const outReach = mix(CORE + 1.1, (upgraded ? SUPERNOVA_RADIUS : RADIUS) - 0.15, odd(k, 13) ** 0.7);
      const r = mix(start.r, outReach, 1 - (1 - ep) ** 2.4);
      const ang = start.ang + dir * (0.95 * since + 0.25 * odd(k, 14) * since);
      // Upward burst followed by gentle gravity arc, clamped safely above the floor.
      const vy = mix(2.4, 5.2, odd(k, 15));
      const gravity = 8.4;
      const rawY = start.y + vy * since - 0.5 * gravity * since * since;
      const scale = baseScale * 0.78 * (1 + 0.35 * smooth(0, 0.08, since)) * (1 - smooth(0.55, 1.0, ep));
      if (scale < 0.008) continue;
      const safeY = Math.max(scale + 0.025, rawY);
      const rotSpeed = 7.0;
      out.push({
        id: k,
        at: round(ang, r, safeY),
        scale,
        rot: [
          odd(k, 9) * TAU + PULLS * 7.0 * dir + since * rotSpeed * 1.4 * dir,
          odd(k, 10) * TAU + PULLS * 5.0 + since * rotSpeed,
          odd(k, 11) * TAU + PULLS * 3.8 + since * rotSpeed * 0.9,
        ],
        heat: Math.max(0.08, 1 - smooth(0.06, 0.78, ep)),
        seed,
      });
    }
  }
  return out;
}
