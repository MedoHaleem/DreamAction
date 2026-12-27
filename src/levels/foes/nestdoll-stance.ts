import { smooth } from "../world";

/**
 * How a nesting doll holds itself, from its act and the second alone: its body is one hard egg that tips over the rim of its base,
 * so rules and picture work out the same place for its knob and its wood. In the metres of the largest one; the others are the same,
 * made smaller.
 */
export interface Stance {
  /** Radians it is tipped over: forward, and to its left. */
  nod: number;
  lean: number;
  /** Turned about its own axis, before it tips. */
  spin: number;
  /** Lifted off the floor, and moved from where the rules have it. */
  up: number;
  forth: number;
  left: number;
  /** How far its upper half stands open at the front, beyond the gap it was made with, and turned like a head. */
  gape: number;
  twist: number;
  /** How tall it is, pressed or stretched; what it loses in height it gains in width. */
  tall: number;
  /** How large, for the moment in which it comes. */
  grown: number;
}

/** Its outline: half its width at each height, and what turns and hangs where. */
export const DOLL = {
  rows: [[0, 0.427], [0.03, 0.475], [0.075, 0.475], [0.143, 0.39], [0.357, 0.54], [0.568, 0.6], [0.837, 0.612], [0.995, 0.586], [1.273, 0.485], [1.56, 0.463], [1.744, 0.425], [1.883, 0.33], [1.97, 0.18], [2, 0.05]],
  seam: 0.837,
  hinge: -0.5,
  knob: { up: 0.584, out: 0.63 },
} as const;
const BASE = { up: 0.03, r: 0.475 } as const;

/** Seconds of every act that the rules wait for, and of what happens within them. */
export const BEATS = {
  rise: 1,
  /** Thrown out of the larger one: it lands, and stands again. */
  out: { lands: 0.34, lasts: 0.8 },
  dazed: 1.7,
  flinch: 0.2, stagger: 0.9,
  windup: 1.05, slam: { hits: 0.3, lasts: 0.42 }, rest: 2.2,
  gape: 0.85, snap: { hits: 0.2, lasts: 0.42 }, settle: 1.35,
  crouch: 0.8, leap: { hits: 0.24, lasts: 0.46 }, sprawl: 1.3,
} as const;
/** Radians: how far it leans back before it falls on him, and how it lies on its belly. */
const REARS = 0.32;
const LIES = 1.4;
/** One half step of its rocking walk: it turns on one side of its base so far to either side, and comes on by as much as that takes it. */
const PIVOT = { r: 0.45, turn: 0.44 } as const;
export const STEP_LONG = 2 * PIVOT.r * Math.sin(PIVOT.turn);
/** One hop, in the metres of the largest. */
export const HOP_LONG = 2.7;

const frac = (x: number): number => x - Math.floor(x);
const { PI, sin, cos } = Math;

type Keys = readonly (readonly [second: number, value: number])[];
/** Through all keys in one flow: it stops only where it turns back. */
function led(keys: Keys, t: number): number {
  const last = keys.length - 1;
  if (t <= keys[0]![0]) return keys[0]![1];
  if (t >= keys[last]![0]) return keys[last]![1];
  const i = keys.findIndex(([at]) => at > t) - 1;
  const slope = (n: number): number => (keys[n + 1]![1] - keys[n]![1]) / (keys[n + 1]![0] - keys[n]![0]);
  const speed = (n: number): number => (n === 0 || n === last || slope(n - 1) * slope(n) <= 0 ? 0 : (2 * slope(n - 1) * slope(n)) / (slope(n - 1) + slope(n)));
  const long = keys[i + 1]![0] - keys[i]![0];
  const x = (t - keys[i]![0]) / long;
  const [x2, x3] = [x * x, x * x * x];
  return keys[i]![1] * (2 * x3 - 3 * x2 + 1) + speed(i) * long * (x3 - 2 * x2 + x) + keys[i + 1]![1] * (3 * x2 - 2 * x3) + speed(i + 1) * long * (x3 - x2);
}
/** A round thing that was knocked: it rocks, less and less, and is still after `lasts`. */
const rocks = (t: number, lasts: number, hz: number, damp: number): number => (t <= 0 ? 0 : Math.exp(-damp * t) * sin(2 * PI * hz * t) * (1 - smooth(lasts * 0.7, lasts, t)));

/** What it knows besides the second: metres it has gone, by its own size; seconds of its own; a number that no other has. */
export interface Going {
  way: number;
  clock: number;
  seed: number;
}

