import { cross, FINE_STROKES, hex, norm, type PaintMesh, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, smooth } from "../../arena/creatures/rig";
import { mix, TURN } from "./terror-kit";

/** What the Cradle-Spider is woven of: patches whose corners each have a colour of their own, tapered pipes, balls, lace with real holes, and rope. */

export const darker = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];
/** The same number for the same place, 0 to 1: straws and threads are never quite alike. */
export const odd = (a: number, b = 0): number => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

type Three<T> = readonly [T, T, T];
type Four<T> = readonly [T, T, T, T];
export function dab(mesh: PaintMesh, points: Three<Vec3>, colours: Three<Rgb>): void {
  const [a, b, c] = points;
  const n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
  if (Math.hypot(...n) < 1e-10) return;
  const flat = norm(n);
  points.forEach((p, i) => mesh.vertex(p, flat, { color: colours[i]!, skin: Skin.plaster, map: FINE_STROKES }));
}
/** Four corners, counter-clockwise from outside. */
export function four(mesh: PaintMesh, [a, b, c, d]: Four<Vec3>, [p, q, r, s]: Four<Rgb>): void {
  dab(mesh, [a, b, c], [p, q, r]);
  dab(mesh, [a, c, d], [p, r, s]);
}
/** A net of rows of points; it is seen from where its rows run down and its columns to the right. `turned` shows its other side. */
export function net(mesh: PaintMesh, rows: readonly (readonly Vec3[])[], colour: (row: number, col: number) => Rgb, turned = false): void {
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i + 1 < rows[r]!.length; i++) {
    const at = [[r, i], [r + 1, i], [r + 1, i + 1], [r, i + 1]] as const;
    const list = turned ? [at[0], at[3], at[2], at[1]] : at;
    four(mesh, list.map(([y, x]) => rows[y]![x]!) as unknown as Four<Vec3>, list.map(([y, x]) => colour(y, x)) as unknown as Four<Rgb>);
  }
}

/** A pipe along a line, as thick as `radii` says and open at its ends. `colour` gets how far along it is, and which way it faces there. */
export function pipe(mesh: PaintMesh, line: readonly Vec3[], radii: readonly number[], colour: (along: number, n: Vec3) => Rgb, sides = 5): void {
  let u: Vec3 | null = null;
  const rings = line.map((p, i) => {
    const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
    const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const v: Vec3 = norm(cross(d, u ?? (Math.abs(d[0]) > 0.9 ? [0, 0, 1] : [1, 0, 0])));
    const across = cross(v, d);
    u = across;
    return Array.from({ length: sides + 1 }, (_, s) => {
      const [c, n] = [Math.cos((s / sides) * TURN), Math.sin((s / sides) * TURN)];
      const out: Vec3 = [across[0] * c + v[0] * n, across[1] * c + v[1] * n, across[2] * c + v[2] * n];
      const r = radii[i]!;
      return { at: [p[0] + out[0] * r, p[1] + out[1] * r, p[2] + out[2] * r] as Vec3, look: colour(i / (line.length - 1), out) };
    });
  });
  net(mesh, rings.map((ring) => ring.map(({ at }) => at)), (r, i) => rings[r]![i]!.look, true);
}
export function ball(mesh: PaintMesh, at: Vec3, size: number | Vec3, colour: (y: number, n: Vec3) => Rgb, sides = 8, bands = 4): void {
  const [w, h, d] = typeof size === "number" ? [size, size, size] : size;
  const rows = Array.from({ length: bands + 1 }, (_, r) => Array.from({ length: sides + 1 }, (__, i): Vec3 => {
    const [up, a] = [Math.PI * (0.5 - r / bands), (i / sides) * TURN];
    return [Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)];
  }));
  net(mesh, rows.map((row) => row.map(([x, y, z]): Vec3 => [at[0] + x * w, at[1] + y * h, at[2] + z * d])), (r, i) => colour(r / bands, rows[r]![i]!));
}

/**
 * Lace: scallops with holes between a band above, spokes and a thick rim. `at` gives the point `u` along it and `deep` metres below its
 * band. It is seen from where `u` runs to the left, and from behind it is a dark line, which is what black lace is.
 */
export function lace(mesh: PaintMesh, at: (u: number, deep: number) => Vec3, { count, deep, holes = 4, light, dark, from = 0, to = 1 }: { count: number; deep: number; holes?: number; light: Rgb; dark: Rgb; from?: number; to?: number }): void {
  const rim = deep * 0.24;
  for (let s = 0; s < count; s++) {
    // No two are equally long, and now and then one is torn off.
    const long = deep * (0.86 + 0.28 * odd(s, count));
    const u = (f: number): number => lerp(from, to, (s + f) / count);
    const low = (f: number): number => long * (0.42 + 0.58 * Math.sin(Math.PI * f) ** 0.65);
    const band = deep * 0.32;
    four(mesh, [at(u(0), 0), at(u(1), 0), at(u(1), band), at(u(0), band)], [dark, dark, light, light]);
    for (let i = 0; i < holes; i++) {
      const [f, g] = [i / holes, (i + 1) / holes];
      four(mesh, [at(u(f), low(f) - rim), at(u(g), low(g) - rim), at(u(g), low(g)), at(u(f), low(f))], [dark, dark, light, light]);
      if (i === 0) continue;
      const [p, q, wide] = [0.5 + (f - 0.5) * 0.45, f, 0.04];
      four(mesh, [at(u(p - wide), band * 0.8), at(u(p + wide), band * 0.8), at(u(q + wide), low(f) - rim * 0.6), at(u(q - wide), low(f) - rim * 0.6)], [light, light, dark, dark]);
    }
  }
}

