import { cross, FINE_STROKES, type PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet } from "../../arena/creatures/rig";

/**
 * Painting on flat facets without anything lying on top of them: a shape is cut out of the facets it covers, as an inlay is, and only
 * its colour changes. So ornaments run over every edge of the body and never come loose from it.
 */

/** A corner of a facet: its place, how far round the axis from the front (towards its left), and how high. */
export interface Corner {
  p: Vec3;
  a: number;
  h: number;
}
export interface Patch {
  corners: readonly Corner[];
  colour: Rgb;
  /** What it was before anybody painted on it. */
  bare: Rgb;
  side: number;
  /** Which flat facet of the body it was cut from. */
  facet: number;
}
type Flat = readonly [x: number, y: number];
export interface Stencil {
  /** Convex, counter-clockwise as `on` lays it out. */
  outline: readonly Flat[];
  on(corner: Corner): Flat;
  /** Its colour; `bare` gives back what was there at first, a number makes it so much lighter or darker, and `null` cuts a hole. */
  paint: Rgb | "bare" | number | null;
  /** The sides of the body it may touch. */
  sides?(side: number): boolean;
}

const between = (a: Corner, b: Corner, k: number): Corner => ({
  p: [a.p[0] + (b.p[0] - a.p[0]) * k, a.p[1] + (b.p[1] - a.p[1]) * k, a.p[2] + (b.p[2] - a.p[2]) * k], a: a.a + (b.a - a.a) * k, h: a.h + (b.h - a.h) * k,
});
const LEAST = 1e-5;
/** Cuts a facet along a line; `far` is how far each corner lies on the kept side. */
function halves(corners: readonly Corner[], far: readonly number[]): [kept: Corner[], rest: Corner[]] {
  const [kept, rest]: [Corner[], Corner[]] = [[], []];
  corners.forEach((corner, i) => {
    const j = (i + 1) % corners.length;
    if (far[i]! >= -LEAST) kept.push(corner);
    if (far[i]! <= LEAST) rest.push(corner);
    if ((far[i]! > LEAST && far[j]! < -LEAST) || (far[i]! < -LEAST && far[j]! > LEAST)) {
      const cut = between(corner, corners[j]!, far[i]! / (far[i]! - far[j]!));
      kept.push(cut);
      rest.push(cut);
    }
  });
  return [kept, rest];
}

export function stencil(patches: readonly Patch[], { outline, on, paint, sides }: Stencil): Patch[] {
  const lines = outline.map((from, i) => [from, outline[(i + 1) % outline.length]!] as const);
  return patches.flatMap((patch) => {
    if (sides && !sides(patch.side)) return [patch];
    const depth = (corners: readonly Corner[], [from, to]: readonly [Flat, Flat]): number[] => corners.map((corner) => {
      const [x, y] = on(corner);
      return ((to[0] - from[0]) * (y - from[1]) - (to[1] - from[1]) * (x - from[0])) / Math.hypot(to[0] - from[0], to[1] - from[1]);
    });
    if (lines.some((line) => depth(patch.corners, line).every((far) => far <= LEAST))) return [patch];
    let inside: readonly Corner[] = patch.corners;
    const pieces: Patch[] = [];
    for (const line of lines) {
      const [kept, rest] = halves(inside, depth(inside, line));
      if (rest.length > 2) pieces.push({ ...patch, corners: rest });
      inside = kept;
      if (inside.length < 3) return [patch];
    }
    if (paint !== null) pieces.push({ ...patch, corners: inside, colour: paint === "bare" ? patch.bare : typeof paint === "number" ? scale(patch.colour, paint) : paint });
    return pieces;
  });
}
/** Only what lies within an outline. */
export function within(patches: readonly Patch[], outline: Stencil["outline"], on: Stencil["on"]): Patch[] {
  const mark: Rgb = [-1, -1, -1];
  return stencil(patches, { outline, on, paint: mark }).filter(({ colour }) => colour === mark).map((patch) => ({ ...patch, colour: patch.bare }));
}

