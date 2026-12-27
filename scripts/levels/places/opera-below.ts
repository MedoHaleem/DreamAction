import { BARGES, BOLTS, BURST, DOCK, HALL, ISLAND, LAMPS, LOCKS, LOWERED, PIVOTS, PROMPT, PROPS, RISE, SALON, SEATS, STALLS, TABLES, WATER, WELL } from "../../../src/levels/places/opera-below";
import { WINCH } from "../../../src/levels/places/opera-below-play";
import { HOUSE } from "../../../src/levels/places/opera-plan";
import type { PaintMesh, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { arch, around, chandelier, column, drape, fine, type Frame, frameAt, L, light, mask, orb, poster, sconce, type Site, swag, tint } from "./opera-kit";
import { curl, hangLamp, lay, railing, spot, sweep } from "./opera-ground";

/** The first detour as it stands still: behind the boxes, a laid supper, lowered lamps, mirrors, and the canal under the foyer. */

const { sin, cos, PI, hypot } = Math;
const DEG = PI / 180;

function corridor(site: Site): void {
  const { mesh: m, next } = site;
  lay(site, "burst", { looks: [L.oak, L.walnut], each: 0.5, thick: 0.5 });
  lay(site, "boxes", { looks: [tint(L.crimson, 0.72), tint(L.wine, 1.12)], each: 1.1, across: 1.35, thick: 0.4 });
  for (const r of [32.5, 36.7]) m.wire(sweep(HOUSE, r, 214, 262, 24, 6.02), 0.05, L.gilt);
  // The hole that the chandelier's blow has made: laths, and what was in the wall.
  for (const [deg, way] of [[BURST.from, 1], [BURST.to, -1]] as const) for (let i = 0; i < 9; i++) {
    const [y, d] = [6.3 + i * 0.75 + next() * 0.2, deg + way * (0.1 + next() * 1.1)];
    const [a, b] = sweep(HOUSE, 31.35, deg - way * 0.4, d, 1, y);
    m.bar(a!, b!, 0.05 + next() * 0.05, i % 3 ? L.pine : L.char, 4);
  }
  for (let i = 0; i < 26; i++) {
    const [d, r] = [214.5 + next() * 12, 32.2 + next() * 1.6];
    const p = sweep(HOUSE, r, d, d, 1, 6)[0]!;
    if (Math.abs(d - 220.4) > 2.2) m.turnedBox(p[0], 6, p[2], 0.2 + next() * 0.4, 0.1 + next() * 0.24, 0.2 + next() * 0.3, next() * 3, [L.ivory, L.brick, L.navy][i % 3]!);
  }
  // At its far end a warm arch over the steps: that is where the supper is.
  const f = frameAt(m, -37.6, 6, 313.5, PI / 2);
  for (const s of [-1, 1]) column(m, ...f.at(s * 2.2, 0, 0.1), 3.4, 0.2, L.marble, 9);
  arch(f, 0, 3.3, 4.4, 0.1, 0.16, L.gilt, 10, 1.1);
  swag(m, f.at(-2.2, 4.1, 0.2), f.at(2.2, 4.1, 0.2), 0.3, 0.7, f.way(0, 0, 1));
  for (const s of [-1, 1]) orb(m, ...f.at(s * 2.2, 3.7, 0.1), 0.22, L.lamp, 8);
  light(site, -38.6, 8.2, 313.5, "#ffbf78", 1.7, 9);
  for (const d of [226, 238, 250]) light(site, ...sweep(HOUSE, 35.4, d, d, 1, 8.2)[0]!, "#ffb98a", 1.05, 7.5);
  lay(site, "salon-steps", { looks: [tint(L.marble, 0.8), tint(L.marble, 0.72)], nose: L.gilt });
}

/** A plate under a silver cover, or what is left of a course. */
function course(m: PaintMesh, x: number, y: number, z: number, kind: number): void {
  m.lathe(x, y, z, [[0.24, 0], [0.26, 0.03], [0, 0.03]], fine(L.ivory), 10);
  if (kind % 3 === 0) {
    m.lathe(x, y + 0.03, z, [[0.2, 0], [0.19, 0.1], [0.1, 0.2], [0, 0.22]], L.silver, 10);
    orb(m, x, y + 0.28, z, 0.045, L.gilt, 6);
  } else if (kind % 3 === 1) for (let i = 0; i < 4; i++) orb(m, x + 0.08 * sin(i * 1.6), y + 0.09 + (i % 2) * 0.05, z + 0.08 * cos(i * 1.6), 0.07, [L.scarlet, L.moss, L.gilt, L.wine][i]!, 6);
  else m.lathe(x, y + 0.03, z, [[0.03, 0], [0.03, 0.2], [0.1, 0.26], [0.11, 0.42]], L.glass, 8);
}
function candelabrum(m: PaintMesh, x: number, y: number, z: number, k = 1): void {
  m.lathe(x, y, z, [[0.16 * k, 0], [0.05 * k, 0.1 * k], [0.04 * k, 0.6 * k], [0.07 * k, 0.66 * k], [0, 0.7 * k]], L.gilt, 8);
  for (const s of [-1, 0, 1]) {
    if (s) m.wire([[x, y + 0.4 * k, z], [x + s * 0.16 * k, y + 0.38 * k, z], [x + s * 0.26 * k, y + 0.6 * k, z]], 0.022 * k, L.gilt);
    m.lathe(x + s * 0.26 * k, y + 0.62 * k, z, [[0.03 * k, 0], [0.03 * k, 0.2 * k], [0, 0.2 * k]], fine(L.ivory), 6);
    m.lathe(x + s * 0.26 * k, y + 0.82 * k, z, [[0, 0], [0.04 * k, 0.05 * k], [0, 0.18 * k]], L.flame, 6);
  }
}
function supper(site: Site): void {
  const { mesh: m } = site;
  lay(site, "salon", { looks: [tint(L.oak, 0.92), tint(L.walnut, 1.15), tint(L.oak, 0.78)], each: 0.5 });
  const { x, y, z } = SALON;
  // A carpet, and a star of brass in its middle.
  for (const [r0, r1, look] of [[0, 5.2, tint(L.crimson, 0.86)], [5.2, 5.6, L.gilt], [5.6, 6.6, tint(L.navy, 1.1)]] as const) for (let i = 0; i < 24; i++) {
    const [a, b] = [i * 15, (i + 1) * 15].map((d) => (r: number): Vec3 => [x + sin(d * DEG) * r, y + (r0 > 5.5 ? 0.02 : r0 ? 0.05 : 0.035), z + cos(d * DEG) * r]) as [(r: number) => Vec3, (r: number) => Vec3];
    m.quad(a(r1), b(r1), b(r0), a(r0), look, [0, 1, 0]);
  }
  for (const [i, { x: tx, z: tz, hw, hd }] of TABLES.entries()) {
    m.box(tx, y + 0.84, tz, hw * 2, 0.1, hd * 2, fine(tint(L.ivory, 0.62)));
    // The cloth hangs down in folds nearly to the floor.
    for (const s of [-1, 1]) drape(m, [tx - hw, tz + s * hd], [tx + hw, tz + s * hd], y + 0.12, y + 0.9, 9, { cloth: [tint(L.ivory, 0.5), tint(L.ivory, 0.66), tint(L.blush, 0.66), tint(L.ivory, 0.7)], swell: 0.05, scallop: 0.05 });
    for (const s of [-1, 1]) drape(m, [tx + s * hw, tz - hd], [tx + s * hw, tz + hd], y + 0.12, y + 0.9, 3, { cloth: [tint(L.ivory, 0.5), tint(L.ivory, 0.66), tint(L.blush, 0.66), tint(L.ivory, 0.7)], swell: 0.05, scallop: 0.05 });
    const seats = Math.round(hw * 1.6);
    for (let k = 0; k < seats; k++) for (const s of [-1, 1]) course(m, tx - hw + ((k + 0.5) * hw * 2) / seats, y + 0.95, tz + s * 0.42, k * 2 + i + (s > 0 ? 1 : 0));
    candelabrum(m, tx - hw * 0.4, y + 0.94, tz, 0.72);
    candelabrum(m, tx + hw * 0.5, y + 0.94, tz, 0.72);
    light(site, tx, y + 2.1, tz, "#ffc98c", 0.8, 6);
  }
  // Seen from the steps: a dresser as high as the room, with a silver swan on it between two towers of sweets.
  const f = frameAt(m, -66.8, y, 312, PI / 2);
  f.box(0, 0, 0.42, 7, 1.1, 0.8, L.walnut, { bevel: 0.05 });
  f.box(0, 1.1, 0.42, 7.2, 0.1, 0.9, L.marble);
  arch(f, 0, 3, 5.4, 0.14, 0.14, L.gilt, 14, 1.9);
  for (const s of [-1, 1]) f.box(s * 2.7, 1.2, 0.14, 0.28, 1.9, 0.28, L.gilt, { bevel: 0.05 });
  spot(f, 0, 3, 0.05, 2.5, { ...L.moonlit, glow: 0.35 }, 22);
  for (const [sx, k] of [[-1.7, 1], [1.7, 1]] as const) for (let i = 0; i < 6; i++) around(9 - i, (a) => orb(m, ...f.at(sx + sin(a) * (0.5 - i * 0.075) * k, 1.32 + i * 0.27, 0.46 + cos(a) * (0.4 - i * 0.06)), 0.14, i % 2 ? L.blush : L.gilt, 5));
  m.lathe(...f.at(0, 1.2, 0.46), [[0.3, 0], [0.75, 0.16], [0.8, 0.42], [0.3, 0.62], [0, 0.6]], L.silver, 12);
  m.wire([[-0.5, 1.7], [-0.78, 2.1], [-0.62, 2.6], [-0.26, 2.72], [-0.1, 2.5]].map(([a, b]) => f.at(a!, b!, 0.46)), 0.09, L.silver, 7);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) f.sheet([[0.1, 1.6 + i * 0.06, 0.46 + s * 0.3], [0.5, 1.6, 0.46 + s * 0.34], [1.1 - i * 0.12, 2.3 + i * 0.12, 0.46 + s * 0.5], [0.7 - i * 0.12, 2.4 + i * 0.12, 0.46 + s * 0.46]], [0, 0, 1], tint(L.silver, 0.9 + i * 0.1));
  light(site, -65, y + 3, 312, "#dfe6ff", 1.6, 9);
  chandelier(m, x + 0.6, y + 3.4, z, 0.95);
  m.bar([x + 0.6, y + 7.2, z], [x + 0.6, y + 5.4, z], 0.05, L.brass, 5);
  light(site, x + 0.6, y + 4, z, "#ffd198", 1.7, 11);
  for (const [cx, cz] of [[-65.6, 318.6], [-50.4, 304.4]] as const) for (const k of [0, 1]) {
    const g = frameAt(m, cx, y + k * 0.44, cz, 0.5 + k * 0.3);
    g.box(0, 0.42, 0, 0.5, 0.08, 0.5, L.crimson);
    for (const s of [-1, 1]) for (const t of [-1, 1]) g.bar([s * 0.2, 0, t * 0.2], [s * 0.2, 0.42, t * 0.2], 0.025, L.gilt, 4);
    g.box(0, 0.5, -0.24, 0.5, 0.6, 0.05, L.gilt);
  }
}

