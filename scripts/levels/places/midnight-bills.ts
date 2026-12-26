import type { PaintMesh } from "../../../src/ui/campaign/town/mesh";
import { fine, L, type Look, T, tint, type Vec3 } from "./midnight-kit";
import { letters } from "./opera-kit";
import type { Frame } from "./stairwell-kit";

/** What hangs on the walls behind the toy stage: play bills, each for another piece, and pegs with spare parts for the puppets. */

const { sin, cos, PI, hypot } = Math;
type Dot = readonly [number, number];

/** A bill, 1 m wide and 1.45 m high, foot at `y`, a little askew. */
export function playBill(m: PaintMesh, f: Frame, x: number, y: number, kind: number): void {
  const lean = [0.03, -0.045, 0.02, -0.02, 0.05][kind]!;
  let layer = 0;
  const p = ([a, b]: Dot, z: number): Vec3 => [x + a * cos(lean) - b * sin(lean), y + a * sin(lean) + b * cos(lean), z];
  const next = (look: Look, glow: number): { one: Look; z: number } => ({ one: { ...look, glow, map: fine(look).map!, id: m.freshId() }, z: 0.05 + ++layer * 0.0025 });
  const shape = (points: readonly Dot[], look: Look, glow = 0.34): void => {
    const { one, z } = next(look, glow);
    const mid: Dot = [points.reduce((sum, q) => sum + q[0], 0) / points.length, points.reduce((sum, q) => sum + q[1], 0) / points.length];
    points.forEach((q, i) => f.sheet([p(mid, z), p(q, z), p(points[(i + 1) % points.length]!, z), p(mid, z)], [0, 0, 1], one));
  };
  const box = (x0: number, y0: number, x1: number, y1: number, look: Look): void => shape([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], look);
  const round = (cx: number, cy: number, r: number, look: Look, tall = 1, n = 14): void => shape(Array.from({ length: n }, (_, i): Dot => [cx + sin((i * PI * 2) / n) * r, cy + cos((i * PI * 2) / n) * r * tall]), look);
  const line = (points: readonly Dot[], w: number, look: Look): void => {
    const { one, z } = next(look, 0.3);
    for (let i = 0; i < points.length - 1; i++) {
      const [[ax, ay], [bx, by]] = [points[i]!, points[i + 1]!];
      const long = hypot(bx - ax, by - ay) || 1;
      const [dx, dy] = [(-(by - ay) / long) * w, ((bx - ax) / long) * w];
      f.sheet([p([ax - dx, ay - dy], z), p([bx - dx, by - dy], z), p([bx + dx, by + dy], z), p([ax + dx, ay + dy], z)], [0, 0, 1], one);
    }
  };
  const star = (cx: number, cy: number, r: number, look: Look): void => shape(Array.from({ length: 10 }, (_, i): Dot => [cx + sin((i * PI) / 5) * r * (i % 2 ? 0.42 : 1), cy + cos((i * PI) / 5) * r * (i % 2 ? 0.42 : 1)]), look);

  const [ground, title, ink] = ([[T.paperNight, "SOGNO", T.tape], [T.sugar, "CIRCO", T.tapeRed], [T.mint, "ORSO", T.jet], [T.berry, "MARIONETTE", T.sugar], [T.cream, "TRENINO", T.tapeRed]] as const)[kind]!;
  box(-0.5, 0, 0.5, 1.45, T.paper);
  box(-0.45, 0.05, 0.45, 1.4, ground);
  if (kind === 0) {
    // The moon sleeps in a night cap.
    round(0, 0.82, 0.29, T.tape, 1, 18);
    shape([[-0.29, 0.94], [0.29, 0.94], [0.34, 1.12], [0.4, 0.86], [0.44, 0.88], [0.3, 1.3], [0, 1.24]], T.candy);
    round(0.42, 0.84, 0.05, T.paper, 1, 8);
    line([[-0.3, 0.95], [0.3, 0.95]], 0.035, T.paper);
    for (const s of [-1, 1]) line([[s * 0.17, 0.83], [s * 0.11, 0.8], [s * 0.05, 0.83]], 0.013, T.jet);
    line([[-0.07, 0.69], [0, 0.66], [0.07, 0.69]], 0.013, T.jet);
    for (const [cx, cy, r] of [[-0.35, 1.26, 0.06], [-0.36, 0.62, 0.05], [0.36, 0.62, 0.06]] as const) star(cx, cy, r, T.paper);
  } else if (kind === 1) {
    // A tent with stripes and a flag.
    for (let i = 0; i < 6; i++) {
      const [a, b] = [-0.36 + i * 0.12, -0.24 + i * 0.12];
      shape([[a, 0.5], [b, 0.5], [b, 0.84], [a, 0.84]], i % 2 ? T.cream : T.candy);
      shape([[a * 1.14, 0.84], [b * 1.14, 0.84], [0, 1.2]], i % 2 ? T.candy : T.cream);
      round((a + b) / 2 * 1.1, 0.83, 0.066, i % 2 ? T.tape : T.paperBlue, 0.8, 8);
    }
    shape([[-0.1, 0.5], [0.1, 0.5], [0, 0.78]], T.jet);
    line([[0, 1.18], [0, 1.34]], 0.012, T.umber);
    shape([[0.01, 1.34], [0.2, 1.29], [0.01, 1.23]], T.paperBlue);
    box(-0.44, 0.45, 0.44, 0.51, T.mint);
  } else if (kind === 2) {
    // A bear on a ball.
    round(0, 0.58, 0.17, T.candy, 1, 16);
    shape([[-0.16, 0.63], [0.16, 0.63], [0.16, 0.54], [-0.16, 0.54]], T.sugar);
    for (const s of [-1, 1]) round(s * 0.1, 0.76, 0.065, T.umber, 0.8, 9);
    round(0, 0.93, 0.18, T.umber, 1.05, 14);
    round(0, 0.91, 0.1, T.limewood, 1.1, 12);
    for (const s of [-1, 1]) line([[s * 0.14, 1.0], [s * 0.32, 1.12]], 0.05, T.umber);
    for (const s of [-1, 1]) round(s * 0.12, 1.29, 0.055, T.umber, 1, 9);
    round(0, 1.18, 0.15, T.umber, 0.95, 14);
    round(0, 1.13, 0.07, T.limewood, 0.8, 10);
    round(0, 1.15, 0.022, T.jet, 0.8, 6);
    for (const s of [-1, 1]) round(s * 0.06, 1.22, 0.017, T.jet, 1, 6);
    for (const s of [-1, 1]) shape([[0, 1.03], [s * 0.1, 1.07], [s * 0.1, 0.99]], T.tapeRed);
  } else if (kind === 3) {
    // A hand from above, and who hangs on it.
    box(-0.12, 1.28, 0.12, 1.4, T.tapeRed);
    round(0, 1.22, 0.11, T.paper, 0.8, 12);
    for (let i = 0; i < 4; i++) line([[-0.08 + i * 0.053, 1.2], [-0.13 + i * 0.087, 1.08]], 0.02, T.paper);
    for (const [a, b, c] of [[-0.13, -0.22, 0.78], [-0.043, -0.05, 0.95], [0.043, 0.05, 0.95], [0.13, 0.22, 0.78]] as const) line([[a, 1.08], [b, c]], 0.005, T.cream);
    shape([[-0.11, 0.56], [0.11, 0.56], [0.05, 0.8], [-0.05, 0.8]], T.mint);
    for (const s of [-1, 1]) line([[s * 0.05, 0.76], [s * 0.15, 0.7], [s * 0.22, 0.78]], 0.018, T.limewood);
    for (const s of [-1, 1]) line([[s * 0.05, 0.56], [s * 0.07, 0.44]], 0.02, T.limewood);
    round(0, 0.88, 0.08, T.cream, 1, 12);
    shape([[-0.08, 0.93], [0.08, 0.93], [0, 1.08]], T.tape);
  } else {
    // A toy train under its own smoke.
    line([[-0.44, 0.5], [0.44, 0.5]], 0.014, T.umber);
    box(-0.34, 0.62, 0.02, 0.8, T.tapeRed);
    box(0, 0.62, 0.3, 1.0, T.paperBlue);
    box(0.07, 0.8, 0.23, 0.93, T.tape);
    box(-0.03, 1.0, 0.34, 1.05, T.tapeRed);
    shape([[-0.28, 0.8], [-0.2, 0.8], [-0.17, 0.96], [-0.31, 0.96]], T.jet);
    for (const [cx, r] of [[-0.25, 0.075], [-0.06, 0.075], [0.19, 0.1]] as const) {
      round(cx, 0.5 + r, r, T.jet, 1, 12);
      round(cx, 0.5 + r, r * 0.45, L.gilt, 1, 8);
    }
    for (const [cx, cy, r] of [[-0.22, 1.06, 0.06], [-0.13, 1.16, 0.08], [0.0, 1.26, 0.1]] as const) round(cx, cy, r, T.paper, 0.85, 10);
  }
  const { one, z } = next(ink, 0.2);
  // The title does not lean with its paper by more than a hair, so it is drawn straight.
  letters(f, title, x - 0.24 * sin(lean), y + 0.15, z, 0.2, title.length > 7 ? 0.84 : 0.74, one);
  // Four nails.
  for (const s of [-1, 1]) for (const h of [0.03, 1.42]) f.box(...p([s * 0.47, h], 0.055), 0.045, 0.045, 0.03, L.brass, { tilt: 0.785 });
}

