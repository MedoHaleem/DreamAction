import { aimClearance, activeAt, BLANKET_SPEC, breatheAt, chance, clamp, envelopeAt, leaveAt, lerp, phaseAt, pulseAgeAt, radiusAt, ringSpinAt, smooth, TAU } from "./blanket-pose";
import type { SpellScene } from "./spell";

/**
 * Generates all painted brushstrokes and rising star-motes for Weighted Blanket.
 * Everything centers dynamically on `{scene.hero.x, scene.hero.z}` and keeps the forward
 * crosshair corridor unobstructed while keeping every vertex strictly above the stone floor.
 */

export const RIBBON_PIECES = 7;
export const MOST_STROKES = 720;
export const MOST_MOTES = 220;

export type EmitStroke = (points: Float32Array, halfWidth: number, tone: number, flat: boolean, seed: number) => void;
export type EmitMote = (x: number, y: number, z: number, size: number, tone: number, turn: number) => void;

const COUNTS = {
  floorBorder: 36,
  outerStitch: 36,
  innerStitch: 24,
  cardinalKnots: 8,
  floorSeams: 32,
  rimCurls: 66,
  unfurl: 24,
  risingMotes: 72,
} as const;

const MIN_Y = 0.04;

export class BlanketStrokes {
  private readonly p = new Float32Array(12);

