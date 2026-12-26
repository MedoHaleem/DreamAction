import { RIVER as R } from "../../../src/levels/meets/bridge";
import type { V3 } from "../../../src/arena/banisher";
import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import { add, along, DUST, LIGHT, odd, type Strokes, TAU, type V } from "../../arena/midnight/scene-strokes";
import { bedAt } from "./bridge-bed";
import { floods } from "./bridge-floods";
import type { Spray } from "./bridge-spray";
import { bagAt, COS, eyeAt, HIM, lampAt, HIS, near, onHead, SIN, weatherAt } from "./bridge-stage";
import { mix, smooth } from "./camera";

/** Everything of the scene that is laid down in strokes: wind, smoke, what glitters on the bed, water in the air, lightning, and the roar. */

const [FOAM, SPRAY, GLASS, EMBER, AMBER, GOLD, SMOKE, WHITE] = ["#eefcf2", "#a9dccb", "#49b79c", "#ff4a22", "#ffb02e", "#ffd75e", "#4d7a78", "#ffffff"].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];
export interface Hour { t: number; clock: number; hero: { x: number; y: number; z: number }; lens: V3 }
/** Strokes for what is solid, for drops, and for light; and what hangs in the air and lets light through. */
interface Layers { water: Strokes; spray: Strokes; light: Strokes; air: Spray }
/** From -1 to 1, always the same for the same stroke. */
export const off = (seed: number, more: number): number => odd(seed, more) * 2 - 1;
export const wet = (seed: number): Rgb => (odd(seed, 91) < 0.45 ? FOAM : odd(seed, 91) < 0.8 ? SPRAY : GLASS);

interface Throw { at: V; wide: V; v: V; wild: V; count: number; lasts: number; big: number; seed: number; g?: number; late?: number; glow?: number; paint?: (seed: number) => Rgb }
/** Water that something has thrown up at a moment: `since` seconds ago. It flies, tears, and falls. */
export function thrown(to: Strokes, since: number, { at, wide, v, wild, count, lasts, big, seed, g = 11, late = 0, glow, paint = wet }: Throw): void {
  if (since < 0 || since > lasts * 1.3 + late) return;
  for (let i = 0; i < count; i++) {
    const s = seed + i;
    const [life, age] = [lasts * (0.55 + 0.7 * odd(s, 1)), since - late * odd(s, 2)];
    if (age < 0 || age > life) continue;
    const [fast, from] = [[v[0] + wild[0] * off(s, 3), v[1] * (0.35 + 0.8 * odd(s, 4)), v[2] + wild[2] * off(s, 5)] as V, [at[0] + wide[0] * off(s, 6), at[1] + wide[1] * odd(s, 7), at[2] + wide[2] * off(s, 8)] as V];
    const place = (a: number): V => [from[0] + fast[0] * a, from[1] + fast[1] * a - (g / 2) * a * a, from[2] + fast[2] * a];
    const long = 0.06 + 0.2 * odd(s, 9) ** 1.5;
    const k = age / life;
    to.add(place(Math.max(0, age - long)), place(Math.max(0, age - long / 2)), place(age), big * (0.25 + 1.2 * odd(s, 10) ** 2.5) * Math.min(1, k * 6 + 0.3) * (1 - k ** 3), paint(s), glow ?? 0, s, glow ? LIGHT : DUST, 0.5);
  }
}

// ---------- Before ----------

/** The last of the wind lies down, stroke by stroke. */
function wind(to: Strokes, { t, lens }: Hour): void {
  if (t > 1.5) return;
  const run = 9 * (Math.min(t, R.hush) - Math.min(t, R.hush) ** 2 / (2 * R.hush));
  for (let i = 0; i < 46; i++) {
    const at: V = [lens[0] + 3 + 16 * odd(i, 1) - run * (0.7 + 0.6 * odd(i, 2)), -0.6 + 5 * odd(i, 3), lens[2] + 9 * off(i, 4) * 0.3];
    const sinks = smooth(0.4, 1.4, t);
    to.add(add(at, [1.6 * (1 - 0.7 * sinks), 0.1, -0.4]), add(at, [0.6, 0.12 * Math.sin(i), -0.1]), add(at, [-0.8, -0.5 * sinks, 0.3]), 0.05 * (0.5 + odd(i, 5)) * (1 - smooth(0.5, 1.4, t)) * smooth(0, 0.15, t), i % 3 ? SMOKE : SPRAY, 0.5, i, LIGHT, 0.4);
  }
}

