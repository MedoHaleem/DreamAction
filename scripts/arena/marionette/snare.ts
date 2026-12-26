import { toDrum } from "../../../src/arena/banisher";
import type { Block } from "../../../src/arena/fight";
import { POSTS } from "../../../src/arena/place";
import { ATTACKS, type Snare } from "../../../src/arena/marionette-acts";
import { fistAt } from "./joints";
import { add, beside, between, type Brush, held, knot, mix, odd, PAINTS, pick, pulse, smooth, type Spot, TAU, through, type V } from "./brush";

/** The noose: swung over its hand while a thread winds along the floor, thrown, and wound around him. */

const { aims: AIMS, throws: THROWS, reach: REACH, up: UP, radius: RADIUS, pulls: PULLS } = ATTACKS.snare;
const { white, hot, ember, red, crimson, blood, wine, plum } = PAINTS;

/** How far it will fly along the way it faces. */
export function throwOf({ x, z, heading }: Pick<Block, "x" | "z" | "heading">): number {
  const way = [Math.sin(heading), 0, Math.cos(heading)] as const;
  return Math.min(REACH, ...POSTS.filter(({ h }) => h > UP).map((post) => toDrum([x, UP, z], way, post.x, post.z, post.r, 0, post.h)));
}

/** A noose: two strands wound about each other, closed by a knot with a frayed tail. It is tipped towards `heading` by `tip`, its knot at `turn`. */
function loop(to: Brush, middle: V, r: number, heading: number, tip: number, turn: number, wide: number, glow: number, seed: number): void {
  const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
  const at = (u: number, out = 0, up = 0): V => {
    const a = turn + u * TAU;
    // It is drawn to a point where the knot is, as a noose hangs.
    const own = r * (1 + 0.1 * Math.max(0, Math.cos(u * TAU)) ** 6 - 0.03 * Math.cos(2 * u * TAU)) + out;
    const [ahead, left] = [Math.cos(a) * own, Math.sin(a) * own];
    return [middle[0] + sin * ahead * Math.cos(tip) + cos * left, middle[1] - ahead * Math.sin(tip) + 0.05 * Math.sin(a * 2 + turn) * r + up, middle[2] + cos * ahead * Math.cos(tip) - sin * left];
  };
  for (const strand of [0, 1]) to.string((u) => {
    const a = u * TAU * 4 + strand * Math.PI;
    return at(u, Math.sin(a) * wide * 0.8, Math.cos(a) * wide * 0.8);
  }, 14, wide, strand ? red : crimson, glow + 0.25 * strand, seed + strand);
  const [p, q] = [at(0.985), at(0.015)];
  knot(to, at(0, wide * 1.6), [q[0] - p[0], q[1] - p[1], q[2] - p[2]], wide * 2.3, 4, red, glow + 0.2, seed + 4);
  // The light runs round it.
  for (let k = 0; k < 7; k++) {
    const u = k / 7;
    to.air(at(u, 0.03 * r), at(u + 0.035, 0.06 * r), at(u + 0.07, 0.03 * r), wide * 1.1, k % 2 ? hot : ember, 1.3 + glow * 0.4, seed + 20 + k, 0.4);
  }
}

