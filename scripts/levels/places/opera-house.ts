import { HOUSE } from "../../../src/levels/places/opera-plan";
import { type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { arch, around, column, drape, fine, footlight, type Frame, frameAt, L, light, mask, orb, polar, type Site, swag, tint } from "./opera-kit";
import { balustrade } from "./opera-front";

/** The house itself: the balcony he walks along, whose floor is a keyboard; three tiers of boxes; the stalls, where somebody sits; and the pit. */

const { sin, cos, PI, sqrt } = Math;
const DEG = PI / 180;
const at = (deg: number, r: number, y: number): Vec3 => {
  const p = polar(r, deg, y);
  return [p[0] + HOUSE.x, y, p[2] + HOUSE.z];
};

/** Where the people of the stalls have their faces, and which: these turn after him. */
export const FACES: { at: Vec3; kind: number }[] = [];

/** Somebody in the audience: a dark coat, a pale mask, and now and then a hat or feathers. */
export function guest(m: PaintMesh, f: Frame, x: number, y: number, z: number, kind: number, masked = true): void {
  const coat = fine([L.ink, L.plum, L.navy, L.char, L.wine][kind % 5]!);
  const [px, py, pz] = f.at(x, y, z);
  m.lathe(px, py, pz, [[0.24, 0], [0.27, 0.3], [0.2, 0.56], [0.07, 0.64], [0.13, 0.76], [0.13, 0.9], [0, 1.02]], coat, 6);
  if (masked) mask(m, f, x, y + 0.85, z + 0.08, kind, 0.62);
  if (kind % 4 === 1) m.lathe(px, py + 0.97, pz, [[0.2, 0], [0.2, 0.03], [0.12, 0.04], [0.13, 0.26], [0, 0.26]], fine(L.ink), 7);
}

/** One box: a swelling front with a gilt garland, curtains at its sides, and two seats. `f` looks into the house. */
function loge(site: Site, f: Frame, wide: number, kind: number, high = 4): void {
  const { mesh: m } = site;
  f.box(0, 0, -1.3, wide, 0.24, 2.8, L.ink);
  f.box(0, 0.2, -2.6, wide, high - 0.2, 0.12, tint(L.wine, 0.8));
  for (const side of [-1, 1]) f.box((side * wide) / 2, 0, -0.9, 0.2, high, 1.9, L.plum, { bevel: 0.04 });
  // Three facets make the swell of its front.
  const n = 4;
  const bow = (i: number, y: number, k: number): Vec3 => [-wide / 2 + (wide * i) / n, y, 0.12 + 0.34 * k * sin((i * PI) / n)];
  const id = [m.freshId(), m.freshId()];
  for (let i = 0; i < n; i++) {
    f.sheet([bow(i, 0, 0.3), bow(i + 1, 0, 0.3), bow(i + 1, 0.5, 1), bow(i, 0.5, 1)], [0, -0.3, 1], { ...L.crimson, id: id[0]! });
    f.sheet([bow(i, 0.5, 1), bow(i + 1, 0.5, 1), bow(i + 1, 1, 0.8), bow(i, 1, 0.8)], [0, 0.2, 1], { ...L.scarlet, id: id[1]! });
    f.bar(bow(i, 1.02, 0.8), bow(i + 1, 1.02, 0.8), 0.09, L.gilt, 5);
    f.bar(bow(i, 0.03, 0.3), bow(i + 1, 0.03, 0.3), 0.07, L.gilt, 5);
    f.bar(bow(i, 0.84, 1), [(bow(i, 0, 0)[0] + bow(i + 1, 0, 0)[0]) / 2, 0.4, 0.5], 0.035, L.brass, 4);
    f.bar([(bow(i, 0, 0)[0] + bow(i + 1, 0, 0)[0]) / 2, 0.4, 0.5], bow(i + 1, 0.84, 1), 0.035, L.brass, 4);
  }
  swag(m, f.at(-wide / 2, high - 0.1, 0.1), f.at(wide / 2, high - 0.1, 0.1), 0.3, 0.7, f.way(0, 0, 1), [L.scarlet, L.wine], 6);
  if (kind % 3) guest(m, f, -0.7, 0.45, -0.75, kind);
  if (kind % 5 > 1) guest(m, f, 0.75, 0.45, -0.8, kind * 3 + 1);
  if (kind % 2) {
    orb(m, ...f.at(0, high - 1.2, -2.2), 0.13, L.lamp, 6);
  }
}

/** A seat of the stalls, tipped up when nobody sits in it. */
function seat(f: Frame, x: number, y: number, z: number, taken: boolean, id: readonly number[]): void {
  f.box(x, y + 0.35, z - 0.3, 0.72, 0.72, 0.12, { ...L.crimson, id: id[0]! }, { skip: "0" });
  f.box(x, y + 1.05, z - 0.3, 0.76, 0.07, 0.15, { ...L.gilt, id: id[1]! }, { skip: "0" });
  if (taken) f.box(x, y + 0.36, z + 0.02, 0.68, 0.14, 0.5, { ...L.scarlet, id: id[2]! }, { skip: "0" });
  else f.box(x, y + 0.38, z - 0.18, 0.68, 0.5, 0.1, { ...L.wine, id: id[2]! }, { skip: "0" });
}

function harpArch(site: Site, deg: number, high: number): void {
  // A golden harp, two storeys tall, bows from the wall over the rail. Its strings run to the floor of the stalls.
  const { mesh: m } = site;
  const neck = Array.from({ length: 11 }, (_, i): Vec3 => {
    const k = i / 10;
    return at(deg, 30.6 - 9.4 * k, high - 0.8 + 1.5 * sin(k * PI) - 1.2 * k + 0.5 * sin(k * 9));
  });
  m.wire(neck, 0.24, L.gilt, 7);
  m.wire(neck.map(([x, y, z]): Vec3 => [x, y - 0.3, z]), 0.08, L.bronze, 5);
  column(m, ...at(deg, 21.2, -2), high + 1, 0.2, fine(L.gilt), 9);
  for (let i = 5; i < 10; i++) {
    const [x, y, z] = neck[i]!;
    const k = (i - 5) / 5;
    m.bar([x, y, z], at(deg + 0.6, 21.9 - k * 0.3, 6.9 - k * 0.4), 0.014, { ...L.gilt, glow: 0.35 }, 3);
  }
  around(5, (a) => m.bar(at(deg, 21.2, high - 0.7), [at(deg, 21.2, 0)[0] + sin(a) * 0.8, high + 0.35, at(deg, 21.2, 0)[2] + cos(a) * 0.8], 0.07, L.brass, 4));
}

/** The piece of the balcony that falls, in `SHARDS` parts, each about its own middle. */
export const SHARDS = 8;
export const shardAt = (i: number): Vec3 => at(HOUSE.lip + ((i % 4) + 0.5) * 2.5, i < 4 ? 24.2 : 28.7, 6);
export function shard(m: PaintMesh, i: number): void {
  const [cx, cy, cz] = shardAt(i);
  const [d0, d1] = [HOUSE.lip + (i % 4) * 2.5, HOUSE.lip + ((i % 4) + 1) * 2.5];
  const [q0, q1] = i < 4 ? [HOUSE.r0, 26.4] : [26.4, HOUSE.r1];
  const p = (deg: number, r: number, y: number): Vec3 => {
    const [x, , z] = at(deg, r, 0);
    return [x - cx, y - cy, z - cz];
  };
  const ivory = tint(L.ivory, i % 2 ? 0.71 : 0.66);
  m.quad(p(d0, q1, 6), p(d1, q1, 6), p(d1, q0, 6), p(d0, q0, 6), ivory, [0, 1, 0]);
  m.quad(p(d0, q0, 5.4), p(d1, q0, 5.4), p(d1, q1, 5.4), p(d0, q1, 5.4), L.char, [0, -1, 0]);
  for (const [a, b] of [[[d0, q0], [d1, q0]], [[d1, q0], [d1, q1]], [[d1, q1], [d0, q1]], [[d0, q1], [d0, q0]]] as const) m.twoSided(p(a[0], a[1], 5.4), p(b[0], b[1], 5.4), p(b[0], b[1], 6), p(a[0], a[1], 6), i < 4 ? L.crimson : L.oak);
  m.quad(p(d1 - 0.5, i < 4 ? 25.4 : 31, 6.01), p(d1, i < 4 ? 25.4 : 31, 6.01), p(d1, i < 4 ? 25.2 : 28, 6.01), p(d1 - 0.5, i < 4 ? 25.2 : 28, 6.01), L.ink, [0, 1, 0]);
  if (i < 4) balustrade(m, [p(d0, q0 + 0.2, 6), p(d1, q0 + 0.2, 6)], { body: L.ivory });
}

export function buildHouse(site: Site): void {
  const { mesh: m, next } = site;
  // The balcony: keys of ivory and ebony, side by side around the bend.
  const ids = [m.freshId(), m.freshId(), m.freshId()];
  const { r0, r1, from, lip, caught, to } = HOUSE;
  const plate = (d0: number, d1: number, q0: number, q1: number, y: number, look: typeof L.ivory): void => m.quad(at(d0, q1, y), at(d1, q1, y), at(d1, q0, y), at(d0, q0, y), look, [0, 1, 0]);
  const keyboard = (a: number, b: number): void => {
    const n = Math.round((b - a) / 3);
    for (let i = 0; i < n; i++) {
      const [d0, d1] = [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n];
      plate(d0 + 0.06, d1 - 0.06, r0 + 0.5, r1, 6, { ...tint(L.ivory, 0.66 + 0.05 * (i % 2)), id: ids[i % 2]! });
      if (![2, 6].includes(i % 7)) plate(d1 - 0.85, d1 + 0.85, r1 - 3, r1, 6.02, { ...L.ink, id: ids[2]! });
      plate(d0, d1, r0, r1, 5.985, L.ink);
      m.quad(at(d0, r1, 5.4), at(d0, r0, 5.4), at(d1, r0, 5.4), at(d1, r1, 5.4), L.char, [0, -1, 0]);
      m.twoSided(at(d0, r0, 4.9), at(d1, r0, 4.9), at(d1, r0, 6), at(d0, r0, 6), L.crimson);
      m.bar(at(d0, r0 - 0.05, 5), at(d1, r0 - 0.05, 5), 0.1, L.gilt, 5);
      m.bar(at(d0, r0 - 0.05, 5.8), at(d1, r0 - 0.05, 5.8), 0.08, L.gilt, 5);
      if (i % 2) mask(m, frameAt(m, ...at((d0 + d1) / 2, r0 - 0.12, 5.42), (d0 + d1) * DEG / 2 + PI), 0, 0, 0, 1, 1.1);
    }
    // The runner along the middle, violet like the night outside.
    const [cloth, braid] = [{ ...tint(L.violet, 0.76), id: m.freshId() }, { ...L.gilt, id: m.freshId() }];
    for (let i = 0; i < n; i++) plate(a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, 25.4, 27.6, 6.022, cloth);
    for (const r of [25.4, 27.6]) for (let i = 0; i < n; i++) plate(a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, r - 0.06, r + 0.06, 6.04, braid);
    balustrade(m, Array.from({ length: n + 1 }, (_, i) => at(a + ((b - a) * i) / n, r0 + 0.2, 6)), { body: L.ivory });
  };
  keyboard(from, lip);
  keyboard(caught, to);
  for (let i = 0; i < 7; i++) {
    m.box(-26.5, 5.96, 320.7 + i * 1.43, 9, 0.04, 1.39, { ...tint(L.ivory, 0.66 + 0.05 * (i % 2)), id: ids[i % 2]! }, "b");
    if (i !== 2 && i !== 6) m.box(-29.5, 5.99, 321.4 + i * 1.43, 3, 0.02, 0.7, { ...L.ink, id: ids[2]! });
  }
  m.box(-26.5, 5.4, 325.1, 9, 0.56, 10.3, L.char, "");
  m.box(-26.5, 6, 325.1, 2.2, 0.022, 10.3, tint(L.violet, 0.76));
  balustrade(m, [[-22.2, 6, 320], [-22.2, 6, 330]], { body: L.ivory });
  // Broken ends: boards and laths stick out over the gap, and a gilt edge shows from where he leaps.
  for (const [deg, way] of [[lip, 1], [caught, -1]] as const) for (let i = 0; i < 12; i++) {
    const r = r0 + 0.6 + i * 0.72;
    const long = 0.4 + next() * 1.3;
    m.bar(at(deg - way * 0.6, r, 5.7 - next() * 0.3), at(deg + (way * long) / 26.5 / DEG, r + (next() - 0.5) * 0.5, 5.6 - next() * 0.7), 0.06 + next() * 0.05, i % 3 ? L.oak : L.char, 4);
  }
  plate(lip - 1.1, lip - 0.5, r0 + 0.6, r1 - 0.3, 6.02, L.lamp);
  plate(caught + 0.5, caught + 1, r0 + 0.6, r1 - 0.3, 6.02, { ...L.lamp, glow: 0.8 });

  harpArch(site, 196, 12.4);
  harpArch(site, 214, 12.4);
  harpArch(site, 243, 12.4);
  harpArch(site, 262, 12.4);
  for (const deg of [186, 201, 216, 238, 254, 268]) {
    // Low lamps on the rail, like those on music stands.
    const p = at(deg, r0 + 0.25, 7);
    m.bar(p, [p[0], 7.5, p[2]], 0.03, L.brass);
    m.lathe(p[0], 7.42, p[2], [[0.2, 0], [0.08, 0.2], [0, 0.2]], fine(L.teal), 8);
    orb(m, p[0], 7.42, p[2], 0.07, L.flame, 6);
    light(site, ...at(deg, 25, 7.9), "#ffd6a0", 1.25, 8.5);
  }
  // The royal box behind him, where the balcony ends: two chairs, a crown over them.
  const royal = frameAt(m, ...at(157, 26.5, 6), 157 * DEG + PI / 2);
  for (const x of [-0.8, 0.8]) {
    royal.box(x, 0, -0.9, 0.8, 0.5, 0.7, L.crimson, { bevel: 0.05 });
    royal.box(x, 0.5, -1.2, 0.8, 1.2, 0.14, L.scarlet, { bevel: 0.05 });
    royal.box(x, 1.7, -1.2, 0.9, 0.1, 0.2, L.gilt);
  }
  drape(m, [at(155.2, 22.6, 0)[0], at(155.2, 22.6, 0)[2]], [at(155.2, 30.8, 0)[0], at(155.2, 30.8, 0)[2]], 6, 11.4, 10);
  light(site, ...at(160, 26.5, 8.4), "#ffc79a", 1.3, 8);

  // Boxes: one tier below and one above the balcony, and all three in the east, where he never walks.
  for (let i = 0; i < 20; i++) {
    const deg = 94 + i * 9.1;
    const wide = 2 * 24.4 * Math.tan(4.55 * DEG);
    const place = (r: number, y: number): Frame => frameAt(m, ...at(deg, r, y), deg * DEG + PI);
    loge(site, place(24.4, 0.6), wide * 0.97, i * 7 + 2);
    if (deg < 153) loge(site, place(24.4, 6), wide * 0.97, i * 5 + 1);
    loge(site, place(deg < 153 ? 24.4 : 30.9, 13), wide * (deg < 153 ? 0.97 : 1.24), i * 3 + 4, 3.6);
    if (i % 2 === 0) {
      light(site, ...at(deg, 21.6, 2.4), "#ffb385", 1, 8);
      if (deg < 153) light(site, ...at(deg, 21.4, 8), "#ffb385", 0.9, 8);
    }
    if (deg < 153) column(m, ...at(deg + 4.55, 23.9, -2.2), 19.6, 0.24, L.marble, 8);
  }
  // Beside the stage, before the bare side of the wing: two more boxes over one another, and a lamp between pilasters.
  for (const [x, k] of [[17.2, 0], [21.4, 1]] as const) {
    for (const [y, high] of [[-0.6, 4], [3.6, 4]] as const) loge(site, frameAt(m, x, y, 319.8, PI), 3.9, k * 2 + y * 5 + 4, high);
    column(m, x - 2.1, -2.2, 319.6, 10.4, 0.24, L.marble, 9);
    light(site, x, 2.4, 318, "#ffb385", 1.1, 8);
  }
  m.box(20.5, 7.9, 321, 12.6, 0.3, 3, L.gilt);
  m.box(20.6, -2.5, 324, 13.4, 0.3, 5, L.ink, "b");
  m.box(-20.6, -2.5, 324, 13.4, 0.3, 5, L.ink, "b");
  // The ribs of the roof that is no longer there.
  for (let i = 0; i < 10; i++) {
    const deg = 98 + i * 18.2;
    const rib = Array.from({ length: 9 }, (_, k): Vec3 => at(deg, 31 - 24 * (k / 8), 17.4 + 9 * sin((k / 8) * PI * 0.5)));
    m.wire(rib, 0.22, L.bronze, 5);
    m.wire(rib.map(([x, y, z]): Vec3 => [x, y - 0.3, z]), 0.07, L.gilt, 4);
  }
  for (const r of [7, 18.6]) m.wire(Array.from({ length: 21 }, (_, i) => at(90 + i * 9, r, r < 10 ? 26.4 : 23.7)), 0.16, L.gilt, 5);

  buildStalls(site);
}

function buildStalls(site: Site): void {
  const { mesh: m, next } = site;
  const y = -2.2;
  FACES.length = 0;
  m.box(0, y - 0.3, 306, 50, 0.3, 32, tint(L.wine, 0.7), "b");
  const f = frameAt(m, 0, 0, 0, 0);
  const ids = [m.freshId(), m.freshId(), m.freshId()];
  for (let row = 0; row < 14; row++) {
    const z = 299.4 + row * 1.42;
    const rise = (13 - row) * 0.1;
    const half = sqrt(Math.max(0, 20.6 ** 2 - (z - HOUSE.z) ** 2));
    m.box(0, y, z, half * 2, rise + 0.02, 1.42, tint(L.plum, row % 2 ? 0.9 : 1), "bn");
    for (let x = -Math.floor(half / 0.86) * 0.86; x <= half; x += 0.86) {
      if (Math.abs(x) < 0.9 || Math.abs(Math.abs(x) - 9.5) < 0.5) continue;
      // Where the chandelier comes down nobody sits.
      const under = Math.hypot(x + 11, z - 306.5) < 4.2;
      const taken = !under && next() < 0.36;
      if (!under || next() < 0.4) seat(f, x, y + rise, z, taken, ids);
      if (!taken) continue;
      const kind = Math.floor(next() * 60);
      guest(m, f, x, y + rise + 0.48, z, kind, false);
      FACES.push({ at: [x, y + rise + 1.33, z], kind });
    }
  }
  // The pit before the stage: stands with their little lamps, chairs, a double bass and a harp without players.
  m.box(0, -3.8, 323.4, 26, 0.3, 6.4, L.ink, "b");
  m.box(0, -3.5, 320.1, 26.4, 2.3, 0.3, L.walnut);
  m.box(0, -1.2, 320.1, 26.6, 0.14, 0.44, L.gilt);
  for (let i = 0; i < 22; i++) {
    const [x, z, turn] = [-11.6 + (i % 11) * 2.3 + next() * 0.4, 322 + Math.floor(i / 11) * 2.4 + next() * 0.4, (next() - 0.5) * 0.7 + PI];
    const s = frameAt(m, x, -3.5, z, turn);
    s.bar([0, 0, 0], [0, 1.1, 0], 0.025, L.iron, 4);
    s.sheet([[-0.32, 1.05, 0.08], [0.32, 1.05, 0.08], [0.32, 1.5, -0.1], [-0.32, 1.5, -0.1]], [0, 0.4, 1], fine(L.ivory));
    s.sheet([[-0.36, 1, 0.07], [0.36, 1, 0.07], [0.36, 1.52, -0.13], [-0.36, 1.52, -0.13]], [0, -0.4, -1], fine(L.ink));
    s.box(0, 1.52, -0.1, 0.3, 0.05, 0.14, L.lamp);
    if (i % 4 === 0) light(site, x, -1.6, z, "#ffce94", 0.8, 5.5);
  }
  for (const [x, turn] of [[-8.6, 0.4], [7.4, -0.5]] as const) {
    const b = frameAt(m, x, -3.5, 325.4, turn + PI);
    for (const [h, r] of [[0.5, 0.5], [1.15, 0.38]] as const) m.lathe(...b.at(0, h - 0.35, 0), [[r * 0.7, 0], [r, 0.2], [r * 0.95, 0.5], [r * 0.6, 0.7]], fine(L.oak), 9);
    b.box(0, 1.7, 0, 0.1, 1.1, 0.08, L.ink);
    b.box(0, 2.8, 0, 0.16, 0.24, 0.1, L.oak, { bevel: 0.03 });
    for (const s of [-0.03, 0.03]) b.bar([s, 0.6, 0.5], [s, 2.8, 0.07], 0.008, L.silver, 3);
  }
  // The lip of the stage: a gilt moulding, garlands, and the shells of the footlights.
  m.box(0, -3.6, 326.8, 30.2, 3.5, 0.34, L.plum, "b");
  m.box(0, -0.3, 326.7, 30.4, 0.26, 0.5, L.gilt);
  for (let i = -6; i <= 6; i++) {
    swag(m, [i * 2.3 - 1.1, -0.5, 326.58], [i * 2.3 + 1.1, -0.5, 326.58], 0.22, 0.4, [0, 0, -1], [L.scarlet, L.wine], 5);
    footlight(m, i * 2.3, 0, 327.12, 0);
  }
  for (const x of [-9, 0, 9]) light(site, x, 0.9, 328.4, "#ffd09a", 1.3, 8);
  // The prompter's shell in the middle.
  m.lathe(0, -0.05, 326.9, [[0.85, 0], [0.75, 0.36], [0.4, 0.62], [0, 0.7]], fine(L.walnut), 10);
  arch(frameAt(m, 0, 0, 326.4, PI), 0, 0, 1.7, 0.4, 0.06, L.gilt, 8, 0.7);
}
