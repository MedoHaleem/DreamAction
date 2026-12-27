import { HOODS, LIBRARY, LOADS, OVERHEAD, RAILS, REVUE, ROOF, SCENES, SEA, SHIP, SHOP, STACKS, TREES, WAVES } from "../../../src/levels/places/opera-beyond";
import { THUNDER } from "../../../src/levels/places/opera-plan";
import type { PaintMesh, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { arch, around, column, fine, type Frame, frameAt, L, light, type Look, orb, sconce, type Site, swag, tint } from "./opera-kit";
import { curl, hangLamp, lay, railing, spot, sweep } from "./opera-ground";

/** The second detour as it stands still: library, dummies, the hall of the sea, the machines of the weather, the store, and the ballroom's ceiling. */

const { sin, cos, PI, max } = Math;
const DEG = PI / 180;

function library(site: Site): void {
  const { mesh: m, next } = site;
  // Behind the mirrors: raw boards, struts, and the marks of the glaziers.
  lay(site, "behind", { looks: [tint(L.pine, 0.72), tint(L.oak, 0.8)], each: 0.5 });
  hangLamp(site, 0, 3.3, 427.6, 4.4, "#ffc88e", 1.3, 7);
  lay(site, "library", { looks: [tint(L.oak, 0.95), tint(L.walnut, 1.2)], each: 0.8, across: 0.8 });
  // The lines of a stave run through the floor, and on them run the stacks.
  for (const { z, x, to, hw } of STACKS) {
    const [a, b] = [Math.min(x, to) - hw, max(x, to) + hw];
    for (const s of [-0.32, 0.32]) m.box((a + b) / 2, 0, z + s, b - a, 0.035, 0.07, L.brass);
    for (const end of [a - 0.12, b + 0.12]) m.box(end, 0, z, 0.2, 0.3, 0.9, L.iron);
  }
  // What he sees from the door: an open score as wide as a house, on the claws of a brass eagle, under its own lamp.
  const f = frameAt(m, LIBRARY.x, 4.3, 455.4, PI);
  f.box(0, -0.2, -0.1, 7.4, 0.24, 1.2, L.brass, { bevel: 0.06 });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const [a, b] = [i / 6, (i + 1) / 6];
      const p = (k: number, y: number): Vec3 => [s * k * 3.4, y + 0.36 * sin(k * PI) + k * 0.12, 0.45 - 0.5 * k + 0.22 * sin(k * PI)];
      f.sheet([p(a, 0.1), p(b, 0.1), p(b, 2.7), p(a, 2.7)], [0, 0, 1], { ...fine(tint(L.ivory, 1 - 0.04 * i)), glow: 0.5 });
      if (i === 5) continue;
      for (let r = 0; r < 3; r++) for (let q = 0; q < 5; q++) f.bar([p(a, 0)[0], p(a, 0.5 + r * 0.78 + q * 0.1)[1], p(a, 0)[2] + 0.03], [p(b, 0)[0], p(b, 0.5 + r * 0.78 + q * 0.1)[1], p(b, 0)[2] + 0.03], 0.008, tint(L.plum, 1.2), 3);
      const y = 0.2 + ((i * 2) % 3) * 0.78;
      orb(m, ...f.at(p(a, 0)[0] + s * 0.2, y + 0.4, p(a, 0)[2] + 0.06), 0.09, L.ink, 6);
      f.bar([p(a, 0)[0] + s * 0.28, y + 0.4, p(a, 0)[2] + 0.06], [p(a, 0)[0] + s * 0.28, y + 0.86, p(a, 0)[2] + 0.06], 0.02, L.ink, 3);
    }
    for (let i = 0; i < 6; i++) f.sheet([[s * 0.5, -0.3 - i * 0.06, 0.1], [s * 0.9, -0.3 - i * 0.1, 0.1], [s * (3.8 - i * 0.3), 0.2 - i * 0.42, -0.1], [s * (3.6 - i * 0.3), 0.5 - i * 0.4, -0.1]], [0, 0, 1], i % 2 ? L.gilt : L.brass);
  }
  f.bar([0, -1.4, 0.1], [0, 3, 0], 0.09, L.gilt, 7);
  orb(m, ...f.at(0, -0.6, 0.35), 0.34, L.gilt, 9);
  light(site, 0, 7.2, 453, "#ffe9bf", 2, 11);
  light(site, 0, 4.4, 451, "#ffdca4", 1.3, 9);
  // Lamps with green shades, as over desks.
  for (const [x, z] of [[-8.6, 436], [8.4, 436.2], [-9.4, 443.8], [9.8, 448.6], [-8.8, 453.8], [0, 443.7]] as const) {
    m.bar([x, 3.6, z], [x, 8, z], 0.02, L.iron, 3);
    m.lathe(x, 3.2, z, [[0.44, 0], [0.4, 0.14], [0.14, 0.3], [0.05, 0.42]], { ...tint(L.moss, 1.5), glow: 0.35 }, 10);
    orb(m, x, 3.2, z, 0.13, L.lamp, 7);
    light(site, x, 2.9, z, "#ffdf9f", 1.3, 7.5);
  }
  // Loose sheets where the floor is quiet, a ladder on its rail, a globe of the whole house.
  for (let i = 0; i < 26; i++) {
    const [x, z, a] = [-11 + next() * 22, 434.8 + next() * 20, next() * 3];
    const p = (u: number, v: number): Vec3 => [x + u * cos(a) + v * sin(a), 0.03 + i * 0.0006, z - u * sin(a) + v * cos(a)];
    m.quad(p(-0.15, 0.21), p(0.15, 0.21), p(0.15, -0.21), p(-0.15, -0.21), fine(tint(L.ivory, 0.8)), [0, 1, 0]);
  }
  for (const s of [-1, 1]) m.bar([11.2, 0, 441 + s * 0.28], [11.9, 4.4, 441 + s * 0.28], 0.045, L.pine);
  for (let i = 1; i < 10; i++) m.bar([11.2 + i * 0.07, i * 0.44, 440.72], [11.2 + i * 0.07, i * 0.44, 441.28], 0.03, L.pine, 4);
}

