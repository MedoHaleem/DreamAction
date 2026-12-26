import type { V3 } from "../../../src/arena/banisher";
import { lerp, smooth } from "../creatures/rig";
import { chance, domeHeight, STAND_SPEC, waveRadius } from "./stand-pose";

/**
 * Pure geometry & brushstroke generators for Stand Tall:
 * - Sculpted two-layer gilded shockwave dome sheet (`domeShape`)
 * - Loose painted brushstroke ribbons (`drawStandStrokes`): palm eruption rays, curved shield-wall arcs,
 *   starry crest whorls, radiating floor sunburst ribbons, and stance uplift strokes
 * - Swirling golden star-motes (`drawStandSparks`)
 */

const TAU = Math.PI * 2;
const COUNT = { palm: 28, shield: 96, whorl: 8, curl: 6, floorRay: 64, floorSweep: 64, stance: 24, sanctuary: 120 } as const;
export const MOST_STROKES =
  COUNT.palm + COUNT.shield + COUNT.whorl * COUNT.curl + COUNT.floorRay + COUNT.floorSweep + COUNT.stance + COUNT.sanctuary;

const SPARK_COUNT = { palm: 24, rim: 64, floor: 32, sanctuary: 48 } as const;
export const MOST_STARS = SPARK_COUNT.palm + SPARK_COUNT.rim + SPARK_COUNT.floor + SPARK_COUNT.sanctuary;

export const DOME_SEGMENTS = {
  outer: { around: 72, height: 12 },
  inner: { around: 56, height: 8 },
} as const;

export type StandStroke = (points: Float32Array, wide: number, heat: number, flat: boolean) => void;
export type StandSpark = (x: number, y: number, z: number, size: number, heat: number, turn: number) => void;

/** Builds the parametric two-layer dome mesh: (u in 0..1, v in 0..1, layer 0 | 1). 2,624 triangles total. */
export function domeShape(): { position: Float32Array; index: Uint16Array } {
  const layers = [
    { ...DOME_SEGMENTS.outer, layer: 0 },
    { ...DOME_SEGMENTS.inner, layer: 1 },
  ] as const;
  const positions: number[] = [];
  const indices: number[] = [];
  for (const { around, height, layer } of layers) {
    const base = positions.length / 3;
    for (let i = 0; i <= around; i++) {
      for (let j = 0; j <= height; j++) {
        positions.push(i / around, j / height, layer);
        if (i < around && j < height) {
          const at = base + i * (height + 1) + j;
          indices.push(at, at + 1, at + height + 1, at + 1, at + height + 2, at + height + 1);
        }
      }
    }
  }
  return { position: new Float32Array(positions), index: new Uint16Array(indices) };
}

/** Tall flames around the sanctuary, and the low ones between them. */
export const FLAMES = { tall: 8, low: 76 } as const;

/**
 * The ring of flames `radius` metres around him: (angle, distance, height, half width, seed) of each.
 * All stay below his eyes, so that he sees over them. `grown` is how far they have come up, 0..1.
 */
export function drawFlames(t: number, radius: number, grown: number, flame: (angle: number, far: number, high: number, wide: number, seed: number) => void): void {
  const turn = t * 0.1;
  for (let i = 0; i < FLAMES.low; i++) {
    const beat = 0.86 + 0.14 * Math.sin(t * 5.1 + i * 2.4);
    const high = lerp(0.3, 0.66, chance(i, 141)) * beat * grown;
    flame(((i + 0.5 * chance(i, 142)) / FLAMES.low) * TAU + turn, radius + 0.22 * (chance(i, 143) - 0.5), high, 0.1 + 0.05 * chance(i, 144), i * 1.37 + 3);
  }
  for (let i = 0; i < FLAMES.tall; i++) {
    const beat = 0.94 + 0.06 * Math.sin(t * 3.4 + i * 1.9);
    flame((i / FLAMES.tall) * TAU + Math.PI / 8 + turn, radius, (1.28 + 0.2 * chance(i, 145)) * beat * grown, 0.25, i * 2.9 + 1);
  }
}

/**
 * Generates all Stand Tall oil-brushstroke ribbons in local cast space for time `t`.
 * Every control point is guaranteed finite and strictly above the floor (`y >= 0.04`).
 */
