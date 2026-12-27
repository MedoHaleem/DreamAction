import { CRANE, DECK, FIRE_DOOR, FRONT, HOLES, LAST, LEANS, SALOON, TWIN, WHEELS } from "../../../src/levels/places/train-line";
import { FINE_STROKES, LONG_STROKES, type Look, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Glim, glim, type Shade } from "../mood";
import { type Brush, curl, deco, type Flat, INK, look, shine } from "./train-brush";
import { bellows, CAR, carpet, ceiling, endWall, gangway, inner, inside, type Opening, outer, outside, plankFloor, SIDES, spread, underframe, windowAt } from "./train-cars";
import { bottle, bracket, crate, panel, suitcase, trunk } from "./train-furniture";
import { COLD, shadesOf } from "./train-dark";

/** The front half of the dark twin, which comes back on fire: the smoking saloon, the crane on its deck, a car that has left the rails, and the last buffers. */

const { saloon, deck, leaning, last, house } = FRONT;
/** What fire has left of wood, and what is still at work in it. */
export const CHAR = {
  wood: look("#33262f", 6, { map: LONG_STROKES }), woodDeep: look("#241b27", 6), woodLight: look("#54403f", 6, { map: FINE_STROKES }), ash: look("#6d6474", 2, { map: FINE_STROKES }),
  glow: shine("#ff6a2c", 1.25), glowDeep: shine("#a92a1c", 0.95), smoulder: shine("#6a1a1c", 0.75),
  steel: look("#4b4a63", 8, { map: FINE_STROKES }), steelLight: look("#76748f", 8, { map: FINE_STROKES }), brass: look("#b98a45", 0, { map: FINE_STROKES }), rust: look("#7a4634", 8, { map: FINE_STROKES }),
} as const;
const FIRE = "#ff7c3a";
/** Windows with fire behind them. */
const burning = (i: number): Look => ((i * 5) % 7 < 4 ? INK.fire : (i * 5) % 7 < 6 ? INK.fireDeep : INK.night);

/** An uneven edge of charred wood along a line of the frame's own x: splinters of every height, and here and there one on whose tip it still glows. */
export function charred(b: Brush, long: number, high: number, seed: number, deep = 0.08): void {
  const n = Math.max(3, Math.round(long / 0.2));
  for (let i = 0; i < n; i++) {
    const [x, w] = [-long / 2 + ((i + 0.5) * long) / n, long / n];
    const h = high * (0.2 + 0.8 * Math.abs(Math.sin(i * 2.7 + seed) * Math.cos(i * 1.3 + seed * 2)));
    const [l, r] = [h * (0.55 + 0.45 * Math.abs(Math.sin(i * 5.3 + seed))), h * (0.55 + 0.45 * Math.abs(Math.sin((i + 1) * 5.3 + seed)))];
    const outline: Flat[] = [[x - w / 2, 0], [x + w / 2, 0], [x + w / 2, r], [x + w * 0.1, h], [x - w / 2, l]];
    b.prism(outline, -deep / 2, deep / 2, i % 3 ? CHAR.wood : CHAR.woodLight, true, true);
    if (i % 5 === 2 || i % 7 === 0) b.band([[x - w * 0.42, l - 0.01], [x + w * 0.1, h - 0.01], [x + w * 0.42, r - 0.01]], 0.022, i % 2 ? CHAR.glow : CHAR.glowDeep, deep / 2 + 0.006);
  }
}
/** Cracks in which it still glows, over a field of the frame's x and y. */
export function embers(b: Brush, w: number, h: number, count: number, seed: number): void {
  for (let i = 0; i < count; i++) {
    const [x, y] = [(((i * 0.618 + seed * 0.37) % 1) - 0.5) * w, (((i * 0.382 + seed * 0.71) % 1) - 0.5) * h];
    const [a, l] = [i * 2.4 + seed, 0.12 + 0.16 * ((i * 0.27) % 1)];
    b.band([[x - Math.cos(a) * l, y - Math.sin(a) * l], [x + 0.04, y + 0.03], [x + Math.cos(a + 0.5) * l, y + Math.sin(a + 0.5) * l]], 0.03, i % 3 ? CHAR.glowDeep : CHAR.glow, 0.012);
  }
}

// ---------- The smoking saloon ----------

