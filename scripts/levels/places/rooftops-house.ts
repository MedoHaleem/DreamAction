import { type Edges } from "../../../src/levels/places/rooftops";
import type { Wall } from "../../../src/levels/world";
import { building } from "../../../src/ui/campaign/town/buildings";
import { details } from "../../../src/ui/campaign/town/details";
import { C, type TownScene, WALLS } from "../../../src/ui/campaign/town/kit";
import { type Building, FLOOR, SHOP_FLOOR } from "../../../src/ui/campaign/town/layout";
import { blend, FINE_STROKES, hex, type Look, PaintMesh, random, type Rgb, scale, Skin, STRIDE, type Vec3 } from "../../../src/ui/campaign/town/mesh";

/**
 * The houses under the roofs. They are built as the town builds its own, then torn off above the shops: what hangs in
 * the air ends in broken brick. On top of them lies what the rules know: floors, and parapets to the centimetre.
 */

export const STONE = { roof: hex("#62626e"), worn: hex("#7f7d84"), tar: hex("#41435a"), coping: hex("#94959e"), plaster: hex("#7f7f92"), dark: hex("#232a48") } as const;

/** Rounds have no table in a level: whatever is round gets fine strokes instead. */
export function settle(mesh: PaintMesh): PaintMesh {
  const { data } = mesh;
  for (let at = 10; at < data.length; at += STRIDE) if (data[at]! > 0 && data[at]! < 200) data[at] = FINE_STROKES;
  return mesh;
}
/** Takes over a piece that was built around its own origin, turned and moved. */
export function place(mesh: PaintMesh, piece: PaintMesh, [x, y, z]: Vec3, turn = 0, size = 1): void {
  const [c, s] = [Math.cos(turn) * size, Math.sin(turn) * size];
  const { data } = piece;
  for (let at = 0; at < data.length; at += STRIDE) {
    const [px, py, pz, nx, ny, nz] = data.slice(at, at + 6) as [number, number, number, number, number, number];
    mesh.data.push(x + px * c + pz * s, y + py * size, z - px * s + pz * c, (nx * c + nz * s) / size, ny, (nz * c - nx * s) / size, ...data.slice(at + 6, at + STRIDE));
  }
}

/** Keeps what lies above a height, and lifts it: triangles that cross it are cut. */
function tornOff(from: PaintMesh, to: PaintMesh, low: number, high: number, lift: number): void {
  const { data } = from;
  for (let at = 0; at < data.length; at += STRIDE * 3) {
    const corners = [0, 1, 2].map((i) => data.slice(at + i * STRIDE, at + (i + 1) * STRIDE));
    if (corners.some((one) => one[1]! > high)) continue;
    const cut: number[][] = [];
    corners.forEach((one, i) => {
      const next = corners[(i + 1) % 3]!;
      const [a, b] = [one[1]! - low, next[1]! - low];
      if (a >= 0) cut.push(one);
      if (a >= 0 !== b >= 0) cut.push(one.map((v, k) => (k < 9 || k === 13 ? v + (next[k]! - v) * (a / (a - b)) : v)));
    });
    for (let i = 1; i + 1 < cut.length; i++) {
      for (const one of [cut[0]!, cut[i]!, cut[i + 1]!]) {
        to.data.push(...one);
        to.data[to.data.length - STRIDE + 1]! += lift;
      }
    }
  }
}

export interface House {
  floors: number;
  seed: number;
  wall?: Building["wall"];
  front?: Building["front"];
  sides?: Building["sides"];
  /** How far down the broken brick hangs at most. */
  ragged?: number;
}
/** A house whose roof is `edges`; its walls end a hand's breadth inside them. */
export function house(mesh: PaintMesh, edges: Edges, { floors, seed, wall = "redbrick", front = "north", sides = ["east", "west"], ragged = 2.6 }: House): number {
  const inset = 0.12;
  const b: Building = { id: `roofs-${seed}`, x: [edges.x0 + inset, edges.x1 - inset], z: [edges.z0 + inset, edges.z1 - inset], floors: floors + 1, wall, front, sides, shops: [], seed };
  const own = new PaintMesh([[0, 0, 0, 0]], { next: seed * 31 });
  const scene: TownScene = { mesh: own, far: { groups: [], last: { z: 0, y: 0 } }, loose: [], signs: [], halos: [], pillars: [], houses: [] };
  building(scene, b);
  details(scene, scene.houses[0]!);
  settle(own);
  const top = SHOP_FLOOR + FLOOR * floors;
  // Rooms behind lit windows know the height of their floors, so a house moves by whole storeys only.
  const lift = Math.floor((edges.y - 0.32 - top) / FLOOR + 1e-6) * FLOOR;
  tornOff(own, mesh, SHOP_FLOOR - 0.12, top + 0.1, lift);
  attic(mesh, b, top + lift, edges.y, WALLS[wall]);
  brokenEdge(mesh, b, SHOP_FLOOR - 0.12 + lift, WALLS[wall], random(seed * 7 + 3), ragged);
  return SHOP_FLOOR - 0.12 + lift;
}

