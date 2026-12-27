import { CHART_DESK, DOME, DRAIN, NEEDLES, OPERATING, PIT, PLUNGE, POOL_FLOOR, SHELVES, STONE_TUBS, THEATRE, TILES, TUBS, WRONG_COTS, WRONG_HOODS } from "../../../src/levels/places/shuttered-bath";
import { Y } from "../../../src/levels/places/shuttered-plan";
import { hex, type Look, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { chair, coat, hat } from "./shuttered-doors";
import { drape, EMBER, face, fine, type Frame, frameAt, GOLD, knob, mixTone, rail, ROOM, scale, sconce, type Site, Skin, throwLight, TONE, vary } from "./shuttered-kit";
import { patch } from "./shuttered-landmarks";
import { letters, portrait, runner } from "./shuttered-rooms";
import { disc, hoop, numerals, planeOf, stroke } from "./stairwell-kit";

/** Night 2, round the north and the west: what stands in the theatre, the baths, the wrong ward and the dome. */

const { PI, sin, cos } = Math;
const [N, E, S, W] = [0, PI / 2, PI, -PI / 2];
const y = Y.ward;
const at = (site: Site, x: number, z: number, turn: number, power = 1, radius = 10, low: number = y): void => sconce(site, x, low + 2.05, z, turn, { power, radius });
const plane = (f: Frame, x: number, up: number, out: number): ReturnType<typeof planeOf> => planeOf(f.at(x, up, out), f.way(1, 0, 0), f.way(0, 1, 0));

/** A round floor in rings of tiles. */
export function roundFloor({ mesh, next }: Site, x: number, low: number, z: number, r: number, one: Rgb, two: Rgb, rings: number): void {
  const flat = planeOf([x, low, z], [1, 0, 0], [0, 0, -1]);
  for (let k = 0; k < rings; k++) {
    const [r0, r1] = [(r * k) / rings, (r * (k + 1)) / rings];
    const n = Math.max(6, Math.round((r1 * PI * 2) / 1.5));
    for (let i = 0; i < n; i++) disc(mesh, flat, r0, r1, 0, { color: vary(next, (i + k) % 2 ? one : two, 0.08), skin: Skin.stone, id: 61 + ((i + k) % 2) }, 4, (i / n) * PI * 2, ((i + 1) / n) * PI * 2);
  }
}

/** The Vestibule as it was at his first step, and wet footprints that go in and do not come back. */
function vestibuleAgain(site: Site): void {
  const { mesh, next } = site;
  const e = frameAt(mesh, -30.05, y, 36, W);
  e.box(0, 0, 0.03, 3.4, 4.1, 0.04, fine(hex("#fff6dc"), { glow: 1.6 }));
  for (let i = 0; i < 8; i++) e.box(0, 0.05 + i * 0.52, 0.12, 3.7, 0.42, 0.07, { color: vary(next, TONE.woodLit, 0.2), skin: Skin.wood }, { tilt: (next() - 0.5) * 0.09, bevel: 0.02 });
  for (const s of [-1, 1]) e.box(s * 1.85, 0, 0.08, 0.3, 4.3, 0.2, fine(TONE.wood), { bevel: 0.03 });
  throwLight(site, e.at(0, 2.2, 1.6), "#fff0cc", 1.7, 13, 5);
  patch(site, -30.1, y, 36, W, 3.2, 0.3, 5.2, 7, hex("#fff0cc"));
  for (let i = 0; i < 24; i++) {
    const [x, z] = [-33 + (i % 2 ? 0.17 : -0.17) + sin(i * 0.4) * 0.3, 28 + i * 0.86];
    for (const [d, w, l] of [[0, 0.13, 0.17], [-0.16, 0.11, 0.1]] as const) mesh.turnedBox(x, y + 0.005, z + d, w, 0.006, l, i % 2 ? 0.12 : -0.12, { color: hex("#1f3040") });
  }
  const wall = frameAt(mesh, -35.95, y, 0, E);
  for (const z of [30, 34.4, 38.8, 43]) portrait(site, wall, -z, 1.75, 0.95);
  for (const [x, z, turn, power] of [[-35.95, 32.2, E, 1.2], [-35.95, 41, E, 1.2], [-45.95, 51, E, 1.1], [-38, 56.95, S, 1.1], [-28, 45.05, N, 1.1]] as const) at(site, x, z, turn, power, 11);
  // A hat stand with one hat on it, and it is his.
  const h = frameAt(mesh, -43.4, y, 48, 0);
  h.bar([0, 0, 0], [0, 2.1, 0], 0.05, fine(TONE.wood), 7);
  for (let i = 0; i < 5; i++) h.bar([0, 1.85, 0], [sin(i * 1.26) * 0.4, 2.15, cos(i * 1.26) * 0.4], 0.025, fine(TONE.brass), 5);
  hat(site, ...h.at(0, 2.12, 0), 0);
  mesh.standsAt(-43.4, 48, 0.4, 0.4, 0.4, 0.5);
  letters(site, -40, y, 53, 14, 1.6);
}

/** A gallery in red: the lamp of the courtyard shines up from below, and there is no other. */
function northGallery(site: Site): void {
  const { mesh } = site;
  rail(mesh, [-11, y, 51.94], [11, y, 51.94]);
  for (let x = -9; x <= 9; x += 6) {
    throwLight(site, [x, y + 1.2, 52.2], "#ff5a3a", 1.5, 11, 5);
    const flat = planeOf([x, y + ROOM - 0.27, 54.6], [1, 0, 0], [0, 0, 1]);
    for (let k = 0; k < 4; k++) disc(mesh, { ...flat, n: [0, -1, 0] }, k * 0.55, (k + 1) * 0.55, 0.01 + k * 0.002, { color: scale(hex("#ff5a34"), 0.75 - k * 0.14), glow: 0.5 - k * 0.1 }, 18);
  }
  at(site, -20, 58.45, S, 0.9, 9);
  at(site, 13.95, 55, W, 0.8, 8);
  // Opera chairs, so that one can wait for something to happen down there.
  for (const x of [-7.6, -6.6, -5.6, 5.2, 6.2, 7.2]) chair(site, frameAt(mesh, x, y, 53.4, S));
  runner(mesh, [-24, y, 55.6], [12, y, 55.6], 1.9, hex("#7a1c22"));
}

/** Somebody who sits: a coat, a grey face without anything in it, a hat, and an amber ticket. */
function sits({ mesh, next }: Site, f: Frame, i: number): void {
  const stony = vary(next, [hex("#7f8794"), hex("#6c7480"), hex("#8d8f92")][i % 3]!, 0.12);
  const [bx, by, bz] = f.at(0, 0, 0);
  mesh.lathe(bx, by, bz, [[0.34, 0], [0.31, 0.3], [0.27, 0.62], [0.13, 0.78], [0, 0.78]], { color: stony, skin: Skin.stone }, 8);
  mesh.lathe(bx, by + 0.76, bz, [[0.07, 0], [0.13, 0.08], [0.145, 0.2], [0.1, 0.32], [0, 0.34]], { color: scale(stony, 1.25), skin: Skin.stone }, 8);
  f.box(0, 0.05, 0.34, 0.5, 0.17, 0.42, { color: scale(stony, 0.85), skin: Skin.stone });
  if (i % 3 !== 1) mesh.lathe(bx, by + 1.0, bz, [[0.27, 0], [0.26, 0.025], [0.15, 0.03], [0.14, 0.17], [0, 0.18]], fine(scale(stony, 0.6)), 9);
  f.box(0.1, 0.42, 0.29, 0.1, 0.14, 0.02, fine(hex("#d8902c"), { glow: 0.5 }));
}

/** Four rings of benches round a pit, and every seat is taken. */
function theatre(site: Site): void {
  const { mesh, next } = site;
  const { x: cx, z: cz, r } = THEATRE;
  roundFloor(site, cx, PIT, cz, r + 0.5, hex("#c9cfcf"), hex("#8fa0a6"), 7);
  const wood = hex("#54382a");
  const n = 60;
  const P = (a: number, k: number, up: number): Vec3 => [cx + sin(a) * k, PIT + up, cz + cos(a) * k];
  const isFree = (a: number, k: number): boolean => {
    const [x, , z] = P(a, k, 0);
    return !(Math.abs(x) < 3.1 && z < cz) && !(x > 8 && Math.abs(z - cz) < 3.1) && z < 85.5 && z > 59.2 && x < 18.4;
  };
  let who = 0;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * PI * 2, ((i + 1) / n) * PI * 2];
    const mid = (a + b) / 2;
    const face2 = (k0: number, u0: number, k1: number, u1: number, towards: Vec3, look: Look): void => face(mesh, [P(a, k0, u0), P(b, k0, u0), P(b, k1, u1), P(a, k1, u1)], towards, look);
    const inward: Vec3 = [-sin(mid), 0, -cos(mid)];
    if (!isFree(mid, r + 0.4)) continue;
    // The parapet, with a rail of brass on it.
    face2(r - 0.02, 0, r - 0.02, 1.12, inward, { color: vary(next, wood, 0.12), skin: Skin.wood, id: 41 + (i % 2) });
    face2(r - 0.1, 1.12, r + 0.3, 1.12, [0, 1, 0], { color: scale(wood, 1.7), skin: Skin.wood, id: 43 });
    mesh.bar(P(a, r - 0.02, 1.3), P(b, r - 0.02, 1.3), 0.04, fine(TONE.brass), 5);
    for (let row = 0; row < 4; row++) {
      const [k0, k1, up] = [r + 0.25 + row * 0.98, r + 1.23 + row * 0.98, 0.85 + row * 0.92];
      if (!isFree(mid, k1)) {
        face2(k0 + 0.02, up - 0.9, k0 + 0.02, ROOM + 2.4, inward, { color: vary(next, hex("#22303f"), 0.1), skin: Skin.plaster, id: 17 });
        break;
      }
      face2(k0, up, k1, up, [0, 1, 0], { color: vary(next, wood, 0.15), skin: Skin.wood, id: 44 + (i % 2) });
      face2(k1, up, k1, up + 0.92, inward, { color: vary(next, scale(wood, 0.8), 0.12), skin: Skin.wood, id: 46 });
      face2(k0 + 0.42, up + 0.42, k0 + 0.8, up + 0.42, [0, 1, 0], { color: scale(wood, 1.5), skin: Skin.wood, id: 47 });
      face2(k0 + 0.42, up, k0 + 0.42, up + 0.42, inward, { color: scale(wood, 0.6), skin: Skin.wood, id: 48 });
      if ((i + row) % 2 === 0 && isFree(mid, k1 + 0.2)) sits(site, frameAt(mesh, ...P(mid, k0 + 0.58, up + 0.42), mid + PI), who++);
      if (row === 3) face2(k1, up + 0.9, k1, ROOM + 2.4, inward, { color: vary(next, hex("#22303f"), 0.1), skin: Skin.plaster, id: 17 });
    }
  }
  // Ribs of a dome, far above, and ink between them.
  const high = ROOM + 2.4;
  disc(mesh, { ...planeOf([cx, PIT + high, cz], [1, 0, 0], [0, 0, 1]), n: [0, -1, 0] }, 0, 15.8, 0, { color: hex("#0f1c30"), skin: Skin.plaster, id: 17 }, 40);
  for (let i = 0; i < 12; i++) mesh.bar(P((i / 12) * PI * 2, 0.8, high - 0.1), P((i / 12) * PI * 2, 13, high - 0.25), 0.09, fine(hex("#2c4258")), 4);
  // The table: iron, straps that hang open, a wheel to tilt it, and a drain under it.
  const o = OPERATING;
  const t = frameAt(mesh, o.x, PIT, o.z, 0);
  t.box(0, 0.76, 0, 1.0, 0.12, 2.5, fine(hex("#aebcc2")), { bevel: 0.03 });
  t.box(0, 0, 0, 0.45, 0.76, 0.6, fine(TONE.ironLit), { bevel: 0.03 });
  t.box(0, 0.88, 0.95, 0.6, 0.12, 0.42, fine(TONE.linen), { bevel: 0.04 });
  for (const z of [-0.8, -0.1, 0.5]) for (const s of [-1, 1]) {
    t.box(s * 0.53, 0.3, z, 0.03, 0.55, 0.13, fine(hex("#6a4028")));
    t.box(s * 0.545, 0.34, z, 0.03, 0.08, 0.16, fine(TONE.brass));
  }
  mesh.standsAt(o.x, o.z, 0.55, 1.25, 0.5, 0.5);
  for (const [dx, dz, turn] of [[-2.2, 0.6, 0.4], [2.1, -1, -0.5]] as const) {
    const g = frameAt(mesh, cx + dx, PIT, cz + dz, turn);
    g.box(0, 0.78, 0, 0.8, 0.04, 0.45, fine(hex("#c4d0d4")));
    for (const a of [-0.36, 0.36]) for (const b of [-0.18, 0.18]) g.bar([a, 0, b], [a, 0.78, b], 0.015, fine(TONE.ironLit), 4);
    for (let i = 0; i < 7; i++) g.box(-0.3 + i * 0.1, 0.82, 0, 0.025, 0.012, 0.2 + next() * 0.12, fine(hex("#e6f0f4"), { glow: 0.3 }));
  }
  for (const a of [0.75, 1.0, 2.2, -0.9, -1.6, -2.3, 2.5]) throwLight(site, P(a, 12.2, 2.4), "#9cc4e8", 0.95, 10, 5);
  throwLight(site, [cx, PIT + 3.4, cz], "#cfe6f4", 1.6, 13, 6);
  // The way on: a pale passage.
  throwLight(site, [13.4, PIT + 2.6, 73.5], "#e6e08a", 1.9, 11, 5);
  throwLight(site, [18, y + 2.4, 73.5], "#e6e08a", 1.3, 8, 5);
}