export function drawStandStrokes(t: number, palm: V3, chest: V3, stroke: StandStroke, upgraded = false): void {
  if (t < 0 || t >= STAND_SPEC.lasts) return;
  const maxR = upgraded ? STAND_SPEC.upgradedRadius : STAND_SPEC.radius;
  const p = new Float32Array(12);
  const put = (i: number, x: number, y: number, z: number): void => {
    p[i * 3] = x;
    p[i * 3 + 1] = Math.max(0.04, y);
    p[i * 3 + 2] = z;
  };
  const arc = (cx: number, cz: number, r0: number, r1: number, a0: number, a1: number, y0: number, y1: number, sag = 0): void => {
    for (let i = 0; i < 4; i++) {
      const k = i / 3;
      const [a, r] = [lerp(a0, a1, k), lerp(r0, r1, k)];
      put(i, cx + Math.sin(a) * r, lerp(y0, y1, k) + sag * Math.sin(k * Math.PI), cz + Math.cos(a) * r);
    }
  };

  const wr = waveRadius(t, upgraded);
  const dh = domeHeight(t, upgraded);

  // 1. Palm & chest ignition eruption: immediate starlight rays bursting from raised hand and chest.
  const palmDur = 0.44;
  if (t < palmDur) {
    for (let i = 0; i < COUNT.palm; i++) {
      const delay = 0.06 * chance(i, 1);
      const k = (t - delay) / (palmDur - delay);
      if (k < 0 || k >= 1) continue;
      const from = i % 2 === 0 ? palm : chest;
      const az = ((i + 0.5 * chance(i, 2)) / COUNT.palm) * TAU;
      // Forward bias along +z so the cast gesture explodes strongly in front of the banisher.
      const elev = lerp(-0.18, 0.72, chance(i, 3));
      const out = 1 - (1 - k) ** 2.4;
      const near = 0.08 + 1.85 * out * (0.75 + 0.35 * chance(i, 4));
      const far = near + (0.55 + 0.75 * chance(i, 5)) * (1 - 0.35 * k);
      const [dx, dy, dz] = [Math.sin(az) * Math.cos(elev), Math.sin(elev), Math.cos(az) * Math.cos(elev)];
      for (let j = 0; j < 4; j++) {
        const f = j / 3;
        const dist = lerp(near, far, f);
        const curve = 0.14 * Math.sin(f * Math.PI) * (i % 2 === 0 ? 1 : -1);
        put(j, from[0] + dx * dist + dz * curve, from[1] + dy * dist + 0.12 * f * f, from[2] + dz * dist - dx * curve);
      }
      const env = smooth(0, 0.12, k + 0.04) * (1 - k * k);
      const wide = (0.042 + 0.026 * chance(i, 6)) * env;
      if (wide > 0.002) stroke(p, wide, i % 5 === 0 ? 0.96 : 0.62 + 0.32 * chance(i, 7), false);
    }
  }

  // 2. Curved shield-wall arcs erupting outward from 0.4 m across 6.5 m, peaking punchily at 0.18..0.45 s.
  for (let i = 0; i < COUNT.shield; i++) {
    const tier = i % 3;
    const born = 0.02 * tier + 0.04 * chance(i, 11);
    const die = 0.96 + 0.22 * chance(i, 12);
    const k = (t - born) / (die - born);
    if (k < 0 || k >= 1) continue;
    // Concentrate slightly denser arcs on the forward shield hemisphere (+z) while covering full 360 deg.
    const rawAz = ((i + 0.45 * chance(i, 13)) / COUNT.shield) * TAU;
    const az = rawAz + (tier === 1 ? 0.14 : -0.1) * k;
    const front = 0.5 + 0.5 * Math.cos(az);
    const radialScale = lerp(0.84, 1.0, tier / 2) * (0.94 + 0.08 * chance(i, 14));
    const r = Math.min(maxR, wr * radialScale);
    const tierFrac = tier === 0 ? 0.24 : tier === 1 ? 0.56 : 0.84;
    const yBase = 0.12 + dh * tierFrac * (0.82 + 0.28 * front) + 0.25 * k * k;
    const span = (0.26 + 0.24 * chance(i, 15)) * (1 + 0.18 * front);
    const tilt = (chance(i, 16) - 0.45) * 0.45;
    arc(
      0,
      0,
      r * 0.96,
      r,
      az - span * 0.5,
      az + span * 0.5,
      yBase - tilt,
      yBase + tilt + 0.16 * (1 - tierFrac),
      0.14 * (1 - 0.4 * k),
    );
    const env = smooth(0, 0.14, k + 0.03) * (1 - smooth(0.45, 1, k));
    const wide = (0.062 + 0.042 * chance(i, 17)) * (0.85 + 0.3 * front) * env;
    if (wide > 0.002) {
      const heat = i % 9 === 0 ? -1 : i % 13 === 0 ? -2 : tier === 2 ? 0.82 + 0.16 * chance(i, 18) : 0.46 + 0.38 * chance(i, 18);
      stroke(p, wide, heat, false);
    }
  }

  // 3. Swirling Van Gogh crest whorls rolling along the upper rim of the expanding shockwave.
  for (let w = 0; w < COUNT.whorl; w++) {
    const start = 0.06 + 0.025 * (w % 4);
    const k = (t - start) / 0.98;
    if (k <= 0 || k >= 1) continue;
    const az = ((w + 0.5) / COUNT.whorl) * TAU + k * 0.25;
    const spin = w % 2 === 0 ? 1 : -1;
    const rCenter = Math.min(maxR - 0.25, wr * 0.95);
    const cx = Math.sin(az) * rCenter;
    const cz = Math.cos(az) * rCenter;
    const cy = Math.max(0.55, dh * (0.68 + 0.16 * Math.cos(az)) + 0.18 * k);
    const tx = Math.cos(az);
    const tz = -Math.sin(az);
    const size = (0.28 + 0.46 * (1 - (1 - k) ** 2)) * (0.85 + 0.25 * chance(w, 21));
    const env = smooth(0, 0.14, k) * (1 - k ** 2.4);
    for (let c = 0; c < COUNT.curl; c++) {
      const arm = c % 2;
      const step = c >> 1;
      for (let j = 0; j < 4; j++) {
        const u = (step + (j / 3) * 1.1) / (COUNT.curl / 2);
        const a = spin * (4.4 * u + t * 5.2) + arm * Math.PI;
        const rad = size * (0.1 + 0.9 * u);
        const localT = Math.cos(a) * rad;
        const localY = Math.sin(a) * rad;
        put(j, cx + tx * localT, cy + localY, cz + tz * localT);
      }
      const wide = size * (0.075 + 0.035 * step) * env;
      if (wide > 0.002) {
        const heat = arm === 0 ? (step === 2 ? -1 : 0.86 - 0.16 * step) : [0.94, 0.66, 0.44][step]!;
        stroke(p, wide, heat, false);
      }
    }
  }

  // 4a. Radiating painted sunburst ribbons sweeping flat across the arena floor (y = 0.052 > 0.03).
  for (let i = 0; i < COUNT.floorRay; i++) {
    const start = 0.08 * chance(i, 31);
    const k = (t - start) / (STAND_SPEC.lasts - start);
    if (k < 0 || k >= 1) continue;
    const a = ((i + 0.55 * chance(i, 32)) / COUNT.floorRay) * TAU + k * 0.22;
    const lead = Math.min(maxR, lerp(0.55, maxR, 1 - (1 - k) ** 2.5) * (0.92 + 0.1 * chance(i, 33)));
    const tail = Math.max(0.28, lead - (0.75 + 1.05 * chance(i, 34)) * (1 - 0.35 * k));
    const bend = (i % 2 === 0 ? 1 : -1) * (0.06 + 0.08 * chance(i, 35));
    for (let j = 0; j < 4; j++) {
      const f = j / 3;
      const r = lerp(tail, lead, f);
      const ang = a + bend * f * f;
      put(j, Math.sin(ang) * r, 0.052, Math.cos(ang) * r);
    }
    const env = smooth(0, 0.1, k + 0.04) * (1 - smooth(0.55, 1, k));
    const wide = (0.078 + 0.048 * chance(i, 36)) * env;
    if (wide > 0.002) {
      const heat = i % 7 === 0 ? -1 : 0.52 + 0.42 * chance(i, 37) * (1 - 0.45 * k);
      stroke(p, wide, heat, true);
    }
  }

  // 4b. Circumferential sweeping floor ribbons trailing the shockwave crest (y = 0.044 > 0.03).
  for (let i = 0; i < COUNT.floorSweep; i++) {
    const outerBand = i % 2 === 0;
    const start = outerBand ? 0.0 : 0.05;
    const k = (t - start) / (STAND_SPEC.lasts - start);
    if (k < 0 || k >= 1) continue;
    const reach = outerBand ? maxR : maxR * 0.78;
    const r = Math.min(maxR, (0.45 + (reach - 0.45) * (1 - (1 - k) ** 2.3)) * (0.94 + 0.09 * chance(i, 41)));
    const a = ((i + 0.6 * chance(i, 42)) / COUNT.floorSweep) * TAU + (outerBand ? 1 : -1) * k * 0.55;
    const sweep = 0.24 + 0.18 * chance(i, 43);
    arc(0, 0, r * 0.97, r, a, a + sweep, 0.044, 0.044);
    const env = smooth(0, 0.12, k + 0.04) * (1 - smooth(0.52, 1, k));
    const wide = (0.088 + 0.044 * chance(i, 44)) * env;
    if (wide > 0.002) {
      const heat = outerBand ? 0.56 + 0.36 * chance(i, 45) : i % 4 === 1 ? -1 : -2;
      stroke(p, wide, heat, true);
    }
  }

  // 5. Heroic stance uplift strokes spiraling gently upward around the banisher.
  for (let i = 0; i < COUNT.stance; i++) {
    const start = 0.08 * chance(i, 51);
    const k = (t - start) / 0.76;
    if (k < 0 || k >= 1) continue;
    const a = i * 2.399 + k * 1.45;
    const r = 0.48 + 0.42 * chance(i, 52) + 0.28 * k;
    const y0 = 0.14 + 0.85 * chance(i, 53) + 0.95 * k;
    arc(chest[0], chest[2], r, r * 0.92, a, a + 0.28, y0, y0 + 0.34 + 0.28 * chance(i, 54), 0.04);
    const env = smooth(0, 0.15, k + 0.03) * (1 - k * k);
    const wide = (0.024 + 0.016 * chance(i, 55)) * env;
    if (wide > 0.002) stroke(p, wide, i % 6 === 0 ? -1 : 0.65 + 0.3 * chance(i, 56), false);
  }
}

