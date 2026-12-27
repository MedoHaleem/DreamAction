import { cross, FINE_STROKES, hex, type Look, norm, type PaintMesh, random, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { between, P, plus, strut, type Stuff, type Tone } from "./bridge-iron";

/** Pieces that the new stretches of the Storm Bridge share: faces, courses of stone or tile, steps, bent pipes, hulls, chains and small lights. */

/** A four-sided face, seen from `from`, whichever way its corners run. */
export function face(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, d: Vec3, look: Look, from: Vec3): void {
  const n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
  if (n[0] * (from[0] - a[0]) + n[1] * (from[1] - a[1]) + n[2] * (from[2] - a[2]) < 0) mesh.quad(d, c, b, a, look);
  else mesh.quad(a, b, c, d, look);
}

export interface Courses {
  wide?: number;
  tall?: number;
  /** How far the joints lie behind, and their width. */
  joint?: number;
  seed?: number;
  /** Tiles that have fallen off, 0 to 1. */
  lost?: number;
  grout?: Look;
}
type Cut = readonly [u0: number, u1: number, y0: number, y1: number];
/** A wall of stones or tiles between two places, seen from one side; `pick` gives the look of each by its row and number. Openings are left out. */
export function courses(mesh: PaintMesh, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], low: number, high: number, from: readonly [number, number], pick: (row: number, n: number) => Look, { wide = 0.9, tall = 0.42, joint = 0.03, seed = 1, lost = 0, grout }: Courses = {}, holes: readonly { from: number; to: number; low: number; high: number }[] = []): void {
  const next = random(seed * 61 + 5);
  const long = Math.hypot(bx - ax, bz - az);
  const [dx, dz] = [(bx - ax) / long, (bz - az) / long];
  const eye: Vec3 = [from[0], (low + high) / 2, from[1]];
  // The side that is seen.
  const s = dz * (from[0] - ax) - dx * (from[1] - az) > 0 ? 1 : -1;
  const at = (u: number, y: number, out: number): Vec3 => [ax + dx * u + dz * s * out, y, az + dz * u - dx * s * out];
  const back: Look = grout ?? { color: hex("#1c2f33"), id: mesh.freshId(), map: FINE_STROKES };
  const rows = Math.max(1, Math.round((high - low) / tall));
  const step = (high - low) / rows;
  /** What the openings leave of a stone: itself, or what is beside, above and below them. */
  const left = (stone: Cut): Cut[] => holes.reduce<Cut[]>((all, hole) => all.flatMap(([u0, u1, y0, y1]): Cut[] => {
    if (u1 <= hole.from + 0.01 || u0 >= hole.to - 0.01 || y1 <= hole.low + 0.01 || y0 >= hole.high - 0.01) return [[u0, u1, y0, y1]];
    const [a, b] = [Math.max(u0, hole.from), Math.min(u1, hole.to)];
    const cuts: Cut[] = [[u0, a, y0, y1], [b, u1, y0, y1], [a, b, hole.high, y1], [a, b, y0, hole.low]];
    return cuts.filter(([p, q, r, s]) => q - p > 0.03 && s - r > 0.03);
  }), [stone]);
  for (let row = 0; row < rows; row++) {
    const [y0, y1] = [low + row * step, low + (row + 1) * step];
    let u = -(row % 2) * wide * 0.5;
    for (let n = 0; u < long - 0.02; n++) {
      const [u0, u1] = [Math.max(0, u), Math.min(long, u + wide * (0.88 + next() * 0.24))];
      u = u1 + 1e-4;
      if (u1 - u0 < 0.03) continue;
      const [gone, out] = [next() < lost, next() * 0.012];
      for (const [a, b, low_, top] of left([u0, u1, y0, y1])) {
        face(mesh, at(a, low_, -0.015), at(b, low_, -0.015), at(b, top, -0.015), at(a, top, -0.015), back, eye);
        const j = Math.min(joint, (b - a) / 3, (top - low_) / 3) / 2;
        if (!gone) face(mesh, at(a + j, low_ + j, out), at(b - j, low_ + j, out), at(b - j, top - j, out), at(a + j, top - j, out), pick(row, n), eye);
      }
    }
  }
}

