import { FINE_STROKES, hex, type Look, type PaintMesh, Skin, type SkinId, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, loft } from "../../arena/creatures/rig";
import { patch, TURN, tube } from "./terror-kit";

/** Joiner's work for the Whisper-Grille: mouldings that run round any outline, lattices cut to any window, inlays, and a mirror for the other side. */

const paint = (color: string, skin: SkinId = Skin.wood): Look => ({ color: hex(color), skin, map: FINE_STROKES });
/** Its colours, read off the flat views and only a shade lighter than there: old church wood, nearly black, so that lamp and bones stand out against it. */
export const W = {
  main: paint("#4c2e22"), dark: paint("#311d15"), light: paint("#634131"), edge: paint("#80593f"), deep: paint("#1e120d"), red: paint("#42261b"),
  limb: paint("#412a20"), limbDark: paint("#241711"), limbLight: paint("#5c3e2d"), hand: paint("#453024"), handDark: paint("#281a15"), handLight: paint("#5e4433"),
  bone: paint("#b89f7c", Skin.plaster), boneDark: paint("#84694f", Skin.plaster), boneLight: paint("#d9c39c", Skin.plaster), boneWarm: paint("#b27f4d", Skin.plaster), nail: paint("#6d553f", Skin.plaster),
  hollow: paint("#120b0d", Skin.plaster), warm: paint("#74441f", Skin.plaster),
  lead: paint("#5c5450", Skin.plaster), leadLight: paint("#8b8078", Skin.plaster), leadDark: paint("#332d2c", Skin.plaster),
  cloth: paint("#38222f", Skin.awning), clothDark: paint("#24151f", Skin.awning), clothLight: paint("#46293a", Skin.awning),
} as const;

/** A tube whose ends lie in something else and are therefore left open: `shut` closes them after all. */
export function rod(mesh: PaintMesh, points: readonly Vec3[], radii: readonly number[], look: Look | ((ring: number, side: number) => Look), sides: number, shut: "none" | "first" | "last" = "none"): void {
  const whole = mesh.aside();
  tube(whole, points, radii, look, sides);
  // `tube` lays its two lids last, the first ring's before the last one's.
  const [lid, all] = [sides * 42, whole.data.length];
  const body = all - lid * 2;
  mesh.data.push(...whole.data.slice(0, body), ...(shut === "none" ? [] : shut === "first" ? whole.data.slice(body, body + lid) : whole.data.slice(body + lid)));
}

export type P2 = readonly [number, number];
/** Leads a point of a drawn plane, right, up and out towards whoever looks at it, into the creature. */
export type Plane = (u: number, v: number, out: number) => Vec3;
export const front = (z: number): Plane => (u, v, d) => [u, v, z + d];
export const behind = (z: number): Plane => (u, v, d) => [-u, v, -z - d];
/** Its left flank, as in the side view: `u` runs to the back. */
export const flank = (x: number): Plane => (u, v, d) => [x + d, v, -u];
export const above = (y: number): Plane => (u, v, d) => [u, y + d, -v];

export const rect = (u0: number, u1: number, v0: number, v1: number): P2[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
export const round = (u: number, v: number, r: number, n: number, high = r): P2[] => Array.from({ length: n }, (_, i): P2 => [u + Math.cos((i / n) * TURN) * r, v + Math.sin((i / n) * TURN) * high]);

/** An outline drawn in by `by` all round, its corners mitred. Outlines run counter-clockwise. */
export function inset(shape: readonly P2[], by: number): P2[] {
  const n = shape.length;
  const way = (a: P2, b: P2): P2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  return shape.map((p, i): P2 => {
    const [a, b] = [way(shape[(i + n - 1) % n]!, p), way(p, shape[(i + 1) % n]!)];
    const k = by / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]);
    return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k];
  });
}

/** One step of a moulding: an outline, how far it stands out, and the wood from the step before to this one. */
export type Ledge = readonly [shape: readonly P2[], out: number, look?: Look];
/** Runs from outline to outline, each with as many corners as the first, and closes the last with `floor`. */
export function moulding(mesh: PaintMesh, at: Plane, ledges: readonly Ledge[], floor?: Look): void {
  const rings = ledges.map(([shape, out]) => shape.map(([u, v]) => at(u, v, out)));
  for (let i = 0; i + 1 < rings.length; i++) loft(mesh, [rings[i]!, rings[i + 1]!], ledges[i + 1]![2] ?? W.main, "none");
  if (floor) patch(mesh, rings[rings.length - 1]!, floor);
}
/** A carved leaf: a small ridge that points down, as they hang one under another on a post. */
export function leaf(mesh: PaintMesh, at: Plane, u: number, v: number, wide: number, high: number, out: number): void {
  const [top, low, left, right, ridge] = [at(u, v + high * 0.4, out), at(u, v - high * 0.6, out), at(u - wide, v + high * 0.12, out), at(u + wide, v + high * 0.12, out), at(u, v, out + wide * 0.75)];
  for (const [p, q, look] of [[top, left, W.edge], [left, low, W.light], [low, right, W.main], [right, top, W.light]] as const) facet(mesh, p, q, ridge, look);
}
/** A round of colours that run into one another from its middle to its edge. */
export function halo(mesh: PaintMesh, at: Plane, [u, v]: P2, shape: readonly P2[], middle: Look, edge: Look): void {
  const n: Vec3 = [0, 0, 1];
  shape.forEach((p, i) => { const q = shape[(i + 1) % shape.length]!; mesh.vertex(at(u, v, 0), n, middle); mesh.vertex(at(...p, 0), n, edge); mesh.vertex(at(...q, 0), n, edge); });
}
/** The same outline drawn in step by step: [how far in, how far out, wood]. */
export const steps = (shape: readonly P2[], profile: readonly (readonly [number, number, Look?])[]): Ledge[] => profile.map(([by, out, look]) => [by ? inset(shape, by) : shape, out, look]);

