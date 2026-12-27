import { type Edges } from "../../../src/levels/places/rooftops";
import { CATWALK, CINEMA, EYES, FOYER, GARDEN, HORNS, PLANTERS, POTS, PROJECTOR, RIDGE, RIDGE_STACKS, SCREEN, SEATS, STAIR_FOOT, STAIR_HEAD } from "../../../src/levels/places/rooftops-heights";
import { DOVECOTE, NICHES } from "../../../src/levels/places/rooftops-way";
import { blend, FINE_STROKES, hex, LONG_STROKES, type Look, PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim } from "../mood";
import { blot, brokenEdge, house, place, roofFloor, STONE } from "./rooftops-house";
import { aerial, bottle, bucket, cable, chimney, creeper, crate, fern, lampPost, lampString, lantern, plain, pot, rag, rope, shrub, TINT, type Yard } from "./rooftops-props";

/** What stands still in the second turn: the hanging garden, the dovecote, the ridge, the billboard and the cinema on its roof. */

export const PAINTED = { velvet: hex("#8e2f3c"), blush: hex("#d58a86"), petal: hex("#b9608c"), violet: hex("#6d5aa8"), face: hex("#cdb79c"), night: hex("#141a33"), loam: hex("#3f3528") } as const;
const board = (mesh: PaintMesh, k: number, tone: Rgb = TINT.plank): Look => ({ color: scale(tone, k), skin: Skin.wood, map: LONG_STROKES, id: mesh.freshId() });
const round = (k: number): number => k * Math.PI * 2;

/** A row of worn stones along an edge that nothing guards: flat, so that nobody takes it for a wall. */
export function kerb({ mesh, next }: Pick<Yard, "mesh" | "next">, { x0, x1, z0, z1, y }: Edges, wide = 0.3, tone: Rgb = STONE.coping): void {
  const ids = [mesh.freshId(), mesh.freshId(), mesh.freshId()];
  for (const [long, side] of [[x1 - x0, 0], [x1 - x0, 1], [z1 - z0 - wide * 2, 2], [z1 - z0 - wide * 2, 3]] as const) {
    const n = Math.max(1, Math.round(long / 0.85));
    for (let i = 0; i < n; i++) {
      const [at, each] = [((i + 0.5) / n) * long, long / n - 0.02 - (next() < 0.15 ? next() * 0.12 : 0)];
      const look: Look = { color: scale(tone, 0.82 + next() * 0.3), skin: Skin.stone, id: ids[i % 3]! };
      if (side < 2) mesh.box(x0 + at, y - 0.12, side ? z1 - wide / 2 : z0 + wide / 2, each, 0.145, wide, look, "b");
      else mesh.box(side === 2 ? x0 + wide / 2 : x1 - wide / 2, y - 0.12, z0 + wide + at, wide, 0.145, each, look, "b");
    }
  }
}
/** Panes let into a roof, flush with it, over a room where somebody left the light on. */
export function floorLight(yard: Yard, x: number, y: number, z: number, hw: number, hd: number, power = 1.3): void {
  const { mesh, next, lamps } = yard;
  mesh.box(x, y - 0.1, z, hw * 2 + 0.24, 0.115, hd * 2 + 0.24, { color: scale(TINT.iron, 0.9), map: FINE_STROKES, id: mesh.freshId() }, "b");
  const [n, m] = [Math.max(2, Math.round(hw / 0.28)), Math.max(2, Math.round(hd / 0.32))];
  const [w, d] = [(hw * 2) / n, (hd * 2) / m];
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
    const [a, p] = [x - hw + i * w, z - hd + k * d];
    mesh.quad([a + 0.03, y + 0.022, p + d - 0.03], [a + w - 0.03, y + 0.022, p + d - 0.03], [a + w - 0.03, y + 0.022, p + 0.03], [a + 0.03, y + 0.022, p + 0.03], { color: blend(TINT.gold, TINT.ochre, next() * 0.8), glow: 0.55 + next() * 0.55, map: FINE_STROKES, id: mesh.freshId() }, [0, 1, 0]);
  }
  lamps.push(glim(x, y + 0.9, z, "#ffbe62", power, 7.5));
}

// ---------- The hanging garden ----------

/** A flower as tall as he is that listens: a bent stem, and a bell of petals that opens to one side. */
function flowerHorn({ mesh, next }: Yard, x: number, y: number, z: number, high: number, turn: number, color: Rgb, big = 1): void {
  const stem = plain(mesh, blend(TINT.night, TINT.leaf, 0.6));
  const [dx, dz] = [Math.sin(turn), Math.cos(turn)];
  const at = (t: number): Vec3 => [x + dx * (t < 0.7 ? -0.1 * Math.sin(t * 4) : (t - 0.7) * 1.4) * big, y + high * Math.min(1, t * 1.25 - 0.28 * t * t), z + dz * (t < 0.7 ? -0.1 * Math.sin(t * 4) : (t - 0.7) * 1.4) * big];
  mesh.wire(Array.from({ length: 9 }, (_, i) => at(i / 8)), 0.05 * big, stem, 5);
  const own = new PaintMesh();
  const [outer, inner, lip] = [plain(own, scale(color, 0.72)), plain(own, scale(color, 1.08)), plain(own, blend(color, TINT.cloth, 0.5))];
  const n = 12;
  // Along +z it opens: narrow throat, wide rim, each petal a little longer than the next.
  const rings = [[0, 0.055], [0.22, 0.09], [0.42, 0.17], [0.56, 0.31], [0.62, 0.47]] as const;
  const on = (r: number, i: number): Vec3 => {
    const [out, wide] = rings[r]!;
    const wave = r === 4 ? 1 + 0.13 * Math.cos((i % n) * Math.PI) : 1;
    return [Math.sin(round(i / n)) * wide * wave, Math.cos(round(i / n)) * wide * wave, out - (r === 4 && i % 2 ? 0.05 : 0)];
  };
  for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < n; i++) {
    const look = r === 3 ? lip : inner;
    own.quad(on(r, i), on(r + 1, i), on(r + 1, i + 1), on(r, i + 1), { ...look, color: scale(look.color, 0.86 + (i % 3) * 0.1) });
    own.quad(on(r, i + 1), on(r + 1, i + 1), on(r + 1, i), on(r, i), outer);
  }
  own.lathe(0, -0.06, 0, [[0, 0], [0.09, 0.03], [0.09, 0.1], [0, 0.13]], stem, 7);
  const [ex, ey, ez] = at(1);
  place(mesh, own, [ex, ey - 0.03, ez], turn, big);
  for (let i = 0; i < 4; i++) {
    const [t, a, long] = [0.12 + i * 0.17, turn + 1.5 + i * 2.1 + next(), (0.55 - i * 0.07) * big];
    const [px, py, pz] = at(t);
    const [ux, uz] = [Math.sin(a), Math.cos(a)];
    const leaf: Look = { color: scale(blend(TINT.leaf, TINT.fern, next()), 0.8 + next() * 0.3), map: FINE_STROKES, id: mesh.freshId() };
    mesh.twoSided([px, py, pz], [px + ux * long * 0.5 - uz * 0.13, py + 0.17, pz + uz * long * 0.5 + ux * 0.13], [px + ux * long, py + 0.02, pz + uz * long], [px + ux * long * 0.5 + uz * 0.13, py + 0.15, pz + uz * long * 0.5 - ux * 0.13], leaf);
  }
}