/** What fills the wall between the top storey and the roof, with a cornice under the parapet. */
function attic(mesh: PaintMesh, { x: [x0, x1], z: [z0, z1] }: Building, from: number, to: number, wall: { color: Rgb; skin: Look["skin"] }): void {
  const [cx, cz, w, d] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0];
  const beam: Look = { color: scale(C.concrete, 1.1), skin: Skin.stone, id: mesh.freshId() };
  mesh.box(cx, from, cz, w, to - 0.3 - from, d, { ...wall, id: mesh.freshId() }, "tb");
  mesh.box(cx, to - 0.3, cz, w + 0.18, 0.29, d + 0.18, beam, "t");
  if (to - from < 1.2) return;
  mesh.box(cx, from, cz, w + 0.08, 0.18, d + 0.08, { ...beam, id: mesh.freshId() }, "");
  // Round holes in the brick let the heat out under the roof.
  const y = from + (to - from) / 2 - 0.05;
  const [dark, rim]: Look[] = [{ color: STONE.dark, id: mesh.freshId(), map: FINE_STROKES }, { color: scale(C.trim, 0.9), id: mesh.freshId(), map: FINE_STROKES, skin: Skin.stone }];
  const hole = (at: (a: number, up: number) => Vec3, n: Vec3): void => {
    for (let i = 0; i < 10; i++) {
      const [p, q] = [(i / 10) * Math.PI * 2, ((i + 1) / 10) * Math.PI * 2];
      const on = (t: number, r: number): Vec3 => at(Math.cos(t) * r, Math.sin(t) * r);
      mesh.quad(on(p, 0), on(p, 0.2), on(q, 0.2), on(q, 0), dark!, n);
      mesh.quad(on(p, 0.2), on(p, 0.29), on(q, 0.29), on(q, 0.2), rim!, n);
    }
  };
  courses(mesh, [x0, x1, z0, z1], from + 0.18, to - 0.3, y, wall.color);
  for (let u = x0 + 1.4; u < x1 - 1; u += 2.9) hole((a, up) => [u - a, y + up, z0 - 0.015], [0, 0, -1]);
  for (let u = z0 + 1.4; u < z1 - 1; u += 2.9) {
    hole((a, up) => [x1 + 0.015, y + up, u - a], [1, 0, 0]);
    hole((a, up) => [x0 - 0.015, y + up, u + a], [-1, 0, 0]);
  }
}

