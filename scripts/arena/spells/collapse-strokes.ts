import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import {
  add,
  CORE,
  coreAt,
  held,
  LASTS,
  mix,
  odd,
  PULLS,
  RADIUS,
  round,
  SHARD_COUNT,
  shardsAt,
  shockAt,
  smooth,
  SUPERNOVA_DELAY,
  SUPERNOVA_RADIUS,
  supernovaWaveAt,
  TAU,
  UP,
  UPGRADED_RADIUS,
  type V,
  vortexAt,
} from "./collapse-pose";

/**
 * Brushstroke, disc, and faceted dream-stone shard emitters for Collapse.
 * Every point is guaranteed finite and safely above the arena floor (y >= 0).
 */

/** Twenty floats per curved brushstroke: a+wide, b+glow, c+seed, face+kind, color+taper. */
export const SIZE = 20;
export type Kind = "paint" | "light";

export class Strokes {
  readonly data: Float32Array;
  count = 0;
  constructor(readonly most: number) {
    this.data = new Float32Array(most * SIZE);
  }
  clear(): void {
    this.count = 0;
  }
  add(
    a: V,
    b: V,
    c: V,
    wide: number,
    face: V | null,
    color: Rgb,
    glow: number,
    seed: number,
    kind: Kind = "light",
    taper = 1,
  ): void {
    if (this.count >= this.most || wide < 0.002) return;
    // Billboarded strokes can extend vertically by +-wide; keep every vertex strictly above floor.
    const floorMin = face ? 0.02 : wide * Math.max(1, taper) + 0.02;
    const ay = Math.max(floorMin, a[1]);
    const by = Math.max(floorMin, b[1]);
    const cy = Math.max(floorMin, c[1]);
    const { data } = this;
    let i = this.count++ * SIZE;
    data[i++] = a[0]; data[i++] = ay; data[i++] = a[2]; data[i++] = wide;
    data[i++] = b[0]; data[i++] = by; data[i++] = b[2]; data[i++] = glow;
    data[i++] = c[0]; data[i++] = cy; data[i++] = c[2]; data[i++] = seed;
    data[i++] = face ? face[0] : 0; data[i++] = face ? face[1] : 0; data[i++] = face ? face[2] : 0; data[i++] = kind === "light" ? 1 : 0;
    data[i++] = color[0]; data[i++] = color[1]; data[i++] = color[2]; data[i] = taper;
  }
}

/** Sixteen floats per Van Gogh spiral/halo disc. */
export const DISC = 16;
export type DiscLook = "rift-whirl" | "core-blaze" | "star-burst";
const DISC_LOOKS: readonly DiscLook[] = ["rift-whirl", "core-blaze", "star-burst"];

export interface DiscSpec {
  face?: V;
  push?: number;
  hole?: number;
  fill?: number;
  heat?: number;
  rings: number;
  spin?: number;
  seed: number;
  look: DiscLook;
  swirl?: number;
}

export class Discs {
  readonly data: Float32Array;
  count = 0;
  constructor(readonly most: number) {
    this.data = new Float32Array(most * DISC);
  }
  clear(): void {
    this.count = 0;
  }
  add(
    at: V,
    radius: number,
    { face = [0, 0, 0], push = 0, hole = 0, fill = 1, heat = 1, rings, spin = 0, seed, look, swirl = 0 }: DiscSpec,
  ): void {
    if (this.count >= this.most || radius < 0.02 || fill <= 0.01 || hole >= 1) return;
    // Keep horizontal discs off the floor and billboard discs above floor.
    const flat = Math.abs(face[1]) > 0.9 && Math.abs(face[0]) < 0.1 && Math.abs(face[2]) < 0.1;
    const minY = flat ? 0.03 : radius + 0.03;
    const safeAt: V = [at[0], Math.max(minY, at[1]), at[2]];
    this.data.set(
      [...safeAt, radius, ...face, push, hole, fill, heat, rings, spin, seed, DISC_LOOKS.indexOf(look), swirl],
      this.count++ * DISC,
    );
  }
}

