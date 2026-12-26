import { blend, cross, hex, type Look, norm, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { along, type Frame, frame, minus, put } from "./marionette-bones";
import { facet, lerp, loft } from "./rig";

/** The paint of the Marionette and the plain forms it is put together from. */

// ---------- Paint ----------

/** Lighter and warmer than on the sheet, for it stands in the blue of the night; the silver darker, or it would pass for porcelain. */
export const C = {
  porcelain: hex("#fff6ee"), shade: hex("#a99fbb"), hollow: hex("#4b3a5c"), rose: hex("#d98f98"), crack: hex("#21141f"), lip: hex("#6a1c30"),
  wood: hex("#94603a"), grain: hex("#3f2518"), core: hex("#ffa22e"), dark: hex("#1c1118"),
  silver: hex("#6a6f88"), bright: hex("#eef1ff"), tarnish: hex("#32354a"), rust: hex("#7a4326"), iron: hex("#3c3949"),
  plum: hex("#7c2f63"), deep: hex("#3a1640"), scarf: hex("#a8447a"),
  brass: hex("#b07c33"), old: hex("#5f4026"), gleam: hex("#e6b95e"), string: hex("#e8281a"), silk: hex("#ffb8a4"), ember: hex("#ff4a1c"), amber: hex("#ff6a06"), glow: hex("#ff5210"),
};

export const dice = (a: number, b: number, c: number): number => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
/** A soft cloud from 0 to 1 over space, for what has no edges: tarnish, glaze. */
export const cloud = ([x, y, z]: Vec3, fine: number, seed: number): number => 0.5 + 0.25 * (Math.sin((x * 1.7 + y * 2.3) * fine + seed) + Math.sin((z * 2.1 - y * 1.3 + x) * fine * 1.3 + seed * 2.7));
export type Paint = (row: number, side: number) => Look;
/** Lighter and darker facets of one colour, some of them leaning to another, as a painter lays them. */
export const facets = (base: Rgb, seed: number, other: Rgb = base, much = 0.4, spread = 0.5): Paint => (r, i) => {
  const [a, b] = [dice(r, i, seed), dice(i, r, seed + 3)];
  return { color: scale(blend(base, other, b < much ? 0.75 : b * 0.2), 1 - spread / 2 + a * spread) };
};
/** For grain and folds, where light runs down the length instead of from facet to facet. */
export const folds = (base: Rgb, seed: number, other: Rgb, much = 0.3): Paint => (r, c) => {
  const [a, b] = [dice(c, 1, seed), dice(c, 2, seed)];
  return { color: scale(blend(base, other, b < much ? 0.6 : b * 0.15), 0.55 + a * 0.75 + dice(r, c, seed) * 0.12) };
};
export const wood = (seed: number): Paint => folds(C.wood, seed, C.grain, 0.2);
export const SILVER: Look = { color: C.silver };
export const CHINA: Look = { color: C.porcelain };

const EACH = 14;
/** Paints over what is there, corner by corner, so that colours run into each other. `from` leaves out what was built before. */
export function tone(mesh: PaintMesh, shade: (p: Vec3, color: Rgb) => Rgb, from = 0): PaintMesh {
  const { data } = mesh;
  for (let i = from; i < data.length; i += EACH) {
    const c = shade([data[i]!, data[i + 1]!, data[i + 2]!], [data[i + 6]!, data[i + 7]!, data[i + 8]!]);
    for (let k = 0; k < 3; k++) data[i + 6 + k] = c[k]!;
  }
  return mesh;
}
/** Silver that nobody has polished for long: dark in clouds, with rust where the clouds are thickest. */
export const tarnished = (seed: number) => (p: Vec3, c: Rgb): Rgb => {
  const k = cloud(p, 14, seed);
  const old = blend(c, C.tarnish, Math.max(0, 0.75 - k * 1.4));
  return blend(old, C.rust, Math.min(0.85, Math.max(0, (cloud(p, 21, seed + 4) - 0.7) * 4)));
};
/** Porcelain: almost one white, a little colder in clouds. */
export const glazed = (p: Vec3, c: Rgb): Rgb => blend(c, C.shade, 0.22 * cloud(p, 9, 2));

/** Rounds a shape off: facets that meet share their light, unless the edge between them is sharper than `degrees`. */
export function soften(mesh: PaintMesh, degrees = 50): PaintMesh {
  const { data } = mesh;
  const least = Math.cos((degrees * Math.PI) / 180);
  const at = (i: number): Vec3 => [data[i]!, data[i + 1]!, data[i + 2]!];
  const key = (i: number): string => at(i).map((v) => Math.round(v * 4000)).join();
  const flat: Vec3[] = [];
  const around = new Map<string, number[]>();
  for (let t = 0; t < data.length / (EACH * 3); t++) {
    const [a, b, c] = [0, 1, 2].map((k) => at((t * 3 + k) * EACH)) as [Vec3, Vec3, Vec3];
    flat.push(cross(minus(b, a), minus(c, a)));
    for (let k = 0; k < 3; k++) {
      const name = key((t * 3 + k) * EACH);
      around.set(name, [...(around.get(name) ?? []), t]);
    }
  }
  const own = flat.map((n) => norm(n));
  for (let i = 0; i < data.length; i += EACH) {
    const mine = own[Math.floor(i / (EACH * 3))]!;
    const sum = [0, 0, 0];
    for (const t of around.get(key(i))!) {
      const other = own[t]!;
      if (mine[0] * other[0] + mine[1] * other[1] + mine[2] * other[2] < least) continue;
      for (let k = 0; k < 3; k++) sum[k]! += flat[t]![k]!;
    }
    const n = norm(sum as unknown as Vec3);
    for (let k = 0; k < 3; k++) data[i + 3 + k] = n[k]!;
  }
  return mesh;
}

const [KEY, PALE] = [norm([0.1, 0.8, 0.6]), hex("#e2e6ff")];
/**
 * Paints light and dark on as the card does: pale above, nearly black below, and a pale edge where a piece turns away. It
 * always faces him, so an edge that is modelled at its side is the edge he sees. Colours may be brighter than white: the
 * arena is dim. Porcelain has a light of its own besides, `glow`, so that face and hands are the palest things in any night.
 */
export function lamp(mesh: PaintMesh, { low = 0.4, high = 1.6, edge = 0.5, glow = 0, shines = (_: Rgb): boolean => true } = {}): PaintMesh {
  const { data } = mesh;
  for (let i = 0; i < data.length; i += EACH) {
    const [nx, ny, nz] = [data[i + 3]!, data[i + 4]!, data[i + 5]!];
    const c: Rgb = [data[i + 6]!, data[i + 7]!, data[i + 8]!];
    const k = share(-0.35, 0.95, nx * KEY[0] + ny * KEY[1] + nz * KEY[2]);
    const light = lerp(low, high, k * k * (3 - 2 * k));
    const rim = edge * (1 - Math.abs(nz)) ** 2 * share(-0.75, 0.25, ny);
    // The edge keeps something of its own colour: rose on the coat, straw on the wood.
    const own = blend(scale(c, 1 / Math.max(0.12, ...c)), PALE, 0.4);
    // What is black stays black, or the cracks would close.
    const much = rim * share(0.01, 0.06, Math.max(...c));
    for (let j = 0; j < 3; j++) data[i + 6 + j] = lerp(c[j]! * light, own[j]! * (glow ? 1.15 : 1.5), much);
    if (glow && shines(c)) data[i + 11] = glow;
  }
  return mesh;
}

// ---------- Forms ----------

export const WORLD: Frame = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
export type Row = readonly [y: number, x: number, z: number, wide: number, deep: number];
/**
 * A limb of rows along a frame, lowest first; `low` and `high` tear the first and the last ring along it, and `rim` gives
 * their edges a colour of their own that runs out into the plate.
 */
export function limb(mesh: PaintMesh, f: Frame, rows: readonly Row[], look: Paint | Look, { sides = 8, ends = "both" as "both" | "none" | "first" | "last", low = 0, high = 0, rim = null as Rgb | null } = {}): void {
  const grow = 1 / Math.cos(Math.PI / sides);
  const from = mesh.data.length;
  const rings = rows.map(([y, x, z, w, d], r) => Array.from({ length: sides }, (_, i): Vec3 => {
    const a = ((i + 0.5) / sides) * Math.PI * 2;
    const torn = r === 0 ? low * (i % 2) : r === rows.length - 1 ? -high * (i % 2) : 0;
    return put(f, [x + Math.sin(a) * w * grow, y + torn, z + Math.cos(a) * d * grow]);
  }));
  loft(mesh, rings, look, ends);
  if (!rim) return;
  const name = (p: Vec3): string => p.map((v) => Math.round(v * 4000)).join();
  const edge = new Set([...rings[0]!, ...rings[rings.length - 1]!].map(name));
  tone(mesh, (p, c) => (edge.has(name(p)) ? rim : c), from);
}
/** A turned piece around an axis: pairs of [way along it, radius]. */
export function turned(mesh: PaintMesh, centre: Vec3, axis: Vec3, rows: readonly (readonly [number, number])[], look: Paint | Look, sides = 10, ends: "both" | "none" | "first" | "last" = "both"): void {
  const y = norm(axis);
  const f = frame(centre, along(centre, y, 1), Math.abs(y[2]) > 0.8 ? [0, 1, 0] : [0, 0, 1]);
  limb(mesh, f, rows.map(([at, r]): Row => [at, 0, 0, r, r]), look, { sides, ends });
}
export const ball = (mesh: PaintMesh, centre: Vec3, r: number, look: Paint | Look, sides = 10, rings = 7, axis: Vec3 = [0, 1, 0]): void =>
  turned(mesh, centre, axis, Array.from({ length: rings }, (_, i) => {
    const a = (i / (rings - 1) - 0.5) * Math.PI * 0.94;
    return [Math.sin(a) * r, Math.cos(a) * r] as const;
  }), look, sides);
/** The head of a nail: a low cone. */
export function rivet(mesh: PaintMesh, at: Vec3, way: Vec3, r: number, look: Look = { color: C.bright }, sides = 5): void {
  const y = norm(way);
  const f = frame(at, along(at, y, 1), Math.abs(y[2]) > 0.8 ? [0, 1, 0] : [0, 0, 1]);
  const [top, foot] = [put(f, [0, r * 0.45, 0]), Array.from({ length: sides }, (_, i) => put(f, [Math.sin((i / sides) * Math.PI * 2) * r, 0, Math.cos((i / sides) * Math.PI * 2) * r]))];
  foot.forEach((p, i) => facet(mesh, p, foot[(i + 1) % sides]!, top, look));
}
/** Long thin wedges cut into the facets of a limb, for grain in wood and cracks in a plate: [side, from, to, width]. */
export function grain(mesh: PaintMesh, f: Frame, rows: readonly Row[], cuts: readonly (readonly [side: number, from: number, to: number, wide: number])[], look: Look, sides = 8): void {
  const at = (y: number, i: number, aside: number): Vec3 => {
    const n = Math.min(rows.length - 2, Math.max(0, rows.findIndex(([up]) => up >= y) - 1));
    const [a, b] = [rows[n]!, rows[n + 1]!];
    const k = share(a[0], b[0], y);
    const [x, z, w, d] = [1, 2, 3, 4].map((c) => lerp(a[c]!, b[c]!, k)) as [number, number, number, number];
    const turn = (i / sides) * Math.PI * 2;
    const [s, c] = [Math.sin(turn), Math.cos(turn)];
    return put(f, [x + s * (w + 0.003) + c * aside, y, z + c * (d + 0.003) - s * aside]);
  };
  for (const [side, from, to, wide] of cuts) {
    const mid = lerp(from, to, 0.4);
    const [low, high, l, r] = [at(from, side, wide), at(to, side, -wide), at(mid, side, -wide), at(mid, side, wide)];
    facet(mesh, low, r, l, look);
    facet(mesh, l, r, high, look);
  }
}

/**
 * Cloth or plate with a thickness, from a grid whose rows run downwards and whose columns run from the front over the
 * left to the back. Gives one mesh for each row of fields, so that each can hang on a bone of its own. `bare` leaves
 * out the inside of the first rows, where nobody can see it, and `sides` the narrow faces at the first and last column.
 */
export function sheet(grid: readonly (readonly Vec3[])[], thick: number, look: Paint, inside: Paint, bare = 0, sides = true): PaintMesh[] {
  const [rows, cols] = [grid.length, grid[0]!.length];
  const inner = grid.map((row, r) => row.map((p, c): Vec3 => {
    const across = minus(row[Math.min(c + 1, cols - 1)]!, row[Math.max(c - 1, 0)]!);
    const down = minus(grid[Math.min(r + 1, rows - 1)]![c]!, grid[Math.max(r - 1, 0)]![c]!);
    return along(p, norm(cross(down, across)), -thick);
  }));
  return Array.from({ length: rows - 1 }, (_, r) => {
    const mesh = new PaintMesh();
    const four = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, paint: Look): void => {
      facet(mesh, a, b, c, paint);
      facet(mesh, a, c, d, paint);
    };
    for (let c = 0; c < cols - 1; c++) {
      four(grid[r + 1]![c]!, grid[r + 1]![c + 1]!, grid[r]![c + 1]!, grid[r]![c]!, look(r, c));
      if (r >= bare) four(inner[r + 1]![c + 1]!, inner[r + 1]![c]!, inner[r]![c]!, inner[r]![c + 1]!, inside(r, c));
      if (r === rows - 2) four(inner[r + 1]![c]!, inner[r + 1]![c + 1]!, grid[r + 1]![c + 1]!, grid[r + 1]![c]!, look(r, c));
    }
    if (!sides) return mesh;
    four(inner[r + 1]![0]!, grid[r + 1]![0]!, grid[r]![0]!, inner[r]![0]!, look(r, 0));
    const e = cols - 1;
    four(grid[r + 1]![e]!, inner[r + 1]![e]!, inner[r]![e]!, grid[r]![e]!, look(r, e));
    return mesh;
  });
}
export const whole = (pieces: readonly PaintMesh[]): PaintMesh => {
  const mesh = new PaintMesh();
  for (const piece of pieces) mesh.take(piece);
  return mesh;
};
/** Seen in a mirror, a triangle turns the other way round, so two of its corners change places. */
export function mirrored(mesh: PaintMesh): PaintMesh {
  const out = new PaintMesh();
  for (let i = 0; i < mesh.data.length; i += EACH * 3) {
    for (const corner of [0, 2, 1]) {
      const at = mesh.data.slice(i + corner * EACH, i + corner * EACH + EACH);
      at[0] = -at[0]!;
      at[3] = -at[3]!;
      out.data.push(...at);
    }
  }
  return out;
}
export const share = (from: number, to: number, x: number): number => Math.min(1, Math.max(0, (x - from) / (to - from)));

