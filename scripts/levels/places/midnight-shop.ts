import { Matrix4 } from "three";
import { BELT, LEDGE, POTS, SHOP, SILL } from "../../../src/levels/places/midnight-west-plan";
import type { PaintMesh } from "../../../src/ui/campaign/town/mesh";
import { boards, cord, fine, type Look, frameAt, keel, L, light, orb, paperLamp, placed, rail, type Site, T, tint, type Vec3 } from "./midnight-kit";

/** The paint shop: a cabinet of boards where dolls get their faces. What moves in it is in `midnight-west-moves.ts`. */

const { sin, cos, PI, max } = Math;
const JARS = [T.candy, T.mint, T.tape, T.paperBlue, T.berry, L.scarlet, L.lilac, T.sugar];
const [Y, X0, X1, Z0, Z1] = [SHOP.y, SHOP.x - SHOP.hw, SHOP.x + SHOP.hw, SHOP.z - SHOP.hd, SHOP.z + SHOP.hd];

/** A jar of colour with a lid of tin; it has run over on one side. */
function jar(m: PaintMesh, x: number, y: number, z: number, r: number, h: number, look: Look): void {
  m.lathe(x, y, z, [[r * 0.9, 0], [r, h * 0.1], [r, h * 0.72], [r * 0.8, h * 0.82]], fine(look), 8);
  m.lathe(x, y + h * 0.82, z, [[r * 0.84, 0], [r * 0.84, h * 0.16], [0, h * 0.18]], L.steel, 8);
}
/** A brush, its bristles at zero and its handle up. */
export function brush(m: PaintMesh, long: number, w: number, colour: Look): void {
  m.lathe(0, 0, 0, [[0, 0], [w * 0.5, w * 0.5], [w, w * 1.5], [w * 0.86, w * 2.6]], fine(colour), 9);
  m.lathe(0, w * 2.5, 0, [[w * 0.9, 0], [w * 0.95, w * 0.2], [w * 0.8, w * 1.6]], L.brass, 9);
  m.lathe(0, w * 4, 0, [[w * 0.7, 0], [w * 0.95, long * 0.2], [w * 0.4, long * 0.7], [w * 0.3, long], [0, long + 0.05]], fine(T.amberwood), 8);
}

/** An unfinished face, as large as the wall: one half has its colours, and of the other there are only the pencil lines. */
function face(m: PaintMesh): void {
  const f = frameAt(m, 81.9, Y + 3.5, Z0 + 0.36, 0);
  const fan = (cx: number, cy: number, rx: number, ry: number, out: number, look: Look, from = 0, to = PI * 2, n = 26): void => {
    const named = { ...look, id: m.freshId() };
    for (let i = 0; i < n; i++) {
      const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n];
      f.sheet([[cx, cy, out], [cx + cos(a) * rx, cy + sin(a) * ry, out], [cx + cos(b) * rx, cy + sin(b) * ry, out], [cx, cy, out]], [0, 0, 1], named);
    }
  };
  const line = (points: readonly (readonly [number, number])[], r: number, look: Look, out = 0.12): void => {
    for (let i = 1; i < points.length; i++) f.bar([...points[i - 1]!, out], [...points[i]!, out], r, look, 4);
  };
  const curve = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, n = 12): [number, number][] => Array.from({ length: n + 1 }, (_, i) => [cx + cos(from + ((to - from) * i) / n) * rx, cy + sin(from + ((to - from) * i) / n) * ry]);
  fan(0, 0, 3.1, 2.95, 0.02, tint(T.limewood, 0.95));
  // The painted half: a scarf, a cheek, an eye that already looks.
  fan(0, 0, 3.3, 3.12, 0.0, L.crimson, PI / 2, PI * 1.5, 20);
  fan(0, -0.1, 2.5, 2.45, 0.045, T.bone, PI / 2, PI * 1.5, 20);
  fan(-1.4, -0.75, 0.62, 0.56, 0.07, T.candy);
  fan(-1.05, 0.5, 0.62, 0.72, 0.08, L.ink);
  fan(-0.88, 0.62, 0.13, 0.15, 0.1, { ...fine(T.sugar), glow: 0.9 });
  line(curve(-1.1, 0.95, 0.85, 0.75, 0.5, PI - 0.4), 0.075, L.ink);
  line(curve(0, -1.1, 0.8, 0.5, PI, PI * 1.5, 7), 0.11, L.scarlet);
  for (let i = 0; i < 5; i++) fan(-2.75 + i * 0.25, 1.1 + i * 0.36, 0.13, 0.13, 0.05, T.tape, 0, PI * 2, 8);
  // The other half, in pencil; and what has run down from the edge between them.
  line(curve(0, -0.1, 2.5, 2.45, -PI / 2, PI / 2, 18), 0.035, L.slate);
  line(curve(1.05, 0.5, 0.62, 0.72, 0, PI * 2, 18), 0.035, L.slate);
  line(curve(1.1, 0.95, 0.85, 0.75, 0.4, PI - 0.5), 0.03, L.slate);
  line(curve(0, -1.1, 0.8, 0.5, PI * 1.5, PI * 2, 7), 0.03, L.slate);
  line([[0, 2.9], [0, -2.9]], 0.02, L.slate);
  for (const [x, y, long] of [[-0.12, -2.4, 0.9], [-1.4, -1.3, 1.5], [-2.1, -1.9, 1.2], [-0.7, -1.5, 0.7]] as const) f.bar([x, y, 0.1], [x, y - long, 0.1], 0.05, x < -1.2 && x > -1.6 ? T.candy : L.crimson, 5);
}

