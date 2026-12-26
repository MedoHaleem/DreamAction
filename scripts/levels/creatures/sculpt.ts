import { FINE_STROKES, type Look, norm, type PaintMesh, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";

/**
 * Sculpting with soft shapes instead of facets: a field says how far a point is from the skin (below 0 is inside), shapes melt
 * into each other, and `skin` lays a net of four-cornered patches over it. For parts lit as `sculpt`.
 */
export type Field = (x: number, y: number, z: number) => number;

/** Joins two shapes; `k` is how far from each other they begin to melt together. */
export const melt = (a: number, b: number, k: number): number => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
/** Takes the second out of the first, with an edge as soft as `k`. */
export const carve = (a: number, b: number, k: number): number => -melt(-a, b, k);

export function egg(x: number, y: number, z: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): number {
  const [a, b, c] = [(x - cx) / rx, (y - cy) / ry, (z - cz) / rz];
  const near = Math.sqrt(a * a + b * b + c * c);
  const steep = Math.sqrt((a / rx) ** 2 + (b / ry) ** 2 + (c / rz) ** 2);
  return steep < 1e-9 ? -Math.min(rx, ry, rz) : (near * (near - 1)) / steep;
}

/** A limb from `a` to `b`, `ra` thick at one end and `rb` at the other. */
export function limb(x: number, y: number, z: number, a: Vec3, b: Vec3, ra: number, rb: number): number {
  const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], x - a[0], y - a[1], z - a[2]];
  const t = Math.min(1, Math.max(0, (ux * vx + uy * vy + uz * vz) / (ux * ux + uy * uy + uz * uz)));
  return Math.sqrt((vx - ux * t) ** 2 + (vy - uy * t) ** 2 + (vz - uz * t) ** 2) - ra - (rb - ra) * t;
}

/** More points on the line through the given ones; every point may carry more numbers, such as its thickness. */
export function curve(line: readonly (readonly number[])[], steps: number): number[][] {
  const out: number[][] = [];
  for (let j = 0; j < line.length - 1; j++) {
    const [a, b, c, d] = [line[Math.max(0, j - 1)]!, line[j]!, line[j + 1]!, line[Math.min(line.length - 1, j + 2)]!];
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      out.push(b.map((_, k) => b[k]! + 0.5 * t * (c[k]! - a[k]! + t * (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]! + t * (3 * (b[k]! - c[k]!) - a[k]! + d[k]!)))));
    }
  }
  out.push([...line[line.length - 1]!]);
  return out;
}

export function slope(field: Field, [x, y, z]: Vec3, e = 0.04): Vec3 {
  return norm([field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)]);
}

/** How open the skin lies there: 1 in the open, less in a crease. `reach` is how far around it looks. */
export function open(field: Field, p: Vec3, n: Vec3, reach: number): number {
  let shut = 0;
  for (let i = 1; i <= 5; i++) {
    const far = (reach * i) / 5;
    shut += Math.max(0, far - field(p[0] + n[0] * far, p[1] + n[1] * far, p[2] + n[2] * far)) / far / 5;
  }
  return Math.max(0, 1 - shut);
}

/** Lines of a grid from `from` to `to`, whose gaps are as wide as `gap` says at each place. */
export function grid(from: number, to: number, gap: (at: number) => number): number[] {
  const out = [from];
  while (out[out.length - 1]! < to) out.push(out[out.length - 1]! + gap(out[out.length - 1]!));
  return out;
}

export interface Net { points: Vec3[]; normals: Vec3[]; patches: [number, number, number, number][] }