/** Rope laid round an oval: every strand is a ridge of its own that runs aslant from inside over the top. `spans` are the angles of its section, 0 outwards and 90 up. */
export function rope(mesh: PaintMesh, { y, w, d, r, count, spans, aslant }: { y: (a: number) => number; w: number; d: number; r: number; count: number; spans: readonly number[]; aslant: number }, [dark, mid, light]: Three<Rgb>): void {
  const point = (i: number, k: number, out: number): Vec3 => {
    const b = (spans[k]! * Math.PI) / 180;
    const a = ((i + (k / (spans.length - 1)) * aslant) / count) * TURN;
    return [Math.sin(a) * (w + Math.cos(b) * r * out), y(a) + Math.sin(b) * r * out, Math.cos(a) * (d + Math.cos(b) * r * out)];
  };
  for (let i = 0; i < count; i++) {
    const tone = 0.8 + 0.4 * odd(i, count);
    const thick = 1.08 + 0.1 * odd(i, 3);
    for (let k = 0; k + 1 < spans.length; k++) {
      const shine = (n: number): Rgb => darker(mix(mid, light, Math.max(0, Math.sin((spans[n]! * Math.PI) / 180)) ** 0.7), tone);
      const [edge, ridge, next] = [i, i + 0.42, i + 1];
      four(mesh, [point(edge, k, 0.86), point(ridge, k, thick), point(ridge, k + 1, thick), point(edge, k + 1, 0.86)], [dark, shine(k), shine(k + 1), dark]);
      four(mesh, [point(ridge, k, thick), point(next, k, 0.86), point(next, k + 1, 0.86), point(ridge, k + 1, thick)], [shine(k), dark, dark, shine(k + 1)]);
    }
  }
}

/** The rattle: two shells of thin gold that shine from within, with a slit between them, on a handle that leans in the bedding. */
export const RATTLE = { middle: [0, 1.06, 0.02] as Vec3, r: 0.084, handle: norm([0.56, -0.62, 0.55]) };
export function rattleShape(tin: PaintMesh, shell: PaintMesh): void {
  const { middle, r, handle } = RATTLE;
  const axis: Vec3 = [-handle[0], -handle[1], -handle[2]];
  const [u, v] = (() => { const one = norm(cross([0, 1, 0], axis)); return [one, cross(axis, one)] as const; })();
  /** `h` along its axis, away from the handle, and `far` from it, both as shares of its radius. */
  const at = (a: number, h: number, far: number): Vec3 => [0, 1, 2].map((k) => middle[k]! + (axis[k]! * h + (u[k]! * Math.cos(a) + v[k]! * Math.sin(a)) * far) * r) as unknown as Vec3;
  const [deep, amber, bright] = [hex("#8a3a08"), hex("#ffb02e"), hex("#ffdf98")];
  const SIDES = 14;
  const tones = [-1, -0.92, -0.7, -0.38, 0, 0.38, 0.7, 0.92, 1].map((h) => Array.from({ length: SIDES + 1 }, (_, i) => at((i / SIDES) * TURN, h, Math.sqrt(Math.max(0, 1 - h * h)))));
  net(tin, tones, (row, i) => {
    const p = tones[row]![i]!;
    const n = [0, 1, 2].map((k) => (p[k]! - middle[k]!) / r) as [number, number, number];
    const lit = n[1] * 0.62 + n[2] * 0.5 - n[0] * 0.45;
    return mix(mix(deep, amber, smooth(-0.55, 0.8, lit)), bright, smooth(0.84, 1, lit));
  }, true);
  const [bronze, brass, black] = [hex("#6d4427"), hex("#a8743c"), hex("#24130a")];
  const bands = [[0.16, 0.99], [0.2, 1.07], [0.27, 1.055], [0.3, 0.955], [0.36, 0.935], [0.4, 0.995]].map(([h, far]) => Array.from({ length: SIDES + 1 }, (_, i) => at((i / SIDES) * TURN, h!, far!)));
  net(shell, bands.slice(0, 5), (row) => [bronze, brass, bronze, black, black][row]!, true);
  const along = (far: number): Vec3 => [0, 1, 2].map((k) => middle[k]! + handle[k]! * far) as unknown as Vec3;
  const gold = (_: number, n: Vec3): Rgb => mix(bronze, brass, Math.max(0, n[1] * 0.8 + 0.3));
  pipe(shell, [along(r * 0.9), along(r * 1.12), along(r * 1.3), along(0.2)], [0.03, 0.024, 0.0115, 0.0125], gold, 6);
  ball(shell, along(0.215), [0.034, 0.026, 0.034], gold, 7);
}

/** A crochet hook as long as an arm, lying in the bedding along +z: its shaft and its head, which is what hurts. */
export function hookShape(shaft: PaintMesh, head: PaintMesh, from: Vec3): void {
  const [x, y, z] = from;
  const steel = (_: number, n: Vec3): Rgb => mix(hex("#33333d"), hex("#8a8a98"), Math.max(0, n[1]));
  pipe(shaft, [[x, y, z - 0.05], [x, y, z + 0.02], [x, y, z + 0.13], [x, y, z + 0.17], [x, y, z + 0.4]], [0.004, 0.012, 0.012, 0.0085, 0.0085], steel, 5);
  const [ember, bright] = [hex("#ff4a22"), hex("#ff8a55")];
  pipe(head, [[x, y, z + 0.39], [x, y, z + 0.47], [x, y + 0.004, z + 0.525], [x, y - 0.018, z + 0.558], [x, y - 0.05, z + 0.55], [x, y - 0.064, z + 0.515], [x, y - 0.06, z + 0.48]], [0.0085, 0.014, 0.018, 0.018, 0.015, 0.01, 0.002], (_, n) => mix(ember, bright, Math.max(0, n[2] * 0.7)), 5);
}
