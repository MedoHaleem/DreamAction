import { Matrix4 } from "three";
import { BACK, BALL, CELLAR, CELLAR_POSTS, DEEP, FLATS_AT, LANDING, PASSAGE, RAMP, SCENE, TROUGHS } from "../../../src/levels/places/midnight-under-plan";
import type { PaintMesh } from "../../../src/ui/campaign/town/mesh";
import { around, boards, fine, type Look, frameAt, keel, L, light, orb, placed, type Site, T, tint, type Vec3 } from "./midnight-kit";
import { drape } from "./opera-kit";

/** Under the stage, where thunder is made, and behind it, where the pictures are bare canvas. What rolls, falls and slides is in `midnight-under-moves.ts`. */

const { sin, cos, PI, max, min } = Math;
const { x: CX, z: CZ, hw: CW, hd: CD } = CELLAR;
const TOP = -0.8;

function cellar(site: Site): void {
  const { mesh: m } = site;
  boards(site, CELLAR, DEEP, [T.umber, tint(T.umber, 0.82), T.pitch], { along: "x", each: 0.8 });
  keel(m, CELLAR, DEEP, T.pitch, L.iron, 1);
  // Bulkheads of old planks, tarred below, with an iron band.
  const walls = [[CX - CW, CZ + CD, 12.4, CZ + CD], [15.6, CZ + CD, CX + CW, CZ + CD], [CX - CW, CZ - CD, CX - CW, CZ + CD], [CX + CW, CZ + CD, CX + CW, CZ - CD], [CX - CW, CZ - CD, 17.4, CZ - CD], [22.6, CZ - CD, CX + CW, CZ - CD]] as const;
  for (const [ax, az, bx, bz] of walls) {
    const long = Math.hypot(bx - ax, bz - az);
    const f = frameAt(m, (ax + bx) / 2, DEEP, (az + bz) / 2, Math.atan2(az - bz, bx - ax));
    const n = max(1, Math.round(long / 0.9));
    const ids = [m.freshId(), m.freshId()];
    for (let i = 0; i < n; i++) f.box(-long / 2 + ((i + 0.5) * long) / n, 0, 0, long / n - 0.03, TOP - DEEP, 0.44, { ...tint(i % 3 ? L.oak : T.umber, 0.9 + (i % 4) * 0.08), id: ids[i % 2]! });
    for (const y of [1, 4.8]) f.box(0, y, 0, long + 0.1, 0.2, 0.56, L.iron);
    for (let i = 0; i <= long / 1.8; i++) for (const s of [-1, 1]) for (const y of [1.1, 4.9]) orb(m, ...f.at(-long / 2 + 0.3 + i * 1.8, y, s * 0.29), 0.07, L.steel, 5);
  }
  for (const [x, z, w] of [[14, CZ + CD, 3.2], [20, CZ - CD, 5.2]] as const) for (const s of [-1, 1]) m.box(x + s * (w / 2 + 0.12), DEEP, z, 0.4, TOP - DEEP, 0.8, T.candy, "");
  // The stage from below: beams both ways, and between them a few cracks of its light.
  for (let i = 0; i < 6; i++) m.box(CX, TOP - 0.42, CZ - CD + 1.4 + i * 2.9, CW * 2, 0.42, 0.4, T.pitch, "");
  for (let i = 0; i < 5; i++) m.box(CX - 8.4 + i * 4.2, TOP - 0.12, CZ, 0.34, 0.3, CD * 2, T.umber, "");
  m.box(CX, TOP + 0.12, CZ, CW * 2 + 0.4, 0.1, CD * 2 + 0.4, tint(T.umber, 0.7), "");
  for (let i = 0; i < 4; i++) m.box(CX - 7 + i * 5, TOP + 0.1, CZ + ((i * 3.7) % 9) - 4, 0.05, 0.02, 3, { ...L.lamp, glow: 1 }, "");
  for (const { x, z } of CELLAR_POSTS) {
    m.lathe(x, DEEP, z, [[0.6, 0], [0.6, 0.24], [0.42, 0.34], [0.4, 5.3], [0.62, 5.7], [0.62, 6.2]], fine(T.amberwood), 12);
    for (const h of [1.2, 3.8]) m.lathe(x, DEEP + h, z, [[0.41, 0], [0.47, 0.03], [0.47, 0.23], [0.41, 0.26]], L.iron, 12);
  }
}

