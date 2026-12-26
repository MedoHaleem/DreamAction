import { blend, cross, hex, type Look, norm, type PaintMesh, random, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet } from "../../arena/creatures/rig";

/** Colours of the Crab, and the few shapes both its car and its body are made of. Centimetres: to its left, up, ahead. */

export const cm = ([x, y, z]: Vec3): Vec3 => [x / 100, y / 100, z / 100];
export const mirrored = ([x, y, z]: Vec3): Vec3 => [-x, y, z];

/** Somewhat brighter than in the views: it is met at night, in a storm. */
export const C = {
  teal: hex("#357865"), light: hex("#58917a"), deep: hex("#234f48"), seam: hex("#173a3b"), rust: hex("#7d4527"), orange: hex("#b06030"), scab: hex("#54301f"),
  steel: hex("#8d8880"), dull: hex("#6d645d"), dark: hex("#1d1a1f"), hole: hex("#07070b"), glass: hex("#4a4660"), pane: hex("#6d6a88"), pan: hex("#2b211f"),
  shell: hex("#6e2a28"), worn: hex("#97493a"), knob: hex("#a85c48"), under: hex("#4a1a1f"), warm: hex("#c25a22"),
  amber: hex("#ff9c24"), pale: hex("#ffb84a"), honey: hex("#ea7a16"), cord: hex("#a8480f"), ember: hex("#ff4a22"), core: hex("#ff9a52"), wine: hex("#a02418"),
} as const;
/** The same facet has the same shade in every run. */
export const dice = random(1959);
export const near = (base: Rgb, by = 0.12, other: Rgb = base, much = 0): Look => ({ color: scale(blend(base, other, dice() < much ? 0.35 + dice() * 0.55 : 0), 1 + (dice() - 0.5) * 2 * by) });
export type Paint = () => Look;

export const mix3 = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const middle = (list: readonly Vec3[]): Vec3 => [0, 1, 2].map((k) => list.reduce((sum, p) => sum + p[k]!, 0) / list.length) as unknown as Vec3;

/** One facet that looks away from a place inside, whichever way round its corners are given. */
export function tri(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, inside: Vec3, look: Look): void {
  const n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
  const away = n[0] * (a[0] - inside[0]) + n[1] * (a[1] - inside[1]) + n[2] * (a[2] - inside[2]) >= 0;
  if (away) facet(mesh, cm(a), cm(b), cm(c), look);
  else facet(mesh, cm(a), cm(c), cm(b), look);
}
export function four(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, d: Vec3, inside: Vec3, look: Look, other: Look = look): void {
  tri(mesh, a, b, c, inside, look);
  tri(mesh, a, c, d, inside, other);
}
/** A flat piece with any outline, as a fan about its middle. */
export function patch(mesh: PaintMesh, corners: readonly Vec3[], inside: Vec3, look: Paint): void {
  const at = middle(corners);
  corners.forEach((p, i) => tri(mesh, p, corners[(i + 1) % corners.length]!, at, inside, look()));
}
/** A strip between two lines of as many points each. */
export function strip(mesh: PaintMesh, a: readonly Vec3[], b: readonly Vec3[], inside: Vec3, look: Paint, closed = false): void {
  for (let i = 0; i < a.length - (closed ? 0 : 1); i++) {
    const j = (i + 1) % a.length;
    const own = look();
    four(mesh, a[i]!, a[j]!, b[j]!, b[i]!, inside, own);
  }
}

/** A knot of a limb: where, how thick to the side and how thick the other way. */
export type Knot = readonly [at: Vec3, half: number, deep?: number];
/** A limb along a line of knots, with `sides` flat sides; `side` says which way its width lies. The look knows its facet's way and middle. */
export function limb(mesh: PaintMesh, knots: readonly Knot[], side: Vec3, sides: number, look: (normal: Vec3, at: Vec3) => Look, { turn = 0.4, ends = true } = {}): void {
  const rings = knots.map(([p, half, deep = half], i): Vec3[] => {
    const [from, to] = [knots[Math.max(0, i - 1)]![0], knots[Math.min(knots.length - 1, i + 1)]![0]];
    const d = norm([to[0] - from[0], to[1] - from[1], to[2] - from[2]]);
    const on = side[0] * d[0] + side[1] * d[1] + side[2] * d[2];
    const u = norm([side[0] - d[0] * on, side[1] - d[1] * on, side[2] - d[2] * on]);
    const v = cross(d, u);
    return Array.from({ length: sides }, (_, k): Vec3 => {
      const a = turn + (k / sides) * Math.PI * 2;
      const [c, s] = [Math.cos(a) * half, Math.sin(a) * deep];
      return [p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s, p[2] + u[2] * c + v[2] * s];
    });
  });
  const face = (a: Vec3, b: Vec3, c: Vec3, inside: Vec3): void => {
    let n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
    if (Math.hypot(...n) < 1e-6) return;
    const at = middle([a, b, c]);
    n = norm(n);
    if (n[0] * (at[0] - inside[0]) + n[1] * (at[1] - inside[1]) + n[2] * (at[2] - inside[2]) < 0) n = [-n[0], -n[1], -n[2]];
    tri(mesh, a, b, c, inside, look(n, at));
  };
  for (let r = 0; r < rings.length - 1; r++) {
    const [a, b] = [rings[r]!, rings[r + 1]!];
    const inside = mix3(knots[r]![0], knots[r + 1]![0], 0.5);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      face(a[i]!, a[j]!, b[j]!, inside);
      face(a[i]!, b[j]!, b[i]!, inside);
    }
  }
  if (!ends) return;
  for (const [ring, inside, own] of [[rings[0]!, knots[1]![0], knots[0]![0]], [rings.at(-1)!, knots.at(-2)![0], knots.at(-1)![0]]] as const) ring.forEach((p, i) => face(p, ring[(i + 1) % sides]!, own, inside));
}