/** A tailor's dummy without a head, or a coat on a stand with a wooden one. */
export function dummy(m: PaintMesh, x: number, y: number, z: number, turn: number, kind: number): void {
  const f = frameAt(m, x, y, z, turn);
  const cloth = [L.violet, L.wine, L.teal, L.navy, L.scarlet, L.moss][kind % 6]!;
  for (const s of [-1, 1]) f.bar([s * 0.24, 0, -0.12], [0, 0.3, 0], 0.03, L.walnut, 4);
  f.bar([0, 0, 0.26], [0, 0.3, 0], 0.03, L.walnut, 4);
  f.bar([0, 0.2, 0], [0, 0.95, 0], 0.035, L.walnut, 5);
  m.lathe(x, y + 0.45, z, [[0.36, 0], [0.24, 0.42], [0.19, 0.56], [0.27, 0.9], [0.22, 1.06], [0.07, 1.12], [0.07, 1.2]], fine(cloth), 9);
  for (let i = 0; i < 4; i++) orb(m, ...f.at(0, 0.8 + i * 0.17, 0.25 - (i === 1 ? 0.04 : 0)), 0.03, L.gilt, 5);
  if (kind % 2) {
    m.lathe(x, y + 1.66, z, [[0.06, 0], [0.13, 0.1], [0.14, 0.22], [0.09, 0.32], [0, 0.34]], fine(L.pine), 8);
    f.box(0, 1.8, 0.12, 0.05, 0.05, 0.06, tint(L.pine, 0.6));
  } else m.lathe(x, y + 1.64, z, [[0.09, 0], [0.09, 0.05], [0, 0.07]], L.brass, 8);
}
function shop(site: Site): void {
  const { mesh: m, next } = site;
  lay(site, "shop", { looks: [tint(L.pine, 0.78), tint(L.pine, 0.68), tint(L.oak, 0.86)], each: 0.45, along: true });
  for (const [k, { x, z, hw, high }] of RAILS.entries()) {
    m.bar([x - hw, high, z], [x + hw, high, z], 0.05, L.brass, 6);
    for (const s of [-1, 1]) m.bar([x + s * hw, 0, z], [x + s * hw, high, z], 0.05, L.brass, 6);
    for (let i = 0; i < 6; i++) dummy(m, x - hw + 0.35 + i * 0.62, 0, z + 0.06 * sin(i * 3), k + (next() - 0.5) * 0.8 + (i % 2 ? PI : 0), i + k * 2);
  }
  // From the door he sees shears as tall as the room, opened over the way out, and a red thread that runs to it.
  const f = frameAt(m, -37.9, 0, SHOP.z, PI / 2);
  for (const s of [-1, 1]) {
    f.sheet([[s * 0.05, 4.2, 0.2], [s * 0.42, 4.25, 0.2], [s * 3.5, 1.1, 0.2], [s * 3.2, 0.96, 0.2]], [0, 0, 1], L.silver);
    f.bar([s * 0.2, 4.2, 0.22], [s * 3.4, 1, 0.22], 0.05, L.moonlit, 4);
    m.wire(Array.from({ length: 13 }, (_, i) => f.at(-s * 0.9 + 0.62 * sin((i * PI) / 6), 5.1 + 0.44 * cos((i * PI) / 6), 0.2)), 0.12, L.gilt, 6);
    f.bar([-s * 0.45, 4.8, 0.2], [s * 0.1, 4.2, 0.2], 0.12, L.gilt, 6);
  }
  orb(m, ...f.at(0, 4.2, 0.28), 0.17, L.brass, 8);
  m.wire(Array.from({ length: 34 }, (_, i): Vec3 => [-18.5 - i * 0.6, 0.03, 449 + 0.5 * sin(i * 0.7) + 0.3 * sin(i * 1.9)]), 0.03, { ...L.scarlet, glow: 0.35 }, 4);
  // A cutting table against the wall, bolts of cloth, a mirror with three wings.
  m.box(-27.5, 0.86, 443.5, 5, 0.08, 1.2, L.pine);
  for (const x of [-29.8, -25.2]) m.box(x, 0, 443.5, 0.12, 0.86, 1, L.walnut);
  for (let i = 0; i < 7; i++) m.bar([-29.4 + i * 0.62, 1.06, 443.05], [-29.4 + i * 0.62, 1.06, 443.9], 0.14, [L.scarlet, L.teal, L.violet, L.gilt, L.navy, L.rose, L.moss][i]!, 8);
  for (const [x, z] of [[-22, 449.6], [-28.6, 448.8], [-34.6, 449.6]] as const) hangLamp(site, x, 3.5, z, 4.9, "#ffc58c", 1.35, 7.5);
  light(site, -36.8, 3.8, 449, "#dfe8ff", 1.2, 7);
}

