import { cross, hex, norm, random, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { LOOSE, TURN } from "./clock-state";

/**
 * The great clock's parts, in metres around the middle of its dial: x to the right as he sees it, y up, z towards him.
 * The numbers are in docs/arena/reference/views/great-clock/parts.json. Angles go clockwise from twelve.
 */

const { sin, cos, PI } = Math;
export const HANDS = { long: { tip: 20.8, tail: 4.4, half: 1.05, z: 7.1 }, short: { tip: 13.5, tail: 0.9, half: 1.95, z: 6.4 } } as const;
export const HEART = { z: 2.9, half: 5.4, up: 4.9 } as const;
/** Rings that are cut into leaves. The dial keeps still, so that its hours can be read; the others turn. */
export interface Ring {
  name: "dial" | "rim" | "middle" | "inner";
  leaves: number;
  /** Teeth of the whole ring; for the dial the minutes. */
  teeth: number;
  tip: number;
  root: number;
  inside: number;
  z: readonly [back: number, front: number];
}
export const RINGS: readonly Ring[] = [
  { name: "dial", leaves: 12, teeth: 60, tip: 17.5, root: 17.5, inside: 13, z: [-1, 1.6] },
  { name: "rim", leaves: 12, teeth: 60, tip: 20, root: 18.75, inside: 17.65, z: [-1.76, 1.3] },
  { name: "middle", leaves: 8, teeth: 72, tip: 11.4, root: 10.4, inside: 8.7, z: [0.6, 3] },
  { name: "inner", leaves: 6, teeth: 48, tip: 7.7, root: 6.9, inside: 5.6, z: [2, 4.3] },
];
/** A wheel that runs in the teeth of a ring: where around it, how many teeth, and where in depth. */
export interface Wheel {
  ring: "rim" | "middle" | "inner";
  at: number;
  teeth: number;
  z: number;
  deep: number;
}
export const WHEELS: readonly Wheel[] = [
  // Three roll over the face of the middle ring, in the teeth of the inner one; three run between the middle ring and the dial.
  ...[0.92, 3.02, 5.15].map((at): Wheel => ({ ring: "inner", at, teeth: 10, z: 3.62, deep: 1 })),
  ...[0.785, 2.88, 5.498].map((at): Wheel => ({ ring: "middle", at, teeth: 9, z: 2.12, deep: 0.8 })),
  { ring: "rim", at: 2.15, teeth: 18, z: -0.6, deep: 1.8 },
  { ring: "rim", at: 4.02, teeth: 14, z: -0.6, deep: 1.8 },
  { ring: "rim", at: 5.52, teeth: 22, z: -0.6, deep: 1.8 },
];
const ringOf = (name: Ring["name"]): Ring => RINGS.find((ring) => ring.name === name)!;
/** Radii of the circles on which teeth meet, and the wheel's middle. */
export function wheelOf({ ring, at, teeth, z }: Wheel): { r: number; from: number; at: Vec3 } {
  const { tip, root, teeth: all } = ringOf(ring);
  const meets = (tip + root) / 2;
  const r = (meets * teeth) / all;
  return { r, from: meets + r, at: [sin(at) * (meets + r), cos(at) * (meets + r), z] };
}

/** Bones, in the order of their matrices. */
export const [BODY, HUB, CORE, LONG, SHORT, CAP] = [0, 1, 2, 3, 4, 5];
const firsts = RINGS.map((_, i) => 6 + RINGS.slice(0, i).reduce((sum, { leaves }) => sum + leaves, 0));
export const leafBone = (ring: number, leaf: number): number => firsts[ring]! + leaf;
export const wheelBone = (i: number): number => leafBone(RINGS.length - 1, RINGS.at(-1)!.leaves) + i;
export const BLADES = 12;
export const bladeBone = (i: number): number => wheelBone(WHEELS.length) + i;
/** What stays in the rim where a leaf of it has broken off. */
export const STUMPS = [...LOOSE.leaves.keys()];
export const stumpBone = (i: number): number => bladeBone(BLADES) + i;
export const BONES = stumpBone(STUMPS.length);
/** Which way a leaf lies from the middle. The dial's are cut half an hour from each figure, so that none is cut in two. */
export const leafAngle = ({ name, leaves }: Ring, leaf: number): number => ((leaf + (name === "dial" ? 0 : 0.5)) / leaves) * TURN;

/** What the shader does with a face: brass, an hour that can light up, the heart's glass, a hand's steel, the ember edge of an iris blade; from RING on, the engraved rings in their order. */
export const [METAL, LAMP, GLASS, STEEL, EDGE, RING] = [0, 1, 2, 3, 4, 5];
const BRASS = [hex("#957438"), hex("#6f5628"), hex("#c49c4c"), hex("#3a2d22")] as const;
/** Each ring is a step darker than the one around it. */
const DARKER = { dial: 0.95, rim: 1.12, middle: 0.7, inner: 0.46 } as const;
const BAND = [hex("#2c2836"), hex("#36303f")] as const;
const STEEL_BLUE = [hex("#4b4358"), hex("#352e42")] as const;
const IRON = [hex("#4d4e5e"), hex("#393a49"), hex("#646778")] as const;
const SILVER = [hex("#b4bcd2"), hex("#6c7590"), hex("#eef2fa"), hex("#454c63")] as const;
const BONE = hex("#cdbf9f");
const BLACK = [hex("#2b1f2e"), hex("#1e1622"), hex("#3a2a3c"), hex("#331a28")] as const;

/** Flat triangles, each of which knows its bone. */
export class Shape {
  readonly data: number[] = [];
  bone = BODY;
  kind = METAL;
  get triangles(): number {
    return this.data.length / 33;
  }
  /** Turned so that it faces away from a point inside. */
  tri(a: Vec3, b: Vec3, c: Vec3, color: Rgb, inside: Vec3): void {
    const n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
    if (Math.hypot(...n) < 1e-9) return;
    const out = n[0] * (a[0] - inside[0]) + n[1] * (a[1] - inside[1]) + n[2] * (a[2] - inside[2]) >= 0;
    const flat = norm(out ? n : scale(n, -1));
    for (const p of out ? [a, b, c] : [a, c, b]) this.data.push(...p, ...flat, ...color, this.bone, this.kind);
  }
  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, color: Rgb, inside: Vec3): void {
    this.tri(a, b, c, color, inside);
    this.tri(a, c, d, color, inside);
  }
  /** A block between two faces of four corners; the far one is left open. */
  block(near: readonly Vec3[], far: readonly Vec3[], color: (side: number) => Rgb): void {
    const inside = [0, 1, 2].map((k) => [...near, ...far].reduce((sum, p) => sum + p[k]!, 0) / 8) as unknown as Vec3;
    for (let i = 0; i < 4; i++) this.quad(near[i]!, near[(i + 1) % 4]!, far[(i + 1) % 4]!, far[i]!, color(i), inside);
    this.quad(near[0]!, near[1]!, near[2]!, near[3]!, color(4), inside);
  }
}