const [GREEN, GREEN_DEEP, OXBLOOD, OXBLOOD_LIGHT] = [look("#2f4a4a", 2), look("#223638", 2), look("#6e2f34", 0, { map: FINE_STROKES }), look("#8f4540", 0, { map: FINE_STROKES })];
/** A deep chair, buttoned, one metre each way and as high as the rules have it. */
function armchair(b: Brush, seed: number): void {
  b.slab(0, 0.1, 0, 0.94, 0.34, 0.9, 0.05, OXBLOOD, OXBLOOD_LIGHT);
  b.slab(0, 0.42, 0.06, 0.6, 0.14, 0.72, 0.05, OXBLOOD_LIGHT);
  b.slab(0, 0.42, -0.36, 0.86, 0.63, 0.22, 0.07, OXBLOOD, OXBLOOD_LIGHT);
  for (const s of SIDES) {
    b.slab(s * 0.39, 0.42, 0.04, 0.2, 0.24, 0.84, 0.06, OXBLOOD, OXBLOOD_LIGHT);
    for (const z of [-0.38, 0.38]) b.lathe(s * 0.4, 0, z, [[0.05, 0], [0.035, 0.1]], INK.brass, 6);
  }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) b.lathe(-0.22 + i * 0.22, 0.68 + j * 0.2, -0.25, [[0, -0.02], [0.025, 0], [0, 0.02]], INK.brass, 5);
  // One arm has caught fire, or a newspaper lies where its reader left it.
  if (seed % 2) embers(b.in({ x: 0.39, y: 0.67, z: 0.04, nod: -Math.PI / 2 }), 0.16, 0.7, 7, seed);
  else b.in({ x: 0.04, y: 0.57, z: 0.1, turn: 0.4 }).box(0, 0, 0, 0.42, 0.014, 0.3, COLD.letter);
}
function smokingSaloon(b: Brush): void {
  const [z0, z1] = saloon;
  const windows = spread(z0 + 0.6, z1 - 0.6, 9).map((z) => windowAt(z, 0.62));
  const door: Opening = { ...FIRE_DOOR, low: -1, high: 2.7 };
  for (const side of SIDES) {
    const openings = side > 0 ? [...windows.filter(({ z }) => Math.abs(z - door.z) > door.half + 0.8), door].sort((p, q) => p.z - q.z) : windows;
    outside(b, { side, z0, z1, openings }, burning, COLD.hull);
    inside(b, { side, z0, z1, openings }, { drapes: false, lamps: false, paper: GREEN, dress: { base: INK.woodDeep, field: CHAR.woodDeep, rim: INK.wood, foot: CHAR.woodDeep } });
    // The fire has come through here and there: holes in the paper with glowing rims, smoke stains above.
    for (const z of [181, 191.4, 196.4]) {
      const f = inner(b, side, z + side * 0.7, 1.9).in({ z: 0.02 });
      const edge: Flat[] = Array.from({ length: 12 }, (_, i) => [Math.cos((i / 12) * Math.PI * 2) * (0.34 + 0.1 * Math.sin(i * 2.3 + z)), Math.sin((i / 12) * Math.PI * 2) * (0.5 + 0.12 * Math.cos(i * 3.1 + z))]);
      f.prism(edge, 0, 0.01, CHAR.woodDeep);
      f.band(edge, 0.05, CHAR.glow, 0.016, true);
    }
  }
  // The door he leaps through: pushed back, and its lintel scorched.
  const leaf = outer(b, 1, door.z - 3).in({ z: 0.16 });
  leaf.box(0, -0.25, 0, 2.8, 3, 0.08, COLD.hull);
  deco(leaf.in({ x: -0.66, y: 1.25, z: 0.04 }), 1, 2.4, INK.gilt, 1);
  deco(leaf.in({ x: 0.66, y: 1.25, z: 0.04 }), 1, 2.4, INK.gilt, 1);
  b.box(CAR.out + 0.16, 2.8, door.z - 1.4, 0.1, 0.09, 6, INK.iron);
  charred(outer(b, 1, door.z, 2.7).in({ z: 0.05 }), 2.8, 0.3, 3);
  endWall(b, z1, -1, true);
  endWall(b, z1, 1, false);
  endWall(b, z0, 1, true, false);
  endWall(b, z0, -1, false, false);
  plankFloor(b, z0, z1, CAR.in, INK.woodDeep, INK.wood);
  carpet(b, z0 + 0.5, z1 - 0.4, 2.1, look("#4a2630", 0, { map: LONG_STROKES }), INK.giltDark);
  ceiling(b, z0, z1, spread(z0, z1, 6), GREEN_DEEP, INK.wood, GREEN);
  roofOf(b, z0, z1);
  underframe(b, z0, z1);
  SALOON.chairs.forEach(([x, z], i) => armchair(b.in({ x: x - TWIN.x, z, turn: x < TWIN.x ? Math.PI / 2 + 0.2 * Math.sin(i * 3) : -Math.PI / 2 + 0.2 * Math.sin(i * 5) }), i));
  SALOON.tables.forEach(([x, z], i) => {
    const f = b.in({ x: x - TWIN.x, z, turn: i });
    f.lathe(0, 0, 0, [[0.26, 0], [0.24, 0.04], [0.05, 0.1], [0.05, 0.62], [0.12, 0.7], [0.45, 0.71], [0.45, 0.75], [0, 0.752]], INK.wood, 16);
    f.lathe(0.12, 0.75, 0.1, [[0.12, 0], [0.13, 0.03], [0.1, 0.04], [0.02, 0.02]], INK.brass, 10);
    f.bar([0.12, 0.79, 0.1], [0.24, 0.82, 0.14], 0.014, look("#8a5a3a"), 5);
    bottle(f.in({ x: -0.16, y: 0.75, z: -0.1 }), i + 2, 0.8);
  });
  // A bar against the end wall, bookshelves as flat as pictures, and stovepipes that go up through the ceiling. One of them may cough.
  const bar = b.in({ z: z0 + 0.42 });
  bar.slab(0, 0, 0, 5.4, 1.02, 0.5, 0.03, INK.woodDeep, INK.wood);
  bar.slab(0, 1.02, 0.02, 5.6, 0.07, 0.6, 0.02, INK.woodLight, INK.brass);
  for (let i = 0; i < 6; i++) panel(bar.in({ x: -2.25 + i * 0.9, y: 0.55, z: 0.255 }), 0.78, 0.74, OXBLOOD, INK.brass, 0.04);
  for (let i = 0; i < 13; i++) bottle(bar.in({ x: -2.4 + i * 0.4, y: 1.09, z: -0.1 + 0.07 * (i % 3) }), i, 0.95);
  bar.slab(0, 1.4, -0.24, 5.2, 0.05, 0.16, 0.01, INK.wood, INK.brass);
  for (let i = 0; i < 16; i++) bottle(bar.in({ x: -2.4 + i * 0.32, y: 1.45, z: -0.22 }), i * 3 + 1, 0.8);
  for (const s of SIDES) for (const z of [184.2, 190]) {
    if (s > 0 && z < 188) continue;
    const f = inner(b, s, z, 0.95);
    for (let j = 0; j < 4; j++) {
      f.box(0, j * 0.38, 0.1, 1.5, 0.03, 0.2, INK.wood, "n");
      for (let i = 0; i < 15; i++) if ((i * 7 + j) % 11) f.in({ x: -0.68 + i * 0.097, y: j * 0.38 + 0.03, z: 0.09, roll: i % 6 === 5 ? 0.16 : 0 }).box(0, 0, 0, 0.075, 0.24 + 0.05 * ((i * 3 + j) % 3), 0.15, [OXBLOOD, GREEN, INK.leather, INK.velvetDeep][(i + j) % 4]!, "nb");
    }
    for (const x of [-0.76, 0.76]) f.box(x, -0.05, 0.11, 0.05, 1.62, 0.22, INK.woodDeep, "n");
  }
  for (const [x, z] of [[3.55, 194.2], [-3.6, 186.2]] as const) {
    b.lathe(x, 0, z, [[0.3, 0], [0.34, 0.1], [0.34, 0.62], [0.22, 0.76], [0.13, 0.84], [0.13, CAR.ceiling]], INK.ironDeep, 12);
    for (const y of [1.4, 2.3]) b.lathe(x, y, z, [[0.13, 0], [0.16, 0.02], [0.16, 0.07], [0.13, 0.09]], INK.iron, 12);
    b.box(x - Math.sign(x) * 0.33, 0.24, z, 0.05, 0.24, 0.26, CHAR.glow);
  }
}
/** The roof of a car on which nobody walks, burnt through in places. */
function roofOf(b: Brush, z0: number, z1: number): void {
  const [x, y, e, s] = [CAR.in, CAR.roof, CAR.eaves, CAR.slope];
  const n = Math.round((z1 - z0) / 1.6);
  for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) {
    if ((i * 5 + k * 3) % 13 === 4) continue;
    const [za, zb, xa, xb] = [z0 + (i * (z1 - z0)) / n, z0 + ((i + 1) * (z1 - z0)) / n, -x + (k * 2 * x) / 5, -x + ((k + 1) * 2 * x) / 5];
    b.quad([xa, y, zb], [xb, y, zb], [xb, y, za], [xa, y, za], (i + k) % 3 ? CHAR.wood : CHAR.woodDeep);
  }
  b.quad([-x, y - 0.06, z1], [x, y - 0.06, z1], [x, y - 0.06, z0], [-x, y - 0.06, z0], CHAR.smoulder);
  for (const side of SIDES) {
    const quad = (a: Vec3, c: Vec3, d: Vec3, f: Vec3, one: Look): void => (side > 0 ? b.quad(a, c, d, f, one) : b.quad(f, d, c, a, one));
    quad([side * x, y, z1], [side * e, s, z1], [side * e, s, z0], [side * x, y, z0], CHAR.woodLight);
    quad([side * e, s, z1], [side * e, CAR.fascia, z1], [side * e, CAR.fascia, z0], [side * e, s, z0], CHAR.wood);
    quad([side * e, CAR.fascia, z1], [side * CAR.out, CAR.fascia, z1], [side * CAR.out, CAR.fascia, z0], [side * e, CAR.fascia, z0], CHAR.woodDeep);
  }
  embers(b.in({ y: y + 0.004, z: (z0 + z1) / 2, nod: -Math.PI / 2 }), x * 1.8, z1 - z0 - 1, 60, z0);
}

