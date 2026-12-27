import { type Edges } from "../../../src/levels/places/rooftops";
import { BRAKE, BRICKS, DOORS, GALLERY, HANGING, type HangingName, HOUSE, HUT, JETS, MAIN, mainAt, MIXER, PANTRY, SCAFFOLD, SCALES, YARD } from "../../../src/levels/places/rooftops-under";
import { HOOK, onHook } from "../../../src/levels/places/rooftops-way";
import type { Level } from "../../../src/levels/world";
import { blend, FINE_STROKES, hex, LONG_STROKES, type Look, PaintMesh, random, type Rgb, scale, Skin, STRIDE, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim } from "../mood";
import { floorLight, kerb, PAINTED } from "./rooftops-heights";
import { blot, brokenEdge, house, place, roofFloor, STONE } from "./rooftops-house";
import { type farHouse, type rawSlab } from "./rooftops-parts";
import { bottle, bricks, bucket, cable, chimney, column, crate, fern, lampPost, lampString, lantern, plain, pot, rag, rebar, rope, sacks, scaffold, TINT, type Yard } from "./rooftops-props";
import { mixer, timber } from "./rooftops-site";

/** What stands still in the third turn, where everything hangs head down, and the pieces that whoever moves things asks for. */

const board = (mesh: PaintMesh, k: number, tone: Rgb = TINT.plank): Look => ({ color: scale(tone, k), skin: Skin.wood, map: LONG_STROKES, id: mesh.freshId() });
const CELLAR = { stone: hex("#5b5560"), coal: hex("#1b1c26"), root: hex("#5a4232"), damp: hex("#41485a"), paper: hex("#7d5a4c"), rose: hex("#a3695c"), tile: hex("#8a7c6c"), blue: hex("#49688f") } as const;
const round = (k: number): number => k * Math.PI * 2;

/** Turns a piece head down about the line x of its origin. */
export function headDown(mesh: PaintMesh): PaintMesh {
  const { data } = mesh;
  for (let at = 0; at < data.length; at += STRIDE) for (const o of [at, at + 3]) [data[o + 1], data[o + 2]] = [-data[o + 1]!, -data[o + 2]!];
  return mesh;
}
/** A tiled roof of four slopes over a plan, standing on `y`. */
function hipped(mesh: PaintMesh, hw: number, hd: number, y: number, rise: number, next: () => number): void {
  const rows = 7;
  const [ow, od] = [hw + 0.35, hd + 0.35];
  const flat = Math.max(0, hd - hw) * 0.7;
  for (let i = 0; i < rows; i++) for (const s of [-1, 1]) {
    const [p, q] = [i / rows, (i + 1) / rows];
    const at = (t: number, sx: number, sz: number): Vec3 => [sx * ow * (1 - t), y + rise * t, sz * (od * (1 - t) + flat * t)];
    const tone = (): Look => ({ color: scale(blend(TINT.brick, TINT.slate, 0.25), 0.72 + next() * 0.4), skin: Skin.wood, id: mesh.freshId(), map: LONG_STROKES });
    mesh.twoSided(at(p, s, -1), at(p, s, 1), at(q, s, 1), at(q, s, -1), tone());
    mesh.twoSided(at(p, -1, s), at(p, 1, s), at(q, 1, s), at(q, -1, s), tone());
  }
}
/** Four chains that go up into the dark. */
function chains(mesh: PaintMesh, hw: number, hd: number, high: number): void {
  const iron = plain(mesh, scale(TINT.iron, 1.15));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const [x, z] = [sx * (hw - 0.12), sz * (hd - 0.12)];
    mesh.lathe(x, -0.1, z, [[0.17, 0], [0.17, 0.12], [0.06, 0.16], [0.06, 0.3], [0, 0.31]], iron, 7);
    // Links near him, and a line farther up.
    for (let i = 0; i < 16; i++) {
      const y = 0.18 + i * 0.27;
      const [a, b] = i % 2 ? [0.07, 0] : [0, 0.07];
      mesh.wire([[x - a, y, z - b], [x - a * 1.1, y + 0.17, z - b * 1.1], [x, y + 0.31, z], [x + a * 1.1, y + 0.17, z + b * 1.1], [x + a, y, z + b], [x, y - 0.06, z], [x - a, y, z - b]], 0.022, iron, 3);
    }
    mesh.bar([x, 4.4, z], [x * 0.9, high, z * 0.9], 0.055, iron, 4);
  }
}
/** Roots without a tree, bare and torn, that stand up out of a cellar floor. */
export function roots({ mesh, next }: Pick<Yard, "mesh" | "next">, x: number, y: number, z: number, high: number): void {
  const tone = (): Look => plain(mesh, scale(CELLAR.root, 0.75 + next() * 0.5));
  const branch = (at: Vec3, a: number, lean: number, long: number, r: number, depth: number): void => {
    const points: Vec3[] = [at];
    let [px, py, pz, h, l] = [...at, a, lean];
    for (let i = 0; i < 4; i++) {
      h += (next() - 0.5) * 0.9;
      l += (next() - 0.45) * 0.35;
      [px, py, pz] = [px + Math.sin(h) * Math.sin(l) * long * 0.25, py + Math.cos(l) * long * 0.25, pz + Math.cos(h) * Math.sin(l) * long * 0.25];
      points.push([px, py, pz]);
    }
    for (let i = 0; i < 4; i++) mesh.bar(points[i]!, points[i + 1]!, r * (1 - i * 0.18), tone(), depth > 1 ? 5 : 3);
    if (depth > 0) for (let i = 0; i < 3; i++) branch(points[2 + (i % 3)]!, h + (i - 1) * 1.7 + next(), l + 0.5 + next() * 0.4, long * 0.55, r * 0.45, depth - 1);
  };
  branch([x, y - 0.1, z], next() * 6, 0.15, high, high * 0.045, 2);
  for (let i = 0; i < 4; i++) branch([x, y, z], i * 1.6 + next(), 1.25, high * 0.35, high * 0.03, 0);
}
/** Flagstones of a cellar: dark, damp, black where the coal lay. */
function cellarFloor(mesh: PaintMesh, { x0, x1, z0, z1, y }: Edges, seed: number, tone: Rgb = CELLAR.stone): void {
  const next = random(seed);
  mesh.quad([x0, y - 0.01, z1], [x1, y - 0.01, z1], [x1, y - 0.01, z0], [x0, y - 0.01, z0], { color: scale(CELLAR.coal, 1.3), skin: Skin.stone, id: mesh.freshId() }, [0, 1, 0]);
  const rows = Math.max(2, Math.round((z1 - z0) / 0.82));
  const d = (z1 - z0) / rows;
  for (let row = 0; row < rows; row++) for (let x = x0; x < x1 - 0.05; ) {
    const long = Math.min(x1 - x, 0.7 + next() * 0.9);
    const damp = 0.5 + 0.5 * Math.sin(x * 0.9 + row * 0.7);
    const color = scale(blend(blend(tone, CELLAR.damp, damp * 0.5), CELLAR.coal, next() < 0.12 ? 0.5 : 0), 0.78 + next() * 0.36);
    mesh.quad([x + 0.02, y + 0.004, z0 + (row + 1) * d - 0.02], [x + long - 0.02, y + 0.004, z0 + (row + 1) * d - 0.02], [x + long - 0.02, y + 0.004, z0 + row * d + 0.02], [x + 0.02, y + 0.004, z0 + row * d + 0.02], { color, skin: Skin.stone, id: 1 + ((row * 41 + Math.round(x * 13)) % 253) }, [0, 1, 0]);
    x += long;
  }
}
function heap(mesh: PaintMesh, x: number, y: number, z: number, hw: number, hd: number, high: number, next: () => number): void {
  for (let i = 0; i < 64; i++) {
    const [u, v] = [(next() + next() - 1) * hw, (next() + next() - 1) * hd];
    const top = high * (1 - Math.max(Math.abs(u) / hw, Math.abs(v) / hd)) ** 0.7;
    const big = 0.2 + next() * 0.24;
    mesh.turnedBox(x + u, y + Math.max(0, top - big), z + v, big, big * 0.9, big * 0.85, next() * 3, { color: scale(CELLAR.coal, 0.8 + next() * 1.1), map: FINE_STROKES, id: mesh.freshId() });
  }
  mesh.lathe(x, y, z, [[Math.min(hw, hd) * 0.95, 0], [Math.min(hw, hd) * 0.4, high * 0.7], [0, high * 0.8]], { color: CELLAR.coal, map: FINE_STROKES, id: mesh.freshId() }, 9);
}

