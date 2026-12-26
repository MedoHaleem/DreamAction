import { COURT, KIOSK, PILLARS } from "../../../src/levels/places/opera-plan";
import { type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { around, chandelier, column, drape, fine, footlight, frameAt, L, light, orb, polar, type Site, swag, tint } from "./opera-kit";

/** The front of the house: the porch with its rain of old programmes, the foyer, and the horseshoe stair around a singer without a face. */

const { sin, cos, PI } = Math;
const DEG = PI / 180;

/** The box office, 3.6 m, off `reference/views/opera-kiosk`: an octagon 254 cm across its flats, awning to 351, dome and ball. */
export function kiosk(m: PaintMesh, x: number, z: number, turn: number): void {
  const out = 1 / cos(PI / 8);
  const ring = (r: number, h: number, i: number): Vec3 => [x + sin(turn + (i - 0.5) * (PI / 4)) * r * out, h, z + cos(turn + (i - 0.5) * (PI / 4)) * r * out];
  const cream = fine(L.ivory);
  for (let i = 0; i < 8; i++) {
    const a = turn + i * (PI / 4);
    const wide = 1.27 * 2 * Math.tan(PI / 8);
    const f = frameAt(m, x + sin(a) * 1.27, 0, z + cos(a) * 1.27, a);
    f.box(0, 0, -0.08, wide + 0.06, 0.13, 0.24, tint(L.walnut, 0.8), { bevel: 0.03 });
    f.box(0, 0.13, -0.1, wide, 2.62, 0.2, tint(L.walnut, 1.15));
    f.box(wide / 2, 0.13, 0, 0.12, 2.5, 0.12, L.walnut, { bevel: 0.03 });
    f.box(0, 0.2, 0.01, wide * 0.74, 0.5, 0.05, tint(L.walnut, 1.5), { bevel: 0.03 });
    f.box(0, 0.9, 0.01, wide - 0.1, 0.06, 0.06, L.brass, { bevel: 0.02 });
    if (i === 0) {
      // The window, 58 cm wide and arched at 215, its bars, and the shelf at 98.
      f.box(0, 1.03, 0.01, 0.58, 0.86, 0.03, L.ink);
      for (let s = 0; s < 6; s++) f.sheet([[0, 1.89, 0.03], [0.29 * cos((s * PI) / 6), 1.89 + 0.29 * sin((s * PI) / 6), 0.03], [0.29 * cos(((s + 1) * PI) / 6), 1.89 + 0.29 * sin(((s + 1) * PI) / 6), 0.03], [0, 1.89, 0.03]], [0, 0, 1], L.ink);
      for (let b = -2; b <= 2; b++) f.bar([b * 0.1, 1.22, 0.05], [b * 0.1, 1.9 + 0.24 * cos(b * 0.6), 0.05], 0.012, L.brass, 4);
      const arcs = Array.from({ length: 9 }, (_, s): Vec3 => f.at(0.33 * cos((s * PI) / 8), 1.89 + 0.33 * sin((s * PI) / 8), 0.05));
      m.wire([f.at(0.33, 1.03, 0.05), ...arcs, f.at(-0.33, 1.03, 0.05)], 0.04, L.gilt, 5);
      f.box(0, 0.96, 0.12, 0.88, 0.05, 0.3, L.oak, { bevel: 0.02 });
      f.box(0, 1.35, 0.035, 0.36, 0.3, 0.02, { ...L.lamp, glow: 0.7 });
      for (let t = 0; t < 4; t++) f.box(-0.3 + t * 0.07, 1.012 + t * 0.006, 0.14 + (t % 2) * 0.05, 0.16, 0.006, 0.07, cream, { tilt: 0.02 });
    } else f.box(0, 1.08, 0.01, wide * 0.74, 1.05, 0.05, tint(L.walnut, 1.5), { bevel: 0.03 });
    // Six stripes a side, from 280 cm at the wall down to 235 at 175 cm out, and scallops below.
    const awning = [m.freshId(), m.freshId()];
    for (let s = 0; s < 6; s++) {
      const between = (r: number, h: number, k: number): Vec3 => {
        const [p, q] = [ring(r, h, i), ring(r, h, i + 1)];
        return [p[0] + (q[0] - p[0]) * k, h, p[2] + (q[2] - p[2]) * k];
      };
      const [k0, k1] = [s / 6, (s + 1) / 6];
      const look = { ...(s % 2 ? cream : fine(L.crimson)), id: awning[s % 2]! };
      m.twoSided(between(1.755, 2.48, k0), between(1.755, 2.48, k1), between(1.26, 2.76, k1), between(1.26, 2.76, k0), look);
      m.twoSided(between(1.755, 2.35, k0), between(1.755, 2.35, k1), between(1.755, 2.48, k1), between(1.755, 2.48, k0), look);
      m.twoSided(between(1.755, 2.24, (k0 + k1) / 2), between(1.755, 2.24, (k0 + k1) / 2), between(1.755, 2.35, k1), between(1.755, 2.35, k0), look);
    }
  }
  // The cornice keeps to the flats of the walls, at any turn.
  const cornice = { ...fine(L.walnut), id: m.freshId() };
  for (let i = 0; i < 8; i++) for (const [[r0, h0], [r1, h1]] of [[[1.2, 2.74], [1.31, 2.8]], [[1.31, 2.8], [1.31, 2.88]], [[1.31, 2.88], [1.1, 2.9]]] as const) m.twoSided(ring(r0, h0, i), ring(r0, h0, i + 1), ring(r1, h1, i + 1), ring(r1, h1, i), cornice);
  m.lathe(x, 2.88, z, [[1.24, 0], [1.05, 0.2], [0.68, 0.38], [0.3, 0.47], [0.08, 0.5]], fine(L.steel), 16);
  around(8, (a) => m.wire([[x + sin(a) * 1.25, 2.89, z + cos(a) * 1.25], [x + sin(a) * 1.06, 3.09, z + cos(a) * 1.06], [x + sin(a) * 0.68, 3.27, z + cos(a) * 0.68], [x, 3.4, z]], 0.02, L.iron));
  orb(m, x, 3.51, z, 0.09, L.gilt);
}

/** The singer, 4.6 m with her plinth, off `reference/views/opera-muse`. She raises the right hand and holds the left to her breast. */
export function muse(m: PaintMesh, x: number, z: number, turn: number, k = 1): void {
  const f = frameAt(m, x, 0, z, turn);
  const [stone, dark] = [fine(tint(L.ivory, 0.76)), fine(tint(L.marble, 0.7))];
  m.lathe(x, 0, z, ([[0.93, 0], [0.93, 0.1], [0.84, 0.16], [0.86, 0.26], [0.72, 0.3], [0.72, 0.38], [0.6, 0.4]] as const).map(([r, h]) => [r * k, h * k]), dark, 16);
  // Rows of the gown: height, half its width, half its depth, off the front and the side view. Every second point lies back in a pleat.
  const rows = [[0.38, 0.62, 0.56], [1, 0.585, 0.5], [1.6, 0.548, 0.45], [2.2, 0.51, 0.4], [2.62, 0.4, 0.33], [2.85, 0.37, 0.32], [3.1, 0.4, 0.34], [3.4, 0.42, 0.31], [3.58, 0.42, 0.26], [3.66, 0.14, 0.14]] as const;
  const n = 28;
  const [lit, deep] = [{ ...stone, id: m.freshId() }, { ...dark, id: m.freshId() }];
  const point = (row: number, i: number): Vec3 => {
    const [h, w, d] = rows[row]!;
    const a = (i * PI * 2) / n;
    const fold = i % 2 && row < 8 ? 0.93 - 0.03 * Math.max(0, 3 - row) : 1;
    return f.at(sin(a) * w * fold * k, h * k, cos(a) * d * fold * k);
  };
  for (let row = 0; row < rows.length - 1; row++) for (let i = 0; i < n; i++) m.quad(point(row, i), point(row, i + 1), point(row + 1, i + 1), point(row + 1, i), i % 2 ? deep : lit);
  const limb = (points: readonly Vec3[], r: readonly number[]): void => {
    const id = m.freshId();
    for (let i = 0; i < points.length - 1; i++) f.bar(points[i]!.map((v) => v * k) as unknown as Vec3, points[i + 1]!.map((v) => v * k) as unknown as Vec3, ((r[i]! + r[i + 1]!) / 2) * k, { ...stone, id }, 8);
    points.slice(0, -1).forEach((p, i) => orb(m, ...f.at(p[0] * k, p[1] * k, p[2] * k), r[i]! * k * 1.05, stone));
  };
  // Her right is at -x: the hand rises to 422 at 70 cm; the left bends back to the breast.
  limb([[-0.4, 3.5, 0], [-0.7, 3.34, 0.36], [-0.69, 3.8, 0.54], [-0.7, 4.02, 0.56]], [0.14, 0.11, 0.08, 0.06]);
  limb([[0.4, 3.5, 0], [0.58, 3.08, 0.12], [0.12, 3.18, 0.38], [-0.04, 3.24, 0.4]], [0.14, 0.11, 0.075, 0.06]);
  for (let i = -2; i <= 2; i++) f.bar([(-0.7 + i * 0.03) * k, 4.02 * k, 0.56 * k], [(-0.7 + i * 0.065) * k, (4.28 - Math.abs(i) * 0.035) * k, 0.69 * k], 0.02 * k, stone, 5);
  // Neck and head in one: height, half the width, how far to the face, how far to the back of the hair.
  const skull = [[3.58, 0.15, 0.1, 0.25], [3.72, 0.11, 0.1, 0.2], [3.82, 0.13, 0.17, 0.21], [3.9, 0.19, 0.26, 0.26], [4.08, 0.235, 0.29, 0.32], [4.26, 0.23, 0.28, 0.32], [4.4, 0.16, 0.18, 0.27], [4.48, 0.04, 0.04, 0.12]] as const;
  const head = { ...stone, id: m.freshId() };
  const skin = (row: number, i: number): Vec3 => {
    const [h, w, face, back] = skull[row]!;
    const a = (i * PI * 2) / 14;
    return f.at(sin(a) * w * k, h * k, cos(a) * (cos(a) > 0 ? face : back) * k);
  };
  for (let row = 0; row < skull.length - 1; row++) for (let i = 0; i < 14; i++) m.quad(skin(row, i), skin(row, i + 1), skin(row + 1, i + 1), skin(row + 1, i), head);
  orb(m, ...f.at(0, 4.44 * k, -0.28 * k), 0.16 * k, dark, 10);
}

/** A bench with a buttoned seat, and somebody's opera glasses left on it. */
function bench(m: PaintMesh, x: number, z: number, turn: number): void {
  const f = frameAt(m, x, 0, z, turn);
  for (const lx of [-0.95, 0.95]) for (const lz of [-0.24, 0.24]) f.bar([lx, 0, lz * 1.2], [lx * 0.96, 0.36, lz], 0.045, L.gilt);
  f.box(0, 0.34, 0, 2.1, 0.12, 0.66, L.walnut, { bevel: 0.03 });
  for (let i = -2; i <= 2; i++) f.box(i * 0.4, 0.46, 0, 0.38, 0.14, 0.6, i % 2 ? L.scarlet : L.crimson, { bevel: 0.05 });
}

/** One long balustrade along a line of points at the height of a floor: turned stone bottles under a rail. */
export function balustrade(m: PaintMesh, points: readonly Vec3[], { high = 0.95, each = 0.42, body = L.marble, rail = L.gilt } = {}): void {
  const [base, top, bottle] = [m.freshId(), m.freshId(), m.freshId()];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b] = [points[i]!, points[i + 1]!];
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
    m.bar([a[0], a[1] + 0.06, a[2]], [b[0], b[1] + 0.06, b[2]], 0.1, { ...tint(body, 0.75), id: base }, 4);
    m.bar([a[0], a[1] + high, a[2]], [b[0], b[1] + high, b[2]], 0.085, { ...rail, id: top }, 6);
    const n = Math.max(1, Math.round(long / each));
    for (let j = 0; j < n; j++) {
      const k = (j + 0.5) / n;
      m.lathe(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + 0.1, a[2] + (b[2] - a[2]) * k, [[0.05, 0], [0.095, high * 0.24], [0.04, high * 0.58], [0.065, high * 0.82]], { ...fine(body), id: bottle }, 5);
    }
  }
}
/** A post that ends a balustrade, with a globe of light on it. */
export function newel(site: Site, x: number, y: number, z: number, color = "#ffcf9c", power = 1.3): void {
  const { mesh: m } = site;
  m.box(x, y, z, 0.42, 1.15, 0.42, L.marble);
  m.box(x, y + 1.15, z, 0.54, 0.1, 0.54, L.gilt);
  m.lathe(x, y + 1.25, z, [[0.16, 0], [0.06, 0.14], [0.05, 0.5], [0.13, 0.56]], L.brass, 8);
  orb(m, x, y + 1.98, z, 0.19, L.lamp, 9);
  light(site, x, y + 2.1, z, color, power, 9);
}

