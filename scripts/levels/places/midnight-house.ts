import { Matrix4 } from "three";
import { BEDS, FURNITURE, HOLE_HIGH, HOME, MOUSEHOLES, STAIR } from "../../../src/levels/places/midnight-west-plan";
import type { PaintMesh } from "../../../src/ui/campaign/town/mesh";
import { around, boards, checks, cord, fine, frameAt, keel, L, light, type Look, orb, placed, type Site, T, tint, type Vec3 } from "./midnight-kit";
import type { Frame } from "./stairwell-kit";

/** The doll's house, its long west side missing: kitchen and parlour below, nursery and bedroom above, and a roof over it all. The folding stair is in `midnight-west-moves.ts`. */

const { sin, cos, PI, max } = Math;
const { x0, x1, z0, z1, ground, upper, roof, mid, stair } = HOME;
const ROSE = [tint(L.rose, 0.94), tint(L.rose, 0.8)];
const KITCHEN = [T.sugar, tint(T.mint, 1.25)];
const NURSERY = [tint(T.paperBlue, 0.95), tint(T.paperBlue, 0.8)];
const BEDROOM = [tint(L.lilac, 0.9), tint(L.lilac, 0.75)];

/** One face of a wall in striped paper over a dado, with a moulding at its top; x runs along it, and z out of it. */
function papered(m: PaintMesh, f: Frame, long: number, low: number, high: number, paper: readonly Look[], dado: boolean): void {
  const n = max(1, Math.round(long / 0.5));
  const looks = paper.map((look) => ({ ...look, id: m.freshId() }));
  const from = dado ? low + 1.05 : low;
  for (let i = 0; i < n; i++) {
    const [a, b] = [-long / 2 + (i * long) / n, -long / 2 + ((i + 1) * long) / n];
    f.sheet([[a, from, 0], [b, from, 0], [b, high, 0], [a, high, 0]], [0, 0, 1], looks[i % 2]!);
    // A small flower on every other stripe.
    if (i % 2) for (let y = from + 0.55 + (i % 4) * 0.2; y < high - 0.4; y += 1.1) f.sheet([[(a + b) / 2 - 0.09, y, 0.012], [(a + b) / 2, y - 0.12, 0.012], [(a + b) / 2 + 0.09, y, 0.012], [(a + b) / 2, y + 0.12, 0.012]], [0, 0, 1], paper[0]!.color[0] > 0.5 ? T.candy : T.sugar);
  }
  if (dado) {
    f.sheet([[-long / 2, low, 0], [long / 2, low, 0], [long / 2, low + 1, 0], [-long / 2, low + 1, 0]], [0, 0, 1], T.sugar);
    f.box(0, low + 0.98, 0.03, long, 0.1, 0.09, T.sugar);
    f.box(0, low, 0.03, long, 0.22, 0.08, T.sugar);
  }
  f.box(0, high - 0.16, 0.05, long, 0.16, 0.12, T.sugar);
}
/** A wall of the plan with a paper on each side. */
function wall(m: PaintMesh, ax: number, az: number, bx: number, bz: number, low: number, high: number, front: readonly Look[], back: readonly Look[]): void {
  const long = Math.hypot(bx - ax, bz - az);
  const turn = Math.atan2(az - bz, bx - ax);
  const [x, z] = [(ax + bx) / 2, (az + bz) / 2];
  const core = frameAt(m, x, 0, z, turn);
  core.box(0, low, 0, long, high - low, 0.34, T.sugar);
  const dado = high - low > 3 && low < 8;
  papered(m, frameAt(m, x + sin(turn) * 0.19, 0, z + cos(turn) * 0.19, turn), long, low, high, front, dado);
  papered(m, frameAt(m, x - sin(turn) * 0.19, 0, z - cos(turn) * 0.19, turn + PI), long, low, high, back, dado);
}
const OUT = [T.sugar, tint(T.sugar, 0.86)];