function lampRoom(site: Site): void {
  const { mesh: m } = site;
  lay(site, "lamps", { looks: [tint(L.pine, 0.74), tint(L.pine, 0.84), tint(L.oak, 0.9)], each: 0.42, along: true });
  const { x, y, z } = LAMPS;
  for (const [i, at] of LOWERED.entries()) {
    chandelier(m, at.x, y + 0.12, at.z, 0.56 + (i % 2) * 0.05);
    // A cloth is spread under it for the drops, and its rope goes up to a wheel.
    m.lathe(at.x, y, at.z, [[1.5, 0.012], [0, 0.02]], tint(L.lilac, 0.6), 9);
    m.bar([at.x, y + 2.4, at.z], [at.x, y + 4.6, at.z], 0.035, L.rope, 4);
    light(site, at.x, y + 1.7, at.z, "#ffcf92", 1.5, 7);
  }
  for (const dz of [-4.6, 0, 4.6]) m.box(x, y + 4.2, z + dz, 14.8, 0.34, 0.3, L.char, "");
  // Shelves with spare crystal, a ladder, and buckets with wicks.
  const f = frameAt(m, -65, y, 291, PI / 2);
  for (let r = 0; r < 4; r++) {
    f.box(0, 0.6 + r * 0.9, 0.25, 7, 0.06, 0.5, L.walnut);
    for (let i = 0; i < 13; i++) m.lathe(...f.at(-3.2 + i * 0.53, 0.68 + r * 0.9, 0.26), [[0, 0], [0.1, 0.12], [0.05, 0.34], [0, 0.42]], (i + r) % 4 ? L.glass : L.moonlit, 6);
  }
  for (const s of [-1, 1]) m.bar([-51.4, y, 292 + s * 0.3], [-51, y + 4.4, 292 + s * 0.24], 0.05, L.pine);
  for (let i = 1; i < 10; i++) m.bar([-51.4 + i * 0.04, y + i * 0.44, 291.72], [-51.4 + i * 0.04, y + i * 0.44, 292.28], 0.03, L.pine, 4);
}

