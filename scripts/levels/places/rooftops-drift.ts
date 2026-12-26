import { MASTS, ROOFS, rooftops, UPPER_ROPE } from "../../../src/levels/places/rooftops";
import { blend, FINE_STROKES, hex, LONG_STROKES, type Look, type PaintMesh, type Rgb, sagging, scale, Skin, STRIDE, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { garment } from "./rooftops-cloth";
import { blot, house, lies, parapet, place, STONE } from "./rooftops-house";
import { aerial, bucket, dish, fern, lantern, linePost, plain, pot, rag, shrub, TINT, type Yard } from "./rooftops-props";

/** The three roofs that drift past one another: each has a floor of its own, and somebody's evening left on it. */

export type RoofName = keyof typeof ROOFS;
const EARTH = { tar: hex("#6d5348"), tile: hex("#b0583a"), grout: hex("#5d3b34"), brown: hex("#85705f"), worn: hex("#a08a72") } as const;

/** Where the lanterns of the largest roof hang, in its own metres. */
export const LANTERNS: readonly Vec3[] = MASTS.map(([x, z]): Vec3 => [x - Math.sign(x) * 0.36, 2.72, z - Math.sign(z) * 0.3]);
/** Lamps in the painter's light stand still, and these roofs do not: what they light is painted into the corners. */
function warm(mesh: PaintMesh, lamps: readonly Vec3[], reach: number, power: number): void {
  const { data } = mesh;
  for (let at = 0; at < data.length; at += STRIDE) {
    if (data[at + 11]! > 0) continue;
    let k = 0;
    for (const [lx, ly, lz] of lamps) {
      const way = [lx - data[at]!, ly - data[at + 1]!, lz - data[at + 2]!] as const;
      const far = Math.hypot(...way);
      if (far > reach) continue;
      const face = Math.max(0, (way[0] * data[at + 3]! + way[1] * data[at + 4]! + way[2] * data[at + 5]!) / (far || 1));
      k += power * (1 - far / reach) ** 1.5 * (0.35 + 0.65 * face);
    }
    data[at + 6]! *= 1 + k * 1.25;
    data[at + 7]! *= 1 + k * 0.86;
    data[at + 8]! *= 1 + k * 0.3;
  }
}

interface Size {
  hw: number;
  hd: number;
}
/** A floor in small fields, so that a pool of light has somewhere to end. */
function fields(mesh: PaintMesh, { hw, hd }: Size, each: number, look: (i: number, k: number) => Look, gap = 0): void {
  const [columns, rows] = [Math.round((hw * 2) / each), Math.round((hd * 2) / each)];
  const [w, d] = [(hw * 2) / columns, (hd * 2) / rows];
  for (let i = 0; i < columns; i++) for (let k = 0; k < rows; k++) {
    const [a, b, p, q] = [-hw + i * w + gap, -hw + (i + 1) * w - gap, -hd + k * d + gap, -hd + (k + 1) * d - gap];
    mesh.quad([a, 0, q], [b, 0, q], [b, 0, p], [a, 0, p], look(i, k), [0, 1, 0]);
  }
}
const some = (next: () => number, half: number): number => (next() - 0.5) * 2 * half;

/** Tarred felt in broad lanes, mended, with somebody's skylight in it. */
function tarFloor({ mesh, next }: Yard, size: Size): void {
  const ids = [mesh.freshId(), mesh.freshId(), mesh.freshId(), mesh.freshId()];
  const tones = ids.map(() => 0.9 + next() * 0.2);
  fields(mesh, size, 0.65, (i) => ({ color: scale(EARTH.tar, tones[Math.floor(i / 2) % 4]!), skin: Skin.road, id: ids[Math.floor(i / 2) % 4]! }));
  for (let i = 0; i < 5; i++) blot(mesh, [some(next, size.hw - 1), 0.006 + i * 0.0004, some(next, size.hd - 1)], 0.25 + next() * 0.4, { color: scale(EARTH.tar, i % 2 ? 0.62 : 1.35), skin: Skin.road, id: mesh.freshId() }, next);
  const [x, z] = [1.75, 0.5];
  mesh.box(x, -0.03, z, 1.1, 0.06, 1.5, { color: STONE.worn, skin: Skin.stone, id: mesh.freshId() }, "b");
  for (const dx of [-0.24, 0.24]) for (const dz of [-0.46, 0, 0.46]) mesh.box(x + dx, 0, z + dz, 0.42, 0.04, 0.4, { color: blend(TINT.gold, TINT.ochre, next() * 0.6), glow: 0.9 + next() * 0.4, map: FINE_STROKES, id: mesh.freshId() }, "b");
}
/** Square tiles of burnt clay, some of them darker, some gone. */
function tiledFloor({ mesh, next }: Yard, size: Size): void {
  mesh.quad([-size.hw, -0.012, size.hd], [size.hw, -0.012, size.hd], [size.hw, -0.012, -size.hd], [-size.hw, -0.012, -size.hd], { color: EARTH.grout, skin: Skin.stone, id: mesh.freshId() }, [0, 1, 0]);
  const ids = [mesh.freshId(), mesh.freshId(), mesh.freshId(), mesh.freshId()];
  fields(mesh, size, 0.6, (i, k) => {
    const tone = next();
    return { color: tone < 0.07 ? EARTH.grout : scale(blend(EARTH.tile, EARTH.brown, next() * 0.35), 0.82 + tone * 0.3), skin: Skin.stone, id: ids[(i % 2) * 2 + (k % 2)]! };
  }, 0.018);
}
/** The brown screed of a roof that is lived on, worn pale from where one comes to where one goes. */
function brownFloor({ mesh, next }: Yard, size: Size): void {
  const ids = [mesh.freshId(), mesh.freshId(), mesh.freshId()];
  fields(mesh, size, 0.6, (i) => ({ color: EARTH.brown, skin: Skin.road, id: ids[Math.floor(i / 7) % 3]! }));
  const seam: Look = { color: blend(EARTH.brown, STONE.tar, 0.22), skin: Skin.stone, id: mesh.freshId(), map: FINE_STROKES };
  for (const x of [-2.2, 2.2]) lies(mesh, [x, 0, -size.hd + 0.3], [x, 0, size.hd - 0.3], 0.024, seam);
  for (const z of [-2, 2]) lies(mesh, [-size.hw + 0.3, 0, z], [size.hw - 0.3, 0, z], 0.024, seam);
  for (let i = 0; i < 9; i++) blot(mesh, [some(next, 1.1), 0.01 + i * 0.0004, -5.2 + i * 1.3], 0.5 + next() * 0.35, { color: blend(EARTH.brown, EARTH.worn, 0.45 + next() * 0.3), skin: Skin.road, id: mesh.freshId() }, next, 1.1);
  for (let i = 0; i < 5; i++) blot(mesh, [some(next, 5), 0.015 + i * 0.0004, some(next, 4.6)], 0.25 + next() * 0.45, { color: scale(EARTH.brown, i % 2 ? 0.7 : 1.2), skin: Skin.road, id: mesh.freshId() }, next);
}

/** A carpet that somebody beat and forgot: over the wall, and down on both sides. */
function carpet(mesh: PaintMesh, x: number, z: number, out: 1 | -1): void {
  const wide = 1.5;
  const down: readonly (readonly [number, number])[] = [[-0.23, 0.06], [-0.22, 0.5], [-0.19, 0.59], [0.19, 0.59], [0.22, 0.5], [0.24, -0.35], [0.23, -1.05]];
  const stripes = [TINT.ochre, TINT.rose, scale(TINT.rose, 0.72), hex("#2f5d78"), scale(TINT.rose, 0.72), TINT.rose, TINT.ochre];
  const ids = stripes.map(() => mesh.freshId());
  for (let r = 0; r + 1 < down.length; r++) for (const [i, color] of stripes.entries()) {
    const [a, b] = [(i / stripes.length - 0.5) * wide, ((i + 1) / stripes.length - 0.5) * wide];
    const at = ([o, y]: readonly [number, number], s: number): Vec3 => [x + o * out, y, z + s];
    const end = r === 0 || r === down.length - 2;
    mesh.twoSided(at(down[r]!, a), at(down[r]!, b), at(down[r + 1]!, b), at(down[r + 1]!, a), { color: scale(end && i % 2 ? TINT.ochre : color, 0.9 + (r % 2) * 0.12), map: FINE_STROKES, id: ids[i]! });
  }
  // Its fringe.
  for (let i = 0; i < 14; i++) for (const [o, y] of [down[0]!, down[down.length - 1]!]) mesh.box(x + o * out, y - 0.06, z + ((i + 0.5) / 14 - 0.5) * wide, 0.012, 0.07, 0.03, { color: TINT.cloth, map: FINE_STROKES }, "");
}
/** A wooden tub with suds, a board to rub on and what is still in it. */
function washTub(yard: Yard, x: number, z: number): void {
  const { mesh, next } = yard;
  const ids = [mesh.freshId(), mesh.freshId(), mesh.freshId()];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    mesh.turnedBox(x + Math.sin(a) * 0.38, 0, z + Math.cos(a) * 0.38, 0.18, 0.46 + (i % 5 === 0 ? 0.05 : 0), 0.045, a, { color: scale(TINT.wood, 0.85 + next() * 0.4), skin: Skin.wood, map: LONG_STROKES, id: ids[i % 3]! });
  }
  for (const y of [0.09, 0.33]) mesh.lathe(x, y, z, [[0.41, 0], [0.42, 0.045]], plain(mesh, TINT.iron), 14);
  mesh.lathe(x, 0.37, z, [[0.37, 0], [0, 0.005]], plain(mesh, hex("#7fa9c9")), 12);
  for (let i = 0; i < 9; i++) {
    const [a, r, big] = [next() * 6.28, next() * 0.26, 0.05 + next() * 0.07];
    mesh.lathe(x + Math.sin(a) * r, 0.36, z + Math.cos(a) * r, [[big, 0], [big * 0.8, big * 0.6], [0, big]], plain(mesh, scale(TINT.cloth, 1.1)), 6);
  }
  mesh.turnedBox(x - 0.1, 0.3, z + 0.18, 0.34, 0.42, 0.03, 0.5, { color: TINT.plank, skin: Skin.wood, map: LONG_STROKES });
  rag(yard, x - 0.62, 0, z - 0.3, 0.3, TINT.slate);
}
/** A stool with the pegs on it. */
function stool({ mesh, next }: Yard, x: number, z: number): void {
  const wood = plain(mesh, scale(TINT.plank, 0.9), Skin.wood);
  mesh.box(x, 0.42, z, 0.46, 0.045, 0.46, wood, "");
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh.bar([x + sx * 0.2, 0, z + sz * 0.2], [x + sx * 0.15, 0.43, z + sz * 0.15], 0.024, wood, 4);
  mesh.lathe(x, 0.465, z, [[0.13, 0], [0.18, 0.15], [0.19, 0.16], [0.16, 0.15], [0, 0.1]], plain(mesh, TINT.rope), 10);
  for (let i = 0; i < 9; i++) mesh.bar([x + some(next, 0.08), 0.57, z + some(next, 0.08)], [x + some(next, 0.14), 0.66 + next() * 0.05, z + some(next, 0.14)], 0.011, plain(mesh, scale(TINT.plank, 1.1 + next() * 0.3)), 3);
  mesh.wire(Array.from({ length: 7 }, (_, i): Vec3 => [x + Math.cos((i / 6) * Math.PI) * 0.18, 0.61 + Math.sin((i / 6) * Math.PI) * 0.2, z]), 0.01, plain(mesh, TINT.rope), 3);
}

