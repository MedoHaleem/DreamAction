import { Matrix4 } from "three";
import { CRANK, DOMINO, HAND, JACK, PAPER } from "../../../src/levels/places/midnight-plan";
import { hex, type PaintMesh } from "../../../src/ui/campaign/town/mesh";
import { around, fine, frameAt, L, lit, type Look, orb, placed, type Ring, T, tint, tube, type Vec3 } from "./midnight-kit";

/**
 * The toys, each built around its own zero. Four follow flat views, whose numbers are in `parts.json` beside
 * them (`docs/campaign/reference/views/midnight-horse`, `-jackbox`, `-limelight` and `-hand`).
 */

const { sin, cos, PI, abs } = Math;

// ---------- The horse ----------

/** Off the side view: pixels of a picture in which the pole is 1024 high, and 2.72 m here. The horse looks along +z. */
const PX = 2.72 / 1024;
const ring = (px: number, py: number, w: number, h: number, x = 0): Ring => ({ z: (512 - px) * PX, y: (1024 - py) * PX, w: w * PX, h: h * PX, x: x * PX });
export function horse(m: PaintMesh, coat: Look = T.horse, trim: Look = L.gilt): void {
  const dark = lit(coat, 0.62);
  tube(m, [ring(832, 545, 24, 40), ring(812, 535, 74, 82), ring(760, 522, 106, 98), ring(660, 535, 116, 104), ring(540, 545, 120, 113), ring(440, 544, 118, 118), ring(350, 530, 110, 108), ring(290, 520, 88, 86), ring(262, 530, 40, 44)], coat, 14);
  tube(m, [ring(345, 500, 78, 88), ring(330, 420, 62, 72), ring(316, 340, 50, 58), ring(300, 270, 44, 52), ring(280, 222, 42, 46)], coat, 12);
  tube(m, [ring(296, 212, 34, 34), ring(262, 226, 50, 56), ring(225, 262, 52, 50), ring(180, 312, 38, 40), ring(146, 344, 34, 36), ring(118, 352, 24, 24)], coat, 12);
  const s = (px: number, py: number, x: number): Vec3 => [x * PX, (1024 - py) * PX, (512 - px) * PX];
  for (const side of [-1, 1]) {
    m.lathe(...s(250, 185, side * 40), [[17 * PX, 0], [20 * PX, 22 * PX], [0, 64 * PX]], fine(coat), 6);
    orb(m, ...s(214, 246, side * 50), 11 * PX, { color: hex("#eef3ff"), glow: 0.9 }, 7);
    // The bridle: a cheek strap with its boss, and the noseband.
    m.wire([s(275, 175, side * 44), s(275, 232, side * 52), s(180, 342, side * 40)], 6 * PX, trim);
    m.wire([s(275, 232, side * 53), s(278, 326, side * 50)], 6 * PX, trim);
    orb(m, ...s(275, 232, side * 53), 14 * PX, trim, 7);
  }
  // Legs in mid gallop, each off the side view, a hoof at its end.
  const leg = (x: number, rows: readonly (readonly [number, number, number])[]): void => {
    tube(m, rows.map(([px, py, r]) => ring(px, py, r * 0.92, r, x)), coat, 8);
    const [a, b] = [rows.at(-2)!, rows.at(-1)!];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const long = Math.hypot(dx, dy);
    tube(m, [ring(b[0], b[1], 25, 25, x), ring(b[0] + (dx / long) * 22, b[1] + (dy / long) * 22, 30, 28, x), ring(b[0] + (dx / long) * 40, b[1] + (dy / long) * 40, 33, 31, x)], dark, 8);
    tube(m, [ring(b[0] + (dx / long) * 38, b[1] + (dy / long) * 38, 35, 33, x), ring(b[0] + (dx / long) * 44, b[1] + (dy / long) * 44, 35, 33, x)], trim, 8);
  };
  leg(60, [[330, 585, 53], [270, 622, 37], [190, 622, 32], [168, 690, 22], [148, 752, 20], [152, 788, 21]]);
  leg(-60, [[370, 590, 54], [310, 652, 38], [232, 690, 34], [262, 750, 22], [308, 794, 20], [350, 800, 21]]);
  leg(66, [[690, 590, 74], [700, 660, 54], [750, 735, 32], [700, 800, 22], [656, 842, 20], [646, 862, 21]]);
  leg(-66, [[752, 580, 80], [790, 660, 52], [832, 722, 32], [796, 810, 22], [776, 870, 20], [780, 896, 21]]);
  // The mane falls down one side, the forelock before the ears; the tail streams.
  const locks: readonly (readonly [number, number])[][] = [
    [[262, 168], [225, 176], [196, 206], [184, 240]], [[275, 166], [330, 190], [362, 250], [360, 330], [378, 402]], [[300, 170], [372, 214], [404, 290], [408, 370], [440, 460]], [[330, 190], [404, 246], [436, 330], [458, 410], [452, 452]],
  ];
  locks.forEach((lock, i) => tube(m, lock.map(([px, py], k) => ring(px, py, 20, k === 0 || k === lock.length - 1 ? 10 : 24, i === 0 ? 0 : 34 + i * 6)), tint(trim, 0.86 + i * 0.09), 7));
  for (const [i, off] of [-14, 4, 20].entries()) tube(m, [ring(808, 470, 12, 12, off * 0.4), ring(860, 448 + i * 6, 20, 22, off), ring(912, 486 + i * 10, 22, 26, off), ring(908 - i * 12, 580, 20, 26, off), ring(926 - i * 8, 660, 16, 20, off), ring(980 - i * 20, 712 - i * 12, 5, 6, off)], tint(trim, 0.82 + i * 0.12), 7);
  // Saddle cloth, saddle and straps.
  tube(m, [ring(686, 535, 124, 113), ring(674, 535, 126, 115), ring(452, 543, 127, 127), ring(440, 543, 125, 125)], T.candy, 14, 1.87);
  tube(m, [ring(572, 543, 124, 117), ring(548, 543, 124, 118)], T.leather, 14);
  for (const px of [690, 436]) tube(m, [ring(px + 6, px > 500 ? 535 : 543, 129, px > 500 ? 118 : 130), ring(px - 6, px > 500 ? 535 : 543, 129, px > 500 ? 118 : 130)], trim, 14, 1.87);
  tube(m, [ring(704, 352, 40, 13), ring(682, 384, 58, 20), ring(648, 424, 72, 25), ring(570, 440, 88, 28), ring(500, 418, 74, 26), ring(474, 384, 50, 20), ring(462, 356, 26, 11)], T.leather, 10);
  for (const [px, w, h] of [[300, 93, 92], [745, 111, 101], [772, 101, 97]] as const) tube(m, [ring(px + 7, 526, w, h), ring(px - 7, 526, w, h)], trim, 14);
  // The twisted pole.
  m.bar([0, 0, 0], [0, 4.6, 0], 13 * PX, L.brass, 8);
  m.wire(Array.from({ length: 56 }, (_, i): Vec3 => [sin(i * 0.9) * 13 * PX, i * 0.083, cos(i * 0.9) * 13 * PX]), 0.014, L.gilt, 3);
}

