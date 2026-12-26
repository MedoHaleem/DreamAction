import type { Doing } from "../../arena/shape";
import { type Attack, bossDanger, bossDoing, bossMind, type BossOwn, bossOwn, type BossPlan, bossTakes } from "../boss";
import { footing } from "../ground";
import { face, gapTo } from "../minds";
import {
  ahead, blow, chance, clamp, type Foe, type FoeKind, headingTo, hurt, isClear, layZone, leadOn, lob, moodOf, near, passes, PLAIN, roomTo, smooth, type Spot, strikeUp, tell, throwBolt, type Volume, type World,
} from "../world";
import { shapes } from "./leviathan-shapes";

/**
 * The Leviathan: a river serpent that stands in the water beside the deck, rooted at one of a few places.
 *
 * What a level may tell it with `own` of its arrival:
 * - `spots: { x, y, z }[]`: the places where it can rise, the first one being where it arrives. Best 1.5 to 3 m beyond the
 *   edge of the deck. `y` is the height of the DECK there, not of the water: its body goes on for metres below that.
 *   Without them it takes its place of arrival and one to each side of it.
 * - `water`: metres from the deck down to the water, for foam and splashes; 0 when left out.
 * - `only`: one attack, for trials.
 *
 * Its whole body follows from one curve, worked out here and drawn from the same numbers by
 * `scripts/levels/creatures/leviathan.ts`: seven knots from below the water to the joint of its head. The body slides
 * along that curve, so what it stretches comes up out of the water and goes back there.
 */

// ---------- Its body as a curve ----------

export type Vec = readonly [x: number, y: number, z: number];
type Knots = readonly [Vec, Vec, Vec, Vec, Vec, Vec, Vec];

export interface Stance {
  /** From below the water to the joint of the head, in its own metres. */
  knots: Knots;
  /** The head: nods down, turns to its left, tips its left side up. */
  head: Vec;
  /** How far the jaw is open, 0 shut, 1 as in its portrait, 1.4 torn open. */
  jaw: number;
  /** How far the frills stand off, 0 folded, 1 as in its portrait. */
  frill: number;
  /** How big the pouch is. */
  pouch: number;
  /** How bright spines, eyes and throat are, and the pouch. */
  ember: number;
  weak: number;
  /** Metres by which the body has run on along its curve, after its head. */
  run: number;
}

/** Standing at ease, as in its portrait: the measured middle line of its neck. */
export const REST: Stance = {
  knots: [[0.06, -1.1, -0.28], [0.01, 0, 0], [-0.17, 1, 0.35], [-0.15, 2, 0.26], [0.02, 3, -0.27], [0.01, 4, -0.45], [0, 4.9, -0.14]],
  head: [0, 0, 0], jaw: 1, frill: 1, pouch: 1, ember: 0.12, weak: 1.8, run: 0,
};
/** At ease in a fight: stooped over the deck to look at him, its mouth nearly shut, and its pouch drawn up, dull and hard. */
const EASE: Stance = {
  ...REST, knots: [[0.06, -1.1, -0.28], [0.01, 0, 0], [-0.17, 1.02, 0.24], [-0.15, 2.03, 0], [0, 2.86, -0.1], [0, 3.36, 0.5], [0, 3.28, 1.52]], head: [0.1, 0, 0], jaw: 0.35, frill: 0.55, pouch: 0.55, weak: 0.5,
};

const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const lerpVec = (a: Vec, b: Vec, k: number): Vec => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/** How a key is come to: evenly, faster and faster, slower and slower, or without rest at either end. */
type Ease = "smooth" | "in" | "out" | "even";
const EASES: Readonly<Record<Ease, (k: number) => number>> = { smooth: (k) => k * k * (3 - 2 * k), in: (k) => k ** 2.4, out: (k) => 1 - (1 - k) ** 2.2, even: (k) => k };
interface Key extends Partial<Stance> {
  t: number;
  by?: Ease;
}
const FEATURES = ["jaw", "frill", "pouch", "ember", "run"] as const;

/** The way between keys. What a key does not name goes on from the one before it to the next that does. */
function along<T>(keys: readonly Key[], t: number, of: (key: Key) => T | undefined, rest: T, mix: (a: T, b: T, k: number) => T): T {
  let [from, value]: [number, T] = [0, rest];
  for (const key of keys) {
    const next = of(key);
    if (next === undefined) continue;
    if (t < key.t) return mix(value, next, EASES[key.by ?? "smooth"](clamp((t - from) / (key.t - from), 0, 1)));
    [from, value] = [key.t, next];
  }
  return value;
}
/** Seconds by which each knot is ahead of the head: a blow begins in the water and runs up the neck. */
const LEADS = [0.1, 0.09, 0.07, 0.05, 0.03, 0.012, 0] as const;
function keyed(keys: readonly Key[], t: number): Stance {
  const out = { ...EASE };
  out.knots = LEADS.map((lead, i) => along(keys, t + lead * smooth(0, 0.3, t), ({ knots }) => knots?.[i], EASE.knots[i]!, lerpVec)) as unknown as Knots;
  out.head = along(keys, t, ({ head }) => head, EASE.head, lerpVec);
  for (const one of FEATURES) out[one] = along(keys, t, (key) => key[one], EASE[one], lerp);
  return out;
}

/** What each movement takes, in seconds. */
export const ACTS = {
  idle: { seconds: 6, loops: true },
  walk: { seconds: 3.2, loops: true },
  /** The first time it comes: it lets him see all of it. */
  arrive: { seconds: 4.8, loops: false },
  rise: { seconds: 2.4, loops: false },
  /** At every mark on its bar. */
  rage: { seconds: 1.95, loops: false },
  dive: { seconds: 1.1, loops: false },
  bite: { seconds: 3.6, loops: false },
  breath: { seconds: 4.4, loops: false },
  wave: { seconds: 3.6, loops: false },
  spit: { seconds: 3.96, loops: false },
  coil: { seconds: 4.95, loops: false },
  swallow: { seconds: 6.9, loops: false },
  stagger: { seconds: 3.2, loops: false },
  death: { seconds: 5.4, loops: false },
} as const;
export type ActName = keyof typeof ACTS;

/** Seconds of the moments that rules and picture share. */
export const WHEN = {
  bite: { locks: 0.32, hits: 1 },
  breath: { from: 1.2, to: 3 },
  wave: { locks: 0.3, hits: 1.2 },
  spit: [1.12, 1.36, 1.6, 1.84, 2.08],
  /** Its tail is over at `over`, and hangs there until it falls. */
  coil: { locks: 0.45, over: 1.05, falls: 1.5, slides: 1.85, sinks: 3.3, gone: 4.15 },
  swallow: { under: 0.9, locks: 2.7, bursts: 3.5, sinks: 6.2 },
  arrive: { up: 0.98, roars: 3.68 },
  rage: { breaks: 0.08, roars: 0.8 },
  /** It lies on the deck from `falls` on, is dragged off it by its own weight, and is under at `under`. */
  death: { bursts: 0.86, falls: 2.2, drags: 3.1, under: 4.95 },
} as const;

/**
 * When its pouch is bare, in seconds of each act: while it holds itself up before a blow, and while it lies spent after it.
 * In between the lids are shut, so that amber always says "now".
 */
export const OPENS: Partial<Record<ActName, readonly (readonly [from: number, to: number])[]>> = {
  bite: [[0.42, 0.9], [1.3, 2.9]], breath: [[0.55, 1.1], [3.08, 4.1]], wave: [[0.55, 1.1], [1.6, 2.9]], spit: [[0.7, 1.06], [2.3, 3.6]], coil: [[0.3, 1.2], [3.62, 4.65]], swallow: [[3.85, 6.05]],
  rise: [[1.52, 2.06]], arrive: [[3.7, 4.45]], rage: [[0.85, 1.5]], stagger: [[0.08, 2.86]], death: [[0.3, 0.9]],
};
const bareAt = (act: ActName, t: number): number => Math.max(0, ...(OPENS[act] ?? []).map(([from, to]) => smooth(from - 0.07, from + 0.07, t) * (1 - smooth(to - 0.07, to + 0.07, t))));

const ROOT: Vec = [0.06, -1.1, -0.28];
const FOOT: Vec = [0.01, 0, 0];
/** Far down, coiled on the ground of the river. */
const SUNK: Knots = [[0, -14, 0], [0, -13, 0], [0, -12, 0], [0, -11, 0], [0, -10, 0], [0, -9, 0], [0, -8, 0]];
/** Straight up like a post, its head's joint at a height. */
const post = (high: number, lean = 0): Knots => [6, 5, 4, 3, 2, 1, 0].map((n): Vec => [0.04 * Math.sin(n * 2), high - n * 1.05, lean * (1 - n / 6) ** 2 - 0.12 * n * (n < 5 ? 1 : 0) * 0.3]) as unknown as Knots;

