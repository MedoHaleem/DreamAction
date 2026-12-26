import { RIVER as R } from "../../../src/levels/meets/bridge";
import { hex } from "../../../src/ui/campaign/town/mesh";
import { add, along, DUST, odd, type Strokes, type V } from "../../arena/midnight/scene-strokes";
import { type Spray, thrownAt } from "./bridge-spray";
import { bodyAt, COS, near, neckAt, noseAt, onHead, SIN, waveAt, weatherAt } from "./bridge-stage";
import { type Hour, off, thrown, wet } from "./bridge-strokes";
import { mix, smooth } from "./camera";

/** All of the water, once it comes back: mist that hangs, sheets that fall, and a few drops. */

const PALE = hex("#c9f4e4");
/** One sheet on its way since `age` seconds: its end is where the first of it is now, and its root where the last of it is. */
function flung(air: Spray, from: V, v: V, age: number, long: number, wide: number, thick: number, seed: number, g = 11): void {
  if (age <= 0) return;
  const [a, m, c] = [Math.max(0, age - long), Math.max(0, age - long / 2), age].map((at) => thrownAt(from, v, at, g)) as [V, V, V];
  air.sheet(a, along(along(a, c, 0.5), m, 2), c, wide * (0.6 + 0.9 * Math.min(1, age * 1.6)), thick * 0.8, seed);
}

