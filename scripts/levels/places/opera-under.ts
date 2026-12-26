import { CAPSTAN, DECK, LIFT, RAMP, SACKS, THUNDER, TRAP } from "../../../src/levels/places/opera-plan";
import { type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { around, fine, frameAt, L, light, orb, type Site, tint } from "./opera-kit";

/** Behind the gilt: the rope deck over the wings, the shaft of the lift, and the room under the stage where thunder is kept. */

const { sin, cos, PI } = Math;

/** The drum of the ropes, 3.4 m, off `reference/views/opera-capstan`: a drum 146 cm across, a toothed wheel of 307, bars to 180 out. */
export function capstan(m: PaintMesh, x: number, y: number, z: number, turn: number): void {
  const f = frameAt(m, x, y, z, turn);
  for (const side of [-1, 1]) {
    f.box(0, 0, side * 1, 2.22, 0.2, 0.22, L.oak, { bevel: 0.04 });
    f.box(side * 1, 0.02, 0, 0.22, 0.2, 2.2, L.oak, { bevel: 0.04 });
    f.box(0, 0.2, side * 0.9, 2, 0.28, 0.2, L.walnut, { bevel: 0.04 });
    f.box(side * 0.9, 0.21, 0, 0.2, 0.26, 1.7, L.walnut, { bevel: 0.03 });
    f.box(0, 0.24, side * 0.5, 1.7, 0.2, 0.2, L.walnut, { bevel: 0.03 });
  }
  m.lathe(x, y + 0.42, z, [[0.705, 0], [0.705, 2.18], [0.3, 2.18]], fine(L.oak), 18);
  for (const h of [0.42, 0.76, 2.22, 2.54]) m.lathe(x, y + h, z, [[0.7, 0], [0.735, 0], [0.735, 0.075], [0.7, 0.075]], L.iron, 18);
  for (const [low, turns] of [[0.86, 9], [1.72, 8]] as const) for (let i = 0; i < turns; i++) m.lathe(x, y + low + i * 0.062, z, [[0.7, 0], [0.745, 0.03], [0.7, 0.06]], tint(L.rope, i % 2 ? 0.86 : 1), 16);
  around(4, (a) => {
    const g = frameAt(m, x, y + 1.51, z, turn + a);
    g.box(0, -0.12, 0.76, 0.26, 0.26, 0.14, L.walnut, { bevel: 0.03 });
    g.bar([0, 0, 0.7], [0, 0, 1.8], 0.06, L.pine, 7);
  });
  m.lathe(x, y + 2.6, z, [[0.21, 0], [0.21, 0.62], [0.36, 0.62], [0.36, 0.72], [0.2, 0.74], [0.2, 0.8], [0, 0.8]], fine(L.walnut), 10);
  // The wheel lies on its side: a rim of two courses, teeth under it, and eight spokes that slope up to the hub.
  m.lathe(x, y + 2.96, z, [[1.36, 0], [1.533, 0], [1.533, 0.14], [1.36, 0.14], [1.36, 0]], fine(L.oak), 28);
  around(8, (a) => m.bar([x + sin(a) * 0.3, y + 2.79, z + cos(a) * 0.3], [x + sin(a) * 1.4, y + 2.97, z + cos(a) * 1.4], 0.055, L.walnut, 4));
  around(36, (a) => m.turnedBox(x + sin(a) * 1.43, y + 2.86, z + cos(a) * 1.43, 0.09, 0.11, 0.12, a, L.pine));
  around(8, (a) => m.bar([x + sin(a) * 0.3, y + 3.24, z + cos(a) * 0.3], [x + sin(a) * 1.42, y + 3.08, z + cos(a) * 1.42], 0.055, L.oak, 4));
}

function planks(site: Site, x0: number, x1: number, z0: number, z1: number, y: number, wide: number, look: typeof L.oak, along = false): void {
  const { mesh: m, next } = site;
  const ids = [m.freshId(), m.freshId(), m.freshId()];
  const n = Math.round((along ? x1 - x0 : z1 - z0) / wide);
  for (let i = 0; i < n; i++) {
    const tone = { ...tint(look, 0.74 + 0.1 * (i % 3) + next() * 0.06), id: ids[i % 3]! };
    if (along) m.box(x0 + ((i + 0.5) * (x1 - x0)) / n, y - 0.1, (z0 + z1) / 2, (x1 - x0) / n - 0.03, 0.1, z1 - z0, tone, "");
    else m.box((x0 + x1) / 2, y - 0.1, z0 + ((i + 0.5) * (z1 - z0)) / n, x1 - x0, 0.1, (z1 - z0) / n - 0.03, tone, "");
  }
}

export function buildUnder(site: Site): void {
  const { mesh: m } = site;
  // The rope deck: boards, a pin rail with coils, and a grid far above from which everything hangs.
  const [x0, x1, z0, z1] = [DECK.x - DECK.hw, DECK.x + DECK.hw, DECK.z - DECK.hd, DECK.z + DECK.hd];
  planks(site, x0, x1, z0, z1, 6, 0.55, L.oak);
  m.box(DECK.x, 5.3, DECK.z, 16, 0.5, 22, L.char, "");
  // Under it, towards the stage: timbers and a boarded wall, where the ropes come down.
  m.box(-21.1, -0.4, DECK.z, 0.3, 5.8, 22.2, L.soot, "");
  const under = frameAt(m, -20.95, -0.3, DECK.z, PI / 2);
  for (let i = 0; i < 7; i++) {
    under.box(-10.6 + i * 3.53, 0, 0.12, 0.34, 5.8, 0.24, L.char, { bevel: 0.04 });
    if (i < 6) under.bar([-10.4 + i * 3.53, 0.4, 0.14], [-7.4 + i * 3.53, 5.3, 0.14], 0.1, L.walnut, 4);
  }
  for (const { z, pivot } of SACKS) {
    m.box(DECK.x, pivot, z, 17.4, 0.4, 0.34, L.char, "");
    // Where a sack has worn the boards, and an arrow of chalk for its way.
    m.box(DECK.x, 6.004, z, 9.4, 0.008, 1.1, tint(L.pine, 1.15));
    for (const side of [-1, 1]) for (const way of [-1, 1]) m.bar([DECK.x + side * 4.7, 6.018, z], [DECK.x + side * 4.1, 6.018, z + way * 0.45], 0.03, L.ivory, 3);
  }
  for (const x of [-35, -31, -27, -23]) m.box(x, 16.1, DECK.z, 0.26, 0.34, 22.4, L.char, "");
  for (let i = 0; i < 9; i++) {
    const z = 331.5 + i * 2.4;
    m.bar([-20.9, 6, z], [-20.9, 7.5, z], 0.05, L.iron);
    m.bar([-20.95, 7.2, z + 0.5], [-24 + (i % 3) * 0.7, 16.2, z + 0.5], 0.028, L.rope, 3);
    // Belaying pins with a coil on each.
    m.bar([-21.05, 6.75, z + 0.5], [-21.05, 7.35, z + 0.5], 0.04, L.brass, 5);
    m.wire(Array.from({ length: 9 }, (_, k): Vec3 => [-21.12, 6.72 - 0.34 * (1 - cos((k * PI) / 4)), z + 0.5 + 0.17 * sin((k * PI) / 4)]), 0.035, L.rope);
  }
  m.box(-20.95, 7.05, DECK.z, 0.16, 0.14, 21.6, L.walnut);
  // Weights of the flies stacked in their cradle, a lamp for the ropeman, his stool and his cup.
  for (let i = 0; i < 14; i++) m.box(-36.5, 6 + (i % 7) * 0.13, 334 + Math.floor(i / 7) * 0.9, 0.5, 0.12, 0.8, tint(L.iron, 0.9 + (i % 3) * 0.15));
  m.lathe(-35.9, 6, 336.6, [[0.2, 0], [0.18, 0.5], [0.24, 0.52], [0, 0.55]], fine(L.pine), 9);
  m.lathe(-35.9, 6.55, 336.6, [[0.05, 0], [0.06, 0.12]], L.ivory, 8);
  for (const [x, z] of [[-34, 333], [-25, 337.6], [-34, 343.4], [-25, 349]] as const) light(site, x, 8.6, z, "#a9cbff", 1.25, 9);
  for (const [x, z] of [[-35.8, 337], [-22.4, 341.6]] as const) {
    orb(m, x, 8.2, z, 0.14, L.lamp, 7);
    m.bar([x, 8.3, z], [x, 16.1, z], 0.02, L.iron, 3);
    light(site, x, 8.2, z, "#ffc487", 1.1, 7);
  }

  // The shaft ends in a pit; its ropes and guides stand behind the lift.
  m.box(LIFT.x, -5.5, LIFT.z, 11.8, 0.4, 12.9, L.char, "");
  for (const x of [-34.6, -25.4]) {
    m.box(x, 12.4, LIFT.z, 0.5, 0.4, 12, L.char, "");
    for (const z of [353, 363.4]) m.lathe(x, 11.7, z, [[0.4, -0.1], [0.46, -0.06], [0.36, 0], [0.46, 0.06], [0.4, 0.1]], L.iron, 14);
  }
  light(site, -30, -1.5, 358, "#ffa35c", 1.3, 9);
  light(site, -30, 9.4, 358, "#9fc2ff", 1.1, 9);

  buildTrap(site);
}

function buildTrap(site: Site): void {
  const { mesh: m, next } = site;
  const [x0, x1, z0, z1] = [TRAP.x - TRAP.hw, TRAP.x + TRAP.hw, TRAP.z - TRAP.hd, TRAP.z + TRAP.hd];
  planks(site, x0, x1, z0, z1, -5, 0.62, tint(L.oak, 0.95));
  m.box(TRAP.x, -5.6, TRAP.z, 20.6, 0.48, 21.6, L.char, "t");
  // The troughs of the thunder run: worn iron between two rails, chevrons at the mouths, and holes in the walls.
  for (const [lane, z] of THUNDER.lanes.entries()) {
    m.box(TRAP.x, -4.998, z, 20, 0.012, 1.42, tint(L.steel, 0.62));
    for (const side of [-1, 1]) m.box(TRAP.x, -4.998, z + side * 0.76, 20, 0.045, 0.12, L.iron);
    for (let i = 0; i < 10; i++) {
      const [x, way] = [-36.4 + i * 1.88, lane ? -1 : 1];
      for (const side of [-1, 1]) m.bar([x + way * 0.24, -4.978, z], [x - way * 0.12, -4.978, z + side * 0.42], 0.035, L.brass, 3);
    }
    for (const [wall, out] of [[x0, 1], [x1, -1]] as const) {
      const f = frameAt(m, wall, -5, z, (out * PI) / 2);
      for (let i = 0; i < 12; i++) f.sheet([[0, 0.8, 0.09], [0.86 * sin((i * PI) / 6), 0.8 + 0.8 * cos((i * PI) / 6), 0.09], [0.86 * sin(((i + 1) * PI) / 6), 0.8 + 0.8 * cos(((i + 1) * PI) / 6), 0.09], [0, 0.8, 0.09]], [0, 0, 1], L.ink);
      const ring = Array.from({ length: 13 }, (_, i): Vec3 => f.at(0.95 * sin((i * PI) / 6), Math.max(0.04, 0.8 + 0.92 * cos((i * PI) / 6)), 0.12));
      m.wire(ring, 0.1, L.iron, 6);
    }
  }
  // What holds the stage up: posts by the walls, and joists with light between the boards.
  for (let i = 0; i < 9; i++) {
    const z = 365.4 + i * 2.4;
    m.box(TRAP.x, 0.1, z, 20.6, 0.42, 0.32, L.char, "");
    if (i % 2 === 0) for (const x of [-37.6, -18.4]) m.box(x, -5, z, 0.42, 5.2, 0.42, L.walnut);
  }
  for (let i = 0; i < 16; i++) m.box(x0 + 0.65 + i * 1.25, 0.52, TRAP.z, 1.2, 0.1, 21.4, tint(L.oak, 0.6 + 0.1 * (i % 3)), "");
  for (let i = 0; i < 7; i++) m.box(-36.9 + i * 2.9 + next(), 0.51, TRAP.z, 0.04, 0.012, 20, { ...L.lamp, glow: 0.9 }, "");
  capstan(m, CAPSTAN.x, -5, CAPSTAN.z, 0.3);
  // Its ropes run off over sheaves to the lift and to the turning floor.
  const [cx, cz] = [CAPSTAN.x, CAPSTAN.z];
  for (const [x, z, r] of [[-26.6, 366, 0.72], [-19, 384.4, -0.72], [-32.4, 384.2, 0.5]] as const) {
    m.bar([cx + r * 0.4, -3.1, cz - 0.6], [x, 0, z], 0.045, L.rope, 5);
    m.lathe(x, -0.1, z, [[0.3, 0], [0.36, 0.05], [0.26, 0.1], [0.36, 0.15], [0.3, 0.2]], L.iron, 12);
  }
  // Wind and rain on the shelf: a drum of slats with a canvas over it, a long box of peas, a sheet of iron that thunders.
  const wind = frameAt(m, -36.6, -5, 366.6, PI / 2);
  for (const side of [-0.7, 0.7]) {
    wind.bar([side, 0, -0.5], [side * 0.92, 1.1, 0], 0.06, L.oak);
    wind.bar([side, 0, 0.5], [side * 0.92, 1.1, 0], 0.06, L.oak);
  }
  for (let i = 0; i < 12; i++) wind.bar([-0.62, 1.1 + 0.55 * sin((i * PI) / 6), 0.55 * cos((i * PI) / 6)], [0.62, 1.1 + 0.55 * sin((i * PI) / 6), 0.55 * cos((i * PI) / 6)], 0.045, L.pine, 4);
  for (let i = 1; i < 6; i++) {
    const p = (k: number): [number, number] => [1.1 + 0.62 * sin((k * PI) / 6), 0.62 * cos((k * PI) / 6)];
    const [[ay, az], [by, bz]] = [p(i - 0.5), p(i + 0.5)];
    wind.sheet([[-0.5, ay, az], [0.5, ay, az], [0.5, by, bz], [-0.5, by, bz]], [0, by - 1.1, bz], L.sack);
  }
  wind.bar([0.7, 1.1, 0], [1, 1.1, 0], 0.03, L.iron);
  wind.bar([1, 1.1, 0], [1, 0.75, 0.2], 0.03, L.iron);
  m.box(-26, -2.6, 385, 3.4, 0.05, 0.08, L.iron);
  for (let i = 0; i < 6; i++) m.twoSided([-27.3 + i * 0.45, -4.6, 384.8 + (i % 2) * 0.09], [-26.85 + i * 0.45, -4.6, 384.8 + ((i + 1) % 2) * 0.09], [-26.85 + i * 0.45, -2.6, 384.9], [-27.3 + i * 0.45, -2.6, 384.9], fine(tint(L.steel, i % 2 ? 0.5 : 0.62)));
  // Trunks, a painted moon that has set, and a swan boat's neck.
  for (const [x, z, turn, k] of [[-19.4, 367.8, 0.2, 1], [-19.2, 369, -0.1, 0.8], [-36.8, 379.4, 1.4, 1]] as const) {
    const f = frameAt(m, x, -5, z, turn);
    f.box(0, 0, 0, 1.3 * k, 0.62 * k, 0.75 * k, L.walnut, { bevel: 0.05 });
    f.box(0, 0.62 * k, 0, 1.34 * k, 0.16, 0.79 * k, L.oak, { bevel: 0.07 });
    for (const s of [-0.4, 0.4]) f.box(s * k, 0, 0, 0.09, 0.8 * k, 0.83 * k, L.brass);
  }
  const moon = frameAt(m, -18.6, -4.95, 380.2, -PI / 2 + 0.1);
  for (let i = 0; i < 20; i++) {
    const p = (k: number, r: number): Vec3 => [r * sin((k * PI) / 10), 1.35 + r * cos((k * PI) / 10), 0.06];
    moon.sheet([p(i, 1.3), p(i + 1, 1.3), p(i + 1, 0), p(i, 0)], [0, 0, 1], { ...fine(i % 5 ? L.ivory : L.blush), glow: 0.35 });
  }
  for (const s of [-1, 1]) moon.box(s * 0.4, 1.55, 0.1, 0.26, 0.09, 0.03, L.ink, { tilt: s * 0.15 });
  moon.box(0, 0.85, 0.1, 0.42, 0.07, 0.03, L.wine);
  light(site, -20, -3.2, 380.2, "#ffe7c0", 1, 6);
  for (const [x, z] of [[-28, 368], [-33.4, 374], [-24, 374.4], [-34, 383], [-26.6, 382]] as const) light(site, x, -1.9, z, "#ff9d58", 0.9, 8.5);
  for (const [x, z] of [[-30, 367.4], [-31, 379.4]] as const) {
    m.bar([x, 0.1, z], [x, -0.7, z], 0.025, L.iron, 3);
    m.lathe(x, -1.06, z, [[0.42, 0], [0.16, 0.34], [0.06, 0.4]], fine(L.teal), 12);
    orb(m, x, -1.04, z, 0.13, L.flame, 7);
  }

  // The way up: battens across a ramp, a rail of rope, and daylight of the wardrobe at its head.
  const ids = [m.freshId(), m.freshId()];
  for (let i = 0; i < 24; i++) {
    const [z, y] = [RAMP.z - RAMP.hd + ((i + 0.5) * RAMP.hd * 2) / 24, -5 + ((i + 0.5) * 5) / 24];
    const [dy, dz] = [2.5 / 24, RAMP.hd / 24];
    m.quad([-37, y - dy, z - dz], [-37, y + dy, z + dz], [-31, y + dy, z + dz], [-31, y - dy, z - dz], { ...tint(L.oak, i % 2 ? 0.95 : 1.08), id: ids[i % 2]! });
    m.box(RAMP.x, y - 0.02, z, 5.7, 0.05, 0.09, L.pine);
  }
  for (const x of [-36.85, -31.15]) {
    m.bar([x, -4.1, 385.3], [x, 0.9, 398.7], 0.05, L.rope, 5);
    for (let i = 0; i < 6; i++) m.bar([x, -5 + i, 385.4 + i * 2.66], [x, -4.05 + i, 385.4 + i * 2.66], 0.05, L.iron);
    for (const z of [389, 394.6]) light(site, RAMP.x, -5 + (z - 385) / 2.8 + 2.6, z, "#ffc08a", 0.9, 7);
  }
}
