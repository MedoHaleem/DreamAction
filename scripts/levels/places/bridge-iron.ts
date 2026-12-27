import { blend, cross, FINE_STROKES, hex, type Look, norm, type PaintMesh, random, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";

/** What the Storm Bridge is made of: its colours, and the iron, stone and wood from which every part of it is built. */

export const P = {
  iron: hex("#6e4e3c"), ironLit: hex("#855a44"), ironDark: hex("#33302f"), rust: hex("#a35a30"), rustDark: hex("#6d3b26"), steel: hex("#5b7376"),
  road: hex("#5a7077"), roadDark: hex("#42585f"), paving: hex("#728583"), kerb: hex("#94a49c"), mark: hex("#d6cfa8"), puddle: hex("#4f8f92"),
  stone: hex("#6b7f7c"), stoneLit: hex("#93a59b"), stoneDark: hex("#435a5c"), moss: hex("#4d7a5c"),
  plank: hex("#77675a"), plankLit: hex("#998571"), plankDark: hex("#4d443f"), rope: hex("#a08a62"),
  lamp: hex("#ffc868"), lampHot: hex("#ffe2a0"), window: hex("#f6b04f"), hole: hex("#101d22"), cream: hex("#d9d2b8"), warn: hex("#8f4030"), canvas: hex("#7f8f7a"),
} as const;

export type Tone = (n: number) => Look;
/** Looks of one stuff that differ a little from piece to piece; `n` picks one. */
export function tones(mesh: PaintMesh, color: Rgb, more: Omit<Look, "color" | "id"> = {}, spread = 0.16, count = 5): Tone {
  const looks = Array.from({ length: count }, (_, i): Look => ({ ...more, color: scale(color, 1 - spread + (2 * spread * ((i * 3) % count)) / (count - 1)), id: mesh.freshId() }));
  return (n) => looks[((Math.round(n) % count) + count) % count]!;
}
export interface Stuff { iron: Tone; lit: Tone; rust: Tone; dark: Tone; road: Tone; stone: Tone; stoneLit: Tone; stoneDark: Tone; plank: Tone; kerb: Tone }
export const stuffOf = (mesh: PaintMesh): Stuff => ({
  iron: tones(mesh, P.iron, { map: FINE_STROKES }), lit: tones(mesh, P.ironLit, { map: FINE_STROKES }), rust: tones(mesh, P.rust, { map: FINE_STROKES }, 0.24), dark: tones(mesh, P.ironDark, { map: FINE_STROKES }),
  road: tones(mesh, P.road, { skin: Skin.road }, 0.06), stone: tones(mesh, P.stone, { skin: Skin.stone }), stoneLit: tones(mesh, P.stoneLit, { skin: Skin.stone }, 0.1), stoneDark: tones(mesh, P.stoneDark, { skin: Skin.stone }),
  plank: tones(mesh, P.plank, { skin: Skin.wood, map: FINE_STROKES }, 0.24, 7), kerb: tones(mesh, P.kerb, { skin: Skin.stone, map: FINE_STROKES }, 0.12),
});

/** The same below the river, where no rust stays red for long: iron under petrol paint, and green with damp. */
export const wetOf = (mesh: PaintMesh): Stuff => ({
  ...stuffOf(mesh), iron: tones(mesh, hex("#38565f"), { map: FINE_STROKES }), lit: tones(mesh, hex("#7b8f88"), { map: FINE_STROKES }), rust: tones(mesh, hex("#456a66"), { map: FINE_STROKES }, 0.24),
});

export const plus = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const between = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** A square beam from one point to another: `wide` to its sides, `high` along what is nearest to `up`. */
export function strut(mesh: PaintMesh, a: Vec3, b: Vec3, wide: number, high: number, look: Look, up: Vec3 = [0, 1, 0], ends = true): void {
  const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const side = norm(cross(Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) > 0.98 ? [d[1], d[2], d[0]] : up, d));
  const over = cross(d, side);
  const at = (o: Vec3, s: number, u: number): Vec3 => plus(plus(o, side, (s * wide) / 2), over, (u * high) / 2);
  const round = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  round.forEach(([s, u], i) => {
    const [s2, u2] = round[(i + 1) % 4]!;
    mesh.quad(at(a, s2, u2), at(b, s2, u2), at(b, s, u), at(a, s, u), look);
  });
  if (!ends) return;
  mesh.quad(at(a, -1, 1), at(a, 1, 1), at(a, 1, -1), at(a, -1, -1), look);
  mesh.quad(at(b, -1, -1), at(b, 1, -1), at(b, 1, 1), at(b, -1, 1), look);
}
/** A rolled beam with its two flanges. */
export function girder(mesh: PaintMesh, a: Vec3, b: Vec3, wide: number, high: number, tone: Tone, n = 0, up: Vec3 = [0, 1, 0]): void {
  const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const side = norm(cross(Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) > 0.98 ? [d[1], d[2], d[0]] : up, d));
  const over = cross(d, side);
  const thick = Math.max(0.03, high * 0.13);
  for (const s of [-1, 1]) strut(mesh, plus(a, over, (s * (high - thick)) / 2), plus(b, over, (s * (high - thick)) / 2), wide, thick, tone(n + (s > 0 ? 2 : 0)), up);
  strut(mesh, a, b, wide * 0.22, high - thick * 2, tone(n + 1), up);
}
/** Two slim angles with flat bars laced between them, as old bridges are built. */
export function laced(mesh: PaintMesh, a: Vec3, b: Vec3, wide: number, high: number, tone: Tone, n = 0, up: Vec3 = [0, 1, 0]): void {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const side = norm(cross(Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) > 0.98 ? [d[1], d[2], d[0]] : up, d));
  const over = cross(d, side);
  const bar = Math.max(0.05, high * 0.17);
  const at = (k: number, s: number): Vec3 => plus(between(a, b, k), over, s * (high / 2 - bar / 2));
  for (const s of [-1, 1]) strut(mesh, at(0, s), at(1, s), wide, bar, tone(n + (s > 0 ? 1 : 0)), up);
  const count = Math.max(2, Math.round(long / (high * 1.15)));
  for (let i = 0; i < count; i++) strut(mesh, at(i / count, i % 2 ? 1 : -1), at((i + 1) / count, i % 2 ? -1 : 1), wide * 0.35, bar * 0.8, tone(n + i), side, false);
}
/** A plate where beams meet, with its rivets. It stands across x. */
export function gusset(mesh: PaintMesh, [x, y, z]: Vec3, r: number, thick: number, look: Look, rivet: Look, out: 1 | -1): void {
  const shape = [[-1, -0.55], [-0.5, -1], [0.5, -1], [1, -0.55], [1, 0.4], [0.45, 1], [-0.45, 1], [-1, 0.4]] as const;
  const at = (i: number, dx: number): Vec3 => [x + dx, y + shape[i % 8]![1] * r, z + shape[i % 8]![0] * r];
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {
    const [a, b, o] = [at(i, (s * thick) / 2), at(i + 1, (s * thick) / 2), [x + (s * thick) / 2, y, z] as Vec3];
    const n: Vec3 = [s, 0, 0];
    if (s > 0) mesh.tri(o, b, a, n, n, n, look);
    else mesh.tri(o, a, b, n, n, n, look);
    mesh.twoSided(at(i, -thick / 2), at(i, thick / 2), at(i + 1, thick / 2), at(i + 1, -thick / 2), look);
  }
  for (let i = 0; i < 8; i++) mesh.box(x + (out * thick) / 2 + out * 0.012, y + shape[i]![1] * r * 0.74 - 0.025, z + shape[i]![0] * r * 0.74, 0.03, 0.05, 0.05, rivet, out > 0 ? "wb" : "eb");
}