function hall(site: Site): void {
  const { mesh: m } = site;
  const { x, y } = HALL;
  lay(site, "hall", { looks: [tint(L.ivory, 0.6), tint(L.violet, 0.86)], each: 1.25, across: 1.25 });
  // Where a glass sweeps: a brass ring let into the floor, with its quarters.
  for (const { x: px, z: pz, hw } of PIVOTS) {
    m.wire(sweep({ x: px, z: pz }, hw, 0, 360, 28, y + 0.02), 0.045, L.brass);
    for (const d of [0, 90, 180, 270]) m.bar([px + sin(d * DEG) * (hw - 0.3), y + 0.02, pz + cos(d * DEG) * (hw - 0.3)], [px + sin(d * DEG) * (hw + 0.2), y + 0.02, pz + cos(d * DEG) * (hw + 0.2)], 0.05, L.gilt, 4);
    m.lathe(px, y, pz, [[0.2, 0], [0.16, 0.05], [0, 0.06]], L.brass, 9);
  }
  // Rails above, in which the pivots stand, and the lamps between them.
  for (const pz of [275, 265]) m.box(x, y + 3.55, pz, 20, 0.22, 0.3, L.gilt, "");
  for (const [lx, lz] of [[-62, 270], [-50, 270], [-56, 278], [-56, 262.4], [-62.5, 277.6], [-49.5, 262]] as const) hangLamp(site, lx, y + 4.6, lz, y + 6.4, "#ffd9c4", 1.35, 9);
  // Over the way out a great face of a clock; its hand is moved by `opera-below-moves.ts`.
  const f = frameAt(m, -55.3, y + 5.9, 259.98, 0);
  spot(f, 0, 0, 0.02, 1.62, L.ivory, 28);
  for (const [r, w] of [[1.7, 0.13], [1.24, 0.03]] as const) m.wire(Array.from({ length: 29 }, (_, i) => f.at(r * sin((i * PI) / 14), r * cos((i * PI) / 14), 0.07)), w, L.gilt, 6);
  for (let i = 0; i < 3; i++) f.bar([1.28 * sin((i * 2 * PI) / 3), 1.28 * cos((i * 2 * PI) / 3), 0.05], [1.56 * sin((i * 2 * PI) / 3), 1.56 * cos((i * 2 * PI) / 3), 0.05], 0.07, L.ink, 4);
  light(site, -55.3, y + 5.6, 262.2, "#ffe2b4", 1.5, 8);
}

