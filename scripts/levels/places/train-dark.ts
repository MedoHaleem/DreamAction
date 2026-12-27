import { BUNKS, COFFINS, CORD, MAIL, REAR, TWIN, VENTILATORS } from "../../../src/levels/places/train-line";
import { VAN_DOOR } from "../../../src/levels/places/train-plan";
import { FINE_STROKES, LONG_STROKES, type Look, random, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Glim, glim, type Shade } from "../mood";
import { type Brush, deco, type Flat, INK, look, shine } from "./train-brush";
import { bellows, CAR, carpet, ceiling, endWall, inner, inside, type Opening, outer, outside, pigeonholes, plankFloor, ridge, roofDeck, SIDES, spread, stairs, underframe, windowAt } from "./train-cars";
import { crate, hatbox, panel, suitcase, trunk } from "./train-furniture";

/** The rear half of the dark twin: his own carriages once more, without a lamp, and what they are used for on that side. */

const { roof, stairs: well, mail, sleeper, mourning } = REAR;
/** Colours of the other train: the same lacquer, long out of the light. */
export const COLD = {
  hull: look("#4a3f68", 6), paper: look("#4d4b74", 2), paperDeep: look("#3a3860", 2), wood: look("#5b4a5c", 6), woodDeep: look("#3b3048", 6), rim: look("#7d7290", 6, { map: FINE_STROKES }), carpet: look("#3a3a66", 0, { map: LONG_STROKES }),
  black: look("#2b2742", 0, { map: FINE_STROKES }), blackLight: look("#454063", 0, { map: FINE_STROKES }), silver: look("#a9aecb", 0, { map: FINE_STROKES }), silverDeep: look("#737799", 0, { map: FINE_STROKES }), sheet: look("#9ea3c4", 2, { map: FINE_STROKES }), sheetDeep: look("#6f7299", 2, { map: FINE_STROKES }),
  letter: look("#c3bfce", 0, { map: FINE_STROKES }), moon: shine("#8fa2dc", 0.8), flame: shine("#cfe0ff", 2), wax: look("#b9b6cf"),
} as const;
const dark = (i: number): Look => ((i * 5) % 7 === 2 ? INK.pane : INK.night);
const MOON = "#7f95dd";

/** What the light of a carriage does not pass, `x` being the middle of the train it belongs to; `gap` leaves out a door in the wall on side `s`. */
export function shadesOf(x: number, z0: number, z1: number, gaps: readonly { s: number; z: number; half: number }[] = []): Shade[] {
  const box = (at: number, a: number, b: number): Shade => ({ x: at, z: (a + b) / 2, hw: 0.1, hd: (b - a) / 2, low: -1, high: 3.2 });
  return [
    ...SIDES.flatMap((s) => {
      const gap = gaps.find((one) => one.s === s);
      const at = x + s * (CAR.in + 0.1);
      return gap ? [box(at, z0, gap.z - gap.half), box(at, gap.z + gap.half, z1)] : [box(at, z0, z1)];
    }),
    ...[z0, z1].flatMap((z) => SIDES.map((s): Shade => ({ x: x + s * 2.8, z, hw: 1.4, hd: 0.1, low: -1, high: 3.2 }))),
  ];
}

/** The curtain of a broken window, blown out along the hull. */
function rag(b: Brush, side: 1 | -1, z: number, long: number, seed: number): void {
  const f = outer(b, side, z, 2.15);
  const way = -side;
  for (let i = 0; i < 6; i++) {
    const at = (k: number, low: number): Vec3 => [way * k * long, -0.12 * k - low * (0.75 - 0.35 * k) + 0.1 * Math.sin(k * 7 + seed), 0.05 + 0.34 * Math.sin(k * 2.4) + 0.09 * Math.sin(k * 9 + seed)];
    f.sheet(at(i / 6, 1), at((i + 1) / 6, 1), at((i + 1) / 6, 0), at(i / 6, 0), i % 2 ? COLD.sheet : COLD.sheetDeep);
  }
}

