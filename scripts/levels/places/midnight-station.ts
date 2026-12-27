import { Matrix4 } from "three";
import { HALTS, heightOn, SCALES, STATION, TRACK, TRAIN, TUNNEL, DOCKS } from "../../../src/levels/places/midnight-west-plan";
import type { PaintMesh } from "../../../src/ui/campaign/town/mesh";
import { around, at, boards, checks, cord, fine, frameAt, keel, L, light, lit, type Look, orb, paperLamp, placed, rail, type Site, T, tint, type Vec3 } from "./midnight-kit";

/** The toy station and its railway: rails on lolly sticks over coloured pencils, three halts, a tunnel of books, and the docks before the paint shop. */

const { sin, cos, PI } = Math;
const DEG = PI / 180;
const PENCILS = [T.candy, T.mint, T.tape, T.paperBlue, T.berry, L.scarlet];
/** On the line: metres from its middle, degrees, and height above the rails. */
const railAt = (r: number, deg: number, up = 0): Vec3 => [TRACK.x + sin(deg * DEG) * r, heightOn(deg) + up, TRACK.z + cos(deg * DEG) * r];

/** A coloured pencil that stands on its end, its point up. */
function pencil(m: PaintMesh, x: number, top: number, z: number, r: number, long: number, look: Look): void {
  m.lathe(x, top - long, z, [[r, 0], [r, long - r * 5]], fine(look), 6);
  m.lathe(x, top - r * 5, z, [[r, 0], [r * 0.34, r * 3.6]], fine(T.limewood), 6);
  m.lathe(x, top - r * 1.4, z, [[r * 0.34, 0], [0, r * 1.4]], fine(tint(look, 0.8)), 6);
  m.lathe(x, top - r * 5.5, z, [[r * 1.02, 0], [r * 1.05, r * 0.2], [r, r * 0.5]], L.gilt, 6);
}
/** A suitcase with straps and corners, lying or standing. */
function suitcase(m: PaintMesh, place: Matrix4, w: number, h: number, d: number, look: Look): void {
  placed(m, place, (p) => {
    const f = frameAt(p, 0, 0, 0, 0);
    f.box(0, 0, 0, w, h, d, look, { bevel: 0.05 });
    for (const s of [-1, 1]) {
      f.box(s * w * 0.28, -0.01, 0, 0.09, h + 0.03, d + 0.04, T.leather);
      f.box(s * w * 0.28, h * 0.5, d / 2 + 0.03, 0.14, 0.14, 0.04, L.brass);
    }
    f.bar([-0.14, h + 0.09, 0], [0.14, h + 0.09, 0], 0.035, T.leather, 5);
  });
}

