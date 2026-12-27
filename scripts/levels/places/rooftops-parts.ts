import { BASKETS, CORE, DISH_WOOD, DISHES, type Edges, FAR_DISH, FAR_MASTS, FLANK, LANDING, LAUNDRY, LINES_ROOF, LEAN, LOFT, PEN, POCKET, ROOF_FIGHTS, ROOF_WAITS, SHEET_LINES, SKYLIGHT, TERRACE, TIPPING, TOP, TOWER, WEB } from "../../../src/levels/places/rooftops";
import { BITE } from "../../../src/levels/places/rooftops-heights";
import type { Level } from "../../../src/levels/world";
import { blend, FINE_STROKES, hex, LONG_STROKES, type Look, PaintMesh, random, type Rgb, scale, Skin, STRIDE, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim, type Shade } from "../mood";
import { type Garment, garment, SIZE } from "./rooftops-cloth";
import { blot, brokenEdge, house, parapet, place, roofFloor, settle, STONE } from "./rooftops-house";
import {
  aerial, bottle, bricks, bucket, cable, chimney, column, crate, creeper, dish, fence, fern, lampPost, lampString, lantern, linePost, plain, pot, rag, rebar, rope, sacks, scaffold, shrub, stairhead, tank, TINT, type Yard,
} from "./rooftops-props";
import { LANTERNS } from "./rooftops-drift";
import { basket, site, skylight } from "./rooftops-site";
import { SEA } from "./rooftops-sky";
import { heights } from "./rooftops-heights";
import { under } from "./rooftops-under";

/** All that stands still, part by part. What the rules know of it is where they have it; the rest hangs outside the edges or lies flat. */

const COLORS: readonly Rgb[] = [TINT.rose, TINT.ochre, TINT.olive, TINT.slate, TINT.cloth, hex("#9c5b7d"), hex("#4f8f8a")];
const KINDS: readonly Garment[] = ["shirt", "trousers", "towel", "socks", "dress", "towel"];

/** Washing between two points that sways in the breeze, for ropes that nobody comes near. */
function washing(yard: Yard, a: Vec3, b: Vec3, { from = 0.5, sag = 0.35, gap = 0.5, size = 1 } = {}): void {
  const { mesh, next } = yard;
  rope(yard, a, b, sag);
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const turn = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  for (let s = from; s < long - from; ) {
    const kind = KINDS[Math.floor(next() * KINDS.length)]!;
    const wide = SIZE[kind][0] * size;
    const t = (s + wide / 2) / long;
    if (t > 1) break;
    place(mesh, garment(kind, scale(COLORS[Math.floor(next() * COLORS.length)]!, 0.8 + next() * 0.3), 0.1), [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], turn, size);
    s += wide + gap * (0.3 + next() * 1.6);
  }
}

/** A line on two spars that lean out from the edge of a roof: so far out that the eye which follows him never gets behind it. */
function outerLine(yard: Yard, edge: number, x: number, z0: number, z1: number, y: number): void {
  washing(yard, [x, y, z0], [x, y - 0.1, z1], { gap: 0.4, size: 1.15 });
  for (const z of [z0, z1]) {
    yard.mesh.bar([edge, y - 2.7, z], [x + Math.sign(x) * 0.12, y + 0.08, z], 0.055, plain(yard.mesh, TINT.wood, Skin.wood), 5);
    yard.mesh.wire([[edge, y - 1.9, z], [(edge + x) / 2, y - 1.2, z], [x, y, z]], 0.012, plain(yard.mesh, TINT.rope), 3);
  }
}

// ---------- 1: the laundry roof ----------

function laundryRoof(yard: Yard): void {
  const { mesh, next } = yard;
  const y = LAUNDRY.y;
  stairhead(yard, -3.9, -2.1, 1.7, 1.5, y, 2.6, "x1");
  lantern(yard, [-1.86, 2.3, -1.1], { power: 1.7, radius: 9.5 });
  mesh.bar([-2.2, 2.32, -1.1], [-1.86, 2.32, -1.1], 0.018, plain(mesh, TINT.iron), 4);
  aerial(yard, -4.7, 2.6, -2.9, 2.5, 0.5);
  dish(yard, -3.1, 2.6, -1.3, 0.62);
  // A workbench of crates, with whatever was being washed and mended.
  crate(yard, 5.05, y, -2.95, [1.1, 0.95, 0.9], 0.04);
  crate(yard, 4.25, y, -2.35, [0.85, 0.72, 0.85], -0.08, scale(TINT.wood, 0.85));
  crate(yard, 5.15, y, -2.1, [0.75, 0.6, 0.6], 0.12, TINT.plank);
  rag(yard, 5.05, y + 0.95, -2.95, 0.5, TINT.cloth);
  rag(yard, 4.2, y + 0.72, -2.4, 0.42, TINT.rose);
  for (const [x, z, color] of [[5.35, -3.15, TINT.ochre], [5.2, -3.2, TINT.pale], [4.78, -3.2, TINT.olive]] as const) bottle(yard, x, y + 0.95, z, color);
  bucket(yard, 3.75, y, -3.2, 0.21);
  tank(yard, 4.9, 1.1, 0.7, y, 2.6);
  for (const [a, b] of SHEET_LINES) {
    linePost(yard, a.x, y, a.z, 0);
    linePost(yard, b.x, y, b.z, 0);
    rope(yard, [a.x, a.y, a.z], [b.x, b.y, b.z], 0.02);
  }
  rag(yard, -1.4, y, 1.2, 0.42, TINT.slate);
  rag(yard, 1.9, y, 9.3, 0.5, TINT.slate);
  cable(yard, [[-2.2, -0.4], [-1, 0.6], [-1.9, 2], [-4.6, 2.3], [-5.6, 3.4], [-5.5, 6]], y);
  cable(yard, [[5.4, 12.6], [3.4, 12.2], [2.6, 12.7]], y);
  // Outside the edge: brackets, dishes and a balcony's worth of washing.
  dish(yard, 6.6, 0.1, 3.2, 0.95, { up: 0.5, high: 1.5 });
  dish(yard, 6.5, 0.1, 9.6, 0.7, { high: 1.3 });
  dish(yard, -6.6, 0.1, 6.2, 0.85, { high: 1.6 });
  aerial(yard, -6.25, 0.55, 12.4, 3, 1.2);
  outerLine(yard, 6, 9.9, 1.2, 8.6, 2.1);
  lampPost(yard, 5.75, y + 0.5, 12.75, -2.3, 2.3, { power: 1.5, radius: 10 });
  lampPost(yard, -5.75, y + 0.5, 12.75, 2.3, 2.3, { power: 1.1, radius: 8, halo: 0.5 });
  // Boards laid ready at the edge show where one leaps.
  for (let i = 0; i < 5; i++) mesh.box(-1.2 + i * 0.6, y - 0.035, 12.72, 0.55, 0.05, 0.62, { color: scale(TINT.plank, 0.8 + next() * 0.35), skin: Skin.wood, map: LONG_STROKES }, "");
}

function linesRoof(yard: Yard): void {
  const { mesh, next } = yard;
  const y = LINES_ROOF.y;
  for (const [a, b] of WEB) rope(yard, [a.x, a.y, a.z], [b.x, b.y, b.z], 0.02, 0.02);
  for (const [x, z, turn] of [[-5.8, 18, 0.8], [5.8, 18, -0.8], [5.8, 28.6, 0.8], [-5.8, 28.6, -0.8]] as const) linePost(yard, x, y, z, turn);
  lampString(yard, [5.8, y + 2.36, 18], [5.8, y + 2.36, 28.6], 0.35, 5);
  for (const s of [-1, 1]) {
    // Troughs of herbs along both sides.
    mesh.box(s * 5.85, y - 0.01, 23.2, 0.6, 0.46, 2, { color: scale(TINT.wood, 0.9), skin: Skin.wood }, "b");
    for (const q of [-0.6, 0.1, 0.7]) fern(yard, s * 5.85, y + 0.42, 23.2 + q, 0.5, 9);
    for (const q of [-1, 1]) mesh.box(s * 5.85, y, 23.2 + q * 0.94, 0.66, 0.5, 0.1, { color: scale(TINT.wood, 0.65), skin: Skin.wood }, "b");
  }
  // Light from the stairs below, and what came off the lines before anybody left.
  const { x: sx, z: sz, hw, hd, high } = SKYLIGHT;
  skylight(yard, sx, y, sz, hw, hd, high);
  yard.lamps.push(glim(sx, y + 1.1, sz, "#ffbe62", 1.5, 7));
  for (const { x, z, r, high: up } of BASKETS) basket(yard, x, y, z, r, up);
  rag(yard, 5, y, 25.4, 0.4, TINT.rose);
  outerLine(yard, -6.5, -10.4, 20, 29, y + 2.3);
  rag(yard, 3.6, y, 21, 0.45, TINT.ochre);
  rag(yard, -3.2, y, 26.6, 0.4, TINT.cloth);
  cable(yard, [[-6.1, 20], [-4.2, 19.6], [-3.6, 20.8], [-5.2, 21.4], [-6.1, 22]], y);
  aerial(yard, -6.3, y + 0.5, 29.75, 3.2, 0.2, 3);
  dish(yard, -7.1, y, 19.6, 1, { high: 1.7 });
  dish(yard, 7, y, 26.3, 0.8, { high: 1.5 });
  outerLine(yard, 6.5, 10.4, 17, 23.6, y + 2);
  lampPost(yard, 3.75, y + 0.5, 29.85, -1.2, 2.3, { power: 1.6, radius: 9 });
  for (let i = 0; i < 3; i++) shrub(yard, -4.6 + i * 1.5, pot(yard, -4.6 + i * 1.5, y + 0.55, 16.35, 0.15), 16.35, 0.24 + next() * 0.08, 22);
}