/** Bricks that show where the render has come off: a thing has no pattern of bricks, so they are laid by hand. */
function bare(mesh: PaintMesh, { hw, hd }: Size, count: number, next: () => number): void {
  for (let n = 0; n < count; n++) {
    const [k, up, tone] = [next() * 2 - 1, -0.55 - Math.floor(next() * 13) * 0.17, scale(TINT.brick, 0.7 + next() * 0.75)];
    const look = { color: tone, map: FINE_STROKES, id: mesh.freshId() };
    if (n % 4 < 2) mesh.box(k * (hw - 0.5), up, (n % 4 ? 1 : -1) * (hd - 0.12), 0.34, 0.13, 0.04, look, "");
    else mesh.box((n % 4 === 2 ? 1 : -1) * (hw - 0.12), up, k * (hd - 0.5), 0.04, 0.13, 0.34, look, "");
  }
}

export function driftingRoof(one: Yard, name: RoofName): void {
  const { mesh, next } = one;
  const { hw, hd } = ROOFS[name];
  const seed = { "roof-a": 80, "roof-b": 81, "roof-c": 82 }[name];
  house(mesh, { x0: -hw, x1: hw, z0: -hd, z1: hd, y: 0 }, { floors: name === "roof-c" ? 2 : 1, seed, wall: name === "roof-b" ? "brick" : "redbrick", sides: ["east", "west"], ragged: 1.8 });
  bare(mesh, { hw, hd }, name === "roof-c" ? 150 : 60, next);
  if (name !== "roof-c") {
    if (name === "roof-a") tarFloor(one, { hw, hd });
    else tiledFloor(one, { hw, hd });
    // A low kerb at the sides, worn off where one comes and goes.
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) mesh.box(s * (hw - 0.09), -0.01, -hd + ((k + 0.5) / 4) * hd * 2, 0.18, 0.05, (hd * 2) / 4 - 0.03, { color: scale(STONE.coping, 0.85 + next() * 0.25), skin: Skin.stone }, "b");
    if (name === "roof-a") {
      fern(one, hw + 0.2, 0.05, 1.4, 0.8, 11);
      aerial(one, -hw - 0.1, -0.2, 1.9, 2.8, 0.9, 2);
      warm(mesh, [[1.75, 0.5, 0.5]], 2.2, 0.8);
      return;
    }
    dish(one, -hw - 0.7, -1.7, 0.4, 0.8, { high: 1.2 });
    // A lamp on a post outside, and the pots of whoever tiled this.
    const wood = plain(mesh, TINT.dark, Skin.wood);
    mesh.bar([hw + 0.12, -0.6, -1.3], [hw + 0.12, 2.1, -1.3], 0.04, wood, 5);
    mesh.bar([hw + 0.12, 2.05, -1.3], [hw - 0.2, 2.1, -1.3], 0.025, wood, 4);
    lantern(one, [hw - 0.2, 2.06, -1.3], { halo: 0 });
    mesh.box(hw + 0.28, -0.2, 0.9, 0.5, 0.2, 2.2, { color: scale(TINT.wood, 0.8), skin: Skin.wood }, "");
    for (const z of [0.2, 0.9, 1.6]) shrub(one, hw + 0.3, pot(one, hw + 0.3, 0, z, 0.17), z, 0.28, 20);
    warm(mesh, [[hw - 0.2, 1.8, -1.3]], 4.2, 1.3);
    return;
  }
  brownFloor(one, { hw, hd });
  rooftops.walls.forEach((wall, n) => {
    if (wall.mover !== name) return;
    if (wall.tag === "parapet") parapet(mesh, wall, n);
    else if (wall.tag === "line-post") linePost(one, wall.x, 0, wall.z, wall.x * wall.z > 0 ? 0.8 : -0.8, UPPER_ROPE + 0.1);
  });
  const rope = plain(mesh, TINT.rope);
  for (const [high, a, b] of [[2.3, 0, 2], [2.3, 1, 3], [2.3, 0, 1], [UPPER_ROPE, 0, 2], [UPPER_ROPE, 1, 3], [UPPER_ROPE, 0, 1], [UPPER_ROPE, 2, 3]] as const) {
    mesh.wire(sagging([MASTS[a][0], high, MASTS[a][1]], [MASTS[b][0], high, MASTS[b][1]], 0.02, 4), 0.02, rope, 3);
  }
  for (const [i, at] of LANTERNS.entries()) {
    const [x, z] = MASTS[i]!;
    mesh.bar([x, at[1] + 0.06, z], [at[0], at[1] + 0.04, at[2]], 0.02, plain(mesh, TINT.dark, Skin.wood), 4);
    lantern(one, at, { halo: 0 });
  }
  carpet(mesh, -hw + 0.15, 2.9, -1);
  washTub(one, 5.45, 3.3);
  stool(one, 5.65, -3.1);
  dish(one, -7.1, -2, 2.6, 0.95, { high: 1.5 });
  aerial(one, 7, 0, 4.4, 3.8, 0.4, 3);
  bucket(one, 5.95, 0, 2.35, 0.17);
  for (const [x, z] of [[-6.35, 4.5], [6.35, -4.2], [6.35, 0.6], [3.6, -5.85], [-3.6, 5.85]] as const) shrub(one, x, pot(one, x, 0.55, z, 0.15), z, 0.27, 20);
  fern(one, -5.9, pot(one, -5.9, 0, -4.4, 0.2), -4.4, 0.7, 12);
  warm(mesh, LANTERNS.map(([x, y, z]): Vec3 => [x, y - 0.25, z]), 5, 1.7);
}