function buildPlatform(site: Site): void {
  const { mesh: m } = site;
  const { x, z, hw, hd, y } = STATION;
  checks(m, STATION, y, [tint(T.cream, 0.86), tint(T.mint, 0.9)], 1.5);
  keel(m, STATION, y, T.umber, L.brass, 1.2);
  // The way in from the carousel: a small ramp of tin with a red edge.
  const gate = { x: 24 + sin(107 * DEG) * 14.4, z: -66 + cos(107 * DEG) * 14.4 };
  const f = frameAt(m, gate.x, y, gate.z, 107 * DEG);
  f.box(0, -0.26, 0, 5.4, 0.26, 3.2, T.candy);
  for (let i = 0; i < 5; i++) f.box(-2.16 + i * 1.08, 0.002, 0, 0.5, 0.014, 3, T.sugar);
  // A red carpet from the gate to the edge where the train stops, and a white line along that edge.
  m.turnedBox(47.6, y + 0.004, -68.8, 11, 0.012, 1.7, 0.02, fine(L.wine));
  for (const s of [-1, 1]) m.turnedBox(47.6, y + 0.007, -68.8 + s * 0.86, 11, 0.012, 0.09, 0.02, L.brass);
  for (let i = 0; i < 8; i++) m.box(x + hw - 0.32, y + 0.004, z - hd + 0.8 + i * 1.5, 0.22, 0.014, 0.9, T.sugar);
  rail(m, [[x - hw + 0.15, y, z + hd - 0.12], [x + hw - 0.15, y, z + hd - 0.12], [x + hw - 0.15, y, z + 1.6]], { body: T.candy });
  rail(m, [[x - hw + 0.15, y, z - hd + 0.12], [x + hw - 0.15, y, z - hd + 0.12], [x + hw - 0.15, y, z - 5]], { body: T.candy });

  // The roof of the platform: striped tin on four turned posts, with a scalloped edge.
  const roof = { x0: x - 6.6, x1: x + 6.4, z0: z + 1.2, z1: z + hd + 0.5, y: y + 5.2 };
  for (const px of [roof.x0 + 0.4, x, roof.x1 - 0.4]) {
    m.lathe(px, y, roof.z1 - 0.8, [[0.3, 0], [0.3, 0.2], [0.13, 0.4], [0.17, 1.4], [0.1, 1.6], [0.1, 4.4], [0.24, 4.8], [0.3, 5.3]], fine(T.candy), 10);
    for (const s of [-1, 1]) m.bar([px, y + 4.2, roof.z1 - 0.8], [px, y + 5.1, roof.z1 - 0.8 + s * 1.1], 0.06, L.gilt, 5);
    m.bar([px, y + 5.2, roof.z1 - 0.8], [px, y + 5.6, roof.z0], 0.07, L.brass, 5);
  }
  const stripes = 13;
  for (let i = 0; i < stripes; i++) {
    const [a, b] = [0, 1].map((k) => roof.x0 + ((roof.x1 - roof.x0) * (i + k)) / stripes) as [number, number];
    const look = i % 2 ? T.sugar : T.candy;
    m.twoSided([a, roof.y, roof.z1], [b, roof.y, roof.z1], [b, roof.y + 0.8, roof.z0], [a, roof.y + 0.8, roof.z0], look);
    for (const [zz, yy] of [[roof.z1, roof.y], [roof.z0, roof.y + 0.8]] as const) m.twoSided([(a + b) / 2, yy - 0.62, zz], [b, yy - 0.28, zz], [b, yy, zz], [a, yy, zz], look), m.twoSided([a, yy - 0.28, zz], [(a + b) / 2, yy - 0.62, zz], [(a + b) / 2, yy, zz], [a, yy, zz], look);
  }
  // The clock of the station has one hand too many.
  m.bar([x + 1, roof.y + 0.8, roof.z0], [x + 1, roof.y + 0.1, roof.z0], 0.05, L.iron, 5);
  placed(m, new Matrix4().makeRotationX(PI / 2).setPosition(x + 1, roof.y - 0.55, roof.z0 - 0.12), (p) => {
    p.lathe(0, 0, 0, [[0, 0], [0.66, 0], [0.72, 0.06], [0.72, 0.2], [0.66, 0.26], [0, 0.26]], L.brass, 18);
    p.lathe(0, -0.012, 0, [[0, 0], [0.6, 0.002], [0.6, 0.285], [0, 0.286]], { ...fine(T.paper), glow: 0.55 }, 18);
  });
  for (const side of [-0.17, 0.17]) for (const [a, long] of [[0.4, 0.5], [2.3, 0.42], [4.3, 0.34]] as const) m.bar([x + 1, roof.y - 0.55, roof.z0 + side], [x + 1 + sin(a) * long, roof.y - 0.55 + cos(a) * long, roof.z0 + side], 0.03, L.ink, 4);
  light(site, x + 1, roof.y - 0.4, roof.z0 - 0.8, "#ffe0a6", 1.1, 9);

  // The ticket office: a box with a shutter, and a small round hole at the height of his knee.
  const o = frameAt(m, 41.4, y, -61.7, PI);
  o.box(0, 0, 0, 3.4, 2.2, 1, T.umber, { bevel: 0.05 });
  o.box(0, 2.2, 0, 3.7, 0.16, 1.24, L.brass, { bevel: 0.05 });
  o.box(0, 0.5, 0.51, 3, 0.06, 0.12, L.brass);
  for (let i = 0; i < 6; i++) o.box(0, 1 + i * 0.16, 0.52, 1.5, 0.12, 0.05, tint(T.amberwood, 0.85 + (i % 2) * 0.2));
  for (const s of [-1, 1]) o.sheet([[s * 1.2 - 0.32, 0.8, 0.52], [s * 1.2 + 0.32, 0.8, 0.52], [s * 1.2 + 0.32, 1.9, 0.52], [s * 1.2 - 0.32, 1.9, 0.52]], [0, 0, 1], T.paper);
  // Suitcases: some stand where one can stand behind them, some on the scales.
  const cases = [T.leather, T.mint, T.umber, T.berry, T.paperBlue];
  suitcase(m, at(50, y, -72.2, 0), 1.6, 1, 0.8, cases[0]!);
  suitcase(m, at(51.4, y, -72.2, 0.05), 1.1, 0.66, 0.85, cases[1]!);
  suitcase(m, at(51.35, y + 0.68, -72.2, -0.1), 0.95, 0.34, 0.7, cases[2]!);
  suitcase(m, at(39.6, y, -72.3, 0.3), 1.1, 0.7, 0.5, cases[3]!);

  // The luggage scales, with a dial that shows more than lies on them.
  const s = frameAt(m, SCALES.x, y, SCALES.z, 0);
  s.box(0, 0, 0, 2.6, 0.26, 2, L.iron, { bevel: 0.05 });
  s.box(0, 0.26, 0, 2.4, 0.08, 1.8, L.brass, { bevel: 0.03 });
  suitcase(m, at(SCALES.x - 0.4, y + 0.34, SCALES.z, 0.2), 1.4, 0.56, 0.9, cases[4]!);
  suitcase(m, at(SCALES.x + 0.6, y + 0.34, SCALES.z - 0.2, -0.4), 0.8, 0.5, 0.5, cases[0]!);
  s.bar([-1.15, 0.2, 0.8], [-1.15, 1.7, 0.8], 0.09, L.brass, 8);
  placed(m, new Matrix4().makeRotationX(-PI / 2).setPosition(SCALES.x - 1.15, y + 2.05, SCALES.z + 0.66), (p) => {
    p.lathe(0, 0, 0, [[0, 0], [0.42, 0], [0.46, 0.05], [0.46, 0.2], [0, 0.2]], L.brass, 16);
    p.lathe(0, 0.19, 0, [[0.38, 0], [0.38, 0.02], [0, 0.021]], fine(T.paper), 16);
  });
  m.bar([SCALES.x - 1.15, y + 2.05, SCALES.z + 0.44], [SCALES.x - 0.88, y + 1.86, SCALES.z + 0.44], 0.025, L.scarlet, 4);

  // A signal beside the rails, and lamps.
  m.lathe(x + hw - 0.5, y, z - hd + 0.9, [[0.24, 0], [0.1, 0.3], [0.08, 4.6], [0.16, 4.7], [0, 4.9]], fine(T.sugar), 8);
  m.turnedBox(x + hw - 1.05, y + 4, z - hd + 0.9, 1.3, 0.26, 0.06, 0, L.scarlet);
  orb(m, x + hw - 0.25, y + 4.1, z - hd + 0.9, 0.17, L.call, 8);
  light(site, x + hw - 0.4, y + 4, z - hd + 1, "#a9c8ff", 0.9, 8);
  paperLamp(site, 41.2, y + 3.5, -65.6, T.tape, 0.9, "#ffd08c", 1.25);
  paperLamp(site, 51, y + 3.5, -65, T.candy, 0.9, "#ffb98c", 1.25);
  for (const [px, pz] of [[x - hw, z + hd], [x + hw, z + hd], [x - hw, z - hd], [x + hw, z - hd]] as const) cord(m, px, y, pz);
}

