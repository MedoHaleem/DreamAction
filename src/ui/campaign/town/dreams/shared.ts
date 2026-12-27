import { between, type Staging, type V3 } from "../ending";
import type { Lamp, Solid } from "../layout";
import { cross, FINE_STROKES, hex, type Look, norm, PaintMesh, Skin, STRIDE, type Vec3 } from "../mesh";
import type { HandPlace, Place } from "../pose";
import { mould, type P3, type Shape } from "../sdf";
import type { Elsewhere } from "../view";

/** Shared types, room helpers, hand/framing math, and centimetre workshop for dream cutscenes. */

/** Something in the picture that is moved by hand, or that comes and goes. */
export interface Thing {
  model: string;
  at: V3;
  /** Turned about its upright axis first, and then tipped towards `heading`. */
  turn?: number;
  tip?: number;
  heading?: number;
  /** `at` is this high above its foot, and it tips around that point. */
  middle?: number;
}

export interface DreamStaging extends Staging {
  things: readonly Thing[];
}

export type Shot = (t: number, tall: boolean) => DreamStaging;

export interface DreamCutscene {
  shots: readonly Shot[];
  room: () => Elsewhere;
  things: Readonly<Record<string, () => PaintMesh>>;
  cuts?: readonly { index: number; at: number }[];
  models?: readonly { name: string; build: () => PaintMesh }[];
}

/** Nobody takes a step in a dream that is heard, and it is never morning. */
export const DREAMT = { onWall: null, dawn: 0, awake: 1, hushed: true } as const;

export const unit = (v: V3): V3 => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

export const mirrored = ([x, y, z]: V3, side: 1 | -1): V3 => [x * side, y, z];

export const own = ({ x, y, z, heading, scale }: Place, [px, py, pz]: V3): V3 => {
  const [c, s, dx, dz] = [Math.cos(heading), Math.sin(heading), px - x, pz - z];
  return [(dx * c - dz * s) / scale, (py - y) / scale, (dx * s + dz * c) / scale];
};

/** A hand that has `point`, in the room's metres, `reach` along its fingers. Directions are the person's own, for a left hand. */
export function hand(place: Place, side: 1 | -1, point: V3, fingers: V3, palm: V3, reach = 0.128): HandPlace {
  const [f, p, at] = [unit(mirrored(fingers, side)), unit(mirrored(palm, side)), own(place, point)];
  return { at: [0, 1, 2].map((i) => at[i]! - f[i]! * reach - p[i]! * 0.029) as [number, number, number], fingers: [...f], palm: [...p] };
}

export const moved = (a: HandPlace, b: HandPlace, k: number): HandPlace =>
  ({ at: between(a.at, b.at, k), fingers: [...unit(between(a.fingers, b.fingers, k))], palm: [...unit(between(a.palm, b.palm, k))] });

export type Range = readonly [number, number];
export type Brick = (x: Range, y: Range, z: Range, look: Look, skip?: string) => void;

export const bricks = (mesh: PaintMesh): Brick => ([x0, x1], [y0, y1], [z0, z1], look, skip = "b") =>
  mesh.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, look, skip);

export const solid = ([x0, x1]: Range, [z0, z1]: Range, h: number): Solid =>
  ({ kind: "box", x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, h });

export const light = (x: number, y: number, z: number, color: string, power: number, radius: number): Lamp =>
  ({ x, y, z, color, power, radius, post: "none", halo: 0 });

/** Two colours of square tiles, laid flat. */
export function tiles(mesh: PaintMesh, [x0, x1]: Range, y: number, [z0, z1]: Range, size: number, colors: readonly [string, string], ids: readonly [number, number]): void {
  const [across, along] = [Math.round((x1 - x0) / size), Math.round((z1 - z0) / size)];
  const [w, d] = [(x1 - x0) / across, (z1 - z0) / along];
  for (let i = 0; i < across; i++) for (let k = 0; k < along; k++) {
    const [x, z, odd] = [x0 + i * w, z0 + k * d, (i + k) % 2];
    mesh.quad([x, y, z + d], [x + w, y, z + d], [x + w, y, z], [x, y, z], { color: hex(colors[odd]!), skin: Skin.stone, id: ids[odd]! }, [0, 1, 0]);
  }
}