function garden(yard: Yard): void {
  const { mesh, next } = yard;
  const { x0, x1, z0, z1, y } = GARDEN;
  house(mesh, GARDEN, { floors: 3, seed: 16, wall: "brick" });
  roofFloor(mesh, GARDEN, 61, blend(STONE.roof, PAINTED.loam, 0.35));
  // Loam has been carried from the beds, and moss follows it.
  for (let i = 0; i < 46; i++) {
    const near = PLANTERS[i % PLANTERS.length]!;
    const [px, pz] = [near.x + (next() - 0.5) * (near.hw * 2 + 1.2), near.z + (next() - 0.5) * (near.hd * 2 + 1.2)];
    blot(mesh, [Math.max(x0 + 0.5, Math.min(x1 - 0.5, px)), y + 0.014 + i * 0.0003, Math.max(z0 + 0.5, Math.min(z1 - 0.5, pz))], 0.08 + next() * 0.2, { color: i % 4 ? blend(STONE.roof, PAINTED.loam, 0.5 + next() * 0.3) : blend(STONE.roof, TINT.leaf, 0.4), map: FINE_STROKES, id: mesh.freshId() }, next);
  }
  // Stepping stones from the aerial to where he leaps to the tower.
  for (let i = 0; i <= 13; i++) {
    const t = i / 13;
    const [x, z] = [12.3 - 11.2 * t, 58.6 + 5.4 * t ** 1.3 + 0.35 * Math.sin(i * 2)];
    blot(mesh, [x, y + 0.032, z], 0.27 + 0.05 * (i % 3), { color: scale(STONE.worn, 1.05 + (i % 2) * 0.16), skin: Skin.stone, id: mesh.freshId() }, next, 1.25);
  }
  for (const [i, { x, z, hw, hd }] of PLANTERS.entries()) {
    // A trough of boards, full of loam, and whatever grew higher than anybody meant it to.
    const high = 0.72;
    mesh.box(x, y, z, hw * 2 - 0.06, high, hd * 2 - 0.06, { color: scale(TINT.wood, 0.5), skin: Skin.wood, id: mesh.freshId() }, "bt");
    for (let row = 0; row < 3; row++) for (const s of [-1, 1]) {
      mesh.box(x, y + row * 0.24 + 0.01, z + s * (hd - 0.02), hw * 2, 0.22, 0.05, board(mesh, 0.75 + next() * 0.4, TINT.wood), "");
      mesh.box(x + s * (hw - 0.02), y + row * 0.24 + 0.01, z, 0.05, 0.22, hd * 2, board(mesh, 0.75 + next() * 0.4, TINT.wood), "");
    }
    mesh.box(x, y + high - 0.08, z, hw * 2 - 0.1, 0.05, hd * 2 - 0.1, { color: PAINTED.loam, map: FINE_STROKES, id: mesh.freshId() }, "b");
    const long = Math.max(hw, hd);
    for (let k = 0; k < 5; k++) {
      const at = ((k + 0.5) / 5 - 0.5) * 2 * (long - 0.15);
      const [px, pz] = hw > hd ? [x + at, z] : [x, z + at];
      if ((k + i) % 2) fern(yard, px, y + high - 0.05, pz, 0.62 + next() * 0.2, 12);
      else shrub(yard, px, y + high - 0.08, pz, 0.34 + next() * 0.08, 34);
    }
    for (let k = 0; k < 3; k++) {
      const at = (k - 1) * long * 0.62;
      flowerHorn(yard, hw > hd ? x + at : x, y + high - 0.05, hw > hd ? z : z + at, 0.7 + next() * 0.3, next() * 6, [TINT.rose, PAINTED.violet, TINT.ochre, PAINTED.petal][(i + k) % 4]!, 0.5);
    }
  }
  // The horns among which one is none.
  for (const [i, { x, z }] of HORNS.entries()) {
    flowerHorn(yard, x, y, z, 1.75, [-2.2, 0.9, 2.9][i]!, [PAINTED.petal, TINT.ochre, PAINTED.violet][i]!, 1.25);
    flowerHorn(yard, x + 0.16, y, z - 0.12, 1.15, [-1.2, 1.9, -2.6][i]!, [TINT.ochre, PAINTED.violet, TINT.rose][i]!, 0.8);
    for (let k = 0; k < 3; k++) fern(yard, x + (k - 1) * 0.24, y, z + (k % 2) * 0.2, 0.42, 9);
  }
  shrub(yard, 11.2, pot(yard, 11.2, y, 64, 0.4), 64, 0.42, 60);
  // Outside, where nothing may be in his way: great ferns on brackets, and green that hangs down the house.
  creeper(yard, [x0 - 0.02, y + 0.5, 56.2], [x0 - 0.02, y + 0.5, 62.3], [-1, 0], 3.4);
  creeper(yard, [x0, y + 0.48, z0 - 0.04], [x1, y + 0.48, z0 - 0.04], [0, -1], 3.8);
  creeper(yard, [x0, y + 0.48, z1 + 0.04], [x1, y + 0.48, z1 + 0.04], [0, 1], 3.4);
  creeper(yard, [x1 + 0.02, y + 0.48, 60.2], [x1 + 0.02, y + 0.48, z1], [1, 0], 3);
  for (const [x, z, big] of [[3, 55, 1.5], [7.6, 54.9, 1.8], [11.6, 55, 1.4], [2.4, 68, 1.4], [6.4, 68.1, 1.7], [10.6, 68, 1.5], [-0.4, 58, 1.4], [14, 63.4, 1.5]] as const) {
    mesh.box(x, y - 0.4, z, 0.9, 0.55, 0.9, { color: scale(TINT.clay, 0.8), skin: Skin.stone, id: mesh.freshId() }, "");
    fern(yard, x, y + 0.1, z, big, 16);
  }
  for (const [x, z] of [[3.4, 56.15], [6.1, 56.15], [8.8, 56.15], [3.1, 66.85], [9.2, 66.85], [12.85, 61.6], [12.85, 64.8]] as const) shrub(yard, x, pot(yard, x, y + 0.55, z, 0.16), z, 0.28, 24);
  // An arch of iron stands over the way out, with lamps in it.
  const iron = plain(mesh, TINT.iron);
  for (const dx of [0, 0.35]) mesh.wire(Array.from({ length: 13 }, (_, i): Vec3 => {
    const a = (i / 12) * Math.PI;
    return [x0 + 0.05 - dx, y + 0.5 + Math.sin(a) * 2.35, 64 - Math.cos(a) * 1.72];
  }), 0.03, iron, 4);
  creeper(yard, [x0 - 0.18, y + 2.75, 63], [x0 - 0.18, y + 2.75, 65], [-1, 0], 0.7);
  lantern(yard, [x0 - 0.15, y + 2.78, 64], { power: 2, radius: 10, halo: 0.6 });
  lampPost(yard, 12.85, y + 0.5, 60.05, -1.7, 2.2, { power: 1.6, radius: 9 });
  lampPost(yard, 5, y + 0.5, 66.85, 2.8, 2.3, { power: 1.3, radius: 9, halo: 0.5 });
  lampString(yard, [12.85, y + 2.6, 56.2], [0.75, y + 2.7, 56.2], 0.5, 8, { power: 0.6, radius: 6.5 });
  mesh.bar([12.85, y + 0.5, 56.2], [12.85, y + 2.7, 56.2], 0.04, plain(mesh, TINT.dark, Skin.wood), 5);
  mesh.bar([0.75, y + 0.5, 56.2], [0.75, y + 2.8, 56.2], 0.04, plain(mesh, TINT.dark, Skin.wood), 5);
  bucket(yard, 2, y, 61.4, 0.2);
  bottle(yard, 9.9, y + 0.7, 62.5, TINT.olive);
  crate(yard, 1.1, y, 66.3, [0.7, 0.5, 0.6], 0.2);
  cable(yard, [[12.5, 60.3], [11, 60.8], [10.2, 60], [8.6, 60.6], [7.8, 60.1]], y, blend(TINT.leaf, TINT.iron, 0.4));
}

