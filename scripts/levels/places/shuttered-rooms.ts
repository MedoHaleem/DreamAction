import { BED, CARTS, CISTERN, COLUMNS, COTS, CURBS, DAMPERS, FLUES, GAPS, GRATE, HOODS, OCULUS, PIERS, SHAFT, Y } from "../../../src/levels/places/shuttered-plan";
import type { Look, PaintMesh, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { drape, face, fine, type Four, type Frame, frameAt, mixTone, rail, ROOM, scale, sconce, type Site, Skin, TONE, vary } from "./shuttered-kit";
import { chain, hoop, planeOf, stone } from "./stairwell-kit";

/** What people have left in the house, and what keeps it standing: everything here stands still. */

const { PI, sin, cos } = Math;
const [N, E, S, W] = [0, PI / 2, PI, -PI / 2];

// ---------- Light ----------

function lamps(site: Site): void {
  const at = (x: number, y: number, z: number, turn: number, power = 1, radius = 9): void => sconce(site, x, y + 2.05, z, turn, { power, radius });
  at(1, Y.top, -3.4, E); at(5, Y.top, 0.2, W); at(-3, Y.top, 3.4, E, 0.8);
  at(-5.4, Y.top, 5, N); at(-10.6, Y.top, 5, N); at(-15.5, Y.top, 9.4, E); at(5, Y.top, 9.4, W);
  for (const z of [19, 24, 29]) at(-15.5, Y.top - ((z - 16.5) / 15) * 4.2, z, E, 0.95);
  for (const x of [-12.4, -7.4, 0.6, 8.6, 13.4]) at(x, Y.paper, 43.5, S);
  at(-15.5, Y.paper, 37.4, E); at(15.5, Y.paper, 39.4, W);
  for (const z of [28.6, 24, 19.4]) at(15.5, Y.paper - ((31.5 - z) / 15) * 5.4, z, W, 0.95);
  at(15.5, Y.ward, 8.4, W); at(-15.5, Y.ward, 8.4, E);
  for (const x of [5.6, -0.6, -7.4]) at(x, Y.ward + 1.55, 4.5, N, 0.85);
  for (const z of [19.4, 24, 28.6]) at(-15.5, Y.ward - ((z - 16.5) / 15) * 5.8, z, E, 0.95);
  at(-15.5, Y.flue, 35, E);
  for (const x of [-5, 4.4, 12.4]) at(x, Y.flue, 38.4, S, 0.95);
  for (const z of [14.6, 20.9, 27.4]) at(19.5, Y.flue, z, W);
  at(15.5, Y.flue, 9.6, W); at(10.5, Y.flue, 8.6, E, 0.7); at(4.7, Y.flue, 5.6, E, 0.9); at(9.9, Y.flue, 11.4, W, 0.8); at(-1.4, Y.flue, 7.5, N); at(-4.5, Y.flue, 10.6, E, 0.8);
  for (const s of [-1, 1]) { at(s * 11, Y.court + 0.5, 18.4, -s * E, 1.05, 10); at(s * 11, Y.court + 0.5, 28.1, -s * E, 1.1, 10); at(s * 5.4, Y.court + 0.5, 35, S, 0.95); at(s * 4, Y.court + 0.5, 13, N, 0.9); }
  for (const s of [-1, 1]) { for (const z of [40.4, 47.5, 54.6]) at(s * 12, Y.cistern + 0.45, z, -s * E, 1, 10); at(s * 4, Y.cistern + 0.45, 59.5, S, 1, 10); at(s * 6, Y.cistern + 0.45, 35.5, N, 0.8); }
  for (const { x, y, z } of HOODS) hoodLamp(site, x, y, z);
}
/** A ward lamp on a foot of iron, with a bell of glass over its flame. */
function hoodLamp(site: Site, x: number, y: number, z: number): void {
  const { mesh } = site;
  const iron = fine(TONE.iron, { id: mesh.freshId() });
  mesh.lathe(x, y, z, [[0.3, 0], [0.3, 0.05], [0.1, 0.12], [0.045, 0.24], [0.04, 1.5], [0.075, 1.54], [0.04, 1.6], [0.04, 1.75]], iron, 9);
  sconce(site, x, y + 1.95, z - 0.29, 0, { hood: true, power: 1.05, radius: 7 });
}

// ---------- Small things ----------

/** An oval frame on a wall, and in it somebody without eyes. */
function portrait(site: Site, f: Frame, x: number, y: number, size: number): void {
  const { mesh, next } = site;
  const plane = planeOf(f.at(x, y, 0.03), f.way(1, 0, 0), f.way(0, 1, 0));
  const n = 14;
  const oval = (i: number, kx: number, ky: number, out = 0): Vec3 => f.at(x + sin((i / n) * PI * 2) * kx * size, y + cos((i / n) * PI * 2) * ky * size, 0.03 + out);
  const [back, wood] = [{ color: scale(TONE.mourning, 1.1), id: mesh.freshId() }, fine(vary(next, TONE.woodLit, 0.2), { id: mesh.freshId() })];
  for (let i = 0; i < n; i++) {
    face(mesh, [oval(i, 0.31, 0.41, 0.01), oval(i + 1, 0.31, 0.41, 0.01), f.at(x, y, 0.045), f.at(x, y, 0.045)], plane.n, back);
    for (const [r0, r1, o0, o1, k] of [[0.3, 0.35, 0.02, 0.075, 1.25], [0.35, 0.41, 0.075, 0.0, 0.8]] as const) face(mesh, [oval(i, r0, r0 + 0.1, o0), oval(i + 1, r0, r0 + 0.1, o0), oval(i + 1, r1, r1 + 0.1, o1), oval(i, r1, r1 + 0.1, o1)], plane.n, { ...wood, color: scale(wood.color, k) });
  }
  const disc = (dx: number, dy: number, rx: number, ry: number, out: number, look: Look, m = 9): void => {
    const p = (i: number): Vec3 => f.at(x + (dx + sin((i / m) * PI * 2) * rx) * size, y + (dy + cos((i / m) * PI * 2) * ry) * size, 0.03 + out);
    for (let i = 0; i < m; i++) face(mesh, [p(i), p(i + 1), f.at(x + dx * size, y + dy * size, 0.03 + out), f.at(x + dx * size, y + dy * size, 0.03 + out)], plane.n, look);
  };
  const lean = (next() - 0.5) * 0.06;
  disc(lean, -0.27, 0.23, 0.13, 0.014, { color: scale(TONE.plum, 0.7), id: 12 });
  // The hair lies behind the face: over it, it would be a mask.
  disc(lean, 0.075, 0.165, 0.2, 0.017, { color: scale(TONE.woodLit, 0.8), id: 14 });
  disc(lean, -0.13, 0.05, 0.08, 0.018, { color: scale(TONE.skin, 0.8), id: 13 }, 6);
  disc(lean, 0.035, 0.125, 0.165, 0.021, { color: TONE.skin, id: 13 });
  disc(lean, -0.24, 0.09, 0.05, 0.018, { color: TONE.linen, id: 16 }, 7);
  for (const s of [-1, 1]) disc(lean + s * 0.05, 0.05, 0.03, 0.022, 0.026, { color: TONE.soot, id: 15 }, 6);
  disc(lean, -0.05, 0.03, 0.007, 0.026, { color: scale(TONE.patch, 0.8), id: 15 }, 5);
}
/** A window as one sees it from inside: a frame, brick instead of glass, and a cloth that nobody draws any more. */
function blindInside(site: Site, f: Frame, x: number, y: number, w = 1.15, h = 1.75, cloth = true): void {
  const { mesh, next } = site;
  for (let r = 0; r < 7; r++) for (let c = 0; c < 3; c++) {
    const [bw, bh] = [w / 3, h / 7];
    const off = r % 2 ? bw / 2 : 0;
    const [x0, x1] = [Math.max(-w / 2, -w / 2 + c * bw + off - (c === 0 && off ? bw / 2 : 0)), Math.min(w / 2, -w / 2 + (c + 1) * bw + off)];
    f.sheet([[x + x0 + 0.012, y + r * bh + 0.012, 0.03 + next() * 0.02], [x + x1 - 0.012, y + r * bh + 0.012, 0.03], [x + x1 - 0.012, y + (r + 1) * bh - 0.012, 0.03], [x + x0 + 0.012, y + (r + 1) * bh - 0.012, 0.035]], [0, 0, 1], { color: vary(next, TONE.patch, 0.2), skin: Skin.stone, id: 60 + ((r + c) % 3) });
  }
  f.sheet([[x - w / 2, y, 0.012], [x + w / 2, y, 0.012], [x + w / 2, y + h, 0.012], [x - w / 2, y + h, 0.012]], [0, 0, 1], { color: scale(TONE.lime, 0.5) });
  const wood: Look = fine(TONE.wood);
  for (const s of [-1, 1]) f.box(x + s * (w / 2 + 0.05), y - 0.05, 0.05, 0.11, h + 0.15, 0.1, wood);
  f.box(x, y + h, 0.06, w + 0.3, 0.13, 0.12, wood);
  f.box(x, y - 0.12, 0.09, w + 0.32, 0.08, 0.18, { ...wood, color: scale(TONE.wood, 1.35) }, { bevel: 0.015 });
  if (!cloth) return;
  f.bar([x - w / 2 - 0.25, y + h + 0.2, 0.17], [x + w / 2 + 0.25, y + h + 0.2, 0.17], 0.018, fine(TONE.iron));
  for (const s of [-1, 1]) drape(mesh, frameAt(mesh, ...f.at(x + s * (w / 2 + 0.02), y, 0.17), Math.atan2(f.way(0, 0, 1)[0], f.way(0, 0, 1)[2])), -0.2, 0.2, h + 0.18, -0.35 + next() * 0.3, { color: TONE.mourning, id: mesh.freshId() }, { folds: 3, deep: 0.045, next, rows: 3 });
}
/** Folded linen, one on the other. */
function folded(site: Site, f: Frame, x: number, y: number, z: number, w: number, d: number, count: number): void {
  const { next } = site;
  for (let i = 0, up = y; i < count; i++) {
    const h = 0.055 + next() * 0.03;
    f.box(x + (next() - 0.5) * 0.03, up, z, w * (0.9 + next() * 0.1), h, d, fine(vary(next, next() < 0.2 ? TONE.linenDark : TONE.linen, 0.1)), { bevel: 0.012, skip: "0" });
    up += h + 0.004;
  }
}
function letters(site: Site, x: number, y: number, z: number, count: number, spread: number): void {
  const { mesh, next } = site;
  for (let i = 0; i < count; i++) {
    const [a, r, turn] = [next() * PI * 2, spread * next() ** 0.7, next() * PI];
    mesh.turnedBox(x + sin(a) * r, y + 0.004 + (1 - r / spread) * 0.12 * next(), z + cos(a) * r, 0.2, 0.012, 0.12, turn, fine(vary(next, TONE.bone, 0.12)));
  }
}
/** Pale prints of a paper pattern along a wall. */
function damask(f: Frame, x0: number, x1: number, y0: number, y1: number, color = scale(TONE.paperDark, 0.82)): void {
  const look: Look = { color, id: 92 };
  let row = 0;
  for (let y = y0; y < y1; y += 0.34, row++) for (let x = x0 + (row % 2) * 0.26; x < x1; x += 0.52) {
    const p = (dx: number, dy: number): Vec3 => [x + dx, y + dy, 0.007];
    f.sheet([p(0, -0.12), p(0.07, 0), p(0, 0.12), p(-0.07, 0)], [0, 0, 1], look);
    for (const s of [-1, 1]) f.sheet([p(s * 0.05, 0.04), p(s * 0.13, 0.1), p(s * 0.1, 0.02), p(s * 0.05, -0.03)], [0, 0, 1], look);
  }
}
/** A strip of carpet on a floor that may slope, with a paler edge. */
function runner(mesh: PaintMesh, a: Vec3, b: Vec3, wide: number, color = mixTone(TONE.plum, TONE.slate, 0.3)): void {
  const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
  const long = Math.hypot(dx, dz);
  const [nx, nz] = [dz / long, -dx / long];
  const n = Math.max(1, Math.round(long / 1.2));
  const p = (k: number, side: number, up: number): Vec3 => [a[0] + dx * k + nx * side, a[1] + (b[1] - a[1]) * k + up, a[2] + dz * k + nz * side];
  for (let i = 0; i < n; i++) {
    const [k0, k1] = [i / n, (i + 1) / n];
    face(mesh, [p(k0, -wide / 2, 0.012), p(k1, -wide / 2, 0.012), p(k1, wide / 2, 0.012), p(k0, wide / 2, 0.012)], [0, 1, 0], { color: scale(color, i % 2 ? 0.94 : 1.04), id: 151 });
    for (const s of [-1, 1]) face(mesh, [p(k0, s * (wide / 2 - 0.16), 0.016), p(k1, s * (wide / 2 - 0.16), 0.016), p(k1, s * (wide / 2 - 0.08), 0.016), p(k0, s * (wide / 2 - 0.08), 0.016)], [0, 1, 0], { color: scale(TONE.linenDark, 0.8), id: 152 });
  }
}

// ---------- What stands in the way ----------

function piers(site: Site): void {
  const { mesh, next } = site;
  for (const { x, z, hw, turn = 0, low, high, tag } of PIERS) {
    const f = frameAt(mesh, x, low, z, turn);
    const tall = high - low;
    const chalky = tag === "bank";
    const rows = Math.round(tall / 0.36);
    for (let r = 0; r < rows; r++) {
      const y = (r * tall) / rows;
      const base = chalky ? mixTone(TONE.lime, TONE.damp, r < 2 ? 0.7 : 0.15) : mixTone(TONE.patch, TONE.brick, 0.45);
      f.box(0, y, 0, hw * 2 - (r % 2) * 0.03, tall / rows - 0.014, hw * 2 - (r % 2) * 0.03, { color: vary(next, r * 0.36 > 2.6 ? mixTone(base, TONE.ink, 0.7) : base, 0.1), skin: Skin.brick, id: 80 + (r % 3) }, { skip: "01" });
    }
    const bone: Look = { color: scale(TONE.bone, 0.85), skin: Skin.stone };
    f.box(0, 0, 0, hw * 2 + 0.1, 0.24, hw * 2 + 0.1, bone, { bevel: 0.03, skip: "0" });
    f.box(0, 1.02, 0, hw * 2 + 0.05, 0.1, hw * 2 + 0.05, bone, { bevel: 0.02, skip: "0" });
    f.box(0, tall - 0.34, 0, hw * 2 + 0.16, 0.34, hw * 2 + 0.16, { ...bone, color: scale(bone.color, 0.6) }, { bevel: 0.03 });
    mesh.standsAt(x, z, hw, hw, 0.5, 0.5, turn);
  }
  for (const { x, z, low, turn = 0 } of CARTS) cart(site, frameAt(mesh, x, low, z, turn));
  for (const { x, z, low } of COTS) cot(site, frameAt(mesh, x, low, z, 0));
  for (const wall of CURBS) if (wall.shape === "post") curb(site, wall.x, wall.low, wall.z, wall.r);
  for (const wall of COLUMNS) {
    if (wall.shape !== "post") continue;
    mesh.lathe(wall.x, wall.low, wall.z, [[0.19, 0], [0.19, 0.12], [0.13, 0.2], [0.1, 0.3], [0.09, 2.6], [0.085, 3.7], [0.13, 3.78], [0.1, 3.86], [0.22, 4.16], [0.24, 4.4]], fine(TONE.ironLit), 9);
    for (const y of [1.1, 2.3]) mesh.lathe(wall.x, wall.low + y, wall.z, [[0.09, 0], [0.12, 0.03], [0.09, 0.07]], fine(TONE.brass), 9);
  }
}
/** A cart for linen, heaped; its edge is at 1.10 m. */
function cart(site: Site, f: Frame): void {
  const { next } = site;
  const wood: Look = fine(TONE.woodLit);
  for (const x of [-0.6, 0.6]) for (const z of [-0.33, 0.33]) {
    f.bar([x, 0.1, z - 0.03], [x, 0.1, z + 0.03], 0.1, fine(TONE.iron), 8);
    f.box(x, 0.1, z, 0.06, 0.98, 0.06, wood);
  }
  for (let i = 0; i < 4; i++) {
    const y = 0.24 + i * 0.19;
    for (const s of [-1, 1]) f.box(0, y, s * 0.38, 1.44, 0.15, 0.035, fine(vary(next, TONE.woodLit, 0.12)));
    for (const s of [-1, 1]) f.box(s * 0.71, y, 0, 0.035, 0.15, 0.74, fine(vary(next, TONE.woodLit, 0.12)));
  }
  f.box(0, 0.2, 0, 1.4, 0.05, 0.72, wood);
  for (const [x, w] of [[-0.36, 0.56], [0.3, 0.66]] as const) folded(site, f, x, 0.62, 0, w, 0.6, 6);
  // One sheet has slipped over the side.
  drape(site.mesh, frameAt(site.mesh, ...f.at(0.2, 0, 0.43), Math.atan2(f.way(0, 0, 1)[0], f.way(0, 0, 1)[2])), -0.3, 0.3, 1.06, 0.4, { color: TONE.linen, id: site.mesh.freshId() }, { folds: 4, deep: 0.03, next, rows: 3 });
}
/** A cot of iron, made up and strapped down. Its head is at the wall. */
function cot(site: Site, f: Frame): void {
  const { next } = site;
  const iron = fine(TONE.ironLit);
  for (const [z, h] of [[-0.9, 1.25], [0.9, 0.86]] as const) {
    for (const s of [-1, 1]) { f.bar([s * 0.43, 0, z], [s * 0.43, h, z], 0.026, iron, 6); }
    f.bar([-0.43, h, z], [0.43, h, z], 0.026, iron, 6);
    for (let i = 1; i < 5; i++) f.bar([-0.43 + i * 0.172, 0.38, z], [-0.43 + i * 0.172, h, z], 0.011, iron, 4);
  }
  for (const s of [-1, 1]) f.bar([s * 0.43, 0.36, -0.9], [s * 0.43, 0.36, 0.9], 0.022, iron, 5);
  f.box(0, 0.36, 0, 0.84, 0.17, 1.76, fine(TONE.linenDark), { bevel: 0.03 });
  f.box(0, 0.53, 0.2, 0.86, 0.06, 1.34, fine(TONE.linen), { bevel: 0.025 });
  f.box(0, 0.53, -0.66, 0.62, 0.11, 0.34, fine(scale(TONE.linen, 1.06)), { bevel: 0.04 });
  for (const z of [-0.1, 0.35, 0.78]) f.box(0, 0.585, z, 0.88, 0.012, 0.07, fine(TONE.woodLit));
  // Her chart hangs at the foot, upside down.
  f.box(0.12, 0.52, 0.94, 0.24, 0.3, 0.015, fine(TONE.bone), { tilt: (next() - 0.5) * 0.2 });
  for (let i = 0; i < 4; i++) f.box(0.12, 0.57 + i * 0.05, 0.95, 0.17 - (i % 2) * 0.05, 0.012, 0.012, fine(TONE.skirt));
}
/** The curb of a well: stones set in a round, an iron lid across them. */
function curb(site: Site, x: number, y: number, z: number, r: number): void {
  const { mesh, next } = site;
  const n = 10;
  for (let row = 0; row < 3; row++) for (let i = 0; i < n; i++) {
    const [a0, a1] = [((i + (row % 2) * 0.5) / n) * PI * 2 + 0.02, ((i + 1 + (row % 2) * 0.5) / n) * PI * 2 - 0.02];
    const [y0, y1] = [row * 0.37, row * 0.37 + 0.36];
    const out = r - 0.02 + (row === 2 ? 0.02 : 0);
    const p = (a: number, rr: number, up: number): Vec3 => [x + sin(a) * rr, y + up, z + cos(a) * rr];
    const mid = (a0 + a1) / 2;
    const color = vary(next, mixTone(TONE.flag, TONE.damp, row ? 0.2 : 0.6), 0.12);
    stone(mesh, [p(a0, out - 0.3, y0), p(a0, out, y0), p(a1, out, y0), p(a1, out - 0.3, y0)], [p(a0, out - 0.3, y1), p(a0, out, y1), p(a1, out, y1), p(a1, out - 0.3, y1)], { color, skin: Skin.stone, map: 0 }, { bevel: row === 2 ? 0.04 : 0.02, edge: 1.2 });
    void mid;
  }
  mesh.lathe(x, y + 0.98, z, [[r - 0.28, 0], [0.12, 0.05], [0, 0.05]], fine(TONE.iron), 12);
  mesh.bar([x - r * 0.55, y + 1.06, z], [x + r * 0.55, y + 1.06, z], 0.03, fine(TONE.ironLit), 5);
  mesh.standsAt(x, z, r * 0.8, r * 0.8, 0.5, 0.5);
}

// ---------- Room by room ----------

function vestibule(site: Site): void {
  const { mesh, next } = site;
  // The front door, from inside: nailed shut, and nobody has taken in the post.
  const f = frameAt(mesh, 3, Y.top, -7, N);
  f.box(0, 0, 0.05, 1.7, 2.75, 0.1, fine(TONE.wood));
  for (const s of [-1, 1]) for (const [y, h] of [[0.2, 0.75], [1.1, 1.25]] as const) f.box(s * 0.38, y, 0.11, 0.56, h, 0.03, fine(scale(TONE.wood, 1.35)), { bevel: 0.015 });
  for (const s of [-1, 1]) f.box(s * 0.95, 0, 0.08, 0.2, 2.9, 0.16, fine(TONE.skirt));
  f.box(0, 2.78, 0.08, 2.1, 0.28, 0.18, fine(TONE.skirt), { bevel: 0.02 });
  for (const [y, tilt] of [[0.6, 0.07], [1.3, -0.1], [1.95, 0.05]] as const) f.box(0, y, 0.18, 2.1, 0.2, 0.05, fine(vary(next, TONE.woodLit, 0.15)), { tilt, bevel: 0.01 });
  f.box(0, 1.02, 0.135, 0.3, 0.05, 0.02, fine(TONE.brass));
  letters(site, 3, Y.top, -6.2, 46, 0.85);
  for (const [x, z, turn] of [[5, -3.4, W], [1, -0.6, E], [-3, 2.4, E]] as const) blindInside(site, frameAt(mesh, x, Y.top, z, turn), 0, 1.25, z === 2.4 ? 0.8 : 1.15, 1.3);
  // The hall stand: hats of people who did not go out again.
  const g = frameAt(mesh, 1, Y.top, -5.4, E);
  g.box(0, 0, 0.09, 0.9, 2.1, 0.08, fine(TONE.wood), { bevel: 0.02 });
  for (const [x, y] of [[-0.3, 1.72], [0, 1.82], [0.3, 1.72]] as const) g.bar([x, y, 0.13], [x, y + 0.06, 0.3], 0.016, fine(TONE.brass));
  for (const x of [-0.3, 0.3]) mesh.lathe(...g.at(x, 1.76, 0.32), [[0.17, 0], [0.17, 0.02], [0.1, 0.03], [0.095, 0.15], [0, 0.16]], fine(TONE.mourning), 10);
  drape(mesh, frameAt(mesh, ...g.at(0, 0, 0.27), E), -0.16, 0.16, 1.8, 0.75, { color: TONE.plum, id: mesh.freshId() }, { folds: 3, deep: 0.05, next, rows: 3 });
  // The arch into the house.
  const h = frameAt(mesh, -0.9, Y.top, 5.2, N);
  for (const s of [-1, 1]) h.box(s * 2.1, 0, -0.2, 0.22, 3.3, 0.5, { color: scale(TONE.bone, 0.75), skin: Skin.stone }, { bevel: 0.02 });
  h.box(0, 3.3, -0.2, 4.4, 1.1, 0.5, { color: scale(TONE.inkLit, 1.1), skin: Skin.plaster });
  h.box(0, 3.2, -0.2, 4.5, 0.18, 0.56, { color: scale(TONE.bone, 0.6), skin: Skin.stone }, { bevel: 0.02 });
  runner(mesh, [3, 0, -5.4], [3, 0, 1.7], 1.5);
  runner(mesh, [4.2, 0, 9.4], [-14.6, 0, 9.4], 1.7);
  runner(mesh, [-13.2, Y.top, 16.6], [-13.2, Y.paper, 31.4], 1.6);
  const wall = frameAt(mesh, 0, Y.top, 5, N);
  for (const x of [-4.2, -7.2, -8.6, -12.2]) portrait(site, wall, x, 1.85, 0.95);
  for (const x of [-13.8]) blindInside(site, wall, x, 1.2);
  const west = frameAt(mesh, -15.5, Y.top, 0, E);
  for (const z of [7.2, 11.8, 14.6]) blindInside(site, west, -z, 1.2);
  for (const z of [6.6, 11.6]) portrait(site, frameAt(mesh, 5, Y.top, z, W), 0, 1.85, 1.05);
}
function gallery(site: Site): void {
  const { mesh, next } = site;
  const wall = frameAt(mesh, 0, Y.paper, 43.5, S);
  damask(wall, -15.2, 15.2, 1.32, 2.42);
  // Two rows of the house's guests. x runs the other way on this wall.
  for (let x = -14.6; x < 14.8; x += 1.42) {
    const at = -x;
    if ([-4.5, 5.3].some((w) => Math.abs(at - w) < 1.15) || [-12.4, -7.4, 0.6, 8.6, 13.4].some((w) => Math.abs(at - w) < 0.5)) continue;
    portrait(site, wall, x, 1.72 + (next() - 0.5) * 0.14, 0.92 + next() * 0.35);
  }
  // The niches of the two weights, with the rods that run from them to the transoms.
  for (const at of [-4.5, 5.3]) {
    const x = -at;
    wall.box(x, 0.7, 0.02, 1.1, 1.5, 0.05, { color: TONE.soot });
    for (const s of [-1, 1]) wall.box(x + s * 0.58, 0.55, 0.06, 0.14, 1.85, 0.14, fine(TONE.wood), { bevel: 0.02 });
    for (const y of [0.55, 2.3]) wall.box(x, y, 0.06, 1.3, 0.14, 0.16, fine(TONE.wood), { bevel: 0.02 });
    wall.bar([x, 1.7, 0.2], [x, 3.5, 0.2], 0.02, fine(TONE.ironLit));
    wall.bar([x, 3.5, 0.2], [-13.2, 3.5, 0.2], 0.022, fine(TONE.ironLit));
  }
  for (const [z, turn, x] of [[36.4, E, -15.5], [41.2, E, -15.5], [42, W, 15.5], [37, W, 15.5]] as const) blindInside(site, frameAt(mesh, x, Y.paper, z, turn), 0, 1.2);
  runner(mesh, [-14.6, Y.paper, 38.9], [14.6, Y.paper, 38.9], 1.8);
  runner(mesh, [13.2, Y.paper, 31.4], [13.2, Y.ward, 16.6], 1.6);
  // Rails for the screens.
  for (const z of [41.18, 41.42]) mesh.box(3, Y.paper, z, 19.4, 0.02, 0.035, fine(TONE.ironLit));
  // Small tables with what the guests had on them.
  for (const [x, z] of [[-14.6, 39.2], [14.7, 35.6]] as const) {
    mesh.lathe(x, Y.paper, z, [[0.24, 0], [0.05, 0.07], [0.04, 0.68], [0.32, 0.72], [0.33, 0.76], [0, 0.76]], fine(TONE.wood), 10);
    mesh.lathe(x, Y.paper + 0.76, z, [[0.07, 0], [0.1, 0.1], [0.05, 0.24], [0.07, 0.28]], fine(TONE.linenDark), 8);
    for (let i = 0; i < 5; i++) mesh.bar([x, Y.paper + 1.0, z], [x + sin(i * 1.3) * 0.18, Y.paper + 1.3 + next() * 0.12, z + cos(i * 1.3) * 0.18], 0.007, fine(TONE.wood), 3);
  }
}
function ward(site: Site): void {
  const { mesh, next } = site;
  const y = Y.ward;
  // The matron's catwalk: boards on iron, hung from the ceiling.
  for (let i = 0; i < 54; i++) mesh.box(-10 + 0.18 + i * 0.3594, Y.catwalk - 0.05, 5.4, 0.335, 0.05, 1.8, { color: vary(next, TONE.board, 0.18), skin: Skin.wood, id: 160 + (i % 3) }, "");
  for (const z of [4.62, 5.4, 6.2]) mesh.box(-0.3, Y.catwalk - 0.17, z, 19.4, 0.12, 0.07, fine(TONE.iron), "");
  for (let x = -9.6; x <= 9.2; x += 3.1) mesh.bar([x, Y.catwalk - 0.1, 6.22], [x, y + ROOM, 6.22], 0.02, fine(TONE.ironLit), 5);
  // Curtains between the cots, on rails under it.
  const cloth = (x: number, from: number, to: number): void => {
    drape(mesh, frameAt(mesh, x, y, (from + to) / 2, E), -(to - from) / 2, (to - from) / 2, 1.8, 0.14, { color: vary(next, TONE.linenDark, 0.1), id: mesh.freshId() }, { folds: 6, deep: 0.05, next, torn: 0.2 });
    mesh.bar([x, y + 1.82, from - 0.05], [x, y + 1.82, to + 0.05], 0.014, fine(TONE.ironLit));
  };
  for (const x of [8.1, 6.3, 4.8, 2.8, -2.6, -4.6, -6, -8]) cloth(x, 4.7, 6.05);
  const wall = frameAt(mesh, 0, y, 4.5, N);
  for (const x of [12.6, 1, -13.2]) blindInside(site, wall, x, 1.15);
  // Over the boards the transoms, out of which the soot comes.
  for (const x of [7, -0.6, -8.2]) vent(frameAt(mesh, x, y + 3.05, 4.5, N), 2.2, 0.75);
  for (const [x, turn] of [[-15.5, E], [15.5, W]] as const) for (const z of [6, 11]) blindInside(site, frameAt(mesh, x, y, z, turn), 0, 1.15);
  // A screen of cards with numbers, a basin, a wheelchair would be too much: only the basin.
  for (const [x, z] of [[14.6, 12], [-14.7, 12.6]] as const) {
    for (let i = 0; i < 3; i++) mesh.bar([x + sin(i * 2.1) * 0.24, y, z + cos(i * 2.1) * 0.24], [x + sin(i * 2.1) * 0.15, y + 0.78, z + cos(i * 2.1) * 0.15], 0.014, fine(TONE.ironLit), 4);
    mesh.lathe(x, y + 0.74, z, [[0.08, 0], [0.24, 0.12], [0.27, 0.14], [0.22, 0.1], [0, 0.06]], fine(TONE.linen), 12);
  }
}
/** An opening with slats of iron, blackened around it. */
function vent(f: Frame, w: number, h: number): void {
  f.sheet([[-w / 2 - 0.3, -0.35, 0.012], [w / 2 + 0.3, -0.35, 0.012], [w / 2 + 0.1, h + 0.5, 0.012], [-w / 2 - 0.1, h + 0.5, 0.012]], [0, 0, 1], { color: scale(TONE.soot, 1.5), skin: Skin.plaster });
  f.sheet([[-w / 2, 0, 0.02], [w / 2, 0, 0.02], [w / 2, h, 0.02], [-w / 2, h, 0.02]], [0, 0, 1], { color: scale(TONE.soot, 0.6) });
  const iron = fine(TONE.ironLit);
  for (const s of [-1, 1]) f.box(s * (w / 2 + 0.05), -0.06, 0.05, 0.1, h + 0.12, 0.1, iron);
  for (const y of [-0.1, h]) f.box(0, y, 0.05, w + 0.2, 0.1, 0.1, iron);
  const n = Math.max(2, Math.round(h / 0.2));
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
  for (let i = 0; i < 8; i++) f.bar([-0.7 + i * 0.2, 0.05, 0.13], [-0.7 + i * 0.2, 1.75, 0.13], 0.02, iron, 5);
  for (const y of [0.5, 1.15]) f.box(0, y, 0.12, 1.6, 0.05, 0.05, iron);
  // The hood narrows into its pipe.
  const four = (w: number, d: number, y: number): Four => [[-w, y, 0.02], [w, y, 0.02], [w, y, d], [-w, y, d]].map((p) => f.at(...(p as [number, number, number]))) as unknown as Four;
  stone(site.mesh, four(0.98, 0.3, 1.91), four(0.36, 0.34, 2.6), iron, { bevel: 0.01 });
  f.bar([0, 2.55, 0.2], [0, up, 0.2], 0.21, lit, 9);
  for (let y = 2.9; y < up; y += 0.9) f.bar([0, y, 0.2], [0, y + 0.08, 0.2], 0.25, iron, 9);
}
function flue(site: Site): void {
  const { mesh, next } = site;
  const y = Y.flue;
  for (const { mouth: at } of FLUES) mouth(site, frameAt(mesh, 19.5, y, at.z, W), ROOM);
  for (const x of [-9, -0.3, 8.2]) vent(frameAt(mesh, x, y + 0.7, 38.4, S), 2.4, 1.3);
  // Where the walk has broken off, the stone is ragged and its iron hangs out.
  for (const { from, to } of GAPS) for (const [x, s] of [[from, 1], [to, -1]] as const) for (let i = 0; i < 7; i++) {
    const z = 35.25 + i * 0.5;
    const out = 0.08 + next() * 0.32;
    mesh.box(x + (s * out) / 2 - s * 0.05, y - 0.5 - next() * 0.3, z, out + 0.1, 0.42 + next() * 0.06, 0.48, { color: vary(next, mixTone(TONE.flag, TONE.brick, 0.3), 0.15), skin: Skin.stone }, "");
    if (i % 2) mesh.wire([[x, y - 0.3, z], [x + s * 0.4, y - 0.36, z + 0.05], [x + s * (0.6 + next() * 0.3), y - 0.6 - next() * 0.3, z]], 0.014, fine(TONE.ironLit), 3);
  }
  // Pipes run along under the ceiling.
  for (const [dy, dz, r] of [[3.75, 0.25, 0.12], [3.45, 0.2, 0.07]] as const) mesh.bar([-15, y + dy, 38.4 - dz], [19.2, y + dy, 38.4 - dz], r, fine(TONE.ironLit), 7);
  mesh.bar([19.2, y + 3.9, 13.2], [19.2, y + 3.9, 38.2], 0.14, fine(TONE.ironLit), 7);
  // Ash heaps, a shovel, buckets.
  for (const [x, z, r] of [[17.9, 36.8, 0.9], [18.6, 21, 0.45], [12, 14, 0.55], [-14.4, 37.4, 0.8]] as const) {
    mesh.lathe(x, y, z, [[r, 0], [r * 0.7, r * 0.2], [r * 0.3, r * 0.42], [0, r * 0.47]], { color: scale(TONE.soot, 2.2), skin: Skin.stone, map: 201 }, 10);
  }
  mesh.bar([18.2, y + 0.3, 37.2], [19.1, y + 1.5, 38.1], 0.018, fine(TONE.woodLit), 5);
}
function linen(site: Site): void {
  const { mesh, next } = site;
  const y = Y.flue;
  // Shelves as high as one can reach, and folded sheets, sorted by nobody.
  const shelf = (f: Frame, from: number, to: number): void => {
    const n = Math.max(1, Math.round((to - from) / 0.95));
    const each = (to - from) / n;
    for (let i = 0; i <= n; i++) f.box(from + i * each, 0, 0.12, 0.05, 2.45, 0.24, fine(TONE.wood));
    for (let s = 0; s < 5; s++) f.box((from + to) / 2, 0.12 + s * 0.52, 0.12, to - from, 0.035, 0.24, fine(TONE.woodLit));
    for (let i = 0; i < n; i++) for (let s = 0; s < 4; s++) if (next() < 0.86) folded(site, f, from + (i + 0.5) * each, 0.16 + s * 0.52, 0.12, each * 0.74, 0.2, 2 + Math.floor(next() * 4));
  };
  shelf(frameAt(mesh, 15.5, y, 0, W), 4.6, 8.4);
  shelf(frameAt(mesh, 0, y, 4, N), 6, 15);
  shelf(frameAt(mesh, 10.5, y, 0, E), -12.6, -9.6);
  shelf(frameAt(mesh, 0, y, 7.5, N), 0.2, 4);
  // The bay: boards around the round glass, and a railing about it.
  const { x, z, r } = OCULUS;
  const [x0, x1, z0, z1] = [4.7, 9.7, 13, 17];
  const n = 40;
  const edge = (a: number): Vec3 => {
    const [s, c] = [sin(a), cos(a)];
    const k = Math.min(s > 0 ? (x1 - x) / s : s < 0 ? (x0 - x) / s : 99, c > 0 ? (z1 - z) / c : c < 0 ? (z0 - z) / c : 99);
    return [x + s * k, y, z + c * k];
  };
  const inner = (a: number, up = 0, rr: number = r): Vec3 => [x + sin(a) * rr, y + up, z + cos(a) * rr];
  // The corners of the bay lie between two rays: they get rays of their own.
  const rays = [...Array.from({ length: n }, (_, i) => (i / n) * PI * 2 - PI), ...[[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([cx, cz]) => Math.atan2(cx! - x, cz! - z))].sort((a, b) => a - b);
  rays.forEach((a, i) => {
    const b = rays[(i + 1) % rays.length]! + (i === rays.length - 1 ? PI * 2 : 0);
    if (b - a < 1e-4) return;
    face(mesh, [inner(a), inner(b), edge(b), edge(a)], [0, 1, 0], { color: vary(next, TONE.board, 0.12), skin: Skin.wood, id: 160 + (i % 3) });
    face(mesh, [inner(a, -0.14), inner(b, -0.14), [edge(b)[0], y - 0.14, edge(b)[2]], [edge(a)[0], y - 0.14, edge(a)[2]]], [0, -1, 0], { color: TONE.ink });
  });
  hoop(mesh, planeOf([x, y, z], [-1, 0, 0], [0, 0, 1]), r - 0.04, r + 0.14, -0.14, 0.03, fine(TONE.brass), 28, { bevel: 0.015 });
  for (let i = 0; i < 4; i++) mesh.bar(inner((i * PI) / 4, -0.03), inner((i * PI) / 4 + PI, -0.03), 0.02, fine(TONE.ironLit), 5);
  hoop(mesh, planeOf([x, y, z], [-1, 0, 0], [0, 0, 1]), r * 0.48, r * 0.52, -0.05, -0.01, fine(TONE.ironLit), 20);
  // Light lies on the glass in a few strokes.
  for (let i = 0; i < 6; i++) face(mesh, [inner(0.5 + i * 0.09, -0.02, r * 0.9), inner(0.55 + i * 0.09, -0.02, r * 0.9), inner(0.75 + i * 0.05, -0.02, r * 0.35), inner(0.72 + i * 0.05, -0.02, r * 0.35)], [0, 1, 0], { color: TONE.glass, glow: 0.12 });
  rail(mesh, [x0 + 0.05, y, 13.1], [x0 + 0.05, y, z1 - 0.05]);
  rail(mesh, [x0 + 0.05, y, z1 - 0.05], [x1 - 0.05, y, z1 - 0.05]);
  rail(mesh, [x1 - 0.05, y, z1 - 0.05], [x1 - 0.05, y, 15.25]);
  for (const s of [x0, x1]) mesh.bar([s, y - 0.1, z1 - 0.3], [s, y - 2.6, 13.05], 0.05, fine(TONE.iron), 6);
  for (const [a, b] of [[[x0, z0], [x0, z1]], [[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]]] as const) face(mesh, [[a[0], y - 0.3, a[1]], [b[0], y - 0.3, b[1]], [b[0], y, b[1]], [a[0], y, a[1]]], [a[0] === b[0] ? (a[0] === x0 ? -1 : 1) : 0, 0, a[1] === b[1] ? 1 : 0], fine(TONE.iron));
  // The gantry of the lift: beams over the shaft, and four wheels for its chains.
  for (const px of [-4.4, 4.4]) mesh.box(px, y + 5.6, 17.6, 0.3, 0.4, 9.6, fine(TONE.iron), "");
  for (const pz of [13.4, 21.6]) {
    mesh.box(0, y + 5.98, pz, 9.4, 0.34, 0.3, fine(TONE.iron), "");
    for (const s of [-1, 1]) mesh.bar([s * 4.4, y + 5.7, pz], [s * 4.4, SHAFT.high, pz], 0.05, fine(TONE.iron), 5);
    for (const s of [-1, 1]) mesh.bar([s * 4.4 - 0.12, y + 5.5, pz], [s * 4.4 + 0.12, y + 5.5, pz], 0.32, fine(TONE.brass), 12);
  }
}
function courtyard(site: Site): void {
  const { mesh, next } = site;
  const y = Y.court;
  for (const { mouth: at, side } of DAMPERS) mouth(site, frameAt(mesh, side * 11, y, at.z, side < 0 ? E : W), 5.4);
  // The frame of the grate, with the bolts that hold it.
  const iron: Look = fine(TONE.iron);
  for (const s of [-1, 1]) mesh.box(s * (GRATE.hw + 0.13), y, (GRATE.z0 + GRATE.z1) / 2, 0.26, 0.05, GRATE.z1 - GRATE.z0 + 0.5, iron);
  mesh.box(0, y, GRATE.z1 + 0.13, GRATE.hw * 2, 0.05, 0.26, iron);
  for (const s of [-1, 1]) for (let z = GRATE.z0 + 0.4; z < GRATE.z1; z += 1.2) mesh.lathe(s * (GRATE.hw + 0.13), y + 0.05, z, [[0.06, 0], [0.05, 0.035], [0, 0.045]], fine(TONE.ironLit), 6);
  // Gutters run to it from the corners.
  for (const [x, z] of [[-9, 15.5], [9, 15.5], [-9.6, 33], [9.6, 33]] as const) {
    const [tx, tz] = [Math.sign(x) * (GRATE.hw + 0.3), z < 24 ? 24.4 : 31.4];
    const [dx, dz] = [tx - x, tz - z];
    const long = Math.hypot(dx, dz);
    const [nx, nz] = [(dz / long) * 0.13, (-dx / long) * 0.13];
    face(mesh, [[x - nx, y + 0.006, z - nz], [tx - nx, y + 0.006, tz - nz], [tx + nx, y + 0.006, tz + nz], [x + nx, y + 0.006, z + nz]], [0, 1, 0], { color: scale(TONE.damp, 0.45) });
  }
  // What has fallen down the shaft in all those years: shutters, letters, a chair.
  for (const [x, z, turn, lean] of [[-9.6, 33.6, 0.5, 0.2], [9.3, 14.6, 2.2, 0.15], [-8.9, 14.8, -0.7, 0.1]] as const) {
    const f = frameAt(mesh, x, y, z, turn);
    for (let i = 0; i < 6; i++) f.box(0, 0.05 + i * 0.012, -0.5 + i * 0.2, 0.62, 0.03, 0.17, fine(vary(next, TONE.woodLit, 0.2)), { tilt: lean * 0.3 });
    for (const s of [-1, 1]) f.box(s * 0.34, 0.02, 0, 0.07, 0.07, 1.3, fine(TONE.wood));
  }
  letters(site, 7.4, y, 33.4, 26, 1.3);
  letters(site, -7, y, 15, 18, 1.1);
  // Where the sheets were nailed down: chains from the walls to the bed.
  for (const s of [-1, 1]) for (const z of [26.4, 30.2]) {
    const from: Vec3 = [s * 10.9, y + 4.6, z + 1.2];
    const to: Vec3 = [s * 4.8, y + 6.4, BED.z];
    chain(mesh, from, to, 0.11, fine(TONE.ironLit));
    chain(mesh, to, [s * 0.4, y + 11.6, BED.z], 0.11, fine(TONE.ironLit));
  }
}
function cistern(site: Site): void {
  const { mesh, next } = site;
  const y = Y.cistern;
  // The spillway: worn steps, and a groove on each side.
  const steps = 24;
  for (let i = 0; i < steps; i++) {
    const [z0, z1] = [GRATE.z0 + (i * (CISTERN.z0 - GRATE.z0)) / steps, GRATE.z0 + ((i + 1) * (CISTERN.z0 - GRATE.z0)) / steps];
    const h = (z: number): number => Y.court + ((Y.cistern - Y.court) * (z - GRATE.z0)) / (CISTERN.z0 - GRATE.z0);
    face(mesh, [[-GRATE.hw, h(z0), z0], [GRATE.hw, h(z0), z0], [GRATE.hw, h(z1), z1], [-GRATE.hw, h(z1), z1]], [0, 1, 0], { color: vary(next, mixTone(TONE.flag, TONE.damp, 0.4), 0.14), skin: Skin.stone, id: 100 + (i % 3) });
    face(mesh, [[-GRATE.hw, h(z1) + 0.012, z1 - 0.05], [GRATE.hw, h(z1) + 0.012, z1 - 0.05], [GRATE.hw, h(z1) + 0.008, z1], [-GRATE.hw, h(z1) + 0.008, z1]], [0, 1, 0], { color: scale(TONE.bone, 0.85), id: 9 });
  }
  // The vault: three barrels side by side, on ribs that come down on the piers.
  const spring = 3.9;
  const bays = [[-12, -5.6], [-5.6, 5.6], [5.6, 12]] as const;
  for (const [x0, x1] of bays) {
    const [mid, half] = [(x0 + x1) / 2, (x1 - x0) / 2];
    const n = 10;
    const p = (i: number, z: number, more = 0): Vec3 => [mid - cos((i / n) * PI) * (half - more), y + spring + sin((i / n) * PI) * (CISTERN.high - spring - more), z];
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * PI;
      const toward: Vec3 = [cos(a), -sin(a), 0];
      for (let z = CISTERN.z0; z < CISTERN.z1 - 0.1; z += 2) face(mesh, [p(i, z), p(i + 1, z), p(i + 1, z + 2), p(i, z + 2)], toward, { color: vary(next, mixTone(TONE.lime, TONE.ink, 0.62 + 0.2 * sin(a)), 0.1), skin: Skin.brick, id: 77 + (i % 2) });
      for (const z of [42.7, 52.3]) {
        const look: Look = { color: scale(TONE.bone, 0.62), skin: Skin.stone, id: 121 };
        face(mesh, [p(i, z - 0.3, 0.2), p(i + 1, z - 0.3, 0.2), p(i + 1, z + 0.3, 0.2), p(i, z + 0.3, 0.2)], toward, look);
        for (const s of [-1, 1]) face(mesh, [p(i, z + s * 0.3, 0.2), p(i + 1, z + s * 0.3, 0.2), p(i + 1, z + s * 0.3), p(i, z + s * 0.3)], [0, 0, s], { ...look, color: scale(look.color, 0.75) });
      }
      // The ends of the vault.
      for (const [z, s] of [[CISTERN.z0, 1], [CISTERN.z1, -1]] as const) face(mesh, [p(i, z), p(i + 1, z), [p(i + 1, z)[0], y + spring, z], [p(i, z)[0], y + spring, z]], [0, 0, s], { color: mixTone(TONE.inkLit, TONE.brick, 0.3), skin: Skin.brick });
    }
  }
  // How high the water has stood.
  for (const s of [-1, 1]) for (const h of [0.55, 0.95]) face(mesh, [[s * 11.97, y + h, CISTERN.z0], [s * 11.97, y + h, CISTERN.z1], [s * 11.97, y + h + 0.04, CISTERN.z1], [s * 11.97, y + h + 0.04, CISTERN.z0]], [-s, 0, 0], { color: scale(TONE.linenDark, 0.8) });
  // Beds of earlier guests, against the far wall and in the corners.
  for (const [x, z, turn, lean] of [[-9.8, 58.2, 0.3, 0.5], [9.6, 58.1, -0.4, 0.6], [-11, 37, 1.3, 0.35], [11, 37.2, -1.2, 0.45], [0, 59, 0.1, 1.1]] as const) {
    const f = frameAt(mesh, x, y, z, turn);
    const iron = fine(mixTone(TONE.ironLit, TONE.patch, 0.35));
    for (const s of [-1, 1]) {
      f.bar([s * 0.45, 0, 0.2], [s * 0.45, 1.6 * lean + 0.5, -0.35], 0.03, iron, 6);
      f.bar([s * 0.45, 0.1, 0.1], [s * 0.4, 0.3 + lean * 0.4, 1], 0.025, iron, 5);
    }
    for (let i = 0; i < 5; i++) f.bar([-0.36 + i * 0.18, 0.2, 0.15], [-0.36 + i * 0.18, 1.55 * lean + 0.45, -0.33], 0.012, iron, 4);
    f.bar([-0.45, 1.6 * lean + 0.5, -0.35], [0.45, 1.6 * lean + 0.5, -0.35], 0.03, iron, 6);
  }
  // Chains, and cloths that have come down with them.
  for (const [x, z, long] of [[-3, 40.5, 1.9], [4, 44.8, 1.4], [-8.4, 47.5, 1.8], [8.6, 50.4, 2.2], [2.2, 56, 1.6]] as const) {
    chain(mesh, [x, y + CISTERN.high - 0.7, z], [x, y + CISTERN.high - 0.7 - long, z], 0.13, fine(TONE.ironLit));
    if (long > 1.7) drape(mesh, frameAt(mesh, x, y, z, x), -0.35, 0.35, CISTERN.high - 0.7 - long, CISTERN.high - 2 - long, { color: scale(TONE.linenDark, 0.8), id: mesh.freshId() }, { folds: 4, deep: 0.07, next, torn: 0.5 });
  }
}
/** Lines across the shaft, on which mourning sheets were hung to dry and never taken in: along x, and where on them the sheets are. */
export const LINES = [
  { y: 2.9, z: 31.2, at: [-6.2, 3.4] }, { y: 1.6, z: 21.4, at: [6.6] }, { y: -2.4, z: 27.4, at: [-7.4, 6.8] }, { y: -6.6, z: 32.6, at: [-2.6, 7.6] }, { y: -9.4, z: 25.4, at: [-8, 8.2] }, { y: -13.6, z: 31.4, at: [-6.6, 6.2] },
] as const;
/** What hangs and crosses in the shaft itself, out of everybody's way. */
function above(site: Site): void {
  const { mesh } = site;
  const { half, z } = SHAFT;
  for (const [y, dz] of [[5.9, -4], [5.9, 4], [6.3, 0]] as const) mesh.box(0, y, z + dz, half * 2, 0.26, 0.2, fine(TONE.iron), "");
  for (const { y, z: at } of LINES) mesh.bar([-half, y + 0.3, at], [half, y + 0.3, at], 0.02, fine(TONE.linenDark), 4);
  for (const [x, dz, low] of [[-5.6, -4, -13.2], [6.4, 4, -17], [2.4, 4, -6.4], [-3, 0, -9]] as const) chain(mesh, [x, 5.9, z + dz], [x, low, z + dz], 0.12, fine(TONE.ironLit));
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