/** The cabinet's four sides: boards inside and out, posts, and shelves of jars along the inside. */
function walls(site: Site): void {
  const { mesh: m, next } = site;
  const high = 6.6;
  const sides = [[X0, Z1, 82, Z1], [86, Z1, X1, Z1], [X1, Z0, X0, Z0], [X0, Z0, X0, Z1], [X1, Z1, X1, -116.6], [X1, -120.2, X1, Z0]] as const;
  sides.forEach(([ax, az, bx, bz], side) => {
    const long = Math.hypot(bx - ax, bz - az);
    // Its z looks into the room.
    const [mx, mz] = [(ax + bx) / 2, (az + bz) / 2];
    let turn = Math.atan2(-(bz - az), bx - ax);
    if (sin(turn) * (SHOP.x - mx) + cos(turn) * (SHOP.z - mz) < 0) turn += PI;
    const f = frameAt(m, mx, Y, mz, turn);
    const n = max(1, Math.round(long / 1.1));
    const looks = [T.umber, tint(T.amberwood, 0.85), tint(T.umber, 1.2)].map((look) => ({ ...look, id: m.freshId() }));
    for (let i = 0; i < n; i++) f.box(-long / 2 + ((i + 0.5) * long) / n, 0, 0, long / n - 0.03, high, 0.5, looks[(i + side) % 3]!);
    f.box(0, 0, 0.3, long, 0.3, 0.12, L.brass, { bevel: 0.03 });
    f.box(0, high, 0, long + 0.5, 0.26, 0.86, T.honey, { bevel: 0.06 });
    for (const x of [-long / 2, long / 2]) f.box(x, 0, 0, 0.5, high + 0.3, 0.8, T.pitch, { bevel: 0.05 });
    // Shelves, but not behind the face.
    if (side === 2 || long < 3.8) return;
    for (const y of [2.7, 4.3]) {
      f.box(0, y, 0.52, long - 0.7, 0.1, 0.62, T.honey, { bevel: 0.03 });
      const jars = Math.floor((long - 1) / 0.78);
      for (let i = 0; i < jars; i++) {
        if (next() < 0.16) continue;
        const [x, yy, z] = f.at(-long / 2 + 0.75 + i * 0.78, y + 0.1, 0.54);
        jar(m, x, yy, z, 0.24 + next() * 0.07, 0.6 + next() * 0.45, JARS[Math.floor(next() * JARS.length)]!);
      }
    }
  });
  // The frames of the two doors, and rafters: there is no roof, one looks into the night between them.
  for (const [x, z, w, turn] of [[84, Z1, 4, 0], [X1, -118.4, 3.6, PI / 2]] as const) {
    const f = frameAt(m, x, Y, z, turn);
    for (const s of [-1, 1]) f.box(s * (w / 2 + 0.12), 0, 0, 0.36, 4.4, 0.9, T.candy, { bevel: 0.05 });
    f.box(0, 4.3, 0, w + 0.9, 0.4, 1, T.candy, { bevel: 0.06 });
    f.box(0, 4.7, 0, w + 0.3, 1.9, 0.5, tint(T.umber, 1.1));
    f.box(0, 4.42, 0.52, 1.1, 0.16, 0.06, L.gilt);
  }
  for (const z of [-111.4, -115.6, -122.4, -126.4]) m.box(SHOP.x, Y + high + 0.1, z, SHOP.hw * 2 + 0.6, 0.34, 0.3, T.pitch, "");
}

