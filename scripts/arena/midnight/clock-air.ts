import type { V3 } from "../../../src/arena/banisher";
import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import { corner, inWorld } from "./clock-pose";
import { HEART, leafAngle, leafBone, RINGS, wheelBone, wheelOf, WHEELS } from "./clock-shape";
import { BURSTS, fallenBy, held, LOOSE, type Machine, mix, odd, SHUTS, shutsAt, smooth, TURN } from "./clock-state";
import { birdsOf } from "./clock-storm";

/** What flies around the great clock: dust, embers, splinters and the light that pours out of it. No WebGL here. */

const { sin, cos, sqrt } = Math;
/** Sixteen numbers a stroke: start and width, bend and glow, end and seed, colour and what it is. */
export const SIZE = 16;
export const [LIGHT, MATTER] = [0, 1];
/** Brush strokes that face whoever looks: each is a curve from `a` over `b` to `c`, `wide` metres to either side. */
export class Strokes {
  readonly data: Float32Array;
  count = 0;
  constructor(readonly most: number) {
    this.data = new Float32Array(most * SIZE);
  }
  add(a: V3, b: V3, c: V3, wide: number, color: Rgb, glow: number, seed: number, kind = LIGHT): void {
    if (this.count >= this.most || wide < 0.03) return;
    const { data } = this;
    let i = this.count++ * SIZE;
    data[i++] = a[0]; data[i++] = a[1]; data[i++] = a[2]; data[i++] = wide;
    data[i++] = b[0]; data[i++] = b[1]; data[i++] = b[2]; data[i++] = glow;
    data[i++] = c[0]; data[i++] = c[1]; data[i++] = c[2]; data[i++] = seed;
    data[i++] = color[0]; data[i++] = color[1]; data[i++] = color[2]; data[i] = kind;
  }
}
export const MOST = 840;

const REDS: readonly Rgb[] = [hex("#ff5a30"), hex("#ff3a22"), hex("#e01f24"), hex("#c01030"), hex("#ff7a48")];
const DUST: readonly Rgb[] = [hex("#8a7686"), hex("#6d5b70"), hex("#8f7350"), hex("#594a62")];
const pick = (list: readonly Rgb[], k: number): Rgb => list[Math.min(list.length - 1, Math.floor(k * list.length))]!;

const FEATHER: Rgb = [0.012, 0.012, 0.035];
const RUST: readonly Rgb[] = [hex("#a8622c"), hex("#7c4326"), hex("#c07a38")];
const DAWN: readonly Rgb[] = [hex("#f0b48c"), hex("#d98f8a"), hex("#8c6a86"), hex("#5b4a70")];
/** What falls out of the sky, and where on it its trail begins: the bone, a point of it, when it breaks off, and the number by which it tumbles. */
const FALLING = [
  ...[...LOOSE.leaves].map(([leaf, from]) => ({ bone: leafBone(1, leaf), at: [sin(leafAngle(RINGS[1]!, leaf)) * 18.8, cos(leafAngle(RINGS[1]!, leaf)) * 18.8, 0] as V3, from, seed: leaf + 40 })),
  ...[...LOOSE.wheels].map(([i, from]) => ({ bone: wheelBone(i), at: [...wheelOf(WHEELS[i]!).at] as V3, from, seed: i })),
];

/** How far a ring of light has run, `t` seconds after its stroke, in metres. It starts around the heart, not on it. */
export const reached = (t: number, loud: number): number => 6.4 + mix(24, 43, loud) * (1 - (1 - held(t / RUNS)) ** 1.7);
export const RUNS = 1.35;
/** How many rings of light can be seen at once. */
export const WAVES = 4;
export interface Wave {
  r: number;
  /** 0..1. */
  strong: number;
  /** The figure that it leaves free, in radians past twelve; -1 for none. */
  free: number;
  seed: number;
}
/** The rings of light that run outwards from the heart: the newest is bright, the one before it half as bright, and older ones die away fast. A loud one has an echo. */
export function wavesOf(m: Machine): Wave[] {
  const waves: Wave[] = [];
  // After the eleventh stroke of midnight everything holds its breath, the light too.
  const eleventh = m.mode === "midnight" ? m.strokes.find(({ hour }) => hour === 11) : undefined;
  const still = eleventh ? 1 - smooth(0.35, 0.62, eleventh.t) : 1;
  [...m.strokes].reverse().forEach(({ t, loud, hour }, age) => {
    for (const echo of loud > 0.7 && age === 0 ? [0, 0.15, 0.3, 0.45] : [0]) {
      const since = t - echo;
      if (since <= 0 || since >= RUNS) continue;
      const strong = [1, 0.5, 0.16][age] ?? 0;
      const fade = smooth(0, 0.05, since) * (1 - since / RUNS) ** 0.7 * mix(0.55, 1, loud) * strong * (echo ? 0.6 : 1) * (hour === 12 ? 1 : still);
      if (fade > 0.02 && waves.length < WAVES) waves.push({ r: reached(since, loud), strong: fade, free: hour ? ((hour % 12) / 12) * TURN : -1, seed: age * 7 + echo * 31 + (hour ?? 0) * 3.7 });
    }
  });
  return waves;
}