/** A wheel with a crank, as high as a man, that drives a row of waves. */
function crank(m: PaintMesh, x: number, z: number, side: number): void {
  const f = frameAt(m, x, 1.5, z, (side * PI) / 2);
  m.wire(Array.from({ length: 17 }, (_, i) => f.at(1.2 * sin((i * PI) / 8), 1.2 * cos((i * PI) / 8), 0.18)), 0.09, L.oak, 6);
  for (let i = 0; i < 6; i++) f.bar([0, 0, 0.18], [1.2 * sin((i * PI) / 3), 1.2 * cos((i * PI) / 3), 0.18], 0.05, L.walnut, 4);
  f.bar([0, 0, 0], [0, 0, 0.5], 0.12, L.iron, 7);
  f.bar([0.7, 0.6, 0.18], [0.7, 0.6, 0.62], 0.05, L.brass, 5);
}
function sea(site: Site): void {
  const { mesh: m } = site;
  lay(site, "quay", { looks: [tint(L.pine, 0.74), tint(L.oak, 0.84)], each: 0.5, along: true });
  lay(site, "sea", { looks: [tint(L.teal, 0.72), tint(L.blue, 0.62), tint(L.teal, 0.86)], each: 0.62 });
  // Foam painted on the boards, and slits in which the rows of waves run.
  const foam = { ...fine(tint(L.ivory, 0.72)), id: m.freshId() };
  for (const [i, { z }] of WAVES.entries()) {
    m.box(SEA.x, 0.002, z, 15.8, 0.012, 0.34, tint(L.ink, 0.6));
    for (const s of [-1, 1]) {
      m.box(SEA.x, 0.002, z + s * 0.22, 15.8, 0.03, 0.06, L.iron);
      crank(m, SEA.x + s * 7.85, z, -s);
      for (let k = 0; k < 9; k++) m.wire([0, 1, 2, 3].map((q): Vec3 => [SEA.x - 7 + k * 1.7 + q * 0.3, 0.014, z + s * (1.15 + 0.1 * sin(q * 1.6 + i + k))]), 0.03, foam, 3);
    }
  }
  // The ship: two painted sides with ports, a bow, a mast with one sail, and shrouds.
  for (const s of [-1, 1]) {
    const f = frameAt(m, SHIP.x + s * (SHIP.hw + 0.12), 0, SHIP.z, (s * PI) / 2);
    for (let i = 0; i < 4; i++) f.box(0, i * 0.42, 0, SHIP.hd * 2 + 0.5, 0.4, 0.2, [L.navy, L.ivory, tint(L.oak, 0.9), L.crimson][i]!, { bevel: 0.03 });
    for (let i = 0; i < 5; i++) for (const side of [-1, 1]) f.box(-4.4 + i * 2.2, 0.52, side * 0.1, 0.5, 0.36, 0.06, L.ink);
    for (const side of [-1, 1]) f.box(0, 1.62, side * 0.02, SHIP.hd * 2 + 0.7, 0.12, 0.3, L.gilt, { bevel: 0.03 });
    for (const e of [-1, 1]) {
      const g = frameAt(m, SHIP.x + s * 3.3, 0, SHIP.z + e * (SHIP.hd + 0.1), e > 0 ? 0 : PI);
      for (let i = 0; i < 4; i++) g.box(0, i * 0.46, 0, 3.5, 0.44, 0.2, [L.navy, L.ivory, tint(L.oak, 0.9), L.crimson][i]!, { bevel: 0.03 });
      orb(m, ...g.at(-s * e * 1.6, 2.2, 0), 0.24, L.lamp, 8);
      light(site, ...g.at(-s * e * 1.3, 2.6, 0.6), "#ffcf8a", 1.15, 6.5);
    }
  }
  const [mx, mz] = [SHIP.x + 0.2, SHIP.z + 0.4];
  m.lathe(mx, 0.3, mz, [[0.32, 0], [0.26, 3], [0.16, 8.6], [0, 8.8]], fine(L.walnut), 9);
  for (const [y, w] of [[7.6, 3.4], [3.7, 4.2]] as const) m.bar([mx - w, y, mz], [mx + w, y, mz], 0.1, L.walnut, 6);
  const sail = [tint(L.ivory, 0.9), tint(L.blush, 0.95), tint(L.ivory, 1)].map((look) => ({ ...look, id: m.freshId() }));
  for (let i = 0; i < 8; i++) for (let r = 0; r < 4; r++) {
    const p = (u: number, v: number): Vec3 => [mx + (u - 0.5) * (6.6 + (1 - v) * 1.4), 3.8 + v * 3.7, mz + 0.2 + 0.9 * sin(u * PI) * sin(v * PI)];
    m.twoSided(p(i / 8, r / 4), p((i + 1) / 8, r / 4), p((i + 1) / 8, (r + 1) / 4), p(i / 8, (r + 1) / 4), sail[(i + r) % 3]!);
  }
  for (const s of [-1, 1]) for (const dz of [-3.4, -1.7, 1.7, 3.4]) m.bar([mx, 7.8, mz], [SHIP.x + s * 5.1, 1.7, SHIP.z + dz], 0.03, L.rope, 3);
  orb(m, mx, 3, mz - 0.5, 0.2, L.lamp, 8);
  light(site, mx, 3.2, mz - 0.9, "#ffc67e", 1.7, 9);
  // The moon lamp, high up on the right as he comes in, clouds on wires, and the night behind them.
  const moon = frameAt(m, -56.8, 7.3, 410.6, 0.72);
  spot(moon, 0, 0, 0, 1.5, { ...L.moonlit, glow: 1.3 }, 22);
  spot(moon, 0.45, 0.3, 0.03, 0.4, { ...L.sky, glow: 0.7 }, 10);
  for (const [k, look] of [[2.1, L.sky], [2.8, L.lilac]] as const) m.wire(Array.from({ length: 25 }, (_, i) => moon.at(k * sin((i * PI) / 12), k * cos((i * PI) / 12), -0.1)), 0.1, { ...look, glow: 0.4 }, 4);
  light(site, -55, 6.4, 413.5, "#a9cdff", 2, 13);
  light(site, -46.6, 6.2, 436, "#9cc4ff", 1.6, 12);
  light(site, -53.8, 5.6, 442, "#8fb8f0", 1.2, 10);
  for (const [x, y, z, k] of [[-46, 7.1, 440, 1], [-54, 7.7, 434, 1.25], [-45.4, 7.7, 416, 1.2], [-52.6, 8, 409, 1]] as const) {
    const f = frameAt(m, x, y, z, 0);
    for (const [cx, cy, r] of [[-1, 0, 0.6], [0, 0.2, 0.85], [1, 0, 0.62], [0.3, -0.25, 0.6]] as const) for (const g of [f, frameAt(m, x, y, z, PI)]) {
      spot(g, cx * k, cy * k, 0.03, r * k, tint(L.lilac, 0.95), 12);
      curl(g, cx * k, cy * k, 0.06, r * k * 0.8, L.sky, 0.1, 1.4);
    }
    for (const s of [-0.8, 0.8]) m.bar([x + s * k, y, z], [x + s * k, 12, z], 0.025, L.rope, 3);
  }
  // At the end of the quay a lighthouse of painted boards, whose lamp is a real one, and what lies about on a quay.
  const tower = frameAt(m, -54.02, 0, 449.4, PI / 2);
  for (let i = 0; i < 6; i++) tower.box(0, i * 0.72, 0.1, 1.9 - i * 0.17, 0.72, 0.16, i % 2 ? L.crimson : L.ivory, { bevel: 0.02 });
  tower.box(0, 4.32, 0.16, 1.5, 0.14, 0.3, L.gilt, { bevel: 0.03 });
  tower.box(0, 4.46, 0.1, 0.8, 0.8, 0.14, { ...L.lamp, glow: 1.4 });
  for (const s of [-1, 1]) tower.box(s * 0.42, 4.46, 0.2, 0.07, 0.8, 0.07, L.iron);
  for (let i = 0; i < 3; i++) tower.box(0, 5.26 + i * 0.16, 0.1, 1.05 - i * 0.34, 0.16, 0.18, L.crimson);
  tower.box(0, 0, 0.2, 0.62, 1.2, 0.06, L.navy);
  for (const h of [2.2, 3.3]) tower.box(0, h, 0.2, 0.24, 0.4, 0.05, L.ink);
  light(site, -52.7, 4.7, 449.4, "#ffd58c", 2.2, 10);
  for (const [x, r] of [[-52.9, 0.42], [-51.9, 0.36], [-40.4, 0.42]] as const) {
    m.lathe(x, 0, 451.9, [[r * 0.82, 0], [r, 0.45], [r * 0.82, 0.95], [0, 0.9]], fine(tint(L.oak, 0.95)), 11);
    for (const h of [0.2, 0.68]) m.lathe(x, h, 451.9, [[r * 0.95, 0], [r * 1.03, 0.04], [r * 0.95, 0.09]], L.iron, 11);
  }
  // At the end of the hall a door with warm light: there it goes on.
  const door = frameAt(m, SEA.x, 0, 406.45, 0);
  for (const s of [-1, 1]) door.box(s * 2.9, 0, 0, 0.36, 4.4, 0.4, L.gilt, { bevel: 0.05 });
  arch(door, 0, 4.4, 5.8, 0, 0.2, L.gilt, 12, 1.5);
  for (const s of [-1, 1]) orb(m, ...door.at(s * 2.9, 4.7, 0.1), 0.24, L.lamp, 8);
  light(site, SEA.x, 2.6, 404.6, "#ffb455", 2.1, 9);
  light(site, SEA.x, 2, 408.4, "#ffb860", 1.4, 7);
}