/** Steps along x or z from one height to another. `run` is where they begin and end along their way. */
export function steps(mesh: PaintMesh, tone: Tone, along: "x" | "z", [from, to]: readonly [number, number], [side0, side1]: readonly [number, number], [y0, y1]: readonly [number, number], count: number): void {
  const deep = (to - from) / count;
  for (let i = 0; i < count; i++) {
    const [mid, y] = [from + (i + 0.5) * deep, y0 + ((y1 - y0) * (i + 0.5)) / count];
    const [wide, middle] = [side1 - side0, (side0 + side1) / 2];
    const look = tone(i * 2);
    // The lip of each step is worn pale.
    const lip = { ...look, color: scale(look.color, 1.35), id: mesh.freshId() };
    const nose = mid + (Math.sign(y0 - y1) * Math.abs(deep)) / 2;
    if (along === "x") {
      mesh.box(mid, y - 0.3, middle, Math.abs(deep) + 0.01, 0.3, wide, look, "b");
      mesh.box(nose, y - 0.045, middle, 0.07, 0.05, wide - 0.02, lip, "b");
    } else {
      mesh.box(middle, y - 0.3, mid, wide, 0.3, Math.abs(deep) + 0.01, look, "b");
      mesh.box(middle, y - 0.045, nose, wide - 0.02, 0.05, 0.07, lip, "b");
    }
  }
}

/** A round pipe through points, each with its own radius: for ventilators, hoses and pumps. `open` shows its inside as well. */
export function pipe(mesh: PaintMesh, points: readonly Vec3[], radii: readonly number[], look: Look, sides = 10, open?: Look): void {
  const last = points.length - 1;
  let side: Vec3 = [1, 0, 0];
  const rings = points.map((p, i) => {
    const [a, b] = [points[Math.max(0, i - 1)]!, points[Math.min(last, i + 1)]!];
    const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const dot = side[0] * d[0] + side[1] * d[1] + side[2] * d[2];
    side = Math.abs(dot) > 0.95 ? norm(cross(d, [0, 0, 1])) : norm(plus(side, d, -dot));
    const up = cross(d, side);
    return Array.from({ length: sides + 1 }, (_, k): { p: Vec3; n: Vec3 } => {
      const t = (k / sides) * Math.PI * 2;
      const n = plus([side[0] * Math.cos(t), side[1] * Math.cos(t), side[2] * Math.cos(t)], up, Math.sin(t));
      return { p: plus(p, n, radii[i]!), n };
    });
  });
  const named: Look = { map: FINE_STROKES, ...look, id: look.id ?? mesh.freshId() };
  for (let i = 0; i < last; i++) for (let k = 0; k < sides; k++) {
    const [a, b, c, d] = [rings[i]![k]!, rings[i]![k + 1]!, rings[i + 1]![k + 1]!, rings[i + 1]![k]!];
    mesh.tri(a.p, b.p, c.p, a.n, b.n, c.n, named);
    mesh.tri(a.p, c.p, d.p, a.n, c.n, d.n, named);
    if (!open) continue;
    const inward = (n: Vec3): Vec3 => [-n[0], -n[1], -n[2]];
    mesh.tri(c.p, b.p, a.p, inward(c.n), inward(b.n), inward(a.n), open);
    mesh.tri(d.p, c.p, a.p, inward(d.n), inward(c.n), inward(a.n), open);
  }
}

/** A skin of plates over a bent surface, from inside and outside, with a few rivets. `gone` leaves plates out. */
export function plates(mesh: PaintMesh, at: (u: number, v: number) => Vec3, columns: number, rows: number, tone: Tone, { gone = () => false, rivet, seed = 1 }: { gone?: (i: number, j: number) => boolean; rivet?: Look; seed?: number } = {}): void {
  const next = random(seed * 43 + 9);
  for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) {
    if (gone(i, j)) continue;
    const [u0, u1, v0, v1] = [i / columns, (i + 1) / columns, j / rows, (j + 1) / rows];
    mesh.twoSided(at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1), tone(Math.floor(next() * 5)));
    if (!rivet) continue;
    for (const k of [0.2, 0.5, 0.8]) {
      const [x, y, z] = at(u0 + (u1 - u0) * k, v0 + (v1 - v0) * 0.04);
      mesh.box(x, y - 0.03, z, 0.06, 0.06, 0.06, rivet, "");
    }
  }
}

