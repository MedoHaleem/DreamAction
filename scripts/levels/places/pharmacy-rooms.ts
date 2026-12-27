import type { Holes } from "../../../src/levels/places/pharmacy-common";
import { hex, type Look, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim } from "../mood";
import { cross } from "./pharmacy-front";
import { type Fitter, fine, type Frame, frame, type Range, TINT } from "./pharmacy-kit";

/** What the rooms that he seeks and collects in are made of: their walls with doors in them, slopes, round halls, glass. */

export const HALF = Math.PI / 2;
export const TAU = Math.PI * 2;
export const BRASS = hex("#a88a4c");
export const BRASS_DARK = hex("#6d5a34");
export const plain = (at: Fitter, color: Rgb): Look => ({ color, skin: Skin.plaster, id: at.mesh.freshId() });

export type Side = "x0" | "x1" | "z0" | "z1";
export type Box = readonly [x0: number, x1: number, z0: number, z1: number];
/** A wall of a room as whoever stands in the room sees it, and where along it something lies. */
export function sideOf([x0, x1, z0, z1]: Box, side: Side, y = 0): { f: Frame; u(at: number): number; range(a: number, b: number): Range } {
  const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const [f, u] = side === "x0" ? [frame(x0, z, HALF, y), (at: number) => z - at] : side === "x1" ? [frame(x1, z, -HALF, y), (at: number) => at - z]
    : side === "z0" ? [frame(x, z0, 0, y), (at: number) => at - x] : [frame(x, z1, Math.PI, y), (at: number) => x - at];
  return { f, u: u as (at: number) => number, range: (a, b) => [Math.min(u(a), u(b)), Math.max(u(a), u(b))] };
}
export interface Shell {
  y?: number;
  high?: number;
  door?: number;
  dado?: number;
  paint?: Rgb;
  tile?: Rgb;
  trim?: Rgb;
  /** Sides without a wall of their own. */
  without?: readonly Side[];
  /** Over which doors a small cross burns: the way on. */
  crosses?: readonly Side[];
}
/** The walls of a room, inside, with its doors as the rules have them. */
export function shell(at: Fitter, box: Box, holes: Holes, { y = 0, high = 5.6, door = 3.2, dado = 1.3, paint = TINT.wall, tile = TINT.tile, trim = TINT.steelPale, without = [], crosses = [] }: Shell = {}): void {
  const [x0, x1, z0, z1] = box;
  for (const side of ["x0", "x1", "z0", "z1"] as const) {
    if (without.includes(side)) continue;
    const alongZ = side === "x0" || side === "x1";
    const { f, range } = sideOf(box, side, y);
    const doors = [...(holes[side] ?? [])].sort((a, b) => a[0] - b[0]);
    const ends = [alongZ ? z0 : x0, ...doors.flat(), alongZ ? z1 : x1];
    for (let i = 0; i < ends.length; i += 2) {
      const [a, b] = [ends[i]!, ends[i + 1]!];
      if (b - a < 0.02) continue;
      at.wall(f, range(a, b), [0, high], { dado, paint, tile });
      if (alongZ) at.shade(side === "x0" ? [x0 - 0.3, x0] : [x1, x1 + 0.3], [a, b]);
      else at.shade([a, b], side === "z0" ? [z0 - 0.3, z0] : [z1, z1 + 0.3]);
    }
    for (const [a, b] of doors) {
      const u = range(a, b);
      if (high > door) at.panel(f, u, [door, high], 0, plain(at, paint));
      at.border(f, u, [0, door], [0, 0.09], 0.14, fine(trim), false);
      const inner = fine(TINT.steelDark);
      at.slab(f, [u[0] - 0.01, u[0]], [0, door], [-0.32, 0], inner);
      at.slab(f, [u[1], u[1] + 0.01], [0, door], [-0.32, 0], inner);
      at.slab(f, u, [door, door + 0.01], [-0.32, 0], inner);
      if (!crosses.includes(side)) continue;
      const [lx, ly, lz] = f.at((u[0] + u[1]) / 2, door + 0.3, 0.9);
      cross(at, frame(f.at((u[0] + u[1]) / 2, 0, 0)[0], f.at((u[0] + u[1]) / 2, 0, 0)[2], f.heading, y), door + 0.62, 0.36, 0.12);
      at.lamps.push(glim(lx, ly, lz, "#7dedbb", 0.8, 5.5));
    }
  }
}