/** Yellow-green light through a thousand glasses. */
function jars(site: Site): void {
  const { mesh, next } = site;
  const tones = [hex("#c8d85a"), hex("#e0b84a"), hex("#8fc87a"), hex("#d8e09a")];
  const jar = (f: Frame, x: number, up: number, z: number, h: number, r: number, i: number, empty = false): void => {
    mesh.lathe(...f.at(x, up, z), [[r, 0], [r, h * 0.8], [r * 0.7, h * 0.92], [0, h * 0.92]], fine(empty ? hex("#dfeeee") : vary(next, tones[i % 4]!, 0.12), { glow: empty ? 0.35 : 0.85 }), 8);
    mesh.lathe(...f.at(x, up + h * 0.9, z), [[r * 0.8, 0], [r * 0.8, h * 0.1], [0, h * 0.13]], fine(TONE.wood), 8);
    if (!empty) knob(mesh, f.at(x + (next() - 0.5) * r * 0.5, up + h * 0.42, z + r * 0.75), r * 0.42, { color: vary(next, hex("#7a6a5a"), 0.3) }, 6);
  };
  const shelf = (f: Frame, wide: number, deep: number, rows: number, both: boolean): void => {
    for (const s of [-1, 0, 1]) f.box(s * (wide / 2), 0, 0, 0.09, rows * 0.72 + 0.35, deep, fine(TONE.wood));
    for (let r = 0; r <= rows; r++) {
      f.box(0, 0.18 + r * 0.72, 0, wide, 0.05, deep, fine(TONE.woodLit));
      if (r < rows) for (let i = 0; i < wide / 0.42; i++) for (const side of both ? [-1, 1] : [1]) if (next() < 0.86) jar(f, -wide / 2 + 0.24 + i * 0.42, 0.23 + r * 0.72, side * deep * 0.24, 0.42 + next() * 0.17, 0.13 + next() * 0.05, i + r);
    }
  };
  for (const { x, z, hw, hd } of SHELVES) {
    shelf(frameAt(mesh, x, y, z, hw > hd ? 0 : PI / 2), Math.max(hw, hd) * 2, Math.min(hw, hd) * 2, 3, true);
    mesh.standsAt(x, z, hw, hd, 0.5, 0.5);
  }
  for (const [x, z, turn, wide] of [[41.8, 72, W, 16], [30, 62.2, N, 20], [25, 83.8, S, 10]] as const) shelf(frameAt(mesh, x, y, z, turn), wide, 0.34, 4, false);
  // The one in the middle is as large as a carriage, and something in it leans on the glass.
  const [bx, bz] = [32.6, 79.6];
  mesh.lathe(bx, y, bz, [[1.5, 0], [1.5, 0.3], [1.3, 0.42], [1.3, 0.5]], fine(TONE.brass), 24);
  mesh.lathe(bx, y + 0.5, bz, [[1.22, 0], [1.26, 0.2], [1.26, 2.4], [1.0, 2.8], [0, 2.9]], fine(hex("#d2d850"), { glow: 0.95 }), 24);
  for (let i = 0; i < 6; i++) mesh.bar([bx + sin(i * 1.047) * 1.3, y + 0.5, bz + cos(i * 1.047) * 1.3], [bx + sin(i * 1.047) * 1.3, y + 3.0, bz + cos(i * 1.047) * 1.3], 0.05, fine(TONE.brass), 5);
  mesh.lathe(bx, y + 3.3, bz, [[1.1, 0], [1.1, 0.2], [0.4, 0.5], [0.4, 1.1], [0, 1.1]], fine(TONE.brass), 24);
  for (const s of [-1, 1]) {
    const f = frameAt(mesh, bx, y, bz, S + s * 0.28);
    f.box(0, 2.1, 1.26, 0.2, 0.24, 0.02, { color: hex("#5c5434") });
    for (let i = 0; i < 4; i++) f.box(-0.09 + i * 0.06, 2.32, 1.26, 0.04, 0.24 - Math.abs(i - 1.5) * 0.04, 0.02, { color: hex("#5c5434") });
  }
  throwLight(site, [bx, y + 2, bz - 2], "#e4e85a", 1.9, 13, 5);
  // Three clean ones on a table of their own, and a tape measure.
  const t = frameAt(mesh, 24.4, y, 69, 0.3);
  t.box(0, 0.8, 0, 2.2, 0.07, 0.9, fine(TONE.woodLit), { bevel: 0.02 });
  for (const a of [-1, 1]) for (const b of [-0.35, 0.35]) t.box(a, 0, b, 0.09, 0.8, 0.09, fine(TONE.wood));
  for (const [i, x] of [-0.7, -0.1, 0.5].entries()) jar(t, x, 0.87, 0, 0.62, 0.2, i, true);
  mesh.wire([[0.75, 0.2], [0.95, 0.3], [0.9, 0.05], [1.05, -0.1]].map(([a, b]) => t.at(a!, 0.89, b!)), 0.02, fine(GOLD), 3);
  mesh.standsAt(24.4, 69, 1.1, 0.5, 0.4, 0.5, 0.3);
  for (const [x, z] of [[25, 66], [35, 67], [24, 76], [37, 82]] as const) throwLight(site, [x, y + 2.6, z], "#dce078", 1.05, 11, 5);
  at(site, 19.05, 66, E, 0.9, 9);
}