/** The skin of a field, the same on both sides: `xs` begins half a gap from the middle, and the other half is its mirror picture. */
export function skin(field: Field, xs: readonly number[], ys: readonly number[], zs: readonly number[], keep: (p: Vec3) => boolean = () => true): Net {
  // The first column of cells lies across the middle, so that its points fall on x = 0.
  const cols = [-xs[0]!, ...xs];
  const [w, h, d] = [cols.length, ys.length, zs.length];
  const at = (i: number, j: number, k: number): number => i + w * (j + h * k);
  const far = new Float32Array(w * h * d);
  for (let k = 0; k < d; k++) for (let j = 0; j < h; j++) {
    for (let i = 1; i < w; i++) far[at(i, j, k)] = field(cols[i]!, ys[j]!, zs[k]!);
    far[at(0, j, k)] = far[at(1, j, k)]!;
  }
  const [points, normals]: [Vec3[], Vec3[]] = [[], []];
  const cell = new Int32Array(w * h * d).fill(-1);
  const corner: Vec3[] = [];
  for (let k = 0; k < d - 1; k++) for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    let inside = 0;
    for (let n = 0; n < 8; n++) if (far[at(i + (n & 1), j + ((n >> 1) & 1), k + (n >> 2))]! < 0) inside++;
    if (inside === 0 || inside === 8) continue;
    corner.length = 0;
    for (let n = 0; n < 8; n++) for (const bit of [1, 2, 4]) {
      if (n & bit) continue;
      const m = n | bit;
      const read = (c: number): [Vec3, number] => [[cols[i + (c & 1)]!, ys[j + ((c >> 1) & 1)]!, zs[k + (c >> 2)]!], far[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]!];
      const [[p, a], [q, b]] = [read(n), read(m)];
      if (a < 0 === b < 0) continue;
      const t = a / (a - b);
      corner.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]);
    }
    let p: Vec3 = [0, 1, 2].map((c) => corner.reduce((sum, v) => sum + v[c]!, 0) / corner.length) as unknown as Vec3;
    const most = (zs[k + 1]! - zs[k]!) * 0.6;
    for (let n = 0; n < 2; n++) {
      const s = slope(field, p);
      const off = Math.min(most, Math.max(-most, field(...p)));
      p = [p[0] - s[0] * off, p[1] - s[1] * off, p[2] - s[2] * off];
    }
    if (i === 0) p = [0, p[1], p[2]];
    cell[at(i, j, k)] = points.length;
    points.push(p);
    const n = slope(field, p);
    normals.push(i === 0 ? norm([0, n[1], n[2]]) : n);
  }
  const patches: Net["patches"] = [];
  const add = (a: number, b: number, c: number, e: number, turned: boolean): void => {
    if (Math.min(a, b, c, e) < 0) return;
    if (![a, b, c, e].some((n) => keep(points[n]!))) return;
    patches.push(turned ? [e, c, b, a] : [a, b, c, e]);
  };
  for (let k = 1; k < d - 1; k++) for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
    const here = far[at(i, j, k)]! < 0;
    const c = (x: number, y: number, z: number): number => cell[at(i - x, j - y, k - z)]!;
    if (here !== far[at(i + 1, j, k)]! < 0) add(c(0, 1, 1), c(0, 0, 1), c(0, 0, 0), c(0, 1, 0), !here);
    if (here !== far[at(i, j + 1, k)]! < 0) add(c(1, 0, 1), c(1, 0, 0), c(0, 0, 0), c(0, 0, 1), !here);
    if (here !== far[at(i, j, k + 1)]! < 0) add(c(1, 1, 0), c(0, 1, 0), c(0, 0, 0), c(1, 0, 0), !here);
  }
  // The other half.
  const twin = points.map((p, n) => {
    if (p[0] === 0) return n;
    points.push([-p[0], p[1], p[2]]);
    const m = normals[n]!;
    normals.push([-m[0], m[1], m[2]]);
    return points.length - 1;
  });
  for (const [a, b, c, e] of [...patches]) patches.push([twin[e]!, twin[c]!, twin[b]!, twin[a]!]);
  return { points, normals, patches };
}

/** Paints a net. `colour` is asked once for each corner; `place` and `turn` bring points and directions into the creature. */
export function cover(mesh: PaintMesh, net: Net, colour: (p: Vec3, n: Vec3) => Rgb, place: (p: Vec3) => Vec3 = (p) => p, turn: (n: Vec3) => Vec3 = (n) => n): void {
  const looks = net.points.map((p, i): Look => ({ color: colour(p, net.normals[i]!), skin: Skin.plaster, map: FINE_STROKES }));
  const [points, normals] = [net.points.map(place), net.normals.map(turn)];
  const corner = (n: number): void => mesh.vertex(points[n]!, normals[n]!, looks[n]!);
  for (const [a, b, c, d] of net.patches) for (const n of [a, b, c, a, c, d]) corner(n);
}

/**
 * A strand along a line of [x, y, z, half its breadth, half its thickness]: it lies flat on `up`, which is the way it faces at each point.
 * `colour` gets how far along it is and how far round, 0..1 both, a quarter round being the side that faces `up`.
 */