// ---------- The deck of the crane ----------

const rivets = (f: Brush, w: number, h: number, step = 0.4): void => {
  for (let i = 0; i <= Math.round(w / step); i++) for (const y of [-h / 2, h / 2]) f.in({ x: -w / 2 + (i * w) / Math.round(w / step), y, nod: Math.PI / 2 }).lathe(0, 0, 0, [[0.035, 0], [0.024, 0.02], [0, 0.026]], CHAR.steelLight, 5);
};
function craneDeck(b: Brush): void {
  const [z0, z1] = deck;
  const zc = (z0 + z1) / 2;
  plankFloor(b, z0, z1, CAR.in, INK.planksDeep, CHAR.woodLight);
  for (const s of SIDES) {
    b.box(s * 4.1, CAR.sill, zc, 0.24, 0.62, z1 - z0, CHAR.steel);
    b.box(s * 4.1, 0.28, zc, 0.32, 0.06, z1 - z0, CHAR.steelLight);
    rivets(outer(b, s, zc, 0).in({ z: 0.02 }), z1 - z0 - 0.4, 0.4, 0.55);
    for (let i = 0; i < 6; i++) b.wire(Array.from({ length: 7 }, (_, k): Vec3 => [s * 4.12, 0.95 - 0.16 * Math.sin((k / 6) * Math.PI), z0 + 0.3 + (i + k / 6) * 2.3]), 0.025, CHAR.steelLight, 4);
    for (let i = 0; i <= 6; i++) b.bar([s * 4.12, 0.3, z0 + 0.3 + i * 2.3], [s * 4.12, 1, z0 + 0.3 + i * 2.3], 0.045, CHAR.steel, 6);
  }
  underframe(b, z0, z1);
  // Yellow stripes, worn: this is where a load comes down.
  for (let i = 0; i < 16; i++) b.in({ x: -3.75 + i * 0.5, y: 0.006, z: WHEELS.z + (i % 2 ? 1.75 : -1.75), turn: 0.8 }).box(0, 0, 0, 0.4, 0.008, 0.11, look("#a3834e"), "b");
  DECK.crates.forEach(([x, z], i) => {
    crate(b.in({ x: x - TWIN.x, z }), 1.2, 1.2, 1.2);
    if (i !== 1) embers(b.in({ x: x - TWIN.x, y: 0.6, z, turn: x < TWIN.x ? Math.PI / 2 : -Math.PI / 2 }).in({ z: 0.62 }), 0.9, 0.9, 9, i);
  });
  // Four legs beside the deck and the ring they carry: the crane stands over the car, not on it.
  const { r, y } = CRANE;
  for (const s of SIDES) for (const z of [205.9, 213.1]) {
    b.slab(s * 4.35, CAR.sill - 0.1, z, 0.5, 5, 0.6, 0.05, CHAR.steel, CHAR.steelLight);
    for (let i = 0; i < 5; i++) {
      const f = b.in({ x: s * 4.61, y: 0.3 + i * 0.95, z, turn: s * (Math.PI / 2) });
      for (const u of [-0.2, 0.2]) f.in({ x: u, nod: Math.PI / 2 }).lathe(0, 0, 0, [[0.04, 0], [0, 0.03]], CHAR.steelLight, 5);
    }
    bracket(b.in({ x: s * 4.2, y: y - 0.62, z }), 1.2, 1.1, -s as 1 | -1, CHAR.steel, 0.09);
    b.box(s * 4.35, y - 0.62, CRANE.z, 0.36, 0.3, 7.6, CHAR.steel);
  }
  for (const z of [205.9, 213.1]) b.box(0, y - 0.62, z, 8.8, 0.3, 0.36, CHAR.steel);
  const c = b.in({ z: CRANE.z });
  c.lathe(0, y - 0.42, 0, [[2.6, -0.2], [3.4, 0], [r - 0.1, 0.12], [r, 0.16], [r, 0.38], [r - 0.06, 0.42]], CHAR.steel, 36);
  // Its floor: plates in rings, a toothed track, and the hub.
  for (const [r0, r1, one] of [[0, 1.1, CHAR.steelLight], [1.1, 2.9, CHAR.steel], [2.9, 3.12, CHAR.brass], [3.12, r - 0.06, CHAR.steel]] as const) for (let i = 0; i < 24; i++) {
    const [a, d] = [(i / 24) * Math.PI * 2, ((i + 1) / 24) * Math.PI * 2];
    const at = (ang: number, rad: number): Vec3 => [Math.sin(ang) * rad, y, Math.cos(ang) * rad];
    c.quad(at(a, r1), at(d, r1), at(d, r0 || 0.001), at(a, r0 || 0.001), r1 < 3 && r0 > 1 && i % 2 ? CHAR.steelLight : one);
  }
  for (let i = 0; i < 48; i++) c.in({ turn: (i / 48) * Math.PI * 2 }).box(0, y, 3.01, 0.16, 0.02, 0.16, INK.ironDeep, "b");
  for (let i = 0; i < 32; i++) c.lathe(Math.sin((i / 16) * Math.PI) * (r - 0.25), y, Math.cos((i / 16) * Math.PI) * (r - 0.25), [[0.05, 0], [0.035, 0.018], [0, 0.022]], CHAR.steelLight, 6);
  // A low rim, broken where the stairs come up and where the jib will lead away.
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    if (Math.abs(Math.sin(a) * r) < 1.6 && Math.cos(a) > 0) continue;
    if (Math.abs(Math.cos(a) * r) < 1.6 && Math.sin(a) > 0) continue;
    c.in({ turn: a }).box(0, y, r - 0.04, 0.74, 0.1, 0.09, CHAR.brass, "b");
  }
  // The cab: levers, a gauge that has nothing left to say, a lamp.
  const cab = b.in({ x: CRANE.cab.x - TWIN.x, y, z: CRANE.cab.z, turn: 0.8 });
  cab.lathe(0, 0, 0, [[0.95, 0], [0.95, 1], [0.99, 1.02], [0.99, 1.1]], CHAR.steel, 14);
  for (let i = 0; i < 7; i++) cab.bar([Math.cos(i * 0.9) * 0.92, 1, Math.sin(i * 0.9) * 0.92], [Math.cos(i * 0.9) * 0.92, 2.05, Math.sin(i * 0.9) * 0.92], 0.035, CHAR.steelLight, 5);
  cab.lathe(0, 2.05, 0, [[1.06, 0], [1.06, 0.08], [0.4, 0.3], [0.12, 0.34], [0.12, 0.4], [0, 0.42]], CHAR.steel, 14);
  cab.lathe(0, 1.02, 0, [[0.9, 0], [0, 0.01]], INK.ironDeep, 14);
  for (const x of [-0.4, -0.15, 0.1]) {
    cab.bar([x, 1, 0.3], [x + 0.06, 1.6, 0.42 + x * 0.3], 0.02, INK.steel, 5);
    cab.lathe(x + 0.06, 1.58, 0.42 + x * 0.3, [[0, 0], [0.05, 0.03], [0, 0.08]], INK.brass, 7);
  }
  cab.in({ x: 0.5, y: 1.4, z: 0.2, nod: Math.PI / 2 }).lathe(0, 0, 0, [[0.16, 0], [0.16, 0.05], [0, 0.055]], INK.brass, 12);
  // The engine house: riveted iron with a passage through it, and in the walls the wheels that turn the crane.
  const [h0, h1] = [house[0], deck[1]];
  const hc = (h0 + h1) / 2;
  for (const s of SIDES) {
    b.box(s * 2.85, 0, hc, 2.5, CAR.roof - 0.14, h1 - h0, CHAR.steel, "b");
    const f = b.in({ x: s * 1.59, z: hc, turn: -s * (Math.PI / 2) });
    for (const [x, y0, r0] of [[-0.9, 1.5, 0.62], [0.55, 1.15, 0.85], [1.55, 2, 0.42]] as const) {
      const g = f.in({ x, y: y0, z: 0.01, nod: Math.PI / 2 });
      g.lathe(0, 0, 0, [[r0, 0], [r0, 0.06], [r0 * 0.82, 0.07], [r0 * 0.78, 0.03], [r0 * 0.25, 0.03], [r0 * 0.2, 0.1], [0, 0.11]], x > 0.5 && x < 1 ? CHAR.brass : CHAR.steelLight, 20);
      for (let i = 0; i < 16; i++) g.in({ turn: (i / 16) * Math.PI * 2 }).box(0, 0, r0 + 0.02, 0.09, 0.05, 0.08, CHAR.steelLight);
    }
    const o = outer(b, s, hc, 1.7);
    o.plate(-(h1 - h0) / 2, (h1 - h0) / 2, -2, 1.7, [], CHAR.steel, -0.09);
    rivets(o.in({ z: -0.08 }), h1 - h0 - 0.3, 3);
    decoWheel(o.in({ y: -0.1, z: -0.06 }));
  }
  for (const [z, way] of [[h0, -1], [h1, 1]] as const) {
    const f = b.in({ z: z + way * 0.01, turn: way > 0 ? 0 : Math.PI });
    f.plate(-4.1, 4.1, 0, CAR.roof - 0.12, [{ x0: -1.6, x1: 1.6, y0: -1, y1: 2.7 }], CHAR.steel);
    for (const s of SIDES) {
      rivets(f.in({ x: s * 2.85, y: 1.7 }), 2.2, 3);
      f.box(s * 1.68, 0, 0.04, 0.16, 2.7, 0.08, CHAR.brass, "n");
      if (way < 0) f.box(s * 2.85, 1.1, 0.03, 1.1, 0.8, 0.05, CHAR.glowDeep, "n");
      if (way < 0) for (let i = 0; i < 5; i++) f.box(s * 2.85 - 0.5 + i * 0.25, 1.06, 0.07, 0.06, 0.88, 0.05, INK.ironDeep, "n");
    }
    f.box(0, 2.7, 0.04, 3.52, 0.16, 0.08, CHAR.brass, "n");
  }
  b.quad([-1.6, 2.7, h0], [1.6, 2.7, h0], [1.6, 2.7, h1], [-1.6, 2.7, h1], CHAR.steel);
  b.box(0, CAR.roof - 0.12, (house[0] + house[1]) / 2, 8.2, 0.12, house[1] - house[0], CHAR.steelLight);
  // Up from its roof to the crane.
  for (let i = 0; i < 9; i++) {
    const k = (i + 0.5) / 9;
    b.box(0, CAR.roof + (y - CAR.roof) * k - 0.02, 218.3 - 4.2 * k, 2.4, 0.06, 0.4, i % 2 ? CHAR.steelLight : CHAR.steel);
  }
  for (const s of SIDES) {
    b.bar([s * 1.26, CAR.roof, 218.3], [s * 1.26, y, 214.1], 0.07, CHAR.steel, 5);
    b.bar([s * 1.26, CAR.roof + 0.95, 218.3], [s * 1.26, y + 0.95, 214.1], 0.035, CHAR.brass, 6);
    for (const k of [0, 0.5, 1]) b.bar([s * 1.26, CAR.roof + (y - CAR.roof) * k, 218.3 - 4.2 * k], [s * 1.26, CAR.roof + (y - CAR.roof) * k + 0.95, 218.3 - 4.2 * k], 0.035, CHAR.steel, 5);
  }
}
const decoWheel = (f: Brush): void => {
  for (const s of SIDES) f.band(curl(s * 0.9, 0, 0.7, 1.6, s > 0 ? 0 : Math.PI, s, 20), 0.07, CHAR.brass, 0.02);
};

