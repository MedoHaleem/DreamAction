import type { Frame } from "../../../src/levels/places/street-plan";
import { blend, FINE_STROKES, hex, LONG_STROKES, type Look, PaintMesh, random, scale, Skin, type SkinId, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim } from "../mood";
import { inPlace, mover, type Set_, sceneOf, settle, type sketchOf } from "./street-kit";

/**
 * What walls, rooms and yards are built with: everything is told in the metres of one frame, `side` to the left and `forth`
 * ahead, and comes into the level as a whole. Walls have real openings, and both of their faces are painted.
 */

export const tone = (color: string, k = 1): Look => ({ color: scale(hex(color), k), map: FINE_STROKES });
export const long = (color: string, k = 1): Look => ({ color: scale(hex(color), k), map: LONG_STROKES });
export const skin = (color: string, kind: SkinId, k = 1): Look => ({ color: scale(hex(color), k), skin: kind });
export const stone = (color: string, k = 1): Look => ({ ...skin(color, Skin.stone, k), map: FINE_STROKES });
export const shine = (color: string, glow: number): Look => ({ color: hex(color), glow, map: FINE_STROKES });

/** From, to, low, high: an opening in a wall, by the metres along it. */
export type Hole = readonly [from: number, to: number, low: number, high: number];
export interface WallLook {
  body: Look;
  /** A painted strip up to so many metres above its foot, and a line on top of that. */
  dado?: readonly [look: Look, high: number];
  /** What lies on its top. */
  cap?: Look;
  /** No lamp shines through it. Only for walls between two rooms: close to it the light is patchy. */
  dark?: boolean;
  /** What the inside of its openings is made of. */
  jamb?: Look;
}
export type Along = "forth" | "side";

export class Room {
  readonly mesh = new PaintMesh();
  constructor(readonly set: Set_, readonly frame: Frame) {}

  /** A place of the frame in the metres of the level. */
  spot(side: number, y: number, forth: number): Vec3 {
    return mover(inPlace(this.frame, 0, 0)).at([side, y, forth]);
  }
  lamp(side: number, y: number, forth: number, color: string, power: number, radius: number, halo = 0): void {
    const at = this.spot(side, y, forth);
    this.set.lamps.push(glim(...at, color, power, radius));
    if (halo > 0) this.set.halos.push({ at, size: halo, color: hex(color) });
  }
  box(side: number, y: number, forth: number, w: number, h: number, d: number, look: Look, skip = "b"): void {
    this.mesh.box(side, y, forth, w, h, d, look, skip);
  }
  /** Turned about its own middle. */
  turned(side: number, y: number, forth: number, w: number, h: number, d: number, heading: number, look: Look): void {
    this.mesh.turnedBox(side, y, forth, w, h, d, heading, look);
  }
  /** A model of its own, put somewhere in the frame. */
  put(model: PaintMesh, side: number, y: number, forth: number, turn = 0, size: number | Vec3 = 1): void {
    const { at, way } = mover({ x: side, y, z: forth, heading: turn, size });
    const [ids, d] = [new Map<number, number>(), model.data];
    for (let i = 0; i < d.length; i += 14) {
      const own = d[i + 9]!;
      if (!ids.has(own)) ids.set(own, this.mesh.freshId());
      const map = d[i + 10]!;
      this.mesh.data.push(...at([d[i]!, d[i + 1]!, d[i + 2]!]), ...way([d[i + 3]!, d[i + 4]!, d[i + 5]!]), d[i + 6]!, d[i + 7]!, d[i + 8]!, ids.get(own)!, map > 0 && map < 200 ? FINE_STROKES : map, d[i + 11]!, d[i + 12]!, d[i + 13]!);
    }
  }

