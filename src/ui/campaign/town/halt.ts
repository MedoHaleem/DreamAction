import { along, RUN_CONTACT, RUN_DROP } from "./gait";
import { smoothstep } from "./sdf";
import { ankle, type Step, strideLength, tipped } from "./steps";

/**
 * How a run comes to a stand, after docs/campaign/reference/run/v3.mp4: the foot in the air lands well ahead and
 * brakes, the other one lands where he will stand, and the first closes beside it. All of it is settled when the
 * player lets go, so that every foot stays where it is put.
 */
export interface Halt {
  /** Speed and place in the stride when he let go. */
  from: number;
  stride: number;
  /** Seconds from one landing to the next at the pace he had. */
  step: number;
  /** The foot that brakes, 0 for the left. */
  first: 0 | 1;
  /** Seconds after letting go: the braking foot lands and lifts, the second lands, the body stands, the braking foot has closed up. */
  brakes: number;
  lifts: number;
  stands: number;
  rest: number;
  closed: number;
  /** Metres from where he let go to the braking foot. */
  mark: number;
  /** Seconds and metres since then, and the metres still to go. */
  t: number;
  gone: number;
  left: number;
  /** Seconds since he set off again before he stood; 0 until then. */
  dropped: number;
}

/** How much longer the last two steps take than those of the run. */
const SLOWER = [1.15, 1.4] as const;
/** Seconds the braking foot needs in the air to reach further ahead; with less, the foot after it brakes. */
const READY = 0.08;
/** Seconds in which the stop takes over from the run, and gives way to it again. */
const TAKE_OVER = 0.12;
export const HALT_FADE = 0.18;
/** Metres the braking foot lands ahead of the hips, and how far behind them it can stay down. */
const AHEAD = 0.36;
const BEHIND = 0.36;
/** Metres a foot is held clear of the ground until it comes down, and the seconds that takes. */
const CLEAR = 0.05;
const COMES_DOWN = 0.07;
/** Where the feet stand at last, left then right. */
export const STAND = [0.045, -0.035] as const;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const bump = (from: number, to: number, t: number): number => Math.sin(Math.PI * Math.max(0, Math.min(1, (t - from) / (to - from)))) ** 2;

/** Metres covered `t` seconds after letting go, with nothing in the way. */
const covered = (from: number, rest: number, t: number): number => from * (Math.min(t, rest) - Math.min(t, rest) ** 2 / (2 * rest));

export function planHalt(from: number, stride: number): Halt {
  const step = Math.min(0.36, strideLength(from) / from / 2);
  const next = (0.5 - (stride % 0.5)) * 2 * step;
  const late = next < READY;
  const first = (stride < 0.5) === late ? 0 : 1;
  const brakes = late ? next + step : next;
  const stands = brakes + step * SLOWER[0];
  const rest = stands + step;
  const mark = covered(from, rest, brakes) + AHEAD;
  let lifts = brakes;
  while (lifts < stands + 0.03 && covered(from, rest, lifts) - mark < BEHIND) lifts += 0.005;
  return { from, stride, step, first, brakes, lifts, stands, rest, closed: stands + step * SLOWER[1], mark, t: 0, gone: 0, left: (from * rest) / 2, dropped: 0 };
}

/** How far the stride has come since he let go; every foot lands when its share of it is full. */
export function strideOf({ step, brakes, stands }: Halt, t: number): number {
  return (Math.min(t, brakes) + Math.max(0, Math.min(t, stands) - brakes) / SLOWER[0] + Math.max(0, t - stands) / SLOWER[1]) / (step * 2);
}

export interface Halted {
  weight: number;
  /** Ankles relative to the hips' own place on the ground, left then right. `wide` goes from the running track, 0, to standing, 1. */
  feet: (Step & { wide: number })[];
  height: number;
  /** Degrees forward. */
  lean: number;
  /** How much is left of the running arms, the turning hips and the fists, 1 to 0. */
  arms: number;
  go: number;
  fist: number;
}