// ---------- 2: the dishes ----------

function dishRoof(yard: Yard): void {
  const { mesh } = yard;
  const y = DISHES.y;
  for (const [x, z, hw, hd] of [[1.2, 38.5, 0.9, 0.6], [1.3, 43.6, 1.1, 0.6], [10.9, 45.2, 0.9, 0.6]] as const) chimney(yard, x, z, hw, hd, y, 2.7);
  tank(yard, 6.4, 40.6, 1.15, y, 3);
  // A wood of dishes stands round the roof, and all of them listen the same way.
  for (const [x, z, r, high] of DISH_WOOD) {
    dish(yard, x, y - 0.25, z, r, { up: 0.5, high: high + 0.5, color: scale(TINT.dish, 0.86 + r * 0.14) });
    mesh.box(x, y - 0.32, z, 1, 0.1, 1, { color: TINT.concrete, skin: Skin.stone }, "");
  }
  aerial(yard, -3.7, y + 0.55, 33.75, 4.4, 0.4, 3);
  aerial(yard, 12.85, y + 0.55, 50.8, 5, 1.9, 3);
  aerial(yard, 12.8, y + 0.55, 33.8, 3.4, 0.9, 2);
  // All their wires meet at a box on the tank.
  mesh.box(5.35, y + 1, 41.25, 0.3, 0.42, 0.42, { color: TINT.steel, map: FINE_STROKES }, "");
  for (const path of [
    [[-3.6, 35.4], [-1.6, 36.2], [-0.8, 40.4], [2.4, 41.4], [5.4, 41.5]], [[-3.6, 41.8], [-1.4, 41.2], [0.4, 41.9], [3.4, 41.9], [5.4, 41.6]], [[-3.6, 46], [-0.8, 46.4], [1, 45.4], [4, 43.6], [5.4, 41.7]],
    [[1.6, 50.7], [3.2, 48.8], [4, 45.4], [5.5, 42]], [[8.8, 50.7], [9.4, 48.9], [7.6, 46.2], [6.2, 42]], [[12.7, 42.2], [10.6, 41.6], [9.2, 42.4], [6.7, 41.9]], [[12.7, 36], [10.2, 37.2], [8.2, 39.2], [7.5, 40]],
  ] as const) cable(yard, path, y);
  rope(yard, [-3.7, y + 4.4, 33.75], [5.4, y + 2.9, 40.8], 0.7, 0.014, TINT.iron);
  rope(yard, [12.85, y + 4.9, 50.8], [7, y + 2.9, 41], 0.8, 0.014, TINT.iron);
  lampPost(yard, 0.3, y + 0.5, 33.75, 0.9, 2.3, { power: 1.4, radius: 9, halo: 0.5 });
  lantern(yard, [2.52, y + 2.1, 43.6], { power: 1.3, radius: 8 });
  mesh.bar([2.3, y + 2.13, 43.6], [2.52, y + 2.13, 43.6], 0.018, plain(mesh, TINT.iron), 4);
  // The way on: a lamp on either side of the gap in the wall.
  lampPost(yard, 12.86, y + 0.5, 46.3, -2.1, 2.1, { power: 1.8, radius: 9 });
  crate(yard, 12.3, y, 34.4, [0.9, 0.7, 0.9], 0.1);
  bucket(yard, -3.2, y, 50.2, 0.22);

  const far = FAR_DISH.y;
  chimney(yard, 25, 44.6, 0.7, 0.6, far, 2.6);
  dish(yard, 21.2, far - 0.2, 44, 1.1, { high: 1.7 });
  dish(yard, 30.9, far - 0.2, 43.6, 1.7, { high: 3 });
  dish(yard, 23.4, far - 0.2, 41.2, 0.9, { high: 1.5 });
  aerial(yard, 29.85, far + 0.55, 51.8, 4, 0.3, 3);
  lampPost(yard, 22.15, far + 0.5, 48.75, 1, 2.1, { power: 1.4, radius: 8 });
  lampPost(yard, 28.1, far + 0.5, 51.85, -1.9, 2.2, { power: 1.5, radius: 8 });
  cable(yard, [[29.6, 43.6], [27.4, 43], [26.2, 44.2], [27.6, 45.4], [29.6, 45.2]], far);
}

/** Beside the way: the head of a great chimney that stands free, and a flank clad in tin beyond the far roof that gives back what is shot at it. */
function pocket(yard: Yard): void {
  const { mesh, next } = yard;
  const { x0, x1, z0, z1, y } = POCKET;
  const [cx, cz, w, d] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0];
  const brick: Look = { color: scale(TINT.brick, 0.95), skin: Skin.brick, id: mesh.freshId() };
  const deep = 12;
  mesh.box(cx, y - deep, cz, w - 0.5, deep - 0.7, d - 0.5, brick, "tb");
  for (const [up, wide, high] of [[0.95, 0.4, 0.2], [0.75, 0.2, 0.22], [0.53, 0, 0.5]] as const) mesh.box(cx, y - up, cz, w - wide, high, d - wide, { ...brick, color: scale(TINT.brick, 0.75 + (1 - up) * 0.3), id: mesh.freshId() }, "t");
  for (const up of [4, 8]) mesh.box(cx, y - up, cz, w - 0.4, 0.12, d - 0.4, { color: TINT.iron, map: FINE_STROKES }, "");
  brokenEdge(mesh, { x: [x0 + 0.25, x1 - 0.25], z: [z0 + 0.25, z1 - 0.25] }, y - deep, { color: TINT.brick, skin: Skin.brick }, next, 2.4);
  roofFloor(mesh, POCKET, 47);
  // One flue of it still smokes a little, turned across the others.
  const own: Yard = { ...yard, mesh: new PaintMesh([[0, 0, 0, 0]], { next: 4711 }) };
  chimney(own, 0, 0, 0.4, 0.4, 0, 2.3);
  place(mesh, own.mesh, [19.7, y, 37.4], Math.PI / 4);
  mesh.bar([19.7, y + 1.75, 37.85], [19.7, y + 1.8, 38.15], 0.02, plain(mesh, TINT.iron), 4);
  lantern(yard, [19.7, y + 1.8, 38.15], { power: 1.3, radius: 7, halo: 0.45 });

  // The flank: a stack of brick, and on both sides sheets of tin, each a little brighter or duller than the next.
  const { x, z, hw, hd, turn, low, high } = FLANK;
  const stack = new PaintMesh([[0, 0, 0, 0]], { next: 4801 });
  stack.box(0, low, 0, hw * 2 - 0.06, high - low - 0.1, hd * 2 - 0.05, { color: scale(TINT.brick, 0.85), skin: Skin.brick, id: stack.freshId() }, "b");
  stack.box(0, high - 0.22, 0, hw * 2 + 0.16, 0.22, hd * 2 + 0.16, { color: STONE.coping, skin: Skin.stone, id: stack.freshId() }, "");
  const [columns, rows] = [7, 3];
  const from = FAR_DISH.y + 0.5;
  // A broad gleam runs aslant over all the sheets, or it would pass for plaster from afar.
  for (const s of [-1, 1]) for (let i = 0; i < columns; i++) for (let k = 0; k < rows; k++) {
    const [wide, tall] = [(hw * 2 - 0.1) / columns, (high - 0.24 - from) / rows];
    const gleam = Math.max(0, 1 - Math.abs(i - k * 1.1 - 2) / 2.2);
    const shine = blend(scale(TINT.steel, 0.95 + 0.2 * next()), hex("#f4f8ff"), gleam);
    stack.box((i + 0.5) * wide - hw + 0.05, from + k * tall + 0.015, s * (hd - 0.012), wide - 0.03, tall - 0.03, 0.024, { color: scale(shine, 1.05), glow: 0.4 * gleam, map: LONG_STROKES, id: stack.freshId() }, "");
  }
  brokenEdge(stack, { x: [-hw + 0.05, hw - 0.05], z: [-hd + 0.03, hd - 0.03] }, low + 0.1, { color: TINT.brick, skin: Skin.brick }, next, 1.4);
  place(mesh, settle(stack), [x, 0, z], turn);
}

// ---------- 3: the pigeon loft ----------