const BITE = (reach: number): readonly Key[] => {
  const down = (sag: number, high: number, far = reach): Knots => [
    [0.06, -1.1, -0.4], [0, 0, 0], [0.02, 1.3, 0.75 + far * 0.03], [0.05, 2.15 - sag * 0.6, far * 0.31], [0.04, 2.15 - sag, far * 0.52], [0, 1.45 - sag * 0.8, far * 0.71], [0, high, far - 1.15],
  ];
  return [
    { t: 0.2, knots: [ROOT, FOOT, [-0.15, 0.95, 0.42], [-0.15, 1.85, 0.42], [0, 2.75, 0.05], [0, 3.6, 0.1], [0, 4.3, 0.55]], head: [0.15, 0, 0], jaw: 0.1, frill: 0.3, ember: 0.3 },
    { t: 0.66, by: "smooth", knots: [[0.06, -1.1, 0.1], [0, 0, -0.05], [-0.12, 1.15, -0.45], [-0.1, 2.3, -1.4], [0, 3.6, -2.1], [0, 4.9, -2.05], [0, 5.65, -1.1]], head: [0.2, 0, 0.06], jaw: 1.25, frill: 1.25, ember: 1.6 },
    { t: 0.87, by: "out", knots: [[0.06, -1.1, 0.15], [0, 0, -0.08], [-0.12, 1.15, -0.55], [-0.1, 2.3, -1.6], [0, 3.6, -2.4], [0, 4.95, -2.35], [0, 5.75, -1.42]], head: [0.12, 0, 0.02], jaw: 1.4, frill: 1.35, ember: 2 },
    { t: WHEN.bite.hits, by: "in", knots: down(0, 0.92), head: [0.24, 0, 0], jaw: 1.35, frill: 0.1, ember: 2 },
    { t: 1.1, by: "out", knots: down(0.75, 0.78, reach + 0.12), head: [0.02, 0, 0.12], jaw: 0, frill: 0.05, ember: 1, pouch: 1.12 },
    { t: 1.24, knots: down(0.35, 1.04), head: [-0.06, 0.03, 0.22], jaw: 0.12, frill: 0.5 },
    { t: 1.45, knots: down(0.62, 0.86), head: [0.02, 0.05, 0.48], jaw: 0.3, frill: 0.25, ember: 0.15, pouch: 1.2 },
    { t: 1.95, knots: down(0.5, 0.92), head: [-0.02, 0.1, 0.54], jaw: 0.6, frill: 0.35, pouch: 1.1 },
    { t: 2.2, knots: down(0.3, 1.02, reach - 0.12), head: [-0.1, 0.04, 0.4], jaw: 0.35, frill: 0.5, pouch: 1.22 },
    { t: 2.6, knots: down(0.58, 0.87), head: [0.02, 0.06, 0.5], jaw: 0.5, frill: 0.3, pouch: 1.12 },
    { t: 3.02, by: "smooth", knots: [[0.06, -1.1, 0], [0, 0, -0.05], [-0.08, 1.25, -0.2], [-0.08, 2.55, -0.1], [0, 3.45, 0.7], [0, 3.25, 1.85], [0, 2.5, 2.7]], head: [0.3, 0, 0.1], jaw: 0.2, frill: 0.2 },
    { t: 3.36, knots: [ROOT, FOOT, [-0.17, 1.02, 0.25], [-0.15, 2.1, 0], [0.02, 3.2, -0.6], [0.01, 4.3, -0.7], [0, 5.15, -0.3]], head: [-0.12, 0, 0], jaw: 0.5, frill: 0.8 },
    { t: 3.6, ...EASE },
  ];
};

/** From its right to its left. What comes out goes where its nose points. */
const BREATH: readonly Key[] = (() => {
  const low = (x: number, z: number, yaw: number, t: number, by: Ease, more: Partial<Stance> = {}): Key => ({
    t, by, knots: [ROOT, [0, 0, 0], [x * 0.08, 1.3, -0.12], [x * 0.3, 2.5, z * 0.02], [x * 0.62, 3.2, z * 0.24], [x * 0.88, 3.05, z * 0.62], [x, 2.35, z]], head: [0.13, yaw, yaw * -0.12], ...more,
  });
  return [
    { t: 0.28, knots: [ROOT, FOOT, [-0.05, 0.98, 0.4], [0.2, 1.9, 0.35], [0.55, 2.8, 0], [0.8, 3.75, 0], [0.85, 4.45, 0.45]], head: [0.2, 0.3, 0.1], jaw: 0, frill: 0.2, pouch: 0.85, ember: 0.3 },
    { t: 0.82, knots: [ROOT, [0, 0, 0], [-0.3, 1.15, 0.05], [-0.8, 2.3, -0.15], [-1.35, 3.45, -0.35], [-1.65, 4.6, 0], [-1.55, 5.25, 0.85]], head: [-0.42, -0.75, -0.12], jaw: 0.45, frill: 1.3, pouch: 1.5, ember: 1.5 },
    { t: 1.04, by: "out", knots: [ROOT, [0, 0, 0], [-0.3, 1.15, 0], [-0.85, 2.3, -0.25], [-1.45, 3.5, -0.5], [-1.8, 4.7, -0.2], [-1.75, 5.35, 0.62]], head: [-0.5, -0.85, -0.14], jaw: 0.2, frill: 1.4, pouch: 1.6, ember: 2 },
    low(-2.35, 1.5, -1.02, WHEN.breath.from, "in", { jaw: 1.4, frill: 0.9, pouch: 1.45, ember: 2 }),
    low(-1.35, 2.45, -0.55, 1.62, "even", { pouch: 1.3 }),
    low(0, 2.85, 0, 2.08, "even", { pouch: 1.15 }),
    low(1.35, 2.45, 0.55, 2.54, "even", { pouch: 1 }),
    low(2.35, 1.5, 1.02, WHEN.breath.to, "even", { jaw: 1.4, frill: 0.8, pouch: 0.8, ember: 1.8 }),
    { t: 3.16, by: "out", knots: [ROOT, FOOT, [0.1, 1.25, 0], [0.55, 2.4, -0.2], [1.2, 3.4, -0.2], [1.8, 3.9, 0.3], [2.05, 3.85, 1.2]], head: [-0.5, 0.8, 0.2], jaw: 0.1, frill: 0.3, ember: 0.3 },
    { t: 3.36, knots: [ROOT, FOOT, [0, 1.15, 0.2], [0.35, 2.15, 0.2], [0.85, 3, 0.2], [1.3, 3.45, 0.75], [1.4, 3.3, 1.65]], head: [0.1, 0.55, 0.1], jaw: 0.9, frill: 0.1 },
    { t: 3.56, knots: [ROOT, FOOT, [0, 1.15, 0.1], [0.3, 2.2, 0], [0.75, 3.2, -0.05], [1.1, 3.85, 0.45], [1.15, 3.85, 1.35]], head: [-0.42, 0.45, 0.12], jaw: 0.3, frill: 0.5, pouch: 0.95 },
    { t: 3.85, knots: [ROOT, FOOT, [-0.05, 1.05, 0.25], [0.15, 2.05, 0.2], [0.5, 3, 0], [0.75, 3.75, 0.2], [0.75, 4.05, 1]], head: [-0.25, 0.25, 0.06], jaw: 0.7, frill: 0.4, pouch: 0.9 },
    { t: 4.4, ...EASE },
  ];
})();

const WAVE: readonly Key[] = [
  { t: 0.34, knots: [ROOT, FOOT, [-0.35, 0.9, 0.35], [-0.7, 1.7, 0.4], [-0.8, 2.5, 0], [-0.75, 3.3, -0.1], [-0.65, 3.95, 0.35]], head: [0.25, -0.2, -0.15], jaw: 0.05, frill: 0.2, ember: 0.4 },
  { t: 0.86, knots: [[0, -1.1, 0], [0, 0.1, 0], [-0.2, 1.5, -0.1], [-0.5, 2.95, -0.25], [-0.85, 4.35, -0.35], [-1.05, 5.7, -0.25], [-0.85, 6.75, 0.2]], head: [-0.45, 0.35, -0.3], jaw: 1, frill: 1.35, ember: 1.7, pouch: 1.15 },
  { t: 1.04, by: "out", knots: [[0, -1.1, 0], [0, 0.1, 0], [-0.25, 1.5, -0.1], [-0.65, 2.95, -0.25], [-1.1, 4.35, -0.35], [-1.4, 5.7, -0.25], [-1.25, 6.8, 0.15]], head: [-0.4, 0.5, -0.35], jaw: 1.1, frill: 1.4, ember: 2 },
  { t: WHEN.wave.hits, by: "in", knots: [[0, -1.1, 0], [0.05, 0.1, 0.05], [0.65, 1.2, 0.3], [1.85, 1.5, 0.7], [3.15, 1.15, 1.1], [4.3, 0.6, 1.5], [5.2, 0.35, 1.95]], head: [0.1, 1.15, 0.5], jaw: 0, frill: 0.1, ember: 2 },
  { t: 1.34, by: "out", knots: [[0, -1.1, 0], [0.05, 0.05, 0.05], [0.7, 0.95, 0.3], [1.95, 0.75, 0.75], [3.3, 0.3, 1.15], [4.5, -0.1, 1.55], [5.45, -0.15, 2]], head: [-0.1, 1.2, 0.65], jaw: 0.1, frill: 0.05, ember: 0.6 },
  { t: 1.62, knots: [[0, -1.1, 0], [0.05, 0.05, 0.05], [0.6, 1.1, 0.3], [1.75, 1.3, 0.7], [3, 1, 1.1], [4.1, 0.7, 1.55], [4.95, 0.8, 2.1]], head: [-0.2, 0.95, 0.5], jaw: 0.4, frill: 0.4 },
  { t: 2.1, knots: [[0, -1.1, 0], [0.05, 0.05, 0.05], [0.55, 1.05, 0.35], [1.6, 1.35, 0.8], [2.75, 1.2, 1.2], [3.7, 1.05, 1.75], [4.4, 1.25, 2.45]], head: [-0.32, 0.6, 0.42], jaw: 0.75, frill: 0.35, pouch: 1.05 },
  { t: 2.6, knots: [ROOT, FOOT, [0.3, 1.15, 0.25], [1, 2, 0.4], [1.75, 2.45, 0.75], [2.4, 2.7, 1.35], [2.75, 3, 2.05]], head: [-0.25, 0.35, 0.25], jaw: 0.5, frill: 0.5 },
  { t: 3.12, knots: [ROOT, FOOT, [-0.15, 1.1, 0.15], [-0.15, 2.2, -0.05], [0, 3.3, -0.5], [0.1, 4.3, -0.55], [0.1, 5.1, -0.1]], head: [-0.15, 0, -0.08], jaw: 0.2, frill: 0.9 },
  { t: 3.6, ...EASE },
];

