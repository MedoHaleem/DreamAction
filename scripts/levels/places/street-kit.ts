import { type Frame, put } from "../../../src/levels/places/street-plan";
import { building, dish } from "../../../src/ui/campaign/town/buildings";
import { details } from "../../../src/ui/campaign/town/details";
import { C, type Halo, type Sign, type TownScene } from "../../../src/ui/campaign/town/kit";
import type { Building, Shop, Wall } from "../../../src/ui/campaign/town/layout";
import { blend, FINE_STROKES, hex, type Look, PaintMesh, random, type Rgb, sagging, scale, Skin, STRIDE, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Glim, glim, type Shade } from "../mood";
import type { Line } from "./street-canvas";

/** What the erased street is built with: the town's own houses, turned to stand along a stretch, and a pencil drawing of each. */

export interface Set_ {
  mesh: PaintMesh;
  /** The drawing underneath, which shows where the paint is gone. */
  pencil: Line[];
  lamps: Glim[];
  shades: Shade[];
  halos: Halo[];
  signs: Sign[];
}
export const createSet = (): Set_ => ({ mesh: new PaintMesh(), pencil: [], lamps: [], shades: [], halos: [], signs: [] });
export const sceneOf = (mesh = new PaintMesh()): TownScene => ({ mesh, far: { groups: [], last: { z: 0, y: 0 } }, loose: [], signs: [], halos: [], pillars: [], houses: [] });

export interface Placing {
  x: number;
  y?: number;
  z: number;
  heading: number;
  size?: number | Vec3;
}
/** A place told by the frame of its stretch, with its heading measured from there. */
export const inPlace = (frame: Frame, side: number, forth: number, turn = 0, y = 0, size: number | Vec3 = 1): Placing => {
  const { x, z } = put(frame, side, forth);
  return { x, y, z, heading: frame.turn + turn, size };
};
export function mover({ x, y = 0, z, heading, size = 1 }: Placing): { at(p: Vec3): Vec3; way(n: Vec3): Vec3 } {
  const [c, s] = [Math.cos(heading), Math.sin(heading)];
  const [kx, ky, kz] = typeof size === "number" ? [size, size, size] : size;
  return {
    at: ([px, py, pz]) => [x + px * kx * c + pz * kz * s, y + py * ky, z - px * kx * s + pz * kz * c],
    way: ([nx, ny, nz]) => [nx * c + nz * s, ny, -nx * s + nz * c],
  };
}
type Tint = (color: Rgb, skin: number, glow: number) => Rgb;

const wrap = (n: number): number => n - Math.floor(n);
/** Copies a model to its place. Round things of the town know their axis from a table that a level does not have; here their strokes lie flat. */
export function stampAt(into: PaintMesh, { data }: PaintMesh, placing: Placing, { tint, id }: { tint?: Tint; id?: number } = {}): void {
  const { at, way } = mover(placing);
  const ids = new Map<number, number>();
  const lee = way([0, 0, 1]);
  const blows = lee[0] * 0.6 + lee[2] * 0.8 >= 0 ? 1 : -1;
  for (let i = 0; i < data.length; i += STRIDE) {
    const [p, n]: [Vec3, Vec3] = [[data[i]!, data[i + 1]!, data[i + 2]!], [data[i + 3]!, data[i + 4]!, data[i + 5]!]];
    const [own, map, glow, skin] = [data[i + 9]!, data[i + 10]!, data[i + 11]!, data[i + 12]!];
    if (!ids.has(own)) ids.set(own, id ?? into.freshId());
    let color: Rgb = [data[i + 6]!, data[i + 7]!, data[i + 8]!];
    const [q, m] = [at(p), way(n)];
    if (skin === Skin.room) {
      // A lit pane carries the middle of the room behind it, within eight metres along the wall; that has moved with the house.
      const along = Math.abs(n[0]) > 0.6 ? 2 : 0;
      const middle = color[0] * 8 + 8 * Math.floor((p[along] - color[0] * 8) / 8 + 0.5);
      const there = at(along === 2 ? [p[0], p[1], middle] : [middle, p[1], p[2]]);
      // Few homes are awake here, and most of them by the light of a tube.
      color = [wrap((Math.abs(m[0]) > 0.6 ? there[2] : there[0]) / 8), color[1], wrap(color[1] * 13.7) > 0.3 ? 0.9 : color[2]];
    } else if (tint) color = tint(color, skin, glow);
    into.data.push(...q, ...m, ...color, ids.get(own)!, map > 0 && map < 200 ? FINE_STROKES : map, glow, skin, data[i + 13]! * blows);
  }
}

