import { footing, type Ground, type Wall, type WallBox } from "../../../src/levels/ground";
import { FLOORS, type Made, MOVERS, WALLS } from "../../../src/levels/places/opera-plan";
import { blend, FINE_STROKES, hex, type Look, PaintMesh, random, scale, Skin, type SkinId, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Glim, glim } from "../mood";
import { chain, type Four, type Frame, frameAt, P as polar } from "./stairwell-kit";

/** What the opera house is built from: its colours, cloth that hangs in folds, columns, walls by their kind, lamps and the chandelier. */

const { sin, cos, PI, hypot, max } = Math;
const paint = (color: string, skin: SkinId = Skin.plaster, more: Partial<Look> = {}): Look => ({ color: hex(color), skin, ...more });
const metal = (color: string): Look => ({ color: hex(color), map: FINE_STROKES });
const shines = (color: string, glow: number): Look => ({ color: hex(color), glow, map: FINE_STROKES });
export const L = {
  ink: paint("#1d142b", Skin.wood), plum: paint("#3a2348", Skin.wood), walnut: paint("#5a3340", Skin.wood), oak: paint("#7c5140", Skin.wood), pine: paint("#a37a58", Skin.wood), char: paint("#33232f", Skin.wood),
  crimson: paint("#7d1c40", Skin.plaster), scarlet: paint("#b43351"), wine: paint("#4e1531"), rose: paint("#c98a96"), blush: paint("#e3bdb4", Skin.stone),
  navy: paint("#26305e"), blue: paint("#3d5390"), sky: paint("#6f8bc4"), teal: paint("#2f6a70"), moss: paint("#4c6a4e"), violet: paint("#59407f"), lilac: paint("#8b75b4"),
  ivory: paint("#e6dac5", Skin.stone), marble: paint("#c9c0cf", Skin.stone), slate: paint("#4f4a6b", Skin.stone), shade: paint("#383152", Skin.stone), brick: paint("#7a4a42", Skin.brick), soot: paint("#4b3036", Skin.brick),
  gilt: metal("#e8b56a"), brass: metal("#c08a45"), bronze: metal("#8a5634"), silver: metal("#b9b2cc"), iron: metal("#454159"), steel: metal("#7f7c99"), rope: metal("#b08d63"), sack: paint("#9a7f5c", Skin.plaster),
  lamp: shines("#ffe0a6", 1.8), flame: shines("#ffe7b8", 2.5), moonlit: shines("#a9c4f2", 0.55), glass: shines("#cfe6ff", 0.75), call: shines("#8fd0ff", 1.3),
} as const;
export const tint = (look: Look, k: number): Look => ({ ...look, color: scale(look.color, k) });
export const fine = (look: Look): Look => ({ ...look, map: FINE_STROKES });

export interface Site {
  mesh: PaintMesh;
  lamps: Glim[];
  next: () => number;
}
export const siteOf = (seed: number): Site => ({ mesh: new PaintMesh(), lamps: [], next: random(seed) });
export const light = ({ lamps }: Site, x: number, y: number, z: number, color = "#ffc490", power = 1.2, radius = 9): void => void lamps.push(glim(x, y, z, color, power, radius));
export { type Frame, frameAt, type Look, polar };
/** A round of `count` things: calls with the heading of each. */
export const around = (count: number, put: (a: number, i: number) => void): void => {
  for (let i = 0; i < count; i++) put((i * PI * 2) / count, i);
};
export const orb = (m: PaintMesh, x: number, y: number, z: number, r: number, look: Look, n = 8): void =>
  m.lathe(x, y, z, [[0, -r], [r * 0.75, -r * 0.66], [r, 0], [r * 0.75, r * 0.66], [0, r]], fine(look), n);

// ---------- Cloth ----------

/** Pleats between two points on the floor, with a scalloped hem and a double braid. `swell` is how deep they are. */
export function drape(m: PaintMesh, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], low: number, high: number, folds: number, { cloth = [L.wine, L.crimson, L.scarlet, L.crimson] as readonly Look[], swell = 0.11, trim = L.gilt as Look | null, scallop = 0.2 } = {}): void {
  const count = folds * 4;
  const long = hypot(bx - ax, bz - az) || 1;
  const [nx, nz] = [-(bz - az) / long, (bx - ax) / long];
  const ids = cloth.map(() => m.freshId());
  const edge = (i: number, top: boolean): Vec3 => {
    const u = i / count;
    const out = swell * cos((i * PI) / 2);
    return [ax + (bx - ax) * u + nx * out, top ? high : low + scallop * (1 + cos(u * 6 * PI)), az + (bz - az) * u + nz * out];
  };
  for (let i = 0; i < count; i++) {
    const [a, b] = [edge(i, false), edge(i + 1, false)];
    m.twoSided(a, b, edge(i + 1, true), edge(i, true), { ...cloth[i % cloth.length]!, id: ids[i % ids.length]! });
    if (!trim) continue;
    m.bar(a, b, 0.05, trim, 4);
    if (i % 4 === 2) m.bar(a, [a[0], a[1] - 0.2, a[2]], 0.035, L.bronze, 4);
  }
}
/**
 * A great curtain, closed: heavy cloth in round folds that open towards the floor, a hem of gold brocade with a braid above it,
 * and a fringe of tassels. It hangs in the plane z = 0 from -`half` to `half`; `stretch` is how much wider it will be shown.
 */
