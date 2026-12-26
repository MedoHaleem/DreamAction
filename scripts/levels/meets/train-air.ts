import { FURNACE as T, meeting } from "../../../src/levels/meets/train";
import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import { add, DUST, LIGHT, odd, type Strokes, TAU, type V } from "../../arena/midnight/scene-strokes";
import { held, mix, smooth } from "./camera";
import { windAt } from "./train-cameras";
import { STRUCK } from "./train-door";
import { holeAt } from "./train-iron";
import { breathAt } from "./train-light";

/** The air of the scene in strokes: everything streams towards the tail, but for the moment in which the fire draws its breath. */

export const [WHITE, YELLOW, ORANGE, EMBER, DEEP, SMOKE, VIOLET, PALE, SOOT, ASH] = ["#fff0c8", "#ffc85a", "#ff8a30", "#ff4a22", "#a02410", "#4a3f7c", "#6a5cb8", "#b9b4ea", "#241a3c", "#a8704e"].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];

/** How far the air has gone past the train, in metres, at each sixtieth of a second. */
const GONE: number[] = [0];
for (let i = 1; i <= T.ends * 60 + 60; i++) GONE.push(GONE[i - 1]! + (34 * windAt(i / 60)) / 60);
const goneAt = (t: number): number => {
  const at = Math.min(GONE.length - 2, Math.max(0, t * 60));
  const i = Math.floor(at);
  return mix(GONE[i]!, GONE[i + 1]!, at - i);
};
const wrap = (v: number, long: number): number => ((v % long) + long) % long;

/** The air of the scene is gone before the player has the camera back. */
const diesAt = (t: number): number => 1 - smooth(T.ends - 0.5, T.ends - 0.06, t);

/** Streaks along the train. The faster the air, the longer they are drawn out; in still air they hang there as motes. */
function streaks(s: Strokes, t: number): void {
  if (t >= T.country && t < T.swallows) return;
  const [gone, wind] = [goneAt(t), windAt(t)];
  const dark = smooth(T.swallows - 0.2, T.swallows + 0.4, t);
  const [from, long] = t < T.country ? [196, 62] : [140, 74];
  // Few before the picture that must be plain, and none across him once he is out.
  const count = t >= T.looms && t < T.comes ? 90 : 210;
  for (let i = 0; i < count; i++) {
    const side = odd(i, 1) < 0.5 ? -1 : 1;
    const low = odd(i, 2) < 0.3;
    if (low && t >= T.looms) continue;
    const x = low ? (odd(i, 3) - 0.5) * 8 : side * (3.4 + 7 * odd(i, 3) ** 1.5);
    const y = low ? 0.5 + 3.8 * odd(i, 4) : -1 + 8.5 * odd(i, 4);
    const fast = 0.8 + 0.5 * odd(i, 5);
    const z = from + wrap(odd(i, 6) * long - gone * fast, long);
    // Not before the lens of the long shot, and soft at both ends of the stretch.
    const far = Math.min(1, (z - from) / 6, (from + long - z) / 6);
    // And none on his back, while everything stands still.
    if (Math.abs(x) < 1.3 && z < 178 && t >= T.breathes && t < T.grips) continue;
    const fire = odd(i, 7) < 0.25 + 0.5 * dark;
    if (!fire && t >= T.looms && t < T.comes) continue;
    const drawn = (fire ? 1.5 : 3.2) * wind * (0.6 + 0.8 * odd(i, 8));
    const bend: V = [Math.sin(t * 2 + i) * 0.12, Math.sin(t * 3 + i * 1.7) * 0.16, 0];
    const at: V = [x + bend[0], y + bend[1], z];
    if (t >= T.bursts && t < T.looms && [-1, 0, 1].some((k) => hidesHim([x, y, z + k * drawn]))) continue;
    const wide = (fire ? 0.035 + 0.045 * odd(i, 9) : 0.05 + 0.09 * odd(i, 9)) * far * diesAt(t) * smooth(T.shuts, T.whistles + 0.3, t) * (fire ? 1 : smooth(0.1, 0.5, Math.abs(wind)));
    const half = Math.max(0.09, Math.abs(drawn) / 2);
    s.add([at[0], at[1], z + half], [at[0] + bend[0], at[1] + bend[1], z], [at[0], at[1] + 0.05, z - half], wide, fire ? (odd(i, 10) < 0.5 ? ORANGE : EMBER) : i % 3 ? VIOLET : PALE, fire ? 1.15 : 0.7, i, fire ? LIGHT : DUST, 0.4);
  }
}