// ---------- The house that turns over ----------

/** What it is while he comes: a roof like the others, on a house like the others. */
export function houseUpright(yard: Yard, level: Level): void {
  const { mesh } = yard;
  const { y } = HOUSE;
  house(mesh, HOUSE, { floors: 2, seed: 31, wall: "brick" });
  roofFloor(mesh, HOUSE, 74);
  for (const wall of level.walls) if (wall.id === "top" && wall.shape === "box") {
    if (wall.tag === "chimney") chimney(yard, wall.x, wall.z, wall.hw, wall.hd, y, 2.5);
    else if (wall.tag === "firewall") {
      const [w, h] = [wall.hw * 2, wall.high - y];
      mesh.box(wall.x, y, wall.z, w, h - 0.12, wall.hd * 2 - 0.04, { color: TINT.brick, skin: Skin.brick, id: mesh.freshId() }, "tb");
      for (let i = 0; i < Math.round(w / 0.6); i++) mesh.box(wall.x - wall.hw + ((i + 0.5) * w) / Math.round(w / 0.6), wall.high - 0.12, wall.z, 0.58, 0.12, wall.hd * 2 + 0.1, { color: scale(STONE.coping, 0.85 + yard.next() * 0.25), skin: Skin.stone, id: mesh.freshId() }, "");
    } else {
      mesh.box(wall.x, y, wall.z, wall.hw * 2, 0.95, wall.hd * 2, { color: TINT.pale, map: FINE_STROKES, id: mesh.freshId() }, "b");
      for (let i = 0; i < 5; i++) mesh.box(wall.x, y + 0.16 + i * 0.15, wall.z, wall.hw * 2 + 0.03, 0.05, wall.hd * 2 + 0.03, plain(mesh, TINT.steel), "");
      mesh.box(wall.x, y + 0.95, wall.z, wall.hw * 2 + 0.14, 0.12, wall.hd * 2 + 0.14, plain(mesh, TINT.iron), "");
    }
  }
  bucket(yard, 40.1, y, 148, 0.2);
  crate(yard, 37, y, 148.2, [0.8, 0.6, 0.7], 0.2);
  rag(yard, 45.8, y, 147.6, 0.45, TINT.rose);
  cable(yard, [[36.6, 144.6], [38.2, 145.4], [39.6, 144.8], [40.6, 145.2]], y);
}
/** And what it is afterwards: the floor of its cellar, with the house below it, its windows lit and its roof in the depth. */
export function houseTurned(yard: Yard, level: Level): void {
  const { mesh, next } = yard;
  const { x0, x1, z0, z1, y } = HOUSE;
  const [cx, cz, hw, hd] = [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2];
  const own = new PaintMesh([[0, 0, 0, 0]], { next: 1201 });
  const low = house(own, { x0: -hw, x1: hw, z0: -hd, z1: hd, y: 12 }, { floors: 2, seed: 31, wall: "brick", ragged: 0.4 });
  for (let at = 1; at < own.data.length; at += STRIDE) own.data[at]! -= low - 0.7;
  hipped(own, hw, hd, 12 - low + 0.6, 4.2, next);
  place(mesh, headDown(own), [cx, y, cz]);
  cellarFloor(mesh, HOUSE, 301);
  kerb(yard, HOUSE, 0.34, CELLAR.stone);
  // Ribs of the vaults run across the floor, worn flat.
  for (const x of [39.3, 46.7]) for (let i = 0; i < 18; i++) mesh.box(x, y - 0.03, z0 + 0.7 + i * 0.8, 0.42, 0.055, 0.74, { color: scale(TINT.brick, 0.6 + next() * 0.25), skin: Skin.brick, id: mesh.freshId() }, "b");
  for (const wall of level.walls) if (wall.id === "low") {
    if (wall.tag === "coal" && wall.shape === "box") heap(mesh, wall.x, y, wall.z, wall.hw, wall.hd, 1, next);
    else if (wall.tag === "boiler" && wall.shape === "post") {
      const iron = plain(mesh, scale(TINT.rust, 0.62));
      mesh.lathe(wall.x, y, wall.z, [[0.8, 0], [0.95, 0.1], [0.95, 1.75], [0.7, 2.1], [0.24, 2.24], [0.24, 2.6], [0, 2.6]], iron, 16);
      for (const up of [0.35, 1.05, 1.7]) mesh.lathe(wall.x, y + up, wall.z, [[0.96, 0], [1, 0.03], [1, 0.1], [0.96, 0.13]], plain(mesh, TINT.iron), 16);
      // Its door stands open a hand's breadth, and it still burns.
      const [dx, dz] = [Math.sin(0.9), Math.cos(0.9)];
      for (const [w, h, out, look] of [[0.62, 0.52, 0.02, plain(mesh, TINT.iron)], [0.44, 0.34, 0.045, { color: TINT.ochre, glow: 2.1, map: FINE_STROKES, id: mesh.freshId() } satisfies Look]] as const) mesh.turnedBox(wall.x + dx * (0.94 + out), y + 0.72 - h / 2, wall.z + dz * (0.94 + out), w, h, 0.05, 0.9, look);
      yard.lamps.push(glim(wall.x + dx * 1.6, y + 0.8, wall.z + dz * 1.6, "#ff9a42", 1.5, 8));
      yard.halos.push({ at: [wall.x + dx * 1.05, y + 0.75, wall.z + dz * 1.05], size: 0.7, color: TINT.ochre });
    } else if (wall.shape === "post") {
      const rust = plain(mesh, TINT.rust);
      mesh.lathe(wall.x, y, wall.z, [[0.42, 0], [0.42, 0.08], [0.3, 0.1], [0.3, 1.5], [0.36, 1.52], [0.36, 1.62], [0.3, 1.64], [0.3, 3]], rust, 11);
      mesh.wire([[wall.x, y + 2.9, wall.z], [wall.x + 0.05, y + 3.4, wall.z], [wall.x + 0.5, y + 3.75, wall.z + 0.1], [wall.x + 1.1, y + 3.7, wall.z + 0.2]], 0.27, rust, 8);
      // A wheel on it, that nobody can turn.
      mesh.wire(Array.from({ length: 11 }, (_, i): Vec3 => [wall.x + Math.cos(round(i / 10)) * 0.24, y + 1.95 + Math.sin(round(i / 10)) * 0.24, wall.z - 0.42]), 0.03, plain(mesh, PAINTED.velvet), 4);
      mesh.bar([wall.x, y + 1.95, wall.z], [wall.x, y + 1.95, wall.z - 0.42], 0.035, plain(mesh, TINT.iron), 5);
    }
  }
  // Roots stand along its rims like bare trees, outside, where they are in nobody's way.
  for (const [x, z, high] of [[37.4, 133.5, 3.2], [40.8, 133.4, 4.4], [44.4, 133.5, 3.4], [48.6, 133.3, 4], [37.8, 149.6, 3.8], [41.6, 149.5, 3], [45.2, 149.6, 4.6], [49, 149.5, 3.3], [35.5, 135.6, 3.4], [35.4, 146.8, 4], [50.9, 135.4, 3.6], [50.8, 147.4, 3.8]] as const) roots(yard, x, y - 0.2, z, high);
  lantern(yard, [46.9, y + 2.3, 135.3], { power: 1.2, radius: 8, halo: 0.45 });
  bottle(yard, 40.4, y, 134.7, TINT.olive);
  crate(yard, 41.2, y, 148.1, [0.9, 0.6, 0.6], -0.1, TINT.dark);
}