function car(b: Brush, [z0, z1]: readonly [number, number], n: number, doors: readonly { side: 1 | -1; z: number; half: number }[] = []): readonly Opening[] {
  const windows = spread(z0 + 0.6, z1 - 0.6, n).map((z) => windowAt(z, 0.6));
  for (const side of SIDES) {
    const own = doors.filter((one) => one.side === side);
    const openings: Opening[] = [...windows.filter(({ z, half }) => !own.some((one) => Math.abs(one.z - z) < one.half + half + 0.2)), ...own.map(({ z, half }) => ({ z, half, low: -1, high: 2.7 }))].sort((p, q) => p.z - q.z);
    outside(b, { side, z0, z1, openings }, dark, COLD.hull);
    openings.forEach(({ z, low }, i) => low > 0 && (i * 7 + Math.round(z)) % 3 === 0 && rag(b, side, z - 0.5, 1.1 + (i % 3) * 0.3, i));
  }
  underframe(b, z0, z1);
  return windows;
}

/** The roof he lands on: ventilators stand on it like people who wait, and the way down is a hole of stairs. */
function roofCar(b: Brush): void {
  car(b, roof, 9);
  for (const [z, way] of [[roof[0], -1], [roof[1], 1]] as const) endWall(b, z, way, false, way < 0);
  roofDeck(b, ...roof, { back: false });
  for (const [x, z] of VENTILATORS.at) {
    const f = b.in({ x: x - TWIN.x, y: CAR.roof, z });
    f.lathe(0, 0, 0, [[0.5, 0], [0.5, 0.06], [0.3, 0.14], [0.27, 0.72], [0.34, 0.78]], INK.iron, 14);
    for (let i = 0; i < 5; i++) f.lathe(0, 0.78 + i * 0.13, 0, [[0.34, 0], [0.45, 0.02], [0.45, 0.07], [0.32, 0.12]], i % 2 ? INK.ironDeep : INK.ironLight, 14);
    f.lathe(0, 1.42, 0, [[0.45, 0], [0.36, 0.1], [0.12, 0.17], [0, 0.18]], INK.ironLight, 14);
    for (let i = 0; i < 8; i++) f.lathe(Math.cos(i * 0.785) * 0.42, 0.05, Math.sin(i * 0.785) * 0.42, [[0.03, 0], [0, 0.02]], INK.steel, 5);
  }
  // What the wind has carried here and left: a torn poster, a hat, loose tickets.
  b.in({ x: 1.6, y: CAR.roof + 0.02, z: 95.4, nod: -Math.PI / 2, roll: 0.5 }).box(0, 0, 0, 0.9, 1.2, 0.008, COLD.sheetDeep);
  for (let i = 0; i < 16; i++) b.in({ x: Math.sin(i * 5.3) * 3.4, y: CAR.roof + 0.014, z: 86 + ((i * 7.7) % 19), nod: -Math.PI / 2, roll: i }).box(0, 0, 0, 0.2, 0.1, 0.004, COLD.letter);
  // The well of the stairs: a deck under them, walls to the hip, rails.
  const [z0, z1] = well;
  const zc = (z0 + z1) / 2;
  b.box(0, CAR.sill, zc, CAR.out * 2, 0.3, z1 - z0, INK.planksDeep, "b");
  for (const s of SIDES) {
    b.box(s * CAR.out, CAR.sill, zc, 0.12, 1.05, z1 - z0, COLD.hull);
    b.box(s * CAR.out, 0.72, zc, 0.18, 0.06, z1 - z0, INK.edge);
    deco(outer(b, s, zc, 0.22).in({ z: 0.06 }), z1 - z0 - 0.3, 0.6, INK.giltDark, 0, 0.05);
    b.bar([s * 4.2, 1.15, z0], [s * 4.2, 1.15, z1], 0.035, INK.ironLight, 6);
    for (let i = 0; i <= 5; i++) b.bar([s * 4.2, 0.72, z0 + 0.1 + i * 1.16], [s * 4.2, 1.15, z0 + 0.1 + i * 1.16], 0.03, INK.iron, 5);
    crate(b.in({ x: s * 2.95, z: zc + 1.4, turn: s * 0.12 }), 1.3, 1.1, 1.3);
    trunk(b.in({ x: s * 3, y: 1.1, z: zc + 1.4, turn: s * 0.4 }), 1, 0.55, 0.6, s > 0 ? 0 : 2);
    trunk(b.in({ x: s * 3.05, z: zc - 1.3, turn: Math.PI / 2 }), 1.2, 0.8, 0.8, s > 0 ? 3 : 1);
    suitcase(b.in({ x: s * 2.9, y: 0.8, z: zc - 1.2, turn: 0.4 * s }), 0.75, 0.3, 0.45, 2);
  }
  underframe(b, z0, z1);
  stairs(b, z0, z1, 0, CAR.roof, 1.5);
}

