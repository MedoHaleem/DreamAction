import { Matrix4 } from "three";
import { CANNON, DEEP, MAST, MODEL, MOLE, SEA, SHIP, TRAP, WAVE, WAVES } from "../../../src/levels/places/midnight-under-plan";
import type { PaintMesh } from "../../../src/ui/campaign/town/mesh";
import { boards, cutout, fine, frameAt, keel, L, light, type Look, orb, placed, rail, type Site, T, tint, type Vec3 } from "./midnight-kit";

/** The paper sea under the theatre: a dark stage with footlights, five rows of waves on rollers, a paper ship under a paper moon, and the mole with a model of it all. What moves here is in `midnight-under-moves.ts`. */

const { sin, cos, PI, max, floor } = Math;
const DARK = [tint(L.navy, 0.92), tint(L.ink, 1.5), tint(L.navy, 1.12)];
const CARD = tint(T.honey, 1.18);
const PAPER = tint(T.paper, 1.04);

function stage(site: Site): void {
  const { mesh: m } = site;
  const shore = { x: 1.5, z: -49.6, hw: 4.5, hd: 2.9 };
  boards(site, shore, DEEP, [tint(T.umber, 0.95), T.pitch], { along: "x", each: 0.7, joints: false });
  keel(m, shore, DEEP, T.pitch, L.brass, 0.7);
  boards(site, SEA, DEEP, DARK, { along: "x", each: 1.05 });
  keel(m, SEA, DEEP, T.pitch, L.brass, 1.1);
  // The landing of the trap: a square of brass, and four ropes from the hall above.
  for (const s of [-1, 1]) {
    m.box(s * (TRAP.hw + 0.14), DEEP - 0.3, TRAP.z, 0.2, 0.4, TRAP.hd * 2 + 0.4, L.brass, "");
    m.box(0, DEEP - 0.3, TRAP.z + s * (TRAP.hd + 0.12), TRAP.hw * 2 + 0.4, s > 0 ? 0.4 : 0.29, 0.2, L.brass, "");
    for (const e of [-1, 1]) m.bar([s * (TRAP.hw + 0.14), DEEP, TRAP.z + e * TRAP.hd], [s * (TRAP.hw + 0.14), -0.3, TRAP.z + e * TRAP.hd], 0.07, L.brass, 6);
  }
  // Footlights along the east edge: tin shells that throw their light over the planks.
  for (let i = 0; i < 15; i++) {
    const z = SEA.z + SEA.hd - 1.2 - i * 2.28;
    const f = frameAt(m, SEA.x - SEA.hw + 0.22, DEEP, z, PI / 2);
    f.box(0, 0, 0, 0.62, 0.12, 0.42, L.iron);
    const id = m.freshId();
    for (let k = 0; k < 6; k++) {
      const [a, b] = [(k * PI) / 6, ((k + 1) * PI) / 6];
      f.sheet([[0, 0.1, -0.2], [cos(a) * 0.42, 0.1 + sin(a) * 0.52, -0.1 - sin(a) * 0.12], [cos(b) * 0.42, 0.1 + sin(b) * 0.52, -0.1 - sin(b) * 0.12], [0, 0.1, -0.2]], [0, 0, 1], { ...L.gilt, glow: 0.35, id });
      f.sheet([[0, 0.1, -0.22], [cos(a) * 0.42, 0.1 + sin(a) * 0.52, -0.12 - sin(a) * 0.12], [cos(b) * 0.42, 0.1 + sin(b) * 0.52, -0.12 - sin(b) * 0.12], [0, 0.1, -0.22]], [0, 0, -1], { ...L.iron, id });
    }
    orb(m, ...f.at(0, 0.24, 0), 0.13, L.lamp, 6);
    if (i % 2 === 0) light(site, SEA.x - SEA.hw + 1.1, DEEP + 1.3, z, "#ffe2b0", 1.35, 7.5);
  }
  // The groove of every row, its roller at both ends, and the crank that nobody turns.
  for (const { z } of WAVES) {
    m.box(SEA.x, DEEP + 0.001, z, SEA.hw * 2, 0.012, 0.5, L.ink, "");
    for (const s of [-1, 1]) m.box(SEA.x, DEEP + 0.001, z + s * 0.3, SEA.hw * 2, 0.02, 0.07, L.brass, "");
    for (const s of [-1, 1]) {
      const x = SEA.x + s * (SEA.hw + 0.9);
      placed(m, new Matrix4().makeRotationZ(PI / 2).setPosition(x + 0.7, DEEP - 0.3, z), (p) => p.lathe(0, 0, 0, [[0, 0], [0.42, 0], [0.42, 0.12], [0.3, 0.16], [0.3, 1.24], [0.42, 1.28], [0.42, 1.4], [0, 1.4]], fine(T.limewood), 12));
      m.wire([[x + s * 0.7, DEEP - 0.3, z], [x + s * 1.05, DEEP - 0.3, z], [x + s * 1.05, DEEP + 0.34, z + 0.2], [x + s * 1.4, DEEP + 0.34, z + 0.2]], 0.06, L.iron, 5);
      m.bar([x, DEEP, z], [x - s * 0.3, 2.4, z], 0.03, T.string, 3);
    }
  }
}