const inside = (n: number, axis: number, lo: number, hi: number, corners: number[][]): number[][] => {
  const cut = (list: number[][], at: number, keep: 1 | -1): number[][] => list.flatMap((a, i) => {
    const b = list[(i + 1) % list.length]!;
    const [da, db] = [(a[axis]! - at) * keep, (b[axis]! - at) * keep];
    const cross = da * db < 0 ? [a.map((v, k) => (k < n ? v + ((b[k]! - v) * da) / (da - db) : v))] : [];
    return da >= 0 ? [a, ...cross] : cross;
  });
  return cut(cut(corners, lo, 1), hi, -1);
};
/** What of a mesh lies between two planes across an axis. */
export function slice(mesh: PaintMesh, axis: 0 | 1 | 2, lo: number, hi: number): PaintMesh {
  const out = new PaintMesh();
  for (let i = 0; i < mesh.data.length; i += STRIDE * 3) {
    const corners = [0, 1, 2].map((k) => mesh.data.slice(i + k * STRIDE, i + (k + 1) * STRIDE));
    const left = inside(6, axis, lo, hi, corners);
    for (let k = 1; k + 1 < left.length; k++) out.data.push(...left[0]!, ...left[k]!, ...left[k + 1]!);
  }
  return out;
}
/** Everything whose triangles lie wholly within a box, taken over from another mesh and set around the origin. */
export function within(mesh: PaintMesh, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], [z0, z1]: readonly [number, number], by: Vec3): PaintMesh {
  const out = new PaintMesh();
  for (let i = 0; i < mesh.data.length; i += STRIDE * 3) {
    let all = true;
    for (let k = 0; k < 3 && all; k++) {
      const [x, y, z] = [mesh.data[i + k * STRIDE]!, mesh.data[i + k * STRIDE + 1]!, mesh.data[i + k * STRIDE + 2]!];
      all = x >= x0 && x <= x1 && y >= y0 && y <= y1 && z >= z0 && z <= z1;
    }
    if (!all) continue;
    for (let k = 0; k < STRIDE * 3; k += STRIDE) {
      const corner = mesh.data.slice(i + k, i + k + STRIDE);
      for (let n = 0; n < 3; n++) corner[n]! -= by[n]!;
      out.data.push(...corner);
    }
  }
  return out;
}

/** The outlines of all larger flat pieces, as somebody would pencil them in before painting: a little too long at the corners. */
export function sketchOf({ data }: PaintMesh, { least = 0.42, area = 0.4, over = 0.05, wide = 1 } = {}): Line[] {
  const known = new Set<string>();
  const lines: Line[] = [];
  const corner = (i: number): Vec3 => [data[i]!, data[i + 1]!, data[i + 2]!];
  const same = (a: Vec3, b: Vec3): boolean => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-4;
  const gap = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (let i = 0; i + STRIDE * 6 <= data.length; i += STRIDE * 3) {
    const [a, b, c, a2, c2, d] = [0, 1, 2, 3, 4, 5].map((k) => corner(i + k * STRIDE)) as [Vec3, Vec3, Vec3, Vec3, Vec3, Vec3];
    if (!same(a, a2) || !same(c, c2) || data[i + 9] !== data[i + STRIDE * 3 + 9]) continue;
    i += STRIDE * 3;
    const [u, v] = [gap(a, b), gap(b, c)];
    // Seen from below and from above there is nothing to draw but the outline that the sides give.
    if (Math.min(u, v) < least || u * v < area || Math.abs(data[i + 4]!) > 0.6) continue;
    for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]] as const) {
      const key = [p, q].map((one) => one.map((n) => Math.round(n * 9)).join()).sort().join("|");
      if (known.has(key)) continue;
      known.add(key);
      const k = (over + 0.02 * ((lines.length * 7) % 5)) / (gap(p, q) || 1);
      lines.push({ a: [p[0] - (q[0] - p[0]) * k, Math.max(0.01, p[1] - (q[1] - p[1]) * k), p[2] - (q[2] - p[2]) * k], b: [q[0] + (q[0] - p[0]) * k, Math.max(0.01, q[1] + (q[1] - p[1]) * k), q[2] + (q[2] - p[2]) * k], wide: wide * (0.8 + 0.12 * ((lines.length * 3) % 5)) });
    }
  }
  return lines;
}

