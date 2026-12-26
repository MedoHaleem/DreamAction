import { C, bush } from "../../../src/ui/campaign/town/kit";
import { blend, cross, FINE_STROKES, hex, LONG_STROKES, type Look, norm, PaintMesh, random, type Rgb, sagging, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim, type Glim } from "../mood";
import { lies, place, STONE } from "./rooftops-house";
import type { Halo } from "./rooftops-sky";

/** What stands, hangs and lies about on the roofs. */

export const TINT = {
  wood: hex("#735037"), plank: hex("#8f6a45"), dark: hex("#4a3426"), steel: hex("#6d86a8"), pale: hex("#a7b9cc"), dish: hex("#9fb0c6"), shade: hex("#61748f"), iron: hex("#39435f"), rope: hex("#b79a68"),
  brick: hex("#824a38"), clay: hex("#9a583c"), cloth: hex("#c8d3df"), rose: hex("#c4574c"), ochre: hex("#d8a43c"), olive: hex("#7f9444"), slate: hex("#5a7db0"), leaf: hex("#3f7d48"), fern: hex("#5f9a45"), night: hex("#1c4038"),
  gold: hex("#ffc85a"), concrete: hex("#7f818b"), rust: hex("#a4583a"),
} as const;

/** Lamps are noted down as they are hung: the light they give, and the rings of paint around them. */
export interface Lights {
  lamps: Glim[];
  halos: Halo[];
}
export interface Yard extends Lights {
  mesh: PaintMesh;
  next: () => number;
}

export const plain = (mesh: PaintMesh, color: Rgb, skin: Look["skin"] = Skin.plain): Look => ({ color, skin, map: FINE_STROKES, id: mesh.freshId() });

// ---------- Lamps ----------

/** A stable lantern: roof, cage, and a flame behind glass. `at` is its hook. */
export function lantern({ mesh, lamps, halos }: Yard, at: Vec3, { size = 1, power = 1.5, radius = 9, halo = 0.62 } = {}): void {
  const iron = plain(mesh, TINT.iron);
  const [x, y, z] = at;
  const s = size;
  mesh.lathe(x, y - 0.12 * s, z, [[0.13 * s, 0], [0.03 * s, 0.09 * s], [0.02 * s, 0.12 * s], [0, 0.12 * s]], iron, 6);
  mesh.lathe(x, y - 0.36 * s, z, [[0, 0], [0.07 * s, 0], [0.095 * s, 0.1 * s], [0.085 * s, 0.24 * s], [0, 0.24 * s]], { color: TINT.gold, glow: 2.6, map: FINE_STROKES, id: mesh.freshId() }, 6);
  mesh.lathe(x, y - 0.42 * s, z, [[0, 0], [0.12 * s, 0], [0.12 * s, 0.05 * s], [0, 0.06 * s]], iron, 6);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    mesh.bar([x + Math.cos(a) * 0.11 * s, y - 0.4 * s, z + Math.sin(a) * 0.11 * s], [x + Math.cos(a) * 0.12 * s, y - 0.1 * s, z + Math.sin(a) * 0.12 * s], 0.009 * s, iron, 3);
  }
  lamps.push(glim(x, y - 0.25, z, "#ffbe62", power, radius));
  if (halo > 0) halos.push({ at: [x, y - 0.25 * s, z], size: halo, color: TINT.gold });
}
/** A post with a bent arm that holds a lantern. */
export function lampPost(yard: Yard, x: number, y: number, z: number, turn = 0, high = 2.7, more: Parameters<typeof lantern>[2] = {}): void {
  const { mesh } = yard;
  const wood = plain(mesh, TINT.dark, Skin.wood);
  mesh.bar([x, y, z], [x, y + high, z], 0.045, wood, 5);
  const [ox, oz] = [Math.sin(turn) * 0.5, Math.cos(turn) * 0.5];
  mesh.bar([x, y + high - 0.08, z], [x + ox, y + high - 0.02, z + oz], 0.03, wood, 4);
  mesh.bar([x, y + high - 0.5, z], [x + ox * 0.7, y + high - 0.06, z + oz * 0.7], 0.022, wood, 4);
  mesh.bar([x + ox, y + high - 0.02, z + oz], [x + ox, y + high - 0.12, z + oz], 0.008, plain(mesh, TINT.iron), 3);
  lantern(yard, [x + ox, y + high - 0.1, z + oz], more);
}
/** Little lamps along a wire. */
export function lampString({ mesh, lamps, halos }: Yard, a: Vec3, b: Vec3, sag: number, count: number, { power = 0.45, radius = 6, halo = 0.22 } = {}): void {
  mesh.wire(sagging(a, b, sag, 10), 0.012, plain(mesh, TINT.iron), 3);
  sagging(a, b, sag, count + 1).slice(1, -1).forEach(([x, y, z], i) => {
    mesh.bar([x, y, z], [x, y - 0.07, z], 0.018, plain(mesh, TINT.iron), 4);
    mesh.lathe(x, y - 0.19, z, [[0, 0], [0.05, 0.04], [0.045, 0.09], [0.016, 0.13]], { color: TINT.gold, glow: 2.8, map: FINE_STROKES, id: mesh.freshId() }, 6);
    if (halo > 0) halos.push({ at: [x, y - 0.13, z], size: halo, color: TINT.gold });
    if (i % 2 === 0) lamps.push(glim(x, y - 0.2, z, "#ffc070", power, radius));
  });
}