/** White tiles, tubs in rows, and a thermometer as high as the wall. */
function tubHall(site: Site): void {
  const { mesh, next } = site;
  for (const { x, z, hw, hd } of TUBS) {
    const f = frameAt(mesh, x, y, z, E);
    const enamel = fine(hex("#eef0ea"), { id: mesh.freshId() });
    f.box(0, 0.14, 0, hd * 2, 0.52, hw * 2, enamel, { bevel: 0.1 });
    f.box(0, 0.62, 0, hd * 2 + 0.12, 0.09, hw * 2 + 0.12, enamel, { bevel: 0.03 });
    for (const s of [-1, 1]) for (const t of [-1, 1]) f.box(s * 0.4, 0, t * 0.85, 0.12, 0.18, 0.12, fine(TONE.brass));
    // Canvas from rim to rim, laced along its sides, with a bulge where somebody lies.
    const cloth = fine(vary(next, hex("#b9a884"), 0.08), { id: mesh.freshId() });
    f.box(0, 0.7, 0.18, 1.06, 0.06, 1.75, cloth, { bevel: 0.03 });
    f.box(0, 0.75, 0.3, 0.6, 0.1, 1.2, cloth, { bevel: 0.05 });
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) f.box(s * 0.53, 0.64, -0.5 + i * 0.24, 0.05, 0.1, 0.03, fine(TONE.mourning));
    mesh.standsAt(x, z, hw, hd, 0.5, 0.5);
  }
  const f = frameAt(mesh, 26, y, 103.95, S);
  f.box(0, 0.4, 0.08, 1.5, 3.9, 0.12, fine(hex("#8a6a3c")), { bevel: 0.05 });
  f.box(0, 0.55, 0.15, 1.2, 3.6, 0.03, fine(hex("#f6f2e2"), { glow: 0.5 }));
  f.box(0, 1.1, 0.19, 0.17, 2.5, 0.05, fine(hex("#ff2f1c"), { glow: 1.6 }));
  knob(mesh, f.at(0, 0.98, 0.24), 0.27, fine(hex("#ff2f1c"), { glow: 1.6 }), 12);
  for (let i = 0; i < 14; i++) f.box(i % 2 ? 0.32 : 0.36, 1.45 + i * 0.18, 0.18, i % 2 ? 0.18 : 0.3, 0.03, 0.01, fine(TONE.soot));
  throwLight(site, f.at(0, 2.4, 1.6), "#ff8a70", 1.4, 10, 5);
  // Strip lights behind frosted glass, and towels that are not white any more.
  for (const [x, z] of [[17, 91], [26, 93.4], [34, 98], [15, 100], [38, 90]] as const) {
    mesh.box(x, y + ROOM - 0.45, z, 2.8, 0.12, 0.7, fine(hex("#f4fff8"), { glow: 1.6 }), "");
    throwLight(site, [x, y + 3.2, z], "#eafff4", 1.55, 12, 5);
  }
  for (const [x, z, turn] of [[12, 86.05, N], [22, 86.05, N], [41.95, 95, W]] as const) {
    const g = frameAt(mesh, x, y, z, turn);
    g.bar([-1.2, 1.7, 0.14], [1.2, 1.7, 0.14], 0.03, fine(TONE.brass), 5);
    for (const a of [-0.8, 0, 0.8]) drape(mesh, frameAt(mesh, ...g.at(a, 0, 0.16), turn), -0.32, 0.32, 1.7, 0.75, { color: vary(next, hex("#d8d4c2"), 0.12) }, { folds: 3, deep: 0.05, next, rows: 2 });
  }
}