/** The line itself: a bench with a belt, brass wheels at its ends, and the rail that the pots hang from. */
function line(site: Site): void {
  const { mesh: m } = site;
  const { x, z, hd, high } = BELT;
  m.box(76.65, Y, z, 3.2, high - 0.14, hd * 2 + 2.4, tint(T.umber, 0.9), "");
  m.box(76.65, Y + high - 0.14, z, 3.34, 0.1, hd * 2 + 2.6, T.honey, "");
  for (let i = 0; i < 9; i++) m.box(78.32, Y + 0.12, z - hd + 0.3 + i * 2.1, 0.08, 0.5, 1.5, i % 2 ? T.mint : T.candy, "");
  for (const s of [-1, 1]) placed(m, new Matrix4().makeRotationZ(PI / 2).setPosition(x + 0.8, Y + high - 0.1, z + s * hd), (p) => p.lathe(0, 0, 0, [[0, 0], [0.4, 0], [0.4, 1.6], [0, 1.6]], L.brass, 12));
  for (const s of [-1, 1]) m.box(x + s * 0.86, Y + high - 0.06, z, 0.1, 0.16, hd * 2, L.brass, "");
  // The rail and what holds it.
  m.bar([x, Y + 4.7, z - hd - 1], [x, Y + 4.7, z + hd + 1], 0.12, L.iron, 6);
  m.wire(Array.from({ length: 12 }, (_, i): Vec3 => [x - 0.25, Y + 4.55 - 0.28 * sin(((i % 4) / 4) * PI), z - hd + (i * hd * 2) / 11]), 0.05, T.leatherLit, 5);
  for (const at of POTS) {
    m.bar([x, Y + 4.7, at.z], [x, Y + 4.05, at.z], 0.05, L.iron, 5);
    // A tray under each, stained by what has dripped.
    m.lathe(x - 1.25, Y + high, at.z, [[0.36, 0], [0.42, 0.1], [0.38, 0.1], [0, 0.05]], L.steel, 10);
  }
  // Rows of heads that wait behind the belt, blank.
  for (let i = 0; i < 11; i++) m.lathe(75.85, Y + high - 0.04, z - 8 + i * 1.6, [[0.2, 0], [0.12, 0.1], [0.24, 0.3], [0.3, 0.52], [0.22, 0.78], [0, 0.88]], fine(tint(T.limewood, 0.85 + (i % 3) * 0.1)), 9);
}

/** What stands about: a tube as tall as a chimney, a pot of brushes, crates of arms and legs. */
function furniture(site: Site): void {
  const { mesh: m } = site;
  // A tube of colour stands on its cap; it is what one hides behind.
  m.lathe(86.2, Y, -123.6, [[0.62, 0], [0.62, 0.5], [0.44, 0.56], [0.44, 0.7], [0.8, 0.9], [0.8, 1.2]], fine(T.pitch), 12);
  m.lathe(86.2, Y + 1.1, -123.6, [[0.8, 0], [0.8, 2], [0.62, 2.7]], L.silver, 14);
  m.lathe(86.2, Y + 1.5, -123.6, [[0.82, 0], [0.82, 1.1]], fine(T.candy), 14);
  m.turnedBox(86.2, Y + 3.5, -123.6, 1.7, 0.72, 0.22, 0.6, L.silver);
  m.lathe(93.8, Y, -122.6, [[0.62, 0], [0.7, 0.1], [0.7, 1.9], [0.62, 2]], fine(T.mint), 14);
  m.lathe(93.8, Y + 1.6, -122.6, [[0.72, 0], [0.74, 0.06], [0.72, 0.12]], L.gilt, 14);
  for (let i = 0; i < 6; i++) placed(m, new Matrix4().makeRotationY(i * 1.07).multiply(new Matrix4().makeRotationX(0.16 + (i % 3) * 0.05)).multiply(new Matrix4().makeRotationZ(PI)).setPosition(93.8 + sin(i * 1.07) * 0.62, Y + 3.7 + (i % 3) * 0.24, -122.6 + cos(i * 1.07) * 0.62), (p) => brush(p, 1.4, 0.13, JARS[i]!));
  const f = frameAt(m, 93.6, Y, -112, 0);
  for (const [x, y, w, h, look] of [[-0.75, 0, 1.45, 1.2, T.amberwood], [0.75, 0, 1.45, 1.3, T.honey], [-0.35, 1.2, 1.7, 1.15, T.umber]] as const) {
    f.box(x, y, 0, w, h, 2.1, look, { bevel: 0.05 });
    for (const s of [-1, 1]) f.box(x + s * (w / 2 - 0.12), y, -1.08, 0.16, h, 0.08, T.pitch);
  }
  for (let i = 0; i < 7; i++) f.bar([-0.9 + i * 0.19, 2.2, -0.5 + (i % 3) * 0.4], [-1 + i * 0.24, 2.85 + (i % 2) * 0.2, -0.7 + (i % 3) * 0.5], 0.07, T.limewood, 6);
  // Splashes on the boards, dry.
  for (const [x, z, r, look] of [[91, -115.6, 0.7, T.mint], [87.4, -112.6, 0.5, T.candy], [83.4, -126.8, 0.8, T.tape], [94.6, -126, 0.6, T.berry], [80.2, -110.8, 0.5, T.paperBlue]] as const) {
    m.lathe(x, Y, z, [[r, 0.004], [r * 0.9, 0.012], [0, 0.013]], fine(look), 11);
    for (let i = 0; i < 4; i++) m.lathe(x + sin(i * 1.9 + r) * r * 1.5, Y, z + cos(i * 1.9 + r) * r * 1.5, [[0.12, 0.004], [0, 0.012]], fine(look), 7);
  }
}

