import { type Floor, footing, type Ground } from "../../../src/levels/ground";
import { floors as behind } from "../../../src/levels/places/stairwell-behind-plan";
import { DEG, floors } from "../../../src/levels/places/stairwell-plan";
import { floors as beneath } from "../../../src/levels/places/stairwell-under-plan";
import { cross, FINE_STROKES, hex, type Look, norm, PaintMesh, random, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Glim, glim } from "../mood";

/** What everything in the clock tower is built from: stones laid in a round, boards, wheels, clock faces and candles. */

export const TONE = {
  stone: hex("#605f74"), cool: hex("#4f5e80"), warm: hex("#7a6552"), dark: hex("#322d42"), step: hex("#8b8da3"), edge: hex("#b9bdd0"), under: hex("#433c54"),
  brass: hex("#c08a35"), brassLit: hex("#ecc060"), brassDark: hex("#6d4a22"), iron: hex("#3a3a50"), ironLit: hex("#6a6c88"), rust: hex("#84503a"),
  wood: hex("#6d4f3e"), woodLit: hex("#967250"), woodDark: hex("#402c27"), board: hex("#574236"), slate: hex("#4c5476"), slateLit: hex("#6b7598"),
  cream: hex("#e9dcb4"), ink: hex("#241a26"), wax: hex("#e6d2a2"), flame: hex("#ffe2a0"), moon: hex("#c3d2f2"), plum: hex("#6b3f86"), red: hex("#7c3038"), teal: hex("#3f6a78"),
} as const;

/** Light and shades that whoever builds a corner puts there, and halos around what shines. */
export interface Lights {
  lamps: Glim[];
  halos: { at: Vec3; size: number; color: Rgb }[];
}
export interface Site extends Lights {
  mesh: PaintMesh;
  next: () => number;
}
export const siteOf = (seed: number, mesh = new PaintMesh()): Site => ({ mesh, lamps: [], halos: [], next: random(seed) });

/** In the round of the tower: metres from its middle, degrees, height. */
export const P = (r: number, deg: number, y: number): Vec3 => [Math.sin(deg * DEG) * r, y, Math.cos(deg * DEG) * r];
export const mix3 = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const mixTone = (a: Rgb, b: Rgb, k: number): Rgb => mix3(a, b, k);
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const middle = (all: readonly Vec3[]): Vec3 => all.reduce<Vec3>((sum, p) => [sum[0] + p[0] / all.length, sum[1] + p[1] / all.length, sum[2] + p[2] / all.length], [0, 0, 0]);

export type Four = readonly [Vec3, Vec3, Vec3, Vec3];
/** A flat piece, turned so that it looks towards a side. */
export function face(mesh: PaintMesh, [a, b, c, d]: Four, towards: Vec3, look: Look): void {
  const n = cross(sub(c, a), sub(d, b));
  if (dot(n, towards) >= 0) mesh.quad(a, b, c, d, look, norm(n));
  else mesh.quad(d, c, b, a, look, norm([-n[0], -n[1], -n[2]]));
}
/** A body between two four-cornered ends, whose corners belong together one by one. `skip` counts its sides: 0 low, 1 top, 2 to 5 around. */
export function solid(mesh: PaintMesh, low: Four, top: Four, look: Look, skip = ""): void {
  const named = { ...look, id: look.id ?? mesh.freshId() };
  const heart = middle([...low, ...top]);
  const put = (n: number, four: Four): void => void (skip.includes(String(n)) || face(mesh, four, sub(middle(four), heart), named));
  put(0, low);
  put(1, top);
  for (let i = 0; i < 4; i++) put(i + 2, [low[i]!, low[(i + 1) % 4]!, top[(i + 1) % 4]!, top[i]!]);
}
/** The same with worn edges around its top, which catch the light. */
export function stone(mesh: PaintMesh, low: Four, top: Four, look: Look, { bevel = 0.05, edge = 1.28, skip = "" } = {}): void {
  const id = look.id ?? mesh.freshId();
  const mid = middle(top);
  const inner = top.map((p) => {
    const way = sub(mid, p);
    const long = Math.hypot(...way) || 1;
    return mix3(p, mid, Math.min(0.45, (bevel * 1.5) / long));
  }) as unknown as Four;
  const up = norm(sub(mid, middle(low)));
  const down = (p: Vec3): Vec3 => [p[0] - up[0] * bevel, p[1] - up[1] * bevel, p[2] - up[2] * bevel];
  const brim = top.map(down) as unknown as Four;
  solid(mesh, low, brim, { ...look, id }, `1${skip}`);
  face(mesh, inner, up, { ...look, id });
  const rim: Look = { ...look, id: mesh.freshId(), color: scale(look.color, edge) };
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    face(mesh, [brim[i]!, brim[j]!, inner[j]!, inner[i]!], [up[0] + middle([brim[i]!, brim[j]!])[0] - mid[0], up[1], up[2] + middle([brim[i]!, brim[j]!])[2] - mid[2]], rim);
  }
}
/** A piece of a ring: from `d0` to `d1` degrees and from `r0` to `r1`, its top at `y0` on the one side and `y1` on the other. */
export function wedge(mesh: PaintMesh, r0: number, r1: number, d0: number, d1: number, y0: number, y1: number, thick: number, look: Look, how: { bevel?: number; edge?: number; skip?: string } = {}): void {
  stone(mesh, [P(r0, d0, y0 - thick), P(r1, d0, y0 - thick), P(r1, d1, y1 - thick), P(r0, d1, y1 - thick)], [P(r0, d0, y0), P(r1, d0, y0), P(r1, d1, y1), P(r0, d1, y1)], look, how);
}