export function silk(m: PaintMesh, half: number, high: number, folds: number, [deep, middle, bright]: readonly [Look, Look, Look], { stretch = 1, swell = 0.17 } = {}): void {
  const slices = 8;
  const count = folds * slices;
  const fold = (u: number, y: number): number => u * folds * PI * 2 + 0.55 * sin(u * 19 + y * 0.35) + 0.12 * sin(y * 1.3 + u * 41);
  const full = (u: number, y: number): number => swell * (1 - 0.5 * (y / high)) * (0.8 + 0.2 * sin(u * 31));
  const at = (u: number, y: number, out = 0): Vec3 => [(u * 2 - 1) * half, y, full(u, y) * cos(fold(u, y)) + out];
  // Every piece looks straight ahead: strokes then run on over the folds, which are painted in tones, not lit.
  const face = (u0: number, u1: number, y0: number, y1: number, look: Look, out: number, lift: number): void => {
    for (const s of [1, -1]) {
      const p = (u: number, y: number, o: number): Vec3 => at(u, y, s * (o + 0.03));
      const n: Vec3 = [0, 0, s];
      const [a, b, c, d] = [p(u0, y0, out), p(u1, y0, out), p(u1, y1, lift), p(u0, y1, lift)];
      if (s > 0) m.quad(a, b, c, d, look, n);
      else m.quad(d, c, b, a, look, n);
    }
  };
  // What lies deep in a fold is dark, and the light runs along its back.
  const tone = (u: number, y: number, dark: Look, mid: Look, light: Look): Look => {
    const k = cos(fold(u, y)) + 0.35 * sin(fold(u, y));
    if (k < -0.35) return tint(dark, 0.62 + 0.38 * ((k + 1.06) / 0.71));
    const [a, b, t] = k < 0.3 ? [dark, mid, (k + 0.35) / 0.65] : [mid, light, (k - 0.3) / 0.76];
    return { ...mid, color: blend(a.color, b.color, max(0, Math.min(1, t))) };
  };
  const [cloth, hem, braid, fringe] = [m.freshId(), m.freshId(), m.freshId(), m.freshId()];
  const rows = [0.66, 1.5, 2.8, 4.4, high];
  for (let i = 0; i < count; i++) {
    const [u0, u1, mid] = [i / count, (i + 1) / count, (i + 0.5) / count];
    for (let row = 0; row < rows.length - 1; row++) face(u0, u1, rows[row]!, rows[row + 1]!, { ...tone(mid, (rows[row]! + rows[row + 1]!) / 2, deep, middle, bright), id: cloth }, 0, 0);
    face(u0, u1, 0.14, 0.68, { ...tone(mid, 0.4, tint(L.bronze, 0.8), tint(L.brass, 0.86), L.brass), id: hem }, 0.012, 0.012);
    for (const [low, top] of [[0.1, 0.18], [0.62, 0.72]] as const) face(u0, u1, low, top, { ...tone(mid, 0.4, L.brass, L.gilt, tint(L.gilt, 1.12)), id: braid }, 0.045, 0.045);
    // Threads of the fringe, every other one a little shorter.
    face(u0 + 0.12 / count, u1 - 0.12 / count, i % 2 ? 0.0 : 0.02, 0.11, { ...tone(mid, 0, L.bronze, L.brass, L.gilt), id: fringe }, 0.02, 0.03);
  }
  // A lozenge of brocade on the back of every fold: there and nowhere else it lies flat.
  const crest = (i: number): number => cos(fold(i / (count * 4), 0.4));
  for (const s of [1, -1]) for (let i = 1; i < count * 4; i++) {
    if (crest(i) * s < crest(i - 1) * s || crest(i) * s <= crest(i + 1) * s) continue;
    const [x, y, z] = at(i / (count * 4), 0.4, s * 0.075);
    const w = 0.1 / stretch;
    m.quad([x, y - 0.15, z], [x + w * s, y, z], [x, y + 0.15, z], [x - w * s, y, z], { ...middle, id: braid }, [0, 0, s]);
  }
}
/** A swag that hangs between two points in a bow, in three folds. */
export function swag(m: PaintMesh, a: Vec3, b: Vec3, sag: number, deep: number, out: Vec3, cloth: readonly Look[] = [L.scarlet, L.crimson, L.wine], n = 8): void {
  const at = (i: number, k: number): Vec3 => {
    const t = i / n;
    const down = (sag + deep * k) * 4 * t * (1 - t) + deep * k * 0.35;
    const swell = sin(t * PI) * (0.12 + 0.1 * k);
    return [a[0] + (b[0] - a[0]) * t + out[0] * swell, a[1] + (b[1] - a[1]) * t - down, a[2] + (b[2] - a[2]) * t + out[2] * swell];
  };
  cloth.forEach((look, row) => {
    const named = { ...look, id: m.freshId() };
    for (let i = 0; i < n; i++) m.twoSided(at(i, (row + 1) / cloth.length), at(i + 1, (row + 1) / cloth.length), at(i + 1, row / cloth.length), at(i, row / cloth.length), named);
  });
  m.wire(Array.from({ length: n + 1 }, (_, i) => at(i, 1.02)), 0.04, L.gilt);
}

// ---------- Columns, lamps ----------

/** A column with a base, a waist, a capital of leaves and rings of gilt. */
export function column(m: PaintMesh, x: number, y: number, z: number, high: number, r: number, shaft: Look = L.marble, n = 12): void {
  m.lathe(x, y, z, [[r * 1.6, 0], [r * 1.6, 0.22], [r * 1.35, 0.3], [r * 1.42, 0.42], [r * 1.05, 0.56]], tint(fine(shaft), 0.72), n);
  m.lathe(x, y + 0.56, z, [[r, 0], [r * 1.02, high * 0.3], [r * 0.86, high - 1.5]], fine(shaft), n);
  m.lathe(x, y + high - 0.94, z, [[r * 0.86, 0], [r * 1.12, 0.12], [r * 0.95, 0.24], [r * 1.5, 0.72], [r * 1.72, 0.76], [r * 1.72, 0.94], [0, 0.94]], L.gilt, n);
  for (const h of [0.6, 1.5]) m.lathe(x, y + h, z, [[r * 1.02, 0], [r * 1.14, 0.05], [r * 1.02, 0.12]], L.gilt, n);
  around(8, (a) => m.bar([x + sin(a) * r * 0.94, y + high - 0.72, z + cos(a) * r * 0.94], [x + sin(a) * r * 1.62, y + high - 0.3, z + cos(a) * r * 1.62], 0.05, L.brass, 4));
}
/** Two arms, two candles in tulips of glass, on a wall. */
export function sconce(site: Site, f: Frame, x: number, y: number, z: number, color = "#ffbd86", power = 1.25, radius = 8): void {
  const { mesh: m } = site;
  f.box(x, y - 0.32, z + 0.03, 0.2, 0.56, 0.07, L.gilt, { bevel: 0.02 });
  for (const side of [-1, 1]) {
    f.bar([x, y - 0.12, z + 0.06], [x + side * 0.2, y - 0.2, z + 0.26], 0.026, L.brass);
    f.bar([x + side * 0.2, y - 0.2, z + 0.26], [x + side * 0.25, y, z + 0.3], 0.026, L.brass);
    const [px, py, pz] = f.at(x + side * 0.25, y, z + 0.3);
    m.lathe(px, py, pz, [[0.03, 0], [0.09, 0.06], [0.11, 0.2], [0.07, 0.24]], L.glass, 7);
    m.lathe(px, py + 0.06, pz, [[0, 0], [0.05, 0.1], [0, 0.3]], L.flame, 6);
  }
  const [lx, ly, lz] = f.at(x, y + 0.2, z + 0.7);
  light(site, lx, ly, lz, color, power, radius);
}
/** A footlight: a shell with a flame behind it. It throws its light one way. */
export function footlight(m: PaintMesh, x: number, y: number, z: number, turn: number): void {
  const f = frameAt(m, x, y, z, turn);
  for (let i = -2; i <= 2; i++) f.sheet([[i * 0.09 - 0.05, 0, -0.06], [i * 0.09 + 0.05, 0, -0.06], [i * 0.13 + 0.06, 0.3 - Math.abs(i) * 0.035, -0.16], [i * 0.13 - 0.06, 0.3 - Math.abs(i) * 0.035, -0.16]], [0, 0, -1], L.gilt);
  m.lathe(x + sin(turn) * 0.05, y + 0.02, z + cos(turn) * 0.05, [[0.06, 0], [0.08, 0.1], [0, 0.24]], L.flame, 6);
}

/**
 * The chandelier, 4.2 m high at scale 1, from the flat views in `reference/views/opera-chandelier`. Its zero is the foot
 * of the lowest drop. The numbers are centimetres off the front view: see `parts.json` beside it.
 */
