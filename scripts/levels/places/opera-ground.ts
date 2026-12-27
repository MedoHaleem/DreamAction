import type { Floor, FloorBox, FloorRing } from "../../../src/levels/ground";
import { FLOORS } from "../../../src/levels/places/opera-plan";
import type { PaintMesh, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Frame, frameAt, L, light, type Look, orb, type Site, tint } from "./opera-kit";
import { face } from "./stairwell-kit";

/** Floors, steps and winding stairs, laid from the plan itself: what is drawn is what he stands on. */

const { sin, cos, PI, round, max, abs, ceil, hypot } = Math;
export interface Laid {
  /** What it is laid with, by turns. */
  looks: readonly Look[];
  /** How deep one board or tile is, and how wide; without the latter boards run from side to side. */
  each?: number;
  across?: number;
  thick?: number;
  under?: Look;
  /** The edge of a step. */
  nose?: Look;
  /** Boards along the length of a floor. */
  along?: boolean;
}
const GAP = 0.012;

function slab({ mesh: m, next }: Site, { x, z, hw, hd, y, turn = 0, rise = 0 }: FloorBox, drop: number, { looks, each = 0.6, across, thick = 0.4, under = L.char, nose = L.brass, along }: Laid): void {
  const f = frameAt(m, x, y - drop, z, turn);
  const ids = looks.map(() => m.freshId());
  if (rise) {
    const n = max(1, ceil(abs(rise) / 0.21));
    const deep = (hd * 2) / n;
    for (let i = 0; i < n; i++) {
      const [top, zc] = [(rise * (i + 0.5)) / n, -hd + deep * (i + 0.5)];
      f.box(0, top - thick, zc, hw * 2, thick, deep, { ...tint(looks[i % looks.length]!, 0.92 + next() * 0.12), id: ids[i % ids.length]! });
      const edge = zc + (rise > 0 ? -deep / 2 : deep / 2);
      f.box(0, top - 0.03, edge, hw * 2, 0.05, 0.06, nose);
    }
    return;
  }
  f.box(0, -thick, 0, hw * 2, thick - 0.015, hd * 2, under);
  const [long, wide] = along ? [hw, hd] : [hd, hw];
  const n = max(1, round((long * 2) / each));
  const k = across ? max(1, round((wide * 2) / across)) : 1;
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
    const [a0, a1] = [-long + (i * long * 2) / n + GAP, -long + ((i + 1) * long * 2) / n - GAP];
    const [b0, b1] = [-wide + (j * wide * 2) / k + (across ? GAP : 0), -wide + ((j + 1) * wide * 2) / k - (across ? GAP : 0)];
    const p = (a: number, b: number): Vec3 => (along ? [a, 0, b] : [b, 0, a]);
    const c = (i + j) % looks.length;
    f.sheet([p(a0, b0), p(a1, b0), p(a1, b1), p(a0, b1)], [0, 1, 0], { ...tint(looks[c]!, 0.92 + next() * 0.14), id: ids[c]! });
  }
}
function bend({ mesh: m, next }: Site, { x, z, r0, r1, from = 0, to = PI * 2, y, rise = 0 }: FloorRing, drop: number, { looks, each = 0.6, across, thick = 0.4, under = L.char, nose = L.brass }: Laid): void {
  const at = (a: number, r: number, h: number): Vec3 => [x + sin(a) * r, y - drop + h, z + cos(a) * r];
  const ids = looks.map(() => m.freshId());
  const mid = (r0 + r1) / 2;
  const [up, down]: Vec3[] = [[0, 1, 0], [0, -1, 0]];
  const n = rise ? max(2, ceil(abs(rise) / 0.21)) : max(3, round(((to - from) * mid) / each));
  const k = across && !rise ? max(1, round((r1 - r0) / across)) : 1;
  for (let i = 0; i < n; i++) {
    const [a0, a1] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n];
    const top = rise ? (rise * (i + 0.5)) / n : 0;
    const gap = rise ? 0 : GAP / mid;
    for (let j = 0; j < k; j++) {
      const [q0, q1] = [r0 + ((r1 - r0) * j) / k + (across ? GAP : 0), r0 + ((r1 - r0) * (j + 1)) / k - (across ? GAP : 0)];
      const c = (i + j) % looks.length;
      face(m, [at(a0 + gap, q0, top), at(a1 - gap, q0, top), at(a1 - gap, q1, top), at(a0 + gap, q1, top)], up!, { ...tint(looks[c]!, 0.92 + next() * 0.14), id: ids[c]! });
    }
    if (!rise) face(m, [at(a0, r0, -0.015), at(a1, r0, -0.015), at(a1, r1, -0.015), at(a0, r1, -0.015)], up!, under);
    face(m, [at(a0, r0, top - thick), at(a1, r0, top - thick), at(a1, r1, top - thick), at(a0, r1, top - thick)], down!, under);
    const out = (s: number): Vec3 => [sin((a0 + a1) / 2) * s, 0, cos((a0 + a1) / 2) * s];
    if (r0 > 0.2) face(m, [at(a0, r0, top - thick), at(a1, r0, top - thick), at(a1, r0, top), at(a0, r0, top)], out(-1), tint(under, 1.3));
    face(m, [at(a0, r1, top - thick), at(a1, r1, top - thick), at(a1, r1, top), at(a0, r1, top)], out(1), tint(under, 1.3));
    if (!rise) continue;
    const [edge, s] = rise > 0 ? [a0, -1] : [a1, 1];
    face(m, [at(edge, r0, top - 0.24), at(edge, r1, top - 0.24), at(edge, r1, top), at(edge, r0, top)], [cos(edge) * s, 0, -sin(edge) * s], tint(looks[0]!, 0.62));
    m.bar(at(edge, r0 + 0.05, top - 0.01), at(edge, r1 - 0.05, top - 0.01), 0.035, nose, 4);
  }
}
/** Lays every still floor of the plan that has this tag. */
export function lay(site: Site, tag: string, how: Laid): void {
  FLOORS.filter((floor: Floor) => floor.tag === tag && !floor.mover && !floor.id).forEach((floor, i) => (floor.shape === "box" ? slab(site, floor, i * 0.004, how) : bend(site, floor, i * 0.004, how)));
}

