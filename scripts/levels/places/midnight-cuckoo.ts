import { fine, frameAt, L, type Look, orb, type Site, T, tint, type Vec3 } from "./midnight-kit";
import { cog, disc, hoop } from "./stairwell-kit";

/** What a clock house has on the sides that do not tell the time: painted panels, lit windows, shingles, and at its back the works. */

const { sin, cos, PI, hypot } = Math;
type Mesh = Site["mesh"];

/** A sprig as it is painted on farmhouse cupboards: a stem in a bow, leaves on both sides, a flower at its end. */
function sprig(f: ReturnType<typeof frameAt>, x: number, y: number, z: number, side: number, k: number, bloom: Look): void {
  const stem = (t: number): Vec3 => [x + side * k * 0.42 * sin(t * PI * 0.8), y + k * 1.15 * t, z];
  for (let i = 0; i < 5; i++) f.bar(stem(i / 5), stem((i + 1) / 5), 0.024, fine(tint(L.moss, 2)), 4);
  for (let i = 1; i < 5; i++) {
    const [px, py] = stem(i / 5);
    const s = i % 2 ? 1 : -1;
    f.sheet([[px, py, z + 0.012], [px + s * 0.1 * k, py + 0.02 * k, z + 0.012], [px + s * 0.26 * k, py + 0.17 * k, z + 0.012], [px + s * 0.07 * k, py + 0.13 * k, z + 0.012]], [0, 0, 1], fine(tint(L.moss, i % 2 ? 2.2 : 1.9)));
  }
  const [bx, by] = stem(1);
  for (let i = 0; i < 6; i++) {
    const [a, b] = [(i * PI) / 3, ((i + 0.8) * PI) / 3];
    f.sheet([[bx, by, z + 0.02], [bx + sin(a) * 0.17 * k, by + cos(a) * 0.17 * k, z + 0.02], [bx + sin((a + b) / 2) * 0.23 * k, by + cos((a + b) / 2) * 0.23 * k, z + 0.02], [bx + sin(b) * 0.17 * k, by + cos(b) * 0.17 * k, z + 0.02]], [0, 0, 1], fine(tint(bloom, i % 2 ? 1 : 1.18)));
  }
  f.box(bx, by - 0.045 * k, z + 0.03, 0.09 * k, 0.09 * k, 0.02, L.gilt, { tilt: 0 });
}

/** One long side: two posts, three fields, and in the middle a window behind which somebody has left the light on. */
function side(m: Mesh, s: number): void {
  const f = frameAt(m, s * 1.89, 0, 0.1, (s * PI) / 2);
  const [wood, field] = [T.amberwood, fine(tint(T.mint, 0.62))];
  for (const x of [-0.88, 0.88]) f.box(x, 0.24, 0.07, 0.24, 7, 0.16, wood, { bevel: 0.05 });
  for (const [y, h] of [[0.24, 0.26], [2.32, 0.2], [5.0, 0.2], [6.98, 0.26]] as const) f.box(0, y, 0.06, 1.6, h, 0.13, wood, { bevel: 0.04 });
  // Below: a painted field with a gilt border and two sprigs.
  for (const [low, high] of [[0.58, 2.24], [5.28, 6.9]] as const) {
    f.box(0, low, 0.012, 1.44, high - low, 0.03, field);
    for (const x of [-0.66, 0.66]) f.box(x, low + 0.06, 0.036, 0.035, high - low - 0.12, 0.02, L.gilt);
    for (const y of [low + 0.06, high - 0.09]) f.box(0, y, 0.036, 1.32, 0.035, 0.02, L.gilt);
    for (const w of [-1, 1]) sprig(f, w * 0.07, low + 0.2, 0.034, w, 0.92, w > 0 ? T.candy : T.tape);
  }
  // The window: panes with warm light, bars, shutters folded back, and a box of flowers on the sill.
  f.box(0, 2.6, 0.012, 1.5, 2.36, 0.03, tint(T.umber, 0.8));
  const [w, low, high] = [0.72, 3.06, 4.34];
  f.box(0, low, 0.03, w, high - low, 0.03, { ...L.lamp, glow: 0.95 });
  for (let i = 0; i < 6; i++) {
    const [a, b] = [(i * PI) / 6, ((i + 1) * PI) / 6];
    const p = (t: number, r: number): Vec3 => [-cos(t) * r, high + sin(t) * r, 0.046];
    f.sheet([p(a, 0), p(a, w / 2), p(b, w / 2), p(b, 0)], [0, 0, 1], { ...L.lamp, glow: 0.95 });
    f.bar(p(a, w / 2 + 0.04), p(b, w / 2 + 0.04), 0.055, T.limewood, 5);
  }
  for (const x of [-1, 1]) f.box(x * (w / 2 + 0.04), low, 0.07, 0.1, high - low, 0.1, T.limewood, { bevel: 0.02 });
  f.box(0, low, 0.075, 0.05, high - low + w / 2, 0.05, T.umber);
  for (const y of [low + 0.44, low + 0.88]) f.box(0, y, 0.075, w, 0.05, 0.05, T.umber);
  for (const x of [-1, 1]) {
    f.box(x * 0.58, low - 0.04, 0.09, 0.3, high - low + 0.16, 0.06, T.candy, { bevel: 0.02 });
    for (let i = 0; i < 6; i++) f.box(x * 0.58, low + 0.06 + i * 0.2, 0.125, 0.22, 0.05, 0.02, tint(T.candy, 0.66));
  }
  f.box(0, low - 0.34, 0.2, 1.24, 0.28, 0.32, T.limewood, { bevel: 0.03 });
  f.box(0, low - 0.12, 0.2, 1.3, 0.05, 0.38, wood, { bevel: 0.02 });
  for (let i = 0; i < 9; i++) {
    const [x, y, z] = f.at(-0.52 + i * 0.13, low + 0.02 + 0.07 * sin(i * 2.3), 0.2 + 0.09 * cos(i * 1.9));
    orb(m, x, y, z, 0.1, tint(L.moss, i % 2 ? 1.3 : 1), 6);
    orb(m, x, y + 0.1, z + 0.02, 0.06, [T.candy, T.sugar, T.tape][i % 3]!, 5);
  }
  // A bracket carries the house where it hangs out over the edge.
  f.bar([-0.6, 0.3, 0.02], [-0.6, -0.9, -0.5], 0.09, wood, 5);
  f.bar([0.6, 0.3, 0.02], [0.6, -0.9, -0.5], 0.09, wood, 5);
}