/** A round wall seen from inside, in flat pieces; `open` leaves a door free. */
export function drum(at: Fitter, x: number, z: number, r: number, pieces: number, [y0, y1]: Range, look: (i: number) => Look, open: (heading: number) => number | null = () => null): void {
  for (let i = 0; i < pieces; i++) {
    const a = (i / pieces) * TAU;
    const f = frame(x + Math.sin(a) * r, z + Math.cos(a) * r, a + Math.PI);
    const half = r * Math.tan(Math.PI / pieces);
    const from = open(a) ?? y0;
    if (y1 > from) at.panel(f, [-half, half], [from, y1], 0, look(i));
  }
}
/** A ring of bars, such as a rail, a rim or a pipe. */
export function hoop(at: Fitter, [x, y, z]: Vec3, r: number, thick: number, look: Look, pieces = 28, from = 0, to = TAU): void {
  const p = (i: number): Vec3 => [x + Math.sin(from + ((to - from) * i) / pieces) * r, y, z + Math.cos(from + ((to - from) * i) / pieces) * r];
  for (let i = 0; i < pieces; i++) at.mesh.bar(p(i), p(i + 1), thick, look, 5);
}
/** A round bar with both its ends closed. */
export function stub(at: Fitter, a: Vec3, b: Vec3, r: number, look: Look, sides = 14): void {
  const own: Look = { ...look, id: look.id ?? at.mesh.freshId() };
  at.mesh.bar(a, b, r, own, sides);
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const long = Math.hypot(dx, dy, dz) || 1;
  const way: Vec3 = [dx / long, dy / long, dz / long];
  // Two directions across it.
  const flat = Math.hypot(way[0], way[2]);
  const p: Vec3 = flat > 0.01 ? [way[2] / flat, 0, -way[0] / flat] : [1, 0, 0];
  const q: Vec3 = [way[1] * p[2] - way[2] * p[1], way[2] * p[0] - way[0] * p[2], way[0] * p[1] - way[1] * p[0]];
  const rim = (c: Vec3, i: number): Vec3 => {
    const [s, k] = [Math.sin((i / sides) * TAU) * r, Math.cos((i / sides) * TAU) * r];
    return [c[0] + p[0] * k + q[0] * s, c[1] + p[1] * k + q[1] * s, c[2] + p[2] * k + q[2] * s];
  };
  const back: Vec3 = [-way[0], -way[1], -way[2]];
  for (let i = 0; i < sides; i++) {
    at.mesh.tri(b, rim(b, i), rim(b, i + 1), way, way, way, own);
    at.mesh.tri(a, rim(a, i + 1), rim(a, i), back, back, back, own);
  }
}
/** A slope along z, from its foot at `z0` and `y0` to its top, with side walls that go with it. */
export function slope(at: Fitter, [x0, x1]: Range, [z0, z1]: Range, [y0, y1]: Range, look: Look): void {
  at.mesh.quad([x0, y0, z0], [x0, y1, z1], [x1, y1, z1], [x1, y0, z0], look, [0, 1, 0]);
}
/** A rail as high as his hip: posts and two bars. */
export function rail(at: Fitter, a: Vec3, b: Vec3, color: Rgb = TINT.steelPale, high = 1): void {
  const look = fine(color, { id: at.mesh.freshId() });
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const n = Math.max(1, Math.round(long / 1.1));
  const p = (i: number, up: number): Vec3 => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n + up, a[2] + ((b[2] - a[2]) * i) / n];
  for (let i = 0; i <= n; i++) at.mesh.bar(p(i, 0), p(i, high), 0.026, look, 5);
  at.mesh.bar(p(0, high), p(n, high), 0.036, look, 6);
  at.mesh.bar(p(0, high * 0.5), p(n, high * 0.5), 0.02, look, 4);
}
/** A lamp with a warm shade on a table or a shelf: an island of light. */
export function reading(at: Fitter, [x, y, z]: Vec3, power = 0.8, radius = 5): void {
  const { mesh } = at;
  mesh.lathe(x, y, z, [[0.11, 0], [0.11, 0.02], [0.02, 0.05], [0.018, 0.3]], fine(BRASS), 9);
  mesh.lathe(x, y + 0.26, z, [[0.19, 0], [0.1, 0.17], [0, 0.18]], fine(hex("#ffcf86"), { glow: 1.5 }), 10);
  at.lamps.push(glim(x, y + 0.3, z, "#ffbe70", power, radius));
}
/** A pane in a frame of thin steel. */
export function pane(at: Fitter, f: Frame, u: Range, y: Range, look: Look, bars = 1, color: Rgb = TINT.steelPale): void {
  at.panel(f, u, y, 0, look);
  at.border(f, u, y, [-0.02, 0.05], 0.05, fine(color));
  for (let i = 1; i < bars; i++) at.slab(f, [u[0] + ((u[1] - u[0]) * i) / bars - 0.02, u[0] + ((u[1] - u[0]) * i) / bars + 0.02], y, [0, 0.04], fine(color), "k");
}
