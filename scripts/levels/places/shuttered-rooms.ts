import { BED, CARTS, CISTERN, COLUMNS, COTS, CURBS, DAMPERS, FLUES, FOUNDRY_X, GAPS, GRATE, HOODS, LIFT, NORTH, OCULUS, PIERS, RAMP, RIM, SCREENS, SHAFT, SOUTH, WEIGHTS, Y } from "../../../src/levels/places/shuttered-plan";
import { hex, type Look, type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { drape, face, fine, flame, type Four, type Frame, frameAt, GAS, mixTone, rail, ROOM, scale, sconce, type Site, Skin, throwLight, TONE, vary } from "./shuttered-kit";
import { chain, hoop, planeOf, stone } from "./stairwell-kit";

/** What people have left in the expanded ×4 house, and what keeps it standing: everything here stands still. */

const { PI, sin, cos } = Math;
const [N, E, S, W] = [0, PI / 2, PI, -PI / 2];

// ---------- Light ----------

function lamps(site: Site): void {
  const at = (x: number, y: number, z: number, turn: number, power = 1, radius = 10): void => sconce(site, x, y + 2.05, z, turn, { power, radius });

  // Part 0: Vestibule, South Cross-Hall, East Parlour, Portrait Rotunda, West Shutter Cloister & Ramp 1
  at(2.05, Y.top, -18, E); at(7.95, Y.top, -12, W); at(5, Y.top, -7.95, N, 0.9);
  at(16, Y.top, -7.95, N); at(27.95, Y.top, -3, W);
  at(29.95, Y.top, 8, W, 1.05); at(29.95, Y.top, 16, W, 1.05); at(21, Y.top, 19.95, S, 0.95);
  at(10, Y.top, 2.05, N); at(0, Y.top, 2.05, N, 0.9); at(-10, Y.top, 10.05, N);
  at(-24, Y.top, 2.05, N); at(-41.95, Y.top, 8.8, E, 0.7); at(-41.95, Y.top, 14, E, 0.7); at(-31, Y.top, 25.95, S, 0.95);
  for (const z of [31, 38, 44]) at(-23.95, Y.top - ((z - RAMP.from) / (RAMP.to - RAMP.from)) * (Y.top - Y.paper), z, E, 0.95);

  // Part 1: Optician's Parlour, North Wallpaper Gallery, Dressmaker's Workroom, Banquet Pantry & Ramp 2
  at(-43.95, Y.paper, 56, E, 1.05); at(-43.95, Y.paper, 68, E, 1.05); at(-34.1, Y.paper, 75.95, S, 0.8);
  at(-19.8, Y.paper, 75.95, S, 1.05, 11); at(-36.0, Y.paper, 48.05, N, 1.05, 11);
  for (const x of [-14.0, -5.0, 5.5, 15.5, 22.0]) at(x, Y.paper, 66.45, S, 1.0);
  at(43.95, Y.paper, 60, W, 1.05); at(43.95, Y.paper, 71, W, 1.0); at(32, Y.paper, 75.95, S, 0.95);
  at(24.05, Y.paper, 69.5, E, 1.05, 11); at(41.95, Y.paper, 39.5, W, 1.05, 11);
  at(41.95, Y.paper, 50.2, W, 1.05); at(28.6, Y.paper, 36.05, N, 0.95);
  for (const z of [43, 36, 30]) at(23.95, Y.paper - ((RAMP.to - z) / (RAMP.to - RAMP.from)) * (Y.paper - Y.ward), z, W, 0.95);

  // Part 2: East Conservatory, Grand Curtain Ward, West Nursery & Ramp 3
  at(43.95, Y.ward, 11, W, 1.05); at(43.95, Y.ward, 21, W, 1.05); at(32, Y.ward, 4.05, N, 0.95);
  at(20, Y.ward, 2.05, N); at(-20, Y.ward, 2.05, N);
  for (const x of [7.5, 0, -7.5]) at(x, Y.ward + 1.55, 2.05, N, 0.85, 8);
  at(-45.95, Y.ward, 10, E, 1.05); at(-45.95, Y.ward, 21, E, 1.05); at(-34, Y.ward, 25.95, S, 0.95);
  for (const z of [31, 38, 44]) at(-23.95, Y.ward - ((z - RAMP.from) / (RAMP.to - RAMP.from)) * (Y.ward - Y.flue), z, E, 0.95);

  // Part 3: Broken Ash Rim, Sunken Wax Chapel, Great Flue Foundry
  at(-23.95, Y.flue, 54.5, E);
  for (const x of [-8.0, 0.0, 12.0, 21.0]) at(x, Y.flue, RIM.z1 - 0.05, S, 0.95);
  at(-17.95, Y.chapel, 78, E, 1.1, 11); at(-17.95, Y.chapel, 89, E, 1.0, 11);
  at(39.95, Y.chapel, 78, W, 1.1, 11); at(39.95, Y.chapel, 89, W, 1.0, 11);
  at(-6.0, Y.chapel, 68.05, N, 1.15, 13); at(10.0, Y.chapel, 68.05, N, 1.15, 13);
  at(11, Y.chapel, 93.95, S, 1.15, 12);
  throwLight(site, [11, Y.chapel + 2.1, 84.5], GAS, 1.35, 14, 6);
  for (const z of [23.5, 33.5, 43.5, 55.2]) at(FOUNDRY_X - 0.05, Y.foundry, z, W, 1.05, 11);
  at(16.05, Y.foundry, 30, E, 0.95); at(16.05, Y.foundry, 46, E, 0.95);

  // Part 4: Quiet Linen Vault, Oculus Bay & Dry Well Courtyard
  at(10, Y.linen, -7.95, N); at(20, Y.linen, -7.95, N); at(25.95, Y.linen, 0, W, 0.95);
  at(14.95, Y.linen, 16, W, 0.85); at(6.55, Y.linen, 16, E, 0.85);
  at(-27.95, Y.well, -2, E, 1.05); at(-27.95, Y.well, 12, E, 1.05); at(-25, Y.well, -11.95, N, 0.95);
  at(5.95, Y.well, 13, W, 0.95);

  // Part 5: Great Courtyard & Flooded Sub-Cistern
  for (const s of [-1, 1]) {
    at(s * (SHAFT.half - 0.05), Y.court + 0.5, 29.0, -s * E, 1.1, 12);
    at(s * (SHAFT.half - 0.05), Y.court + 0.5, 39.0, -s * E, 1.1, 12);
    at(s * (SHAFT.half - 0.05), Y.court + 0.5, 46.5, -s * E, 1.05, 12);
    at(s * 8.0, Y.court + 0.5, NORTH - 0.05, S, 1.0, 11);
    at(s * 10.0, Y.court + 0.5, SOUTH + 0.05, N, 0.95, 10);
  }
  for (const s of [-1, 1]) {
    for (const z of [66, 76, 86]) at(s * (CISTERN.x1 - 0.05), Y.cistern + 0.5, z, -s * E, 1.1, 12);
    at(s * 7, Y.cistern + 0.5, CISTERN.z1 - 0.05, S, 1.05, 12);
    at(s * 8, Y.cistern + 0.5, CISTERN.z0 + 0.05, N, 0.9, 10);
  }

  for (const { x, y, z } of HOODS) hoodLamp(site, x, y, z);
}

/** A ward lamp on a foot of iron, with a bell of glass over its flame. */
function hoodLamp(site: Site, x: number, y: number, z: number): void {
  const { mesh } = site;
  const iron = fine(TONE.iron, { id: mesh.freshId() });
  mesh.lathe(x, y, z, [[0.3, 0], [0.3, 0.05], [0.1, 0.12], [0.045, 0.24], [0.04, 1.5], [0.075, 1.54], [0.04, 1.6], [0.04, 1.75]], iron, 9);
  sconce(site, x, y + 1.95, z - 0.29, 0, { hood: true, power: 1.05, radius: 8 });
}

// ---------- Small things ----------

/** An oval frame on a wall, and in it somebody without eyes. */
export function portrait(site: Site, f: Frame, x: number, y: number, size: number): void {
  const { mesh, next } = site;
  const plane = planeOf(f.at(x, y, 0.03), f.way(1, 0, 0), f.way(0, 1, 0));
  const n = 10;
  const oval = (i: number, kx: number, ky: number, out = 0): Vec3 => f.at(x + sin((i / n) * PI * 2) * kx * size, y + cos((i / n) * PI * 2) * ky * size, 0.03 + out);
  const [back, wood] = [{ color: scale(TONE.mourning, 1.1), id: mesh.freshId() }, fine(vary(next, TONE.woodLit, 0.2), { id: mesh.freshId() })];
  for (let i = 0; i < n; i++) {
    face(mesh, [oval(i, 0.31, 0.41, 0.01), oval(i + 1, 0.31, 0.41, 0.01), f.at(x, y, 0.045), f.at(x, y, 0.045)], plane.n, back);
    face(mesh, [oval(i, 0.3, 0.4, 0.02), oval(i + 1, 0.3, 0.4, 0.02), oval(i + 1, 0.41, 0.51, 0.0), oval(i, 0.41, 0.51, 0.0)], plane.n, { ...wood, color: scale(wood.color, 1.1) });
  }
  const disc = (dx: number, dy: number, rx: number, ry: number, out: number, look: Look, m = 7): void => {
    const p = (i: number): Vec3 => f.at(x + (dx + sin((i / m) * PI * 2) * rx) * size, y + (dy + cos((i / m) * PI * 2) * ry) * size, 0.03 + out);
    for (let i = 0; i < m; i++) face(mesh, [p(i), p(i + 1), f.at(x + dx * size, y + dy * size, 0.03 + out), f.at(x + dx * size, y + dy * size, 0.03 + out)], plane.n, look);
  };
  const lean = (next() - 0.5) * 0.06;
  disc(lean, -0.27, 0.23, 0.13, 0.014, { color: scale(TONE.plum, 0.7), id: 12 });
  disc(lean, 0.075, 0.165, 0.2, 0.017, { color: scale(TONE.woodLit, 0.8), id: 14 });
  disc(lean, 0.035, 0.125, 0.165, 0.021, { color: TONE.skin, id: 13 });
  for (const s of [-1, 1]) disc(lean + s * 0.05, 0.05, 0.03, 0.022, 0.026, { color: TONE.soot, id: 15 }, 5);
}

/** A window as one sees it from inside: a frame, brick instead of glass, and a cloth that nobody draws any more. */
export function blindInside(site: Site, f: Frame, x: number, y: number, w = 1.15, h = 1.75, cloth = true): void {
  const { mesh, next } = site;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 2; c++) {
      const [bw, bh] = [w / 2, h / 4];
      const [x0, x1] = [-w / 2 + c * bw, -w / 2 + (c + 1) * bw];
      f.sheet([[x + x0 + 0.012, y + r * bh + 0.012, 0.03], [x + x1 - 0.012, y + r * bh + 0.012, 0.03], [x + x1 - 0.012, y + (r + 1) * bh - 0.012, 0.03], [x + x0 + 0.012, y + (r + 1) * bh - 0.012, 0.03]], [0, 0, 1], { color: vary(next, TONE.patch, 0.2), skin: Skin.stone, id: 60 + ((r + c) % 3) });
    }
  }
  f.sheet([[x - w / 2, y, 0.012], [x + w / 2, y, 0.012], [x + w / 2, y + h, 0.012], [x - w / 2, y + h, 0.012]], [0, 0, 1], { color: scale(TONE.lime, 0.5) });
  const wood: Look = fine(TONE.wood);
  for (const s of [-1, 1]) f.box(x + s * (w / 2 + 0.05), y - 0.05, 0.05, 0.11, h + 0.15, 0.1, wood);
  f.box(x, y + h, 0.06, w + 0.3, 0.13, 0.12, wood);
  f.box(x, y - 0.12, 0.09, w + 0.32, 0.08, 0.18, { ...wood, color: scale(TONE.wood, 1.35) }, { bevel: 0.015 });
  if (!cloth) return;
  f.bar([x - w / 2 - 0.25, y + h + 0.2, 0.17], [x + w / 2 + 0.25, y + h + 0.2, 0.17], 0.018, fine(TONE.iron));
  for (const s of [-1, 1]) {
    drape(mesh, frameAt(mesh, ...f.at(x + s * (w / 2 + 0.02), y, 0.17), Math.atan2(f.way(0, 0, 1)[0], f.way(0, 0, 1)[2])), -0.2, 0.2, h + 0.18, -0.35 + next() * 0.3, { color: TONE.mourning, id: mesh.freshId() }, { folds: 2, deep: 0.045, next, rows: 2 });
  }
}