/** Stones differ: some blue, some brown, some dark. */
export function stoneTone(next: () => number, base: Rgb = TONE.stone, much = 1): Rgb {
  const k = next();
  const tone = k < 0.2 * much ? mixTone(base, TONE.warm, 0.35 + next() * 0.5) : k > 1 - 0.28 * much ? mixTone(base, TONE.cool, 0.4 + next() * 0.4) : base;
  return scale(tone, 1 + (next() - 0.5) * 0.36 * much);
}

// ---------- Things with a front of their own ----------

/** A place to build in with metres of its own: x to one side, y up, z ahead. */
export interface Frame {
  at(x: number, y: number, z: number): Vec3;
  way(x: number, y: number, z: number): Vec3;
  box(x: number, y: number, z: number, w: number, h: number, d: number, look: Look, how?: { bevel?: number; edge?: number; skip?: string; tilt?: number }): void;
  bar(a: Vec3, b: Vec3, r: number, look: Look, sides?: number): void;
  sheet(four: Four, towards: Vec3, look: Look): void;
}
export function frameAt(mesh: PaintMesh, ox: number, oy: number, oz: number, turn: number): Frame {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const way = (x: number, y: number, z: number): Vec3 => [x * c + z * s, y, -x * s + z * c];
  const at = (x: number, y: number, z: number): Vec3 => [ox + x * c + z * s, oy + y, oz - x * s + z * c];
  return {
    at, way,
    /** Stands on `y`, its middle at x and z; `tilt` leans it to the side. */
    box(x, y, z, w, h, d, look, { bevel = 0, edge = 1.25, skip = "", tilt = 0 } = {}) {
      const [tc, ts] = [Math.cos(tilt), Math.sin(tilt)];
      const p = (lx: number, ly: number, lz: number): Vec3 => at(x + lx * tc - ly * ts, y + lx * ts + ly * tc, z + lz);
      const four = (ly: number): Four => [p(-w / 2, ly, -d / 2), p(w / 2, ly, -d / 2), p(w / 2, ly, d / 2), p(-w / 2, ly, d / 2)];
      if (bevel) stone(mesh, four(0), four(h), look, { bevel, edge, skip });
      else solid(mesh, four(0), four(h), look, skip);
    },
    bar: (a, b, r, look, sides) => mesh.bar(at(...a), at(...b), r, look, sides),
    sheet: (four, towards, look) => face(mesh, four.map((p) => at(...p)) as unknown as Four, way(...towards), look),
  };
}

