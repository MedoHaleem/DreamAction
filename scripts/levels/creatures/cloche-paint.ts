import { blend, cross, FINE_STROKES, hex, norm, type PaintMesh, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import type { Place } from "./terror-kit";

/**
 * What the Silver-Cloche is made of: old silver that nobody has polished for years, grey as pewter with a cast of green and brown. It
 * still answers the light, but dully: one soft bright patch high in front, a fainter one behind, and darker the nearer to the floor.
 */
const TURN = Math.PI * 2;
export const bell = (x: number, wide: number): number => Math.exp(-((x / wide) ** 2));
const apart = (a: number, b: number): number => { const d = (a - b) % TURN; return d > Math.PI ? d - TURN : d < -Math.PI ? d + TURN : d; };

const dot3 = (x: number, y: number, z: number): number => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
/** Soft clouds, 0 to 1, whose lumps are one unit wide. */
export function cloud(x: number, y: number, z: number): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [x - i, y - j, z - k].map((t) => t * t * (3 - 2 * t)) as [number, number, number];
  let sum = 0;
  for (let n = 0; n < 8; n++) {
    const [a, b, c] = [n & 1, (n >> 1) & 1, n >> 2];
    sum += dot3(i + a, j + b, k + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w);
  }
  return sum;
}
/** Two sizes of cloud at once, about 0.2 to 0.8. */
export const clouds = ([x, y, z]: Vec3, size: number, seed = 0): number => cloud(x / size + seed * 7.7, y / size, z / size + seed) * 0.65 + cloud((x / size) * 2.3 + 4, (y / size) * 2.3 + seed * 3.1, (z / size) * 2.3) * 0.35;

const RAMP = (["#151611", "#35362f", "#5e5f55", "#8c8c80", "#bcbaa9", "#f6f1de"] as const).map(hex) as Rgb[];
/** Pewter from its darkest, 0, to the light caught on an edge, 1. */
export const grey = (v: number): Rgb => {
  const x = Math.min(0.9999, Math.max(0, v)) * (RAMP.length - 1);
  return blend(RAMP[Math.floor(x)]!, RAMP[Math.floor(x) + 1]!, x - Math.floor(x));
};
export const GRIME = hex("#3a3022");
const RUSSET = hex("#7d6845"), BLACK = hex("#15130f");
export const IVORY = { root: hex("#35231a"), stain: hex("#94703f"), body: hex("#dfcda6"), tip: hex("#fff5da"), shade: hex("#8d7a63") } as const;

/** `worn` 0 to 1 is how much brown sits there, `dark` how little light gets there. */
export function silver(p: Vec3, n: Vec3, { worn = 0.3, dark = 0, seed = 0 }: { worn?: number; dark?: number; seed?: number } = {}): Rgb {
  const a = Math.atan2(n[0], n[2]), up = Math.asin(Math.max(-1, Math.min(1, n[1])));
  const [broad, fine] = [clouds(p, 0.1, seed) - 0.5, clouds(p, 0.034, seed + 9) - 0.5];
  let v = 0.5 + 0.12 * Math.sin(up);
  v += 0.52 * bell(apart(a, -0.12), 0.42) * bell(up - 0.84, 0.3) + 0.2 * bell(apart(a, -0.95), 0.2) * bell(up - 0.66, 0.26) + 0.44 * bell(apart(a, 2.95), 0.42) * bell(up - 0.8, 0.3);
  // Its flanks turn into the dark of the room, and whatever looks at the floor lies in shade.
  v -= 0.19 * bell(apart(a, 1.4), 0.62) + 0.19 * bell(apart(a, -1.75), 0.55) + 0.12 * bell(up - 0.1, 0.3) + 0.2 * smooth(-0.15, -1.2, up);
  v += broad * 0.62 + fine * 0.5;
  const brown = Math.min(1, worn * 1.7 * smooth(0.48, 0.72, clouds(p, 0.06, seed + 3)) + worn * 0.14);
  const c = blend(grey(v), blend(GRIME, RUSSET, Math.min(1, Math.max(0, v * 1.15))), brown * 0.78);
  return dark ? blend(c, BLACK, dark) : c;
}