function hut(yard: Yard, level: Level): void {
  const { mesh, next } = yard;
  const { y } = HOUSE;
  // Boards nailed upright on both faces: they are the same outside and in, and so it does not matter which way up it is.
  for (const wall of level.walls) if (wall.tag === "hut" && wall.shape === "box") {
    const along = wall.hw > wall.hd;
    const [long, low, high] = [(along ? wall.hw : wall.hd) * 2, Math.max(y, wall.low), wall.high];
    const n = Math.max(1, Math.round(long / 0.3));
    for (let i = 0; i < n; i++) {
      const at = ((i + 0.5) / n - 0.5) * long;
      mesh.box(wall.x + (along ? at : 0), low, wall.z + (along ? 0 : at), along ? long / n - 0.012 : 0.2, high - low - next() * 0.03, along ? 0.2 : long / n - 0.012, board(mesh, 0.62 + next() * 0.42, i % 4 ? TINT.wood : TINT.dark), "b");
    }
    for (const up of along && long < 2 && low > y + 1 ? [] : [0.35, 1.9]) mesh.box(wall.x, y + up, wall.z, along ? long : 0.27, 0.14, along ? 0.27 : long, board(mesh, 0.45, TINT.wood), "");
  }
  const [cx, cz, w, d] = [(HUT.x0 + HUT.x1) / 2, (HUT.z0 + HUT.z1) / 2, HUT.x1 - HUT.x0 + 0.5, HUT.z1 - HUT.z0 + 0.5];
  // A lid of boards with tin on it, and a hatch towards the moon.
  for (const s of [-1, 1]) mesh.box(cx + s * (w / 4 + 0.22), y + HUT.high, cz, w / 2 - 0.44, 0.12, d, board(mesh, 0.5, TINT.wood), "");
  for (const s of [-1, 1]) mesh.box(cx, y + HUT.high, cz + s * (d / 4 + 0.24), 0.9, 0.12, d / 2 - 0.48, board(mesh, 0.55, TINT.wood), "");
  for (let i = 0; i < 8; i++) if (i < 3 || i > 4) mesh.box(cx - w / 2 + (i + 0.5) * (w / 8), y + HUT.high + 0.12, cz, w / 8 - 0.02, 0.03, d + 0.16, plain(mesh, scale(TINT.steel, 0.55 + next() * 0.3)), "");
  for (const s of [-1, 1]) {
    lantern(yard, [cx + s * 1.35, y + 2.28, HUT.z1 + 0.34], { power: 1.5, radius: 8.5, halo: 0.5 });
    mesh.bar([cx + s * 1.35, y + 2.3, HUT.z1], [cx + s * 1.35, y + 2.3, HUT.z1 + 0.36], 0.02, plain(mesh, TINT.iron), 4);
    lantern(yard, [cx + s * 1.35, y + 2.28, HUT.z0 - 0.34], { power: 1.5, radius: 8.5, halo: 0.5 });
    mesh.bar([cx + s * 1.35, y + 2.3, HUT.z0], [cx + s * 1.35, y + 2.3, HUT.z0 - 0.36], 0.02, plain(mesh, TINT.iron), 4);
  }
  yard.lamps.push(glim(cx, y + 1.8, cz, "#ffbe62", 1.6, 5));
  // Hooks and shelves inside hold everything by both ends.
  for (const s of [-1, 1]) {
    mesh.box(HUT.x0 + 0.3, y + 1.4 + s * 0.45, cz, 0.3, 0.05, 2.4, board(mesh, 0.75), "");
    for (let i = 0; i < 5; i++) bottle(yard, HUT.x0 + 0.3, y + 1.45 + s * 0.45, cz - 0.9 + i * 0.44, [TINT.olive, TINT.rose, TINT.pale, TINT.ochre][i % 4]!);
  }
  rope(yard, [HUT.x1 - 0.18, y + 2.1, cz - 1.3], [HUT.x1 - 0.18, y + 2.1, cz + 1.3], 0.5, 0.03);
}

// ---------- The burst main ----------

function main(yard: Yard): void {
  const { mesh, next } = yard;
  const { from, to, half } = MAIN;
  const long = Math.hypot(to.x - from.x, to.y - from.y);
  const own = new PaintMesh([[0, 0, 0, 0]], { next: 1300 });
  // Told along +y and then laid down: a pipe of riveted lengths, rusty, with a flange where two of them meet.
  const profile: [number, number][] = [[1.5, -1.2]];
  for (let i = 0; i < 6; i++) {
    const at = (i / 6) * long;
    profile.push([1.5, at - 0.12], [1.72, at - 0.1], [1.72, at + 0.1], [1.5, at + 0.12]);
  }
  profile.push([1.5, long + 1], [1.35, long + 1], [1.35, long - 2]);
  own.lathe(0, 0, 0, profile, { color: blend(TINT.rust, TINT.iron, 0.3), skin: Skin.stone, map: LONG_STROKES, id: own.freshId() }, 22);
  for (let i = 0; i < 6; i++) for (let k = 0; k < 12; k++) {
    const a = round(k / 12);
    own.lathe(Math.sin(a) * 1.62, (i / 6) * long + 0.1, Math.cos(a) * 1.62, [[0.05, 0], [0.04, 0.05], [0, 0.06]], plain(own, scale(TINT.rust, 1.3)), 5);
  }
  for (let i = 0; i < 40; i++) {
    const [a, at, tall] = [next() * 6.28, next() * long, 0.3 + next() * 1.4];
    const p = (da: number, dy: number): Vec3 => [Math.sin(a + da) * 1.507, at + dy, Math.cos(a + da) * 1.507];
    own.twoSided(p(-0.1, 0), p(0.1, 0), p(0.06, tall), p(-0.06, tall), { color: i % 3 ? scale(TINT.rust, 0.6 + next() * 0.7) : CELLAR.damp, map: LONG_STROKES, id: own.freshId() });
  }
  // Its axis to the slope, 1.6 m under his feet.
  const steep = Math.atan2(to.y - from.y, to.x - from.x);
  const [c, s] = [Math.cos(steep), Math.sin(steep)];
  const { data } = own;
  for (let at = 0; at < data.length; at += STRIDE) for (const [o, move] of [[at, 1], [at + 3, 0]] as const) {
    const [x, y, z] = [data[o]!, data[o + 1]!, data[o + 2]!];
    [data[o], data[o + 1], data[o + 2]] = [y * c + x * s + move * (from.x + 1.62 * s), y * s - x * c + move * (from.y - 1.62 * c), z + move * from.z];
  }
  for (let at = 0; at < data.length; at++) mesh.data.push(data[at]!);
  // Boards along its back, for the plumbers, and it is on these that he walks.
  const n = 34;
  for (let i = 0; i < n; i++) {
    const [a, b] = [from.x + ((to.x - from.x) * i) / n, from.x + ((to.x - from.x) * (i + 1)) / n - 0.03];
    const [ya, yb] = [mainAt(a) + 0.005, mainAt(b) + 0.005];
    const look = board(mesh, 0.62 + next() * 0.4, i % 5 === 2 ? CELLAR.damp : TINT.plank);
    const wide = half - 0.02 - (next() < 0.25 ? next() * 0.16 : 0);
    mesh.quad([a, ya, from.z + wide], [b, yb, from.z + wide], [b, yb, from.z - half + 0.02], [a, ya, from.z - half + 0.02], look, [0, 1, 0]);
    for (const side of [-1, 1]) mesh.twoSided([a, ya - 0.09, from.z + side * wide], [b, yb - 0.09, from.z + side * wide], [b, yb, from.z + side * wide], [a, ya, from.z + side * wide], { ...look, color: scale(look.color, 0.6) });
  }
  // Where it has burst: a gap in the boards, torn iron on both sides of it, and wet all round.
  for (const { x } of JETS.at) {
    const y = mainAt(x);
    mesh.box(x, y - 0.03, from.z, 0.5, 0.05, half * 2, { color: PAINTED.night, map: FINE_STROKES, id: mesh.freshId() }, "b");
    for (let i = 0; i < 9; i++) mesh.bar([x + (i % 2 ? 0.26 : -0.26), y - 0.02, from.z - 1.4 + i * 0.35], [x + (i % 2 ? 0.4 : -0.42), y + 0.06 + next() * 0.09, from.z - 1.4 + i * 0.35 + (next() - 0.5) * 0.2], 0.035, plain(mesh, TINT.rust), 3);
    for (let i = 0; i < 5; i++) blot(mesh, [x + (next() - 0.5) * 1.8, y + 0.02, from.z + (next() - 0.5) * 2.4], 0.3 + next() * 0.3, { color: CELLAR.damp, map: FINE_STROKES, id: mesh.freshId() }, next);
  }
  for (const [x, side] of [[51.6, -1], [56, 1], [60.4, -1]] as const) lampPost(yard, x, mainAt(x) - 0.3, from.z + side * 1.75, side > 0 ? 3.1 : 0, 2.3, { power: 1.4, radius: 8 });
}