  /** A wall whose middle line lies at `at`, from one place along it to another, with openings; `thick` metres through. */
  wall(along: Along, at: number, [from, to]: readonly [number, number], [low, high]: readonly [number, number], look: WallLook, holes: readonly Hole[] = [], thick = 0.3): void {
    const slab = (a: number, b: number, y0: number, y1: number, one: Look, more = 0, skip = ""): void => {
      if (b - a < 0.02 || y1 - y0 < 0.02) return;
      const [middle, wide] = [(a + b) / 2, b - a];
      if (along === "side") this.mesh.box(middle, y0, at, wide, y1 - y0, thick + more, one, skip);
      else this.mesh.box(at, y0, middle, thick + more, y1 - y0, wide, one, skip);
    };
    const cuts = [...new Set([from, to, ...holes.flatMap(([a, b]) => [a, b])].filter((v) => v >= from && v <= to))].sort((a, b) => a - b);
    const body: Look = { ...look.body, id: this.mesh.freshId() };
    for (let i = 1; i < cuts.length; i++) {
      const [a, b] = [cuts[i - 1]!, cuts[i]!];
      const here = holes.filter(([p, q]) => p <= a + 1e-6 && q >= b - 1e-6).sort((p, q) => p[2] - q[2]);
      let y = low;
      for (const [, , lo, hi] of [...here, [a, b, high, high] as const]) {
        slab(a, b, y, Math.min(lo, high), body, 0, y === low ? "b" : "");
        if (look.dado && lo > low) {
          const [strip, up] = look.dado;
          const top = Math.min(lo, low + up);
          if (y < top) slab(a, b, y, top, { ...strip, id: strip.id ?? this.mesh.freshId() }, 0.03, along === "side" ? "btew" : "btns");
        }
        y = Math.max(y, hi);
      }
    }
    if (look.dado) for (let i = 1; i < cuts.length; i++) {
      const [a, b] = [cuts[i - 1]!, cuts[i]!];
      const y = low + look.dado[1];
      if (!holes.some(([p, q, lo, hi]) => p <= a + 1e-6 && q >= b - 1e-6 && lo < y + 0.06 && hi > y)) slab(a, b, y, y + 0.07, look.cap ?? stone("#98a094"), 0.06);
    }
    // Lamps do not shine through what parts two rooms.
    if (look.dark) for (let i = 1; i < cuts.length; i++) {
      const [a, b] = [cuts[i - 1]!, cuts[i]!];
      if (holes.some(([p, q, lo, hi]) => p <= a + 1e-6 && q >= b - 1e-6 && lo < low + 1.7 && hi > low + 1.7)) continue;
      const count = Math.max(1, Math.round((b - a) / 0.7));
      for (let k = 0; k < count; k++) {
        const u = a + ((k + 0.5) * (b - a)) / count;
        const [x, , z] = along === "side" ? this.spot(u, 0, at) : this.spot(at, 0, u);
        this.set.shades.push({ x, z, hw: 0.3, hd: 0.3, low, high });
      }
    }
    if (look.cap) for (let i = 1; i < cuts.length; i++) {
      const [a, b] = [cuts[i - 1]!, cuts[i]!];
      if (!holes.some(([p, q, , hi]) => p <= a + 1e-6 && q >= b - 1e-6 && hi >= high)) slab(a - (i === 1 ? 0.05 : 0), b + (i === cuts.length - 1 ? 0.05 : 0), high, high + 0.13, { ...look.cap, id: this.mesh.freshId() }, 0.14);
    }
    if (look.jamb) for (const [a, b, lo, hi] of holes) {
      slab(a - 0.12, a + 0.02, Math.max(low, lo), Math.min(high, hi) + 0.1, look.jamb, 0.12);
      slab(b - 0.02, b + 0.12, Math.max(low, lo), Math.min(high, hi) + 0.1, look.jamb, 0.12);
      if (hi < high) slab(a - 0.12, b + 0.12, hi, hi + 0.16, look.jamb, 0.14);
      if (lo > low) slab(a - 0.18, b + 0.18, lo - 0.1, lo, look.jamb, 0.3);
    }
  }
  /** A window in an opening of a wall: a pane that is dark or shines, and its bars. */
  window(along: Along, at: number, [a, b, low, high]: Hole, pane: Look, frame: Look, across = 2, up = 3): void {
    const bar = (u: number, y: number, w: number, h: number, look: Look, thick: number): void => (along === "side" ? this.mesh.box(u, y, at, w, h, thick, look, "") : this.mesh.box(at, y, u, thick, h, w, look, ""));
    bar((a + b) / 2, low, b - a, high - low, { ...pane, id: this.mesh.freshId() }, 0.04);
    const named: Look = { ...frame, id: this.mesh.freshId() };
    for (let i = 0; i <= across; i++) bar(a + ((b - a) * i) / across, low, i % across ? 0.05 : 0.1, high - low, named, 0.1);
    for (let i = 0; i <= up; i++) bar((a + b) / 2, low + ((high - low) * i) / up - 0.03, b - a, 0.06, named, 0.09);
  }