/** A railing from one post to the next. `gone` tells where, in shares of its length, it is torn away. */
export function railing(mesh: PaintMesh, stuff: Stuff, a: Vec3, b: Vec3, { every = 2, high = 1.1, gone = [] as readonly (readonly [number, number])[], seed = 1, plain = false } = {}): void {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const next = random(seed * 91 + 7);
  const bays = Math.max(1, Math.round(long / every));
  const at = (k: number, y: number): Vec3 => plus(between(a, b, k), [0, y, 0]);
  const missing = (k: number): boolean => gone.some(([from, to]) => k > from && k < to);
  for (let i = 0; i <= bays; i++) {
    const k = i / bays;
    if (missing(k)) continue;
    const foot = at(k, 0);
    mesh.turnedBox(foot[0], foot[1], foot[2], 0.12, high + 0.06, 0.12, Math.atan2(b[0] - a[0], b[2] - a[2]), stuff.iron(i));
    mesh.turnedBox(foot[0], foot[1], foot[2], 0.22, 0.09, 0.22, 0, stuff.dark(i));
    mesh.turnedBox(foot[0], foot[1] + high + 0.06, foot[2], 0.17, 0.05, 0.17, 0, stuff.lit(i));
    if (i === bays) break;
    if (missing(k + 0.5 / bays)) {
      // What is left of it hangs over the edge.
      const away = norm([b[2] - a[2], 0, a[0] - b[0]]);
      strut(mesh, at(k, high), plus(at(k + 0.55 / bays, high * 0.35), away, (next() - 0.5) * 0.9), 0.08, 0.07, stuff.rust(i));
      strut(mesh, at(k, 0.2), plus(at(k + 0.3 / bays, -0.15), away, (next() - 0.5) * 0.6), 0.05, 0.05, stuff.rust(i + 1));
      continue;
    }
    const [from, to] = [k, (i + 1) / bays];
    // Years and waves have bent it here and there.
    const sag = next() < 0.25 ? 0.05 + next() * 0.07 : 0;
    strut(mesh, at(from, high), at((from + to) / 2, high - sag), 0.13, 0.08, stuff.lit(i), [0, 1, 0], false);
    strut(mesh, at((from + to) / 2, high - sag), at(to, high), 0.13, 0.08, stuff.lit(i), [0, 1, 0], false);
    strut(mesh, at(from, 0.16), at(to, 0.16), 0.07, 0.06, stuff.iron(i), [0, 1, 0], false);
    strut(mesh, at(from, high - 0.24), at(to, high - 0.24), 0.06, 0.05, stuff.iron(i + 1), [0, 1, 0], false);
    const bars = plain ? 3 : 6;
    for (let n = 1; n < bars; n++) {
      if (next() < 0.06) continue;
      const u = from + ((to - from) * n) / bars;
      strut(mesh, at(u, 0.16), at(u, high - 0.24), 0.045, 0.045, stuff.iron(i + n), [1, 0, 0], false);
    }
  }
}