/** The ship is folded out of one sheet: high in the middle of its long sides, its ends drawn up. */
function ship(site: Site): void {
  const { mesh: m } = site;
  const { x, z, hw, hd, y } = SHIP;
  boards(site, SHIP, y, [tint(T.amberwood, 0.95), T.umber, tint(T.honey, 0.85)], { along: "z", each: 0.7 });
  const low = y - 1.7;
  const sides = [m.freshId(), m.freshId(), m.freshId()];
  const strip = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, i: number): void => m.twoSided(a, b, c, d, { ...tint(PAPER, [1, 0.86, 0.94][i % 3]!), id: sides[i % 3]! });
  for (const s of [-1, 1]) {
    const crown = s < 0 ? 2.5 : 0.9;
    const n = 8;
    const top = (k: number): number => y + 0.35 + crown * max(0, 1 - Math.abs(k) * 1.7) + 0.9 * max(0, Math.abs(k) - 0.72) * 2.6;
    for (let i = 0; i < n; i++) {
      const [a, b] = [-1 + (i * 2) / n, -1 + ((i + 1) * 2) / n];
      const at = (k: number, up: number, out: number): Vec3 => [x + s * (hw + out), up, z + k * (hd + 0.2)];
      strip(at(a, low, -0.9), at(b, low, -0.9), at(b, top(b), 0.25), at(a, top(a), 0.25), i);
    }
    // The fold along its foot, and a red line like a school book's.
    m.box(x + s * (hw - 0.05), y - 0.5, z, 0.8, 0.12, hd * 2, L.crimson, "");
  }
  for (const s of [-1, 1]) {
    const gate = s > 0 ? 0.2 : 2;
    for (const [a, b] of [[x - hw, gate - 2.1], [gate + 2.1, x + hw]] as const) {
      if (b - a < 0.3) continue;
      strip([a, low, z + s * (hd - 0.4)], [b, low, z + s * (hd - 0.4)], [b, y + 0.6, z + s * (hd + 0.2)], [a, y + 1.5, z + s * (hd + 0.2)], 1);
    }
    strip([x - hw + 0.6, low, z + s * (hd - 0.4)], [x + hw - 0.6, low, z + s * (hd - 0.4)], [x + hw, y - 0.1, z + s * (hd + 0.1)], [x - hw, y - 0.1, z + s * (hd + 0.1)], 2);
  }
  // Mast, yard, and a sail of patches that swells to the north; over it the lantern that is seen from the shore.
  const top = y + 6.1;
  m.lathe(MAST.x, y, MAST.z, [[0.5, 0], [0.5, 0.2], [0.34, 0.3], [0.22, 5.9], [0, 6.1]], fine(T.limewood), 10);
  m.bar([MAST.x - 2.6, top - 0.8, MAST.z + 0.2], [MAST.x + 2.6, top - 0.8, MAST.z + 0.2], 0.09, T.limewood, 6);
  m.bar([MAST.x - 2.4, y + 2.5, MAST.z + 0.2], [MAST.x + 2.4, y + 2.5, MAST.z + 0.2], 0.08, T.limewood, 6);
  const patches = [PAPER, T.paperBlue, tint(PAPER, 0.88), T.candy, tint(T.sugar, 1), T.tape];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
    const p = (u: number, v: number): Vec3 => [MAST.x + (u - 0.5) * (4.7 + v * 0.3), y + 2.5 + v * (top - 0.8 - y - 2.5), MAST.z + 0.24 + 0.7 * sin(u * PI) * sin(v * PI)];
    m.twoSided(p(i / 6, j / 4), p((i + 1) / 6, j / 4), p((i + 1) / 6, (j + 1) / 4), p(i / 6, (j + 1) / 4), { ...patches[(i * 5 + j * 3 + ((i * j) % 2)) % 11 < 7 ? 0 : 1 + ((i + j * 2) % 5)]!, id: m.freshId() });
  }
  const lamp: Vec3 = [MAST.x + 0.5, y + 6.2, MAST.z + 0.7];
  m.lathe(lamp[0], lamp[1] - 0.5, lamp[2], [[0.12, 0], [0.34, 0.06], [0.34, 0.12], [0.3, 0.14], [0.3, 0.62], [0.36, 0.66], [0.1, 0.94], [0, 1]], { ...L.lamp, glow: 1.2 }, 8);
  for (let i = 0; i < 6; i++) m.bar([lamp[0] + sin(i * 1.05) * 0.33, lamp[1] - 0.4, lamp[2] + cos(i * 1.05) * 0.33], [lamp[0] + sin(i * 1.05) * 0.33, lamp[1] + 0.16, lamp[2] + cos(i * 1.05) * 0.33], 0.035, L.iron, 4);
  light(site, 0.6, y + 3.6, -93.4, "#ffc36e", 2, 11);
  light(site, 0, y + 3.4, -100, "#ffcf90", 1.6, 9);
  for (const [bx, bz] of [[x - hw + 0.3, z - hd], [x + hw - 0.2, z - hd], [x - hw + 0.3, z + hd], [x + hw - 0.2, z + hd]] as const) m.bar([MAST.x, top - 0.5, MAST.z], [bx, y + 0.6, bz], 0.03, L.rope, 4);
  // A crate of shot, and a coil of rope.
  const f = frameAt(m, -4, y, -100.6, 0.1);
  f.box(0, 0, 0, 1.7, 0.95, 1.7, T.amberwood, { bevel: 0.05 });
  for (const s of [-1, 1]) f.box(s * 0.6, 0, 0, 0.18, 1, 1.76, T.umber);
  for (let i = 0; i < 6; i++) orb(m, ...f.at(-0.42 + (i % 3) * 0.42, 1.1, i < 3 ? -0.3 : 0.24), 0.23, L.iron, 7);
  // Planks to it, of bare card with treads.
  for (const [px, pz, phw, phd, from, to] of [[0.2, -87.6, 2, 1.4, SHIP.y, DEEP], [2, -104.6, 2, 1.5, DEEP, SHIP.y]] as const) {
    const h = (k: number): number => from + (to - from) * k;
    for (let i = 0; i < 6; i++) {
      const [a, b] = [i / 6, (i + 1) / 6];
      const [za, zb] = [pz - phd + a * phd * 2, pz - phd + b * phd * 2];
      m.quad([px - phw, h(b), zb], [px + phw, h(b), zb], [px + phw, h(a), za], [px - phw, h(a), za], { ...tint(CARD, i % 2 ? 0.92 : 1.05), id: m.freshId() });
      m.bar([px - phw, h(a) + 0.02, za], [px + phw, h(a) + 0.02, za], 0.04, T.umber, 4);
    }
    for (const s of [-1, 1]) m.bar([px + s * phw, h(0) - 0.12, pz - phd], [px + s * phw, h(1) - 0.12, pz + phd], 0.12, T.umber, 5);
  }
}

