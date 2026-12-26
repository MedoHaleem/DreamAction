import type { Matrix4 } from "three";
import { Vector3 } from "three";
import { blend, cross, hex, type Look, norm, PaintMesh, random, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet } from "../../arena/creatures/rig";

/** What the Stoker is forged with: plates, tubes along any axis, rivets, and a coat of old iron that knows where it rusts. */

/** The look of a facet, by its middle and the way it faces. */
export type Coat = (at: Vec3, facing: Vec3) => Look;
export const plus = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const mid = (a: Vec3, b: Vec3, k = 0.5): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const hash = ([x, y, z]: Vec3, seed = 0): number => {
  const v = Math.sin(Math.round(x * 53) * 12.9898 + Math.round(y * 53) * 78.233 + Math.round(z * 53) * 37.719 + seed * 4.1) * 43758.5453;
  return v - Math.floor(v);
};
const [SOOT, IRON, SHEEN, RUST, RAW] = ["#121113", "#302f31", "#8a8783", "#4a2415", "#8a431d"].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb];
/** Old iron: `light` lifts all of it, `rust` above 0.3 browns it as a whole, `worn` is how much its upper sides shine. Rust in spots comes from `wear`. */
export const iron = ({ light = 0, rust = 0.25, worn = 0.6, seed = 0 } = {}): Coat => (at, facing) => {
  // Facets of one plate differ by the way they face, and hardly by anything else.
  const v = Math.min(1, Math.max(0, 0.4 + light + (hash(at, seed) - 0.5) * 0.06 + facing[1] * 0.24 + facing[2] * 0.12));
  const base = v < 0.5 ? blend(SOOT, IRON, v * 2) : blend(IRON, SHEEN, (v - 0.5) * 2 * worn);
  return { color: blend(base, scale(RUST, 0.55 + v), Math.min(0.6, Math.max(0, rust - 0.3) * 1.1)) };
};
/** Bands, rims and handles, rubbed bright along their edges. */
export const rim = (seed = 0): Coat => iron({ light: 0.06, rust: 0.68, worn: 0.6, seed });
export const plain = (color: string): Coat => () => ({ color: hex(color) });