/** How wide it swings the noose, and how high over its hand. */
const SWINGS = 0.98;
/** Before the throw: which way it will fly, how far, and how wide it catches. */
function warning(to: Brush, spot: Spot, at: number, palm: V, far: number): void {
  if (at > THROWS + 0.35) return;
  const on = smooth(0, 0.14, at);
  const near = held(at / THROWS);
  const runs = mix(1.1, far, smooth(0.05, 0.6, at));
  const set = smooth(AIMS - 0.05, AIMS + 0.05, at);
  /** Thrown, it is drawn in after the noose. */
  const gone = (ahead: number): number => 1 - smooth(0, 0.12, at - THROWS - 0.016 * ahead);
  // A thread that snakes from edge to edge of what the noose sweeps, in arches that stand off the floor.
  const amplitude = RADIUS - 0.06;
  const phase = (ahead: number): number => ahead * 2.5 - at * 5 * (1 - set);
  const snake = (ahead: number, side = 1): V => beside(spot, ahead, side * amplitude * Math.sin(phase(ahead)) * smooth(1, 1.9, ahead), 0.04);
  const arch = (ahead: number): V => {
    const p = snake(ahead);
    return [p[0], 0.05 + 0.24 * near * Math.cos(phase(ahead)) ** 2 * smooth(1.1, 1.8, ahead), p[2]];
  };
  const pieces = Math.max(1, Math.ceil((runs - 1.1) / 0.34));
  for (let i = 0; i < pieces; i++) {
    const [a, b] = [mix(1.1, runs, i / pieces), mix(1.1, runs, Math.min(1, (i + 1.15) / pieces))];
    const beat = pulse(near, 3, 0.05 * a) * near;
    const left = on * gone(a);
    // The thread, its dark shadow under it, and a thinner one wound against it.
    to.floor(snake(a), through(snake(a), snake((a + b) / 2), snake(b)), snake(b), (0.06 + 0.03 * odd(i, 4)) * left, i % 2 ? wine : blood, 0.9, i, 0.8);
    to.air(arch(a), through(arch(a), arch((a + b) / 2), arch(b)), arch(b), (0.03 + 0.022 * near * (0.5 + odd(i, 5)) + 0.014 * beat) * left, i % 4 ? pick([ember, red], odd(i, 6)) : hot, 1.25 + 0.5 * near + 0.5 * beat, 1000 + i, 0.8);
    to.floor(snake(a, -1), through(snake(a, -1), snake((a + b) / 2, -1), snake(b, -1)), snake(b, -1), (0.018 + 0.014 * odd(i, 7)) * left, i % 3 ? crimson : plum, 1.2 + 0.3 * near, 1050 + i, 0.7);
    // Fibres stand off it.
    const p = arch(a);
    const high = p[1] + 0.05 + 0.12 * near * odd(i, 1);
    to.air(p, [p[0], (p[1] + high) / 2, p[2]], add([p[0], high, p[2]], [0.16 * (odd(i, 2) - 0.5), 0, 0.16 * (odd(i, 3) - 0.5)]), 0.02 * left, red, 1.4, 60 + i, 0.3);
  }
  // Loops run along it one after the other, as the noose will.
  for (let i = 0; i < 4; i++) {
    const ahead = 1.2 + ((i / 4) * (far - 1.2) + at * 7) % (far - 1.2);
    const end = beside(spot, Math.min(ahead, runs), 0, 0);
    const there = on * smooth(1.2, 2, ahead) * (1 - smooth(runs - 0.9, runs - 0.1, ahead)) * gone(ahead);
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * TAU + at * 2.4;
      const p = (turn: number, y: number): V => [end[0] + Math.sin(turn) * amplitude, y, end[2] + Math.cos(turn) * amplitude];
      to.floor(p(a - 0.27, 0.05), p(a, 0.05), p(a + 0.27, 0.05), (0.026 + 0.03 * odd(k, 8)) * there, k % 3 ? red : hot, 1.3 + 0.6 * near, 110 + i * 12 + k, 0.6);
    }
  }
  if (at >= THROWS) return;
  // It swings the noose in great rounds over its head, wider and faster.
  const wide = mix(0.15, SWINGS, smooth(0.06, 0.5, at)) * mix(1, 0.55, smooth(AIMS, THROWS, at));
  const swing = -(at * 13 + at * at * 14);
  const lean = 0.18 + 0.12 * Math.sin(swing);
  const over: V = [palm[0], palm[1] + 0.3 + 0.28 * near, palm[2]];
  loop(to, over, wide, swing, lean, 0, 0.026 * on, 1 + near, 170);
  to.string((u) => add(between(palm, [over[0] - Math.sin(swing) * wide, over[1], over[2] - Math.cos(swing) * wide], u), [0, 0.05 * Math.sin(u * 9 + at * 20), 0]), 2, 0.018 * on, crimson, 1, 190);
  // The air it whirls round with it.
  for (let k = 0; k < 16; k++) {
    const back = 0.25 + 1.9 * odd(k, 9);
    const r = wide * (0.92 + 0.22 * odd(k, 10));
    const p = (more: number): V => [over[0] + Math.sin(swing + back + more) * r, over[1] + 0.16 * (odd(k, 11) - 0.5), over[2] + Math.cos(swing + back + more) * r];
    const long = 0.15 + 0.3 * odd(k, 12);
    to.ribbon(p(-long), p(0), p(long), (0.014 + 0.024 * odd(k, 13)) * on * near * (1 - back / 2.6), pick([ember, crimson, plum, red], odd(k, 14)), 1.7 - 0.3 * back, 195 + k, 0.3);
  }
}