  /** Ground laid out of boards, tiles or slabs: every piece has a tone of its own. `y` may lean: its height at the near and at the far end. */
  floor([s0, s1]: readonly [number, number], [f0, f1]: readonly [number, number], y: number | readonly [number, number], size: readonly [across: number, along: number], looks: readonly Look[], seed: number, { bond = true, gap = 0.014, vary = 0.24, under = 0.42, holes = [] as readonly (readonly [s0: number, s1: number, f0: number, f1: number])[] } = {}): void {
    const next = random(seed);
    const high = (forth: number): number => (typeof y === "number" ? y : y[0] + ((y[1] - y[0]) * (forth - f0)) / (f1 - f0));
    const quad = (a: number, b: number, p: number, q: number, lift: number, look: Look): void => this.mesh.quad([a, high(q) + lift, q], [b, high(q) + lift, q], [b, high(p) + lift, p], [a, high(p) + lift, p], look, [0, 1, 0]);
    if (holes.length === 0) quad(s0, s1, f0, f1, 0, { ...looks[0]!, color: scale(looks[0]!.color, under) });
    const [rows, columns] = [Math.max(1, Math.round((f1 - f0) / size[1])), Math.max(1, Math.round((s1 - s0) / size[0]))];
    const [d, w] = [(f1 - f0) / rows, (s1 - s0) / columns];
    for (let k = 0; k < rows; k++) {
      const shift = bond && k % 2 ? 0.5 : 0;
      for (let i = 0; i < columns + (shift ? 1 : 0); i++) {
        const [a, b] = [Math.max(s0, s0 + (i - shift) * w) + gap, Math.min(s1, s0 + (i + 1 - shift) * w) - gap];
        const [p, q] = [f0 + k * d + gap, f0 + (k + 1) * d - gap];
        if (b - a < 0.04 || holes.some(([h0, h1, g0, g1]) => (a + b) / 2 > h0 && (a + b) / 2 < h1 && (p + q) / 2 > g0 && (p + q) / 2 < g1)) continue;
        const look = looks[Math.floor(next() * looks.length)]!;
        quad(a, b, p, q, 0.006, { ...look, color: scale(look.color, 1 - vary / 2 + next() * vary), id: 1 + ((i * 37 + k * 89 + seed) % 253) });
      }
    }
  }
  /** Boards that run along `forth`. */
  boards(sides: readonly [number, number], forths: readonly [number, number], y: number | readonly [number, number], color: string, seed: number, more: Parameters<Room["floor"]>[6] = {}): void {
    this.floor(sides, forths, y, [0.24, 2.6], [long(color), long(color, 0.86), long(color, 1.12)], seed, { gap: 0.008, ...more });
  }
  /** Steps along a slope of the rules, `forth` from low to high or the other way, or across when `side` is asked for. */
  steps(sides: readonly [number, number], [f0, f1]: readonly [number, number], [y0, y1]: readonly [number, number], tread: Look, face: Look, along: Along = "forth", base?: number): void {
    const count = Math.max(1, Math.round(Math.abs(y1 - y0) / 0.115));
    const foot = base ?? Math.min(y0, y1) - 0.12;
    for (let i = 0; i < count; i++) {
      const [a, b, y] = [f0 + ((f1 - f0) * i) / count, f0 + ((f1 - f0) * (i + 1)) / count, y0 + ((y1 - y0) * (i + 0.5)) / count];
      const [w, middle, d] = [sides[1] - sides[0], (sides[0] + sides[1]) / 2, Math.abs(b - a)];
      const top: Look = { ...tread, color: scale(tread.color, 0.88 + ((i * 7) % 4) * 0.07) };
      if (along === "forth") {
        this.mesh.box(middle, foot, (a + b) / 2, w, y - foot - 0.03, d, face, "bt");
        this.mesh.box(middle, y - 0.03, (a + b) / 2, w + 0.05, 0.03, d + 0.04, top, "b");
      } else {
        this.mesh.box((a + b) / 2, foot, middle, d, y - foot - 0.03, w, face, "bt");
        this.mesh.box((a + b) / 2, y - 0.03, middle, d + 0.04, 0.03, w + 0.05, top, "b");
      }
    }
  }
  /** Everything on it comes into the level; with a pencil drawing under it unless `sketch` is null. */
  done(sketch: Parameters<typeof sketchOf>[1] | null = { least: 0.7, area: 0.7 }): void {
    settle(this.set, sceneOf(this.mesh), inPlace(this.frame, 0, 0), undefined, sketch);
  }
}