/** The old lamps of the promenade: cast iron on a stepped foot, with one six-sided lantern. The light itself is drawn by what moves. */
export function lampPost(mesh: PaintMesh, x: number, y: number, z: number, high: number, iron: Look = { color: P.iron, map: FINE_STROKES, id: mesh.freshId() }): void {
  const light: Look = { ...iron, color: scale(iron.color, 1.5), id: mesh.freshId() };
  mesh.lathe(x, y, z, [[0.34, 0], [0.34, 0.1], [0.26, 0.13], [0.24, 0.3], [0.17, 0.36], [0.14, 0.8], [0.19, 0.85], [0.19, 0.93], [0.1, 1], [0.085, 1.3], [0.115, 1.35], [0.07, 1.42]], iron, 8);
  mesh.lathe(x, y + 1.42, z, [[0.07, 0], [0.055, high - 2.1], [0.11, high - 2.04], [0.06, high - 1.96], [0.13, high - 1.84], [0.17, high - 1.8]], light, 7);
  for (const s of [-1, 1]) mesh.wire([[x + s * 0.05, y + high - 1.0, z], [x + s * 0.26, y + high - 0.92, z], [x + s * 0.32, y + high - 0.74, z], [x + s * 0.2, y + high - 0.62, z]], 0.02, iron, 4);
}
/** The head of such a lamp around `y`, its glass dark or alight. */
export function lanternHead(mesh: PaintMesh, x: number, y: number, z: number, size: number, glow: number, iron: Look = { color: P.ironDark, map: FINE_STROKES, id: mesh.freshId() }): void {
  mesh.lathe(x, y + size * 0.34, z, [[size * 0.42, 0], [size * 0.34, size * 0.06], [size * 0.16, size * 0.24], [size * 0.07, size * 0.27], [size * 0.09, size * 0.34], [0, size * 0.44]], iron, 6);
  mesh.lathe(x, y - size * 0.42, z, [[0, 0], [size * 0.2, 0.02], [size * 0.26, size * 0.1]], iron, 6);
  mesh.lathe(x, y - size * 0.33, z, [[size * 0.22, 0], [size * 0.34, size * 0.68]], glow > 0 ? { color: P.lampHot, glow, map: FINE_STROKES, id: mesh.freshId() } : { color: hex("#2d4a4c"), map: FINE_STROKES, id: mesh.freshId() }, 6);
  for (let i = 0; i < 6; i++) {
    const [c, s] = [Math.cos((i / 6) * Math.PI * 2), Math.sin((i / 6) * Math.PI * 2)];
    mesh.bar([x + c * size * 0.225, y - size * 0.33, z + s * size * 0.225], [x + c * size * 0.35, y + size * 0.35, z + s * size * 0.35], size * 0.026, iron, 3);
  }
}
/** The bridge's own lamps, on a tall post outside the railing, with an arm over the road. `x` is the post, `over` the light. */
export function roadLamp(mesh: PaintMesh, stuff: Stuff, x: number, y: number, z: number, over: number, high: number, lit = true): Vec3 {
  mesh.lathe(x, y, z, [[0.2, 0], [0.2, 0.3], [0.13, 0.42], [0.075, 1.5]], stuff.dark(1), 8);
  mesh.lathe(x, y + 1.5, z, [[0.075, 0], [0.05, high - 2.3]], stuff.iron(2), 6);
  const top: Vec3 = [x, y + high - 0.8, z];
  mesh.wire([top, [x + (over - x) * 0.08, y + high - 0.25, z], [x + (over - x) * 0.35, y + high + 0.1, z], [x + (over - x) * 0.8, y + high + 0.1, z]], 0.045, stuff.iron(3), 5);
  const s = Math.sign(over - x);
  const [head, mid] = [over, y + high];
  // A flat hood with the light under it.
  strut(mesh, [head - s * 0.42, mid + 0.12, z], [head + s * 0.36, mid + 0.04, z], 0.3, 0.12, stuff.dark(3));
  strut(mesh, [head - s * 0.28, mid + 0.02, z], [head + s * 0.3, mid - 0.04, z], 0.22, 0.06, lit ? { color: P.lampHot, glow: 2.6, map: FINE_STROKES, id: mesh.freshId() } : { color: hex("#39585a"), map: FINE_STROKES, id: mesh.freshId() });
  return [head, mid - 0.1, z];
}