/** Folded linen, one on the other. */
export function folded(site: Site, f: Frame, x: number, y: number, z: number, w: number, d: number, count: number): void {
  const { next } = site;
  for (let i = 0, up = y; i < count; i++) {
    const h = 0.055 + next() * 0.03;
    f.box(x + (next() - 0.5) * 0.03, up, z, w * (0.9 + next() * 0.1), h, d, fine(vary(next, next() < 0.2 ? TONE.linenDark : TONE.linen, 0.1)), { skip: "0" });
    up += h + 0.004;
  }
}

export function letters(site: Site, x: number, y: number, z: number, count: number, spread: number): void {
  const { mesh, next } = site;
  for (let i = 0; i < count; i++) {
    const [a, r, turn] = [next() * PI * 2, spread * next() ** 0.7, next() * PI];
    mesh.turnedBox(x + sin(a) * r, y + 0.004 + (1 - r / spread) * 0.12 * next(), z + cos(a) * r, 0.2, 0.012, 0.12, turn, fine(vary(next, TONE.bone, 0.12)));
  }
}

/** Pale prints of a paper pattern along a wall. */
export function damask(f: Frame, x0: number, x1: number, y0: number, y1: number, color = scale(TONE.paperDark, 0.82)): void {
  const look: Look = { color, id: 92 };
  let row = 0;
  for (let y = y0; y < y1; y += 0.52, row++) {
    for (let x = x0 + (row % 2) * 0.45; x < x1; x += 0.9) {
      const p = (dx: number, dy: number): Vec3 => [x + dx, y + dy, 0.007];
      f.sheet([p(0, -0.14), p(0.08, 0), p(0, 0.14), p(-0.08, 0)], [0, 0, 1], look);
    }
  }
}

/** A strip of carpet on a floor that may slope, with a paler edge. */
export function runner(mesh: PaintMesh, a: Vec3, b: Vec3, wide: number, color = mixTone(TONE.plum, TONE.slate, 0.3)): void {
  const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
  const long = Math.hypot(dx, dz);
  const [nx, nz] = [dz / long, -dx / long];
  const n = Math.max(1, Math.round(long / 2.2));
  const p = (k: number, side: number, up: number): Vec3 => [a[0] + dx * k + nx * side, a[1] + (b[1] - a[1]) * k + up, a[2] + dz * k + nz * side];
  for (let i = 0; i < n; i++) {
    const [k0, k1] = [i / n, (i + 1) / n];
    face(mesh, [p(k0, -wide / 2, 0.012), p(k1, -wide / 2, 0.012), p(k1, wide / 2, 0.012), p(k0, wide / 2, 0.012)], [0, 1, 0], { color: scale(color, i % 2 ? 0.94 : 1.04), id: 151 });
    for (const s of [-1, 1]) {
      face(mesh, [p(k0, s * (wide / 2 - 0.16), 0.016), p(k1, s * (wide / 2 - 0.16), 0.016), p(k1, s * (wide / 2 - 0.08), 0.016), p(k0, s * (wide / 2 - 0.08), 0.016)], [0, 1, 0], { color: scale(TONE.linenDark, 0.8), id: 152 });
    }
  }
}

/** A wax candle cluster with warm glowing tips. */
export function waxCandles(site: Site, x: number, y: number, z: number, count: number, spread = 0.25): void {
  const { mesh, next } = site;
  const wax: Look = fine(scale(TONE.bone, 1.12), { glow: 0.45 });
  for (let i = 0; i < count; i++) {
    const a = (i / Math.max(1, count)) * PI * 2 + next() * 0.4;
    const r = count === 1 ? 0 : 0.08 + next() * spread;
    const h = 0.22 + next() * 0.45;
    const [cx, cz] = [x + sin(a) * r, z + cos(a) * r];
    mesh.lathe(cx, y, cz, [[0.045, 0], [0.036, h * 0.6], [0.034, h]], wax, 6);
    flame(mesh, cx, y + h + 0.01, cz);
  }
}

// ---------- What stands in the way ----------

