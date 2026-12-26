import { type Machine, mix, odd, smooth, TURN } from "./clock-state";

/** The clouds around the great clock and at its feet: where every whorl of them stands. No WebGL here. */

const { sin, cos, exp, hypot } = Math;
export const WHORLS = 24;
/** Before its feet they are drawn out along the ground, this much wider than high. */
export const FLAT = 0.42;
/** The clouds hang this far behind the dial and before it, in metres. */
export const BEHIND = 15;
export const BEFORE = 13;
/** The black sun: which way it stands from the middle, how far off, and how wide it is once it is whole. */
export const SUN = { at: 0.66, from: 31, r: 5.2 } as const;

/** How far out the storm reaches, in metres. */
export const wideAt = (storm: number): number => 26 + 23 * storm;
/** How far everything at `r` metres from the heart is pushed outwards by the blows that still run through the storm. */
export const shoved = (m: Machine, r: number): number => m.kicks.reduce((sum, { t, amp }) => sum + 4.2 * amp * exp(-(((r - 60 * t) / 11) ** 2)) * exp(-t * 0.8), 0);

/**
 * Four numbers a whorl: right and up of the dial's middle, how wide it is and a number of its own. Later ones lie before
 * earlier ones. The first is the body of the storm itself; more of them come up with every hour.
 */
export function stormOf(m: Machine, out: Float32Array = new Float32Array(WHORLS * 4)): Float32Array {
  const size = wideAt(m.storm);
  out.set([0, 0, size * 0.86, 0.37]);
  for (let i = 1; i < WHORLS; i++) {
    const born = i < 13 ? 0 : 0.38 + 0.42 * odd(i, 81);
    const there = smooth(born - 0.06, born + 0.1, m.storm);
    const a = i * 2.399963 + 0.5 * odd(i, 82) + m.air * 0.011;
    const big = i % 6 === 2 ? 0.44 : mix(0.22, 0.33, odd(i, 83));
    const far = size * (big > 0.4 ? 0.7 : mix(0.56, 0.84, odd(i, 84)));
    const r = far + shoved(m, far);
    out.set([sin(a) * r, cos(a) * r * 0.94, size * big * there * (1 + 0.035 * sin(m.air * 0.4 + i * 1.7)), (i * 0.618) % 1], i * 4);
  }
  return out;
}

/** The bank of cloud out of which it stands, before its feet: low in the middle, so that the figure six stays free. It drifts by, and whorls are born and die only at its ends. */
export function bankOf(m: Machine, out: Float32Array = new Float32Array(WHORLS * 4)): Float32Array {
  for (let i = 0; i < WHORLS; i++) {
    const u = ((i * 0.618034) % 1 + m.air * 0.0016) % 1;
    const x = mix(-86, 86, u);
    const off = Math.abs(x);
    const wide = mix(3.4, 6, odd(i, 91)) * smooth(0, 0.16, u) * smooth(1, 0.84, u) * (1 + 0.04 * sin(m.air * 0.5 + i));
    const top = -1.8 + 4.2 * smooth(13, 30, off) - 3.5 * smooth(40, 80, off) + 2.2 * (odd(i, 92) - 0.5) * smooth(10, 20, off);
    const push = shoved(m, hypot(x, 17)) * 0.35;
    out.set([x + Math.sign(x) * push, top - 17 - wide * 0.92 + push * 0.3, wide, (i * 0.618 + 0.2) % 1], i * 4);
  }
  return out;
}

/** Right and up of the middle, how wide it is, and how much of it has turned to dawn. It comes up soon after ten. */
export function sunOf(m: Machine): readonly [number, number, number, number] {
  const from = SUN.from + shoved(m, SUN.from) * 0.4;
  const there = m.mode === "fallen" ? 1 : smooth(0.55, 0.585, m.storm);
  return [sin(SUN.at) * from, cos(SUN.at) * from, SUN.r * there * (1 + 0.02 * sin(m.clock * 0.7)), m.dawn];
}

/** A bird is a body and two wings; the whole flock goes around the dial, before it and behind it. */
export const BIRDS = 22;
export interface Bird {
  /** Right, up and towards him, from the dial's middle. */
  at: readonly [number, number, number];
  /** Which way it flies in the picture, in radians past twelve, and how high its wings are: -1..1. */
  heading: number;
  wings: number;
  span: number;
}
export function birdsOf(m: Machine): Bird[] {
  if (m.fled >= 0.995) return [];
  // Every blow of the bell throws them up; then they gather again.
  const scare = m.kicks.reduce((sum, { t, amp }) => sum + amp * smooth(0, 0.5, t) * exp(-t * 0.9), 0);
  return Array.from({ length: BIRDS }, (_, i): Bird => {
    const place = (t: number): readonly [number, number, number] => {
      const a = t * mix(0.15, 0.19, odd(i, 101)) + odd(i, 102) * 2.6 + (i % 3) * 0.5 + 0.12 * sin(t * 0.7 + i);
      const r = mix(17, 29, odd(i, 103)) * (1 + 0.28 * scare) + 75 * m.fled;
      return [sin(a) * r, cos(a) * r * 0.42 + mix(3, 15, odd(i, 104)) + 5 * scare + 30 * m.fled + 0.8 * sin(t * 0.9 + i * 2), 6 + cos(a + 1.1) * 9];
    };
    const [at, next] = [place(m.clock), place(m.clock + 0.2)];
    // A few beats, and then it glides.
    const beats = 0.35 + 0.65 * smooth(-0.3, 0.4, sin(m.clock * 0.8 + i * 2.3) + 2 * scare);
    return { at, heading: Math.atan2(next[0] - at[0], next[1] - at[1]), wings: 0.25 + beats * sin(m.clock * mix(8, 10, odd(i, 105)) + i * TURN * 0.37), span: mix(1.15, 1.6, odd(i, 106)) };
  });
}