export const CHANDELIER = { hoops: [{ low: 115, high: 126, r: 153, lamps: 12 }, { low: 218, high: 229, r: 82, lamps: 8 }, { low: 335, high: 343, r: 35, lamps: 0 }], high: 4.2 } as const;
export function chandelier(m: PaintMesh, x: number, y: number, z: number, k = 1, lit = true): void {
  const c = k / 100;
  const at = (a: number, r: number, up: number): Vec3 => [x + sin(a) * r * c, y + up * c, z + cos(a) * r * c];
  m.lathe(x, y, z, ([[0, 0], [9, 10], [4, 25], [0, 29]] as const).map(([r, h]) => [r * c, h * c]), L.glass, 7);
  m.lathe(x, y, z, ([[0, 28], [2, 36], [5, 42], [3, 50], [7, 56], [4, 60], [7, 88], [5, 106], [14, 110], [14, 115]] as const).map(([r, h]) => [r * c, h * c]), L.brass, 10);
  m.lathe(x, y, z, ([[5, 126], [7, 150], [5, 166], [8, 172], [5, 178], [6, 205], [5, 218]] as const).map(([r, h]) => [r * c, h * c]), L.brass, 10);
  m.lathe(x, y, z, ([[5, 229], [8, 240], [7, 254], [4, 272], [8, 281], [4, 288], [7, 300], [5, 335]] as const).map(([r, h]) => [r * c, h * c]), L.brass, 10);
  m.lathe(x, y, z, ([[7, 343], [4, 352], [9, 360], [18, 369], [18, 372], [0, 372]] as const).map(([r, h]) => [r * c, h * c]), L.gilt, 10);
  chain(m, [x, y + 372 * c, z], [x, y + 420 * c, z], 0.13 * k, L.brass);
  const ids = [m.freshId(), m.freshId(), m.freshId(), m.freshId()];
  const [flat, bright, bead, drop] = [{ ...L.brass, id: ids[0] }, { ...L.gilt, id: ids[1] }, { ...L.glass, id: ids[2] }, { ...L.moonlit, id: ids[3] }];
  const string = (a: Vec3, b: Vec3, sag: number, n = 4): void => m.wire(Array.from({ length: n + 1 }, (_, i): Vec3 => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n - sag * c * 4 * (i / n) * (1 - i / n), a[2] + ((b[2] - a[2]) * i) / n]), 0.012 * k, bead, 3);
  for (const [n, { low, high, r, lamps }] of CHANDELIER.hoops.entries()) {
    m.lathe(x, y, z, ([[r - 5, low], [r, low], [r + 1.5, (low + high) / 2], [r, high], [r - 5, high], [r - 5, low]] as const).map(([q, h]) => [q * c, h * c]), flat, 24);
    around(4, (a) => m.bar(at(a, 5, (low + high) / 2), at(a, r - 3, (low + high) / 2), 0.022 * k, flat, 4));
    const hangs = lamps || 8;
    around(hangs, (a) => {
      const b = a + (PI * 2) / hangs;
      string(at(a, r, low), at(b, r, low), n === 2 ? 14 : 27);
      m.lathe(...at(a, r, low - 28), [[0, 0], [0.034 * k, 0.07 * k], [0, 0.27 * k]], drop, 5);
      if (!lamps) return;
      const out = n === 0 ? 160 : 90;
      m.bar(at(a, r, low + 5), at(a, out, low + 6), 0.022 * k, bright, 4);
      const [px, py, pz] = at(a, out, low + 6);
      m.lathe(px, py, pz, [[0.02 * k, 0], [0.03 * k, 0.05 * k], [0.08 * k, 0.12 * k], [0, 0.12 * k]], bright, 7);
      m.lathe(px, py + 0.12 * k, pz, [[0.033 * k, 0], [0.033 * k, 0.19 * k], [0, 0.19 * k]], fine(L.ivory), 6);
      if (lit) m.lathe(px, py + 0.31 * k, pz, [[0, 0], [0.036 * k, 0.05 * k], [0, 0.18 * k]], L.flame, 5);
    });
  }
  // Long strings from hoop to hoop, and the basket under the lowest.
  around(8, (a) => {
    string(at(a, 35, 335), at(a, 82, 229), 16);
    string(at(a + 0.2, 82, 218), at(a + 0.2, 150, 126), 14);
  });
  around(12, (a) => string(at(a, 153, 115), at(a, 10, 108), 78, 7));
  around(12, (a) => string(at(a + 0.26, 120, 60), at(a + 0.26, 12, 106), 34, 5));
  around(12, (a) => string(at(a + 0.26, 152, 115), at(a + 0.26, 120, 60), 6, 3));
}

// ---------- Walls ----------

const STILL: Ground = { floors: FLOORS, walls: [], movers: Object.fromEntries(Object.entries(MOVERS).map(([name, pose]) => [name, { now: pose, was: pose }])), off: new Set() };
/** The height of a floor within a metre or so of one face of a wall, or null where nobody can stand and look at it. */
function seenFrom(wall: WallBox, side: number): number | null {
  const turn = wall.turn ?? 0;
  for (const far of [0.9, 1.8]) for (const along of [0, -0.6, 0.6]) {
    const at = { x: wall.x + cos(turn) * along * wall.hw + sin(turn) * far * side, y: wall.high - 1.5, z: wall.z - sin(turn) * along * wall.hw + cos(turn) * far * side };
    const under = footing(STILL, at, 0.1);
    if (under) return under.y;
  }
  return null;
}

