import { Matrix4 } from "three";
import { BAR, BEAMS, CLOUD, CROSS, DECK, HIGH, SPOOL } from "../../../src/levels/places/midnight-above-plan";
import type { PaintMesh } from "../../../src/ui/campaign/town/mesh";
import { around, boards, cord, fine, frameAt, L, light, type Look, orb, placed, rail, type Site, T, tint, type Vec3 } from "./midnight-kit";

/** High over the whole level: the fly deck, the beams as broad as a road, and the two crosses from which all strings hang. The reel, the cloud and the bar are things of `midnight-under-moves.ts`. */

const { sin, cos, PI } = Math;
const WOOD = [T.umber, tint(T.umber, 0.84), tint(T.umber, 1.16)];
const SILVER: Look = { ...fine(L.silver), glow: 0.35 };

/** A round floor of planks that run one way, its rim bound with brass. */
function round(m: PaintMesh, x: number, y: number, z: number, r: number, looks: readonly Look[], rim: Look): void {
  const n = Math.round(r * 2.2);
  const ids = looks.map(() => m.freshId());
  for (let i = 0; i < n; i++) {
    const [a, b] = [-r + (i * r * 2) / n, -r + ((i + 1) * r * 2) / n - 0.03];
    const long = (v: number): number => Math.sqrt(Math.max(0, r * r - v * v));
    m.quad([x + a, y, z + long(a)], [x + b, y, z + long(b)], [x + b, y, z - long(b)], [x + a, y, z - long(a)], { ...looks[(i * 2) % 3]!, id: ids[(i * 2) % 3]! }, [0, 1, 0]);
  }
  m.lathe(x, y - 0.04, z, [[r - 0.02, 0], [0, 0.002]], fine(T.pitch), 24);
  m.lathe(x, y - 0.9, z, [[0, 0], [r - 0.7, 0.1], [r - 0.1, 0.5], [r, 0.88]], fine(tint(looks[0]!, 0.8)), 36);
  m.lathe(x, y - 0.42, z, [[r - 0.02, 0], [r + 0.12, 0.05], [r + 0.12, 0.3], [r + 0.02, 0.4]], rim, 36);
}
/** A gigantic stick: gilded at both ends, stapled, worn along its middle. Its top lies just below the floor on it. */
function stick(m: PaintMesh, x: number, y: number, z: number, turn: number, half: number, wide: number, high = 0.9, capped = true): void {
  const f = frameAt(m, x, y - high, z, turn);
  f.box(0, 0, 0, wide, high, half * 2, T.umber, { bevel: 0.12 });
  if (capped) for (const s of [-1, 1]) {
    f.box(0, -0.08, s * (half - 0.5), wide + 0.2, high + 0.16, 1.3, L.gilt, { bevel: 0.1 });
    f.box(0, -0.12, s * (half - 1.5), wide + 0.28, high + 0.24, 0.3, L.brass, { bevel: 0.05 });
  }
}
/** Strings over the edge and down into the depth, silver where the moon has them. */
function strings(m: PaintMesh, points: readonly (readonly [number, number])[], y: number, down: number): void {
  for (const [i, [x, z]] of points.entries()) {
    m.lathe(x, y - 0.1, z, [[0.24, 0], [0.24, 0.06], [0.1, 0.12]], L.iron, 7);
    m.wire([[x - 0.16, y, z], [x - 0.13, y + 0.34, z], [x + 0.13, y + 0.34, z], [x + 0.16, y, z]], 0.05, L.iron, 5);
    m.bar([x, y + 0.3, z], [x + ((i % 3) - 1) * 0.8, y - down - (i % 4), z + ((i % 2) - 0.5)], 0.06, SILVER, 4);
  }
}