export function buildFront(site: Site): void {
  const { mesh: m, next } = site;
  // The porch: a striped floor, a runner, and the door he came through.
  for (let i = 0; i < 9; i++) m.box(14.7 + i * 1.45, -0.3, 235, 1.42, 0.3, 8, tint(i % 2 ? L.slate : L.shade, 1.1), "");
  m.box(20.5, 0, 235, 13, 0.02, 2.6, L.crimson);
  for (const z of [233.8, 236.2]) m.box(20.5, 0, z, 13, 0.034, 0.09, L.gilt);
  const door = frameAt(m, 27.08, 0, 235, -PI / 2);
  for (const side of [-1, 1]) {
    door.box(side * 0.86, 0, 0.05, 1.66, 3.4, 0.1, L.walnut, { bevel: 0.03 });
    door.box(side * 0.86, 1.3, 0.12, 1.1, 1.8, 0.04, L.moonlit);
    for (const x of [-0.3, 0.3]) door.box(side * 0.86 + x, 1.3, 0.16, 0.06, 1.8, 0.05, L.walnut);
    door.bar([side * 0.18, 0.9, 0.2], [side * 0.18, 1.7, 0.2], 0.035, L.gilt, 6);
    column(m, 26.4, 0, 235 + side * 2.6, 5.4, 0.3);
    column(m, 15.1, 0, 235 + side * 2.9, 6.4, 0.36);
  }
  swag(m, [15, 6.2, 232], [15, 6.2, 238], 0.9, 1.1, [1, 0, 0]);
  light(site, 21, 4.4, 235, "#a8bdf0", 1.2, 10);
  light(site, 16, 3.6, 235, "#ffc48c", 1.2, 8);
  // Programmes nobody picked up.
  for (let i = 0; i < 26; i++) m.turnedBox(-12 + next() * 37, 0.012, 230 + next() * 20, 0.2, 0.006, 0.28, next() * 6, fine(i % 3 ? L.ivory : L.rose));

  // The foyer: a chessboard with a rose around the box office, and a runner that leads to the stair.
  m.box(0, -0.4, 240, 28.2, 0.36, 24.2, L.shade, "");
  const tones = [tint(L.marble, 0.78), tint(L.slate, 0.92)].map((look) => ({ ...look, id: m.freshId() }));
  for (let i = 0; i < 16; i++) for (let j = 0; j < 14; j++) m.box(-13.125 + i * 1.75, -0.04, 228.86 + j * 1.72, 1.72, 0.04, 1.69, tones[(i + j) % 2]!, "bnsew");
  for (const [r, w, look] of [[2.4, 0.13, L.gilt], [3.3, 0.5, L.wine], [4, 0.13, L.gilt]] as const) {
    const named = { ...look, id: m.freshId() };
    for (let i = 0; i < 40; i++) {
      const [a, b] = [i * 9 * DEG, (i + 1) * 9 * DEG];
      const p = (t: number, q: number): Vec3 => [KIOSK.x + sin(t) * q, 0.02, KIOSK.z + cos(t) * q];
      m.quad(p(a, r + w), p(b, r + w), p(b, r), p(a, r), named, [0, 1, 0]);
    }
  }
  kiosk(m, KIOSK.x, KIOSK.z, 125 * DEG);
  light(site, 2.6, 3, 236, "#ffd9a8", 1.4, 8);
  for (const { x, z, r } of PILLARS) {
    column(m, x, 0, z, 8.4, r * 0.9);
    // A round seat about the foot of each.
    m.lathe(x, 0, z, [[r + 0.02, 0.02], [r + 0.02, 0.3]], L.brass, 14);
  }
  // A keyboard before the stair, one octave wide: it sounds under his feet.
  const keys = [m.freshId(), m.freshId()];
  for (let i = 0; i < 8; i++) {
    const x = -4.375 + i * 1.25;
    m.box(x, 0, 248.7, 1.2, 0.025, 4.6, { ...L.ivory, id: keys[i % 2]! }, "b");
    if (i !== 2 && i !== 6 && i < 7) m.box(x + 0.625, 0.024, 249.8, 0.66, 0.03, 2.4, L.ink);
  }
  m.box(0, 0, 246.3, 10.4, 0.04, 0.12, L.gilt);
  bench(m, -12.4, 243.6, PI / 2);
  bench(m, 12.4, 245, -PI / 2);
  bench(m, -4.6, 229.2, 0);
  // The cloakroom counter in the far corner, with coats that were never fetched.
  const cloak = frameAt(m, -11, 0, 229.4, 0);
  for (let i = 0; i < 9; i++) {
    const [x, look] = [-2 + i * 0.5, [L.navy, L.char, L.moss, L.wine, L.plum][i % 5]!];
    cloak.box(x, 0.7 + (i % 3) * 0.08, -0.9, 0.36, 1.3, 0.24, look, { bevel: 0.08 });
    cloak.box(x, 1.98 + (i % 3) * 0.08, -0.9, 0.16, 0.12, 0.14, look);
  }
  cloak.bar([-2.4, 2.26, -0.9], [2.4, 2.26, -0.9], 0.04, L.brass);
  for (const [x, z] of [[-7, 231], [6.4, 243.5], [8, 232.4]] as const) light(site, x, 5, z, "#ffbe88", 1, 10);
  // The way to the stair, between two curtains tied back.
  for (const side of [-1, 1]) {
    column(m, side * 5.6, 0, 252.2, 7.6, 0.42);
    drape(m, [side * 5.2, 252], [side * 3.9, 252.1], 0.1, 6.9, 4);
  }
  swag(m, [-5.4, 7, 251.3], [5.4, 7, 251.3], 1.1, 1.5, [0, 0, -1]);

  buildStair(site);
}

