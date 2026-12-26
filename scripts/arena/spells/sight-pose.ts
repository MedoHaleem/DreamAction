import type { V3 } from "../../../src/arena/banisher";
import { type Cast, paceOf, SPELLS } from "../../../src/arena/cards";

/** Where the eye of Lucid Sight is and how it looks at any second. Nothing here draws. */

const { sin, cos, exp, hypot, max, min, PI } = Math;
const { leave } = SPELLS.sight;
const lasts: number = SPELLS.sight.lasts;
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
export const smooth = (a: number, b: number, v: number): number => {
  const k = max(0, min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const lerp = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

/** Seconds of the key poses for a given spell duration (default 5s, 9s when upgraded). */
export function keysFor(duration = lasts) {
  const ends = duration - leave;
  return {
    /** Open before his palm; off it goes; there. */
    open: 0.16, flies: 0.26, hangs: 0.96,
    /** Pressed together before it opens in the sky; flung open; and once in the middle it blinks. */
    squeezed: 0.87, flung: 1.0, blinks: 2.75,
    /** The wave leaves him, and has crossed the arena. */
    wave: 0.2, crossed: 1.15,
    /** The last start before it shuts, then it falls shut, then it is a mere line, then nothing. */
    ends, wide: ends + 0.1, shut: ends + 0.31, line: ends + 0.45, gone: duration - 0.03,
  } as const;
}
export const KEYS = keysFor(lasts);

/** Metres. `away` and `up` put it above the far edge of the floor, over the heads of whoever comes from there. */
export const HANG = { away: 26, up: 8.3, small: 0.075 } as const;
/** Upgraded it hangs nearer, so that it looks larger, but all of it, halo and clouds, is still in the picture and before the houses. */
export const ZENITH = { away: 19.5, up: 7.4, size: 0.92 } as const;
type Spot = { x: number; z: number };

/**
 * The hour of the clock that all of it follows, 0..12: the rays, the hand on the floor and the frame of the screen.
 * It hesitates at every full hour, like the hand of a clock.
 */
export const hourAt = (t: number, duration = lasts): number => {
  const { ends } = keysFor(duration);
  const hour = 12 * max(0, min(1, (t - 1.2) / (ends - 1.2)));
  return hour - 0.1 * sin(hour * PI * 2);
};

/** The blink, 0 open to 1 shut: down fast, up slower. */
export const blinkAt = (t: number, duration = lasts): number => {
  const first = smooth(KEYS.blinks, KEYS.blinks + 0.1, t) * (1 - smooth(KEYS.blinks + 0.12, KEYS.blinks + 0.32, t));
  if (duration <= 6.5) return first;
  const secondAt = 5.65;
  const second = smooth(secondAt, secondAt + 0.1, t) * (1 - smooth(secondAt + 0.12, secondAt + 0.32, t));
  return max(first, second);
};
export function lidsAt(t: number, duration = lasts): number {
  const K = keysFor(duration);
  const LIDS: readonly (readonly [number, number])[] = [
    [0.02, 0], [K.open, 1.06], [0.24, 1], [0.42, 0.36], [0.72, 0.4], [K.squeezed, 0.05], [K.flung, 1.17], [1.12, 0.94], [1.24, 1], [K.ends, 0.36], [K.wide, 0.54], [K.shut, 0],
  ];
  if (t <= LIDS[0]![0]) return 0;
  for (let i = 1; i < LIDS.length; i++) {
    const [[a, from], [b, to]] = [LIDS[i - 1]!, LIDS[i]!];
    if (t > b) continue;
    const k = (t - a) / (b - a);
    if (b === K.ends) return mix(from, to, k) * (1 - blinkAt(t, duration));
    // At the end they fall by their own weight, faster and faster.
    return mix(from, to, b === K.shut ? k * k : smooth(0, 1, k));
  }
  return 0;
}

export interface EyePose {
  at: V3;
  /** Its own axes in the world: to the right as he sees it, up, and out of the eye. */
  right: V3;
  up: V3;
  out: V3;
  /** 1 is full size, about 9 m from corner to corner. */
  size: number;
  /** It ends as a line: how wide and how high it still is. */
  wide: number;
  high: number;
  lids: number;
  /** Turns of the galaxy, in radians. */
  spin: number;
  /** How far the clouds have parted, 0..1. */
  clouds: number;
  /** How far clouds and star lines have run down behind the lids at the end, 0..1. */
  drain: number;
  /** How far the star lines are drawn, 0..1. */
  lines: number;
  /** How many of the twelve rays still stand, 0..12; they go out one after the other. */
  rays: number;
  /** Where the galaxy looks, in metres off the middle of the eye. */
  gaze: [number, number];
  /** How wide the pupil is, as a share of the iris. */
  pupil: number;
  /** A swing around 0 after a blow, which pushes clouds and rays outwards. */
  push: number;
  /** Seconds since it was flung open, and since it fell shut; below 0 before that. */
  burst: number;
  slam: number;
  /** True for Upgraded Lucid Sight ("All-Seeing Zenith"). */
  upgraded?: boolean;
}

/** Struck at 0, it swings once and settles. */
const ring = (age: number, fast: number, settles: number): number => (age <= 0 ? 0 : sin(age * fast) * exp(-age * settles));

/** It looks at one place, then at the next: when, and how far off the fight, in metres on the eye. */
const LOOKS: readonly (readonly [number, number, number])[] = [
  [1.35, 0.42, 0.04], [1.85, -0.38, -0.1], [2.35, 0.12, 0.06], [KEYS.blinks + 0.1, -0.34, -0.05], [3.4, 0.4, -0.12], [3.95, -0.1, 0.02], [KEYS.ends, 0, -0.1],
];
/** These leaps take a twentieth of a second each, as with real eyes. */
export function glances(t: number, duration = lasts): [number, number] {
  const scale = (keysFor(duration).ends - 1.2) / (KEYS.ends - 1.2);
  const mapped = t <= 1.2 ? t : 1.2 + (t - 1.2) / max(1e-4, scale);
  let [x, y] = [0, 0];
  for (const [at, gx, gy] of LOOKS) {
    const k = smooth(at, at + 0.06, mapped);
    [x, y] = [mix(x, gx, k), mix(y, gy, k)];
  }
  return [x, y];
}
const pupilAt = (t: number, duration = lasts): number => {
  const K = keysFor(duration);
  return 0.6 - 0.24 * smooth(K.flies, K.squeezed, t) + 0.44 * smooth(K.squeezed + 0.02, K.flung + 0.04, t) - 0.2 * smooth(K.flung + 0.08, 1.7, t) + 0.018 * sin(t * 4.2) - 0.2 * smooth(K.ends, K.wide, t);
};

/** The way from his palm into the sky, 0..1: a short pull back would hide behind his head, so it leaves softly and arrives softly. */
export const flight = (t: number): number => {
  const k = max(0, min(1, (t - KEYS.flies) / (KEYS.hangs - KEYS.flies)));
  return k * k * k * (k * (6 * k - 15) + 10);
};

/** Before his palm, a little out of the way of his head. */
export function palmPoint({ heading }: Cast, palm: V3): V3 {
  const [s, c] = [sin(heading), cos(heading)];
  return [palm[0] + s * 0.32 + c * 0.42, max(0.8, palm[1] + 0.12), palm[2] + c * 0.32 - s * 0.42];
}
/** It backs away when he runs towards it, like the moon, and when he aims, so that all of it stays in the narrower picture. */
export function hangPoint({ x, z, heading }: Cast, hero: Spot, eye: V3, upgraded = false): V3 {
  const [s, c] = [sin(heading), cos(heading)];
  const nearer = max(0, (hero.x - x) * s + (hero.z - z) * c);
  // How close the camera is behind his shoulder says whether he aims.
  const aims = 1 - smooth(1.95, 3.05, hypot(eye[0] - hero.x, eye[1] - 1.62, eye[2] - hero.z));
  const away = (upgraded ? ZENITH.away : HANG.away) + (nearer * nearer) / (nearer + 3) + (upgraded ? 5.5 : 3.5) * aims;
  const up = upgraded ? ZENITH.up : HANG.up;
  return [x + s * away, up - 1.2 * aims, z + c * away];
}
/** Where the middle of the eye is when it has gone `k` of its way. */
export function pathAt(cast: Cast, palm: V3, k: number, hero: Spot, eye: V3, upgraded = false): V3 {
  const [a, c] = [palmPoint(cast, palm), hangPoint(cast, hero, eye, upgraded)];
  const b: V3 = [mix(a[0], c[0], 0.42), a[1] + (upgraded ? 6.8 : 5.2), mix(a[2], c[2], 0.42)];
  return lerp(lerp(a, b, k), lerp(b, c, k), k);
}

const unit = (v: V3): V3 => {
  const long = hypot(...v) || 1;
  return [v[0] / long, v[1] / long, v[2] / long];
};
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The galaxy whirls as it opens, slows down with the time of the nightmares, and is torn along when that comes back. */
function spinAt(t: number, duration = lasts): number {
  const K = keysFor(duration);
  const back = max(0, t - K.ends);
  return t * 0.75 + 5.5 * (1 - exp(-t * 2.6)) + back * back * 9;
}

export function eyePose(
  cast: Cast,
  palm: V3,
  eye: V3,
  hero: { x: number; z: number; yaw: number },
  opts?: { upgraded?: boolean; duration?: number },
): EyePose {
  const upgraded = Boolean(opts?.upgraded);
  const duration = opts?.duration ?? (upgraded ? 9 : lasts);
  const K = keysFor(duration);
  const { t } = cast;
  const gone = flight(t);
  const [x, y, z] = pathAt(cast, palm, gone, hero, eye, upgraded);
  const push = ring(t - K.flung + 0.05, 9, 5);
  const heavy = ring(t - K.shut + 0.02, 13, 7);
  // It rides on the night a little, and the lids pull it down when they fall.
  const at: V3 = [x, y + sin((t - K.hangs) * 1.1) * 0.12 * smooth(K.hangs, K.hangs + 1, t) - heavy * 0.7 * (1 - smooth(K.shut, K.gone, t)), z];
  // It faces him from the palm, and once in the sky the place where he stood.
  const looks = lerp(eye, [cast.x, 1.6, cast.z], gone);
  const out = unit([looks[0] - at[0], looks[1] - at[1], looks[2] - at[2]]);
  const right = unit(cross([0, 1, 0], out));
  const up = cross(out, right);
  const born = smooth(0, K.open, t);
  // Grown by the same share every moment, or it would seem to leap at the camera first and then stand still.
  const upgradeScale = upgraded ? mix(1, ZENITH.size, smooth(0.05, 0.95, gone)) : 1;
  const size = HANG.small * (1 / HANG.small) ** smooth(0, 1, gone) * mix(0.3, 1, born) * (1 + 0.1 * push) * upgradeScale;
  // The nightmares are where he looks: it watches the floor some steps ahead of him.
  const [hx, hz] = [hero.x + sin(hero.yaw) * 7 - at[0], hero.z + cos(hero.yaw) * 7 - at[2]];
  const side = hx * right[0] + hz * right[2];
  const [gx, gy] = glances(t, duration);
  return {
    at, right, up, out, size,
    wide: born * (1 + 0.18 * smooth(K.shut, K.line, t)) * (1 - smooth(K.line - 0.02, K.gone, t)),
    high: born * (1 - 0.14 * heavy) * mix(1, 0.05, smooth(K.shut - 0.02, K.line, t)) * (1 - smooth(K.line, K.gone, t)),
    lids: lidsAt(t, duration),
    spin: spinAt(t, duration),
    clouds: (0.35 * smooth(0.04, 0.2, t) + 0.65 * smooth(K.hangs - 0.25, K.hangs + 0.3, t)) * (1 - smooth(K.shut + 0.02, K.shut + 0.08, t)),
    drain: max(0, min(1, (t - K.ends) / (K.shut + 0.02 - K.ends))),
    lines: smooth(K.hangs - 0.1, K.hangs + 0.9, t) * (1 - smooth(K.shut, K.shut + 0.06, t)),
    rays: smooth(0.08, 0.2, t) * (12 - hourAt(t, duration)),
    gaze: [(max(-0.75, min(0.75, side * 0.07)) + gx) * gone, (gy - 0.16) * gone],
    pupil: pupilAt(t, duration),
    push,
    burst: t - K.flung + 0.04,
    slam: t - K.shut,
    upgraded,
  };
}

export interface Wave {
  x: number;
  z: number;
  radius: number;
  /** 0 is nothing left of it. */
  power: number;
  /** +1 while it runs out, -1 while it runs in. */
  way: 1 | -1;
}
const REACH = 17;
export const waveOut = (t: number): number => 0.5 + REACH * (1 - (1 - max(0, min(1, (t - KEYS.wave) / (KEYS.crossed - KEYS.wave)))) ** 2);
export const waveIn = (t: number, duration = lasts): number => {
  const K = keysFor(duration);
  const k = max(0, min(1, (t - K.ends) / (K.gone - K.ends)));
  return 0.4 + 15 * (1 - k ** 1.7);
};
/** The two waves of golden strokes along the floor: one runs out from where he stood, one runs in to where he is. */
export function wavesAt({ t, x, z }: Cast, hero: { x: number; z: number }, duration = lasts): [Wave, Wave] {
  const K = keysFor(duration);
  return [
    { x, z, radius: waveOut(t), way: 1, power: smooth(K.wave, K.wave + 0.12, t) * (1 - smooth(K.crossed - 0.4, K.crossed, t)) },
    { x: hero.x, z: hero.z, radius: waveIn(t, duration), way: -1, power: smooth(K.ends, K.ends + 0.12, t) * (1 - smooth(K.gone - 0.05, K.gone, t)) },
  ];
}

/** Seconds that have gone by for the nightmares since the card was played. */
const HOURS = 300;
const world = [0];
for (let i = 0; i < HOURS; i++) world.push(world[i]! + (paceOf({ sight: { t: ((i + 0.5) / HOURS) * lasts, x: 0, z: 0, heading: 0 } }) * lasts) / HOURS);
export function worldAt(t: number, duration = lasts): number {
  if (duration === lasts) {
    const at = max(0, min(HOURS - 1e-6, (t / lasts) * HOURS));
    const i = Math.floor(at);
    return mix(world[i]!, world[i + 1]!, at - i);
  }
  const clamped = max(0, min(duration, t));
  const K = keysFor(duration);
  if (clamped <= KEYS.wave) return clamped;
  if (clamped <= K.ends) return KEYS.wave + (clamped - KEYS.wave) * 0.14;
  return KEYS.wave + (K.ends - KEYS.wave) * 0.14 + (clamped - K.ends) * 0.55;
}

/** The second in which the wave out passes a place `r` metres away. */
export const passes = (r: number): number => KEYS.wave + (KEYS.crossed - KEYS.wave) * (1 - Math.sqrt(max(0, 1 - max(0, r - 0.5) / REACH)));
/** The same for the wave in, around where he is now. */
export const returns = (r: number, duration = lasts): number => {
  const K = keysFor(duration);
  return K.ends + (K.gone - K.ends) * max(0, 1 - (r - 0.4) / 15) ** (1 / 1.7);
};
export const TURN = PI * 2;