/** Building in centimetres; every part is brushed finely, because dreams are seen from close by. */
export function workshop(mesh: PaintMesh) {
  const fine = (look: Look): Look => ({ map: FINE_STROKES, ...look, id: look.id ?? mesh.freshId() });
  const at = (side: number, up: number, front: number): Vec3 => [side / 100, up / 100, front / 100];
  const box = ([s0, s1]: Range, [u0, u1]: Range, [f0, f1]: Range, look: Look): void =>
    mesh.box((s0 + s1) / 200, u0 / 100, (f0 + f1) / 200, (s1 - s0) / 100, (u1 - u0) / 100, (f1 - f0) / 100, fine(look), "");
  /** A flat outline of [front, up] corners, as thick as `side` is wide. */
  const cut = ([s0, s1]: Range, outline: readonly Range[], ownLook: Look): void => {
    const look = fine(ownLook);
    const next = (i: number): Range => outline[(i + 1) % outline.length]!;
    const area = outline.reduce((sum, [f, u], i) => sum + u * next(i)[0] - f * next(i)[1], 0);
    const round = area > 0 ? outline : [...outline].reverse();
    round.forEach(([f, u], i) => {
      const [g, v] = round[(i + 1) % round.length]!;
      mesh.quad(at(s1, u, f), at(s0, u, f), at(s0, v, g), at(s1, v, g), look);
      if (i === 0 || i === round.length - 1) return;
      const [first, last] = [round[0]!, round[i + 1]!];
      mesh.tri(at(s1, first[1], first[0]), at(s1, u, f), at(s1, last[1], last[0]), [1, 0, 0], [1, 0, 0], [1, 0, 0], look);
      mesh.tri(at(s0, first[1], first[0]), at(s0, last[1], last[0]), at(s0, u, f), [-1, 0, 0], [-1, 0, 0], [-1, 0, 0], look);
    });
  };
  /** The same part on both sides. */
  const pair = (draw: (side: (range: Range) => Range) => void): void => {
    draw(([a, b]) => [a, b]);
    draw(([a, b]) => [-b, -a]);
  };
  /** Oval rings of [up, half width, half depth, middle in front], one above the other. */
  const loft = (rows: readonly (readonly [number, number, number, number])[], ownLook: Look, around = 18): void => {
    const look = fine(ownLook);
    const point = (row: number, i: number): Vec3 => {
      const [up, wide, deep, middle] = rows[Math.max(0, Math.min(rows.length - 1, row))]!;
      const a = (i / around) * Math.PI * 2;
      return at(Math.cos(a) * wide, up, middle + Math.sin(a) * deep);
    };
    const less = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const normal = (row: number, i: number): Vec3 => norm(cross(less(point(row + 1, i), point(row - 1, i)), less(point(row, i + 1), point(row, i - 1))));
    for (let row = 0; row < rows.length - 1; row++) for (let i = 0; i < around; i++) {
      const [a, b, c, d] = [[row, i], [row + 1, i], [row + 1, i + 1], [row, i + 1]] as const;
      const corner = ([r, k]: readonly [number, number]): [Vec3, Vec3] => [point(r, k), normal(r, k)];
      const [[pa, na], [pb, nb], [pc, nc], [pd, nd]] = [corner(a), corner(b), corner(c), corner(d)];
      mesh.tri(pa, pb, pc, na, nb, nc, look);
      mesh.tri(pa, pc, pd, na, nc, nd, look);
    }
  };
  /** Clay: a soft shape, in metres, inside a box given in centimetres. */
  const clay = (shape: Shape, low: P3, high: P3, cell: number, ownLook: Look): void => {
    const look = fine(ownLook);
    const { position, normal, index } = mould(shape, at(...low), at(...high), cell / 100);
    const corner = (from: Float32Array, i: number): Vec3 => [from[i * 3]!, from[i * 3 + 1]!, from[i * 3 + 2]!];
    for (let k = 0; k < index.length; k += 3) {
      const [a, b, c] = [index[k]!, index[k + 1]!, index[k + 2]!];
      mesh.tri(corner(position, a), corner(position, b), corner(position, c), corner(normal, a), corner(normal, b), corner(normal, c), look);
    }
  };
  /** A mark on a flat face, a hair in front of it: on top of something, or on its front. */
  const mark = (on: "top" | "front", [s0, s1]: Range, [a0, a1]: Range, height: number, look: Look): void => {
    const corners = on === "top"
      ? [at(s0, height, a1), at(s1, height, a1), at(s1, height, a0), at(s0, height, a0)] as const
      : [at(s0, a0, height), at(s1, a0, height), at(s1, a1, height), at(s0, a1, height)] as const;
    mesh.quad(...corners, fine(look), on === "top" ? [0, 1, 0] : [0, 0, 1]);
  };
  return { at, box, cut, pair, loft, clay, mark };
}

export interface Standing {
  x: number;
  y: number;
  z: number;
  heading: number;
}

/** Ids that a model's parts got in the scene it was copied into. */
const NAMED = new WeakMap<PaintMesh, Map<PaintMesh, Map<number, number>>>();
/** Where the paint id is among a corner's numbers. */
const ID = 9;

/** Copies a model into a scene, turned to `heading`. Its parts get ids of the scene, or strokes would run on into the wall behind. */
export function stamp(into: PaintMesh, model: PaintMesh, { x, y, z, heading }: Standing): void {
  const models = NAMED.get(into) ?? new Map<PaintMesh, Map<number, number>>();
  NAMED.set(into, models);
  const ids = models.get(model) ?? new Map<number, number>();
  models.set(model, ids);
  const named = (id: number): number => {
    if (!ids.has(id)) ids.set(id, into.freshId());
    return ids.get(id)!;
  };
  const [c, s] = [Math.cos(heading), Math.sin(heading)];
  const { data } = model;
  for (let i = 0; i < data.length; i += STRIDE) {
    const [px, py, pz, nx, ny, nz] = [data[i]!, data[i + 1]!, data[i + 2]!, data[i + 3]!, data[i + 4]!, data[i + 5]!];
    into.data.push(x + px * c + pz * s, y + py, z - px * s + pz * c, nx * c + nz * s, ny, -nx * s + nz * c, ...data.slice(i + 6, i + ID), named(data[i + ID]!), ...data.slice(i + ID + 1, i + STRIDE));
  }
}