/** Its back stands open: wheels, a drum with its cord, and the pendulum in a case of its own. */
function back(m: Mesh): void {
  const f = frameAt(m, 0, 0, -0.95, PI);
  const wood = T.amberwood;
  // Boards, and around the hole a frame with its two doors turned aside.
  for (let i = 0; i < 7; i++) f.box(-1.32 + i * 0.44, 0.42, 0.014, 0.42, 6.84, 0.03, tint(T.umber, 0.95 + 0.14 * ((i * 3) % 4)));
  f.box(0, 2.3, 0.035, 2.02, 3.5, 0.03, L.ink);
  for (const x of [-1.08, 1.08]) f.box(x, 2.16, 0.11, 0.2, 3.8, 0.2, wood, { bevel: 0.05 });
  for (const y of [2.12, 5.76]) f.box(0, y, 0.11, 2.36, 0.2, 0.2, wood, { bevel: 0.05 });
  for (const s of [-1, 1]) {
    f.box(s * 1.42, 2.34, 0.13, 0.46, 3.36, 0.06, tint(T.mint, 0.62), { bevel: 0.02 });
    f.box(s * 1.42, 2.5, 0.17, 0.32, 3.04, 0.02, tint(T.mint, 0.85));
    for (const y of [2.8, 5.1]) f.box(s * 1.2, y, 0.2, 0.26, 0.1, 0.05, L.brass, { bevel: 0.01 });
  }
  for (const [x, y, r, teeth, spokes, tone, out] of [[-0.3, 4.76, 0.66, 22, 5, L.brass, 0.14], [0.48, 4.2, 0.4, 14, 4, L.bronze, 0.19], [-0.42, 3.66, 0.34, 12, 4, L.gilt, 0.19], [0.62, 5.28, 0.26, 10, 0, L.gilt, 0.16]] as const) {
    cog(m, { o: f.at(x, y, out), u: f.way(1, 0, 0), v: [0, 1, 0], n: f.way(0, 0, 1) }, { teeth, r, tall: 0.12, rim: r * 0.66, thick: 0.07, spokes, hub: r * 0.26, tone: tone.color });
    disc(m, { o: f.at(x, y, out + 0.02), u: f.way(1, 0, 0), v: [0, 1, 0], n: f.way(0, 0, 1) }, 0, r * 0.2, 0, L.gilt, 9);
  }
  f.bar([0.1, 3.9, 0.16], [0.1, 2.86, 0.16], 0.025, L.brass, 5);
  const bob = { o: f.at(0.1, 2.72, 0.17), u: f.way(1, 0, 0), v: [0, 1, 0] as Vec3, n: f.way(0, 0, 1) };
  disc(m, bob, 0, 0.24, 0.02, L.gilt, 16);
  hoop(m, bob, 0.18, 0.26, -0.02, 0.05, L.brass, 16);
  // Below: a small door for whoever winds it, with a ladder of four rungs. Above: a gable of upright boards with a round eye.
  f.box(0, 0.5, 0.05, 0.9, 1.44, 0.06, tint(T.candy, 0.82), { bevel: 0.03 });
  for (const x of [-0.5, 0.5]) f.box(x, 0.44, 0.08, 0.12, 1.6, 0.12, T.limewood, { bevel: 0.03 });
  f.box(0, 1.96, 0.08, 1.16, 0.12, 0.14, T.limewood, { bevel: 0.03 });
  orb(m, ...f.at(0.3, 1.16, 0.12), 0.055, L.gilt, 6);
  const eye = { o: f.at(0, 8, 0.05), u: f.way(1, 0, 0), v: [0, 1, 0] as Vec3, n: f.way(0, 0, 1) };
  disc(m, eye, 0, 0.36, 0.03, { ...L.lamp, glow: 0.95 }, 16);
  hoop(m, eye, 0.34, 0.5, 0, 0.1, T.limewood, 16);
  f.box(0, 7.64, 0.11, 0.05, 0.72, 0.04, T.umber);
  f.box(0, 7.98, 0.11, 0.72, 0.05, 0.04, T.umber);
}