/** Where the niches of the prompters are: heading and foot of each; and the heads in every other one of them. */
const nicheAt = (i: number): [deg: number, y: number] => [340 - i * 30, PROMPT.foot + (12 * (250 - i * 30)) / 270 + 0.6];
export const NICHES = [1, 3, 5, 7].map((i) => {
  const [deg, y] = nicheAt(i);
  return { a: deg * DEG, x: PROMPT.x + sin(deg * DEG) * 4.22, y: y + 1.3, z: PROMPT.z + cos(deg * DEG) * 4.22 };
});
function stair(site: Site): void {
  const { mesh: m } = site;
  // The bottom of the shaft, dark and wet, wherever one can look past the steps.
  m.lathe(PROMPT.x, -9.5, PROMPT.z, [[10.2, 0], [0, 0.02]], tint(L.teal, 0.5), 24);
  lay(site, "prompt", { looks: [tint(L.slate, 1.12), tint(L.slate, 1.02)], nose: tint(L.brass, 0.9), each: 0.8, thick: 0.6 });
  // The pillar in the middle: niches of the prompters, each with a shell, a lamp and a face that whispers.
  m.lathe(PROMPT.x, PROMPT.foot - 1, PROMPT.z, [[4.2, 0], [4.2, 13.4], [4.45, 13.6], [4.45, 14], [4, 14.2], [4, 17.5]], tint(L.slate, 0.92), 26);
  for (let i = 0; i < 9; i++) {
    const [a, y] = nicheAt(i);
    const f = frameAt(m, PROMPT.x + sin(a * DEG) * 4.22, y, PROMPT.z + cos(a * DEG) * 4.22, a * DEG);
    f.box(0, 0.5, 0, 1.3, 1.5, 0.1, tint(L.ink, 0.9));
    arch(f, 0, 2, 1.3, 0.06, 0.08, L.brass, 8, 0.6);
    f.box(0, 0.42, 0.1, 1.5, 0.12, 0.3, L.brass, { bevel: 0.03 });
    // In every other one a head, which moves: `opera-below-moves.ts`.
    if (i % 2 === 0) {
      orb(m, ...f.at(0, 1.2, 0.16), 0.15, L.lamp, 7);
      light(site, ...f.at(0, 1.6, 1.6), i < 4 ? "#ffbf80" : "#9fdcd6", 1.8, 9);
    }
  }
  const r0 = PROMPT.r1 - 0.12;
  m.wire(sweep(PROMPT, r0, 92, 342, 30, PROMPT.foot + 1.05, PROMPT.top + 0.95), 0.06, L.rope, 6);
}