const about = (a: number, r: number, z: number): Vec3 => [sin(a) * r, cos(a) * r, z];
const TONES = [3, 0, 2, 0, 1, 1, 1, 1] as const;

/** One leaf of a ring: its skin, its teeth and the cuts at both ends. */
function leafOf(to: Shape, ring: Ring, leaf: number, next: () => number): void {
  const { name, teeth, leaves, tip, root, inside, z: [back, front] } = ring;
  // Around the cut through the ring: from the back over the outside to the front, and in again.
  const edge = root - 0.35;
  const cut: readonly (readonly [number, number])[] = name === "dial"
    ? [[inside, back], [root, back], [root, 1.2], [17.05, 1.6], [16.95, 1.15], [13.65, 1.15], [13.5, 1.6], [inside, 1.1]]
    : [[inside, back], [root, back], [root, front - 0.5], [edge, front], [inside + 0.45, front - 0.1], [inside, front - 0.7]];
  const wide = TURN / teeth;
  const [each, middle] = [teeth / leaves, leafAngle(ring, leaf)];
  const from = middle - (each * wide) / 2;
  const core = (a: number): Vec3 => about(a, (root + inside) / 2, (back + front) / 2 - 0.3);
  for (let i = 0; i < each; i++) {
    const [a, b] = [from + i * wide, from + (i + 1) * wide];
    const tone = (0.86 + next() * 0.28) * DARKER[name];
    cut.forEach(([r, z], k) => {
      const [s, w] = cut[(k + 1) % cut.length]!;
      const color = name === "dial" && k === 4 ? BAND[i % 2]! : name === "dial" && k === 3 ? BRASS[3] : scale(BRASS[TONES[k]!]!, tone);
      to.quad(about(a, r, z), about(b, r, z), about(b, s, w), about(a, s, w), color, name === "dial" && k === 3 ? about((a + b) / 2, 17.2, 1) : name === "dial" && k === 5 ? about((a + b) / 2, 13.3, 1) : core((a + b) / 2));
    });
    if (name === "dial") continue;
    const m = (a + b) / 2;
    const own = scale(BRASS[1], (0.85 + next() * 0.4) * DARKER[name]);
    const [low, top, foot] = [wide * 0.3, wide * 0.19, root * cos(wide / 2) - 0.05];
    const [b0, f0] = [back + 0.15, front - 0.55];
    const face = (r: number, half: number, slim: number): Vec3[] => [about(m - half, r, b0 + slim), about(m + half, r, b0 + slim), about(m + half, r, f0 - slim), about(m - half, r, f0 - slim)];
    to.block(face(tip, top, 0.14), face(foot, low, 0), (side) => (side === 4 ? scale(BRASS[2], DARKER[name]) : side === 2 ? scale(own, 1.4) : own));
  }
  for (const [a, way] of [[from, 1], [from + each * wide, -1]] as const) for (let k = 1; k < cut.length - 1; k++) to.tri(about(a, ...cut[0]!), about(a, ...cut[k]!), about(a, ...cut[k + 1]!), BRASS[3], core(a + way * 0.05));
}