// ---------- The dovecote ----------

const wallAt = (r: number, heading: number, y: number): Vec3 => [DOVECOTE.x + Math.sin(heading) * r, y, DOVECOTE.z + Math.cos(heading) * r];
/** How high the stair lies at a heading that is counted on from where it begins. */
export const stairAt = (heading: number): number => DOVECOTE.y + (DOVECOTE.rise * (heading - DOVECOTE.from)) / (DOVECOTE.to - DOVECOTE.from);

function dovecote(yard: Yard, perches: { at: Vec3; heading: number }[]): void {
  const { mesh, next } = yard;
  const { r0, r1, y: foot, rise, from, to } = DOVECOTE;
  const [low, top] = [foot - 9.5, foot + rise];
  const clay = [hex("#a06a4a"), hex("#8f5a41"), hex("#ad7c58"), hex("#7f5244")] as const;
  // The drum: courses of clay blocks, each a little more or less burnt.
  const [n, rows] = [52, 34];
  const wide = round(1 / n);
  const each = (top - low - 0.1) / rows;
  const ids = clay.map(() => mesh.freshId());
  for (let row = 0; row < rows; row++) for (let i = 0; i < n; i++) {
    const [a, b] = [(i + (row % 2) * 0.5) * wide, (i + 1 + (row % 2) * 0.5) * wide];
    const [p, q] = [low + row * each, low + (row + 1) * each];
    const kind = Math.floor(next() * 4);
    const damp = p < foot - 5 ? 0.72 : 1;
    const look: Look = { color: scale(clay[kind]!, (0.8 + next() * 0.32) * damp), skin: Skin.plaster, map: FINE_STROKES, id: ids[kind]! };
    const mid = (a + b) / 2;
    mesh.quad(wallAt(r0 - 0.03, a, p), wallAt(r0 - 0.03, b, p), wallAt(r0 - 0.03, b, q - 0.02), wallAt(r0 - 0.03, a, q - 0.02), look, [Math.sin(mid), 0, Math.cos(mid)]);
  }
  mesh.lathe(DOVECOTE.x, low, DOVECOTE.z, [[r0 - 0.05, 0], [r0 - 0.05, top - low - 0.05]], { color: scale(clay[3], 0.5), skin: Skin.plaster, map: FINE_STROKES, id: mesh.freshId() }, 40);
  // Bands of stone, and a cornice that carries the floor on top.
  for (const y of [low + 0.2, foot - 4, top - 0.75]) mesh.lathe(DOVECOTE.x, y, DOVECOTE.z, [[r0 - 0.02, 0], [r0 + 0.13, 0.04], [r0 + 0.13, 0.24], [r0 - 0.02, 0.3]], { color: STONE.worn, skin: Skin.stone, map: FINE_STROKES, id: mesh.freshId() }, 40);
  // Pigeon holes, hundreds of them: an arch of dark, a rim, a sill. In some somebody has put a light.
  const own = (): PaintMesh => new PaintMesh([[0, 0, 0, 0]], { next: Math.floor(next() * 250) });
  const hole = (size: number, lit: boolean): PaintMesh => {
    const one = own();
    const [w, h] = [0.19 * size, 0.46 * size];
    const deep: Look = lit ? { color: blend(TINT.gold, TINT.ochre, next()), glow: 0.9 + next() * 0.5, map: FINE_STROKES, id: one.freshId() } : { color: PAINTED.night, map: FINE_STROKES, id: one.freshId() };
    const rim: Look = { color: scale(clay[2], 1.28), map: FINE_STROKES, id: one.freshId() };
    const k = 5;
    const on = (i: number, r: number): Vec3 => [-Math.cos((i / k) * Math.PI) * w * r, h - w + Math.sin((i / k) * Math.PI) * w * r, 0.02];
    one.quad([-w, 0, 0.02], [w, 0, 0.02], [w, h - w, 0.02], [-w, h - w, 0.02], deep, [0, 0, 1]);
    for (let i = 0; i < k; i++) {
      one.tri([0, h - w, 0.02], on(i + 1, 1), on(i, 1), [0, 0, 1], [0, 0, 1], [0, 0, 1], deep);
      one.quad(on(i + 1, 1), on(i + 1, 1.26), on(i, 1.26), on(i, 1), { ...rim, color: scale(rim.color, 0.9 + (i % 2) * 0.16) }, [0, 0, 1]);
    }
    one.box(0, -0.045 * size, 0.06, w * 2 + 0.12, 0.05, 0.17, { color: STONE.worn, map: FINE_STROKES, id: one.freshId() }, "n");
    return one;
  };
  for (let row = 0; row < 17; row++) for (let i = 0; i < 34; i++) {
    const heading = round((i + (row % 2) * 0.5) / 34);
    const y = low + 1.1 + row * 0.86;
    if (y > top - 1.35) continue;
    // Where the stair lies against the wall there is none, nor beside a niche.
    const on = heading < from ? heading + Math.PI * 2 : heading;
    const step = on <= to + 0.05 && on >= from ? stairAt(on) : -99;
    if (y > step - 1.35 && y < step + 0.62) continue;
    if (NICHES.some((one) => Math.abs(one - heading) < 0.24 && y > stairAt(one) - 0.9 && y < stairAt(one) + 2.7)) continue;
    if (next() < 0.08) continue;
    const lit = next() < 0.13;
    place(mesh, hole(1, lit), wallAt(r0 - 0.02, heading, y), heading);
    if (!lit && next() < 0.16) perches.push({ at: wallAt(r0 + 0.1, heading, y), heading: heading + (next() - 0.5) });
  }
  // The great ones, in which the wind does not find him: as tall as a man, and warm.
  for (const heading of NICHES) {
    const y = stairAt(heading);
    const one = own();
    const [w, h] = [0.62, 2.25];
    const back: Look = { color: scale(TINT.ochre, 0.6), glow: 0.34, map: FINE_STROKES, id: one.freshId() };
    const k = 9;
    const on = (i: number, r: number, z: number): Vec3 => [-Math.cos((i / k) * Math.PI) * w * r, h - w + Math.sin((i / k) * Math.PI) * w * r, z];
    one.quad([-w, 0, 0.03], [w, 0, 0.03], [w, h - w, 0.03], [-w, h - w, 0.03], back, [0, 0, 1]);
    for (let i = 0; i < k; i++) {
      one.tri([0, h - w, 0.03], on(i + 1, 1, 0.03), on(i, 1, 0.03), [0, 0, 1], [0, 0, 1], [0, 0, 1], back);
      const stone: Look = { color: scale(STONE.coping, 0.85 + next() * 0.35), skin: Skin.stone, map: FINE_STROKES, id: one.freshId() };
      one.quad(on(i + 1, 1, 0.12), on(i + 1, 1.3, 0.12), on(i, 1.3, 0.12), on(i, 1, 0.12), stone, [0, 0, 1]);
      one.quad(on(i + 1, 1.3, 0.12), on(i + 1, 1.3, 0), on(i, 1.3, 0), on(i, 1.3, 0.12), { ...stone, color: scale(stone.color, 1.2) });
      one.quad(on(i, 1, 0.12), on(i, 1, 0.02), on(i + 1, 1, 0.02), on(i + 1, 1, 0.12), { ...stone, color: scale(stone.color, 0.6) });
    }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) one.box(s * w * 1.15, i * 0.41, 0.06, w * 0.3, 0.39, 0.12, { color: scale(STONE.coping, 0.85 + next() * 0.3), skin: Skin.stone, id: one.freshId() }, "b");
    // Straw on the floor of it, and a nest.
    one.lathe(0.28, 0, 0.1, [[0.2, 0], [0.23, 0.06], [0.14, 0.05], [0, 0.03]], plain(one, scale(TINT.rope, 0.85)), 8);
    place(mesh, one, wallAt(r0 - 0.02, heading, y), heading);
    const [lx, , lz] = wallAt(r0 + 0.14, heading, 0);
    lantern(yard, [lx, y + 2.08, lz], { size: 0.8, power: 1.5, radius: 6.5, halo: 0.42 });
  }
  // The stair: blocks of stone let into the wall, worn in the middle, lit along their outer ends.
  const steps = 46;
  for (let i = 0; i < steps; i++) {
    const [a, b] = [from + ((to - from) * i) / steps, from + ((to - from) * (i + 1)) / steps];
    const [y, mid] = [stairAt((a + b) / 2) + 0.012, (a + b) / 2];
    const look: Look = { color: scale(blend(STONE.coping, clay[2], 0.25), 0.8 + next() * 0.24), skin: Skin.stone, id: mesh.freshId() };
    const thick = 0.24;
    const [r2, up]: [number, Vec3] = [r1 - 0.02 - (next() < 0.2 ? next() * 0.14 : 0), [0, 1, 0]];
    const pts = (r: number, h: number, yy: number): Vec3 => wallAt(r, h, yy);
    for (const [p, q, tone] of [[r0 - 0.08, 6.4, 0.86], [6.4, 7.6, 1.12], [7.6, r2, 0.98]] as const) mesh.quad(pts(p, a, y), pts(q, a, y), pts(q, b - 0.004, y), pts(p, b - 0.004, y), { ...look, color: scale(look.color, tone) }, up);
    mesh.quad(pts(r0 - 0.08, b, y - thick), pts(r2, b, y - thick), pts(r2, a, y - thick), pts(r0 - 0.08, a, y - thick), { ...look, color: scale(look.color, 0.4) }, [0, -1, 0]);
    mesh.quad(pts(r2, a, y - thick), pts(r2, b, y - thick), pts(r2, b, y), pts(r2, a, y), { ...look, color: scale(look.color, 1.25) }, [Math.sin(mid), 0, Math.cos(mid)]);
    mesh.twoSided(pts(r0 - 0.08, a, y - thick), pts(r2, a, y - thick), pts(r2, a, y), pts(r0 - 0.08, a, y), { ...look, color: scale(look.color, 0.7) });
    // A corbel under every third one.
    if (i % 3 === 1) {
      const corbel: Look = { color: scale(STONE.plaster, 0.75), skin: Skin.stone, id: mesh.freshId() };
      const c = (r: number, s: number, yy: number): Vec3 => {
        const [px, , pz] = wallAt(r, mid, yy);
        return [px + Math.cos(mid) * s * 0.13, yy, pz - Math.sin(mid) * s * 0.13];
      };
      for (const s of [-1, 1]) mesh.twoSided(c(r0 - 0.05, s, y - 1.5), c(r1 - 0.6, s, y - thick), c(r0 - 0.05, s, y - thick), c(r0 - 0.05, s, y - 0.9), corbel);
      mesh.twoSided(c(r0 - 0.05, -1, y - 1.5), c(r0 - 0.05, 1, y - 1.5), c(r1 - 0.6, 1, y - thick), c(r1 - 0.6, -1, y - thick), { ...corbel, color: scale(corbel.color, 0.7) });
    }
  }
  for (const [edges, seed] of [[STAIR_FOOT, 63], [STAIR_HEAD, 64]] as const) {
    roofFloor(mesh, edges, seed, STONE.worn);
    kerb(yard, edges, 0.22);
    const [cx, cz] = [(edges.x0 + edges.x1) / 2, (edges.z0 + edges.z1) / 2];
    mesh.box(cx, edges.y - 0.5, cz, edges.x1 - edges.x0, 0.38, edges.z1 - edges.z0, { color: STONE.plaster, skin: Skin.stone, id: mesh.freshId() }, "t");
    for (const s of [-1, 1]) mesh.bar([cx + s * 1.1, edges.y - 0.5, cz], [cx + (DOVECOTE.x - cx) * 0.35 + s * 0.6, edges.y - 2.6, cz + (DOVECOTE.z - cz) * 0.35], 0.09, plain(mesh, TINT.wood, Skin.wood), 5);
  }
  // On top: rings of slabs round a spike, which has lost its bird.
  for (const [p, q, count, tone] of [[0, 1.5, 10, 0.8], [1.5, 3, 18, 1], [3, 4.5, 26, 0.88], [4.5, 5.62, 34, 1.1]] as const) for (let i = 0; i < count; i++) {
    const [a, b] = [round(i / count) + 0.004, round((i + 1) / count) - 0.004];
    mesh.quad(wallAt(p, a, top), wallAt(q - 0.02, a, top), wallAt(q - 0.02, b, top), wallAt(p, b, top), { color: scale(blend(STONE.worn, clay[i % 4]!, 0.3), tone * (0.86 + next() * 0.26)), skin: Skin.stone, id: 1 + ((i * 37 + count) % 253) }, [0, 1, 0]);
  }
  mesh.lathe(DOVECOTE.x, top - 0.5, DOVECOTE.z, [[r0 - 0.02, 0], [r0 + 0.12, 0.2], [r0 + 0.12, 0.49]], { color: STONE.coping, skin: Skin.stone, map: FINE_STROKES, id: mesh.freshId() }, 40);
  const [sx, sz] = [DOVECOTE.x, DOVECOTE.z - 1.4];
  const iron = plain(mesh, TINT.iron);
  mesh.lathe(sx, top, sz, [[0.34, 0], [0.3, 0.16], [0.12, 0.3], [0.05, 0.5], [0.04, 2.7], [0.09, 2.74], [0.09, 2.84], [0.02, 2.9], [0.012, 3.15], [0, 3.16]], iron, 9);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    mesh.bar([sx, top + 1.75, sz], [sx + Math.sin(a) * 0.8, top + 1.75, sz + Math.cos(a) * 0.8], 0.02, iron, 4);
    mesh.lathe(sx + Math.sin(a) * 0.82, top + 1.69, sz + Math.cos(a) * 0.82, [[0, 0], [0.06, 0.06], [0, 0.12]], plain(mesh, i ? TINT.iron : TINT.gold), 6);
  }
  // Broken off below, like everything here.
  for (let i = 0; i < 46; i++) {
    const [a, hang] = [round(i / 46), 0.4 + next() * 2.4 * (0.5 + 0.5 * Math.sin(i * 0.9))];
    const [px, , pz] = wallAt(r0 - 0.35, a, 0);
    mesh.turnedBox(px, low - hang, pz, 0.76, hang + 0.1, 0.55, a, { color: scale(clay[i % 4]!, 0.62 + next() * 0.2), skin: Skin.brick, id: mesh.freshId() });
  }
  mesh.lathe(DOVECOTE.x, low - 0.3, DOVECOTE.z, [[0, 0], [r0 - 0.1, 0.02], [r0 - 0.1, 0.35]], { color: scale(TINT.concrete, 0.45), skin: Skin.stone, map: FINE_STROKES, id: mesh.freshId() }, 30);
  // Between the great holes small lanterns hang from the wall, one after another, so that the stair shows its way round.
  for (const k of [0.62, 0.78, 0.95, 1.83]) {
    const y = stairAt(k * Math.PI) + 2.5;
    lantern(yard, wallAt(r0 + 0.3, k * Math.PI, y), { size: 0.85, power: 1.5, radius: 7.5, halo: 0.45 });
    mesh.bar(wallAt(r0 - 0.05, k * Math.PI, y + 0.03), wallAt(r0 + 0.32, k * Math.PI, y + 0.03), 0.02, plain(mesh, TINT.iron), 4);
  }
  lampPost(yard, STAIR_FOOT.x0 + 0.2, STAIR_FOOT.y, STAIR_FOOT.z1 - 0.2, -2.6, 2.3, { power: 1.5, radius: 8 });
  lampPost(yard, -8.8, STAIR_HEAD.y, 72.4, -0.6, 2, { power: 1.7, radius: 9 });
  for (const [x, z] of [[-14.6, 61.6], [-9.2, 62], [-15.4, 66]] as const) fern(yard, x, pot(yard, x, top, z, 0.24), z, 0.8, 13);
  creeper(yard, wallAt(r0 + 0.12, 0.4, top - 0.1), wallAt(r0 + 0.12, 1.1, top - 0.1), [Math.sin(0.75), Math.cos(0.75)], 2.6);
}