/** A flat sheet anywhere to draw on: `u` to the right and `v` up as one looks at it, `n` towards whoever looks. */
export interface Plane {
  o: Vec3;
  u: Vec3;
  v: Vec3;
  n: Vec3;
}
export const planeOf = (o: Vec3, u: Vec3, v: Vec3): Plane => ({ o, u, v, n: cross(u, v) });
/** On the wall of the tower, seen from its middle. */
export const wallPlane = (r: number, deg: number, y: number): Plane => planeOf(P(r, deg, y), [-Math.cos(deg * DEG), 0, Math.sin(deg * DEG)], [0, 1, 0]);
/** On a floor, seen from above; its twelve lies towards a heading. */
export const floorPlane = (o: Vec3, heading: number): Plane => planeOf(o, [-Math.cos(heading), 0, Math.sin(heading)], [Math.sin(heading), 0, Math.cos(heading)]);
export const on = ({ o, u, v, n }: Plane, x: number, y: number, out = 0): Vec3 => [o[0] + u[0] * x + v[0] * y + n[0] * out, o[1] + u[1] * x + v[1] * y + n[1] * out, o[2] + u[2] * x + v[2] * y + n[2] * out];
/** A flat ring, or a disc, `out` in front of the sheet. */
export function disc(mesh: PaintMesh, plane: Plane, r0: number, r1: number, out: number, look: Look, n = 24, from = 0, to = Math.PI * 2, x = 0, y = 0): void {
  const named = { ...look, id: look.id ?? mesh.freshId() };
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n];
    const p = (t: number, r: number): Vec3 => on(plane, x + Math.sin(t) * r, y + Math.cos(t) * r, out);
    if (r0 > 0) face(mesh, [p(a, r0), p(b, r0), p(b, r1), p(a, r1)], plane.n, named);
    else mesh.tri(p(b, r1), p(a, r1), on(plane, x, y, out), plane.n, plane.n, plane.n, named);
  }
}
/** A hoop with a body: a moulding around a clock face, the rim of a wheel. */
export function hoop(mesh: PaintMesh, plane: Plane, r0: number, r1: number, low: number, high: number, look: Look, n = 24, { bevel = 0, from = 0, to = Math.PI * 2 } = {}): void {
  const id = look.id ?? mesh.freshId();
  const named = { ...look, id };
  const light: Look = { ...look, id, color: scale(look.color, 1.3) };
  const p = (t: number, r: number, out: number): Vec3 => on(plane, Math.sin(t) * r, Math.cos(t) * r, out);
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n];
    const away = sub(p((a + b) / 2, 1, 0), plane.o);
    const back: Vec3 = [-away[0], -away[1], -away[2]];
    face(mesh, [p(a, r0 + bevel, high), p(b, r0 + bevel, high), p(b, r1 - bevel, high), p(a, r1 - bevel, high)], plane.n, named);
    face(mesh, [p(a, r1, low), p(b, r1, low), p(b, r1, high - bevel), p(a, r1, high - bevel)], away, named);
    if (r0 > 0) face(mesh, [p(a, r0, low), p(b, r0, low), p(b, r0, high - bevel), p(a, r0, high - bevel)], back, named);
    if (bevel) {
      face(mesh, [p(a, r1, high - bevel), p(b, r1, high - bevel), p(b, r1 - bevel, high), p(a, r1 - bevel, high)], [away[0] + plane.n[0], away[1] + plane.n[1], away[2] + plane.n[2]], light);
      if (r0 > 0) face(mesh, [p(a, r0, high - bevel), p(b, r0, high - bevel), p(b, r0 + bevel, high), p(a, r0 + bevel, high)], [back[0] + plane.n[0], back[1] + plane.n[1], back[2] + plane.n[2]], light);
    }
  }
}
/** A straight stroke on a sheet, narrower at its far end when `w1` says so. */
export function stroke(mesh: PaintMesh, plane: Plane, x0: number, y0: number, x1: number, y1: number, w: number, out: number, look: Look, w1 = w): void {
  const long = Math.hypot(x1 - x0, y1 - y0) || 1;
  const [px, py] = [-(y1 - y0) / long / 2, (x1 - x0) / long / 2];
  face(mesh, [on(plane, x0 - px * w, y0 - py * w, out), on(plane, x1 - px * w1, y1 - py * w1, out), on(plane, x1 + px * w1, y1 + py * w1, out), on(plane, x0 + px * w, y0 + py * w, out)], plane.n, look);
}
const HOURS = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"] as const;
/** The twelve Roman numerals around a face, their feet towards its middle. */
export function numerals(mesh: PaintMesh, plane: Plane, r: number, size: number, out: number, look: Look, bold = 1): void {
  const named = { ...look, id: look.id ?? mesh.freshId() };
  const WIDE = { I: 0.3, V: 0.72, X: 0.72 } as const;
  HOURS.forEach((text, hour) => {
    const turn = (hour * Math.PI) / 6;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const line = (x0: number, y0: number, x1: number, y1: number, w: number): void => {
      const to = (x: number, y: number): [number, number] => [(r + y * size) * s + x * size * c, (r + y * size) * c - x * size * s];
      stroke(mesh, plane, ...to(x0, y0), ...to(x1, y1), w * size * bold, out, named);
    };
    const signs = [...text] as (keyof typeof WIDE)[];
    let x = -signs.reduce((sum, sign) => sum + WIDE[sign], 0) / 2;
    for (const sign of signs) {
      const mid = x + WIDE[sign] / 2;
      if (sign === "I") line(mid, -0.5, mid, 0.5, 0.17);
      if (sign === "V") {
        line(mid - 0.28, 0.5, mid, -0.5, 0.19);
        line(mid + 0.28, 0.5, mid, -0.5, 0.08);
      }
      if (sign === "X") {
        line(mid - 0.28, 0.5, mid + 0.28, -0.5, 0.19);
        line(mid + 0.28, 0.5, mid - 0.28, -0.5, 0.08);
      }
      x += WIDE[sign];
    }
    line(-0.05 - (signs.reduce((sum, sign) => sum + WIDE[sign], 0) / 2), 0.52, 0.05 + signs.reduce((sum, sign) => sum + WIDE[sign], 0) / 2, 0.52, 0.06);
    line(-0.05 - (signs.reduce((sum, sign) => sum + WIDE[sign], 0) / 2), -0.52, 0.05 + signs.reduce((sum, sign) => sum + WIDE[sign], 0) / 2, -0.52, 0.06);
  });
}

