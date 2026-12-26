/**
 * A net of triangles over a cloth that is known at very many points: few where it lies even, many where it bends or changes its
 * colour. It begins with the points it must keep and always adds the one that it misses by most, as maps of mountains are thinned.
 */
interface Tri {
  a: number;
  b: number;
  c: number;
  /** The circle through its three corners: middle and radius squared. */
  x: number;
  y: number;
  r: number;
  /** The points that lie in it, and the one it misses by most. */
  holds: number[];
  worst: number;
  by: number;
}

export interface Points {
  /** Where each lies on the cloth spread out flat, two numbers each. */
  flat: Float64Array;
  /** What the net has to come near: `wide` numbers each, such as place and colour. */
  is: Float64Array;
  wide: number;
  /** How much each matters; 0 for those that nobody sees. */
  matters: Float64Array;
}

/** Corners of triangles, counter-clockwise on the flat cloth. The first four of `keep` are the corners of the whole, in order round it. */
export function netOver({ flat, is, wide, matters }: Points, keep: readonly number[], most: number): [number, number, number][] {
  const area = (a: number, b: number, c: number): number => (flat[b * 2]! - flat[a * 2]!) * (flat[c * 2 + 1]! - flat[a * 2 + 1]!) - (flat[b * 2 + 1]! - flat[a * 2 + 1]!) * (flat[c * 2]! - flat[a * 2]!);
  const triangle = (a: number, b: number, c: number): Tri => {
    const [ax, ay] = [flat[a * 2]!, flat[a * 2 + 1]!];
    const [bx, by, cx, cy] = [flat[b * 2]! - ax, flat[b * 2 + 1]! - ay, flat[c * 2]! - ax, flat[c * 2 + 1]! - ay];
    const d = 2 * (bx * cy - by * cx);
    const [ux, uy] = [(cy * (bx * bx + by * by) - by * (cx * cx + cy * cy)) / d, (bx * (cx * cx + cy * cy) - cx * (bx * bx + by * by)) / d];
    return { a, b, c, x: ax + ux, y: ay + uy, r: ux * ux + uy * uy, holds: [], worst: -1, by: 0 };
  };
  const holds = (tri: Tri, p: number): void => {
    tri.holds.push(p);
    const { a, b, c } = tri;
    const all = area(a, b, c);
    const [u, v] = [area(p, b, c) / all, area(a, p, c) / all];
    let off = 0;
    for (let k = 0; k < wide; k++) off += (is[p * wide + k]! - is[a * wide + k]! * u - is[b * wide + k]! * v - is[c * wide + k]! * (1 - u - v)) ** 2;
    off = Math.sqrt(off) * matters[p]!;
    if (off > tri.by) [tri.by, tri.worst] = [off, p];
  };
  let tris = [triangle(keep[0]!, keep[1]!, keep[2]!), triangle(keep[0]!, keep[2]!, keep[3]!)];
  const share = (points: readonly number[], among: readonly Tri[]): void => {
    for (const p of points) {
      let [best, deep] = [among[0]!, -Infinity];
      for (const tri of among) {
        const { a, b, c } = tri;
        const inside = Math.min(area(p, b, c), area(a, p, c), area(a, b, p)) / area(a, b, c);
        if (inside > deep) [best, deep] = [tri, inside];
      }
      holds(best, p);
    }
  };
  const first = new Set(keep.slice(0, 4));
  share(Array.from({ length: flat.length / 2 }, (_, i) => i).filter((i) => !first.has(i)), tris);
  const add = (p: number): boolean => {
    const [x, y] = [flat[p * 2]!, flat[p * 2 + 1]!];
    const [stay, go]: [Tri[], Tri[]] = [[], []];
    for (const tri of tris) ((tri.x - x) ** 2 + (tri.y - y) ** 2 < tri.r * (1 - 1e-9) ? go : stay).push(tri);
    if (!go.length) return false;
    // The edges round the gap are those that only one of the lost triangles had.
    const edges = new Map<string, [number, number]>();
    for (const { a, b, c } of go) for (const [m, n] of [[a, b], [b, c], [c, a]] as const) if (!edges.delete(`${n},${m}`)) edges.set(`${m},${n}`, [m, n]);
    const fresh: Tri[] = [];
    for (const [m, n] of edges.values()) if (m !== p && n !== p && area(m, n, p) > 1e-9) fresh.push(triangle(m, n, p));
    if (!fresh.length) return false;
    share(go.flatMap((tri) => tri.holds).filter((q) => q !== p), fresh);
    tris = [...stay, ...fresh];
    return true;
  };
  for (const p of keep.slice(4)) add(p);
  while (tris.length < most) {
    let worst = tris[0]!;
    for (const tri of tris) if (tri.by > worst.by) worst = tri;
    if (worst.by <= 0) break;
    if (!add(worst.worst)) worst.by = 0;
  }
  return tris.map(({ a, b, c }) => [a, b, c]);
}