/** `bones` tell where the pieces are that fall. */
export function paintAir(m: Machine, out: Strokes, bones?: Float32Array): void {
  out.count = 0;
  const { clock, open, heat, heart } = m;
  const at = (a: number, r: number, z: number): V3 => inWorld([sin(a) * r, cos(a) * r, z], clock);
  /** Before the rings, by right and up. */
  const at2 = (x: number, y: number): V3 => inWorld([x, y, 4], clock);
  /** Outwards from the heart. */
  const ray = (a: number, r0: number, r1: number, z0: number, z1: number, bend: number, wide: number, color: Rgb, glow: number, seed: number): void =>
    out.add(at(a, r0, z0), at(a + bend, (r0 + r1) / 2, (z0 + z1) / 2), at(a + bend * 1.4, r1, z1), wide, color, glow, seed);

  // A flock of birds, no bigger than birds are: next to them one sees how big the clock is.
  birdsOf(m).forEach(({ at: [x, y, z], heading, wings, span }, i) => {
    const [ex, ey] = [sin(heading), cos(heading)];
    // Seen a little from below, so that the wings are drawn together along its way and beat up and down.
    for (const side of [-1, 1]) out.add(
      inWorld([x + ex * 0.28 * span, y + ey * 0.28 * span, z], 0), inWorld([x + side * 0.55 * span - ex * 0.05, y + 0.62 * wings * span + 0.12, z + side * 0.4], 0),
      inWorld([x + side * 1.15 * span - ex * 0.5 * span, y + (0.75 * wings - 0.22) * span, z + side * 0.7], 0), 0.23 * span, m.dawn > 0.4 ? [0.10, 0.06, 0.12] : FEATHER, 0, i * 2 + side + 1500, MATTER);
  });

  // Rust trickles out of the teeth at two places, more of it with every hour, and tells how deep it falls.
  const trickles = m.mode === "hours" ? smooth(0.4, 0.7, m.storm) : m.mode === "midnight" ? 1 - open : 0;
  if (trickles > 0) for (let i = 0; i < 30; i++) {
    const life = (m.air * 0.42 + i / 30 + 0.05 * odd(i, 111)) % 1;
    const [x, y] = i % 2 ? [-10.6, -6.2] : [11.8, -5.2];
    const [dx, down] = [(odd(i, 112) - 0.5) * (0.5 + 2.6 * life), 9.5 * life * life + 1.5 * life];
    const long = 0.35 + 1.5 * life;
    const thin = trickles * smooth(0, 0.08, life) * (1 - smooth(0.55, 1, life)) * mix(0.1, 0.2, odd(i, 113));
    const grain = pick(RUST, odd(i, 114));
    out.add(at2(x + dx * 0.8, y - down + long), at2(x + dx, y - down), at2(x + dx * 1.1, y - down - long * 0.5), thin, [grain[0] * m.shade, grain[1] * m.shade, grain[2] * m.shade], 0, i + 1600, MATTER);
  }

  // The light that pours out between the open rings, dash after dash.
  const pours = open * held(heart / 2.4);
  if (pours > 0.02) for (let i = 0; i < 56; i++) {
    const life = (m.air * mix(0.35, 0.75, odd(i, 1)) + odd(i, 2)) % 1;
    const a = ((i + odd(i, 3) * 0.9) / 56) * TURN + 0.1 * sin(m.air * 0.4);
    const far = mix(28, 48, odd(i, 4) ** 1.5) * mix(0.55, 1, pours);
    const r = mix(20, far, life ** 0.8);
    const thin = smooth(0, 0.15, life) * (1 - smooth(0.55, 1, life)) * sqrt(pours);
    ray(a, r, r + mix(5, 13, odd(i, 5)) * thin, 0.5, mix(2, -3, life), 0.05 * (odd(i, 6) - 0.5), mix(0.14, 0.36, odd(i, 7)) * thin, pick(REDS, odd(i, 8) * 0.9), mix(1.7, 0.7, life) * mix(0.35, 1, pours), i);
  }

  // The twelfth stroke throws light and splinters at him.
  if (m.burst !== null && m.burst < 1.7) {
    const t = m.burst;
    for (let i = 0; i < 110; i++) {
      const fast = mix(26, 62, odd(i, 11));
      const run = fast * (1 - Math.exp(-t * 2.1)) / 2.1 * 2;
      const thin = smooth(0, 0.05, t) * (1 - smooth(0.5 + 0.8 * odd(i, 12), 0.9 + 0.8 * odd(i, 12), t));
      const a = ((i + odd(i, 13)) / 110) * TURN;
      const z = HEART.z + run * 0.28 * odd(i, 14);
      const long = mix(17, 4, smooth(0, 0.9, t)) * (0.4 + odd(i, 15));
      ray(a, 4 + run, 4 + run + long, z, z + long * 0.2, 0, mix(0.14, 0.42, odd(i, 16)) * thin, pick(REDS, odd(i, 17)), 2, i + 300);
    }
  }

  // Every stroke of the bell shakes the dust of years out of the teeth.
  m.strokes.forEach(({ t, loud }, n) => {
    const count = Math.round(12 + 34 * loud);
    for (let i = 0; i < count; i++) {
      const since = t - 0.05 - 0.5 * odd(i, 31 + n);
      if (since <= 0 || since > 2.3) continue;
      const a = (odd(i, 32) - 0.5) * 5.4;
      const r = odd(i, 33) < 0.55 ? 19.4 : odd(i, 33) < 0.8 ? 13 : 11;
      const [x, y] = [sin(a) * r + (odd(i, 34) - 0.5) * 2 * since, cos(a) * r - 1.4 * since - 2.6 * since * since];
      const thin = smooth(0, 0.12, since) * (1 - smooth(1.1, 2.3, since)) * mix(0.7, 1.2, loud);
      const long = 0.7 + 0.7 * since;
      out.add(inWorld([x, y + long, 3.4], clock), inWorld([x + 0.3 * since, y, 3.4], clock), inWorld([x + 0.7 * since * (odd(i, 37) - 0.3), y - long * 0.6, 3.4], clock), mix(0.08, 0.2, odd(i, 35) ** 2) * thin, pick(DUST, odd(i, 36)), 0, i + 500, MATTER);
    }
  });

  // Once it has lost, its heart bursts: one last spray, which falls and goes out.
  const over = m.fallen === null ? -1 : m.fallen - BURSTS;
  if (over > 0 && over < 2.6) for (let i = 0; i < 110; i++) {
    const lasts = mix(0.9, 2.5, odd(i, 51));
    if (over > lasts) continue;
    const a = ((i + odd(i, 52)) / 110) * TURN;
    const fast = mix(7, 34, odd(i, 53) ** 1.4);
    /** Thrown out, slowed down by the air, and then it falls. */
    const flies = (t: number): V3 => {
      const run = (fast * (1 - Math.exp(-2 * t))) / 2;
      return inWorld([sin(a) * (2 + run), cos(a) * (2 + run) - 3.4 * t * t, HEART.z + 3 + run * 0.2], clock);
    };
    const back = mix(0.16, 0.34, odd(i, 54));
    const thin = smooth(0, 0.04, over) * (1 - smooth(0.45, 1, over / lasts));
    out.add(flies(Math.max(0, over - back)), flies(Math.max(0, over - back * 0.45)), flies(over), mix(0.14, 0.4, odd(i, 55)) * thin, pick(REDS, held(odd(i, 56) * 0.5 + 0.7 * (over / lasts))), mix(2, 0.35, smooth(0, 0.8, over / lasts)), i + 900);
  }
  // And every leaf that slams shut strikes sparks along its cut.
  if (m.fallen !== null) for (let leaf = 0; leaf < 12; leaf++) {
    const since = m.fallen - shutsAt(leaf / 12) - SHUTS.takes;
    if (since <= 0 || since > 0.8) continue;
    for (let i = 0; i < 9; i++) {
      const [seed, a] = [leaf * 9 + i, (leaf / 12) * TURN + (odd(leaf * 9 + i, 61) - 0.5) * 0.5];
      const r = mix(13.2, 18.4, odd(seed, 62));
      const [vx, vy] = [(odd(seed, 63) - 0.5) * 13, 3 + 7 * odd(seed, 64)];
      const flies = (t: number): V3 => inWorld([sin(a) * r + vx * t, cos(a) * r + vy * t - 9 * t * t, 3 + 3 * t], clock);
      out.add(flies(Math.max(0, since - 0.12)), flies(Math.max(0, since - 0.05)), flies(since), mix(0.12, 0.26, odd(seed, 65)) * (1 - since / 0.8), pick(REDS, odd(seed, 66)), 1.6 * (1 - since), seed + 1100);
    }
  }

  // What falls draws dust and sparks behind it, all the way down from where it broke off.
  if (m.fallen !== null && bones) for (const { bone, at: middle, from, seed } of FALLING) {
    const since = m.fallen - from;
    if (since <= 0 || since > 3.6) continue;
    const p = corner(bones, bone, middle);
    const [now, newest] = [fallenBy(since), Math.floor(since / 0.055)];
    for (let k = 0; k < 24 && newest - k >= 0; k++) {
      const n = newest - k;
      const age = since - n * 0.055;
      const behind = now - fallenBy(n * 0.055);
      const [spark, one] = [n % 3 === 0, seed * 40 + n];
      const lasts = spark ? 0.75 : 1.3;
      if (now > 68 || age > lasts) continue;
      const [ox, oy] = [(odd(one, 121) - 0.5) * (1.6 + 2.4 * age), (odd(one, 122) - 0.5) * 1.6 + (spark ? -3 * age * age : -0.6 * age)];
      const x = p[0] - (odd(seed, 3) - 0.5) * 0.18 * behind + ox;
      const [y, z] = [p[1] + behind + oy, p[2] - 0.1 * behind];
      const long = spark ? 0.5 : 0.8 + 1.1 * age;
      out.add([x, y + long, z], [x + 0.3 * (odd(one, 123) - 0.5), y, z], [x + ox * 0.25, y - long * 0.6, z], (spark ? 0.2 : 0.34 + 0.3 * age) * (1 - (age / lasts) ** 2), spark ? pick(REDS, odd(one, 124)) : pick(DUST, odd(one, 124)), 1.6 * (1 - age / lasts), one + 1700, spark ? LIGHT : MATTER);
    }
  }

  // When it is over, splinters and dust hang in the first light, and hardly move.
  const calm = m.fallen === null ? 0 : smooth(2.8, 5.5, m.fallen);
  if (calm > 0) for (let i = 0; i < 90; i++) {
    const a = odd(i, 131) * TURN + clock * 0.012;
    const r = mix(9, 34, odd(i, 132)) + 1.5 * sin(clock * 0.2 + i);
    const [x, y, z] = [sin(a) * r, cos(a) * r * 0.85 + ((clock * mix(0.1, 0.4, odd(i, 133)) + 9 * odd(i, 134)) % 9) - 4.5, mix(2, 12, odd(i, 135))];
    const rise = ((clock * mix(0.1, 0.4, odd(i, 133)) + 9 * odd(i, 134)) % 9) / 9;
    const [tip, long] = [clock * 0.3 * (odd(i, 136) - 0.5) + i, mix(0.25, 0.7, odd(i, 137) ** 3)];
    out.add(inWorld([x - cos(tip) * long, y - sin(tip) * long, z], 0), inWorld([x, y + 0.05, z], 0), inWorld([x + cos(tip) * long, y + sin(tip) * long, z], 0), calm * mix(0.09, 0.2, odd(i, 138)) * smooth(0, 0.15, rise) * (1 - smooth(0.85, 1, rise)), i % 3 ? pick(DAWN, 0.45 * odd(i, 139)) : DAWN[3]!, 0, i + 2000, MATTER);
  }

  // Embers that the hot wheels strike.
  const embers = Math.round(70 * held(heat * 1.3 - 0.03));
  for (let i = 0; i < embers; i++) {
    const life = (m.air * mix(0.18, 0.4, odd(i, 41)) + odd(i, 42)) % 1;
    const a = odd(i, 43) * TURN + life * mix(0.5, 1.4, odd(i, 44));
    const r = mix(8, 20, odd(i, 45)) + life * mix(3, 13, odd(i, 46));
    const thin = smooth(0, 0.1, life) * (1 - smooth(0.6, 1, life));
    const rise = life * life * 6;
    const [p, q] = [inWorld([sin(a) * r, cos(a) * r + rise, 3], clock), inWorld([sin(a + 0.05) * (r + 0.4), cos(a + 0.05) * (r + 0.4) + rise + 0.3, 3], clock)];
    out.add(p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 0.1, p[2]], q, mix(0.12, 0.26, odd(i, 47)) * thin, pick(REDS, odd(i, 48)), 1.3, i + 700);
  }
}