/** Steam that screams out of the whistle, and the smoke of the funnel that comes lower and lower over the cars. */
function plumes(s: Strokes, t: number): void {
  const screams = smooth(T.whistles - 0.35, T.whistles + 0.12, t) * (1 - smooth(T.swallows - 0.4, T.swallows, t));
  if (screams > 0) for (let i = 0; i < 90; i++) {
    const age = wrap(odd(i, 21) + t * (1.5 + odd(i, 22)), 1);
    const [turn, wide] = [odd(i, 23) * TAU, 0.2 + 5.5 * age];
    const at: V = [Math.sin(turn) * wide * 0.42, 6.7 + 5.2 * age ** 0.6 + Math.cos(turn) * wide * 0.3, 202.3 - 24 * age ** 1.3];
    const curl = 0.5 + 1.6 * age;
    s.add(add(at, [0, 0, curl]), add(at, [Math.sin(turn + 1) * curl * 0.5, curl * 0.45, 0]), add(at, [0, 0.1, -curl]), (0.1 + 0.5 * age) * screams * (1 - age ** 3), i % 4 ? PALE : WHITE, 0.95, i + 400, DUST, 0.8);
  }
  const all = smooth(T.whistles, T.country, t) * (1 - smooth(T.bursts + 0.1, T.bursts + 0.7, t));
  if (all > 0 && !(t >= T.country && t < T.swallows)) for (let i = 0; i < 150; i++) {
    const age = wrap(odd(i, 31) + goneAt(t) / 95, 1);
    const [turn, roll] = [odd(i, 32) * TAU, 1 + 6 * age];
    // It rolls about itself on its way, and hangs down on both sides.
    const about = turn + age * 7;
    const at: V = [Math.sin(about) * roll, 10.6 - (t < T.country ? 0 : 4.8) * smooth(0.1, 0.6, age) + Math.cos(about) * roll * 0.62, 211 - 92 * age];
    // Down the long line it must not hang before the lens.
    const near = t < T.breathes ? 1 : smooth(181, 190, at[2]);
    if (at[1] < 4.6) at[1] = 4.6 + (4.6 - at[1]) * 0.4;
    const lit = odd(i, 33) < 0.13 + 0.1 * breathAt(t);
    const curl = 1.2 + 2.2 * age;
    const wide = lit ? 0.08 + 0.08 * odd(i, 34) : 0.35 + 0.7 * odd(i, 34);
    s.add(add(at, [0, 0, curl]), add(at, [Math.cos(about) * curl * 0.7, -Math.sin(about) * curl * 0.7, 0]), add(at, [Math.cos(about) * curl * 0.4, -Math.sin(about) * curl * 0.9, -curl]), wide * all * near * Math.min(1, age * 8, (1 - age) * 5), lit ? DEEP : i % 3 ? SMOKE : i % 2 ? SOOT : VIOLET, lit ? 0.9 : 0.8, i + 600, lit ? LIGHT : DUST, 0.7);
  }
}
/** From above the train is a fuse that burns through the night: fire off the funnel all along the line, sparks from the wheels, and smoke that keeps their light. */
function fuse(s: Strokes, t: number): void {
  if (t < T.country || t >= T.swallows) return;
  const gone = goneAt(t) * 1.6;
  for (let i = 0; i < 420; i++) {
    const age = wrap(odd(i, 121) + gone / 170, 1);
    const smoke = i % 3 === 0;
    const about = odd(i, 122) * TAU + age * 9 + t;
    const roll = (smoke ? 2 + 9 * age : 0.7 + 4.2 * age) * (0.4 + 0.6 * odd(i, 123));
    const at: V = [Math.sin(about) * roll + 5 * Math.sin(age * 5 - t * 1.2) * age, 9.5 + (smoke ? 5 : 1.2) * age + Math.cos(about) * roll * 0.55, 211 - 190 * age ** 1.15];
    const long = 1.6 + 4.5 * age;
    const paint = smoke ? (i % 2 ? SMOKE : VIOLET) : age < 0.1 ? WHITE : age < 0.28 ? YELLOW : age < 0.6 ? ORANGE : i % 2 ? EMBER : DEEP;
    s.add(add(at, [0, 0, long]), add(at, [Math.cos(about) * long * 0.25, 0.3, 0]), add(at, [Math.cos(about) * long * 0.1, 0, -long]), (smoke ? 0.8 + 0.9 * odd(i, 124) : 0.6 + 1.1 * odd(i, 124)) * Math.min(1, age * 14 + 0.25, (1 - age) * 5), paint, smoke ? 0.7 : mix(1.5, 1, age), i + 3000, smoke ? DUST : LIGHT, 0.5);
  }
  // Sparks from the wheels, low along both rails.
  for (let i = 0; i < 160; i++) {
    const age = wrap(odd(i, 131) + gone / (60 + 30 * odd(i, 132)), 1);
    const side = i % 2 ? 1 : -1;
    const at: V = [side * (5.2 + 5 * age * odd(i, 133)), -1.2 + 3 * odd(i, 134) * age - 4 * age * age, 214 - 74 * age];
    s.add(add(at, [0, 0, 1.6]), at, add(at, [side * 0.2, 0.1, -1.6]), (0.1 + 0.14 * odd(i, 135)) * (1 - age), i % 3 ? ORANGE : YELLOW, 1.4, i + 3400, LIGHT, 0.3);
  }
}