// ---------- The box that strikes ----------

/** 1.65 m wide and 1.55 m high in its views; here its side is that of the box in the plan. It lies on its back, its mouth along +z. */
const BOX = (JACK.r * 2) / 165;
export function jackbox(m: PaintMesh): void {
  placed(m, new Matrix4().makeRotationX(PI / 2).setPosition(0, JACK.r, -JACK.r), (p) => {
    const [w, h, t] = [165 * BOX, 155 * BOX, 7 * BOX];
    const f = frameAt(p, 0, 0, 0, 0);
    f.box(0, 0, 0, w, t, w, T.umber);
    for (let side = 0; side < 4; side++) {
      const g = frameAt(p, 0, 0, 0, (side * PI) / 2);
      g.box(0, 0, w / 2 - t / 2, w, h, t, T.umber);
      // Diamonds, four and a half across and three high.
      const [dw, dh] = [(w * 0.9) / 4.5, (h * 0.9) / 3];
      g.box(0, h * 0.05, w / 2, w * 0.92, h * 0.9, 0.02, T.cream);
      for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) {
        if (i % 2 || j % 2) continue;
        const [x, y] = [-w * 0.45 + (i * dw) / 2 + dw * 0.0, h * 0.05 + (j * dh) / 2];
        const clip = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
        const point = (a: number, b: number): Vec3 => [clip(a, -w * 0.455, w * 0.455), clip(b, h * 0.055, h * 0.945), w / 2 + 0.016];
        g.sheet([point(x - dw / 2, y), point(x, y - dh / 2), point(x + dw / 2, y), point(x, y + dh / 2)], [0, 0, 1], fine(T.candy));
      }
      for (const x of [-1, 1]) for (const y of [0, 1]) {
        g.box(x * (w / 2 - 14 * BOX), y ? h - 12 * BOX : 0, w / 2 + 0.02, 32 * BOX, 12 * BOX, 0.05, L.brass, { bevel: 0.02 });
        g.box(x * (w / 2 - 5 * BOX), y ? h - 32 * BOX : 0, w / 2 + 0.02, 13 * BOX, 32 * BOX, 0.05, L.brass, { bevel: 0.02 });
        const [ox, oy, oz] = g.at(x * (w / 2 - 8 * BOX), y ? h - 7 * BOX : 7 * BOX, w / 2 + 0.05);
        orb(p, ox, oy, oz, 0.035, L.bronze, 5);
      }
    }
    // The dark inside, and the lid behind the mouth.
    f.box(0, t, 0, w - t * 2, 0.02, w - t * 2, L.ink);
    f.box(0, h + 1 * BOX, -w / 2 - 10 * BOX, 152 * BOX, 126 * BOX, 6 * BOX, T.umber);
    for (const x of [-1, 1]) f.box(x * 73 * BOX, h + 1 * BOX, -w / 2 + 3 * BOX, 6 * BOX, 126 * BOX, 22 * BOX, T.amberwood);
    for (const y of [0, 120]) f.box(0, h + (1 + y) * BOX, -w / 2 + 3 * BOX, 152 * BOX, 6 * BOX, 22 * BOX, T.amberwood);
  });
}
/** The wing key on the lid, which turns; its zero is the middle of the wings. Amber while a shot jams it, cold otherwise. */
export function crank(m: PaintMesh, hot: boolean): void {
  const look: Look = hot ? { color: hex("#ffb02e"), glow: 0.75, map: L.steel.map } : L.steel;
  m.lathe(0, JACK.high - CRANK.up, 0, [[0.2, 0], [0.2, 0.05], [0.11, 0.08], [0.11, 0.14]], L.brass, 10);
  m.bar([0, JACK.high - CRANK.up, 0], [0, 0.1, 0], 0.055, look, 8);
  orb(m, 0, 0.12, 0, 0.1, look, 8);
  // Two wings, each a ring with a pin through it.
  for (const s of [-1, 1]) {
    m.wire(Array.from({ length: 13 }, (_, i): Vec3 => [s * (0.33 + 0.23 * cos((i * PI) / 6)), 0.03 + 0.23 * sin((i * PI) / 6), 0]), 0.07, look, 6);
    m.bar([0, 0.03, 0], [s * 0.12, 0.03, 0], 0.08, look, 6);
  }
}
/** A brass latch on the post of the gate, its zero where the bolt sits; it looks along +z. Gold as long as it holds the way shut. */
export function latch(m: PaintMesh, shut: boolean): void {
  const f = frameAt(m, 0, 0, 0, 0);
  f.box(0, -0.42, -0.08, 0.62, 0.84, 0.1, L.iron, { bevel: 0.04 });
  for (const y of [-0.34, 0.28]) for (const x of [-0.23, 0.23]) orb(m, x, y, 0.04, 0.045, L.brass, 6);
  const look: Look = shut ? { color: hex("#ffd75e"), glow: 0.9, map: L.steel.map } : L.steel;
  // The bolt, and the ring it is drawn by: across while it holds, hanging once it has sprung.
  if (shut) m.bar([-0.42, 0, 0.12], [0.42, 0, 0.12], 0.085, look, 8);
  else m.bar([-0.1, 0.1, 0.12], [0.16, -0.62, 0.14], 0.085, look, 8);
  m.wire(Array.from({ length: 11 }, (_, i): Vec3 => [(shut ? 0 : 0.1) + 0.15 * sin((i * PI) / 5), (shut ? -0.17 : -0.5) + 0.15 * cos((i * PI) / 5), 0.2]), 0.035, look, 6);
}
/** The padded glove, its cuff at zero and its knuckles along +z; and one metre of spring behind it, to be stretched. */
export function glove(m: PaintMesh): void {
  const k = BOX * 1.18;
  const row = (z: number, y: number, w: number, h: number): Ring => ({ z: z * k, y: y * k, w: w * k, h: h * k });
  tube(m, [row(0, 0, 26, 26), row(2, 0, 27, 27), row(22, 0, 26, 26), row(25, 0, 25, 25)], T.leatherLit, 14);
  tube(m, [row(24, 0, 24, 26), row(40, 1, 29, 32), row(62, 4, 32, 36), row(84, 7, 33, 35), row(97, 7, 31, 32), row(106, 5, 24, 25), row(111, 3, 12, 13), row(112, 3, 2, 3)], T.leather, 16);
  // The thumb lies along the side; a deep seam runs round where the fingers curl under, and laces close the cuff.
  tube(m, [{ ...row(30, 2, 8, 9), x: 25 * k }, { ...row(46, 5, 14, 15), x: 37 * k }, { ...row(70, 8, 15, 16), x: 41 * k }, { ...row(86, 9, 11, 12), x: 35 * k }, { ...row(92, 9, 3, 3), x: 31 * k }], T.leatherLit, 10);
  // The fingers, rolled back under the fist.
  tube(m, [{ ...row(107, -6, 16, 10) }, { ...row(102, -15, 26, 16) }, { ...row(86, -20, 29, 18) }, { ...row(68, -19, 27, 16) }, { ...row(56, -16, 20, 12) }, { ...row(52, -14, 4, 3) }], T.leatherLit, 12);
  m.wire(Array.from({ length: 9 }, (_, i): Vec3 => [(24 + 9 * sin((i * PI) / 8)) * k, (20 - 3 * sin((i * PI) / 8)) * k, (36 + i * 6.6) * k]), 0.022, L.ink, 5);
  for (const z of [4, 11, 18]) for (const x of [-1, 1]) m.bar([x * 10 * k, 27 * k, z * k], [-x * 10 * k, 27.5 * k, (z + 6) * k], 0.022, T.cream, 5);
  tube(m, [row(20, 0, 27.5, 27.5), row(22, 0, 29, 29), row(25, 0, 27.5, 28)], T.cream, 16);
}
export function spring(m: PaintMesh): void {
  const turns = 7;
  const n = turns * 9;
  m.wire(Array.from({ length: n + 1 }, (_, i): Vec3 => [sin((i / 9) * PI * 2) * 0.27, cos((i / 9) * PI * 2) * 0.27, i / n]), 0.04, L.steel, 5);
}