/** The machines: three troughs for iron balls, the great sheet that is shaken, a drum that makes wind, and rain in a box. */
function machines(site: Site): void {
  const { mesh: m } = site;
  for (const { z, way } of TROUGHS) {
    // A bed of steel sunk into the floor, with lips that show where it is, and ribs over which they rumble.
    m.box(CX, DEEP + 0.002, z, CW * 2 - 0.8, 0.012, BALL.r * 2, tint(L.steel, 0.75), "");
    for (const s of [-1, 1]) m.box(CX, DEEP, z + s * (BALL.r + 0.06), CW * 2 - 0.8, 0.07, 0.12, L.brass, "");
    for (let i = 0; i < 17; i++) m.box(CX - CW + 1.2 + i * 1.16, DEEP + 0.012, z, 0.16, 0.012, BALL.r * 2, L.iron, "");
    for (const s of [-1, 1]) {
      // Out of one mouth and into the other.
      const f = frameAt(m, CX + s * (CW - 0.3), DEEP, z, (-s * PI) / 2);
      const from = s === -way;
      placed(m, new Matrix4().makeRotationY((-s * PI) / 2).multiply(new Matrix4().makeRotationX(PI / 2)).setPosition(...f.at(0, 1.05, 0.02)), (p) => {
        p.lathe(0, 0, 0, [[1.34, -0.2], [1.34, 0.16], [1.2, 0.24], [1.02, 0.16]], from ? L.scarlet : L.iron, 18);
        p.lathe(0, 0.04, 0, [[1.06, 0], [0, 0.01]], L.ink, 18);
      });
      if (from) {
        // The chute down which they come, with three that wait.
        f.box(0, 2.3, 0.5, 1.5, 0.12, 1.1, T.honey);
        for (const t of [-1, 1]) f.box(t * 0.72, 2.42, 0.5, 0.1, 0.4, 1.1, T.honey);
        for (let i = 0; i < 2; i++) orb(m, ...f.at(-0.34 + i * 0.68, 2.74, 0.5), 0.32, L.iron, 9);
      }
    }
  }
  // The thunder sheet: as wide as a barn door, wavy, on two chains between the troughs and the way out.
  const sheet = frameAt(m, 11.4, DEEP, CZ - CD + 0.75, 0);
  const n = 24;
  const look = { ...L.silver, id: m.freshId(), glow: 0.12 };
  for (let i = 0; i < n; i++) {
    const p = (k: number, y: number): Vec3 => sheet.at(-3.6 + (k / n) * 7.2, y, 0.16 * sin(k * 1.3) * (1.4 - y * 0.2));
    m.twoSided(p(i, 0.7), p(i + 1, 0.7), p(i + 1, 5), p(i, 5), look);
  }
  sheet.box(0, 5, 0, 7.6, 0.24, 0.24, T.umber);
  for (const s of [-1, 1]) {
    sheet.box(s * 1.2, 0.5, 0.2, 0.6, 0.3, 0.14, T.leather);
    sheet.bar([s * 3, 5.2, 0], [s * 3, 6, 0], 0.06, L.iron, 5);
  }
  // A bolt of lightning is painted on it.
  const bolt = [[-0.5, 4.5], [0.7, 4.5], [0.15, 3.1], [0.95, 3.1], [-0.6, 1.1], [-0.1, 2.6], [-0.9, 2.6]] as const;
  for (let i = 1; i < bolt.length - 1; i++) sheet.sheet([[bolt[0][0], bolt[0][1], 0.3], [bolt[i]![0], bolt[i]![1], 0.3], [bolt[i + 1]![0], bolt[i + 1]![1], 0.3], [bolt[0][0], bolt[0][1], 0.3]], [0, 0, 1], { ...fine(T.tape), glow: 0.8 });
  // Wind: a drum of slats under a strip of canvas, with a crank.
  const wind = frameAt(m, 22.6, DEEP, -125.8, PI / 2);
  for (const s of [-1, 1]) {
    wind.bar([s * 1.1, 0, -0.7], [s * 1.1, 1.5, 0], 0.09, T.umber, 6);
    wind.bar([s * 1.1, 0, 0.7], [s * 1.1, 1.5, 0], 0.09, T.umber, 6);
  }
  around(12, (a) => wind.bar([-1, 1.5 + cos(a) * 0.9, sin(a) * 0.9], [1, 1.5 + cos(a) * 0.9, sin(a) * 0.9], 0.07, T.limewood, 5));
  for (let i = 0; i < 6; i++) {
    const p = (k: number): Vec3 => [0, 1.5 + cos(-1.4 + k * 0.47) * 0.99, sin(-1.4 + k * 0.47) * 0.99];
    const [a, b] = [p(i), p(i + 1)];
    m.twoSided(wind.at(-0.8, a[1], a[2]), wind.at(0.8, a[1], a[2]), wind.at(0.8, b[1], b[2]), wind.at(-0.8, b[1], b[2]), T.paper);
  }
  // Lamps behind wire, red as in a ship's hold.
  for (const [x, z, color, power] of [[14, -121, "#ff9a5c", 1.7], [6.4, -128.2, "#ff7a48", 1.6], [21.8, -130.4, "#ff9a5c", 1.7], [12.4, -133.6, "#d8e2ff", 1.8], [14.4, -126.6, "#ffb072", 1.2]] as const) {
    orb(m, x, -2.6, z, 0.24, { color: [1, 0.62, 0.34], glow: 1.1 }, 8);
    m.lathe(x, -2.5, z, [[0.4, 0], [0.34, 0.12], [0.08, 0.3], [0.04, 1.4]], L.iron, 9);
    light(site, x, -2.8, z, color, power, 9);
  }
}

