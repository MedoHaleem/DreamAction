import * as THREE from "three";
import { LEADS, LOFT as ROOM, PARADE, placeOf } from "../../../src/levels/places/stairwell-behind-plan";
import { at as inTower, DEG, off, Y } from "../../../src/levels/places/stairwell-plan";
import { S } from "../../../src/levels/places/stairwell-way";
import { lantern } from "../../../src/ui/campaign/town/buildings";
import { FINE_STROKES, hex, type Look, type PaintMesh, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { candles, chain, cog, disc, floorPlane, type Frame, frameAt, hoop, mixTone, numerals, planeOf, type Site, stoneTone, throwLight, TONE, WARM } from "./stairwell-kit";
import { around, beam, boards, bracket, lane, type Maker, type Moving, railing, sideOf } from "./stairwell-mason";
import { trail } from "./stairwell-ways";

/** The loft in which the weights of the works go up and down, and beyond its door, under the sky, the round stage of the noon parade. */

const LOW = -20;
const TOP = ROOM.y + ROOM.high;
/** Two wheels under the roof for each weight, one over it and one over the sacks across from it. */
const PULLEYS = LEADS.map((lead) => {
  const [a, b] = lead.sacks as [Vec3Like, Vec3Like];
  const to = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  const turn = Math.atan2(to.x - lead.x, to.z - lead.z);
  const [r, y] = [0.72, TOP - 1.7];
  const [s, c] = [Math.sin(turn) * r, Math.cos(turn) * r];
  // The rope runs down on the outer side of each.
  return { y, r, turn, to, over: [{ x: lead.x + s, z: lead.z + c }, { x: to.x - s, z: to.z - c }] };
});
interface Vec3Like { x: number; y: number; z: number }

export function loft(site: Site): void {
  const { mesh, next } = site;
  const { x, z, hw, hd } = ROOM;
  const tone = mixTone(TONE.stone, TONE.warm, 0.18);
  const window = { hw: 0.8, high: 2.6, arch: 1.4, kind: "window" } as const;
  around(site, { ...ROOM, y: LOW, high: TOP - LOW }, [
    { side: "n", at: 31, hw: 1.6, high: 2.1, arch: 0.9, y: ROOM.y - LOW, kind: "way", through: 0.7 }, { side: "e", at: -41, hw: 1.65, high: 2.1, arch: 0.9, y: -8.5 - LOW, kind: "way", through: 0.7 },
    { ...window, side: "w", at: -37.4, y: 9 }, { ...window, side: "w", at: -43, y: 9 }, { ...window, side: "s", at: 27, y: 10.4 }, { ...window, side: "s", at: 34, y: 10.4 }, { ...window, side: "s", at: 34, y: 3, high: 1.8, arch: 1 },
  ], { tone, course: 0.72 }, scale(TONE.stone, 0.72));
  // The pit, with weights that fell into it once.
  boards(site, x - hw, x + hw, z - hd, z + hd, LOW, "x", { tone: scale(TONE.woodDark, 0.6), wide: 1 });
  for (const [px, pz, r] of [[36, -44.6, 0.7], [24.4, -38.6, 0.6], [33.2, -45.6, 0.5]] as const) mesh.lathe(px, LOW, pz, [[r, 0], [r, r * 1.6], [r * 0.6, r * 1.9], [0.12, r * 2], [0.1, r * 2.4], [0, r * 2.4]], { color: scale(TONE.iron, 1.1), map: FINE_STROKES }, 12);
  // Floors of boards on beams: before the door, between the weights, and up at the other door.
  const planks = [[26, 38, -37.3, -33, ROOM.y, "x"], [29, 32.4, -43.2, -38, LEADS[1]!.y, "z"], [22.1, 30.7, -38.1, -36.7, LEADS[1]!.y, "x"], [22, 25.8, -43.6, -38.4, -8.5, "z"]] as const;
  for (const [x0, x1, z0, z1, py, along] of planks) {
    boards(site, x0, x1, z0, z1, py, along, { tone: TONE.woodLit });
    for (const pz of [z0 + 0.2, z1 - 0.2]) beam(mesh, [x0, py - 0.1, pz], [x1, py - 0.1, pz], 0.24, 0.32, { color: TONE.woodDark, skin: Skin.wood });
    for (let px = x0 + 0.3; px < x1; px += Math.max(1.6, (x1 - x0 - 0.6) / 3)) beam(mesh, [px, py - 0.42, z0], [px, py - 0.42, z1], 0.2, 0.22, { color: scale(TONE.woodDark, 0.85), skin: Skin.wood });
    // Posts down into the pit.
    if (py > ROOM.y) for (const [px, pz] of [[x0 + 0.2, z0 + 0.2], [x1 - 0.2, z0 + 0.2], [x0 + 0.2, z1 - 0.2], [x1 - 0.2, z1 - 0.2]] as const) mesh.box(px, LOW, pz, 0.26, py - LOW - 0.3, 0.26, { color: scale(TONE.wood, 0.7 + next() * 0.3), skin: Skin.wood });
  }
  // A kerb and ropes where the floor ends.
  for (const [a, b] of [[[26.1, -37.2], [32.1, -37.2]], [[35.9, -37.2], [37.9, -37.2]]] as const) railing(mesh, [[a[0], ROOM.y, a[1]], [b[0], ROOM.y, b[1]]], 0.95);
  railing(mesh, [[29.2, LEADS[1]!.y, -43.1], [32.3, LEADS[1]!.y, -43.1], [32.3, LEADS[1]!.y, -41]], 0.95);
  railing(mesh, [[22.2, -8.5, -43.5], [25.6, -8.5, -43.5]], 0.95);
  railing(mesh, [[22.2, -8.5, -38.5], [25.6, -8.5, -38.5], [25.7, -8.5, -39.6]], 0.95);
  // The roof: rafters, a ridge and boards, and the beams that carry the wheels.
  boards(site, x - hw, x + hw, z - hd, z + hd, TOP, "x", { down: true, tone: TONE.woodDark, wide: 0.5 });
  for (let i = 0; i < 6; i++) beam(mesh, [x - hw + 1.3 + i * 2.7, TOP, z - hd], [x - hw + 1.3 + i * 2.7, TOP, z + hd], 0.34, 0.44, { color: scale(TONE.wood, 0.7 + next() * 0.35), skin: Skin.wood });
  for (const { y, turn, over } of PULLEYS) for (const { x: px, z: pz } of over) {
    for (const s of [-1, 1]) {
      const [ox, oz] = [Math.cos(turn) * 0.42 * s, -Math.sin(turn) * 0.42 * s];
      mesh.bar([px + ox, TOP - 0.3, pz + oz], [px + ox, y - 0.35, pz + oz], 0.13, { color: scale(TONE.wood, 0.9), skin: Skin.wood, map: 0 }, 4);
      hoop(mesh, planeOf([px + ox, y, pz + oz], [Math.sin(turn), 0, Math.cos(turn)], [0, 1, 0]), 0.12, 0.3, -0.08, 0.08, { color: TONE.ironLit, map: FINE_STROKES }, 12, { bevel: 0.02 });
    }
    mesh.bar([px - Math.cos(turn) * 0.6, y, pz + Math.sin(turn) * 0.6], [px + Math.cos(turn) * 0.6, y, pz - Math.sin(turn) * 0.6], 0.12, { color: TONE.brassDark }, 8);
  }
  // What people left here: sacks in a row, a windlass, ropes on the wall.
  for (const [i, [px, pz]] of [[37.4, -33.6], [36.7, -33.5], [37.3, -34.4], [26.5, -33.5]].entries()) sack(mesh, [px!, ROOM.y, pz!], 0.42 + (i % 2) * 0.06, false);
  const f = frameAt(mesh, 28, ROOM.y, -33.55, 0);
  for (const s of [-1, 1]) f.box(s * 0.7, 0, 0, 0.14, 1.1, 0.5, { color: TONE.wood, skin: Skin.wood }, { bevel: 0.02 });
  f.bar([-0.8, 0.85, 0], [0.8, 0.85, 0], 0.2, { color: TONE.woodLit, map: 202 }, 10);
  for (let i = 0; i < 6; i++) hoop(mesh, planeOf(f.at(-0.4 + i * 0.16, 0.85, 0), [0, 0, 1], [0, 1, 0]), 0.19, 0.25, -0.05, 0.05, { color: hex("#b8a274"), map: FINE_STROKES }, 10);
  const west = sideOf(ROOM, "w").plane;
  const north = sideOf(ROOM, "n");
  bracket(site, north.plane, north.at(33.6), 2.7, 0.9, 8.5);
  bracket(site, west, sideOf(ROOM, "w").at(-39.8), 4.6, 0.8, 8);
  const east = sideOf(ROOM, "e");
  for (const pz of [-38.9, -43.1]) bracket(site, east.plane, east.at(pz), 6 + 2.8, 1.05, 9);
  candles(site, [23, LEADS[1]!.y, -37.4], 3, 0.6, 6);
  candles(site, [37.4, ROOM.y, -36.6], 3, 0.55, 6);
  trail(mesh, S.weights - 0.6, S.weights + 6.5, null);
}
/** A sack with a knot; the ones he has to shoot down wear a patch of amber. */
function sack(mesh: PaintMesh, [x, y, z]: Vec3, r: number, weak: boolean): void {
  mesh.lathe(x, y, z, [[r * 0.7, 0], [r, r * 0.4], [r * 0.98, r * 1.1], [r * 0.6, r * 1.8], [r * 0.18, r * 2.05], [r * 0.34, r * 2.35], [0, r * 2.4]], { color: hex("#8f7a58"), map: FINE_STROKES }, 11);
  mesh.lathe(x, y + r * 1.98, z, [[r * 0.25, 0], [r * 0.3, r * 0.06], [r * 0.25, r * 0.14]], { color: hex("#d8c493"), map: FINE_STROKES }, 8);
  if (!weak) return;
  mesh.lathe(x, y + r * 0.55, z, [[r * 1.01, 0], [r * 1.04, r * 0.1], [r * 1.03, r * 0.5], [r * 0.99, r * 0.6]], { color: hex("#ffb02e"), glow: 1.5, map: FINE_STROKES }, 11);
}

/** Outside: the bridge to the stage, its pillar, a ring of stone with railings around it, and the stairs down to the third wheel. */
export function parade(site: Site): void {
  const { mesh, next } = site;
  const [a, b] = [{ x: 22.4, y: -8.5, z: -41.05 }, { x: 16.6, y: -8.5, z: -34 }];
  const [c, d, e] = [{ x: 12.2, y: -8.5, z: -24.2 }, { x: 17, y: -10.4, z: -16.2 }, { x: 17.5, y: -12, z: -10.6 }];
  lane(site, a, b, 1.8, "wood", { tone: TONE.woodLit });
  lane(site, c, d, 1.8, "wood", { tone: TONE.woodLit });
  lane(site, d, e, 1.7, "stone");
  lane(site, inTower(20.8, 120, Y.gears), inTower(14.8, 120, Y.gears), 1.65, "stone");
  const beside = (p: Vec3Like, q: Vec3Like, hw: number, s: number): Vec3[] => {
    const turn = Math.atan2(q.x - p.x, q.z - p.z);
    return [p, q].map((one): Vec3 => [one.x + Math.cos(turn) * hw * s, one.y, one.z - Math.sin(turn) * hw * s]);
  };
  for (const s of [-1, 1]) {
    railing(mesh, beside(a, b, 1.9, s), 1);
    railing(mesh, beside(c, d, 1.9, s), 1);
  }
  // Trestles down the outside of the hall.
  for (const [px, py, pz] of [[19.4, -8.9, -37.4], [14.6, -9.8, -20.2], [17, -10.9, -16.2]] as const) for (const s of [-1, 1]) {
    mesh.bar([px + s * 1.4, py, pz], [px + s * 0.5, py - 9, pz + 0.4], 0.15, { color: scale(TONE.wood, 0.75), skin: Skin.wood, map: 0 }, 4);
    mesh.bar([px + s * 1.3, py - 0.9, pz], [px - s * 1, py - 4.6, pz + 0.2], 0.08, { color: TONE.ironLit }, 4);
  }
  // The pillar of the stage, in drums of stone, and its fixed rim.
  for (let y = -46, i = 0; y < PARADE.y - 1.6; y += 2.1, i++) mesh.lathe(PARADE.x, y, PARADE.z, [[2.5, 0], [2.62, 0.1], [2.62, 2], [2.5, 2.1]], { color: stoneTone(next, i % 2 ? TONE.stone : TONE.cool, 0.6), skin: Skin.stone, map: 0 }, 18);
  mesh.lathe(PARADE.x, PARADE.y - 2, PARADE.z, [[2.6, -0.4], [3.4, 0], [5.4, 1], [7.1, 1.35], [7.2, 1.45], [7.2, 1.85], [7.05, 1.95], [6.62, 1.95], [6.6, 1.6]], { color: TONE.step, skin: Skin.stone, map: 0 }, 44);
  const gate = [131, 2];
  const ring: Vec3[][] = [[], []];
  for (let deg = gate[1]! + 17; deg <= gate[0]! - 17; deg += 8) ring[0]!.push(tuple(off(PARADE, deg, 6.92)));
  for (let deg = gate[0]! + 17; deg <= gate[1]! + 360 - 17; deg += 8) ring[1]!.push(tuple(off(PARADE, deg, 6.92)));
  for (const corners of ring) railing(mesh, corners, 1);
  for (const deg of [gate[0]! - 18, gate[0]! + 18, gate[1]! - 18, gate[1]! + 18]) {
    const p = off(PARADE, deg, 7);
    mesh.lathe(p.x, p.y, p.z, [[0.16, 0], [0.1, 0.3], [0.06, 0.5], [0.05, 2.7], [0.12, 2.76], [0, 2.8]], { color: TONE.ironLit, map: FINE_STROKES }, 8);
    lantern(mesh, p.x, p.y + 3.35, p.z, 0.55, 2.2);
    site.halos.push({ at: [p.x, p.y + 3, p.z], size: 0.45, color: hex("#ff9a3c") });
    throwLight(site, [p.x, p.y + 2.8, p.z], WARM, 0.8, 8, 6);
  }
  // The clock hall's own outer wall, beside which all this hangs.
  for (let y = -25; y < -2; y += 1.5) for (let z = -33; z < -4; z += 2.9) {
    if (z > -13 && y > -13) continue;
    mesh.quad([19.9, y, z], [19.9, y, z + 2.9], [19.9, y + 1.5, z + 2.9], [19.9, y + 1.5, z], { color: scale(stoneTone(next), 0.8), skin: Skin.stone, id: mesh.freshId() }, [-1, 0, 0]);
  }
  throwLight(site, [17.6, -9, -13.4], WARM, 0.95, 8, 6);
  trail(mesh, S.figures - 10, S.figures - 0.4, null);
  trail(mesh, S.gangway, S.overwound - 1, null);
}
const tuple = ({ x, y, z }: Vec3Like): Vec3 => [x, y, z];

/** One of the painted people that never wake: `kind` says who, all as tall as he is. */
function figure(f: Frame, mesh: PaintMesh, kind: number): void {
  const coat = ["#7c3038", "#3f6a78", "#8a6a2c", "#4c4f86", "#5a6b3a", "#6b3f86"].map(hex)[kind]!;
  const [x, y, z] = f.at(0, 0, 0);
  const paint = (color: Look["color"]): Look => ({ color, map: FINE_STROKES });
  mesh.lathe(x, y, z, [[0.42, 0], [0.42, 0.1], [0.36, 0.14]], paint(TONE.brassDark), 14);
  if (kind % 2) mesh.lathe(x, y + 0.14, z, [[0.38, 0], [0.33, 0.3], [0.2, 0.78]], paint(coat), 14);
  else for (const s of [-1, 1]) f.bar([s * 0.11, 0.14, 0], [s * 0.1, 0.85, 0], 0.09, paint(scale(coat, 0.6)), 7);
  mesh.lathe(x, y + 0.78, z, [[0.2, 0], [0.24, 0.12], [0.27, 0.45], [0.2, 0.62], [0.08, 0.68]], paint(scale(coat, 1.15)), 12);
  for (let k = 0; k < 4; k++) f.box(0, 0.86 + k * 0.13, 0.25, 0.05, 0.05, 0.03, { color: TONE.brassLit });
  mesh.lathe(x, y + 1.46, z, [[0.07, 0], [0.15, 0.08], [0.17, 0.2], [0.13, 0.33], [0, 0.38]], paint(hex("#e2c3a0")), 12);
  for (const s of [-1, 1]) {
    f.box(s * 0.06, 1.64, 0.155, 0.035, 0.045, 0.02, { color: TONE.ink });
    f.sheet([[s * 0.06, 1.55, 0.16], [s * 0.13, 1.55, 0.13], [s * 0.13, 1.6, 0.13], [s * 0.06, 1.6, 0.16]], [0, 0, 1], { color: hex("#c8705c") });
  }
  const arm = (s: number, hx: number, hy: number, hz: number): void => {
    f.bar([s * 0.24, 1.32, 0], [s * 0.34, 1.05, 0.06], 0.065, paint(scale(coat, 0.95)), 6);
    f.bar([s * 0.34, 1.05, 0.06], [hx, hy, hz], 0.055, paint(scale(coat, 0.95)), 6);
  };
  arm(-1, -0.3, 1.1, 0.38);
  arm(1, 0.36, 1.32, 0.34);
  const hats: Record<number, readonly (readonly [number, number])[]> = {
    0: [[0.17, 0], [0.18, 0.16], [0.14, 0.18], [0, 0.18]], 1: [[0.34, 0], [0.33, 0.03], [0.16, 0.06], [0.05, 0.5], [0, 0.52]], 2: [[0.17, 0], [0.26, 0.14], [0.24, 0.28], [0, 0.32]],
    3: [[0.3, 0], [0.3, 0.03], [0.16, 0.05], [0.17, 0.36], [0, 0.36]], 4: [[0.18, 0], [0.1, 0.18], [0, 0.22]], 5: [[0.2, -0.1], [0.22, 0.05], [0.1, 0.2], [0, 0.22]],
  };
  mesh.lathe(x, y + 1.76, z, hats[kind]!, paint(kind === 0 ? TONE.brassLit : kind === 2 ? TONE.cream : scale(coat, 0.75)), 12);
  // What each carries: a sceptre, a broom, a loaf, a cane, a scythe, a bell.
  const long = [0.7, 1.3, 0.3, 0.9, 1.5, 0.2][kind]!;
  f.bar([0.36, 1.32 - long * 0.5, 0.36], [0.36, 1.32 + long * 0.5, 0.36], 0.03, { color: kind === 0 ? TONE.brassLit : TONE.wood }, 5);
  f.box(0.36, 1.32 + long * 0.5, 0.36, kind === 4 ? 0.5 : 0.16, 0.14, kind === 2 ? 0.4 : 0.12, { color: [TONE.brassLit, TONE.woodLit, hex("#b8823e"), TONE.brass, TONE.edge, TONE.brass][kind]! }, { bevel: 0.03 });
}
function stage(site: Site): void {
  const { mesh, next } = site;
  const n = 36;
  const { r } = PARADE;
  const lie = floorPlane([0, 0, 0], 0);
  // Painted boards that run together in the middle, red and cream by turns, worn where the figures' rails lie.
  for (const [r0, r1] of [[0.9, 3], [3, 4.6], [4.6, 5.25], [5.25, r]] as const) for (let i = 0; i < n; i++) {
    const [p, q] = [(i / n) * Math.PI * 2 + 0.006, ((i + 1) / n) * Math.PI * 2 - 0.006];
    const at = (t: number, far: number): Vec3 => [Math.sin(t) * far, 0, Math.cos(t) * far];
    const base = r0 === 4.6 ? TONE.brassDark : Math.floor(i / 2) % 2 ? mixTone(TONE.red, TONE.warm, 0.15) : mixTone(TONE.cream, TONE.warm, 0.42);
    mesh.quad(at(p, r0), at(p, r1 - 0.01), at(q, r1 - 0.01), at(q, r0), { color: scale(base, 0.75 + next() * 0.35), skin: r0 === 4.6 ? Skin.plain : Skin.wood, id: 1 + ((i * 41 + Math.round(r0 * 10)) % 253) }, [0, 1, 0]);
  }
  hoop(mesh, lie, r - 0.1, r + 0.08, -0.4, 0.05, { color: TONE.brass, map: FINE_STROKES }, 44, { bevel: 0.03 });
  numerals(mesh, lie, 3.75, 0.95, 0.012, { color: scale(TONE.ink, 1.3) }, 1.1);
  let kind = 0;
  for (let i = 0; i < PARADE.places; i++) {
    const p = off({ x: 0, y: 0, z: 0 }, placeOf(i), PARADE.stands);
    if ((PARADE.alive as readonly number[]).includes(i)) continue;
    figure(frameAt(mesh, p.x, 0, p.z, placeOf(i) * DEG), mesh, kind++ % 6);
  }
  // The music box in the middle: panels, a small dial on four sides, a crown of bells, and four arms with lights.
  mesh.lathe(0, 0, 0, [[1.18, 0], [1.18, 0.3], [1.02, 0.36], [1.02, 2.5], [1.2, 2.62], [1.2, 2.8], [0.8, 3.1], [0.34, 3.5], [0.3, 4.3], [0, 4.4]], { color: mixTone(TONE.teal, TONE.wood, 0.25), map: 202 }, 16);
  for (let i = 0; i < 4; i++) {
    const turn = i * (Math.PI / 2) + 0.4;
    const f = frameAt(mesh, 0, 0, 0, turn);
    const dial = planeOf(f.at(0, 1.72, 1.03), f.way(1, 0, 0), [0, 1, 0]);
    hoop(mesh, dial, 0.4, 0.5, -0.06, 0.05, { color: TONE.brass, map: FINE_STROKES }, 18, { bevel: 0.015 });
    disc(mesh, dial, 0, 0.41, 0.01, { color: TONE.cream, glow: 0.55 }, 18);
    for (let k = 0; k < 7; k++) f.box(-0.3 + k * 0.1, 0.5, 1.02, 0.05, 0.55, 0.03, { color: k % 2 ? TONE.brass : TONE.ink });
    const g = frameAt(mesh, 0, 0, 0, turn + Math.PI / 4);
    g.bar([0, 3.2, 0.5], [0, 3.75, 2.2], 0.05, { color: TONE.brass }, 6);
    g.bar([0, 3.75, 2.2], [0, 3.55, 3.4], 0.045, { color: TONE.brass }, 6);
    lantern(mesh, ...g.at(0, 3.5, 3.4), 0.5, 2.2);
    mesh.lathe(...g.at(0, 3.0, 0.72), [[0.17, 0], [0.13, 0.12], [0.1, 0.26], [0, 0.32]], { color: TONE.brassLit, map: FINE_STROKES }, 10);
  }
  mesh.lathe(0, 4.35, 0, [[0.06, 0], [0.05, 0.5], [0.18, 0.62], [0.2, 0.8], [0, 0.98]], { color: TONE.brassLit, map: FINE_STROKES }, 10);
}

export function loftMoves({ kit, thing }: Maker): Moving {
  const platform = thing(({ mesh, next }) => {
    const { hw } = LEADS[0]!;
    const f = frameAt(mesh, 0, 0, 0, 0);
    // Lead in four pigs under a grating of iron, and chains from its corners.
    for (const s of [-1, 1]) for (const t of [-1, 1]) f.box(s * hw * 0.49, -0.62, t * hw * 0.49, hw * 0.95, 0.56, hw * 0.95, { color: scale(hex("#5d6480"), 0.85 + next() * 0.3), map: FINE_STROKES }, { bevel: 0.07 });
    for (let i = 0; i < 9; i++) f.box(-hw + 0.19 + i * 0.378, -0.06, 0, 0.34, 0.06, hw * 2 - 0.06, { color: scale(TONE.ironLit, 0.75 + next() * 0.35), map: FINE_STROKES }, { bevel: 0.012, skip: "0" });
    for (const s of [-1, 1]) {
      f.box(s * hw, -0.12, 0, 0.12, 0.2, hw * 2 + 0.12, { color: TONE.brassDark, map: FINE_STROKES }, { bevel: 0.02 });
      f.box(0, -0.12, s * hw, hw * 2 + 0.12, 0.2, 0.12, { color: TONE.brassDark, map: FINE_STROKES }, { bevel: 0.02 });
      for (const t of [-1, 1]) chain(mesh, [s * hw * 0.94, 0.05, t * hw * 0.94], [s * 0.12, 4.1, t * 0.12], 0.11, { color: TONE.ironLit });
    }
    hoop(mesh, planeOf([0, 4.2, 0], [1, 0, 0], [0, 1, 0]), 0.12, 0.24, -0.05, 0.05, { color: TONE.iron, map: FINE_STROKES }, 12, { bevel: 0.02 });
  }, 2);
  const hangs = thing(({ mesh }) => {
    sack(mesh, [0, -0.42, 0], 0.36, true);
    mesh.bar([0, 0.4, 0], [0, 1.4, 0], 0.03, { color: hex("#b8a274") }, 4);
  }, 4);
  const wheel = thing(({ mesh }) => {
    const flat = planeOf([0, 0, 0], [0, 0, 1], [0, 1, 0]);
    cog(mesh, { ...flat, o: [-0.13, 0, 0] }, { teeth: 32, r: 0.97, tall: 0.05, rim: 0.82, thick: 0.04, spokes: 6, hub: 0.14, tone: TONE.brassDark });
    hoop(mesh, flat, 0.86, 0.94, -0.04, 0.04, { color: TONE.wood, skin: Skin.wood }, 32);
  }, 4);
  const floor = thing(stage);
  const m = new THREE.Matrix4();
  const n = new THREE.Matrix4();
  const { quick } = kit;
  const ROPE = hex("#a8946a");
  return {
    things: [platform, hangs, wheel, floor], from: S.rises - 4, to: S.overwound + 4,
    show({ w, mover }) {
      for (const [i, lead] of LEADS.entries()) {
        const p = mover(`lead-${i}`);
        platform.at(p.x, p.y, p.z);
        const { y, r, turn, to, over } = PULLEYS[i]!;
        const rolled = (p.y - lead.y) / r;
        for (const { x, z } of over) wheel.put(m.makeRotationY(turn).multiply(n.makeRotationX(-rolled)).multiply(n.makeScale(1, r, r)).setPosition(x, y, z));
        quick.beam([over[0]!.x, y + r, over[0]!.z], [over[1]!.x, y + r, over[1]!.z], 0.06, ROPE);
        quick.beam([p.x, p.y + 4.3, p.z], [p.x, y, p.z], 0.06, ROPE);
        // Across from it hangs a hook with whatever is left on it: it goes down as he goes up.
        const foot = lead.sacks[0]!.y + 1.5 - (p.y - lead.y);
        quick.beam([to.x, foot, to.z], [to.x, y, to.z], 0.06, ROPE);
        quick.box([to.x, foot, to.z], [1.5, 0.09, 0.09], TONE.woodLit, 0, [0, 0, 0]);
      }
      for (const bolt of w.bolts) if (bolt.kind === "sack") hangs.at(bolt.x, bolt.y, bolt.z);
      const at = mover("parade");
      floor.at(at.x, at.y, at.z, at.turn);
    },
  };
}