function piers(site: Site): void {
  const { mesh, next } = site;
  for (const { x, z, hw, turn = 0, low, high, tag } of PIERS) {
    const f = frameAt(mesh, x, low, z, turn);
    const tall = high - low;
    const chalky = tag === "bank";
    const rows = Math.max(3, Math.round(tall / 0.72));
    for (let r = 0; r < rows; r++) {
      const y = (r * tall) / rows;
      const base = chalky ? mixTone(TONE.lime, TONE.damp, r < 1 ? 0.7 : 0.15) : mixTone(TONE.patch, TONE.brick, 0.45);
      const shade = Math.max(0, Math.min(1, (y - 1.8) / 2.8)) * 0.65;
      f.box(0, y, 0, hw * 2 - (r % 2) * 0.03, tall / rows + 0.002, hw * 2 - (r % 2) * 0.03, { color: vary(next, mixTone(base, TONE.ink, shade), 0.08), skin: Skin.brick, id: 80 + (r % 3) }, { skip: "01" });
    }
    const bone: Look = { color: scale(TONE.bone, 0.85), skin: Skin.stone };
    f.box(0, 0, 0, hw * 2 + 0.1, 0.24, hw * 2 + 0.1, bone, { bevel: 0.03, skip: "0" });
    f.box(0, 1.02, 0, hw * 2 + 0.05, 0.1, hw * 2 + 0.05, bone, { skip: "0" });
    f.box(0, tall - 0.34, 0, hw * 2 + 0.16, 0.34, hw * 2 + 0.16, { ...bone, color: scale(bone.color, 0.6) }, { bevel: 0.03 });
    mesh.standsAt(x, z, hw, hw, 0.5, 0.5, turn);
  }
  for (const { x, z, low, turn = 0 } of CARTS) cart(site, frameAt(mesh, x, low, z, turn));
  for (const { x, z, low } of COTS) cot(frameAt(mesh, x, low, z, 0));
  for (const wall of CURBS) if (wall.shape === "post") curb(site, wall.x, wall.low, wall.z, wall.r);
  for (const wall of COLUMNS) {
    if (wall.shape !== "post") continue;
    mesh.lathe(wall.x, wall.low, wall.z, [[0.19, 0], [0.19, 0.12], [0.13, 0.2], [0.1, 0.3], [0.09, 2.6], [0.085, 3.7], [0.13, 3.78], [0.1, 3.86], [0.22, 4.16], [0.24, 4.4]], fine(TONE.ironLit), 8);
    for (const y of [1.1, 2.3]) mesh.lathe(wall.x, wall.low + y, wall.z, [[0.09, 0], [0.12, 0.03], [0.09, 0.07]], fine(TONE.brass), 8);
  }
}

/** A cart for linen, heaped; its edge is at 1.10 m. */
function cart(site: Site, f: Frame): void {
  const { next } = site;
  const wood: Look = fine(TONE.woodLit);
  for (const x of [-0.6, 0.6]) for (const z of [-0.33, 0.33]) {
    f.bar([x, 0.1, z - 0.03], [x, 0.1, z + 0.03], 0.1, fine(TONE.iron), 6);
    f.box(x, 0.1, z, 0.06, 0.98, 0.06, wood);
  }
  for (let i = 0; i < 3; i++) {
    const y = 0.28 + i * 0.24;
    for (const s of [-1, 1]) f.box(0, y, s * 0.38, 1.44, 0.17, 0.035, fine(vary(next, TONE.woodLit, 0.12)));
    for (const s of [-1, 1]) f.box(s * 0.71, y, 0, 0.035, 0.17, 0.74, fine(vary(next, TONE.woodLit, 0.12)));
  }
  f.box(0, 0.2, 0, 1.4, 0.05, 0.72, wood);
  for (const [x, w] of [[-0.36, 0.56], [0.3, 0.66]] as const) folded(site, f, x, 0.66, 0, w, 0.6, 5);
  drape(site.mesh, frameAt(site.mesh, ...f.at(0.2, 0, 0.43), Math.atan2(f.way(0, 0, 1)[0], f.way(0, 0, 1)[2])), -0.3, 0.3, 1.06, 0.4, { color: TONE.linen, id: site.mesh.freshId() }, { folds: 3, deep: 0.03, next, rows: 2 });
}

/** A cot of iron, made up and strapped down. Its head is at the wall. */
function cot(f: Frame): void {
  const iron = fine(TONE.ironLit);
  for (const [z, h] of [[-0.9, 1.25], [0.9, 0.86]] as const) {
    for (const s of [-1, 1]) f.bar([s * 0.43, 0, z], [s * 0.43, h, z], 0.026, iron, 5);
    f.bar([-0.43, h, z], [0.43, h, z], 0.026, iron, 5);
    for (let i = 1; i < 4; i++) f.bar([-0.43 + i * 0.215, 0.38, z], [-0.43 + i * 0.215, h, z], 0.011, iron, 4);
  }
  for (const s of [-1, 1]) f.bar([s * 0.43, 0.36, -0.9], [s * 0.43, 0.36, 0.9], 0.022, iron, 4);
  f.box(0, 0.36, 0, 0.84, 0.17, 1.76, fine(TONE.linenDark), { bevel: 0.025 });
  f.box(0, 0.53, 0.2, 0.86, 0.06, 1.34, fine(TONE.linen));
  f.box(0, 0.53, -0.66, 0.62, 0.11, 0.34, fine(scale(TONE.linen, 1.06)), { bevel: 0.03 });
  for (const z of [-0.1, 0.35, 0.78]) f.box(0, 0.585, z, 0.88, 0.012, 0.07, fine(TONE.woodLit));
}

/** The curb of a well: stones set in a round, an iron lid across them. */
function curb(site: Site, x: number, y: number, z: number, r: number): void {
  const { mesh, next } = site;
  const n = 8;
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < n; i++) {
      const [a0, a1] = [((i + (row % 2) * 0.5) / n) * PI * 2 + 0.02, ((i + 1 + (row % 2) * 0.5) / n) * PI * 2 - 0.02];
      const [y0, y1] = [row * 0.37, row * 0.37 + 0.36];
      const out = r - 0.02 + (row === 2 ? 0.02 : 0);
      const p = (a: number, rr: number, up: number): Vec3 => [x + sin(a) * rr, y + up, z + cos(a) * rr];
      const color = vary(next, mixTone(TONE.flag, TONE.damp, row ? 0.2 : 0.6), 0.12);
      stone(mesh, [p(a0, out - 0.3, y0), p(a0, out, y0), p(a1, out, y0), p(a1, out - 0.3, y0)], [p(a0, out - 0.3, y1), p(a0, out, y1), p(a1, out, y1), p(a1, out - 0.3, y1)], { color, skin: Skin.stone, map: 0 }, { bevel: row === 2 ? 0.04 : 0.02, edge: 1.2 });
    }
  }
  mesh.lathe(x, y + 0.98, z, [[r - 0.28, 0], [0.12, 0.05], [0, 0.05]], fine(TONE.iron), 10);
  mesh.bar([x - r * 0.55, y + 1.06, z], [x + r * 0.55, y + 1.06, z], 0.03, fine(TONE.ironLit), 5);
  mesh.standsAt(x, z, r * 0.8, r * 0.8, 0.5, 0.5);
}

// ---------- Room by room ----------