function buildTrack(site: Site): void {
  const { mesh: m, next } = site;
  const [first, end] = [TRAIN.from - 9.5, TRAIN.to + 11];
  // Rails and sleepers. The wagon's floor is at the height of the way, so the rails run a good deal below it.
  const down = -0.95;
  for (const r of [TRACK.r - 1.05, TRACK.r + 1.05]) {
    const points = Array.from({ length: 52 }, (_, i) => railAt(r, first + ((end - first) * i) / 51, down));
    m.wire(points, 0.075, L.steel, 4);
  }
  const count = 66;
  const ids = [m.freshId(), m.freshId()];
  for (let i = 0; i <= count; i++) {
    const deg = first + ((end - first) * i) / count;
    const [x, y, z] = railAt(TRACK.r, deg, down - 0.2);
    // Lolly sticks: pale wood, now and then one with a stain of ice.
    m.turnedBox(x, y, z, 3.1, 0.12, 0.34, deg * DEG + PI / 2 + PI / 2 + (next() - 0.5) * 0.07, { ...tint(i % 9 === 4 ? T.candy : T.limewood, 0.8 + next() * 0.3), id: ids[i % 2]! });
  }
  // Under them long beams, and pencils that come up out of the night.
  for (const r of [TRACK.r - 0.9, TRACK.r + 0.9]) for (let i = 0; i < 12; i++) m.bar(railAt(r, first + ((end - first) * i) / 12, down - 0.34), railAt(r, first + ((end - first) * (i + 1)) / 12, down - 0.34), 0.13, T.umber, 4);
  for (let i = 0; i < 11; i++) {
    const deg = first + 3 + i * 8.6;
    for (const s of [-1, 1]) {
      const [x, y, z] = railAt(TRACK.r + s * 1.25, deg, down - 0.36);
      pencil(m, x, y, z, 0.3, 15 + (i % 3) * 2, PENCILS[(i * 2 + (s > 0 ? 1 : 0)) % PENCILS.length]!);
    }
  }
  // The buffers at the end of the line: two spools and a beam.
  const e = frameAt(m, ...railAt(TRACK.r, end, down - 0.1), end * DEG + PI / 2);
  e.box(0, 0, 0, 2.9, 0.4, 0.3, L.scarlet, { bevel: 0.05 });
}

