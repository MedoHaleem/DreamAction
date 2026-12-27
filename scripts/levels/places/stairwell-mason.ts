import type { Spot } from "../../../src/levels/ground";
import type { Room } from "../../../src/levels/places/stairwell-behind-plan";
import { DEG } from "../../../src/levels/places/stairwell-plan";
import type { Tower } from "../../../src/levels/places/stairwell-rules";
import { lantern } from "../../../src/ui/campaign/town/buildings";
import { FINE_STROKES, hex, type Look, type PaintMesh, type Rgb, scale, Skin, type SkinId, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Kit, Scene, Thing } from "../things";
import { chain, face, type Four, frameAt, on, type Plane, planeOf, type Site, solid, stone, stoneTone, throwLight, TONE, WARM } from "./stairwell-kit";
import { opening, widthAt } from "./stairwell-walls";

/** What the rooms behind the wall are built from: straight walls in courses, floors of flags and boards, sloping ways, beams and railings. */

/** An upright sheet whose foot is `o`, and that looks towards a heading in radians. Its x runs to the right of whoever looks at it. */
export const upright = (o: Vec3, heading: number): Plane => planeOf(o, [Math.cos(heading), 0, -Math.sin(heading)], [0, 1, 0]);

/** Something open in a wall: its middle and its sill on the sheet, half its width, how high it is up to its arch, and the arch. */
export interface Gap {
  x: number;
  y: number;
  hw: number;
  high: number;
  arch: number;
  kind: "window" | "door" | "niche" | "way";
  /** How deep the way through is. */
  through?: number;
}
interface Courses {
  tone?: Rgb;
  /** How high one course is, and how long its stones are, from and to. */
  course?: number;
  long?: readonly [number, number];
  skin?: SkinId;
  /** How much its stones differ from one another. */
  much?: number;
}
/** One stone of a wall: worn at its edges, which catch the light above and lie in shadow below. */
export function ashlar(mesh: PaintMesh, plane: Plane, x0: number, x1: number, y0: number, y1: number, out: number, tone: Rgb, skin: SkinId = Skin.stone): void {
  const bevel = Math.min(0.05, (y1 - y0) * 0.15);
  const look: Look = { color: tone, skin, id: mesh.freshId() };
  const f = [on(plane, x0 + bevel, y0 + bevel, out), on(plane, x1 - bevel, y0 + bevel, out), on(plane, x1 - bevel, y1 - bevel, out), on(plane, x0 + bevel, y1 - bevel, out)] as const;
  const c = [on(plane, x0, y0, -0.05), on(plane, x1, y0, -0.05), on(plane, x1, y1, -0.05), on(plane, x0, y1, -0.05)] as const;
  const { n, u } = plane;
  face(mesh, f, n, look);
  const rim = (k: number): Look => ({ ...look, color: scale(tone, k), id: mesh.freshId() });
  face(mesh, [c[3], c[2], f[2], f[3]], [n[0], 1.5, n[2]], rim(1.35));
  face(mesh, [c[0], c[1], f[1], f[0]], [n[0], -1.5, n[2]], rim(0.42));
  face(mesh, [c[0], c[3], f[3], f[0]], [n[0] - u[0], 0, n[2] - u[2]], rim(0.6));
  face(mesh, [c[1], c[2], f[2], f[1]], [n[0] + u[0], 0, n[2] + u[2]], rim(0.75));
}
/** A straight wall in courses, from `x0` to `x1` on its sheet and up to `high`, with what is open in it. */
export function wall(site: Site, plane: Plane, x0: number, x1: number, high: number, gaps: readonly Gap[] = [], { tone = TONE.stone, course = 0.66, long = [0.9, 2.1], skin = Skin.stone, much = 1 }: Courses = {}): void {
  const { mesh, next } = site;
  for (let y = 0, row = 0; y < high - 0.05; row++) {
    const tall = course * (0.92 + ((row * 7) % 5) * 0.05);
    const y1 = high - y - tall < 0.3 ? high : y + tall;
    const cuts = gaps.filter((one) => y1 > one.y - 0.02 && y < one.y + one.high + one.arch).map((one) => {
      const half = Math.max(widthAt(one, Math.max(0, y - one.y)), widthAt(one, Math.min(one.high, y1 - one.y))) + 0.16;
      return [one.x - half, one.x + half] as const;
    });
    for (let x = x0; x < x1 - 0.02;) {
      let to = Math.min(x1, x + long[0] + next() * (long[1] - long[0]));
      if (x1 - to < 0.4) to = x1;
      let parts: (readonly [number, number])[] = [[x, to]];
      for (const [a, b] of cuts) parts = parts.flatMap(([p, q]) => (a < q && b > p ? ([[p, Math.min(q, a)], [Math.max(p, b), q]] as const).filter(([s, t]) => t - s > 0.08) : [[p, q] as const]));
      for (const [p, q] of parts) ashlar(mesh, plane, p, q, y, y1, next() < 0.12 ? 0.075 : next() * 0.045, stoneTone(next, tone, much), skin);
      x = to;
    }
    y = y1;
  }
  for (const one of gaps) {
    const heading = Math.atan2(plane.n[0], plane.n[2]);
    opening(site, { ...one, deg: heading / DEG - 180, r: 0 }, { ...plane, o: on(plane, one.x, one.y) }, one.through ?? 0.6);
  }
}