/** Everything that hangs or stands before one face of a wall: `f` has its zero at the foot of the face, x along it and z out of it. */
type Dresses = (site: Site, f: Frame, long: number, high: number, index: number, foot: number) => void;
const bays = (long: number, each: number): { n: number; wide: number; at: (i: number) => number } => {
  const n = max(1, Math.round(long / each));
  return { n, wide: long / n, at: (i) => -long / 2 + ((i + 0.5) * long) / n };
};
const framed = (f: Frame, x: number, y: number, w: number, h: number, inside: Look, rim: Look = L.gilt, deep = 0.05): void => {
  f.box(x, y, 0.02, w, h, 0.03, inside);
  for (const side of [-1, 1]) f.box(x + (side * w) / 2, y - 0.05, deep, 0.09, h + 0.1, 0.09, rim, { bevel: 0.02 });
  for (const up of [0, h]) f.box(x, y + up - 0.05, deep, w + 0.1, 0.09, 0.09, rim, { bevel: 0.02 });
};
const cornice = (f: Frame, long: number, high: number, look: Look, trim: Look): void => {
  f.box(0, high - 0.5, 0.12, long + 0.3, 0.24, 0.24, look, { bevel: 0.05 });
  f.box(0, high - 0.26, 0.2, long + 0.4, 0.2, 0.4, trim, { bevel: 0.04 });
};
/** Letters of straight strokes on a grid two wide and four high, for whatever is painted on a wall. */
const LETTERS: Readonly<Record<string, readonly (readonly (readonly [number, number])[])[]>> = {
  A: [[[0, 0], [1, 4], [2, 0]], [[0.4, 1.5], [1.6, 1.5]]], B: [[[0, 0], [0, 4], [1.5, 4], [1.9, 3], [1.4, 2.2], [0, 2.2]], [[1.4, 2.2], [2, 1.2], [1.6, 0], [0, 0]]], C: [[[2, 3.3], [1.4, 4], [0.5, 4], [0, 3], [0, 1], [0.5, 0], [1.4, 0], [2, 0.7]]],
  E: [[[1.8, 4], [0, 4], [0, 0], [1.8, 0]], [[0, 2.1], [1.4, 2.1]]], G: [[[2, 3.3], [1.4, 4], [0.5, 4], [0, 3], [0, 1], [0.5, 0], [1.6, 0], [2, 0.6], [2, 1.7], [1.1, 1.7]]], I: [[[1, 0], [1, 4]]], L: [[[0, 4], [0, 0], [1.8, 0]]],
  M: [[[0, 0], [0.2, 4], [1, 1.4], [1.8, 4], [2, 0]]], N: [[[0, 0], [0, 4], [2, 0], [2, 4]]], O: [[[0.6, 4], [0, 3], [0, 1], [0.6, 0], [1.4, 0], [2, 1], [2, 3], [1.4, 4], [0.6, 4]]], P: [[[0, 0], [0, 4], [1.5, 4], [2, 3.1], [1.5, 2], [0, 2]]],
  R: [[[0, 0], [0, 4], [1.5, 4], [2, 3.1], [1.5, 2.1], [0, 2.1]], [[1, 2.1], [2, 0]]], S: [[[1.9, 3.4], [1.3, 4], [0.5, 4], [0, 3.1], [0.5, 2.2], [1.5, 1.8], [2, 1], [1.4, 0], [0.5, 0], [0, 0.6]]], T: [[[0, 4], [2, 4]], [[1, 4], [1, 0]]], V: [[[0, 4], [1, 0], [2, 4]]], X: [[[0, 0], [2, 4]], [[0, 4], [2, 0]]],
};
export function letters(f: Frame, text: string, x: number, y: number, z: number, high: number, wide: number, look: Look): void {
  const each = wide / text.length;
  [...text].forEach((letter, i) => {
    const left = x - wide / 2 + i * each + each * 0.16;
    const p = ([a, b]: readonly [number, number]): readonly [number, number] => [left + (a / 2) * each * 0.68, y + (b / 4) * high];
    for (const line of LETTERS[letter] ?? []) for (let k = 0; k < line.length - 1; k++) {
      const [[ax, ay], [bx, by]] = [p(line[k]!), p(line[k + 1]!)];
      const long = hypot(bx - ax, by - ay) || 1;
      const [dx, dy] = [(-(by - ay) / long) * high * 0.085, ((bx - ax) / long) * high * 0.085];
      f.sheet([[ax - dx, ay - dy, z], [bx - dx, by - dy, z], [bx + dx, by + dy, z], [ax + dx, ay + dy, z]], [0, 0, 1], look);
    }
  });
}
/** A poster of a night long gone. There are five: the singer, the masked ball, the swan, the man who conducts, and the rose. */
function poster(m: PaintMesh, f: Frame, x: number, y: number, k: number, i: number): void {
  const kind = ((i % 5) + 5) % 5;
  const [ground, title, ink] = ([[L.violet, "NOTTE", L.gilt], [L.wine, "BALLO", L.ivory], [L.teal, "CIGNO", L.ivory], [L.ivory, "SILENTIO", L.scarlet], [L.navy, "ROSA", L.blush]] as const)[kind]!;
  framed(f, x, y, 1.25 * k, 1.9 * k, fine(ground), L.gilt, 0.07);
  let layer = 0;
  const paper = (look: Look): { look: Look; z: number } => ({ look: { ...fine(look), id: m.freshId() }, z: 0.04 + ++layer * 0.0025 });
  const shape = (points: readonly (readonly [number, number])[], look: Look): void => {
    const { look: one, z } = paper(look);
    const p = ([a, b]: readonly [number, number]): Vec3 => [x + a * k, y + b * k, z];
    const mid: Vec3 = p([points.reduce((sum, q) => sum + q[0], 0) / points.length, points.reduce((sum, q) => sum + q[1], 0) / points.length]);
    for (let n = 0; n < points.length; n++) f.sheet([mid, p(points[n]!), p(points[(n + 1) % points.length]!), mid], [0, 0, 1], one);
  };
  const round = (cx: number, cy: number, r: number, look: Look, tall = 1, n = 14): void => shape(Array.from({ length: n }, (_, q) => [cx + sin((q * PI * 2) / n) * r, cy + cos((q * PI * 2) / n) * r * tall] as const), look);
  const strip = (points: readonly (readonly [number, number])[], w: number, look: Look): void => {
    const { look: one, z } = paper(look);
    for (let n = 0; n < points.length - 1; n++) {
      const [[ax, ay], [bx, by]] = [points[n]!, points[n + 1]!];
      const long = hypot(bx - ax, by - ay) || 1;
      const [dx, dy] = [(-(by - ay) / long) * w, ((bx - ax) / long) * w];
      f.sheet([[x + (ax - dx) * k, y + (ay - dy) * k, z], [x + (bx - dx) * k, y + (by - dy) * k, z], [x + (bx + dx) * k, y + (by + dy) * k, z], [x + (ax + dx) * k, y + (ay + dy) * k, z]], [0, 0, 1], one);
    }
  };
  // A band for the title, and a thin line around everything.
  shape([[-0.58, 0.06], [0.58, 0.06], [0.58, 0.4], [-0.58, 0.4]], kind === 3 ? L.ink : tint(ground, 0.5));
  if (kind === 0) {
    round(0.06, 1.28, 0.42, L.gilt, 1, 20);
    round(0.06, 1.28, 0.36, tint(L.gilt, 1.2), 1, 20);
    shape([[-0.42, 0.42], [0.42, 0.42], [0.2, 0.72], [0.08, 1.06], [0.1, 1.24], [-0.1, 1.24], [-0.08, 1.06], [-0.22, 0.72]], L.scarlet);
    shape([[-0.12, 0.42], [0.06, 0.42], [0.03, 1.02], [-0.03, 1.02]], L.crimson);
    strip([[-0.09, 1.2], [-0.3, 1.34], [-0.4, 1.58]], 0.03, L.blush);
    strip([[0.09, 1.2], [0.28, 1.12], [0.42, 1.28]], 0.03, L.blush);
    shape([[-0.13, 1.3], [-0.16, 1.5], [0, 1.6], [0.17, 1.48], [0.24, 1.22], [0.1, 1.28]], L.ink);
    round(0, 1.4, 0.085, L.blush, 1.25, 10);
  } else if (kind === 1) {
    for (const [cx, cy, look, dark] of [[-0.2, 1.38, L.gilt, L.wine], [0.17, 0.98, L.ivory, L.ink]] as const) {
      shape([[cx - 0.3, cy + 0.2], [cx, cy + 0.12], [cx + 0.3, cy + 0.2], [cx + 0.25, cy - 0.04], [cx + 0.12, cy - 0.22], [cx, cy - 0.3], [cx - 0.12, cy - 0.22], [cx - 0.25, cy - 0.04]], look);
      for (const s of [-1, 1]) shape([[cx + s * 0.05, cy + 0.02], [cx + s * 0.13, cy + 0.09], [cx + s * 0.22, cy + 0.06], [cx + s * 0.13, cy - 0.01]], dark);
      strip([[cx - 0.08, cy - 0.16], [cx, cy - (look === L.gilt ? 0.12 : 0.2)], [cx + 0.08, cy - 0.16]], 0.014, dark);
    }
    for (let q = 0; q < 14; q++) shape([[0, 0.03], [0.02, 0], [0, -0.03], [-0.02, 0]].map(([a, b]) => [a! + sin(q * 2.4) * 0.5, b! + 0.52 + ((q * 0.37) % 1) * 1.26] as const), [L.scarlet, L.teal, L.gilt][q % 3]!);
  } else if (kind === 2) {
    round(-0.24, 1.5, 0.17, L.ivory, 1, 14);
    for (let q = 0; q < 4; q++) strip([[-0.5, 0.5 + q * 0.07], [-0.1, 0.47 + q * 0.07], [0.25, 0.52 + q * 0.07], [0.52, 0.48 + q * 0.07]], 0.012, L.sky);
    shape([[-0.4, 0.78], [-0.3, 0.6], [0.2, 0.58], [0.4, 0.74], [0.5, 1.02], [0.2, 0.96], [-0.1, 0.92]], L.ivory);
    shape([[-0.12, 0.72], [0.3, 0.7], [0.46, 1.0], [0.16, 0.9]], L.lilac);
    strip([[-0.32, 0.76], [-0.4, 0.98], [-0.26, 1.14], [-0.1, 1.26], [-0.14, 1.4], [-0.24, 1.4]], 0.045, L.ivory);
    shape([[-0.24, 1.44], [-0.24, 1.36], [-0.38, 1.33]], L.scarlet);
  } else if (kind === 3) {
    for (let q = 0; q < 5; q++) strip([[-0.58, 1.02 + q * 0.09], [-0.2, 1.12 + q * 0.09], [0.2, 1.02 + q * 0.09], [0.58, 1.14 + q * 0.09]], 0.007, L.shade);
    shape([[-0.42, 0.42], [0.42, 0.42], [0.36, 0.92], [0.16, 1.08], [-0.16, 1.08], [-0.36, 0.92]], L.ink);
    shape([[-0.1, 1.06], [0.1, 1.06], [0, 0.6]], L.blush);
    for (const s of [-1, 1]) shape([[0, 1.02], [s * 0.12, 1.08], [s * 0.12, 0.96]], L.scarlet);
    round(0, 1.24, 0.13, L.blush, 1.2, 12);
    shape([[-0.24, 1.32], [0.24, 1.32], [0.24, 1.36], [-0.24, 1.36]], L.ink);
    shape([[-0.15, 1.35], [0.15, 1.35], [0.17, 1.68], [-0.17, 1.68]], L.ink);
    strip([[-0.15, 1.4], [0.15, 1.4]], 0.02, L.scarlet);
    strip([[0.3, 0.9], [0.44, 1.2]], 0.045, L.ink);
    strip([[0.42, 1.18], [0.2, 1.78]], 0.012, L.walnut);
  } else {
    strip([[0.08, 0.42], [0.02, 0.8], [-0.02, 1.2]], 0.022, L.moss);
    for (const s of [-1, 1]) shape([[0.02, 0.7 + s * 0.08], [s * 0.2, 0.86 + s * 0.08], [s * 0.36, 0.84 + s * 0.08], [s * 0.18, 0.7 + s * 0.08]], tint(L.moss, 1.3));
    round(0, 1.38, 0.34, L.wine, 0.96, 12);
    for (let ring = 0; ring < 3; ring++) for (let q = 0; q < 5; q++) {
      const [a, r] = [(q * PI * 2) / 5 + ring * 0.6, 0.21 - ring * 0.075];
      round(sin(a) * r, 1.38 + cos(a) * r, 0.135 - ring * 0.03, [L.scarlet, L.crimson, L.rose][(q + ring) % 3]!, 0.9, 8);
    }
    for (const [cx, cy] of [[-0.44, 1.02], [0.42, 0.62], [0.36, 1.0]] as const) round(cx, cy, 0.045, L.scarlet, 1.5, 6);
  }
  letters(f, title, x, y + 0.13 * k, 0.04 + ++layer * 0.0025, 0.2 * k, (title.length > 6 ? 1.08 : 0.9) * k, { ...fine(ink), id: m.freshId() });
  const line = paper(kind === 3 ? L.shade : L.gilt);
  for (const s of [-1, 1]) f.box(x + s * 0.56 * k, y + 0.05 * k, line.z, 0.014 * k, 1.8 * k, 0.004, line.look);
  // Two small lamps under brass hoods light it from above.
  for (const s of [-1, 1]) {
    f.bar([x + s * 0.34 * k, y + 1.94 * k, 0.05], [x + s * 0.34 * k, y + 2.04 * k, 0.26], 0.018, L.brass, 4);
    f.box(x + s * 0.34 * k, y + 1.98 * k, 0.28, 0.3, 0.07, 0.12, L.brass, { bevel: 0.02 });
    f.box(x + s * 0.34 * k, y + 1.955 * k, 0.28, 0.24, 0.03, 0.08, L.lamp);
  }
}
/** Silk on a wall: a sprig, over and over, in the cloth's own colour, only lighter. `free` says where something hangs over it. */
function damask(m: PaintMesh, f: Frame, x: number, y: number, w: number, h: number, look: Look, free: (px: number, py: number) => boolean): void {
  const ids = [m.freshId(), m.freshId()];
  const [cols, rows] = [max(1, Math.round(w / 0.56)), max(1, Math.round(h / 0.46))];
  for (let row = 0; row < rows; row++) for (let i = 0; i < cols - (row % 2); i++) {
    const [px, py] = [x - w / 2 + ((i + 0.5 + (row % 2) * 0.5) * w) / cols, y + ((row + 0.5) * h) / rows];
    if (!free(px, py)) continue;
    const one = { ...look, id: ids[row % 2]! };
    f.sheet([[px, py - 0.13, 0.04], [px + 0.075, py, 0.04], [px, py + 0.17, 0.04], [px - 0.075, py, 0.04]], [0, 0, 1], one);
    for (const s of [-1, 1]) f.sheet([[px + s * 0.03, py - 0.12, 0.04], [px + s * 0.17, py - 0.03, 0.04], [px + s * 0.15, py + 0.09, 0.04], [px + s * 0.1, py + 0.0, 0.04]], [0, 0, 1], one);
  }
}
/** A pointed or a round arch over an opening, of `n` pieces. */
export function arch(f: Frame, x: number, y: number, w: number, z: number, r: number, look: Look, n = 8, rise = w / 2): void {
  const at = (i: number): Vec3 => [x + (w / 2) * cos((i * PI) / n), y + rise * sin((i * PI) / n), z];
  for (let i = 0; i < n; i++) f.bar(at(i), at(i + 1), r, look, 5);
}