/** What makes wind, rain and hooves: big wooden machines whose drums are turned by `opera-beyond-moves.ts`. */
function noises(site: Site): void {
  const { mesh: m } = site;
  lay(site, "noises", { looks: [tint(L.oak, 0.8), tint(L.walnut, 1.1), tint(L.oak, 0.7)], each: 0.5 });
  const wind = frameAt(m, -54, 0, 395.6, PI / 2);
  for (const s of [-1, 1]) {
    wind.bar([-0.9, 0, s * 1.05], [0, 1.6, s * 1.05], 0.1, L.walnut, 6);
    wind.bar([0.9, 0, s * 1.05], [0, 1.6, s * 1.05], 0.1, L.walnut, 6);
  }
  const rain = frameAt(m, -45, 0, 390, -PI / 2);
  rain.box(0, 0, 0, 3.2, 0.3, 2.2, L.walnut, { bevel: 0.04 });
  for (const s of [-1, 1]) rain.box(s * 1.5, 0.3, 0, 0.16, 1.5, 1.4, L.oak, { bevel: 0.04 });
  const hoof = frameAt(m, -55, 0, 386.6, PI / 2);
  hoof.box(0, 0, 0, 2, 0.9, 2.3, L.pine, { bevel: 0.05 });
  hoof.box(0, 0.9, 0, 2.1, 0.08, 2.4, L.brass);
  for (let i = 0; i < 4; i++) hoof.bar([-0.7 + i * 0.46, 0.98, 0.3], [-0.7 + i * 0.46, 1.6, 0.1], 0.04, L.iron, 5);
  // Seen from the door: a sheet of thunder iron as high as the wall, with a bolt of lightning cut out of it.
  const sheet = frameAt(m, -55, 0.6, 383.1, 0);
  for (let i = 0; i < 6; i++) sheet.sheet([[-1.8 + i * 0.6, 0, 0.1 + 0.1 * (i % 2)], [-1.2 + i * 0.6, 0, 0.1 + 0.1 * ((i + 1) % 2)], [-1.2 + i * 0.6, 4.6, 0.1 + 0.1 * ((i + 1) % 2)], [-1.8 + i * 0.6, 4.6, 0.1 + 0.1 * (i % 2)]], [0, 0, 1], tint(L.steel, 0.9 + 0.12 * (i % 2)));
  for (const [a, b] of [[[0.3, 4.3], [-0.6, 2.7]], [[-0.6, 2.7], [0.4, 2.7]], [[0.4, 2.7], [-0.4, 0.6]]] as const) sheet.bar([a[0], a[1], 0.26], [b[0], b[1], 0.26], 0.13, { ...L.moonlit, glow: 1.2 }, 5);
  light(site, -54.4, 3.6, 385.6, "#bcd8ff", 1.5, 8);
  for (const [x, z] of [[-51, 397], [-47.6, 386.6], [-49, 378.6]] as const) hangLamp(site, x, 3.9, z, 6, "#ffb877", 1.35, 8);
  light(site, -50, 2.8, 403, "#ffb35a", 1.3, 7);
}
function roof(site: Site): void {
  const { mesh: m } = site;
  lay(site, "roof", { looks: [tint(L.pine, 0.66), tint(L.oak, 0.82), tint(L.pine, 0.76)], each: 0.5, nose: L.brass });
  // The lines in which the thunder rolls are worn into the boards: loose planks between two iron bands.
  for (const z of THUNDER.lanes) {
    for (const s of [-1, 1]) m.box(ROOF.x, ROOF.y + 0.004, z + s * 0.98, ROOF.hw * 2, 0.03, 0.09, L.iron);
    for (let i = 0; i < 12; i++) m.box(ROOF.x - ROOF.hw + 1 + i * 1.8, ROOF.y + 0.004, z, 0.08, 0.02, 1.8, tint(L.char, 0.9));
  }
  for (const { x, z, hw, hd } of HOODS) {
    m.box(x, ROOF.y, z, hw * 2, 1.35, hd * 2, tint(L.iron, 0.92));
    m.box(x, ROOF.y + 1.35, z, hw * 2 + 0.24, 0.15, hd * 2 + 0.2, L.brass);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) m.box(x + s * hw, ROOF.y + 0.3 + (i % 2) * 0.4, z - hd + 0.6 + i * (hd / 3), 0.06, 0.26, 0.7, { ...L.lamp, glow: 0.5 });
  }
  for (const [x, z] of [[-37.4, 371], [-30.8, 375.4], [-22.4, 372.2]] as const) hangLamp(site, x, 4.6, z, 6, "#ffbe85", 1.35, 8);
  light(site, -18, 3.4, 374, "#ffc070", 1.5, 7.5);
}

