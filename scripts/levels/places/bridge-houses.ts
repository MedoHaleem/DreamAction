import { blend, FINE_STROKES, hex, type Look, type PaintMesh, random, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { P } from "./bridge-iron";

/** The two towns at the ends of the Storm Bridge: old river houses that have shut their windows against the weather. */

export interface House {
  /** The middle of its front on the ground. */
  at: Vec3;
  /** Which way the front looks. */
  faces: "+z" | "-x";
  wide: number;
  high: number;
  deep: number;
  tone: Rgb;
  seed: number;
  /** How many of its windows have a light in them, 0 to 1. */
  awake?: number;
  /** A shed has one row of windows and a tin roof. */
  shed?: boolean;
}

const FLOOR = 3.1;
/** Boxes in metres of a front: `u` along it, `y` up from the ground, `out` towards whoever looks at it. */
type Put = (u: number, y: number, out: number, w: number, h: number, d: number, look: Look) => void;

/** One wall with all that is on it. */
function front(put: Put, wide: number, high: number, tone: Rgb, next: () => number, id: () => number, awake: number, main: boolean): void {
  const fine = (color: Rgb, more: Partial<Look> = {}): Look => ({ color, map: FINE_STROKES, id: id(), ...more });
  const [trim, shade, glass] = [fine(scale(tone, 1.75)), fine(scale(tone, 0.55)), fine(hex("#14303a"))];
  const wood = fine(blend(hex(["#2f6a68", "#7a4f38", "#3f5a7a", "#5f6f45"][Math.floor(next() * 4)]!), tone, 0.2));
  const lit = fine(P.window, { glow: 1.15 });
  const floors = Math.max(1, Math.floor((high - 1) / FLOOR));
  const bays = Math.max(2, Math.round((wide - 1) / 2.5));
  const pitch = (wide - 0.9) / bays;
  put(0, 0, 0, wide + 0.16, 0.7, 0.16, { ...trim, color: scale(tone, 0.8), skin: Skin.stone });
  // Quoins up both corners, long and short by turns.
  for (const s of [-1, 1]) for (let y = 0.7, i = 0; y < high - 0.7; y += 0.62, i++) put(s * (wide / 2 - (i % 2 ? 0.2 : 0.3)), y, 0, i % 2 ? 0.44 : 0.64, 0.54, 0.12, trim);
  for (let f = 1; f < floors; f++) put(0, f * FLOOR + 0.02, 0, wide + 0.1, 0.2, 0.2, trim);
  for (let f = 0; f < floors; f++) for (let b = 0; b < bays; b++) {
    const [u, y] = [(b - (bays - 1) / 2) * pitch, f * FLOOR];
    if (f === 0 && main) {
      // Shops and doors, all shut: roller blinds under a board, or two leaves under a fanlight.
      if (b % 3 === 1) {
        put(u, 0, 0, 1.5, 2.8, 0.14, trim);
        put(u, 0, 0.02, 1.14, 2.1, 0.16, wood);
        put(u, 2.2, 0.02, 1.14, 0.42, 0.16, next() < awake * 2 ? lit : glass);
        put(u, 0, 0.05, 0.05, 2.1, 0.17, shade);
      } else {
        put(u, 0, 0, pitch * 0.84, 2.7, 0.1, shade);
        for (let i = 0; i < 8; i++) put(u, 0.12 + i * 0.29, 0.02, pitch * 0.76, 0.2, 0.12 + (i % 2) * 0.03, fine(scale(P.steel, 0.55 + (i % 2) * 0.2)));
        put(u, 2.5, 0, pitch * 0.9, 0.42, 0.34, wood);
      }
      continue;
    }
    const glows = next() < awake;
    const shuts = !glows && next() < 0.45;
    put(u, y + 0.72, 0, 1.3, 1.86, 0.12, trim);
    put(u, y + 0.84, 0.02, 1.02, 1.6, 0.13, glows ? lit : glass);
    if (shuts) {
      for (const s of [-1, 1]) put(u + s * 0.26, y + 0.84, 0.05, 0.48, 1.6, 0.14, wood);
      for (let i = 0; i < 5; i++) put(u, y + 0.98 + i * 0.3, 0.07, 0.94, 0.05, 0.15, shade);
    } else {
      put(u, y + 0.84, 0.05, 0.07, 1.6, 0.14, trim);
      put(u, y + 1.78, 0.05, 1.02, 0.07, 0.14, trim);
      for (const s of [-1, 1]) {
        put(u + s * 0.93, y + 0.8, 0.02, 0.5, 1.68, 0.12, wood);
        for (let i = 0; i < 4; i++) put(u + s * 0.93, y + 0.98 + i * 0.38, 0.03, 0.38, 0.06, 0.15, shade);
      }
    }
    put(u, y + 0.56, 0, 1.56, 0.16, 0.34, trim);
    put(u, y + 2.6, 0, 1.5, 0.18, 0.28, trim);
    // Here and there a balcony, with a rail that the wind has not yet taken.
    if (main && f > 0 && next() < 0.34) {
      put(u, y + 0.3, 0, 2.3, 0.16, 1.05, trim);
      for (const s of [-0.85, 0.85]) put(u + s, y - 0.12, 0, 0.16, 0.42, 0.6, shade);
      const iron = fine(P.ironDark);
      put(u, y + 1.24, 0.98, 2.3, 0.07, 0.07, iron);
      for (let i = 0; i <= 8; i++) put(u - 1.12 + i * 0.28, y + 0.46, 0.98, 0.045, 0.8, 0.045, iron);
    }
  }
  // The cornice, on brackets.
  put(0, high - 0.42, 0, wide + 0.3, 0.2, 0.34, trim);
  put(0, high - 0.22, 0, wide + 0.6, 0.24, 0.56, trim);
  for (let u = -wide / 2 + 0.4; u < wide / 2; u += 0.9) put(u, high - 0.68, 0, 0.22, 0.28, 0.3, shade);
}

/** A house with its front, its two sides, and what has gathered on its roof. It has paint ids and chance of its own. */
export function house(mesh: PaintMesh, { at: [x, y0, z], faces, wide, high, deep, tone, seed, awake = 0.16, shed = false }: House): void {
  const next = random(seed * 17 + 3);
  let last = seed * 41;
  const id = (): number => 1 + ((last += 89) % 253);
  /** `u` along the front, `out` in front of it: as one looks at it, whichever way it faces. */
  const box: Put = (u, y, out, w, h, d, look) => (faces === "+z" ? mesh.box(x + u, y0 + y, z + out, w, h, d, look, "b") : mesh.box(x - out, y0 + y, z + u, d, h, w, look, "b"));
  box(0, 0, -deep / 2, wide, high, deep, { color: tone, skin: Skin.plaster, id: id() });
  front((u, y, out, w, h, d, look) => box(u, y, out + d / 2 - 0.02, w, h, d, look), wide, high, tone, next, id, awake, !shed);
  for (const s of [-1, 1]) front((u, y, out, w, h, d, look) => box(s * (wide / 2 + out + d / 2 - 0.02), y, -deep / 2 + u, d, h, w, look), deep, high, scale(tone, 0.82), next, id, awake * 0.7, false);
  const [stone, iron, tin] = [{ color: scale(tone, 1.3), skin: Skin.stone, id: id() }, { color: P.ironDark, map: FINE_STROKES, id: id() }, { color: P.steel, map: FINE_STROKES, id: id() }] as const;
  if (shed) {
    // Tin laid over it in strips, and held down with stones.
    for (let u = -wide / 2; u < wide / 2; u += 0.8) box(u + 0.4, high, -deep / 2, 0.72, 0.08 + 0.05 * next(), deep + 0.9, { ...tin, color: scale(next() < 0.25 ? P.rust : P.steel, 0.7 + next() * 0.4), id: id() });
    for (let i = 0; i < 4; i++) box((next() - 0.5) * wide * 0.8, high + 0.1, -0.4 - next() * 2, 0.5, 0.3, 0.4, stone);
    return;
  }
  // A parapet round the roof; behind it the hut over the stairs, a tank on legs, aerials and a dish.
  for (const [u, out, w, d] of [[0, -0.15, wide, 0.3], [-wide / 2 + 0.15, -deep / 2, 0.3, deep], [wide / 2 - 0.15, -deep / 2, 0.3, deep]] as const) box(u, high, out, w, 0.7, d, stone);
  const side = next() < 0.5 ? -1 : 1;
  box(side * wide * 0.24, high, -deep * 0.5, 2.6, 2.4, 2.6, { color: scale(tone, 0.9), skin: Skin.plaster, id: id() });
  box(side * wide * 0.24, high + 2.4, -deep * 0.5, 3, 0.2, 3, stone);
  const t = -side * wide * 0.22;
  for (const a of [-0.7, 0.7]) for (const b of [-0.7, 0.7]) box(t + a, high, -deep * 0.4 + b, 0.12, 1.3, 0.12, iron);
  const [cx, cz] = faces === "+z" ? [x + t, z - deep * 0.4] : [x + deep * 0.4, z + t];
  mesh.lathe(cx, y0 + high + 1.3, cz, [[1.05, 0], [1.05, 1.5], [1.12, 1.55], [0.2, 1.95], [0, 1.95]], { ...tin, color: blend(P.steel, P.rust, next() * 0.5) }, 12);
  for (const up of [0.4, 1]) mesh.lathe(cx, y0 + high + 1.3 + up, cz, [[1.05, 0], [1.1, 0.02], [1.1, 0.1], [1.05, 0.12]], iron, 12);
  for (const u of [-0.08, 0.36]) {
    const tall = 2.2 + next() * 1.4;
    box(u * wide, high + 0.6, -0.6, 0.07, tall, 0.07, iron);
    for (let i = 0; i < 4; i++) box(u * wide, high + 0.4 + tall - i * 0.26, -0.6, 1.3 - i * 0.2, 0.045, 0.045, iron);
  }
}
