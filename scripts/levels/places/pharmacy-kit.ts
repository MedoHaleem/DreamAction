import * as THREE from "three";
import type { Halo, Sign } from "../../../src/ui/campaign/town/kit";
import { FINE_STROKES, hex, type Look, PaintMesh, random, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim, type Glim, type Shade } from "../mood";
import type { Tube } from "./pharmacy-paint";

/** The pharmacy's colours, and what all its rooms are fitted with: shelves and their stock, tubes, pipes, trusses, doors. */

export type Range = readonly [number, number];

export const INK = {
  steel: "#6f9a8a", steelPale: "#a4c9ba", steelDark: "#38554b", board: "#5a8274", back: "#213a32", deep: "#142821",
  wall: "#83a798", wallPale: "#b2d0c3", tile: "#bcd5ca", trim: "#426558", ink: "#1b342c", paper: "#dcebdf", grey: "#7d8783", greyDark: "#525d5a",
  tube: "#c9f3e2", glass: "#3f6e60", brown: "#7a4a26", brownPale: "#a86c38", cream: "#d8d6b8", rust: "#7c5a41",
  ice: "#9cc9d3", icePale: "#d3ebef", iceDark: "#3f6d7a", iceDeep: "#1d4553", iceTube: "#d2f3fa", bottle: "#46b4d2", bottlePale: "#a6e4f2",
} as const;
export const TINT = Object.fromEntries(Object.entries(INK).map(([name, value]) => [name, hex(value)])) as Record<keyof typeof INK, Rgb>;
/** Medicine boxes: nearly all of them pale and grey, as if nobody had ever read what is on them. */
const BOX = ["#b9cdc0", "#a4baae", "#c9d8cd", "#8ea99c", "#d6e2d6", "#7f9a8e", "#b2c9c0", "#c2cfc0", "#9db5a8", "#6d9a86"].map(hex);
const LABEL = ["#6f8d80", "#86a497", "#5d8f7b", "#93a89c", "#47806b"].map(hex);
const COLD_BOX = ["#a8cdd8", "#8ab6c6", "#c4e0e6", "#6f9fb3", "#dcedf0"].map(hex);

export const fine = (color: Rgb, more: Partial<Look> = {}): Look => ({ color, map: FINE_STROKES, ...more });
export const shaded = (color: Rgb, k: number): Rgb => [color[0] * k, color[1] * k, color[2] * k];

/** A wall's own directions: `u` along it, to the right of whoever faces it, `y` up and `o` out of it. */
export interface Frame {
  heading: number;
  at(u: number, y: number, o: number): Vec3;
}
export function frame(x: number, z: number, heading: number, y = 0): Frame {
  const [c, s] = [Math.cos(heading), Math.sin(heading)];
  return { heading, at: (u, up, o) => [x + u * c + o * s, y + up, z - u * s + o * c] };
}
/** For things that are put in place later. */
export const OWN = frame(0, 0, 0);

export interface Stock {
  /** What is on the shelf. */
  kind?: "boxes" | "bottles" | "jars" | "mixed" | "cold" | "big";
  /** Share of the shelf that is full. */
  full?: number;
}
export interface ShelfOf extends Stock {
  /** From where to where it runs, how high it is and how deep. */
  u: Range;
  y: Range;
  deep: number;
  /** Between two boards. */
  pitch?: number;
  /** Between two posts. */
  bay?: number;
  back?: boolean;
  /** Boxes that stand on its top. */
  top?: boolean;
  cold?: boolean;
  /** Sides that are closed by a panel. */
  ends?: boolean;
  /** Feet under it. */
  feet?: number;
}

/** Builds into one mesh, and keeps in mind what else a place needs: lamps, shades, letters, rings of light. */
export class Fitter {
  readonly lamps: Glim[] = [];
  readonly shades: Shade[] = [];
  readonly signs: Sign[] = [];
  readonly halos: Halo[] = [];
  readonly tubes: Tube[] = [];
  readonly next: () => number;

  constructor(readonly mesh: PaintMesh = new PaintMesh(), seed = 7) {
    this.next = random(seed);
  }

  pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.next() * list.length)]!;
  }
  between(a: number, b: number): number {
    return a + (b - a) * this.next();
  }

  /** A block told in a wall's own directions. `skip` lists faces that nobody sees: f front, k back, l and r, t top, u underneath. */
  slab({ at }: Frame, [u0, u1]: Range, [y0, y1]: Range, [o0, o1]: Range, look: Look, skip = ""): void {
    const { mesh } = this;
    const own: Look = { ...look, id: look.id ?? mesh.freshId() };
    if (!skip.includes("f")) mesh.quad(at(u0, y0, o1), at(u1, y0, o1), at(u1, y1, o1), at(u0, y1, o1), own);
    if (!skip.includes("k")) mesh.quad(at(u1, y0, o0), at(u0, y0, o0), at(u0, y1, o0), at(u1, y1, o0), own);
    if (!skip.includes("r")) mesh.quad(at(u1, y0, o1), at(u1, y0, o0), at(u1, y1, o0), at(u1, y1, o1), own);
    if (!skip.includes("l")) mesh.quad(at(u0, y0, o0), at(u0, y0, o1), at(u0, y1, o1), at(u0, y1, o0), own);
    if (!skip.includes("t")) mesh.quad(at(u0, y1, o1), at(u1, y1, o1), at(u1, y1, o0), at(u0, y1, o0), own);
    if (!skip.includes("u")) mesh.quad(at(u0, y0, o0), at(u1, y0, o0), at(u1, y0, o1), at(u0, y0, o1), own);
  }
  /** A flat piece on a wall. */
  panel({ at }: Frame, [u0, u1]: Range, [y0, y1]: Range, o: number, look: Look): void {
    this.mesh.quad(at(u0, y0, o), at(u1, y0, o), at(u1, y1, o), at(u0, y1, o), look);
  }
  /** Four bars around an opening. */
  border(f: Frame, [u0, u1]: Range, [y0, y1]: Range, o: Range, wide: number, look: Look, sill = true): void {
    const own: Look = { ...look, id: look.id ?? this.mesh.freshId() };
    this.slab(f, [u0 - wide, u0], [y0, y1], o, own);
    this.slab(f, [u1, u1 + wide], [y0, y1], o, own);
    this.slab(f, [u0 - wide, u1 + wide], [y1, y1 + wide], o, own);
    if (sill) this.slab(f, [u0 - wide, u1 + wide], [y0 - wide, y0], o, own);
  }
  sign({ at }: Frame, u: number, y: number, o: number, w: number, h: number, text: string, paper: string, ink: string, glow = 0): void {
    this.signs.push({ text, corners: [at(u - w / 2, y, o), at(u + w / 2, y, o), at(u + w / 2, y + h, o), at(u - w / 2, y + h, o)], paper, ink, glow });
  }
  /** A box that lies about, turned any way. */
  tumbled([x, y, z]: Vec3, [w, h, d]: Vec3, [ax, ay, az]: Vec3, look: Look = fine(this.pick(BOX)), label = true): void {
    const place = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(ax, ay, az, "YXZ")).setPosition(x, y, z);
    const f: Frame = { heading: 0, at: (u, up, o) => new THREE.Vector3(u, up, o).applyMatrix4(place).toArray() };
    this.slab(f, [-w / 2, w / 2], [-h / 2, h / 2], [-d / 2, d / 2], look);
    if (label) this.panel(f, [-w * 0.36, w * 0.36], [-h * 0.1, h * 0.24], d / 2 + 0.004, fine(this.pick(LABEL)));
  }

  // ---------- Shelves ----------

  box(f: Frame, u: Range, y: number, high: number, o: Range, color = this.pick(BOX), more: Partial<Look> = {}): void {
    this.slab(f, u, [y, y + high], o, fine(color, more), "ku");
    const [wide, at] = [u[1] - u[0], (u[0] + u[1]) / 2];
    const n = this.next();
    if (n < 0.62) this.panel(f, [u[0] + wide * 0.12, u[1] - wide * 0.12], [y + high * 0.52, y + high * 0.76], o[1] + 0.004, fine(this.pick(LABEL), more));
    else if (n < 0.8) this.panel(f, [at - wide * 0.2, at + wide * 0.2], [y + high * 0.2, y + high * 0.8], o[1] + 0.004, fine(shaded(color, 1.35), more));
  }
  bottle([x, y, z]: Vec3, r: number, high: number, color: Rgb, cap: Rgb, more: Partial<Look> = {}): void {
    this.mesh.lathe(x, y, z, [[r, 0], [r, high * 0.62], [r * 0.42, high * 0.78], [r * 0.42, high * 0.84]], fine(color, more), 6);
    this.mesh.lathe(x, y + high * 0.84, z, [[r * 0.55, 0], [r * 0.55, high * 0.16], [0, high * 0.16]], fine(cap, more), 6);
  }
  /** Fills one board. */
  stock(f: Frame, [u0, u1]: Range, y: number, room: number, deep: number, { kind = "boxes", full = 0.9 }: Stock = {}): void {
    let u = u0 + 0.03;
    while (u < u1 - 0.12) {
      if (this.next() > full) {
        u += this.between(0.15, 0.5);
        continue;
      }
      const cold = kind === "cold";
      const bottles = kind === "bottles" || (cold && this.next() < 0.8) || (kind === "mixed" && this.next() < 0.3);
      if (bottles) {
        const count = 2 + Math.floor(this.next() * 4);
        const r = this.between(0.055, 0.085);
        const high = Math.min(room * 0.86, this.between(0.24, 0.36));
        for (let i = 0; i < count && u < u1 - r * 2; i++, u += r * 2.25) {
          const at = f.at(u + r, y, deep - r - 0.04 - this.next() * 0.03);
          if (cold) this.bottle(at, r, high, this.next() < 0.3 ? TINT.bottlePale : TINT.bottle, TINT.icePale, { glow: 0.55 + this.next() * 0.55 });
          else this.bottle(at, r, high, this.next() < 0.25 ? TINT.brownPale : TINT.brown, TINT.paper);
        }
        u += 0.05;
        continue;
      }
      if (kind === "jars") {
        const r = this.between(0.1, 0.14);
        this.mesh.lathe(...f.at(u + r, y, deep - r - 0.05), [[r * 0.9, 0], [r, 0.05], [r, room * 0.5], [r * 0.7, room * 0.58], [r * 0.75, room * 0.7], [0, room * 0.74]], fine(this.pick([TINT.tile, TINT.wallPale, TINT.cream])), 8);
        u += r * 2 + 0.05;
        continue;
      }
      const big = kind === "big" ? 1.7 : 1;
      const wide = Math.min(u1 - 0.02 - u, this.between(0.13, 0.36) * big);
      if (wide < 0.1) break;
      const high = room * this.between(0.42, 0.9);
      const front = deep - 0.03 - this.next() * 0.07;
      const color = this.pick(cold ? COLD_BOX : BOX);
      // Flat ones lie in heaps, the others stand; some lean on their neighbour.
      if (wide > 0.24 * big && this.next() < 0.36) {
        const n = 2 + Math.floor(this.next() * 2);
        for (let i = 0; i < n; i++) this.box(f, [u + this.next() * 0.03, u + wide - this.next() * 0.03], y + (i * high) / n, high / n - 0.006, [front - 0.24, front - this.next() * 0.03], color);
      } else this.box(f, [u, u + wide], y, high, [front - 0.24, front], color);
      u += wide + (this.next() < 0.15 ? 0.09 : 0.012);
    }
  }
  /** A run of shelves with its back at 0 and its front at `deep`. */
  shelf(f: Frame, { u: [u0, u1], y: [y0, y1], deep, pitch = 0.56, bay = 1.5, back = true, top = false, cold = false, ends = true, feet = 0, kind = cold ? "cold" : "mixed", full }: ShelfOf): void {
    const { mesh } = this;
    const steel: Look = { color: cold ? TINT.ice : TINT.steel, id: mesh.freshId(), map: FINE_STROKES };
    const board: Look = { color: cold ? TINT.iceDark : TINT.board, id: mesh.freshId(), map: FINE_STROKES };
    const lip: Look = { color: cold ? TINT.icePale : TINT.steelPale, id: mesh.freshId(), map: FINE_STROKES };
    if (back) this.panel(f, [u0, u1], [y0, y1], 0.01, { color: cold ? TINT.iceDeep : TINT.back, skin: Skin.plaster, id: mesh.freshId() });
    const bays = Math.max(1, Math.round((u1 - u0) / bay));
    const step = (u1 - u0) / bays;
    for (let i = 0; i <= bays; i++) {
      const at = u0 + i * step;
      const edge = i === 0 ? [at, at + 0.07] : i === bays ? [at - 0.07, at] : [at - 0.035, at + 0.035];
      if (ends || (i > 0 && i < bays)) this.slab(f, edge as unknown as Range, [y0 - feet, y1], [deep - 0.09, deep], steel, "k");
      // A panel divides it from its neighbour.
      if (i > 0 && i < bays) this.slab(f, [at - 0.012, at + 0.012], [y0, y1], [0, deep - 0.09], board, "fkt");
      if (feet > 0) this.slab(f, edge as unknown as Range, [y0 - feet, y0], [0.05, 0.14], steel, "tu");
    }
    if (ends) {
      this.slab(f, [u0, u0 + 0.03], [y0, y1], [0, deep - 0.09], steel, "f");
      this.slab(f, [u1 - 0.03, u1], [y0, y1], [0, deep - 0.09], steel, "f");
    }
    const rows = Math.max(1, Math.round((y1 - y0) / pitch));
    const rise = (y1 - y0) / rows;
    for (let row = 0; row <= rows; row++) {
      const y = y0 + row * rise;
      this.slab(f, [u0, u1], [y - 0.035, y], [0, deep - 0.02], board, "kf");
      this.slab(f, [u0, u1], [y - 0.05, y + 0.012], [deep - 0.03, deep - 0.012], lip, "k");
      if (row === rows && !top) break;
      for (let i = 0; i < bays; i++) this.stock(f, [u0 + i * step + 0.05, u0 + (i + 1) * step - 0.05], y, row === rows ? 0.5 : rise - 0.06, deep, { kind: row === rows ? "big" : kind, ...(full !== undefined && { full }) });
    }
  }

  // ---------- Light ----------

  /** Two tubes in their tin under the ceiling, along z or along x. They light what is below them. */
  tube(x: number, y: number, z: number, long: number, { across = false, power = 0.85, radius = 8, cold = false, lit = true, lamp = true, hang = 0.5 }: { across?: boolean; power?: number; radius?: number; cold?: boolean; lit?: boolean; lamp?: boolean; hang?: number } = {}): void {
    const f = frame(x, z, across ? 0 : Math.PI / 2, y);
    const color = cold ? TINT.iceTube : TINT.tube;
    this.slab(f, [-long / 2, long / 2], [0.06, 0.13], [-0.17, 0.17], fine(cold ? TINT.ice : TINT.steel));
    this.slab(f, [-long / 2, long / 2], [0.13, 0.2], [-0.07, 0.07], fine(TINT.steelDark), "u");
    if (lit) for (const o of [-0.09, 0.09]) this.slab(f, [-long / 2 + 0.05, long / 2 - 0.05], [-0.02, 0.06], [o - 0.045, o + 0.045], fine(color, { glow: 3.6 }), "t");
    if (hang > 0) for (const u of [-long * 0.36, long * 0.36]) this.mesh.bar(f.at(u, 0.2, 0), f.at(u, 0.2 + hang, 0), 0.012, fine(TINT.steelDark), 3);
    this.tubes.push({ x, z, hw: across ? long / 2 : 0.2, hd: across ? 0.2 : long / 2, color: shaded(color, lit ? 1 : 0.25) });
    if (lamp && lit) this.lamps.push(glim(x, y - 0.2, z, cold ? "#a6dceb" : "#b6ecd4", power, radius));
  }
  /** A bulb in a tin shade on a cable. */
  pendant(x: number, y: number, z: number, cable: number, color = "#c8f4dd", power = 0.5, radius = 6): void {
    const { mesh } = this;
    mesh.bar([x, y + 0.36, z], [x, y + 0.36 + cable, z], 0.014, fine(TINT.ink), 3);
    mesh.lathe(x, y, z, [[0.24, 0.02], [0.2, 0.06], [0.09, 0.2], [0.05, 0.36], [0, 0.38]], fine(TINT.steelDark), 9);
    mesh.lathe(x, y - 0.12, z, [[0, 0], [0.06, 0.02], [0.085, 0.09], [0.05, 0.17]], fine(hex(color), { glow: 3 }), 7);
    this.lamps.push(glim(x, y - 0.15, z, color, power, radius));
    this.halos.push({ at: [x, y - 0.1, z], size: 0.27, color: shaded(hex(color), 0.35) });
    this.tubes.push({ x, z, hw: 0.12, hd: 0.12, color: hex(color) });
  }

  // ---------- Overhead ----------

  /** A lattice girder between two points at one height. */
  truss(a: Vec3, b: Vec3, high = 0.5, color: Rgb = TINT.steelDark): void {
    const look = fine(color, { id: this.mesh.freshId() });
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const f = frame((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, Math.atan2(-(b[2] - a[2]), b[0] - a[0]), a[1]);
    const u: Range = [-long / 2, long / 2];
    this.slab(f, u, [0, 0.07], [-0.07, 0.07], look);
    this.slab(f, u, [high - 0.07, high], [-0.07, 0.07], look);
    const n = Math.max(2, Math.round(long / (high * 1.7)));
    for (let i = 0; i < n; i++) {
      const [p, q] = [u[0] + (i * long) / n, u[0] + ((i + 1) * long) / n];
      this.mesh.bar(f.at(p, 0.05, 0), f.at((p + q) / 2, high - 0.05, 0), 0.026, look, 4);
      this.mesh.bar(f.at((p + q) / 2, high - 0.05, 0), f.at(q, 0.05, 0), 0.026, look, 4);
    }
  }
  /** Pipes with collars at their bends. */
  pipe(points: readonly Vec3[], r: number, color: Rgb, collars = true): void {
    const look = fine(color, { id: this.mesh.freshId() });
    this.mesh.wire(points, r, look, 7);
    if (!collars) return;
    for (const p of points.slice(1, -1)) this.mesh.lathe(p[0], p[1] - r * 1.35, p[2], [[r * 0.8, 0], [r * 1.35, r * 0.4], [r * 1.35, r * 2.3], [0, r * 2.7]], look, 7);
  }

  // ---------- Walls ----------

  /** A plastered wall over a dado of tiles, with a rail between them and a skirting. */
  wall(f: Frame, [u0, u1]: Range, [y0, y1]: Range, { dado = 1.5, tile = TINT.tile, paint = TINT.wall, line = TINT.trim }: { dado?: number; tile?: Rgb; paint?: Rgb; line?: Rgb } = {}): void {
    const { mesh } = this;
    const [low, high] = [Math.max(y0, 0), Math.min(y1, dado)];
    if (high > low) {
      const looks = [0, 1].map((i): Look => ({ color: shaded(tile, i ? 0.92 : 0.8), id: mesh.freshId(), skin: Skin.stone, map: FINE_STROKES }));
      const [cols, rows] = [Math.max(1, Math.round((u1 - u0) / 0.42)), Math.max(1, Math.round((high - low) / 0.3))];
      const [w, h] = [(u1 - u0) / cols, (high - low) / rows];
      this.panel(f, [u0, u1], [low, high], 0, { color: shaded(line, 0.9), id: mesh.freshId() });
      for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) this.panel(f, [u0 + i * w + 0.012, u0 + (i + 1) * w - 0.012], [low + k * h + 0.012, low + (k + 1) * h - 0.012], 0.012, looks[(i + k) % 2]!);
      this.slab(f, [u0, u1], [0, 0.12], [0, 0.05], fine(line), "ku");
    }
    if (y1 > dado) this.panel(f, [u0, u1], [Math.max(y0, dado), y1], 0, { color: paint, skin: Skin.plaster, id: mesh.freshId() });
    if (y0 < dado && y1 > dado) this.slab(f, [u0, u1], [dado - 0.05, dado + 0.05], [0, 0.06], fine(line), "k");
  }
  /** What keeps lamplight in. */
  shade([x0, x1]: Range, [z0, z1]: Range): void {
    this.shades.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2 });
  }
}