/** A candelabrum that stands in the water, 3 m high, held by an arm. */
export function drowned(m: PaintMesh, x: number, y: number, z: number, turn: number, flame = L.flame): void {
  const f = frameAt(m, x, y, z, turn);
  m.lathe(x, y - 0.4, z, [[0.4, 0], [0.16, 0.5], [0.09, 0.9], [0.13, 1.4], [0.07, 1.6], [0.07, 2.3], [0.14, 2.4], [0, 2.5]], L.gilt, 9);
  for (const s of [-1, 0, 1]) {
    const top: Vec3 = [s * 0.62, 2.35 + (s ? 0 : 0.3), 0];
    if (s) m.wire([f.at(0, 1.5, 0), f.at(s * 0.4, 1.4, 0), f.at(s * 0.62, 1.8, 0), f.at(...top)], 0.05, L.gilt, 5);
    m.lathe(...f.at(...top), [[0.12, 0], [0.13, 0.05], [0.06, 0.07], [0.06, 0.4], [0, 0.4]], fine(L.ivory), 7);
    m.lathe(...f.at(top[0], top[1] + 0.42, 0), [[0, 0], [0.09, 0.12], [0, 0.42]], flame, 7);
  }
}
export function barge(m: PaintMesh, hw: number, hd: number, ahead: "x" | "z"): void {
  const ids = [m.freshId(), m.freshId()];
  const n = Math.round((hd * 2) / 0.5);
  for (let i = 0; i < n; i++) m.box(0, -0.12, -hd + ((i + 0.5) * hd * 2) / n, hw * 2, 0.12, (hd * 2) / n - 0.03, { ...tint(L.pine, 0.74 + 0.1 * (i % 2)), id: ids[i % 2]! }, "");
  m.box(0, -0.62, 0, hw * 2 - 0.2, 0.5, hd * 2 - 0.2, L.navy, "");
  // A gilt bow with a swan's neck, and a low rail where nobody steps on or off.
  const front = (a: number, b: number, c: number): Vec3 => (ahead === "x" ? [a, b, c] : [c, b, a]);
  const [long, wide] = ahead === "x" ? [hw, hd] : [hd, hw];
  for (const s of [-1, 1]) {
    m.wire([front(-long, 0.05, s * wide), front(long * 0.8, 0.05, s * wide), front(long, 0.05, s * wide * 0.7)], 0.09, L.gilt, 6);
    for (let i = 0; i < 5; i++) m.bar(front(-long * 0.8 + (i * long * 1.6) / 4, 0, s * wide), front(-long * 0.8 + (i * long * 1.6) / 4, 0.55, s * wide), 0.035, L.brass, 4);
    m.bar(front(-long * 0.8, 0.55, s * wide), front(long * 0.8, 0.55, s * wide), 0.045, L.gilt, 5);
  }
  // Not in the middle: there he steps off.
  const side = wide * 0.84;
  for (const s of [-1, 1]) m.wire([[0, -0.3], [0.5, 0.2], [0.45, 0.9], [0.15, 1.3], [0.35, 1.6]].map(([out, y]) => front(s * (long + out!), y!, side)), 0.1, L.gilt, 7);
  m.lathe(...front(long + 0.3, 1.7, side), [[0, 0], [0.13, 0.1], [0.1, 0.34], [0, 0.4]], L.lamp, 7);
}