/** Bricks in bond over a piece of a wall. `tone` says what each is painted with, from its middle: what comes back as null has fallen out of the plaster and stays dark. */
function bricks(site: Site, f: Frame, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], tone: (x: number, y: number) => Look, seed: number, { wide = 0.62, tall = 0.235 } = {}): void {
  const { mesh: m } = site;
  const own = random(seed * 37 + 11);
  const [rows, count] = [max(1, Math.round((y1 - y0) / tall)), max(1, Math.round((x1 - x0) / wide))];
  const [h, w] = [(y1 - y0) / rows, (x1 - x0) / count];
  f.sheet([[x0, y0, 0.006], [x1, y0, 0.006], [x1, y1, 0.006], [x0, y1, 0.006]], [0, 0, 1], { ...fine(tint(L.char, 0.72)), id: m.freshId() });
  for (let row = 0; row < rows; row++) for (let i = 0; i <= count; i++) {
    const shift = (row % 2) * 0.5;
    const [a, b] = [max(x0, x0 + (i - shift) * w), Math.min(x1, x0 + (i + 1 - shift) * w)];
    if (b - a < 0.06) continue;
    const y = y0 + row * h;
    // One in many stands a little out of the wall and throws a thin shadow on the row below.
    const out = own() < 0.12 ? 0.05 : 0.02;
    const look = { ...fine(tint(tone((a + b) / 2, y + h / 2), 0.8 + own() * 0.38)), id: 1 + ((row * 37 + i * 89 + seed * 53) % 251) };
    f.sheet([[a + 0.012, y + 0.012, out], [b - 0.012, y + 0.012, out], [b - 0.012, y + h - 0.012, out], [a + 0.012, y + h - 0.012, out]], [0, 0, 1], look);
    if (out > 0.03) f.sheet([[a + 0.012, y + 0.012, 0], [b - 0.012, y + 0.012, 0], [b - 0.012, y + 0.012, out], [a + 0.012, y + 0.012, out]], [0, -1, 0], tint(look, 0.45));
  }
}
/** Where old whitewash still clings to the bricks: a slow field of patches with ragged edges. */
const washed = (x: number, y: number, seed: number): boolean => sin(x * 0.55 + seed * 1.7) + sin(y * 0.8 - x * 0.31 + seed) + 0.35 * sin(x * 2.9 + y * 3.7) > 1.12;