export function buildCrosses(site: Site): void {
  const { mesh: m } = site;
  // The fly deck.
  boards(site, DECK, HIGH, [T.amberwood, tint(T.honey, 0.82), T.umber], { along: "x", each: 0.8 });
  for (const s of [-1, 1]) m.box(DECK.x + s * (DECK.hw - 0.2), HIGH - 0.7, DECK.z, 0.36, 0.46, DECK.hd * 2 + 0.6, T.pitch, "");
  rail(m, [[DECK.x + 3.2, HIGH, DECK.z - 3], [DECK.x + 3.2, HIGH, DECK.z + 3], [DECK.x - 0.4, HIGH, DECK.z + 3]], { body: T.umber });
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1]] as const) cord(m, DECK.x + sx * 3.3, HIGH, DECK.z + sz * 3.1, [0, 0], 24);
  // A windlass for the cloud.
  const w = frameAt(m, DECK.x + 2.5, HIGH, DECK.z + 0.6, 0);
  for (const s of [-1, 1]) w.box(0, 0, s * 0.7, 0.4, 1.2, 0.12, T.pitch);
  w.bar([0, 0.85, -0.75], [0, 0.85, 0.75], 0.28, L.rope, 9);
  w.bar([0, 0.85, 0.75], [0, 0.85, 1.05], 0.05, L.iron, 5);
  w.bar([0, 0.85, 1.05], [0, 1.3, 1.05], 0.05, L.iron, 5);

  // The first cross, with the round floor on it: two sticks that go far beyond.
  const [first, second] = BEAMS;
  for (const { x, z, hw, hd, turn } of BEAMS) {
    stick(m, x, HIGH, z, turn, hd - 0.05, hw * 2, 0.9, false);
    const f = frameAt(m, x, HIGH, z, turn);
    for (let i = 0; i < 5; i++) f.box((i % 2 ? 0.7 : -0.6) + (i % 3) * 0.2, 0.004, -hd + 1 + i * 2.6, 0.12, 0.012, 1.7, tint(T.umber, 0.7));
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) f.bar([s * (hw - 0.25), 0.05, -hd + 2 + i * 3], [s * (hw - 0.05), -7 - i, -hd + 2 + i * 3], 0.05, SILVER, 4);
  }
  stick(m, CROSS.x, HIGH - 0.75, CROSS.z, first.turn, 15, 3.2);
  stick(m, CROSS.x, HIGH - 0.95, CROSS.z, first.turn + PI / 2, 14, 2.8);
  round(m, CROSS.x, HIGH, CROSS.z, CROSS.r, WOOD, L.gilt);
  strings(m, Array.from({ length: 10 }, (_, i) => [CROSS.x + sin(i * 0.628 + 0.9) * 7.1, CROSS.z + cos(i * 0.628 + 0.9) * 7.1] as const).filter(([x, z]) => Math.hypot(x + 3.2, z + 96.5) > 2.6 && Math.hypot(x + 7.8, z + 82.4) > 2.6), HIGH, 9);
  for (const s of [-1, 1]) for (const k of [9.4, 12.4]) {
    const a = first.turn + PI / 2;
    strings(m, [[CROSS.x + sin(a) * s * k, CROSS.z + cos(a) * s * k]], HIGH - 0.95, 12);
  }
  // The hook it hangs from.
  m.lathe(CROSS.x, HIGH, CROSS.z, [[1.1, 0], [1.1, 0.16], [0.62, 0.3], [0.5, 0.9], [0.5, 5.6], [0.7, 6], [0.7, 6.6], [0.3, 7]], L.brass, 14);
  for (const h of [1.6, 3, 4.4]) m.lathe(CROSS.x, HIGH + h, CROSS.z, [[0.5, 0], [0.64, 0.08], [0.64, 0.3], [0.5, 0.38]], L.gilt, 14);
  m.wire(Array.from({ length: 13 }, (_, i): Vec3 => [CROSS.x + sin((i * PI) / 7) * 0.9, HIGH + 7.8 - cos((i * PI) / 7) * 0.9, CROSS.z]), 0.17, L.iron, 6);
  m.bar([CROSS.x, HIGH + 8.4, CROSS.z], [CROSS.x, HIGH + 30, CROSS.z], 0.09, SILVER, 5);

  // The second, under the reel.
  stick(m, SPOOL.x, HIGH - 0.9, SPOOL.z, second.turn, 15.5, 3.4);
  stick(m, SPOOL.x, HIGH - 1.1, SPOOL.z, second.turn + PI / 2, 14.5, 3);
  for (const s of [-1, 1]) strings(m, [9, 11, 13].map((k) => [SPOOL.x + sin(second.turn + PI / 2) * s * k, SPOOL.z + cos(second.turn + PI / 2) * s * k] as const), HIGH - 1.1, 12);

  // The moon from above, and lanterns that somebody forgot on the rim.
  for (const [x, z, color, power, r] of [
    [4, -110, "#ffd6a0", 1.4, 8], [-0.6, -102, "#b8ccff", 1.3, 9], [-9, -92, "#c4d4ff", 1.5, 10], [-2.4, -86.6, "#c4d4ff", 1.5, 10], [-9, -76.8, "#b8ccff", 1.3, 9], [-15.6, -66.6, "#ffc0a0", 1.6, 10], [-8, -61, "#ffc0a0", 1.6, 10], [-12, -57, "#ffd6a0", 1.2, 8],
  ] as const) light(site, x, HIGH + 2.8, z, color, power, r);
  for (const [x, z] of [[2, -107.8], [-12.6, -86.6], [0.9, -87], [-11.4, -70.4]] as const) {
    m.lathe(x, HIGH - 0.02, z, [[0.22, 0], [0.24, 0.06], [0.2, 0.1], [0.2, 0.5], [0.26, 0.56], [0.08, 0.76], [0, 0.8]], { ...L.lamp, glow: 1.1 }, 8);
    for (let i = 0; i < 5; i++) m.bar([x + sin(i * 1.26) * 0.24, HIGH, z + cos(i * 1.26) * 0.24], [x + sin(i * 1.26) * 0.24, HIGH + 0.6, z + cos(i * 1.26) * 0.24], 0.025, L.iron, 4);
  }
}