/** One wall of a room, seen from inside. `at` tells where on its sheet something lies whose place along the wall one knows. */
export type Side = "n" | "e" | "s" | "w";
export function sideOf({ x, z, hw, hd, y }: Room, side: Side): { plane: Plane; half: number; at(along: number): number } {
  const heading = { n: Math.PI, s: 0, w: -Math.PI / 2, e: Math.PI / 2 }[side];
  const o: Vec3 = [side === "w" ? x + hw : side === "e" ? x - hw : x, y, side === "n" ? z + hd : side === "s" ? z - hd : z];
  const plane = upright(o, heading);
  const along = side === "n" || side === "s";
  const way = along ? Math.sign(plane.u[0]) : Math.sign(plane.u[2]);
  return { plane, half: along ? hw : hd, at: (v) => (v - (along ? x : z)) * way };
}
/** Something open in a wall of a room; `at` is x or z, and `y` from the floor of the room. */
export interface Open extends Omit<Gap, "x"> {
  side: Side;
  at: number;
}
/** All four walls of a room, and what they look like from outside, as far as anybody can see that. */
export function around(site: Site, room: Room, open: readonly Open[], how: Courses = {}, outside: Rgb | null = null, sides = "nesw"): void {
  for (const side of ["n", "e", "s", "w"] as const) {
    const { plane, half, at } = sideOf(room, side);
    if (sides.includes(side)) wall(site, plane, -half, half, room.high, open.filter((one) => one.side === side).map((one) => ({ ...one, x: at(one.at) })), how);
    if (outside) shell(site, { ...plane, o: on(plane, 0, 0, -0.62), u: plane.u, n: [-plane.n[0], 0, -plane.n[2]] }, half + 0.6, room.high, open.filter((one) => one.side === side).map((one) => ({ ...one, x: at(one.at) })), outside);
  }
}
/** The outer face of a wall in big plain stones, open where its windows and doors are. */
function shell({ mesh, next }: Site, plane: Plane, half: number, high: number, gaps: readonly Gap[], tone: Rgb): void {
  const rows = Math.max(1, Math.round(high / 1.5));
  for (let i = 0; i < rows; i++) {
    const [y0, y1] = [(high * i) / rows, (high * (i + 1)) / rows];
    let parts: (readonly [number, number])[] = [[-half, half]];
    for (const { x, hw, y, high: h, arch } of gaps) if (y1 > y && y0 < y + h + arch * 0.6) parts = parts.flatMap(([p, q]) => (x - hw < q && x + hw > p ? ([[p, x - hw], [x + hw, q]] as const).filter(([s, t]) => t - s > 0.05) : [[p, q] as const]));
    for (const [p, q] of parts) {
      const n = Math.max(1, Math.round((q - p) / 2.6));
      for (let k = 0; k < n; k++) face(mesh, [on(plane, p + ((q - p) * k) / n, y0), on(plane, p + ((q - p) * (k + 1)) / n, y0), on(plane, p + ((q - p) * (k + 1)) / n, y1), on(plane, p + ((q - p) * k) / n, y1)], plane.n, { color: stoneTone(next, tone), skin: Skin.stone, id: mesh.freshId() });
    }
  }
}