// ---------- The pantry on its head ----------

/** A piece of a room's wall that stayed: paper with a pattern, a rail, a skirting along what is its lower edge now. `side` is where it looks. */
function papered(yard: Yard, x: number, y: number, z: number, long: number, high: number, turn: number, tone: Rgb): void {
  const { mesh, next } = yard;
  const own = new PaintMesh([[0, 0, 0, 0]], { next: Math.floor(next() * 250) });
  const n = Math.max(1, Math.round(long / 0.5));
  for (let i = 0; i < n; i++) {
    const [a, b] = [-long / 2 + (i * long) / n, -long / 2 + ((i + 1) * long) / n];
    const top = high * (0.55 + 0.45 * next());
    own.box((a + b) / 2, 0, -0.09, b - a, top, 0.16, { color: scale(TINT.brick, 0.8 + next() * 0.3), skin: Skin.brick, id: own.freshId() }, "b");
    own.quad([a, 0.2, 0], [b, 0.2, 0], [b, top - 0.1, 0], [a, top - 0.1 - next() * 0.2, 0], { color: scale(tone, i % 2 ? 0.9 : 1.08), map: LONG_STROKES, id: own.freshId() }, [0, 0, 1]);
    for (let up = 0.55; up < top - 0.35; up += 0.5) own.quad([a + 0.2, up - 0.07, 0.008], [a + 0.27, up, 0.008], [a + 0.2, up + 0.09, 0.008], [a + 0.13, up, 0.008], { color: blend(tone, TINT.ochre, 0.55), map: FINE_STROKES, id: own.freshId() }, [0, 0, 1]);
  }
  own.box(0, 0, 0.03, long, 0.2, 0.06, board(own, 0.8, TINT.wood), "b");
  place(mesh, own, [x, y, z], turn);
}
function pantry(yard: Yard): void {
  const { mesh, next, lamps } = yard;
  const { x0, x1, z0, z1, y } = PANTRY;
  // His floor was its ceiling: plaster with a rose of stucco round the hook of the lamp, and beams.
  const plaster = hex("#8f8a84");
  const [n, m] = [12, 11];
  const [w, d] = [(x1 - x0) / n, (z1 - z0) / m];
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
    const [a, p] = [x0 + i * w, z0 + k * d];
    mesh.quad([a, y, p + d], [a + w, y, p + d], [a + w, y, p], [a, y, p], { color: scale(blend(plaster, CELLAR.tile, next() * 0.6), 0.76 + next() * 0.2), skin: Skin.plaster, id: 1 + ((i * 29 + k * 71) % 253) }, [0, 1, 0]);
  }
  for (const x of [64.4, 68.2, 72, 75.8]) mesh.box(x, y - 0.03, (z0 + z1) / 2, 0.34, 0.055, z1 - z0 - 0.2, board(mesh, 0.6, TINT.wood), "b");
  for (const [r, up] of [[1.5, 0.018], [1.1, 0.032], [0.6, 0.046]] as const) mesh.lathe(69.5, y, 140.6, [[r, 0], [r - 0.05, up], [0, up]], { color: scale(plaster, 1.1 + up * 4), skin: Skin.plaster, map: FINE_STROKES, id: mesh.freshId() }, 22);
  for (let i = 0; i < 7; i++) blot(mesh, [x0 + 1.5 + next() * 13, y + 0.012, z0 + 1.5 + next() * 11], 0.4 + next() * 0.7, { color: scale(CELLAR.tile, 0.62 + next() * 0.2), map: FINE_STROKES, id: mesh.freshId() }, next);
  // The house it belongs to goes on below, head down.
  const own = new PaintMesh([[0, 0, 0, 0]], { next: 1400 });
  const [hw, hd] = [(x1 - x0) / 2, (z1 - z0) / 2];
  const low = house(own, { x0: -hw, x1: hw, z0: -hd, z1: hd, y: 8 }, { floors: 1, seed: 33, wall: "brick", ragged: 0.4 });
  for (let at = 1; at < own.data.length; at += STRIDE) own.data[at]! -= low - 0.7;
  hipped(own, hw, hd, 8 - low + 0.6, 4, next);
  place(mesh, headDown(own), [(x0 + x1) / 2, y - 0.02, (z0 + z1) / 2]);
  // Walls that stayed, high where nothing lies beyond them, and only a skirting where he looks out.
  papered(yard, 69.4, y, z0 + 0.08, 15.6, 1.9, 0, CELLAR.blue);
  papered(yard, 69.4, y, z1 - 0.08, 15.6, 1.5, Math.PI, CELLAR.blue);
  papered(yard, x0 + 0.08, y, 137, 4.4, 1.7, Math.PI / 2, CELLAR.blue);
  papered(yard, x0 + 0.08, y, 145.8, 4.6, 1.3, Math.PI / 2, CELLAR.blue);
  papered(yard, x1 - 0.08, y, 136.2, 3.2, 1.2, -Math.PI / 2, CELLAR.blue);
  papered(yard, x1 - 0.08, y, 146.4, 3.6, 1.1, -Math.PI / 2, CELLAR.blue);
  // Cupboards, a stove and a shelf, all of them on their heads: their feet stand up in the air.
  for (const [x, z, hw_, hd_, high, out] of [[64, 147.7, 1.6, 0.45, 2.3, -1], [74.8, 135.1, 1.5, 0.45, 2.3, 1], [69.6, 148, 1.8, 0.3, 1.9, -1]] as const) {
    const tone = high > 2 ? TINT.wood : TINT.plank;
    mesh.box(x, y, z, hw_ * 2, high - 0.18, hd_ * 2, board(mesh, 0.66, tone), "b");
    mesh.box(x, y, z, hw_ * 2 + 0.1, 0.14, hd_ * 2 + 0.1, board(mesh, 0.9, tone), "b");
    for (const s of [-1, 1]) for (const q of [-1, 1]) mesh.lathe(x + s * (hw_ - 0.14), y + high - 0.19, z + q * (hd_ - 0.1), [[0.06, 0], [0.08, 0.07], [0.04, 0.19], [0, 0.2]], board(mesh, 0.5, tone), 7);
    const doors = 4;
    for (let i = 0; i < doors; i++) for (const [up, h] of [[0.24, 0.62], [0.96, high - 1.28]] as const) {
      const at = x - hw_ + ((i + 0.5) * hw_ * 2) / doors;
      mesh.box(at, y + up, z + out * (hd_ + 0.012), (hw_ * 2) / doors - 0.08, h, 0.03, board(mesh, 0.86 + next() * 0.24, tone), "");
      mesh.lathe(at + 0.2, y + up + h / 2, z + out * (hd_ + 0.05), [[0, 0], [0.03, 0.025], [0, 0.05]], plain(mesh, TINT.ochre), 6);
    }
  }
  mesh.box(62.3, y, 135.7, 1.4, 1.3, 1.8, plain(mesh, scale(TINT.iron, 0.75)), "b");
  for (const q of [-0.45, 0.45]) mesh.box(63.02, y + 0.5, 135.7 + q, 0.04, 0.46, 0.6, { color: q > 0 ? TINT.ochre : TINT.iron, glow: q > 0 ? 1.5 : 0, map: FINE_STROKES, id: mesh.freshId() }, "");
  mesh.lathe(62.1, y + 1.3, 135.3, [[0.17, 0], [0.17, 2.4], [0.23, 2.42], [0.23, 2.54], [0, 2.56]], plain(mesh, TINT.iron), 9);
  lamps.push(glim(63.8, y + 0.9, 136.1, "#ff9a42", 1.4, 8));
  // Its floor hangs over him, and on it the table is still laid; the candles burn downwards.
  const over = y + 5.4;
  for (let i = 0; i < 15; i++) {
    const [p, q] = [136.2 + next() * 0.8, 143.6 + next() * 1.6];
    mesh.box(65.6 + i * 0.42, over, (p + q) / 2, 0.4, 0.09, q - p, board(mesh, 0.62 + next() * 0.4), "");
  }
  for (const x of [66.2, 68.6, 71]) mesh.box(x, over + 0.09, 140.3, 0.2, 0.26, 8.6, board(mesh, 0.5, TINT.wood), "");
  for (const [x, z] of [[65.8, 136.8], [71.3, 136.8], [65.8, 144], [71.3, 144]] as const) mesh.bar([x, over + 0.2, z], [x * 0.96 + 2.7, over + 19, z], 0.05, plain(mesh, TINT.iron), 4);
  const cloth = plain(mesh, scale(TINT.cloth, 1.05));
  mesh.box(68.5, over - 0.86, 140.3, 2.9, 0.06, 1.5, cloth, "");
  for (const s of [-1, 1]) mesh.box(68.5, over - 0.8, 140.3 + s * 0.76, 2.9, 0.3, 0.02, { ...cloth, color: scale(TINT.cloth, 0.86) }, "");
  for (const s of [-1, 1]) for (const q of [-1, 1]) mesh.bar([68.5 + s * 1.3, over, 140.3 + q * 0.6], [68.5 + s * 1.3, over - 0.82, 140.3 + q * 0.6], 0.05, board(mesh, 0.55, TINT.wood), 5);
  for (let i = 0; i < 5; i++) {
    const [x, z] = [67.4 + (i % 3) * 1.1, 139.85 + (i % 2) * 0.9];
    mesh.lathe(x, over - 0.89, z, [[0, 0], [0.17, 0.005], [0.2, 0.03]], plain(mesh, i % 2 ? CELLAR.blue : TINT.pale), 11);
  }
  for (const [x, z] of [[67.8, 140.3], [69.3, 140.3]] as const) {
    mesh.lathe(x, over - 1.22, z, [[0.035, 0], [0.04, 0.22], [0.1, 0.3], [0.12, 0.35], [0, 0.36]], plain(mesh, TINT.cloth), 7);
    mesh.lathe(x, over - 1.4, z, [[0, 0], [0.045, 0.1], [0.02, 0.18]], { color: TINT.gold, glow: 3, map: FINE_STROKES, id: mesh.freshId() }, 6);
    lamps.push(glim(x, over - 1.5, z, "#ffbe62", 1.7, 10));
    yard.halos.push({ at: [x, over - 1.32, z], size: 0.6, color: TINT.gold });
  }
  for (const [x, z, turn] of [[67.4, 138.8, 0], [69.5, 138.9, 0.2], [67.6, 141.8, 3.1], [69.7, 141.7, 2.9]] as const) {
    const chair = new PaintMesh([[0, 0, 0, 0]], { next: Math.floor(next() * 250) });
    chair.box(0, 0.44, 0, 0.44, 0.05, 0.42, board(chair, 0.85), "");
    for (const s of [-1, 1]) for (const q of [-1, 1]) chair.box(s * 0.18, 0, q * 0.17, 0.045, q < 0 ? 0.98 : 0.45, 0.045, board(chair, 0.6), "");
    for (const up of [0.62, 0.84]) chair.box(0, up, -0.17, 0.38, 0.09, 0.03, board(chair, 0.95), "");
    place(mesh, headDown(chair), [x, over, z], turn);
  }
  lampPost(yard, x1 - 0.3, y, 143.3, -1.5, 2.3, { power: 1.8, radius: 9 });
  lampPost(yard, x1 - 0.3, y, 138.6, -1.5, 2.3, { power: 1.4, radius: 8, halo: 0.5 });
}