/** A hole with an arch, a sill and a perch; what is behind it is dark. */
function pigeonHole(own: PaintMesh, x: number, y: number, z: number, wide: number, high: number, looks: { dark: Look; rim: Look; sill: Look }): void {
  const r = wide / 2;
  const n = 6;
  const on = (i: number, k: number): Vec3 => [x - Math.cos((i / n) * Math.PI) * r * k, y + high - r + Math.sin((i / n) * Math.PI) * r * k, z];
  own.quad([x - r, y, z], [x + r, y, z], [x + r, y + high - r, z], [x - r, y + high - r, z], looks.dark);
  for (let i = 0; i < n; i++) {
    own.tri([x, y + high - r, z], on(i + 1, 1), on(i, 1), [0, 0, 1], [0, 0, 1], [0, 0, 1], looks.dark);
    own.quad([on(i, 1)[0], on(i, 1)[1], z + 0.02], [on(i + 1, 1)[0], on(i + 1, 1)[1], z + 0.02], [on(i + 1, 1.22)[0], on(i + 1, 1.22)[1], z + 0.02], [on(i, 1.22)[0], on(i, 1.22)[1], z + 0.02], looks.rim, [0, 0, 1]);
    own.quad([on(i, 1.22)[0], on(i, 1.22)[1], z + 0.02], [on(i + 1, 1.22)[0], on(i + 1, 1.22)[1], z + 0.02], [on(i + 1, 1)[0], on(i + 1, 1)[1], z + 0.02], [on(i, 1)[0], on(i, 1)[1], z + 0.02], looks.rim, [0, 0, 1]);
  }
  own.box(x, y - 0.045, z + 0.05, wide + 0.14, 0.045, 0.16, looks.sill, "");
}
/** Perches where a pigeon may sit, for whoever draws the pigeons: place and heading. */
export interface Perch {
  at: Vec3;
  heading: number;
}
export const LOFT_HOUSE = { x: 26, half: 5.4, z: 69.66, back: 74.3, eaves: 6.5, ridge: 9.1, hatch: { x: 1.75, low: 5.45, high: 7.15 } } as const;

function pigeonLoft(yard: Yard, perches: Perch[]): void {
  const { mesh, next } = yard;
  const y = LOFT.y;
  const { x, half, z, back, eaves, ridge, hatch } = LOFT_HOUSE;
  const board = (k: number): Look => ({ color: scale(TINT.wood, k), skin: Skin.wood, id: mesh.freshId(), map: LONG_STROKES });
  const tones = [0.98, 0.86, 1.1, 0.92].map(board);
  const beam = board(0.6);
  const roofAt = (px: number): number => eaves + (ridge - eaves) * (1 - Math.abs(px - x) / half);
  const inHatch = (px: number, py: number): boolean => Math.abs(px - x) < hatch.x && py > hatch.low - y && py < hatch.high - y;
  // The front is boarded upright, with room for the door and for the great hatch over it.
  for (let i = 0; i < 40; i++) {
    const [a, b] = [x - half + (i / 40) * half * 2, x - half + ((i + 1) / 40) * half * 2];
    const mid = (a + b) / 2;
    const [door, over] = [Math.abs(mid - x) < 1.85, Math.abs(mid - x) < hatch.x];
    const low = Math.abs(mid - x) > 2.1 ? y - 0.75 - 0.25 * next() : door ? y + 2.52 : y;
    const top = roofAt(mid);
    const runs: [number, number][] = over ? [[low, hatch.low], [hatch.high, top]] : [[low, top]];
    for (const [from, to] of runs) mesh.box(mid, from, z + 0.04, b - a - 0.015, to - from, 0.08, tones[i % 4]!, "");
  }
  for (const s of [-1, 1]) {
    mesh.box(x + s * 1.97, y, z - 0.02, 0.24, eaves - y + 1.2, 0.22, beam, "");
    mesh.box(x + s * (half - 0.08), y - 1, z - 0.02, 0.2, eaves - y + 1, 0.2, beam, "");
    // Struts carry the wings out over the gap.
    for (const q of [z + 0.3, back - 0.2]) mesh.bar([x + s * (half - 0.2), y - 0.9, q], [x + s * 2.2, y - 3.2, q], 0.08, beam, 4);
    mesh.box(x + s * (half + 2.1) / 2, y - 0.95, (z + back) / 2, half - 2.1, 0.16, back - z, beam, "");
    // The slope of the roof, tiled in rows, one side of it in the light.
    const rows = 9;
    for (let i = 0; i < rows; i++) {
      const [p, q] = [i / rows, (i + 1) / rows + 0.03];
      const at = (t: number, up: number): [number, number] => [x + s * (half + 0.45) * t, ridge + 0.16 - (ridge - eaves) * t * 1.05 + up];
      const [[ax, ay], [bx, by]] = [at(p, 0), at(q, 0.05)];
      const look: Look = { color: scale(blend(TINT.brick, TINT.slate, 0.35), 0.72 + next() * 0.3), skin: Skin.wood, id: mesh.freshId(), map: LONG_STROKES };
      const [f, r] = [z - 0.5, back + 0.35];
      const c: [Vec3, Vec3, Vec3, Vec3] = [[bx, by, f], [bx, by, r], [ax, ay, r], [ax, ay, f]];
      if (s > 0) mesh.quad(c[3], c[2], c[1], c[0], look);
      else mesh.quad(...c, look);
      if (s > 0) mesh.quad(c[0], c[1], c[2], c[3], { ...look, color: scale(look.color, 0.5) });
      else mesh.quad(c[3], c[2], c[1], c[0], { ...look, color: scale(look.color, 0.5) });
    }
    const [[ex, ey], [tx, ty]] = [[x + s * (half + 0.5), ridge + 0.16 - (ridge - eaves) * 1.08], [x, ridge + 0.2]];
    for (const [f, out] of [[z - 0.52, -1], [back + 0.36, 1]] as const) for (const [k, tone] of [[0, 0.62], [1, 0.95]] as const) {
      const [d0, d1] = k ? [0.02, -0.1] : [0.02, 0.34];
      const c: [Vec3, Vec3, Vec3, Vec3] = [[ex, ey - d1, f + out * k * 0.02], [tx, ty - d1, f + out * k * 0.02], [tx, ty - d0, f + out * k * 0.02], [ex, ey - d0, f + out * k * 0.02]];
      mesh.twoSided(...c, { color: scale(TINT.wood, tone), skin: Skin.wood, map: LONG_STROKES, id: mesh.freshId() });
    }
    // Sides of the wings, and the passage walls that the rules know.
    mesh.box(x + s * (half - 0.05), y - 0.9, (z + back) / 2, 0.08, eaves - y + 0.9, back - z, tones[s > 0 ? 0 : 1]!, "");
    mesh.box(x + s * 1.95, y - 0.1, 72, 0.24, 3.3, 4.9, tones[2]!, "b");
  }
  mesh.box(x, ridge + 0.1, (z + back) / 2 - 0.05, 0.3, 0.16, back - z + 0.9, beam, "");
  mesh.box(x, y + 2.5, z - 0.03, 4.2, 0.26, 0.24, beam, "");
  mesh.box(x, eaves - 0.02, z - 0.05, half * 2, 0.18, 0.16, beam, "");
  // Rows of holes, each with its perch.
  const own = new PaintMesh();
  const looks = { dark: { color: hex("#141a33"), id: own.freshId(), map: FINE_STROKES }, rim: { color: scale(TINT.plank, 1.05), id: own.freshId(), map: FINE_STROKES }, sill: { color: scale(TINT.wood, 1.25), id: own.freshId(), map: FINE_STROKES } } satisfies Record<string, Look>;
  for (let row = 0; row < 8; row++) for (let i = 0; i < 13; i++) {
    const [px, py] = [-half + 0.52 + i * ((half * 2 - 1.04) / 12), 0.15 + row * 0.72 - 0.6];
    if (Math.abs(px) < 2.25 && py < 2.75) continue;
    if (inHatch(x + px, py + 0.25) || inHatch(x + px + 0.3 * Math.sign(-px), py + 0.25) || inHatch(x + px, py) || inHatch(x + px, py + 0.5)) continue;
    if (y + py + 0.62 > roofAt(x + px) - 0.12 || Math.abs(y + py + 0.2 - eaves) < 0.34) continue;
    // The front looks to -z, so the piece is turned round, and x with it.
    pigeonHole(own, -px, py, 0, 0.36, 0.46, looks);
    if (next() < 0.5) perches.push({ at: [x + px, y + py + 0.0, z - 0.1], heading: Math.PI + (next() - 0.5) * 1.6 });
  }
  place(mesh, own, [x, y, z - 0.005], Math.PI);
  // Inside: racks, straw and bare rafters under the sky.
  for (const s of [-1, 1]) for (let row = 0; row < 4; row++) {
    mesh.box(x + s * 1.72, y + 0.35 + row * 0.62, 73, 0.3, 0.045, 2.6, beam, "");
    for (let i = 0; i < 5; i++) mesh.box(x + s * 1.72, y + 0.36 + row * 0.62, 71.75 + i * 0.6, 0.3, 0.6, 0.04, tones[i % 4]!, "");
  }
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) mesh.bar([x + s * 2.6, eaves + 1.1, z + 0.6 + i * 1.15], [x, ridge, z + 0.6 + i * 1.15], 0.06, beam, 4);
  // The ramp he walks on: boards across, straw on them.
  for (let i = 0; i < 16; i++) {
    const [p, q] = [69.4 + (i / 16) * 5, 69.4 + ((i + 1) / 16) * 5 - 0.02];
    const at = (pz: number): number => y + ((pz - 69.4) / 5) * (TERRACE.y - y);
    mesh.quad([x - 1.95, at(q), q], [x + 1.95, at(q), q], [x + 1.95, at(p), p], [x - 1.95, at(p), p], { ...tones[i % 4]!, color: scale(TINT.wood, 0.8 + next() * 0.3) });
  }
  for (let i = 0; i < 9; i++) {
    const pz = 70 + next() * 4;
    blot(mesh, [x + (next() - 0.5) * 3, y + ((pz - 69.4) / 5) * (TERRACE.y - y) + 0.03, pz], 0.16 + next() * 0.24, { color: scale(TINT.rope, 0.6 + next() * 0.2), map: FINE_STROKES, id: mesh.freshId() }, next, 1.8);
  }
}

