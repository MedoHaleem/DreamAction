import * as THREE from "three";
import { cross, FINE_STROKES, hex, LONG_STROKES, type Look, norm, PaintMesh, Skin, type SkinId, type Vec3 } from "../../../src/ui/campaign/town/mesh";

/** Tools for building the night train: shapes in a frame that can be moved and turned, and the ornaments that run along all of it. */

export type Flat = readonly [number, number];
export const look = (color: string, skin: SkinId = Skin.plain, more: Partial<Look> = {}): Look => ({ color: hex(color), skin, ...more });
export const shine = (color: string, glow: number, more: Partial<Look> = {}): Look => ({ color: hex(color), glow, map: FINE_STROKES, ...more });

/** The colours of the train: plum lacquer and old gilt outside, warm wood and dark velvet inside. */
export const INK = {
  body: look("#604a6e", Skin.wood), bodyDeep: look("#3b2e58", Skin.wood), bodyLight: look("#806a8c", Skin.wood), edge: look("#a690b0", Skin.wood, { map: FINE_STROKES }),
  roof: look("#7a6070", Skin.wood, { map: LONG_STROKES }), roofLight: look("#9a8290", Skin.wood, { map: LONG_STROKES }), roofDeep: look("#655061", Skin.wood, { map: LONG_STROKES }),
  gilt: look("#a9875a", Skin.plain, { map: FINE_STROKES }), giltDark: look("#a08060", Skin.plain, { map: FINE_STROKES }), brass: look("#c79a55", Skin.plain, { map: FINE_STROKES }),
  iron: look("#3d3b60", Skin.stone, { map: FINE_STROKES }), ironLight: look("#6a6894", Skin.stone, { map: FINE_STROKES }), ironDeep: look("#262545", Skin.stone, { map: FINE_STROKES }),
  steel: look("#8587ab", Skin.stone, { map: FINE_STROKES }),
  wood: look("#7c5644", Skin.wood), woodDeep: look("#533632", Skin.wood), woodLight: look("#9c7050", Skin.wood, { map: FINE_STROKES }), planks: look("#6f5450", Skin.wood, { map: LONG_STROKES }), planksDeep: look("#5e4544", Skin.wood, { map: LONG_STROKES }),
  paper: look("#75525f", Skin.plaster), paperLight: look("#937070", Skin.plaster), ceiling: look("#8d7470", Skin.plaster), ceilingRib: look("#7d5138", Skin.wood, { map: FINE_STROKES }),
  velvet: look("#36577c", Skin.plain), velvetLight: look("#4f78a0", Skin.plain, { map: FINE_STROKES }), velvetDeep: look("#253f62", Skin.plain),
  curtain: look("#672c48", Skin.plain, { map: FINE_STROKES }), curtainLight: look("#87405e", Skin.plain, { map: FINE_STROKES }), carpet: look("#55293f", Skin.plain, { map: LONG_STROKES }), carpetEdge: look("#a07a58", Skin.plain, { map: LONG_STROKES }),
  linen: look("#d8cfc4", Skin.plaster, { map: FINE_STROKES }), linenShade: look("#a79db0", Skin.plaster, { map: FINE_STROKES }), leather: look("#7a4530", Skin.plain, { map: FINE_STROKES }), leatherLight: look("#a5683f", Skin.plain, { map: FINE_STROKES }),
  stone: look("#7d7ba3", Skin.stone), stoneLight: look("#a5a2c4", Skin.stone), stoneDeep: look("#4e4c78", Skin.stone), coal: look("#2b2945", Skin.stone, { map: FINE_STROKES }), coalLight: look("#585684", Skin.stone, { map: FINE_STROKES }),
  cream: look("#a89a8e", Skin.plaster), creamDeep: look("#80706a", Skin.plaster), creamLight: look("#c9bba2", Skin.plaster, { map: FINE_STROKES }), green: look("#3a6358", Skin.plain, { map: FINE_STROKES }), greenLight: look("#548672", Skin.plain, { map: FINE_STROKES }), mirror: shine("#6478ac", 0.42), mirrorLight: shine("#a9b8dc", 0.6),
  parquet: look("#7d553f", Skin.wood, { map: LONG_STROKES }), parquetDeep: look("#6a4638", Skin.wood, { map: LONG_STROKES }),
  lamp: shine("#ffd49a", 1.9), window: shine("#f3b877", 0.95), windowDim: shine("#a8765c", 0.5), frost: shine("#6d5672", 0.62), frostLine: shine("#c9a184", 0.8), pane: look("#1d2350", Skin.plain, { map: FINE_STROKES }), night: look("#14122c", Skin.plain, { map: FINE_STROKES }),
  fire: shine("#ff7a3c", 1.5), fireDeep: shine("#b32a2c", 1.05), fireHeart: shine("#ffc98a", 2.1),
} as const;