function canal(site: Site): void {
  const { mesh: m, next } = site;
  for (const tag of ["dock", "island"]) lay(site, tag, { looks: [tint(L.slate, 1.05), tint(L.slate, 1.18), tint(L.teal, 0.8)], each: 1.3, across: 1.3, thick: 1.6, under: tint(L.slate, 0.7) });
  // Water with long strokes of light in it.
  for (const [x0, x1, z0, z1] of [[-46.9, -14, 243.9, 253.2], [-14.6, -1.7, 242.2, 254.8], [-8.8, 0.8, 254.8, 302.2]] as const) {
    m.box((x0 + x1) / 2, WATER - 0.4, (z0 + z1) / 2, x1 - x0, 0.4, z1 - z0, tint(L.teal, 0.85));
    const n = Math.round(((x1 - x0) * (z1 - z0)) / 1.7);
    const looks = [tint(L.teal, 1.2), tint(L.blue, 1), tint(L.teal, 1.6), { ...L.moonlit, glow: 0.4 }].map((look) => ({ ...fine(look), id: m.freshId() }));
    for (let i = 0; i < n; i++) {
      const [px, pz, w, d] = [x0 + 0.9 + next() * (x1 - x0 - 1.8), z0 + 0.2 + next() * (z1 - z0 - 0.4), 0.4 + next() * 0.8, 0.05 + next() * 0.08];
      m.quad([px - w, WATER + 0.02, pz], [px, WATER + 0.02, pz + d], [px + w, WATER + 0.02, pz], [px, WATER + 0.02, pz - d], looks[i % 4]!, [0, 1, 0]);
    }
  }
  // Ribs of the vault, and its dark crown.
  m.box(-30, -2.9, 248.5, 34, 0.3, 11, tint(L.slate, 0.5), "");
  m.box(-4, -2.9, 278.4, 11, 0.3, 48.4, tint(L.slate, 0.5), "");
  for (const x of [-43, -38, -33, -28, -23, -18]) arch(frameAt(m, x, -9.4, 248.5, PI / 2), 0, 3.6, 9.4, 0, 0.34, tint(L.slate, 1.05), 10, 2.7);
  for (const z of [257, 263, 272.5, 281.5, 291, 297]) arch(frameAt(m, -4, -9.4, z, 0), 0, 3.6, 9.4, 0, 0.34, tint(L.slate, 1.05), 10, 2.7);
  for (const [x, z, a] of [[-31, 244.8, 0], [-26, 252.2, 0], [-17.6, 244.8, 0], [-8, 261, PI / 2], [0, 265.4, PI / 2], [-8, 273, PI / 2], [0, 282, PI / 2], [-8, 290, PI / 2], [0, 296, PI / 2]] as const) {
    drowned(m, x, WATER, z, a);
    light(site, x, WATER + 3.2, z, "#ffc27a", 1.9, 9.5);
  }
  // What shows from the dock: a painted moon as high as the vault, let down behind the island.
  const moon = frameAt(m, -2.2, -5.9, 248.5, -PI / 2);
  spot(moon, 0, 0, 0, 2.5, { ...L.lamp, glow: 0.9 }, 26);
  for (const [cx, cy, r] of [[-0.8, 0.7, 0.5], [0.9, -0.5, 0.7], [0.2, 1.4, 0.3]] as const) spot(moon, cx, cy, 0.02, r, { ...L.gilt, glow: 0.55 }, 12);
  for (const s of [-1, 1]) curl(moon, s * 3.6, 0.6 * s, 0.03, 1.3, { ...L.sky, glow: 0.3 }, 0.2, 1.5, s);
  m.wire(Array.from({ length: 27 }, (_, i) => moon.at(2.6 * sin((i * PI) / 13), 2.6 * cos((i * PI) / 13), 0)), 0.09, L.gilt, 5);
  light(site, -4.4, -5.4, 248.5, "#ffe3b0", 2.6, 13);
  // The island: a painted well that is a real one, a crate, a throne.
  const [well, crate, throne] = PROPS;
  m.lathe(well!.x, ISLAND.y, well!.z, [[0.95, 0], [1, 0.1], [0.95, 0.9], [1.05, 1], [0.7, 1], [0.7, -0.6]], tint(L.slate, 1.3), 14);
  m.lathe(well!.x, ISLAND.y, well!.z, [[0.7, 0.5], [0, 0.5]], tint(L.ink, 0.5), 12);
  for (const s of [-1, 1]) m.bar([well!.x + s * 0.85, ISLAND.y + 0.9, well!.z], [well!.x + s * 0.85, ISLAND.y + 2.3, well!.z], 0.07, L.oak);
  m.bar([well!.x - 0.95, ISLAND.y + 2.2, well!.z], [well!.x + 0.95, ISLAND.y + 2.2, well!.z], 0.1, L.walnut, 7);
  const c = frameAt(m, crate!.x, ISLAND.y, crate!.z, 0.4);
  c.box(0, 0, 0, 1.2, 1.1, 1.1, L.pine, { bevel: 0.04 });
  for (const y of [0.1, 0.9]) c.box(0, y, 0, 1.26, 0.14, 1.16, L.oak);
  mask(m, c, 0, 1.45, 0.1, 1, 1.4);
  const t = frameAt(m, throne!.x, ISLAND.y, throne!.z, PI + 0.4);
  t.box(0, 0, 0, 1, 0.55, 0.9, L.gilt, { bevel: 0.05 });
  t.box(0, 0.55, 0, 0.8, 0.12, 0.7, L.crimson, { bevel: 0.04 });
  t.box(0, 0.5, -0.42, 1, 1.5, 0.14, L.gilt, { bevel: 0.05 });
  t.box(0, 0.7, -0.34, 0.72, 1, 0.06, L.crimson);
  for (const s of [-1, 0, 1]) orb(m, ...t.at(s * 0.4, 2.1 + (s ? 0 : 0.14), -0.42), 0.12, L.gilt, 7);
  // The drum of the chain that holds the ferry.
  m.lathe(WINCH.x, -9.55, WINCH.z, [[0.3, 0], [0.16, 0.4], [0.16, 1.4], [0.34, 1.5], [0.34, 1.75], [0, 1.8]], L.iron, 9);
  hangLamp(site, -44, -5.8, 249, -2.9, "#ffc487", 1.9, 9);
  hangLamp(site, -9.8, -5.9, 250.6, -2.9, "#ffc487", 1.2, 7);
  // Frames in which the gates of the locks run.
  for (const { z } of LOCKS) {
    for (const s of [-1, 1]) m.box(-4 + s * 4.1, -10, z, 0.9, 7.2, 0.8, tint(L.slate, 0.86), "");
    m.box(-4, -3.5, z, 9.2, 0.6, 0.9, L.iron, "");
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) m.box(-4 + s * 3.62, -9.4 + i * 0.85, z, 0.12, 0.4, 0.5, L.brass, "");
  }
}