const LAMPS: readonly V[] = [[57.6, 4.35, 111.85], [57.6, 4.35, 120.15], ...[70.6, 91.6].flatMap((x): V[] => [[x, 3.66, 108.3], [x, 3.66, 123.7]]), [84, 0.24, 108.7], [84, 0.24, 123.3]];
/** What is left of a flame: sparks that drop, a thread of smoke that stands still in the air. And the same light when it catches again. */
function wicks(to: Strokes, { t }: Hour): void {
  LAMPS.forEach((at, n) => {
    const { out, on } = lampAt(at[0], at[2]);
    const seed = 300 + n * 40;
    thrown(to, t - out, { at, wide: [0.15, 0.1, 0.15], v: [0, 1.4, 0], wild: [1.5, 0, 1.5], count: 14, lasts: 0.6, big: 0.035, seed, g: 7, glow: 1.6, paint: (s) => (s % 3 ? GOLD : EMBER) });
    thrown(to, t - on, { at, wide: [0.1, 0.1, 0.1], v: [0, 1.8, 0], wild: [2.4, 0, 2.4], count: 12, lasts: 0.4, big: 0.05, seed: seed + 20, g: 3, glow: 1.9, paint: () => GOLD });
    const since = t - out;
    if (since < 0 || since > 2.2) return;
    for (let i = 0; i < 5; i++) {
      const low = 0.3 + i * 0.34;
      const grown = smooth(low * 0.25, low * 0.25 + 0.4, since) * (1 - smooth(1.2, 2.2, since));
      const p = (h: number): V => [at[0] + 0.12 * Math.sin(h * 3 + n + i * 0.4), at[1] + h, at[2] + 0.1 * Math.cos(h * 2.6 + n)];
      to.add(p(low), p(low + 0.22), p(low + 0.46), (0.03 + 0.02 * i) * grown, SMOKE, 0.7, seed + i, DUST, 0.7);
    }
  });
}
/** The bed is wet, and all the light there is lies on it in splinters. */
function glitter(to: Strokes, { t, clock }: Hour): void {
  if (t < R.ebb || t >= R.wave) return;
  const { front } = weatherAt(t);
  // Where the eye is to be the brightest thing, the bed is dull.
  const dull = t >= R.below && t < R.breath ? 0.3 : 1;
  for (let i = 0; i < 260; i++) {
    const [x, z] = [60 + 43 * odd(i, 1), 80 + 56 * odd(i, 2)];
    if (z < front + 5 || (Math.abs(z - 116) < 7.6 && x > 68)) continue;
    const twinkles = Math.max(0, Math.sin(clock * (1.6 + 2.4 * odd(i, 3)) + i * 2.4)) ** 2;
    const fresh = Math.exp(-Math.max(0, z - front) * 0.03);
    const y = bedAt(x, z) + 0.13;
    // The nearer to his lamp, the more of them are his.
    const warm = odd(i, 8) < Math.exp(-Math.hypot(x - HIS[0], z - HIS[2]) / 13) * 1.2 && t < R.ducks;
    const half = 0.15 + 0.5 * odd(i, 4) ** 2;
    const [dx, dz] = [half * Math.cos(1.1 * off(i, 7)), half * Math.sin(1.1 * off(i, 7))];
    to.add([x - dx, y, z - dz], [x, y, z + 0.16 * off(i, 5)], [x + dx, y, z + dz], (0.03 + 0.06 * odd(i, 6)) * (0.2 + 0.8 * twinkles) * dull, warm ? GOLD : i % 4 ? SPRAY : FOAM, 0.55 + 0.5 * twinkles + 0.4 * fresh + (warm ? 0.5 : 0), i, LIGHT, 0.6, true);
  }
  // The edge of the river runs off, white and torn, and leaves rags behind.
  if (t > R.face + 0.2) return;
  for (let i = 0; i < 230; i++) {
    const x = 56 + 50 * odd(i, 21);
    const z = front - 3 - 1.9 * Math.sin(x * 0.19) - 0.8 * Math.sin(x * 0.57 + 1) + 1.3 * off(i, 22);
    if (Math.abs(z - 116) < 7.6 && x > 68) continue;
    const [y, half] = [-3.1 + 0.9 * odd(i, 23), 0.5 + 0.9 * odd(i, 24)];
    to.add([x - half, y - 0.1, z + 0.5 * off(i, 25)], [x, y + 0.2, z], [x + half, y - 0.1, z + 0.5 * off(i, 26)], 0.14 + 0.22 * odd(i, 27), i % 5 ? FOAM : SPRAY, 0, i + 1000, DUST, 0.5);
  }
  for (let i = 0; i < 170; i++) {
    const [x, lag] = [58 + 46 * odd(i, 11), 1.5 + 13 * odd(i, 12) ** 2];
    const z = front - 2.4 - 1.9 * Math.sin(x * 0.19) + lag;
    if (z < 74 || (Math.abs(z - 116) < 7.6 && x > 68)) continue;
    const y = bedAt(x, z) + 0.2;
    to.add([x + 0.3 * off(i, 13), y, z + 0.6], [x, y, z + 0.2], [x + 0.9 * off(i, 14), y + 0.12, z - 0.5], (0.09 + 0.16 * odd(i, 15)) * Math.exp(-lag * 0.14), i % 3 ? FOAM : SPRAY, 0, i + 500, DUST, 0.5, true);
  }
}
/** Drops that have stopped before his face, each with the last lamp in it. */
function drops(to: Strokes, { t }: Hour): void {
  if (t < R.face || t >= R.below) return;
  const lit = 1 - smooth(R.ducks - 0.05, R.ducks + 0.08, t);
  for (let i = 0; i < 34; i++) {
    const at = near(0.1 + 1.1 * odd(i, 1), 1.5 * off(i, 2), 0.95 + 1.15 * odd(i, 3));
    const big = 0.011 + 0.012 * odd(i, 4);
    to.add(add(at, [0, big * 1.5, 0]), at, add(at, [0, -big * 1.6, 0]), big, lit > 0.5 && i % 2 ? GOLD : FOAM, 0.6 + 0.9 * lit, i, LIGHT, 1.2);
  }
}
/** Its look comes up between the planks: a fan of light through the gaps, from the edge to his feet, and he stands in it. */
function gaps(to: Strokes, { t }: Hour): void {
  if (t < R.below || t >= R.breath) return;
  const opens = smooth(R.opens, R.opens + 0.18, t);
  if (opens <= 0) return;
  const [, , middle] = eyeAt(t);
  for (let i = 0; i < 20; i++) {
    const x = 92.69 - 0.46 * i;
    const [far, wide] = [i / 20, (2.6 - 0.09 * i) * opens];
    const z = mix(middle, HIM.z, Math.min(1, i / 3)) + 0.2 * off(i, 3);
    to.add([x, -0.95, z - wide], [x, -0.95, z], [x, -0.95, z + wide], (0.1 + 0.03 * odd(i, 4)) * (1 - 0.85 * far), i % 3 ? AMBER : EMBER, 1.5 - far, i + 700, LIGHT, 0.5, true);
  }
}