/** The loft as far as its rim in the east, which breaks off the second time; and the foot of the wall that stands on that. */
const LOFT_HOLDS: Edges = { ...LOFT, x1: LOFT.x1 - BITE.wide };
const EAST: Vec3 = [LOFT.x1 - 0.15, LOFT.y, (LOFT.z0 + LOFT.z1) / 2];
/** `east` is all that goes down with the eastern wall. */
function loftRoof(yard: Yard, east: Yard, perches: Perch[]): void {
  const { mesh, next } = yard;
  const { x0, x1, z0, z1, y } = LOFT;
  chimney(yard, 22.6, 60.6, 0.5, 1.3, y, 2.4);
  tank(yard, 28.9, 63.6, 1.1, y, 3, TINT.slate);
  // A garden has grown over the edges and hangs down the house.
  creeper(east, [x1 + 0.02, y + 0.5, z0], [x1 + 0.02, y + 0.5, z1], [1, 0], 3.2);
  creeper(yard, [x0, y + 0.45, z0 - 0.04], [25.1, y + 0.45, z0 - 0.04], [0, -1], 3.6);
  creeper(yard, [27.9, y + 0.45, z0 - 0.04], [x1, y + 0.45, z0 - 0.04], [0, -1], 3);
  for (const [a, b] of [[55.6, 57.5], [60.1, 60.9], [68.7, 69.6]] as const) creeper(yard, [x0 - 0.02, y + 0.45, a], [x0 - 0.02, y + 0.45, b], [-1, 0], 2.8);
  creeper(yard, [x0 - 0.06, y - 0.1, 61], [x0 - 0.06, y - 0.1, 68.6], [-1, 0], 1.8);
  for (const [x, z, r] of [[19, 55.75, 0.17], [20.6, 55.75, 0.15], [22.3, 55.75, 0.18], [24, 55.75, 0.15], [29, 55.75, 0.17], [30.8, 55.75, 0.15], [32.5, 55.75, 0.18], [33.35, 58, 0.17], [33.35, 60.4, 0.15], [33.35, 62.6, 0.18], [33.35, 65, 0.16], [33.35, 67.4, 0.18], [19.2, 69.45, 0.17], [21, 69.45, 0.15], [31.2, 69.45, 0.16], [32.8, 69.45, 0.18]] as const) {
    const on = x > 33 ? east : yard;
    const top = pot(on, x, y + PARAPET_HIGH, z, r);
    if (next() > 0.4) fern(on, x, top, z, 0.5 + next() * 0.4, 12);
    else shrub(on, x, top, z, 0.26 + next() * 0.1, 26);
  }
  // Great ferns stand on brackets outside, taller than he is.
  for (const [x, z, size] of [[34.3, 57, 1.5], [34.4, 61.5, 1.9], [34.3, 66.3, 1.6], [17.9, 56.2, 1.3], [17.8, 69, 1.5], [21.4, 54.9, 1.2], [30.6, 54.9, 1.4]] as const) {
    const on = x > 33 ? east : yard;
    on.mesh.box(x, y - 0.35, z, 0.9, 0.5, 0.9, { color: scale(TINT.clay, 0.8), skin: Skin.stone }, "");
    fern(on, x, y + 0.1, z, size, 17);
  }
  lampPost(yard, 24.9, y + 0.5, 55.75, 0.4, 2.2, { power: 1.5, radius: 9 });
  for (const s of [-1, 1]) {
    mesh.bar([26 + s * 2.35, y + 2.75, 69.7], [26 + s * 2.35, y + 2.75, 69.2], 0.022, plain(mesh, TINT.iron), 4);
    lantern(yard, [26 + s * 2.35, y + 2.74, 69.22], { power: 1.5, radius: 9.5 });
  }
  lantern(yard, [23.3, y + 2, 60.6], { power: 1, radius: 7, halo: 0.45 });
  mesh.bar([23.1, y + 2.02, 60.6], [23.3, y + 2.02, 60.6], 0.016, plain(mesh, TINT.iron), 4);
  // Ropes along both sides: what hangs on them tells the wind.
  for (const [x, a, b] of [[33.3, 56.6, 69.3], [18.3, 56.8, 69.3]] as const) {
    for (const z of [a, b]) {
      const low = x > 30 ? y + PARAPET_HIGH - 0.05 : y - 0.9;
      const own = (x > 30 ? east : yard).mesh;
      own.bar([x, low, z], [x, y + 2.5, z], 0.045, plain(own, TINT.wood, Skin.wood), 5);
      if (x < 30) mesh.bar([x, y - 0.8, z], [x0 + 0.1, y - 0.4, z], 0.04, plain(mesh, TINT.wood, Skin.wood), 4);
    }
    rope(x > 30 ? east : yard, [x, y + 2.35, a], [x, y + 2.35, b], 0.03, 0.018);
  }
  // Their pen, with corn in it and what they left of that.
  for (const x of [PEN.x0, PEN.x1]) {
    const own = new PaintMesh();
    fence(own, 69.3 - PEN.z, PEN.high);
    place(mesh, own, [x, y, PEN.z], -Math.PI / 2);
  }
  for (let i = 0; i < 6; i++) blot(mesh, [24.7 + next() * 2.6, y + 0.012, 67.7 + next() * 1.2], 0.2 + next() * 0.3, { color: scale(TINT.rope, 0.55 + next() * 0.2), map: FINE_STROKES, id: mesh.freshId() }, next);
  bucket(yard, 31.3, y, 68.9, 0.2);
  pigeonLoft(yard, perches);
  terrace(yard);
}
const PARAPET_HIGH = 0.55;

/** The quiet place: a bench, tea, a string of lamps, and the whole sky. */
function terrace(yard: Yard): void {
  const { mesh, next } = yard;
  const { x0, x1, z0, z1, y } = TERRACE;
  const wood = (k: number): Look => ({ color: scale(TINT.plank, k), skin: Skin.wood, map: LONG_STROKES, id: mesh.freshId() });
  for (const [dx, high] of [[0.24, 0.44], [0, 0.45], [-0.24, 0.44]] as const) mesh.box(22 + dx, y + high, 77.4, 0.21, 0.05, 2, wood(0.9 + next() * 0.2), "");
  for (const up of [0.62, 0.8]) mesh.box(21.68, y + up, 77.4, 0.05, 0.14, 2, wood(1), "");
  for (const s of [-0.85, 0.85]) for (const dx of [-0.28, 0.28]) mesh.box(22 + dx, y, 77.4 + s, 0.08, dx < 0 ? 0.95 : 0.45, 0.08, wood(0.6), "b");
  // A tray with a teapot that is still warm.
  mesh.box(22, y + 0.5, 77.9, 0.36, 0.02, 0.46, plain(mesh, TINT.ochre), "");
  mesh.lathe(22, y + 0.52, 77.98, [[0.05, 0], [0.085, 0.05], [0.07, 0.11], [0.02, 0.14], [0, 0.17]], plain(mesh, TINT.rose), 8);
  for (const s of [-1, 1]) mesh.lathe(22 + s * 0.08, y + 0.52, 77.8, [[0.025, 0], [0.032, 0.07], [0, 0.06]], plain(mesh, TINT.pale), 6);
  for (const [x, z, r] of [[20.9, 74.7, 0.26], [31.1, 74.7, 0.28], [31.05, 80.1, 0.27], [20.95, 80.1, 0.25]] as const) fern(yard, x, pot(yard, x, y, z, r), z, 0.95, 15);
  for (const [x, z] of [[31.35, 76.2], [31.35, 78], [20.65, 76], [23, 80.45], [29.4, 80.45]] as const) shrub(yard, x, pot(yard, x, y + PARAPET_HIGH, z, 0.15), z, 0.27, 24);
  creeper(yard, [x1 + 0.02, y + 0.5, z0], [x1 + 0.02, y + 0.5, z1], [1, 0], 2.4);
  creeper(yard, [x0 - 0.02, y + 0.5, z0], [x0 - 0.02, y + 0.5, z1], [-1, 0], 2.4);
  for (const x of [20.7, 31.3]) linePost(yard, x, y + PARAPET_HIGH - 0.1, 80.45, Math.PI / 2, 2.3);
  lampString(yard, [20.7, y + 2.7, 80.45], [31.3, y + 2.7, 80.45], 0.45, 7, { power: 0.5, radius: 6, halo: 0.24 });
  for (let i = 0; i < 6; i++) mesh.box(24.6 + i * 0.56, y - 0.03, 80.3, 0.52, 0.045, 0.6, wood(0.85 + next() * 0.3), "");
}