/** The mole, and on it the model of the whole theatre; the small man in it is in the moves. */
function mole(site: Site): void {
  const { mesh: m } = site;
  boards(site, MOLE, DEEP, [tint(T.slabDark, 1.02), tint(T.slab, 0.86), tint(T.slabDark, 0.9)], { along: "z", each: 1.7 });
  keel(m, MOLE, DEEP, T.under, L.brass, 1.6);
  const { x, z } = MODEL;
  const f = frameAt(m, x, DEEP, z, PI / 2);
  f.box(0, 0, 0, 2.2, 0.84, 3.1, T.umber, { bevel: 0.06 });
  f.box(0, 0.84, 0, 2.3, 0.06, 3.2, L.gilt);
  f.box(0, 0.9, 0, 2.1, 0.03, 2.9, tint(T.honey, 1.05));
  // Its arch faces him as he comes from the ship; behind it a clock no larger than a coin.
  const g = frameAt(m, x + 0.5, DEEP + 0.9, z, -PI / 2);
  for (const s of [-1, 1]) g.box(s * 1.28, 0, 0, 0.26, 1.15, 0.3, L.crimson, { bevel: 0.03 });
  g.box(0, 1.1, 0, 2.9, 0.26, 0.36, L.gilt, { bevel: 0.04 });
  for (let i = 0; i < 8; i++) g.box(-0.98 + i * 0.28, 0.72, 0.05, 0.27, 0.4 + 0.12 * Math.abs(i - 3.5) * 0.4, 0.05, i % 2 ? L.scarlet : L.crimson);
  g.sheet([[-1.15, 0, -0.6], [1.15, 0, -0.6], [1.15, 1.1, -0.6], [-1.15, 1.1, -0.6]], [0, 0, 1], { ...T.paperNight, glow: 0.15 });
  placed(m, new Matrix4().makeRotationY(-PI / 2).multiply(new Matrix4().makeRotationX(PI / 2)).setPosition(...g.at(0, 0.62, -0.56)), (p) => p.lathe(0, 0, 0, [[0.3, 0], [0.3, 0.04], [0, 0.05]], { ...fine(L.lamp), glow: 1 }, 14));
  light(site, x - 0.6, DEEP + 2.4, z, "#ffd48c", 1.7, 8);
  // A quay lamp, bollards, a net.
  for (const [px, pz] of [[2.2, -118.6], [14.6, -105.8]] as const) {
    m.lathe(px, DEEP, pz, [[0.3, 0], [0.3, 0.2], [0.12, 0.4], [0.09, 3], [0.2, 3.1]], L.iron, 8);
    orb(m, px, DEEP + 3.4, pz, 0.3, L.lamp, 8);
    light(site, px, DEEP + 3.4, pz, "#cfe0ff", 1.5, 10);
  }
  for (const pz of [-107.4, -110.4, -114.6]) m.lathe(2.1, DEEP, pz, [[0.28, 0], [0.2, 0.2], [0.2, 0.5], [0.34, 0.6], [0.3, 0.72], [0, 0.76]], L.iron, 9);
  rail(m, [[4.6, DEEP, -105.2], [15, DEEP, -105.2], [15, DEEP, -118.6]], { body: T.umber });
}