/** An arm that leaves a ring and winds towards the middle, like the blade of an iris. */
function arm(to: Shape, a: number, [from, end]: readonly [number, number], bend: number, half: readonly [number, number], [back, front]: readonly [number, number]): void {
  const parts = 2;
  const rows = Array.from({ length: parts + 1 }, (_, i) => {
    const k = i / parts;
    const [r, turn, w] = [from + (end - from) * k, a + bend * k ** 1.4, half[0] + (half[1] - half[0]) * k];
    return [about(turn - w / r, r, back), about(turn + w / r, r, back), about(turn + (w * 0.55) / r, r, front), about(turn - (w * 0.55) / r, r, front)];
  });
  rows.slice(1).forEach((row, i) => {
    const before = rows[i]!;
    const inside = [0, 1, 2].map((k) => [...before, ...row].reduce((sum, p) => sum + p[k]!, 0) / 8) as unknown as Vec3;
    for (let k = 1; k < 4; k++) to.quad(before[k]!, before[(k + 1) % 4]!, row[(k + 1) % 4]!, row[k]!, BRASS[k === 2 ? 0 : k === 1 ? 1 : 3], inside);
  });
}

/** Torn metal where a leaf of the rim was: a row of splinters, high and low. It is no bigger than the leaf, and lies hidden in it until that is gone. */
function stump(to: Shape, ring: Ring, leaf: number, next: () => number): void {
  const [middle, each, parts] = [leafAngle(ring, leaf), TURN / ring.leaves, 9];
  for (let i = 0; i < parts; i++) {
    const [a, b] = [middle + (i / parts - 0.5) * each, middle + ((i + 1) / parts - 0.5) * each];
    const [tip, r] = [a + (b - a) * (0.2 + 0.6 * next()), ring.inside + (i % 2 ? 0.3 : 0.62) + next() * 0.33];
    const [low, back, front] = [ring.inside + 0.05, -0.9, 0.6];
    const peak = about(tip, r, back + (front - back) * next());
    const inside = about((a + b) / 2, low - 0.3, -0.1);
    to.tri(about(a, low, front), about(b, low, front), peak, scale(BRASS[i % 3 ? 3 : 1], 0.8 + next() * 0.5), inside);
    to.tri(about(b, low, front), about(b, low, back), peak, BRASS[3], inside);
    to.tri(about(a, low, back), about(a, low, front), peak, BRASS[1], inside);
  }
}