// ---------- 4: where the lines cross ----------

function crossing(yard: Yard): void {
  // The great roof brings its lanterns along; their light, which also falls on him, waits for it where it stands and where it comes to rest.
  for (const at of [ROOF_WAITS, ROOF_FIGHTS]) for (const [dx, dy, dz] of LANTERNS) yard.lamps.push(glim(at.x + dx, at.y + dy - 0.25, at.z + dz, "#ffc46a", at === ROOF_WAITS ? 0.7 : 1, 7.5));
  // The two masts far out over the gap stand on roofs of their own.
  for (const [i, { x, y, z }] of FAR_MASTS.entries()) {
    const edges: Edges = { x0: x - 3 + (i ? -0.6 : 0.6), x1: x + 3 + (i ? -0.6 : 0.6), z0: z - 2.6, z1: z + 3, y: y - 2.5 };
    roof(yard, edges, 60 + i, 3);
    linePost(yard, x, y - 2.5, z, i ? 0.4 : -0.4, 2.6);
    aerial(yard, x + (i ? -2.4 : 2.4), y - 2, z + 1.8, 3.6, i);
    dish(yard, x + (i ? -2 : 2.2), y - 2.5, z - 1, 1, { high: 1.6 });
    lampPost(yard, x + (i ? 1.4 : -1.6), y - 2.5, z + 2, i ? 1 : -1, 2.4, { power: 1, radius: 7, halo: 0.55 });
  }
}
/** A small roof that nobody reaches: floor, wall all round, and its house. */
function roof({ mesh }: Yard, edges: Edges, seed: number, floors: number): void {
  house(mesh, edges, { floors, seed, sides: ["east", "west"] });
  roofFloor(mesh, edges, seed);
  const { x0, x1, z0, z1, y } = edges;
  for (const [x, z, hw, hd] of [[(x0 + x1) / 2, z0 + 0.15, (x1 - x0) / 2, 0.15], [(x0 + x1) / 2, z1 - 0.15, (x1 - x0) / 2, 0.15], [x0 + 0.15, (z0 + z1) / 2, 0.15, (z1 - z0) / 2], [x1 - 0.15, (z0 + z1) / 2, 0.15, (z1 - z0) / 2]] as const) {
    parapet(mesh, { shape: "box", x, z, hw, hd, low: y - 0.2, high: y + 0.55 }, seed + x);
  }
}

// ---------- 5: the house that was never finished ----------

/** The top of raw concrete, all of it flat: the squares it was poured in, each of another day, the joints between them, holes of the ties, a rim worn pale, and a place where it has come off the steel. */
function poured(mesh: PaintMesh, x: number, y: number, z: number, hw: number, hd: number, color: Rgb): void {
  const own = random(Math.round(Math.abs(x * 31 + z * 17 + hw * 113 + hd * 59)) + 11);
  const id = (k: number): number => 1 + ((k * 61 + Math.round(hw * 40)) % 253);
  const flat = (a: number, b: number, p: number, q: number, up: number, look: Look): void => mesh.quad([x + a, y + up, z + q], [x + b, y + up, z + q], [x + b, y + up, z + p], [x + a, y + up, z + p], look, [0, 1, 0]);
  const thin = (tone: Rgb, k: number): Look => ({ color: tone, map: FINE_STROKES, id: id(k) });
  const kinds = [color, blend(color, hex("#6c7590"), 0.4), blend(color, hex("#94867a"), 0.4), blend(color, hex("#5b5f6c"), 0.35)] as const;
  const [joint, lip] = [thin(scale(color, 0.38), 3), thin(scale(color, 1.32), 5)];
  const [nx, nz] = [Math.max(2, Math.round((hw * 2) / 1.3)), Math.max(2, Math.round((hd * 2) / 1.3))];
  const [w, d] = [(hw * 2) / nx, (hd * 2) / nz];
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const [a, p] = [-hw + i * w, -hd + k * d];
    flat(a, a + w, p, p + d, 0, { color: scale(kinds[Math.floor(own() * 4)]!, 0.84 + own() * 0.26), skin: Skin.stone, id: id(10 + i * 7 + k * 3) });
    for (const [u, v] of [[0.2, 0.2], [0.8, 0.8]] as const) flat(a + w * u - 0.026, a + w * u + 0.026, p + d * v - 0.026, p + d * v + 0.026, 0.004, joint);
    // The float has left its strokes in some of them.
    if (own() < 0.45) for (let n = 0; n < 5; n++) flat(a + 0.16, a + w - 0.16 - own() * 0.4, p + 0.2 + n * 0.2, p + 0.225 + n * 0.2, 0.003, thin(scale(color, n % 2 ? 0.74 : 1.12), 7));
  }
  for (let i = 1; i < nx; i++) {
    flat(-hw + i * w - 0.014, -hw + i * w + 0.014, -hd, hd, 0.005, joint);
    flat(-hw + i * w + 0.014, -hw + i * w + 0.032, -hd, hd, 0.005, lip);
  }
  for (let k = 1; k < nz; k++) {
    flat(-hw, hw, -hd + k * d - 0.014, -hd + k * d + 0.014, 0.0055, joint);
    flat(-hw, hw, -hd + k * d + 0.014, -hd + k * d + 0.032, 0.0055, lip);
  }
  for (const s of [-1, 1]) {
    for (let a = -hw; a < hw - 0.1; a += 0.5) flat(a, Math.min(hw, a + 0.47), s * (hd - 0.045) - 0.045 - own() * 0.02, s * (hd - 0.045) + 0.045, 0.006, lip);
    for (let p = -hd; p < hd - 0.1; p += 0.5) flat(s * (hw - 0.045) - 0.045, s * (hw - 0.045) + 0.045 + (s < 0 ? own() * 0.03 : 0), p, Math.min(hd, p + 0.47), 0.0065, lip);
  }
  // Here the skin has gone, and the mats of steel lie bare.
  if (Math.min(hw, hd) < 1.9) return;
  const [cx, cz, r] = [(own() - 0.5) * hw * 0.9, (own() - 0.5) * hd * 0.9, 0.55 + own() * 0.3];
  const rim = Array.from({ length: 13 }, (_, i): [number, number] => {
    const [t, far] = [(i / 13) * Math.PI * 2, r * (0.72 + own() * 0.45)];
    return [Math.sin(t) * far, Math.cos(t) * far];
  });
  const [hole, broken] = [thin(scale(color, 0.36), 31), thin(scale(color, 1.2), 33)];
  rim.forEach(([a, p], i) => {
    const [b, q] = rim[(i + 1) % rim.length]!;
    for (const [k, up, look] of [[1.12, 0.0068, broken], [1, 0.0076, hole]] as const) mesh.tri([x + cx, y + up, z + cz], [x + cx + a * k, y + up, z + cz + p * k], [x + cx + b * k, y + up, z + cz + q * k], [0, 1, 0], [0, 1, 0], [0, 1, 0], look);
  });
  const steel = thin(hex("#6b4a3c"), 35);
  for (let k = -3; k <= 3; k++) {
    const half = Math.sqrt(Math.max(0, (r * 0.86) ** 2 - (k * 0.17) ** 2));
    if (half < 0.12) continue;
    flat(cx + k * 0.17 - 0.013, cx + k * 0.17 + 0.013, cz - half, cz + half, 0.0085, steel);
    flat(cx - half, cx + half, cz + k * 0.17 - 0.013, cz + k * 0.17 + 0.013, 0.0092, steel);
  }
}

/** Raw concrete with a broken rim. `y` is its top. */
export function rawSlab({ mesh, next }: Pick<Yard, "mesh" | "next">, x: number, y: number, z: number, hw: number, hd: number, { thick = 0.3, color = TINT.concrete, steel = true } = {}): void {
  const look: Look = { color, skin: Skin.stone, id: mesh.freshId() };
  mesh.box(x, y - thick, z, hw * 2, thick, hd * 2, look, "tb");
  mesh.quad([x - hw, y - thick, z - hd], [x + hw, y - thick, z - hd], [x + hw, y - thick, z + hd], [x - hw, y - thick, z + hd], { ...look, color: scale(color, 0.45), id: mesh.freshId() });
  poured(mesh, x, y, z, hw, hd, color);
  // Pieces of the rim have gone; what is missing is dark, and lies below the edge.
  for (let i = Math.round((hw + hd) * 1.1); i > 0; i--) {
    const across = next() > 0.5;
    const s = next() > 0.5 ? 1 : -1;
    const at = (next() - 0.5) * 2 * ((across ? hw : hd) - 0.3);
    const long = 0.2 + next() * 0.5;
    mesh.box(x + (across ? at : s * hw), y - thick * (0.75 + next() * 0.3), z + (across ? s * hd : at), across ? long : 0.06, thick * 0.55, across ? 0.06 : long, { color: scale(color, 0.55), map: FINE_STROKES, skin: Skin.stone }, "");
  }
  if (!steel) return;
  const rust = plain(mesh, TINT.rust);
  for (let i = Math.round((hw + hd) * 2.2); i > 0; i--) {
    const across = next() > 0.5;
    const s = next() > 0.5 ? 1 : -1;
    const at = (next() - 0.5) * 2 * ((across ? hw : hd) - 0.15);
    const [px, pz] = across ? [x + at, z + s * hd] : [x + s * hw, z + at];
    const out = 0.16 + next() * 0.3;
    mesh.bar([px, y - thick * 0.5, pz], [px + (across ? (next() - 0.5) * 0.15 : s * out), y - thick * 0.5 - next() * 0.14, pz + (across ? s * out : (next() - 0.5) * 0.15)], 0.014, rust, 3);
  }
}