/** Flat faces between rings of points, as `loft` has them, with a coat of its own for every plate. */
export function hull(mesh: PaintMesh, rings: readonly (readonly Vec3[])[], coat: Coat, ends: "both" | "first" | "last" | "none" = "both", worn?: Worn): void {
  for (let r = 0; r < rings.length - 1; r++) {
    const [a, b] = [rings[r]!, rings[r + 1]!];
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      const four = [a[i]!, a[j]!, b[j]!, b[i]!] as const;
      plate(mesh, four, coat);
      const marks = worn?.(r, i);
      if (marks) wear(mesh, four, marks);
    }
  }
  if (ends === "both" || ends === "first") plate(mesh, [...rings[0]!].reverse(), coat);
  if (ends === "both" || ends === "last") plate(mesh, rings.at(-1)!, coat);
}
/** What a plate has been through, along each edge from its first corner on: 0 nothing, 1 rust all along it. */
export interface Marks {
  rust?: readonly [number, number, number, number];
  /** How far the rust creeps in, in metres. */
  deep?: number;
  /** Pale strokes along the plate, and thin scratches across it. */
  sheen?: number;
  scratches?: number;
  /** Rusty spots away from the edges. */
  blots?: number;
  seed?: number;
}
export type Worn = (ring: number, side: number) => Marks | null;
const LIFT = 0.007;
/** Wear that lies on a plate as strokes of its own: rust creeps in from its edges in wedges, and does not know the mesh beneath. */
export function wear(mesh: PaintMesh, [a, b, c, d]: readonly [Vec3, Vec3, Vec3, Vec3], { rust = [0, 0, 0, 0], deep = 0.16, sheen = 0, scratches = 0, blots = 0, seed = 0 }: Marks): void {
  const n = norm(cross(minus(c, a), minus(d, b)));
  const dice = random(Math.round(hash(a, seed) * 1e6) + 1);
  const at = (k: number, t: number): Vec3 => plus(mid(mid(a, b, k), mid(d, c, k), t), n, LIFT);
  const far = (p: Vec3, q: Vec3): number => Math.hypot(...minus(p, q));
  const [wide, high] = [(far(a, b) + far(c, d)) / 2, (far(b, c) + far(d, a)) / 2];
  const lit = 0.72 + 0.32 * n[1] + 0.12 * n[2];
  const paint = (points: readonly (readonly [number, number])[], color: Rgb): void => {
    const list = points.map(([k, t]) => at(Math.min(1, Math.max(0, k)), Math.min(1, Math.max(0, t))));
    for (let i = 1; i < list.length - 1; i++) facet(mesh, list[0]!, list[i]!, list[i + 1]!, { color });
  };
  const brown = (): Rgb => scale(blend(RUST, RAW, dice() ** 1.6 * 0.8), lit);
  // Along an edge and inwards from it, for each of the four.
  const inward: readonly ((k: number, t: number) => readonly [number, number])[] = [(k, t) => [k, t], (k, t) => [1 - t, k], (k, t) => [1 - k, 1 - t], (k, t) => [t, 1 - k]];
  inward.forEach((place, e) => {
    const share = rust[e]!;
    if (share <= 0) return;
    const [long, room] = e % 2 ? [high, wide] : [wide, high];
    for (let k = -0.02 * dice(); k < long - 0.015; ) {
      const w = Math.min(long - k, 0.03 + 0.075 * dice());
      if (dice() < share) {
        const into = Math.min(room * 0.8, deep * (0.3 + 0.9 * dice() ** 1.5));
        const lean = (dice() - 0.5) * 0.4;
        paint(([[0, 0], [1, 0], [0.86 + lean * 0.3, 0.42], [0.5 + lean, 1], [0.24 + lean * 0.5, 0.5]] as const).map(([u, v]) => place((k + u * w) / long, (v * into) / room)), brown());
      }
      k += w * (0.75 + 0.6 * dice());
    }
  });
  for (let i = 0; i < blots; i++) {
    const [k, t, r] = [0.15 + 0.7 * dice(), 0.15 + 0.7 * dice(), 0.03 + 0.045 * dice()];
    paint([0, 1, 2, 3, 4].map((v) => {
      const [turn, out] = [(v / 5) * Math.PI * 2 + i, r * (0.6 + 0.7 * dice())];
      return [k + (Math.cos(turn) * out * 0.7) / wide, t + (Math.sin(turn) * out * 1.5) / high] as const;
    }), brown());
  }
  for (let i = 0; i < sheen; i++) {
    const [k, t, w, h] = [0.1 + 0.75 * dice(), 0.05 + 0.25 * dice(), (0.03 + 0.04 * dice()) / wide, 0.4 + 0.4 * dice()];
    paint([[k, t], [k + w * 0.8, t + h * 0.1], [k + w, t + h * 0.8], [k + w * 0.3, t + h]], scale(blend(IRON, SHEEN, 0.07 + 0.12 * dice()), lit));
  }
  for (let i = 0; i < scratches; i++) {
    const [k, t, long, turn] = [0.15 + 0.6 * dice(), 0.15 + 0.6 * dice(), 0.08 + 0.12 * dice(), (dice() - 0.5) * 2.2];
    const [dx, dy] = [(Math.sin(turn) * long) / wide, (Math.cos(turn) * long) / high];
    paint([[k, t], [k + dx * 0.5 + 0.007 / wide, t + dy * 0.5], [k + dx, t + dy], [k + dx * 0.5 - 0.007 / wide, t + dy * 0.5]], scale(SHEEN, 0.75 * lit));
  }
}
/** Plates whose corners may be told in any order round: they face away from a place inside. */
export function facing(mesh: PaintMesh, from: Vec3, points: readonly Vec3[], coat: Coat, marks?: Marks): void {
  const [p, q, r] = points as [Vec3, Vec3, Vec3];
  const middle = points.reduce<Vec3>((sum, v) => plus(sum, v, 1 / points.length), [0, 0, 0]);
  const list = dot(cross(minus(q, p), minus(r, p)), minus(middle, from)) < 0 ? [...points].reverse() : points;
  plate(mesh, list, coat);
  if (marks && list.length === 4) wear(mesh, list as unknown as [Vec3, Vec3, Vec3, Vec3], marks);
}
/** A block between two plates of four corners each. */
export function block(mesh: PaintMesh, a: readonly Vec3[], b: readonly Vec3[], coat: Coat): void {
  const inside = [...a, ...b].reduce<Vec3>((sum, v) => plus(sum, v, 1 / 8), [0, 0, 0]);
  facing(mesh, inside, a, coat);
  facing(mesh, inside, b, coat);
  for (let i = 0; i < 4; i++) facing(mesh, inside, [a[i]!, a[(i + 1) % 4]!, b[(i + 1) % 4]!, b[i]!], coat);
}
/** A pale kite along an edge where hands and coal have rubbed it bright. */
export function shine(mesh: PaintMesh, a: Vec3, b: Vec3, out: Vec3, wide = 0.014, much = 0.7): void {
  const [n, side] = [norm(out), norm(cross(norm(out), minus(b, a)))];
  const [p, q, r, s] = [a, plus(mid(a, b, 0.3), side, -wide), b, plus(mid(a, b, 0.3), side, wide)].map((v) => plus(v, n, LIFT)) as [Vec3, Vec3, Vec3, Vec3];
  const look = { color: scale(SHEEN, much * (0.85 + 0.3 * n[1])) };
  facet(mesh, p, q, r, look);
  facet(mesh, p, r, s, look);
}