// ---------- Houses that hang ----------

/** One of them, told from the middle of the floor on which he lands. */
export function hangingHouse(yard: Yard, name: HangingName, level: Level, far: typeof farHouse): void {
  const { mesh, next } = yard;
  const { hw, hd } = HANGING[name];
  const seed = Number(name.slice(-1));
  const own = new PaintMesh([[0, 0, 0, 0]], { next: seed * 57 });
  far({ mesh: own, next: random(seed * 91) }, 0, 0, [hw * 2 - 0.1, hd * 2 - 0.1], 0, seed === 3 ? 3 : 2);
  // Its flat top with whatever stood on that goes; a proper roof takes its place, and hangs into the depth.
  const kept: number[] = [];
  const deepest = -(seed === 3 ? 9 : 6) - 0.7;
  for (let at = 0; at < own.data.length; at += STRIDE * 3) {
    const ups = [1, 1 + STRIDE, 1 + STRIDE * 2].map((o) => own.data[at + o]!);
    if (Math.max(...ups) > 0.08 || Math.min(...ups) < deepest) continue;
    for (let o = 0; o < STRIDE * 3; o++) kept.push(own.data[at + o]!);
  }
  for (const v of kept) mesh.data.push(v);
  const roof = new PaintMesh([[0, 0, 0, 0]], { next: seed * 61 });
  hipped(roof, hw, hd, -deepest - 0.4, 2.6 + (seed % 2), next);
  roof.box(hw * 0.4, -deepest + 0.6, 0, 0.6, 2.1, 0.6, { color: TINT.brick, skin: Skin.brick, id: roof.freshId() }, "b");
  for (const v of headDown(roof).data) mesh.data.push(v);
  const edges: Edges = { x0: -hw, x1: hw, z0: -hd, z1: hd, y: 0 };
  mesh.box(0, -0.5, 0, hw * 2 - 0.06, 0.48, hd * 2 - 0.06, { color: scale(TINT.concrete, 0.8), skin: Skin.stone, id: mesh.freshId() }, "t");
  cellarFloor(mesh, edges, 320 + seed, seed % 2 ? CELLAR.stone : CELLAR.tile);
  kerb(yard, edges, 0.26, CELLAR.stone);
  chains(mesh, hw, hd, 30);
  for (const wall of level.walls) if (wall.mover === name && wall.shape === "box") {
    // Stubs of the cellar walls, broken in steps.
    for (const [dx, dz, h] of [[-0.5, -0.5, 1], [0.5, -0.5, 0.82], [0.5, 0.5, 0.93], [-0.5, 0.5, 0.74]] as const) mesh.box(wall.x + dx * wall.hw, 0, wall.z + dz * wall.hd, wall.hw, (wall.high - 0.02) * h, wall.hd, { color: scale(TINT.brick, 0.75 + next() * 0.3), skin: Skin.brick, id: mesh.freshId() }, "b");
  }
  // A lamp on a hook in one corner, where it is in nobody's way.
  const [lx, lz] = [hw - 0.3, seed === 3 ? -hd + 0.3 : hd - 0.3];
  mesh.bar([lx, 0, lz], [lx, 2.2, lz], 0.04, plain(mesh, TINT.iron), 5);
  lantern(yard, [lx - 0.2, 2.16, lz], { power: 1.5, radius: 7 });
  mesh.bar([lx, 2.18, lz], [lx - 0.2, 2.18, lz], 0.018, plain(mesh, TINT.iron), 4);
  if (seed !== 3) crate(yard, -hw + 0.55, 0, -hd + 0.5, [0.6, 0.45, 0.5], 0.3, TINT.dark);
}