function pillars(yard: Yard, level: Level): void {
  const { mesh, next } = yard;
  const all = level.walls.filter((wall) => wall.tag === "pillar" && wall.shape === "post");
  for (const wall of all) if (wall.shape === "post") column(yard, wall.x, wall.z, 0.25, wall.low - 2, wall.high);
  // Beams on some of them, one of them broken in the middle.
  const beam = (a: Vec3, b: Vec3): void => {
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
    mesh.turnedBox((a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2, 0.38, 0.5, long, Math.atan2(b[0] - a[0], b[2] - a[2]), { color: scale(TINT.concrete, 0.9), skin: Skin.stone });
  };
  beam([18.5, 6.1, 136.7], [18.5, 6.1, 148.1]);
  beam([18.5, 6.1, 148.1], [23.6, 6.1, 148.1]);
  rebar(yard, 23.7, 6.25, 148.1, 0.14, 0.5);
  beam([27.7, 6.1, 148.1], [27.7, 6.1, 153]);
  beam([27.7, 6.1, 131.7], [31.4, 6.1, 131.7]);
  // The floors below: what is left of them, far enough aside that a falling slab passes.
  for (const [x, y, z, hw, hd] of [[19.4, -0.3, 140, 2.2, 2.4], [30.4, -0.2, 134.6, 2.4, 3.6], [30.6, -3.8, 136, 2.8, 4.6], [19, -3.9, 139.6, 2.4, 3.2], [24, -0.4, 150.2, 5.4, 1.4], [23, -4, 150.6, 6, 1.6], [33, 3.2, 149.4, 1.4, 2]] as const) rawSlab(yard, x, y, z, hw, hd);
  for (const [x, z] of [[31.9, 131.7], [31.9, 138.6], [17.6, 142.6], [31.8, 151]] as const) column(yard, x, z, 0.24, -8, 2.2 + next() * 2);
  scaffold(yard, 32.4, 35.2, 138.6, 1.3, -6, 1.4);
  scaffold(yard, 14.6, 17.2, 136.4, 1.2, -5, 3.4);
  sacks(yard, 19.2, -0.3, 140.6, 6);
  bricks(yard, 30.4, -0.2, 133, 0.4);
  bricks(yard, 32.8, 3.2, 149.6, 1.2);

  // The landing: the last roof that still belongs to a house.
  const { x0, x1, z0, z1, y } = LANDING;
  house(mesh, LANDING, { floors: 2, seed: 71, wall: "brick", sides: ["east", "west"] });
  rawSlab(yard, (x0 + x1) / 2, y, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2);
  for (const [x, z] of [[x0 + 0.25, z0 + 0.25], [x1 - 0.25, z0 + 0.25], [x0 + 0.25, z1 - 0.25]] as const) {
    mesh.box(x, y - 0.02, z, 0.42, 0.5, 0.42, { color: TINT.concrete, skin: Skin.stone }, "b");
    rebar(yard, x, y + 0.48, z, 0.13, 0.9);
  }
  lampPost(yard, 24.85, y, 128.35, -0.6, 2.7, { power: 1.6, radius: 9 });

  // The core with the stairs in it, which holds.
  const core = { x: (CORE.x0 + CORE.x1) / 2, z: (CORE.z0 + CORE.z1) / 2, half: 2.2 };
  mesh.box(core.x, -9, core.z, 4.3, 12.3, 4.3, { color: scale(TINT.concrete, 0.88), skin: Skin.stone }, "tb");
  for (let k = 0; k < 4; k++) mesh.box(core.x, 0.7 - k * 3, core.z, 4.42, 0.22, 4.42, { color: scale(TINT.concrete, 1.1), skin: Skin.stone }, "");
  for (let k = 0; k < 3; k++) {
    mesh.box(core.x + 2.16, 1.15 - k * 3, core.z, 0.03, 1.7, 1.1, { color: STONE.dark }, "");
    mesh.box(core.x, 1.15 - k * 3, core.z - 2.16, 1.1, 1.7, 0.03, { color: STONE.dark }, "");
  }
  brokenEdge(mesh, { x: [core.x - 2.1, core.x + 2.1], z: [core.z - 2.1, core.z + 2.1] }, -8.8, { color: TINT.concrete, skin: Skin.stone }, next, 2);
  rawSlab(yard, core.x, CORE.y, core.z, core.half, core.half);
  // The one column on which the last slab rocks.
  mesh.lathe(TIPPING.x, -10, TIPPING.z, [[0.85, 0], [0.7, 10.6], [0.62, 12.3], [1.15, 12.75], [1.15, 12.95], [0.4, 13.3], [0, 13.36]], { color: scale(TINT.concrete, 0.95), skin: Skin.stone, map: FINE_STROKES }, 10);
  for (let k = 0; k < 5; k++) mesh.lathe(TIPPING.x, 2.1 - k * 2.4, TIPPING.z, [[0.84, 0], [0.84, 0.14]], plain(mesh, TINT.rust), 10);
  lampPost(yard, 11.75, CORE.y, 147.5, 0.8, 2.6, { power: 1.8, radius: 9 });
  for (const [x, z] of [[11.75, 143.65], [15.65, 143.65]] as const) rebar(yard, x, CORE.y, z, 0.13, 0.9);
  rope(yard, [23.5, 6.4, 143.1], [11.75, CORE.y + 2.6, 147.5], 0.7, 0.016, TINT.iron);
  for (const [x, y_, z, power] of [[23.2, 5.6, 143.1, 1.2], [21.6, 5.4, 136.2, 1], [27.6, 5.6, 139.4, 1.1]] as const) {
    mesh.bar([x, y_ + 0.6, z], [x, y_, z], 0.01, plain(mesh, TINT.iron), 3);
    lantern(yard, [x, y_, z], { power, radius: 9, halo: 0.5 });
  }
  site(yard, rawSlab, (x, z, low, high) => column(yard, x, z, 0.24, low, high), TOWER.y);
  rope(yard, [18.5, 6.4, 136.7], [22.7, 6.6, 138.9], 0.3, 0.014, TINT.iron);
  rope(yard, [22.7, 6.6, 138.9], [31.9, 6.7, 143.9], 0.8, 0.014, TINT.iron);
}

// ---------- 6: the water tower ----------

function tower(yard: Yard): void {
  const { mesh, next, lamps } = yard;
  const y = TOWER.y;
  // Where the tower has stood for years: four footings and a stain, all of it flat.
  const [cx, cz] = [13.7, 177];
  blot(mesh, [cx, y + 0.008, cz], 2.4, { color: scale(STONE.tar, 0.9), skin: Skin.road, id: mesh.freshId() }, next, 1.1);
  for (const [dx, dz] of [[-1.7, -1.7], [1.7, -1.7], [1.7, 1.7], [-1.7, 1.7]] as const) mesh.box(cx + dx, y, cz + dz, 0.9, 0.03, 0.9, { color: STONE.worn, skin: Skin.stone }, "b");
  // Vents: a painted case with slats on a kerb, rust at its corners, and a fan under a ring on top.
  for (const [x, z, hw, hd] of [[6.3, 166.2, 0.8, 0.6], [22.4, 166.4, 0.7, 0.9]] as const) {
    const paint = blend(TINT.pale, TINT.rust, 0.22);
    const dark = plain(mesh, scale(TINT.iron, 0.55));
    mesh.box(x, y - 0.02, z, hw * 2, 0.24, hd * 2, { color: STONE.plaster, skin: Skin.stone }, "b");
    mesh.box(x, y + 0.2, z, hw * 2 - 0.14, 0.74, hd * 2 - 0.14, { color: scale(paint, 0.86), skin: Skin.plain, map: FINE_STROKES }, "b");
    for (const [ux, uz, wide, out] of [[1, 0, hw, hd], [0, 1, hd, hw]] as const) for (const s of [-1, 1]) {
      const flat = (long: number, thick: number): [number, number] => (ux ? [long, thick] : [thick, long]);
      const [px, pz] = [x + uz * s * (out - 0.065), z + ux * s * (out - 0.065)];
      const [w, d] = flat(wide * 2 - 0.42, 0.02);
      mesh.box(px, y + 0.32, pz, w, 0.5, d, dark, "");
      for (let i = 0; i < 4; i++) {
        const [slat, thick] = flat(wide * 2 - 0.4, 0.07);
        mesh.box(px + uz * s * 0.02, y + 0.36 + i * 0.12, pz + ux * s * 0.02, slat, 0.045, thick, plain(mesh, scale(paint, 1.05 + (i % 2) * 0.1)), "");
      }
      for (const e of [-1, 1]) {
        const at = e * (wide - 0.13);
        mesh.box(x + ux * at + uz * s * (out - 0.06), y + 0.2, z + uz * at + ux * s * (out - 0.06), ux ? 0.13 : 0.03, 0.74, ux ? 0.03 : 0.13, plain(mesh, blend(TINT.rust, paint, 0.3 + next() * 0.4)), "");
      }
    }
    mesh.box(x, y + 0.92, z, hw * 2, 0.09, hd * 2, { color: scale(paint, 1.12), map: FINE_STROKES }, "");
    const r = Math.min(hw, hd) * 0.72;
    mesh.lathe(x, y + 1, z, [[r, 0], [r, 0.1], [r - 0.06, 0.1], [r - 0.06, 0.02], [0, 0.02]], plain(mesh, scale(TINT.steel, 0.6)), 12);
    for (let i = 0; i < 3; i++) {
      const a = 0.4 + (i / 3) * Math.PI;
      mesh.bar([x - Math.cos(a) * (r - 0.05), y + 1.05, z - Math.sin(a) * (r - 0.05)], [x + Math.cos(a) * (r - 0.05), y + 1.05, z + Math.sin(a) * (r - 0.05)], 0.035, plain(mesh, scale(paint, 0.95 + i * 0.12)), 4);
    }
    mesh.lathe(x, y + 1.02, z, [[0.09, 0], [0.09, 0.07], [0, 0.09]], plain(mesh, TINT.rust), 8);
  }
  for (const s of [-1, 1]) lampPost(yard, 13.7 + s * 1.75, y + 0.5, 163.55, s > 0 ? -0.5 : 0.5, 2.3, { power: 1.7, radius: 10 });
  // Towards the corners lanterns stand on the wall itself, low, for there he backs away and the eye behind him needs room.
  for (const x of [6.4, 21]) lantern(yard, [x, y + 1.07, 163.55], { size: 1.2, power: 1.3, radius: 10, halo: 0.5 });
  // The moon stands behind it all and reddens the far side of the roof.
  for (const [x, z, power] of [[4, 190, 1.7], [13, 192, 2], [22, 190, 1.5], [-1, 178, 1.3], [29, 177, 1.2]] as const) lamps.push(glim(x, y + 3, z, "#ff2a24", power, 17));
  cable(yard, [[23.8, 165], [21.4, 164.6], [19.4, 165.2], [17.6, 164.4]], y);
  paved(yard, TOP);
}
/** The last roof is laid with cement tiles: a band of stone along its edges, a ring round the place where the tower stood, a channel for the rain. All flat, and calm in the middle. */
function paved({ mesh }: Yard, { x0, x1, z0, z1, y }: Edges): void {
  const next = random(331);
  mesh.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], { color: scale(STONE.tar, 1.25), skin: Skin.road }, [0, 1, 0]);
  const [cx, cz, up] = [13.7, 177, y + 0.006];
  const id = (i: number, k: number): number => 1 + ((i * 37 + k * 89) % 253);
  const tile = (a: number, b: number, p: number, q: number, color: Rgb, own: number): void => mesh.quad([a, up, q], [b, up, q], [b, up, p], [a, up, p], { color, skin: Skin.stone, map: FINE_STROKES, id: own }, [0, 1, 0]);
  const [sand, clay, slate] = [hex("#8f8474"), hex("#8a6456"), hex("#5d6078")];
  const band = 0.9;
  for (const [long, side] of [[x1 - x0, 0], [x1 - x0, 1], [z1 - z0 - band * 2, 2], [z1 - z0 - band * 2, 3]] as const) {
    const n = Math.round(long / 1.3);
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i * long) / n + 0.015, ((i + 1) * long) / n - 0.015];
      const color = scale(sand, 0.88 + next() * 0.26);
      if (side < 2) tile(x0 + a, x0 + b, side ? z1 - band : z0 + 0.01, side ? z1 - 0.01 : z0 + band, color, id(i, side));
      else tile(side === 2 ? x0 + 0.01 : x1 - band, side === 2 ? x0 + band : x1 - 0.01, z0 + band + a, z0 + band + b, color, id(i, side));
    }
  }
  const [ix, iz] = [x0 + band + 0.05, z0 + band + 0.05];
  const [n, m] = [Math.round((x1 - x0 - band * 2 - 0.1) / 0.78), Math.round((z1 - z0 - band * 2 - 0.1) / 0.78)];
  const [w, d] = [(x1 - x0 - band * 2 - 0.1) / n, (z1 - z0 - band * 2 - 0.1) / m];
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
    const [a, p] = [ix + i * w, iz + k * d];
    const far = Math.hypot(a + w / 2 - cx, p + d / 2 - cz);
    if (next() < 0.018) continue;
    const ring = Math.abs(far - 3.9) < 0.42;
    const cross = (i + k) % 2 === 0;
    const base = ring ? blend(clay, slate, 0.6) : k === 2 ? slate : cross ? blend(slate, sand, 0.42) : blend(slate, sand, 0.62);
    tile(a + 0.012, a + w - 0.012, p + 0.012, p + d - 0.012, scale(base, 0.9 + next() * 0.2), id(i, k + 4));
  }
}