/** The way up behind the stage: a ramp with cleats, sandbags over it on their ropes, a hole in the canvas through which one sees out. */
function ramp(site: Site): void {
  const { mesh: m, next } = site;
  boards(site, BACK, DEEP, [T.umber, T.pitch], { along: "z", each: 0.8 });
  keel(m, BACK, DEEP, T.pitch, L.iron, 0.8);
  const [from, to] = [RAMP.x + RAMP.hd, RAMP.x - RAMP.hd];
  const h = (x: number): number => (DEEP * (x - to)) / (from - to);
  const n = 20;
  const ids = [m.freshId(), m.freshId()];
  for (let i = 0; i < n; i++) {
    const [a, b] = [to + ((from - to) * i) / n, to + ((from - to) * (i + 1)) / n];
    const [z0, z1] = [RAMP.z - RAMP.hw, RAMP.z + RAMP.hw];
    m.quad([a, h(a), z1], [b, h(b), z1], [b, h(b), z0], [a, h(a), z0], { ...tint(i % 2 ? T.honey : T.amberwood, 0.92), id: ids[i % 2]! });
    m.quad([a, h(a) - 0.3, z0], [b, h(b) - 0.3, z0], [b, h(b) - 0.3, z1], [a, h(a) - 0.3, z1], T.pitch);
    for (const s of [-1, 1]) m.twoSided([a, h(a) - 0.4, RAMP.z + s * RAMP.hw], [b, h(b) - 0.4, RAMP.z + s * RAMP.hw], [b, h(b) + 0.12, RAMP.z + s * RAMP.hw], [a, h(a) + 0.12, RAMP.z + s * RAMP.hw], T.umber);
    m.box(a + 0.1, h(a) - 0.03, RAMP.z, 0.1, 0.07, RAMP.hw * 2 - 0.4, T.pitch, "");
    // Trestles that carry it.
    if (i % 4 === 2) for (const s of [-1, 1]) m.box(a, DEEP - 3, RAMP.z + s * (RAMP.hw - 0.2), 0.26, h(a) - DEEP + 2.7, 0.26, T.pitch, "");
  }
  // Sandbags wait over it in two rows, on a batten.
  for (const s of [-1, 1]) m.bar([1, 8.4, RAMP.z + s * 1.1], [19, 8.4, RAMP.z + s * 1.1], 0.12, L.iron, 6);
  for (let i = 0; i < 12; i++) {
    const [x, z, y] = [2.4 + i * 1.4, RAMP.z + (i % 2 ? 1.1 : -1.1), 4.4 + next() * 1.6];
    sandbag(m, x, y, z);
    m.bar([x, y + 0.9, z], [x, 8.4, z], 0.035, L.rope, 4);
  }
  for (const [x, y, z] of [[14.6, -1.4, -140], [7, 1.6, -143.4], [19.6, -3, -138.4]] as const) {
    orb(m, x, y, z, 0.2, L.lamp, 7);
    m.lathe(x, y + 0.1, z, [[0.36, 0], [0.3, 0.1], [0.08, 0.3], [0.04, 0.6]], L.iron, 8);
    light(site, x, y - 0.2, z, "#ffcf90", 1.6, 9);
  }
}
/** A bag of sand, tied at its neck; it hangs down from `y` + 0.9. */
export function sandbag(m: PaintMesh, x: number, y: number, z: number, k = 1): void {
  m.lathe(x, y, z, ([[0, 0], [0.24, 0.02], [0.36, 0.2], [0.34, 0.5], [0.16, 0.74], [0.1, 0.8], [0.2, 0.92], [0, 0.9]] as const).map(([r, q]) => [r * k, q * k]), fine(L.sack), 9);
  m.lathe(x, y + 0.74 * k, z, [[0.13 * k, 0], [0.15 * k, 0.05 * k], [0.13 * k, 0.1 * k]], L.rope, 8);
}