function shell(site: Site): void {
  const { mesh: m } = site;
  const [LOW, UP] = [upper - 0.25, roof];
  // Below: each with its face to +z (or +x) first.
  const kitchen = (ax: number, bx: number, low: number, high: number): void => wall(m, ax, z0, bx, z0, low, high, KITCHEN, OUT);
  kitchen(x0, 99.6, ground, LOW); kitchen(102.4, x1, ground, LOW); kitchen(99.6, 102.4, 5, LOW);
  const between = (ax: number, bx: number, low: number): void => wall(m, ax, mid, bx, mid, low, LOW, ROSE, KITCHEN);
  between(x0, 96.1, ground); between(97.1, 98.6, ground); between(101.4, 103.1, ground); between(104.1, x1, ground);
  between(98.6, 101.4, 5); between(96.1, 97.1, ground + HOLE_HIGH); between(103.1, 104.1, ground + HOLE_HIGH);
  wall(m, x1, z0, x1, mid, ground, LOW, OUT, KITCHEN); wall(m, x1, mid, x1, z1, ground, LOW, OUT, ROSE);
  wall(m, x0, z1, x1, z1, ground, LOW, OUT, ROSE); wall(m, stair, mid, stair, -61, ground, LOW, ROSE, ROSE);
  // Above.
  wall(m, x0, z0, x1, z0, upper, UP, NURSERY, OUT); wall(m, x1, z0, x1, mid, upper, UP, OUT, NURSERY); wall(m, x1, mid, x1, z1, upper, UP, OUT, BEDROOM);
  wall(m, x0, mid, 98, mid, upper, UP, BEDROOM, NURSERY); wall(m, 100.8, mid, stair, mid, upper, UP, BEDROOM, NURSERY); wall(m, 98, mid, 100.8, mid, 10.4, UP, BEDROOM, NURSERY);
  wall(m, x0, z1, 98.6, z1, upper, UP, OUT, BEDROOM); wall(m, 101.4, z1, x1, z1, upper, UP, OUT, BEDROOM); wall(m, 98.6, z1, 101.4, z1, 10.6, UP, OUT, BEDROOM);

  // Mouse holes: a round top of dark, and a worn edge.
  for (const { x } of MOUSEHOLES) for (const s of [-1, 1]) {
    const f = frameAt(m, x, ground, mid + s * 0.2, s > 0 ? 0 : PI);
    const p = (a: number, r: number): Vec3 => [cos(a) * r, 0.6 + sin(a) * r * 1.05, 0.03];
    for (let i = 0; i < 9; i++) f.bar(p((i * PI) / 9, 0.55), p(((i + 1) * PI) / 9, 0.55), 0.06, T.umber, 5);
    for (const side of [-1, 1]) f.bar([side * 0.55, 0, 0.03], [side * 0.55, 0.62, 0.03], 0.06, T.umber, 5);
  }
  // Frames of the doors.
  for (const [x, z, w, y, h] of [[101, z0, 2.8, ground, 3], [100, mid, 2.8, ground, 3], [99.4, mid, 2.8, upper, 2.8], [100, z1, 2.8, upper, 3]] as const) {
    const f = frameAt(m, x, y, z, 0);
    for (const s of [-1, 1]) f.box(s * (w / 2 + 0.02), 0, 0, 0.26, h, 0.62, T.candy, { bevel: 0.04 });
    f.box(0, h - 0.04, 0, w + 0.6, 0.26, 0.7, T.candy, { bevel: 0.05 });
  }
  // The cut edge: what is left where the long side has been taken off, with its hinges.
  for (const y of [ground - 0.34, LOW - 0.04, roof - 0.02]) m.box(x0 + 0.04, y, (z0 + z1) / 2, 0.24, y > 8 ? 0.3 : 0.36, z1 - z0 + 0.3, T.candy, "");
  for (const z of [z0, mid, z1]) m.box(x0 + 0.05, ground, z, 0.3, roof - ground, 0.4, T.candy, "");
  for (const y of [3.4, 6, 9, 10.8]) for (const z of [z0, z1]) placed(m, new Matrix4().setPosition(x0 - 0.14, y, z), (p) => p.lathe(0, 0, 0, [[0.1, 0], [0.13, 0.05], [0.13, 0.5], [0.1, 0.55]], L.brass, 8));
}