/** Where an iris blade hangs on the dial, from the middle. */
export const HINGE = 13.3;
/** The blade of an iris: broad and sickle-shaped, laid over the next one like the slats of a fan. Its inner edge can glow. */
function blade(to: Shape, i: number): void {
  const a = (i / BLADES) * TURN;
  const rows = [[13.6, 2.6, 0], [11.4, 2.9, 0.1], [9, 2.7, 0.27], [6.4, 2, 0.54], [4.2, 1.1, 0.92], [2.4, 0.1, 1.4]].map(([r, w, turn]): Vec3[] => {
    const side = (k: number, z: number): Vec3 => about(a + turn! + (w! * k) / Math.max(r!, w! * 1.4), r!, z);
    return [side(-1, -1.5), side(0.15, -1.3), side(1, -2.5), side(0, -2.7), side(-1.03, -1.3), side(-0.76, -1.22)];
  });
  rows.slice(1).forEach((row, n) => {
    const before = rows[n]!;
    const inside = [0, 1, 2].map((k) => [...before.slice(0, 4), ...row.slice(0, 4)].reduce((sum, p) => sum + p[k]!, 0) / 8) as unknown as Vec3;
    to.kind = METAL;
    for (let k = 0; k < 3; k++) to.quad(before[k]!, before[k + 1]!, row[k + 1]!, row[k]!, k > 1 ? BAND[0] : scale(STEEL_BLUE[k]!, 1.15 - n * 0.08), inside);
    to.kind = EDGE;
    to.quad(before[4]!, before[5]!, row[5]!, row[4]!, STEEL_BLUE[0], inside);
  });
}

function rivet(to: Shape, at: Vec3, r: number, color: Rgb): void {
  const ring = Array.from({ length: 6 }, (_, i): Vec3 => [at[0] + sin((i / 6) * TURN) * r, at[1] + cos((i / 6) * TURN) * r, at[2]]);
  const top = ring.map(([x, y, z]): Vec3 => [at[0] + (x - at[0]) * 0.5, at[1] + (y - at[1]) * 0.5, z + r * 0.75]);
  const inside: Vec3 = [at[0], at[1], at[2] - 0.2];
  ring.forEach((p, i) => {
    const j = (i + 1) % 6;
    to.quad(p, ring[j]!, top[j]!, top[i]!, scale(color, i > 3 || i === 0 ? 1.25 : 0.85), inside);
  });
  for (let i = 1; i < 5; i++) to.tri(top[0]!, top[i]!, top[i + 1]!, scale(color, 1.35), inside);
}

// ---------- The hours ----------

/** Roman figures from strokes: where they begin and end, on a letter 3 m high, and how thick they are. */
const LETTERS = {
  I: { wide: 1, strokes: [[0.5, 0, 0.5, 3, 0.56]] },
  V: { wide: 2.1, strokes: [[0.3, 3, 1.05, 0, 0.56], [1.8, 3, 1.05, 0, 0.34]] },
  X: { wide: 2.1, strokes: [[0.3, 3, 1.8, 0, 0.56], [1.8, 3, 0.3, 0, 0.34]] },
} as const;
export const FIGURES = ["I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"] as const;
/** Between the two rims of the dial. */
const [LINE, TALL] = [13.92, 2.8];

function figure(to: Shape, hour: number): void {
  const a = (hour / 12) * TURN;
  const letters = [...FIGURES[hour - 1]!].map((name) => LETTERS[name as keyof typeof LETTERS]);
  const big = hour % 3 === 0 ? 1.08 : 1;
  const grow = 0.94 * big;
  const wide = letters.reduce((sum, letter) => sum + letter.wide, 0);
  /** x along the ring, y outwards. */
  const at = (x: number, y: number, z: number): Vec3 => {
    const [s, r] = [(x - wide / 2) * grow, LINE - (big - 1) + (y / 3) * TALL * big];
    return [sin(a) * r + cos(a) * s, cos(a) * r - sin(a) * s, z];
  };
  const bar = (x0: number, y0: number, x1: number, y1: number, half: number, flat: boolean, front: number): void => {
    const face = (z: number, k: number): Vec3[] => (flat
      ? [at(x0, y0 - half * k, z), at(x1, y0 - half * k, z), at(x1, y0 + half * k, z), at(x0, y0 + half * k, z)]
      : [at(x0 - half * k, y0, z), at(x0 + half * k, y0, z), at(x1 + half * k, y1, z), at(x1 - half * k, y1, z)]);
    to.block(face(front, 0.8), face(1.1, 1), (side) => (side === 4 ? BONE : scale(BONE, 0.5)));
  };
  let x = 0;
  for (const { wide: w, strokes } of letters) {
    for (const [x0, y0, x1, y1, thick] of strokes) bar(x + x0, y0, x + x1, y1, thick / 2, false, 1.52);
    x += w;
  }
  for (const y of [0.06, 2.94]) bar(0.08, y, wide - 0.08, y, 0.17, true, 1.5);
}