const lumOf = (c: Rgb): number => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
/** Colours of this night: brick goes to plum and umber, plaster to grey-green, and all of it is worn. */
export const nightly = (dark: number, lean: Rgb): Tint => (color, skin, glow) => {
  if (glow > 0) return color;
  const l = lumOf(color);
  const grey: Rgb = [l * lean[0], l * lean[1], l * lean[2]];
  return scale(blend(color, grey, skin === Skin.brick ? 0.34 : 0.55), dark);
};
export const LEANS = { plum: [1.22, 0.74, 1.06], teal: [0.8, 1.06, 1.06], umber: [1.2, 0.92, 0.84] } as const satisfies Record<string, Rgb>;

export interface HouseSpec {
  from: number;
  to: number;
  floors: number;
  wall: Wall;
  shops?: readonly Shop[];
  redTop?: boolean;
  seed: number;
  deep?: number;
  /** Which of its other walls has windows too: the one at its near end, at its far end, or both. */
  ends?: "near" | "far" | "both";
  lean?: keyof typeof LEANS;
  dark?: number;
  /** Leaves out the small things that years add, for houses seen from afar. */
  plain?: boolean;
  lattice?: boolean;
}
/** Shutters, doors and shop windows stand out from a wall by a hand; so the wall itself stands back, and one bumps into them. */
const BACK = 0.12;

/** A house beside a stretch: on his left (1) or right (-1), with its front `edge` metres from the middle. */
export function house(set: Set_, frame: Frame, hand: 1 | -1, edge: number, spec: HouseSpec): void {
  const { from, to, deep = 8, floors, ends } = spec;
  const long = to - from;
  const placing = inPlace(frame, hand * (edge + BACK), hand > 0 ? from : to, hand > 0 ? -Math.PI / 2 : Math.PI / 2);
  houseAt(set, placing, long, spec, ends === undefined ? [] : ends === "both" ? ["east", "west"] : (ends === "near") === (hand > 0) ? ["west"] : ["east"]);
  const count = Math.max(1, Math.round(long / 2.6));
  for (let i = 0; i < count; i++) for (const back of [1.6, Math.max(1.7, deep - 1.5)]) {
    const at = put(frame, hand * (edge + back), from + ((i + 0.5) * long) / count);
    set.shades.push({ x: at.x, z: at.z, hw: 1.3, hd: 1.3, high: 3 + floors * 3 });
  }
}
/** A house anywhere: its front lies along the place's own x and looks along its z. */
export function houseAt(set: Set_, placing: Placing, long: number, { floors, wall, shops = [], redTop, seed, deep = 8, lean = "plum", dark = 0.8, plain = false, lattice = false }: HouseSpec, sides: Building["sides"] = []): void {
  const scene = sceneOf();
  building(scene, { id: lattice ? "n3" : `street-${seed}`, x: [0, long], z: [-deep, 0], floors, wall, front: "south", sides, shops, ...(redTop && { redTop }), seed });
  if (!plain) for (const one of scene.houses) details(scene, one);
  settle(set, { ...scene, mesh: fromBelow(scene.mesh) }, placing, nightly(dark, LEANS[lean]));
}
/** Leaves out small faces that nobody in the street can see: the backs of bars and cords, the tops of all that hangs above him, and the edges of thin things high up. */
function fromBelow({ data }: PaintMesh): PaintMesh {
  const out = new PaintMesh();
  for (let i = 0; i < data.length; i += STRIDE * 3) {
    const [a, b, c] = [0, 1, 2].map((k): Vec3 => [data[i + k * STRIDE]!, data[i + k * STRIDE + 1]!, data[i + k * STRIDE + 2]!]) as [Vec3, Vec3, Vec3];
    const [u, v]: [Vec3, Vec3] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]];
    const n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const size = Math.hypot(...n) || 1e-9;
    if (size < 0.1 && (n[2] / size < -0.3 || (a[1] > 3.2 && n[1] / size > 0.45) || (a[1] > 5.8 && size < 0.016 && Math.abs(n[0]) / size > 0.72))) continue;
    // On the upper floors a finger's breadth is less than a stroke of the brush.
    if (size < (a[1] > 9.4 ? 1e-3 : a[1] > 3.4 ? 2e-4 : 0)) continue;
    for (let k = i; k < i + STRIDE * 3; k++) out.data.push(data[k]!);
  }
  return out;
}
/** Brings a small scene of its own into the level, with its lights, its letters and its drawing. */
export function settle(set: Set_, scene: TownScene, placing: Placing, tint?: Tint, sketch: Parameters<typeof sketchOf>[1] | null = {}): void {
  const { at } = mover(placing);
  const placed = new PaintMesh();
  stampAt(placed, scene.mesh, placing, tint ? { tint } : {});
  const names = new Map<number, number>();
  for (let i = 0; i < placed.data.length; i += STRIDE) {
    const own = placed.data[i + 9]!;
    if (!names.has(own)) names.set(own, set.mesh.freshId());
    placed.data[i + 9] = names.get(own)!;
  }
  set.mesh.take(placed);
  if (sketch) set.pencil.push(...sketchOf(placed, sketch));
  for (const halo of scene.halos) set.halos.push({ ...halo, at: at(halo.at), sway: 0 });
  for (const sign of scene.signs) set.signs.push({ ...sign, corners: sign.corners.map(at) as unknown as Sign["corners"] });
}