const DRESS: Record<Exclude<Made, "thing" | "silk" | "flat" | "forest" | "veil" | "chamber">, Dresses> = {
  foyer(site, f, long, high, index) {
    const { n, wide, at } = bays(long, 3.6);
    f.box(0, 0, 0.09, long, 0.34, 0.18, L.ink, { bevel: 0.04 });
    f.box(0, 0.34, 0.04, long, 1, 0.08, L.walnut);
    f.box(0, 1.34, 0.09, long, 0.12, 0.18, L.gilt, { bevel: 0.03 });
    for (let i = 0; i < n; i++) {
      const x = at(i);
      f.box(x, 0.5, 0.1, wide * 0.72, 0.66, 0.04, tint(L.walnut, 1.25), { bevel: 0.03 });
      framed(f, x, 1.8, wide * 0.7, high - 3.2, tint(L.crimson, 1.08));
      const hangs = !((i + index) % 2) && wide > 2.6;
      damask(site.mesh, f, x, 1.95, wide * 0.7 - 0.16, high - 3.5, tint(L.scarlet, 0.86), (px, py) => (hangs ? Math.abs(px - x) > 0.98 || py < 2.0 || py > 4.95 : Math.abs(px - x) > 0.4 || py < 2.6 || py > 3.7));
      for (const side of [-1, 1]) f.box(x + side * (wide / 2 - 0.02), 1.46, 0.08, 0.34, high - 2.1, 0.16, L.plum, { bevel: 0.04 });
      if ((i + index) % 2) sconce(site, f, x, 3.2, 0.06);
      else if (hangs) poster(site.mesh, f, x, 2.2, 1.25, (i + index) / 2 + index);
    }
    cornice(f, long, high, L.plum, L.gilt);
  },
  court(site, f, long, high, index, foot) {
    const { n, wide, at } = bays(long, 4);
    f.box(0, 0, 0.1, long, 0.4, 0.2, L.shade, { bevel: 0.05 });
    for (let i = 0; i < n; i++) {
      const x = at(i);
      const [low, w] = [foot + 1.1, wide * 0.56];
      f.box(x, low, 0.03, w, 3, 0.05, tint(L.navy, 0.85));
      // Stars in a painted night behind each arch.
      for (let s = 0; s < 5; s++) f.box(x + (site.next() - 0.5) * w * 0.8, low + 0.5 + site.next() * 2.4, 0.07, 0.07, 0.07, 0.02, L.moonlit, { tilt: 0.78 });
      arch(f, x, low + 3, w, 0.12, 0.13, L.gilt, 8);
      for (const side of [-1, 1]) {
        f.box(x + (side * w) / 2, low - 0.1, 0.1, 0.3, 3.1, 0.22, L.marble, { bevel: 0.05 });
        f.box(x + (side * w) / 2, low + 2.9, 0.12, 0.44, 0.22, 0.3, L.gilt, { bevel: 0.03 });
      }
      f.box(x, low - 0.25, 0.14, w + 0.6, 0.18, 0.34, L.marble, { bevel: 0.04 });
      if (long > 2.5 && (i + index) % 2 === 0) sconce(site, f, x, low + 1.9, 0.08, "#ffcf9c", 1.1, 8);
    }
    cornice(f, long, high, L.shade, L.gilt);
  },
  balcony(site, f, long, high, index) {
    const { n, wide, at } = bays(long, 3.6);
    f.box(0, 0, 0.07, long, 0.3, 0.14, L.ink, { bevel: 0.03 });
    f.box(0, 0.3, 0.025, long, 0.86, 0.05, tint(L.plum, 0.95));
    f.box(0, 1.14, 0.06, long, 0.09, 0.12, L.gilt, { bevel: 0.03 });
    for (let i = 0; i < n; i++) {
      const x = at(i);
      const door = (i + index) % 2 === 0;
      // Silk with a sprig in it, as far as a door or a lamp leaves room.
      damask(site.mesh, f, x, 1.3, wide - 0.36, 2.55, tint(L.blue, 0.86), (px, py) => (door ? Math.abs(px - x) > 1.12 : Math.abs(px - x) > 0.45 || py < 2.1 || py > 3.4));
      if (door) {
        // A door to a box, with its number.
        f.box(x, 0, 0.05, 1.5, 2.6, 0.1, L.plum);
        for (const side of [-1, 1]) {
          f.box(x + side * 0.36, 0.12, 0.1, 0.66, 2.3, 0.06, L.wine, { bevel: 0.03 });
          for (const [y, h] of [[1.4, 0.84], [0.3, 0.86]] as const) {
            f.box(x + side * 0.36, y, 0.135, 0.46, h, 0.03, L.brass, { bevel: 0.02 });
            f.box(x + side * 0.36, y + 0.05, 0.15, 0.36, h - 0.1, 0.03, tint(L.wine, 1.35), { bevel: 0.02 });
          }
          f.box(x + side * 0.82, 0, 0.1, 0.17, 2.75, 0.16, L.gilt, { bevel: 0.03 });
        }
        arch(f, x, 2.7, 1.64, 0.12, 0.09, L.gilt, 8, 0.6);
        f.box(x, 2.74, 0.12, 0.6, 0.36, 0.05, L.lamp);
        const number = ["I", "II", "III", "IV", "V", "VI", "VII", "IX", "X", "XI", "XII"][(index * 3 + i) % 11]!;
        letters(f, number, x, 2.82, 0.152, 0.2, 0.125 * number.length, { ...fine(L.ink), id: site.mesh.freshId() });
        const [kx, ky, kz] = f.at(x + 0.1, 1.15, 0.18);
        orb(site.mesh, kx, ky, kz, 0.055, L.gilt, 6);
      } else {
        f.box(x, 0.42, 0.055, wide - 0.8, 0.58, 0.04, tint(L.plum, 1.4), { bevel: 0.03 });
        sconce(site, f, x, 2.5, 0.05, "#b9c8ff", 1.15, 8.5);
      }
      f.box(x + wide / 2, 0.3, 0.09, 0.3, 3.7, 0.18, tint(L.navy, 1.3), { bevel: 0.04 });
      f.box(x + wide / 2, 0.3, 0.1, 0.4, 0.26, 0.24, L.brass, { bevel: 0.04 });
      f.box(x + wide / 2, 3.62, 0.11, 0.42, 0.32, 0.28, L.gilt, { bevel: 0.05 });
      for (const side of [-1, 1]) f.box(x + wide / 2 + side * 0.07, 0.7, 0.185, 0.035, 2.8, 0.02, tint(L.navy, 0.75));
      if (high < 6) continue;
      // Above the ledge a painted frieze: a garland in every bay, tied to a rosette.
      framed(f, x, 4.5, wide - 0.5, high - 5.3, tint(L.plum, 1.05), L.brass, 0.07);
      const reach = wide * 0.34;
      const garland = Array.from({ length: 9 }, (_, k): Vec3 => [x - reach + (k * reach) / 4, high - 1.25 - sin((k * PI) / 8) * 0.72, 0.09]);
      for (let k = 0; k < 8; k++) f.bar(garland[k]!, garland[k + 1]!, 0.05 + 0.03 * sin(((k + 0.5) * PI) / 8), k % 2 ? tint(L.moss, 1.7) : tint(L.moss, 2.1), 6);
      for (let k = 1; k < 8; k++) orb(site.mesh, ...f.at(garland[k]![0], garland[k]![1], 0.17), k === 4 ? 0.12 : 0.075, k % 2 ? L.blush : L.rose, 7);
      for (const side of [-1, 1]) {
        orb(site.mesh, ...f.at(x + side * reach, high - 1.25, 0.1), 0.11, L.gilt, 8);
        f.sheet([[x + side * reach - 0.05, high - 1.3, 0.07], [x + side * reach + 0.05, high - 1.3, 0.07], [x + side * (reach + 0.12), high - 2.0, 0.07], [x + side * (reach - 0.02), high - 1.94, 0.07]], [0, 0, 1], fine(L.gilt));
      }
    }
    f.box(0, 3.95, 0.16, long + 0.2, 0.3, 0.32, L.gilt, { bevel: 0.06 });
    f.box(0, high - 0.4, 0.14, long + 0.2, 0.4, 0.28, L.plum, { bevel: 0.05 });
  },
  brick(site, f, long, high, index) {
    const { n, wide, at } = bays(long, 3.8);
    // Bricks, once whitewashed, over a dado of green gloss paint with a pale line on it, as behind every stage.
    if (high > 2) {
      bricks(site, f, [-long / 2, long / 2], [0.12, 1.52], () => tint(L.teal, 0.56), index);
      bricks(site, f, [-long / 2, long / 2], [1.62, high - 0.24], (x, y) => (washed(x, y, index) ? tint(L.rose, 0.74) : (x * 7 + y * 13) % 3 < 1 ? tint(L.brick, 1.2) : L.brick), index + 5);
      f.box(0, 1.52, 0.03, long, 0.1, 0.04, tint(L.ivory, 0.72));
      f.box(0, 0, 0.06, long, 0.14, 0.12, L.char);
    }
    for (let i = 0; i < n; i++) {
      const x = at(i);
      f.box(x - wide / 2, 0, 0.12, 0.26, high, 0.24, L.char, { bevel: 0.04 });
      if (high > 2 && long > 3) {
        f.bar([x - wide / 2, high * 0.42, 0.14], [x + wide / 2, high * 0.78, 0.14], 0.07, L.char);
        // Coils of rope on pegs.
        const y = 1.7;
        for (let c = 0; c < 3; c++) arch(f, x + 0.3, y, 0.3 + c * 0.08, 0.12 + c * 0.03, 0.03, L.rope, 7, -0.62 - c * 0.05);
        f.bar([x + 0.3, y, 0], [x + 0.3, y, 0.28], 0.035, L.iron);
      }
      if ((i + index) % 2 === 0 && high > 5) {
        f.box(x - 0.8, 2.9, 0.12, 0.34, 0.12, 0.24, L.iron);
        const [lx, ly, lz] = f.at(x - 0.8, 2.72, 0.22);
        orb(site.mesh, lx, ly, lz, 0.12, L.call, 7);
        const [px, py, pz] = f.at(x - 0.8, 2.6, 0.9);
        light(site, px, py, pz, "#8fc4ff", 1.15, 8);
      }
    }
    f.box(0, high - 0.24, 0.1, long, 0.24, 0.2, L.char);
  },
  shaft(site, f, long, high, index) {
    // Sooty brick, darker the deeper it goes; every storey has its pale line, and iron plates tie the wall to what is behind it.
    bricks(site, f, [-long / 2, long / 2], [0.02, high - 0.1], (x, y) => (washed(x, y, index) ? tint(L.rose, 0.5) : tint((x * 11 + y * 5) % 4 < 1 ? L.brick : L.soot, 0.92 + 0.22 * Math.min(1, y / 11))), index + 9, { wide: 0.7, tall: 0.27 });
    for (let y = 2.9; y < high - 1.6; y += 3.4) {
      f.box(0, y, 0.03, long * 0.96, 0.16, 0.035, tint(L.ivory, 0.62));
      for (const x of [-long * 0.14, long * 0.14]) for (const tilt of [0.785, -0.785]) f.box(x + 0.5 * sin(tilt), y - 1 - 0.5 * cos(tilt), 0.05, 0.15, 1, 0.07, L.iron, { tilt, bevel: 0.02 });
      for (const x of [-long * 0.14, long * 0.14]) orb(site.mesh, ...f.at(x, y - 1, 0.1), 0.12, L.steel, 6);
    }
    for (const x of [-long * 0.32, long * 0.32]) {
      f.box(x, 0, 0.1, 0.16, high, 0.2, L.steel, { bevel: 0.03 });
      for (let y = 0.6; y < high; y += 1.6) f.box(x, y, 0.08, 0.5, 0.12, 0.12, L.iron, { bevel: 0.02 });
    }
    for (let y = 1.2; y < high - 1; y += 3.4) {
      f.box(0, y, 0.06, long, 0.22, 0.12, L.char, { bevel: 0.03 });
      const [lx, ly, lz] = f.at(0, y + 1.7, 0.16);
      orb(site.mesh, lx, ly, lz, 0.13, L.lamp, 7);
    }
    const [px, , pz] = f.at(0, 0, 1.2);
    light(site, px, 1.5, pz, "#ffb070", 1.1, 7);
  },
  trap(site, f, long, high, index) {
    const { n, wide, at } = bays(long, 3.2);
    f.box(0, 0, 0.1, long, 0.4, 0.2, L.char, { bevel: 0.05 });
    for (let i = 0; i < n; i++) {
      const x = at(i);
      for (let b = 0; b < 3; b++) f.box(x + (b - 1) * wide * 0.33, 0.4, 0.03, wide * 0.31, high - 0.6, 0.06, tint(L.oak, 0.55 + 0.14 * ((i * 3 + b * 2 + index) % 3)));
      f.box(x + wide / 2, 0, 0.16, 0.32, high, 0.32, L.char, { bevel: 0.05 });
      f.bar([x + wide / 2, high * 0.62, 0.2], [x + wide * 0.1, high - 0.2, 0.2], 0.1, L.oak);
      if ((i + index) % 3 === 1) {
        // A caged lamp on a bracket.
        f.bar([x, high - 1.6, 0], [x, high - 1.5, 0.5], 0.04, L.iron);
        const [lx, ly, lz] = f.at(x, high - 1.95, 0.5);
        site.mesh.lathe(lx, ly, lz, [[0, 0], [0.13, 0.08], [0.13, 0.34], [0.05, 0.42]], L.lamp, 7);
        around(5, (a) => site.mesh.bar([lx + sin(a) * 0.17, ly - 0.02, lz + cos(a) * 0.17], [lx + sin(a) * 0.1, ly + 0.46, lz + cos(a) * 0.1], 0.016, L.iron, 3));
        const [px, py, pz] = f.at(x, high - 1.8, 1);
        light(site, px, py, pz, "#ffa760", 1.5, 9);
      }
    }
    f.box(0, high - 0.36, 0.14, long, 0.36, 0.28, L.char, { bevel: 0.05 });
  },
  wardrobe(site, f, long, high, index) {
    const { n, wide, at } = bays(long, 2.8);
    f.box(0, 0, 0.05, long, 1.1, 0.1, tint(L.teal, 0.7));
    f.box(0, 1.1, 0.08, long, 0.1, 0.16, L.brass, { bevel: 0.03 });
    for (let i = 0; i < n; i++) {
      const x = at(i);
      f.box(x + wide / 2, 0, 0.07, 0.2, high, 0.14, tint(L.teal, 0.55), { bevel: 0.03 });
      if (long < 2.5) continue;
      if ((i + index) % 2) sconce(site, f, x, 2.7, 0.04, "#ffd0a0", 1, 7);
      else {
        // Masks on pegs, each a little different.
        f.box(x, 2.35, 0.08, wide * 0.8, 0.08, 0.14, L.walnut);
        for (let k = -1; k <= 1; k++) mask(site.mesh, f, x + k * 0.62, 2.02 - Math.abs(k) * 0.05, 0.12, i + k + index, 1);
      }
    }
    f.box(0, high - 0.3, 0.12, long, 0.3, 0.24, L.walnut, { bevel: 0.05 });
  },
  mirror(site, f, long, high, index) {
    const { n, wide, at } = bays(long, 4);
    f.box(0, 0, 0.09, long, 0.5, 0.18, L.blush, { bevel: 0.05 });
    for (let i = 0; i < n; i++) {
      const x = at(i);
      const w = wide * 0.62;
      const top = high - 2.4;
      // What a clouded mirror shows: a dark room, a pale floor and one lamp far away.
      f.box(x, 0.7, 0.02, w, top * 0.42, 0.03, tint(L.lilac, 0.9));
      f.box(x, 0.7 + top * 0.42, 0.02, w, top * 0.58, 0.03, tint(L.violet, 0.7));
      f.sheet([[x - w * 0.42, 0.75, 0.045], [x - w * 0.22, 0.75, 0.045], [x + w * 0.34, 0.65 + top, 0.045], [x + w * 0.14, 0.65 + top, 0.045]], [0, 0, 1], { ...L.sky, glow: 0.16 });
      f.box(x + w * 0.2, 0.7 + top * 0.5, 0.05, 0.09, 0.26, 0.02, L.lamp);
      arch(f, x, 0.7 + top, w, 0.1, 0.1, L.gilt, 8, 0.8);
      for (const side of [-1, 1]) f.box(x + (side * w) / 2, 0.5, 0.09, 0.16, top + 0.2, 0.18, L.gilt, { bevel: 0.04 });
      f.box(x, 0.5, 0.1, w + 0.2, 0.2, 0.2, L.gilt, { bevel: 0.04 });
      f.box(x + wide / 2, 0.5, 0.12, 0.42, high - 0.8, 0.24, L.rose, { bevel: 0.06 });
      if ((i + index) % 2 === 0) sconce(site, f, x + wide / 2, 3, 0.24, "#ffd2c0", 1.35, 9);
    }
    cornice(f, long, high, L.rose, L.gilt);
  },
  organ(site, f, long, high, index) {
    const { n, wide, at } = bays(long, 3.4);
    f.box(0, 0, 0.1, long, 0.5, 0.2, L.ink, { bevel: 0.05 });
    for (let i = 0; i < n; i++) {
      const x = at(i);
      f.box(x + wide / 2, 0, 0.12, 0.34, high, 0.24, L.plum, { bevel: 0.05 });
      if (long < 2.2) continue;
      framed(f, x, 0.9, wide * 0.66, high - 2.2, tint(L.violet, 0.8), L.brass);
      if ((i + index) % 2 === 0) sconce(site, f, x, Math.min(3, high - 1.5), 0.05, "#d8b8ff", 1.1, 8);
    }
    cornice(f, long, high, L.plum, L.brass);
  },
};
const CORE: Record<Exclude<Made, "thing" | "silk" | "flat" | "forest" | "veil" | "chamber">, Look> = { foyer: L.wine, court: L.slate, balcony: L.navy, brick: L.brick, shaft: L.soot, trap: L.soot, wardrobe: L.teal, mirror: L.blush, organ: L.violet };