/** Shingles with round ends, course over course, a ridge of lead, and carved boards along both gables. */
function roof(m: Mesh): void {
  const [ax, ay, bx, by] = [2.98, 6.24, 0.1, 9.72];
  const long = hypot(ax - bx, by - ay);
  const [nx, ny] = [(by - ay) / long, (ax - bx) / long];
  const [rows, each] = [9, 7];
  const ids = [m.freshId(), m.freshId(), m.freshId()];
  for (const s of [-1, 1]) {
    const p = (t: number, z: number, out: number): Vec3 => [s * (ax + (bx - ax) * t + nx * out), ay + (by - ay) * t + ny * out, z];
    for (let row = 0; row < rows; row++) for (let i = 0; i < each; i++) {
      const wide = 3.24 / each;
      const z = -1.57 + (i + (row % 2 ? 0.5 : 0)) * wide;
      const [z0, z1] = [z + 0.015, Math.min(1.72, z + wide - 0.015)];
      const [t0, t1] = [row / rows, (row + 1.25) / rows];
      const tone = [T.umber, tint(T.amberwood, 0.8), tint(T.leather, 0.62)][(row * 5 + i * 3 + (s > 0 ? 1 : 0)) % 3]!;
      const look = { ...fine(tint(tone, 0.95 + 0.12 * ((row * 7 + i * 5) % 4))), id: ids[(row + i) % 3]! };
      const n: Vec3 = [s * nx, ny, 0];
      const [zm, cut] = [(z0 + z1) / 2, (z1 - z0) * 0.24];
      const face = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, towards: Vec3): void => (s > 0 ? m.quad(a, b, c, d, look, towards) : m.quad(d, c, b, a, look, towards));
      face(p(t0 + 0.03, z1, 0.29), p(t0 + 0.03, z0, 0.29), p(t1, z0, 0.21), p(t1, z1, 0.21), n);
      face(p(t0, zm + cut, 0.3), p(t0, zm - cut, 0.3), p(t0 + 0.03, z0, 0.29), p(t0 + 0.03, z1, 0.29), n);
      face(p(t0, zm + cut, 0.22), p(t0, zm - cut, 0.22), p(t0, zm - cut, 0.3), p(t0, zm + cut, 0.3), [s * 0.6, -0.7, 0]);
    }
    for (const z of [-1.62, 1.72]) {
      m.bar(p(-0.03, z, 0.14), p(1.02, z, 0.14), 0.12, T.limewood, 5);
      for (let i = 0; i < 9; i++) orb(m, ...p(0.05 + i * 0.11, z, -0.02), 0.1, T.limewood, 6);
    }
  }
  m.bar([0, by + 0.2, -1.7], [0, by + 0.2, 1.8], 0.13, L.steel, 6);
  // A chimney with a little smoke would be too much: it has its pot.
  m.box(-1.2, 8.3, -0.7, 0.46, 1.5, 0.46, fine(L.brick), "");
  m.box(-1.2, 9.8, -0.7, 0.58, 0.12, 0.58, T.limewood, "");
  m.lathe(-1.2, 9.9, -0.7, [[0.16, 0], [0.13, 0.34], [0.17, 0.38], [0, 0.38]], fine(T.leather), 8);
}

export function dressHouse(m: Mesh): void {
  for (const s of [-1, 1]) side(m, s);
  back(m);
  roof(m);
}