/** Deep blue, lit from the water: the way over it is white. */
function coldPlunge(site: Site): void {
  const { mesh, next } = site;
  const { x0, x1, z0, z1 } = PLUNGE;
  for (const [x, z] of TILES) mesh.turnedBox(x, POOL_FLOOR + 0.004, z, 1.7, 0.05, 1.7, next() * 0.4 - 0.2, { color: hex("#eef4f2"), glow: 0.32, skin: Skin.stone, id: 91 });
  // Round lamps under the water line, like the windows of a ship.
  for (const [x, z, turn] of [[-16, z0 + 0.03, N], [-9, z0 + 0.03, N], [-2, z0 + 0.03, N], [-16, z1 - 0.03, S], [-9, z1 - 0.03, S], [-2, z1 - 0.03, S]] as const) {
    const f = frameAt(mesh, x, POOL_FLOOR, z, turn);
    const p = plane(f, 0, 1.15, 0.05);
    disc(mesh, p, 0, 0.62, 0, { color: hex("#7fe0ff"), glow: 1.7 }, 20);
    hoop(mesh, p, 0.6, 0.78, 0, 0.12, fine(TONE.brass), 20, { bevel: 0.02 });
    throwLight(site, f.at(0, 1.2, 1.4), "#58c4ff", 1.7, 11, 5);
  }
  // A mosaic on the long wall: a woman's face as high as the room, asleep, with her hair in waves.
  const f = frameAt(mesh, -9, POOL_FLOOR, z1 - 0.04, S);
  const p = plane(f, 3.6, 3.7, 0.02);
  disc(mesh, p, 0, 1.0, 0, { color: hex("#e8e0c8"), glow: 0.45 }, 24);
  for (const s of [-1, 1]) {
    stroke(mesh, p, s * 0.2, 0.1, s * 0.62, 0.14, 0.07, 0.01, { color: hex("#1d3a5a") });
    for (let i = 0; i < 6; i++) for (let k = 0; k < 7; k++) {
      const [a, b] = [k / 7, (k + 1) / 7];
      const q = (t: number): [number, number] => [s * (0.75 + t * 5.2), 0.8 - i * 0.34 + sin(t * 7 + i * 0.7) * 0.2 - t * 0.5];
      stroke(mesh, p, ...q(a), ...q(b), 0.2, 0.004 + i * 0.001, { color: i % 2 ? hex("#1c8a9c") : hex("#e0b040"), glow: 0.3 });
    }
  }
  stroke(mesh, p, -0.2, -0.45, 0.2, -0.45, 0.07, 0.01, { color: hex("#a04a4a") });
  for (const [x, z] of [[-8, 95], [-15, 93], [0, 98]] as const) throwLight(site, [x, POOL_FLOOR + 3.4, z], "#4a9ae0", 1.1, 13, 5);
  for (const z of [z0 + 0.06, z1 - 0.06]) rail(mesh, [x0 + 0.4, POOL_FLOOR, z], [x1 - 0.4, POOL_FLOOR, z], { look: fine(TONE.brass) });
}

