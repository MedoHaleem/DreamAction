import { BOARDS, CARS, GOODS } from "../../../src/levels/places/train-plan";
import { FINE_STROKES, LONG_STROKES, type Look, random, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Brush, INK, look } from "./train-brush";
import { CAR, endWall, inner, lantern, outer, plankFloor, ridge, roofDeck, SIDES, underframe } from "./train-cars";

/**
 * The goods wagon, in pieces: bays of floor, wall and roof that tear off one after another from behind, and the front
 * that holds. Each bay has its middle at the origin. Below them the bare frame stays with its wheels, and one looks down
 * between its beams.
 */

const L = BOARDS.long;
const [RED, RED_DEEP, RED_LIGHT] = [look("#6e4058"), look("#543149"), look("#8d5870")];
const [WARM, WARM_DEEP, STRAW, STRAW_DEEP] = [look("#7f594a"), look("#64453f"), look("#c2a468"), look("#a3834e")];
const HEAD = 2.72;

/** Boards as a mill leaves them: no two of one colour, each ending somewhere else, held by nails. `at` lays a piece of one in place. */
const BOARD = ["#6f4a3c", "#7d5643", "#5f4340", "#8a6249", "#74504a", "#664a50"].map((color, i): Look => look(color, Skin.wood, { map: LONG_STROKES, id: 181 + i }));
const [GAP, NAIL, CHALK, HEMP] = [look("#2c1f2e", 0, { id: 188, map: FINE_STROKES }), look("#8f8aa0", 0, { id: 189, map: FINE_STROKES }), look("#a99a90", 0, { id: 190, map: FINE_STROKES }), look("#8d7350", 0, { id: 191, map: FINE_STROKES })] as const;
export function bayFloor(b: Brush): void {
  for (const [z, wide, tone] of [[-0.53, 0.51, INK.planks], [0, 0.53, INK.planksDeep], [0.53, 0.51, INK.planks]] as const) {
    b.box(0, -0.09, z, CAR.in * 2, 0.09, wide, tone);
    for (const x of [-3.2, -1.1, 1.1, 3.2]) b.lathe(x, 0, z, [[0.035, 0], [0, 0.008]], INK.steel, 5);
  }
  const next = random(733);
  for (let i = 0; i < 6; i++) {
    const [z0, z1] = [-L / 2 + (i * L) / 6 + 0.008, -L / 2 + ((i + 1) * L) / 6 - 0.008];
    const cuts = [-CAR.in, -1.6 + ((i * 0.618) % 1) * 1.2 - 0.6, 1.4 + ((i * 0.382) % 1) * 1.4 - 0.7, CAR.in];
    for (let k = 0; k < 3; k++) {
      const [x0, x1] = [cuts[k]! + 0.008, cuts[k + 1]! - 0.008];
      const tone = look(["#6f5450", "#5e4544", "#7b5f58", "#665058"][Math.floor(next() * 4)]!, Skin.wood, { map: LONG_STROKES, id: 192 + ((i * 3 + k) % 9) });
      b.quad([x0, 0.004, z1], [x1, 0.004, z1], [x1, 0.004, z0], [x0, 0.004, z0], tone);
      for (const x of [x0 + 0.06, x1 - 0.06]) b.box(x, 0.004, (z0 + z1) / 2, 0.03, 0.004, 0.03, NAIL, "b");
    }
  }
  // Straw that the wind has swept to the sides, and a few stalks everywhere.
  for (let i = 0; i < 46; i++) {
    const far = i % 5 ? 2.5 + 1.4 * Math.abs(Math.sin(i * 3.7)) : 2.4 * Math.abs(Math.sin(i * 1.3));
    const [x, z, a, l] = [(i % 2 ? 1 : -1) * far, (((i * 0.618) % 1) - 0.5) * (L - 0.2), Math.sin(i * 7.1) * 1.4, 0.1 + 0.05 * (i % 4)];
    const [dx, dz] = [Math.cos(a) * l, Math.sin(a) * l];
    b.bar([x - dx, 0.012, z - dz * 0.6], [x + dx, 0.018 + 0.01 * (i % 3), z + dz * 0.6], 0.008, i % 3 ? STRAW : STRAW_DEEP, 3);
  }
  for (const x of [-2.6, 0, 2.6]) b.box(x, -0.24, 0, 0.16, 0.15, L, INK.woodDeep);
}