// ---------- The leaning car ----------

export const SLOPE = Math.atan2(LEANS.low, CAR.in);
function leaningCar(b: Brush): void {
  const [z0, z1] = leaning;
  const [zc, long] = [(z0 + z1) / 2, z1 - z0];
  // Only its floor has gone over, with everything on it. Lanes are worn into it where things roll.
  const f = b.in({ roll: SLOPE });
  const wide = CAR.in / Math.cos(SLOPE);
  plankFloor(f, z0, z1, wide, INK.planksDeep, CHAR.woodLight);
  for (const z of LEANS.lanes) {
    for (const e of SIDES) f.box(0, 0.002, z + e * LEANS.hd, wide * 2 - 0.4, 0.012, 0.05, CHAR.woodDeep, "b");
    for (let i = 0; i < 7; i++) f.in({ x: -3 + i, y: 0.004, z: z + 0.5 * Math.sin(i * 2.2), turn: 0.2 * Math.sin(i) }).box(0, 0, 0, 0.7, 0.008, 0.05, CHAR.wood, "b");
  }
  for (const e of [z0, z1]) b.quad(...((e === z0 ? [[wide, 0.7, e], [-wide, -0.7, e], [-wide, -1, e], [wide, -1, e]] : [[-wide, -1, e], [wide, -1, e], [wide, 0.7, e], [-wide, -0.7, e]]).map(([x, y, z]) => [x!, y!, z! + (e === z0 ? -0.01 : 0.01)]) as unknown as [Vec3, Vec3, Vec3, Vec3]), CHAR.woodDeep);
  embers(f.in({ y: 0.012, z: zc, nod: -Math.PI / 2 }), 7, long - 2, 46, 5);
  // The high side stands, with fire in its windows. The low one has burnt down to the sill; ribs are left, and the night behind them.
  const openings = spread(z0 + 0.8, z1 - 0.8, 7).map((z) => windowAt(z, 0.62));
  outside(b, { side: 1, z0, z1, openings }, burning, COLD.hull);
  inside(b, { side: 1, z0, z1, openings }, { drapes: false, lamps: false, paper: CHAR.wood, dress: { base: CHAR.woodDeep, field: CHAR.wood, rim: CHAR.woodLight, foot: CHAR.woodDeep } });
  for (let i = 0; i < 5; i++) embers(inner(b, 1, 224 + i * 4, 1.9).in({ z: 0.03 }), 2.6, 1.6, 8, i);
  b.box(-4.1, -1, zc, 0.2, 1.4, long, COLD.hull);
  charred(b.in({ x: -4.1, y: 0.38, z: zc, turn: Math.PI / 2 }), long, 0.36, 2, 0.14);
  for (let i = 0; i <= 8; i++) {
    const z = z0 + 0.25 + (i * (long - 0.5)) / 8;
    b.wire([[-4.1, 0.2, z], [-4.16, 1.7, z], [-4.1, 2.7, z], [-3.86, 3.2, z]], 0.075, i % 2 ? CHAR.wood : CHAR.woodLight, 5);
    b.box(-4.13, 1.1 + 0.4 * Math.sin(i * 2), z, 0.17, 0.05, 0.17, CHAR.glow);
  }
  b.box(-4.02, 3.2, zc, 0.24, 0.16, long, CHAR.wood);
  for (const [z, way] of [[z0, 1], [z1, -1]] as const) {
    endWall(b, z, way, true);
    endWall(b, z, -way as 1 | -1, false);
    embers(b.in({ x: way * 2.7, y: 1.7, z: z + way * 0.12, turn: way > 0 ? 0 : Math.PI }), 2, 2.4, 8, z);
  }
  // Tables that were screwed down, cloths and all, and what has slid against the low sill.
  LEANS.tables.forEach(([x, z], i) => {
    const g = f.in({ x: x - TWIN.x, z });
    const high = x > TWIN.x ? 0.72 : 0.76;
    g.lathe(0, 0, 0, [[0.2, 0], [0.05, 0.06], [0.05, high - 0.04]], INK.iron, 8);
    g.slab(0, high - 0.05, 0, 0.9, 0.06, 1.3, 0.02, INK.wood, INK.brass);
    for (const e of SIDES) g.sheet([-0.45, high + 0.015, e * 0.3], [0.47, high + 0.015, e * 0.3], [0.47, high + 0.015, -e * 0.1], [-0.45, high + 0.015, -e * 0.1], INK.linenShade);
    g.sheet([-0.47, high - 0.42, 0.6], [-0.47, high - 0.3, -0.5], [-0.46, high + 0.01, -0.62], [-0.46, high + 0.01, 0.62], INK.linenShade);
    if (i % 2) g.lathe(0.2, high, 0.2, [[0.06, 0], [0.07, 0.02], [0.03, 0.05], [0.05, 0.2], [0, 0.22]], INK.brass, 8);
    else bottle(g.in({ x: 0.15, y: high + 0.05, z: -0.2, roll: Math.PI / 2 }), i, 0.9);
  });
  for (let i = 0; i < 12; i++) {
    const g = f.in({ x: -3.72 + 0.1 * Math.sin(i * 5), z: z0 + 1 + i * 1.75, turn: i * 1.9 });
    if (i % 3 === 0) suitcase(g, 0.4, 0.22, 0.3, i);
    else if (i % 3 === 1) g.lathe(0, 0, 0, [[0.13, 0], [0.14, 0.02], [0, 0.03]], INK.linen, 10);
    else g.slab(0, 0, 0, 0.36, 0.14, 0.2, 0.03, CHAR.woodLight);
  }
  underframe(b, z0, z1, CAR.out - 0.15);
  burningRoof(b);
}