function vestibule(site: Site): void {
  const { mesh, next } = site;
  // Part 0: Entry Vestibule (2..8, -26..-8) — nailed front door & spilled letters.
  const f = frameAt(mesh, 5, Y.top, -26, N);
  f.box(0, 0, 0.05, 1.7, 2.75, 0.1, fine(TONE.wood));
  for (const s of [-1, 1]) for (const [y, h] of [[0.2, 0.75], [1.1, 1.25]] as const) f.box(s * 0.38, y, 0.11, 0.56, h, 0.03, fine(scale(TONE.wood, 1.35)), { bevel: 0.015 });
  for (const s of [-1, 1]) f.box(s * 0.95, 0, 0.08, 0.2, 2.9, 0.16, fine(TONE.skirt));
  f.box(0, 2.78, 0.08, 2.1, 0.28, 0.18, fine(TONE.skirt), { bevel: 0.02 });
  for (const [y, tilt] of [[0.6, 0.07], [1.3, -0.1], [1.95, 0.05]] as const) f.box(0, y, 0.18, 2.1, 0.2, 0.05, fine(vary(next, TONE.woodLit, 0.15)), { tilt, bevel: 0.01 });
  f.box(0, 1.02, 0.135, 0.3, 0.05, 0.02, fine(TONE.brass));
  letters(site, 5, Y.top, -24.5, 36, 0.9);
  for (const [x, z, turn] of [[7.95, -19, W], [2.05, -14, E], [-3.95, -3, E]] as const) blindInside(site, frameAt(mesh, x, Y.top, z, turn), 0, 1.25, 1.15, 1.3);

  // Hall stand.
  const g = frameAt(mesh, 2.05, Y.top, -21, E);
  g.box(0, 0, 0.09, 0.9, 2.1, 0.08, fine(TONE.wood), { bevel: 0.02 });
  for (const [x, y] of [[-0.3, 1.72], [0, 1.82], [0.3, 1.72]] as const) g.bar([x, y, 0.13], [x, y + 0.06, 0.3], 0.016, fine(TONE.brass));
  for (const x of [-0.3, 0.3]) mesh.lathe(...g.at(x, 1.76, 0.32), [[0.17, 0], [0.17, 0.02], [0.1, 0.03], [0.095, 0.15], [0, 0.16]], fine(TONE.mourning), 8);
  drape(mesh, frameAt(mesh, ...g.at(0, 0, 0.27), E), -0.16, 0.16, 1.8, 0.75, { color: TONE.plum, id: mesh.freshId() }, { folds: 2, deep: 0.05, next, rows: 2 });

  // Runners across vestibule, cross-hall, Portrait Rotunda, and Ramp 1.
  runner(mesh, [5, 0, -24.8], [5, 0, -2.5], 1.5);
  runner(mesh, [5, 0, -2.5], [24, 0, -2.5], 1.6);
  runner(mesh, [18, 0, 16], [-15, 0, 16], 1.7);
  runner(mesh, [-20, Y.top, RAMP.from], [-20, Y.paper, RAMP.to], 1.6);

  // East Reception Parlour (16..30, 2..20).
  const desk = frameAt(mesh, 28.6, Y.top, 11, W);
  desk.box(0, 0, 0, 3.8, 1.0, 0.9, fine(TONE.wood), { bevel: 0.02 });
  desk.box(0, 1.0, 0, 4.0, 0.06, 1.05, fine(TONE.woodLit), { bevel: 0.015 });
  desk.box(-0.9, 1.06, 0, 0.42, 0.22, 0.3, fine(TONE.brass)); // ledger / brass register
  letters(site, 28.2, Y.top + 1.06, 11.9, 8, 0.32);
  const eastWall = frameAt(mesh, 29.95, Y.top, 0, W);
  for (const z of [6, 11, 16]) portrait(site, eastWall, z, 1.95, 1.05);
  const parlourNorth = frameAt(mesh, 0, Y.top, 19.95, S);
  for (const x of [-21, -26]) portrait(site, parlourNorth, x, 1.9, 1.0);

  // Portrait Rotunda (-16..16, 10..20) & cross-hall wall.
  const southRotunda = frameAt(mesh, 0, Y.top, 2.05, N);
  for (const x of [-1.5, 4.0, 11.0]) portrait(site, southRotunda, x, 1.85, 1.0);
  for (const x of [1.5, 7.5]) blindInside(site, southRotunda, x, 1.2);
  const rotundaStep = frameAt(mesh, 0, Y.top, 10.05, N);
  for (const x of [-6.5, -10.5, -14.2]) portrait(site, rotundaStep, x, 1.85, 0.98);

  // West Shutter Cloister (-42..-16, 2..26): tall bricked shutter frames.
  const cloisterNorth = frameAt(mesh, 0, Y.top, 25.95, S);
  for (const x of [28, 33.5, 38.5]) blindInside(site, cloisterNorth, x, 0.9, 1.4, 2.2, false);
  const cloisterSouth = frameAt(mesh, 0, Y.top, 2.05, N);
  for (const x of [-21, -33, -37]) portrait(site, cloisterSouth, x, 1.85, 0.95);
}

function gallery(site: Site): void {
  const { mesh, next } = site;
  // North Wallpaper Gallery (-16..24, 52..66.5). On wall at z=66.5 facing S, local lx = -worldX.
  const wall = frameAt(mesh, 0, Y.paper, 66.45, S);
  damask(wall, -23.0, 15.2, 1.1, 3.6, hex("#4c6a33"));
  for (let x = -22.0; x < 15.0; x += 2.2) {
    const worldX = -x;
    if (WEIGHTS.some((w) => Math.abs(worldX - w.x) < 1.25) || [-14.0, -5.0, 5.5, 15.5, 22.0].some((w) => Math.abs(worldX - w) < 0.7)) continue;
    portrait(site, wall, x, 1.72 + (next() - 0.5) * 0.14, 0.95 + next() * 0.3);
  }
  // Three weight niches behind the gliding screens.
  for (const w of WEIGHTS) {
    const x = -w.x;
    wall.box(x, 0.7, 0.02, 1.15, 1.6, 0.05, { color: TONE.soot });
    for (const s of [-1, 1]) wall.box(x + s * 0.6, 0.55, 0.06, 0.14, 1.9, 0.14, fine(TONE.wood), { bevel: 0.02 });
    for (const y of [0.55, 2.35]) wall.box(x, y, 0.06, 1.34, 0.14, 0.16, fine(TONE.wood), { bevel: 0.02 });
    wall.bar([x, 1.75, 0.2], [x, 3.5, 0.2], 0.02, fine(TONE.ironLit));
  }
  wall.bar([-11.0, 3.5, 0.2], [11.0, 3.5, 0.2], 0.022, fine(TONE.ironLit));
  // Rails for the three gliding screens.
  for (const z of [SCREENS.z - 0.12, SCREENS.z + 0.12]) mesh.box(0, Y.paper, z, 26.0, 0.02, 0.04, fine(TONE.ironLit));
  runner(mesh, [-15.2, Y.paper, 59.5], [22.0, Y.paper, 59.5], 1.8);
  runner(mesh, [20, Y.paper, RAMP.to], [20, Y.ward, RAMP.from], 1.6);

  // NW Optician's Parlour (-44..-16, 48..76): runner, central optical table, brass display stands & bricked windows.
  const optWest = frameAt(mesh, -43.95, Y.paper, 0, E);
  for (const z of [58, 69]) blindInside(site, optWest, -z, 1.2);
  for (const [dx, dz] of [[-42.7, 60.5], [-42.7, 66.5], [-36, 74.6], [-24, 74.6]] as const) {
    mesh.lathe(dx, Y.paper, dz, [[0.28, 0], [0.06, 0.08], [0.045, 0.85], [0.36, 0.9], [0.36, 0.95], [0, 0.95]], fine(TONE.brass), 8);
    mesh.lathe(dx, Y.paper + 0.95, dz, [[0.08, 0], [0.16, 0.18], [0.16, 0.28], [0.04, 0.34]], fine(TONE.glass, { glow: 0.28 }), 8);
  }
  runner(mesh, [-38.5, Y.paper, 56.0], [-19.5, Y.paper, 56.0], 1.6);

  // Dressmaker's Workroom (24..44, 52..76): cutting tables, dress forms & hanging velvet drapes.
  const dressEast = frameAt(mesh, 43.95, Y.paper, 0, W);
  for (const z of [56, 62, 68, 72.5]) {
    drape(mesh, frameAt(mesh, ...dressEast.at(z, 0, 0.15), W), -1.4, 1.4, 3.0, 0.18, { color: vary(next, TONE.plum, 0.14), id: mesh.freshId() }, { folds: 4, deep: 0.07, next, torn: 0.16, rows: 3 });
    dressEast.bar([z - 1.5, 3.02, 0.16], [z + 1.5, 3.02, 0.16], 0.02, fine(TONE.brass));
  }

  // NE Silver Banquet Pantry (24..42, 36..52): runner connecting pantry & workroom, long banquet table, sideboard, chairs & platters.
  runner(mesh, [34.0, Y.paper, 40.0], [34.0, Y.paper, 71.0], 1.8);
  // The table itself is laid twice: `shuttered-night-1-moves` has it.
  mesh.lathe(33.2, Y.paper + 0.86, 56.0, [[0.3, 0], [0.32, 0.04], [0.18, 0.06], [0, 0.06]], fine(TONE.ironLit), 9);
  waxCandles(site, 34.0, Y.paper + 0.86, 56.0, 3, 0.14);
}