function store(site: Site): void {
  const { mesh: m } = site;
  lay(site, "store", { looks: [tint(L.oak, 0.84), tint(L.oak, 0.72), tint(L.walnut, 1.1)], each: 0.55 });
  // Forests and palaces to hide behind, each on its own feet.
  for (const [i, { x, z, turn, hw, high }] of SCENES.entries()) {
    const f = frameAt(m, x, 0, z, turn);
    scenery(f, hw, high, i);
    for (const s of [-1, 1]) for (const e of [-1, 1]) f.bar([e * hw * 0.8, 0.05, 0], [e * hw * 0.8, 0.05, s * 0.8], 0.06, L.walnut, 4);
  }
  // Along the walls what is not played any more; over them, seen from the door, a golden sun with a face.
  for (const [x, z, turn, k] of [[-14, 387.6, PI, 1], [-8.4, 387.7, PI, 2], [-3, 387.6, PI, 0], [-14.4, 367.6, 0, 2], [-3.6, 367.6, 0, 1]] as const) scenery(frameAt(m, x, 0, z, turn), 2.2, 4.2, k, 0.05);
  const sun = frameAt(m, 2, 6, 380.4, -PI / 2);
  around(16, (a) => sun.sheet([[1.3 * sin(a - 0.14), 1.3 * cos(a - 0.14), 0.04], [1.3 * sin(a + 0.14), 1.3 * cos(a + 0.14), 0.04], [2.2 * sin(a), 2.2 * cos(a), 0.04], [2.2 * sin(a), 2.2 * cos(a), 0.04]], [0, 0, 1], { ...L.gilt, glow: 0.5 }));
  spot(sun, 0, 0, 0.05, 1.32, { ...L.lamp, glow: 0.8 }, 22);
  for (const s of [-1, 1]) sun.box(s * 0.42, 0.2, 0.08, 0.34, 0.09, 0.04, L.bronze, { tilt: s * 0.2 });
  sun.bar([-0.4, -0.5, 0.09], [0.4, -0.5, 0.09], 0.05, L.bronze, 4);
  light(site, 0, 5.6, 380, "#ffc55f", 1.9, 10);
  for (const [x, z] of [[-13.6, 379.6], [-6.4, 370.4], [-6, 385]] as const) hangLamp(site, x, 5.4, z, 8.2, "#ffba80", 1.2, 8);
  for (const { x, z } of LOADS) m.box(x, 0.004, z, 2, 0.014, 2, tint(L.ivory, 0.62));
}
/** One painted flat: wood and cloth with a forest, a palace or a sea on both sides. */
function scenery(f: Frame, hw: number, high: number, kind: number, thick = 0.1): void {
  const ground = [tint(L.moss, 0.72), tint(L.violet, 0.9), tint(L.blue, 0.85)][kind % 3]!;
  f.box(0, 0, 0, hw * 2, high, thick * 2, ground);
  for (const s of [-1, 1]) {
    const g: Frame = s > 0 ? f : { ...f, sheet: (four, towards, look) => f.sheet(four.map(([x, y, z]) => [-x, y, -z] as Vec3) as unknown as Parameters<Frame["sheet"]>[0], [-towards[0], towards[1], -towards[2]], look) };
    const out = thick + 0.02;
    const at = (x: number, y: number, w: number, h: number, look: Look, d = 0): void => g.sheet([[x - w / 2, y, out + d], [x + w / 2, y, out + d], [x + w / 2, y + h, out + d], [x - w / 2, y + h, out + d]], [0, 0, 1], look);
    if (kind % 3 === 0) {
      at(0, high * 0.45, hw * 2, high * 0.55, tint(L.navy, 1.1));
      for (let i = 0; i < 5; i++) {
        const x = -hw + 0.4 + (i * (hw * 2 - 0.8)) / 4;
        at(x, 0, 0.2, high * 0.6, tint(L.walnut, 0.9), 0.012);
        for (let r = 0; r < 3; r++) spot(g, x + 0.12 * (r - 1), high * (0.56 + 0.13 * r), out + 0.02 + r * 0.004, 0.6 - r * 0.12, tint(L.moss, 0.9 + 0.35 * ((i + r) % 3)), 9);
      }
    } else if (kind % 3 === 1) {
      for (let i = 0; i < 3; i++) {
        const x = ((i - 1) * hw * 2) / 3;
        at(x, 0.5, hw * 0.44, high * 0.5, tint(L.ink, 1.2), 0.02);
        spot(g, x, 0.5 + high * 0.5, out + 0.024, hw * 0.22, tint(L.ink, 1.2), 12);
        for (const e of [-1, 1]) at(x + e * hw * 0.28, 0.3, 0.16, high * 0.62, L.marble, 0.05);
      }
      at(0, high * 0.8, hw * 2, 0.24, L.gilt, 0.07);
      at(0, 0.1, hw * 2, 0.2, L.gilt, 0.07);
    } else {
      at(0, 0, hw * 2, high * 0.4, tint(L.teal, 0.9), 0.006);
      for (let i = 0; i < 3; i++) curl(g, -hw * 0.6 + i * hw * 0.6, high * (0.66 + 0.1 * (i % 2)), out + 0.02, 0.62, i % 2 ? L.lilac : L.sky, 0.13, 1.6);
      for (let i = 0; i < 6; i++) at(-hw + ((i + 0.5) * hw) / 3, high * 0.34 + 0.08 * (i % 2), hw / 3.4, 0.08, L.ivory, 0.016);
    }
  }
  for (const e of [-1, 1]) f.box(e * hw, 0, 0, 0.1, high, thick * 2 + 0.06, L.pine);
  f.box(0, high - 0.05, 0, hw * 2 + 0.1, 0.1, thick * 2 + 0.06, L.pine);
}