export const within = (shape: readonly P2[], u: number, v: number): boolean => {
  let inside = false;
  shape.forEach(([a, b], i) => {
    const [c, d] = shape[(i + 1) % shape.length]!;
    if (b > v !== d > v && u < ((c - a) * (v - b)) / (d - b) + a) inside = !inside;
  });
  return inside;
};

/** Leaded bars crossing one another wherever `inside` says so; every bar is a ridge of two faces, for nobody sees its back. */
export function lattice(mesh: PaintMesh, at: Plane, [u0, u1, v0, v1]: readonly [number, number, number, number], [wide, high]: P2, r: number, inside: (u: number, v: number) => boolean): void {
  const [across, up] = [Math.round((u1 - u0) / wide), Math.round((v1 - v0) / high)];
  const [w, h] = [(u1 - u0) / across, (v1 - v0) / up];
  const long = Math.hypot(w, h);
  for (const way of [1, -1]) for (let i = -up; i < across; i++) {
    const lies = (k: number): P2 => [way > 0 ? u0 + (i + 0.5 + k) * w : u1 - (i + 0.5 + k) * w, v0 + k * h];
    const [nu, nv] = [(h / long) * r, (-way * w * r) / long];
    let from = -1;
    const fine = 12;
    for (let s = 0; s <= up * fine + 1; s++) {
      const [u, v] = lies(s / fine);
      const now = s <= up * fine && u > u0 - 1e-6 && u < u1 + 1e-6 && inside(u, Math.min(v1 - 1e-6, Math.max(v0 + 1e-6, v)));
      if (now && from < 0) from = s;
      if (now || from < 0) continue;
      if (s - 1 > from) {
        const [a, b] = [lies(from / fine), lies((s - 1) / fine)];
        const out = way > 0 ? 0 : r * 0.7;
        const ends = [a, b].map(([x, y]) => [at(x - nu, y - nv, out), at(x, y, out + r), at(x + nu, y + nv, out)] as const);
        const [p, q] = [ends[0]!, ends[1]!];
        for (const [m, n, look] of [[0, 1, way > 0 ? W.leadLight : W.lead], [1, 2, way > 0 ? W.lead : W.leadDark]] as const) {
          facet(mesh, p[m]!, p[n]!, q[n]!, look);
          facet(mesh, p[m]!, q[n]!, q[m]!, look);
        }
      }
      from = -1;
    }
  }
}

/** Builds one side and lays its mirror picture beside it. */
export function twice(mesh: PaintMesh, build: (half: PaintMesh) => void): void {
  const half = mesh.aside();
  build(half);
  mesh.take(half);
  for (let i = 0; i < half.data.length; i += 42) for (const n of [0, 2, 1]) {
    const corner = half.data.slice(i + n * 14, i + n * 14 + 14);
    corner[0] = -corner[0]!;
    corner[3] = -corner[3]!;
    mesh.data.push(...corner);
  }
}

/** A plank of any outline, as thick as it is, seen from both faces. `split` cuts the outline into a lower and an upper line, so that it may be hollow. */
export function board(mesh: PaintMesh, at: Plane, low: readonly P2[], high: readonly P2[], [back, out]: P2, look: Look, edge: Look, reverse = look): void {
  for (let i = 0; i + 1 < low.length; i++) {
    const [a, b, c, d] = [low[i]!, low[i + 1]!, high[i + 1]!, high[i]!];
    const quad = (p: Vec3, q: Vec3, r: Vec3, s: Vec3, one: Look): void => { facet(mesh, p, q, r, one); facet(mesh, p, r, s, one); };
    quad(at(...a, out), at(...b, out), at(...c, out), at(...d, out), look);
    quad(at(...b, back), at(...a, back), at(...d, back), at(...c, back), reverse);
    quad(at(...d, out), at(...c, out), at(...c, back), at(...d, back), edge);
    quad(at(...a, back), at(...b, back), at(...b, out), at(...a, out), edge);
  }
}