export function stanceOf(act: string, t: number, { way, clock, seed }: Going): Stance {
  const own = seed * 1.7;
  const still: Stance = { nod: 0, lean: 0, spin: 0, up: 0, forth: 0, left: 0, gape: 0, twist: 0, tall: 1, grown: 1 };
  /** Never quite at rest on so round a base. */
  const sways = (much: number): Partial<Stance> => ({ nod: much * sin(clock * 1.5 + own), lean: much * 1.3 * sin(clock * 1.1 + own * 2), gape: 0.03 + 0.03 * sin(clock * 2.1 + own) });
  switch (act) {
    case "stand":
      return still;
    case "idle":
      // Its habit: the head looks aside while the body stays, and comes back with a jerk.
      return { ...still, ...sways(0.028), twist: 0.42 * sin(own + Math.floor((clock + own) / 2.9) * 2.4) * smooth(0.7, 1.5, (clock + own) % 2.9) * (1 - smooth(2.45, 2.62, (clock + own) % 2.9)) };
    case "rock": {
      const n = Math.floor(way / STEP_LONG);
      const k = way / STEP_LONG - n;
      const side = n % 2 === 0 ? 1 : -1;
      const spin = side * Math.asin((2 * k - 1) * sin(PIVOT.turn));
      return { ...still, spin, left: side * PIVOT.r * (cos(PIVOT.turn) - cos(spin)), lean: side * 0.13 * sin(PI * k), nod: 0.035, twist: -spin * 0.75, gape: 0.03 + 0.07 * (1 - smooth(0, 0.3, k)) };
    }
    case "glide":
      // Like a coin that is about to come to rest, and never does.
      return { ...still, nod: 0.075 + 0.085 * cos(clock * 6.4 + own), lean: 0.085 * sin(clock * 6.4 + own), gape: 0.05 + 0.05 * sin(clock * 6.4 + own) };
    case "hop": {
      const k = frac(way / HOP_LONG);
      const side = Math.floor(way / HOP_LONG) % 2 === 0 ? 1 : -1;
      const [down, air] = [0.3, Math.max(0, (k - 0.3) / 0.7)];
      const lag = HOP_LONG * down * 0.5;
      return {
        ...still, up: 0.42 * 4 * air * (1 - air), nod: k < down ? 0.2 * sin((PI * k) / down) - 0.08 * cos((PI * k) / down) : 0.08 * cos(PI * air), lean: side * 0.1 * sin(PI * air),
        forth: k < down ? lag - HOP_LONG * k : -lag + 2 * lag * smooth(0, 1, air), tall: k < down ? 1 - 0.17 * sin((PI * k) / down) : 1 + 0.05 * sin(PI * air),
        gape: 0.16 * sin(PI * air) ** 2,
      };
    }
    case "roll":
      return { ...still, lean: LIES, spin: way / 0.6 };
    case "rise": {
      // One in the other: a small one, a larger one, and there it is.
      const pops = [0.02, 0.3, 0.58];
      const last = pops.reduce((a, b) => (t >= b ? b : a), pops[0]!);
      const from = [0.12, 0.42, 0.7][pops.indexOf(last)]!;
      const to = [0.42, 0.7, 1][pops.indexOf(last)]!;
      const since = t - last;
      return { ...still, grown: from + (to - from) * smooth(0, 0.09, since), tall: 1 + 0.16 * rocks(since, 0.4, 4.5, 7), gape: 0.5 * smooth(0, 0.05, since) * (1 - smooth(0.07, 0.2, since)), lean: 0.09 * rocks(t - 0.62, 0.38, 3.5, 4) };
    }
    case "out": {
      const { lands, lasts } = BEATS.out;
      const air = Math.min(1, t / lands);
      const side = seed % 2 === 0 ? 1 : -1;
      return {
        ...still, up: 1.15 * 4 * air * (1 - air), spin: side * 2 * PI * (smooth(0, 1, air) - 1), nod: 0.16 * rocks(t - lands, lasts - lands, 2.6, 4), lean: side * 0.2 * rocks(t - lands + 0.05, lasts - lands, 2.9, 3.5),
        tall: 1 + 0.07 * sin(PI * air) - 0.2 * rocks(t - lands, 0.3, 3.4, 6), gape: 0.35 * sin(PI * air) + 0.2 * Math.max(0, rocks(t - lands, 0.4, 4, 5)),
      };
    }
    case "flinch":
      return { ...still, nod: -0.13 * sin((PI * t) / BEATS.flinch), lean: 0.07 * sin(own) * sin((PI * t) / BEATS.flinch), gape: 0.12 * sin((PI * t) / BEATS.flinch) };
    case "stagger":
      return { ...still, nod: -0.4 * rocks(t, BEATS.stagger, 1.7, 2.6), lean: 0.22 * sin(own + 1) * rocks(t, BEATS.stagger, 2.1, 2.2), gape: 0.45 * smooth(0, 0.07, t) * (1 - smooth(0.12, 0.45, t)), twist: 0.5 * rocks(t, BEATS.stagger, 2.6, 2.4) };
    case "dazed": {
      // On its back, its knob bare, and it rocks there until it finds its feet.
      const up = BEATS.dazed - 0.5;
      return { ...still, nod: led([[0, 0], [0.24, -LIES * 1.02], [0.32, -LIES * 0.93], [0.4, -LIES], [up, -LIES * 0.98], [up + 0.27, 0.14], [up + 0.38, -0.05], [BEATS.dazed, 0]], t), lean: 0.22 * sin(own + 0.6) * rocks(t - 0.2, up, 1.5, 1.4), spin: 0.5 * rocks(t - 0.18, up, 1.1, 1), gape: 0.1 + 0.16 * Math.max(0, rocks(t - 0.22, 1, 5, 4)) - 0.1 * smooth(up, BEATS.dazed, t) };
    }

    // The large one falls on him with all its length.
    case "windup":
      return { ...still, nod: led([[0, 0], [0.2, 0.1], [0.68, -REARS * 0.97], [BEATS.windup, -REARS]], t) + 0.012 * sin(t * 52) * smooth(0.6, 0.75, t), gape: led([[0, 0.03], [0.2, 0], [0.7, 0.3], [BEATS.windup, 0.36]], t), lean: 0.03 * sin(t * 9) * (1 - smooth(0.4, 0.7, t)) };
    case "slam":
    case "rest": {
      const { hits, lasts } = BEATS.slam;
      const since = act === "slam" ? t - hits : t + lasts - hits;
      if (since < 0) return { ...still, nod: -REARS + (REARS + LIES) * (t / hits) ** 2.3, gape: 0.36 * (1 - t / hits) };
      const end = BEATS.rest + lasts - hits;
      // It lies as heavily as it fell; its weight sits in its base, and brings it up again and too far over.
      const nod = led([[0, LIES], [0.07, LIES - 0.1], [0.15, LIES], [0.2, LIES - 0.03], [0.26, LIES], [0.85, LIES * 0.985], [1.36, -0.27], [1.72, 0.12], [2.02, -0.045], [end, 0]], since);
      return { ...still, nod, lean: 0.05 * rocks(since, 0.8, 3, 4) + 0.07 * rocks(since - 1.1, end - 1.1, 1.3, 1), gape: 0.3 * Math.max(0, rocks(since, 0.6, 3.6, 4)) + led([[0.9, 0], [1.4, 0.22], [1.8, 0.03], [end, 0.03]], since), tall: 1 - 0.05 * rocks(since, 0.3, 4, 8) };
    }

    // The middle one opens at its seam and snaps.
    case "gape":
      return { ...still, nod: led([[0, 0], [0.14, 0.12], [0.5, -0.19], [BEATS.gape, -0.21]], t), gape: led([[0, 0.05], [0.14, -0.03], [0.5, 0.86], [BEATS.gape, 0.92]], t) + 0.03 * sin(t * 61) * smooth(0.42, 0.55, t), tall: led([[0, 1], [0.14, 0.92], [0.5, 1.02], [BEATS.gape, 1.02]], t) };
    case "snap":
      return { ...still, nod: led([[0, -0.21], [BEATS.snap.hits, 0.3], [BEATS.snap.lasts, 0.2]], t), gape: 0.92 * (1 - Math.min(1, t / BEATS.snap.hits) ** 2.6) - 0.05 * smooth(BEATS.snap.hits - 0.02, BEATS.snap.hits + 0.02, t) + 0.12 * Math.max(0, rocks(t - BEATS.snap.hits, 0.22, 5, 5)) };
    case "settle":
      return { ...still, nod: led([[0, 0.2], [0.3, -0.15], [0.62, 0.09], [0.95, -0.03], [BEATS.settle, 0]], t), lean: 0.17 * rocks(t, BEATS.settle, 1.7, 1.6), gape: -0.05 * (1 - smooth(1, BEATS.settle, t)) + 0.09 * Math.abs(sin(t * 21)) * smooth(0.12, 0.2, t) * (1 - smooth(0.45, 0.85, t)), twist: 0.24 * rocks(t, BEATS.settle, 2.2, 1.8) };

    // The small one presses itself down and leaps.
    case "crouch":
      return { ...still, tall: led([[0, 1], [0.12, 1.06], [0.42, 0.72], [BEATS.crouch, 0.7]], t), nod: led([[0, 0], [0.12, 0.05], [0.42, -0.2], [BEATS.crouch, -0.23]], t), lean: 0.035 * sin(t * 58) * smooth(0.36, 0.5, t), gape: led([[0, 0.05], [0.42, 0.18], [BEATS.crouch, 0.24]], t) };
    case "leap": {
      const k = Math.min(1, t / BEATS.leap.lasts);
      return { ...still, up: 1.25 * 4 * k * (1 - k), tall: led([[0, 0.7], [0.08, 1.16], [0.3, 1.02], [BEATS.leap.lasts, 0.96]], t), nod: led([[0, -0.23], [0.2, 0.24], [BEATS.leap.lasts, 0.1]], t), spin: 2 * PI * smooth(0, 1, k), gape: led([[0, 0.24], [0.12, 0.5], [0.27, 0], [BEATS.leap.lasts, 0]], t) };
    }
    case "sprawl": {
      const side = seed % 2 === 0 ? 1 : -1;
      const up = BEATS.sprawl - 0.42;
      return { ...still, lean: side * led([[0, 0], [0.2, LIES], [0.27, LIES * 0.93], [0.34, LIES], [up, LIES * 0.97], [up + 0.24, -0.16], [up + 0.33, 0.05], [BEATS.sprawl, 0]], t), nod: led([[0, 0.1], [0.2, 0]], t), spin: side * 0.55 * rocks(t - 0.12, up, 1.4, 1.5), tall: led([[0, 0.8], [0.12, 1]], t), gape: 0.16 * Math.max(0, rocks(t - 0.18, 0.8, 5, 4)) };
    }
    default:
      return still;
  }
}