/** Copper pipes in rings across the whole room, and hot light. */
function needleBath(site: Site): void {
  const { mesh, next } = site;
  const copper = fine(hex("#c8743c"), { id: mesh.freshId() });
  for (const { x } of NEEDLES) for (const dx of [-0.45, 0.45]) {
    const n = 28;
    const p = (i: number): Vec3 => {
      const a = (i / n) * PI * 2;
      const sq = Math.max(Math.abs(sin(a)), Math.abs(cos(a))) ** 0.55;
      return [x + dx, y + 2.25 + (cos(a) / sq) * 2.15, 95 + (sin(a) / sq) * 4.7];
    };
    for (let i = 0; i < n; i++) {
      mesh.bar(p(i), p(i + 1), 0.11, { ...copper, color: vary(next, copper.color, 0.1) }, 7);
      if (cos((i / n) * PI * 2) > -0.75) knob(mesh, p(i), 0.17, fine(TONE.brass), 6);
    }
  }
  for (const x of [-27, -32.2, -37.8, -43.4]) {
    at(site, x, 90.05, N, 1.3, 9);
    throwLight(site, [x, y + 2.6, 95], "#ff9c58", 1.15, 10, 5);
  }
}

/** One great round grate, pipes thick as men that come to it from three wheels. */
function greatDrain(site: Site): void {
  const { mesh, next } = site;
  const { x, z } = DRAIN;
  const flat = planeOf([x, y, z], [1, 0, 0], [0, 0, -1]);
  const iron = fine(hex("#33443c"), { id: mesh.freshId() });
  disc(mesh, flat, 0, 2.5, 0.012, { color: hex("#04100c") }, 32);
  hoop(mesh, flat, 2.3, 2.75, 0, 0.09, fine(TONE.brass), 32, { bevel: 0.03 });
  for (const r of [0.6, 1.2, 1.8]) hoop(mesh, flat, r - 0.05, r + 0.05, 0.01, 0.05, iron, 28);
  for (let i = 0; i < 12; i++) stroke(mesh, flat, sin((i / 12) * PI * 2) * 0.3, cos((i / 12) * PI * 2) * 0.3, sin((i / 12) * PI * 2) * 2.35, cos((i / 12) * PI * 2) * 2.35, 0.09, 0.05, iron);
  // Channels run to it, and shine.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2 + 0.2;
    stroke(mesh, flat, sin(a) * 2.8, cos(a) * 2.8, sin(a) * 9.4, cos(a) * 9.4, 0.42, 0.006, { color: hex("#5fd0b0"), glow: 0.4 }, 0.26);
  }
  const pipe = fine(hex("#7c8a54"), { id: mesh.freshId() });
  for (const [px, pz, turn] of [[-50, 103.7, S], [-69.7, 94, E], [-64.6, 83.3, N]] as const) {
    const f = frameAt(mesh, px, y, pz, turn);
    f.box(0, 0.9, 0.0, 1.5, 1.4, 0.24, iron, { bevel: 0.05 });
    f.bar([-0.9, 0, 0.35], [-0.9, ROOM, 0.35], 0.34, pipe, 10);
    f.bar([0.9, 0, 0.35], [0.9, ROOM, 0.35], 0.34, pipe, 10);
    for (const h of [0.6, 2.2, 3.7]) for (const s of [-1, 1]) f.box(s * 0.9, h, 0.35, 0.86, 0.14, 0.86, iron, { bevel: 0.03 });
    f.box(0, 2.6, 0.2, 0.8, 0.8, 0.12, fine(hex("#f0ead0"), { glow: 0.7 }), { bevel: 0.03 });
    f.box(0.08, 2.95, 0.28, 0.4, 0.05, 0.02, fine(EMBER, { glow: 1 }), { tilt: next() - 0.5 });
    throwLight(site, f.at(0, 2.2, 1.6), "#d8f08a", 1.6, 11, 5);
  }
  for (const [a, b] of [[[-69.4, 101], [-47, 101]], [[-69.4, 86.4], [-47, 86.4]]] as const) mesh.bar([a[0], y + 4.0, a[1]], [b[0], y + 4.0, b[1]], 0.3, pipe, 9);
  throwLight(site, [x, y + 0.9, z], "#40e0a8", 1.7, 12, 5);
  site.halos.push({ at: [x, y + 0.3, z], size: 1.4, color: hex("#2f9a78") });
  for (const [lx, lz] of [[-51, 90], [-66, 88], [-64, 100]] as const) throwLight(site, [lx, y + 3, lz], "#8fd0a0", 0.9, 11, 5);
}