/** How far forward a mesh stands at a place seen from the front, or how far back seen from behind. */
export function surfaceOf(mesh: PaintMesh, way: 1 | -1 = 1): (x: number, y: number) => number {
  const { data } = mesh;
  const corner = (i: number): Vec3 => [data[i]!, data[i + 1]!, data[i + 2]!];
  const all = Array.from({ length: data.length / 42 }, (_, i) => [corner(i * 42), corner(i * 42 + 14), corner(i * 42 + 28)] as const);
  return (x, y) => {
    let best = -Infinity;
    for (const [a, b, c] of all) {
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (Math.abs(area) < 1e-9) continue;
      const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / area;
      const v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / area;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      best = Math.max(best, way * (a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v));
    }
    return way * best;
  };
}
export type Surface = (x: number, y: number) => number;
export type Flat = readonly [x: number, y: number];
/** A patch on a surface seen from the front, its corners counter-clockwise. */
export function patch(mesh: PaintMesh, on: Surface, corners: readonly Flat[], proud: number, look: Look): void {
  const up = ([x, y]: Flat): Vec3 => [x, y, on(x, y) + proud];
  const mid: Flat = [corners.reduce((s, p) => s + p[0], 0) / corners.length, corners.reduce((s, p) => s + p[1], 0) / corners.length];
  corners.forEach((p, i) => facet(mesh, up(p), up(corners[(i + 1) % corners.length]!), up(mid), look));
}
/** A line on a surface seen from the front, wide in the middle and thin at its ends. */
export function line(mesh: PaintMesh, on: Surface, points: readonly Flat[], wide: number, proud: number, look: Look): void {
  const n = points.length - 1;
  const edges = points.map((p, i): [Vec3, Vec3] => {
    const [a, b] = [points[Math.max(0, i - 1)]!, points[Math.min(n, i + 1)]!];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = wide * (0.35 + 0.65 * Math.sin((Math.PI * (i + 0.6)) / (n + 1.2)));
    const [sx, sy] = [(-(b[1] - a[1]) / long) * w, ((b[0] - a[0]) / long) * w];
    const at = (k: number): Vec3 => {
      const [x, y] = [p[0] + sx * k, p[1] + sy * k];
      const z = on(x, y);
      return [x, y, (Number.isFinite(z) ? z : on(p[0], p[1])) + proud];
    };
    return [at(1), at(-1)];
  });
  for (let i = 0; i < n; i++) {
    const [[a, b], [c, d]] = [edges[i]!, edges[i + 1]!];
    facet(mesh, a, b, d, look);
    facet(mesh, a, d, c, look);
  }
}