const lookOf = (color: Rgb) => ({ color, skin: Skin.plaster, map: FINE_STROKES });
export interface Corner { p: Vec3; n: Vec3; c: Rgb }
/** Patches between rows of corners that carry their own normals and colours; a patch without area is left out. `turned` shows its other side. */
export function net(mesh: PaintMesh, rows: readonly (readonly Corner[])[], { round = false, turned = false }: { round?: boolean; turned?: boolean } = {}): void {
  const put = (a: Corner, b: Corner, c: Corner): void => {
    const [u, v] = [[0, 1, 2].map((k) => b.p[k]! - a.p[k]!), [0, 1, 2].map((k) => c.p[k]! - a.p[k]!)] as unknown as [Vec3, Vec3];
    if (Math.hypot(...cross(u, v)) < 2e-8) return;
    for (const { p, n, c: color } of turned ? [a, c, b] : [a, b, c]) mesh.vertex(p, n, lookOf(color));
  };
  for (let r = 0; r + 1 < rows.length; r++) {
    const [low, high] = [rows[r]!, rows[r + 1]!];
    const many = low.length;
    for (let i = 0; i < (round ? many : many - 1); i++) {
      const j = (i + 1) % many;
      put(low[i]!, low[j]!, high[j]!);
      put(low[i]!, high[j]!, high[i]!);
    }
  }
}

export interface Spot { a: number; r: number; y: number; p: Vec3; n: Vec3; row: number }
/**
 * A bowl, bell or ring turned about its upright axis, from its lowest row to its highest; `inside` faces its axis. `warp` moves points,
 * for dents. Colours are asked for with the place and the way it faces as it lies in its own metres, before `at` puts it anywhere.
 */
export function spun(mesh: PaintMesh, at: Place, rows: readonly (readonly [r: number, y: number])[], sides: number, colour: (spot: Spot) => Rgb, { inside = false, warp = (p) => p }: { inside?: boolean; warp?: (p: Vec3, a: number, y: number) => Vec3 } = {}): void {
  const grid = rows.map(([r, y]) => Array.from({ length: sides }, (_, i): Vec3 => { const a = (i / sides) * TURN; return warp([Math.sin(a) * r, y, Math.cos(a) * r], a, y); }));
  const zero = at(0, 0, 0);
  net(mesh, grid.map((row, r) => row.map((p, i): Corner => {
    const [w, e] = [row[(i + sides - 1) % sides]!, row[(i + 1) % sides]!];
    const [d, u] = [grid[Math.max(0, r - 1)]![i]!, grid[Math.min(rows.length - 1, r + 1)]![i]!];
    const a = (i / sides) * TURN;
    // At the very middle there is no way round, only up or down.
    const steep = rows[r]![0] < 1e-4;
    const rise = rows[Math.min(rows.length - 1, r + 1)]![0] - rows[Math.max(0, r - 1)]![0];
    let n: Vec3 = steep ? [0, rise < 0 ? 1 : -1, 0] : norm(cross([e[0] - w[0], e[1] - w[1], e[2] - w[2]], [u[0] - d[0], u[1] - d[1], u[2] - d[2]]));
    if (inside) n = [-n[0], -n[1], -n[2]];
    const m = at(...n);
    return { p: at(...p), n: [m[0] - zero[0], m[1] - zero[1], m[2] - zero[2]], c: colour({ a: a > Math.PI ? a - TURN : a, r: rows[r]![0], y: rows[r]![1], p, n, row: r }) };
  })), { round: true, turned: inside });
}

/** One place along a rod: where, half its breadth, half its thickness. */
export type Knot = readonly [x: number, y: number, z: number, wide: number, thick: number];
/** A rod, blade or tooth along a line, with an oval section that lies flat on `up`. `colour` gets how far along and how far round it is; a quarter round faces `up`. */
export function rod(mesh: PaintMesh, line: readonly Knot[], up: Vec3, colour: (p: Vec3, n: Vec3, along: number, round: number) => Rgb, sides = 6, at: Place = (x, y, z) => [x, y, z]): void {
  const zero = at(0, 0, 0);
  net(mesh, line.map((k, i) => {
    const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
    const way = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const lean = up[0] * way[0] + up[1] * way[1] + up[2] * way[2];
    const top = norm([up[0] - way[0] * lean, up[1] - way[1] * lean, up[2] - way[2] * lean]);
    const side = cross(top, way);
    // A tip or a round end faces along the rod as well.
    const slope = (b[3] - a[3]) / (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1);
    return Array.from({ length: sides }, (_, n): Corner => {
      const [c, s] = [Math.cos((n / sides) * TURN), Math.sin((n / sides) * TURN)];
      const p = [0, 1, 2].map((q) => k[q]! + side[q]! * c * k[3] + top[q]! * s * k[4]) as unknown as Vec3;
      const [w, t] = [Math.max(k[3], 1e-3), Math.max(k[4], 1e-3)];
      const out = norm([0, 1, 2].map((q) => (side[q]! * c) / w + (top[q]! * s) / t) as unknown as Vec3);
      const face = norm([0, 1, 2].map((q) => out[q]! - way[q]! * slope * 0.8) as unknown as Vec3);
      const m = at(...face);
      return { p: at(...p), n: [m[0] - zero[0], m[1] - zero[1], m[2] - zero[2]], c: colour(p, face, i / (line.length - 1), n / sides) };
    });
  }), { round: true });
}