/** A house far off or behind others: walls, floors, windows and what stands on the roof. */
export function block(set: Set_, placing: Placing, w: number, d: number, floors: number, seed: number, { tone = "#3a3a4e", awake = 0.16, sketch = true } = {}): void {
  const next = random(seed * 53 + 9);
  const mesh = new PaintMesh();
  const scene = sceneOf(mesh);
  const high = floors * 3 + 0.6;
  const wall = scale(hex(tone), 0.8 + next() * 0.4);
  mesh.box(0, 0, 0, w, high, d, { color: wall, skin: next() > 0.45 ? Skin.brick : Skin.plaster });
  mesh.box(0, high, 0, w + 0.2, 0.5, d + 0.2, { color: scale(wall, 1.25), skin: Skin.stone });
  for (let i = 1; i <= floors; i++) mesh.box(0, i * 3, 0, w + 0.16, 0.26, d + 0.16, { color: scale(wall, 1.35), skin: Skin.stone }, "tb");
  const faces = [[w, d / 2, 0], [d, w / 2, 1], [w, d / 2, 2], [d, w / 2, 3]] as const;
  for (const [long, out, turn] of faces) {
    const { at, way } = mover({ x: 0, z: 0, heading: (turn * Math.PI) / 2 });
    const count = Math.max(1, Math.floor(long / 2.7));
    for (let floor = 0; floor < floors; floor++) for (let i = 0; i < count; i++) {
      const [u, y, lit] = [((i + 0.5) / count - 0.5) * long, floor * 3 + 0.95, next() < awake];
      if (next() < 0.12) continue;
      const pane: Look = lit ? { color: next() > 0.45 ? hex("#8fe0d0") : C.lit, glow: 0.55 + next() * 0.4, id: mesh.freshId() } : { color: scale(C.glass, 1.1), id: mesh.freshId() };
      mesh.quad(at([u - 0.5, y, out + 0.03]), at([u + 0.5, y, out + 0.03]), at([u + 0.5, y + 1.4, out + 0.03]), at([u - 0.5, y + 1.4, out + 0.03]), pane, way([0, 0, 1]));
      if (next() < 0.3 && floor > 0) {
        const place = at([u, 0, out + 0.45]);
        const turned = turn % 2 === 1;
        mesh.box(place[0], y - 0.95, place[2], turned ? 0.9 : 2.2, 0.95, turned ? 2.2 : 0.9, { color: scale(wall, 0.8 + next() * 0.5), skin: Skin.brick }, "");
      }
    }
  }
  if (next() > 0.4) mesh.box(w * 0.2, high + 0.5, 0, 2.4, 2.1, 2.6, { color: scale(wall, 0.9), skin: Skin.brick });
  for (let i = 0; i < 2; i++) dish(mesh, (next() - 0.5) * (w - 2), high + 0.4, (next() - 0.5) * (d - 2), 0.5 + next() * 0.3);
  for (let i = 0; i < 2; i++) mesh.lathe((next() - 0.5) * (w - 2), high + 0.5, (next() - 0.5) * (d - 2), [[0.55, 0], [0.55, 1.2], [0.2, 1.4], [0, 1.4]], { color: hex("#46606e"), map: FINE_STROKES }, 8);
  settle(set, scene, placing, undefined, sketch ? { least: 0.9, area: 0.9 } : null);
}