/** Far out: billows of canvas in rows, and a paper moon that lights them. */
function beyond(site: Site): void {
  const { mesh: m } = site;
  cutout(m, 21, -1.4, -97, -0.35, "moon", 4.6, { ...fine(T.cream), glow: 1 });
  light(site, 13, DEEP + 3, -88, "#dfe6ff", 1.5, 11);
  const rows = [[-6.5, -58, 13, 1.45], [-7.6, -74, 14, 1.4], [-10, -88, 12, 1.2], [17, -60, 13, -1.5], [18.4, -76, 14, -1.6], [15, -92, 12, -1.35], [20, -104, 10, -1.2]] as const;
  for (const [i, [x, z, wide, turn]] of rows.entries()) {
    const f = frameAt(m, x, DEEP - 2.4 + (i % 2) * 0.5, z, turn);
    crests(f.sheet, wide, 1.7, i % 2 ? tint(T.paperBlue, 0.75) : tint(T.paperNight, 1.15), tint(PAPER, 0.8), 0);
    for (const s of [-1, 1]) f.bar([s * wide * 0.4, 1.4, 0], [s * wide * 0.4, 9, 0], 0.03, T.string, 3);
  }
}

type Sheet = (four: readonly [Vec3, Vec3, Vec3, Vec3], towards: Vec3, look: Look) => void;
/** One row of breaking waves cut out of card, `wide` in all about its zero: blue below, a pale line, foam along the edge. */
function crests(sheet: Sheet, wide: number, high: number, body: Look, foam: Look, out: number, both = true): void {
  const each = 0.3;
  const n = Math.round(wide / each);
  const top = (x: number): number => {
    const u = (((x / 2.3) % 1) + 1) % 1;
    return high * (0.72 + 0.5 * (u < 0.82 ? (u / 0.82) ** 2 : ((1 - u) / 0.18) ** 0.6));
  };
  for (let i = 0; i < n; i++) {
    const [a, b] = [-wide / 2 + i * each, -wide / 2 + (i + 1) * each];
    const [ta, tb] = [top(a), top(b - 0.001)];
    for (const [from, to, look] of [[0, 0.52, body], [0.52, 0.6, foam], [0.6, 0.86, body], [0.86, 1, foam]] as const) for (const s of both ? [1, -1] : [1]) {
      sheet([[a, from * ta, s * out], [b, from * tb, s * out], [b, to * tb, s * out], [a, to * ta, s * out]], [0, 0, s], look);
    }
  }
}