function floors(site: Site): void {
  const { mesh: m } = site;
  const area = (a: number, b: number, c: number, d: number): { x: number; z: number; hw: number; hd: number } => ({ x: (a + b) / 2, z: (c + d) / 2, hw: (b - a) / 2, hd: (d - c) / 2 });
  checks(m, area(x0, x1, z0, mid), ground, [T.sugar, tint(L.navy, 1.7)], 1);
  boards(site, area(x0, x1, mid, z1), ground, [T.honey, T.amberwood, tint(T.honey, 0.84)], { along: "z", each: 0.8 });
  keel(m, area(x0, x1, z0, z1), ground, T.umber, T.candy, 1.2);
  // The upper floor, open where the stair comes up.
  boards(site, area(x0, stair, z0, z1), upper, [T.honey, tint(T.honey, 0.86), T.amberwood], { along: "z", each: 0.8 });
  boards(site, area(stair, x1, z0, -73.4), upper, [T.honey, T.amberwood], { along: "z", each: 0.8, joints: false });
  m.box((x0 + stair) / 2, upper - 0.34, (z0 + z1) / 2, stair - x0 - 0.1, 0.08, z1 - z0 - 0.2, tint(T.sugar, 0.86), "");
  for (let i = 0; i < 9; i++) m.box((x0 + stair) / 2, upper - 0.56, z0 + 2 + i * 3.2, stair - x0 - 0.2, 0.24, 0.24, T.sugar, "");
  // The banister over the well of the stair.
  for (let z = mid + 0.4; z < z1 - 0.2; z += 0.5) m.lathe(stair, upper, z, [[0.07, 0], [0.04, 0.3], [0.07, 0.55], [0.04, 0.9]], fine(T.sugar), 6);
  m.box(stair, upper + 0.9, (mid + z1) / 2, 0.16, 0.1, z1 - mid, T.candy, "");
  // Rugs.
  for (const [x, z, w, d, y, a, b] of [[100.6, -66.4, 3, 4.4, ground, L.crimson, T.tape], [101, -80, 2.4, 3, ground, T.candy, T.sugar], [101, -80.6, 3, 2.2, upper, L.moss, T.sugar], [99.6, -65.4, 2.2, 4, upper, L.violet, L.lilac]] as const) {
    for (const [k, look] of [[1, a], [0.86, b], [0.78, a], [0.4, b], [0.32, a]] as const) m.box(x, y + 0.004 + (1 - k) * 0.014, z, w * 2 * k * 0.7, 0.012, d * 2 * k * 0.7, look);
  }
}

