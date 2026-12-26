import type { V } from "./angel-pose";
import type { Rgb } from "../../../src/ui/campaign/town/mesh";

/** Twenty numbers a stroke: start and width, bend and glow, end and seed, which way it faces and what it is, colour and taper. */
export const SIZE = 20;
/** Paint is lit by the night and by its own glow; light only shines. */
export type Kind = "paint" | "light";

/** Brush strokes: each is a curve from `a` over `b` to `c`, `wide` metres to either side. */
export class Strokes {
  readonly data: Float32Array;
  count = 0;
  constructor(readonly most: number) {
    this.data = new Float32Array(most * SIZE);
  }
  clear(): void {
    this.count = 0;
  }
  /** Without a `face` it turns to whoever looks. Dabs and limbs are `taper` times as wide at the end; a feather is so wide at its root. */
  add(a: V, b: V, c: V, wide: number, face: V | null, color: Rgb, glow: number, seed: number, kind: Kind = "paint", taper = 1): void {
    if (this.count >= this.most || wide < 0.0015) return;
    const { data } = this;
    let i = this.count++ * SIZE;
    data[i++] = a[0]; data[i++] = a[1]; data[i++] = a[2]; data[i++] = wide;
    data[i++] = b[0]; data[i++] = b[1]; data[i++] = b[2]; data[i++] = glow;
    data[i++] = c[0]; data[i++] = c[1]; data[i++] = c[2]; data[i++] = seed;
    data[i++] = face ? face[0] : 0; data[i++] = face ? face[1] : 0; data[i++] = face ? face[2] : 0; data[i++] = kind === "light" ? 1 : 0;
    data[i++] = color[0]; data[i++] = color[1]; data[i++] = color[2]; data[i] = taper;
  }
}

/** Sixteen numbers a sun: middle and radius, which way it faces and how far it is pushed away from the eye, hole, fill, heat and rings, spin, seed, look and swirl. */
export const DISC = 16;
/** Her halo, a blaze of light, light that lies on the floor, or a whirl in the air. */
export type Look = "halo" | "blaze" | "wheel" | "whirl";
const LOOKS: readonly Look[] = ["halo", "blaze", "wheel", "whirl"];
export interface Sun {
  /** Without a `face` it turns to whoever looks. */
  face?: V;
  push?: number;
  /** Nothing is painted nearer to the middle than this share of the radius. */
  hole?: number;
  /** How many of its strokes are there: 0 none, 1 with gaps towards the edge, 2 all. */
  fill?: number;
  heat?: number;
  /** For a wheel or a whirl: how often its arms are crossed on the way out; below 0 it is wound the other way. */
  rings: number;
  /** In turns. Rings next to each other go opposite ways. */
  spin?: number;
  seed: number;
  look: Look;
  /** How far the strokes lean out of the ring, as in a whirl. */
  swirl?: number;
}
/** Suns as he paints them: rings of short strokes. */
export class Suns {
  readonly data: Float32Array;
  count = 0;
  constructor(readonly most: number) {
    this.data = new Float32Array(most * DISC);
  }
  clear(): void {
    this.count = 0;
  }
  add(at: V, radius: number, { face = [0, 0, 0], push = 0, hole = 0, fill = 1, heat = 1, rings, spin = 0, seed, look, swirl = 0 }: Sun): void {
    if (this.count >= this.most || radius < 0.02 || fill <= 0.01 || hole >= 1) return;
    this.data.set([...at, radius, ...face, push, hole, fill, heat, rings, spin, seed, LOOKS.indexOf(look), swirl], this.count++ * DISC);
  }
}

/** What a picture of her is made of. */
export interface Paint {
  /** Two-sided blades with a rib, flat dabs of light, and round limbs. */
  feathers: Strokes;
  dabs: Strokes;
  limbs: Strokes;
  suns: Suns;
}
export const canvas = (): Paint => ({ feathers: new Strokes(1750), dabs: new Strokes(3400), limbs: new Strokes(30), suns: new Suns(32) });