/** One plate of any number of corners, counter-clockwise from outside. */
export function plate(mesh: PaintMesh, points: readonly Vec3[], coat: Coat): void {
  const middle = points.reduce<Vec3>((sum, p) => plus(sum, p, 1 / points.length), [0, 0, 0]);
  let n: Vec3 = [0, 0, 0];
  for (let i = 0; i < points.length; i++) n = plus(n, cross(minus(points[i]!, middle), minus(points[(i + 1) % points.length]!, middle)));
  const look = coat(middle, norm(n));
  if (points.length <= 4) for (let i = 1; i < points.length - 1; i++) facet(mesh, points[0]!, points[i]!, points[i + 1]!, look);
  else for (let i = 0; i < points.length; i++) facet(mesh, points[i]!, points[(i + 1) % points.length]!, middle, look);
}

/** Two directions across an axis: `v` is as near to `hint` as can be, and u, axis, v stand like x, y, z. */
function across(a: Vec3, b: Vec3, hint: Vec3): { u: Vec3; v: Vec3 } {
  const d = norm(minus(b, a));
  const v = norm(plus(hint, d, -dot(hint, d)));
  return { u: cross(d, v), v };
}
export interface Section {
  /** Where along the axis, 0..1, and half as wide and deep. */
  k: number;
  w: number;
  d?: number;
  /** A shift across the axis. */
  u?: number;
  v?: number;
}
/** Rings along an axis. Four sides make a beam with flat faces, and `cut` takes its corners off. */
export function rings(a: Vec3, b: Vec3, sections: readonly Section[], { sides = 8, hint = [0, 0, 1], turn = 0, cut = 0 }: { sides?: number; hint?: Vec3; turn?: number; cut?: number } = {}): Vec3[][] {
  const { u, v } = across(a, b, hint);
  return sections.map(({ k, w, d = w, u: du = 0, v: dv = 0 }) => {
    const o = mid(a, b, k);
    const at = (x: number, z: number): Vec3 => plus(plus(o, u, x + du), v, z + dv);
    if (sides === 4) {
      if (cut <= 0) return [at(w, d), at(w, -d), at(-w, -d), at(-w, d)];
      return [at(w - cut, d), at(w, d - cut), at(w, -d + cut), at(w - cut, -d), at(-w + cut, -d), at(-w, -d + cut), at(-w, d - cut), at(-w + cut, d)];
    }
    return Array.from({ length: sides }, (_, i) => {
      const angle = turn + (i / sides) * Math.PI * 2;
      return at(Math.sin(angle) * w, Math.cos(angle) * d);
    });
  });
}
export function tube(mesh: PaintMesh, a: Vec3, b: Vec3, sections: readonly Section[], coat: Coat, options: Parameters<typeof rings>[3] & { ends?: "both" | "first" | "last" | "none"; worn?: Worn } = {}): void {
  hull(mesh, rings(a, b, sections, options), coat, options.ends, options.worn);
}
/** The same radius all along. */
export const rod = (mesh: PaintMesh, a: Vec3, b: Vec3, r: number, coat: Coat, sides = 8): void => tube(mesh, a, b, [{ k: 0, w: r }, { k: 1, w: r }], coat, { sides, hint: Math.abs(norm(minus(b, a))[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1] });
/** A beam with its edges broken. */
export function beam(mesh: PaintMesh, a: Vec3, b: Vec3, w: number, d: number, coat: Coat, hint: Vec3 = [0, 0, 1], bevel = 0.2): void {
  const long = Math.hypot(...minus(b, a));
  const [k, less] = [Math.min(0.3, (Math.min(w, d) * bevel * 1.6) / long), 1 - bevel];
  tube(mesh, a, b, [{ k: 0, w: w * less, d: d * less }, { k, w, d }, { k: 1 - k, w, d }, { k: 1, w: w * less, d: d * less }], coat, { sides: 4, hint });
}

const HEAD = iron({ light: 0.2, rust: 0.45, worn: 0.8, seed: 3 });
export function rivet(mesh: PaintMesh, at: Vec3, out: Vec3, r = 0.024): void {
  const n = norm(out);
  tube(mesh, plus(at, n, -0.006), plus(at, n, r * 0.8), [{ k: 0, w: r }, { k: 1, w: r * 0.55 }], HEAD, { sides: 5, hint: Math.abs(n[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0], ends: "last" });
}
/** `count` rivets from one place to another, both included. */
export function rivets(mesh: PaintMesh, a: Vec3, b: Vec3, count: number, out: Vec3 | ((p: Vec3) => Vec3), r?: number): void {
  for (let i = 0; i < count; i++) {
    const p = mid(a, b, count > 1 ? i / (count - 1) : 0.5);
    rivet(mesh, p, typeof out === "function" ? out(p) : out, r);
  }
}

/** A lump of coal: five uneven sides. With `hot`, some of its faces go there, for what glows in the cracks. */
export function lump(mesh: PaintMesh, at: Vec3, r: number, seed: number, coat: Coat, hot?: { mesh: PaintMesh; coat: Coat; share: number }): void {
  const wild = (i: number): number => 0.78 + 0.44 * hash([i * 1.7, seed * 0.77, i * 0.31], seed);
  const list = [[-0.75, 0.55], [-0.1, 1], [0.55, 0.62]].map(([up, wide], n) => Array.from({ length: 5 }, (_, i): Vec3 => {
    const angle = (i / 5) * Math.PI * 2 + seed + n * 0.5;
    const out = r * wide! * wild(i + n * 5);
    return [at[0] + Math.sin(angle) * out, at[1] + r * up! * (0.85 + 0.3 * wild(i + n * 7) - 0.15), at[2] + Math.cos(angle) * out];
  }));
  if (!hot) return hull(mesh, list, coat);
  const [cold, warm] = [new PaintMesh(), new PaintMesh()];
  for (let n = 0; n < 2; n++) for (let i = 0; i < 5; i++) {
    const [a, b, j] = [list[n]!, list[n + 1]!, (i + 1) % 5];
    const glows = hash([i, n, seed], 2) < hot.share;
    plate(glows ? warm : cold, [a[i]!, a[j]!, b[j]!, b[i]!], glows ? hot.coat : coat);
  }
  plate(cold, [...list[0]!].reverse(), coat);
  plate(cold, list[2]!, coat);
  mesh.take(cold);
  hot.mesh.take(warm);
}

/** Moves or mirrors a finished piece. A mirror turns every triangle round, or it would be seen from inside. */
export function moved(from: PaintMesh, by: Matrix4 | "mirror"): PaintMesh {
  const out = new PaintMesh();
  const { data } = from;
  for (let i = 0; i < data.length; i += 42) {
    for (const k of by === "mirror" ? [0, 2, 1] : [0, 1, 2]) {
      const v = data.slice(i + k * 14, i + k * 14 + 14);
      if (by === "mirror") [v[0], v[3]] = [-v[0]!, -v[3]!];
      else {
        const [p, n] = [new Vector3(v[0], v[1], v[2]).applyMatrix4(by), new Vector3(v[3], v[4], v[5]).transformDirection(by)];
        [v[0], v[1], v[2], v[3], v[4], v[5]] = [p.x, p.y, p.z, n.x, n.y, n.z];
      }
      out.data.push(...v);
    }
  }
  return out;
}