// ---------- Far away ----------

/** A house so far off that a few boxes and lit windows make it. It floats, like all of them. */
export function farHouse(yard: Pick<Yard, "mesh" | "next">, x: number, z: number, [w, d]: readonly [number, number], top: number, floors: number, turn = 0): void {
  const { next } = yard;
  const own = new PaintMesh([[0, 0, 0, 0]], { next: Math.floor(x * 7 + z * 3 + 900) });
  const high = floors * 3;
  const color = blend(TINT.brick, STONE.plaster, next() * 0.45);
  own.box(0, -high, 0, w, high, d, { color, skin: Skin.brick }, "tb");
  own.box(0, -0.02, 0, w + 0.24, 0.6, d + 0.24, { color: STONE.coping, skin: Skin.stone }, "");
  own.quad([-w / 2, 0.6, d / 2], [w / 2, 0.6, d / 2], [w / 2, 0.6, -d / 2], [-w / 2, 0.6, -d / 2], { color: STONE.roof, skin: Skin.stone, id: own.freshId() });
  for (let f = 1; f < floors; f++) own.box(0, -f * 3, 0, w + 0.1, 0.16, d + 0.1, { color: scale(TINT.concrete, 0.85), skin: Skin.stone }, "");
  const [dark, frame]: Look[] = [{ color: STONE.dark, id: own.freshId(), map: FINE_STROKES }, { color: scale(STONE.worn, 0.9), id: own.freshId(), map: FINE_STROKES }];
  for (const [ux, uz, nx, nz, long] of [[1, 0, 0, 1, w], [-1, 0, 0, -1, w], [0, -1, 1, 0, d], [0, 1, -1, 0, d]] as const) {
    const out = (nx ? w : d) / 2;
    const count = Math.max(2, Math.floor(long / 2));
    for (let i = 0; i < count; i++) for (let f = 0; f < floors; f++) {
      const [u, up] = [((i + 0.5) / count - 0.5) * long, -f * 3 - 2.25];
      const at = (a: number, b: number, k: number): Vec3 => [ux * (u + a) + nx * (out + k), up + b, uz * (u + a) + nz * (out + k)];
      const lit = next() < 0.36;
      own.quad(at(-0.55, -0.1, 0.03), at(0.55, -0.1, 0.03), at(0.55, 1.5, 0.03), at(-0.55, 1.5, 0.03), frame!, [nx, 0, nz]);
      const pane: Look = lit ? { color: blend(TINT.gold, TINT.ochre, next() * 0.7), glow: 0.85 + next() * 0.5, id: own.freshId(), map: FINE_STROKES } : dark!;
      for (const s of [-1, 1]) own.quad(at(s < 0 ? -0.42 : 0.03, 0, 0.05), at(s < 0 ? -0.03 : 0.42, 0, 0.05), at(s < 0 ? -0.03 : 0.42, 1.38, 0.05), at(s < 0 ? -0.42 : 0.03, 1.38, 0.05), pane, [nx, 0, nz]);
      if (next() < 0.2) own.box(at(0, 0, 0.4)[0], up - 0.25, at(0, 0, 0.4)[2], nx ? 0.8 : 1.7, 0.7, nx ? 1.7 : 0.8, { color: scale(color, 1.2), skin: Skin.stone }, "");
    }
  }
  brokenEdge(own, { x: [-w / 2, w / 2], z: [-d / 2, d / 2] }, -high + 0.16, { color, skin: Skin.brick }, next, 3.4);
  own.box(w * 0.2, 0.6, -d * 0.12, 2.2, 2.2, 2.2, { color: scale(color, 0.9), skin: Skin.brick }, "b");
  const roofs = { mesh: own, next };
  if (next() > 0.4) aerial(roofs, -w * 0.3, 0.6, d * 0.2, 3.4, next() * 3);
  if (next() > 0.3) dish(roofs, -w * 0.2, 0.6, -d * 0.25, 1, { high: 1.5 });
  place(yard.mesh, settle(own), [x, top - 0.6, z], turn);
}