/** Three little halts on the inside of the curve, each a slice of boards with a shelter as deep as a bench. */
function buildHalts(site: Site): void {
  const { mesh: m } = site;
  TRAIN.halts.forEach((deg, i) => {
    const y = heightOn(deg);
    const n = 9;
    const looks = [T.honey, tint(T.honey, 0.85), T.amberwood].map((look) => ({ ...look, id: m.freshId() }));
    for (let k = 0; k < n; k++) {
      const [a, b] = [deg - 5 + (k * 10) / n + 0.03, deg - 5 + ((k + 1) * 10) / n - 0.03].map((v) => v * DEG) as [number, number];
      const p = (t: number, r: number, h: number): Vec3 => [TRACK.x + sin(t) * r, y + h, TRACK.z + cos(t) * r];
      m.quad(p(a, 28.35, 0), p(b, 28.35, 0), p(b, 24.4, 0), p(a, 24.4, 0), looks[k % 3]!, [0, 1, 0]);
      for (const [r, look] of [[28.35, T.sugar], [24.4, T.umber]] as const) {
        const four = [p(a, r, -0.4), p(b, r, -0.4), p(b, r, 0), p(a, r, 0)] as const;
        if (r > 26) m.quad(four[0], four[1], four[2], four[3], look);
        else m.quad(four[1], four[0], four[3], four[2], look);
      }
    }
    // The shelter faces the line.
    const back = railAt(24.75, deg);
    const f = frameAt(m, back[0], y, back[2], deg * DEG);
    const coat = [T.mint, T.candy, T.paperBlue][i]!;
    f.box(0, 0, -0.1, 3.6, 2.5, 0.16, coat);
    for (const s of [-1, 1]) f.box(s * 1.75, 0, 0.35, 0.14, 2.6, 0.9, T.umber, { bevel: 0.03 });
    f.box(0, 0.42, 0.22, 3.2, 0.1, 0.5, T.honey, { bevel: 0.03 });
    f.sheet([[-2.05, 2.5, 1.25], [2.05, 2.5, 1.25], [2.05, 3.1, -0.35], [-2.05, 3.1, -0.35]], [0, 1, 0.4], T.umber);
    f.sheet([[-2.05, 2.46, 1.25], [2.05, 2.46, 1.25], [2.05, 3.06, -0.35], [-2.05, 3.06, -0.35]], [0, -1, -0.4], T.pitch);
    for (let k = 0; k < 7; k++) f.box(-1.8 + k * 0.6, 2.28, 1.25, 0.34, 0.24, 0.05, k % 2 ? T.sugar : coat);
    // A round board without a name, and a lamp.
    f.bar([2.3, 0, 0.6], [2.3, 2.7, 0.6], 0.07, L.iron, 6);
    placed(m, new Matrix4().makeRotationX(PI / 2).premultiply(new Matrix4().makeRotationY(deg * DEG)).setPosition(...f.at(2.3, 2.9, 0.56)), (p) => {
      p.lathe(0, 0, 0, [[0, 0], [0.5, 0], [0.5, 0.1], [0, 0.1]], fine(L.scarlet), 14);
      p.lathe(0, -0.01, 0, [[0, 0], [0.34, 0.001], [0.34, 0.119], [0, 0.12]], fine(T.sugar), 14);
    });
    const [lx, ly, lz] = f.at(-1.9, 2.9, 1);
    paperLamp(site, lx, ly, lz, T.tape, 0.7, "#ffd6a0", 1.35);
    pencil(m, HALTS[i]!.x, y - 0.4, HALTS[i]!.z, 0.55, 15, PENCILS[i * 2]!);
  });
}