/** Twelve floats per faceted dream-stone shard instance: (x,y,z,scale), (rx,ry,rz,heat), (seed,aspect,0,0). */
export const SHARD_STRIDE = 12;

export class Shards {
  readonly data: Float32Array;
  count = 0;
  constructor(readonly most: number) {
    this.data = new Float32Array(most * SHARD_STRIDE);
  }
  clear(): void {
    this.count = 0;
  }
  add(at: V, scale: number, rot: V, heat: number, seed: number, aspect: number): void {
    if (this.count >= this.most || scale < 0.005) return;
    const safeY = Math.max(scale + 0.02, at[1]);
    let i = this.count++ * SHARD_STRIDE;
    const { data } = this;
    data[i++] = at[0]; data[i++] = safeY; data[i++] = at[2]; data[i++] = scale;
    data[i++] = rot[0]; data[i++] = rot[1]; data[i++] = rot[2]; data[i++] = heat;
    data[i++] = seed; data[i++] = aspect; data[i++] = 0; data[i] = 0;
  }
}

export interface CollapsePaint {
  ribbons: Strokes;
  plumes: Strokes;
  discs: Discs;
  shards: Shards;
}

export const MOST_RIBBONS = 860;
export const MOST_PLUMES = 540;
export const MOST_DISCS = 24;
export const MOST_SHARDS = SHARD_COUNT + 8;

export const createCanvas = (): CollapsePaint => ({
  ribbons: new Strokes(MOST_RIBBONS),
  plumes: new Strokes(MOST_PLUMES),
  discs: new Discs(MOST_DISCS),
  shards: new Shards(MOST_SHARDS),
});

// Starry Night Van Gogh palette: deep cobalt-indigo, cerulean, starry teal, and molten gold/cream.
const [CREAM, SUN, GOLD, AMBER, COBALT, INDIGO, CERULEAN, TEAL, VIOLET] = [
  "#fff0b8",
  "#ffd254",
  "#ffa41c",
  "#e66912",
  "#2452b5",
  "#182c78",
  "#4c94db",
  "#3898a8",
  "#9248f0",
].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];

const pick = (list: readonly Rgb[], k: number): Rgb => list[Math.min(list.length - 1, Math.floor(k * list.length))]!;

function floorArc(
  to: Strokes,
  turn: number,
  half: number,
  r: number,
  y: number,
  wide: number,
  color: Rgb,
  glow: number,
  seed: number,
  lean = 0,
): void {
  if (r < 0.04) return;
  const rMid = Math.max(0.03, r / Math.max(0.25, Math.cos(half)));
  to.add(
    round(turn - half, Math.max(0.03, r - lean), y),
    round(turn, rMid, y),
    round(turn + half, Math.max(0.03, r + lean), y),
    wide,
    UP,
    color,
    glow,
    seed,
    "light",
    0.75,
  );
}