/** Bricks in bond on all four sides of a wall, a row of headers on end above and below, and a ring of them around every hole; soot hangs under the holes. */
function courses(mesh: PaintMesh, [x0, x1, z0, z1]: readonly [number, number, number, number], low: number, high: number, middle: number, tone: Rgb): void {
  const next = random(Math.round(Math.abs(x0 * 7 + z1 * 13 + low * 29)) + 3);
  const kinds = [tone, blend(tone, hex("#8a5a44"), 0.5), blend(tone, hex("#4c4660"), 0.5), blend(tone, hex("#a07a68"), 0.4)] as const;
  const look = (k: number, light: number, id: number): Look => ({ color: scale(kinds[k]!, light), map: FINE_STROKES, id: 1 + (id % 253) });
  const sides = [
    { long: x1 - x0, at: (u: number, up: number, out: number): Vec3 => [x1 - u, up, z0 - out], n: [0, 0, -1] as Vec3, first: (k: number) => x1 - (x0 + 1.4 + k * 2.9) },
    { long: x1 - x0, at: (u: number, up: number, out: number): Vec3 => [x0 + u, up, z1 + out], n: [0, 0, 1] as Vec3, first: () => -9 },
    { long: z1 - z0, at: (u: number, up: number, out: number): Vec3 => [x1 + out, up, z1 - u], n: [1, 0, 0] as Vec3, first: (k: number) => z1 - (z0 + 1.4 + k * 2.9) },
    { long: z1 - z0, at: (u: number, up: number, out: number): Vec3 => [x0 - out, up, z0 + u], n: [-1, 0, 0] as Vec3, first: (k: number) => 1.4 + k * 2.9 },
  ] as const;
  sides.forEach(({ long, at, n, first }, side) => {
    const holes = Array.from({ length: Math.ceil(long / 2.9) + 1 }, (_, k) => first(k)).filter((u) => u > 0.99 && u < long - 0.99);
    const put = (a: number, b: number, p: number, q: number, out: number, one: Look): void => mesh.quad(at(a, p, out), at(b, p, out), at(b, q, out), at(a, q, out), one, n);
    // The joints are what shows between them.
    put(0, long, low, high, 0.004, { color: scale(blend(tone, hex("#3b3550"), 0.6), 0.6), skin: Skin.plaster, id: 233 });
    const ends = Math.round(long / 0.17);
    for (const [p, q] of [[low + 0.01, low + 0.25], [high - 0.25, high - 0.01]] as const) for (let i = 0; i < ends; i++) put((i * long) / ends + 0.008, ((i + 1) * long) / ends - 0.008, p, q, 0.022, look(Math.floor(next() * 4), 0.88 + next() * 0.3, i * 37 + side * 53));
    const rows = Math.max(1, Math.round((high - low - 0.54) / 0.17));
    const each = (high - low - 0.54) / rows;
    const count = Math.max(2, Math.round(long / 0.46));
    const wide = long / count;
    for (let row = 0; row < rows; row++) for (let i = 0; i <= count; i++) {
      const [a, b] = [Math.max(0, (i - (row % 2) * 0.5) * wide), Math.min(long, (i + 1 - (row % 2) * 0.5) * wide)];
      const [p, q] = [low + 0.27 + row * each, low + 0.27 + (row + 1) * each];
      const near = holes.reduce((best, u) => Math.min(best, Math.hypot(Math.max(0, a - u, u - b), Math.max(0, p - middle, middle - q))), 9);
      if (b - a < 0.05 || near < 0.3) continue;
      const soot = holes.some((u) => Math.abs((a + b) / 2 - u) < 0.34 && q < middle) ? 0.62 : 1;
      put(a + 0.009, b - 0.009, p + 0.009, q - 0.009, 0.012, look(next() < 0.5 ? 0 : 1 + Math.floor(next() * 3), (0.78 + next() * 0.42) * soot, row * 37 + i * 89 + side * 53));
    }
    for (const u of holes) for (let k = 0; k < 14; k++) {
      const [s, t] = [((k + 0.08) / 14) * Math.PI * 2, ((k + 0.92) / 14) * Math.PI * 2];
      const on = (a: number, r: number): Vec3 => at(u + Math.sin(a) * r, middle + Math.cos(a) * r, 0.02);
      mesh.quad(on(t, 0.29), on(t, 0.45), on(s, 0.45), on(s, 0.29), look(k % 2 ? 1 : 3, 0.9 + next() * 0.3, k * 61 + side), n);
    }
  });
}

/** Broken off below: steps of brick, the end of a floor, bent steel and a pipe that leads nowhere. */
export function brokenEdge(mesh: PaintMesh, { x: [x0, x1], z: [z0, z1] }: Pick<Building, "x" | "z">, y: number, wall: { color: Rgb; skin: Look["skin"] }, next: () => number, deep: number): void {
  const thick = 0.32;
  const looks = [1, 0.82, 1.14].map((k): Look => ({ color: scale(wall.color, k), skin: wall.skin, id: mesh.freshId() }));
  const slab: Look = { color: scale(C.concrete, 0.9), skin: Skin.stone, id: mesh.freshId() };
  const rust: Look = { color: C.rust, map: FINE_STROKES, id: mesh.freshId() };
  mesh.box((x0 + x1) / 2, y - 0.16, (z0 + z1) / 2, x1 - x0 + 0.1, 0.2, z1 - z0 + 0.1, slab, "");
  for (const side of ["n", "s", "e", "w"] as const) {
    const along = side === "n" || side === "s";
    const [from, to] = along ? [x0, x1] : [z0, z1];
    const across = { n: z0 + thick / 2, s: z1 - thick / 2, e: x1 - thick / 2, w: x0 + thick / 2 }[side];
    let hang = 0.5 + next() * deep * 0.5;
    for (let u = from; u < to - 0.05; ) {
      const wide = Math.min(to - u, 0.25 * (1 + Math.floor(next() * 4)));
      // It breaks in steps, and now and then a great piece is missing altogether.
      hang = Math.max(0.1, Math.min(deep, hang + (Math.floor(next() * 7) - 3) * 0.22));
      if (next() < 0.05) hang = 0.1;
      const mid = u + wide / 2;
      const [x, z] = along ? [mid, across] : [across, mid];
      mesh.box(x, y - 0.16 - hang, z, along ? wide : thick, hang, along ? thick : wide, looks[Math.floor(next() * 3)]!, "t");
      if (next() < 0.16) {
        const low = y - 0.1 - hang * next();
        const bend = (): number => (next() - 0.5) * 0.5;
        mesh.wire([[x, low, z], [x + bend(), low - 0.5 - next() * 0.4, z + bend()], [x + bend() * 2, low - 0.9 - next() * 1.2, z + bend() * 2]], 0.022, rust, 3);
      }
      u += wide;
    }
  }
}