function ward(site: Site): void {
  const { mesh, next } = site;
  const y = Y.ward;

  // Matron's Catwalk: floor(-14, 13.4, 2.2, 4.4, Y.catwalk).
  const cwPlanks = 48;
  const cwStart = -14;
  const cwSpan = 27.4;
  for (let i = 0; i < cwPlanks; i++) {
    const w = cwSpan / cwPlanks;
    mesh.box(cwStart + (i + 0.5) * w, Y.catwalk - 0.05, 3.3, w - 0.02, 0.05, 2.2, { color: vary(next, TONE.board, 0.18), skin: Skin.wood, id: 160 + (i % 3) }, "");
  }
  for (const z of [2.32, 3.3, 4.28]) mesh.box(-0.3, Y.catwalk - 0.17, z, cwSpan, 0.12, 0.07, fine(TONE.iron), "");
  for (let x = -13.2; x <= 12.8; x += 3.25) mesh.bar([x, Y.catwalk - 0.1, 4.3], [x, y + ROOM, 4.3], 0.022, fine(TONE.ironLit), 4);

  // Hanging curtains between the 8 strapped iron cots.
  for (const x of [-10.75, -7.25, -3.75, 0, 3.75, 7.25, 10.75]) {
    drape(mesh, frameAt(mesh, x, y, 3.35, E), -0.95, 0.95, 1.85, 0.14, { color: vary(next, TONE.linenDark, 0.1), id: mesh.freshId() }, { folds: 4, deep: 0.05, next, torn: 0.2, rows: 3 });
    mesh.bar([x, y + 1.88, 2.35], [x, y + 1.88, 4.35], 0.014, fine(TONE.ironLit));
  }

  // Four soot transoms above the part-2 ASH strips.
  for (const x of [10.0, 1.5, -7.0, -15.5]) vent(frameAt(mesh, x, y + 3.05, 2.05, N), 2.4, 0.8);
  const southWall = frameAt(mesh, 0, y, 2.05, N);
  for (const x of [19, -20.5]) blindInside(site, southWall, x, 1.15);

  // Washbasins.
  for (const [x, z] of [[21.5, 14.0], [-22.5, 14.0]] as const) {
    for (let i = 0; i < 3; i++) mesh.bar([x + sin(i * 2.1) * 0.24, y, z + cos(i * 2.1) * 0.24], [x + sin(i * 2.1) * 0.15, y + 0.78, z + cos(i * 2.1) * 0.15], 0.014, fine(TONE.ironLit), 4);
    mesh.lathe(x, y + 0.74, z, [[0.08, 0], [0.24, 0.12], [0.27, 0.14], [0.22, 0.1], [0, 0.06]], fine(TONE.linen), 10);
  }

  // East Specimen Conservatory (24..44, 4..26): racks with green glass specimen jars.
  const jarGlass: Look = { color: hex("#6e9e86"), glow: 0.28, id: 185 };
  for (const [rx, rz, turn] of [[33.0, 14.0, 0], [43.3, 14.5, W]] as const) {
    const rack = frameAt(mesh, rx, y, rz, turn);
    const wide = turn === 0 ? 6.4 : 4.8;
    for (const s of [-1, 1]) rack.box(s * (wide / 2), 0, 0, 0.08, 2.25, 0.56, fine(TONE.iron));
    for (const sy of [0.35, 1.0, 1.65, 2.15]) rack.box(0, sy, 0, wide, 0.04, 0.52, fine(TONE.woodLit));
    for (let i = 0; i < 6; i++) {
      const jx = -wide / 2 + 0.55 + (i * (wide - 1.1)) / 5;
      for (const sy of [0.39, 1.04, 1.69]) {
        if (next() < 0.22) continue;
        mesh.lathe(...rack.at(jx, sy, 0), [[0.09, 0], [0.11, 0.08], [0.1, 0.34], [0.06, 0.4], [0, 0.42]], jarGlass, 7);
      }
    }
  }

  // West Rocking Nursery (-46..-24, 2..26): timber rafters, quiet wooden cradles & blind windows.
  const nurseryWest = frameAt(mesh, -45.95, y, 0, E);
  for (const z of [8, 16, 22]) blindInside(site, nurseryWest, -z, 1.15);
  for (const z of [6, 12, 18, 23]) mesh.box(-35.0, y + ROOM - 0.34, z, 21.8, 0.26, 0.28, fine(TONE.wood), "");
  for (const [cx, cz, turn] of [[-35.0, 5.2, 0.15], [-30.0, 5.2, -0.25], [-37.5, 17.5, 0.4]] as const) {
    const c = frameAt(mesh, cx, y, cz, turn);
    const wood: Look = fine(TONE.woodLit);
    for (const s of [-0.45, 0.45]) c.bar([s, 0.05, -0.45], [s, 0.05, 0.45], 0.04, fine(TONE.wood), 5);
    c.box(0, 0.18, 0, 0.96, 0.42, 0.58, wood, { bevel: 0.02 });
    c.box(0, 0.32, 0, 0.86, 0.22, 0.46, fine(TONE.linen));
  }
  const chest = frameAt(mesh, -35.0, y, 24.8, S);
  chest.box(0, 0, 0, 1.5, 0.62, 0.72, fine(TONE.wood), { bevel: 0.02 });
  chest.box(0, 0.62, 0, 1.58, 0.09, 0.78, fine(TONE.woodLit), { bevel: 0.02 });
}

/** An opening with slats of iron, blackened around it. */
function vent(f: Frame, w: number, h: number): void {
  f.sheet([[-w / 2 - 0.3, -0.35, 0.012], [w / 2 + 0.3, -0.35, 0.012], [w / 2 + 0.1, h + 0.5, 0.012], [-w / 2 - 0.1, h + 0.5, 0.012]], [0, 0, 1], { color: scale(TONE.soot, 1.5), skin: Skin.plaster });
  f.sheet([[-w / 2, 0, 0.02], [w / 2, 0, 0.02], [w / 2, h, 0.02], [-w / 2, h, 0.02]], [0, 0, 1], { color: scale(TONE.soot, 0.6) });
  const iron = fine(TONE.ironLit);
  for (const s of [-1, 1]) f.box(s * (w / 2 + 0.05), -0.06, 0.05, 0.1, h + 0.12, 0.1, iron);
  for (const y of [-0.1, h]) f.box(0, y, 0.05, w + 0.2, 0.1, 0.1, iron);
  const n = Math.max(2, Math.round(h / 0.24));
  for (let i = 0; i < n; i++) f.box(0, (i + 0.35) * (h / n), 0.07, w, 0.03, 0.12, fine(TONE.iron));
}

/** The mouth of a flue at the foot of a wall: a hood of iron, bars before the dark, and the pipe that goes up from it. */
function mouth(site: Site, f: Frame, up: number): void {
  const iron = fine(TONE.iron, { id: site.mesh.freshId() });
  const lit = fine(TONE.ironLit, { id: site.mesh.freshId() });
  f.sheet([[-1.3, 0.006, 0.05], [1.3, 0.006, 0.05], [0.9, 0.006, 1.7], [-0.9, 0.006, 1.7]], [0, 1, 0], { color: scale(TONE.soot, 1.7), skin: Skin.stone });
  f.sheet([[-0.8, 0.05, 0.03], [0.8, 0.05, 0.03], [0.8, 1.75, 0.03], [-0.8, 1.75, 0.03]], [0, 0, 1], { color: scale(TONE.soot, 0.45) });
  for (const s of [-1, 1]) f.box(s * 0.88, 0, 0.12, 0.18, 1.85, 0.26, lit, { bevel: 0.025 });
  f.box(0, 1.75, 0.13, 1.95, 0.16, 0.3, lit, { bevel: 0.025 });
  for (let i = 0; i < 6; i++) f.bar([-0.68 + i * 0.272, 0.05, 0.13], [-0.68 + i * 0.272, 1.75, 0.13], 0.02, iron, 4);
  for (const y of [0.5, 1.15]) f.box(0, y, 0.12, 1.6, 0.05, 0.05, iron);
  const four = (w: number, d: number, y: number): Four => [[-w, y, 0.02], [w, y, 0.02], [w, y, d], [-w, y, d]].map((p) => f.at(...(p as [number, number, number]))) as unknown as Four;
  stone(site.mesh, four(0.98, 0.3, 1.91), four(0.36, 0.34, 2.6), iron, { bevel: 0.01 });
  f.bar([0, 2.55, 0.2], [0, up, 0.2], 0.21, lit, 8);
  for (let y = 3.0; y < up; y += 1.1) f.bar([0, y, 0.2], [0, y + 0.08, 0.2], 0.25, iron, 8);
}