const SPIT: readonly Key[] = (() => {
  const gulp = (t: number, up: number, pouch: number): Key => ({
    t, knots: [ROOT, FOOT, [-0.17, 1, 0.38], [-0.15, 1.95, 0.33 - up * 0.1], [0, 2.85 + up * 0.1, -0.1 - up * 0.2], [0, 3.7 + up * 0.25, -0.15 - up * 0.3], [0, 4.45 + up * 0.45, 0.32 - up * 0.4]], head: [0.42 - up * 0.65, 0, 0], jaw: 0, pouch,
  });
  // Five throws from its left to its right: every time the neck cocks, and the head is flung after the clot.
  const yawOf = (i: number): number => (2 - Math.min(4, i)) * 0.3;
  const cocked = (t: number, i: number, by: Ease): Key => {
    const yaw = yawOf(i);
    return { t, by, knots: [[0.06, -1.1, -0.1], [0, 0, 0], [-0.12, 1.12, 0], [-0.1, 2.25, -0.4], [yaw * 0.45, 3.35, -0.75], [yaw * 1.1, 4.45, -0.6], [yaw * 1.75, 5.05, 0.25]], head: [-0.74, yaw, yaw * -0.25], jaw: 0.15, frill: 1.2 };
  };
  const flung = (i: number): Key => {
    const yaw = yawOf(i);
    return { t: WHEN.spit[i]!, by: "in", knots: [[0.06, -1.1, 0], [0, 0, 0], [-0.12, 1.15, 0.2], [-0.1, 2.3, 0.05], [yaw * 0.55, 3.35, 0.02], [yaw * 1.35, 4.2, 0.45], [yaw * 2.1, 4.65, 1.4]], head: [-0.3, yaw * 1.1, yaw * 0.2], jaw: 1.4, frill: 0.35, pouch: 1.66 - (i + 1) * 0.16, ember: 1.7 };
  };
  const thrown = [0, 1, 2, 3, 4].flatMap((i): Key[] => (i === 4 ? [flung(i)] : [flung(i), cocked(WHEN.spit[i]! + 0.13, i + 1, "out"), cocked(WHEN.spit[i + 1]! - 0.08, i + 1, "even")]));
  return [
    { ...gulp(0.2, 0, 1.12), frill: 0.2, ember: 0.4 }, gulp(0.34, 1, 1.05), gulp(0.48, 0.15, 1.3), gulp(0.62, 1.1, 1.22),
    { t: 0.92, knots: [[0.06, -1.1, -0.1], [0, 0, -0.05], [-0.12, 1.15, -0.1], [-0.1, 2.3, -0.7], [0.1, 3.45, -1.35], [0.25, 4.65, -1.55], [0.35, 5.55, -0.95]], head: [-0.95, 0.35, 0], jaw: 0, pouch: 1.6, frill: 1.2, ember: 1.8 },
    { t: 1.02, by: "out", knots: [[0.06, -1.1, -0.1], [0, 0, -0.05], [-0.12, 1.15, -0.15], [-0.1, 2.3, -0.8], [0.12, 3.45, -1.5], [0.3, 4.65, -1.75], [0.45, 5.6, -1.2]], head: [-1.05, 0.45, 0], jaw: 0.1, pouch: 1.66, frill: 1.3, ember: 2 },
    ...thrown,
    // Spent: the head sinks after the last one, and hangs there panting.
    { t: 2.3, by: "out", knots: [ROOT, FOOT, [-0.15, 1.05, 0.4], [-0.15, 2, 0.45], [-0.3, 2.85, 0.5], [-0.75, 3.35, 1], [-1, 3.1, 1.95]], head: [0.25, -0.5, -0.15], jaw: 0.7, pouch: 0.92, frill: 0.05, ember: 0.3 },
    { t: 2.62, knots: [ROOT, FOOT, [-0.17, 1, 0.4], [-0.15, 1.95, 0.38], [-0.2, 2.85, 0.2], [-0.45, 3.55, 0.65], [-0.6, 3.6, 1.6]], head: [-0.3, -0.3, 0.12], jaw: 1.05, pouch: 1.04, frill: 0.45 },
    { t: 2.98, knots: [ROOT, FOOT, [-0.17, 1, 0.42], [-0.15, 1.95, 0.42], [-0.12, 2.8, 0.3], [-0.25, 3.4, 0.8], [-0.35, 3.3, 1.75]], head: [-0.05, -0.18, -0.1], jaw: 0.6, pouch: 0.9, frill: 0.15 },
    { t: 3.32, knots: [ROOT, FOOT, [-0.17, 1, 0.36], [-0.15, 2, 0.28], [-0.05, 2.95, 0.05], [-0.1, 3.7, 0.5], [-0.15, 3.75, 1.45]], head: [-0.25, -0.05, 0.06], jaw: 0.95, pouch: 1, frill: 0.4 },
    { t: 3.96, ...EASE },
  ];
})();

/** So many metres of it go through its hoop. */
export const COIL_RUNS = 3.9;
/** Over to its left, head first into the water: a hoop through which the rest of it runs. */
const COIL: readonly Key[] = (() => {
  const hoop = (t: number, by: Ease, deep: number, high: number, more: Partial<Stance> = {}): Key => ({
    t, by, knots: [[0, -1.1, 0], [0, 0.1, 0], [0.05, 1.8, 0], [0.95, 2.9 + high, 0.05], [2.35, 2.95 + high, 0.12], [3.45, 1.6 + high * 0.6 - Math.max(0, deep - 1) * 0.12, 0.2], [3.8, -deep, 0.3]], head: [1.35, 1.45, 0], ...more,
  });
  return [
    { t: 0.48, knots: [[0, -1.1, 0], [0, 0, 0], [-0.4, 1.15, 0.05], [-0.95, 2.35, -0.1], [-1.35, 3.55, -0.2], [-1.35, 4.8, -0.1], [-0.95, 5.7, 0.35]], head: [-0.2, -0.2, 0.25], jaw: 0.6, frill: 1.2, ember: 1.1 },
    { t: 1.02, knots: [[0, -1.1, 0], [0, 0.1, 0], [-0.35, 1.6, 0], [-0.35, 3.1, 0], [0.35, 4.45, 0], [1.55, 5.15, 0.05], [2.65, 5, 0.25]], head: [0.35, 1.15, 0.1], jaw: 1.1, frill: 1.3, ember: 1.8 },
    { t: 1.23, by: "out", knots: [[0, -1.1, 0], [0, 0.1, 0], [-0.35, 1.65, 0], [-0.4, 3.2, 0], [0.25, 4.6, 0], [1.45, 5.4, 0.05], [2.6, 5.35, 0.25]], head: [0.3, 1.2, 0.1], jaw: 1.2, frill: 1.35, ember: 2 },
    hoop(1.41, "in", 0.2, 0.35, { jaw: 0, frill: 0, ember: 2 }), hoop(WHEN.coil.falls, "even", 1.1, 0.15, { ember: 1.4, run: 0 }),
    // Twice something thicker goes through it, and it gives under the weight. Then it hauls itself back.
    hoop(1.78, "smooth", 2.6, 0.42, { ember: 0.7 }), hoop(2.04, "smooth", 3.2, 0.02), hoop(2.34, "smooth", 3.4, 0.42), hoop(2.62, "smooth", 3.4, 0.02), hoop(2.88, "smooth", 3.1, 0.38, { ember: 0.2, run: COIL_RUNS }),
    hoop(3.38, "in", 0.6, -0.05, { run: 0.5 }),
    { t: 3.63, by: "even", run: 0, knots: [[0, -1.1, 0], [0, 0.05, 0], [0.1, 1.45, 0], [0.6, 2.7, 0], [1.5, 3.6, 0.1], [2.4, 3.9, 0.35], [3, 3.9, 0.95]], head: [-0.7, 0.8, -0.3], jaw: 1.2, frill: 0.9 },
    { t: 3.87, knots: [ROOT, FOOT, [0, 1.15, 0.1], [0.35, 2.25, 0], [1, 3.25, -0.1], [1.55, 4.15, 0], [1.75, 4.75, 0.6]], head: [-0.4, 0.3, 0.35], jaw: 0.9, frill: 0.3, pouch: 1.15 },
    { t: 4.25, knots: [ROOT, FOOT, [-0.1, 1.05, 0.3], [0.1, 2.05, 0.2], [0.45, 2.95, -0.05], [0.75, 3.7, 0.1], [0.8, 4.15, 0.75]], head: [-0.2, 0.15, -0.1], jaw: 0.75, frill: 0.4, pouch: 1 },
    { t: 4.95, ...EASE },
  ];
})();

const DOWN = (from: number, to: number): readonly Key[] => [
  { t: from, knots: post(5.9, 0.35), head: [-0.45, 0, 0], jaw: 0.8, frill: 1.2, ember: 0.8 },
  { t: from + 0.12, by: "out", knots: post(6, 0.3), head: [-0.4, 0, 0], jaw: 0.3, frill: 1 },
  { t: to, by: "in", knots: SUNK, head: [-0.2, 0, 0], jaw: 0, frill: 0, ember: 0.2 },
];
const SWALLOW: readonly Key[] = (() => {
  const { bursts, sinks } = WHEN.swallow;
  const hang = (t: number, x: number, z: number, high: number, roll: number, more: Partial<Stance> = {}, by: Ease = "smooth"): Key => ({
    t, by, knots: [[0, -1.6, 0], [0, -0.3, 0], [x * -0.15, 1, -0.05], [x * -0.1, 2.3, -0.25], [x * 0.2, 3.5, -0.35], [x * 0.65, high - 0.3, -0.1], [x, high, z]], head: [-0.38, roll * -0.3, roll], ...more,
  });
  return [
    ...DOWN(0.42, WHEN.swallow.under),
    { t: bursts - 0.1, knots: SUNK, head: [-1.35, 0, 0], jaw: 1.4, ember: 2, frill: 0 },
    { t: bursts, by: "even", knots: post(-1), head: [-1.35, 0, 0], frill: 0 },
    { t: bursts + 0.2, by: "out", knots: post(6.1), head: [-1.4, 0, 0], jaw: 1.4, frill: 0.4, ember: 2 },
    { t: bursts + 0.36, by: "out", knots: post(6.45, 0.1), head: [-1.25, 0, 0.1], jaw: 0, frill: 1.3, ember: 1, pouch: 1.3 },
    hang(bursts + 0.75, 0.25, 0.75, 4.6, 0.25, { jaw: 0.9, frill: 0.2, ember: 0.2 }), hang(4.7, -0.5, 0.8, 4.9, -0.3, { jaw: 1.1, frill: 0.35, pouch: 1.2 }),
    hang(5.2, 0.5, 0.85, 4.65, 0.34, { jaw: 0.85, frill: 0.2, pouch: 1.32 }), hang(5.75, -0.2, 0.7, 4.85, -0.12, { jaw: 1, frill: 0.4, pouch: 1.2 }),
    { t: sinks, knots: post(5.6, 0.2), head: [-0.6, 0, 0], jaw: 0.3, frill: 0.8, pouch: 0.7 },
    { t: ACTS.swallow.seconds, by: "in", knots: SUNK, head: [-0.2, 0, 0], jaw: 0, frill: 0 },
  ];
})();