/** A cot of iron with straps; `up` stands it on its head under the ceiling. */
function cot({ mesh, next }: Site, x: number, z: number, turn: number, up: boolean): void {
  const s = up ? -1 : 1;
  const base = up ? y + ROOM - 0.27 : y;
  const f = frameAt(mesh, x, base, z, turn);
  const iron = fine(up ? hex("#e8e8dc") : TONE.ironLit, { id: mesh.freshId() });
  const h = (v: number, high: number): number => (up ? -v - high : v);
  f.box(0, h(0.36, 0.1), 0, 0.92, 0.1, 2.0, iron);
  f.box(0, h(0.46, 0.16), 0, 0.84, 0.16, 1.9, fine(vary(next, TONE.linen, 0.08)), { bevel: up ? 0 : 0.04 });
  f.box(0, h(0.6, 0.1), -0.68, 0.62, 0.1, 0.4, fine(TONE.bone));
  for (const a of [-0.44, 0.44]) for (const [b, tall] of [[-0.98, 1.05], [0.98, 0.8]] as const) f.bar([a, 0, b], [a, s * tall, b], 0.03, iron, 5);
  for (const [b, tall] of [[-0.98, 1.05], [0.98, 0.8]] as const) f.bar([-0.44, s * tall, b], [0.44, s * tall, b], 0.03, iron, 5);
}

/** The ward, hung from its ceiling: up there are its tiles, its cots and its lamps that stand up. Down here is the dark of the rafters. */
function wrongWard(site: Site): void {
  const { mesh, next } = site;
  const top = y + ROOM - 0.26;
  for (let i = 0; i < 15; i++) for (let j = 0; j < 31; j++) {
    const [a, b, c, d] = [-68 + i * 1.2, -68 + (i + 1) * 1.2, 45 + j * 1.2258, 45 + (j + 1) * 1.2258];
    face(mesh, [[a, top, c], [b, top, c], [b, top, d], [a, top, d]], [0, -1, 0], { color: vary(next, (i + j) % 2 ? hex("#d4dcd2") : hex("#97a8a4"), 0.08), skin: Skin.stone, glow: 0.16, id: 71 + ((i + j) % 2) });
  }
  // Those below lie along the walls with somebody under the cloth; those above have a white glow about them.
  WRONG_COTS.forEach(({ x, z, hw, hd }, i) => {
    cot(site, x, z, x < -59 ? E : W, false);
    const f = frameAt(mesh, x, y, z, x < -59 ? E : W);
    f.box(0, 0.6, 0.1, 0.5, 0.2, 1.3, fine(vary(next, TONE.linenDark, 0.1)), { bevel: 0.08 });
    f.box(0, 0.62, -0.66, 0.3, 0.24, 0.32, fine(TONE.linenDark), { bevel: 0.1 });
    if (i % 2) for (const zz of [-0.3, 0.4]) f.box(0, 0.8, zz, 0.96, 0.03, 0.09, fine(hex("#6a4028")));
    mesh.standsAt(x, z, hw, hd, 0.5, 0.5);
  });
  for (const z of [50, 55.4, 60.8, 66.2, 71.6, 77]) for (const x of [-62.6, -55.4]) cot(site, x, z, x < -59 ? W : E, true);
  // Lamps that stand on the ceiling, upright.
  for (const z of [52.6, 63.4, 74.2]) {
    mesh.lathe(-59, top - 1.5, z, [[0, 0], [0.42, 0.06], [0.5, 0.2], [0.22, 0.42], [0.05, 0.5], [0.05, 1.5]], fine(hex("#f0ecd8"), { glow: 0.9 }), 14);
    throwLight(site, [-59, top - 1.7, z], "#e8f4ff", 1.9, 13, 5);
    site.halos.push({ at: [-59, top - 1.4, z], size: 0.9, color: hex("#c8dcf0") });
  }
  for (const { x, z } of WRONG_HOODS) {
    mesh.bar([x, y, z], [x, y + 1.7, z], 0.05, fine(TONE.iron), 6);
    mesh.lathe(x, y, z, [[0.3, 0], [0.26, 0.05], [0.06, 0.1]], fine(TONE.iron), 10);
    mesh.lathe(x, y + 1.66, z, [[0.1, 0], [0.2, 0.12], [0.18, 0.34], [0.05, 0.46]], fine(TONE.soot, { glow: 0.05 }), 10);
  }
  // Its rafters are where he walks.
  for (let z = 46; z < 83; z += 2.05) mesh.box(-59, y + 0.003, z, 17.6, 0.02, 0.24, { color: hex("#33476a"), skin: Skin.wood }, "");
  // The clock on the far wall stands on its head, too.
  const f = frameAt(mesh, -64, y, 45.05, N);
  const p = { ...plane(f, 0, 2.6, 0.1), v: [0, -1, 0] as Vec3 };
  disc(mesh, plane(f, 0, 2.6, 0.06), 0, 0.95, 0, { color: hex("#f0ead6"), glow: 0.8 }, 26);
  hoop(mesh, plane(f, 0, 2.6, 0.06), 0.93, 1.08, 0, 0.09, fine(TONE.iron), 26);
  numerals(mesh, { ...p, n: plane(f, 0, 2.6, 0.1).n }, 0.72, 0.2, 0.0, { color: TONE.soot });
  throwLight(site, f.at(0, 2.2, 1.5), "#fff0d0", 1.1, 9, 4);
}