/** Boards that are burnt but hold, with three holes in the low half, each with a step around a deeper middle. */
function burningRoof(b: Brush): void {
  const [z0, z1] = leaning;
  const { z: holes, x: [a, c], half, step, deep } = HOLES;
  const [x0, x1] = [a - TWIN.x, c - TWIN.x];
  const cuts = holes.map((z) => ({ x0, x1, y0: -z - half, y1: -z + half }));
  const top = b.in({ y: CAR.roof, nod: -Math.PI / 2 });
  const n = 16;
  const tones = [CHAR.wood, CHAR.woodLight, CHAR.woodDeep, look("#40303a", 6, { map: LONG_STROKES })];
  for (let i = 0; i < n; i++) {
    const [u0, u1] = [-4 + (i * 8) / n, -4 + ((i + 1) * 8) / n - 0.02];
    for (let k = 0; k < 4; k++) {
      const [v0, v1] = [-z1 + (k * (z1 - z0)) / 4 + (i % 3) * 0.4 * (k > 0 ? 1 : 0), -z1 + ((k + 1) * (z1 - z0)) / 4 + (i % 3) * 0.4 * (k < 3 ? 1 : 0) - 0.02];
      top.plate(u0, u1, v0, v1, cuts, tones[(i * 3 + k) % 4]!);
    }
  }
  b.quad([-0.15, CAR.roof - 0.03, z1], [4, CAR.roof - 0.03, z1], [4, CAR.roof - 0.03, z0], [-0.15, CAR.roof - 0.03, z0], CHAR.glowDeep);
  embers(top.in({ x: 1.9, y: -(z0 + z1) / 2 }), 3.6, z1 - z0 - 1, 42, 9);
  for (const e of [z0 - 0.02, z1 + 0.02]) b.box(0, CAR.roof - 0.3, e, 8.2, 0.3, 0.16, CHAR.woodDeep);
  for (const s of SIDES) {
    b.box(s * 4.08, CAR.roof - 0.42, (z0 + z1) / 2, 0.24, 0.42, z1 - z0, CHAR.wood);
    charred(b.in({ x: s * 4.14, y: CAR.roof - 0.02, z: (z0 + z1) / 2, turn: Math.PI / 2 }), z1 - z0, 0.14, s + 4, 0.08);
  }
  const under = CAR.roof - deep;
  for (const z of holes) {
    const inX = x1 - step;
    // The tray itself: a step from three sides, then the bottom; joists in its walls; all of it hangs into the car below.
    b.box((x0 + x1) / 2, under - 0.12, z, x1 - x0, 0.12, half * 2, CHAR.woodDeep);
    for (const e of SIDES) b.box((x0 + x1) / 2, under, z + e * (half - step / 2), x1 - x0, deep - step, step, CHAR.woodLight);
    b.box(x1 - step / 2, under, z, step, deep - step, (half - step) * 2, CHAR.woodLight);
    b.quad([x0, under + 0.006, z + half - step], [inX, under + 0.006, z + half - step], [inX, under + 0.006, z - half + step], [x0, under + 0.006, z - half + step], CHAR.steel);
    for (const e of SIDES) b.quad(...((e > 0 ? [[x0, under, z + half], [x1, under, z + half], [x1, CAR.roof, z + half], [x0, CAR.roof, z + half]] : [[x1, under, z - half], [x0, under, z - half], [x0, CAR.roof, z - half], [x1, CAR.roof, z - half]]) as [Vec3, Vec3, Vec3, Vec3]).reverse() as [Vec3, Vec3, Vec3, Vec3], CHAR.woodDeep);
    b.quad([x1, under, z - half], [x1, under, z + half], [x1, CAR.roof, z + half], [x1, CAR.roof, z - half], CHAR.woodDeep);
    // Pale metal along its edge, so that he finds it at a run.
    for (const e of SIDES) b.box((x0 + x1) / 2, CAR.roof, z + e * (half + 0.05), x1 - x0, 0.02, 0.1, INK.steel, "b");
    b.box(x1 + 0.05, CAR.roof, z, 0.1, 0.02, half * 2 + 0.2, INK.steel, "b");
    for (const e of SIDES) charred(b.in({ x: (x0 + x1) / 2, y: CAR.roof - step - 0.16, z: z + e * (half - 0.03) }), x1 - x0, 0.2, z + e, 0.03);
  }
}