/** A string with waves in it that run outward and die down towards both ends. */
const waving = (from: V, until: V, heading: number, wave: number, t: number, sag: number) => (u: number): V => {
  const free = Math.sin(Math.PI * u);
  const w = wave * free * Math.sin(u * 17 - t * 32);
  return add(between(from, until, u), [Math.cos(heading) * w, wave * 0.7 * free * Math.cos(u * 13 - t * 27) - sag * free, -Math.sin(heading) * w]);
};

/** On its way: `p` is between two steps, `far` the metres it has come. */
function thrown(to: Brush, snare: Snare, p: { x: number; z: number }, palm: V): void {
  const t = snare.far / ATTACKS.snare.speed;
  const y = mix(palm[1], UP, smooth(1.1, 3, snare.far));
  const middle: V = [p.x, y, p.z];
  const open = RADIUS * smooth(0.6, 2.2, snare.far);
  // Its knot is where its string comes in, and it opens wider before it closes.
  loop(to, middle, Math.max(0.3, open), snare.heading, 0.28 + 0.12 * Math.sin(t * 21), Math.PI, 0.026, 1.7, 200);
  const back: V = [p.x - Math.sin(snare.heading) * open, y, p.z - Math.cos(snare.heading) * open];
  to.string(waving(palm, back, snare.heading, 0.17, t, 0.12), 12, 0.018, crimson, 1.3, 220);
  // It draws its width through the air, and a shadow of red along the floor.
  const spot: Spot = { ...p, heading: snare.heading };
  for (let k = 0; k < 40; k++) {
    const side = (odd(k) - 0.5) * 2;
    const long = 0.25 + 0.5 * odd(k, 4);
    const back_ = 0.12 + 1.7 * odd(k, 1) ** 1.4;
    if (back_ + long > snare.far - 0.7) continue;
    const old = back_ / 1.82;
    const [left, high] = [side * (RADIUS - 0.06), y + 0.24 * (odd(k, 2) - 0.5) + 0.12 * old];
    to.ribbon(beside(spot, -back_, left, high), beside(spot, -back_ - long / 2, left * 0.98, high + 0.03), beside(spot, -back_ - long, left * 0.8, high + 0.02), (0.018 + 0.036 * odd(k, 5)) * (1 - old), old < 0.2 ? pick([hot, ember], odd(k, 6)) : old < 0.5 ? pick([ember, red, crimson], odd(k, 6)) : pick([crimson, plum, wine], odd(k, 6)), mix(1.9, 1, old), 240 + k, 0.35);
  }
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU + t * 5;
    const q = (turn: number): V => [p.x + Math.sin(turn) * (RADIUS - 0.06), 0.045, p.z + Math.cos(turn) * (RADIUS - 0.06)];
    to.floor(q(a + 0.25), q(a), q(a - 0.25), (0.03 + 0.03 * odd(k, 7)) * smooth(1.1, 2.4, snare.far), k % 3 ? red : ember, 1.5, 290 + k, 0.5);
  }
}

/** Half as wide and half as deep as his coat is, and how it narrows at the belt and widens below it. */
const [WIDE, DEEP] = [0.29, 0.215];
const girth = (y: number): number => 1 - 0.13 * Math.exp(-(((y - 1.0) / 0.1) ** 2)) + 0.05 * smooth(0.95, 0.7, y) - 0.1 * smooth(1.38, 1.5, y);
/** A point on his coat: `turn` 0 is before him, a quarter turn is his left. */
const onCoat = ({ x, z }: { x: number; z: number }, faces: number, turn: number, y: number, off: number): V => {
  const [left, ahead] = [Math.sin(turn) * (WIDE * girth(y) + off), Math.cos(turn) * (DEEP * girth(y) + off + (Math.cos(turn) < 0 ? 0.03 : 0))];
  return [x + Math.cos(faces) * left + Math.sin(faces) * ahead, y, z - Math.sin(faces) * left + Math.cos(faces) * ahead];
};