function revue(site: Site): void {
  const { mesh: m } = site;
  lay(site, "revue", { looks: [{ ...tint(L.gilt, 0.88) }, { ...tint(L.brass, 1.15) }], nose: { ...L.lamp, glow: 0.7 }, thick: 0.3, under: L.bronze, each: 0.6 });
  m.box(12.4, -0.6, 377, 19.6, 0.4, 24, tint(L.plum, 0.7), "b");
  // A pillar of glass bulbs with a crown of feathers, and a string of lamps outside the steps.
  m.lathe(REVUE.x, 0, REVUE.z, [[0.7, 0], [0.7, 0.4], [0.36, 0.7], [0.3, 9.6], [0.8, 10.2], [0, 10.4]], L.gilt, 14);
  for (let i = 0; i < 26; i++) orb(m, REVUE.x + 0.42 * sin(i * 0.9), 0.9 + i * 0.33, REVUE.z + 0.42 * cos(i * 0.9), 0.09, L.lamp, 5);
  around(9, (a) => m.wire([0, 1, 2, 3].map((k): Vec3 => [REVUE.x + sin(a) * k * 0.7, 10.2 + 1.4 * sin((k * PI) / 3.4), REVUE.z + cos(a) * k * 0.7]), 0.13, [L.scarlet, L.ivory, L.violet][Math.round(a * 1.43) % 3]!, 5));
  const outer = sweep(REVUE, REVUE.r1 - 0.1, 290, 628, 26, 0.2, 9);
  railing(m, outer, { post: L.brass, each: 1.7 });
  for (const [i, [x, y, z]] of outer.entries()) if (i % 2 === 0) orb(m, x, y + 1.12, z, 0.1, L.lamp, 6);
  for (const d of [310, 390, 470, 550, 620]) light(site, ...sweep(REVUE, 5.4, d, d, 1, ((d - 285) / 345) * 9 + 2)[0]!, "#ffcf70", 1.4, 7);
  railing(m, sweep(REVUE, REVUE.r0 + 0.1, 290, 628, 20, 0.2, 9), { post: L.brass, each: 1.7 });
}