// ---------- Wood, rope and cloth ----------

/** A box of boards nailed on a frame, with a brace across each side. */
export function crate(yard: Yard, x: number, y: number, z: number, [w, h, d]: Vec3, turn = 0, tone = TINT.wood): void {
  const { next } = yard;
  const own = new PaintMesh();
  const ids = [own.freshId(), own.freshId(), own.freshId()];
  own.box(0, 0.01, 0, w - 0.05, h - 0.03, d - 0.05, { color: scale(tone, 0.42), id: own.freshId() }, "b");
  const rows = Math.max(2, Math.round(h / 0.2));
  for (let i = 0; i < rows; i++) {
    const [y0, high] = [(i / rows) * h, h / rows - 0.02];
    const look = (): Look => ({ color: scale(tone, 0.8 + next() * 0.4), skin: Skin.wood, id: ids[i % 3]!, map: LONG_STROKES });
    for (const s of [-1, 1]) {
      own.box(0, y0, s * (d / 2 - 0.02), w - 0.02, high, 0.03, look(), "");
      own.box(s * (w / 2 - 0.02), y0, 0, 0.03, high, d - 0.02, look(), "");
    }
  }
  const tops = Math.max(2, Math.round(d / 0.2));
  for (let i = 0; i < tops; i++) own.box(0, h - 0.03, -d / 2 + ((i + 0.5) * d) / tops, w, 0.03, d / tops - 0.015, { color: scale(tone, 0.95 + next() * 0.35), skin: Skin.wood, id: ids[i % 3]!, map: LONG_STROKES }, "");
  const frame: Look = { color: scale(tone, 0.72), skin: Skin.wood, map: FINE_STROKES, id: own.freshId() };
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) own.box(s * (w / 2 - 0.04), 0, q * (d / 2 - 0.04), 0.1, h, 0.1, frame, "b");
    own.bar([-w / 2 + 0.08, 0.05, s * (d / 2 + 0.006)], [w / 2 - 0.08, h - 0.05, s * (d / 2 + 0.006)], 0.034, frame, 4);
    own.bar([s * (w / 2 + 0.006), 0.05, -d / 2 + 0.08], [s * (w / 2 + 0.006), h - 0.05, d / 2 - 0.08], 0.034, frame, 4);
  }
  place(yard.mesh, own, [x, y, z], turn);
}
/** A washing post: rough timber, wedged, with a cross-tree that the ropes run over. */
export function linePost({ mesh, next }: Pick<Yard, "mesh" | "next">, x: number, y: number, z: number, turn = 0, high = 2.4): void {
  const wood = plain(mesh, scale(TINT.wood, 0.85 + next() * 0.2), Skin.wood);
  mesh.lathe(x, y, z, [[0.085, 0], [0.075, high * 0.5], [0.066, high], [0, high + 0.02]], wood, 6);
  const [ox, oz] = [Math.sin(turn) * 0.42, Math.cos(turn) * 0.42];
  mesh.bar([x - ox, y + high - 0.12, z - oz], [x + ox, y + high - 0.12, z + oz], 0.036, wood, 4);
  for (const s of [-1, 1]) mesh.bar([x, y + high - 0.5, z], [x + ox * s * 0.75, y + high - 0.14, z + oz * s * 0.75], 0.022, wood, 4);
  mesh.wire([0, 1, 2, 3, 4, 5, 6].map((i): Vec3 => [x + Math.cos(i * 1.6) * 0.09, y + high - 0.2 + i * 0.016, z + Math.sin(i * 1.6) * 0.09]), 0.013, plain(mesh, TINT.rope), 3);
  // Stones and a bag of sand keep it from going with the wind.
  mesh.turnedBox(x + 0.1, y, z - 0.02, 0.34, 0.12, 0.26, next() * 3, { color: STONE.worn, skin: Skin.stone, map: FINE_STROKES });
}
export function rope({ mesh }: Pick<Yard, "mesh">, a: Vec3, b: Vec3, sag = 0.06, r = 0.016, color: Rgb = TINT.rope): void {
  mesh.wire(sagging(a, b, sag, Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.6))), r, plain(mesh, color), 3);
}
/** A cloth that was dropped: a few flat folds. */
export function rag({ mesh, next }: Yard, x: number, y: number, z: number, size: number, color: Rgb): void {
  const turn = next() * 6;
  for (let i = 0; i < 4; i++) {
    const [a, r] = [turn + i * 1.5 + next(), size * (0.35 + next() * 0.5)];
    const at = (t: number, k: number, up: number): Vec3 => [x + Math.sin(a + t) * r * k, y + up, z + Math.cos(a + t) * r * k];
    const look = plain(mesh, scale(color, 0.75 + next() * 0.45));
    const up: Vec3 = [0, 1, 0];
    mesh.quad(at(-0.7, 1, 0.012 + i * 0.004), at(0, 1.1, 0.012 + i * 0.004), at(0.1, 0.1, 0.05 + i * 0.012), at(-2.6, 0.5, 0.03 + i * 0.004), look, up);
    mesh.quad(at(0, 1.1, 0.012 + i * 0.004), at(0.8, 0.9, 0.012 + i * 0.004), at(1.8, 0.4, 0.03 + i * 0.004), at(0.1, 0.1, 0.05 + i * 0.012), { ...look, color: scale(look.color, 0.8) }, up);
  }
}
/** A cable that lies about in curls, a finger thick. */
export function cable({ mesh, next }: Yard, points: readonly (readonly [number, number])[], y: number, color: Rgb = TINT.iron): void {
  const look = plain(mesh, color);
  const all: Vec3[] = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const [p, a, b, q] = [points[Math.max(0, i - 1)]!, points[i]!, points[i + 1]!, points[Math.min(points.length - 1, i + 2)]!];
    for (let k = 0; k < 6; k++) {
      const t = k / 6;
      const on = (n: 0 | 1): number => 0.5 * (2 * a[n] + (b[n] - p[n]) * t + (2 * p[n] - 5 * a[n] + 4 * b[n] - q[n]) * t * t + (3 * a[n] - p[n] - 3 * b[n] + q[n]) * t ** 3);
      all.push([on(0) + (next() - 0.5) * 0.03, y, on(1) + (next() - 0.5) * 0.03]);
    }
  }
  for (let i = 0; i + 1 < all.length; i++) lies(mesh, all[i]!, all[i + 1]!, 0.032, look, 0.014);
}
export function bucket({ mesh }: Yard, x: number, y: number, z: number, r = 0.2): void {
  mesh.lathe(x, y, z, [[r * 0.72, 0], [r, r * 1.7], [r * 1.08, r * 1.72], [r * 0.94, r * 1.72], [r * 0.7, r * 0.5], [0, r * 0.5]], plain(mesh, TINT.steel), 10);
  mesh.wire(Array.from({ length: 8 }, (_, i): Vec3 => [x + Math.cos((i / 7) * Math.PI) * r, y + r * 1.65 - Math.sin((i / 7) * Math.PI) * r * 0.6, z + Math.sin((i / 7) * Math.PI) * r * 0.9]), 0.01, plain(mesh, TINT.iron), 3);
}
export function bottle({ mesh, next }: Yard, x: number, y: number, z: number, color: Rgb): void {
  const s = 0.85 + next() * 0.4;
  mesh.lathe(x, y, z, [[0.045 * s, 0], [0.05 * s, 0.15 * s], [0.018 * s, 0.21 * s], [0.018 * s, 0.27 * s], [0, 0.28 * s]], plain(mesh, color), 7);
}