/** Posts and two rails along a line of places. */
export function railing(m: PaintMesh, points: readonly Vec3[], { high = 1, post = L.iron, rail = L.gilt, each = 1.2 }: { high?: number; post?: Look; rail?: Look; each?: number } = {}): void {
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b] = [points[i]!, points[i + 1]!];
    const long = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const n = max(1, round(long / each));
    const p = (k: number, h: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + h, a[2] + (b[2] - a[2]) * k];
    for (let j = 0; j < n; j++) m.bar(p(j / n, 0), p(j / n, high), 0.045, post, 5);
    m.bar(p(0, high), p(1, high), 0.06, rail, 6);
    m.bar(p(0, high * 0.45), p(1, high * 0.45), 0.03, post, 4);
  }
  const [x, y, z] = points.at(-1)!;
  m.bar([x, y, z], [x, y + high, z], 0.045, post, 5);
}
/** Places on a round, for rails and wires. */
export const sweep = (c: { x: number; z: number }, r: number, from: number, to: number, n: number, y0: number, y1 = y0): Vec3[] => Array.from({ length: n + 1 }, (_, i) => {
  const a = ((from + ((to - from) * i) / n) * PI) / 180;
  return [c.x + sin(a) * r, y0 + ((y1 - y0) * i) / n, c.z + cos(a) * r];
});
/** A lamp in a brass collar on a cord or a hook, with its light. */
export function hangLamp(site: Site, x: number, y: number, z: number, top: number, color = "#ffc487", power = 1.2, radius = 8): void {
  const { mesh: m } = site;
  m.bar([x, y + 0.3, z], [x, top, z], 0.022, L.iron, 3);
  m.lathe(x, y + 0.06, z, [[0.34, 0], [0.12, 0.2], [0.05, 0.3]], L.brass, 9);
  orb(m, x, y, z, 0.14, L.lamp, 7);
  light(site, x, y - 0.15, z, color, power, radius);
}
/** A thin round of colour on a face of a frame, for whatever is painted. */
export function spot(f: Frame, x: number, y: number, z: number, r: number, look: Look, n = 12, tall = 1): void {
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * PI * 2, ((i + 1) / n) * PI * 2];
    f.sheet([[x, y, z], [x + sin(a) * r, y + cos(a) * r * tall, z], [x + sin(b) * r, y + cos(b) * r * tall, z], [x, y, z]], [0, 0, 1], look);
  }
}
/** A painted curl, as the sky of this town has them: `turns` of a spiral in strokes. */
export function curl(f: Frame, x: number, y: number, z: number, r: number, look: Look, wide = 0.09, turns = 1.6, way = 1): void {
  const n = round(12 * turns);
  const p = (i: number, off: number): Vec3 => {
    const [a, q] = [(i / 12) * PI * 2 * way, (r * i) / n + off];
    return [x + sin(a) * q, y + cos(a) * q, z];
  };
  for (let i = 2; i < n; i++) f.sheet([p(i, -wide / 2), p(i + 1, -wide / 2), p(i + 1, wide / 2), p(i, wide / 2)], [0, 0, 1], look);
}