// ---------- The gallery of doors ----------

function gallery(yard: Yard): void {
  const { mesh, next } = yard;
  const { x0, x1, z0, z1, y } = GALLERY;
  mesh.box((x0 + x1) / 2, y - 0.5, (z0 + z1) / 2, x1 - x0, 0.44, z1 - z0, { color: scale(TINT.concrete, 0.7), skin: Skin.stone, id: mesh.freshId() }, "t");
  for (let i = 0; i < 26; i++) for (let z = z0; z < z1 - 0.1; ) {
    const long = Math.min(z1 - z, 2 + next() * 3);
    const [a, b] = [x0 + (i * (x1 - x0)) / 26, x0 + ((i + 1) * (x1 - x0)) / 26];
    mesh.quad([a + 0.008, y, z + long - 0.015], [b - 0.008, y, z + long - 0.015], [b - 0.008, y, z], [a + 0.008, y, z], board(mesh, 0.6 + next() * 0.34, TINT.wood), [0, 1, 0]);
    z += long;
  }
  // A long carpet down the middle, with a border, worn through where everybody walked.
  for (let i = 0; i < 18; i++) {
    const z = z0 + 0.2 + i * 0.86;
    mesh.quad([99.7, y + 0.02, z + 0.86], [102.5, y + 0.02, z + 0.86], [102.5, y + 0.02, z], [99.7, y + 0.02, z], { color: scale(PAINTED.velvet, 0.75 + (i % 2) * 0.14), map: FINE_STROKES, id: mesh.freshId() }, [0, 1, 0]);
    for (const x of [99.84, 102.36]) mesh.quad([x - 0.07, y + 0.026, z + 0.86], [x + 0.07, y + 0.026, z + 0.86], [x + 0.07, y + 0.026, z], [x - 0.07, y + 0.026, z], { color: i % 2 ? TINT.ochre : CELLAR.blue, map: FINE_STROKES, id: mesh.freshId() }, [0, 1, 0]);
    mesh.quad([100.7, y + 0.026, z + 0.43], [101.1, y + 0.026, z + 0.75], [101.5, y + 0.026, z + 0.43], [101.1, y + 0.026, z + 0.11], { color: blend(TINT.ochre, PAINTED.velvet, 0.4), map: FINE_STROKES, id: mesh.freshId() }, [0, 1, 0]);
  }
  // Nowhere higher than his chest: the eye that follows him looks over them.
  papered(yard, x0 + 0.08, y, 159.4, 5.4, 1.45, Math.PI / 2, CELLAR.paper);
  papered(yard, x0 + 0.08, y, 167.6, 7.6, 1.35, Math.PI / 2, CELLAR.paper);
  papered(yard, x1 - 0.08, y, 160, 6.4, 1.35, -Math.PI / 2, CELLAR.paper);
  papered(yard, x1 - 0.08, y, 168.4, 6, 1.5, -Math.PI / 2, CELLAR.paper);
  for (const x of [97.6, 104.4]) papered(yard, x, y, z1 - 0.08, 3, 1.2, Math.PI, CELLAR.paper);
  for (const x of [97.4, 104.8]) papered(yard, x, y, z0 + 0.08, 2.2, 0.8, 0, CELLAR.paper);
  // Pictures that hang on after everything, and lamps with shades.
  for (const [x, z, s] of [[x0 + 0.18, 158.2, 1], [x0 + 0.18, 166, 1], [x0 + 0.18, 169.6, 1], [x1 - 0.18, 158.6, -1], [x1 - 0.18, 166.8, -1]] as const) {
    mesh.box(x, y + 0.42, z, 0.05, 0.7, 0.56, plain(mesh, TINT.ochre), "");
    mesh.box(x + s * 0.02, y + 0.49, z, 0.04, 0.56, 0.42, { color: blend(CELLAR.blue, PAINTED.night, next()), map: LONG_STROKES, id: mesh.freshId() }, "");
    mesh.box(x + s * 0.03, y + 0.6, z + 0.05, 0.03, 0.24, 0.12, plain(mesh, TINT.cloth), "");
  }
  for (const [x, z, s] of [[x0 + 0.25, 162.6, 1], [x1 - 0.25, 163.9, -1], [x0 + 0.25, 171.6, 1], [x1 - 0.25, 157.2, -1]] as const) {
    mesh.bar([x, y, z], [x, y + 2, z], 0.028, plain(mesh, TINT.ochre), 6);
    mesh.lathe(x, y, z, [[0.17, 0], [0.15, 0.05], [0.03, 0.09]], plain(mesh, TINT.ochre), 9);
    mesh.bar([x, y + 2, z], [x + s * 0.2, y + 2.32, z], 0.025, plain(mesh, TINT.ochre), 5);
    mesh.lathe(x + s * 0.2, y + 2.06, z, [[0.2, 0], [0.11, 0.24], [0, 0.25]], { color: TINT.gold, glow: 1.5, map: FINE_STROKES, id: mesh.freshId() }, 9);
    yard.lamps.push(glim(x + s * 0.6, y + 2, z, "#ffbe62", 1.6, 8.5));
    yard.halos.push({ at: [x + s * 0.2, y + 2.15, z], size: 0.5, color: TINT.gold });
  }
  // Four doors in their frames. A fifth looks just the same.
  const colors = [hex("#3f6f7c"), PAINTED.velvet, hex("#5a6b3a"), hex("#6b4a78")] as const;
  for (const [i, { x, z }] of DOORS.entries()) {
    const wood = board(mesh, 0.78, TINT.dark);
    for (const s of [-1, 1]) mesh.box(x + s * 0.66, y, z, 0.18, 2.3, 0.26, wood, "b");
    mesh.box(x, y + 2.22, z, 1.5, 0.18, 0.28, { ...wood, id: mesh.freshId() }, "");
    mesh.box(x, y, z, 1.5, 0.05, 0.34, { ...wood, id: mesh.freshId() }, "b");
    const color = colors[i]!;
    mesh.box(x, y + 0.04, z, 1.14, 2.18, 0.07, { color, skin: Skin.wood, map: LONG_STROKES, id: mesh.freshId() }, "");
    for (const s of [-1, 1]) for (const [up, h] of [[0.24, 0.72], [1.14, 0.88]] as const) for (const dx of [-0.27, 0.27]) mesh.box(x + dx, y + up, z + s * 0.045, 0.4, h, 0.025, { color: scale(color, 0.72), skin: Skin.wood, map: FINE_STROKES, id: mesh.freshId() }, "");
    for (const s of [-1, 1]) mesh.lathe(x + 0.44, y + 1, z + s * 0.1, [[0, 0], [0.05, 0.035], [0.05, 0.06], [0, 0.09]], plain(mesh, TINT.ochre), 8);
  }
  fern(yard, 96.7, pot(yard, 96.7, y, 171.4, 0.26), 171.4, 0.8, 13);
  fern(yard, 105.3, pot(yard, 105.3, y, 171.4, 0.26), 171.4, 0.8, 13);
  rag(yard, 98.6, y, 163.4, 0.35, TINT.slate);
  const own = new PaintMesh([[0, 0, 0, 0]], { next: 1500 });
  const [hw, hd] = [(x1 - x0) / 2, (z1 - z0) / 2];
  const low = house(own, { x0: -hw, x1: hw, z0: -hd, z1: hd, y: 8 }, { floors: 1, seed: 35, wall: "redbrick", ragged: 0.4 });
  for (let at = 1; at < own.data.length; at += STRIDE) own.data[at]! -= low - 0.8;
  hipped(own, hw, hd, 8 - low + 0.7, 3.4, next);
  place(mesh, headDown(own), [(x0 + x1) / 2, y - 0.05, (z0 + z1) / 2]);
}