// ---------- The ridge, and two chimneys to leap over ----------

function ridge(yard: Yard): void {
  const { mesh, next } = yard;
  const { x0, x1, y } = RIDGE;
  house(mesh, RIDGE, { floors: 4, seed: 18, wall: "redbrick" });
  roofFloor(mesh, RIDGE, 66, blend(STONE.roof, hex("#5b6f96"), 0.3));
  kerb(yard, RIDGE);
  for (const { x, z, hw, hd } of RIDGE_STACKS) chimney(yard, x, z, hw, hd, y, 2.5);
  floorLight(yard, -14.9, y, 79.6, 0.9, 1.2);
  floorLight(yard, -9, y, 85, 0.8, 1.4);
  floorLight(yard, -14.8, y, 92, 0.9, 1.1);
  // A worn way of boards along the middle: nothing on this roof stands in anybody's run.
  for (let i = 0; i < 22; i++) mesh.box(-12 + (next() - 0.5) * 0.08, y - 0.02, 77 + i * 0.88, 0.95, 0.035, 0.24, board(mesh, 0.62 + next() * 0.3), "b");
  for (const dx of [-0.4, 0.4]) mesh.box(-12 + dx, y - 0.02, 86.3, 0.07, 0.026, 19.4, board(mesh, 0.5), "b");
  // Iron and wires outside its edges.
  for (const [x, z, high, turn] of [[x0 - 0.35, 77.4, 3.6, 0.4], [x1 + 0.35, 95.6, 4, 1.8], [x0 - 0.35, 95.2, 3, 2.6]] as const) {
    mesh.bar([x, y - 1, z], [x, y, z], 0.05, plain(mesh, TINT.iron), 5);
    aerial(yard, x, y - 0.2, z, high, turn, 3);
  }
  rope(yard, [x0 - 0.35, y + 3.2, 77.4], [x0 - 0.35, y + 2.7, 95.2], 0.7, 0.012, TINT.iron);
  lantern(yard, [-13.52, y + 2, 83.4], { power: 1.3, radius: 8, halo: 0.45 });
  lantern(yard, [-10.27, y + 2, 90.2], { power: 1.3, radius: 8, halo: 0.45 });
  cable(yard, [[-16.4, 88], [-15, 87.2], [-13.8, 88.4], [-14.6, 89.6], [-16.5, 90]], y);
  for (const [i, edges] of POTS.entries()) {
    const [cx, cz] = [(edges.x0 + edges.x1) / 2, (edges.z0 + edges.z1) / 2];
    const w = edges.x1 - edges.x0;
    const brick: Look = { color: scale(TINT.brick, 0.95), skin: Skin.brick, id: mesh.freshId() };
    mesh.box(cx, edges.y - 13, cz, w - 0.6, 12.2, w - 0.6, brick, "tb");
    for (const [up, less, high] of [[1, 0.44, 0.2], [0.8, 0.22, 0.24], [0.56, 0, 0.53]] as const) mesh.box(cx, edges.y - up, cz, w - less, high, w - less, { ...brick, color: scale(TINT.brick, 0.72 + (1 - up) * 0.3), id: mesh.freshId() }, "t");
    for (const up of [4.4, 8.6]) mesh.box(cx, edges.y - up, cz, w - 0.5, 0.13, w - 0.5, { color: TINT.iron, map: FINE_STROKES, id: mesh.freshId() }, "");
    brokenEdge(mesh, { x: [cx - w / 2 + 0.3, cx + w / 2 - 0.3], z: [cz - w / 2 + 0.3, cz + w / 2 - 0.3] }, edges.y - 13, { color: TINT.brick, skin: Skin.brick }, next, 2.4);
    roofFloor(mesh, edges, 67 + i);
    kerb(yard, edges, 0.26);
    // Black mouths of its flues, with a grate over them, and the light of a fire somewhere below.
    for (const s of [-1, 1]) floorLight(yard, cx + s * 1.05, edges.y, cz + (i ? 1 : -1) * 1.05, 0.28, 0.28, 0.55);
    const x = i ? edges.x1 - 0.12 : edges.x0 + 0.12;
    lampPost(yard, x, edges.y, i ? edges.z1 - 0.12 : edges.z0 + 0.12, i ? -2.2 : 1, 2.1, { power: 1.4, radius: 7.5, halo: 0.5 });
  }
}