const RISE: readonly Key[] = [
  { t: 0, knots: SUNK, head: [-1.1, 0, 0], jaw: 0, frill: 0, ember: 0.6 },
  { t: 0.3, by: "in", knots: post(-1.3), head: [-1.1, 0, 0], jaw: 0, frill: 0 },
  { t: 0.82, by: "out", knots: post(6.3, 0.1), head: [-1.05, 0, 0], jaw: 0.3, frill: 0, ember: 0.6 },
  { t: 1.02, by: "out", knots: post(6.6, 0.25), head: [-0.8, 0.12, 0.1], jaw: 0.1, frill: 0.9 },
  { t: 1.4, knots: [ROOT, FOOT, [-0.15, 1, 0.1], [-0.12, 2.05, -0.3], [0, 3.05, -0.95], [0, 4.05, -1.1], [0, 4.95, -0.6]], head: [0.15, -0.05, -0.05], jaw: 0, frill: 0.2, pouch: 1.3 },
  { t: 1.6, by: "in", knots: [ROOT, FOOT, [-0.15, 1.05, 0.45], [-0.12, 2.05, 0.5], [0, 3.05, 0.3], [0, 3.85, 0.5], [0, 4.4, 1.2]], head: [-0.2, 0, 0], jaw: 1.4, frill: 1.45, ember: 1.6, pouch: 1.1 },
  { t: 2.02, by: "even", knots: [ROOT, FOOT, [-0.15, 1.05, 0.42], [-0.12, 2.05, 0.42], [0, 3.05, 0.15], [0, 3.95, 0.25], [0, 4.6, 0.95]], head: [-0.32, 0, 0], jaw: 1.35, frill: 1.35, ember: 1.4 },
  { t: 2.4, ...EASE },
];

/** The water boils; it goes up like a tower, and up there its crest opens. Then it bends down to look at him, and tells him what it thinks of him. */
const ARRIVE: readonly Key[] = [
  { t: 0, knots: SUNK, head: [-1.1, 0, 0], jaw: 0, frill: 0, ember: 0.5 },
  { t: 0.86, knots: SUNK, head: [-1.1, 0, 0] },
  { t: WHEN.arrive.up, by: "in", knots: post(-0.6), head: [-1.1, 0, 0], frill: 0 },
  { t: 1.36, by: "out", knots: post(6.6, 0.1), head: [-1.15, 0, 0], jaw: 0.25, frill: 0.05, ember: 0.4 },
  { t: 1.72, by: "out", knots: post(7, 0.25), head: [-1, 0.1, 0.08], jaw: 0.1, frill: 0.1, ember: 0.4 },
  { t: 2.02, by: "smooth", knots: post(6.8, 0.45), head: [-0.55, 0.22, 0.12], jaw: 0.3, frill: 1.45, ember: 1.7 },
  { t: 2.52, knots: [ROOT, FOOT, [-0.25, 1.05, 0], [-0.25, 2.1, -0.5], [0, 3.1, -1.2], [0, 4.1, -1.4], [0, 4.9, -0.75]], head: [0.3, -0.1, -0.1], jaw: 0, frill: 0.5, ember: 0.7 },
  { t: 2.94, knots: [ROOT, FOOT, [-0.15, 1.1, 0.4], [-0.1, 2.15, 0.5], [0, 2.95, 0.85], [0.05, 3.2, 1.85], [0.1, 2.75, 2.8]], head: [0.02, -0.06, 0.34], jaw: 0.05, frill: 0.35, ember: 0.4 },
  { t: 3.24, knots: [ROOT, FOOT, [-0.15, 1.1, 0.42], [-0.12, 2.15, 0.55], [-0.05, 2.95, 0.95], [-0.05, 3.15, 1.95], [-0.1, 2.68, 2.92]], head: [-0.04, 0.1, -0.22], jaw: 0.25, frill: 0.5 },
  { t: 3.52, knots: [ROOT, FOOT, [-0.15, 1.05, 0.05], [-0.12, 2.1, -0.45], [0, 3.1, -1.05], [0, 4.1, -1.15], [0, 4.85, -0.45]], head: [0.28, 0, 0], jaw: 0, frill: 0.15, pouch: 1.35, ember: 1 },
  { t: WHEN.arrive.roars, by: "in", knots: [ROOT, FOOT, [-0.15, 1.1, 0.5], [-0.12, 2.1, 0.6], [0, 3.05, 0.45], [0, 3.75, 0.95], [0, 4, 1.95]], head: [-0.16, 0, 0], jaw: 1.4, frill: 1.5, ember: 2, pouch: 1.15 },
  { t: 4.36, by: "even", knots: [ROOT, FOOT, [-0.15, 1.1, 0.46], [-0.12, 2.1, 0.5], [0, 3.05, 0.25], [0, 3.85, 0.7], [0, 4.25, 1.65]], head: [-0.3, 0, 0], jaw: 1.36, frill: 1.4, ember: 1.6 },
  { t: ACTS.arrive.seconds, ...EASE },
];

/** Something of it breaks. It doubles up over the pain, and then all of it stands on end. */
const RAGE: readonly Key[] = [
  { t: 0.2, by: "out", knots: [ROOT, FOOT, [-0.1, 1.05, -0.05], [-0.3, 2.1, -0.4], [-0.6, 3.05, -0.75], [-0.85, 3.9, -0.6], [-0.9, 4.45, 0.15]], head: [-0.5, -0.45, -0.5], jaw: 1.3, frill: 1.4, ember: 0.8 },
  { t: 0.56, knots: [ROOT, FOOT, [-0.2, 0.95, 0.5], [-0.25, 1.75, 0.75], [0, 2.3, 0.85], [0.3, 2.35, 1.6], [0.35, 1.8, 2.35]], head: [0.55, 0.25, 0.35], jaw: 0.1, frill: 0, ember: 0.5, pouch: 1.2 },
  { t: WHEN.rage.roars, by: "in", knots: [[0, -1.1, 0], [0, 0.1, 0], [-0.1, 1.4, 0], [-0.1, 2.75, -0.1], [0, 4.05, -0.25], [0, 5.2, 0], [0, 5.75, 0.85]], head: [-0.75, 0, 0], jaw: 1.4, frill: 1.5, ember: 2, pouch: 1.25 },
  { t: 1.5, by: "even", knots: [[0, -1.1, 0], [0, 0.1, 0], [0.1, 1.4, 0], [0.2, 2.7, 0], [0.15, 3.9, -0.15], [0, 4.95, 0.15], [-0.1, 5.4, 1.05]], head: [-0.6, 0, 0.1], jaw: 1.35, frill: 1.4, ember: 2 },
  { t: ACTS.rage.seconds, ...EASE },
];

const STAGGER: readonly Key[] = (() => {
  const lies = (t: number, high: number, sag: number, roll: number, more: Partial<Stance> = {}, by: Ease = "smooth"): Key => ({
    t, by, knots: [[0.06, -1.1, -0.35], [0, 0, 0], [0.1, 1.15, 0.6], [0.25, 1.95 - sag, 1.5], [0.25, 2.1 - sag, 2.6], [0.1, 1.6 - sag * 0.8, 3.6], [-0.1, high, 4.4]], head: [-0.08, -0.1, roll], ...more,
  });
  return [
    { t: 0.16, by: "out", knots: [ROOT, FOOT, [-0.05, 1.1, -0.1], [0.15, 2.2, -0.7], [0.5, 3.3, -1.4], [0.75, 4.4, -1.6], [0.8, 5.2, -1]], head: [-0.75, 0.35, 0.5], jaw: 1.4, frill: 1.4, ember: 0.9, pouch: 0.85 },
    { t: 0.42, knots: [ROOT, FOOT, [-0.3, 1.1, 0.1], [-0.6, 2.2, -0.2], [-0.75, 3.35, -0.5], [-0.65, 4.45, -0.35], [-0.45, 5.2, 0.4]], head: [-0.25, -0.3, -0.45], jaw: 0.6, frill: 0.4, ember: 0.2 },
    lies(0.78, 0.95, 0, 0.1, { jaw: 0.8, frill: 0 }, "in"), lies(0.9, 0.86, 0.55, 0.35, { jaw: 0.3, pouch: 1.3 }, "out"), lies(1.06, 1.08, 0.15, 0.45, { jaw: 0.7 }), lies(1.3, 0.92, 0.45, 0.55, { jaw: 0.5, pouch: 1.15 }),
    lies(1.75, 1, 0.3, 0.48, { jaw: 0.8, frill: 0.2, pouch: 1.28 }), lies(2.2, 0.92, 0.45, 0.55, { jaw: 0.55, frill: 0.1, pouch: 1.15 }), lies(2.45, 1.05, 0.1, 0.35, { jaw: 0.4, frill: 0.3 }),
    { t: 2.86, knots: [ROOT, FOOT, [-0.1, 1.15, 0.05], [-0.1, 2.3, -0.15], [0, 3.3, -0.3], [0, 3.95, 0.25], [0, 4.1, 1.15]], head: [0.15, 0.1, -0.15], jaw: 0.1, frill: 0.4 },
    { t: 3.2, ...EASE },
  ];
})();