/** A floor of flags, each with a worn edge. `free` says where none lies. */
export function flags({ mesh, next }: Site, x0: number, x1: number, z0: number, z1: number, y: number, { tone = TONE.step, size = 1.25, free = () => false }: { tone?: Rgb; size?: number; free?: (x: number, z: number) => boolean } = {}): void {
  const rows = Math.max(1, Math.round((z1 - z0) / size));
  for (let i = 0; i < rows; i++) {
    const [a, b] = [z0 + ((z1 - z0) * i) / rows, z0 + ((z1 - z0) * (i + 1)) / rows];
    for (let x = x0; x < x1 - 0.02;) {
      let to = Math.min(x1, x + size * (0.7 + next() * 0.8));
      if (x1 - to < 0.45) to = x1;
      if (!free((x + to) / 2, (a + b) / 2)) {
        const lift = y + (next() - 0.5) * 0.024;
        const four = (yy: number): Four => [[x + 0.015, yy, a + 0.015], [to - 0.015, yy, a + 0.015], [to - 0.015, yy, b - 0.015], [x + 0.015, yy, b - 0.015]];
        stone(mesh, four(lift - 0.12), four(lift), { color: stoneTone(next, tone, 0.62), skin: Skin.stone }, { bevel: 0.026, edge: 1.14, skip: "02345" });
      }
      x = to;
    }
  }
  face(mesh, [[x0, y - 0.06, z0], [x1, y - 0.06, z0], [x1, y - 0.06, z1], [x0, y - 0.06, z1]], [0, 1, 0], { color: scale(TONE.dark, 0.6), skin: Skin.stone });
}
/** Boards on a floor or a ceiling, along x or along z; `down` when one looks at them from below. */
export function boards({ mesh, next }: Site, x0: number, x1: number, z0: number, z1: number, y: number, along: "x" | "z", { tone = TONE.wood, wide = 0.34, down = false, thick = 0.1 }: { tone?: Rgb; wide?: number; down?: boolean; thick?: number } = {}): void {
  const across = along === "x" ? z1 - z0 : x1 - x0;
  const n = Math.max(1, Math.round(across / wide));
  const long = along === "x" ? x1 - x0 : z1 - z0;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(across * i) / n + 0.012, (across * (i + 1)) / n - 0.012];
    for (let s = 0; s < long - 0.02;) {
      let to = Math.min(long, s + 2.2 + next() * 3);
      if (long - to < 0.8) to = long;
      const color = scale(tone, 0.78 + next() * 0.44);
      const four = (yy: number): Four => (along === "x" ? [[x0 + s, yy, z0 + a], [x0 + to - 0.02, yy, z0 + a], [x0 + to - 0.02, yy, z0 + b], [x0 + s, yy, z0 + b]] : [[x0 + a, yy, z0 + s], [x0 + b, yy, z0 + s], [x0 + b, yy, z0 + to - 0.02], [x0 + a, yy, z0 + to - 0.02]]);
      if (down) solid(mesh, four(y), four(y + thick), { color, skin: Skin.wood }, "1345");
      else stone(mesh, four(y - thick), four(y), { color, skin: Skin.wood }, { bevel: 0.018, skip: "0" });
      s = to;
    }
  }
}
/** A timber or a girder from one place to another, its upper side at both. */
export function beam(mesh: PaintMesh, a: Vec3, b: Vec3, wide: number, high: number, look: Look, bevel = 0.04): void {
  const heading = Math.atan2(b[0] - a[0], b[2] - a[2]);
  const [px, pz] = [Math.cos(heading) * wide / 2, -Math.sin(heading) * wide / 2];
  const end = (p: Vec3, y: number): [Vec3, Vec3] => [[p[0] - px, p[1] + y, p[2] - pz], [p[0] + px, p[1] + y, p[2] + pz]];
  const [[a0, a1], [b0, b1], [a2, a3], [b2, b3]] = [end(a, -high), end(b, -high), end(a, 0), end(b, 0)];
  // Its worn edges are the lower ones: these are seen from below.
  if (bevel) stone(mesh, [a2, a3, b3, b2], [a0, a1, b1, b0], look, { bevel, edge: 1.3 });
  else solid(mesh, [a0, a1, b1, b0], [a2, a3, b3, b2], look);
}