/** Outside the east door: a palette for a landing, and across the void the sill of the house. */
function ledges(site: Site): void {
  const { mesh: m } = site;
  m.box(LEDGE.x, Y - 0.22, LEDGE.z, LEDGE.hw * 2, 0.22, LEDGE.hd * 2, T.honey, "");
  keel(m, LEDGE, Y - 0.1, T.amberwood, L.brass, 0.5);
  for (const [i, [x, z]] of ([[101, -117.4], [101.4, -118.6], [100.9, -119.6], [99.2, -119.8], [98.2, -117.2]] as const).entries()) m.lathe(x, Y, z, [[0.42, 0], [0.34, 0.09], [0, 0.12]], fine(JARS[i]!), 10);
  boards(site, SILL, SHOP.y, [T.sugar, tint(T.sugar, 0.88)], { along: "x", each: 0.66 });
  keel(m, SILL, SHOP.y, L.rose, T.sugar, 0.8);
  for (const s of [-1, 1]) rail(m, [[SILL.x + s * 2.85, SHOP.y, SILL.z + 3], [SILL.x + s * 2.85, SHOP.y, SILL.z - 2.6]], { body: T.sugar, knob: T.candy });
  for (const s of [-1, 1]) cord(m, LEDGE.x + 2.4, Y, LEDGE.z + s * 1.7);
  paperLamp(site, 104.4, SHOP.y + 3, -92, T.tape, 0.8, "#ffd6a0", 1.5);
}

export function buildShop(site: Site): void {
  const { mesh: m } = site;
  boards(site, SHOP, Y, [tint(T.honey, 0.92), T.amberwood, tint(T.honey, 0.78)], { along: "x", each: 1 });
  keel(m, SHOP, Y, T.umber, T.candy, 1.4);
  walls(site);
  face(m);
  line(site);
  furniture(site);
  ledges(site);
  // Cold work lamps over the line, warm ones over the way, and one that lights the face.
  for (const [x, y, z, colour, power, r] of [[80, 5.6, -114, "#ffe6c0", 1.4, 10], [80, 5.6, -124, "#ffe6c0", 1.4, 10], [87, 5.4, -126, "#fff0d8", 1.9, 10], [90, 5.4, -114, "#ffc88c", 1.5, 11], [94.4, 5, -118.4, "#ffd08c", 1.6, 9]] as const) {
    light(site, x, y, z, colour, power, r);
    m.lathe(x, y + 0.2, z, [[0.55, 0], [0.5, 0.06], [0.16, 0.42], [0, 0.5]], fine(T.mint), 10);
    orb(m, x, y + 0.16, z, 0.17, L.lamp, 7);
    m.bar([x, y + 0.6, z], [x, Y + 6.8, z], 0.03, L.iron, 4);
  }
}

/** One tin of the three: closed with a lid that has a rim of its colour, and hangs in the night by its handle. */
export function tin(m: PaintMesh, look: Look, r: number): void {
  m.lathe(0, -3.1, 0, [[0, 0], [r * 0.95, 0], [r * 0.98, 0.1], [r * 0.95, 0.2], [r * 0.95, 2.86], [r, 2.92], [r, 3.02], [r * 0.95, 3.1]], L.steel, 22);
  m.lathe(0, -2.5, 0, [[r * 0.96, 0], [r * 0.965, 0.02], [r * 0.965, 1.7], [r * 0.96, 1.72]], fine(look), 22);
  m.lathe(0, -1.95, 0, [[r * 0.97, 0], [r * 0.975, 0.02], [r * 0.975, 0.6], [r * 0.97, 0.62]], fine(T.sugar), 22);
  m.lathe(0, -0.03, 0, [[r * 0.95, 0], [r * 0.95, 0.03], [r * 0.84, 0.03], [r * 0.82, 0.0], [0, 0.0]], L.steel, 22);
  m.lathe(0, -0.03, 0, [[r * 0.62, 0.006], [r * 0.5, 0.02], [0, 0.028]], fine(look), 18);
  for (let i = 0; i < 9; i++) m.bar([sin(i * 0.7) * r * 0.985, -0.12, cos(i * 0.7) * r * 0.985], [sin(i * 0.7) * r * 0.975, -0.5 - (i % 3) * 0.42, cos(i * 0.7) * r * 0.975], 0.09, look, 5);
  for (const s of [-1, 1]) m.bar([s * r, -0.2, 0], [s * r * 0.6, 9, 0], 0.03, L.rope, 4);
}