/** All the walls of the rules, each dressed on the sides from which it can be seen. */
export function buildWalls(site: Site): void {
  WALLS.forEach((wall: Wall, index) => {
    if (wall.shape !== "box" || wall.id || wall.tag === "thing" || wall.tag === "chamber") return;
    const tag = wall.tag as keyof typeof DRESS;
    const { x, z, low, high, hw, hd, turn = 0 } = wall;
    frameAt(site.mesh, x, low, z, turn).box(0, tag === "balcony" ? -6.5 : 0, 0, hw * 2 + 0.1, high - low + (tag === "balcony" ? 6.5 : 0), hd * 2 - 0.02, CORE[tag]);
    for (const side of [1, -1]) {
      const floor = seenFrom(wall, side);
      if (floor === null) {
        // The ballroom is seen from outside as well, from the terraces: there it is the dark back of a house.
        if (tag === "mirror") {
          const out = frameAt(site.mesh, x + sin(turn) * hd * side, low, z + cos(turn) * hd * side, side > 0 ? turn : turn + PI);
          out.box(0, 0, 0, hw * 2 + 0.12, high - low + 0.02, 0.08, L.plum);
          const bays = max(1, Math.round((hw * 2) / 2.6));
          for (let i = 0; i <= bays; i++) out.box((i / bays - 0.5) * hw * 2, 0, 0.1, 0.24, high - low, 0.14, tint(L.violet, 0.9));
          for (const y of [0.9, high - low - 0.34]) out.box(0, y, 0.12, hw * 2 + 0.1, 0.16, 0.2, L.brass);
        }
        continue;
      }
      const foot = max(low, floor - 0.02);
      const face = frameAt(site.mesh, x + sin(turn) * hd * side, foot, z + cos(turn) * hd * side, side > 0 ? turn : turn + PI);
      // The great pipes stand before the long wall in the east: that one stays plain.
      if (tag === "organ" && hw > 20) continue;
      // Along the stair the floor climbs past the wall, so its panels hang where the wall begins.
      const climbs = tag === "court" && hw < 3.2 && z < 274;
      if (climbs) DRESS.court(site, frameAt(site.mesh, x + sin(turn) * hd * side, low, z + cos(turn) * hd * side, side > 0 ? turn : turn + PI), hw * 2, high - low, index, foot - low);
      else DRESS[tag](site, face, hw * 2, high - foot, index, 0);
    }
  });
}