/** A pier of the bridge: courses of stone, rounded against the stream, with a cap of iron shoes. */
export function pier(mesh: PaintMesh, stuff: Stuff, x: number, z: number, top: number, half: number, thick = 1.1, across: "x" | "z" = "x", seed = 1): void {
  const low = -4;
  const rows = Math.max(2, Math.round((top - low) / 0.62));
  const step = (top - low) / rows;
  for (let i = 0; i < rows; i++) {
    const y = low + i * step;
    if (y + step < -2.4) continue;
    const inset = (i % 2) * 0.03 + (seed % 3) * 0.01;
    const look = y < -1.1 ? { ...stuff.stoneDark(i + seed), color: blend(P.stoneDark, P.moss, 0.35) } : stuff.stone(i * 2 + seed);
    const [w, d] = [half * 2, thick * 2 - inset * 2];
    mesh.box(x, y, z, across === "x" ? w : d, step * 0.96, across === "x" ? d : w, look, "b");
    for (const s of [-1, 1]) mesh.lathe(across === "x" ? x + s * half : x, y, across === "x" ? z : z + s * half, [[thick - inset, 0], [thick - inset, step * 0.96], [0, step * 0.96]], { ...look, map: FINE_STROKES }, 12);
  }
  const lip = stuff.stoneLit(seed);
  mesh.box(x, top, z, across === "x" ? half * 2 + 1.5 : thick * 2 + 0.3, 0.2, across === "x" ? thick * 2 + 0.3 : half * 2 + 1.5, lip, "b");
}

/** Planks across a deck, each a little different; their tops lie at `y`. */
export function planks(mesh: PaintMesh, stuff: Stuff, x0: number, x1: number, z0: number, z1: number, y: number, run: "x" | "z", { wide = 0.32, thick = 0.09, seed = 1, ragged = 0 } = {}): void {
  const next = random(seed * 17 + 3);
  const [from, to] = run === "x" ? [z0, z1] : [x0, x1];
  const count = Math.max(1, Math.round((to - from) / wide));
  const step = (to - from) / count;
  for (let i = 0; i < count; i++) {
    const at = from + (i + 0.5) * step;
    const [a, b] = [next() * ragged, next() * ragged];
    const drop = next() * 0.018;
    const look = stuff.plank(Math.floor(next() * 7));
    if (run === "x") mesh.box((x0 + a + x1 - b) / 2, y - thick - drop, at, x1 - b - x0 - a, thick, step * 0.95, look, "");
    else mesh.box(at, y - thick - drop, (z0 + a + z1 - b) / 2, step * 0.95, thick, z1 - b - z0 - a, look, "");
  }
}