/** Low wire on a wooden frame, from the origin along x: what keeps pigeons in keeps others out. */
export function fence(mesh: PaintMesh, long: number, high: number): void {
  const wood = plain(mesh, scale(TINT.plank, 0.95), Skin.wood);
  const wire = plain(mesh, scale(TINT.steel, 0.9));
  const way = Math.sign(long);
  for (let x = 0; x <= Math.abs(long) + 0.01; x += Math.abs(long) / 2) mesh.box(way * Math.min(Math.abs(long) - 0.03, Math.max(0.03, x)), 0, 0, 0.07, high, 0.07, wood, "b");
  for (const y of [0.08, high - 0.07]) mesh.box(long / 2, y, 0, Math.abs(long), 0.06, 0.045, wood, "");
  for (let x = 0.16; x < Math.abs(long) - 0.05; x += 0.16) mesh.bar([way * x, 0.1, 0], [way * x, high - 0.06, 0], 0.007, wire, 3);
  for (const y of [0.32, 0.52]) mesh.bar([0, y, 0], [long, y, 0], 0.007, wire, 3);
}

// ---------- Stone and steel ----------

/** The hut over the stairs. `door` says on which side one comes out; the rules know it as a block. */
export function stairhead(yard: Yard, x: number, z: number, hw: number, hd: number, y: number, tall: number, door: "z1" | "x1" | "x0" | "z0", color: Rgb = TINT.brick): void {
  const { mesh, next } = yard;
  mesh.box(x, y - 0.02, z, hw * 2, tall - 0.2, hd * 2, { color, skin: Skin.brick }, "b");
  const stone: Look = { color: TINT.concrete, skin: Skin.stone, id: mesh.freshId() };
  mesh.box(x, y + tall - 0.24, z, hw * 2 + 0.26, 0.2, hd * 2 + 0.26, stone, "");
  mesh.box(x, y + tall - 0.04, z, hw * 2 + 0.06, 0.05, hd * 2 + 0.06, { ...stone, color: STONE.worn, id: mesh.freshId() }, "");
  mesh.box(x, y - 0.02, z, hw * 2 + 0.06, 0.24, hd * 2 + 0.06, { ...stone, color: STONE.plaster, id: mesh.freshId() }, "b");
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh.box(x + sx * (hw - 0.1), y, z + sz * (hd - 0.1), 0.26, tall - 0.24, 0.26, { ...stone, color: scale(TINT.concrete, 0.9) }, "tb");
  // Everything on the walls is built as if the wall looked to +z, and then turned.
  const face = (side: typeof door, build: (own: PaintMesh, half: number) => void): void => {
    const turn = { z1: 0, x1: Math.PI / 2, z0: Math.PI, x0: -Math.PI / 2 }[side];
    const [half, out] = side[0] === "z" ? [hw, hd] : [hd, hw];
    const own = new PaintMesh();
    build(own, half);
    place(mesh, own, [x + Math.sin(turn) * out, y, z + Math.cos(turn) * out], turn);
  };
  face(door, (own) => {
    own.box(0, 0, 0.02, 1.2, 2.12, 0.1, { color: STONE.worn, skin: Skin.stone }, "bn");
    own.box(0, 0, 0.05, 0.96, 2, 0.1, { color: hex("#3f6f7c"), skin: Skin.wood }, "bn");
    for (const [a, h] of [[0.16, 0.62], [0.9, 0.98]] as const) for (const s of [-0.22, 0.22]) {
      own.box(s, a, 0.1, 0.34, h, 0.02, { color: hex("#2f5562"), skin: Skin.wood }, "bn");
      own.box(s, a + 0.05, 0.115, 0.24, h - 0.1, 0.02, { color: hex("#5b8d95"), skin: Skin.wood }, "bn");
    }
    own.lathe(0.38, 0.98, 0.14, [[0, 0], [0.035, 0.02], [0.035, 0.05], [0, 0.07]], plain(own, C.brass), 6);
    own.box(0, -0.01, 0.2, 1.4, 0.12, 0.42, { color: STONE.worn, skin: Skin.stone }, "b");
    own.box(0, 2.2, 0.14, 1.5, 0.08, 0.4, { color: scale(TINT.steel, 0.8), skin: Skin.plain }, "");
    for (const s of [-0.6, 0.6]) own.bar([s, 2.0, 0.02], [s, 2.2, 0.32], 0.018, plain(own, TINT.iron), 4);
  });
  for (const side of (["z1", "x1", "z0", "x0"] as const).filter((one) => one !== door)) face(side, (own, half) => {
    if (half < 0.9) return;
    const at = (next() - 0.5) * (half - 0.7);
    own.box(at, 1.15, 0.02, 0.86, 0.72, 0.06, { color: STONE.worn, skin: Skin.stone }, "n");
    own.box(at, 1.21, 0.04, 0.72, 0.6, 0.05, { color: STONE.dark }, "n");
    for (let i = 0; i < 5; i++) own.box(at, 1.24 + i * 0.115, 0.085, 0.7, 0.07, 0.03, { color: scale(TINT.pale, 0.75 + (i % 2) * 0.15), map: FINE_STROKES }, "");
    own.box(at, 1.08, 0.06, 1, 0.08, 0.16, { color: TINT.concrete, skin: Skin.stone }, "");
    own.bar([half - 0.3, 0.05, 0.06], [half - 0.3, tall - 0.3, 0.06], 0.045, plain(own, scale(TINT.steel, 0.8)), 6);
    for (const up of [0.5, 1.5]) own.box(half - 0.3, up, 0.05, 0.15, 0.06, 0.14, plain(own, TINT.iron), "");
  });
}
/** Bricks in courses over the four sides of a block, each laid on its own; under them lies mortar. They have chance and paint ids of their own. */
export function bricked(mesh: PaintMesh, x: number, z: number, hw: number, hd: number, y0: number, y1: number, tone: Rgb, seed: number): void {
  const next = random(seed);
  const rows = Math.round((y1 - y0) / 0.115);
  const each = (y1 - y0) / rows;
  for (const [side, [nx, nz]] of ([[0, 1], [1, 0], [0, -1], [-1, 0]] as const).entries()) {
    const [half, out] = nx ? [hd, hw] : [hw, hd];
    const count = Math.max(2, Math.round((half * 2) / 0.3));
    const long = (half * 2) / count;
    const at = (u: number, y: number, more: number): Vec3 => [x + nx * (out + more) + nz * u, y, z + nz * (out + more) - nx * u];
    for (let row = 0; row < rows; row++) {
      const soot = 1 - 0.34 * (row / rows) ** 2;
      for (let i = 0; i <= count; i++) {
        const [a, b] = [Math.max(-half, -half + (i - (row % 2) * 0.5) * long), Math.min(half, -half + (i + 1 - (row % 2) * 0.5) * long)];
        const [kind, light, proud] = [next(), next(), next()];
        if (b - a < 0.05 || kind < 0.025) continue;
        const color = scale(blend(tone, kind > 0.9 ? STONE.plaster : kind > 0.7 ? TINT.dark : TINT.clay, kind > 0.7 ? 0.45 : light * 0.5), (0.78 + light * 0.5) * soot);
        const [low, high, d] = [y0 + row * each + 0.01, y0 + (row + 1) * each - 0.008, 0.012 + proud * 0.016];
        const look: Look = { color, map: FINE_STROKES, id: 1 + ((row * 37 + i * 89 + side * 53) % 253) };
        const [u0, u1] = [a + 0.008, b - 0.008];
        mesh.quad(at(u0, low, d), at(u1, low, d), at(u1, high, d), at(u0, high, d), look, [nx, 0, nz]);
        // Only those that stand out far enough catch light on top.
        if (proud > 0.4) mesh.quad(at(u0, high, d), at(u1, high, d), at(u1, high, 0), at(u0, high, 0), { ...look, color: scale(color, 1.35) }, [0, 1, 0]);
      }
    }
  }
}
/** A stack of flues with a stepped head and clay pots, black from its own smoke. */
export function chimney({ mesh, next }: Yard, x: number, z: number, hw: number, hd: number, y: number, tall: number): void {
  const brick: Look = { color: scale(TINT.brick, 0.9 + next() * 0.15), skin: Skin.brick, id: mesh.freshId() };
  mesh.box(x, y - 0.02, z, hw * 2, tall - 0.24, hd * 2, { ...brick, color: scale(blend(TINT.brick, STONE.plaster, 0.6), 0.6), skin: Skin.plaster }, "b");
  bricked(mesh, x, z, hw, hd, y + 0.3, y + tall - 0.62, brick.color, Math.round(x * 31 + z * 7) + 500);
  mesh.box(x, y - 0.02, z, hw * 2 + 0.1, 0.32, hd * 2 + 0.1, { color: STONE.plaster, skin: Skin.stone }, "b");
  for (const [up, wide, high] of [[tall - 0.62, 0.09, 0.1], [tall - 0.5, 0.17, 0.12], [tall - 0.36, 0.28, 0.16]] as const) mesh.box(x, y + up, z, hw * 2 + wide, high, hd * 2 + wide, { ...brick, color: scale(brick.color, 0.72 + wide), id: mesh.freshId() }, "");
  mesh.box(x, y + tall - 0.2, z, hw * 2 + 0.34, 0.14, hd * 2 + 0.34, { color: TINT.concrete, skin: Skin.stone }, "");
  const pots = hw > 0.8 ? 3 : 2;
  const long = hw > hd;
  for (let i = 0; i < pots; i++) {
    const at = ((i + 0.5) / pots - 0.5) * (long ? hw : hd) * 2 * 0.86;
    const h = 0.34 + next() * 0.3;
    mesh.lathe(x + (long ? at : 0), y + tall - 0.07, z + (long ? 0 : at), [[0.19, 0], [0.16, 0.08], [0.13, h - 0.08], [0.17, h - 0.05], [0.17, h], [0.11, h], [0.1, h - 0.2], [0, h - 0.2]], plain(mesh, scale(TINT.clay, 0.8 + next() * 0.3)), 9);
  }
}
/** A ribbed tank on a low wall of its own, with a ladder, a tap and rust under the hoops. */
export function tank({ mesh, next }: Yard, x: number, z: number, r: number, y: number, tall: number, color: Rgb = TINT.steel): void {
  mesh.lathe(x, y - 0.02, z, [[r * 0.98, 0], [r * 0.98, 0.42], [0, 0.42]], { color: TINT.concrete, skin: Skin.stone, map: FINE_STROKES }, 14);
  const body = tall - 0.42 - 0.42;
  const profile: [number, number][] = [[r * 0.9, 0], [r * 0.9, 0.04]];
  for (let i = 0; i < 5; i++) {
    const at = 0.06 + (i / 5) * (body - 0.1);
    profile.push([r * 0.92, at], [r, at + 0.05], [r, at + 0.12], [r * 0.92, at + 0.17]);
  }
  const look: Look = { color, map: FINE_STROKES, id: mesh.freshId() };
  mesh.lathe(x, y + 0.42, z, profile, look, 16);
  mesh.lathe(x, y + 0.42 + body - 0.08, z, [[r * 0.94, 0], [r * 0.97, 0.05], [r * 0.7, 0.26], [r * 0.3, 0.36], [r * 0.3, 0.44], [0, 0.46]], { ...look, color: scale(color, 1.2), id: mesh.freshId() }, 16);
  const iron = plain(mesh, TINT.iron);
  const a = 2.2;
  for (const s of [-0.18, 0.18]) mesh.bar([x + Math.cos(a) * (r + 0.09) - Math.sin(a) * s, y, z + Math.sin(a) * (r + 0.09) + Math.cos(a) * s], [x + Math.cos(a) * (r + 0.09) - Math.sin(a) * s, y + tall - 0.3, z + Math.sin(a) * (r + 0.09) + Math.cos(a) * s], 0.02, iron, 4);
  for (let up = 0.3; up < tall - 0.3; up += 0.3) mesh.bar([x + Math.cos(a) * (r + 0.09) - Math.sin(a) * 0.18, y + up, z + Math.sin(a) * (r + 0.09) + Math.cos(a) * 0.18], [x + Math.cos(a) * (r + 0.09) + Math.sin(a) * 0.18, y + up, z + Math.sin(a) * (r + 0.09) - Math.cos(a) * 0.18], 0.014, iron, 3);
  mesh.wire([[x - r * 0.7, y + 0.6, z - r * 0.8], [x - r * 0.8, y + 0.5, z - r * 0.95], [x - r * 0.8, y + 0.05, z - r * 0.95]], 0.035, plain(mesh, TINT.rust), 5);
  for (let i = 0; i < 7; i++) {
    const t = next() * 6.28;
    const [c, s, up, long] = [Math.cos(t), Math.sin(t), y + 0.55 + next() * (body - 0.6), 0.2 + next() * 0.35];
    const at = (side: number, v: number): Vec3 => [x + c * r * 1.004 - s * side, v, z + s * r * 1.004 + c * side];
    mesh.quad(at(0.05, up), at(-0.05, up), at(-0.03, up + long), at(0.03, up + long), plain(mesh, blend(color, TINT.rust, 0.7)), [c, 0, s]);
  }
}
/** Every dish listens to the same far place, over his right shoulder, so that he sees into them. */
const LISTENS = -2.35;
/** A dish that listens to something far away. `turn` and `up` say where to. */
export function dish({ mesh }: Pick<Yard, "mesh">, x: number, y: number, z: number, r: number, { turn = LISTENS, up = 0.55, high = r * 1.1, color = TINT.dish }: { turn?: number; up?: number; high?: number; color?: Rgb } = {}): void {
  const axis: Vec3 = [Math.sin(turn) * Math.cos(up), Math.sin(up), Math.cos(turn) * Math.cos(up)];
  const u = norm(cross([0, 1, 0], axis));
  const v = cross(axis, u);
  const o: Vec3 = [x, y + high, z];
  const on = (a: number, k: number, deep: number): Vec3 => [0, 1, 2].map((i) => o[i]! + (u[i]! * Math.cos(a) + v[i]! * Math.sin(a)) * r * k + axis[i]! * deep) as unknown as Vec3;
  const [front, back]: Look[] = [{ color, map: FINE_STROKES, id: mesh.freshId() }, { color: scale(TINT.shade, 0.7), map: FINE_STROKES, id: mesh.freshId() }];
  const n = 14;
  const cup = (k: number): number => k * k * r * 0.24;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    for (const [p, q, tone] of [[0, 0.4, 0.78], [0.4, 0.74, 0.95], [0.74, 1, 1.16]] as const) {
      const look = { ...front!, color: scale(color, tone * (0.86 + 0.24 * Math.max(0, Math.sin(a - 0.6)))) };
      mesh.quad(on(a, p, cup(p)), on(a, q, cup(q)), on(b, q, cup(q)), on(b, p, cup(p)), look);
      mesh.quad(on(b, p, cup(p) - 0.02), on(b, q, cup(q) - 0.02), on(a, q, cup(q) - 0.02), on(a, p, cup(p) - 0.02), back!);
    }
    mesh.quad(on(a, 1, cup(1) - 0.03), on(a, 1.04, cup(1)), on(b, 1.04, cup(1)), on(b, 1, cup(1) - 0.03), back!);
    mesh.quad(on(a, 1.04, cup(1)), on(a, 1, cup(1) + 0.015), on(b, 1, cup(1) + 0.015), on(b, 1.04, cup(1)), { ...front!, color: scale(color, 1.35) });
  }
  const iron = plain(mesh, TINT.iron);
  const eye = on(0, 0, r * 0.95);
  mesh.bar(on(-Math.PI / 2, 0.92, cup(0.92)), eye, r * 0.03, iron, 4);
  mesh.bar(on(Math.PI / 6, 0.92, cup(0.92)), eye, r * 0.018, iron, 3);
  mesh.bar(on((Math.PI * 5) / 6, 0.92, cup(0.92)), eye, r * 0.018, iron, 3);
  mesh.bar(eye, on(0, 0, r * 0.72), r * 0.075, plain(mesh, scale(color, 1.2)), 6);
  // A yoke behind, on a leg that spreads into three.
  const neck: Vec3 = [o[0] - axis[0] * r * 0.2, o[1] - axis[1] * r * 0.2 - 0.02, o[2] - axis[2] * r * 0.2];
  mesh.bar(neck, on(0, 0, -0.01), r * 0.09, iron, 6);
  mesh.bar(neck, [neck[0], y + high * 0.42, neck[2]], r * 0.055, iron, 6);
  for (let i = 0; i < 3; i++) {
    const a = turn + Math.PI + (i / 3) * Math.PI * 2;
    mesh.bar([neck[0], y + high * 0.45, neck[2]], [neck[0] + Math.sin(a) * r * 0.42, y, neck[2] + Math.cos(a) * r * 0.42], r * 0.035, iron, 4);
  }
}
/** An aerial of many ribs on a stayed mast. */
export function aerial({ mesh }: Pick<Yard, "mesh">, x: number, y: number, z: number, high: number, turn = 0.6, arms = 2): void {
  const look = plain(mesh, scale(TINT.iron, 1.25));
  mesh.bar([x, y, z], [x, y + high, z], 0.035, look, 5);
  for (let k = 0; k < arms; k++) {
    const [up, a, long] = [y + high - 0.15 - k * 0.62, turn + k * 1.1, 1.1 - k * 0.25];
    const [dx, dz] = [Math.sin(a), Math.cos(a)];
    mesh.bar([x - dx * long, up - 0.12, z - dz * long], [x + dx * long, up + 0.12, z + dz * long], 0.022, look, 4);
    for (let i = 0; i < 7; i++) {
      const [at, half] = [-1 + (i / 6) * 2, 0.5 - i * 0.045];
      const [px, py, pz] = [x + dx * long * at, up + 0.12 * at, z + dz * long * at];
      mesh.bar([px - dz * half, py, pz + dx * half], [px + dz * half, py, pz - dx * half], 0.013, look, 3);
    }
  }
  for (let i = 0; i < 3; i++) {
    const a = i * 2.09 + 0.3;
    mesh.bar([x, y + high * 0.62, z], [x + Math.sin(a) * high * 0.22, y, z + Math.cos(a) * high * 0.22], 0.009, look, 3);
  }
}