function landing(site: Site): void {
  const { mesh: m } = site;
  lay(site, "landing2", { looks: [tint(L.slate, 1.05), tint(L.slate, 1.18), tint(L.slate, 0.95)], each: 1.2, across: 1.2, thick: 1.2, under: tint(L.slate, 0.7) });
  lay(site, "well", { looks: [tint(L.oak, 0.9), tint(L.oak, 0.78)], thick: 0.5 });
  for (const [x, z] of [[-4, 304], [-3.6, 316], [4, 316], [10.3, 321]] as const) hangLamp(site, x, -5.6, z, -3, "#ffbf82", 1.35, 7.5);
  m.box(3, -3, 311, 20.5, 0.3, 17.6, tint(L.slate, 0.5), "");
  // Baskets, a double bass that has given up, and the word for silence on the wall.
  for (const [x, z, r] of [[-6, 318.4, 0.5], [-5.2, 318.9, 0.36], [11.8, 313.4, 0.5]] as const) m.lathe(x, -9, z, [[r * 0.8, 0], [r, 0.7], [r * 0.9, 0.74], [0, 0.6]], fine(L.sack), 10);
  const f = frameAt(m, 3.4, -9, 319.45, PI);
  mask(m, f, 0, 3.1, 0.1, 2, 2.6);
  f.bar([-0.1, 2, 0.45], [0.06, 3, 0.5], 0.1, L.ivory, 6);
  light(site, 3.4, -5.2, 317.6, "#a8d8ff", 1.3, 7);
  // What he sees from the canal: a double bass as tall as the wall, one string sprung, asleep under its lamp.
  const b = frameAt(m, -3.4, -9, 319.42, PI);
  for (const [y, r, tall] of [[1.15, 1.08, 1.02], [2.75, 0.8, 0.95]] as const) {
    spot(b, 0, y, 0.12, r + 0.1, L.walnut, 18, tall);
    spot(b, 0, y, 0.24, r, tint(L.oak, 1.25), 18, tall);
  }
  b.box(0, 1.5, 0.2, 1.3, 1, 0.12, tint(L.oak, 1.25));
  b.box(0, 1.9, 0.3, 0.28, 3.1, 0.12, L.ink, { bevel: 0.03 });
  b.box(0, 1.24, 0.3, 0.7, 0.14, 0.2, L.ivory, { bevel: 0.03 });
  for (const s of [-1, 1]) {
    curl(b, s * 0.52, 1.75, 0.27, 0.2, L.ink, 0.07, 1.2, s);
    curl(b, s * 0.46, 1.2, 0.27, 0.16, L.ink, 0.07, 1.2, -s);
    b.bar([s * 0.12, 4.75, 0.3], [s * 0.36, 4.85, 0.34], 0.05, L.brass, 5);
  }
  curl(b, 0, 5.12, 0.34, 0.27, tint(L.oak, 1.3), 0.14, 1.5);
  for (const s of [-0.09, -0.03, 0.03]) b.bar([s, 0.7, 0.42], [s, 4.8, 0.4], 0.012, L.silver, 3);
  m.wire([[0.09, 0.7, 0.42], [0.5, 1.5, 0.55], [0.3, 2.3, 0.62], [0.75, 2.7, 0.5]].map(([x, y, z]): Vec3 => b.at(x!, y!, z!)), 0.014, L.silver, 3);
  light(site, -3.4, -5.6, 317.5, "#ffcb8c", 1.7, 7);
  // And at the end of the passage the night's bill, still lit.
  const bill = frameAt(m, 12.44, -9, 314.5, -PI / 2);
  poster(m, bill, 0, 3.12, 1.35, 0);
  for (const s of [-1, 1]) orb(m, ...bill.at(s * 1.15, 4.4, 0.2), 0.12, L.lamp, 7);
  light(site, 11.2, -5.7, 314.5, "#ffc27c", 1.6, 7);
}

/** Where the musicians sat, with the slit of the stair in its floor. */
function pit(site: Site): void {
  const { mesh: m, next } = site;
  lay(site, "pit", { looks: [tint(L.oak, 0.76), tint(L.walnut, 1.06), tint(L.oak, 0.66)], each: 0.42 });
  m.box(10.7, -3.9, 325.2, 5.3, 0.38, 3.2, tint(L.oak, 0.6));
  railing(m, [[-8.2, -3.5, WELL.z - WELL.hw - 0.05], [8.1, -3.5, WELL.z - WELL.hw - 0.05]], { post: L.brass, high: 0.9 });
  m.box(-12.2, -1.2, 320.1, 2.6, 0.14, 0.44, L.gilt);
  m.box(2.6, -1.2, 320.1, 21.8, 0.14, 0.44, L.gilt);
  // Stands along the wall with their little lamps, and chairs pushed back from them.
  for (let i = 0; i < 9; i++) {
    const x = -6.6 + i * 2.2 + next() * 0.4;
    const s = frameAt(m, x, -3.5, 320.75, (next() - 0.5) * 0.5);
    s.bar([0, 0, 0], [0, 1.1, 0], 0.025, L.iron, 4);
    s.sheet([[-0.32, 1.05, 0.08], [0.32, 1.05, 0.08], [0.32, 1.5, -0.1], [-0.32, 1.5, -0.1]], [0, 0.4, 1], fine(L.ivory));
    s.box(0, 1.52, -0.1, 0.3, 0.05, 0.14, L.lamp);
    if (i % 2 === 0) light(site, x, -1.7, 321.4, "#ffce94", 1.05, 5.5);
  }
  for (const [x, turn] of [[11.6, -0.5], [-12.4, 0.9]] as const) {
    const b = frameAt(m, x, -3.5, 325.4, turn + PI);
    for (const [h, r] of [[0.5, 0.5], [1.15, 0.38]] as const) m.lathe(...b.at(0, h - 0.35, 0), [[r * 0.7, 0], [r, 0.2], [r * 0.95, 0.5], [r * 0.6, 0.7]], fine(L.oak), 9);
    b.box(0, 1.7, 0, 0.1, 1.1, 0.08, L.ink);
    b.box(0, 2.8, 0, 0.16, 0.24, 0.1, L.oak, { bevel: 0.03 });
  }
}