/** A book that stands on its lower edge, `tilt` towards the line; x is along the line, z out of the shelf. */
function book(m: PaintMesh, place: Matrix4, thick: number, high: number, deep: number, cloth: Look, seed: number): void {
  placed(m, place, (p) => {
    const f = frameAt(p, 0, 0, 0, 0);
    for (const s of [-1, 1]) f.box(s * (thick / 2 - 0.05), 0, 0, 0.1, high, deep, cloth);
    f.box(0, 0.08, -0.06, thick - 0.18, high - 0.16, deep - 0.2, tint(T.paper, 0.85));
    // The back of it looks at the train: bands of gold and a field without a title.
    f.box(0, 0, deep / 2 - 0.02, thick, high, 0.14, cloth, { bevel: 0.05 });
    for (const y of [0.09, 0.2, 0.74, 0.88]) f.box(0, high * y, deep / 2 + 0.06, thick * 0.98, 0.1, 0.05, L.gilt);
    f.box(0, high * 0.5, deep / 2 + 0.06, thick * 0.66, high * 0.16, 0.04, seed % 2 ? tint(cloth, 0.6) : tint(L.gilt, 0.8));
  });
}
function buildTunnel(site: Site): void {
  const { mesh: m, next } = site;
  const cloths = [L.crimson, T.paperNight, T.mint, L.wine, L.plum, T.amberwood, L.navy, L.moss];
  const n = 9;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const deg = TUNNEL.from + ((TUNNEL.to - TUNNEL.from) * (i + 0.5)) / n;
    const [thick, high] = [0.76 + next() * 0.12, 6.6 + next() * 1.5];
    const [x, y, z] = railAt(TRACK.r + s * 3.5, deg, -2.2);
    // They lean over until they touch: a gable of books.
    const lean = s * -0.36 + (next() - 0.5) * 0.05;
    const place = new Matrix4().makeRotationY(deg * DEG + (s > 0 ? PI : 0)).multiply(new Matrix4().makeRotationX(s > 0 ? -lean : lean)).setPosition(x, y, z);
    book(m, place, thick, high, 1.9, tint(cloths[(i * 3 + (s > 0 ? 2 : 0)) % cloths.length]!, 0.9 + next() * 0.3), i);
  }
  // One open book lies over the top like a roof.
  const [rx, ry, rz] = railAt(TRACK.r, (TUNNEL.from + TUNNEL.to) / 2, 5.6);
  const f = frameAt(m, rx, ry, rz, ((TUNNEL.from + TUNNEL.to) / 2) * DEG);
  for (const s of [-1, 1]) {
    f.sheet([[-3.6, 0, s * 3.4], [3.6, 0, s * 3.4], [3.6, 1.7, 0], [-3.6, 1.7, 0]], [0, 1, s * 0.5], L.crimson);
    f.sheet([[-3.5, -0.16, s * 3.3], [3.5, -0.16, s * 3.3], [3.5, 1.5, 0], [-3.5, 1.5, 0]], [0, -1, -s * 0.5], T.paper);
  }
  light(site, rx, ry - 3, rz, "#ffb070", 0.7, 7);
  // Shelves of heads before and behind it: turned wood, and not one has a face.
  for (const s of [-1, 1]) for (const [from, to] of [[46, 50.4], [64.8, 69]] as const) for (const [row, up] of [0.4, 2].entries()) {
    const heads = 5;
    const [a, b] = [railAt(TRACK.r + s * 3.4, from, up), railAt(TRACK.r + s * 3.4, to, up)];
    // Where the halts are there is no shelf in the way.
    if (s < 0 && from < 49 && row === 0) continue;
    m.bar(a, b, 0.09, T.umber, 4);
    const mid = railAt(TRACK.r + s * 3.4, (from + to) / 2, up - 0.02);
    m.turnedBox(...mid, 3.6, 0.1, 0.9, ((from + to) / 2) * DEG, T.umber);
    for (let k = 0; k < heads; k++) {
      const [x, y, z] = railAt(TRACK.r + s * 3.4, from + ((k + 0.5) * (to - from)) / heads, up + 0.08);
      const big = 0.86 + next() * 0.3;
      m.lathe(x, y, z, [[0.2 * big, 0], [0.11 * big, 0.1], [0.1 * big, 0.2], [0.24 * big, 0.34], [0.3 * big, 0.56], [0.24 * big, 0.8], [0, 0.92]], fine(tint(T.limewood, 0.85 + next() * 0.35)), 9);
    }
    if (row) for (const [k, end] of [a, b].entries()) m.bar([end[0], end[1] - 1.9, end[2]], [end[0], end[1] + 26, end[2]], k ? 0.04 : 0.04, T.string, 3);
  }
  for (const deg of [47.5, 67.5]) {
    const [x, y, z] = railAt(TRACK.r + 3.2, deg, 3.4);
    light(site, x, y, z, "#ffc98a", 0.9, 8);
    orb(m, x, y, z, 0.18, L.lamp, 7);
    m.bar([x, y, z], [x, y + 20, z], 0.02, T.string, 3);
  }
}