// ---------- The limelight ----------

/** 2.4 m high in its views; `LAMP` makes it three. The stand stays, the drum leans; its zero is its axle, 1.62 m up in the views. */
const LAMP = 1.25 / 100;
export const AXLE = 162 * LAMP;
export function lampStand(m: PaintMesh): void {
  const c = (v: number): number => v * LAMP;
  around(3, (a) => {
    m.wire([[0, c(28), 0], [sin(a) * c(24), c(34), cos(a) * c(24)], [sin(a) * c(48), c(14), cos(a) * c(48)], [sin(a) * c(70), c(3), cos(a) * c(70)]], c(5), L.iron, 6);
    m.lathe(sin(a) * c(66), 0, cos(a) * c(66), [[c(9), 0], [c(8), c(4)], [0, c(5)]], L.iron, 7);
  });
  m.lathe(0, c(12), 0, [[c(10), 0], [c(10), c(24)], [c(12), c(27)], [c(7), c(28)], [c(7), c(76)], [c(8), c(78)]], L.iron, 9);
  for (const y of [45, 63]) m.box(0, c(y), 0, c(21), c(7), c(14), L.iron, "");
  m.wire(Array.from({ length: 15 }, (_, i): Vec3 => {
    const a = PI / 2 + (i * PI) / 14;
    return [Math.sign(sin(a)) * abs(sin(a)) ** 0.62 * c(74), AXLE + cos(a) * c(77), 0];
  }), c(4.4), L.iron, 6);
  for (const s of [-1, 1]) m.bar([s * c(56), AXLE, 0], [s * c(80), AXLE, 0], c(12), L.bronze, 9);
  for (const s of [-1, 1]) m.lathe(s * c(76), AXLE - c(8), 0, [[0, 0], [c(7), c(2)], [c(7), c(14)], [0, c(16)]], L.iron, 8);
}
export function lampDrum(m: PaintMesh, color: Look = L.brass): void {
  const c = (v: number): number => v * LAMP;
  const row = (z: number, r: number): Ring => ({ z: c(z), y: 0, w: c(r), h: c(r) });
  tube(m, [row(-64, 20), row(-60, 36), row(-52, 48), row(-52, 58), row(-50, 62), row(-42, 62), row(-42, 60), row(37, 60), row(37, 62), row(46, 62), row(46, 64), row(54, 64), row(54, 56), row(58, 54), row(58, 41)], color, 18);
  tube(m, [row(56, 41), row(63, 38), row(67, 29), row(70, 16), row(71, 2)], { color: hex("#fdf6de"), glow: 2.3 }, 16);
  for (const z of [-46, 50]) around(14, (a) => orb(m, sin(a) * c(63), cos(a) * c(63), c(z), c(2.4), L.gilt, 4));
  m.lathe(0, c(58), 0, [[c(15), 0], [c(15), c(4)], [c(8), c(5)], [c(8), c(13)], [c(13), c(14)], [c(10), c(17)], [0, c(18)]], color, 10);
}