const less = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** How far the way from a to b to c bends to the left, seen from outside: the sine of it. */
function bends(a: Vec3, b: Vec3, c: Vec3, out: Vec3): number {
  const [u, v] = [less(b, a), less(c, b)];
  const n = cross(u, v);
  return (n[0] * out[0] + n[1] * out[1] + n[2] * out[2]) / (Math.hypot(...u) * Math.hypot(...v) || 1);
}
const same = (a: Vec3, b: Vec3): boolean => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 2e-5;
function plain(corners: readonly Corner[], out: Vec3): Corner[] {
  const apart = corners.filter(({ p }, i) => !same(p, corners[(i + 1) % corners.length]!.p));
  return apart.filter(({ p }, i) => Math.abs(bends(apart.at(i - 1)!.p, p, apart[(i + 1) % apart.length]!.p, out)) > 2e-3);
}
/** Both in one, where they share a whole edge and stay convex together. */
function joined(a: readonly Corner[], b: readonly Corner[], out: Vec3): Corner[] | null {
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) {
    if (!same(a[i]!.p, b[(j + 1) % b.length]!.p) || !same(a[(i + 1) % a.length]!.p, b[j]!.p)) continue;
    const round = plain([...a.slice(i + 1), ...a.slice(0, i + 1), ...Array.from({ length: b.length - 2 }, (_, k) => b[(j + 2 + k) % b.length]!)], out);
    return round.length > 2 && round.every(({ p }, k) => bends(round.at(k - 1)!.p, p, round[(k + 1) % round.length]!.p, out) > 0) ? round : null;
  }
  return null;
}
/** Every cut leaves slivers behind. Those of one colour on one facet become one piece again, as long as that is convex. */
export function healed(patches: readonly Patch[]): Patch[] {
  const heaps = new Map<string, Patch[]>();
  for (const patch of patches) {
    const key = `${patch.facet} ${patch.colour.join()}`;
    heaps.set(key, [...(heaps.get(key) ?? []), patch]);
  }
  return [...heaps.values()].flatMap((heap) => {
    // The largest of them says which way the facet looks.
    const ways = heap.map(({ corners }) => corners.slice(2).reduce<Vec3>((sum, { p }, i) => {
      const n = cross(less(corners[i + 1]!.p, corners[0]!.p), less(p, corners[0]!.p));
      return [sum[0] + n[0], sum[1] + n[1], sum[2] + n[2]];
    }, [0, 0, 0]));
    const way = ways.reduce((most, n) => (Math.hypot(...n) > Math.hypot(...most) ? n : most));
    const long = Math.hypot(...way) || 1;
    const out: Vec3 = [way[0] / long, way[1] / long, way[2] / long];
    const list = heap.map((patch) => ({ ...patch, corners: plain(patch.corners, out) })).filter(({ corners }) => corners.length > 2);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const both = joined(list[i]!.corners, list[j]!.corners, out);
      if (!both) continue;
      list[i] = { ...list[i]!, corners: both };
      list.splice(j, 1);
      [i, j] = [-1, list.length];
    }
    return list;
  });
}

export function lay(mesh: PaintMesh, patches: readonly Patch[]): void {
  for (const { corners, colour } of healed(patches)) {
    const look = { color: colour, skin: Skin.wood, map: FINE_STROKES };
    for (let i = 1; i + 1 < corners.length; i++) facet(mesh, corners[0]!.p, corners[i]!.p, corners[i + 1]!.p, look);
  }
}

/** A petal, a leaf or a lozenge: round about its middle, `long` along `turn` and `wide` across it, both from the middle. */
export const oval = (x: number, y: number, long: number, wide: number, turn = 0, corners = 8): Flat[] => Array.from({ length: corners }, (_, i) => {
  const a = (i / corners) * Math.PI * 2;
  const [u, v] = [Math.cos(a) * long, Math.sin(a) * wide];
  return [x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn)];
});