// ---------- What grows ----------

export function pot({ mesh, next }: Yard, x: number, y: number, z: number, r: number): number {
  const h = r * 1.7;
  mesh.lathe(x, y, z, [[r * 0.68, 0], [r * 0.95, h * 0.8], [r * 1.1, h * 0.82], [r * 1.1, h], [r * 0.9, h], [r * 0.85, h * 0.86], [0, h * 0.86]], plain(mesh, scale(TINT.clay, 0.75 + next() * 0.45)), 9);
  return y + h * 0.88;
}
/** Long bent leaves out of one root. */
export function fern({ mesh, next }: Yard, x: number, y: number, z: number, size: number, leaves = 13): void {
  const ids = [mesh.freshId(), mesh.freshId(), mesh.freshId()];
  for (let i = 0; i < leaves; i++) {
    const a = (i / leaves) * Math.PI * 2 + next() * 0.5;
    const [long, rise, wide] = [size * (0.7 + next() * 0.55), size * (0.55 + next() * 0.55), size * (0.075 + next() * 0.05)];
    const [dx, dz] = [Math.sin(a), Math.cos(a)];
    const color = blend(blend(TINT.night, TINT.leaf, 0.4 + next() * 0.6), TINT.fern, next() * 0.75);
    const at = (t: number, side: number): Vec3 => {
      const w = wide * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) * side;
      return [x + dx * long * t + dz * w, y + rise * (1.9 * t - 1.75 * t * t) - Math.abs(side) * 0.02, z + dz * long * t - dx * w];
    };
    for (let k = 0; k < 4; k++) {
      const [p, q] = [k / 4, (k + 1) / 4];
      const look: Look = { color: scale(color, 0.8 + 0.4 * q), id: ids[i % 3]!, map: FINE_STROKES, sway: ([, up]) => Math.max(0, up - y) * 0.06 };
      mesh.twoSided(at(p, 0), at(q, 0), at(q, 1), at(p, 1), look);
      mesh.twoSided(at(q, 0), at(p, 0), at(p, -1), at(q, -1), { ...look, color: scale(look.color, 0.78) });
    }
  }
}
export function shrub({ mesh, next }: Yard, x: number, y: number, z: number, r: number, dabs = 46): void {
  mesh.lathe(x, y, z, [[r * 0.5, 0], [r * 0.72, r * 0.5], [r * 0.6, r * 1.1], [0, r * 1.4]], plain(mesh, scale(TINT.night, 1.1)), 7);
  bush(mesh, [x, y + r * 0.75, z], r, dabs, next, 0.9);
}
/** Green that has grown over an edge and hangs down the wall: `out` is away from the wall, `along` runs beside it. */
export function creeper({ mesh, next }: Yard, from: Vec3, to: Vec3, out: readonly [number, number], long: number): void {
  const wide = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const [ax, az] = [(to[0] - from[0]) / wide, (to[2] - from[2]) / wide];
  const ids = [mesh.freshId(), mesh.freshId(), mesh.freshId(), mesh.freshId()];
  const n: Vec3 = norm([out[0], 0.45, out[1]]);
  for (let s = 0; s < wide; s += 0.24) {
    const drop = long * (0.25 + 0.75 * next()) * (0.55 + 0.45 * Math.sin(s * 1.9 + from[0]));
    for (let d = -0.15; d < drop; d += 0.2) {
      const [u, off, size] = [s + (next() - 0.5) * 0.34, 0.06 + next() * 0.16 + (d < 0.1 ? 0.08 : 0), 0.13 + next() * 0.13];
      const p: Vec3 = [from[0] + ax * u + out[0] * off, from[1] - d + (next() - 0.5) * 0.1, from[2] + az * u + out[1] * off];
      const lean = (next() - 0.5) * 0.9;
      const color = scale(blend(TINT.night, next() > 0.7 ? TINT.fern : TINT.leaf, 0.25 + 0.75 * next()), 1.05 - (d / long) * 0.25);
      const at = (a: number, b: number): Vec3 => [p[0] + ax * size * (a + lean * b), p[1] + b * size * 1.25, p[2] + az * size * (a + lean * b)];
      const look: Look = { color, id: ids[Math.floor(next() * 4)]!, map: FINE_STROKES, sway: () => d * 0.03 };
      const flip = ax * out[1] - az * out[0] > 0;
      const face: [Vec3, Vec3, Vec3, Vec3] = [at(0, -1), at(0.62, -0.1), at(0, 0.8), at(-0.62, -0.1)];
      mesh.quad(...(flip ? face : (face.slice().reverse() as typeof face)), look, n);
    }
  }
}