/**
 * Generates shimmering protective ward-rim brushstrokes around the lingering golden sanctuary ring (world XZ).
 */
export function drawSanctuaryStrokes(
  sanctuary: { x: number; z: number; t: number; lasts: number; radius: number },
  stroke: StandStroke,
): void {
  const { x, z, t, lasts, radius } = sanctuary;
  if (t < 0 || t >= lasts) return;
  const env = smooth(0, 0.25, t) * (1 - smooth(lasts - 0.55, lasts, t));
  if (env <= 0.01) return;
  const p = new Float32Array(12);
  const put = (i: number, px: number, py: number, pz: number): void => {
    p[i * 3] = px;
    p[i * 3 + 1] = Math.max(0.05, py);
    p[i * 3 + 2] = pz;
  };
  // Its rim is a wreath of long strokes that lie on the floor and turn; what stands up from it are the flames.
  for (let i = 0; i < 54; i++) {
    const lane = i % 3;
    const a0 = (i / 54) * TAU + t * (lane === 1 ? -0.2 : 0.26);
    const span = (TAU / 54) * (2.1 + 0.9 * chance(i, 121));
    const far = radius - 0.2 * lane + 0.1 * (chance(i, 122) - 0.5);
    for (let j = 0; j < 4; j++) {
      const a = a0 + span * (j / 3);
      const r = far + 0.05 * Math.sin((j / 3) * Math.PI);
      put(j, x + Math.sin(a) * r, 0.056 + 0.004 * lane, z + Math.cos(a) * r);
    }
    const wide = (0.05 + 0.03 * chance(i, 123)) * env;
    if (wide > 0.002) stroke(p, wide, i % 9 === 0 ? -1 : 0.5 + 0.42 * chance(i, 124), true);
  }
}