/** A side wall, `long` metres of it around the origin; `leaf` with a piece of the door that was pushed open hanging outside. */
export function bayWall(b: Brush, side: 1 | -1, long = L, leaf = false): void {
  const [f, g] = [outer(b, side, 0), inner(b, side, 0)];
  const n = 12;
  const high = CAR.ceiling + 0.02 - CAR.sill;
  for (let i = 0; i < n; i++) {
    const [y0, y1] = [CAR.sill + (i * high) / n, CAR.sill + ((i + 1) * high) / n];
    f.plate(-long / 2, long / 2, y0 + 0.012, y1 - 0.012, [], i % 2 ? RED : RED_DEEP, i % 2 ? 0 : 0.012);
    if (y1 > 0) g.plate(-long / 2, long / 2, Math.max(0, y0), y1, [], i % 2 ? WARM : WARM_DEEP, 0);
  }
  boarded(g, long, side);
  const posts = Math.max(1, Math.round(long / L));
  for (let i = 0; i < posts; i++) {
    const x = -long / 2 + ((i + 0.5) * long) / posts;
    f.box(x, CAR.sill, 0.03, 0.16, CAR.slope - CAR.sill, 0.08, RED_LIGHT, "n");
    g.box(x, 0, 0.03, 0.15, CAR.ceiling, 0.07, INK.wood, "n");
    for (const y of [0.5, 1.6, 2.6]) g.in({ x, y, z: 0.065, nod: Math.PI / 2 }).lathe(0, 0, 0, [[0.03, 0], [0, 0.018]], INK.steel, 5);
  }
  // What is cut can be seen once its neighbour is gone.
  for (const s of SIDES) b.quad(...((s * side > 0 ? [[side * CAR.in, CAR.sill, s * long / 2], [side * CAR.out, CAR.sill, s * long / 2], [side * CAR.out, CAR.ceiling, s * long / 2], [side * CAR.in, CAR.ceiling, s * long / 2]] : [[side * CAR.out, CAR.sill, s * long / 2], [side * CAR.in, CAR.sill, s * long / 2], [side * CAR.in, CAR.ceiling, s * long / 2], [side * CAR.out, CAR.ceiling, s * long / 2]]) as [Vec3, Vec3, Vec3, Vec3]), INK.wood);
  if (!leaf) return;
  const door = f.in({ z: 0.16 });
  door.box(0, -0.2, 0, long, 2.95, 0.08, RED);
  for (const y of [-0.2, 1.2, 2.6]) door.box(0, y, 0.06, long, 0.14, 0.05, RED_LIGHT, "n");
  door.in({ y: 1.28, roll: 1.05 }).box(0, -0.07, 0.055, 1.62 / Math.cos(1.05) * 0.86, 0.14, 0.04, RED_LIGHT, "n");
  f.box(0, HEAD + 0.04, 0.12, long, 0.1, 0.08, INK.iron);
}