// ---------- The hand ----------

/** Off the top view: 385 pixels of palm are as wide as the round that he stands on. Fingers along +z, the wrist bends down into the night. */
export function hand(m: PaintMesh): void {
  const k = (HAND.r * 2) / 385;
  const [wood, dark] = [T.limewood, T.limewoodDark];
  const palmId = m.freshId();
  // The palm: a round block, hollowed a little by its lines, and flat where he stands.
  m.lathe(0, 0, 0, [[0, -2.5], [2.3, -2.42], [3.6, -1.7], [HAND.r + 0.08, -0.6], [HAND.r + 0.12, -0.16], [HAND.r - 0.06, 0], [0, 0]], { ...fine(wood), id: palmId }, 28);
  for (const [a, b, r] of [[-2.2, 0.5, 3.1], [-1.3, 0.9, 2.2], [0.9, 2.6, 2.7]] as const) m.wire(Array.from({ length: 10 }, (_, i): Vec3 => [sin(a + ((b - a) * i) / 9) * r - 0.6, 0.012, cos(a + ((b - a) * i) / 9) * r * 0.8 - 0.8]), 0.035, dark, 3);
  for (const r of [1.5, 2.6, 3.7]) m.lathe(0, 0.004, 0, [[r, 0], [r + 0.035, 0.012], [r + 0.07, 0]], fine(tint(wood, 0.8)), 26);
  // Mounds under the fingers and the thumb, just below where he walks, so that it is a hand and no plate.
  for (const [x, z, r] of [[-3.1, 2.5, 1.7], [-1.2, 3.6, 1.5], [1.1, 3.6, 1.5], [3, 2.6, 1.7], [3.5, -0.5, 1.8]] as const) orb(m, x, -0.12 - r, z, r, { ...wood, id: palmId }, 10);
  // Four fingers and a thumb of three rounds each, joints of dark wood, brass rings at the tips with their strings.
  const finger = (x: number, z: number, turn: number, r: number, long: number, curl: number): void => {
    let [out, up, lean] = [0, -0.7, 0.35];
    const spot = (o: number, u: number): Vec3 => [x + sin(turn) * o, u, z + cos(turn) * o];
    for (const [i, share] of [0.4, 0.33, 0.27].entries()) {
      orb(m, ...spot(out, up), r * 1.02, dark, 9);
      const [o1, u1] = [out + cos(lean) * long * share, up + sin(lean) * long * share];
      const [a, b] = [spot(out + cos(lean) * r * 0.5, up + sin(lean) * r * 0.5), spot(o1 - cos(lean) * r * 0.35, u1 - sin(lean) * r * 0.35)];
      m.bar(a, b, r * (1 - i * 0.07), { ...wood, id: m.freshId() }, 10);
      [out, up] = [o1, u1];
      lean += curl;
    }
    orb(m, ...spot(out, up), r * 0.86, wood, 9);
    const [tx, ty, tz] = spot(out, up + r);
    m.wire(Array.from({ length: 9 }, (_, i): Vec3 => [tx + sin((i * PI) / 4) * 0.16, ty + 0.12 + cos((i * PI) / 4) * 0.16, tz]), 0.04, L.gilt, 4);
    m.bar([tx, ty + 0.26, tz], [tx - x * 0.35, ty + 44, tz - 1], 0.035, T.string, 4);
  };
  [-150, -52, 46, 146].forEach((px, i) => finger(px * k * 0.86, 3.5 - abs(px * k) * 0.36, px * 0.0011, 35 * k * 0.92, [270, 360, 400, 350][i]! * k * 0.65, 0.4));
  finger(3.9, -0.4, 1.05, 34 * k * 0.92, 235 * k * 0.78, 0.36);
  // The wrist and the arm, far down.
  orb(m, 0, -3.1, -1.1, 2, dark, 12);
  m.lathe(0, -15, -1.1, [[1.5, 0], [1.95, 6], [2.1, 10.6], [1.7, 11.2]], fine(wood), 14);
  m.lathe(0, -5.4, -1.1, [[2.06, 0], [2.2, 0.1], [2.2, 0.4], [2.06, 0.5]], L.brass, 16);
}