/** One row of waves, its gap about zero. `bare` ones show him their struts and unpainted card. */
export function wave(m: PaintMesh, bare: boolean): void {
  const long = 11.2;
  const [body, deep, foam] = [tint(T.paperBlue, 0.92), tint(T.paperNight, 1.5), PAPER].map((look) => ({ ...look, id: m.freshId() }));
  for (const s of [-1, 1]) {
    const f = frameAt(m, s * (WAVE.half + long / 2), 0, 0, 0);
    const card = { ...CARD, id: m.freshId() };
    const front: Sheet = (four, _, look) => f.sheet(four.map(([x, y]) => [x, y, 0.07] as Vec3) as unknown as [Vec3, Vec3, Vec3, Vec3], [0, 0, 1], bare ? card : look);
    const back: Sheet = (four, _, look) => f.sheet(four.map(([x, y]) => [x, y, -0.07] as Vec3) as unknown as [Vec3, Vec3, Vec3, Vec3], [0, 0, -1], bare ? look : card);
    crests(front, long, WAVE.high, body!, foam!, 0, false);
    crests(back, long, WAVE.high, deep!, foam!, 0, false);
    // Battens and struts on the side that is not for the audience.
    const side = bare ? 1 : -1;
    for (const y of [0.18, 0.92]) f.box(0, y, side * 0.13, long, 0.12, 0.08, T.limewood);
    for (let i = 0; i < 6; i++) {
      const x = -long / 2 + 0.3 + i * ((long - 0.6) / 5);
      f.box(x, 0, side * 0.14, 0.13, 1.3, 0.1, T.limewood);
      f.bar([x, 1, side * 0.16], [x, 0.06, side * 0.72], 0.045, T.limewood, 5);
      f.box(x, 0, side * 0.45, 0.13, 0.07, 0.72, T.limewood);
    }
    // The edge of the gap is taped in red, so that it is seen from afar.
    f.box(-s * long / 2, 0, 0, 0.12, 1.24, 0.24, L.scarlet);
    m.box(s * (WAVE.half + 0.05), 1.24, 0, 0.3, 0.14, 0.3, L.gilt, "");
  }
}
/** The toy cannon, its way along +z; its fuse stands up from the breech. */
export function cannon(m: PaintMesh): void {
  m.lathe(0, 0, 0, [[0.86, 0], [0.86, 0.12], [0.7, 0.2], [0.6, 0.3]], fine(T.umber), 14);
  for (const s of [-1, 1]) placed(m, new Matrix4().makeRotationZ(PI / 2).setPosition(s * 0.55 + 0.1, 0.6, -0.1), (p) => p.lathe(0, 0, 0, [[0, 0], [0.5, 0], [0.55, 0.05], [0.55, 0.15], [0.5, 0.2], [0, 0.2]], fine(T.candy), 12));
  placed(m, new Matrix4().makeRotationX(PI / 2 - 0.12).setPosition(0, 0.86, -0.7), (p) => p.lathe(0, 0, 0, [[0, -0.2], [0.14, -0.14], [0.1, -0.02], [0.42, 0.06], [0.42, 0.5], [0.36, 0.55], [0.32, 1.7], [0.4, 1.76], [0.4, 1.96], [0.24, 1.96], [0.22, 1.5], [0, 1.4]], L.brass, 14));
  m.wire([[0, 1.24, -0.45], [0, 1.6, -0.5], [0.06, 1.9, -0.3], [0, 2.1, 0]], 0.05, L.rope, 5);
}
/** The boards that sink with him, their middle at zero. */
export function trapBoards(m: PaintMesh): void {
  for (let i = 0; i < 8; i++) m.box(-TRAP.hw + (i + 0.5) * 0.75, -0.2, 0, 0.72, 0.2, TRAP.hd * 2, tint(i % 2 ? T.honey : T.amberwood, 0.9), "");
  for (const s of [-1, 1]) {
    m.box(s * (TRAP.hw - 0.06), 0, 0, 0.12, 0.03, TRAP.hd * 2, L.brass, "");
    m.box(0, 0, s * (TRAP.hd - 0.06), TRAP.hw * 2, 0.03, 0.12, L.brass, "");
    m.box(0, -0.42, s * 1.4, TRAP.hw * 2, 0.22, 0.26, T.umber, "");
  }
  m.lathe(0, 0.002, 0, [[0.5, 0], [0.5, 0.02], [0.4, 0.02], [0, 0.021]], L.brass, 16);
}
/** He himself, as tall as a thumb. */
export function smallMan(m: PaintMesh): void {
  m.lathe(0, 0, 0, [[0.05, 0], [0.075, 0.02], [0.05, 0.17], [0.03, 0.2]], fine(T.paperBlue), 7);
  m.lathe(0, 0.19, 0, [[0.02, 0], [0.035, 0.03], [0.02, 0.07]], fine(T.bone), 7);
  m.lathe(0, 0.245, 0, [[0.07, 0], [0.07, 0.008], [0.035, 0.01], [0.03, 0.045], [0, 0.05]], fine(tint(L.navy, 1.3)), 8);
  orb(m, 0.06, 0.13, 0.03, 0.02, { ...L.lamp, glow: 1.4 }, 5);
}
export const CANNON_AT: Vec3 = [CANNON.x, SHIP.y, CANNON.z];

export function buildSea(site: Site): void {
  for (const put of [stage, ship, mole, beyond]) put(site);
}
/** Which rows show their struts. */
export const isBare = (i: number): boolean => floor(i) % 2 === 0;