const spun = new THREE.Euler(0, 0, 0, "YXZ");
/** Metres and radians: `turn` about the upright axis, then `nod` about x and `roll` about z. */
export interface Frame {
  x?: number;
  y?: number;
  z?: number;
  turn?: number;
  nod?: number;
  roll?: number;
  scale?: number;
}

export class Brush {
  constructor(readonly mesh = new PaintMesh(), private readonly place = new THREE.Matrix4(), /** Things that move are lit more by the shader of the creatures: this takes it back. */ private readonly gain = 1) {}

  in({ x = 0, y = 0, z = 0, turn = 0, nod = 0, roll = 0, scale = 1 }: Frame): Brush {
    const next = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(spun.set(nod, turn, roll)), new THREE.Vector3(scale, scale, scale));
    return new Brush(this.mesh, this.place.clone().multiply(next), this.gain);
  }
  private readonly v = new THREE.Vector3();
  p([x, y, z]: Vec3): Vec3 {
    const { v } = this;
    v.set(x, y, z).applyMatrix4(this.place);
    return [v.x, v.y, v.z];
  }
  private n([x, y, z]: Vec3): Vec3 {
    const { v } = this;
    v.set(x, y, z).transformDirection(this.place);
    return [v.x, v.y, v.z];
  }
  own(one: Look): Look {
    const color = this.gain === 1 || one.glow ? one.color : ([one.color[0] * this.gain, one.color[1] * this.gain, one.color[2] * this.gain] as const);
    return { ...one, color, id: one.id ?? this.mesh.freshId() };
  }

  /** Corners counter-clockwise as seen from the front. */
  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, one: Look): void {
    this.mesh.quad(this.p(a), this.p(b), this.p(c), this.p(d), this.own(one));
  }
  sheet(a: Vec3, b: Vec3, c: Vec3, d: Vec3, one: Look): void {
    this.mesh.twoSided(this.p(a), this.p(b), this.p(c), this.p(d), this.own(one));
  }
  tri(a: Vec3, b: Vec3, c: Vec3, one: Look): void {
    const [p, q, r] = [this.p(a), this.p(b), this.p(c)];
    const n = norm(cross([q[0] - p[0], q[1] - p[1], q[2] - p[2]], [r[0] - p[0], r[1] - p[1], r[2] - p[2]]));
    this.mesh.tri(p, q, r, n, n, n, this.own(one));
  }
  /** A box standing on `y`; `skip` lists sides that nobody sees: n s e w t b, as in `PaintMesh`. */
  box(cx: number, y: number, cz: number, w: number, h: number, d: number, one: Look, skip = ""): void {
    const named = this.own(one);
    const at = (i: number, j: number, k: number): Vec3 => this.p([cx + (i * w) / 2, y + j * h, cz + (k * d) / 2]);
    const { mesh } = this;
    if (!skip.includes("s")) mesh.quad(at(-1, 0, 1), at(1, 0, 1), at(1, 1, 1), at(-1, 1, 1), named);
    if (!skip.includes("n")) mesh.quad(at(1, 0, -1), at(-1, 0, -1), at(-1, 1, -1), at(1, 1, -1), named);
    if (!skip.includes("e")) mesh.quad(at(1, 0, 1), at(1, 0, -1), at(1, 1, -1), at(1, 1, 1), named);
    if (!skip.includes("w")) mesh.quad(at(-1, 0, -1), at(-1, 0, 1), at(-1, 1, 1), at(-1, 1, -1), named);
    if (!skip.includes("t")) mesh.quad(at(-1, 1, 1), at(1, 1, 1), at(1, 1, -1), at(-1, 1, -1), named);
    if (!skip.includes("b")) mesh.quad(at(-1, 0, -1), at(1, 0, -1), at(1, 0, 1), at(-1, 0, 1), named);
  }
  /** A box whose edges are planed off by `b`, and catch the light in a colour of their own. */
  slab(cx: number, y: number, cz: number, w: number, h: number, d: number, b: number, one: Look, edge: Look = one): void {
    const [face, rim] = [this.own(one), this.own(edge)];
    const [x, z] = [w / 2, d / 2];
    const at = (px: number, py: number, pz: number): Vec3 => this.p([cx + px, y + py, cz + pz]);
    const { mesh } = this;
    // Going round: each side, the planed edge above it and the corner after it.
    const sides: readonly (readonly [Flat, Flat, Flat])[] = [[[-x, z], [x, z], [0, 1]], [[x, z], [x, -z], [1, 0]], [[x, -z], [-x, -z], [0, -1]], [[-x, -z], [-x, z], [-1, 0]]];
    for (const [[ax, az], [bx, bz], [nx, nz]] of sides) {
      const [tx, tz] = [Math.sign(bx - ax), Math.sign(bz - az)];
      const [p, q] = [[ax + tx * b, az + tz * b], [bx - tx * b, bz - tz * b]] as const;
      mesh.quad(at(p[0], 0, p[1]), at(q[0], 0, q[1]), at(q[0], h - b, q[1]), at(p[0], h - b, p[1]), face);
      mesh.quad(at(p[0], h - b, p[1]), at(q[0], h - b, q[1]), at(q[0] - nx * b, h, q[1] - nz * b), at(p[0] - nx * b, h, p[1] - nz * b), rim);
      const s = [bx - nx * b, bz - nz * b] as const;
      mesh.quad(at(q[0], 0, q[1]), at(s[0], 0, s[1]), at(s[0], h - b, s[1]), at(q[0], h - b, q[1]), rim);
      const top = at(q[0] - nx * b, h, q[1] - nz * b);
      const [u, v, t] = [at(q[0], h - b, q[1]), at(s[0], h - b, s[1]), top];
      const n = norm(cross([v[0] - u[0], v[1] - u[1], v[2] - u[2]], [t[0] - u[0], t[1] - u[1], t[2] - u[2]]));
      mesh.tri(u, v, t, n, n, n, rim);
    }
    mesh.quad(at(-x + b, h, z - b), at(x - b, h, z - b), at(x - b, h, -z + b), at(-x + b, h, -z + b), face);
    mesh.quad(at(-x, 0, -z), at(x, 0, -z), at(x, 0, z), at(-x, 0, z), face);
  }
  /** An outline, counter-clockwise as seen from +z, drawn out from z0 to z1. Caps only for outlines without a dent. */
  prism(outline: readonly Flat[], z0: number, z1: number, one: Look, caps = true, open = false): void {
    const named = this.own(one);
    const at = ([x, y]: Flat, z: number): Vec3 => this.p([x, y, z]);
    outline.forEach((a, i) => {
      const b = outline[(i + 1) % outline.length]!;
      if (open && i === outline.length - 1) return;
      this.mesh.quad(at(a, z1), at(a, z0), at(b, z0), at(b, z1), named);
    });
    if (!caps) return;
    for (let i = 1; i < outline.length - 1; i++) {
      this.tri([...outline[0]!, z1], [...outline[i]!, z1], [...outline[i + 1]!, z1], one);
      this.tri([...outline[0]!, z0], [...outline[i + 1]!, z0], [...outline[i]!, z0], one);
    }
  }
  /** Turned pieces of [radius, height] around the upright axis of the frame. */
  lathe(cx: number, y: number, cz: number, profile: readonly Flat[], one: Look, segments = 10, from = 0, to = Math.PI * 2): void {
    const named: Look = { ...this.own(one), map: one.map ?? FINE_STROKES };
    for (let i = 0; i < profile.length - 1; i++) {
      const [[r0, h0], [r1, h1]] = [profile[i]!, profile[i + 1]!];
      const slope = Math.hypot(h1 - h0, r1 - r0) || 1;
      const [out, up] = [(h1 - h0) / slope, (r0 - r1) / slope];
      for (let s = 0; s < segments; s++) {
        const [a0, a1] = [from + (s / segments) * (to - from), from + ((s + 1) / segments) * (to - from)];
        const at = (a: number, r: number, h: number): Vec3 => this.p([cx + Math.cos(a) * r, y + h, cz + Math.sin(a) * r]);
        const n = (a: number): Vec3 => this.n([Math.cos(a) * out, up, Math.sin(a) * out]);
        if (r0 > 1e-4) this.mesh.tri(at(a0, r0, h0), at(a1, r1, h1), at(a1, r0, h0), n(a0), n(a1), n(a1), named);
        if (r1 > 1e-4) this.mesh.tri(at(a0, r0, h0), at(a0, r1, h1), at(a1, r1, h1), n(a0), n(a0), n(a1), named);
      }
    }
  }
  bar(a: Vec3, b: Vec3, r: number, one: Look, sides = 5): void {
    this.mesh.bar(this.p(a), this.p(b), r, { map: FINE_STROKES, ...this.own(one) }, sides);
  }
  wire(points: readonly Vec3[], r: number, one: Look, sides = 4): void {
    const named: Look = { ...one, id: one.id ?? this.mesh.freshId() };
    for (let i = 0; i < points.length - 1; i++) this.bar(points[i]!, points[i + 1]!, r, named, sides);
  }
  /** A flat band along points of the frame's own x and y, facing +z. */
  band(points: readonly Flat[], wide: number, one: Look, z = 0.012, closed = false): void {
    const named = this.own(one);
    const count = points.length;
    const way = (i: number): Flat | null => {
      const [a, b] = [points[closed ? (i + count) % count : i], points[closed ? (i + 1) % count : i + 1]];
      if (!a || !b) return null;
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    };
    const edge = points.map(([x, y], i): readonly [Vec3, Vec3] => {
      const [before, after] = [way(i - 1) ?? way(i)!, way(i) ?? way(i - 1)!];
      const [tx, ty] = [before[0] + after[0], before[1] + after[1]];
      const long = Math.hypot(tx, ty) || 1;
      const miter = Math.min(2.2, 1 / Math.max(0.3, (tx * after[0] + ty * after[1]) / long));
      const [nx, ny] = [(-ty / long) * wide * 0.5 * miter, (tx / long) * wide * 0.5 * miter];
      return [this.p([x + nx, y + ny, z]), this.p([x - nx, y - ny, z])];
    });
    for (let i = 0; i < (closed ? count : count - 1); i++) {
      const [[al, ar], [bl, br]] = [edge[i]!, edge[(i + 1) % count]!];
      this.mesh.quad(ar, br, bl, al, named);
    }
  }
  /** A rectangle in the frame's x and y, facing +z, with rectangular holes. */
  plate(x0: number, x1: number, y0: number, y1: number, holes: readonly Hole[], one: Look, z = 0): void {
    const named = this.own(one);
    const rect = (a: number, b: number, c: number, d: number): void => {
      if (b - a > 1e-3 && d - c > 1e-3) this.mesh.quad(this.p([a, c, z]), this.p([b, c, z]), this.p([b, d, z]), this.p([a, d, z]), named);
    };
    const xs = [...new Set([x0, x1, ...holes.flatMap((hole) => [hole.x0, hole.x1])])].filter((x) => x >= x0 && x <= x1).sort((a, b) => a - b);
    for (let i = 0; i < xs.length - 1; i++) {
      const [a, b] = [xs[i]!, xs[i + 1]!];
      let from = y0;
      for (const hole of holes.filter((one_) => one_.x0 < b - 1e-6 && one_.x1 > a + 1e-6).sort((p, q) => p.y0 - q.y0)) {
        rect(a, b, from, hole.y0);
        from = hole.y1;
      }
      rect(a, b, from, y1);
    }
  }
}
export interface Hole {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** A spiral as points of a plane: from `r0` outside to nothing much, `turns` times round. */
export const curl = (x: number, y: number, r0: number, turns: number, start: number, way: 1 | -1 = 1, steps = 14, end = 0.16): Flat[] =>
  Array.from({ length: steps + 1 }, (_, i): Flat => {
    const k = i / steps;
    const [r, a] = [r0 * (1 - (1 - end) * k), start + way * k * turns * Math.PI * 2];
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });

/** The angular pattern of the train's lacquer, over a field `w` wide and `h` high around the middle of the frame. */
export function deco(b: Brush, w: number, h: number, gilt: Look, kind = 0, wide = Math.min(0.07, h * 0.09)): void {
  const [x, y] = [w / 2, h / 2];
  const line = (points: readonly Flat[], closed = false): void => b.band(points, wide, gilt, 0.014, closed);
  if (kind === 0) {
    // Triangles that stand and hang by turns, each with a smaller one inside.
    const n = Math.max(2, Math.round(w / (h * 1.15)));
    const step = w / n;
    line(Array.from({ length: n + 1 }, (_, i): Flat => [-x + i * step, i % 2 ? y - wide / 2 : -y + wide / 2]));
    for (let i = 0; i < n - 1; i++) {
      const [mid, s] = [-x + (i + 1) * step, i % 2 ? 1 : -1];
      const [base, tip, half] = [y * 0.78 * s, -y * 0.12 * s, step * 0.46];
      line([[mid - half, base], [mid + half, base], [mid, tip]], true);
    }
  } else if (kind === 1) {
    // A framed lozenge between two corners.
    const m = Math.min(x, y);
    line([[-x + wide, -y + wide], [x - wide, -y + wide], [x - wide, y - wide], [-x + wide, y - wide]], true);
    line([[-m * 0.72, 0], [0, -y * 0.72], [m * 0.72, 0], [0, y * 0.72]], true);
    line([[-m * 0.34, 0], [0, -y * 0.34], [m * 0.34, 0], [0, y * 0.34]], true);
    if (x > y * 1.1) for (const s of [-1, 1]) {
      line([[s * (x - wide * 2.4), -y * 0.62], [s * (m * 0.98 + (x - m) * 0.1), 0], [s * (x - wide * 2.4), y * 0.62]]);
      if (x > y * 1.7) line([[s * (x - wide * 2.4), -y * 0.2], [s * (m * 1.45), 0], [s * (x - wide * 2.4), y * 0.2]]);
    }
  } else {
    // A stepped key that runs along.
    const n = Math.max(1, Math.round(w / (h * 2.2)));
    const step = w / n;
    for (let i = 0; i < n; i++) {
      const o = -x + i * step;
      line([[o + step * 0.04, -y * 0.8], [o + step * 0.04, y * 0.8], [o + step * 0.72, y * 0.8], [o + step * 0.72, -y * 0.25], [o + step * 0.34, -y * 0.25], [o + step * 0.34, y * 0.25]]);
      line([[o + step * 0.2, -y * 0.8], [o + step * 0.96, -y * 0.8], [o + step * 0.96, y * 0.8]]);
    }
  }
}