// ---------- What was never finished ----------

/** Bent steel that waits for a floor that never came. */
export function rebar({ mesh, next }: Pick<Yard, "mesh" | "next">, x: number, y: number, z: number, half: number, high: number, count = 4): void {
  const rust = plain(mesh, TINT.rust);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.78;
    const [px, pz, h] = [x + Math.cos(a) * half, z + Math.sin(a) * half, high * (0.6 + next() * 0.6)];
    const lean = (): number => (next() - 0.5) * 0.3 * high;
    mesh.wire([[px, y - 0.1, pz], [px + lean() * 0.2, y + h * 0.55, pz + lean() * 0.2], [px + lean(), y + h, pz + lean()]], 0.017, rust, 3);
  }
}
/** A column of poured concrete, with the marks of its boards, chipped where something struck it. */
export function column(yard: Yard, x: number, z: number, half: number, low: number, high: number): void {
  const { mesh, next } = yard;
  const look: Look = { color: scale(TINT.concrete, 0.92 + next() * 0.16), skin: Skin.stone, id: mesh.freshId() };
  mesh.box(x, low, z, half * 2, high - low, half * 2, look, "");
  for (let y = low + 0.7; y < high - 0.2; y += 0.75) mesh.box(x, y, z, half * 2 + 0.018, 0.035, half * 2 + 0.018, { color: scale(look.color, 0.68), map: FINE_STROKES, id: 77 }, "tb");
  for (let i = 0; i < 3; i++) {
    const [sx, sz, y, h] = [next() > 0.5 ? 1 : -1, next() > 0.5 ? 1 : -1, high - 4 + next() * 3.4, 0.2 + next() * 0.4];
    mesh.box(x + sx * half, y, z + sz * half, 0.13, h, 0.13, { color: scale(TINT.concrete, 0.55), map: FINE_STROKES }, "");
    mesh.bar([x + sx * (half + 0.01), y - 0.06, z + sz * (half + 0.01)], [x + sx * (half + 0.01), y + h + 0.06, z + sz * (half + 0.01)], 0.02, plain(mesh, TINT.rust), 4);
  }
  rebar(yard, x, high, z, half * 0.62, 1.1);
  // Each lift was cast between boards, and every board has left its own grain and colour; under the holes of the ties run rusty tears.
  const own = random(Math.round(Math.abs(x * 47 + z * 29)) + 5);
  const top = high - 0.02;
  for (let y = low + 0.735; y < top - 0.1; y += 0.75) {
    if (y < high - 7.5) continue;
    const end = Math.min(top, y + 0.715);
    for (const [cx, cz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      // Along the face, to the right of whoever looks at it.
      const at = (u: number, up: number, out: number): Vec3 => [x + cx * (half + out) + cz * u, up, z + cz * (half + out) - cx * u];
      const cell = (u0: number, u1: number, y0: number, y1: number, out: number, one: Look): void => mesh.quad(at(u0, y0, out), at(u1, y0, out), at(u1, y1, out), at(u0, y1, out), one, [cx, 0, cz]);
      for (let k = 0; k < 4; k++) {
        const [u0, u1] = [-half + (k * half) / 2 + 0.006, -half + ((k + 1) * half) / 2 - 0.006];
        const tone = blend(TINT.concrete, own() < 0.5 ? hex("#646c86") : hex("#94836f"), own() * 0.5);
        cell(u0, u1, y + 0.035, end, 0.004, { color: scale(tone, 0.76 + own() * 0.36), skin: Skin.wood, map: LONG_STROKES, id: 1 + Math.floor(own() * 252) });
      }
      for (const u of [-0.5, 0.5]) {
        cell(u * half - 0.022, u * half + 0.022, y + 0.34, y + 0.384, 0.008, { color: scale(TINT.concrete, 0.3), map: FINE_STROKES, id: 71 });
        if (own() < 0.4) cell(u * half - 0.011, u * half + 0.013, y + 0.34 - 0.1 - own() * 0.18, y + 0.34, 0.007, { color: hex("#574238"), map: FINE_STROKES, id: 73 });
      }
    }
  }
}
/** Scaffold: poles, ledgers and a few boards. */
export function scaffold({ mesh, next }: Yard, x0: number, x1: number, z: number, deep: number, low: number, high: number): void {
  const pole = plain(mesh, scale(TINT.steel, 0.75));
  const bays = Math.max(1, Math.round((x1 - x0) / 2.2));
  for (let i = 0; i <= bays; i++) for (const s of [0, 1]) {
    const x = x0 + ((x1 - x0) * i) / bays;
    mesh.bar([x, low, z + s * deep], [x, high + next() * 0.8, z + s * deep], 0.035, pole, 5);
  }
  for (let y = low + 1.6; y < high; y += 1.9) {
    for (const s of [0, 1]) mesh.bar([x0 - 0.3, y, z + s * deep], [x1 + 0.3, y, z + s * deep], 0.028, pole, 4);
    for (let i = 0; i <= bays; i++) mesh.bar([x0 + ((x1 - x0) * i) / bays, y, z - 0.15], [x0 + ((x1 - x0) * i) / bays, y, z + deep + 0.15], 0.028, pole, 4);
    for (let k = 0; k < 3; k++) if (next() > 0.2) mesh.box((x0 + x1) / 2 + (next() - 0.5) * 0.6, y + 0.03, z + (deep * (k + 0.5)) / 3, x1 - x0 + 0.2, 0.05, deep / 3 - 0.04, { color: scale(TINT.plank, 0.75 + next() * 0.4), skin: Skin.wood, map: LONG_STROKES }, "");
    for (let i = 0; i < bays; i++) if (next() > 0.45) mesh.bar([x0 + ((x1 - x0) * i) / bays, y - 1.6, z], [x0 + ((x1 - x0) * (i + 1)) / bays, y, z], 0.022, pole, 4);
  }
}
export function sacks({ mesh, next }: Yard, x: number, y: number, z: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const [row, at] = [Math.floor(i / 3), i % 3];
    const tone = scale(blend(TINT.cloth, TINT.rope, 0.5), 0.75 + next() * 0.3);
    mesh.turnedBox(x + (at - 1) * 0.5 + (row % 2) * 0.22, y + row * 0.17, z + (next() - 0.5) * 0.1, 0.48, 0.17, 0.72, (next() - 0.5) * 0.3, { color: tone, skin: Skin.plaster, map: FINE_STROKES });
  }
}
export function bricks({ mesh, next }: Yard, x: number, y: number, z: number, turn = 0): void {
  const own = new PaintMesh();
  for (let row = 0; row < 4; row++) for (let i = 0; i < 5 - (row > 2 ? 2 : 0); i++) for (let k = 0; k < 2; k++) {
    own.box(-0.52 + i * 0.26 + next() * 0.02, row * 0.1, -0.13 + k * 0.26, 0.24, 0.095, 0.24, { color: scale(TINT.brick, 0.75 + next() * 0.5), map: FINE_STROKES }, "b");
  }
  place(mesh, own, [x, y, z], turn);
}