/** The lamp of the engine is an eye: it goes from gold to ember, and fire runs round it. */
function eye(s: Strokes, t: number): void {
  if (t < T.whistles || t >= T.country) return;
  const wakes = smooth(T.whistles + 0.25, T.whistles + 0.8, t);
  for (let i = 0; i < 46; i++) {
    const [turn, r] = [odd(i, 41) * TAU + t * (2 + 3 * odd(i, 42)), (0.55 + 1.5 * odd(i, 43) ** 2) * mix(0.6, 1, wakes)];
    const on = (more: number, out = 1): V => [Math.sin(turn + more) * r * out, 6.1 + Math.cos(turn + more) * r * out, 215.05 - 0.4 * (out - 1)];
    s.add(on(-0.4), on(0, 1.08), on(0.42, 1.02), (0.05 + 0.08 * odd(i, 44)) * wakes, i % 3 ? EMBER : ORANGE, 1.3, i + 800, LIGHT, 0.3);
  }
}

/** Whether a point lies between the camera of the burst and the small one: nothing may fly across him. */
const hidesHim = ([x, y, z]: V): boolean => {
  const k = (z - 171.8) / (meeting.hero.z - 171.8);
  return k > 0 && k < 1.3 && Math.abs(x - 1.4 * (1 - k)) < 0.4 + 0.65 * k && y < 1 + 1.4 * k;
};
/** The fire breaks out: a throat of flame along the train, that the wind of the ride tears into streaks. */
function outburst(s: Strokes, t: number): void {
  const since = t - T.bursts;
  if (since < 0) {
    // Before that everything runs into the crack.
    const draws = smooth(T.draws - 0.05, T.draws + 0.15, t);
    if (draws > 0) for (let i = 0; i < 60; i++) {
      const age = wrap(odd(i, 51) + (t - T.draws) * 2.6, 1);
      const [turn, r] = [odd(i, 52) * TAU, 1.7 * (1 - age) ** 1.4];
      const at = (k: number): V => [Math.sin(turn + age * 2 + k) * r * (1 + k * 0.4), 1.4 + Math.cos(turn + age * 2 + k) * r * (1 + k * 0.4), 191.45 - 1.9 * (1 - age) - k * 0.4];
      s.add(at(0.35), at(0.17), at(0), 0.02 * draws * (0.5 + age), i % 2 ? ORANGE : YELLOW, 1.3, i + 900, LIGHT, 0.6);
    }
    return;
  }
  if (t < T.looms) {
    const power = Math.exp(-since * 0.95);
    for (let i = 0; i < 260; i++) {
      const life = 0.42 + 0.5 * odd(i, 61);
      // They are there with the blow; the first of them all start at the door.
      const burns = (since * 1.3 + 0.1 + 0.14 * (1 - Math.exp(-since * 25))) / life;
      const age = wrap(odd(i, 62) * 0.5 + burns, 1);
      if (burns < age) continue;
      const [turn, spread] = [odd(i, 63) * TAU, 0.35 + 0.9 * odd(i, 64)];
      const reach = (9 + 24 * odd(i, 65)) * (0.35 + 0.65 * power);
      const on = (k: number): V => {
        const a = held(age + k);
        const r = spread * (0.75 + 3.3 * a * (0.4 + 0.6 * power));
        return [Math.sin(turn + a * 1.6) * r, 1.5 + Math.cos(turn + a * 1.6) * r * 0.75 + 1.9 * a, 191.1 - reach * a ** 0.85];
      };
      if (on(0)[1] < 0.1 || [-0.09, 0, 0.1].some((k) => hidesHim(on(k)))) continue;
      const size = (0.1 + 0.34 * odd(i, 66)) * (1 - age ** 2) * smooth(0, 0.12, age) * (0.3 + 0.7 * power);
      s.add(on(-0.09), on(0), on(0.1), size, age < 0.16 ? WHITE : age < 0.36 ? YELLOW : age < 0.68 ? ORANGE : i % 4 ? EMBER : DEEP, mix(1.5, 0.95, age), i + 1000, LIGHT, 0.35);
    }
  }
  // Round the hole in the wall it licks outwards and up, never across him.
  const wide = holeAt(t);
  if (wide > 0) for (let i = 0; i < 120; i++) {
    const age = wrap(odd(i, 67) + t * (1 + 0.8 * odd(i, 68)), 1);
    const turn = (odd(i, 69) - 0.5) * 3.3;
    const on = (k: number): V => {
      const r = 0.94 + 0.5 * Math.max(0, age + k) * (0.5 + 0.8 * odd(i, 72));
      return [Math.sin(turn) * 2.85 * r * wide, Math.max(0.05, Math.cos(turn)) ** 0.7 * 4.7 * r * wide + 0.9 * Math.max(0, age + k) ** 2, 191.15 - 0.5 * Math.max(0, age + k)];
    };
    s.add(on(-0.22), on(0), on(0.26), (0.1 + 0.2 * odd(i, 70)) * wide * (1 - age) * smooth(0, 0.15, age), age < 0.3 ? YELLOW : age < 0.62 ? ORANGE : EMBER, 1.35, i + 1300, LIGHT, 0.25);
  }
  // While he comes out the hole is no blank sheet: tongues of flame climb in it, behind him.
  if (t >= T.comes && wide > 0) for (let i = 0; i < 90; i++) {
    const age = wrap(odd(i, 171) + t * (0.9 + 0.7 * odd(i, 172)), 1);
    const x = (odd(i, 173) * 2 - 1) * 2.5 * wide;
    const high = (1 - (x / (2.9 * wide)) ** 2) * 4.4 * wide;
    const on = (k: number): V => [x * (1 - 0.18 * age) + 0.1 * Math.sin(t * 9 + i + k * 6), 0.05 + high * held(age * 0.95 + k), 191.05];
    s.add(on(-0.12), on(0), on(0.17), (0.1 + 0.2 * odd(i, 174)) * smooth(0, 0.1, age) * (1 - age ** 2), i % 5 === 0 ? EMBER : i % 2 ? ORANGE : YELLOW, 1.3, i + 2800, LIGHT, 0.3);
  }
  // Embers all the way to the tail; later only over his head and beside the car.
  const clear = smooth(T.looms - 0.3, T.looms, t);
  const less = t >= T.looms && t < T.comes ? 0.45 : 1;
  for (let i = 0; i < 220 * less; i++) {
    const age = wrap(odd(i, 71) + since * (0.5 + 0.5 * odd(i, 72)), 1);
    if (since * (0.5 + 0.5 * odd(i, 72)) < age) continue;
    const at: V = [(odd(i, 73) - 0.5) * (2 + 11 * age), 1 + (odd(i, 74) * 5 - 0.6) * age ** 0.7 + Math.sin(t * 5 + i) * 0.15, 191 - 46 * age * (0.6 + 0.4 * odd(i, 75))];
    if (at[1] < 0.08) at[1] = 0.08;
    if (clear > 0) {
      if (i % 3 === 0) continue;
      at[0] += Math.sign(at[0]) * 3.2 * clear;
      at[1] += 1.2 * clear * odd(i, 78);
    }
    const long = 0.35 + 0.9 * windAt(t) * odd(i, 76);
    s.add(add(at, [0, 0, long]), add(at, [0, 0.06, 0]), add(at, [0, 0, -long]), (0.03 + 0.05 * odd(i, 77)) * mix(1, 0.6, clear) * diesAt(t), i % 3 ? ORANGE : YELLOW, 1.4, i + 1400, LIGHT, 0.3);
  }
}
/** What the burning wall throws over the plates, and the long shadows of the two who stand in it. */
function blaze(s: Strokes, t: number): void {
  if (t < T.looms || t >= T.over) return;
  const him = 1.1;
  for (let i = 0; i < 170; i++) {
    const far = odd(i, 141) ** 1.3;
    const z = 190.6 - 17 * far;
    if (t >= T.comes && z < 189.3) continue;
    const x = (odd(i, 142) - 0.5) * (5 + 7 * far);
    // His shadow is a wedge that grows, and the small one stands in it.
    if (t < T.comes ? Math.abs(x) > 0.75 : Math.abs(x) < him * (1 + 0.9 * far) || (Math.abs(x) < 4.4 && Math.abs(x) > 4.2)) continue;
    if (Math.abs(x) > 4.3) continue;
    const long = 0.6 + 1.4 * odd(i, 143);
    s.add([x, 0.035, z + long], [x * 1.01, 0.035, z], [x * 1.02, 0.035, z - long], (0.08 + 0.16 * odd(i, 144)) * (1 - 0.6 * far), far < 0.25 ? YELLOW : far < 0.6 ? ORANGE : EMBER, 1.15 * (1 - 0.5 * far), i + 1900, LIGHT, 0.5, true);
  }
}
/** The fire behind the small one draws a bright edge along his coat; hat and shoulders have theirs from the light of the shot. It lies over the ink of his outline, which is broad from so far away. One side of him; the other is its mirror. */
const EDGE: readonly (readonly [V, V, V])[] = [
  [[0.33, 1.52, 0], [0.45, 1.42, 0], [0.48, 1.22, 0]], [[0.48, 1.26, 0], [0.52, 1.05, 0], [0.5, 0.84, 0]], [[0.45, 0.8, 0], [0.42, 0.62, 0], [0.38, 0.44, 0]], [[0.3, 0.42, 0], [0.31, 0.25, 0], [0.3, 0.05, 0]],
];
function edged(s: Strokes, t: number): void {
  if (t < T.looms || t >= T.comes) return;
  // Not while his arm is up at the hat.
  const down = smooth(T.stood + 0.15, T.stood + 0.55, t);
  for (const side of [1, -1]) EDGE.forEach((line, i) => {
    const [a, b, c] = line.map(([x, y]): V => [side * x, y, meeting.hero.z - 0.5]) as [V, V, V];
    s.add(a, b, c, (0.036 + 0.005 * Math.sin(t * 19 + i * 2 + side)) * down, i < 2 ? WHITE : YELLOW, 1.9, i + 2600, LIGHT, 0.4);
  });
}
/** The roar: fire out of his belly, to both sides of whoever looks into it. */
function roar(s: Strokes, t: number): void {
  const since = t - T.roars;
  if (since < 0 || since > 1.5) return;
  const power = 1 - smooth(0.4, 0.9, since);
  for (let i = 0; i < 130; i++) {
    const life = 0.3 + 0.35 * odd(i, 151);
    const burns = (since * 1.2 + 0.08) / life;
    const age = wrap(odd(i, 152) * 0.4 + burns, 1);
    if (burns < age || since - age * life > 0.6) continue;
    const turn = odd(i, 153) * TAU;
    const on = (k: number): V => {
      const a = held(age + k);
      // A crown that opens at once: it begins at the rim, so that one looks past it into the furnace.
      const r = 0.72 + (1.7 + 2.6 * odd(i, 154)) * a ** 0.7;
      return [Math.sin(turn + a * 0.8) * r, 1.3 + Math.cos(turn + a * 0.8) * r * 0.62 + 0.5 * a, 185.6 - (0.8 + 2.2 * odd(i, 155)) * a];
    };
    const y = on(0)[1];
    if (y < 0.05 || Math.hypot(on(0)[0], (y - 1.4) * 1.15) < 0.95 || (y > 1.75 && Math.abs(on(0)[0]) < 1.15)) continue;
    s.add(on(-0.1), on(0), on(0.12), (0.03 + 0.07 * odd(i, 156)) * (1 - age ** 2) * smooth(0, 0.1, age) * (0.4 + 0.6 * power), age < 0.12 ? WHITE : age < 0.35 ? YELLOW : age < 0.7 ? ORANGE : EMBER, mix(1.6, 1, age), i + 2100, LIGHT, 0.3);
  }
}