function buildDocks(site: Site): void {
  const { mesh: m } = site;
  const { x, z, hw, hd, y } = DOCKS;
  boards(site, DOCKS, y, [T.amberwood, tint(T.honey, 0.85), T.umber], { along: "x", each: 0.8, joints: false });
  keel(m, DOCKS, y, T.pitch, L.brass);
  for (const s of [-1, 1]) rail(m, [[x + s * (hw - 0.1), y, z + (s > 0 ? hd - 0.2 : 1.6)], [x + s * (hw - 0.1), y, z - hd + 0.4]], { body: T.mint });
  // Drums of colour that have run over, on both sides of the door.
  for (const [px, pz, look] of [[82.1, -107.9, T.candy], [82.2, -106.7, T.tape], [85.9, -107.9, T.mint]] as const) {
    m.lathe(px, y, pz, [[0.44, 0], [0.47, 0.05], [0.44, 0.1], [0.44, 0.86], [0.48, 0.9], [0.48, 0.98], [0.4, 0.98]], L.steel, 12);
    m.lathe(px, y + 0.94, pz, [[0.41, 0], [0, 0.03]], fine(look), 12);
    for (const [k, long] of [0.5, 0.75, 0.32].entries()) m.bar([px + sin(k + 1) * 0.47, y + 0.92, pz + cos(k + 1) * 0.47], [px + sin(k + 1) * 0.46, y + 0.92 - long, pz + cos(k + 1) * 0.46], 0.05, look, 5);
  }
  paperLamp(site, x + 1.6, y + 3.2, z + 1, T.tape, 0.8, "#ffd6a0", 1.4);
  around(4, (_, i) => cord(m, x + (i % 2 ? 1 : -1) * hw, y, z + (i > 1 ? 1 : -1) * hd));
}