export const IRON: Look = { color: hex("#2c4048"), map: FINE_STROKES };
/** The light of this street: tubes and mercury lamps, green as old water. */
export const GREEN = "#7ff0d6";
/** A street lamp on its tall pole, bent over the road. */
export function streetLamp(set: Set_, frame: Frame, side: number, forth: number, { reach = 1.7, high = 5.4, power = 2.5, on = true, lean = 0 } = {}): PaintMesh {
  const mesh = new PaintMesh();
  const iron: Look = { ...IRON, id: mesh.freshId() };
  mesh.lathe(0, 0, 0, [[0.2, 0], [0.2, 0.08], [0.14, 0.12], [0.14, 0.95], [0.1, 1.05]], { color: hex("#33505a"), map: FINE_STROKES }, 8);
  mesh.box(0.0, 0.4, 0.135, 0.12, 0.4, 0.02, { color: hex("#1f3038"), map: FINE_STROKES }, "");
  mesh.bar([0, 0.9, 0], [lean, high - 0.5, 0], 0.062, iron, 7);
  mesh.wire([[lean, high - 0.5, 0], [lean + 0.1, high, 0], [lean + reach * 0.45, high + 0.34, 0], [lean + reach, high + 0.4, 0]], 0.045, iron, 6);
  // The head hangs like that of a cobra.
  const [x, y] = [lean + reach, high + 0.4];
  mesh.box(x + 0.2, y - 0.03, 0, 0.72, 0.13, 0.27, { color: hex("#48646c"), map: FINE_STROKES }, "");
  mesh.box(x + 0.26, y - 0.1, 0, 0.5, 0.08, 0.2, { color: hex(on ? "#c8fff0" : "#5f7a80"), glow: on ? 3 : 0, map: FINE_STROKES }, "");
  const placing = inPlace(frame, side, forth, side > 0 ? Math.PI : 0);
  if (!on) return movedTo(mesh, placing);
  const light = mover(placing).at([x + 0.25, y - 0.12, 0]);
  set.lamps.push(glim(...light, GREEN, power, 9.5));
  set.halos.push({ at: light, size: 0.8, color: hex(GREEN) });
  return movedTo(mesh, placing);
}
export function movedTo(mesh: PaintMesh, placing: Placing): PaintMesh {
  const out = new PaintMesh();
  stampAt(out, mesh, placing);
  return out;
}
export function take(set: Set_, mesh: PaintMesh, sketch: Parameters<typeof sketchOf>[1] | null = null): void {
  stampAt(set.mesh, mesh, { x: 0, z: 0, heading: 0 });
  if (sketch) set.pencil.push(...sketchOf(mesh, sketch));
}

export function cable(set: Set_, a: Vec3, b: Vec3, sag: number, r = 0.013): void {
  set.mesh.wire(sagging(a, b, sag, 7), r, { color: hex("#16242c"), map: FINE_STROKES }, 3);
}
/** A flat piece of ground in a stretch. */
export function ground(set: Set_, frame: Frame, [s0, s1]: readonly [number, number], [f0, f1]: readonly [number, number], y: number, look: Look): void {
  const at = (side: number, forth: number): Vec3 => {
    const { x, z } = put(frame, side, forth);
    return [x, y, z];
  };
  // Pieces of some metres, so that what is out of sight is not drawn.
  const [n, m] = [Math.max(1, Math.round((s1 - s0) / 9)), Math.max(1, Math.round((f1 - f0) / 9))];
  const named: Look = { ...look, id: look.id ?? set.mesh.freshId() };
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
    const [a, b, c, d] = [s0 + ((s1 - s0) * i) / n, s0 + ((s1 - s0) * (i + 1)) / n, f0 + ((f1 - f0) * k) / m, f0 + ((f1 - f0) * (k + 1)) / m];
    set.mesh.quad(at(a, d), at(b, d), at(b, c), at(a, c), named, [0, 1, 0]);
  }
}
/** A round piece of ground, or a ring of it. */
export function round(set: Set_, x: number, z: number, [r0, r1]: readonly [number, number], y: number, look: Look, from = 0, to = Math.PI * 2, steps = 40): void {
  const named: Look = { ...look, id: look.id ?? set.mesh.freshId() };
  const n = Math.max(2, Math.round((steps * (to - from)) / (Math.PI * 2)));
  const at = (i: number, r: number): Vec3 => {
    const a = from + ((to - from) * i) / n;
    return [x + Math.sin(a) * r, y, z + Math.cos(a) * r];
  };
  for (let i = 0; i < n; i++) set.mesh.quad(at(i, r1), at(i + 1, r1), at(i + 1, r0), at(i, r0), named, [0, 1, 0]);
}