  drawStrokes(t: number, scene: SpellScene, emit: EmitStroke): void {
    const upgraded = Boolean(scene.upgraded);
    const lasts = scene.duration ?? (upgraded ? BLANKET_SPEC.upgradedLasts : BLANKET_SPEC.lasts);
    const maxR = upgraded ? BLANKET_SPEC.upgradedRadius : BLANKET_SPEC.radius;
    if (!activeAt(t, lasts)) return;
    const env = envelopeAt(t, lasts);
    if (env <= 1e-4) return;

    const { hero, eye, clock } = scene;
    const cx = hero.x;
    const cz = hero.z;
    const R = radiusAt(t, lasts, maxR);
    const phase = phaseAt(t, clock);
    const breath = breatheAt(t, clock);
    const spin = ringSpinAt(t, clock);
    const { p } = this;

    const put = (i: number, x: number, y: number, z: number, minY = MIN_Y): void => {
      p[i * 3] = x;
      p[i * 3 + 1] = Math.max(minY, y);
      p[i * 3 + 2] = z;
    };

    /** Curved arc on the stone floor at height y0..y1 around (cx, cz). */
    const floorArc = (r0: number, r1: number, a0: number, a1: number, y0: number, y1: number): void => {
      for (let i = 0; i < 4; i++) {
        const k = i / 3;
        const a = lerp(a0, a1, k);
        const r = lerp(r0, r1, k);
        put(i, cx + Math.sin(a) * r, lerp(y0, y1, k), cz + Math.cos(a) * r, MIN_Y);
      }
    };

    // 1. Floor sanctuary anchor ring (radius = 3.5 m, y = 0.04..0.12 m)
    // 1a. Deep twilight-indigo quilted outer border strokes.
    for (let i = 0; i < COUNTS.floorBorder; i++) {
      const a = (i / COUNTS.floorBorder) * TAU + spin * 0.25 + (chance(i, 1) - 0.5) * 0.06;
      const reach = (TAU / COUNTS.floorBorder) * (0.76 + 0.32 * chance(i, 2));
      const r = R + (chance(i, 3) - 0.5) * 0.08;
      const y = 0.046 + 0.014 * chance(i, 4);
      floorArc(r, r + (chance(i, 5) - 0.5) * 0.03, a, a + reach, y, y);
      const wide = (0.065 + 0.025 * chance(i, 6)) * env;
      if (wide > 0.002) emit(p, wide, -0.92 + 0.36 * chance(i, 7), true, 1 + i * 1.37);
    }

    // 1b. Gently rotating golden running-stitch arcs on the exact 3.5 m boundary.
    for (let i = 0; i < COUNTS.outerStitch; i++) {
      const a = (i / COUNTS.outerStitch) * TAU + spin;
      const reach = (TAU / COUNTS.outerStitch) * (0.58 + 0.14 * chance(i, 11));
      const y = 0.074 + 0.012 * chance(i, 12);
      const pulse = 0.9 + 0.14 * Math.sin(phase * 1.8 + i * 0.7);
      floorArc(R, R, a, a + reach, y, y);
      const wide = (0.042 + 0.012 * chance(i, 13)) * env * pulse;
      if (wide > 0.002) emit(p, wide, 0.52 + 0.38 * chance(i, 14), true, 40 + i * 1.91);
    }

    // 1c. Counter-rotating inner companion stitch-arcs (r ~ 3.22 m).
    for (let i = 0; i < COUNTS.innerStitch; i++) {
      const a = (i / COUNTS.innerStitch) * TAU - spin * 0.65 + 0.13;
      const reach = (TAU / COUNTS.innerStitch) * (0.52 + 0.18 * chance(i, 21));
      const r = R * 0.92;
      const y = 0.06 + 0.01 * chance(i, 22);
      floorArc(r, r, a, a + reach, y, y);
      const wide = (0.03 + 0.01 * chance(i, 23)) * env;
      const tone = i % 3 === 0 ? -0.25 : 0.38 + 0.32 * chance(i, 24);
      if (wide > 0.002) emit(p, wide, tone, true, 80 + i * 2.13);
    }

    // 1d. 8 cardinal & intercardinal star-knots right on the 3.5 m boundary (y = 0.09..0.115 m).
    for (let i = 0; i < COUNTS.cardinalKnots; i++) {
      const cardinal = i % 2 === 0;
      const a = (i / COUNTS.cardinalKnots) * TAU + spin * 0.5;
      const [sa, ca] = [Math.sin(a), Math.cos(a)];
      const [kx, kz] = [cx + sa * R, cz + ca * R];
      const rays = cardinal ? 4 : 2;
      const span = (cardinal ? 0.3 : 0.2) * (0.92 + 0.1 * breath);
      const y = cardinal ? 0.102 : 0.092;
      for (let r = 0; r < rays; r++) {
        const dir = a + (r / rays) * Math.PI + (cardinal ? 0 : Math.PI * 0.25);
        const [dx, dz] = [Math.sin(dir) * span, Math.cos(dir) * span];
        for (let j = 0; j < 4; j++) {
          const u = (j / 3) * 2 - 1;
          put(j, kx + dx * u, y + (1 - u * u) * 0.012, kz + dz * u, MIN_Y);
        }
        const wide = (cardinal ? 0.032 : 0.024) * env;
        if (wide > 0.002) emit(p, wide, cardinal ? 0.78 + 0.18 * (r % 2) : 0.56, true, 120 + i * 7 + r * 1.7);
      }
    }

    // 1e. Subtle quilted inner floor seams linking footing to the 8 boundary knots.
    for (let i = 0; i < COUNTS.floorSeams; i++) {
      const spoke = i % 8;
      const step = Math.floor(i / 8); // 0..3
      const aBase = (spoke / 8) * TAU + spin * 0.5;
      const r0 = lerp(0.88, R * 0.88, step / 4);
      const r1 = lerp(0.88, R * 0.88, (step + 0.82) / 4);
      const sway = (step % 2 === 0 ? 1 : -1) * 0.16;
      const y = 0.044 + 0.01 * chance(i, 31);
      for (let j = 0; j < 4; j++) {
        const k = j / 3;
        const rr = lerp(r0, r1, k);
        const aa = aBase + sway * Math.sin(k * Math.PI);
        put(j, cx + Math.sin(aa) * rr, y, cz + Math.cos(aa) * rr, MIN_Y);
      }
      const wide = (0.024 + 0.008 * chance(i, 32)) * env;
      const tone = step % 2 === 0 ? -0.68 + 0.25 * chance(i, 33) : 0.34 + 0.26 * chance(i, 34);
      if (wide > 0.002) emit(p, wide, tone, true, 160 + i * 1.63);
    }

    // The blanket itself is cloth: see `blanket-cloak.ts`.
    const fade = 1 - leaveAt(t, lasts);

    // 2. Low curls that lean in from the rim, like the edge of something soft turned up: nothing hangs over his head or his aim.
    for (let i = 0; i < COUNTS.rimCurls; i++) {
      const isGold = i % 3 === 0;
      const a0 = (i / COUNTS.rimCurls) * TAU + spin * 0.5 + (chance(i, 61) - 0.5) * 0.05;
      const tall = (0.3 + 0.3 * chance(i, 62)) * (0.86 + 0.14 * Math.sin(phase * 1.7 + i * 1.3)) * (upgraded ? 1.3 : 1);
      const wideBase = (isGold ? 0.03 : 0.044) * env;
      const floorSafe = Math.max(0.1, wideBase * 1.5 + 0.04);
      for (let j = 0; j < 4; j++) {
        const k = j / 3;
        const a = a0 + k * (0.42 / R) * 1.6;
        const r = R - 0.34 * k * k;
        put(j, cx + Math.sin(a) * r, floorSafe + tall * Math.sin(k * 2.1), cz + Math.cos(a) * r, floorSafe);
      }
      const wide = wideBase * aimClearance(p[3]!, p[4]!, p[5]!, hero, eye);
      if (wide > 0.002) emit(p, wide, isGold ? 0.5 + 0.4 * chance(i, 63) : -0.8 + 0.62 * chance(i, 64), false, 410 + i * 2.07);
    }

    // 3. Soft unfurling / settling golden ribbons during enter (0..0.6 s) and leave.
    const enterWisp = smooth(0, 0.14, t) * (1 - smooth(0.28, 0.62, t));
    const leaveWisp = smooth(lasts - BLANKET_SPEC.leave - 0.05, lasts - BLANKET_SPEC.leave + 0.18, t) * fade;
    const wisp = Math.max(enterWisp, leaveWisp);
    if (wisp > 0.02) {
      const leaving = leaveWisp > enterWisp;
      const prog = leaving
        ? clamp((t - (lasts - BLANKET_SPEC.leave)) / BLANKET_SPEC.leave, 0, 1)
        : clamp(t / 0.62, 0, 1);
      for (let i = 0; i < COUNTS.unfurl; i++) {
        const a0 = (i / COUNTS.unfurl) * TAU + prog * 1.4;
        const wideBase = (0.024 + 0.014 * chance(i, 71)) * wisp;
        const floorSafe = Math.max(0.14, wideBase * 1.5 + 0.05);
        let midX = 0;
        let midY = 0;
        let midZ = 0;
        for (let j = 0; j < 4; j++) {
          const k = j / 3;
          const r = leaving
            ? lerp(R * 0.92, 1.35, prog) * (0.85 + 0.15 * chance(i, 72))
            : lerp(0.8, R * 0.98, Math.min(1, prog * 1.15)) * (0.75 + 0.25 * k);
          const a = a0 + k * 0.48;
          const y = leaving
            ? 0.35 + (1.4 + 1.1 * chance(i, 73)) * prog + 0.35 * k
            : lerp(1.35, 0.22, prog) + 0.45 * Math.sin(k * Math.PI) * (1 - prog * 0.5);
          const x = cx + Math.sin(a) * r;
          const z = cz + Math.cos(a) * r;
          put(j, x, y, z, floorSafe);
          if (j === 1) [midX, midY, midZ] = [x, Math.max(floorSafe, y), z];
        }
        const clear = aimClearance(midX, midY, midZ, hero, eye);
        const wide = wideBase * clear;
        if (wide > 0.002) {
          emit(p, wide, i % 3 === 0 ? -0.35 : 0.64 + 0.3 * chance(i, 74), false, 520 + i * 2.41);
        }
      }
    }

    if (!upgraded) return;

    // 4. Upgraded Starlit Cocoon: two comets of starlight circle him at the knee and at the hip.
    for (let strand = 0; strand < 2; strand++) {
      const turn = phase * (strand === 0 ? 0.9 : -0.7);
      for (let seg = 0; seg < 14; seg++) {
        const a0 = (seg / 14) * TAU * 0.36 + turn + strand * 2.4;
        for (let j = 0; j < 4; j++) {
          const a = a0 + (j / 3) * (TAU / 14) * 0.62;
          const r = 1.12 + strand * 0.16 + 0.06 * Math.sin(a * 3 + phase);
          put(j, cx + Math.sin(a) * r, 0.42 + strand * 0.34 + 0.13 * Math.sin(a * 2 - turn * 2 + strand), cz + Math.cos(a) * r, 0.16);
        }
        // Thick where it leads, a thread where it ends.
        const lead = strand === 0 ? (seg + 1) / 14 : 1 - seg / 14;
        const wide = (0.006 + 0.034 * lead * lead) * env * aimClearance(p[3]!, p[4]!, p[5]!, hero, eye);
        if (wide > 0.002) emit(p, wide, 0.5 + 0.45 * lead, false, 640 + (strand * 14 + seg) * 2.1);
      }
    }

    // 5. Crests that ride over the pulse on the floor, every 1.5 s.
    const pAge = pulseAgeAt(t, clock, scene.pulseAt);
    if (pAge >= 0) {
      const pk = clamp(pAge / 0.85, 0, 1);
      const out = 1 - (1 - pk) ** 2.1;
      const pR = lerp(0.85, R, out);
      const pEnv = smooth(0, 0.08, pk) * (1 - smooth(0.45, 1, pk)) * env;
      if (pEnv > 0.02) {
        for (let i = 0; i < 42; i++) {
          const a0 = (i / 42) * TAU + pk * 0.38;
          const span = (TAU / 42) * 1.05;
          if (i % 2 === 0) {
            const yCrest = 0.32 + 0.42 * Math.sin(pk * Math.PI);
            const mx = cx + Math.sin(a0 + span * 0.5) * pR;
            const mz = cz + Math.cos(a0 + span * 0.5) * pR;
            const clear = aimClearance(mx, yCrest, mz, hero, eye);
            if (clear > 0.15) {
              floorArc(pR * 0.97, pR, a0, a0 + span * 1.15, yCrest, yCrest + 0.08);
              emit(p, 0.036 * pEnv * clear, 0.82, false, 840 + i * 2.3);
            }
          }
        }
      }
    }
  }