function behind(site: Site): void {
  const { mesh: m } = site;
  boards(site, LANDING, 0, [tint(T.honey, 0.86), T.amberwood], { along: "x", each: 0.9 });
  boards(site, FLATS_AT, 0, [tint(T.honey, 0.86), T.amberwood, tint(T.umber, 1.15)], { along: "x", each: 0.95 });
  boards(site, PASSAGE, 0, [T.umber, T.amberwood], { along: "z", each: 0.85 });
  for (const area of [LANDING, FLATS_AT, PASSAGE]) keel(m, area, 0, T.pitch, L.brass, 0.7);
  for (const z of [-146.8, -152.4]) {
    m.box(16, 0.001, z, 40, 0.012, 0.42, L.ink, "");
    for (const s of [-1, 1]) m.box(16, 0.001, z + s * 0.25, 40, 0.02, 0.06, L.brass, "");
  }
  // The back of the great cloth: seams, battens, struts, and what somebody has painted through it.
  const back = frameAt(m, 17.6, 0, -144.35, 0);
  const cloth = { ...tint(T.paper, 0.72), id: m.freshId() };
  for (let i = 0; i < 16; i++) {
    const [a, b] = [-15.6 + i * 1.95, -15.6 + (i + 1) * 1.95];
    if (i === 5) continue;
    back.sheet([[a, -0.4, 0], [b, -0.4, 0], [b, 7, 0], [a, 7, 0]], [0, 0, -1], tint(cloth, i % 2 ? 0.94 : 1.05));
    back.sheet([[a, -0.4, 0.04], [b, -0.4, 0.04], [b, 7, 0.04], [a, 7, 0.04]], [0, 0, 1], tint(T.paperNight, i % 2 ? 1 : 1.2));
    back.box(a, -0.4, -0.08, 0.1, 7.4, 0.08, T.limewood);
  }
  for (const y of [0.4, 3.4, 6.8]) back.box(0, y, -0.12, 31.4, 0.14, 0.1, T.limewood);
  // The hole: through it one sees the way he came, and the clock.
  const [ha, hb] = [-15.6 + 5 * 1.95, -15.6 + 6 * 1.95];
  back.sheet([[ha, 3.4, 0], [hb, 3.4, 0], [hb, 7, 0], [ha, 7, 0]], [0, 0, -1], cloth);
  back.sheet([[ha, -0.4, 0], [hb, -0.4, 0], [hb, 0.9, 0], [ha, 1.2, 0]], [0, 0, -1], cloth);
  // South of it black drapes, and before them things for other nights.
  for (let i = 0; i < 8; i++) drape(m, [-5 + i * 5.35, -154.75], [0.35 + i * 5.35, -154.75], -0.3, 7.6, 5, { cloth: [L.plum, tint(L.wine, 0.8), L.wine, tint(L.wine, 0.8)] });
  const chest = frameAt(m, 2.4, 0, -153.2, 0.05);
  chest.box(0, 0, 0, 2.3, 1.1, 1.3, T.leather, { bevel: 0.06 });
  chest.box(0, 1.1, 0, 2.36, 0.3, 1.36, T.pitch, { bevel: 0.1 });
  for (const s of [-0.7, 0.7]) chest.box(s, 0, 0, 0.14, 1.42, 1.42, L.brass);
  const crate = frameAt(m, 33.4, 0, -153.4, -0.04);
  crate.box(0, 0, 0, 2.7, 1.9, 1.3, T.amberwood, { bevel: 0.05 });
  for (const s of [-1, 0, 1]) crate.box(s * 1.2, 0, 0.67, 0.16, 1.9, 0.06, T.umber);
  // At the far end a sun of card, as tall as two men, still shining for the last act.
  const sun = frameAt(m, 38.4, 0, -150.4, -PI / 2);
  const gold: Look = { ...fine(T.tape), glow: 0.75, id: m.freshId() };
  const rays: Look = { ...fine(L.gilt), glow: 0.5, id: m.freshId() };
  for (let i = 0; i < 32; i++) {
    const p = (k: number, r: number, out: number): Vec3 => [sin((k * PI) / 16) * r, 2.9 + cos((k * PI) / 16) * r, out];
    sun.sheet([[0, 2.9, 0.1], p(i, 1.7, 0.1), p(i + 1, 1.7, 0.1), [0, 2.9, 0.1]], [0, 0, 1], gold);
    if (i % 2 === 0) sun.sheet([p(i - 0.7, 1.75, 0.04), p(i + 0.7, 1.75, 0.04), p(i, i % 4 ? 2.4 : 2.85, 0.04), p(i - 0.7, 1.75, 0.04)], [0, 0, 1], rays);
  }
  for (const s of [-1, 1]) {
    sun.sheet([[s * 0.55 - 0.28, 3.15, 0.14], [s * 0.55, 3.0, 0.14], [s * 0.55 + 0.28, 3.15, 0.14], [s * 0.55, 3.34, 0.14]], [0, 0, 1], L.ink);
    sun.bar([s * 0.5, 0, -0.3], [s * 0.5, 2, 0], 0.08, T.limewood, 5);
  }
  for (let i = 0; i < 6; i++) sun.bar([-0.6 + i * 0.2, 2.3 - sin((i * PI) / 6) * 0.3, 0.14], [-0.4 + i * 0.2, 2.3 - sin(((i + 1) * PI) / 6) * 0.3, 0.14], 0.05, L.scarlet, 4);
  light(site, 35.4, 3, -150, "#ffd060", 2, 11);
  for (const x of [1, 8.4, 15.8, 23.2, 30]) {
    m.bar([x, 6.9, -149.6], [x, 11, -149.6], 0.03, L.iron, 4);
    m.lathe(x, 6.3, -149.6, [[0.6, 0], [0.54, 0.08], [0.16, 0.5], [0.08, 0.7]], L.iron, 10);
    orb(m, x, 6.3, -149.6, 0.22, L.lamp, 7);
    light(site, x, 5.4, -149.6, "#ffbe78", 1.5, 9);
  }
  light(site, 36, 3, -140, "#ffb27c", 1.3, 8);
  for (const s of [-1, 1]) m.box(36 + s * 2.4, 0, -144.4, 0.4, 5.6, 0.7, T.candy, "");
}