export interface Hull {
  x: number;
  y: number;
  z: number;
  long: number;
  wide: number;
  high: number;
  turn: number;
  /** How far she leans to her side, in radians. */
  leans?: number;
}
/** An open wooden boat: planked sides that meet at the bow, a flat stern, thwarts, and a gunwale. */
export function openBoat(mesh: PaintMesh, stuff: Stuff, { x, y, z, long, wide, high, turn, leans = 0 }: Hull, tone: Tone, seed = 1): (along: number, up: number, side: number) => Vec3 {
  const [s, c, sl, cl] = [Math.sin(turn), Math.cos(turn), Math.sin(leans), Math.cos(leans)];
  const put = (along: number, up: number, side: number): Vec3 => {
    const [q, h] = [side * cl - up * sl, side * sl + up * cl];
    return [x + s * along + c * q, y + h, z + c * along - s * q];
  };
  const half = (k: number): number => wide * Math.min(1, 1.5 * Math.sqrt(Math.max(0, 1 - k)) + 0.02) * (0.8 + 0.2 * Math.min(1, k * 4));
  const sheer = (k: number): number => high * (0.86 + 0.42 * (k - 0.35) ** 2);
  for (const side of [-1, 1]) plates(mesh, (u, v) => put(-long + 2 * long * u, sheer(u) * v, side * half(u) * (0.42 + 0.58 * Math.sqrt(v))), 9, 4, tone, { seed: seed + side + 1 });
  plates(mesh, (u, v) => put(-long, sheer(0) * v, half(0) * (u * 2 - 1) * (0.42 + 0.58 * Math.sqrt(v))), 1, 3, tone, { seed });
  plates(mesh, (u, v) => put(-long + 2 * long * u, 0.1, half(u) * (v * 2 - 1) * 0.7), 6, 1, stuff.plank, { seed });
  for (const side of [-1, 1]) for (let i = 0; i < 8; i++) strut(mesh, put(-long + (2 * long * i) / 8, sheer(i / 8), side * half(i / 8)), put(-long + (2 * long * (i + 1)) / 8, sheer((i + 1) / 8), side * half((i + 1) / 8)), 0.09, 0.08, stuff.plank(i + seed), [0, 1, 0], false);
  for (const k of [0.22, 0.45, 0.68]) strut(mesh, put(-long + 2 * long * k, high * 0.62, -half(k) * 0.9), put(-long + 2 * long * k, high * 0.62, half(k) * 0.9), 0.26, 0.05, stuff.plank(Math.round(k * 9)));
  return put;
}

/** A net or a cloth with big meshes, hung between four corners and sagging. */
export function net(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, d: Vec3, columns: number, rows: number, sag: number, look: Look, r = 0.014): void {
  const at = (u: number, v: number): Vec3 => plus(between(between(a, b, u), between(d, c, u), v), [0, -1, 0], sag * 4 * u * (1 - u));
  for (let i = 0; i <= columns; i++) mesh.wire(Array.from({ length: rows + 1 }, (_, j) => at(Math.min(1, Math.max(0, (i + (j % 2 ? 0.4 : 0)) / columns)), j / rows)), r, look, 3);
  for (let j = 0; j <= rows; j++) mesh.wire(Array.from({ length: columns + 1 }, (_, i) => at(i / columns, j / rows)), r, look, 3);
}

/** A chain from one place to another, sagging: links that stand across each other in turn. */
export function chain(mesh: PaintMesh, a: Vec3, b: Vec3, sag: number, look: Look, size = 0.13): void {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const count = Math.max(2, Math.round(long / (size * 1.5)));
  const at = (k: number): Vec3 => plus(between(a, b, k), [0, -1, 0], sag * 4 * k * (1 - k));
  for (let i = 0; i < count; i++) strut(mesh, at(i / count), at((i + 1.15) / count), i % 2 ? size * 0.75 : size * 0.24, i % 2 ? size * 0.24 : size * 0.75, look);
}