// ---------- The billboard ----------

/** Places of the bulbs round the poster, for whoever lights them. */
export const BULB_SPOTS: readonly Vec3[] = [
  ...Array.from({ length: 21 }, (_, i): Vec3 => [-4.8 + i * 0.8, CATWALK.y + 5.5, 110.48]),
  ...EYES.flatMap(({ x }) => Array.from({ length: 12 }, (_, i): Vec3 => [x + Math.sin(round(i / 12)) * 1.32, CATWALK.y + 1.75 + Math.cos(round(i / 12)) * 1.02, 110.5])),
];
function billboard(yard: Yard): void {
  const { mesh, next, lamps } = yard;
  const { x0, x1, z0, z1, y } = CATWALK;
  // He walks behind it: boards on a frame of beams, and two holes where the eyes are.
  const [from, to, low, high, z] = [-5, 11.4, y - 3, y + 5.6, 110.75];
  const eye = (x: number, up: number): boolean => EYES.some((one) => ((x - one.x) / 1.15) ** 2 + ((up - 1.75) / 0.86) ** 2 < 1);
  const count = 56;
  for (let i = 0; i < count; i++) {
    const [a, b] = [from + ((to - from) * i) / count, from + ((to - from) * (i + 1)) / count];
    const mid = (a + b) / 2;
    const look = board(mesh, 0.62 + next() * 0.32, TINT.wood);
    const ends = EYES.map((one) => ({ far: Math.abs(mid - one.x) / 1.15 })).filter(({ far }) => far < 1).map(({ far }) => 0.86 * Math.sqrt(1 - far * far));
    const runs: [number, number][] = ends.length ? [[low, y + 1.75 - ends[0]!], [y + 1.75 + ends[0]!, high]] : [[low, high]];
    for (const [p, q] of runs) mesh.box(mid, p, z, b - a - 0.012, q - p - next() * 0.05, 0.09, look, "");
  }
  for (const { x } of EYES) {
    // Behind the holes the light of the street front stands like fog; the rim is sawn and pale.
    const n = 18;
    const on = (i: number, r: number, zz: number): Vec3 => [x + Math.sin(round(i / n)) * 1.15 * r, y + 1.75 + Math.cos(round(i / n)) * 0.86 * r, zz];
    for (let i = 0; i < n; i++) mesh.twoSided(on(i, 1, z - 0.07), on(i, 1.12, z - 0.07), on(i + 1, 1.12, z - 0.07), on(i + 1, 1, z - 0.07), { color: scale(TINT.plank, 1.1 + (i % 2) * 0.12), skin: Skin.wood, map: FINE_STROKES, id: mesh.freshId() });
    lamps.push(glim(x, y + 1.9, 110.2, "#ffc46a", 1.1, 6.5));
  }
  // Its head reaches into the storey above, which has its own light: that of the row of bulbs.
  for (const x of [-3, 1.2, 5.4, 9.6]) lamps.push(glim(x, y + 4.4, 109.9, "#ffc46a", 1.2, 7));
  const beam = board(mesh, 0.5, TINT.wood);
  for (const up of [0.35, 3.1, 5.3]) mesh.box((from + to) / 2, y + up, z - 0.13, to - from, 0.18, 0.16, beam, "");
  for (let x = from + 0.2; x <= to; x += 2.65) {
    if (eye(x, 1.75)) continue;
    mesh.box(x, low, z - 0.14, 0.18, high - low, 0.16, beam, "");
    mesh.bar([x, y + 4.7, z - 0.2], [x, y + 3.05, z1 + 0.02], 0.05, beam, 4);
  }
  // Its face, for whoever sees it from beyond: a pale lady who looks at the water tower.
  const f = (px: number, up: number, off = 0.06): Vec3 => [px, y + up, z + off];
  const oval = (cx: number, cy: number, rx: number, ry: number, off: number, look: Look): void => {
    for (let i = 0; i < 24; i++) mesh.tri(f(cx, cy, off), f(cx + Math.sin(round((i + 1) / 24)) * rx, cy + Math.cos(round((i + 1) / 24)) * ry, off), f(cx + Math.sin(round(i / 24)) * rx, cy + Math.cos(round(i / 24)) * ry, off), [0, 0, 1], [0, 0, 1], [0, 0, 1], look);
  };
  const paint = (color: Rgb, glow = 0.12): Look => ({ color, glow, map: LONG_STROKES, id: mesh.freshId() });
  mesh.quad(f(from, -3), f(to, -3), f(to, 5.6), f(from, 5.6), paint(hex("#2f5d78")), [0, 0, 1]);
  // Rays behind her, hair in long strokes, a hat with a flower, cheeks, a nose, and a mouth that says nothing.
  const [mx, my] = [4, 1.35];
  for (let i = 0; i < 18; i++) {
    const [a, b] = [round(i / 18), round((i + 0.5) / 18)];
    const out = (h: number): Vec3 => {
      const [dx, dy] = [Math.sin(h), Math.cos(h)];
      const far = Math.min((dx > 0 ? to - mx : mx - from) / Math.max(1e-4, Math.abs(dx)), (dy > 0 ? 5.6 - my : my + 3) / Math.max(1e-4, Math.abs(dy)));
      return f(mx + dx * far, my + dy * far, 0.065);
    };
    mesh.tri(f(mx, my, 0.065), out(b), out(a), [0, 0, 1], [0, 0, 1], [0, 0, 1], paint(hex("#3f7f8f"), 0.16));
  }
  const hair = [hex("#7a2f2a"), hex("#96402e"), hex("#5f2530")] as const;
  oval(mx, 1.2, 5.4, 4.15, 0.08, paint(hair[2], 0.14));
  for (let i = 0; i < 42; i++) {
    const [s, k] = [i % 2 ? 1 : -1, Math.floor(i / 2) / 21];
    const at = (t: number, r: number): Vec3 => f(mx + s * (3.5 + 1.5 * k + 0.35 * Math.sin(t * 7 + k * 9)) * Math.sin(0.5 + t * 1.9) * r, 1.2 + 4 * Math.cos(0.5 + t * 1.9) * (0.92 + 0.1 * k), 0.09 + 0.0004 * i);
    for (let j = 0; j < 5; j++) mesh.twoSided(at(j / 5, 1), at((j + 1) / 5, 1), at((j + 1) / 5, 1.055), at(j / 5, 1.055), paint(scale(hair[i % 3]!, 1 + 0.25 * Math.sin(i * 2.3)), 0.16));
  }
  oval(mx, 1.05, 4.75, 3.35, 0.112, paint(PAINTED.face, 0.2));
  oval(mx, 0.9, 4.55, 3.1, 0.118, paint(scale(PAINTED.face, 1.13), 0.24));
  for (const s of [-1, 1]) oval(mx + s * 3.05, -0.1, 0.95, 0.62, 0.124, paint(PAINTED.blush, 0.24));
  for (const { x } of EYES) {
    const s = x < mx ? -1 : 1;
    oval(x, 1.75, 1.5, 1.1, 0.126, paint(hex("#5d6f8f"), 0.16));
    oval(x, 1.75, 1.3, 0.98, 0.132, paint(TINT.cloth, 0.3));
    oval(x + 0.12, 1.62, 0.68, 0.74, 0.136, paint(hex("#3d6b86"), 0.2));
    oval(x + 0.12, 1.6, 0.36, 0.42, 0.14, paint(PAINTED.night, 0.02));
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.3 + s * 0.12;
      mesh.bar(f(x + Math.sin(a) * 1.35, 1.75 + Math.cos(a) * 1.02, 0.14), f(x + Math.sin(a) * 1.8, 1.75 + Math.cos(a) * 1.5, 0.14), 0.06, paint(PAINTED.night, 0.04), 3);
      if (i < 6) mesh.bar(f(x + (i - 3) * 0.42, 3.42 - 0.09 * (i - 3 + s * 0.6) ** 2, 0.14), f(x + (i - 2) * 0.42, 3.42 - 0.09 * (i - 2 + s * 0.6) ** 2, 0.14), 0.1, paint(hair[2], 0.1), 4);
    }
  }
  for (const [ax, ay, bx, by] of [[4.15, 1.6, 4.4, 0.3], [4.4, 0.3, 4.15, 0.02], [4.15, 0.02, 3.7, 0.06]] as const) mesh.bar(f(ax, ay, 0.13), f(bx, by, 0.13), 0.06, paint(scale(PAINTED.face, 0.62), 0.12), 3);
  for (const [dx, dy, rx, ry, k] of [[-0.42, 0.13, 0.62, 0.24, 1], [0.42, 0.13, 0.62, 0.24, 1], [0, -0.13, 0.95, 0.27, 1.25]] as const) oval(mx + dx, -1.25 + dy, rx, ry, 0.13 + k * 0.004, paint(scale(PAINTED.velvet, k), 0.3));
  mesh.bar(f(3.1, -1.22, 0.15), f(4.9, -1.22, 0.15), 0.035, paint(hair[2], 0.1), 3);
  // A band along the foot.
  mesh.quad(f(from, -3, 0.14), f(to, -3, 0.14), f(to, -2.05, 0.14), f(from, -2.05, 0.14), paint(PAINTED.velvet, 0.2), [0, 0, 1]);
  for (let i = 0; i < 13; i++) {
    if (i === 5 || i === 9) continue;
    const x = from + 1.2 + i * 1.12;
    // Beads and lozenges, as on a soap box.
    if (i % 2) oval(x, -2.52, 0.13, 0.13, 0.16, paint(TINT.gold, 0.5));
    else mesh.quad(f(x - 0.34, -2.52, 0.16), f(x, -2.78, 0.16), f(x + 0.34, -2.52, 0.16), f(x, -2.26, 0.16), paint(TINT.ochre, 0.4), [0, 0, 1]);
  }
  // Lamps on long arms light her from outside.
  for (const x of [-2.5, 1.8, 6.1, 10.4]) {
    mesh.wire([[x, y + 5.6, z], [x, y + 6.2, z + 0.7], [x, y + 6, z + 1.5]], 0.035, plain(mesh, TINT.iron), 5);
    mesh.lathe(x, y + 5.72, z + 1.5, [[0.26, 0], [0.12, 0.24], [0, 0.26]], plain(mesh, TINT.ochre), 9);
    lamps.push(glim(x, y + 4.6, z + 1.6, "#ffc46a", 1.8, 7), glim(x, y - 0.4, z + 1.6, "#ffb45a", 1.3, 7));
  }
  // The catwalk: a grating of iron with boards on it, and struts down into the dark.
  const w = x1 - x0;
  mesh.box((x0 + x1) / 2, y - 0.26, (z0 + z1) / 2, w, 0.2, z1 - z0, { color: scale(TINT.iron, 0.85), map: LONG_STROKES, id: mesh.freshId() }, "");
  for (let row = 0; row < 7; row++) for (let x = x0; x < x1 - 0.1; ) {
    const long = Math.min(x1 - x, 1.6 + next() * 2);
    const d = (z1 - z0) / 7;
    mesh.box(x + long / 2, y - 0.055, z0 + (row + 0.5) * d, long - 0.02, 0.055, d - 0.022, board(mesh, 0.7 + next() * 0.38), "b");
    x += long;
  }
  const iron = plain(mesh, scale(TINT.steel, 0.6));
  for (let i = 0; i <= 6; i++) {
    const x = x0 + 0.2 + (i / 6) * (w - 0.4);
    for (const zz of [z0 + 0.15, z1 - 0.15]) mesh.bar([x, y - 0.2, zz], [x, y - 7 - next() * 2.5, zz + 1.2], 0.07, iron, 5);
    if (i < 6) for (let k = 0; k < 3; k++) mesh.bar([x, y - 0.4 - k * 2.2, z0 + 0.15 + k * 0.35], [x + (w - 0.4) / 6, y - 2.6 - k * 2.2, z0 + 0.5 + k * 0.35], 0.032, iron, 4);
  }
  // The ramp down to the pictures: a red runner on boards, held by brass, and two posts with a chain on either side.
  const n = 26;
  const at = (t: number): [number, number] => [107.5 - 9.6 * t, y + (CINEMA.y - y) * t];
  for (let i = 0; i < n; i++) {
    const [[z2, y2], [z3, y3]] = [at(i / n), at((i + 1) / n)];
    for (const [a, b, look] of [[10, 10.6, board(mesh, 0.7 + next() * 0.3)], [10.6, 12.4, { color: scale(PAINTED.velvet, i % 2 ? 1 : 0.86), map: FINE_STROKES, id: mesh.freshId() }], [12.4, 13, board(mesh, 0.7 + next() * 0.3)]] as const) mesh.quad([a, y2, z2], [b, y2, z2], [b, y3, z3 + 0.015], [a, y3, z3 + 0.015], look, [0, 1, -0.2]);
    if (i % 2 === 0) mesh.bar([10.6, y2 + 0.012, z2], [12.4, y2 + 0.012, z2], 0.014, plain(mesh, TINT.gold), 4);
  }
  for (const x of [10.05, 12.95]) mesh.quad([x - 0.08, y - 0.4, 107.5], [x + 0.08, y - 0.4, 107.5], [x + 0.08, CINEMA.y - 0.4, 97.9], [x - 0.08, CINEMA.y - 0.4, 97.9], beam);
  for (const x of [9.8, 13.2]) {
    for (let i = 0; i <= 4; i++) {
      const [pz, py] = at(0.06 + i * 0.22);
      mesh.lathe(x, py - 0.3, pz, [[0.05, 0], [0.04, 1.2], [0.07, 1.24], [0, 1.34]], plain(mesh, TINT.ochre), 6);
      if (i < 4) {
        const [qz, qy] = at(0.06 + (i + 1) * 0.22);
        rope(yard, [x, py + 0.88, pz], [x, qy + 0.88, qz], 0.22, 0.026, PAINTED.velvet);
      }
    }
    mesh.quad([x, y - 0.5, 107.5], [x, CINEMA.y - 0.5, 97.9], [x, CINEMA.y - 0.1, 97.9], [x, y - 0.1, 107.5], beam);
    mesh.quad([x, y - 0.1, 107.5], [x, CINEMA.y - 0.1, 97.9], [x, CINEMA.y - 0.5, 97.9], [x, y - 0.5, 107.5], beam);
  }
  lampPost(yard, -4.85, y, 107.55, 0.5, 2, { power: 1.4, radius: 8 });
  lampPost(yard, 12.85, y, 107.55, -0.8, 2, { power: 1.6, radius: 8.5 });
}

