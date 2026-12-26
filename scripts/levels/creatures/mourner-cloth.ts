import { FINE_STROKES, hex, type Look, PaintMesh, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Part, smooth } from "../../arena/creatures/rig";
import { type Finish, finish } from "./finish";

/** How the pall of the Bell-Shroud is sewn: cloth painted at every corner, torn edges, and one skin shared out among many bones. */

/** Two bones and how much of a point follows the second, 0 to 1. */
export type Weight = readonly [first: string, second: string, share: number];
export interface Piece { mesh: PaintMesh; weight: (p: Vec3) => Weight; lit?: Part["lit"] }
export interface Dot { at: Vec3; color: Rgb }

const velvet = ["#090b10", "#12151d", "#1f232f", "#333848", "#50566a", "#7a8095"].map(hex);
/** The wet velvet: 0 at the bottom of a fold, 1 on a crest in the light. */
export const shade = (k: number): Rgb => ramp(velvet, k);
export function ramp(colors: readonly Rgb[], k: number): Rgb {
  const x = Math.min(0.9999, Math.max(0, k)) * (colors.length - 1);
  const [a, b, f] = [colors[Math.floor(x)]!, colors[Math.floor(x) + 1]!, x % 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
/** Uneven, always the same for the same number, 0 to 1. */
export const odd = (n: number): number => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

const look = (color: Rgb, skin: Look["skin"]): Look => ({ color, skin: skin ?? Skin.awning, map: FINE_STROKES });
/** One triangle, counter-clockwise from outside, with a colour at each corner. Its normals are flat until the last coat. */
export function tri(mesh: PaintMesh, a: Dot, b: Dot, c: Dot, skin?: Look["skin"]): void {
  const [p, q, r] = [a.at, b.at, c.at];
  const n: Vec3 = [(q[1] - p[1]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[1] - p[1]), (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]), (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])];
  const long = Math.hypot(...n);
  if (long < 1e-7) return;
  const flat: Vec3 = [n[0] / long, n[1] / long, n[2] / long];
  for (const { at, color } of [a, b, c]) mesh.vertex(at, flat, look(color, skin));
}
/** Two rows of points, the upper one first, both counter-clockwise seen from above. Points that lie together leave their triangle out. */
export function band(mesh: PaintMesh, over: readonly Dot[], under: readonly Dot[], inside = false, skin?: Look["skin"]): void {
  for (let i = 0; i + 1 < over.length; i++) {
    const [a, b, c, d] = [over[i]!, over[i + 1]!, under[i + 1]!, under[i]!];
    // Cut along the shorter way across, so that a slanting fold keeps its ridge.
    const far = (p: Dot, q: Dot): number => Math.hypot(p.at[0] - q.at[0], p.at[1] - q.at[1], p.at[2] - q.at[2]);
    const cut = far(a, c) <= far(b, d) ? [[a, d, c], [a, c, b]] : [[a, d, b], [d, c, b]];
    for (const [p, q, r] of cut as [Dot, Dot, Dot][]) inside ? tri(mesh, r, q, p, skin) : tri(mesh, p, q, r, skin);
  }
}

/** What is left of torn velvet: broad where it hangs on, then drawn out to a thread. Seen from both sides. `tip` is where it ends. */
export function drip(mesh: PaintMesh, a: Vec3, b: Vec3, tip: Vec3, k: number, seed: number): void {
  const between = (p: Vec3, q: Vec3, f: number): Vec3 => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f];
  const waist = 0.5 + 0.2 * odd(seed);
  const [l, r] = [between(a, tip, waist), between(b, tip, waist + 0.08)];
  const middle = between(l, r, 0.5);
  const thin = 0.65 + 0.3 * odd(seed + 5);
  const [p, q] = [between(middle, l, thin), between(middle, r, thin)];
  for (const [dark, back] of [[0, false], [0.24, true]] as const) {
    const dot = (at: Vec3, light: number): Dot => ({ at, color: shade(Math.max(0, light - dark)) });
    const [A, B, P, Q, T] = [dot(a, k), dot(b, k), dot(p, k * 0.85), dot(q, k * 0.6), dot(tip, k * 0.5)];
    for (const [x, y, z] of [[A, P, B], [B, P, Q], [P, T, Q]] as const) back ? tri(mesh, z, y, x) : tri(mesh, x, y, z);
  }
}

/**
 * Gives everything its last coat at once, so that seams between pieces stay soft and the bell shades the cloth, and only then shares it
 * out: a part has one bone and every corner may follow a second, so each triangle goes to a bone that all of its corners know.
 */
export function sewn(pieces: readonly Piece[], coat: Finish): Part[] {
  const list: Part[] = [];
  const cloth = pieces.filter(({ lit }) => !lit);
  const whole = new PaintMesh();
  for (const { mesh } of cloth) whole.take(mesh);
  const others = pieces.filter(({ lit }) => lit).map(({ mesh, weight, lit }): Part => ({ bone: weight([0, 0, 0])[0], lit: lit!, mesh }));
  const [painted, ...rest] = finish([{ bone: "chest", mesh: whole }, ...others], coat);
  let from = 0;
  for (const { mesh, weight } of cloth) {
    const byBone = new Map<string, PaintMesh>();
    for (let i = 0; i < mesh.data.length; i += 42, from += 42) {
      const three = [0, 1, 2].map((n) => weight([mesh.data[i + n * 14]!, mesh.data[i + n * 14 + 1]!, mesh.data[i + n * 14 + 2]!]));
      const split = three.filter(([, , share]) => share > 0 && share < 1);
      const bone = split.length ? ([split[0]![0], split[0]![1]].find((name) => split.every(([a, b]) => a === name || b === name)) ?? split[0]![0]) : three[0]![2] === 1 ? three[0]![1] : three[0]![0];
      const part = byBone.get(bone) ?? new PaintMesh();
      byBone.set(bone, part);
      for (let n = 0; n < 42; n++) part.data.push(painted!.mesh.data[from + n]!);
    }
    for (const [bone, part] of byBone) list.push({
      bone, lit: "sculpt", mesh: part,
      bend: (p) => { const [a, b, share] = weight(p); return bone === b ? { bone: a, share: 1 - share } : bone === a ? { bone: b, share } : share < 0.5 ? { bone: a, share: 1 } : { bone: b, share: 1 }; },
    });
  }
  return [...list, ...rest];
}

/** Down a line of joints: `ends` are the heights between which it goes over from one bone to the next. */
export const down = (y: number, names: readonly string[], ends: readonly (readonly [from: number, to: number])[]): Weight => {
  for (let i = 0; i < ends.length; i++) {
    const [from, to] = ends[i]!;
    if (y > from) return [names[i]!, names[i]!, 0];
    if (y > to) return [names[i]!, names[i + 1]!, smooth(from, to, y)];
  }
  return [names[ends.length]!, names[ends.length]!, 0];
};