/**
 * Generates swirling golden star-motes erupting from the banisher's palm and shockwave rim.
 * Every spark stays strictly above the floor (`y - size >= 0.03`).
 */
export function drawStandSparks(t: number, palm: V3, _chest: V3, spark: StandSpark, upgraded = false): void {
  if (t < 0 || t >= STAND_SPEC.lasts) return;
  const maxR = upgraded ? STAND_SPEC.upgradedRadius : STAND_SPEC.radius;
  const wr = waveRadius(t, upgraded);
  const dh = domeHeight(t, upgraded);

  // 1. Immediate spray of bright star-motes bursting outward from the raised palm.
  for (let i = 0; i < SPARK_COUNT.palm; i++) {
    const start = 0.05 * chance(i, 71);
    const k = (t - start) / 0.56;
    if (k < 0 || k >= 1) continue;
    const az = i * 2.399 + k * 1.8;
    const elev = lerp(-0.15, 0.85, chance(i, 72));
    const dist = (0.08 + 2.4 * (1 - (1 - k) ** 2.2)) * (0.65 + 0.55 * chance(i, 73));
    const size = (0.055 + 0.065 * chance(i, 74)) * smooth(0, 0.12, k + 0.04) * (1 - k ** 1.8) * (0.85 + 0.15 * Math.sin(t * 28 + i));
    if (size < 0.004) continue;
    const x = palm[0] + Math.sin(az) * Math.cos(elev) * dist;
    const y = Math.max(size + 0.04, palm[1] + Math.sin(elev) * dist + 0.25 * k);
    const z = palm[2] + Math.cos(az) * Math.cos(elev) * dist;
    spark(x, y, z, size, i % 5 === 0 ? -1 : 0.65 + 0.35 * chance(i, 75), az + t * 3.5);
  }

  // 2. Swirling shockwave rim stars riding outward from 0.45 m to 6.5 m.
  for (let i = 0; i < SPARK_COUNT.rim; i++) {
    const start = 0.02 + 0.08 * chance(i, 81);
    const k = (t - start) / (STAND_SPEC.lasts - start);
    if (k < 0 || k >= 1) continue;
    const az = ((i + 0.5 * chance(i, 82)) / SPARK_COUNT.rim) * TAU + k * (i % 2 === 0 ? 0.9 : -0.7);
    const r = Math.min(maxR, wr * (0.78 + 0.24 * chance(i, 83)));
    const size = (0.065 + 0.075 * chance(i, 84)) * smooth(0, 0.14, k + 0.03) * (1 - k ** 2.2) * (0.82 + 0.18 * Math.sin(t * 24 + i * 1.7));
    if (size < 0.004) continue;
    const y = Math.max(size + 0.05, 0.25 + dh * (0.35 + 0.72 * chance(i, 85)) + 0.55 * k);
    spark(Math.sin(az) * r, y, Math.cos(az) * r, size, i % 6 === 0 ? -1 : i % 11 === 0 ? -2 : 0.55 + 0.42 * chance(i, 86), az + t * 4);
  }

  // 3. Floor sunburst embers skimming cleanly above the floor ring.
  for (let i = 0; i < SPARK_COUNT.floor; i++) {
    const start = 0.06 * chance(i, 91);
    const k = (t - start) / (STAND_SPEC.lasts - start);
    if (k < 0 || k >= 1) continue;
    const az = i * 2.399 + k * 1.3;
    const r = Math.min(maxR, (0.5 + (maxR - 0.5) * (1 - (1 - k) ** 2.2)) * (0.65 + 0.35 * chance(i, 92)));
    const size = (0.048 + 0.052 * chance(i, 93)) * smooth(0, 0.12, k + 0.04) * (1 - k * k);
    if (size < 0.004) continue;
    const y = Math.max(size + 0.05, 0.14 + 0.48 * chance(i, 94) + 0.32 * Math.sin(k * Math.PI));
    spark(Math.sin(az) * r, y, Math.cos(az) * r, size, i % 4 === 0 ? -1 : 0.5 + 0.45 * chance(i, 95), az - t * 3);
  }
}