export function strand(mesh: PaintMesh, open: readonly (readonly number[])[], up: (p: Vec3, along: number) => Vec3, colour: (along: number, round: number) => Rgb, sides = 6): void {
  // Its ends are round, however thick it is there.
  const end = (p: readonly number[], q: readonly number[], out: number, left: number): number[] => {
    const far = Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!) || 1;
    return [0, 1, 2].map((k) => p[k]! + ((p[k]! - q[k]!) / far) * p[3]! * out).concat(p[3]! * left, p[4]! * left);
  };
  const [first, last] = [open[0]!, open[open.length - 1]!];
  const [second, before] = [open[1]!, open[open.length - 2]!];
  const thick = Math.max(...open.map((p) => p[3]!)) * 0.2;
  const line = [
    ...(first[3]! > thick ? [end(first, second, 0.9, 0), end(first, second, 0.55, 0.75)] : []), ...open,
    ...(last[3]! > thick ? [end(last, before, 0.55, 0.75), end(last, before, 0.9, 0)] : []),
  ];
  const rows = line.map((p, i) => {
    const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
    const way = norm([b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!]);
    const along = i / (line.length - 1);
    const out = up([p[0]!, p[1]!, p[2]!], along);
    const k = out[0] * way[0] + out[1] * way[1] + out[2] * way[2];
    const top = norm([out[0] - way[0] * k, out[1] - way[1] * k, out[2] - way[2] * k]);
    const side: Vec3 = [top[1] * way[2] - top[2] * way[1], top[2] * way[0] - top[0] * way[2], top[0] * way[1] - top[1] * way[0]];
    const [wide, thick] = [Math.max(1e-4, p[3]!), Math.max(1e-4, p[4]!)];
    return Array.from({ length: sides + 1 }, (_, n) => {
      const angle = (n / sides) * Math.PI * 2;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const at: Vec3 = [0, 1, 2].map((q) => p[q]! + side[q]! * c * wide + top[q]! * s * thick) as unknown as Vec3;
      const face = norm([0, 1, 2].map((q) => (side[q]! * c) / wide + (top[q]! * s) / thick) as unknown as Vec3);
      return { at, face, look: { color: colour(along, n / sides), skin: Skin.wood, map: FINE_STROKES } satisfies Look };
    });
  });
  for (let i = 0; i < rows.length - 1; i++) for (let n = 0; n < sides; n++) {
    const [a, b, c, d] = [rows[i]![n]!, rows[i]![n + 1]!, rows[i + 1]![n + 1]!, rows[i + 1]![n]!];
    for (const v of [a, b, c, a, c, d]) mesh.vertex(v.at, v.face, v.look);
  }
}

/**
 * A soft sheet that closes round on itself, such as a robe or a head of hair. `rows` go from the bottom up, and each goes
 * round counter-clockwise seen from below, so that it faces outwards. `colour` is asked once for each corner.
 */
export function sheet(mesh: PaintMesh, rows: readonly (readonly Vec3[])[], colour: (row: number, col: number, n: Vec3) => Rgb): void {
  const across = rows[0]!.length;
  const corners = rows.map((row, i) => row.map((at, n) => {
    const [a, b] = [row[(n + across - 1) % across]!, row[(n + 1) % across]!];
    const [c, d] = [rows[Math.max(0, i - 1)]![n]!, rows[Math.min(rows.length - 1, i + 1)]![n]!];
    const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - c[0], d[1] - c[1], d[2] - c[2]]] as [Vec3, Vec3];
    const face = norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
    return { at, face, look: { color: colour(i, n, face), skin: Skin.plaster, map: FINE_STROKES } satisfies Look };
  }));
  const apart = (a: Vec3, b: Vec3): number => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  for (let i = 0; i < rows.length - 1; i++) for (let n = 0; n < across; n++) {
    const m = (n + 1) % across;
    const [a, b, c, d] = [corners[i]![n]!, corners[i]![m]!, corners[i + 1]![m]!, corners[i + 1]![n]!];
    // Cut along the shorter way across, so that a slanting fold keeps a clean ridge.
    for (const v of apart(a.at, c.at) <= apart(b.at, d.at) ? [a, b, c, a, c, d] : [a, b, d, b, c, d]) mesh.vertex(v.at, v.face, v.look);
  }
}