/** One long string wound about him, pulled askew, bunched at his arms and at his belt, and crossed by another from the shoulder to the hip. */
function bonds(to: Brush, hero: { x: number; z: number }, faces: number, lean: number, tight: number, wide: number, glow: number, clock: number, seed: number): void {
  const loose = (1 - tight) * 0.32;
  // Dragged, he leans into it.
  hero = { x: hero.x + Math.sin(faces) * lean, z: hero.z + Math.cos(faces) * lean };
  const off = 0.012 + loose;
  const heights = [1.36, 1.31, 1.25, 1.12, 1.05, 1.0, 0.9];
  heights.forEach((y, i) => {
    const [tip, turn] = [(odd(i, 1) - 0.5) * 0.17, odd(i, 2) * TAU];
    to.string((u) => onCoat(hero, faces, turn + u * TAU, y + tip * Math.sin(u * TAU + turn) + 0.03 * loose * Math.sin(u * 14 + clock * 30) + 0.004 * Math.sin(clock * 40 + i), off + (i % 3 === 1 ? 0.008 : 0)), 7, wide * (0.75 + 0.5 * odd(i, 3)), i % 3 ? crimson : red, glow - 0.25 * (i % 3 === 1 ? 1 : 0), seed + i);
  });
  for (const way of [1, -1]) to.string((u) => onCoat(hero, faces, way * (0.9 + u * TAU * 0.98), 1.18 + 0.27 * Math.cos(u * TAU) * (way > 0 ? 1 : 0.8), off + 0.01), 7, wide * 0.85, way > 0 ? blood : crimson, glow, seed + 10 + way);
}

/** Caught: `tangled` is how much longer it pulls. `at` is how far it is in its attack while that lasts. */
function caught(to: Brush, hero: { x: number; z: number; tangled: number }, spot: Spot, at: number | null, palm: V, faces: number, clock: number): void {
  const held_ = PULLS - hero.tangled;
  const tight = 1 - (1 - held(held_ / 0.16)) ** 2;
  const lean = 0.055 * smooth(0, 0.25, held_) * smooth(2, 2.5, Math.hypot(spot.x - hero.x, spot.z - hero.z));
  bonds(to, hero, faces, lean, tight, 0.0125, 1 + 0.3 * Math.sin(clock * 22), clock, 300);
  const [dx, dz] = [palm[0] - hero.x, palm[2] - hero.z];
  const gap = Math.hypot(dx, dz) || 1;
  const waist: V = [hero.x + (dx / gap) * (0.27 + 0.2 * (1 - tight)), 1.17, hero.z + (dz / gap) * (0.27 + 0.2 * (1 - tight))];
  knot(to, waist, [dx, palm[1] - 1.17, dz], 0.05, 4, red, 1.4, 314);
  // It hauls him in hand over hand: the string runs through its right fist to its left.
  const by = at === null ? 0 : smooth(1.11, 1.18, at) * (1 - smooth(1.49, 1.56, at));
  const fist = at === null ? palm : ((p: V): V => beside(spot, p[2], p[0], p[1]))(fistAt(at));
  const bend = between(between(waist, palm, 0.6), fist, by);
  const wave = 0.015 + 0.2 * (1 - tight);
  for (const strand of [0, 1]) to.string((u) => {
    const p = u < 0.7 ? between(waist, bend, u / 0.7) : between(bend, palm, (u - 0.7) / 0.3);
    // Taut: it trembles and does not sag.
    const [free, a] = [Math.sin(Math.PI * u), u * gap * 7 + strand * Math.PI + clock * 9];
    return add(p, [Math.cos(a) * 0.014 * free + wave * free * Math.sin(u * 17 - clock * 90) * (dz / gap), Math.sin(a) * 0.014 * free, -wave * free * Math.sin(u * 17 - clock * 90) * (dx / gap)]);
  }, 10, 0.0125, strand ? red : crimson, 1.5, 320 + strand);
  for (let k = 0; k < 16; k++) {
    // Light that runs along it to its hand: this is the way he goes.
    const u = (k / 16 + clock * 1.7) % 1;
    const on = (v: number): V => (v < 0.7 ? between(waist, bend, v / 0.7) : between(bend, palm, (v - 0.7) / 0.3));
    const [p, q] = [on(u), on(Math.min(1, u + 0.32 / gap))];
    to.air(p, between(p, q, 0.5), q, 0.024 * Math.sin(Math.PI * u) ** 0.5, k % 2 ? hot : ember, 2, 330 + k, 0.4);
  }
  // The jerk with which it closes.
  if (held_ < 0.24) for (let k = 0; k < 22; k++) {
    const p_ = held_ / 0.24;
    const a = ((k + 0.6 * odd(k, 4)) / 22) * TAU;
    const at_ = (r: number, up: number): V => [hero.x + Math.sin(a) * r, 1.1 + 0.5 * (odd(k, 5) - 0.5) + up, hero.z + Math.cos(a) * r];
    const r = 0.38 + 0.5 * Math.sqrt(p_);
    to.air(at_(r + 0.25 + 0.35 * odd(k, 6), 0.1 * (odd(k, 9) - 0.3)), at_(r + 0.15, 0.06), at_(r, 0), (0.024 + 0.03 * odd(k, 7)) * (1 - p_), pick([white, hot, ember], odd(k, 8)), 2, 700 + k, 0.35);
  }
  // It drags strokes out of the floor at his feet.
  if (gap > 2) for (let k = 0; k < 20; k++) {
    const p = (clock * 2.4 + odd(k)) % 1;
    const side = (odd(k, 1) - 0.5) * 0.7;
    const at_ = (back: number, y: number): V => [hero.x - (dx / gap) * back - (dz / gap) * side, y, hero.z - (dz / gap) * back + (dx / gap) * side];
    to.air(at_(0.1 + p * 0.6, 0.03), at_(0.2 + p * 0.7, 0.1), at_(0.35 + p * 0.8, 0.2 * (1 - p) + 0.03), 0.05 * Math.sin(Math.PI * p), pick([red, ember, plum], odd(k, 2)), 1.4, 350 + k, 0.4);
  }
}