// ---------- Wheels ----------

export interface Cog {
  teeth: number;
  /** Its teeth meet others at `r`; they are `tall` from root to tip. */
  r: number;
  tall: number;
  /** Where its rim ends inwards, and how thick it is, downwards from the sheet it lies on. */
  rim: number;
  thick: number;
  spokes?: number;
  hub?: number;
  /** Radians of the middle of its first tooth. */
  first?: number;
  tone?: Rgb;
}
/** A toothed wheel with spokes; its face lies on the sheet and its body behind it. */
export function cog(mesh: PaintMesh, plane: Plane, { teeth, r, tall, rim, thick, spokes = 0, hub = 0, first = 0, tone = TONE.brass }: Cog): void {
  const [root, tip] = [r - tall / 2, r + tall / 2];
  const look: Look = { color: tone, id: mesh.freshId(), map: FINE_STROKES };
  const light: Look = { ...look, color: scale(tone, 1.35) };
  const dark: Look = { ...look, color: scale(tone, 0.55), id: mesh.freshId() };
  const p = (t: number, far: number, out: number): Vec3 => on(plane, Math.sin(t) * far, Math.cos(t) * far, out);
  const each = (Math.PI * 2) / teeth;
  const back: Vec3 = [-plane.n[0], -plane.n[1], -plane.n[2]];
  const b = Math.min(0.05, thick * 0.2);
  for (let i = 0; i < teeth; i++) {
    const mid = first + i * each;
    const cuts = [-0.5, -0.3, -0.17, 0.17, 0.3, 0.5].map((k) => mid + k * each);
    const radii = [root, root, tip, tip, root, root];
    for (let k = 0; k < 5; k++) {
      const [a0, a1, q0, q1] = [cuts[k]!, cuts[k + 1]!, radii[k]!, radii[k + 1]!];
      face(mesh, [p(a0, rim, 0), p(a1, rim, 0), p(a1, q1 - b, 0), p(a0, q0 - b, 0)], plane.n, look);
      face(mesh, [p(a0, rim, -thick), p(a1, rim, -thick), p(a1, q1, -thick), p(a0, q0, -thick)], back, dark);
      const away = sub(p((a0 + a1) / 2 + (q0 < q1 ? -0.3 : q0 > q1 ? 0.3 : 0), 1, 0), plane.o);
      face(mesh, [p(a0, q0, -thick), p(a1, q1, -thick), p(a1, q1, -b), p(a0, q0, -b)], away, look);
      face(mesh, [p(a0, q0, -b), p(a1, q1, -b), p(a1, q1 - b, 0), p(a0, q0 - b, 0)], [away[0] + plane.n[0], away[1] + plane.n[1], away[2] + plane.n[2]], light);
    }
    const [a0, a1] = [mid - each / 2, mid + each / 2];
    if (rim > 0) face(mesh, [p(a0, rim, -thick), p(a1, rim, -thick), p(a1, rim, 0), p(a0, rim, 0)], sub(plane.o, p(mid, 1, 0)), dark);
  }
  if (rim > 0.3) hoop(mesh, plane, rim + (root - rim) * 0.3, rim + (root - rim) * 0.46, 0, 0.02, { ...look, color: scale(tone, 0.72), id: mesh.freshId() }, Math.max(16, teeth));
  if (!spokes) return;
  for (let i = 0; i < spokes; i++) {
    const t = first + (i * Math.PI * 2) / spokes;
    const [w0, w1] = [r * 0.085, r * 0.05];
    const side = (far: number, w: number, out: number, way: number): Vec3 => {
      const [s, c] = [Math.sin(t), Math.cos(t)];
      return on(plane, s * far + c * w * way, c * far - s * w * way, out);
    };
    const [from, to] = [hub * 0.8, rim + 0.02];
    stone(mesh, [side(from, w0, -thick * 0.85, -1), side(from, w0, -thick * 0.85, 1), side(to, w1, -thick * 0.85, 1), side(to, w1, -thick * 0.85, -1)],
      [side(from, w0, -thick * 0.15, -1), side(from, w0, -thick * 0.15, 1), side(to, w1, -thick * 0.15, 1), side(to, w1, -thick * 0.15, -1)], { ...look, color: scale(tone, 0.92), id: mesh.freshId() }, { bevel: Math.min(0.04, w1 * 0.4) });
  }
  hoop(mesh, plane, 0, hub, -thick, 0.06, { ...look, color: scale(tone, 1.08), id: mesh.freshId() }, 18, { bevel: Math.min(0.05, hub * 0.2) });
  hoop(mesh, plane, 0, hub * 0.45, 0.06, 0.06 + hub * 0.4, { ...look, color: TONE.brassDark, id: mesh.freshId() }, 12, { bevel: hub * 0.08 });
}