/** Warm and small, after so much tile: a desk, a green lamp, and a curve as wide as the wall. */
function nurseOffice(site: Site): void {
  const { mesh, next } = site;
  const d = CHART_DESK;
  const f = frameAt(mesh, d.x, y, d.z, E);
  f.box(0, 0.76, 0, 2.9, 0.09, 1.2, fine(TONE.woodLit), { bevel: 0.02 });
  for (const s of [-1, 1]) f.box(s * 1.05, 0, 0, 0.7, 0.76, 1.05, fine(TONE.wood), { bevel: 0.02 });
  f.bar([0.9, 0.85, -0.25], [0.9, 1.4, -0.25], 0.03, fine(TONE.brass), 6);
  f.box(0.9, 1.36, -0.1, 0.62, 0.2, 0.3, fine(hex("#3aa060"), { glow: 0.9 }), { bevel: 0.08 });
  throwLight(site, f.at(0.8, 1.2, 0.9), "#ffd070", 1.8, 9, 4);
  chair(site, frameAt(mesh, d.x + 1.2, y, d.z + 0.2, W));
  mesh.standsAt(d.x, d.z, 0.6, 1.4, 0.5, 0.5);
  letters(site, d.x + 0.2, y + 0.85, d.z, 6, 0.4);
  // The chart: a red line that climbs from left to right, and goes off the paper onto the wall.
  const w = frameAt(mesh, -65.95, y, 34.6, E);
  w.box(0, 0.95, 0.03, 7.2, 2.6, 0.05, fine(hex("#efe6cc"), { glow: 0.55 }));
  const p = plane(w, -3.6, 0.95, 0.065);
  for (let i = 1; i < 18; i++) stroke(mesh, p, i * 0.4, 0, i * 0.4, 2.6, 0.014, 0, { color: hex("#9ab0b8") });
  for (let i = 1; i < 7; i++) stroke(mesh, p, 0, i * 0.37, 7.2, i * 0.37, 0.014, 0, { color: hex("#9ab0b8") });
  let [px, pv] = [0.1, 0.35];
  for (let i = 1; i <= 44; i++) {
    const nx = 0.1 + i * 0.176;
    const nv = 0.35 + (i / 44) ** 2 * 2.7 + (i % 4 === 1 ? 0.34 : i % 4 === 2 ? -0.2 : 0) * (0.5 + i / 44);
    stroke(mesh, p, px, pv, nx, nv, 0.06, 0.004, { color: hex("#ff2a1c"), glow: 1.3 });
    [px, pv] = [nx, nv];
  }
  throwLight(site, w.at(0, 2.2, 1.8), "#ffd8a0", 1.5, 11, 5);
  // Files up to the ceiling on the other side.
  const g = frameAt(mesh, -50.05, y, 33, W);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) {
    g.box(-5.2 + i * 1.3, 0.1 + r * 0.8, 0.3, 1.22, 0.74, 0.6, fine(vary(next, hex("#6a5230"), 0.14)), { bevel: 0.02 });
    g.box(-5.2 + i * 1.3, 0.4 + r * 0.8, 0.62, 0.34, 0.16, 0.02, fine(TONE.bone, { glow: 0.2 }));
    knob(mesh, g.at(-5.2 + i * 1.3, 0.28 + r * 0.8, 0.64), 0.04, fine(TONE.brass), 5);
  }
  at(site, -56, 44.95, S, 1.1, 10);
  at(site, -53, 23.05, N, 1.0, 9);
  runner(mesh, [-57, y, 42], [-59.6, y, 24.4], 1.6, hex("#6e2a24"));
}

/** A round room of white and turquoise under a dome with stars cut into it, and the light of another day in every one of them. */
function vapourDome(site: Site): void {
  const { mesh, next } = site;
  const { x, z, r } = DOME;
  roundFloor(site, x, y, z, r + 0.5, hex("#dff0e8"), hex("#3f9e9c"), 9);
  const n = 48;
  const P = (a: number, k: number, up: number): Vec3 => [x + sin(a) * k, y + up, z + cos(a) * k];
  const isDoor = (a: number): boolean => Math.abs(sin(a)) < 0.175;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * PI * 2, ((i + 1) / n) * PI * 2];
    const mid = (a + b) / 2;
    const inward: Vec3 = [-sin(mid), 0, -cos(mid)];
    const band = (k0: number, u0: number, k1: number, u1: number, look: Look, lift = 0): void => face(mesh, [P(a, k0, u0), P(b, k0, u0), P(b, k1, u1), P(a, k1, u1)], [inward[0], lift, inward[2]], look);
    const door = isDoor(mid);
    if (!door) {
      band(r, 0, r, 1.5, { color: vary(next, hex("#2f9490"), 0.12), skin: Skin.stone, id: 81 + (i % 2) });
      band(r - 0.05, 1.5, r - 0.05, 1.74, { color: hex("#e0b040"), glow: 0.25, id: 83 });
      band(r, 1.74, r, 3.2, { color: vary(next, hex("#e8f0e6"), 0.06), skin: Skin.stone, id: 84 + (i % 2) });
    }
    // The dome: five rings of it, each darker, with stars of glass.
    const rings = [[r, 3.2], [r * 0.95, 4.6], [r * 0.8, 6.0], [r * 0.56, 7.1], [r * 0.28, 7.7], [0.02, 7.9]] as const;
    for (let k = 0; k < 5; k++) band(rings[k]![0], rings[k]![1], rings[k + 1]![0], rings[k + 1]![1], { color: vary(next, mixTone(hex("#2b7f88"), hex("#123a5a"), k / 4), 0.08), skin: Skin.stone, id: 86 + ((i + k) % 2) }, -0.4 - k * 0.5);
    for (let k = 1; k < 5; k++) {
      if ((i + k) % (k > 2 ? 6 : 3)) continue;
      const [k0, k1] = [rings[k]!, rings[k + 1]!];
      const c = P(mid, (k0[0] + k1[0]) / 2 - 0.05, (k0[1] + k1[1]) / 2 - 0.06);
      const u: Vec3 = [cos(mid), 0, -sin(mid)];
      const v: Vec3 = [sin(mid) * (k1[0] - k0[0]), k1[1] - k0[1], cos(mid) * (k1[0] - k0[0])];
      const long = Math.hypot(...v);
      const out: Vec3 = [inward[0] * 0.6, -0.8, inward[2] * 0.6];
      const q = (s: number, t: number): Vec3 => [c[0] + u[0] * s + (v[0] / long) * t, c[1] + (v[1] / long) * t, c[2] + u[2] * s + (v[2] / long) * t];
      for (const turn of [0, PI / 4]) {
        const e = 0.3;
        const corner = (m: number): Vec3 => q(sin(turn + (m * PI) / 2) * e, cos(turn + (m * PI) / 2) * e);
        face(mesh, [corner(0), corner(1), corner(2), corner(3)], out, { color: hex("#fff4c0"), glow: 2, id: 89 });
      }
    }
  }
  // Light stands under the stars like posts.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + 0.5;
    throwLight(site, P(a, 7.5, 3.4), "#d8fff0", 1.25, 11, 5);
    disc(mesh, planeOf(P(a, 7.6, 0.012), [1, 0, 0], [0, 0, -1]), 0, 0.85, 0, { color: hex("#fffbe0"), glow: 0.55 }, 14);
  }
  throwLight(site, [x, y + 3, z], "#e8fff4", 1.5, 14, 6);
  for (const wall of STONE_TUBS) {
    if (wall.shape !== "post") continue;
    mesh.lathe(wall.x, y, wall.z, [[wall.r + 0.1, 0], [wall.r + 0.1, 0.16], [wall.r - 0.12, 0.26], [wall.r - 0.12, 0.8], [wall.r + 0.02, 0.98], [wall.r + 0.02, 1.14], [wall.r - 0.24, 1.15], [wall.r - 0.3, 0.95], [0, 0.95]], { color: vary(next, hex("#f0f2ea"), 0.05), skin: Skin.stone }, 20);
    mesh.lathe(wall.x, y + 0.97, wall.z, [[wall.r - 0.27, 0], [0, 0.004]], { color: hex("#3ab0b0"), glow: 0.6 }, 18);
    mesh.standsAt(wall.x, wall.z, wall.r, wall.r, 0.5, 0.5);
  }
}