/** A rope between two short posts with cloths over it, that shuts an opening of the largest roof. `half` is half its length. */
export function ropeGate({ mesh, next }: Yard, half: number, high: number): void {
  const wood = plain(mesh, scale(TINT.wood, 0.9), Skin.wood);
  for (const s of [-1, 1]) {
    mesh.lathe(s * (half - 0.06), -0.3, 0, [[0.07, 0], [0.06, high + 0.4], [0, high + 0.42]], wood, 6);
    mesh.wire([0, 1, 2, 3, 4].map((i): Vec3 => [s * (half - 0.06) + Math.cos(i * 1.6) * 0.075, high - 0.05 + i * 0.016, Math.sin(i * 1.6) * 0.075]), 0.013, plain(mesh, TINT.rope), 3);
  }
  mesh.wire(sagging([-half + 0.06, high, 0], [half - 0.06, high, 0], 0.05, 8), 0.022, plain(mesh, TINT.rope), 4);
  const cloths: readonly Rgb[] = [TINT.rose, TINT.ochre, TINT.cloth, TINT.olive, TINT.slate, TINT.rose];
  for (const [i, color] of cloths.entries()) place(mesh, garment("towel", scale(color, 0.85 + next() * 0.25), 0), [-half + 0.55 + i * ((half * 2 - 1.1) / (cloths.length - 1)), high - 0.02, 0], some(next, 0.1), 0.7);
}
/** A piece of the wall that still holds on to a broken edge: bricks, and a stone that has slipped. It lies along x, `half` to each side. */
export function stump({ mesh, next }: Yard, half: number, high: number): void {
  const count = 8;
  for (let i = 0; i < count; i++) {
    const [at, up] = [-half + ((i + 0.5) / count) * half * 2, high * (0.72 + 0.28 * Math.sin(((i + 0.5) / count) * Math.PI)) - (next() < 0.25 ? 0.1 : 0)];
    mesh.box(at, -0.25, 0, (half * 2) / count - 0.012, up + 0.25, 0.27, { color: scale(blend(TINT.brick, STONE.plaster, next() * 0.6), 0.75 + next() * 0.4), map: FINE_STROKES }, "b");
  }
  for (const [x, wide, turn] of [[-0.42, 0.7, 0.05], [0.4, 0.62, -0.08]] as const) mesh.turnedBox(x, high - 0.09, 0.01, wide, 0.1, 0.33, turn, { color: scale(STONE.coping, 0.9 + next() * 0.2), skin: Skin.stone, map: FINE_STROKES });
  for (let i = 0; i < 4; i++) {
    const x = some(next, half - 0.1);
    mesh.wire([[x, 0.05, 0.1], [x + some(next, 0.1), 0.1, 0.35], [x + some(next, 0.2), -0.1 + next() * 0.3, 0.55]], 0.014, plain(mesh, TINT.rust), 3);
  }
}