/** Pull phase (0..2.2 s): outer vortex ring, inward spiral brushstroke ribbons, and core corona arcs. */
function paintPull({ ribbons, plumes, discs }: CollapsePaint, t: number, upgraded = false): void {
  if (t >= PULLS + 0.08) return;
  const maxR = upgraded ? UPGRADED_RADIUS : RADIUS;
  const p = held(t / PULLS);
  const open = smooth(0, 0.24, t);
  const off = 1 - smooth(PULLS, PULLS + 0.08, t);
  const pinch = smooth(PULLS - 0.35, PULLS, t);
  const core = coreAt(Math.min(t, PULLS - 1e-4), upgraded);
  const coreY = core?.y ?? 1.2;

  // 1. Perimeter painted cobalt & gold boundary ring at radius = 5.5 m (8.5 m upgraded — brisker impasto dashes!).
  const rimCount = upgraded ? 108 : 72;
  for (let k = 0; k < rimCount; k++) {
    const inner = k % 2;
    const share = k / rimCount;
    const drawn = smooth(share, share + 0.24, open * 1.24);
    const turn = share * TAU + t * (inner ? -0.42 : 0.34) + p * p * (inner ? -0.9 : 0.7);
    const r = (maxR - 0.06 - inner * 0.22) * (1 - 0.04 * pinch);
    const col = inner
      ? pick([COBALT, CERULEAN, INDIGO, GOLD], odd(k, 1))
      : k % 6 === 0
        ? CREAM
        : k % 3 === 0
          ? GOLD
          : CERULEAN;
    floorArc(
      ribbons,
      turn,
      (upgraded ? 0.036 : 0.065) + (upgraded ? 0.015 : 0.025) * odd(k, 2),
      r,
      0.038 + inner * 0.008,
      (inner ? 0.068 : 0.085) * (upgraded ? 0.48 : 1) * drawn * off,
      col,
      1.3 + 0.8 * p,
      100 + k,
      -0.08,
    );
  }

  // 2. Spiral brushstroke ribbons curving inward from the 5.5 m ring up into the hovering core!
  const streamCount = 96;
  for (let k = 0; k < streamCount; k++) {
    const phase = (odd(k, 11) + t * (0.36 + 0.38 * p) + p * p * 0.55) % 1;
    // As `t -> 2.2 s`, the outer envelope itself tightens inward toward center.
    const maxStreamR = mix(Math.min(maxR, RADIUS) - 0.15, CORE * 1.15, p ** 1.45);
    const rStart = mix(maxStreamR, 0.38, phase ** 1.15);
    const rMid = Math.max(0.24, rStart * mix(0.74, 0.62, p));
    const rEnd = Math.max(0.14, rStart * mix(0.46, 0.34, p));
    const arm = (k % 6) * (TAU / 6);
    const a0 = arm + (odd(k, 12) - 0.5) * 0.55 + t * (0.9 + 1.8 * p) + (1 - rStart / maxR) * 2.4;
    const sweep = 0.42 + 0.35 * p;
    const hScale = smooth(maxR * 0.9, 0.6, rStart);
    const y0 = mix(0.06, coreY * 0.65, hScale * (0.4 + 0.6 * odd(k, 13)));
    const y1 = mix(y0, coreY + (odd(k, 14) - 0.5) * 0.35, 0.55);
    const y2 = mix(y1, coreY + (odd(k, 15) - 0.5) * 0.25, 0.85);
    const env = Math.sin(Math.PI * phase) * open * off;
    const wide = (0.042 + 0.048 * odd(k, 16)) * env * (1 - 0.25 * pinch);
    const hot = phase > 0.55 || k % 4 === 0;
    const col = hot
      ? pick([CREAM, SUN, GOLD, AMBER], odd(k, 17))
      : pick([COBALT, CERULEAN, TEAL, INDIGO], odd(k, 17));
    ribbons.add(
      round(a0, rStart, y0),
      round(a0 + sweep * 0.55, rMid, y1),
      round(a0 + sweep, rEnd, y2),
      wide,
      null,
      col,
      hot ? 1.85 + 0.6 * p : 1.15 + 0.5 * p,
      300 + k,
      "light",
      0.38,
    );
  }

  // 3. Swirling floor spiral rings that tighten steadily inward during pull.
  const tightRings = 42;
  const closingR = mix(maxR * 0.84, CORE * 0.48, p ** 1.65);
  for (let k = 0; k < tightRings; k++) {
    const band = k % 3;
    const r = Math.max(0.28, closingR * (0.58 + 0.22 * band) + (odd(k, 21) - 0.5) * 0.24);
    const turn = ((k / tightRings) * TAU) - t * (1.5 + 2.6 * p) + band * 1.1;
    const col = band === 0 ? pick([CREAM, SUN, GOLD], odd(k, 22)) : pick([CERULEAN, COBALT, GOLD], odd(k, 22));
    floorArc(
      ribbons,
      turn,
      0.11 + 0.04 * odd(k, 23),
      r,
      0.045 + band * 0.008,
      (0.055 + 0.03 * odd(k, 24)) * open * off,
      col,
      1.5 + 0.9 * p,
      600 + k,
      -0.14 - 0.06 * r,
    );
  }

  // 4. Tight orbiting golden-cobalt corona ribbons hugging the singularity core.
  const coronaCount = 34;
  for (let k = 0; k < coronaCount; k++) {
    const tilt = (odd(k, 31) - 0.5) * 1.5;
    const baseR = mix(1.45, 0.34, p ** 1.45) * (0.65 + 0.55 * odd(k, 32));
    const a0 = odd(k, 33) * TAU + t * (2.6 + 5.2 * p) * (k % 2 ? 1 : -1);
    const da = 0.55 + 0.3 * odd(k, 34);
    const pt = (a: number, r: number): V => [
      Math.sin(a) * r,
      Math.max(0.18, coreY + Math.sin(a * 1.5 + k) * tilt * r * 0.48),
      Math.cos(a) * r,
    ];
    plumes.add(
      pt(a0, baseR),
      pt(a0 + da * 0.5, baseR * 0.92),
      pt(a0 + da, baseR * 0.78),
      (0.036 + 0.028 * odd(k, 35)) * open * off,
      null,
      k % 3 === 0 ? CREAM : k % 3 === 1 ? SUN : CERULEAN,
      2.1 + 0.5 * pinch,
      800 + k,
      "light",
      0.45,
    );
  }

  // 5. Painted Van Gogh halo discs around the singularity core.
  if (core) {
    discs.add([0, coreY, 0], mix(0.65, 1.45, open) * mix(1, 0.46, pinch), {
      push: 0.4,
      rings: 7,
      hole: 0.14,
      fill: (1.1 + 0.6 * p) * off,
      heat: core.heat,
      spin: core.spin * 0.45,
      seed: 13,
      look: "core-blaze",
      swirl: 1.15,
    });
    discs.add([0, coreY, 0], mix(1.9, 0.68, p ** 1.35) * open, {
      push: 0.7,
      rings: -8.5,
      hole: 0.22,
      fill: 0.92 * open * off,
      heat: 0.55 + 0.45 * p,
      spin: -core.spin * 0.6,
      seed: 27,
      look: "rift-whirl",
      swirl: 1.35,
    });
  }

  if (!upgraded) return;

  // 6. Upgraded Event Horizon: a tilted disc of fire that goes round the hole, white where it is about to fall in and
  // night-blue at its edge. It stays small, so that the hole and those caught in it are seen over it.
  const tiltX = 0.3;
  const tiltZ = 0.14;
  const tilted = (ang: number, r: number, yOff = 0): V => {
    const fx = Math.sin(ang) * r;
    const fz = Math.cos(ang) * r;
    return [
      fx * Math.cos(tiltZ),
      Math.max(0.12, coreY + yOff + fz * Math.sin(tiltX) + fx * Math.sin(tiltZ)),
      fz * Math.cos(tiltX),
    ];
  };
  const lanes = 6;
  const each = 11;
  for (let k = 0; k < lanes * each; k++) {
    const lane = k % lanes;
    const orbit = (lane + 0.7 * odd(k, 121)) / lanes;
    const r = mix(1.12, 3.5, orbit ** 1.1) * (1 - 0.42 * pinch);
    // One speed for a lane, or its strokes would run into each other.
    const a0 = ((Math.floor(k / lanes) + 0.5 * odd(k, 122)) / each) * TAU + lane * 1.9 + t * (1.4 + 3.4 * (1 - lane / lanes)) * (1 + 0.6 * p);
    const sweep = (TAU / each) * (0.75 + 0.5 * odd(k, 125));
    const yOff = 0.05 + 0.1 * odd(k, 123);
    const heat = orbit + (odd(k, 124) - 0.5) * 0.22;
    const col = heat < 0.2 ? CREAM : heat < 0.36 ? SUN : heat < 0.52 ? GOLD : heat < 0.62 ? AMBER : heat < 0.78 ? VIOLET : heat < 0.9 ? COBALT : INDIGO;
    ribbons.add(
      tilted(a0, r, yOff),
      tilted(a0 + sweep * 0.5, (r * 0.97) / Math.cos(sweep * 0.5), yOff),
      tilted(a0 + sweep, r * 0.94, yOff),
      (0.026 + 0.026 * odd(k, 126)) * (0.8 + 0.5 * orbit) * open * off,
      null,
      col,
      mix(2.4, 1.3, orbit),
      3000 + k,
      "light",
      0.5,
    );
  }
  // What it draws in comes in along spirals that rise from the floor.
  for (let k = 0; k < 40; k++) {
    const phase = (odd(k, 131) + t * (0.6 + 0.6 * p)) % 1;
    const a0 = (k / 40) * TAU + t * 0.45 + phase * 1.9;
    const r = mix(5.4, 1.3, phase ** 1.2);
    const rise = (f: number): number => Math.max(0.18, mix(0.14 + 0.5 * odd(k, 133), coreY, held(phase + f) ** 2.2));
    plumes.add(
      round(a0, r, rise(0)),
      round(a0 + 0.3, r * 0.93, rise(0.06)),
      round(a0 + 0.56, r * 0.78, rise(0.14)),
      0.04 * Math.sin(phase * Math.PI) * open * off,
      null,
      k % 3 === 0 ? SUN : k % 3 === 1 ? CERULEAN : VIOLET,
      1.9,
      3300 + k,
      "light",
      0.35,
    );
  }
}