function flue(site: Site): void {
  const { mesh, next } = site;

  // Broken Ash Rim (z = 52..57.6, Y.flue = -21.5).
  for (const x of [-12.6, -4.0, 4.0]) vent(frameAt(mesh, x, Y.flue + 0.7, RIM.z1 - 0.05, S), 2.5, 1.3);
  for (const { from, to } of GAPS) {
    for (const [x, s] of [[from, 1], [to, -1]] as const) {
      for (let i = 0; i < 6; i++) {
        const z = RIM.z0 + 0.4 + i * 0.85;
        const out = 0.08 + next() * 0.32;
        mesh.box(x + (s * out) / 2 - s * 0.05, Y.flue - 0.5 - next() * 0.3, z, out + 0.1, 0.42 + next() * 0.06, 0.52, { color: vary(next, mixTone(TONE.flag, TONE.brick, 0.3), 0.15), skin: Skin.stone }, "");
        if (i % 2) mesh.wire([[x, Y.flue - 0.3, z], [x + s * 0.4, Y.flue - 0.36, z + 0.05], [x + s * (0.6 + next() * 0.3), Y.flue - 0.6 - next() * 0.3, z]], 0.015, fine(TONE.ironLit), 3);
      }
    }
  }
  mesh.bar([-22, Y.flue + 3.75, RIM.z1 - 0.25], [26, Y.flue + 3.75, RIM.z1 - 0.25], 0.12, fine(TONE.ironLit), 6);

  // Sunken Wax Chapel (-18..40, 68..94, Y.chapel = -25.5).
  const altar = frameAt(mesh, 11, Y.chapel, 84.5, 0);
  altar.box(0, 0, 0, 4.4, 0.22, 1.8, { color: scale(TONE.bone, 0.72), skin: Skin.stone }, { bevel: 0.03 });
  altar.box(0, 0.22, 0, 3.6, 0.96, 1.1, { color: mixTone(TONE.flag, TONE.damp, 0.3), skin: Skin.stone }, { bevel: 0.025 });
  altar.box(0, 1.18, 0, 3.9, 0.08, 1.3, fine(TONE.linen), { bevel: 0.02 });
  waxCandles(site, 9.8, Y.chapel + 1.26, 84.5, 5, 0.22);
  waxCandles(site, 11.0, Y.chapel + 1.26, 84.5, 7, 0.28);
  waxCandles(site, 12.2, Y.chapel + 1.26, 84.5, 5, 0.22);
  for (const [px, pz] of [[-6, 75], [6, 75], [-6, 84], [6, 84]] as const) {
    waxCandles(site, px, Y.chapel, pz + 1.1, 4, 0.35);
  }
  // Wooden pews along south nave edge & Gothic overhead ribs spanning the nave piers.
  for (const [px, pz] of [[-11, 72.0], [0, 72.0], [11, 72.0], [0, 74.8], [14, 74.8]] as const) {
    const pew = frameAt(mesh, px, Y.chapel, pz, 0);
    pew.box(0, 0.42, 0, 3.6, 0.06, 0.46, fine(TONE.woodLit));
    pew.box(0, 0.48, -0.2, 3.6, 0.56, 0.06, fine(TONE.wood));
    for (const s of [-1.65, 1.65]) pew.box(s, 0, 0, 0.09, 0.96, 0.48, fine(TONE.wood));
  }
  for (const pz of [75, 84]) {
    mesh.bar([-6, Y.chapel + 3.9, pz], [0, Y.chapel + ROOM - 0.15, pz], 0.22, { color: scale(TONE.bone, 0.58), skin: Skin.stone }, 6);
    mesh.bar([6, Y.chapel + 3.9, pz], [0, Y.chapel + ROOM - 0.15, pz], 0.22, { color: scale(TONE.bone, 0.58), skin: Skin.stone }, 6);
  }
  for (const px of [-6, 6]) mesh.bar([px, Y.chapel + 3.9, 75], [px, Y.chapel + 3.9, 84], 0.22, { color: scale(TONE.bone, 0.58), skin: Skin.stone }, 6);

  // Great Flue Foundry (16..42, 16..56, Y.foundry = -28.5): 6 roaring flues along x = FOUNDRY_X.
  for (const { mouth: at } of FLUES) mouth(site, frameAt(mesh, FOUNDRY_X - 0.05, Y.foundry, at.z, W), ROOM);
  for (const pz of [24, 34, 44]) mesh.bar([31, Y.foundry + 3.6, pz], [FOUNDRY_X - 0.7, Y.foundry + 3.9, pz], 0.16, fine(TONE.ironLit), 6);
  mesh.bar([FOUNDRY_X - 0.7, Y.foundry + 3.9, 17.0], [FOUNDRY_X - 0.7, Y.foundry + 3.9, 55.2], 0.15, fine(TONE.ironLit), 6);
  mesh.bar([FOUNDRY_X - 0.7, Y.foundry + 3.45, 17.0], [FOUNDRY_X - 0.7, Y.foundry + 3.45, 55.2], 0.08, fine(TONE.iron), 6);
  mesh.bar([17.0, Y.foundry + 3.9, 55.2], [FOUNDRY_X - 0.7, Y.foundry + 3.9, 55.2], 0.14, fine(TONE.ironLit), 6);
  for (const [ax, az, r] of [[40.2, 23.5, 0.9], [40.2, 38.5, 0.85], [39.8, 49.0, 0.7], [19.0, 52.0, 0.95], [18.5, 29.0, 0.65]] as const) {
    mesh.lathe(ax, Y.foundry, az, [[r, 0], [r * 0.7, r * 0.2], [r * 0.3, r * 0.42], [0, r * 0.47]], { color: scale(TONE.soot, 2.2), skin: Skin.stone, map: 201 }, 8);
  }
  mesh.bar([39.6, Y.foundry + 0.3, 24.0], [40.8, Y.foundry + 1.5, 24.8], 0.018, fine(TONE.woodLit), 4);
}