/** A chain from one place to another: links that stand crosswise. */
export function chain(mesh: PaintMesh, a: Vec3, b: Vec3, wide: number, look: Look): void {
  const way = sub(b, a);
  const long = Math.hypot(...way);
  const d = norm(way);
  const u = norm(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d));
  const v = cross(d, u);
  const each = wide * 1.55;
  const n = Math.max(1, Math.round(long / each));
  const id = [mesh.freshId(), mesh.freshId()];
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? u : v;
    const other = i % 2 ? v : u;
    const mid = mix3(a, b, (i + 0.5) / n);
    const [half, w, thick] = [(long / n) * 0.66, wide * 0.36, wide * 0.13];
    const p = (along: number, out: number): Vec3 => [mid[0] + d[0] * along + side[0] * out, mid[1] + d[1] * along + side[1] * out, mid[2] + d[2] * along + side[2] * out];
    // A flat link: six corners outside and six inside, seen from both sides.
    const corners = [[-half, -w * 0.45], [-half * 0.55, -w], [half * 0.55, -w], [half, -w * 0.45], [half, w * 0.45], [half * 0.55, w], [-half * 0.55, w], [-half, w * 0.45]] as const;
    const mine: Look = { map: FINE_STROKES, ...look, id: id[i % 2]!, color: scale(look.color, i % 2 ? 1.15 : 0.85) };
    for (let k = 0; k < 8; k++) {
      const [p0, p1] = [corners[k]!, corners[(k + 1) % 8]!];
      const [o0, o1, i0, i1] = [p(p0[0], p0[1]), p(p1[0], p1[1]), p(p0[0] * 0.62, p0[1] * 0.42), p(p1[0] * 0.62, p1[1] * 0.42)];
      const lift = (q: Vec3, k2: number): Vec3 => [q[0] + other[0] * thick * k2, q[1] + other[1] * thick * k2, q[2] + other[2] * thick * k2];
      face(mesh, [lift(o0, 1), lift(o1, 1), lift(i1, 1), lift(i0, 1)], other, mine);
      face(mesh, [lift(o0, -1), lift(o1, -1), lift(i1, -1), lift(i0, -1)], [-other[0], -other[1], -other[2]], mine);
      face(mesh, [lift(o0, -1), lift(o1, -1), lift(o1, 1), lift(o0, 1)], sub(mix3(o0, o1, 0.5), mid), mine);
    }
  }
}