function distance(yard: Yard): void {
  const { mesh, next } = yard;
  // Floating houses on both sides of the way, never on it. The tall one draws the eye from the start.
  for (const [x, z, w, d, top, floors, turn] of [
    [-38, 58, 9, 8, 17, 6, 0.3], [-24, 26, 8, 7, -3, 3, -0.2], [27, 14, 9, 8, -2, 4, 0.25], [44, 40, 10, 9, 9, 5, -0.3], [-33, 98, 8, 8, 4, 4, 0.5], [50, 82, 9, 8, 3, 4, 0.2], [-34, 128, 10, 9, 12, 6, -0.4], [-6, 126, 7, 7, 0, 3, 0.15],
    [62, 112, 9, 9, 13, 6, 0.35], [86, 118, 9, 8, 4, 5, -0.2], [122, 128, 9, 9, 6, 5, 0.3], [126, 164, 10, 9, 15, 6, -0.3], [118, 198, 9, 8, 6, 5, 0.2], [82, 156, 8, 8, -9, 3, 0.4], [84, 204, 10, 9, 10, 5, 0.15], [58, 208, 8, 8, 2, 4, -0.3], [-19, 166, 9, 8, 0, 4, 0.3], [4, 214, 10, 8, -1, 4, 0.2], [34, 222, 9, 9, 8, 5, -0.25], [-26, 232, 10, 9, 14, 6, 0.4], [-30, -14, 9, 8, 4, 4, 0.2], [28, -24, 9, 9, 6, 5, -0.3], [0, -38, 10, 9, 1, 4, 0.1],
  ] as const) farHouse(yard, x, z, [w, d], top, floors, turn);
  // Ropes from roof to roof, with washing that nobody will take in.
  washing(yard, [-34, 15.5, 54.6], [-4.7, 4.6, 44.6], { sag: 2.2, size: 1.3, gap: 0.9 });
  washing(yard, [-6.6, -0.9, 25.4], [-20.6, -3.4, 28], { sag: 1.4, size: 1.2, gap: 0.8 });
  washing(yard, [14, 5.4, 50.8], [21.8, 4.6, 45], { sag: 0.9, gap: 0.7 });
  washing(yard, [34.2, 5, 66], [46, 3.4, 80], { sag: 1.8, size: 1.2, gap: 0.9 });
  washing(yard, [33, 6, 150.5], [38, 14, 118], { sag: 1.6, size: 1.2, gap: 0.8 });
  washing(yard, [77.6, 2.6, 134.8], [82.5, 7.6, 121.8], { sag: 1.2, size: 1.2, gap: 0.8 });
  washing(yard, [106.2, -1, 158], [121, 15, 160.5], { sag: 1.8, size: 1.25, gap: 0.8 });
  washing(yard, [13.6, 3.2, 35.2], [23, 1, 17], { sag: 1.7, size: 1.2, gap: 0.8 });

  // The town that stayed below: a dark shore on both sides, with its lamps.
  const shore = (x0: number, x1: number, z0: number, z1: number, count: number): void => {
    mesh.box((x0 + x1) / 2, SEA - 1, (z0 + z1) / 2, Math.abs(x1 - x0), 2.2, Math.abs(z1 - z0), { color: hex("#1d2a52"), skin: Skin.stone }, "b");
    for (let i = 0; i < count; i++) {
      const [x, z] = [x0 + 6 + next() * (x1 - x0 - 12), z0 + 6 + next() * (z1 - z0 - 12)];
      const [w, d, high] = [6 + next() * 9, 6 + next() * 9, 7 + next() ** 3 * 34];
      const id = mesh.freshId();
      mesh.box(x, SEA + 1.2, z, w, high, d, { color: scale(hex("#33406c"), 0.7 + next() * 0.6), skin: Skin.stone, id }, "b");
      for (let n = Math.floor(2 + next() * 5); n > 0; n--) {
        const [up, u, v] = [SEA + 3 + next() * (high - 3), (next() - 0.5) * (w - 2), (next() - 0.5) * (d - 2)];
        const pane: Look = { color: blend(TINT.gold, TINT.ochre, next()), glow: 1.1 + next(), map: FINE_STROKES, id: mesh.freshId() };
        const sx = x < 10 ? 1 : -1;
        mesh.box(x + (sx * w) / 2, up, z + v, 0.3, 1.5, 1.2, pane, "");
        mesh.box(x + u, up + 1, z - d / 2, 1.2, 1.5, 0.3, pane, "");
      }
    }
  };
  shore(-240, -128, -120, 380, 64);
  shore(150, 262, -120, 380, 64);
  shore(-128, 150, 352, 420, 46);
  // Hills behind the town.
  for (let i = 0; i < 26; i++) {
    const side = i % 3;
    const [x, z] = side === 0 ? [-285 - next() * 30, -140 + (i / 26) * 560] : side === 1 ? [310 + next() * 30, -140 + (i / 26) * 560] : [-260 + (i / 26) * 540, 455 + next() * 20];
    mesh.lathe(x, SEA - 2, z, [[80 + next() * 30, 0], [52, 14 + next() * 9], [24, 24 + next() * 14], [0, 30 + next() * 14]], { color: scale(hex("#2a3a68"), 0.8 + next() * 0.3), skin: Skin.stone, map: LONG_STROKES }, 9);
  }
}

// ---------- All of it ----------

/** Where the last house turns as it leans. */
export const PIVOT: Vec3 = [(TOP.x0 + TOP.x1) / 2, TOWER.y, LEAN.about];
export interface Built extends Yard {
  /** The last house with all that stands on it, round `PIVOT`; its halos lie where they are at first. */
  crown: Pick<Yard, "mesh" | "halos">;
  /** What goes down with the eastern wall of the loft, told from the foot of that. */
  east: PaintMesh;
  perches: Perch[];
  shades: Shade[];
}
export function buildParts(level: Level): Built {
  const yard: Yard = { mesh: new PaintMesh(), next: random(1889), lamps: [], halos: [] };
  const { mesh } = yard;
  const perches: Perch[] = [];
  // The last house will lean, all of it, so it is a piece of its own round the place about which it turns.
  const crown: Yard = { mesh: new PaintMesh([[0, 0, 0, 0]], { next: 77 }), next: random(1890), lamps: yard.lamps, halos: [] };
  const east: Yard = { mesh: new PaintMesh([[0, 0, 0, 0]], { next: 133 }), next: random(1891), lamps: yard.lamps, halos: [] };
  const roofs: [Edges, Parameters<typeof house>[2]][] = [
    [LAUNDRY, { floors: 3, seed: 4, front: "south" }], [LINES_ROOF, { floors: 3, seed: 5, wall: "brick" }], [DISHES, { floors: 4, seed: 8 }], [FAR_DISH, { floors: 2, seed: 9 }],
    [LOFT_HOLDS, { floors: 3, seed: 12, wall: "brick" }], [TERRACE, { floors: 2, seed: 15, front: "south" }],
  ];
  for (const [edges, how] of roofs) house(mesh, edges, how);
  for (const [i, edges] of [LAUNDRY, LINES_ROOF, DISHES, FAR_DISH, LOFT_HOLDS, TERRACE].entries()) roofFloor(mesh, edges, i + 40);
  level.walls.forEach((wall, i) => {
    if (wall.tag === "parapet" && !wall.mover) parapet(wall.id === "loft-east" ? east.mesh : wall.z > TOWER.z0 && wall.x < TOWER.x1 ? crown.mesh : mesh, wall, i);
  });
  laundryRoof(yard);
  linesRoof(yard);
  dishRoof(yard);
  loftRoof(yard, east, perches);
  crossing(yard);
  pillars(yard, level);
  pocket(yard);
  heights(yard, perches);
  under(yard, level, rawSlab);
  house(crown.mesh, TOP, { floors: 4, seed: 21 });
  tower(crown);
  settle(crown.mesh);
  for (const [{ data }, from] of [[crown.mesh, PIVOT], [east.mesh, EAST]] as const) for (let at = 0; at < data.length; at += STRIDE) for (const [k, middle] of from.entries()) data[at + k]! -= middle;
  distance(yard);
  settle(mesh);
  const shades = level.walls.flatMap((wall): Shade[] => (wall.mover || wall.id || !["stairhead", "chimney", "tank", "vent", "loft"].includes(wall.tag ?? "") ? [] : [wall.shape === "box" ? { x: wall.x, z: wall.z, hw: wall.hw, hd: wall.hd } : { x: wall.x, z: wall.z, hw: wall.r * 0.85, hd: wall.r * 0.85 }]));
  return { ...yard, crown, east: east.mesh, perches, shades };
}