/** A stud for every minute, and a wedge for every five, on the outer rim of the dial. */
function minute(to: Shape, i: number): void {
  const a = (i / 60) * TURN;
  const [r0, r1, half, high] = i % 5 ? [17, 17.4, 0.13, 0.25] : [16.75, 17.75, 0.42, 0.5];
  const base = [about(a, r0, 1.42), about(a - half / r1, r1, 1.42), about(a + half / r1, r1, 1.42)];
  const top = about(a, r0 + (r1 - r0) * 0.7, 1.45 + high);
  base.forEach((p, k) => to.tri(p, base[(k + 1) % 3]!, top, scale(BONE, k === 1 ? 0.7 : 1), about(a, (r0 + r1) / 2, 1)));
}

// ---------- Wheels, heart and hands ----------

function wheel(to: Shape, one: Wheel, next: () => number): void {
  const { r, at } = wheelOf(one);
  const { teeth, deep } = one;
  const { tip, root } = ringOf(one.ring);
  const half = (tip - root) / 2;
  const [low, top] = [r - half, r + half * 0.86];
  const inner = low - Math.max(0.45, r * 0.24);
  const [back, front] = [-deep / 2, deep / 2];
  const p = (a: number, q: number, z: number): Vec3 => [at[0] + sin(a) * q, at[1] + cos(a) * q, at[2] + z];
  const wide = TURN / teeth;
  const cut = [[low, back], [low, front - 0.2], [low - 0.2, front], [inner, front - 0.15], [inner, back]] as const;
  for (let i = 0; i < teeth; i++) {
    const [a, b, m] = [i * wide, (i + 1) * wide, (i + 0.5) * wide];
    const core = p(m, (low + inner) / 2, 0);
    const tone = 0.7 + next() * 0.3;
    for (let k = 0; k < cut.length - 1; k++) to.quad(p(a, ...cut[k]!), p(b, ...cut[k]!), p(b, ...cut[k + 1]!), p(a, ...cut[k + 1]!), scale(BRASS[[1, 2, 0, 3][k]!]!, tone), core);
    const face = (q: number, w: number, slim: number): Vec3[] => [p(m - w, q, back + slim), p(m + w, q, back + slim), p(m + w, q, front - 0.2 - slim), p(m - w, q, front - 0.2 - slim)];
    to.block(face(top, wide * 0.17, 0.1), face(low * cos(wide / 2) - 0.04, wide * 0.29, 0), (side) => (side === 4 ? BRASS[2] : scale(BRASS[1], side === 2 ? 1.2 : 0.8)));
  }
  const arms = teeth > 14 ? 5 : 3;
  for (let i = 0; i < arms; i++) {
    const a = (i / arms) * TURN + 0.3;
    const w = r * 0.075 + 0.08;
    const face = (q: number, k: number): Vec3[] => [p(a - (w * k) / q, q, back * 0.5), p(a + (w * k) / q, q, back * 0.5), p(a + (w * k) / q, q, front * 0.5), p(a - (w * k) / q, q, front * 0.5)];
    const [near, far] = [face(r * 0.16, 1.1), face(inner + 0.05, 1.1)];
    for (let k = 1; k < 4; k++) to.quad(near[k]!, near[(k + 1) % 4]!, far[(k + 1) % 4]!, far[k]!, BRASS[k === 2 ? 0 : 3], p(a, (r * 0.16 + inner) / 2, 0));
  }
  rivet(to, p(0, 0, front * 0.4), r * 0.24 + 0.12, BRASS[2]);
}