/** A rail with three pegs, and on every peg something of a puppet. */
export function spareParts(m: PaintMesh, f: Frame, x: number, y: number, kind: number): void {
  f.box(x, y, 0.07, 1.7, 0.16, 0.1, T.umber, { bevel: 0.03 });
  for (const [i, s] of [-0.56, 0, 0.56].entries()) {
    f.bar([x + s, y + 0.08, 0.1], [x + s, y + 0.12, 0.26], 0.03, L.brass, 5);
    const what = (i + kind) % 4;
    const z = 0.2;
    if (what === 0) {
      // A hand on its cord.
      f.bar([x + s, y + 0.1, z], [x + s, y - 0.2, z], 0.01, L.rope, 3);
      f.bar([x + s, y - 0.2, z], [x + s, y - 0.4, z], 0.055, T.limewood, 7);
      f.box(x + s, y - 0.6, z, 0.17, 0.2, 0.08, T.limewood, { bevel: 0.03 });
      for (let k = 0; k < 4; k++) f.bar([x + s - 0.063 + k * 0.042, y - 0.6, z], [x + s - 0.08 + k * 0.053, y - 0.76 - (k % 3 ? 0.04 : 0), z + 0.03], 0.02, T.limewood, 5);
      f.bar([x + s + 0.08, y - 0.46, z], [x + s + 0.15, y - 0.6, z + 0.03], 0.022, T.limewood, 5);
    } else if (what === 1) {
      // The cross that one plays with, its strings let down.
      f.bar([x + s, y + 0.06, z], [x + s, y - 0.5, z], 0.028, T.leather, 5);
      f.bar([x + s - 0.24, y - 0.14, z], [x + s + 0.24, y - 0.14, z], 0.026, T.leather, 5);
      f.bar([x + s - 0.16, y - 0.38, z], [x + s + 0.16, y - 0.38, z], 0.024, T.leather, 5);
      for (const k of [-0.23, -0.15, 0.15, 0.23]) f.bar([x + s + k, y - (Math.abs(k) > 0.2 ? 0.14 : 0.38), z], [x + s + k * 1.1, y - 0.95 - k * 0.4, z], 0.007, L.rope, 3);
    } else if (what === 2) {
      // A pointed hat with a pompon.
      m.lathe(...f.at(x + s, y - 0.5, z + 0.04), [[0.2, 0], [0.19, 0.06], [0, 0.52]], fine(T.candy), 10);
      m.lathe(...f.at(x + s, y - 0.52, z + 0.04), [[0.2, 0], [0.23, 0.04], [0.2, 0.09]], fine(T.sugar), 10);
    } else {
      // A leg in a striped stocking.
      f.bar([x + s, y + 0.1, z], [x + s, y - 0.16, z], 0.01, L.rope, 3);
      for (let k = 0; k < 6; k++) f.bar([x + s, y - 0.16 - k * 0.1, z], [x + s, y - 0.26 - k * 0.1, z], 0.06 - k * 0.003, k % 2 ? T.sugar : T.mint, 7);
      f.box(x + s, y - 0.86, z + 0.06, 0.13, 0.12, 0.27, tint(T.tapeRed, 0.9), { bevel: 0.03 });
    }
  }
}