/** Slates over both rooms, a chimney that smokes stars, and gables. Under it one still sees the night through the open side. */
function top(site: Site): void {
  const { mesh: m } = site;
  const [ridge, peak, over] = [(x0 + x1) / 2, roof + 5.2, 0.7];
  const rows = 9;
  const looks = [L.slate, tint(L.slate, 1.25), tint(L.navy, 1.5)].map((look) => ({ ...look, id: m.freshId() }));
  for (const s of [-1, 1]) for (let r = 0; r < rows; r++) {
    const p = (k: number): readonly [number, number] => [ridge + s * (1 - k) * ((x1 - x0) / 2 + over), roof - 0.4 + (peak - roof + 0.4) * k];
    const [[ax, ay], [bx, by]] = [p(r / rows), p((r + 1) / rows)];
    const n = 15;
    for (let i = 0; i < n; i++) {
      const [a, b] = [z0 - over + ((z1 - z0 + over * 2) * i) / n, z0 - over + ((z1 - z0 + over * 2) * (i + 1)) / n];
      m.twoSided([ax, ay + 0.1, a], [ax, ay + 0.1, b], [bx, by, b], [bx, by, a], looks[(i * 2 + r) % 3]!);
    }
  }
  m.box(ridge, peak - 0.1, (z0 + z1) / 2, 0.4, 0.3, z1 - z0 + 1.6, T.candy, "");
  for (const z of [z0, z1]) {
    for (const s of [-1, 1]) {
      const [a, b, c]: Vec3[] = [[x0, roof, z + s * 0.05], [x1, roof, z + s * 0.05], [ridge, peak - 0.3, z + s * 0.05]];
      const n: Vec3 = [0, 0, s];
      if (s > 0) m.tri(a!, b!, c!, n, n, n, L.rose);
      else m.tri(b!, a!, c!, n, n, n, L.rose);
    }
    const f = frameAt(m, ridge, roof + 1.7, z, 0);
    for (const s of [-1, 1]) {
      placed(m, new Matrix4().makeRotationX(PI / 2).setPosition(ridge, roof + 1.8, z + s * 0.1), (p) => p.lathe(0, 0, 0, [[0, -0.04], [0.86, -0.04], [0.86, 0.04], [0, 0.04]], { ...fine(T.tape), glow: 0.9 }, 16));
      for (const [a, b] of [[[-0.9, 0.1], [0.9, 0.1]], [[0, -0.8], [0, 1]]] as const) f.bar([a[0], a[1], s * 0.18], [b[0], b[1], s * 0.18], 0.06, T.candy, 4);
    }
    // Bargeboards like icing.
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
      const [u, v] = [i / 9, (i + 1) / 9].map((k): Vec3 => [ridge + s * (1 - k) * 7.8, roof - 0.5 + (peak - roof + 0.4) * k, z + (z === z0 ? -0.74 : 0.74)]) as [Vec3, Vec3];
      m.bar(u, v, 0.11, T.sugar, 4);
      orb(m, (u[0] + v[0]) / 2, (u[1] + v[1]) / 2 - 0.26, u[2], 0.17, T.sugar, 6);
    }
  }
  m.box(105.6, roof + 1, -83, 1.4, 5.8, 1.4, L.brick, "");
  m.box(105.6, roof + 6.8, -83, 1.8, 0.4, 1.8, T.sugar, "");
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]] as const) cord(m, x, roof, z);
}