/** A straight way from one place to another, flat or sloping: `stone` slabs with a kerb, or `wood`. */
export function lane({ mesh, next }: Site, a: Spot, b: Spot, hw: number, of: "stone" | "wood", { thick = 0.4, tone, under = true }: { thick?: number; tone?: Rgb; under?: boolean } = {}): void {
  const flat = Math.hypot(b.x - a.x, b.z - a.z);
  const heading = Math.atan2(b.x - a.x, b.z - a.z);
  const p = (x: number, far: number, up: number): Vec3 => [a.x + Math.sin(heading) * far + Math.cos(heading) * x, a.y + ((b.y - a.y) * far) / flat + up, a.z + Math.cos(heading) * far - Math.sin(heading) * x];
  const n = Math.max(1, Math.round(flat / (of === "wood" ? 0.34 : 0.85)));
  for (let i = 0; i < n; i++) {
    const [s, t] = [(flat * i) / n + 0.012, (flat * (i + 1)) / n - 0.012];
    if (of === "wood") {
      const [out, lift] = [next() * 0.1, (next() - 0.5) * 0.02];
      stone(mesh, [p(-hw - out, s, -0.12), p(hw + out, s, -0.12), p(hw + out, t, -0.12), p(-hw - out, t, -0.12)], [p(-hw - out, s, lift), p(hw + out, s, lift), p(hw + out, t, lift), p(-hw - out, t, lift)], { color: scale(tone ?? TONE.wood, 0.8 + next() * 0.45), skin: Skin.wood }, { bevel: 0.02, skip: "0" });
      continue;
    }
    const cut = -hw + hw * (0.6 + next() * 0.8);
    for (const [x0, x1] of [[-hw, cut], [cut, hw]] as const) {
      const lift = (next() - 0.5) * 0.02;
      stone(mesh, [p(x0 + 0.01, s, -0.2), p(x1 - 0.01, s, -0.2), p(x1 - 0.01, t, -0.2), p(x0 + 0.01, t, -0.2)], [p(x0 + 0.01, s, lift), p(x1 - 0.01, s, lift), p(x1 - 0.01, t, lift), p(x0 + 0.01, t, lift)], { color: stoneTone(next, tone ?? TONE.step, 0.62), skin: Skin.stone }, { bevel: 0.03, edge: 1.2, skip: "0" });
    }
  }
  if (!under) return;
  const look: Look = of === "wood" ? { color: TONE.woodDark, skin: Skin.wood } : { color: scale(TONE.under, 0.9), skin: Skin.stone };
  for (const x of of === "wood" ? [-hw * 0.7, hw * 0.7] : [0]) {
    const w = of === "wood" ? 0.13 : hw - 0.05;
    solid(mesh, [p(x - w, 0, -thick), p(x + w, 0, -thick), p(x + w, flat, -thick), p(x - w, flat, -thick)], [p(x - w, 0, -0.12), p(x + w, 0, -0.12), p(x + w, flat, -0.12), p(x - w, flat, -0.12)], look, "1");
  }
}
/** Side walls along such a way, from its floor up, in courses. */
export function flanks(site: Site, a: Spot, b: Spot, hw: number, high: number, how: Courses & { roof?: boolean } = {}): void {
  const flat = Math.hypot(b.x - a.x, b.z - a.z);
  const heading = Math.atan2(b.x - a.x, b.z - a.z);
  const low = Math.min(a.y, b.y) - 0.3;
  const top = Math.max(a.y, b.y) + high;
  for (const side of [-1, 1] as const) {
    const o: Vec3 = [(a.x + b.x) / 2 + Math.cos(heading) * hw * side, low, (a.z + b.z) / 2 - Math.sin(heading) * hw * side];
    wall(site, upright(o, heading - (side * Math.PI) / 2), -flat / 2, flat / 2, top - low, [], { course: 0.7, ...how });
    shell(site, upright([o[0] + Math.cos(heading) * 0.35 * side, low, o[2] - Math.sin(heading) * 0.35 * side], heading + (side * Math.PI) / 2), flat / 2, top - low + 0.3, [], scale(how.tone ?? TONE.stone, 0.8));
  }
  if (how.roof === false) return;
  // Flat stones over it, and an arch under them every other metre.
  const f = frameAt(site.mesh, a.x, top, a.z, heading);
  const n = Math.max(1, Math.round(flat / 1.1));
  for (let i = 0; i < n; i++) f.box(0, i % 2 ? 0 : -0.14, (flat * (i + 0.5)) / n, hw * 2 + 0.8, 0.4, flat / n - 0.02, { color: scale(stoneTone(site.next, how.tone ?? TONE.stone), i % 2 ? 0.7 : 0.9), skin: Skin.stone });
}