/** Implosion & Rupture (2.2..3.2 s; extended to 3.55 s when upgraded): double-detonation supernova shockwave! */
function paintRupture({ ribbons, plumes, discs }: CollapsePaint, t: number, upgraded = false): void {
  const end = upgraded ? LASTS + 0.35 : LASTS;
  const maxR = upgraded ? SUPERNOVA_RADIUS : RADIUS;
  const since = t - PULLS;
  if (since < 0 || t >= end) return;
  const span = end - PULLS;
  const p = held(since / span);
  const fade = 1 - smooth(0.55, 0.98, p);
  const core = coreAt(t, upgraded);
  const coreY = core?.y ?? 1.25;
  const shockR = shockAt(t, upgraded);

  // 1. Explosive star-burst & shock halo discs at the implosion center (stay compact so no giant floating vertical hoop!).
  const flashP = held(since / 0.44);
  if (flashP < 1 && !upgraded) {
    const open = 1 - (1 - flashP) ** 3;
    discs.add([0, coreY, 0], 1.1 + 2.4 * open, {
      push: 0.65,
      rings: 11,
      hole: smooth(0.16, 0.88, flashP) * 0.94,
      fill: 2.2 * (1 - smooth(0.18, 0.85, flashP)),
      heat: 1 - 0.65 * flashP,
      spin: 0.55 * open,
      seed: 41,
      look: "star-burst",
      swirl: 0.9,
    });
  } else if (flashP < 1 && upgraded) {
    // Compact blazing violet-gold implosion flash right around the event horizon core
    const open = 1 - (1 - flashP) ** 3;
    discs.add([0, coreY, 0], 0.9 + 1.5 * open, {
      push: 0.5,
      rings: 10,
      hole: smooth(0.25, 0.92, flashP) * 0.72,
      fill: 2.1 * (1 - smooth(0.22, 0.88, flashP)),
      heat: 1 - 0.5 * flashP,
      spin: 0.65 * open,
      seed: 41,
      look: "core-blaze",
      swirl: 1.1,
    });
  }
  // Expanding painted floor ring under the curling shock-wave.
  if (fade > 0.01) {
    discs.add([0, 0.042, 0], Math.max(0.8, shockR), {
      face: UP,
      rings: 10,
      hole: Math.min(0.88, 0.22 + 0.62 * smooth(0.1, 0.85, p)),
      fill: 1.15 * (1 - smooth(0.28, 0.95, p)),
      heat: 1 - 0.72 * p,
      spin: 0.42 * p,
      seed: 53,
      look: "rift-whirl",
      swirl: 0.7,
    });
  }

  // 2. Radial painted shock-ring arcs expanding outward to radius = 5.5 m.
  const ringStrokes = 76;
  const ringFade = 1 - smooth(0.32, 0.92, p);
  if (ringFade > 0.01 && shockR > 0.25) {
    for (let k = 0; k < ringStrokes; k++) {
      const share = k / ringStrokes;
      const turn = share * TAU + since * (k % 2 ? 0.8 : -0.6);
      const r = Math.min(maxR, shockR * (0.86 + 0.14 * odd(k, 41)));
      const y = 0.06 + (0.28 + 0.52 * odd(k, 42)) * (1 - p * 0.65);
      const col = k % 5 === 0 ? CREAM : k % 3 === 0 ? GOLD : k % 2 === 0 ? CERULEAN : COBALT;
      floorArc(
        ribbons,
        turn,
        0.075 + 0.03 * odd(k, 43),
        r,
        y,
        (0.065 + 0.055 * odd(k, 44)) * ringFade,
        col,
        mix(2.3, 0.9, p),
        1200 + k,
        0.16,
      );
    }
  }

  // 3. Upward sweeping Van Gogh brushstroke plumes erupting out of the rupture and swirling skyward.
  const plumeCount = 110;
  for (let k = 0; k < plumeCount; k++) {
    const delay = 0.04 * odd(k, 51);
    const life = mix(0.55, span - 0.03, odd(k, 52));
    const age = since - delay;
    if (age <= 0 || age >= life) continue;
    const ep = age / life;
    const a0 = (k / plumeCount) * TAU * 2 + odd(k, 53) * 0.7;
    const swirl = (k % 2 ? 1 : -1) * (0.55 + 0.75 * odd(k, 54));
    const rBase = mix(0.35, CORE * 0.95, odd(k, 55));
    const rOut = mix(rBase + 1.1, maxR - 0.15, odd(k, 56) ** 0.8);
    const rHead = mix(rBase, rOut, 1 - (1 - ep) ** 2.2);
    const rTail = mix(rBase, rOut, Math.max(0, 1 - (1 - Math.max(0, ep - (upgraded ? 0.12 : 0.22))) ** 2.2));
    const hPeak = mix(2.2, 5.1, odd(k, 57));
    const yLow = Math.max(0.12, mix(0.25, hPeak * 0.62, ep ** 0.9));
    const yHead = Math.max(yLow + 0.15, mix(0.85, hPeak, 1 - (1 - ep) ** 1.7));
    // Upgraded they fly so far that whole strokes would be poles: there each is only the last part of its way.
    const yTail = upgraded ? mix(yLow, yHead, 0.55) : yLow;
    const yMid = (yTail + yHead) * 0.52 + 0.25 * Math.sin(ep * Math.PI);
    const env = Math.sin(Math.PI * ep ** 0.7);
    const wide = (0.055 + 0.075 * odd(k, 58)) * env;
    const isGold = k % 3 !== 0;
    const col = isGold
      ? pick([CREAM, SUN, GOLD, AMBER], odd(k, 59))
      : pick([CERULEAN, COBALT, TEAL], odd(k, 59));
    plumes.add(
      round(a0 + swirl * ep * (upgraded ? 1 : 0.4), rTail, yTail),
      round(a0 + swirl * ep * (upgraded ? 1.1 : 0.85), (rTail + rHead) * 0.5, yMid),
      round(a0 + swirl * ep * 1.35, rHead, yHead),
      wide,
      null,
      col,
      mix(2.4, 1.0, ep),
      1500 + k,
      "light",
      0.32,
    );
  }

  // 4. Dissolving star-dust flecks drifting outward and upward until 3.2 s.
  const dustCount = 120;
  for (let k = 0; k < dustCount; k++) {
    const born = 0.06 + 0.24 * odd(k, 61);
    const life = mix(0.45, end - PULLS - born - 0.02, odd(k, 62));
    const age = since - born;
    if (age <= 0 || age >= life || life <= 0.05) continue;
    const ep = age / life;
    const turn = odd(k, 63) * TAU + age * (0.8 + 1.4 * odd(k, 64)) * (k % 2 ? 1 : -1);
    const r = mix(0.4 + 1.4 * odd(k, 65), maxR - 0.1, ep ** 0.75);
    const y = Math.max(0.14, mix(0.45, 3.8 * odd(k, 66) + 0.9, ep ** 0.8) + 0.14 * Math.sin(age * 9 + k));
    const size = (0.032 + 0.048 * odd(k, 67)) * Math.sin(Math.PI * ep ** 0.65);
    const spin = age * 6 + k;
    const dir: V = [Math.cos(spin) * size * 1.4, Math.sin(spin * 0.7) * size * 0.8, Math.sin(spin) * size * 1.4];
    const center = round(turn, r, y);
    ribbons.add(
      add(center, dir, -1),
      add(center, [0, size * 0.35, 0]),
      add(center, dir, 1),
      size * 0.55,
      null,
      k % 4 === 0 ? CERULEAN : pick([CREAM, SUN, GOLD], odd(k, 68)),
      mix(2.3, 1.2, ep) * (0.8 + 0.2 * Math.sin(t * 28 + k)),
      2000 + k,
      "light",
      0.7,
    );
  }
  if (upgraded) {
    // Secondary Supernova Detonation (+0.35s later): huge blazing golden expansion ring reaching 9.0 m!
    const wave2 = supernovaWaveAt(t);
    const since2 = since - SUPERNOVA_DELAY;
    if (since2 >= 0) {
      const flash2 = held(since2 / 0.46);
      if (flash2 < 1) {
        // Horizontal blazing supernova floor corona disc expanding flat across the arena (no awkward vertical hula-hoop!)
        const open2 = 1 - (1 - flash2) ** 2.6;
        discs.add([0, 0.055, 0], 1.8 + 6.8 * open2, {
          face: UP,
          rings: 12,
          hole: Math.min(0.86, 0.25 + 0.58 * flash2),
          fill: 1.9 * (1 - smooth(0.25, 0.95, flash2)),
          heat: 1 - 0.25 * flash2,
          spin: -0.65 * open2,
          seed: 71,
          look: "star-burst",
          swirl: 0.95,
        });
      }
      if (wave2) {
        const ringEnv = 1 - wave2.spent;
        for (let k = 0; k < 72; k++) {
          const a = (k / 72) * TAU + since2 * 0.75;
          const r = wave2.far * (0.94 + 0.06 * odd(k, 171));
          floorArc(ribbons, a, 0.085, r, 0.09 + 0.42 * (1 - wave2.spent), 0.13 * ringEnv, k % 3 === 0 ? CREAM : GOLD, 2.5, 4000 + k, 0.22);
        }
        // Extra soaring golden supernova plumes erupting outward across 9.0 m
        for (let k = 0; k < 56; k++) {
          const ep = held(since2 / 0.88);
          if (ep >= 1) continue;
          const a = (k / 56) * TAU + ep * 0.8 * (k % 2 ? 1 : -1);
          const rOut = mix(1.2, SUPERNOVA_RADIUS - 0.2, 1 - (1 - ep) ** 2.1);
          const rTail = Math.max(0.4, rOut - 1.05 * (1 - 0.4 * ep));
          const hPeak = mix(2.4, 5.4, odd(k, 175));
          const env = Math.sin(Math.PI * ep ** 0.7);
          plumes.add(
            round(a + 0.12, rTail, 0.4 + hPeak * 0.6 * ep),
            round(a + 0.22, (rTail + rOut) * 0.5, 0.75 + hPeak * 0.86 * ep),
            round(a + 0.36, rOut, 0.85 + hPeak * ep),
            0.09 * env,
            null,
            k % 4 === 0 ? CREAM : k % 4 === 1 ? SUN : GOLD,
            2.5,
            4200 + k,
            "light",
            0.35,
          );
        }
      }
    }
  }
}

/** Populates all instanced geometry buffers for Collapse at time `t`. */
export function paintCollapse(paint: CollapsePaint, t: number, upgraded = false): void {
  paint.ribbons.clear();
  paint.plumes.clear();
  paint.discs.clear();
  paint.shards.clear();
  const end = upgraded ? LASTS + 0.35 : LASTS;
  if (t < 0 || t >= end) return;
  if (!vortexAt(t, upgraded) && !coreAt(t, upgraded)) return;

  paintPull(paint, t, upgraded);
  paintRupture(paint, t, upgraded);

  const list = shardsAt(t, upgraded);
  for (const s of list) {
    paint.shards.add(s.at, s.scale, s.rot, s.heat, s.seed, 0.65 + 0.75 * odd(s.id, 19));
  }
}