// ---------- Light ----------

const STILL: Ground = { floors: [...floors, ...behind, ...beneath].filter(({ mover }: Floor) => mover === undefined), walls: [], movers: {}, off: new Set() };
/** Between which floors a place lies: neither lets light through. */
function between(x: number, y: number, z: number): readonly [number, number] {
  const low = footing(STILL, { x, y, z }, 0.1)?.y ?? -99;
  for (let up = y + 0.4; up < 6; up += 0.4) {
    const high = footing(STILL, { x, y: up, z }, 0)?.y ?? -99;
    if (high > y) return [low - 0.4, high - 0.5];
  }
  return [low - 0.4, 99];
}
/**
 * A light that is seen from other heights too. Each storey of the light's map knows only its own lamps, so it stands in
 * those above and below as well, as much weaker as it is there: storeys are low, and so no seam shows.
 */
export const STOREYS = { from: -43.4, each: 1.3, count: 45 } as const;
export function throwLight(to: Lights, [x, y, z]: Vec3, color: string, power: number, radius: number, reach = 6, free = false): void {
  const { from, each, count } = STOREYS;
  const [least, most] = free ? [-99, 99] : between(x, y, z);
  for (let n = 0; n < count; n++) {
    const [low, high] = [from + n * each + 0.01, from + (n + 1) * each - 0.01];
    const near = Math.max(low, Math.min(high, y));
    const gap = Math.abs(near - y);
    if (gap > reach || high < least || low > most) continue;
    to.lamps.push(glim(x, near, z, color, (power * LIGHT * (1 - (gap / reach) ** 2) ** 1.5) / (1 + 0.055 * gap * gap), radius));
  }
}
const LIGHT = 0.6;
export const WARM = "#ffc078";
export function candle(site: Site, [x, y, z]: Vec3, high: number, thick = 0.045): void {
  const { mesh, next } = site;
  mesh.lathe(x, y, z, [[thick * 1.5, 0], [thick * 1.1, 0.025], [thick, high * 0.5], [thick * 1.08, high * 0.8], [thick * 0.86, high], [0, high - 0.01]], { color: TONE.wax, glow: 0.42, map: FINE_STROKES }, 7);
  const tall = 0.1 + next() * 0.05;
  mesh.lathe(x, y + high + 0.012, z, [[0, 0], [0.026, tall * 0.3], [0.016, tall * 0.62], [0, tall]], { color: TONE.flame, glow: 2.7, map: FINE_STROKES }, 6);
}
/** Candles that have burnt down on a floor or a sill, and the light they give. */
export function candles(site: Site, at: Vec3, n: number, power = 0.55, radius = 6.5): void {
  const { mesh, next } = site;
  mesh.lathe(at[0], at[1], at[2], [[0.2 + n * 0.02, 0], [0.16 + n * 0.02, 0.03], [0, 0.04]], { color: scale(TONE.wax, 0.7), map: FINE_STROKES }, 9);
  let top = 0;
  for (let i = 0; i < n; i++) {
    const [a, r, high] = [(i / n) * Math.PI * 2 + next(), n === 1 ? 0 : 0.08 + next() * 0.1, 0.1 + next() * 0.3];
    candle(site, [at[0] + Math.sin(a) * r, at[1] + 0.02, at[2] + Math.cos(a) * r], high, 0.035 + next() * 0.02);
    top = Math.max(top, high);
  }
  site.halos.push({ at: [at[0], at[1] + top + 0.1, at[2]], size: 0.27 + n * 0.02, color: hex("#ff9a3c") });
  throwLight(site, [at[0], at[1] + 0.7, at[2]], WARM, power, radius, 5);
}