/** The west of the stalls, where he walks among what the chandelier has left. */
function wreck(site: Site): void {
  const { mesh: m, next } = site;
  const ids = [m.freshId(), m.freshId(), m.freshId()];
  lay(site, "stalls", { looks: [tint(L.wine, 0.92), tint(L.crimson, 0.62), tint(L.wine, 0.8)], each: 1.42, thick: 0.35 });
  const row = (f: Frame, x: number, taken: boolean): void => {
    f.box(x, 0.3, -0.12, 0.72, 0.8, 0.14, { ...L.crimson, id: ids[0]! });
    f.box(x, 1.06, -0.12, 0.76, 0.07, 0.17, { ...L.gilt, id: ids[1]! });
    f.box(x, 0.36, taken ? 0.18 : 0.06, 0.68, taken ? 0.14 : 0.5, taken ? 0.46 : 0.12, { ...L.scarlet, id: ids[2]! });
    f.box(x + 0.4, 0, 0, 0.09, 0.75, 0.5, L.walnut);
  };
  for (const { x, z, hw } of SEATS) {
    const f = frameAt(m, x, STALLS, z, 0);
    const n = Math.round((hw * 2) / 0.84);
    for (let i = 0; i < n; i++) row(f, -hw + ((i + 0.5) * hw * 2) / n, i % 3 === 0);
  }
  // Seats pressed flat, boards that stand up, crystal everywhere.
  for (let i = 0; i < 60; i++) {
    const [a, r] = [(183 + next() * 58) * DEG, 5 + next() * 16];
    const [x, z] = [HOUSE.x + sin(a) * r, HOUSE.z + cos(a) * r];
    if (hypot(x - RISE.x, z - RISE.z) < 3.1) continue;
    if (i % 4 === 0) m.turnedBox(x, STALLS, z, 0.7, 0.07, 0.6, next() * 3, i % 8 ? L.crimson : L.scarlet);
    else m.lathe(x, STALLS, z, [[0, 0], [0.07 + next() * 0.06, 0.03], [0, 0.12]], i % 3 ? L.glass : L.moonlit, 5);
  }
  // Round about under the balcony: boards up to a panelled wall, and a rope of velvet before them.
  const at = (deg: number, r: number, y = 0): Vec3 => [HOUSE.x + sin(deg * DEG) * r, STALLS + y, HOUSE.z + cos(deg * DEG) * r];
  const [boards, panel, rail] = [m.freshId(), m.freshId(), m.freshId()];
  for (let i = 0; i < 26; i++) {
    const [a, b] = [178 + i * 3.6, 181.6 + i * 3.6];
    const near = a < 241 ? 22.2 : 18.6;
    m.quad(at(a, 26.6, -0.03), at(b, 26.6, -0.03), at(b, near, -0.03), at(a, near, -0.03), { ...tint(L.walnut, i % 2 ? 0.8 : 0.95), id: boards }, [0, 1, 0]);
    const f = frameAt(m, ...at((a + b) / 2, 26.6), ((a + b) / 2 + 180) * DEG);
    f.box(0, 0, 0, 1.76, 3.6, 0.2, { ...tint(L.navy, 1.15), id: panel });
    f.box(0, 0.5, 0.12, 1.3, 1.9, 0.06, { ...tint(L.wine, 0.95), id: panel }, { bevel: 0.03 });
    f.box(0, 2.7, 0.1, 1.76, 0.12, 0.16, { ...L.gilt, id: rail });
    if (i % 2 || a > 240) continue;
    m.lathe(...at(a, 22.6), [[0.2, 0], [0.05, 0.08], [0.04, 0.92], [0.08, 0.98], [0, 1.08]], fine(L.gilt), 8);
    m.wire(Array.from({ length: 7 }, (_, k): Vec3 => at(a + (k / 6) * 7.2, 22.6, 0.9 - 0.3 * sin((k / 6) * PI))), 0.05, L.crimson, 5);
  }
  for (const deg of [190, 208, 226, 246, 260]) light(site, ...at(deg, 25, 2.1), "#ffb878", 1.1, 6);
  // Iron shoes under the bolts, and the four ropes by which the wreck will rise.
  for (const at of BOLTS) m.lathe(at.x, STALLS, at.z, [[0.4, 0], [0.36, 0.2], [0.14, 0.3], [0.12, 0.9]], L.iron, 9);
  for (const [x, z] of [[-12.5, 311.8], [-17.6, 305], [-6, 306.6], [-10, 301.6]] as const) light(site, x, 0.4, z, "#ffbd80", 1.35, 7.5);
}

export function buildBelow(site: Site): void {
  corridor(site);
  supper(site);
  lampRoom(site);
  hall(site);
  stair(site);
  canal(site);
  landing(site);
  pit(site);
  wreck(site);
  // A lantern where each barge will land.
  for (const { to } of Object.values(BARGES)) light(site, to.x, -6.4, to.z, "#ffcf92", 1.2, 7);
  sconce(site, frameAt(site.mesh, DOCK.x, DOCK.y, 244.3, 0), 0, 2.4, 0.05, "#a6e2dc", 1.1, 7);
}