  drawMotes(t: number, scene: SpellScene, emit: EmitMote): void {
    const upgraded = Boolean(scene.upgraded);
    const lasts = scene.duration ?? (upgraded ? BLANKET_SPEC.upgradedLasts : BLANKET_SPEC.lasts);
    const maxR = upgraded ? BLANKET_SPEC.upgradedRadius : BLANKET_SPEC.radius;
    if (!activeAt(t, lasts)) return;
    const env = envelopeAt(t, lasts);
    if (env <= 1e-4) return;

    const { hero, eye, clock } = scene;
    const cx = hero.x;
    const cz = hero.z;
    const R = radiusAt(t, lasts, maxR);
    const phase = phaseAt(t, clock);
    const spin = ringSpinAt(t, clock);

    // 1. Slowly rising warm amber star-motes drifting inside the sanctuary (72 motes).
    for (let i = 0; i < COUNTS.risingMotes; i++) {
      const seed = chance(i, 81);
      const speed = 0.11 + 0.1 * chance(i, 82);
      const raw = seed + phase * speed;
      const u = raw - Math.floor(raw); // smooth cyclic life 0..1
      const life = smooth(0, 0.18, u) * (1 - smooth(0.76, 1, u));
      if (life <= 0.01) continue;

      const r = lerp(0.82, Math.max(1.2, R - 0.12), Math.sqrt(chance(i, 83)));
      const a = chance(i, 84) * TAU + phase * (0.14 + 0.1 * chance(i, 85)) + Math.sin(u * Math.PI) * 0.32;
      const x = cx + Math.sin(a) * r;
      const z = cz + Math.cos(a) * r;
      const y = lerp(0.24, 2.68, u);
      const clear = aimClearance(x, y, z, hero, eye);
      const twinkle = 0.78 + 0.22 * Math.sin(phase * 3.4 + i * 2.1);
      const size = (0.022 + 0.026 * chance(i, 86)) * life * env * clear * twinkle;
      if (size <= 0.002) continue;
      // Ensure rotated billboard corners stay safely above floor.
      const safeY = Math.max(y, size * 1.5 + 0.03);
      const tone = i % 7 === 0 ? -0.22 : 0.36 + 0.58 * chance(i, 87);
      const turn = chance(i, 88) * TAU + phase * 0.45 * (i % 2 === 0 ? 1 : -1);
      emit(x, safeY, z, size, tone, turn);
    }

    // 2. 8 glowing golden star-knots positioned on the 3.5 m anchor ring (y ~ 0.105 m).
    for (let i = 0; i < COUNTS.cardinalKnots; i++) {
      const cardinal = i % 2 === 0;
      const a = (i / COUNTS.cardinalKnots) * TAU + spin * 0.5;
      const x = cx + Math.sin(a) * R;
      const z = cz + Math.cos(a) * R;
      const pulse = 0.88 + 0.16 * Math.sin(phase * 2.2 + i * 0.9);
      const size = (cardinal ? 0.052 : 0.036) * env * pulse;
      if (size <= 0.002) continue;
      // y = 0.11 m with size <= 0.055 m -> lowest rotated corner >= 0.03 m > 0.
      const y = Math.max(cardinal ? 0.112 : 0.098, size * 1.5 + 0.025);
      emit(x, y, z, size, cardinal ? 0.86 : 0.62, a + phase * 0.35);
    }

    if (!upgraded) return;

    // 3. Upgraded Starlit Cocoon: radiant hearth-gold starlight pulse sparks expanding with the 1.5s wave!
    const pAge = pulseAgeAt(t, clock, scene.pulseAt);
    if (pAge >= 0) {
      const pk = clamp(pAge / 0.85, 0, 1);
      const out = 1 - (1 - pk) ** 2.1;
      const pR = lerp(0.85, R, out);
      const pEnv = Math.sin(pk * Math.PI) * env;
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * TAU + pk * 0.7;
        const r = pR * (0.9 + 0.14 * chance(i, 151));
        const x = cx + Math.sin(a) * r;
        const z = cz + Math.cos(a) * r;
        const y = 0.22 + 1.15 * chance(i, 152) * Math.sin(pk * Math.PI);
        const clear = aimClearance(x, y, z, hero, eye);
        const size = (0.042 + 0.038 * chance(i, 153)) * pEnv * clear;
        if (size <= 0.003) continue;
        emit(x, Math.max(y, size * 1.5 + 0.04), z, size, i % 5 === 0 ? -0.15 : 0.86 + 0.14 * chance(i, 154), a + phase);
      }
    }
  }
}