// ---------- Dominoes, paper, puppets ----------

const PIPS: readonly (readonly (readonly [number, number])[])[] = [[], [[0, 0]], [[-1, 1], [1, -1]], [[-1, 1], [0, 0], [1, -1]], [[-1, 1], [1, 1], [-1, -1], [1, -1]], [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]], [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]]];
/** Stands on its short side, its foot at zero, and falls along +z: what is up then is its back. */
export function domino(m: PaintMesh, pips: readonly [number, number]): void {
  const { long, hw, thick } = DOMINO;
  const f = frameAt(m, 0, 0, 0, 0);
  f.box(0, 0, thick * 0.25, hw * 2, long, thick * 0.5, T.jet, { bevel: 0.04 });
  f.box(0, 0.02, -thick * 0.25, hw * 2 - 0.06, long - 0.04, thick * 0.5, T.bone, { bevel: 0.05 });
  // Pips on both faces: before he pushes them he sees their backs, afterwards he walks on them.
  for (const side of [-1, 1]) {
    const z = side * (thick / 2) + (side > 0 ? 0.012 : -0.016);
    const ink = side > 0 ? T.bone : T.jet;
    f.box(0, long / 2 - 0.03, z, hw * 1.7, 0.06, 0.015, side > 0 ? L.gilt : L.brass);
    pips.forEach((count, half) => PIPS[count]!.forEach(([px, py]) => {
      const [cx, cy] = [px * hw * 0.52, long * (0.25 + half * 0.5) + py * long * 0.14];
      for (let i = 0; i < 10; i++) {
        const [a, b] = [(i * PI) / 5, ((i + 1) * PI) / 5];
        f.sheet([[cx, cy, z], [cx + sin(a) * 0.24, cy + cos(a) * 0.24, z], [cx + sin(b) * 0.24, cy + cos(b) * 0.24, z], [cx, cy, z]], [0, 0, side], fine(ink));
      }
    }));
  }
}