/** The inside of a side wall: narrow boards over dark gaps, a rail with hooks, a strap of iron, and the marks of those who loaded here. */
function boarded(g: Brush, long: number, side: 1 | -1): void {
  const next = random(side > 0 ? 811 : 823);
  g.plate(-long / 2, long / 2, 0, CAR.ceiling, [], GAP, 0.004);
  const rows = 18;
  const each = CAR.ceiling / rows;
  for (let i = 0; i < rows; i++) {
    const pieces = Math.max(1, Math.round(long / 1.9));
    const cuts = [-long / 2, ...Array.from({ length: pieces - 1 }, (_, k) => -long / 2 + ((k + 0.7 + ((i * 0.618) % 1) * 0.6) * long) / pieces), long / 2];
    for (let k = 0; k + 1 < cuts.length; k++) {
      const [x0, x1] = [cuts[k]! + (k ? 0.006 : 0), cuts[k + 1]! - (k + 2 < cuts.length ? 0.006 : 0)];
      g.plate(x0, x1, i * each + 0.009, (i + 1) * each - 0.009, [], BOARD[Math.floor(next() * BOARD.length)]!, 0.01);
      for (const x of [x0 + 0.05, x1 - 0.05]) g.box(x, (i + 0.5) * each - 0.014, 0.012, 0.026, 0.026, 0.008, NAIL, "n");
      // A knot, here and there.
      if (next() < 0.35) g.box(x0 + (x1 - x0) * next(), (i + 0.35) * each, 0.011, 0.05, 0.035, 0.003, GAP, "nb");
    }
  }
  for (const y of [0.98, 2.2]) g.box(0, y, 0.03, long, 0.07, 0.04, look("#4a4766", Skin.stone, { map: FINE_STROKES, id: 187 }), "n");
  // Strokes in chalk, five by five: somebody has counted what came in.
  const from = -long / 2 + 0.22;
  for (let n = 0; n < 2; n++) {
    for (let k = 0; k < 4; k++) g.band([[from + n * 0.3 + k * 0.045, 1.5], [from + n * 0.3 + k * 0.045 + 0.012, 1.66]], 0.013, CHALK, 0.014);
    g.band([[from + n * 0.3 - 0.03, 1.53], [from + n * 0.3 + 0.17, 1.63]], 0.013, CHALK, 0.016);
  }
  const hook = long / 2 - 0.28;
  g.wire([[hook, 2.26, 0.06], [hook, 2.22, 0.14], [hook, 2.12, 0.15], [hook, 2.09, 0.1]], 0.014, INK.ironLight, 5);
  if (side < 0) return;
  // A coil of rope hangs from it.
  for (let turn = 0; turn < 3; turn++) g.wire(Array.from({ length: 13 }, (_, i): Vec3 => {
    const a = (i / 12) * Math.PI * 2 + turn;
    return [hook + Math.sin(a) * (0.13 + turn * 0.012), 1.92 + Math.cos(a) * (0.2 + turn * 0.015), 0.09 + turn * 0.025];
  }), 0.017, HEMP, 5);
}
/** What travels in the net under the ceiling: a case with straps, a wicker hamper, a sack with its neck tied. */
function luggage(net: Brush, kind: number): void {
  if (kind === 0) {
    const [hide, dark] = [look("#74413a", 0, { map: FINE_STROKES }), look("#3f2a34", 0, { map: FINE_STROKES })];
    net.slab(0, 0, 0, 0.76, 0.32, 0.4, 0.04, hide, look("#955c4a", 0, { map: FINE_STROKES }));
    net.box(0, 0.2, 0, 0.775, 0.018, 0.415, dark, "tb");
    for (const x of [-0.22, 0.22]) {
      net.box(x, -0.004, 0, 0.05, 0.332, 0.416, dark);
      net.box(x, 0.17, 0.21, 0.07, 0.06, 0.012, INK.brass, "n");
    }
    net.wire([[-0.09, 0.2, 0.21], [-0.07, 0.15, 0.25], [0.07, 0.15, 0.25], [0.09, 0.2, 0.21]], 0.014, dark, 5);
    net.box(0.33, 0.07, 0.203, 0.09, 0.1, 0.004, INK.linen, "n");
  } else if (kind === 1) {
    const [cane, deep] = [look("#8f7250", 0, { map: FINE_STROKES }), look("#5f4838", 0, { map: FINE_STROKES })];
    net.box(0, 0, 0, 0.7, 0.36, 0.38, deep);
    for (let row = 0; row < 7; row++) for (let k = 0; k < 9; k++) {
      net.box(-0.311 + k * 0.0777, 0.01 + row * 0.051, 0.2, 0.07, 0.04, (row + k) % 2 ? 0.02 : 0.006, cane, "nb");
      if (k < 5) for (const s of SIDES) net.box(s * 0.352, 0.01 + row * 0.051, -0.15 + k * 0.075, (row + k) % 2 ? 0.016 : 0.006, 0.04, 0.068, cane, "b");
    }
    for (const y of [0.24, 0.35]) net.box(0, y, 0, 0.74, 0.03, 0.42, look("#a5855a", 0, { map: FINE_STROKES }));
    net.box(0, 0.2, 0.215, 0.09, 0.08, 0.02, INK.leather, "n");
  } else {
    const sack = look("#83735f", 0, { map: FINE_STROKES });
    net.lathe(0, 0, 0, [[0.22, 0], [0.31, 0.07], [0.32, 0.18], [0.24, 0.29], [0.07, 0.35], [0.05, 0.38], [0.12, 0.46], [0, 0.44]], sack, 12);
    net.lathe(0, 0.345, 0, [[0.075, 0], [0.08, 0.02], [0.07, 0.045]], INK.leather, 10);
    net.box(0, 0.12, 0.3, 0.2, 0.12, 0.025, look("#a08d74", 0, { map: FINE_STROKES }), "n");
  }
}

