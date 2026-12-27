import { BRIDGE, PAINT, PLATE, RIBS, RIM, SCALE, stairAt, TOP, TRUMPETS, TURRET } from "../../../src/levels/places/opera-above";
import type { PaintMesh, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { arch, around, fine, frameAt, L, light, mask, orb, type Site, tint } from "./opera-kit";
import { curl, hangLamp, lay, railing, spot, sweep } from "./opera-ground";
import { pipe } from "./opera-organ";

/** The third detour as it stands still: the inside of the organ, the rim of the dome, the paint bridge and the gallery of the ropes. */

const { sin, cos, PI } = Math;
const DEG = PI / 180;

function turret(site: Site): void {
  const { mesh: m } = site;
  lay(site, "organ-door", { looks: [tint(L.violet, 0.9), tint(L.plum, 1.3)], each: 0.7, thick: 0.6 });
  lay(site, "turret", { looks: [tint(L.oak, 1), tint(L.oak, 0.86)], nose: L.brass, each: 0.7, thick: 0.45 });
  // Pipes stand around the middle, lower and higher like a scale, and a crown of small ones over them.
  m.lathe(TURRET.x, 4, TURRET.z, [[3.5, 0], [3.5, 17]], tint(L.ink, 1.1), 20);
  around(17, (a, i) => pipe(m, TURRET.x + sin(a) * 3.72, 4.8, TURRET.z + cos(a) * 3.72, 12.4 + 2.4 * sin(i * 0.74), 0.62, a, i % 3 ? L.silver : tint(L.brass, 1.05)));
  // A dark bottom far below, and tall brass-bound ribs up the outer wall.
  m.lathe(TURRET.x, 4.2, TURRET.z, [[10.1, 0], [0, 0.02]], tint(L.ink, 1.1), 22);
  for (let i = 0; i < 18; i++) {
    const a = (-10 + i * 14.4) * DEG;
    const f = frameAt(m, TURRET.x + sin(a) * 9.5, 4.6, TURRET.z + cos(a) * 9.5, a + PI);
    f.box(0, 0, 0, 0.36, 16.2, 0.3, tint(L.plum, 1.25), { bevel: 0.05 });
    for (const y of [2.6, 6.8, 11, 15]) f.box(0, y, 0.02, 0.5, 0.3, 0.36, L.brass, { bevel: 0.05 });
    if (i % 3 === 1) orb(m, ...f.at(0, 4.7, 0.3), 0.14, L.lamp, 6);
  }
  // Collars of brass on the outer wall, where the mouths come through: each has a number of steps under it.
  for (const deg of SCALE.degs) {
    const a = deg * DEG;
    const y = stairAt(deg);
    const f = frameAt(m, TURRET.x + sin(a) * 9.5, y + 1.15, TURRET.z + cos(a) * 9.5, a + PI);
    m.wire(Array.from({ length: 17 }, (_, i) => f.at(0.84 * sin((i * PI) / 8), 0.84 * cos((i * PI) / 8), 0.05)), 0.12, L.gilt, 6);
    spot(f, 0, 0, 0.03, 0.8, tint(L.ink, 0.6), 14);
    light(site, ...f.at(0, 1.5, 1.4), "#d9bcff", 1.2, 6.5);
  }
  for (const [r, look] of [[TURRET.r1 - 0.12, L.brass]] as const) m.wire(sweep(TURRET, r, 342, 616, 33, 6, 17.5), 0.055, look, 6);
  // Seen from the door: a tall window of light between the pipes, and the first mouth beneath it.
  for (const s of [-1, 1]) {
    const g = frameAt(m, 36.5 + s * 2.5, 5, 338.4, (-s * PI) / 2);
    orb(m, ...g.at(0, 2.7, 0.3), 0.18, L.lamp, 8);
    g.bar([0, 2.4, 0], [0, 2.6, 0.3], 0.05, L.brass, 5);
  }
  light(site, 36.5, 7.6, 337.6, "#e2c0ff", 1.6, 8);
  light(site, 38, 9.4, 330, "#ffd49a", 1.5, 9);
  light(site, 35, TOP + 2.4, 321.4, "#c5d4ff", 1.5, 9);
}

/** An angel of plaster, or one of paint. Its trumpet looks inwards. */
function angel(m: PaintMesh, deg: number, r: number, y: number, blows: boolean, kind: number): void {
  const a = deg * DEG;
  const f = frameAt(m, RIM.x + sin(a) * r, y, RIM.z + cos(a) * r, a + PI);
  const k = blows ? 1.25 : 1;
  const body = blows ? fine(L.ivory) : fine([tint(L.blush, 0.92), tint(L.sky, 0.95), tint(L.rose, 1.02)][kind % 3]!);
  m.lathe(...f.at(0, -0.4 * k, -0.2), [[0.1, 0], [0.62 * k, 0.5 * k], [0.36 * k, 1.5 * k], [0.42 * k, 1.9 * k], [0.12 * k, 2.15 * k], [0.24 * k, 2.4 * k], [0.21 * k, 2.68 * k], [0, 2.8 * k]], body, 9);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) f.sheet([[s * 0.2, (1.8 - i * 0.12) * k, -0.42], [s * 0.2, (1.55 - i * 0.14) * k, -0.42], [s * (2.0 - i * 0.24) * k, (1.9 - i * 0.44) * k, -0.62], [s * (1.8 - i * 0.2) * k, (2.7 - i * 0.44) * k, -0.62]], [0, 0, 1], i % 2 ? L.gilt : body);
  mask(m, f, 0, 2.42 * k, 0.06, kind, 0.72 * k);
  m.wire(Array.from({ length: 13 }, (_, i) => f.at(0.42 * k * sin((i * PI) / 6), (2.9 + 0.14 * cos((i * PI) / 6)) * k, -0.2 + 0.2 * cos((i * PI) / 6))), 0.045, { ...L.gilt, glow: 0.6 }, 5);
  if (!blows) return;
  // The trumpet: its bell is where the breath begins.
  for (const s of [-1, 1]) f.bar([s * 0.36, 1.8 * k, 0], [s * 0.1, 1.5 * k, 0.75], 0.1, body, 6);
  const rows = [[0.3, 0.07], [0.9, 0.09], [1.4, 0.16], [1.75, 0.34], [1.95, 0.66]] as const;
  const n = 14;
  const p = (row: number, i: number, q = 1): Vec3 => f.at(rows[row]![1] * q * sin((i * 2 * PI) / n), 2.2 * k - rows[row]![0] * 0.52 + rows[row]![1] * q * cos((i * 2 * PI) / n), rows[row]![0]);
  const [out, inner] = [{ ...L.gilt, id: m.freshId() }, { ...tint(L.bronze, 0.6), id: m.freshId() }];
  for (let i = 0; i < n; i++) for (let row = 0; row < 4; row++) {
    m.quad(p(row, i), p(row, i + 1), p(row + 1, i + 1), p(row + 1, i), out);
    m.quad(p(row, i + 1, 0.94), p(row, i, 0.94), p(row + 1, i, 0.94), p(row + 1, i + 1, 0.94), inner);
  }
  for (let i = 0; i < n; i++) m.bar(p(4, i), p(4, i + 1), 0.05, L.gilt, 5);
}
function dome(site: Site): void {
  const { mesh: m } = site;
  lay(site, "rim", { looks: [tint(L.navy, 1.25), tint(L.blue, 0.92), tint(L.navy, 1.45)], each: 1.6, across: 1.5, thick: 0.7, under: tint(L.plum, 1.2) });
  // Stars let into the floor, a rail on the side of the abyss, a low wall with a gilt edge outside.
  for (let i = 0; i < 40; i++) {
    const [d, r] = [90 + i * 5.1, 20.8 + ((i * 1.9) % 4)];
    const [x, , z] = sweep(RIM, r, d, d, 1, 0)[0]!;
    const g = 0.16 + (i % 3) * 0.06;
    for (const [dx, dz] of [[1, 0.24], [0.24, 1]] as const) m.quad([x - g * dx, TOP + 0.016, z], [x, TOP + 0.016, z + g * dz], [x + g * dx, TOP + 0.016, z], [x, TOP + 0.016, z - g * dz], L.gilt, [0, 1, 0]);
  }
  railing(m, sweep(RIM, RIM.r0 + 0.15, 92, 286, 36, TOP), { post: L.brass, each: 1.9 });
  for (const h of [0, 0.62]) m.wire(sweep(RIM, RIM.r1 - 0.05, 98, 296, 40, TOP + h), h ? 0.12 : 0.3, h ? L.gilt : tint(L.violet, 1.1), 6);
  for (const d of RIBS) {
    // Over each rib its golden arm climbs inwards, up to where the dome once closed.
    const a = d * DEG;
    m.wire(Array.from({ length: 9 }, (_, i): Vec3 => {
      const [r, y] = [24.6 - 15 * (i / 8) ** 1.4, TOP + 4.4 + 6.4 * sin((i / 8) * PI * 0.5)];
      return [RIM.x + sin(a) * r, y, RIM.z + cos(a) * r];
    }), 0.24, L.gilt, 6);
    light(site, RIM.x + sin(a) * 22, TOP + 2.7, RIM.z + cos(a) * 22, d > 180 && d < 220 ? "#ffd9a2" : "#bcd0ff", 1.35, 8.5);
  }
  TRUMPETS.forEach((deg, i) => angel(m, deg, 27.2, TOP, true, i));
  for (const [i, deg] of [104, 128, 156, 168, 226, 236, 254, 266, 278].entries()) angel(m, deg, 26.4, TOP - 0.2, false, i);
  // The great star-lamp over the south of the rim: what he sees first, and walks towards.
  const [sx, , sz] = sweep(RIM, 22.5, 192, 192, 1, 0)[0]!;
  const star = frameAt(m, sx, TOP + 8.4, sz, 12 * DEG);
  for (const g of [star, frameAt(m, sx, TOP + 8.4, sz, 12 * DEG + PI)]) around(8, (a, i) => g.sheet([[0.5 * sin(a - 0.4), 0.5 * cos(a - 0.4), 0.1], [0.5 * sin(a + 0.4), 0.5 * cos(a + 0.4), 0.1], [(i % 2 ? 1.5 : 2.4) * sin(a), (i % 2 ? 1.5 : 2.4) * cos(a), 0], [0, 0, 0.24]], [0, 0, 1], { ...L.lamp, glow: 1.4 }));
  m.bar([sx, TOP + 10.6, sz], [sx, TOP + 20, sz], 0.05, L.brass, 4);
  light(site, sx, TOP + 5.4, sz, "#ffe0a0", 1.8, 12);
}