/** Tin and wood in his own size: where the rules have a box, something stands that one knows from home. */
function rooms(site: Site): void {
  const { mesh: m } = site;
  const F = FURNITURE;
  // The table, round and laid for four; one chair lies on its back.
  m.lathe(F.table.x, ground, F.table.z, [[0.5, 0], [0.5, 0.08], [0.14, 0.2], [0.18, 0.5], [0.12, 0.82], [1.28, 0.9], [1.34, 0.96], [1.28, 1], [0, 1]], fine(T.candy), 18);
  around(4, (a, i) => {
    const [x, z] = [F.table.x + sin(a) * 0.86, F.table.z + cos(a) * 0.86];
    m.lathe(x, ground + 1, z, [[0.2, 0], [0.24, 0.03], [0, 0.04]], fine(T.sugar), 10);
    m.lathe(x, ground + 1.03, z, [[0.07, 0], [0.12, 0.14], [0.1, 0.15], [0, 0.08]], fine(i % 2 ? T.mint : T.paperBlue), 9);
  });
  m.lathe(F.table.x, ground + 1, F.table.z, [[0.16, 0], [0.27, 0.12], [0.25, 0.3], [0.1, 0.4], [0.06, 0.44], [0.04, 0.5], [0, 0.52]], fine(T.mint), 12);
  m.wire([[F.table.x + 0.24, ground + 1.18, F.table.z], [F.table.x + 0.42, ground + 1.24, F.table.z], [F.table.x + 0.5, ground + 1.4, F.table.z]], 0.045, T.mint, 5);
  const chair = (place: Matrix4, look: Look): void => placed(m, place, (p) => {
    const f = frameAt(p, 0, 0, 0, 0);
    for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) f.bar([x, 0, z], [x, 0.62, z], 0.045, look, 5);
    f.box(0, 0.6, 0, 0.78, 0.09, 0.74, look, { bevel: 0.02 });
    for (const x of [-0.32, 0, 0.32]) f.bar([x, 0.66, -0.34], [x, 1.5, -0.42], 0.045, look, 5);
    f.box(0, 1.42, -0.42, 0.82, 0.24, 0.07, look, { bevel: 0.02 });
  });
  chair(new Matrix4().makeRotationY(1.7).setPosition(102.8, ground, -81.2), T.sugar);
  chair(new Matrix4().makeRotationY(0.5).multiply(new Matrix4().makeRotationX(-PI / 2)).setPosition(97.9, ground + 0.42, -78), T.sugar);
  // The stove, a dresser of plates.
  const s = frameAt(m, F.stove.x, ground, F.stove.z, -PI / 2);
  s.box(0, 0, 0, 2.5, 1.5, 2, L.iron, { bevel: 0.06 });
  s.box(0, 1.5, 0, 2.6, 0.12, 2.1, L.brass, { bevel: 0.03 });
  s.box(-0.5, 0.3, 1.02, 0.9, 0.7, 0.06, { color: [1, 0.42, 0.14], glow: 0.8 });
  for (let i = 0; i < 4; i++) s.box(-0.5, 0.36 + i * 0.17, 1.07, 0.96, 0.05, 0.04, L.iron);
  s.box(0.65, 0.3, 1.02, 0.8, 0.9, 0.06, L.steel);
  for (const x of [-0.6, 0.6]) m.lathe(...s.at(x, 1.62, 0), [[0.3, 0], [0.34, 0.1], [0.34, 0.42], [0.3, 0.46], [0, 0.48]], x < 0 ? L.brass : fine(T.candy), 12);
  s.bar([0.8, 1.6, -0.7], [0.8, 5.3, -0.7], 0.18, L.iron, 8);
  light(site, 105.9, 3, -86, "#ff9a58", 1.2, 6);
  const d = frameAt(m, F.dresser.x, ground, F.dresser.z, PI / 2);
  d.box(0, 0, 0, 3.1, 1.1, 1.3, T.mint, { bevel: 0.05 });
  d.box(0, 1.1, -0.35, 3.1, 1.9, 0.5, tint(T.mint, 0.8));
  for (const y of [1.12, 1.95, 2.8]) d.box(0, y, -0.02, 3.2, 0.08, 0.5, T.mint);
  for (let i = 0; i < 6; i++) placed(m, new Matrix4().makeRotationY(PI / 2).multiply(new Matrix4().makeRotationX(PI / 2 - 0.2)).setPosition(...d.at(-1.25 + i * 0.5, i % 2 ? 2.35 : 1.5, 0.02)), (p) => p.lathe(0, 0, 0, [[0, 0], [0.16, 0.01], [0.27, 0.05], [0.28, 0.03], [0, -0.01]], fine(i % 3 ? T.sugar : T.paperBlue), 12));
  for (const x of [-0.8, 0.8]) d.box(x, 0.14, 0.67, 1.2, 0.8, 0.05, tint(T.mint, 1.2));

  // The parlour: sofa, a clock that stands at ten, the chest.
  const sofa = frameAt(m, F.sofa.x, ground, F.sofa.z, PI / 2);
  sofa.box(0, 0.1, 0, 3.4, 0.45, 1.5, L.crimson, { bevel: 0.08 });
  sofa.box(0, 0.4, -0.62, 3.4, 1.15, 0.36, L.crimson, { bevel: 0.1 });
  for (const x of [-1, 1]) sofa.box(x * 1.6, 0.1, 0, 0.4, 0.85, 1.6, L.scarlet, { bevel: 0.12 });
  for (const x of [-0.72, 0.72]) sofa.box(x, 0.54, 0.08, 1.36, 0.2, 1.2, L.scarlet, { bevel: 0.08 });
  const c = frameAt(m, F.clock.x, ground, F.clock.z, 0);
  c.box(0, 0, 0, 1.2, 0.5, 1.1, T.umber, { bevel: 0.05 });
  c.box(0, 0.5, 0, 0.84, 1.6, 0.8, T.amberwood);
  c.box(0, 2.1, 0, 1.14, 0.9, 1, T.umber, { bevel: 0.05 });
  c.sheet([[-0.26, 0.7, 0.41], [0.26, 0.7, 0.41], [0.26, 1.95, 0.41], [-0.26, 1.95, 0.41]], [0, 0, 1], L.ink);
  c.bar([0, 1.95, 0.44], [0.1, 1, 0.44], 0.02, L.brass, 4);
  placed(m, new Matrix4().makeRotationX(PI / 2).setPosition(F.clock.x, ground + 2.55, F.clock.z + 0.5), (p) => p.lathe(0, 0, 0, [[0, 0], [0.38, 0], [0.38, 0.04], [0, 0.05]], { ...fine(T.paper), glow: 0.4 }, 16));
  for (const [a, long] of [[0, 0.3], [-1.05, 0.2]] as const) c.bar([0, 2.55, 0.57], [sin(a) * long, 2.55 + cos(a) * long, 0.57], 0.022, L.ink, 4);
  const chest = frameAt(m, F.chest.x, ground, F.chest.z, PI / 2);
  chest.box(0, 0, 0, 1.9, 0.72, 1.4, T.amberwood, { bevel: 0.05 });
  chest.box(0, 0.74, 0, 1.94, 0.34, 1.44, T.umber, { bevel: 0.12 });
  for (const x of [-0.6, 0.6]) chest.box(x, 0, 0.02, 0.14, 1.1, 1.48, L.brass);
  const w = frameAt(m, F.wardrobe.x, ground, F.wardrobe.z, PI / 2);
  w.box(0, 0, 0, 2.7, 2.6, 1.5, T.umber, { bevel: 0.06 });
  for (const x of [-0.66, 0.66]) w.box(x, 0.2, 0.76, 1.15, 2.2, 0.06, T.amberwood, { bevel: 0.03 });
  w.box(0, 2.6, 0, 2.9, 0.16, 1.7, L.gilt, { bevel: 0.05 });
  // A framed picture of the house, in which the same picture hangs.
  const f = frameAt(m, 100, 5.1, mid + 0.3, 0);
  for (const [k, look] of [[1, L.gilt], [0.86, T.paperNight], [0.4, L.gilt], [0.32, T.paperNight]] as const) f.box(0, 0.7 - k * 0.7 + 0.1, 0.02 + (1 - k) * 0.03, 1.9 * k, 1.3 * k, 0.05, look);

  // Upstairs: three beds, a blanket on each, and under the third a pillow that makes a hump.
  for (const [i, { x, z }] of BEDS.entries()) {
    const b = frameAt(m, x, upper, z, 0);
    const quilt = [T.candy, T.mint, T.tape][i]!;
    b.box(0, 0.16, 0, 1.9, 0.3, 3.3, T.sugar, { bevel: 0.04 });
    b.box(0, 0, -1.66, 2, 1.7, 0.14, quilt, { bevel: 0.05 });
    b.box(0, 0, 1.66, 2, 0.95, 0.14, quilt, { bevel: 0.05 });
    b.box(0, 0.44, 0, 1.76, 0.22, 3.1, T.bone, { bevel: 0.08 });
    b.box(0, 0.62, -1.2, 1.2, 0.24, 0.6, T.sugar, { bevel: 0.1 });
    // Patches, like a quilt.
    for (let u = 0; u < 4; u++) for (let v = 0; v < 5; v++) b.box(-0.72 + u * 0.48, 0.62, -0.62 + v * 0.48, 0.46, 0.09 + (i === 2 && u > 0 && u < 3 && v > 0 && v < 4 ? 0.3 : 0), 0.46, (u + v) % 2 ? quilt : tint(T.sugar, 0.95), { bevel: 0.03 });
    for (const sx of [-1, 1]) orb(m, x + sx * 0.92, upper + 1.78, z - 1.66, 0.13, L.brass, 7);
  }
  // A mobile of moons over the nursery, a mirror and a stool in the bedroom.
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26;
    m.bar([101.2, 11, -80], [101.2 + sin(a) * 1.4, 10.8, -80 + cos(a) * 1.4], 0.025, L.brass, 4);
    m.bar([101.2 + sin(a) * 1.4, 10.8, -80 + cos(a) * 1.4], [101.2 + sin(a) * 1.4, 10.2 - (i % 2) * 0.4, -80 + cos(a) * 1.4], 0.012, T.string, 3);
    orb(m, 101.2 + sin(a) * 1.4, 10.05 - (i % 2) * 0.4, -80 + cos(a) * 1.4, 0.17, { ...fine(T.tape), glow: 0.7 }, 7);
  }
  const mirror = frameAt(m, 104.9, upper, -73.9, 0);
  mirror.box(0, 0.3, 0, 1.1, 1.9, 0.12, L.gilt, { bevel: 0.05 });
  mirror.sheet([[-0.44, 0.42, 0.08], [0.44, 0.42, 0.08], [0.44, 2.08, 0.08], [-0.44, 2.08, 0.08]], [0, 0, 1], { ...L.glass, glow: 0.3 });
  // Shades: warm over the table and the parlour, blue up in the nursery.
  for (const [x, y, z, look, colour, power, r] of [
    [101.4, 5.1, -80.8, T.tape, "#ffcf8a", 1.7, 10], [100.4, 5.1, -66.6, T.candy, "#ffb27a", 1.7, 11], [107.3, 5.8, -62, T.tape, "#ffd9a0", 1.4, 8],
    [101.2, 9.8, -80.6, T.paperBlue, "#a9c4ff", 1.6, 10], [99.8, 9.9, -66, T.candy, "#ffb8a0", 1.5, 11], [107.2, 9.8, -76, T.tape, "#ffd9a0", 1.2, 7],
  ] as const) {
    light(site, x, y, z, colour, power, r);
    m.lathe(x, y - 0.05, z, [[0.62, 0], [0.56, 0.1], [0.24, 0.52], [0.2, 0.52], [0, 0.6]], { ...fine(look), glow: 0.55 }, 12);
    m.lathe(x, y - 0.12, z, [[0.63, 0], [0.66, 0.05], [0.62, 0.1]], fine(T.sugar), 12);
    m.bar([x, y + 0.5, z], [x, y > 8 ? roof + 1 : upper - 0.3, z], 0.025, L.ink, 4);
  }
}

export function buildHouse(site: Site): void {
  for (const put of [floors, shell, top, rooms]) put(site);
}
/** One step of the folding stair, its back edge at zero; laid flat it is a piece of a slide. */
export function tread(m: PaintMesh, deep: number, rise: number): void {
  m.box(0, -0.1, deep / 2, STAIR.hw * 2 - 0.1, 0.1, deep, T.honey, "");
  m.box(0, -rise, 0.03, STAIR.hw * 2 - 0.1, rise, 0.06, T.candy, "");
  m.box(0, 0.001, deep / 2, 1.7, 0.012, deep, L.crimson, "");
}