/** The sorting car: a rack that divides it, walls full of the same letter, a door on either side where the hook comes through. */
function mailCar(b: Brush): void {
  const [z0, z1] = mail;
  const { rack, doors, cage, sacks } = MAIL;
  const windows = car(b, mail, 8, SIDES.map((side) => ({ side, ...doors })));
  for (const side of SIDES) {
    const openings = [...windows.filter(({ z }) => Math.abs(z - doors.z) > doors.half + 0.8), { ...doors, low: -1, high: 2.7 }].sort((p, q) => p.z - q.z);
    inside(b, { side, z0, z1, openings }, { drapes: false, lamps: false, paper: COLD.paper, dress: { base: COLD.wood, field: COLD.woodDeep, rim: COLD.rim, foot: COLD.woodDeep } });
    // Leaves of the side door, pushed back outside, and red paint on the floor where nobody is to stand.
    const leaf = outer(b, side, doors.z + 3.1).in({ z: 0.16 });
    leaf.box(0, -0.25, 0, 3, 3, 0.08, COLD.hull);
    for (const x of [-1.4, 0, 1.4]) leaf.box(x, -0.25, 0.05, 0.14, 3, 0.05, INK.edge, "n");
    deco(leaf.in({ x: -0.7, y: 1.25, z: 0.04 }), 1.1, 2.4, INK.giltDark, 1);
    deco(leaf.in({ x: 0.7, y: 1.25, z: 0.04 }), 1.1, 2.4, INK.giltDark, 1);
    b.box(side * (CAR.out + 0.16), 2.8, doors.z + 1.5, 0.1, 0.09, 6.4, INK.iron);
    // Shallow pigeonholes between the windows, as flat as the wall allows.
    for (const z of [76.6, 58.6]) pigeonholes(inner(b, side, z, 1).in({ scale: 0.8 }), 1.7, 1.7);
  }
  for (const e of [-1, 1]) for (let i = 0; i < 12; i++) b.in({ x: -3.6 + i * 0.65, y: 0.006, z: doors.z + e * (doors.half - 0.15), turn: 0.7 }).box(0, 0, 0, 0.42, 0.006, 0.12, look("#8a3346"), "b");
  endWall(b, z1, -1, true, true, "van");
  endWall(b, z1, 1, false);
  endWall(b, z0, 1, true, true, "van");
  endWall(b, z0, -1, false);
  plankFloor(b, z0, z1, CAR.in);
  ceiling(b, z0, z1, spread(z0, z1, 6), COLD.paperDeep, COLD.wood, COLD.paper);
  roofDeck(b, z0, z1, { pattern: false });
  ridge(b, z0 + 1.5, z1 - 1.5, dark);
  // The rack: holes on both faces, and in every hole the same letter. Some lie on the floor.
  const [zc, long] = [(rack.z[0] + rack.z[1]) / 2, rack.z[1] - rack.z[0]];
  b.box(0, 0, zc, rack.half * 2 - 0.1, 0.22, long, COLD.woodDeep);
  b.slab(0, rack.high - 0.1, zc, rack.half * 2 + 0.08, 0.1, long + 0.1, 0.02, COLD.wood, COLD.rim);
  b.box(0, 0.2, zc, 0.05, rack.high - 0.28, long, COLD.black);
  // At each end what the sorter needs: the list of all stops in a frame, sacks half full on their hooks, a lamp that is out.
  for (const e of [-1, 1]) {
    const f = b.in({ z: zc + e * (long / 2 + 0.01), turn: e > 0 ? 0 : Math.PI });
    f.box(0, 0.2, 0, rack.half * 2 - 0.08, rack.high - 0.3, 0.04, COLD.woodDeep, "n");
    panel(f.in({ y: 1.5, z: 0.05 }), 0.56, 0.72, COLD.letter, INK.giltDark, 0.045);
    for (let i = 0; i < 7; i++) f.box(i % 3 === 1 ? -0.04 : 0, 1.23 + i * 0.085, 0.06, i % 3 === 1 ? 0.34 : 0.42, 0.018, 0.004, i === 4 ? look("#8a3346") : COLD.black, "b");
    f.box(0, 1.02, 0.07, 0.72, 0.05, 0.06, COLD.rim);
    for (const u of [-0.2, 0.2]) {
      f.wire([[u, 1.03, 0.08], [u, 0.97, 0.14], [u, 0.9, 0.12]], 0.012, INK.ironLight, 4);
      f.lathe(u, 0.3, 0.13, [[0, 0], [0.13, 0.03], [0.16, 0.18], [0.12, 0.42], [0.045, 0.56], [0.075, 0.63], [0, 0.63]], u < 0 ? COLD.sheetDeep : COLD.sheet, 9);
      f.lathe(u, 0.85, 0.13, [[0.055, 0], [0.06, 0.02], [0.05, 0.035]], look("#8a3346"), 8);
    }
    f.lathe(0, 2.0, 0.12, [[0, 0], [0.07, 0.03], [0.075, 0.13], [0.03, 0.2], [0, 0.2]], INK.pane, 8);
    f.box(0, 2.19, 0.07, 0.05, 0.04, 0.16, INK.iron);
  }
  const [nx, ny] = [16, 6];
  const [w, h] = [long / nx, (rack.high - 0.32) / ny];
  for (let i = 0; i <= nx; i++) b.box(0, 0.2, rack.z[0] + i * w, rack.half * 2 - 0.06, rack.high - 0.3, i % 4 ? 0.03 : 0.07, i % 4 ? COLD.wood : COLD.rim);
  for (let j = 0; j <= ny; j++) b.box(0, 0.2 + j * h, zc, rack.half * 2 - 0.04, 0.03, long, COLD.rim);
  for (const s of SIDES) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    if ((i * 7 + j * 3) % 11 === 5) continue;
    b.in({ x: s * (rack.half - 0.16), y: 0.23 + j * h, z: rack.z[0] + (i + 0.5) * w, roll: s * (0.05 + 0.05 * ((i + j) % 3)) }).box(0, 0, 0, 0.03, h * 0.62, w * 0.72, COLD.letter);
  }
  const next = random(311);
  for (let i = 0; i < 40; i++) b.in({ x: -3.4 + next() * 6.8, y: 0.008, z: z0 + 0.8 + next() * (z1 - z0 - 1.6), turn: next() * 6 }).box(0, 0, 0, 0.26, 0.006, 0.17, i % 3 ? COLD.letter : COLD.sheetDeep, "b");
  // The cage in the corner: posts and wire, a lock, parcels that nobody claims.
  const [cx, high] = [cage.x - TWIN.x, cage.high];
  for (const [x, z] of [[cx, cage.z[0]], [cx, cage.z[1]], [-CAR.in + 0.08, cage.z[1]], [(cx - CAR.in) / 2, cage.z[1]], [cx, (cage.z[0] + cage.z[1]) / 2]] as const) b.bar([x, 0, z], [x, high, z], 0.035, INK.ironLight, 6);
  for (let i = 0; i <= 14; i++) {
    const k = i / 14;
    b.bar([cx, 0.1 + k * (high - 0.1), cage.z[0]], [cx, 0.1 + k * (high - 0.1), cage.z[1]], 0.009, INK.steel, 3);
    b.bar([-CAR.in, 0.1 + k * (high - 0.1), cage.z[1]], [cx, 0.1 + k * (high - 0.1), cage.z[1]], 0.009, INK.steel, 3);
    b.bar([cx, 0, cage.z[0] + k * (cage.z[1] - cage.z[0])], [cx, high, cage.z[0] + k * (cage.z[1] - cage.z[0])], 0.009, INK.steel, 3);
    b.bar([-CAR.in + k * (cx + CAR.in), 0, cage.z[1]], [-CAR.in + k * (cx + CAR.in), high, cage.z[1]], 0.009, INK.steel, 3);
  }
  hatbox(b.in({ x: -3.6, z: 58.1 }), 0.24, 0.34, 1);
  // Sacks of mail, as thick as the rules have them, tied at the neck.
  sacks.forEach(([x, z], i) => sack(b.in({ x: x - TWIN.x, z, turn: i * 2 })));
}
function sack(b: Brush): void {
  b.lathe(0, 0, 0, [[0.42, 0], [0.56, 0.12], [0.54, 0.4], [0.38, 0.7], [0.12, 0.84], [0.1, 0.88], [0.2, 1], [0, 1.01]], COLD.sheetDeep, 14);
  b.lathe(0, 0.82, 0, [[0.14, 0], [0.16, 0.03], [0.14, 0.06]], INK.leather, 10);
  for (const [y, r] of [[0.3, 0.56], [0.42, 0.55]] as const) b.lathe(0, y, 0, [[r, 0], [r + 0.006, 0.03]], COLD.black, 14);
}