/** Ceiling, beam and roof of a bay. Where the doors are open, the lintel over them hangs on it. */
export function bayRoof(b: Brush, isOpen: boolean, long = L): void {
  b.quad([-CAR.in, CAR.ceiling, -long / 2], [CAR.in, CAR.ceiling, -long / 2], [CAR.in, CAR.ceiling, long / 2], [-CAR.in, CAR.ceiling, long / 2], WARM_DEEP);
  for (const z of [-0.25, 0.25]) b.box(0, CAR.ceiling - 0.012, z * long, CAR.in * 2, 0.012, 0.02, INK.woodDeep, "t");
  b.box(0, CAR.ceiling - 0.16, 0, CAR.in * 2, 0.16, 0.18, INK.wood);
  for (const s of SIDES) b.bar([s * (CAR.in - 0.05), CAR.ceiling - 0.62, 0], [s * (CAR.in - 0.7), CAR.ceiling - 0.1, 0], 0.055, INK.wood, 5);
  roofDeck(b, -long / 2, long / 2, { pattern: false, back: false, front: false });
  ridge(b, -long / 2, long / 2, () => INK.windowDim);
  for (const s of SIDES) b.sheet([-CAR.in, CAR.ceiling, s * long / 2], [CAR.in, CAR.ceiling, s * long / 2], [CAR.in, CAR.roof, s * long / 2], [-CAR.in, CAR.roof, s * long / 2], INK.wood);
  if (!isOpen) return;
  for (const side of SIDES) {
    const [f, g] = [outer(b, side, 0), inner(b, side, 0)];
    f.plate(-long / 2, long / 2, HEAD, CAR.slope, [], RED);
    g.plate(-long / 2, long / 2, HEAD, CAR.ceiling, [], WARM);
    b.box(side * (CAR.in + CAR.out) / 2, HEAD - 0.02, 0, 0.24, 0.05, long, INK.iron);
    f.box(0, HEAD + 0.04, 0.12, long, 0.1, 0.08, INK.iron);
    for (const x of [-0.4, 0.4]) f.box(x, HEAD - 0.02, 0.13, 0.06, 0.24, 0.12, INK.ironLight);
  }
}
/** The posts beside the open doors, and the rope across them that would hold nobody: one span of it, from bay to bay. */
export function rope(b: Brush): void {
  for (const side of SIDES) {
    const x = side * (CAR.in + 0.1);
    b.wire(Array.from({ length: 7 }, (_, i): Vec3 => [x, 0.94 - 0.13 * Math.sin((i / 6) * Math.PI), -L / 2 + (i * L) / 6]), 0.024, INK.leatherLight, 5);
    b.lathe(x, -0.09, L / 2, [[0.055, 0], [0.045, 0.09], [0.035, 1], [0.06, 1.05], [0, 1.1]], INK.iron, 6);
    b.box(x, -0.12, 0, 0.22, 0.12, L, INK.iron);
  }
}
/** Broken ends of planks, all around the hole that is left: at the edge, looking back. */
export function splinters(b: Brush): void {
  const tooth = (k: number): number => 0.12 + 0.34 * Math.abs(Math.sin(k * 2.7 + 0.6)) * (k % 3 ? 1 : 0.45);
  for (let i = 0; i < 26; i++) {
    const [x0, x1] = [-CAR.in + (i * CAR.in * 2) / 26, -CAR.in + ((i + 1) * CAR.in * 2) / 26];
    for (const [y, one, salt] of [[-0.03, INK.woodLight, 0], [CAR.ceiling + 0.06, INK.woodLight, 9]] as const) {
      const m = x0 + (x1 - x0) * (0.25 + 0.5 * Math.abs(Math.sin(i * 1.9 + salt)));
      b.box((x0 + x1) / 2, y - 0.03, -0.02, x1 - x0 - 0.02, 0.05, 0.05, one);
      b.tri([x0, y, 0], [x1, y, 0], [m, y + 0.01, -tooth(i + salt)], one);
      b.tri([x1, y - 0.03, 0], [x0, y - 0.03, 0], [m, y - 0.02, -tooth(i + salt)], INK.woodDeep);
    }
  }
  for (const s of SIDES) for (let i = 0; i < 11; i++) {
    const [y0, y1] = [i * 0.3, (i + 1) * 0.3];
    const [x, m] = [s * (CAR.in + 0.09), y0 + 0.3 * Math.abs(Math.sin(i * 2.3 + s))];
    b.sheet([x, y0, 0], [x, y1, 0], [x, m + 0.02, -tooth(i + s * 5)], [x, m, -tooth(i + s * 5)], INK.woodLight);
  }
}