/** What is painted on the four flats: a wood, a house, the sea, a castle. Behind they are canvas and struts. `way` is the side of the audience. */
export function flat(m: PaintMesh, kind: number, way: number): void {
  const f = frameAt(m, 0, 0, 0, way > 0 ? 0 : PI);
  const { hw, high } = SCENE;
  const plate = (points: readonly (readonly [number, number])[], look: Look, out: number): void => {
    for (let i = 1; i < points.length - 1; i++) f.sheet([[...points[0]!, out], [...points[i]!, out], [...points[i + 1]!, out], [...points[0]!, out]], [0, 0, 1], look);
  };
  const square = (x: number, y: number, w: number, h: number, look: Look, out: number): void => plate([[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]], look, out);
  const round = (x: number, y: number, r: number, look: Look, out: number, n = 14): void => plate(Array.from({ length: n }, (_, i) => [x + sin((i * PI * 2) / n) * r, y + cos((i * PI * 2) / n) * r] as const), look, out);
  f.box(0, 0, 0, hw * 2, high, 0.12, tint(T.paper, 0.85));
  const sky = [tint(T.tape, 1.05), tint(T.paperBlue, 1.1), tint(T.candy, 1), tint(L.violet, 1.1)][kind]!;
  square(0, 0.02, hw * 2, high - 0.04, sky, 0.07);
  if (kind === 0) {
    round(1.1, 3.4, 0.75, T.cream, 0.08);
    for (const [x, h, k] of [[-1.5, 4.3, 1], [-0.2, 3.4, 0.8], [1.3, 3, 0.75]] as const) {
      square(x, 0, 0.32 * k, 1.4, T.umber, 0.1);
      for (let i = 0; i < 3; i++) plate([[x - 0.95 * k * (1 - i * 0.2), 0.9 + i * 0.95 * k], [x + 0.95 * k * (1 - i * 0.2), 0.9 + i * 0.95 * k], [x, min(high, h - (2 - i) * 0.7 * k)]], i % 2 ? T.mint : L.moss, 0.11 + i * 0.01);
    }
  } else if (kind === 1) {
    square(0, 0, 3.2, 2.5, T.sugar, 0.09);
    plate([[-2, 2.4], [2, 2.4], [0, 4.2]], L.crimson, 0.1);
    square(0, 0, 0.8, 1.6, T.umber, 0.11);
    for (const s of [-1, 1]) square(s * 1.05, 1.2, 0.65, 0.75, { ...T.tape, glow: 0.6 }, 0.11);
  } else if (kind === 2) {
    round(-0.6, 3.1, 0.9, L.scarlet, 0.08, 18);
    for (const [y, look] of [[1.7, T.paperNight], [1.1, T.paperBlue], [0.5, T.mint]] as const) {
      square(0, 0, hw * 2, y - 0.2, look, 0.1 + (1.7 - y) * 0.02);
      for (let i = 0; i < 5; i++) round(-1.85 + i * 0.92, y - 0.2, 0.42, look, 0.1 + (1.7 - y) * 0.02, 10);
    }
  } else {
    for (const [x, w, h] of [[-1.4, 1, 3.2], [1.4, 1, 3.6], [0, 2.4, 2.2]] as const) {
      square(x, 0, w, h, T.slab, 0.09);
      for (let i = 0; i < 3; i++) square(x - w * 0.36 + i * w * 0.36, h, w * 0.22, 0.28, T.slab, 0.09);
      square(x, h * 0.6, 0.24, 0.5, L.ink, 0.11);
    }
    square(0, 0, 0.9, 1.4, L.ink, 0.12);
    round(0.1, 4, 0.34, T.cream, 0.08);
  }
  // Its frame, and the back.
  for (const s of [-1, 1]) f.box(s * (hw - 0.06), 0, 0, 0.12, high, 0.22, T.limewood);
  for (const y of [0, high / 2, high - 0.12]) f.box(0, y, -0.1, hw * 2, 0.12, 0.08, T.limewood);
  f.bar([-hw + 0.1, 0.1, -0.1], [hw - 0.1, high / 2, -0.1], 0.05, T.limewood, 4);
}
/** The door in the wall of the wings: a flat with a wood painted on it, seen from behind. */
export function wingDoor(m: PaintMesh): void {
  m.box(0, 0, 0, 3.4, 7.4, 0.3, tint(T.paper, 0.78), "");
  for (const s of [-1, 1]) for (const y of [0, 3.6, 7.2]) m.box(0, y, s * 0.18, 3.4, 0.16, 0.1, T.limewood, "");
  for (const s of [-1, 1]) m.bar([-1.6, 0.2, s * 0.2], [1.6, 3.6, s * 0.2], 0.06, T.limewood, 4);
}
/** An iron ball. */
export function ball(m: PaintMesh): void {
  orb(m, 0, 0, 0, BALL.r, tint(L.iron, 0.9), 14);
  m.lathe(0, -0.09, 0, [[BALL.r * 0.99, 0], [BALL.r * 1.02, 0.03], [BALL.r * 1.02, 0.15], [BALL.r * 0.99, 0.18]], L.steel, 16);
  for (const s of [-1, 1]) orb(m, 0, s * BALL.r * 0.93, 0, 0.17, L.ink, 7);
}

export function buildCellar(site: Site): void {
  for (const put of [cellar, machines, ramp, behind]) put(site);
}