/** One last roar straight up, that chokes as its pouch bursts; over it goes like a tree, and its own weight drags it off the deck, its teeth in the planks. */
const DEATH: readonly Key[] = (() => {
  const { bursts, falls, drags, under } = WHEN.death;
  const lies = (t: number, by: Ease, high: number, sag: number, more: Partial<Stance> = {}): Key => ({
    t, by, knots: [[0, -1.1, 0], [0, -0.05, 0], [0.8, 0.95 - sag, 0.5], [1.85, 1.2 - sag, 1.2], [2.85, 1.12 - sag, 1.95], [3.7, 0.95 - sag * 0.6, 2.8], [4.3, high, 3.7]], ...more,
  });
  return [
    { t: 0.24, by: "out", knots: [ROOT, FOOT, [0.1, 1.05, -0.05], [0.35, 2.1, -0.5], [0.5, 3.1, -1.1], [0.45, 4.1, -1.2], [0.3, 4.8, -0.6]], head: [0.35, 0.2, 0.4], jaw: 0.2, frill: 1.2, ember: 1.6, pouch: 1.5 },
    { t: 0.72, knots: [[0, -1.1, 0], [0, 0, 0], [-0.15, 1.45, -0.05], [-0.2, 2.85, -0.2], [-0.1, 4.2, -0.35], [0, 5.45, -0.3], [0, 6.45, 0]], head: [-1.2, 0, 0.1], jaw: 1.4, frill: 1.45, ember: 2, pouch: 1.75 },
    { t: bursts, by: "even", knots: [[0, -1.1, 0], [0, 0, 0], [-0.15, 1.45, -0.05], [-0.2, 2.9, -0.25], [-0.1, 4.25, -0.45], [0, 5.55, -0.4], [0, 6.55, -0.05]], head: [-1.3, 0, 0.1], jaw: 1.4, pouch: 1.95 },
    { t: bursts + 0.09, by: "out", knots: [[0, -1.1, 0], [0, 0, 0], [-0.1, 1.45, -0.15], [-0.15, 2.85, -0.55], [-0.1, 4.15, -0.95], [0, 5.3, -1.05], [0, 6.1, -0.75]], head: [-0.75, 0.1, 0.3], jaw: 1.1, frill: 1.5, pouch: 0.42, ember: 1.5 },
    { t: 1.5, knots: [[0, -1.1, 0], [0, 0, 0], [-0.3, 1.45, 0], [-0.6, 2.85, -0.1], [-0.85, 4.15, -0.15], [-0.9, 5.4, 0], [-0.75, 6.3, 0.35]], head: [-0.95, -0.3, -0.35], jaw: 0.7, frill: 0.6, ember: 0.8 },
    lies(falls, "in", 0.9, 0, { head: [0.05, 0.75, 0.55], jaw: 0.6, frill: 0.2, ember: 0.4 }),
    lies(falls + 0.13, "out", 0.8, 0.5, { head: [0, 0.75, 0.75], jaw: 0.15, frill: 0.05 }),
    lies(falls + 0.34, "smooth", 1.12, 0.2, { head: [-0.12, 0.72, 0.6], jaw: 0.55, frill: 0.2 }),
    lies(falls + 0.55, "in", 0.86, 0.42, { head: [0.02, 0.75, 0.72], jaw: 0.4, frill: 0 }),
    // The last breath goes out of it.
    lies(drags, "smooth", 0.84, 0.5, { head: [0.04, 0.78, 0.76], jaw: 0.95, frill: -0.1, ember: 0 }),
    { t: 3.62, by: "in", knots: [[0, -2.6, 0], [0, -1.4, 0], [0.5, -0.1, 0.35], [1.35, 0.55, 0.95], [2.25, 0.6, 1.65], [3.05, 0.62, 2.35], [3.7, 0.86, 3.15]], head: [0.1, 0.72, 0.6], jaw: 1.2 },
    // Its teeth hold once more.
    { t: 3.86, by: "out", knots: [[0, -2.8, 0], [0, -1.6, 0], [0.45, -0.25, 0.3], [1.25, 0.5, 0.85], [2.1, 0.72, 1.55], [2.9, 0.8, 2.2], [3.58, 1, 3]], head: [0.3, 0.7, 0.4], jaw: 0.5 },
    { t: 4.5, by: "in", knots: [[0, -5.6, 0], [0, -4.4, 0], [0.05, -3.1, 0.05], [0.3, -1.6, 0.2], [0.75, -0.35, 0.5], [1.3, 0.3, 1], [1.85, 0.75, 1.65]], head: [-0.2, 0.75, 0.3], jaw: 0.9 },
    { t: under, by: "in", knots: [[0, -9, 0], [0, -8, 0], [0, -7, 0], [0, -6, 0], [0.05, -5, 0.05], [0.1, -4, 0.1], [0.2, -3, 0.3]], head: [-1.2, 0.5, 0.1], jaw: 0.6 },
    { t: ACTS.death.seconds, by: "even", knots: SUNK, head: [-1.2, 0.5, 0] },
  ];
})();

const TURN = Math.PI * 2;
function swaying(act: "idle" | "walk", t: number): Stance {
  const { seconds } = ACTS[act];
  const round = (t / seconds) * TURN;
  const out = { ...EASE };
  // Every round begins and ends at ease, where all other movements begin and end too.
  const wave = (lag: number, times = 1): number => Math.sin(round * times - lag) + Math.sin(lag);
  if (act === "idle") {
    const breath = 0.5 - 0.5 * Math.cos(round * 2);
    out.knots = EASE.knots.map(([x, y, z], i): Vec => [x + wave(i * 0.42) * 0.052 * i ** 1.25 * 0.72, y + breath * 0.035 * i, z + wave(i * 0.5, 2) * 0.016 * i]) as unknown as Knots;
    // Its habit: it lays its head aside like a bird, looks, and clacks its jaws twice.
    const looks = smooth(3.1, 3.5, t) * (1 - smooth(4.9, 5.5, t));
    const clack = (at: number): number => smooth(at, at + 0.12, t) * (1 - smooth(at + 0.14, at + 0.2, t));
    out.head = [breath * -0.05 + wave(2.2, 2) * 0.02 - looks * 0.1, wave(2.6) * -0.07 + looks * 0.16, looks * 0.42 + wave(2.8) * 0.03];
    out.jaw = 0.35 - breath * 0.12 - looks * 0.3 + (clack(3.85) + clack(4.2)) * 0.85;
    out.frill = 0.55 + breath * 0.18 + looks * 0.3 + (clack(3.8) + clack(4.15)) * 0.45;
    out.pouch = EASE.pouch + breath * 0.07;
    return out;
  }
  // It goes along in the river: leant forward, with a wave that runs down its neck.
  out.knots = ([[0.06, -1.1, -0.9], [0.01, 0, -0.4], [-0.1, 1, 0.1], [-0.1, 1.95, 0.15], [0, 2.85, -0.05], [0, 3.7, 0.1], [0, 4.35, 0.75]] as const).map(([x, y, z], i): Vec => [x + Math.sin(round - 2.6 + i * 0.75) * (0.34 - i * 0.03), y + Math.cos(round * 2 + i * 0.5) * 0.05, z]) as unknown as Knots;
  out.head = [0.02 + Math.cos(round * 2) * 0.03, Math.sin(round + 1.2) * -0.1, Math.sin(round + 1.6) * 0.1];
  out.jaw = 0.2;
  out.frill = 0.35 + Math.sin(round * 2) * 0.12;
  return out;
}

const mirrored = (s: Stance): Stance => ({ ...s, knots: s.knots.map(([x, y, z]): Vec => [-x, y, z]) as unknown as Knots, head: [s.head[0], -s.head[1], -s.head[2]] });

/**
 * What an act needs to know of the fight travels as `foe.way`, which a rooted creature has no other use for. It holds two
 * numbers: its `aim` (how far the bite goes in metres; below 0 to the other side, for the rest), and how `worn` it is, 0 to 2.
 */
const FOLD = 20;
export const wornOf = (way: number): number => Math.max(0, Math.min(2, Math.round((way - 3.8) / FOLD) / 100));
export const aimOf = (way: number): number => way - Math.round((way - 3.8) / FOLD) * FOLD;
export const wayOf = (aim: number, worn: number): number => aim + Math.round(worn * 100) * FOLD;

/** From mark to mark it hangs lower, leans further over the deck and to its hurt side, and no longer shuts its mouth. */
function stooped(s: Stance, much: number): Stance {
  if (much <= 0) return s;
  const share = [0, 0, 0.05, 0.25, 0.6, 0.9, 1];
  return {
    ...s, knots: s.knots.map(([x, y, z], i): Vec => [x - 0.16 * much * share[i]!, y - 0.24 * much * share[i]!, z + 0.13 * much * share[i]!]) as unknown as Knots,
    head: [s.head[0] - 0.05 * much, s.head[1], s.head[2] + 0.13 * much], jaw: s.jaw + 0.24 * much, frill: s.frill + 0.12 * much, ember: s.ember + 0.2 * much,
  };
}
/** How much of an act belongs to its own bearing: where it begins and where it ends. */
function bearing(act: ActName, t: number): number {
  const { seconds, loops } = ACTS[act];
  if (loops) return 1;
  const [comes, goes] = [["rise", "arrive"].includes(act) ? 0 : 1 - smooth(0, 0.3, t), ["dive", "swallow", "death"].includes(act) ? 0 : smooth(seconds - 0.55, seconds, t)];
  return Math.max(comes, goes);
}

/** Its stance `t` seconds into an act; `way` is `foe.way`. */
export function stanceAt(act: string, t: number, way = 0): Stance {
  const name = act in ACTS ? (act as ActName) : "idle";
  const s = stooped(moving(name, t, aimOf(way)), wornOf(way) * bearing(name, t));
  const bare = bareAt(name, t);
  // Shut, it is drawn up; its lids are not made for more.
  return { ...s, weak: lerp(0.5, 1.8, bare), pouch: lerp(Math.min(s.pouch, 0.55 + (s.pouch - 0.55) * 0.5), s.pouch, bare) };
}
function moving(act: ActName, t: number, aim: number): Stance {
  switch (act) {
    case "idle": case "walk": {
      const { seconds } = ACTS[act];
      return swaying(act, ((t % seconds) + seconds) % seconds);
    }
    case "bite": return shaken(keyed(BITE(aim > 0 ? clamp(aim, 4, REACH) : 7), t), 0.72, 0.9, 0.03, t);
    case "breath": return turned(shaken(keyed(BREATH, t), WHEN.breath.from, WHEN.breath.to, 0.035, t), aim);
    case "wave": return turned(keyed(WAVE, t), aim);
    case "spit": return turned(keyed(SPIT, t), aim);
    case "coil": return turned(keyed(COIL, t), aim);
    case "swallow": return keyed(SWALLOW, t);
    case "dive": return keyed(DOWN(0.42, ACTS.dive.seconds), t);
    case "rise": return shaken(keyed(RISE, t), 1.55, 2.05, 0.05, t);
    case "arrive": return shaken(keyed(ARRIVE, t), WHEN.arrive.roars, 4.4, 0.05, t);
    case "rage": return shaken(keyed(RAGE, t), WHEN.rage.roars, 1.52, 0.06, t);
    case "stagger": return keyed(STAGGER, t);
    case "death": return shaken(keyed(DEATH, t), 0.6, WHEN.death.bursts, 0.07, t);
  }
}
const turned = (s: Stance, way: number): Stance => (way < 0 ? mirrored(s) : s);
/** A roar shakes the head that lets it out. */
function shaken(s: Stance, from: number, to: number, much: number, t: number): Stance {
  const k = smooth(from - 0.06, from + 0.06, t) * (1 - smooth(to - 0.08, to + 0.05, t)) * much;
  if (k === 0) return s;
  return { ...s, head: [s.head[0] + Math.sin(t * 61) * k, s.head[1] + Math.sin(t * 47) * k * 0.6, s.head[2] + Math.sin(t * 53 + 1) * k] };
}