/** Berths on both sides of a gangway; behind the curtains between them lies whoever lies there. */
function sleeperCar(b: Brush): void {
  const [z0, z1] = sleeper;
  car(b, sleeper, 9);
  for (const side of SIDES) inside(b, { side, z0, z1, openings: [] }, { drapes: false, lamps: false, paper: COLD.paperDeep, dress: { base: COLD.wood, field: COLD.woodDeep, rim: COLD.rim, foot: COLD.woodDeep } });
  endWall(b, z1, -1, true);
  endWall(b, z1, 1, false);
  endWall(b, z0, 1, true);
  endWall(b, z0, -1, false);
  plankFloor(b, z0, z1, CAR.in);
  carpet(b, z0 + 0.3, z1 - 0.3, 1.1, COLD.carpet, COLD.silverDeep);
  ceiling(b, z0, z1, spread(z0, z1, 9), COLD.paperDeep, COLD.wood, COLD.paper);
  roofDeck(b, z0, z1, { pattern: false });
  ridge(b, z0 + 1.5, z1 - 1.5, dark);
  const { blocks, hd, berths, half, from, high } = BUNKS;
  const deep = CAR.in - from;
  for (const s of SIDES) {
    blocks.forEach((z, i) => {
      const f = b.in({ x: s * from, z, turn: s > 0 ? -Math.PI / 2 : Math.PI / 2 });
      // Two beds above one another in a case of dark wood, the lower with drawers under it. Their fronts look over the gangway.
      f.box(0, 0, -deep / 2, hd * 2, 0.42, deep, COLD.woodDeep, "b");
      for (const x of [-0.5, 0.5]) panel(f.in({ x, y: 0.22 }), 0.86, 0.28, COLD.wood, COLD.rim, 0.035);
      for (const e of SIDES) f.box(e * (hd - 0.04), 0, -deep / 2, 0.08, high, deep, COLD.wood);
      f.box(0, 1.28, -deep / 2, hd * 2, 0.08, deep, COLD.wood);
      f.box(0, high - 0.07, -deep / 2, hd * 2, 0.07, deep, COLD.wood);
      for (const y of [0.4, 1.32]) {
        f.slab(0, y, -deep / 2 - 0.05, hd * 2 - 0.2, 0.2, deep - 0.2, 0.06, COLD.sheet);
        f.slab(-0.62, y + 0.18, -deep / 2 - 0.05, 0.42, 0.13, deep - 0.5, 0.05, COLD.letter);
        // A blanket thrown back, or drawn up over somebody who is not there.
        const lumps = (i + (y > 1 ? 1 : 0) + (s > 0 ? 1 : 0)) % 3;
        for (let k = 0; k < 5; k++) f.slab(-0.18 + k * 0.24, y + 0.16, -deep / 2 - 0.02, 0.27, 0.07 + (lumps ? 0.2 * Math.sin((k + 0.5) * 0.62) : 0.03 * (k % 2)), deep - 0.34, 0.05, k % 2 ? INK.velvetDeep : COLD.carpet);
        f.bar([-hd + 0.1, y + 0.3, -0.03], [hd - 0.1, y + 0.3, -0.03], 0.018, COLD.silverDeep, 5);
      }
      f.box(0, high, -0.05, hd * 2 + 0.05, 0.1, 0.12, COLD.rim);
      deco(f.in({ y: high + 0.42, z: -0.02 }), hd * 2 - 0.2, 0.5, COLD.silverDeep, 1, 0.04);
      // A number on enamel, a ladder, a pair of shoes put out to be cleaned.
      f.slab(0.72, 1.62, 0.01, 0.24, 0.16, 0.03, 0.01, COLD.letter, COLD.silverDeep);
      for (const x of [0.28, 0.58]) f.bar([x, 0.05, 0.05], [x, 1.7, 0.02], 0.018, COLD.silverDeep, 5);
      for (let k = 0; k < 5; k++) f.bar([0.28, 0.3 + k * 0.3, 0.045], [0.58, 0.3 + k * 0.3, 0.045], 0.014, COLD.silverDeep, 4);
    });
    for (const z of berths) {
      // Behind each curtain one wide bed, unmade, under a round porthole in which the moon stands.
      const f = b.in({ x: s * from, z, turn: s > 0 ? -Math.PI / 2 : Math.PI / 2 });
      f.box(0, high, -0.04, half * 2, CAR.ceiling - high, 0.1, COLD.wood);
      deco(f.in({ y: high + 0.44, z: 0.015 }), half * 2 - 0.3, 0.44, COLD.silverDeep, 0, 0.04);
      f.bar([-half, high - 0.05, 0.03], [half, high - 0.05, 0.03], 0.025, COLD.silver, 6);
      const g = f.in({ y: 1.75, z: -deep + 0.03, nod: Math.PI / 2 });
      g.lathe(0, 0, 0, [[0.42, 0], [0.42, 0.06], [0.33, 0.08]], COLD.silverDeep, 16);
      g.lathe(0, 0.02, 0, [[0.34, 0], [0, 0.004]], COLD.moon, 16);
      f.slab(0, 0, -deep + 0.32, half * 2 - 0.1, 0.44, 0.6, 0.05, COLD.sheet, COLD.sheetDeep);
      f.slab(-0.7, 0.42, -deep + 0.32, 0.5, 0.14, 0.5, 0.05, COLD.letter);
    }
  }
  // The cord under the ceiling, through its eyes, from end to end.
  for (const x of [CORD.at[0][0] - TWIN.x, CORD.at[1][0] - TWIN.x]) {
    b.wire(Array.from({ length: 21 }, (_, i): Vec3 => [x, 3.02 - 0.05 * Math.sin((i % 4) * 0.8), z0 + 0.3 + (i * (z1 - z0 - 0.6)) / 20]), 0.014, INK.curtainLight, 4);
    for (const z of spread(z0, z1, 9)) b.wire([[x, 3.3, z], [x - 0.05, 3.08, z], [x, 3, z], [x + 0.05, 3.08, z], [x, 3.12, z]], 0.012, COLD.silver, 4);
  }
}