/** An iron railing with a brass bar on top, along corners whose heights it follows; a post at least every `each` metres. */
export function railing(mesh: PaintMesh, corners: readonly Vec3[], high = 1, each = 1.7): void {
  const iron: Look = { color: TONE.ironLit, map: FINE_STROKES };
  const brass: Look = { color: TONE.brass, map: FINE_STROKES };
  const up = ([x, y, z]: Vec3, by: number): Vec3 => [x, y + by, z];
  const posts = corners.slice(1).flatMap((to, i) => {
    const from = corners[i]!;
    const n = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[2] - from[2]) / each));
    return Array.from({ length: n + (i === corners.length - 2 ? 1 : 0) }, (_, k): Vec3 => [from[0] + ((to[0] - from[0]) * k) / n, from[1] + ((to[1] - from[1]) * k) / n, from[2] + ((to[2] - from[2]) * k) / n]);
  });
  for (const [i, p] of posts.entries()) {
    mesh.lathe(p[0], p[1] - 0.05, p[2], [[0.075, 0], [0.05, 0.12], [0.035, 0.2], [0.05, high * 0.55], [0.03, high * 0.6], [0.03, high], [0.055, high + 0.04], [0.05, high + 0.12], [0, high + 0.16]], iron, 6);
    const q = posts[i + 1];
    if (!q) continue;
    mesh.bar(up(p, high), up(q, high), 0.034, brass, 5);
    mesh.bar(up(p, 0.2), up(q, 0.2), 0.02, iron, 4);
    mesh.bar(up(p, 0.24), up(q, high - 0.05), 0.014, iron, 3);
    mesh.bar(up(q, 0.24), up(p, high - 0.05), 0.014, iron, 3);
  }
}
/** Bars with points below, `hw` to both sides of their middle and `high` m tall, across the way of their mover. */
export function portcullis(mesh: PaintMesh, hw: number, high: number): void {
  const f = frameAt(mesh, 0, 0, 0, 0);
  const iron: Look = { color: scale(TONE.ironLit, 0.9), map: FINE_STROKES };
  const n = Math.max(4, Math.round((hw * 2) / 0.38));
  for (let i = 0; i <= n; i++) {
    const x = -hw + 0.06 + ((hw * 2 - 0.12) * i) / n;
    f.bar([x, 0.18, 0], [x, high, 0], 0.036, iron, 5);
    mesh.lathe(x, 0, 0, [[0, 0], [0.06, 0.2], [0, 0.3]], { ...iron, color: TONE.edge }, 4);
  }
  for (const y of [0.42, high * 0.55, high - 0.14]) f.box(0, y, 0, hw * 2, 0.12, 0.09, { ...iron, color: TONE.iron }, { bevel: 0.02 });
  f.box(0, high * 0.55 - 0.1, 0.02, 0.46, 0.46, 0.12, { color: TONE.brass, map: FINE_STROKES }, { bevel: 0.05 });
}
/** Rust, soot or sand that lies in heaps where a wall meets a floor. */
export function heap({ mesh, next }: Site, [x, y, z]: Vec3, r: number, high: number, tone: Rgb): void {
  mesh.lathe(x, y - 0.02, z, [[r, 0], [r * 0.72, high * 0.35], [r * 0.34, high * 0.8], [0, high]], { color: scale(tone, 0.85 + next() * 0.3), skin: Skin.stone, map: 0 }, 11);
}

// ---------- What each stretch gives to whoever moves it ----------

export interface Maker {
  kit: Kit;
  thing(build: (site: Site) => void, most?: number): Thing;
}
/** What moves in one stretch. `show` is asked only while he is near it; its things are cleared before and shown after. */
export interface Moving {
  things: readonly Thing[];
  /** Between which metres of the way it is to be seen. */
  from: number;
  to: number;
  show(scene: Scene, tower: Tower): void;
}
/** A lantern on an iron arm out of a straight wall; `x` and `y` on its sheet. */
export function bracket(site: Site, plane: Plane, x: number, y: number, power = 0.85, radius = 8.5): void {
  const iron: Look = { color: TONE.ironLit, map: FINE_STROKES };
  site.mesh.bar(on(plane, x, y, 0.02), on(plane, x, y + 0.12, 0.62), 0.032, iron);
  site.mesh.bar(on(plane, x, y - 0.42, 0.02), on(plane, x, y + 0.06, 0.45), 0.022, iron);
  ashlar(site.mesh, plane, x - 0.09, x + 0.09, y - 0.55, y + 0.15, 0.05, TONE.iron, Skin.plain);
  const [a, b, c] = on(plane, x, y + 0.1, 0.58);
  lantern(site.mesh, a, b, c, 0.52, 2.1);
  site.halos.push({ at: [a, b - 0.31, c], size: 0.37, color: hex("#ff9a3c") });
  throwLight(site, [a, b - 0.31, c], WARM, power, radius, 6);
}
/** One that hangs on a chain from `up`. */
export function onChain(site: Site, [x, y, z]: Vec3, up: number, size = 0.6, power = 0.9, radius = 9): void {
  chain(site.mesh, [x, up, z], [x, y, z], 0.09, { color: TONE.ironLit });
  lantern(site.mesh, x, y, z, size, 2.1);
  site.halos.push({ at: [x, y - size * 0.6, z], size: size * 0.72, color: hex("#ff9a3c") });
  throwLight(site, [x, y - size * 0.6, z], WARM, power, radius, 6);
}