/** A place on the body: its middle, which way the head lies, its belly's way, and its left. */
export interface Place {
  p: Vec;
  up: Vec;
  belly: Vec;
  left: Vec;
}
const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const plus = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a: Vec): Vec => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const crossed = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

const STEPS = 8;
export interface Spine {
  /** Metres from the joint of the head to the lowest knot. */
  long: number;
  /** The place so many metres down from the joint of the head; beyond either end it goes straight on. */
  at(down: number): Place;
}
/** The curve through a stance's knots. The belly keeps its side: nothing twists about its own length. */
export function spineOf({ knots }: Pick<Stance, "knots">): Spine {
  const points: Vec[] = [];
  const last = knots.length - 1;
  for (let i = 0; i < last; i++) {
    const [b, c] = [knots[i]!, knots[i + 1]!];
    const [a, d] = [knots[i - 1] ?? plus(b, plus(c, b, -1), -1), knots[i + 2] ?? plus(c, plus(c, b, -1), 1)];
    for (let n = 0; n < STEPS; n++) {
      const k = n / STEPS;
      const [k2, k3] = [k * k, k * k * k];
      points.push([0, 1, 2].map((x) => 0.5 * (2 * b[x]! + (c[x]! - a[x]!) * k + (2 * a[x]! - 5 * b[x]! + 4 * c[x]! - d[x]!) * k2 + (3 * b[x]! - a[x]! - 3 * c[x]! + d[x]!) * k3)) as unknown as Vec);
    }
  }
  points.push(knots[last]!);
  const ups = points.map((_, i) => unit(plus(points[Math.min(points.length - 1, i + 1)]!, points[Math.max(0, i - 1)]!, -1)));
  const bellies: Vec[] = [];
  let belly: Vec = [0, 0, 1];
  ups.forEach((up, i) => bellies.push((belly = unit(plus(belly, up, -dot(belly, up))))) && i);
  const downs: number[] = new Array<number>(points.length).fill(0);
  for (let i = points.length - 2; i >= 0; i--) downs[i] = downs[i + 1]! + Math.hypot(...plus(points[i + 1]!, points[i]!, -1));
  const long = downs[0]!;
  return {
    long,
    at(down) {
      if (down < 0) return { p: plus(points[points.length - 1]!, ups[points.length - 1]!, -down), up: ups[points.length - 1]!, belly: bellies[points.length - 1]!, left: crossed(ups[points.length - 1]!, bellies[points.length - 1]!) };
      if (down >= long) return { p: plus(points[0]!, ups[0]!, long - down), up: ups[0]!, belly: bellies[0]!, left: crossed(ups[0]!, bellies[0]!) };
      let i = points.length - 2;
      while (i > 0 && downs[i]! < down) i--;
      const k = clamp((downs[i]! - down) / (downs[i]! - downs[i + 1]! || 1), 0, 1);
      const up = unit(lerpVec(ups[i]!, ups[i + 1]!, k));
      const front = lerpVec(bellies[i]!, bellies[i + 1]!, k);
      const own = unit(plus(front, up, -dot(front, up)));
      return { p: lerpVec(points[i]!, points[i + 1]!, k), up, belly: own, left: crossed(up, own) };
    },
  };
}
/** A way told in the head's own directions, in those of the whole creature. */
export function byHead([nod, yaw, tip]: Vec, [x0, y0, z0]: Vec): Vec {
  const [x1, y1] = [x0 * Math.cos(tip) - y0 * Math.sin(tip), x0 * Math.sin(tip) + y0 * Math.cos(tip)];
  const [y2, z2] = [y1 * Math.cos(nod) - z0 * Math.sin(nod), y1 * Math.sin(nod) + z0 * Math.cos(nod)];
  return [x1 * Math.cos(yaw) + z2 * Math.sin(yaw), y2, -x1 * Math.sin(yaw) + z2 * Math.cos(yaw)];
}
/** Places on the head, told from its joint. */
export const HEAD = { mouth: [0, -0.2, 1.1], skull: [0, 0.18, 0.42], snout: [0, 0, 1.05], pouch: [0, -0.72, 0.52] } as const satisfies Record<string, Vec>;
export const REACH = 8.6;
/** So bright, its pouch hangs bare and soft; duller than that, it is drawn up and as hard as the rest. */
export const BARE = 1.1;

// ---------- Its rules ----------

interface Own extends BossOwn {
  spots: Spot[];
  /** Which of them it stands at, and for how many attacks. */
  spot: number;
  stays: number;
  /** How often it has used each attack. */
  had: Record<string, number>;
  water: number;
  /** Where he stood in the last steps, the latest first. */
  trail: Spot[];
  /** The coil that lies across the deck, for as long as it is seen; `t` is the second of the attack. */
  coil: (Spot & { turn: number; t: number }) | null;
  /** Where the wave has its gap, from its middle to its left. */
  gap: number;
  /** Where it last broke through the planks, how long ago, and how long it has been gone from there. */
  hole: (Spot & { t: number; left: number }) | null;
  /** Whether he has seen it yet. */
  shown: boolean;
  /** From 0 to 2: goes after `phase` while it rages. */
  worn: number;
}
export type Leviathan = Foe<Own>;

const stanceOf = (foe: Leviathan): Stance => {
  const { act, t } = doing(foe);
  return stanceAt(act, t ?? 0, foe.way);
};
/** Tells its picture which way an act goes. */
const aims = (foe: Leviathan, aim: number): void => void (foe.way = wayOf(aim, foe.own.worn));
/** Which side an act goes to: 1 as it is written, -1 the other way round. */
export const sideOf = ({ way }: Pick<Foe, "way">): 1 | -1 => (aimOf(way) < 0 ? -1 : 1);
const outside = (foe: Leviathan, [x, y, z]: Vec): Spot => ahead(foe, z, x, y);
/** Where a place of its head is in the world, and which way its nose points. */
export function headOf(foe: Leviathan, place: Vec): Spot & { way: Vec } {
  const { knots, head } = stanceOf(foe);
  const [x, y, z] = byHead(head, [0, 0, 1]);
  const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
  return { ...outside(foe, plus(knots[6], byHead(head, place))), way: [x * cos + z * sin, y, z * cos - x * sin] };
}

/** How the stream of its breath runs now: from its mouth to where it ends. It takes its time to the far end. Null while there is none. */
export function streamOf(w: World, foe: Leviathan): { from: Spot; to: Spot; way: number; whole: number } | null {
  const run = foe.at - WHEN.breath.from;
  if (foe.attack !== "breath" || run < 0 || foe.at > WHEN.breath.to) return null;
  const { way: [dx, , dz], ...from } = headOf(foe, HEAD.mouth);
  const way = Math.atan2(dx, dz);
  const drop = (foe.y + 0.35 - from.y) / STREAM.far;
  const flat = 1 / Math.hypot(1, drop);
  const free = roomTo(w, from, [Math.sin(way) * flat, drop * flat, Math.cos(way) * flat], STREAM.far) * flat;
  const far = Math.min(free, Math.max(0.05, run * STREAM.fast));
  return { from, to: { x: from.x + Math.sin(way) * far, y: from.y + drop * far, z: from.z + Math.cos(way) * far }, way, whole: free };
}
export const STREAM = { far: 13, wide: 0.55, fast: 25.6 } as const;

/** Whether a part of its neck or head has come down on him. */
const meetsHim = ({ hero }: World, foe: Leviathan): boolean => volumes(foe).some(({ x, y, z, r }) => y - r < hero.y + 1.6 && Math.hypot(x - hero.x, z - hero.z) < r + 0.35);
const holds = (w: World, x: number, z: number, y: number): boolean => footing(w, { x, y, z }, 0.7) !== null;
/** Nothing that it only began goes on without it. */
const breaksOff = (w: World, foe: Leviathan): void => {
  w.zones = w.zones.filter((zone) => zone.by !== foe.id || zone.kind === "leviathan-oil" || (zone.kind === "leviathan-wave" && zone.t >= zone.warn));
  if (foe.own.coil) foe.own.coil.t = Math.max(foe.own.coil.t, WHEN.coil.sinks);
};
/** Comes up again somewhere else. */
function comesUp(w: World, foe: Leviathan): void {
  const { own } = foe;
  const others = own.spots.map((_, i) => i).filter((i) => i !== own.spot);
  own.spot = others.length ? others[Math.floor(chance(w) * others.length)]! : own.spot;
  own.stays = 0;
  Object.assign(foe, own.spots[own.spot]!);
  foe.was = { x: foe.x, y: foe.y, z: foe.z };
  foe.heading = headingTo(foe, w.hero);
  strikeUp(w, foe, null);
  moodOf(foe, "rise");
  tell(w, "rise", foe);
  own.wait = 0.5;
}
const aside = (w: World): 1 | -1 => (chance(w) < 0.5 ? 1 : -1);

/** How near he may be for an attack to make sense. */
const NEAR: Readonly<Record<string, number>> = { breath: 3.5, wave: 0, spit: 4, coil: 5 };
/** It shows all it can do: each attack waits until those that it could use as well have had their turn. */
const isDue = (name: string) => (w: World, foe: Leviathan): boolean => {
  const { had, last } = foe.own;
  const gap = gapTo(w, foe);
  return (had[name] ?? 0) <= Math.min(...Object.keys(NEAR).filter((other) => other !== last && gap >= NEAR[other]!).map((other) => had[other] ?? 0));
};