/** A van hung with black: candles, wreaths, and rails on which coffins roll. */
function mourningVan(b: Brush): void {
  const [z0, z1] = mourning;
  car(b, mourning, 0, [{ side: 1, ...VAN_DOOR }]);
  for (const side of SIDES) {
    const door: Opening[] = side > 0 ? [{ ...VAN_DOOR, low: -1, high: 2.7 }] : [];
    inside(b, { side, z0, z1, openings: door }, { drapes: false, lamps: false, paper: COLD.black, dress: { base: COLD.woodDeep, field: COLD.black, rim: COLD.silverDeep, foot: COLD.black } });
    const free = (z: number, r: number): boolean => side < 0 || Math.abs(z - VAN_DOOR.z) > VAN_DOOR.half + r;
    const n = 11;
    for (let i = 0; i < n; i++) {
      const [z, w] = [z0 + ((i + 0.5) * (z1 - z0)) / n, (z1 - z0) / n];
      const f = inner(b, side, z);
      if (!free(z, w / 2)) continue;
      // Swags of black cloth between silver cords, a tassel where two meet, a silver tear below.
      for (let k = 0; k < 4; k++) {
        const sag = (x: number, d: number): Flat => [x * w, 3.02 - d * (1 - (2 * x) ** 2) * 0.55 - k * 0.1];
        f.band(Array.from({ length: 9 }, (_, j): Flat => sag(-0.5 + j / 8, 1 - k * 0.12)), 0.13, k % 2 ? COLD.black : COLD.blackLight, 0.05 + 0.02 * k);
      }
      f.bar([-w / 2, 3.04, 0.08], [w / 2, 3.04, 0.08], 0.02, COLD.silver, 5);
      f.lathe(-w / 2, 2.62, 0.09, [[0, 0], [0.05, 0.05], [0.03, 0.2], [0.045, 0.24], [0.012, 0.3], [0.012, 0.42]], COLD.silver, 7);
      f.band([[0, 1.95], [-0.09, 1.7], [0, 1.6], [0.09, 1.7]], 0.05, COLD.silver, 0.03, true);
      if (i % 3 === 1) wreath(f.in({ y: 1.35, z: 0.08 }));
      else candles(f.in({ z: 0.16 }), i);
    }
  }
  endWall(b, z1, -1, true, true, "van");
  endWall(b, z1, 1, false);
  endWall(b, z0, 1, true, false);
  endWall(b, z0, -1, false, false);
  plankFloor(b, z0, z1, CAR.in, COLD.woodDeep, COLD.wood);
  carpet(b, z0 + 0.3, z1 - 0.3, 0.9, COLD.black, COLD.silverDeep);
  ceiling(b, z0, z1, spread(z0, z1, 6), COLD.black, COLD.blackLight, COLD.blackLight);
  roofDeck(b, z0, z1, { pattern: false });
  // At the far end what the car is for: a dais, a black canopy with plumes, and a chair on which nobody sits.
  const f = b.in({ z: z0 + 0.9 });
  f.slab(0, 0, -0.15, 5, 0.3, 1.3, 0.04, COLD.woodDeep, COLD.silverDeep);
  for (const s of SIDES) {
    f.lathe(s * 2.3, 0.3, 0.3, [[0.09, 0], [0.05, 0.1], [0.05, 2.3], [0.09, 2.4], [0, 2.5]], COLD.silverDeep, 8);
    for (let i = 0; i < 7; i++) f.wire([[s * 2.3, 2.7, 0.3], [s * 2.3 + Math.cos(i * 0.9) * 0.13, 2.95, 0.3 + Math.sin(i * 0.9) * 0.13], [s * 2.3 + Math.cos(i * 0.9) * 0.3, 2.9, 0.3 + Math.sin(i * 0.9) * 0.3]], 0.03, COLD.blackLight, 4);
    for (let k = 0; k < 5; k++) f.sheet([s * (2.3 - k * 0.12), 0.3, 0.2 - k * 0.12], [s * (2.18 - k * 0.12), 0.3, 0.08 - k * 0.12], [s * (2.18 - k * 0.12), 2.7, 0.08 - k * 0.12], [s * (2.3 - k * 0.12), 2.7, 0.2 - k * 0.12], k % 2 ? COLD.black : COLD.blackLight);
  }
  f.band(Array.from({ length: 13 }, (_, i): Flat => [-2.4 + i * 0.4, 2.62 - 0.14 * Math.abs(Math.sin(i * 0.79))]), 0.24, COLD.blackLight, 0.34);
  f.band(Array.from({ length: 13 }, (_, i): Flat => [-2.4 + i * 0.4, 2.5 - 0.14 * Math.abs(Math.sin(i * 0.79))]), 0.04, COLD.silver, 0.36);
  // Rails with rollers across the van: here the coffins run.
  for (const z of COFFINS.rows) for (const e of SIDES) {
    b.box(0, 0.004, z + e * COFFINS.hd * 0.6, COFFINS.out * 2 + COFFINS.hw * 2 - 0.2, 0.03, 0.06, COLD.silverDeep, "b");
    for (let i = 0; i < 12; i++) b.bar([-2.9 + i * 0.527, 0.03, z + e * COFFINS.hd * 0.6 - 0.07], [-2.9 + i * 0.527, 0.03, z + e * COFFINS.hd * 0.6 + 0.07], 0.022, COLD.silver, 5);
  }
}
function wreath(f: Brush): void {
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    f.in({ x: Math.cos(a) * 0.34, y: Math.sin(a) * 0.34, z: 0.03, roll: a }).slab(0, -0.09, 0, 0.17, 0.2, 0.1, 0.04, i % 3 ? look("#3d5a62") : look("#54727a"));
    if (i % 3 === 0) f.lathe(Math.cos(a) * 0.36, Math.sin(a) * 0.36 - 0.03, 0.11, [[0, 0], [0.05, 0.02], [0.05, 0.05], [0, 0.07]], COLD.letter, 6);
  }
  for (const s of SIDES) f.band([[0, -0.34], [s * 0.14, -0.62], [s * 0.1, -0.86]], 0.1, COLD.silver, 0.1);
}
/** Three candles on a bracket; they burn pale, and warm nobody. */
function candles(f: Brush, seed: number): void {
  f.wire([[0, 1.32, -0.12], [0, 1.24, 0], [0, 1.36, 0.02]], 0.02, COLD.silver, 5);
  f.bar([-0.2, 1.4, 0.02], [0.2, 1.4, 0.02], 0.018, COLD.silver, 5);
  for (const x of [-0.2, 0, 0.2]) {
    const h = 0.16 + 0.05 * Math.sin(seed * 3 + x * 9);
    f.lathe(x, 1.4, 0.02, [[0.06, 0], [0.065, 0.02], [0.028, 0.03], [0.026, h]], COLD.wax, 7);
    f.lathe(x, 1.4 + h, 0.02, [[0.008, 0], [0.026, 0.045], [0, 0.14]], COLD.flame, 6);
  }
}