// ---------- Small things that many places have ----------

export const inkOn = (color: string, k: number): Look => ({ color: blend(hex(color), [0.02, 0.05, 0.08], k), map: FINE_STROKES });
/** A paint pail that has been put down; `paint` stands in it. */
export function pail(paint: string, high = 0.36): PaintMesh {
  const mesh = new PaintMesh();
  mesh.lathe(0, 0, 0, [[0.15, 0], [0.19, high], [0.17, high]], tone("#8fa0a0"), 10);
  mesh.lathe(0, high - 0.05, 0, [[0.17, 0], [0, 0.01]], tone(paint, 1.1), 10);
  mesh.lathe(0, high * 0.35, 0, [[0.185, 0], [0.198, high * 0.3]], tone(paint), 10);
  return mesh;
}
export function jar(color: string, glow: number, high = 0.34, r = 0.1): PaintMesh {
  const mesh = new PaintMesh();
  mesh.lathe(0, 0, 0, [[r, 0], [r * 1.05, high * 0.7], [r * 0.7, high * 0.86]], { ...shine(color, glow), id: mesh.freshId() }, 7);
  mesh.lathe(0, high * 0.84, 0, [[r * 0.78, 0], [r * 0.78, high * 0.16], [0, high * 0.17]], tone("#4a3a2c"), 7);
  return mesh;
}
/** A lamp under a tin shade that hangs from a cable; `y` below the place it is put. */
export function hanging(color: string, cable = 1.4, on = true): PaintMesh {
  const mesh = new PaintMesh();
  mesh.bar([0, 0, 0], [0, -cable, 0], 0.012, tone("#1b2a30"), 3);
  mesh.lathe(0, -cable - 0.2, 0, [[0.34, 0], [0.12, 0.17], [0.05, 0.24]], tone("#3f5f5c"), 12);
  mesh.lathe(0, -cable - 0.27, 0, [[0, 0], [0.09, 0.05], [0.07, 0.13]], on ? shine(color, 2.6) : tone("#7a8a88"), 8);
  return mesh;
}
/** A ladder that leans; `tall` metres of it. */
export function ladder(tall: number, color = "#7a5a3a"): PaintMesh {
  const mesh = new PaintMesh();
  const wood = { ...tone(color), id: mesh.freshId() };
  for (const x of [-0.22, 0.22]) mesh.bar([x, 0, 0], [x * 0.9, tall, -tall * 0.24], 0.03, wood, 5);
  for (let y = 0.3; y < tall - 0.1; y += 0.32) mesh.bar([-0.22, y, -y * 0.24], [0.22, y, -y * 0.24], 0.02, wood, 4);
  return mesh;
}