function flies(site: Site): void {
  const { mesh: m, next } = site;
  lay(site, "paint", { looks: [tint(L.pine, 0.82), tint(L.pine, 0.72), tint(L.oak, 0.94)], each: 0.4 });
  // Paint has dripped here for a hundred years; pots, brushes, and the frame from which the cloths hang.
  const tones = [L.scarlet, L.teal, L.sky, L.moss, L.violet, L.gilt, L.ivory];
  for (let i = 0; i < 46; i++) {
    const [x, z, r] = [PAINT.x - 5.2 + next() * 10.4, PAINT.z - 8.2 + next() * 16.4, 0.08 + next() * 0.2];
    m.lathe(x, TOP, z, [[r, 0.012 + i * 0.0002], [0, 0.014 + i * 0.0002]], fine(tones[i % 7]!), 7);
  }
  for (let i = 0; i < 9; i++) {
    const [x, z] = [-23.1 + (i % 2) * 0.34, 331 + i * 0.42];
    m.lathe(x, TOP, z, [[0.13, 0], [0.16, 0.26], [0.13, 0.26], [0.12, 0.22], [0, 0.22]], L.iron, 8);
    m.lathe(x, TOP + 0.21, z, [[0.12, 0], [0, 0.01]], tones[i % 7]!, 8);
  }
  for (const x of [PAINT.x - 5.35, PAINT.x + 5.35]) for (const z of [330, 338, 346]) m.box(x, TOP, z, 0.2, 7.4, 0.2, L.char);
  for (const x of [PAINT.x - 5.35, PAINT.x + 5.35]) m.box(x, TOP + 7.4, 338, 0.24, 0.3, 17, L.char, "");
  for (const z of [330, 334.4, 338.2, 342, 346]) m.box(PAINT.x, TOP + 7.2, z, 11, 0.24, 0.24, L.char, "");
  railing(m, [[-23.4, TOP, 346.5], [-12.6, TOP, 346.5], [-12.6, TOP, 344]], { post: L.walnut, rail: L.rope });
  railing(m, [[-12.6, TOP, 340], [-12.6, TOP, 329.8]], { post: L.walnut, rail: L.rope });
  railing(m, [[-23.4, TOP, 330], [-23.4, TOP, 346.5]], { post: L.walnut, rail: L.rope });
  for (const [x, z] of [[-20.8, 332], [-15.2, 335.6], [-20.8, 340], [-15.4, 344.6]] as const) hangLamp(site, x, TOP + 4.6, z, TOP + 7.2, "#ffc58a", 1.4, 8.5);
  // On the end wall, seen from the rim: the sky as it is let down on ropes, half finished.
  const sky = frameAt(m, PAINT.x, TOP + 0.4, 347, PI);
  sky.box(0, 0, -0.1, 11, 6.6, 0.1, tint(L.navy, 1.15));
  for (const [x, y, r, look, way] of [[-3, 4, 1.6, L.sky, 1], [1.4, 3, 1.9, L.lilac, -1], [4, 5, 1, L.sky, 1]] as const) curl(sky, x, y, 0, r, look, 0.22, 1.8, way);
  spot(sky, 3.4, 2, 0.02, 0.8, { ...L.lamp, glow: 0.8 }, 16);
  for (let i = 0; i < 14; i++) spot(sky, -5 + next() * 10, 0.6 + next() * 5.6, 0.03, 0.07 + next() * 0.08, L.lamp, 6);

  // The posts of the bridge of ropes, and the gallery on its other side.
  for (const x of [-12.7, 12.8]) {
    for (const s of [-1, 1]) {
      m.box(x, TOP - 0.4, BRIDGE.z + s * 1.95, 0.3, 3.4, 0.3, L.walnut);
      orb(m, x, TOP + 3.2, BRIDGE.z + s * 1.95, 0.2, L.lamp, 8);
    }
    light(site, x + Math.sign(-x), TOP + 2.8, BRIDGE.z, "#ffcf8e", 1.35, 7.5);
  }
  lay(site, "gallery", { looks: [tint(L.oak, 0.95), tint(L.oak, 0.82)], each: 0.4, thick: 0.3 });
  railing(m, [[12.7, TOP, 344.4], [12.7, TOP, 346], [19.3, TOP, 346], [19.3, TOP, 332.4]], { post: L.iron, rail: L.rope });
  railing(m, [[12.7, TOP, 339.8], [12.7, TOP, 330.1], [19.2, TOP, 330.1]], { post: L.iron, rail: L.rope });
  // Rope upon rope along the pin rail, and the wheels over the plate; the golden tassels of the great curtain show where it hangs.
  for (let i = 0; i < 16; i++) m.bar([19.35, TOP + 1.05, 333 + i * 0.8], [19.6 + (i % 3) * 0.3, TOP + 9, 333 + i * 0.8], 0.03, L.rope, 3);
  for (const s of [-1, 1]) for (const t of [-1, 1]) m.box(PLATE.x + s * 3.05, 0, PLATE.z + t * 3.4, 0.16, TOP + 7.6, 0.16, L.iron, "");
  for (const t of [-1, 1]) {
    m.box(PLATE.x, TOP + 7.4, PLATE.z + t * 3.4, 6.4, 0.3, 0.3, L.iron, "");
    m.wire(Array.from({ length: 17 }, (_, i): Vec3 => [PLATE.x + 0.7 * sin((i * PI) / 8), TOP + 6.9 + 0.7 * cos((i * PI) / 8), PLATE.z + t * 3.1]), 0.09, L.brass, 6);
  }
  const gold = frameAt(m, 21.7, TOP, 330, -PI / 2);
  arch(gold, 0, 3.2, 3.6, 0, 0.12, L.gilt, 10, 0.9);
  for (const s of [-1, 1]) gold.box(s * 1.8, 0, 0, 0.18, 3.2, 0.18, L.gilt);
  light(site, 22, TOP + 2.8, 330, "#ffc25e", 1.9, 8);
  for (const [x, z] of [[16, 343], [16, 335]] as const) hangLamp(site, x, TOP + 3.4, z, TOP + 9, "#b9ccff", 1.3, 8);
  for (const y of [13, 8.4, 3.6]) light(site, PLATE.x - 1, y, PLATE.z, y > 9 ? "#ffcf92" : "#c3b2ff", 1.3, 8);
}

export function buildAbove(site: Site): void {
  turret(site);
  dome(site);
  flies(site);
}