/** Its outline: a heart 10.8 m wide and 10 high, cut like a stone: a point below, a notch above and a table in front. */
const CUTS = 18;
const outline = (i: number): readonly [number, number] => {
  const t = (i / CUTS) * TURN;
  return [(sin(t) ** 3) * HEART.half, ((13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t) + 2.6) / 14.5) * HEART.up];
};
function heart(to: Shape, next: () => number): void {
  // Every other girdle is turned by half a facet, so that the facets are triangles.
  const levels = [[0.6, -1.7, 0], [1, 0, 0], [0.8, 1.5, 0.5], [0.46, 2.45, 0]] as const;
  const middle: Vec3 = [0, 0, HEART.z];
  const rings = levels.map(([k, z, half], n) => Array.from({ length: CUTS }, (_, i): Vec3 => {
    const [x, y] = outline(i + half);
    const loose = n === 1 ? 0 : 0.3;
    return [x * k + (next() - 0.5) * loose, y * k + (next() - 0.5) * loose, HEART.z + z + (next() - 0.5) * loose];
  }));
  const tone = (): Rgb => scale(BLACK[Math.floor(next() * 4)]!, 0.7 + next() * 1.1);
  for (let i = 0; i < CUTS; i++) {
    const j = (i + 1) % CUTS;
    to.tri(rings[0]![i]!, rings[0]![j]!, [0, 0, HEART.z - 2], tone(), middle);
    to.tri(rings[3]![i]!, rings[3]![j]!, [0, 0.3, HEART.z + 2.6], tone(), middle);
    to.quad(rings[0]![i]!, rings[0]![j]!, rings[1]![j]!, rings[1]![i]!, tone(), middle);
    to.tri(rings[1]![i]!, rings[1]![j]!, rings[2]![i]!, tone(), middle);
    to.tri(rings[2]![i]!, rings[2]![j]!, rings[1]![j]!, tone(), middle);
    to.tri(rings[2]![i]!, rings[2]![j]!, rings[3]![j]!, tone(), middle);
    to.tri(rings[3]![i]!, rings[3]![j]!, rings[2]![i]!, tone(), middle);
  }
}

/**
 * A dagger that points to twelve: a weight at its tail, a slender rod, a collar, and a blade with a ridge and ground edges.
 * The short one has no weight: its tail ends inside the cap.
 */
function dagger(to: Shape, { tip, tail, half, z }: (typeof HANDS)[keyof typeof HANDS]): void {
  const rod = 0.32 / half;
  const weight = tail > 2 ? [[-tail, 0.05], [-tail * 0.84, 0.5], [-tail * 0.66, 0.78], [-tail * 0.46, 0.62], [-tail * 0.36, rod]] : [[-tail, rod]];
  const rows = [...weight, [tip * 0.2, rod * 0.9], [tip * 0.205, rod * 1.9], [tip * 0.235, rod * 1.9], [tip * 0.24, rod], [tip * 0.32, 0.46], [tip * 0.41, 1], [tip * 0.45, 0.94], [tip * 0.72, 0.52], [tip, 0.015]] as [number, number][];
  const rings = rows.map(([y, w]) => {
    const deep = Math.min(0.46, w * half * 0.6);
    return ([[-1, 0], [-0.66, 0.42], [0, 1], [0.66, 0.42], [1, 0], [0, -0.9]] as const).map(([x, d]): Vec3 => [x * w * half, y, z + d * deep]);
  });
  rings.slice(1).forEach((row, i) => {
    const before = rings[i]!;
    const inside: Vec3 = [0, (rows[i]![0] + rows[i + 1]![0]) / 2, z];
    for (let k = 0; k < 6; k++) to.quad(before[k]!, before[(k + 1) % 6]!, row[(k + 1) % 6]!, row[k]!, SILVER[[2, 0, 1, 3, 3, 3][k]!]!, inside);
  });
}