/** Yellow oilskins along the walls of a grey room. The boots stand by themselves. */
function bootRoom(site: Site): void {
  const { mesh, next } = site;
  const yellow = hex("#e0a81c");
  for (const [z, turn, from, to] of [[-22.95, N, -66.5, -51.5], [-4.05, S, -67, -63.2], [-4.05, S, -56.6, -51]] as const) {
    const f = frameAt(mesh, 0, y, z, turn);
    const sx = turn === N ? 1 : -1;
    f.box((sx * (from + to)) / 2, 2.02, 0.08, to - from, 0.12, 0.09, fine(TONE.woodLit));
    for (let x = from + 0.5; x < to; x += 1.12) coat(site, frameAt(mesh, x, y + 1.96, z + (turn === N ? 0.24 : -0.24), turn), vary(next, yellow, 0.1), 1.45);
  }
  // A window to the outside, at last: rain, and somebody's lantern a long way off.
  const f = frameAt(mesh, -67.95, y, -13.5, E);
  f.sheet([[-2.4, 1.0, 0.03], [2.4, 1.0, 0.03], [2.4, 3.9, 0.03], [-2.4, 3.9, 0.03]], [0, 0, 1], { color: hex("#3f6a90"), glow: 0.8 });
  f.sheet([[-2.4, 1.0, 0.035], [2.4, 1.0, 0.035], [2.4, 1.7, 0.035], [-2.4, 2.0, 0.035]], [0, 0, 1], { color: hex("#16304a"), glow: 0.4 });
  for (let i = 0; i < 40; i++) f.box(-2.3 + next() * 4.6, 1.1 + next() * 2.4, 0.045, 0.02, 0.3 + next() * 0.3, 0.004, fine(hex("#b8d8f0"), { glow: 0.8 }), { tilt: 0.2 });
  f.box(0.9, 1.85, 0.05, 0.14, 0.2, 0.01, fine(hex("#ffc050"), { glow: 2.2 }));
  for (const a of [-2.4, 0, 2.4]) f.box(a, 0.9, 0.08, 0.14, 3.1, 0.14, fine(TONE.wood));
  for (const h of [0.9, 2.4, 3.9]) f.box(0, h, 0.08, 4.9, 0.13, 0.15, fine(TONE.wood));
  throwLight(site, f.at(0, 2.3, 1.8), "#8fc0f0", 1.7, 13, 5);
  patch(site, -67.9, y, -13.5, E, 4.4, 0.4, 7, 7);
  at(site, -50.05, -20, W, 1.2, 11);
  at(site, -50.05, -6.4, W, 1.2, 11);
  at(site, -42, -11.05, S, 1.1, 10);
  at(site, -31.05, -8, W, 1.1, 10);
  throwLight(site, [-59, y + 3, -13], "#ffe09a", 1.0, 12, 5);
  for (let i = 0; i < 16; i++) mesh.lathe(-66 + next() * 15, y + 0.004, -22 + next() * 17, [[0.2 + next() * 0.6, 0], [0, 0.002]], { color: hex("#3a4a56"), glow: 0.05 }, 10);
}

/** The gate stands open, and there is no stair behind it. A sill, a line on the wall where it has stood for a long time. */
function floodMark({ mesh }: Site): void {
  for (const s of [-1, 1]) mesh.box(-20 + s * 3.9, y + 0.25, 26.6, 0.06, 0.09, 0.6, fine(hex("#5a8a70")), "");
}

export function bathSide(site: Site): void {
  vestibuleAgain(site);
  northGallery(site);
  theatre(site);
  jars(site);
  tubHall(site);
  coldPlunge(site);
  needleBath(site);
  greatDrain(site);
  wrongWard(site);
  nurseOffice(site);
  vapourDome(site);
  bootRoom(site);
  floodMark(site);
}