// ---------- The cinema on the roof ----------

function chair(yard: Yard, x: number, y: number, z: number): void {
  const { mesh, next } = yard;
  const velvet = plain(mesh, scale(PAINTED.velvet, 0.75 + next() * 0.45));
  const wood = board(mesh, 0.62, TINT.wood);
  // They look to -z, where the screen is.
  mesh.box(x, y + 0.4, z - 0.06, 0.46, 0.09, 0.42, velvet, "");
  mesh.box(x, y + 0.46, z + 0.2, 0.46, 0.4, 0.07, velvet, "");
  mesh.box(x, y + 0.84, z + 0.2, 0.5, 0.05, 0.1, wood, "");
  for (const s of [-1, 1]) {
    mesh.box(x + s * 0.25, y, z, 0.04, 0.62, 0.4, wood, "b");
    mesh.box(x + s * 0.25, y + 0.61, z - 0.03, 0.06, 0.04, 0.44, board(mesh, 0.95, TINT.wood), "");
  }
}
function cinema(yard: Yard): void {
  const { mesh, next, lamps } = yard;
  const { x0, x1, z0, z1, y } = CINEMA;
  house(mesh, CINEMA, { floors: 4, seed: 24, wall: "redbrick", sides: ["east", "west"] });
  roofFloor(mesh, CINEMA, 70, blend(STONE.roof, PAINTED.velvet, 0.18));
  // A runner down the aisle, from the doors to the screen.
  for (let i = 0; i < 13; i++) mesh.quad([7.2, y + 0.022, 97 - i], [9.6, y + 0.022, 97 - i], [9.6, y + 0.022, 96.02 - i], [7.2, y + 0.022, 96.02 - i], { color: scale(PAINTED.velvet, 0.72 + (i % 2) * 0.12 + next() * 0.06), map: FINE_STROKES, id: mesh.freshId() }, [0, 1, 0]);
  for (const x of [7.24, 9.56]) mesh.quad([x - 0.04, y + 0.026, 97], [x + 0.04, y + 0.026, 97], [x + 0.04, y + 0.026, 84], [x - 0.04, y + 0.026, 84], { color: TINT.ochre, map: FINE_STROKES, id: mesh.freshId() }, [0, 1, 0]);
  for (const { x, z, hw } of SEATS) {
    const n = Math.floor((hw * 2) / 0.56);
    for (let i = 0; i < n; i++) chair(yard, x - hw + ((i + 0.5) * hw * 2) / n, y, z);
    // Little lamps at the ends of the rows show the way.
    const end = x < 8 ? x + hw : x - hw;
    mesh.lathe(end, y + 0.16, z, [[0, 0], [0.05, 0.03], [0.05, 0.09], [0, 0.12]], { color: TINT.gold, glow: 2, map: FINE_STROKES, id: mesh.freshId() }, 6);
    lamps.push(glim(end, y + 0.4, z, "#ffb45a", 0.45, 4));
  }
  // The projector: a case on a stand, two reels, a chimney, and an eye that shines.
  const { x: px, z: pz, hw, hd } = PROJECTOR;
  const tin = plain(mesh, scale(TINT.steel, 0.75));
  mesh.box(px, y, pz, hw * 2, 0.9, hd * 2, board(mesh, 0.6, TINT.wood), "b");
  for (const s of [-1, 1]) for (const q of [-1, 1]) mesh.box(px + s * (hw - 0.05), y, pz + q * (hd - 0.05), 0.12, 0.95, 0.12, board(mesh, 0.45, TINT.wood), "b");
  mesh.box(px, y + 0.94, pz + 0.05, 0.62, 0.62, 0.9, tin, "b");
  mesh.box(px, y + 1.52, pz + 0.22, 0.28, 0.38, 0.28, { ...tin, color: scale(TINT.iron, 0.9), id: mesh.freshId() }, "b");
  const lens = new PaintMesh();
  lens.lathe(0, 0, 0, [[0.1, 0], [0.12, 0.06], [0.12, 0.3], [0.15, 0.32], [0.15, 0.4], [0.1, 0.4]], plain(lens, TINT.ochre), 10);
  for (let at = 0; at < lens.data.length; at += 14) for (const o of [at, at + 3]) [lens.data[o + 1], lens.data[o + 2]] = [lens.data[o + 2]!, -lens.data[o + 1]!];
  place(mesh, lens, [px, y + 1.28, pz - 0.4]);
  lamps.push(glim(px + 0.4, y + 1.5, pz - 0.9, "#ffe2b0", 1.3, 7));
  // What is thrown on the screen falls back on the front rows.
  for (const x of [4.6, 8, 11.4]) lamps.push(glim(x, y + 2.6, 83.6, "#cfd8ee", 1.5, 7));
  // The frame of the screen: guys and weights, which stay behind when it falls.
  for (const s of [-1, 1]) {
    mesh.bar([SCREEN.x + s * 6.5, y + 5.4, 82.15], [SCREEN.x + s * 6.75, y + 0.5, 85.2], 0.012, plain(mesh, TINT.iron), 3);
    mesh.box(SCREEN.x + s * 6.75, y + 0.5, 85.2, 0.24, 0.22, 0.3, { color: TINT.concrete, skin: Skin.stone, id: mesh.freshId() }, "");
  }
  // A door frame without a house round it, bulbs along its lintel.
  const frame = board(mesh, 0.72, PAINTED.velvet);
  for (const s of [-1, 1]) mesh.box(FOYER.x + s * (FOYER.hw + 0.12), y - 0.2, FOYER.z, 0.24, 2.9, 0.34, frame, "b");
  mesh.box(FOYER.x, y + 2.55, FOYER.z, FOYER.hw * 2 + 0.7, 0.42, 0.4, { ...frame, id: mesh.freshId() }, "");
  mesh.box(FOYER.x, y + 2.95, FOYER.z, FOYER.hw * 2 + 0.95, 0.09, 0.56, plain(mesh, TINT.ochre), "");
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) mesh.lathe(FOYER.x + (i - 4) * 0.4, y + 2.68, FOYER.z + s * 0.24, [[0, 0], [0.06, 0.05], [0.05, 0.12], [0, 0.15]], { color: TINT.gold, glow: 2.2, map: FINE_STROKES, id: mesh.freshId() }, 6);
  lamps.push(glim(FOYER.x, y + 2.7, FOYER.z - 0.4, "#ffc46a", 1.6, 9), glim(FOYER.x, y + 2.7, FOYER.z + 0.5, "#ffc46a", 1.3, 8));
  yard.halos.push({ at: [FOYER.x, y + 2.75, FOYER.z], size: 1, color: TINT.gold });
  // A stall that sold sweets, against the wall; what people left behind.
  crate(yard, 14.2, y, 96.9, [1, 0.9, 0.6], 0, PAINTED.velvet);
  for (const [dx, color] of [[-0.3, TINT.ochre], [-0.05, TINT.rose], [0.22, TINT.pale]] as const) bottle(yard, 14.2 + dx, y + 0.9, 96.9, color);
  rag(yard, 3, y, 90, 0.4, TINT.slate);
  rag(yard, 12.2, y, 86.4, 0.35, TINT.ochre);
  for (let i = 0; i < 24; i++) blot(mesh, [2 + next() * 12, y + 0.03, 84 + next() * 12.5], 0.05 + next() * 0.05, { color: next() > 0.4 ? TINT.cloth : TINT.ochre, map: FINE_STROKES, id: mesh.freshId() }, next, 1.6);
  lampString(yard, [x0 + 0.1, y + 3, z1 - 0.15], [x0 + 0.1, y + 3, z0 + 1], 0.6, 9, { power: 0.6, radius: 7 });
  lampString(yard, [x1 - 0.1, y + 3, z1 - 0.15], [x1 - 0.1, y + 3, z0 + 1], 0.6, 9, { power: 0.6, radius: 7 });
  for (const x of [x0 + 0.1, x1 - 0.1]) for (const z of [z1 - 0.15, z0 + 1]) mesh.bar([x, y - 0.2, z], [x, y + 3.1, z], 0.045, board(mesh, 0.5, TINT.wood), 5);
  // Along the open side only a rope on posts, outside the edge.
  for (let i = 0; i <= 5; i++) mesh.bar([x0 - 0.12, y - 0.3, 84 + i * 2.3], [x0 - 0.12, y + 0.35, 84 + i * 2.3], 0.03, plain(mesh, TINT.ochre), 5);
  for (let i = 0; i < 14; i++) mesh.quad([x0 + 0.02, y + 0.02, 84.8 + i * 0.8], [x0 + 0.32, y + 0.02, 84.5 + i * 0.8], [x0 + 0.32, y + 0.02, 84.1 + i * 0.8], [x0 + 0.02, y + 0.02, 84.4 + i * 0.8], { color: i % 2 ? TINT.ochre : PAINTED.velvet, map: FINE_STROKES, id: mesh.freshId() }, [0, 1, 0]);
}

/** All of it. Parapets are laid by whoever lays all the others. */
export function heights(yard: Yard, perches: { at: Vec3; heading: number }[]): void {
  garden(yard);
  dovecote(yard, perches);
  ridge(yard);
  billboard(yard);
  cinema(yard);
}