/** The reel, its floor at zero: one wide flange of it is what he stands on, wound tight with scarlet thread. */
export function reel(m: PaintMesh): void {
  const { r, drum, high } = SPOOL;
  round(m, 0, 0, 0, r, [T.limewood, tint(T.limewood, 0.86), tint(T.limewood, 0.94)], L.gilt);
  around(24, (a, i) => m.bar([sin(a) * drum, 0.03, cos(a) * drum], [sin(a) * (r - 0.1), 0.03, cos(a) * (r - 0.1)], 0.035, i % 3 ? L.scarlet : L.crimson, 4));
  m.lathe(0, 0, 0, [[drum - 0.1, 0], [drum - 0.1, high]], fine(L.crimson), 24);
  for (let i = 0; i < 11; i++) m.lathe(0, i * 0.25, 0, [[drum - 0.12, 0], [drum, 0.07], [drum, 0.17], [drum - 0.12, 0.24]], fine(i % 2 ? L.scarlet : L.crimson), 24);
  m.lathe(0, high, 0, [[drum, 0], [2.5, 0.12], [2.6, 0.3], [2.5, 0.48], [0.8, 0.6], [0.5, 1], [0.42, 5.6], [0.6, 5.8], [0.6, 6.1], [0, 6.6]], fine(T.limewood), 24);
  m.lathe(0, high + 0.16, 0, [[2.6, 0], [2.66, 0.06], [2.66, 0.2], [2.6, 0.26]], L.gilt, 24);
  for (let i = 0; i < 6; i++) orb(m, sin(i * 1.047) * 2.62, high - 0.05, cos(i * 1.047) * 2.62, 0.13, { ...L.lamp, glow: 1.1 }, 6);
  m.bar([0, high + 6.4, 0], [0, 34, 0], 0.09, SILVER, 5);
}
/** The bar on the last string: a round of wood in a brass hoop, four cords to one knot. */
export function lastBar(m: PaintMesh): void {
  const { r } = BAR;
  round(m, 0, 0, 0, r, [T.honey, T.amberwood, tint(T.honey, 0.86)], L.gilt);
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2 + PI / 4;
    m.lathe(sin(a) * (r - 0.15), 0, cos(a) * (r - 0.15), [[0.14, 0], [0.14, 0.08], [0.06, 0.16]], L.brass, 7);
    m.bar([sin(a) * (r - 0.15), 0.1, cos(a) * (r - 0.15)], [0, 5.4, 0], 0.045, L.scarlet, 5);
  }
  orb(m, 0, 5.4, 0, 0.26, L.gilt, 9);
  m.bar([0, 5.4, 0], [0, 40, 0], 0.07, L.scarlet, 5);
}
/** The cloud of card on which gods leave: puffs round a floor of planks. */
export function cloudCar(m: PaintMesh): void {
  const { r } = CLOUD;
  round(m, 0, 0, 0, r, [T.sugar, tint(T.sugar, 0.9), tint(T.paper, 1)], SILVER);
  const puff = { ...fine(tint(L.lilac, 1.15)), glow: 0.22, id: m.freshId() };
  const light0 = { ...fine(T.sugar), glow: 0.3, id: m.freshId() };
  for (let i = 0; i < 13; i++) {
    const a = (i * PI * 2) / 13;
    const k = 0.62 + (i % 3) * 0.17;
    placed(m, frameless(sin(a) * (r + 0.1), -0.62 + (i % 2) * 0.16, cos(a) * (r + 0.1)), (p) => p.lathe(0, 0, 0, Array.from({ length: 8 }, (_, j) => [sin((j * PI) / 7) * k, k * 0.62 * (1 - cos((j * PI) / 7))] as [number, number]), i % 2 ? puff : light0, 10));
  }
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.5;
    m.bar([sin(a) * (r - 0.2), 0, cos(a) * (r - 0.2)], [0, 6, 0], 0.04, SILVER, 4);
  }
  m.bar([0, 6, 0], [0, 34, 0], 0.06, SILVER, 4);
  m.lathe(0, 5.9, 0, [[0.2, 0], [0.26, 0.12], [0.1, 0.3]], L.brass, 8);
}
const frameless = (x: number, y: number, z: number): Matrix4 => new Matrix4().makeTranslation(x, y, z);
/** A knot that glows while it can be shot. */
export function knot(m: PaintMesh, glows: boolean): void {
  const look: Look = glows ? { color: [1, 0.66, 0.16], glow: 1.05, map: L.steel.map } : fine(L.rope);
  orb(m, 0, 0, 0, 0.3, look, 10);
  for (const a of [0, 1.05, 2.1]) placed(m, new Matrix4().makeRotationY(a).multiply(new Matrix4().makeRotationX(0.9)), (p) => p.wire(Array.from({ length: 13 }, (_, i): Vec3 => [sin((i * PI) / 6) * 0.3, 0, cos((i * PI) / 6) * 0.3]), 0.08, look, 5));
  m.bar([0, 0.2, 0], [0, 16, 0], 0.045, SILVER, 4);
}