// ---------- The scales, the scaffold and the yard ----------

/** Where the beam of the scales rests, and how long each arm is. */
export const BEAM = { x: (SCALES.x + SCALES.other) / 2, y: 20.5, z: 181.4, arm: (SCALES.other - SCALES.x) / 2 } as const;
function scalesPost(yard: Yard): void {
  const { mesh } = yard;
  const iron: Look = { color: scale(TINT.ochre, 0.62), map: LONG_STROKES, id: mesh.freshId() };
  mesh.lathe(BEAM.x, -16, BEAM.z, [[0.3, 0], [1.3, 3], [1.3, 4], [0.7, 5], [0.55, 14], [0.75, 14.3], [0.75, 14.8], [0.45, 15.2], [0.36, 33], [0.6, 33.6], [0.6, 34.4], [0.2, 35], [0.12, 38.6], [0.35, 38.9], [0, 39.8]], iron, 14);
  mesh.bar([BEAM.x, BEAM.y, BEAM.z], [BEAM.x, BEAM.y, SCALES.z - 0.3], 0.16, iron, 8);
  for (const up of [-6, 2, 10]) mesh.lathe(BEAM.x, up, BEAM.z, [[0.5, 0], [0.7, 0.1], [0.7, 0.3], [0.5, 0.4]], plain(mesh, TINT.ochre), 14);
  lantern(yard, [BEAM.x - 0.9, 14.2, BEAM.z - 0.4], { size: 1.3, power: 1.6, radius: 10 });
  mesh.bar([BEAM.x, 14.3, BEAM.z], [BEAM.x - 0.9, 14.25, BEAM.z - 0.4], 0.03, plain(mesh, TINT.iron), 4);
}
/** A pan of the scales on four chains, told from the middle of its floor. */
export function pan(yard: Yard, up: number): void {
  const { mesh, next } = yard;
  const r = SCALES.half;
  const brass: Look = { color: scale(TINT.ochre, 0.7), map: LONG_STROKES, id: mesh.freshId() };
  mesh.box(0, -0.16, 0, r * 2, 0.15, r * 2, brass, "");
  for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) mesh.quad([-r + 0.12 + i * 0.84, 0.004, -r + 0.12 + (k + 1) * 0.84 - 0.04], [-r + 0.12 + (i + 1) * 0.84 - 0.04, 0.004, -r + 0.12 + (k + 1) * 0.84 - 0.04], [-r + 0.12 + (i + 1) * 0.84 - 0.04, 0.004, -r + 0.12 + k * 0.84], [-r + 0.12 + i * 0.84, 0.004, -r + 0.12 + k * 0.84], { color: scale(TINT.ochre, 0.46 + ((i + k) % 2) * 0.12 + next() * 0.08), map: FINE_STROKES, id: 1 + ((i * 37 + k * 11) % 253) }, [0, 1, 0]);
  mesh.lathe(0, -0.9, 0, [[0, 0], [0.5, 0.15], [1.6, 0.6], [1.9, 0.76]], { ...brass, color: scale(TINT.ochre, 0.5), id: mesh.freshId() }, 16);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    mesh.lathe(sx * (r - 0.1), -0.02, sz * (r - 0.1), [[0.1, 0], [0.1, 0.2], [0, 0.24]], brass, 7);
    mesh.bar([sx * (r - 0.1), 0.1, sz * (r - 0.1)], [0, up, 0], 0.035, plain(mesh, TINT.iron), 4);
  }
}
export const PAN_ROPE = 8.6;

function scaffoldWay(yard: Yard): void {
  const { mesh, next } = yard;
  const { x0, x1, z0, z1, y } = SCAFFOLD;
  const pole = plain(mesh, scale(TINT.steel, 0.7));
  const bays = 11;
  for (let i = 0; i <= bays; i++) {
    const x = x0 + 0.15 + ((x1 - x0 - 0.3) * i) / bays;
    for (const z of [z0 - 0.06, z1 + 0.06]) {
      mesh.bar([x, y - 9 - next() * 5, z], [x, y + 1.15 + (i % 3 === 0 ? 1.5 : 0), z], 0.045, pole, 6);
      if (i < bays) {
        const to = x + (x1 - x0 - 0.3) / bays;
        for (const up of [0.55, 1.05]) mesh.bar([x, y + up, z], [to, y + up, z], 0.032, pole, 5);
        for (const down of [0.25, 3, 5.8]) mesh.bar([x, y - down, z], [to, y - down, z], 0.036, pole, 5);
        if (i % 2 === 0) mesh.bar([x, y - 5.8, z], [to, y - 3, z], 0.026, pole, 4);
        else mesh.bar([x, y - 3, z], [to, y - 0.25, z], 0.026, pole, 4);
      }
    }
    for (const down of [0.2, 3, 5.8]) mesh.bar([x, y - down, z0 - 0.3], [x, y - down, z1 + 0.3], 0.036, pole, 5);
  }
  for (let row = 0; row < 8; row++) for (let x = x0; x < x1 - 0.05; ) {
    const long = Math.min(x1 - x, 2.2 + next() * 2);
    const d = (z1 - z0) / 8;
    mesh.box(x + long / 2, y - 0.07, z0 + (row + 0.5) * d, long - 0.025, 0.07, d - 0.03, board(mesh, 0.66 + next() * 0.42), "");
    x += long;
  }
  for (const [x, z] of [[96.4, z1 - 0.1], [90, z0 + 0.1], [82.6, z1 - 0.1], [76, z0 + 0.1]] as const) lampPost(yard, x, y, z, z > 178 ? 3.1 : 0, 2.4, { power: 1.7, radius: 9 });
  sacks(yard, 87, y, z1 - 0.6, 5);
  bucket(yard, 93.4, y, z0 + 0.4, 0.2);
  timber(yard, 79.4, y, z1 - 0.65, 2.8, 2, 0);
}