// ---------- The last car ----------

/** The first car of the dark train, or its last: a bare deck, a stair back up, buffers, and rails on which nothing runs before it. */
function lastDeck(b: Brush): void {
  const [z0, z1] = last;
  const { stairs: st } = LAST;
  plankFloor(b, z0, z1, CAR.in, INK.planksDeep, INK.planks);
  underframe(b, z0, z1);
  for (const s of SIDES) {
    b.box(s * 4.1, CAR.sill, (z0 + z1) / 2, 0.22, 0.44, z1 - z0, CHAR.steel);
    for (let i = 0; i <= 5; i++) b.bar([s * 4.1, 0.1, z0 + 0.2 + i * 1.72], [s * 4.1, 1.05, z0 + 0.2 + i * 1.72], 0.04, CHAR.steelLight, 6);
    for (const y of [0.55, 1.05]) b.bar([s * 4.1, y, z0 + 0.1], [s * 4.1, y, z1], 0.03, CHAR.steelLight, 5);
    // Two buffers as large as shields, and the coupling that holds nobody.
    b.in({ x: s * 2.1, y: 0.35, z: z1, nod: Math.PI / 2 }).lathe(0, 0, 0, [[0.2, 0], [0.16, 0.2], [0.16, 0.7], [0.62, 0.78], [0.66, 0.86], [0.5, 0.95], [0, 1]], CHAR.steelLight, 18);
  }
  b.box(0, CAR.sill, z1 - 0.1, 8.4, 1.1, 0.24, COLD.hull);
  b.box(0, 0.78, z1 - 0.1, 8.5, 0.07, 0.34, CHAR.brass);
  deco(b.in({ y: 0.22, z: z1 + 0.03 }), 2.4, 0.8, INK.gilt, 1);
  for (let i = 0; i < 6; i++) b.in({ y: -0.2 - i * 0.19, z: z1 + 0.35 + 0.05 * Math.sin(i * 2), roll: i % 2 ? Math.PI / 2 : 0 }).wire(Array.from({ length: 9 }, (_, k): Vec3 => [Math.cos((k / 8) * Math.PI * 2) * 0.07, Math.sin((k / 8) * Math.PI * 2) * 0.13, 0]), 0.03, CHAR.steelLight, 5);
  // Two dead headlamps, and one that burns red for whoever comes behind. Nobody does.
  for (const x of [-2.9, 2.9]) {
    b.lathe(x, 0.85, z1 - 0.1, [[0.2, 0], [0.24, 0.04], [0.24, 0.5], [0.12, 0.62], [0, 0.66]], CHAR.steel, 12);
    b.in({ x, y: 1.1, z: z1 + 0.13, nod: Math.PI / 2 }).lathe(0, 0, 0, [[0.18, 0], [0.18, 0.03], [0, 0.05]], x > 0 ? INK.pane : shine("#c8361f", 1.5), 12);
  }
  // The stairs up, along the side of the roof he will run back on.
  const x = st.x - TWIN.x;
  const [a, c] = st.z;
  const n = 15;
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n;
    b.box(x, CAR.roof * (1 - k) - 0.06, a + (c - a) * k, st.half * 2, 0.07, (c - a) / n + 0.04, i % 2 ? CHAR.steelLight : CHAR.steel);
  }
  for (const s of SIDES) {
    const at = x + s * (st.half + 0.05);
    b.bar([at, CAR.roof - 0.1, a], [at, -0.1, c], 0.08, CHAR.steel, 5);
    b.bar([at, CAR.roof + 0.95, a], [at, 0.95, c], 0.035, CHAR.brass, 6);
    for (let i = 0; i <= 4; i++) b.bar([at, CAR.roof * (1 - i / 4), a + ((c - a) * i) / 4], [at, CAR.roof * (1 - i / 4) + 0.95, a + ((c - a) * i) / 4], 0.03, CHAR.steel, 5);
  }
  trunk(b.in({ x: -3.2, z: 250.6, turn: 0.5 }), 1, 0.6, 0.6, 1);
  // The names of the train and of all its stations on an enamel plate, burnt until none can be read.
  const f = b.in({ x: 2.6, y: 1.5, z: z0 + 0.13 });
  f.slab(0, -0.4, 0, 1.6, 0.9, 0.05, 0.02, COLD.sheetDeep, CHAR.brass);
  for (let i = 0; i < 5; i++) f.box(-0.1 + 0.05 * (i % 3), 0.28 - i * 0.14, 0.035, 1.2 - 0.17 * (i % 3), 0.035, 0.006, CHAR.woodDeep, "n");
  embers(f.in({ z: 0.04 }), 1.4, 0.7, 6, 1);
}