const bite: Attack<Own> = {
  seconds: ACTS.bite.seconds, warn: WHEN.bite.hits, far: 10.5, weight: 1.6, may: isDue("bite"),
  step(w, foe, at, dt) {
    const { locks, hits } = WHEN.bite;
    if (at < locks) face(foe, headingTo(foe, w.hero), dt, 0.14);
    if (passes(at - dt, dt, locks)) {
      const reach = clamp(gapTo(w, foe) + 0.25, 4, REACH);
      aims(foe, reach);
      const [from, to] = [1.4, reach + 0.45];
      layZone(w, foe, ahead(foe, (from + to) / 2), { kind: "leviathan-bite", hw: 0.85, hd: (to - from) / 2, turn: foe.heading, warn: hits - locks, lasts: 0.1, damage: 20, push: 8 });
    }
    if (passes(at - dt, dt, hits)) blow(w, foe, ahead(foe, aimOf(foe.way) - 0.4));
  },
};
const breath: Attack<Own> = {
  seconds: ACTS.breath.seconds, warn: WHEN.breath.from, may: isDue("breath"), near: NEAR.breath!, far: 17,
  step(w, foe, at, dt) {
    if (at <= dt) aims(foe, aside(w));
    if (at < 0.6) face(foe, headingTo(foe, w.hero), dt, 0.08);
    if (passes(at - dt, dt, WHEN.breath.from)) blow(w, foe, headOf(foe, HEAD.mouth));
    const stream = streamOf(w, foe);
    if (!stream || foe.struck) return;
    const { hero } = w;
    const { from, to } = stream;
    const [dx, dz, hx, hz] = [to.x - from.x, to.z - from.z, hero.x - from.x, hero.z - from.z];
    const k = (hx * dx + hz * dz) / (dx * dx + dz * dz || 1);
    if (k < 0 || Math.hypot(hx - dx * k, hz - dz * k) > STREAM.wide + 0.3 || from.y + (to.y - from.y) * k > hero.y + 2) return;
    // Low behind something it finds nobody.
    if (!isClear(w, [from.x, from.y, from.z], [hero.x, hero.y + 0.7, hero.z])) return;
    if (hurt(w, 18, from, 6)) foe.struck = true;
  },
};
const WAVE_WIDE = 11;
const wave: Attack<Own> = {
  seconds: ACTS.wave.seconds, warn: WHEN.wave.hits, may: isDue("wave"),
  step(w, foe, at, dt) {
    const { locks, hits } = WHEN.wave;
    if (at <= dt) aims(foe, aside(w));
    if (at < locks) face(foe, headingTo(foe, w.hero), dt, 0.14);
    if (passes(at - dt, dt, locks)) {
      // The gap is where he can get to, on ground.
      const gap = gapTo(w, foe);
      const free = [foe.side, -foe.side].map((side) => side * (2.1 + chance(w) * 1.5)).find((left) => {
        const there = ahead(foe, gap, left);
        return holds(w, there.x, there.z, w.hero.y);
      }) ?? 0;
      foe.side = foe.side === 1 ? -1 : 1;
      foe.own.gap = free;
      const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
      for (const [from, to] of [[-WAVE_WIDE, free - 1.4], [free + 1.4, WAVE_WIDE]] as const) {
        layZone(w, foe, ahead(foe, 1.7, (from + to) / 2), { kind: "leviathan-wave", hw: (to - from) / 2, hd: 0.5, turn: foe.heading, warn: hits - locks, lasts: 3.1, damage: 16, push: 7, vx: sin * WAVE_FAST, vz: cos * WAVE_FAST });
      }
    }
    if (!passes(at - dt, dt, hits)) return;
    blow(w, foe, outside(foe, [3.4 * sideOf(foe), 0, 1.2]));
    if (meetsHim(w, foe)) hurt(w, 16, foe, 7);
  },
};
export const WAVE_FAST = 7;
const spit: Attack<Own> = {
  seconds: ACTS.spit.seconds, warn: WHEN.spit[0], may: isDue("spit"), near: NEAR.spit!,
  step(w, foe, at, dt) {
    if (at <= dt) aims(foe, aside(w));
    if (at < 1) face(foe, headingTo(foe, w.hero), dt, 0.06);
    WHEN.spit.forEach((when, i) => {
      if (!passes(at - dt, dt, when)) return;
      if (i === 0) blow(w, foe, headOf(foe, HEAD.mouth));
      const from = headOf(foe, HEAD.mouth);
      const lasts = 1.15;
      // As the head goes from side to side, so do they, now short of him and now beyond; the middle one goes where he is going.
      const to = leadOn(w, lasts, i === 2 ? 0.7 : 0.2);
      if (i !== 2) for (const share of [1, 0.6]) {
        const [left, front] = [(2 - i) * sideOf(foe) * (1.8 + chance(w) * 0.4) * share, (i % 2 ? 1.9 : -1.3) * share];
        const there = ahead({ ...to, heading: foe.heading }, front, left);
        if (!holds(w, there.x, there.z, to.y)) continue;
        [to.x, to.z] = [there.x, there.z];
        break;
      }
      throwBolt(w, foe, from, lob(from, to, lasts, 9), {
        kind: "leviathan-spit", damage: 12, r: 0.32, weight: 9, lasts: 3, health: 14, push: 3,
        leaves: { kind: "leviathan-oil", by: foe.id, r: 1.3, warn: 0.35, lasts: 5, damage: 8, every: 0.8 },
      });
    });
  },
};
export const FALLEN = { hw: 7, hd: 1.2, slides: 5, tall: 1.4 } as const;
/** Just short of him, and across the deck so that both ends hang into the water: straight before it, or, where the deck is long that way, at right angles. */
function whereItFalls(w: World, foe: Leviathan): Spot & { turn: number } {
  const { hero } = w;
  const place = (turn: number, short: number): Spot & { turn: number } => ({ ...ahead({ ...hero, heading: turn }, -short), y: foe.y, turn });
  const isAcross = (at: Spot & { turn: number }): boolean => [-1, 1].every((side) => {
    const end = ahead({ ...at, heading: at.turn }, 0, side * (FALLEN.hw + 1.1));
    return footing(w, end, 0) === null;
  });
  const before = place(foe.heading, Math.min(2.2, gapTo(w, foe) - 3.4));
  if (isAcross(before)) return before;
  // Of both ways the one that keeps further from its own neck.
  const from = ({ x, z, turn }: Spot & { turn: number }): number => {
    const front = (foe.x - x) * Math.sin(turn) + (foe.z - z) * Math.cos(turn);
    return Math.max(-front, front - FALLEN.slides, 0);
  };
  const others = [-1, 1].map((side) => place(foe.heading + (side * Math.PI) / 2, 2.2)).filter((at) => isAcross(at) && holds(w, at.x, at.z, hero.y));
  return others.sort((a, b) => from(b) - from(a))[0] ?? before;
}
const coil: Attack<Own> = {
  seconds: ACTS.coil.seconds, warn: WHEN.coil.falls, may: isDue("coil"), near: NEAR.coil!,
  step(w, foe, at, dt) {
    const { locks, falls, slides, sinks } = WHEN.coil;
    const { own } = foe;
    if (at <= dt) aims(foe, aside(w));
    if (at < locks) face(foe, headingTo(foe, w.hero), dt, 0.14);
    if (passes(at - dt, dt, locks)) {
      const { turn, ...there } = whereItFalls(w, foe);
      own.coil = { ...there, y: foe.y, turn, t: at };
      layZone(w, foe, there, { kind: "leviathan-coil", hw: FALLEN.hw, hd: FALLEN.hd, turn, warn: falls - locks, lasts: sinks - falls + 0.15, damage: 18, push: 4, tall: FALLEN.tall });
    }
    if (passes(at - dt, dt, falls)) blow(w, foe, own.coil ?? foe);
    const lying = w.zones.find((zone) => zone.kind === "leviathan-coil" && zone.by === foe.id);
    if (!lying) return;
    const fast = at >= slides && at < sinks ? FALLEN.slides / (sinks - slides) : 0;
    [lying.vx, lying.vz] = [Math.sin(lying.turn!) * fast, Math.cos(lying.turn!) * fast];
    if (own.coil) [own.coil.x, own.coil.z] = [lying.x, lying.z];
    if (at >= falls && at < sinks) shovesHim(w, { ...lying, turn: lying.turn! }, fast, dt);
  },
};
/** Seconds that a leap over the coil takes, and how high it goes. */
const VAULT = { lasts: 0.62, high: 1.9 } as const;
/** What lies there is solid: whoever runs at it goes over it, and whoever does not is pushed along before it. */
function shovesHim(w: World, coil: Spot & { turn: number }, fast: number, dt: number): void {
  const { hero } = w;
  if (hero.leap || w.over) return;
  const [sin, cos] = [Math.sin(coil.turn), Math.cos(coil.turn)];
  const [dx, dz] = [hero.x - coil.x, hero.z - coil.z];
  const [front, left] = [dx * sin + dz * cos, dx * cos - dz * sin];
  if (Math.abs(left) > FALLEN.hw + 0.4 || Math.abs(hero.y - coil.y) > FALLEN.tall) return;
  const side = front < -0.2 ? -1 : 1;
  const least = FALLEN.hd + 0.3;
  const vaults = (beyond: number): boolean => {
    const over = coil.turn + (side > 0 ? Math.PI : 0);
    const far = side * front + beyond - side * fast * VAULT.lasts;
    const to = { x: hero.x + Math.sin(over) * far, y: hero.y, z: hero.z + Math.cos(over) * far };
    const under = footing(w, to, 0.7);
    if (!under || !hero.on || !isClear(w, [hero.x, hero.y + 2.2, hero.z], [to.x, to.y + 1.2, to.z])) return false;
    hero.leap = { over: { from: { x: hero.x, y: hero.y, z: hero.z }, to: { ...to, y: under.y }, high: VAULT.high }, t: 0, lasts: VAULT.lasts };
    [hero.on, hero.dodging, hero.kx, hero.kz] = [null, null, 0, 0];
    w.events.push({ kind: "leap" });
    return true;
  };
  const towards = -side * (hero.vx * sin + hero.vz * cos);
  if (hero.snared === 0 && towards > 2 && side * front < least + 0.95 && vaults(least + 0.5)) return;
  if (side * front >= least) return;
  // Pushed, but never thrown: he is let go of only where there is no more floor, and then he goes over it as well.
  const step = Math.min(least - side * front, 9 * dt) * side;
  const there = { x: hero.x + sin * step, y: hero.y, z: hero.z + cos * step };
  const reach = side * (TUNE_HIM + Math.abs(step));
  if (holds(w, hero.x + sin * reach, hero.z + cos * reach, hero.y) && isClear(w, [hero.x, hero.y + 0.6, hero.z], [hero.x + sin * reach, hero.y + 0.6, hero.z + cos * reach])) [hero.x, hero.z] = [there.x, there.z];
  else vaults(least + 0.4);
}
/** Half as wide as he is. */
const TUNE_HIM = 0.32;
const swallow: Attack<Own> = {
  seconds: ACTS.swallow.seconds, warn: WHEN.swallow.bursts, from: 1, weight: 1.4,
  step(w, foe, at, dt) {
    const { under, locks, bursts } = WHEN.swallow;
    const { own } = foe;
    if (at > under && at < locks) {
      // It circles below the deck, closer and closer to where he was.
      const late = Math.round(30 * (1 - smooth(under, locks - 0.3, at)));
      const last = own.trail[Math.min(own.trail.length - 1, late)] ?? w.hero;
      const wide = lerp(3, 0.5, smooth(under, locks - 0.5, at)) * (1 - smooth(locks - 0.4, locks, at));
      const round = at * 5 * foe.side;
      const half = lerp(0.2, 0.035, smooth(under, locks - 0.4, at));
      [foe.x, foe.z] = [near(foe.x, last.x + Math.sin(round) * wide, half, dt), near(foe.z, last.z + Math.cos(round) * wide, half, dt)];
      foe.y = last.y;
      foe.heading = headingTo(foe, w.hero);
    }
    if (passes(at - dt, dt, locks)) layZone(w, foe, foe, { kind: "leviathan-swallow", r: 1.7, warn: bursts - locks, lasts: 0.15, damage: 22, push: 9, tall: 6 });
    if (passes(at - dt, dt, bursts)) {
      blow(w, foe);
      own.hole = { x: foe.x, y: foe.y, z: foe.z, t: 0, left: 0 };
      foe.heading = headingTo(foe, w.hero);
    }
    if (at > bursts + 0.8) face(foe, headingTo(foe, w.hero), dt, 0.02);
    if (at >= ACTS.swallow.seconds) comesUp(w, foe);
  },
};
/** No attack either: he sees it whole for the first time. The first half of it goes by while it still rises. */
const arrive: Attack<Own> = {
  seconds: ACTS.arrive.seconds - ACTS.rise.seconds, warn: 0, may: () => false,
  step(w, foe, at, dt) {
    face(foe, headingTo(foe, w.hero), dt, 0.05);
    if (passes(at - dt, dt, WHEN.arrive.roars - ACTS.rise.seconds)) blow(w, foe, headOf(foe, HEAD.mouth));
  },
};
/** At each mark something of it breaks, and it is angrier than before. */
const rage: Attack<Own> = {
  seconds: ACTS.rage.seconds, warn: 0, may: () => false,
  step(w, foe, at, dt) {
    const { own } = foe;
    face(foe, headingTo(foe, w.hero), dt, 0.05);
    own.worn = Math.max(own.worn, own.phase - 1 + smooth(WHEN.rage.breaks, WHEN.rage.breaks + 0.5, at));
    aims(foe, aimOf(foe.way));
    if (passes(at - dt, dt, WHEN.rage.roars)) blow(w, foe, headOf(foe, HEAD.mouth));
  },
};
/** No attack: it changes its place. */
const dive: Attack<Own> = {
  seconds: ACTS.dive.seconds, warn: 0, weight: 40, may: (_, { own }) => own.stays >= 2 && own.spots.length > 1,
  step(w, foe, at) {
    if (at >= ACTS.dive.seconds) comesUp(w, foe);
  },
};