function craneYard(yard: Yard, slab: typeof rawSlab, level: Level): void {
  const { mesh, next } = yard;
  const { x0, x1, z0, z1, y } = YARD;
  slab(yard, (x0 + x1) / 2, y, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, { thick: 0.5 });
  for (const x of [58, 64.6, 71.4]) for (const z of [172.6, 183.4]) column(yard, x, z, 0.32, -4 - next() * 4, y - 0.5);
  slab(yard, 65, y - 5.4, 178, 7.4, 5.6);
  scaffold(yard, 57.6, 72, 185.4, 1.2, y - 9, y + 1.6);
  sacks(yard, 61, y - 5.4, 176, 6);
  floorLight(yard, 63, y, 173.6, 0.5, 0.5, 0.7);
  floorLight(yard, 69.4, y, 179.6, 0.5, 0.5, 0.7);
  for (const { x, z, hw, hd, high } of BRICKS) {
    // A pallet of bricks, cross upon cross, bound with tape.
    mesh.box(x, y, z, hw * 2, 0.12, hd * 2, board(mesh, 0.7), "b");
    const rows = Math.round((high - 0.14) / 0.17);
    for (let row = 0; row < rows; row++) {
      const long = hw > hd;
      const [n, m] = [Math.round((hw * 2) / (row % 2 === Number(long) ? 0.3 : 0.24)), Math.round((hd * 2) / (row % 2 === Number(long) ? 0.24 : 0.3))];
      for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
        if (i > 0 && i < n - 1 && k > 0 && k < m - 1 && row < rows - 1) continue;
        if (row === rows - 1 && next() < 0.15) continue;
        mesh.box(x - hw + ((i + 0.5) * hw * 2) / n, y + 0.13 + row * 0.17, z - hd + ((k + 0.5) * hd * 2) / m, (hw * 2) / n - 0.015, 0.16, (hd * 2) / m - 0.015, { color: scale(TINT.brick, 0.72 + next() * 0.6), map: FINE_STROKES, id: 1 + ((i * 31 + k * 7 + row * 53) % 253) }, "b");
      }
    }
  }
  const big = new PaintMesh([[0, 0, 0, 0]], { next: 1600 });
  mixer({ ...yard, mesh: big }, 0, 0, 0);
  place(mesh, big, [MIXER.x, y, MIXER.z], 0.7, 1.45);
  // Hoardings of boards round two sides, scribbled over, one of them loose.
  for (const wall of level.walls) if (wall.tag === "hoarding" && wall.shape === "box") {
    const along = wall.hw > wall.hd;
    const long = (along ? wall.hw : wall.hd) * 2;
    const n = Math.round(long / 0.26);
    for (let i = 0; i < n; i++) {
      const at = ((i + 0.5) / n - 0.5) * long;
      mesh.box(wall.x + (along ? at : 0), y, wall.z + (along ? 0 : at), along ? long / n - 0.02 : 0.06, 1.95 + next() * 0.15, along ? 0.06 : long / n - 0.02, board(mesh, 0.62 + next() * 0.46, i % 7 === 3 ? CELLAR.blue : TINT.plank), "b");
    }
    for (const up of [0.4, 1.6]) mesh.box(wall.x + (along ? 0 : -0.07), y + up, wall.z + (along ? -0.07 : 0), along ? long : 0.07, 0.1, along ? 0.07 : long, board(mesh, 0.5, TINT.wood), "");
  }
  // The post of the brake; its handle moves. A gallows of girders stands over the middle, for what hangs there.
  mesh.lathe(BRAKE.x, y, BRAKE.z, [[0.34, 0], [0.34, 0.1], [0.16, 0.14], [0.13, 1.2], [0.19, 1.24], [0.19, 1.36], [0, 1.38]], plain(mesh, hex("#b0703a")), 10);
  for (let i = 0; i < 14; i++) {
    const a = round(i / 14);
    const on = (h: number, r: number): Vec3 => [BRAKE.x + Math.sin(h) * r, y + 0.014, BRAKE.z + Math.cos(h) * r];
    if (i % 2 === 0) mesh.quad(on(a, BRAKE.r - 0.18), on(a, BRAKE.r), on(a + 0.42, BRAKE.r), on(a + 0.42, BRAKE.r - 0.18), { color: TINT.ochre, map: FINE_STROKES, id: mesh.freshId() }, [0, 1, 0]);
  }
  const steel = plain(mesh, hex("#b0703a"));
  for (const z of [171.3, 184.6]) mesh.bar([BRAKE.x, y, z], [BRAKE.x, y + 7.4, z + (z > 178 ? -0.6 : 0.6)], 0.14, steel, 6);
  mesh.bar([BRAKE.x, y + 7.4, 171.9], [BRAKE.x, y + 7.4, 184], 0.14, steel, 6);
  mesh.bar([BRAKE.x, y + 6, 171.6], [BRAKE.x, y + 7.3, 173.2], 0.07, steel, 4);
  mesh.bar([BRAKE.x, y + 6, 184.3], [BRAKE.x, y + 7.3, 182.7], 0.07, steel, 4);
  lampPost(yard, 56.5, y, 171.3, 0.8, 2.6, { power: 1.8, radius: 9 });
  lampPost(yard, 56.5, y, 184.6, 2.2, 2.6, { power: 1.4, radius: 9 });
  lampPost(yard, 72.7, y, 175.4, -1.6, 2.5, { power: 1.6, radius: 9 });
  lampString(yard, [57, y + 3, 184.7], [72.8, y + 3.2, 184.7], 0.7, 11, { power: 0.6, radius: 7 });
  for (const x of [57, 72.8]) mesh.bar([x, y, 184.7], [x, y + 3.2, 184.7], 0.045, board(mesh, 0.5, TINT.wood), 5);
  bricks(yard, 58, y, 171.8, 0.3);
  timber(yard, 69.6, y, 171.7, 3, 2, 0.04);
  bucket(yard, 63.4, y, 184.3, 0.22);
  for (const x of [57.2, 60, 63]) rebar(yard, x, y, 170.85, 0.12, 0.8);
  cable(yard, [[65.4, 177.8], [66.6, 179.4], [68, 179], [70, 181.6]], y);
}

/** All of it that never moves. */
export function under(yard: Yard, level: Level, slab: typeof rawSlab): void {
  hut(yard, level);
  main(yard);
  pantry(yard);
  gallery(yard);
  scalesPost(yard);
  scaffoldWay(yard);
  craneYard(yard, slab, level);
  // The lanterns of the houses that hang: they swing a little, and their light does not.
  for (const [i, { x, y, z, hw, hd }] of Object.values(HANGING).entries()) yard.lamps.push(glim(x + hw - 0.6, y + 2, z + (i === 2 ? -1 : 1) * (hd - 0.5), "#ffbe62", 2, 9), glim(x - 0.8, y + 1.8, z, "#f0a860", 1.1, 7));
  // Along the round of the crane there is a little light at every place, as if the lanterns of the slab carried it.
  for (let i = 0; i <= 9; i++) {
    const { x, z } = onHook(HOOK.from + ((HOOK.to - HOOK.from) * i) / 9);
    yard.lamps.push(glim(x, HOOK.y + 2, z, "#ffbe62", 1.25, 9));
  }
  // Light comes from below here: the drowned town has all its lamps lit.
  for (const [x, z] of [[40, 138], [47, 146], [56, 141], [66, 137], [73, 145], [84.7, 139], [94, 137], [104, 139], [102.6, 149.6], [98, 160], [104, 168]] as const) yard.lamps.push(glim(x, -9, z, "#e89a4c", 0.85, 10));
}
/** Broken brick under what was cut out of a house. */
export const ragged = brokenEdge;