/** What is painted on the screens in thin wash. All of it stays pale: a shadow behind the paper has to be the darkest thing on it. */
const WASH = { far: hex("#cfc9b4"), near: hex("#b3b6b2"), sun: hex("#dfa58f"), branch: hex("#94877a"), bloom: hex("#dd9f9c"), water: hex("#bcc4c4") } as const;

/** A paper screen in its frame, along z, foot at zero. Torn ones keep the frame and a few rags. */
export function screen(m: PaintMesh, hw: number, torn: boolean): void {
  const h = PAPER.high;
  const f = frameAt(m, 0, 0, 0, PI / 2);
  // Posts on feet, a rail that runs out at both ends and lifts a little, and brass where wood meets wood.
  for (const s of [-1, 1]) {
    f.box(s * hw, 0, 0, 0.16, h + 0.16, 0.2, T.umber, { bevel: 0.03 });
    f.box(s * hw, 0, 0, 0.2, 0.12, 0.62, T.umber, { bevel: 0.04 });
    f.box(s * hw, 0.12, 0, 0.18, 0.1, 0.36, T.amberwood, { bevel: 0.03 });
    f.box(s * (hw + 0.2), h + 0.13, 0, 0.5, 0.15, 0.24, tint(T.leather, 0.6), { bevel: 0.04, tilt: s * 0.16 });
    for (const y of [0.1, h * 0.5, h - 0.02]) f.box(s * hw, y, 0, 0.2, 0.18, 0.24, L.brass, { bevel: 0.02 });
  }
  f.box(0, h + 0.12, 0, hw * 2 + 0.1, 0.14, 0.24, tint(T.leather, 0.6), { bevel: 0.04 });
  for (const y of [0, h * 0.5, h]) if (!torn || y !== h * 0.5) f.box(0, y, 0, hw * 2, 0.12, 0.16, T.umber, { bevel: 0.03 });
  const shine: Look = { ...fine(T.paper), glow: 0.5 };
  const washId = m.freshId();
  const wash = (color: Look["color"], id = washId): Look => ({ color, glow: 0.44, map: shine.map!, id });
  for (let i = 0; i < 4; i++) {
    const [x0, x1] = [-hw + (i * hw) / 2 + 0.05, -hw + ((i + 1) * hw) / 2 - 0.05];
    if (!torn) {
      if (i) f.box(x0 - 0.05, 0.1, 0, 0.07, h - 0.1, 0.1, T.umber);
      for (const [y0, y1] of [[0.12, h * 0.5], [h * 0.5 + 0.12, h]] as const) for (const s of [-1, 1]) f.sheet([[x0, y0, s * 0.03], [x1, y0, s * 0.03], [x1, y1, s * 0.03], [x0, y1, s * 0.03]], [0, 0, s], shine);
      // Thin bars in the corners of every field, as on a door of lattice.
      for (const y of [h * 0.5 - 0.3, h - 0.3]) f.box((x0 + x1) / 2, y, 0, x1 - x0, 0.03, 0.074, T.umber);
      for (const x of [x0 + 0.24, x1 - 0.24]) f.box(x, h - 0.3, 0, 0.03, 0.3, 0.074, T.umber);
    } else for (const s of [-1, 1]) {
      f.sheet([[x0, h, s * 0.03], [x1, h, s * 0.03], [x1 - 0.3, h - 0.5 - (i % 2) * 0.7, s * 0.1], [x0 + 0.2, h - 1.1 + (i % 3) * 0.3, s * 0.12]], [0, 0, s], shine);
      f.sheet([[x0, 0.12, s * 0.03], [x1, 0.12, s * 0.03], [x1 - 0.4, 0.4 + (i % 2) * 0.35, s * 0.08], [x0 + 0.1, 0.3 + (i % 3) * 0.2, s * 0.08]], [0, 0, s], shine);
    }
  }
  if (torn) return;
  // A sun behind hills, mist over water, and a branch in blossom that comes in from above.
  for (const s of [-1, 1]) {
    const z = (k: number): number => s * (0.031 + k * 0.0012);
    const x = (v: number): number => v * s;
    const disc = (cx: number, cy: number, r: number, k: number, look: Look, n = 14): void => {
      for (let i = 0; i < n; i++) {
        const p = (a: number): Vec3 => [x(cx + sin(a) * r), cy + cos(a) * r, z(k)];
        const [a, b] = [(i * PI * 2) / n, ((i + 1) * PI * 2) / n];
        f.sheet([[x(cx), cy, z(k)], p(a), p(b), [x(cx), cy, z(k)]], [0, 0, s], look);
      }
    };
    disc(-0.95, 2.12, 0.4, 1, wash(WASH.sun, m.freshId()), 20);
    const hills = (k: number, look: Look, top: (v: number) => number): void => {
      for (let i = 0; i < 26; i++) {
        const [a, b] = [-hw + 0.08 + (i / 26) * (hw * 2 - 0.16), -hw + 0.08 + ((i + 1) / 26) * (hw * 2 - 0.16)];
        f.sheet([[x(a), 0.12, z(k)], [x(b), 0.12, z(k)], [x(b), top(b), z(k)], [x(a), top(a), z(k)]], [0, 0, s], look);
      }
    };
    hills(2, wash(WASH.far, m.freshId()), (v) => 1.2 + 0.62 * Math.max(0, 1 - abs(v + 0.7) / 0.95) + 0.42 * Math.max(0, 1 - abs(v - 1.1) / 0.9));
    hills(3, wash(WASH.near, m.freshId()), (v) => 0.72 + 0.26 * sin(v * 1.7 + 0.8) + 0.1 * sin(v * 4.1));
    const water = wash(WASH.water, m.freshId());
    hills(4, water, () => 0.42);
    for (let i = 0; i < 9; i++) {
      const [cx, cy] = [-1.9 + ((i * 1.37) % 3.8), 0.2 + (i % 4) * 0.055];
      f.sheet([[x(cx - 0.26), cy, z(5)], [x(cx + 0.26), cy, z(5)], [x(cx + 0.18), cy + 0.022, z(5)], [x(cx - 0.18), cy + 0.022, z(5)]], [0, 0, s], shine);
    }
    const twig = wash(WASH.branch, m.freshId());
    const line = (points: readonly (readonly [number, number])[], w: number): void => {
      for (let i = 0; i < points.length - 1; i++) {
        const [[ax, ay], [bx, by]] = [points[i]!, points[i + 1]!];
        const [wa, wb] = [w * (1 - i / points.length), w * (1 - (i + 1) / points.length)];
        f.sheet([[x(ax), ay - wa, z(6)], [x(bx), by - wb, z(6)], [x(bx), by + wb, z(6)], [x(ax), ay + wa, z(6)]], [0, 0, s], twig);
      }
    };
    line([[2.2, 2.95], [1.7, 2.72], [1.3, 2.74], [0.85, 2.52], [0.35, 2.5]], 0.05);
    line([[1.7, 2.72], [1.45, 2.42], [1.2, 2.3]], 0.03);
    line([[0.85, 2.52], [0.6, 2.75], [0.3, 2.84]], 0.024);
    const bloom = wash(WASH.bloom, m.freshId());
    for (const [cx, cy, r] of [[1.86, 2.88, 0.1], [1.5, 2.66, 0.08], [1.28, 2.84, 0.1], [1.18, 2.28, 0.09], [1.42, 2.5, 0.07], [0.9, 2.62, 0.09], [0.62, 2.44, 0.08], [0.34, 2.54, 0.08], [0.3, 2.88, 0.09], [0.62, 2.82, 0.06], [0.1, 2.1, 0.045], [0.52, 1.95, 0.045]] as const) disc(cx, cy, r, 7, bloom, 7);
    // Three birds far off.
    for (const [cx, cy] of [[-0.1, 2.9], [-0.4, 2.76], [-0.62, 2.96]] as const) for (const w of [-1, 1]) f.sheet([[x(cx), cy, z(7)], [x(cx + w * 0.1), cy + 0.05, z(7)], [x(cx + w * 0.17), cy + 0.03, z(7)], [x(cx + w * 0.1), cy + 0.072, z(7)]], [0, 0, s], twig);
  }
}