export function buildStation(site: Site): void {
  for (const put of [buildPlatform, buildTrack, buildHalts, buildTunnel, buildDocks]) put(site);
}

/** The two wagons, their middle at zero, the way along +z: open boxes of lacquered tin, a tin face ahead of them. */
export function wagons(m: PaintMesh): void {
  const f = frameAt(m, 0, 0, 0, 0);
  for (const [i, s] of [-1, 1].entries()) {
    const coat = i ? T.candy : T.paperBlue;
    const mid = s * TRAIN.apart;
    for (let k = 0; k < 6; k++) f.box(-TRAIN.hw + 0.28 + k * 0.57, -0.16, mid, 0.54, 0.16, 4.86, tint(k % 2 ? T.honey : T.amberwood, 0.95));
    f.box(0, -0.5, mid, 3.3, 0.34, 4.7, L.iron);
    for (const side of [-1, 1]) {
      f.box(side * (TRAIN.hw - 0.02), -0.62, mid, 0.13, 0.95, 4.9, coat, { bevel: 0.03 });
      f.box(side * (TRAIN.hw - 0.02), 0.3, mid, 0.2, 0.07, 4.96, L.gilt);
      f.box(side * (TRAIN.hw + 0.06), -0.24, mid, 0.05, 0.1, 4.7, T.sugar);
      for (const w of [-1.5, 1.5]) placed(m, new Matrix4().makeRotationZ((PI / 2) * side).setPosition(side * 1.05, -0.7, mid + w), (p) => {
        p.lathe(0, 0, 0, [[0, -0.1], [0.36, -0.1], [0.42, -0.06], [0.42, 0.06], [0.34, 0.1], [0, 0.1]], L.brass, 14);
      });
    }
  }
  // Coupling between them, and the face of the engine, low before the first: two lamps for eyes and a cowcatcher for teeth.
  f.box(0, -0.4, 0, 0.5, 0.16, 0.5, L.iron);
  f.box(0, -0.72, 5.3, 2.7, 1.02, 0.7, lit(T.candy, 0.92), { bevel: 0.16 });
  f.box(0, -0.2, 5.66, 2.1, 0.12, 0.05, L.gilt);
  for (const s of [-1, 1]) {
    placed(m, new Matrix4().makeRotationX(PI / 2).setPosition(s * 0.78, 0.02, 5.6), (p) => {
      p.lathe(0, 0, 0, [[0, 0], [0.26, 0], [0.3, 0.06], [0.3, 0.2], [0.24, 0.24]], L.brass, 12);
      p.lathe(0, 0.2, 0, [[0.24, 0], [0, 0.06]], L.lamp, 12);
    });
  }
  for (let i = 0; i < 9; i++) f.bar([-1.1 + i * 0.275, -0.62, 5.62], [-0.8 + i * 0.2, -0.98, 6], 0.045, T.sugar, 4);
}
/** The key at the side of the second wagon; it turns about x. */
export function trainKey(m: PaintMesh): void {
  m.bar([-0.7, 0, 0], [0.16, 0, 0], 0.11, L.brass, 8);
  for (const s of [-1, 1]) {
    m.wire(Array.from({ length: 15 }, (_, i): Vec3 => [0.1, s * (0.62 + 0.42 * cos((i * PI) / 7)), 0.42 * sin((i * PI) / 7)]), 0.1, L.gilt, 6);
    m.bar([0.1, 0, 0], [0.1, s * 0.24, 0], 0.12, L.gilt, 6);
  }
}