function buildStair(site: Site): void {
  const { mesh: m } = site;
  const { x: cx, z: cz, r0, r1 } = COURT;
  const at = (deg: number, r: number, y: number): Vec3 => {
    const p = polar(r, deg, y);
    return [p[0] + cx, y, p[2] + cz];
  };
  // The court: a fountain without water, coins on its floor, and she in the middle.
  for (let i = 0; i < 36; i++) for (const [q0, q1, look] of [[0, 2.2, fine(L.slate)], [2.2, 4.1, fine(i % 6 < 3 ? tint(L.marble, 0.75) : L.slate)], [4.1, r0, fine(i % 6 < 3 ? L.shade : tint(L.marble, 0.6))]] as const) {
    m.quad(at(i * 10, q1, 0), at((i + 1) * 10, q1, 0), at((i + 1) * 10, q0, 0), at(i * 10, q0, 0), look, [0, 1, 0]);
  }
  m.lathe(cx, 0, cz, [[1.7, 0], [1.75, 0.34], [1.55, 0.42], [1.5, 0.2], [0, 0.2]], fine(L.marble), 20);
  muse(m, cx, cz, PI, 1);
  for (let i = 0; i < 12; i++) orb(m, cx + sin(i * 2.4) * 1.2, 0.22, cz + cos(i * 2.4) * 1.2, 0.03, L.gilt, 5);
  around(6, (a) => footlight(m, cx + sin(a) * 2, 0, cz + cos(a) * 2, a + PI));
  light(site, cx, 2.6, cz - 1.6, "#ffe2b4", 1, 8);
  light(site, cx, 5.4, cz, "#9fb4f0", 1, 11);

  // Thirty steps an arm, a runner with brass rods on them, and what carries them.
  const [ids, STEPS] = [[m.freshId(), m.freshId(), m.freshId()], 30];
  const steps = [{ ...tint(L.marble, 0.95), id: ids[0] }, { ...tint(L.marble, 0.7), id: ids[1] }, { ...L.crimson, id: ids[2] }];
  for (const side of [-1, 1]) {
    for (let i = 0; i < STEPS; i++) {
      const [d0, d1] = [180 + side * i * 6, 180 + side * (i + 1) * 6];
      const y = ((i + 0.5) / STEPS) * 3 + 0.01;
      const tread = (q0: number, q1: number, up: number, look: typeof steps[number]): void => {
        const four = [at(d0, q0, y + up), at(d1, q0, y + up), at(d1, q1, y + up), at(d0, q1, y + up)] as const;
        if (side > 0) m.quad(four[3], four[2], four[1], four[0], look, [0, 1, 0]);
        else m.quad(four[0], four[1], four[2], four[3], look, [0, 1, 0]);
        const [low0, low1] = [at(d0, q0, y + up - 0.11), at(d0, q1, y + up - 0.11)];
        m.twoSided(low0, low1, four[3], four[0], steps[1]!);
      };
      tread(r0, r1, 0, steps[0]!);
      tread(7.1, 9.9, 0.022, steps[2]!);
      m.bar(at(d0, 7.1, y + 0.03), at(d0, 9.9, y + 0.03), 0.018, L.gilt, 3);
      for (const r of [r0, r1]) m.twoSided(at(d0, r, -0.1), at(d1, r, -0.1), at(d1, r, y), at(d0, r, y), tint(L.slate, i % 2 ? 0.9 : 1.05));
    }
    const line = Array.from({ length: 15 }, (_, i): Vec3 => at(180 + side * i * 12, r0 + 0.1, (i / 15) * 3));
    balustrade(m, line);
    newel(site, ...at(180 + side * 22, r0 - 0.2, 0.36));
    newel(site, ...at(180 + side * 168.5, r0 + 0.14, 2.8));
    light(site, ...at(180 + side * 95, 8.5, 4.4), "#ffc490", 1.1, 8);
  }
  // The landing: a star in the floor, and the flight up between two lions of light.
  m.box(0, 2.6, 276.3, 18.1, 0.38, 9.6, L.shade, "");
  for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) m.box(-8.1 + i * 1.8, 2.96, 272.5 + j * 1.9, 1.77, 0.04, 1.87, tones2(m, i + j), "bnsew");
  for (let i = 0; i < 16; i++) {
    const [a, r] = [i * 22.5 * DEG, i % 2 ? 1.1 : 3];
    m.quad([sin(a + 0.2) * 0.9, 3.02, 277 + cos(a + 0.2) * 0.9], [sin(a) * r, 3.02, 277 + cos(a) * r], [sin(a - 0.2) * 0.9, 3.02, 277 + cos(a - 0.2) * 0.9], [0, 3.02, 277], i % 2 ? L.gilt : L.wine, [0, 1, 0]);
  }
  for (const side of [-1, 1]) newel(site, side * 4.2, 3, 280.4, "#ffc084", 1.5);
  const id = [m.freshId(), m.freshId()];
  for (let i = 0; i < 30; i++) {
    const [y, z] = [3 + (i + 0.5) * 0.1 + 0.01, 281 + ((i + 0.5) * 8) / 30];
    m.box(0, y - 0.12, z, 9, 0.12, 8 / 30 + 0.01, { ...tint(L.marble, i % 2 ? 0.92 : 1), id: id[0]! }, "bnew");
    m.box(0, y, z, 3.4, 0.022, 8 / 30, { ...L.crimson, id: id[1]! }, "b");
  }
  m.box(0, 2, 285, 9.1, 1, 8, L.slate, "t");
  m.box(0, 5.6, 290, 9, 0.4, 2.2, L.slate, "");
  for (const side of [-1, 1]) {
    column(m, side * 4.3, 6, 289.2, 6.4, 0.36);
    drape(m, [side * 4, 289.4], [side * 3, 289.5], 6.1, 11.6, 3, { cloth: [L.navy, L.blue, L.navy, tint(L.navy, 0.7)] });
  }
  swag(m, [-4.2, 12, 289.4], [4.2, 12, 289.4], 0.9, 1.1, [0, 0, -1], [L.blue, L.navy, tint(L.navy, 0.7)]);
  light(site, 0, 7, 284.5, "#ffcf9c", 1.1, 8);
}
let tiles: number[] = [];
function tones2(m: PaintMesh, i: number): typeof L.marble {
  if (i === 0) tiles = [m.freshId(), m.freshId()];
  return { ...tint(i % 2 ? L.slate : L.marble, i % 2 ? 0.95 : 0.76), id: tiles[i % 2]! };
}
export { chandelier };