function linen(site: Site): void {
  const { mesh, next } = site;
  const y = Y.linen;
  // Quiet Linen Vault (4..26, -8..8): shelves heaped with folded sheets.
  const shelf = (f: Frame, from: number, to: number): void => {
    const n = Math.max(1, Math.round((to - from) / 1.4));
    const each = (to - from) / n;
    for (let i = 0; i <= n; i++) f.box(from + i * each, 0, 0.14, 0.05, 2.5, 0.28, fine(TONE.wood));
    for (let s = 0; s < 5; s++) f.box((from + to) / 2, 0.12 + s * 0.52, 0.14, to - from, 0.035, 0.28, fine(TONE.woodLit));
    for (let i = 0; i < n; i++) for (let s = 0; s < 4; s++) if (next() < 0.85) folded(site, f, from + (i + 0.5) * each, 0.16 + s * 0.52, 0.14, each * 0.74, 0.22, 2 + Math.floor(next() * 3));
  };
  shelf(frameAt(mesh, 0, y, -7.95, N), 6.0, 24.0);
  shelf(frameAt(mesh, 25.95, y, 0, W), -6.0, 6.0);
  shelf(frameAt(mesh, 0, y, 7.95, S), -24.0, -17.0);

  // Glass Oculus Bay (6.5..15.0, 8..25): boards around the 3.6 m round glass at (10.5, 22).
  const { x, z, r } = OCULUS;
  const [x0, x1, z0, z1] = [6.5, 15.0, 8.0, 25.0];
  const n = 28;
  const edge = (a: number): Vec3 => {
    const [s, c] = [sin(a), cos(a)];
    const k = Math.min(s > 0 ? (x1 - x) / s : s < 0 ? (x0 - x) / s : 99, c > 0 ? (z1 - z) / c : c < 0 ? (z0 - z) / c : 99);
    return [x + s * k, y, z + c * k];
  };
  const inner = (a: number, up = 0, rr: number = r): Vec3 => [x + sin(a) * rr, y + up, z + cos(a) * rr];
  const rays = [...Array.from({ length: n }, (_, i) => (i / n) * PI * 2 - PI), ...[[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([cx, cz]) => Math.atan2(cx! - x, cz! - z))].sort((a, b) => a - b);
  rays.forEach((a, i) => {
    const b = rays[(i + 1) % rays.length]! + (i === rays.length - 1 ? PI * 2 : 0);
    if (b - a < 1e-4) return;
    face(mesh, [inner(a), inner(b), edge(b), edge(a)], [0, 1, 0], { color: vary(next, TONE.board, 0.12), skin: Skin.wood, id: 160 + (i % 3) });
    face(mesh, [inner(a, -0.14), inner(b, -0.14), [edge(b)[0], y - 0.14, edge(b)[2]], [edge(a)[0], y - 0.14, edge(a)[2]]], [0, -1, 0], { color: TONE.ink });
  });
  hoop(mesh, planeOf([x, y, z], [-1, 0, 0], [0, 0, 1]), r - 0.04, r + 0.14, -0.14, 0.04, fine(TONE.brass), 24, { bevel: 0.015 });
  for (let i = 0; i < 4; i++) mesh.bar(inner((i * PI) / 4, -0.03), inner((i * PI) / 4 + PI, -0.03), 0.02, fine(TONE.ironLit), 5);
  hoop(mesh, planeOf([x, y, z], [-1, 0, 0], [0, 0, 1]), r * 0.48, r * 0.52, -0.05, -0.01, fine(TONE.ironLit), 18);
  for (let i = 0; i < 5; i++) face(mesh, [inner(0.5 + i * 0.1, -0.02, r * 0.9), inner(0.56 + i * 0.1, -0.02, r * 0.9), inner(0.75 + i * 0.06, -0.02, r * 0.35), inner(0.71 + i * 0.06, -0.02, r * 0.35)], [0, 1, 0], { color: TONE.glass, glow: 0.18 });
  // Brass guard railing framing the glass oculus inside the bay.
  const brassRail = fine(TONE.brass);
  rail(mesh, [x - r - 0.25, y, z - r - 0.25], [x + r + 0.25, y, z - r - 0.25], { high: 0.95, each: 0.55, look: brassRail });
  rail(mesh, [x - r - 0.25, y, z - r - 0.25], [x - r - 0.25, y, z + r + 0.25], { high: 0.95, each: 0.55, look: brassRail });
  rail(mesh, [x + r + 0.25, y, z - r - 0.25], [x + r + 0.25, y, z + r + 0.25], { high: 0.95, each: 0.55, look: brassRail });
  for (const s of [x0, x1]) mesh.bar([s, y - 0.1, z1 - 0.3], [s, Y.court + 2.0, z1 - 0.3], 0.06, fine(TONE.iron), 5);

  // Sunken Dry Well Courtyard (-28..-12, -12..20, Y.well = -34): stone dry well, bucket & wet gutters.
  curb(site, -20.0, Y.well, -1.5, 1.35);
  for (const s of [-1, 1]) mesh.bar([-20.0 + s * 1.1, Y.well + 1.0, -1.5], [-20.0 + s * 1.1, Y.well + 2.55, -1.5], 0.05, fine(TONE.wood), 5);
  mesh.bar([-21.2, Y.well + 2.55, -1.5], [-18.8, Y.well + 2.55, -1.5], 0.055, fine(TONE.wood), 5);
  chain(mesh, [-20.0, Y.well + 2.5, -1.5], [-20.0, Y.well + 1.45, -1.5], 0.08, fine(TONE.ironLit));
  mesh.lathe(-20.0, Y.well + 1.18, -1.5, [[0.14, 0], [0.19, 0.28], [0.17, 0.28], [0.13, 0.04], [0, 0.04]], fine(TONE.woodLit), 8);
  for (const [gx, gz] of [[-26.5, -10.5], [-13.5, -10.5], [-26.5, 18.0]] as const) {
    const [dx, dz] = [-20.0 - gx, -1.5 - gz];
    const long = Math.hypot(dx, dz);
    const [nx, nz] = [(dz / long) * 0.12, (-dx / long) * 0.12];
    face(mesh, [[gx - nx, Y.well + 0.008, gz - nz], [-20.0 - nx, Y.well + 0.008, -1.5 - nz], [-20.0 + nx, Y.well + 0.008, -1.5 + nz], [gx + nx, Y.well + 0.008, gz + nz]], [0, 1, 0], { color: scale(TONE.damp, 0.45) });
  }

  // Lift Gantry over LIFT (12 × 12 m centered at (0, 26), top = Y.well + 5.6).
  const gx = LIFT.half - 0.1;
  const gz0 = LIFT.z - (LIFT.half - 0.4);
  const gz1 = LIFT.z + (LIFT.half - 0.4);
  for (const px of [-gx, gx]) mesh.box(px, Y.well + 5.6, LIFT.z, 0.32, 0.42, LIFT.half * 2 + 0.6, fine(TONE.iron), "");
  for (const pz of [gz0, gz1]) {
    mesh.box(0, Y.well + 5.98, pz, LIFT.half * 2 + 0.4, 0.36, 0.32, fine(TONE.iron), "");
    for (const s of [-1, 1]) {
      mesh.bar([s * gx, Y.well + 5.7, pz], [s * gx, SHAFT.high, pz], 0.055, fine(TONE.iron), 5);
      mesh.bar([s * gx - 0.14, Y.well + 5.5, pz], [s * gx + 0.14, Y.well + 5.5, pz], 0.34, fine(TONE.brass), 10);
    }
  }
}

function courtyard(site: Site): void {
  const { mesh, next } = site;
  const y = Y.court;
  // Six wall damper mouths along x = ±16.
  for (const { mouth: at, side } of DAMPERS) mouth(site, frameAt(mesh, side * (SHAFT.half - 0.05), y, at.z, side < 0 ? E : W), 5.6);

  // Iron grate frame matching GRATE (hw: 2.6, z0: 36, z1: 45).
  const iron: Look = fine(TONE.iron);
  for (const s of [-1, 1]) mesh.box(s * (GRATE.hw + 0.13), y, (GRATE.z0 + GRATE.z1) / 2, 0.26, 0.05, GRATE.z1 - GRATE.z0 + 0.5, iron);
  mesh.box(0, y, GRATE.z1 + 0.13, GRATE.hw * 2, 0.05, 0.26, iron);
  for (const s of [-1, 1]) {
    for (let z = GRATE.z0 + 0.5; z < GRATE.z1; z += 1.5) mesh.lathe(s * (GRATE.hw + 0.13), y + 0.05, z, [[0.06, 0], [0.05, 0.035], [0, 0.045]], fine(TONE.ironLit), 6);
  }

  // Drainage gutters from courtyard corners to grate frame.
  for (const [x, z] of [[-14.2, 22.0], [14.2, 22.0], [-14.2, 49.5], [14.2, 49.5]] as const) {
    const [tx, tz] = [Math.sign(x) * (GRATE.hw + 0.3), z < 36 ? GRATE.z0 + 0.4 : GRATE.z1 - 0.4];
    const [dx, dz] = [tx - x, tz - z];
    const long = Math.hypot(dx, dz);
    const [nx, nz] = [(dz / long) * 0.14, (-dx / long) * 0.14];
    face(mesh, [[x - nx, y + 0.006, z - nz], [tx - nx, y + 0.006, tz - nz], [tx + nx, y + 0.006, tz + nz], [x + nx, y + 0.006, z + nz]], [0, 1, 0], { color: scale(TONE.damp, 0.45) });
  }

  // Fallen shutters & letters.
  for (const [x, z, turn, lean] of [[-12.8, 49.2, 0.5, 0.2], [12.5, 22.4, 2.2, 0.15], [-11.8, 22.8, -0.7, 0.1], [11.8, 48.6, 1.4, 0.18]] as const) {
    const f = frameAt(mesh, x, y, z, turn);
    for (let i = 0; i < 5; i++) f.box(0, 0.05 + i * 0.012, -0.5 + i * 0.24, 0.62, 0.03, 0.18, fine(vary(next, TONE.woodLit, 0.2)), { tilt: lean * 0.3 });
    for (const s of [-1, 1]) f.box(s * 0.34, 0.02, 0, 0.07, 0.07, 1.3, fine(TONE.wood));
  }
  letters(site, 10.5, y, 48.5, 24, 1.4);
  letters(site, -10.5, y, 23.0, 20, 1.3);

  // Chains from courtyard walls to the Kept Bed.
  for (const s of [-1, 1]) {
    for (const z of [38.0, 43.0]) {
      const from: Vec3 = [s * (SHAFT.half - 0.1), y + 4.8, z];
      const to: Vec3 = [s * 6.5, y + 6.8, BED.z];
      chain(mesh, from, to, 0.18, fine(TONE.ironLit));
      chain(mesh, to, [s * 0.4, y + 12.2, BED.z], 0.18, fine(TONE.ironLit));
    }
  }
}

function cistern(site: Site): void {
  const { mesh, next } = site;
  const y = Y.cistern;

  // Spillway chute: worn stone steps from GRATE.z0 (36) to CISTERN.z0 (58).
  const steps = 28;
  for (let i = 0; i < steps; i++) {
    const [z0, z1] = [GRATE.z0 + (i * (CISTERN.z0 - GRATE.z0)) / steps, GRATE.z0 + ((i + 1) * (CISTERN.z0 - GRATE.z0)) / steps];
    const h = (z: number): number => Y.court + ((Y.cistern - Y.court) * (z - GRATE.z0)) / (CISTERN.z0 - GRATE.z0);
    face(mesh, [[-GRATE.hw, h(z0), z0], [GRATE.hw, h(z0), z0], [GRATE.hw, h(z1), z1], [-GRATE.hw, h(z1), z1]], [0, 1, 0], { color: vary(next, mixTone(TONE.flag, TONE.damp, 0.4), 0.14), skin: Skin.stone, id: 100 + (i % 3) });
    face(mesh, [[-GRATE.hw, h(z1) + 0.012, z1 - 0.05], [GRATE.hw, h(z1) + 0.012, z1 - 0.05], [GRATE.hw, h(z1) + 0.008, z1], [-GRATE.hw, h(z1) + 0.008, z1]], [0, 1, 0], { color: scale(TONE.bone, 0.85), id: 9 });
  }

  // Three-bay brick vaulted ceiling spanning x = -18..18, z = 58..94, ribs aligned with bank piers at x = ±9, z = 68, 76, 84.
  const spring = 4.1;
  const bays = [[CISTERN.x0, -9], [-9, 9], [9, CISTERN.x1]] as const;
  for (const [x0, x1] of bays) {
    const [mid, half] = [(x0 + x1) / 2, (x1 - x0) / 2];
    const n = 12;
    const p = (i: number, z: number, more = 0): Vec3 => [mid - cos((i / n) * PI) * (half - more), y + spring + sin((i / n) * PI) * (CISTERN.high - spring - more), z];
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * PI;
      const toward: Vec3 = [cos(a), -sin(a), 0];
      for (let z = CISTERN.z0; z < CISTERN.z1 - 0.1; z += 3.0) {
        face(mesh, [p(i, z), p(i + 1, z), p(i + 1, Math.min(CISTERN.z1, z + 3.0)), p(i, Math.min(CISTERN.z1, z + 3.0))], toward, { color: vary(next, mixTone(TONE.lime, TONE.ink, 0.62 + 0.2 * sin(a)), 0.1), skin: Skin.brick, id: 77 + (i % 2) });
      }
      for (const z of [68, 76, 84]) {
        const look: Look = { color: scale(TONE.bone, 0.62), skin: Skin.stone, id: 121 };
        face(mesh, [p(i, z - 0.35, 0.22), p(i + 1, z - 0.35, 0.22), p(i + 1, z + 0.35, 0.22), p(i, z + 0.35, 0.22)], toward, look);
        for (const s of [-1, 1]) face(mesh, [p(i, z + s * 0.35, 0.22), p(i + 1, z + s * 0.35, 0.22), p(i + 1, z + s * 0.35), p(i, z + s * 0.35)], [0, 0, s], { ...look, color: scale(look.color, 0.75) });
      }
      for (const [z, s] of [[CISTERN.z0, 1], [CISTERN.z1, -1]] as const) {
        face(mesh, [p(i, z), p(i + 1, z), [p(i + 1, z)[0], y + spring, z], [p(i, z)[0], y + spring, z]], [0, 0, s], { color: mixTone(TONE.inkLit, TONE.brick, 0.3), skin: Skin.brick });
      }
    }
  }

  // Watermarks along side walls.
  for (const s of [-1, 1]) {
    for (const h of [0.55, 1.05]) {
      face(mesh, [[s * (CISTERN.x1 - 0.04), y + h, CISTERN.z0], [s * (CISTERN.x1 - 0.04), y + h, CISTERN.z1], [s * (CISTERN.x1 - 0.04), y + h + 0.05, CISTERN.z1], [s * (CISTERN.x1 - 0.04), y + h + 0.05, CISTERN.z0]], [-s, 0, 0], { color: scale(TONE.linenDark, 0.8) });
    }
  }

  // Wrecked iron beds against the far wall and in corners.
  for (const [x, z, turn, lean] of [[-14.5, 91.5, 0.3, 0.5], [14.5, 91.5, -0.4, 0.6], [-16.0, 61.5, 1.3, 0.35], [16.0, 61.5, -1.2, 0.45], [0, 92.2, 0.1, 1.0]] as const) {
    const f = frameAt(mesh, x, y, z, turn);
    const iron = fine(mixTone(TONE.ironLit, TONE.patch, 0.35));
    for (const s of [-1, 1]) {
      f.bar([s * 0.45, 0, 0.2], [s * 0.45, 1.6 * lean + 0.5, -0.35], 0.03, iron, 5);
      f.bar([s * 0.45, 0.1, 0.1], [s * 0.4, 0.3 + lean * 0.4, 1], 0.025, iron, 4);
    }
    for (let i = 0; i < 4; i++) f.bar([-0.36 + i * 0.24, 0.2, 0.15], [-0.36 + i * 0.24, 1.55 * lean + 0.45, -0.33], 0.012, iron, 4);
    f.bar([-0.45, 1.6 * lean + 0.5, -0.35], [0.45, 1.6 * lean + 0.5, -0.35], 0.03, iron, 5);
  }

  // Hanging chains and damp mourning cloths.
  for (const [x, z, long] of [[-4.0, 64.5, 2.0], [5.0, 72.0, 1.5], [-13.5, 74.0, 1.9], [13.5, 81.0, 2.2], [3.5, 88.0, 1.7]] as const) {
    chain(mesh, [x, y + CISTERN.high - 0.7, z], [x, y + CISTERN.high - 0.7 - long, z], 0.16, fine(TONE.ironLit));
    if (long > 1.7) drape(mesh, frameAt(mesh, x, y, z, x), -0.4, 0.4, CISTERN.high - 0.7 - long, CISTERN.high - 2.1 - long, { color: scale(TONE.linenDark, 0.8), id: mesh.freshId() }, { folds: 3, deep: 0.07, next, torn: 0.45, rows: 3 });
  }
}