const DRESS = [[T.candy, T.sugar], [T.paperNight, L.gilt], [T.mint, T.cream], [T.berry, T.paper], [T.tapeRed, T.jet]] as const;
/** A puppet that hangs by its strings, without its head: 1.45 m from its shoes to its neck, which is zero. */
export function puppet(m: PaintMesh, kind: number, slump = 0): void {
  const [cloth, trim] = DRESS[kind % DRESS.length]!;
  const wood = fine(T.limewood);
  m.lathe(0, -0.62, 0, [[0.3, 0], [0.33, 0.04], [0.2, 0.3], [0.21, 0.5], [0.1, 0.6], [0.05, 0.64]], fine(cloth), 10);
  m.lathe(0, -0.64, 0, [[0.33, 0], [0.36, 0.03], [0.33, 0.08]], fine(trim), 10);
  for (let i = 0; i < 3; i++) orb(m, 0, -0.12 - i * 0.13, 0.19 + i * 0.012, 0.028, fine(trim), 5);
  for (const s of [-1, 1]) {
    const [elbow, wrist]: Vec3[] = [[s * (0.36 + 0.05 * (kind % 2)), -0.36 + slump, 0.04], [s * (0.3 + 0.12 * (kind % 3)), -0.68 + slump * 2.2 + 0.14 * (kind % 2), 0.12]];
    orb(m, s * 0.21, -0.1, 0, 0.075, cloth, 7);
    m.bar([s * 0.21, -0.1, 0], elbow!, 0.05, wood, 6);
    orb(m, ...elbow!, 0.055, T.limewoodDark, 6);
    m.bar(elbow!, wrist!, 0.042, wood, 6);
    orb(m, ...wrist!, 0.065, wood, 6);
    const knee: Vec3 = [s * 0.13, -0.94, 0.06 * (kind % 3)];
    const foot: Vec3 = [s * 0.14, -1.32, 0.02 - 0.05 * (kind % 2)];
    m.bar([s * 0.11, -0.6, 0], knee, 0.058, wood, 6);
    orb(m, ...knee, 0.062, T.limewoodDark, 6);
    m.bar(knee, foot, 0.048, wood, 6);
    m.box(foot[0], foot[1] - 0.1, foot[2] + 0.05, 0.11, 0.1, 0.24, fine(trim), "");
    m.bar(wrist!, [s * 0.34, 1.5, 0], 0.01, T.string, 3);
    m.bar(knee, [s * 0.16, 1.5, -0.24], 0.01, T.string, 3);
  }
  // The cross that its strings hang from, and its own cord.
  m.box(0, 1.5, 0, 0.8, 0.05, 0.08, T.umber, "");
  m.box(0, 1.5, 0, 0.08, 0.05, 0.62, T.umber, "");
  m.bar([0, 1.5, 0], [0, 12, 0], 0.018, T.string, 3);
}
/** Its head, which turns: chin at zero, looking along +z. */
export function puppetHead(m: PaintMesh, kind: number): void {
  const [cloth, trim] = DRESS[kind % DRESS.length]!;
  m.lathe(0, 0, 0, [[0.05, -0.06], [0.1, 0.0], [0.175, 0.1], [0.19, 0.2], [0.15, 0.33], [0, 0.39]], fine(T.bone), 12);
  for (const s of [-1, 1]) {
    orb(m, s * 0.075, 0.215, 0.152, 0.034, L.ink, 7);
    orb(m, s * 0.075, 0.215, 0.18, 0.011, { color: hex("#fff2cf"), glow: 1.4 }, 5);
    m.bar([s * 0.12, 0.285, 0.13], [s * 0.035, 0.265, 0.175], 0.011, L.ink, 4);
    orb(m, s * 0.11, 0.13, 0.125, 0.03, T.candy, 6);
    // The seams of a jaw that opens.
    m.bar([s * 0.05, 0.09, 0.158], [s * 0.04, 0.0, 0.105], 0.007, L.ink, 3);
  }
  m.bar([-0.05, 0.09, 0.16], [0.05, 0.09, 0.16], 0.009, L.wine, 4);
  m.lathe(0, 0.17, 0.175, [[0, 0], [0.024, 0.015], [0.018, 0.05], [0, 0.06]], fine(T.bone), 6);
  if (kind % 3 === 0) m.lathe(0, 0.29, 0, [[0.2, 0], [0.2, 0.03], [0.1, 0.07], [0.02, 0.42], [0.05, 0.44], [0, 0.5]], fine(cloth), 10);
  else if (kind % 3 === 1) m.lathe(0, 0.3, 0, [[0.28, 0], [0.28, 0.025], [0.16, 0.03], [0.15, 0.22], [0, 0.23]], fine(trim), 12);
  else around(7, (a) => orb(m, sin(a) * 0.15, 0.3 + 0.04 * cos(a * 3), cos(a) * 0.13 - 0.03, 0.075, tint(L.bronze, 0.9), 6));
}
/** One wing of the doors that the cuckoos come out of, hinged at zero. */
export function shutter(m: PaintMesh): void {
  m.box(0.42, 0, 0, 0.84, 1.7, 0.08, T.umber, "");
  m.box(0.42, 0.14, 0.05, 0.6, 1.4, 0.04, T.candy, "");
  m.lathe(0.42, 0.6, 0.06, [[0, 0], [0.14, 0.2], [0, 0.4]], fine(L.gilt), 4);
}
/** The curtain is the opera's cloth; this is the hem of footlights in card before it, a row of waves. */
export function waves(m: PaintMesh, hw: number, look: Look, seed: number): void {
  const n = Math.round(hw * 1.7);
  const each = (hw * 2) / n;
  const id = m.freshId();
  for (let i = 0; i < n; i++) {
    const x = -hw + (i + 0.5) * each;
    for (let k = 0; k < 6; k++) {
      const [a, b] = [(k / 6) * PI, ((k + 1) / 6) * PI];
      const p = (t: number): Vec3 => [x - cos(t) * each * 0.5, 0.42 + sin(t) * (0.34 + 0.08 * ((i + seed) % 3)), 0];
      m.twoSided([p(a)[0], -0.2, 0], [p(b)[0], -0.2, 0], p(b), p(a), { ...look, id });
    }
    m.wire([0, 1, 2, 3, 4].map((k): Vec3 => [x - cos((k / 4) * PI) * each * 0.44, 0.44 + sin((k / 4) * PI) * 0.36, 0.02]), 0.03, tint(look, 1.7), 3);
  }
}