type Point = readonly [x: number, y: number, z: number];
/** Where its base has to be so that it neither sinks into the floor nor slides on it: up, and the way it tips. */
export function footOf({ nod, lean }: Pick<Stance, "nod" | "lean">): { tip: number; to: number; up: number; along: number } {
  const [tip, to] = [Math.hypot(nod, lean), Math.atan2(lean, nod)];
  const [s, c] = [sin(tip), cos(tip)];
  const up = -DOLL.rows.reduce((least, [h, r]) => Math.min(least, h * c - r * Math.abs(s)), Infinity);
  return { tip, to, up, along: BASE.r - (BASE.up * s + BASE.r * c) };
}
/** Turns a direction as its body is turned. */
export function turned(stance: Stance, [x, y, z]: Point): Point {
  const [a, b] = [cos(stance.spin), sin(stance.spin)];
  const [px, pz] = [x * a + z * b, z * a - x * b];
  const { tip, to } = footOf(stance);
  // About the floor's own line across the way it tips.
  const [ux, uz] = [sin(to), cos(to)];
  const [on, off] = [px * ux + pz * uz, px * uz - pz * ux];
  const [forth, up] = [on * cos(tip) + y * sin(tip), y * cos(tip) - on * sin(tip)];
  return [forth * ux + off * uz, up, forth * uz - off * ux];
}
/** Where a point of its wood is, in its own metres: `lid` for whatever belongs to the upper half. */
export function placed(stance: Stance, p: Point, lid = false): Point {
  let [x, y, z] = p;
  if (lid) {
    const [c, s] = [cos(stance.gape), sin(stance.gape)];
    const [dy, dz] = [y - DOLL.seam, z - DOLL.hinge];
    [y, z] = [DOLL.seam + dy * c + dz * s, DOLL.hinge + dz * c - dy * s];
  }
  const wide = stance.grown / Math.sqrt(stance.tall);
  const [qx, qy, qz] = turned(stance, [x * wide, y * stance.tall * stance.grown, z * wide]);
  const { to, up, along } = footOf(stance);
  return [qx + stance.left + sin(to) * along, qy + stance.up + up, qz + stance.forth + cos(to) * along];
}