/** A ship's lamp in a cage, hung at `y` or standing there; it says where its light is. */
export function cageLamp(mesh: PaintMesh, x: number, y: number, z: number, size: number, look: Look, glow = 2.7, color = P.lampHot): Vec3 {
  const part = (profile: readonly (readonly [r: number, up: number])[], own: Look, sides = 8): void => mesh.lathe(x, y, z, profile.map(([r, up]) => [r * size, up * size] as const), own, sides);
  const glass = (shade: Rgb, glows: number): Look => ({ color: glow > 0 ? shade : hex("#2d4a4c"), ...(glow > 0 && { glow: glows }), map: FINE_STROKES, id: mesh.freshId() });
  // A foot, a socket of brass, a bulb that is white only round its middle, and a hat with a ring to hang it by.
  part([[0.46, 0], [0.5, 0.05], [0.46, 0.13], [0.2, 0.17]], look);
  part([[0.17, 0.15], [0.17, 0.3], [0.13, 0.33]], { color: hex("#a07a3a"), map: FINE_STROKES, id: mesh.freshId() });
  part([[0.12, 0.31], [0.24, 0.5]], glass(hex("#e8963a"), glow * 0.36));
  part([[0.24, 0.5], [0.26, 0.7]], glass(color, glow));
  part([[0.26, 0.7], [0.17, 0.85], [0, 0.9]], glass(hex("#f0a848"), glow * 0.45));
  part([[0.5, 1], [0.3, 1.14], [0.1, 1.2], [0.08, 1.3], [0, 1.32]], look);
  part([[0, 1.03], [0.5, 1]], look);
  for (let i = 0; i < 6; i++) {
    const [c, s] = [Math.cos((i / 6) * Math.PI * 2 + 0.4) * size, Math.sin((i / 6) * Math.PI * 2 + 0.4) * size];
    mesh.wire([[x + c * 0.44, y + size * 0.1, z + s * 0.44], [x + c * 0.48, y + size * 0.55, z + s * 0.48], [x + c * 0.44, y + size * 1.02, z + s * 0.44]], size * 0.028, look, 3);
  }
  for (const up of [0.38, 0.74]) mesh.wire(Array.from({ length: 9 }, (_, i): Vec3 => [x + Math.cos((i / 8) * Math.PI * 2) * size * 0.47, y + size * up, z + Math.sin((i / 8) * Math.PI * 2) * size * 0.47]), size * 0.025, look, 3);
  return [x, y + size * 0.5, z];
}

/** Mooring post of cast iron, with a rope laid round it. */
export function bollard(mesh: PaintMesh, x: number, y: number, z: number, look: Look, high = 0.9): void {
  mesh.lathe(x, y, z, [[0.36, 0], [0.34, 0.08], [0.2, 0.16], [0.18, high * 0.7], [0.32, high * 0.86], [0.3, high], [0, high + 0.05]], { ...look, map: FINE_STROKES }, 10);
  for (let i = 0; i < 3; i++) mesh.lathe(x, y + 0.2 + i * 0.09, z, [[0.2, 0], [0.27, 0.045], [0.2, 0.09]], { color: scale(P.rope, 0.8 + i * 0.12), map: FINE_STROKES, id: mesh.freshId() }, 9);
}
/** A cask lying or standing; `along` is its axis. */
export function cask(mesh: PaintMesh, stuff: Stuff, a: Vec3, b: Vec3, r: number): void {
  const at = (k: number): Vec3 => between(a, b, k);
  pipe(mesh, [at(0), at(0.02), at(0.25), at(0.5), at(0.75), at(0.98), at(1)], [0, r * 0.8, r * 0.95, r, r * 0.95, r * 0.8, 0], stuff.plank(2), 10);
  for (const k of [0.12, 0.34, 0.66, 0.88]) pipe(mesh, [at(k - 0.025), at(k + 0.025)], [r * 1.02, r * 1.02], stuff.dark(1), 10);
}