// ---------- What he stands on ----------

/** Screed that has seen many summers: large calm fields, worn pale along the way, with tarred seams. */
export function roofFloor(mesh: PaintMesh, { x0, x1, z0, z1, y }: Edges, seed: number, color: Rgb = STONE.roof): void {
  const next = random(seed * 13 + 1);
  // It is laid with felt: long strips that lap over each other, cut where a roll ended, each faded in its own way, with tar along every lap.
  const across = seed % 2 === 0;
  const [u0, u1, v0, v1] = across ? [x0, x1, z0, z1] : [z0, z1, x0, x1];
  const flat = (a: number, b: number, p: number, q: number, up: number, look: Look): void => {
    if (across) mesh.quad([a, y + up, q], [b, y + up, q], [b, y + up, p], [a, y + up, p], look, [0, 1, 0]);
    else mesh.quad([p, y + up, b], [q, y + up, b], [q, y + up, a], [p, y + up, a], look, [0, 1, 0]);
  };
  const ids = Array.from({ length: 5 }, () => mesh.freshId());
  const strips = Math.max(1, Math.round((u1 - u0) / 1.12));
  const wide = (u1 - u0) / strips;
  const tones = [color, blend(color, STONE.worn, 0.3), blend(color, STONE.tar, 0.22), blend(color, hex("#6f6458"), 0.4)] as const;
  const [tar, light]: [Look, Look] = [{ color: blend(color, STONE.tar, 0.85), skin: Skin.plain, map: FINE_STROKES, id: ids[3]! }, { color: scale(blend(color, STONE.worn, 0.7), 1.1), skin: Skin.plain, map: FINE_STROKES, id: ids[4]! }];
  for (let i = 0; i < strips; i++) {
    const [a, b] = [u0 + i * wide, u0 + (i + 1) * wide];
    for (let v = v0 - next() * 4; v < v1; ) {
      const to = v + 3.6 + next() * 3.4;
      const [p, q] = [Math.max(v0, v), Math.min(v1, to)];
      if (q - p > 0.05) {
        flat(a, b, p, q, 0, { color: scale(tones[Math.floor(next() * 4)]!, 0.9 + next() * 0.2), skin: Skin.road, id: ids[i % 3]! });
        if (q < v1) {
          flat(a, b, q - 0.03, q + 0.025, 0.006, tar);
          flat(a, b, q + 0.025, q + 0.045, 0.006, light);
        }
      }
      v = to;
    }
    if (i > 0) {
      // The tar has run out from under the lap, more here and less there.
      const n = Math.max(2, Math.round((v1 - v0) / 1.6));
      for (let k = 0; k < n; k++) flat(a - 0.022 - next() * 0.03, a + 0.02, v0 + ((v1 - v0) * k) / n, v0 + ((v1 - v0) * (k + 1)) / n, 0.007, tar);
      flat(a + 0.02, a + 0.042, v0, v1, 0.007, light);
    }
  }
  // Along the parapets it is turned up on a band of lead.
  const lead = (k: number): Look => ({ color: scale(blend(STONE.worn, STONE.tar, 0.25), 0.9 + (k % 3) * 0.08), skin: Skin.stone, map: FINE_STROKES, id: 1 + ((seed * 31 + k * 17) % 253) });
  for (const [from, to, side] of [[v0, v1, 0], [v0, v1, 1], [u0, u1, 2], [u0, u1, 3]] as const) {
    const n = Math.max(1, Math.round((to - from) / 1.9));
    for (let k = 0; k < n; k++) {
      const [a, b] = [from + ((to - from) * k) / n + 0.01, from + ((to - from) * (k + 1)) / n - 0.01];
      if (side < 2) flat(side ? u1 - 0.24 : u0, side ? u1 : u0 + 0.24, a, b, 0.01, lead(k));
      else flat(a, b, side === 3 ? v1 - 0.24 : v0, side === 3 ? v1 : v0 + 0.24, 0.011, lead(k + 1));
    }
  }
  // Mended places: a square of new felt, stuck down with more tar than it needed.
  for (let n = Math.round(((x1 - x0) * (z1 - z0)) / 30); n > 0; n--) {
    const [u, v, w, d] = [u0 + 0.9 + next() * (u1 - u0 - 1.8), v0 + 0.9 + next() * (v1 - v0 - 1.8), 0.25 + next() * 0.4, 0.2 + next() * 0.35];
    flat(u - w - 0.05, u + w + 0.05, v - d - 0.05, v + d + 0.05, 0.013, tar);
    flat(u - w, u + w, v - d, v + d, 0.017, { color: scale(blend(color, next() > 0.5 ? STONE.worn : STONE.tar, 0.4), 1), skin: Skin.road, id: ids[n % 3]! });
  }
}
/** A flat strip on the ground. */
export function lies(mesh: PaintMesh, a: Vec3, b: Vec3, half: number, look: Look, lift = 0.008): void {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
  const [sx, sz] = [((b[2] - a[2]) / long) * half, (-(b[0] - a[0]) / long) * half];
  mesh.quad([b[0] - sx, b[1] + lift, b[2] - sz], [b[0] + sx, b[1] + lift, b[2] + sz], [a[0] + sx, a[1] + lift, a[2] + sz], [a[0] - sx, a[1] + lift, a[2] - sz], look, [0, 1, 0]);
}
export function blot(mesh: PaintMesh, [x, y, z]: Vec3, r: number, look: Look, next: () => number, long = 1.5): void {
  const n = 15;
  const turn = next() * 3;
  const rim = Array.from({ length: n }, (_, i): Vec3 => {
    const [a, k] = [(i / n) * Math.PI * 2, r * (0.7 + next() * 0.45)];
    const [u, v] = [Math.cos(a) * k * long, Math.sin(a) * k];
    return [x + u * Math.cos(turn) + v * Math.sin(turn), y, z - u * Math.sin(turn) + v * Math.cos(turn)];
  });
  rim.forEach((p, i) => mesh.tri([x, y, z], rim[(i + 1) % n]!, p, [0, 1, 0], [0, 1, 0], [0, 1, 0], look));
}

