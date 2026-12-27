import { DANCE, FLATS, RACKS, WARDROBE } from "../../../src/levels/places/opera-plan";
import { type Look, type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { around, chandelier, column, drape, fine, type Frame, frameAt, L, light, mask, orb, type Site, swag, tint } from "./opera-kit";

/** The wardrobe, where empty people hang in rows, and the ballroom, where they once danced. */

const { sin, cos, PI, max } = Math;

/** A gown on a hanger, or a coat with tails: `kind` settles which, and in what colours. Its hanger is at the height of `top`. */
function costume(m: PaintMesh, f: Frame, x: number, top: number, z: number, kind: number, k = 1, over = 0): void {
  const [cloth, trim] = ([[L.violet, L.gilt], [L.scarlet, L.wine], [L.teal, L.gilt], [L.brass, L.violet], [L.crimson, L.gilt], [L.lilac, L.violet], [L.teal, L.rose]] as const)[kind % 7]!;
  const [a, b] = [{ ...fine(cloth), id: m.freshId() }, { ...fine(tint(cloth, 0.76)), id: m.freshId() }];
  const coat = kind % 7 === 0 || kind % 7 === 2 || kind % 7 === 4;
  // Rows: how far down, half its width, half its depth. Off the front view: a waist at 45 cm, hems at 106 (coat 78).
  const rows = coat ? [[0, 0.06, 0.05], [0.06, 0.17, 0.09], [0.3, 0.15, 0.11], [0.45, 0.13, 0.1], [0.62, 0.17, 0.1], [0.82, 0.09, 0.05]] : [[0, 0.07, 0.06], [0.05, 0.15, 0.09], [0.28, 0.13, 0.11], [0.42, 0.09, 0.08], [0.6, 0.23, 0.16], [0.84, 0.29, 0.2], [1.08, 0.33, 0.22]];
  const n = 12;
  const at = (row: number, i: number): Vec3 => {
    const [down, w, d] = rows[row]!;
    const t = (i * PI * 2) / n;
    const fold = row > 3 && !coat ? 1 + 0.09 * cos(i * PI) : 1;
    return f.at(x + sin(t) * w! * fold * k, top - 0.12 - down! * k, z + cos(t) * d! * fold * k);
  };
  for (let row = 0; row < rows.length - 1; row++) for (let i = 0; i < n; i++) m.quad(at(row + 1, i), at(row + 1, i + 1), at(row, i + 1), at(row, i), i % 2 ? b : a);
  for (const side of [-1, 1]) {
    f.bar([x + side * 0.15 * k, top - 0.2, z], [x + side * 0.21 * k, top - 0.62 * k, z + 0.03], coat ? 0.05 : 0.04, a, 6);
    f.bar([x + side * 0.21 * k, top - 0.56 * k, z + 0.03], [x + side * 0.21 * k, top - 0.63 * k, z + 0.03], 0.062, trim, 6);
    f.bar([x, top - 0.08, z], [x + side * 0.16 * k, top - 0.18, z], 0.016, L.oak, 4);
  }
  f.bar([x, top - 0.08, z], [x, top + 0.06, z], 0.012, L.iron, 3);
  // The hook reaches over the pipe, which is so far away.
  if (over) f.bar([x, top + 0.06, z], [x, top + 0.06, z + over], 0.012, L.iron, 3);
  if (coat) for (let i = 0; i < 4; i++) f.box(x + 0.035, top - 0.28 - i * 0.09, z + 0.1, 0.03, 0.03, 0.03, L.gilt);
  else f.box(x, top - 0.12 - 0.44 * k, z, 0.21 * k, 0.05, 0.19 * k, trim);
}
/** A rail of costumes, 2.15 m, off `reference/views/opera-rail`; longer than there, so that it hides him. */
export function rail(m: PaintMesh, x: number, z: number, turn: number, hw: number, first: number): void {
  const f = frameAt(m, x, 0, z, turn);
  const w = hw - 0.08;
  for (const side of [-1, 1]) {
    f.bar([side * w, 0.13, 0], [side * w, 1.78, 0], 0.024, L.gilt, 7);
    f.bar([side * w, 0.24, -0.38], [side * w, 0.24, 0.38], 0.024, L.gilt, 6);
    for (const end of [-1, 1]) {
      f.bar([side * w, 0.24, end * 0.38], [side * w, 0.11, end * 0.38], 0.02, L.gilt, 5);
      f.bar([side * w - 0.02, 0.055, end * 0.38], [side * w + 0.02, 0.055, end * 0.38], 0.055, L.ink, 9);
    }
  }
  f.bar([-w, 0.24, 0], [w, 0.24, 0], 0.022, L.gilt, 6);
  f.bar([-w, 1.78, 0], [w, 1.78, 0], 0.026, L.gilt, 7);
  const n = Math.round((w * 2) / 0.27);
  for (let i = 0; i < n; i++) costume(m, f, -w + 0.39 + (i * (w * 2 - 0.78)) / (n - 1), 1.75, (i % 2) * 0.1 - 0.05, first + i * 3, 1, 0.05 - (i % 2) * 0.1);
  // Two hats on top and a box below.
  for (const [hx, look, plume] of [[-0.37 * hw, L.violet, L.gilt], [0.52 * hw, L.scarlet, L.teal]] as const) {
    const [px, py, pz] = f.at(hx, 1.8, 0);
    m.lathe(px, py, pz, [[0.26, 0.07], [0.22, 0], [0.17, 0.04], [0.15, 0.19], [0, 0.22]], fine(look), 9);
    for (let i = 0; i < 4; i++) f.bar([hx - 0.08, 1.92, 0], [hx - 0.2 + i * 0.09, 2.08 + (i % 2) * 0.04, 0.03 * i], 0.03, i % 2 ? plume : L.gilt, 4);
  }
  const [bx, by, bz] = f.at(-w * 0.6, 0.27, 0);
  m.lathe(bx, by, bz, [[0.2, 0], [0.2, 0.19], [0.215, 0.19], [0.215, 0.24], [0, 0.25]], fine(L.scarlet), 14);
}

/** A tailor's dummy with a dress that will never be finished. */
function dummy(m: PaintMesh, x: number, z: number, turn: number, kind: number): void {
  const f = frameAt(m, x, 0, z, turn);
  for (let i = 0; i < 3; i++) f.bar([0, 0.3, 0], [0.3 * sin((i * PI * 2) / 3), 0, 0.3 * cos((i * PI * 2) / 3)], 0.03, L.walnut);
  f.bar([0, 0.25, 0], [0, 1, 0], 0.035, L.walnut);
  costume(m, f, 0, 1.66, 0, kind, 1.12);
  m.lathe(x, 1.5, z, [[0.07, 0], [0.06, 0.12], [0.07, 0.14], [0, 0.17]], fine(L.sack), 8);
}

export function buildDance(site: Site): void {
  const { mesh: m, next } = site;
  const { x, z, hw, hd } = WARDROBE;
  // Herringbone under the costumes, and cuttings of cloth.
  m.box(x, -0.36, z, hw * 2 + 0.3, 0.3, hd * 2 + 0.3, L.char, "");
  const ids = [m.freshId(), m.freshId()];
  for (let i = 0; i < 16; i++) for (let j = 0; j < 12; j++) {
    const [px, pz] = [x - hw + 0.5 + i, z - 5.5 + j];
    const [a, b] = (i + j) % 2 ? [0.98, 0.31] : [0.31, 0.98];
    for (const k of [-1, 0, 1]) m.box(px + (a < b ? k * 0.33 : 0), -0.06, pz + (a < b ? 0 : k * 0.33), a, 0.06, b, { ...tint(L.pine, 0.62 + 0.09 * ((i + j) % 2) + 0.06 * k), id: ids[(i + j) % 2]! }, "bnsew");
  }
  RACKS.forEach((rack, i) => rail(m, rack.x, rack.z, 0, rack.hw, i * 2));
  dummy(m, -23.2, 399.8, -0.5, 3);
  dummy(m, -37.2, 410.4, 2.4, 1);
  dummy(m, -26, 410.5, 2.9, 5);
  // The seamstress's table: her machine, her shears, spools in every colour.
  const t = frameAt(m, -35.6, 0, 399.6, 0);
  t.box(-1.6, 0.72, 0.1, 1.4, 0.07, 0.7, L.oak, { bevel: 0.02 });
  for (const sx of [-2.2, -1]) for (const sz of [-0.2, 0.4]) t.bar([sx, 0, sz], [sx, 0.72, sz], 0.035, L.oak);
  t.box(-1.7, 0.79, 0.1, 0.42, 0.06, 0.2, L.ink);
  t.box(-1.52, 0.85, 0.1, 0.09, 0.26, 0.12, L.ink, { bevel: 0.02 });
  t.box(-1.68, 1.05, 0.1, 0.4, 0.09, 0.11, L.ink, { bevel: 0.03 });
  for (let i = 0; i < 6; i++) m.lathe(...t.at(-1.25 + (i % 3) * 0.12, 0.79, 0 + Math.floor(i / 3) * 0.14), [[0.04, 0], [0.025, 0.02], [0.025, 0.09], [0.04, 0.11], [0, 0.11]], fine([L.scarlet, L.teal, L.gilt, L.violet, L.rose, L.navy][i]!), 7);
  for (let i = 0; i < 22; i++) m.turnedBox(x - 7 + next() * 14, 0.006, z - 5 + next() * 10, 0.1 + next() * 0.24, 0.005, 0.08 + next() * 0.12, next() * 6, fine([L.scarlet, L.teal, L.lilac, L.rose, L.gilt][i % 5]!));
  for (const [px, pz] of [[-34.4, 402.6], [-28, 405.4], [-24, 402], [-34, 409.4], [-25, 409.4]] as const) light(site, px, 3.1, pz, "#ffd9b0", 1.15, 7.5);
  for (const px of [-33.6, -26.4]) {
    m.bar([px, 4.6, 405], [px, 3.3, 405], 0.02, L.iron, 3);
    m.lathe(px, 2.96, 405, [[0.4, 0], [0.12, 0.3], [0.05, 0.36]], fine(L.moss), 12);
    orb(m, px, 2.98, 405, 0.12, L.flame, 7);
  }
  for (const beam of [401, 405, 409]) m.box(x, 4.5, beam, hw * 2 + 0.6, 0.26, 0.24, L.walnut, "");

  buildBall(site);
}

function buildBall(site: Site): void {
  const { mesh: m } = site;
  const { x: cx, z: cz, r, turns } = DANCE;
  // Two short halls lead in and out: a runner, and swags over the doors.
  for (const [x, w] of [[-18.5, 7.2], [20, 10]] as const) {
    m.box(x, -0.3, cz, w, 0.3, 8, tint(L.blush, 0.72), "b");
    m.box(x, 0, cz, w, 0.02, 2.8, L.crimson);
    for (const s of [-1, 1]) m.box(x, 0, cz + s * 1.3, w, 0.034, 0.09, L.gilt);
  }
  for (const [x, out] of [[-15.9, 1], [16.1, -1]] as const) {
    swag(m, [x, 6.9, 401.2], [x, 6.9, 408.8], 0.8, 1.1, [out, 0, 0], [L.rose, L.lilac, L.violet]);
    for (const s of [-1, 1]) column(m, x, 0, cz + s * 3.9, 7.2, 0.3, L.blush);
    light(site, x + out * 1.6, 3.6, cz, "#ffd0b4", 1.2, 9);
  }
  // Parquet around the turning floor: rays of three woods, a wreath of brass, and the dancers' marks in chalk.
  const woods = [tint(L.blush, 0.76), tint(L.rose, 0.72), tint(L.pine, 0.92)].map((look): Look => ({ ...look, id: m.freshId() }));
  const p = (a: number, q: number, y = 0): Vec3 => [cx + sin(a) * q, y, cz + cos(a) * q];
  const N = 72;
  const [brass, gilt] = [{ ...L.brass, id: m.freshId() }, { ...L.gilt, id: m.freshId() }];
  for (let i = 0; i < N; i++) {
    const [a, b] = [(i * PI * 2) / N, ((i + 1) * PI * 2) / N];
    for (const [row, q] of [[0, turns + 0.12], [1, 12], [2, 14]] as const) {
      const far = [12, 14, r][row]!;
      m.quad(p(a, far), p(b, far), p(b, q), p(a, q), woods[(Math.floor(i / 3) + row) % 3]!, [0, 1, 0]);
    }
    m.quad(p(a, turns + 0.12, 0.02), p(b, turns + 0.12, 0.02), p(b, turns - 0.02, 0.02), p(a, turns - 0.02, 0.02), brass, [0, 1, 0]);
    for (const q of [12, 14]) m.quad(p(a, q + 0.05, 0.02), p(b, q + 0.05, 0.02), p(b, q - 0.05, 0.02), p(a, q - 0.05, 0.02), gilt, [0, 1, 0]);
  }
  m.lathe(cx, -0.5, cz, [[turns + 0.16, 0], [turns + 0.16, 0.48]], L.ink, 48);
  // Thirteen pairs of footprints dance around the edge: the last one is alone.
  for (let i = 0; i < 25; i++) {
    const a = 0.12 + i * 0.24;
    const [fx, , fz] = p(a, 13 + (i % 2) * 0.5);
    for (const s of [-1, 1]) m.turnedBox(fx + cos(a) * 0.12 * s, 0.006, fz - sin(a) * 0.12 * s, 0.09, 0.005, 0.26, a + PI / 2 + s * 0.2, fine(L.ivory));
  }
  // Two rings of light, high over the floor, and garlands from the wall to the middle.
  // All of it hangs from the ceiling on which he will walk later.
  const top = 6.7;
  chandelier(m, cx, 4.2, cz, 1);
  light(site, cx, 5.2, cz, "#ffe0c4", 1.9, 13);
  around(8, (a, i) => {
    const [ax, , az] = p(a + 0.2, 7.5);
    light(site, ax, 4.6, az, i % 2 ? "#ffd2bc" : "#d8c2ff", 1.05, 9);
    const [wx, , wz] = p(a + 0.2, 15.8);
    m.wire(Array.from({ length: 9 }, (_, k): Vec3 => [wx + ((cx - wx) * k) / 8, 7.4 + (top + 1.6 - 7.4) * (k / 8) - 0.9 * sin((k * PI) / 8), wz + ((cz - wz) * k) / 8]), 0.09, i % 2 ? L.rose : L.lilac, 5);
    for (let k = 1; k < 8; k += 2) orb(m, wx + ((cx - wx) * k) / 8, 7.28 + (top + 1.6 - 7.4) * (k / 8) - 0.9 * sin((k * PI) / 8), wz + ((cz - wz) * k) / 8, 0.13, L.lamp, 6);
  });
  // The guests who never left stand in front of the mirrors: columns with masks as tall as a child.
  around(10, (_, i) => {
    const deg = [-66, -40, -14, 14, 40, 66].concat([116, 144, 172, 200, 228])[i]!;
    const a = (deg * PI) / 180;
    const [sx, , sz] = p(a, 15.55);
    m.lathe(sx, 0, sz, [[0.36, 0], [0.36, 0.12], [0.2, 0.2], [0.17, 1.05], [0.3, 1.15], [0.3, 1.24], [0, 1.24]], fine(L.blush), 10);
    mask(m, frameAt(m, sx, 1.75, sz, a + PI), 0, 0, 0, i, 1.9);
  });
  // The gallery for the band, up over the north side, with chairs pushed back.
  const g = frameAt(m, cx, 6.2, cz + 15.4, PI);
  g.box(0, 0, -1.6, 10, 0.3, 3.2, L.rose, { bevel: 0.05 });
  for (let i = 0; i < 19; i++) m.lathe(...g.at(-4.8 + i * 0.533, 0.3, -0.12), [[0.05, 0], [0.09, 0.25], [0.04, 0.6], [0.06, 0.8]], fine(L.blush), 6);
  g.box(0, 1.1, -0.12, 10, 0.1, 0.24, L.gilt);
  for (let i = 0; i < 5; i++) {
    g.box(-3.6 + i * 1.8, 0.3, -1.5, 0.5, 0.5, 0.5, L.walnut);
    g.box(-3.6 + i * 1.8, 0.8, -1.72, 0.5, 0.7, 0.08, L.crimson);
  }
}

/** The floor that turns, about its own middle: a compass of eight points, a ring of notes, and slots for the scenery. */
export function turntable(m: PaintMesh): void {
  const { turns: r } = DANCE;
  const p = (a: number, q: number, y = 0): Vec3 => [sin(a) * q, y, cos(a) * q];
  const N = 48;
  const gilt = { ...L.gilt, id: m.freshId() };
  const woods = [tint(L.oak, 1.25), tint(L.rose, 0.66), tint(L.ivory, 0.8), tint(L.violet, 0.8)].map((look): Look => ({ ...look, id: m.freshId() }));
  for (let i = 0; i < N; i++) {
    const [a, b] = [(i * PI * 2) / N, ((i + 1) * PI * 2) / N];
    for (const [k, [q, far]] of ([[0, 3.2], [3.2, 6.6], [6.6, 8.6], [8.6, r - 0.04]] as const).entries()) m.quad(p(a, far), p(b, far), p(b, q), p(a, q), woods[k === 2 ? 2 + (Math.floor(i / 3) % 2) : (Math.floor(i / 6) + k) % 2]!, [0, 1, 0]);
    for (const q of [3.2, 6.6, 8.6]) m.quad(p(a, q + 0.05, 0.02), p(b, q + 0.05, 0.02), p(b, q - 0.05, 0.02), p(a, q - 0.05, 0.02), gilt, [0, 1, 0]);
  }
  for (let i = 0; i < 16; i++) {
    const [a, far, w] = [(i * PI) / 8, i % 2 ? 4.2 : 6.4, i % 2 ? 0.16 : 0.2];
    m.quad(p(a - w, 1.7, 0.022), p(a, far, 0.022), p(a, far, 0.022), p(a, 0, 0.022), i % 2 ? L.brass : L.gilt, [0, 1, 0]);
    m.quad(p(a, far, 0.022), p(a + w, 1.7, 0.022), p(a, 0, 0.022), p(a, far, 0.022), i % 2 ? L.bronze : L.brass, [0, 1, 0]);
  }
  around(12, (a) => {
    m.lathe(...p(a, 7.45, 0.004), [[0.17, 0], [0.17, 0.004], [0, 0.005]], L.ink, 9);
    m.bar(p(a + 0.02, 7.5, 0.01), p(a + 0.03, 8.35, 0.01), 0.03, L.ink, 3);
  });
  for (const { x, z, hw, turn } of FLATS) frameAt(m, x, 0.004, z, turn).box(0, 0, 0, hw * 2 + 0.2, 0.008, 0.5, L.ink);
}

/** A painted flat, its foot in the middle of the slot: a wood, a castle under the moon, a sea with a boat. */
export function flat(m: PaintMesh, kind: number, hw: number, high: number): void {
  const f = frameAt(m, 0, 0, 0, 0);
  for (const face of [1, -1]) {
    const g = frameAt(m, 0, 0, 0, face > 0 ? 0 : PI);
    const rows = [[L.navy, L.blue, L.teal], [L.violet, L.rose, L.wine], [L.navy, L.teal, L.blue]][kind]!;
    rows.forEach((look, i) => g.sheet([[-hw, (high * (2 - i)) / 3, 0.07], [hw, (high * (2 - i)) / 3, 0.07], [hw, (high * (3 - i)) / 3, 0.07], [-hw, (high * (3 - i)) / 3, 0.07]], [0, 0, 1], look));
    const disc = (x: number, y: number, r: number, look: Look, z = 0.09): void => {
      for (let i = 0; i < 12; i++) g.sheet([[x, y, z], [x + r * sin((i * PI) / 6), y + r * cos((i * PI) / 6), z], [x + r * sin(((i + 1) * PI) / 6), y + r * cos(((i + 1) * PI) / 6), z], [x, y, z]], [0, 0, 1], fine(look));
    };
    if (kind === 0) for (let i = 0; i < 6; i++) {
      const tx = -hw + 0.4 + i * 0.76;
      g.box(tx, 0, 0.1, 0.16, 1.5 + (i % 3) * 0.4, 0.05, L.char, { tilt: (i % 2 ? 1 : -1) * 0.04 });
      disc(tx, 2.1 + (i % 3) * 0.42, 0.52, i % 2 ? L.moss : tint(L.moss, 1.35), 0.11 + (i % 2) * 0.02);
    }
    if (kind === 1) {
      disc(1.1, 2.75, 0.44, L.ivory);
      for (const [cx, w, h] of [[-1.4, 0.7, 2.1], [-0.7, 0.9, 1.5], [0, 0.6, 2.5], [0.8, 0.9, 1.3]] as const) {
        g.box(cx, 0, 0.1, w, h, 0.05, tint(L.plum, 1.15));
        g.sheet([[cx - w * 0.6, h, 0.13], [cx + w * 0.6, h, 0.13], [cx, h + 0.7, 0.13], [cx, h + 0.7, 0.13]], [0, 0, 1], L.wine);
        g.box(cx, h * 0.62, 0.135, 0.12, 0.24, 0.02, L.lamp);
      }
    }
    if (kind === 2) {
      disc(-1.2, 2.8, 0.34, L.gilt);
      for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) disc(-hw + 0.28 + i * 0.58 + (row % 2) * 0.1, 0.2 + (2 - row) * 0.36, 0.33, [L.teal, L.blue, L.sky][row]!, 0.1 + (2 - row) * -0.004 + row * 0.012);
      g.sheet([[-0.2, 1.3, 0.16], [0.9, 1.3, 0.16], [0.65, 0.95, 0.16], [0, 0.95, 0.16]], [0, 0, 1], L.oak);
      g.sheet([[0.32, 1.35, 0.16], [0.95, 1.4, 0.16], [0.32, 2.5, 0.16], [0.32, 2.5, 0.16]], [0, 0, 1], L.ivory);
    }
  }
  // Its edge is cut out like leaves, waves or battlements, so nobody takes it for a wall.
  const n = 9;
  for (let i = 0; i < n; i++) {
    const x = -hw + ((i + 0.5) * hw * 2) / n;
    f.box(x, high - 0.02, 0, (hw * 2) / n - (kind === 1 ? 0.18 : 0.02), 0.16 + (kind === 1 ? 0.16 : max(0, sin(i * 1.7)) * 0.3), 0.1, [L.moss, L.plum, L.teal][kind]!);
  }
  for (const side of [-1, 1]) f.box(side * hw, 0, 0, 0.12, high, 0.2, L.gilt);
  f.box(0, 0, 0, hw * 2 + 0.1, 0.1, 0.24, L.pine);
}
export { drape };