export function halted(halt: Halt): Halted {
  const { from, stride, step, first, brakes, lifts, stands, closed, mark, t, gone, left, dropped } = halt;
  const length = strideLength(from);
  const even = (i: number, at: number): Step => ankle(stride + i * 0.5 + strideOf(halt, at), length, RUN_CONTACT, 1 - 0.55 * smoothstep(0, stands, at));
  const mix = (a: Step, b: Step, k: number): Step => ({ y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k), pitch: lerp(a.pitch, b.pitch, k) });
  /** A foot that landed on its heel a moment ago. */
  const landed = (z: number, since: number): Step => tipped(z, 14 * (1 - smoothstep(0, 0.09, since)), 0);

  /** A foot on its way to where it lands at `lands`: it would skim the ground if it were as low as there any sooner. */
  const held = (foot: Step, share: number, lands: number): Step => ({ ...foot, y: foot.y + CLEAR * share * Math.min(1, (lands - t) / COMES_DOWN) });

  const braking = (): Step & { wide: number } => {
    // A wall that stops him sooner stops his foot as well.
    const at = Math.min(mark - gone, left + AHEAD);
    // In the air it goes for a spot ahead of the hips; the mark itself is out of reach until he gets there.
    if (t < brakes) {
      const share = smoothstep(brakes - step, brakes, t);
      return { ...held(mix(even(first, t), landed(Math.min(at, AHEAD + 0.06), 0), share), share, brakes), wide: 0 };
    }
    const heelUp = (at_: number): number => -38 * smoothstep(lifts - 0.13, lifts, at_);
    if (t < lifts) {
      const flat = landed(at, t - brakes);
      const up = tipped(at, heelUp(t), 0);
      return { ...(t < brakes + 0.09 ? flat : up), wide: 0 };
    }
    const s = Math.min(1, (t - lifts) / (closed - lifts));
    const k = smoothstep(0, 1, s);
    const along_ = lerp(at, left + STAND[first]!, k);
    return { ...tipped(along_, s < 0.55 ? lerp(heelUp(lifts), 5, smoothstep(0, 0.55, s)) : 5 * (1 - smoothstep(0.55, 1, s)), 0.075 * Math.sin(Math.PI * s) ** 1.3), wide: k };
  };

  const standing = (): Step & { wide: number } => {
    const i = 1 - first;
    const goal = left + STAND[i]!;
    if (t >= stands) return { ...landed(goal, t - stands), wide: 1 };
    // It may still be down from the run: then it stays there until its time to leave the ground.
    const phase = (stride + i * 0.5) % 1;
    const down = Math.max(0, (RUN_CONTACT - (brakes > step ? phase - 1 : phase)) * step * 2);
    const slower = (at: number): number => from * at - gone;
    const now = even(i, t);
    const share = smoothstep(down + (stands - down) * 0.35, stands, t);
    const late = t < down ? slower(t) : Math.max(0, from * down - covered(from, halt.rest, down)) * (1 - smoothstep(down, stands, t));
    return { ...held(mix({ ...now, z: now.z + late }, landed(Math.min(goal, AHEAD + 0.06), 0), share), share, stands), wide: share };
  };

  const feet = first === 0 ? [braking(), standing()] : [standing(), braking()];
  const caught = smoothstep(brakes - 0.04, brakes + 0.12, t);
  const up = smoothstep(stands - 0.02, closed, t);
  const run = 0.945 - along(RUN_DROP, (stride + strideOf(halt, t)) * 2, true);
  return {
    weight: smoothstep(0, TAKE_OVER, t) * (1 - smoothstep(0, HALT_FADE, dropped)),
    feet,
    // The knees take the weight at both landings.
    height: lerp(lerp(run, 0.892, caught), 0.935, up) - 0.018 * bump(stands, stands + 0.24, t),
    lean: lerp(lerp(11.5, -3, smoothstep(0, brakes + 0.14, t)), 1.5, up) + 3 * bump(stands, closed, t),
    arms: 1 - smoothstep(brakes, closed, t),
    go: 1 - smoothstep(brakes, closed, t),
    fist: 1 - smoothstep(stands, closed, t),
  };
}