/** What holds the hands: a broad washer, a dark groove, a second step and a domed bolt. */
function cap(to: Shape): void {
  const z = HANDS.long.z;
  const steps = [[1.5, z - 1.4, 3], [1.5, z + 0.42, 0], [1.28, z + 0.6, 2], [1.0, z + 0.6, 3], [0.92, z + 0.42, 3], [0.86, z + 0.92, 0], [0.7, z + 1.06, 2], [0.42, z + 1.1, 1]] as const;
  const round = steps.map(([r, at]) => Array.from({ length: 12 }, (_, i) => about((i / 12) * TURN, r, at)));
  for (let n = 1; n < steps.length; n++) for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12;
    to.quad(round[n - 1]![i]!, round[n - 1]![j]!, round[n]![j]!, round[n]![i]!, SILVER[steps[n]![2]]!, n === 4 ? about(((i + 0.5) / 12) * TURN, 3, z - 1) : [0, 0, z - 3]);
  }
  rivet(to, [0, 0, z + 1.08], 0.44, SILVER[0]);
}

/** The whole clock: first what gets a dark line around it, then what is too small for one. */
export function buildClock(): { main: Shape; fine: Shape } {
  const next = random(12);
  const [main, fine] = [new Shape(), new Shape()];
  const as = (to: Shape, bone: number, kind = METAL): Shape => Object.assign(to, { bone, kind });
  RINGS.forEach((ring, r) => {
    for (let leaf = 0; leaf < ring.leaves; leaf++) {
      const [bone, a] = [leafBone(r, leaf), leafAngle(ring, leaf)];
      leafOf(as(main, bone, RING + r), ring, leaf, next);
      main.kind = METAL;
      if (ring.name === "dial") {
        figure(as(fine, bone, LAMP), leaf || 12);
        for (let i = -2; i <= 2; i++) minute(fine, leaf * 5 + i);
      }
      if (ring.name === "rim") for (const k of [-0.36, -0.12, 0.12, 0.36]) rivet(as(fine, bone), about(a + (k / ring.leaves) * TURN, 18.12, 1.22), 0.3, BRASS[2]);
      if (ring.name === "middle") {
        arm(main, a, [8.9, 6.4], -0.3, [0.55, 0.36], [0.4, 1.3]);
        rivet(as(fine, bone), about(a, 9.55, 2.9), 0.36, scale(BRASS[2], 0.8));
      }
      if (ring.name === "inner") rivet(as(fine, bone), about(a, 6.25, 4.2), 0.3, scale(BRASS[2], 0.7));
      if (ring.name === "inner") arm(main, a, [5.8, 2.8], 0.4, [0.5, 0.3], [0.9, 1.7]);
    }
  });
  WHEELS.forEach((one, i) => wheel(as(main, wheelBone(i)), one, next));
  for (let i = 0; i < BLADES; i++) blade(as(main, bladeBone(i)), i);
  STUMPS.forEach((leaf, i) => stump(as(main, stumpBone(i)), RINGS[1]!, leaf, next));
  as(main, HUB);
  const six = (z: number, r: number): Vec3[] => Array.from({ length: 8 }, (_, i) => about((i / 8) * TURN + PI / 8, r, z));
  const [low, top] = [six(-3.4, 3.9), six(-1.7, 3.3)];
  low.forEach((p, i) => {
    const j = (i + 1) % 8;
    main.quad(p, low[j]!, top[j]!, top[i]!, IRON[i % 3]!, [0, 0, -2.5]);
    main.tri(top[i]!, top[j]!, [0, 0, -1.5], IRON[1], [0, 0, -2.5]);
  });
  heart(as(main, CORE, GLASS), next);
  dagger(as(main, SHORT, STEEL), HANDS.short);
  dagger(as(main, LONG, STEEL), HANDS.long);
  cap(as(main, CAP, STEEL));
  return { main, fine };
}

// ---------- Cloth ----------