/**
 * Lines across the deeper shaft (-16..16, y = +4 down to -30), keeping clear of the central top-railing-to-bed sightline
 * and the 12 × 12 m lift column (`x: -6..6, z: 20..32`).
 */
export const LINES = [
  { y: 3.6, z: 44.5, at: [-10.0, 9.6] },
  { y: 1.8, z: 33.5, at: [-10.5, 10.5] },
  { y: -3.2, z: 46.0, at: [-9.8, 9.4] },
  { y: -7.5, z: 38.5, at: [-11.0, 10.8] },
  { y: -12.0, z: 47.0, at: [-9.2, 9.8] },
  { y: -16.8, z: 36.0, at: [-10.6, 10.2] },
  { y: -21.5, z: 45.5, at: [-9.5, 9.2] },
  { y: -26.0, z: 39.0, at: [-10.8, 10.6] },
  { y: -30.0, z: 47.5, at: [-9.6, 9.6] },
] as const;

/** What hangs and crosses in the shaft itself, out of everybody's way. */
function above(site: Site): void {
  const { mesh } = site;
  const { half, z } = SHAFT;
  for (const [y, dz] of [[5.9, -6], [5.9, 6], [6.3, 0]] as const) mesh.box(0, y, z + dz, half * 2, 0.28, 0.22, fine(TONE.iron), "");
  for (const { y, z: at } of LINES) mesh.bar([-half, y + 0.3, at], [half, y + 0.3, at], 0.022, fine(TONE.linenDark), 4);
  for (const [x, dz, low] of [[-11.5, 6, -24], [11.5, 6, -28], [-12.0, -6, -18], [12.0, -6, -20]] as const) {
    chain(mesh, [x, 5.9, z + dz], [x, low, z + dz], 0.2, fine(TONE.ironLit));
  }
}

export function rooms(site: Site): void {
  lamps(site);
  piers(site);
  vestibule(site);
  gallery(site);
  ward(site);
  flue(site);
  linen(site);
  courtyard(site);
  cistern(site);
  above(site);
}