/** The light that falls out of the slits: it reaches over the plates as far as his boots, and draws back again like a tide. */
function breath(s: Strokes, t: number): void {
  const on = smooth(T.swallows, T.swallows + 0.4, t) * (t < T.bursts ? 1 : 0);
  if (on <= 0) return;
  const reach = 14.5 * held(breathAt(t) / 1.05) ** 1.3;
  for (let i = 0; i < 64; i++) {
    const [way, far] = [(odd(i, 111) - 0.5) * 0.62, odd(i, 112)];
    const [from, long] = [far * reach, 0.5 + 1.5 * odd(i, 113)];
    const at = (d: number): V => [way * (2.2 + d) + 0.05 * Math.sin(t * 3 + i), 0.03 + 0.002 * (i % 9), 191.2 - d];
    const wide = (0.14 + 0.24 * odd(i, 114)) * on * smooth(0, 1.6, reach - from) * (1 - 0.4 * far);
    s.add(at(from), at(from + long / 2), at(from + long), wide, far < 0.35 ? YELLOW : far < 0.7 ? ORANGE : EMBER, 0.95, i + 1700, LIGHT, 0.5, true);
  }
}

/** What springs up from the plates where something heavy comes down. */
function struck(s: Strokes, t: number): void {
  for (const [at, [x, y, z], much, seed] of [[T.shuts, [0, 1.5, 191.2], 1, 6], [T.shuts, [0, 0.3, 190.9], 0.9, 7], [STRUCK.t, STRUCK.at, 1, 1], [T.lands, [0.5, 0.05, 189.45], 1.1, 2], [T.steps[0], [0.5, 0.05, 187.35], 0.6, 3], [T.steps[1], [-0.5, 0.05, 186.4], 0.6, 4]] as const) {
    const since = t - at;
    if (since < 0 || since > 0.8) continue;
    const count = Math.round(44 * much);
    for (let i = 0; i < count; i++) {
      const [turn, fast] = [(i / count) * TAU + odd(i, seed + 80), (3 + 7 * odd(i, seed + 90)) * much];
      const on = (a: number): V => {
        const k = Math.max(0, a);
        return [x + Math.sin(turn) * fast * k, Math.max(0.05, y + 4.4 * odd(i, seed + 100) * k - 7 * k * k), z + Math.cos(turn) * fast * k - 5 * k * k];
      };
      const dust = i % 3 === 0;
      s.add(on(since - 0.05), on(since), on(since + 0.05), (dust ? 0.16 : 0.05) * (1 - since / 0.8), dust ? (at < T.lands ? VIOLET : ASH) : i % 2 ? YELLOW : ORANGE, dust ? 0.7 : 1.5, i + 60 * seed, dust ? DUST : LIGHT, 0.4);
    }
  }
}

export function layAir(s: Strokes, t: number): void {
  if (t < T.shuts - 0.02) return;
  fuse(s, t);
  outburst(s, t);
  blaze(s, t);
  edged(s, t);
  roar(s, t);
  breath(s, t);
  struck(s, t);
  eye(s, t);
  plumes(s, t);
  streaks(s, t);
}