export function frontHalf(b: Brush): void {
  const t = b.in({ x: TWIN.x });
  smokingSaloon(t);
  craneDeck(t);
  leaningCar(t);
  lastDeck(t);
  bellows(t, saloon[1] + 0.1, deck[0] - 0.1, 1.42, 2.56);
  gangway(t, deck[1], leaning[0], 1.4, 0.004);
}
export function frontLamps(): Glim[] {
  const x = TWIN.x;
  return [
    ...[179.4, 184.4, 189.4, 194.4].map((z) => glim(x, 2.6, z, "#ffb070", 0.62, 6)), ...[181.7, 191, 196].flatMap((z) => SIDES.map((s) => glim(x + s * 3.4, 1.7, z, FIRE, 0.7, 3.2))), glim(x + 4.6, 2, FIRE_DOOR.z, FIRE, 0.8, 4), glim(x, 1.7, 177.2, "#ffc491", 0.6, 4),
    ...[202, 207, 212].flatMap((z) => SIDES.map((s) => glim(x + s * 4.4, 1.6, z, FIRE, 0.72, 6.5))), glim(x, 2.2, 216.6, FIRE, 0.8, 4.5),
    ...[223, 228, 233, 238, 242].flatMap((z) => [glim(x + 3.4, 1.8, z, FIRE, 0.85, 5.6), glim(x - 4.4, 1, z + 1, FIRE, 0.55, 5)]),
    glim(x + 1, 2.8, 247.4, "#ffb070", 0.8, 6.5), glim(x - 2.9, 1.3, 252.6, "#ff4a22", 0.7, 4),
    ...[222.5, 227.5, 232.5, 237.5, 242].map((z) => glim(x + 4.6, CAR.roof + 0.8, z, FIRE, 0.8, 7)), glim(x, CAR.roof + 2.4, 219.6, FIRE, 0.5, 6), ...[[-3, 205], [3.4, 206], [-3.4, 213], [3.4, 213]].map(([u, z]) => glim(x + u!, 6.4, z!, "#ff9a55", 0.75, 6.5)),
  ];
}
export const frontShades = (): Shade[] => [
  ...shadesOf(TWIN.x, ...saloon, [{ s: 1, ...FIRE_DOOR }]), ...SIDES.map((s): Shade => ({ x: TWIN.x + s * 2.85, z: 216.65, hw: 1.2, hd: 2.3, low: -1, high: 3.2 })),
  { x: TWIN.x + 4.1, z: 232, hw: 0.1, hd: 11, low: -1, high: 3.2 },
];