// ---------- Light ----------

/** One bolt from the top of the sky down behind its head, with its branches; then once more, thinner. */
function lightning(to: Strokes, { t }: Hour): void {
  for (const [n, from] of [R.flash, R.flash + 0.24].entries()) {
    const since = t - from;
    if (since < 0 || since > 0.34) continue;
    const strong = (n ? 0.6 : 1) * (1 - smooth(0.1, 0.34, since));
    const bolt = (a: V, b: V, count: number, wide: number, seed: number): V[] => {
      const all = Array.from({ length: count + 1 }, (_, i): V => add(along(a, b, i / count), [4.5 * off(seed + i, 1), 2 * off(seed + i, 2), 0], i % count ? 1 : 0));
      for (let i = 0; i < count; i++) for (const again of [0, 0.5]) {
        // Laid twice, half a piece apart, so that no gap shows.
        if (again && i === count - 1) continue;
        const [a, b, c] = again ? [along(all[i]!, all[i + 1]!, 0.5), all[i + 1]!, along(all[i + 1]!, all[i + 2]!, 0.5)] : [all[i]!, along(all[i]!, all[i + 1]!, 0.5), all[i + 1]!];
        to.add(a, b, c, wide * strong, WHITE, 2.4, seed + i, LIGHT, 0.95);
      }
      return all;
    };
    const x = n ? 60 : 75;
    const trunk = bolt([x - 5, 58, 62], [x, 2, 66], 13, 0.42, 7000 + n * 200);
    bolt(trunk[3]!, [x + 9, 17, 62], 5, 0.22, 7060 + n * 200);
    bolt(trunk[5]!, [x - 19, 9, 62], 5, 0.2, 7090 + n * 200);
  }
}
/** What burns in its bag shows through its teeth as it draws breath: the light that he stands in. */
function burnsIn(light: Strokes, { t, clock }: Hour): void {
  if (t < R.gasps || t > R.stands) return;
  const hot = smooth(R.gasps, R.roars, t) * (1 - smooth(R.yields, R.stands, t)) * bagAt(t);
  for (let i = 0; i < 26; i++) {
    const k = (clock * (0.8 + odd(i, 1)) + odd(i, 2)) % 1;
    // Drawn in before the roar, blown out with it.
    const far = t < R.roars ? 2.6 * (1 - k) : 5 * k;
    const [a, r] = [odd(i, 3) * TAU, 0.12 + 0.24 * far];
    const p = (more: number): V => onHead(t, [Math.cos(a) * r * (1 + more * 0.1), -0.25 + Math.sin(a) * r * (1 + more * 0.1), 0.7 + far + more]);
    light.add(p(-0.22), p(-0.1), p(0), 0.035 * hot * Math.sin(Math.PI * k), i % 3 ? EMBER : AMBER, 1.8, 7700 + i, LIGHT, 0.4);
  }
}
/** The roar: rings of torn air out of its mouth, drops driven flat, and mist that it blows past him. */
function roar(to: Strokes, light: Strokes, air: Spray, { t, lens, hero }: Hour): void {
  if (t < R.roars || t > R.stands) return;
  const still = smooth(R.roars, R.roars + 0.06, t) * (1 - smooth(R.yields, R.stands, t));
  const mouth = onHead(t, [0, -0.12, 0.95]);
  // Past him and past the lens on all sides, with the jaws in the middle.
  const long = Math.hypot(lens[0] - mouth[0], lens[1] - mouth[1], lens[2] - mouth[2]);
  const way: V = [(lens[0] - mouth[0]) / long, (lens[1] - mouth[1]) / long, (lens[2] - mouth[2]) / long];
  const side: V = [COS, 0, -SIN];
  const about = (far: number, r: number, a: number): V => [mouth[0] + way[0] * far + side[0] * Math.cos(a) * r, mouth[1] + way[1] * far + Math.sin(a) * r, mouth[2] + way[2] * far + side[2] * Math.cos(a) * r];
  for (let n = 0; n < 4; n++) {
    const k = (t * 2.1 + n / 4) % 1;
    const [far, r] = [0.3 + (long + 2) * k, 0.4 + 3.4 * k];
    for (let i = 0; i < 14; i++) {
      const s = 8000 + n * 20 + i;
      const a = (i / 14) * TAU + n + 0.3 * off(s, 1);
      const wide = (0.02 + 0.02 * k) * Math.sin(Math.PI * Math.min(1, k * 2.1)) * still * (odd(s, 2) < 0.7 ? 1 : 0);
      light.add(about(far, r, a - 0.24), about(far + 0.15, r * 1.05, a), about(far, r, a + 0.24), wide, i % 3 ? SPRAY : FOAM, 0, s, DUST, 0.8);
    }
  }
  for (let i = 0; i < 26; i++) {
    const s = 8100 + i;
    const k = (t * (1.1 + 0.5 * odd(s, 1)) + odd(s, 2)) % 1;
    const at = about(0.8 + (long - 1) * k, 0.9 + (1.2 + 2 * odd(s, 3)) * k, odd(s, 4) * TAU);
    // None of it between him and the lens: it goes by on both sides.
    const [px, pz] = [at[0] - lens[0], at[2] - lens[2]];
    const [hx, hz] = [hero.x - lens[0], hero.z - lens[2]];
    const aside = Math.abs(px * hz - pz * hx) / Math.hypot(hx, hz);
    const behind = Math.hypot(px, pz) - Math.hypot(hx, hz);
    air.mist(at, 0.5 + 1.3 * k, 0.4 * Math.sin(Math.PI * k) * still * Math.max(smooth(1.2, 2.4, aside), smooth(1, 2, behind)), s);
  }
  for (let i = 0; i < 90; i++) {
    const s = 8200 + i;
    const k = (t * (1.8 + odd(s, 1)) + odd(s, 2)) % 1;
    const [far, a] = [(long + 3) * k, odd(s, 3) * TAU];
    const r = 0.9 + (1.4 + 2 * odd(s, 4)) * k;
    const at = about(far, r, a);
    if (at[1] < -0.9) continue;
    const ember = i % 4 === 0;
    to.add(about(far - 0.5 - 0.6 * k, r - 0.25, a - 0.08), about(far - 0.25 - 0.3 * k, r - 0.1, a - 0.03), at, (ember ? 0.022 : 0.021) * (0.5 + odd(s, 6)) * still, ember ? EMBER : FOAM, ember ? 1.8 : 0, s, ember ? LIGHT : DUST, 0.4);
  }
}

export function paintRiver({ water, spray, light, air }: Layers, hour: Hour): void {
  wind(water, hour);
  wicks(light, hour);
  glitter(water, hour);
  drops(light, hour);
  gaps(light, hour);
  floods(water, spray, air, hour);
  lightning(light, hour);
  burnsIn(light, hour);
  roar(water, light, air, hour);
}