/** The end wall behind: it goes with the first bay. */
export function rearEnd(b: Brush): void {
  endWall(b, -L / 2, 1, true, true, "goods");
  endWall(b, -L / 2, -1, false, true, "goods");
}
export function stableLamp(b: Brush): void {
  b.bar([0, CAR.ceiling - 0.16, 0], [0, 2.98, 0], 0.014, INK.iron, 4);
  lantern(b.in({ y: 2.48 }));
}

/** Everything in front of the last board, with the frame and the wheels of the whole wagon: in the train's own metres. */
export function goodsFront(b: Brush): void {
  const [z0, z1] = [BOARDS.firm, CARS.goods[1]];
  const [zc, long] = [(z0 + z1) / 2, z1 - z0];
  plankFloor(b, z0, z1, CAR.in);
  b.box(0, -0.12, zc, CAR.in * 2, 0.11, long, INK.woodDeep, "t");
  // Iron plates by the door, where thousands of crates went over the sill: this much is firm.
  b.box(0, 0, z0 + 0.09, CAR.in * 2, 0.012, 0.18, INK.ironLight, "b");
  for (let i = 0; i < 14; i++) b.lathe(-3.7 + i * 0.57, 0.012, z0 + 0.09, [[0.035, 0], [0.02, 0.012], [0, 0.014]], INK.steel, 5);
  const m = b.in({ z: zc });
  for (const side of SIDES) bayWall(m, side, long);
  bayRoof(m, false, long);
  endWall(b, z1, -1, true, true, "goods");
  endWall(b, z1, 1, false, true, "goods");
  underframe(b, CARS.goods[0], z1, undefined, z0);
  // Bare beams across under the boards, and a pipe along them: what is left to stand over.
  for (let i = 0; i < 5; i++) b.box(0, CAR.sill - 0.2, CARS.goods[0] + 1.9 + i * 3.8, CAR.out * 2 - 0.4, 0.16, 0.14, INK.iron);
  for (const s of SIDES) {
    const net = inner(b, s, 166, 2.3);
    for (const z of [0.1, 0.4]) net.bar([-1.3, 0, z], [1.3, 0, z], 0.03, INK.wood, 5);
    for (let i = 0; i < 3; i++) luggage(net.in({ x: -0.86 + i * 0.86, y: 0.03, z: 0.26, turn: (i % 3) * 0.1 }), (i + (s > 0 ? 1 : 0)) % 3);
  }
  stableLamp(b.in({ x: -1.9, z: 165.9 }));
}

/** A bale of hay to sit on, a blanket over it, and what somebody had with him who rode here without a ticket. */
export function bale(b: Brush): void {
  const { hw, hd, high } = GOODS.bale;
  const [hay, light] = [look("#a3834e"), look("#c2a468")];
  b.slab(0, 0, 0, hw * 2, high, hd * 2, 0.06, hay, light);
  for (const z of [-0.3, 0.3]) b.box(0, 0.005, z, hw * 2 + 0.02, high + 0.005, 0.03, INK.leather);
  for (let i = 0; i < 26; i++) {
    const [z, y] = [-hd + 0.08 + ((i * 0.618) % 1) * (hd * 2 - 0.16), 0.08 + ((i * 0.37) % 1) * (high - 0.16)];
    b.bar([-hw, y, z], [-hw - 0.07 - 0.05 * (i % 3), y + 0.03 * ((i % 5) - 2), z + 0.05 * ((i % 3) - 1)], 0.007, light, 3);
  }
  b.slab(0.02, high, -0.24, hw * 1.7, 0.05, 0.56, 0.02, INK.velvet, INK.velvetLight);
  for (const z of [-0.42, -0.24, -0.06]) b.box(0.02, high + 0.05, z, hw * 1.7, 0.004, 0.035, INK.linenShade);
  lantern(b.in({ x: 0.12, y: high, z: 0.36, scale: 0.8 }));
  b.lathe(-0.2, high, 0.24, [[0.04, 0], [0.045, 0.09]], INK.steel, 8);
}