export function rearHalf(b: Brush): void {
  const t = b.in({ x: TWIN.x });
  roofCar(t);
  mailCar(t);
  sleeperCar(t);
  mourningVan(t);
  bellows(t, sleeper[1] + 0.1, mail[0] - 0.1, 1.42, 2.56);
  bellows(t, mourning[1] + 0.1, sleeper[0] - 0.1, 1.42, 2.56);
}
/** Moonlight, that comes in where a door or a window stands open; candles; and blue night lamps in the sleeper. */
export function rearLamps(): Glim[] {
  const x = TWIN.x;
  const cold = "#a9b9ee";
  return [
    ...[88, 95, 102].map((z) => glim(x, CAR.roof + 2, z, MOON, 0.42, 7)), glim(x, 3.2, 80.5, MOON, 0.6, 6),
    glim(x + 2.4, 2.6, MAIL.doors.z, MOON, 1, 6.5), glim(x - 2.4, 2.6, MAIL.doors.z, MOON, 1, 6.5), glim(x + 2.4, 2.4, 70, MOON, 0.7, 5.5), glim(x - 2.4, 2.4, 70, MOON, 0.7, 5.5), glim(x, 2.6, 75.8, MOON, 0.7, 5), glim(x - 3, 1.8, 58.8, "#ffd08a", 0.5, 2.6),
    ...BUNKS.berths.map((z) => glim(x, 2.9, z, MOON, 0.75, 4.6)), ...BUNKS.berths.flatMap((z) => SIDES.map((s) => glim(x + s * 3.2, 1.7, z, "#93a8ec", 0.6, 2.4))),
    ...[10.6, 14.4, 21.6, 25.4, 28.4].flatMap((z) => SIDES.map((s) => glim(x + s * 3, 1.7, z, cold, 0.62, 4.6))), glim(x + 3, 2.2, VAN_DOOR.z, "#ffc78a", 0.9, 4.2),
  ];
}
export const rearShades = (): Shade[] => [
  ...shadesOf(TWIN.x, ...mail, SIDES.map((s) => ({ s, ...MAIL.doors }))), { x: TWIN.x, z: (MAIL.rack.z[0] + MAIL.rack.z[1]) / 2, hw: 0.3, hd: 4, low: -1, high: 2.3 },
  ...shadesOf(TWIN.x, ...sleeper), ...BUNKS.blocks.flatMap((z) => SIDES.map((s): Shade => ({ x: TWIN.x + s * 3.2, z, hw: 0.8, hd: 0.9, low: -1, high: 2.4 }))),
  ...shadesOf(TWIN.x, ...mourning, [{ s: 1, ...VAN_DOOR }]), { x: TWIN.x, z: 95, hw: 4.2, hd: 11, high: 3.2 },
];