/** The ceiling of the ballroom, as a floor: stucco, garlands, and chandeliers that stand like trees. */
function overhead(site: Site): void {
  const { mesh: m } = site;
  const { x, y, z } = OVERHEAD;
  lay(site, "overhead", { looks: [tint(L.ivory, 0.46), tint(L.blush, 0.48), tint(L.lilac, 0.62)], each: 1.5, across: 2.7, thick: 0.5, under: tint(L.blush, 0.8) });
  const up = y + 0.02;
  around(12, (a) => {
    m.bar([x + sin(a) * 2.6, up, z + cos(a) * 2.6], [x + sin(a) * 15.6, up, z + cos(a) * 15.6], 0.09, L.gilt, 5);
    for (const r of [5, 13]) m.lathe(x + sin(a + 0.26) * r, y, z + cos(a + 0.26) * r, [[0.5, 0], [0.34, 0.06], [0.2, 0.05], [0, 0.09]], L.gilt, 8);
    // Garlands of roses between the ribs, flat enough to walk over.
    const g = Array.from({ length: 7 }, (_, i): Vec3 => {
      const b = a + (i / 6) * (PI / 6);
      const r = 10.4 - 0.9 * sin((i / 6) * PI);
      return [x + sin(b) * r, up + 0.02, z + cos(b) * r];
    });
    m.wire(g, 0.09, tint(L.moss, 1.5), 5);
    for (const [i, p] of g.entries()) if (i % 2) orb(m, p[0], p[1] + 0.03, p[2], 0.13, i === 3 ? L.scarlet : L.rose, 6);
  });
  for (const r of [2.6, 15.4]) m.wire(sweep(OVERHEAD, r, 0, 360, 40, up), 0.12, L.gilt, 5);
  m.lathe(x, y, z, [[2.4, 0], [2.2, 0.09], [1.2, 0.08], [0.9, 0.16], [0, 0.2]], L.blush, 20);
  for (const { x: tx, z: tz } of TREES) tree(m, tx, y, tz);
  for (const { x: tx, z: tz } of TREES) light(site, tx, y + 2.8, tz, "#ffc98e", 0.3, 4.5);
  // The way out, seen from the way in: gold, with the front of the organ behind it.
  const out = frameAt(m, ...sweep(OVERHEAD, 16.7, 352.5, 352.5, 1, y)[0]!, 352.5 * DEG + PI);
  for (const s of [-1, 1]) column(m, ...out.at(s * 2.6, 0, 0.3), 4.6, 0.24, L.marble, 9);
  arch(out, 0, 4.4, 5.2, 0.3, 0.18, L.gilt, 12, 1.4);
  light(site, ...out.at(0, 2.6, -1.4), "#ffbe55", 1.3, 6);
  light(site, ...out.at(0, 2.2, 2.4), "#ffc870", 1.2, 6);
  // Down around the outside: marble steps, a rail, blue night.
  lay(site, "outer", { looks: [tint(L.marble, 0.8), tint(L.marble, 0.72)], nose: L.silver, each: 1, across: 1.4, thick: 0.6, under: L.shade });
  railing(m, sweep(OVERHEAD, 21.3, -15, 77, 26, 9, 0).map(([px, , pz], i): Vec3 => [px, max(0, 9 - max(0, (-15 + (i * 92) / 26) / 77) * 9), pz]), { post: L.silver, rail: L.silver });
  for (const d of [4, 26, 48, 70]) {
    const [px, py, pz] = sweep(OVERHEAD, 21.2, d, d, 1, 9 - (max(0, d) / 77) * 9)[0]!;
    m.bar([px, py, pz], [px, py + 2.6, pz], 0.05, L.silver, 6);
    orb(m, px, py + 2.75, pz, 0.2, L.moonlit, 8);
    light(site, px - sin(d * DEG) * 1.4, py + 2.6, pz - cos(d * DEG) * 1.4, "#b9ccff", 1.3, 8);
  }
}
/** A chandelier the other way up: its chain comes out of the floor like a trunk, and it bears its candles in three crowns. */
function tree(m: PaintMesh, x: number, y: number, z: number): void {
  m.lathe(x, y, z, [[0.72, 0], [0.6, 0.12], [0.2, 0.24], [0.12, 0.5], [0.2, 0.7], [0.1, 0.9], [0.1, 1.5], [0.24, 1.7], [0.1, 1.9], [0.09, 2.7], [0.2, 2.9], [0.08, 3.1], [0.06, 3.8], [0, 4]], L.brass, 10);
  for (const [h, r, n] of [[1.75, 0.95, 8], [2.85, 0.7, 6], [3.55, 0.4, 4]] as const) {
    m.lathe(x, y + h, z, [[r - 0.05, 0], [r, 0], [r, 0.09], [r - 0.05, 0.09]], L.gilt, 16);
    around(n, (a) => {
      const [px, pz] = [x + sin(a) * r, z + cos(a) * r];
      m.bar([x, y + h - 0.1, z], [px, y + h + 0.04, pz], 0.026, L.brass, 4);
      m.lathe(px, y + h + 0.06, pz, [[0.03, 0], [0.07, 0.05], [0.03, 0.07], [0.03, 0.26], [0, 0.26]], fine(L.ivory), 6);
      m.lathe(px, y + h + 0.33, pz, [[0, 0], [0.045, 0.06], [0, 0.2]], L.flame, 5);
      // Crystal that falls upward.
      m.lathe(x + sin(a + 0.4) * r, y + h + 0.1, z + cos(a + 0.4) * r, [[0, 0], [0.035, 0.12], [0, 0.34]], L.glass, 4);
    });
  }
}

export function buildBeyond(site: Site): void {
  library(site);
  shop(site);
  sea(site);
  noises(site);
  roof(site);
  store(site);
  revue(site);
  overhead(site);
  const m = site.mesh;
  sconce(site, frameAt(m, -15, 0, 446.4, 0), 0, 2.6, 0.02, "#ffd59c", 1.1, 6);
  swag(m, [-17.6, 4.2, 446.4], [-17.6, 4.2, 451.6], 0.3, 0.6, [1, 0, 0]);
}