/** An empty face: brow, cheeks, nose and dark eyes, on a wall or on somebody's head. */
export function mask(m: PaintMesh, f: Frame, x: number, y: number, z: number, kind: number, k = 1): void {
  const look = fine([L.ivory, L.gilt, L.blush, L.silver][((kind % 4) + 4) % 4]!);
  const named = { ...look, id: m.freshId() };
  const p = (px: number, py: number, pz: number): Vec3 => [x + px * k, y + py * k, z + pz * k];
  const half = [[0, 0.26, 0.03], [0.15, 0.2, 0.01], [0.17, 0.02, 0], [0.09, -0.17, 0.01], [0, -0.24, 0.04]] as const;
  const nose = p(0, -0.01, 0.13);
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
    const [a, b] = [half[i]!, half[i + 1]!];
    f.sheet([p(a[0] * side, a[1], a[2]), p(b[0] * side, b[1], b[2]), nose, nose] as unknown as Four, [side * 0.4, 0, 1], named);
  }
  for (const side of [-1, 1]) f.box(x + side * 0.075 * k, y + 0.03 * k, z + 0.075 * k, 0.07 * k, 0.035 * k, 0.03, L.ink, { tilt: side * 0.2 });
  if (kind % 3 === 0) for (const side of [-1, 0, 1]) f.bar(p(side * 0.05, 0.24, 0.03), p(side * 0.2, 0.5, 0), 0.03 * k, [L.scarlet, L.teal, L.violet][side + 1]!, 4);
}