/** A palm in the storm: all its fronds are blown to one side, `lee` telling which. */
export function palm(mesh: PaintMesh, x: number, y: number, z: number, high: number, lee: readonly [number, number], seed: number): void {
  const next = random(seed * 31 + 5);
  const rings = 8;
  const spine = Array.from({ length: rings + 1 }, (_, i): Vec3 => {
    const t = i / rings;
    return [x + lee[0] * t * t * 1.3, y + t * high, z + lee[1] * t * t * 1.3];
  });
  const [bark, notch] = [{ color: hex("#6f5a45"), skin: Skin.wood, id: mesh.freshId(), map: FINE_STROKES }, { color: hex("#4b3d33"), id: mesh.freshId(), map: FINE_STROKES }] as const;
  for (let i = 0; i < rings; i++) {
    mesh.bar(spine[i]!, spine[i + 1]!, 0.25 - (i / rings) * 0.1, bark, 8);
    mesh.bar(plus(spine[i]!, [0, -0.04, 0]), plus(spine[i]!, [0, 0.05, 0]), 0.28 - (i / rings) * 0.1, notch, 8);
  }
  const crown = spine[rings]!;
  const count = 17;
  for (let i = 0; i < count; i++) {
    const turn = i * 2.4 + next() * 0.4;
    const long = 2.4 + next() * 0.9;
    const [dx, dz] = norm([Math.cos(turn) * 0.75 + lee[0] * 0.7, 0, Math.sin(turn) * 0.75 + lee[1] * 0.7]).filter((_, k) => k !== 1) as [number, number];
    const lift = 0.9 - (i / count) * 1.2;
    const look: Look = { color: blend(hex("#1f4a42"), i % 3 ? hex("#3d7452") : hex("#7fa05a"), 0.35 + next() * 0.6), id: mesh.freshId(), map: FINE_STROKES, sway: (at) => 0.14 * (Math.hypot(at[0] - crown[0], at[2] - crown[2]) / long) ** 2 };
    const rib = (t: number): Vec3 => [crown[0] + dx * long * t, crown[1] + lift * 1.4 * Math.sin(t * 2) - 1.5 * t * t, crown[2] + dz * long * t];
    for (let k = 1; k <= 8; k++) {
      const [p, q] = [rib((k - 0.9) / 8), rib(k / 8)];
      const leaf = 0.6 * Math.sin(Math.PI * Math.min(0.97, 0.2 + (k / 8) * 0.8)) + 0.07;
      for (const s of [-1, 1]) {
        const tip: Vec3 = [q[0] - dz * s * leaf * 0.8 + dx * 0.35, q[1] - leaf * 0.4, q[2] + dx * s * leaf * 0.8 + dz * 0.35];
        mesh.twoSided(p, q, tip, [tip[0] - dx * 0.16, tip[1] - 0.03, tip[2] - dz * 0.16], look);
      }
    }
  }
}

/** Flat, ragged patch on a floor: a puddle, a stain, a mark of wear. */
export function patch(mesh: PaintMesh, x: number, y: number, z: number, wide: number, deep: number, look: Look, seed: number): void {
  const next = random(seed * 53 + 11);
  const n = 11;
  const rim = Array.from({ length: n }, (_, i): Vec3 => {
    const a = (i / n) * Math.PI * 2;
    const r = 0.72 + next() * 0.4;
    return [x + Math.cos(a) * wide * 0.5 * r, y, z + Math.sin(a) * deep * 0.5 * r];
  });
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % n]!;
    mesh.tri([x, y, z], b, a, [0, 1, 0], [0, 1, 0], [0, 1, 0], look);
  });
}
/** A crack that wanders over the floor, with a pale edge where the light catches it. */
export function crack(mesh: PaintMesh, from: Vec3, heading: number, long: number, look: Look, edge: Look, seed: number): void {
  const next = random(seed * 29 + 3);
  let [x, , z] = from;
  let turn = heading;
  const steps = Math.max(3, Math.round(long / 0.5));
  for (let i = 0; i < steps; i++) {
    const step = long / steps;
    turn += (next() - 0.5) * 1.1;
    const [x1, z1] = [x + Math.sin(turn) * step, z + Math.cos(turn) * step];
    const wide = 0.034 * (1 - i / steps) + 0.009;
    const [sx, sz] = [Math.cos(turn) * wide, -Math.sin(turn) * wide];
    const y = from[1];
    mesh.quad([x1 - sx * 0.8, y, z1 - sz * 0.8], [x1 + sx * 0.8, y, z1 + sz * 0.8], [x + sx, y, z + sz], [x - sx, y, z - sz], look, [0, 1, 0]);
    mesh.quad([x1 + sx * 0.8, y, z1 + sz * 0.8], [x1 + sx * 1.7, y, z1 + sz * 1.7], [x + sx * 1.9, y, z + sz * 1.9], [x + sx, y, z + sz], edge, [0, 1, 0]);
    if (next() < 0.25 && long > 1.2) crack(mesh, [x1, y, z1], turn + (next() < 0.5 ? -1 : 1) * 0.9, long * 0.35, look, edge, seed + i + 40);
    [x, z] = [x1, z1];
  }
}