/** A torn ribbon: the line down its middle and how wide it is there. Four blow out of the heart and cross the dial between two figures, so that no hour is hidden; four hang behind it. */
interface Ribbon {
  line: readonly Vec3[];
  wide: readonly number[];
}
export const RIBBONS: readonly Ribbon[] = [
  { line: [[-2.6, -0.8, 5.5], [-7, -1.9, 5.2], [-11.4, -2.6, 4.4], [-14.8, -3, 3.7], [-19, -4.6, 3.2], [-24, -5, 1.5], [-29, -1.8, 0.6], [-33, 1.8, 0]], wide: [0.5, 1, 1.25, 1.4, 2.6, 3.8, 2.6, 0.4] },
  { line: [[-2.8, -1.7, 5.2], [-7.4, -3, 4.8], [-11.6, -3.9, 4], [-14.5, -4.3, 3.2], [-18.6, -6.6, 2.8], [-23, -9.2, 1.4], [-27.6, -9, 0.4], [-31.6, -5.8, 0]], wide: [0.4, 0.8, 0.95, 1, 2, 2.9, 2, 0.3] },
  { line: [[2.6, 1.5, 5.5], [7, 3.1, 5.2], [11, 4.1, 4.4], [14.2, 5, 3.7], [18.6, 5.8, 3.2], [23.6, 8.6, 1.5], [28.4, 13.2, 0.6], [32, 15.4, 0]], wide: [0.5, 1.2, 1.5, 1.7, 2.8, 3.9, 2.6, 0.4] },
  { line: [[2.8, 0.7, 5.2], [7.4, 1.9, 4.8], [11.4, 2.8, 4], [14.6, 3.3, 3.2], [19, 2.7, 2.8], [23.6, 2.6, 1.4], [28, 5.4, 0.4], [31.6, 9, 0]], wide: [0.4, 0.9, 1.1, 1.2, 2.1, 2.9, 2, 0.3] },
  { line: [[17.4, -2, -3], [19.4, -7, -3.6], [19, -13, -4.2], [16.8, -19, -4.4], [14, -24.5, -4]], wide: [2.4, 5, 6, 4.4, 0.6] },
  { line: [[11.5, -12.4, -3], [12, -17, -4.2], [10, -21.5, -5], [6.5, -26, -5]], wide: [5.4, 7.4, 5.4, 0.6] },
  { line: [[-11, -12.8, -3], [-12.6, -17, -4.2], [-14.6, -21, -5], [-19, -25, -5]], wide: [5.4, 7.4, 5, 0.6] },
  { line: [[-16.6, -7, -3], [-19.6, -11, -3.6], [-21.8, -15.6, -4.4], [-25.6, -20, -4.2]], wide: [3, 5.4, 4.4, 0.5] },
];
const PARTS = 22;
/** How far the wind can carry a ribbon's end to any side. */
export const SWAY = 2.4;
/** Corners of all ribbons: place, across, then how far along, which side, a number of its own and how far the wind moves it. */
export function buildCloth(): Float32Array {
  const out: number[] = [];
  RIBBONS.forEach(({ line, wide }, n) => {
    const at = (list: readonly number[], u: number): number => {
      const f = Math.min(0.9999, u) * (list.length - 1);
      const i = Math.floor(f);
      const [a, b, c, d] = [list[Math.max(0, i - 1)]!, list[i]!, list[i + 1]!, list[Math.min(list.length - 1, i + 2)]!];
      const t = f - i;
      return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
    };
    const point = (u: number): Vec3 => [0, 1, 2].map((k) => at(line.map((p) => p[k]!), u)) as unknown as Vec3;
    const rows = Array.from({ length: PARTS + 1 }, (_, i) => {
      const u = i / PARTS;
      const [p, q, o] = [point(u), point(Math.min(1, u + 0.02)), point(Math.max(0, u - 0.02))];
      const d = norm([q[0] - o[0], q[1] - o[1], 0]);
      const half = Math.max(0.1, at(wide, u)) / 2;
      return { u, corners: [-1, 0, 1].map((v): number[] => [p[0] - d[1] * half * v, p[1] + d[0] * half * v, p[2] + (v ? 0 : half * 0.3 * (n % 2 ? 1 : -1)), -d[1], d[0], 0, u, v, n * 3.7 + 1, SWAY * u ** 1.4 * (n < 4 ? 1 : 0.6)]) };
    });
    for (let i = 0; i < PARTS; i++) for (const k of [0, 1]) {
      const [a, b, c, d] = [rows[i]!.corners[k]!, rows[i]!.corners[k + 1]!, rows[i + 1]!.corners[k + 1]!, rows[i + 1]!.corners[k]!];
      out.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  });
  return new Float32Array(out);
}