/** A parapet as the rules have it: rendered brick under a row of worn stones. */
export function parapet(mesh: PaintMesh, wall: Wall, seed: number, wallLook: { color: Rgb; skin: Look["skin"] } = WALLS.redbrick): void {
  if (wall.shape !== "box") return;
  const { x, z, hw, hd, low, high } = wall;
  const next = random(seed * 71 + 11);
  const along = hw > hd;
  const [half, floor] = [along ? hw : hd, low + 0.2];
  const cap = 0.13;
  mesh.box(x, floor - 0.02, z, hw * 2 - 0.04, high - cap - floor + 0.02, hd * 2 - 0.04, { color: STONE.plaster, skin: Skin.plaster, id: mesh.freshId() }, "tb");
  // A foot of tarred render keeps the rain out of the corner.
  mesh.box(x, floor - 0.02, z, hw * 2 + 0.05, 0.11, hd * 2 + 0.05, { color: STONE.tar, skin: Skin.stone, id: mesh.freshId() });
  const count = Math.max(1, Math.round((half * 2) / 1.05));
  const each = (half * 2) / count;
  const ids = [mesh.freshId(), mesh.freshId(), mesh.freshId()];
  for (let i = 0; i < count; i++) {
    const at = -half + (i + 0.5) * each;
    const look: Look = { color: scale(STONE.coping, 0.86 + next() * 0.24), skin: Skin.stone, id: ids[i % 3]! };
    const long = each - 0.018 - (next() < 0.12 ? 0.12 * next() : 0);
    mesh.box(x + (along ? at : 0), high - cap, z + (along ? 0 : at), along ? long : hw * 2 + 0.07, cap - (next() < 0.2 ? 0.02 : 0), along ? hd * 2 + 0.07 : long, look, "");
    // Here and there the render has come off, and the brick shows.
    if (next() < 0.3) for (const s of [-1, 1]) {
      const [w, h, up] = [0.25 + next() * 0.45, 0.1 + next() * 0.14, 0.12 + next() * 0.1];
      const brick: Look = { ...wallLook, id: mesh.freshId(), map: FINE_STROKES };
      if (along) mesh.box(x + at, floor + up, z + s * (hd - 0.012), w, h, 0.02, brick, "");
      else mesh.box(x + s * (hw - 0.012), floor + up, z + at, 0.02, h, w, brick, "");
    }
  }
}