/** The river as it goes: spray over its edge, that stays behind it. */
function leaves(air: Spray, { t }: Hour): void {
  if (t < R.ebb || t > R.face) return;
  for (let i = 0; i < 46; i++) {
    const [x, ago] = [58 + 46 * odd(i, 1), 0.34 * odd(i, 2)];
    const z = weatherAt(t - ago).front - 3 - 1.9 * Math.sin(x * 0.19);
    if (Math.abs(z - 116) < 8 && x > 67) continue;
    air.mist([x, -3.2 + 1.3 * odd(i, 3) + 1.5 * ago, z], 0.9 + 3 * ago, 0.62 * (1 - ago / 0.36), 1200 + i, PALE);
  }
}
/** The wave: smoke off its lip, the blow on the landing, and what runs over the planks. */
function breaks(to: Strokes, air: Spray, { t, clock }: Hour): void {
  const wave = waveAt(t);
  if (wave && t >= R.breath) {
    const close = t >= R.wave;
    for (let i = 0; i < 30; i++) {
      const x = close ? 64 + 38 * odd(i, 1) : 44 + 88 * odd(i, 1);
      const age = (clock * (0.5 + 0.4 * odd(i, 2)) + odd(i, 3)) % 1;
      const at: V = [x, -2.4 + wave.high * (1 + 0.1 * age), wave.front + wave.high * (0.45 * wave.hangs - 0.25 * age)];
      // Far off it is only a haze along the edge.
      air.mist(at, wave.high * (close ? 0.09 + 0.16 * age : 0.16 + 0.2 * age), (close ? 0.5 : 0.24 * smooth(9, 16, wave.high)) * Math.sin(Math.PI * age), i);
    }
  }
  // Before it comes a bank of mist, and he stands dark before that.
  if (wave && t < R.wave) for (let i = 0; i < 26; i++) {
    const comes = smooth(R.breath - 0.2, R.breath + 0.7, t);
    air.mist([68 + 40 * odd(i, 5) + 0.8 * clock * off(i, 6), -2.9 + 2.6 * odd(i, 7) ** 2, 82 + 10 * comes + 5 * off(i, 8)], 1.8 + 2.8 * odd(i, 9), 0.62 * comes, 60 + i, PALE);
  }
  const since = t - R.strikes;
  if (since < 0 || since > 2.2) return;
  // After the cut it stands between the lens and what comes, and only a little of it may.
  const thin_ = t < R.head ? 1 : 0.18;
  // Along the whole edge it goes up like a curtain and leans over the landing.
  for (let i = 0; i < 19; i++) {
    const x = 69 + 25 * ((i + 0.5 * odd(i, 11)) / 19);
    const v: V = [1.6 * off(i, 12), 7 + 6 * odd(i, 13), 3.5 + 4 * odd(i, 14)];
    flung(air, [x, -1.3, 108.7], v, since - 0.12 * odd(i, 15), 0.5 + 0.2 * odd(i, 16), 0.9 + 0.7 * odd(i, 17), 0.8 * thin_ * (1 - smooth(0.9, 1.5, since)), 100 + i);
  }
  for (let i = 0; i < 34; i++) {
    const [k, x] = [smooth(0, 1.6, since + 0.1 * odd(i, 21)), 68 + 27 * odd(i, 22)];
    air.mist([x, -0.6 + (1.5 + 6.5 * odd(i, 23)) * k - 1.5 * k * k, 108 + 5 * k * odd(i, 24)], 1 + 2.6 * k, 0.42 * thin_ * smooth(0, 0.12, since) * (1 - smooth(0.7, 2.1, since)), 150 + i);
  }
  if (t < R.head) thrown(to, since, { at: [81, -1.2, 108.6], wide: [13, 0.6, 0.5], v: [0, 14, 5], wild: [3, 0, 3], count: 70, lasts: 1.2, big: 0.09, seed: 2000, late: 0.18 });
  // It breaks on him, and goes by on both sides.
  for (let i = 0; i < 6; i++) flung(air, near(0.9, 0.9 * off(i, 31), 0), [-SIN * 2 + 2.4 * off(i, 32), 3.4 + 1.6 * odd(i, 33), -COS * 2], since - 0.12 - 0.05 * i, 0.3, 0.22, 0.8 * (1 - smooth(0.4, 0.8, since)), 190 + i);
  // A sheet of it goes over the planks, round his feet, and off the other side.
  for (let i = 0; i < 100; i++) {
    const [x, runs] = [69.5 + 23 * odd(i, 21), since * (9 + 7 * odd(i, 22)) - 2.5 * odd(i, 23)];
    const z = 109.3 + runs;
    if (runs < 0 || z > 123) continue;
    const thin = 1 - smooth(0.5, 1.6, since);
    to.add([x, -0.95, z - 1.7], [x + 0.25 * off(i, 24), -0.9, z - 0.7], [x + 0.4 * off(i, 25), -0.94, z], (0.1 + 0.22 * odd(i, 26)) * thin, wet(i), 0, i + 3000, DUST, 0.6, true);
  }
}
/** Its foremost end drags the water after it, all of it streams, and where it goes through the river there stands a cloud. */
function coils(to: Strokes, air: Spray, { t, clock }: Hour): void {
  if (t < R.wave || t >= R.ends - 0.3) return;
  const lies = bodyAt(t)!;
  const early = t < R.whole;
  // Behind the nose, along the way it came.
  if (t < R.head + 0.2) for (let i = 0; i < 9; i++) {
    const p = noseAt(t - 0.04 * i);
    if (p && p[1] > -2 && t - 0.04 * i > R.wave) air.mist([p[0] + 0.7 * off(i, 1), p[1] - 0.2 * i, p[2]], 1 + 0.22 * i, 0.5 * (1 - i / 9), 200 + i);
  }
  // Behind him as well, for as long as the sky is white: he is the smallest thing there, and must not be lost.
  if (t >= R.whole && t < R.eyes) for (let i = 0; i < 7; i++) air.mist([87.6 + 1.5 * odd(i, 41) + 0.6 * i - 2, -1.4 + 0.3 * odd(i, 42), 110.6 + odd(i, 43)], 2 + 0.8 * odd(i, 44), 0.85, 680 + i, PALE);
  // Curtains off its under side: long ones first, then only threads.
  const [streams, still] = [early ? 1 : t < R.eyes ? 0.8 : 0.45, 1 - smooth(R.yields, R.stands, t)];
  for (let i = 0; i < 34; i++) {
    const back = 5 + 118 * ((i + 0.6 * odd(i, 2)) / 34);
    const from = lies.path.at(lies.far - back).p;
    if (from[1] < 1.5) continue;
    const [top, long] = [from[1] - lies.low - 1.1, (2.4 + 3.4 * odd(i, 3)) * (0.8 + 0.2 * Math.sin(clock * 2 + i))];
    const foot = Math.max(-1.5, top - long);
    if (foot > top - 0.6) continue;
    const sway = 0.35 * off(i, 4);
    air.sheet([from[0], top, from[2]], [from[0] + sway * 0.4, mix(top, foot, 0.35), from[2]], [from[0] + sway, foot, from[2]], 0.4 + 0.55 * odd(i, 5), 0.75 * streams * still, 230 + i);
  }
  // Mist round where it stands in the river: behind it, so that it is dark before something light.
  for (const [n, x] of [71.8, 77.5, 83.2].entries()) for (const side of [-1, 1]) {
    const since = t - R.coils[n]! + (side > 0 ? -0.1 : 0.12);
    if (since < 0) continue;
    const seed = 300 + n * 20 + (side > 0 ? 10 : 0);
    for (let i = 0; i < (side > 0 ? 2 : 6); i++) {
      const grown = smooth(0, 0.9, since);
      // On this side only a little, or it would hide what it is to show.
      const high = (1 + (side > 0 ? 0.8 : 4.6) * odd(seed + i, 1)) * grown * (early ? 1 : 0.55);
      air.mist([x + 2.6 * off(seed + i, 2) + 0.4 * Math.sin(clock * 0.6 + i), -1.6 + high, 116 + side * (12.6 + 1.5 * odd(seed + i, 3))], 1.2 + (side > 0 ? 0.6 : 2) * grown, (t >= R.head && t < R.whole ? 0.16 : early ? 0.55 : 0.4) * smooth(0, 0.15, since), seed + i);
    }
    for (let i = 0; i < 6; i++) flung(air, [x + 1.3 * off(seed + i, 5), -1.6, 116 + side * 11.6], [2.6 * off(seed + i, 6), 7 + 4 * odd(seed + i, 7), side * (1 + 2 * odd(seed + i, 8))], since - 0.03 * i, 0.5, 0.45 + 0.3 * odd(seed + i, 9), 0.85 * (1 - smooth(0.9, 1.4, since)), 400 + seed + i);
    // As it goes down again the river closes over it.
    const sinks = smooth(R.name + 0.3, R.yields + 0.1, t) * (1 - smooth(R.stands, R.ends - 0.1, t));
    if (sinks > 0) for (let i = 0; i < 3; i++) air.mist([x + 1.8 * off(seed + i, 11), -1 + 1.6 * sinks, 116 + side * 12], 1 + 1.6 * sinks, 0.4 * sinks, seed + i + 700);
  }
  if (early) thrown(to, t - R.coils[0]!, { at: [77.5, 7, 116], wide: [6, 2, 6], v: [0, 1, 0], wild: [1.5, 0, 3], count: 60, lasts: 1.3, big: 0.06, seed: 4200, late: 0.5 });
}
/** The head comes through: a crown of sheets round its neck, a cloud behind it, and all it had in its jaws runs out of them. */
function tower(to: Strokes, air: Spray, { t, clock }: Hour): void {
  const neck = neckAt(t);
  if (!neck) return;
  const since = t - R.breaks + 0.07;
  const foot: V = [neck.x, -1.6, neck.z];
  if (t < R.eyes) {
    for (let i = 0; i < 24; i++) {
      const [a, s] = [(i / 24) * Math.PI * 2 + 0.3 * off(i, 1), 900 + i];
      const [x, z] = [Math.cos(a), Math.sin(a)];
      flung(air, add(foot, [x * 1.7, 0, z * 1.7]), [x * (3 + 2 * odd(s, 2)), (5.5 + 4.5 * odd(s, 3)) * (z > 0.1 ? 0.55 : 1), z * (3 + 2 * odd(s, 4))], since - 0.16 * odd(s, 5), 0.55 + 0.25 * odd(s, 6), 0.6 + 0.6 * odd(s, 7), (t >= R.whole ? 0.9 : z > 0 ? 0.22 : 0.6) * (1 - smooth(0.7, 1.15, since)), s, 13);
    }
    for (let i = 0; i < 22; i++) {
      const [k, a] = [smooth(0, 1.3, since + 0.1 * odd(i, 11)), odd(i, 12) * Math.PI * 2];
      // More of it on the far side than before it.
      const at: V = add(foot, [Math.cos(a) * (2 + 2.6 * k) + SIN * 1.6, (1 + 7 * odd(i, 13)) * k - 1.6 * smooth(0.8, 2.4, since), Math.sin(a) * (2 + 2.6 * k) + COS * 1.6]);
      air.mist(at, 1.2 + 2.2 * k, (t >= R.whole ? 0.5 : Math.sin(a) > 0 ? 0.1 : 0.25) * smooth(0, 0.1, since), 940 + i);
    }
    // The river parts before it, to both sides.
    const [s, c] = [Math.sin(neck.heading), Math.cos(neck.heading)];
    for (let i = 0; i < 14; i++) {
      const [side, back] = [i % 2 ? 1 : -1, 0.2 * i - 0.6];
      const from: V = [foot[0] + side * c * 1.3 - s * back, -1.6, foot[2] - side * s * 1.3 - c * back];
      flung(air, from, [side * c * (5 + 2 * odd(i, 51)) + s * 2, 2.6 + 2.2 * odd(i, 52), -side * s * (5 + 2 * odd(i, 53)) + c * 2], t - R.head + 0.1 - 0.035 * i, 0.4, 0.7 + 0.4 * odd(i, 54), 0.95 * (1 - smooth(0.45, 0.85, t - R.head)), 1000 + i);
    }
    thrown(to, since, { at: foot, wide: [2.2, 0.5, 2.2], v: [0, 15, 0], wild: [4.5, 0, 4.5], count: 90, lasts: 1.5, big: 0.1, seed: 6000, late: 0.25, g: 15 });
  } else for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + clock * 0.2;
    air.mist(add(foot, [Math.cos(a) * 2.2, 0.5 + 0.5 * odd(i, 14), Math.sin(a) * 2.2]), 1.1 + 0.5 * odd(i, 15), 0.32, 970 + i);
  }
  // Out of its jaws, off its cheeks and its horns, along the way it has just come.
  const dry = t < R.whole ? 0.22 : t < R.eyes ? 0.8 : 0.35 * (1 - smooth(R.eyes, R.gasps, t));
  const spots: readonly V[] = [[0.42, -0.3, 0.9], [-0.42, -0.3, 0.9], [0.5, -0.25, 0.35], [-0.5, -0.25, 0.35], [0.6, 0, -0.3], [-0.6, 0, -0.3], [0.25, -0.4, 1.3], [-0.25, -0.4, 1.3]];
  spots.forEach((spot, i) => {
    const long = (0.4 + 0.25 * odd(i, 41)) * (t < R.whole ? 0.8 : t < R.eyes ? 1.1 : 0.7);
    const cut = t < R.eyes ? R.head : R.eyes;
    const [a, m, c] = [0, long / 2, long].map((ago) => add(onHead(Math.max(cut, t - ago), spot), [0, -6.5 * ago * ago, 0])) as [V, V, V];
    if (t > R.breaks) air.sheet(a, along(along(a, c, 0.5), m, 2), c, neck.size * (0.1 + 0.08 * odd(i, 42)), 0.8 * dry, 980 + i);
  });
}

export function floods(water: Strokes, drops: Strokes, air: Spray, hour: Hour): void {
  leaves(air, hour);
  breaks(water, air, hour);
  coils(drops, air, hour);
  tower(drops, air, hour);
  // The sky of the level cannot be seen through mist, so that is gone before the storm's own sky is.
  const { t } = hour;
  if (t > R.yields) for (let i = 0; i < air.count; i++) air.thins(i, 1 - smooth(R.yields, 15.2, t));
}