const plan: BossPlan<Own> = {
  attacks: { bite, breath, wave, spit, coil, swallow, dive, arrive, rage }, keeps: 8, pause: [1.3, 0.95, 0.65], falters: 300, hide: 0.4, turns: 0.05,
  // Angrier, it goes below at once.
  changes(w, foe) {
    foe.own.stays = Math.max(foe.own.stays, 1);
    strikeUp(w, foe, "rage");
  },
};
const COUNTS = new Set(["bite", "breath", "wave", "spit", "coil"]);
/** How much faster it breathes and sways from mark to mark. */
const HASTE = [1, 1.3, 1.65];

function doing(foe: Leviathan): Doing {
  if (foe.mood === "held") return { act: "stagger", t: 1.6 };
  if (!foe.own.shown && foe.mood === "rise") return { act: "arrive", t: foe.t };
  if (foe.attack === "arrive") return { act: "arrive", t: foe.at + ACTS.rise.seconds };
  // Its idle keeps to the clock of the rules, so that a shot meets it where it is seen.
  if (foe.attack === null && foe.mood === "chase") return { act: "idle", t: foe.t * HASTE[foe.own.phase]! };
  return bossDoing(foe);
}

/**
 * Where the pouch hangs, in metres and in the head's own ways: swollen it sags out from under the jaw, drawn up it hides
 * behind it, and an opening jaw pushes it down. A head that lies on the ground has no room for any of that.
 */
export const sagOf = ({ pouch, jaw, knots }: Stance): Vec => {
  const room = smooth(1.1, 2, knots[6][1]);
  const [full, small, gape] = [Math.max(0, pouch - 1) * room, Math.max(0, 1 - pouch), Math.max(0, jaw - 0.6) * (0.35 + 0.65 * room)];
  return [0, full * -0.24 + small * 0.33 - gape * 0.16, full * -0.1 - small * 0.2 - gape * 0.1];
};
/** The head is met by the largest ball, because that is where one looks as long as nothing is bare; where the neck is thicker than its own it has two side by side. */
const [SKULL, NECK] = [0.56, 0.54];
/** Balls down its neck as far as it is above the water, its head, and its pouch while that is not hidden. */
function volumes(foe: Leviathan): Volume[] {
  const stance = stanceOf(foe);
  const spine = spineOf(stance);
  const list: Volume[] = [];
  const joint = stance.knots[6];
  const put = (p: Vec, r: number, weak = false): void => {
    if (p[1] > -0.3) list.push({ ...outside(foe, p), r, ...(weak && { weak }) });
  };
  put(plus(joint, byHead(stance.head, plus(HEAD.pouch, sagOf(stance)))), 0.44 * stance.pouch, stance.weak >= BARE);
  put(plus(joint, byHead(stance.head, HEAD.skull)), SKULL);
  put(plus(joint, byHead(stance.head, HEAD.snout)), 0.28);
  for (let down = 0.5; down < 13; down += 0.62) {
    const { p, left } = spine.at(down);
    if (p[1] < -1.5) break;
    const wide = 0.47 + Math.min(0.2, down * 0.04);
    if (wide <= NECK) put(p, wide);
    else for (const side of [-1, 1]) put(plus(p, left, side * (wide - NECK)), NECK);
  }
  return list;
}

const TUNE = { ...PLAIN, radius: 1, weakRadius: 0.44, faces: 1 as const, health: 1500, speed: 0, rise: ACTS.rise.seconds, stagger: ACTS.stagger.seconds, tall: 6, heavy: true, rooted: true };
export const leviathan: FoeKind = {
  tune: TUNE,
  shapes,
  boss: { title: "The Leviathan", marks: [0.66, 0.33], ends: 5.6 },
  starts(w, foe: Leviathan, given) {
    const { spots, water } = given;
    const here = { x: foe.x, y: foe.y, z: foe.z };
    const besides = [4.5, -4.5].map((left) => ahead(foe, -0.6, left)).filter(({ x, y, z }) => holds(w, x, z, y));
    foe.own = {
      ...bossOwn(given), spots: Array.isArray(spots) && spots.length ? (spots as Spot[]).map(({ x, y, z }) => ({ x, y: y ?? here.y, z })) : [here, ...besides],
      spot: 0, stays: 0, had: {}, water: typeof water === "number" ? water : 0, trail: [], coil: null, gap: 0, hole: null, shown: false, worn: 0,
    };
  },
  think(w, foe: Leviathan, dt) {
    const { own } = foe;
    const { x, y, z } = w.hero;
    if (w.hero.on) own.trail.unshift({ x, y, z });
    if (own.trail.length > 60) own.trail.pop();
    if (own.coil && (own.coil.t += dt) > WHEN.coil.gone) own.coil = null;
    if (foe.attack !== "rage" && own.worn < own.phase) {
      own.worn = Math.min(own.phase, own.worn + dt * 2);
      aims(foe, aimOf(foe.way));
    }
    const spot = own.spots[own.spot]!;
    const astray = Math.hypot(foe.x - spot.x, foe.z - spot.z) > 0.3;
    if (own.hole) {
      own.hole.t += dt;
      if (!astray) own.hole.left += dt;
      if (own.hole.left > 0.7) own.hole = null;
    }
    if (!own.shown && foe.mood === "rise" && passes(foe.t - dt, dt, WHEN.arrive.up)) w.events.push({ kind: "own", what: "leviathan-up", x: foe.x, y: foe.y, z: foe.z });
    if (foe.mood === "chase" && foe.attack === null) {
      // It is at home in the water: whatever brought it onto the deck, it goes back first.
      if (astray) strikeUp(w, foe, "dive");
      else if (!own.shown) {
        own.shown = true;
        strikeUp(w, foe, "arrive");
      }
    }
    const { attack } = foe;
    bossMind(w, foe, dt, plan);
    if (attack !== null && foe.attack === null && foe.mood === "chase" && COUNTS.has(attack)) [own.stays, own.had[attack]] = [own.stays + 1, (own.had[attack] ?? 0) + 1];
  },
  doing: (foe: Leviathan) => doing(foe),
  takes(w, foe: Leviathan, hit) {
    const points = bossTakes(w, foe, hit, plan);
    if (foe.mood === "stagger" && foe.t === 0) breaksOff(w, foe);
    return points;
  },
  volumes: (foe: Leviathan) => volumes(foe),
  aloft: ({ attack, at }: Leviathan) => (attack === "swallow" && ((at > WHEN.swallow.under - 0.15 && at < WHEN.swallow.bursts) || at > ACTS.swallow.seconds - 0.2)) || (attack === "dive" && at > 0.9),
  danger: (foe: Leviathan) => (["dive", "arrive", "rage"].includes(foe.attack ?? "") ? null : bossDanger(foe, plan)),
};