/** Torn loose or let go: a few threads stay on him for as long as he can play no card. */
function threads(to: Brush, hero: { x: number; z: number; bound: number }, faces: number, clock: number): void {
  const left = smooth(0, 0.35, hero.bound);
  for (let i = 0; i < 3; i++) to.string((u) => onCoat(hero, faces, i * 2.1 + u * TAU * 0.86, 1.32 - 0.17 * i + 0.07 * Math.sin(u * TAU + i * 2), 0.015 + 0.01 * u), 6, 0.0095 * left, i % 2 ? crimson : red, 0.75, 370 + i);
  // Their torn ends hang down and swing.
  for (let i = 0; i < 5; i++) {
    const [turn, y] = [(i / 5) * TAU + 0.5, 1.3 - 0.1 * i];
    const from = onCoat(hero, faces, turn, y, 0.015);
    const out = onCoat(hero, faces, turn, y - 0.3, 0.09 + 0.03 * Math.sin(clock * 3 + i));
    to.string((u) => [mix(from[0], out[0], u), y - (0.28 + 0.25 * odd(i, 4)) * u, mix(from[2], out[2], u) + 0.03 * Math.sin(u * 5 + clock * 3 + i)], 2, 0.009 * left, crimson, 0.8, 380 + i);
  }
}

/** It missed: the noose drops to the floor and is pulled home. */
export const LOOSE = 0.5;
export function missed(to: Brush, from: Spot, palm: V, since: number): void {
  const p = held(since / LOOSE);
  if (p >= 1) return;
  const home = p * p;
  const there: V = [mix(from.x, palm[0], home), Math.max(0.06, mix(UP * (1 - held(p * 3)), palm[1], home)), mix(from.z, palm[2], home)];
  loop(to, there, mix(0.5, 0.16, p), from.heading, 0.1, Math.PI + p, 0.016 * (1 - p * 0.6), 0.8, 400);
  to.string(waving(palm, there, from.heading, 0.12 * (1 - p), since, 0.7 * (1 - p)), 8, 0.015 * (1 - p * 0.6), crimson, 1, 420);
}

/** Everything of it but the miss. `faces` is the way he looks. `at` is null when it is not at it any more, although the noose may still fly or hold him. */
export function snare(to: Brush, spot: Spot, at: number | null, palm: V, noose: Snare | null, hero: { x: number; z: number; tangled: number; bound: number }, k: number, clock: number, faces = 0): void {
  if (at !== null) warning(to, spot, at, palm, throwOf(spot));
  if (noose && !noose.caught) thrown(to, noose, { x: mix(noose.was.x, noose.x, k), z: mix(noose.was.z, noose.z, k) }, palm);
  if (hero.tangled > 0) caught(to, hero, spot, at, palm, faces, clock);
  else if (hero.bound > 0) threads(to, hero, faces, clock);
}
