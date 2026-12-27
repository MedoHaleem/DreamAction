import * as THREE from "three";
import {
  ApplyForce,
  AxisAngleGenerator,
  Bezier,
  CircleEmitter,
  ColorOverLife,
  ColorRange,
  ConeEmitter,
  ConstantColor,
  ConstantValue,
  EulerGenerator,
  IntervalValue,
  Noise,
  OrbitOverLife,
  PiecewiseBezier,
  PointEmitter,
  RenderMode,
  Rotation3DOverLife,
  RotationOverLife,
  SizeOverLife,
  SpeedOverLife,
  SphereEmitter,
  WidthOverLength,
  type ParticleSystemParameters,
} from "three.quarks";
import type { V3 } from "../../../src/arena/banisher";
import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import { SHOT_DURATIONS, type ShotInput } from "../shots";
import { ATLAS_TILES_U, ATLAS_TILES_V, Tile, type VfxAtlas } from "./atlas";
import {
  hdr3,
  makeGradient,
  orientAlong,
  q3,
  q4,
  safeConstantSpeed,
  safeIntervalSpeed,
  type MoverHandle,
  type MoverPool,
  type QuarksStage,
  type SystemPool,
} from "./pool";

/**
 * AAA `three.quarks` Weapon VFX for the Solar Trio (Base & Upgraded):
 * 1. The Lamplighter  — Base street-lantern flame bolts & Upgraded dual-wield Twin Gilded Infernos
 * 2. The Crescent     — Base 9-pellet lunar scatter & Upgraded 14-pellet Piercing Eclipse + Colossal Moon-Scythe
 * 3. The Telescope    — Base piercing celestial orrery rail & Upgraded Singularity + Constellation Resonance Chains
 *
 * Calibrated through the exact `GRADE` tonemapper (`v = 1.62*x; s = v*(1+0.12*v)/(1+0.62*v); pow(s, 1/2.2)`):
 * colored additive meshes/sheaths/trails stay at `<= 1.35` major channel with low minor channels so
 * brass gold (`~(0.97, 0.74, 0.34)`), fiery amber (`~(1.00, 0.69, 0.28)`), cool moon-silver
 * (`~(0.82, 0.89, 1.00)`), and royal cobalt (`~(0.38, 0.60, 1.00)`) keep true saturated hues without cream clipping.
 *
 * Draw-call budget: strictly 6 shared GPU batches across all 6 variants
 * (BillBoard matAdd, StretchedBillBoard matAdd, BillBoard matAlpha, Trail matTrailAdd,
 *  Mesh geoCrescentBlade, Mesh geoAstrolabeRing), merging seamlessly with other QuarksStage consumers.
 */

export interface SolarVfxContext {
  readonly muzzle: V3;
  readonly muzzleLeft?: V3;
  readonly eye: V3;
  readonly pitch: number;
  readonly yaw: number;
  readonly floorY: number;
}

export interface SolarWeaponVfx {
  /** Handles "lamplighter", "crescent", and "telescope" shots (ignores others). */
  fire(shot: ShotInput): void;
  /** Advances moving projectile trails/beams/rings/arcs and anchors fresh shots to live muzzle. */
  update(dt: number, ctx: SolarVfxContext): void;
  /** Immediately stops/clears all active solar weapon effects and pooled emitters. */
  clear(): void;
  /** Current active counts (kept consistent for ShotVisuals.active reporting). */
  readonly active: {
    readonly shots: number;
    readonly flares: number;
    readonly motes: number;
  };
}

// ---------- Calibrated Linear HDR Palettes (Exact GRADE 1.62x + Soft Shoulder + 1/2.2 Gamma) ----------

// The Lamplighter: warm ivory razor core, rich streetlamp gold, deep fiery amber sheath & furnace crimson.
const LAMP_IVORY = q3(1.45, 1.12, 0.48);
const LAMP_GOLD = q3(1.0, 0.46, 0.06);
const LAMP_AMBER = q3(1.15, 0.34, 0.04);
const LAMP_EMBER = q3(1.1, 0.2, 0.02);
const LAMP_CRIMSON = q3(1.15, 0.12, 0.03);
const LAMP_SMOKE: Rgb = hex("#d8a86a");

// The Crescent: true hammered lunar brass gold, cool luminous moon-silver, cold lunar rim & pale gunsmoke.
const CRESCENT_GOLD = q3(0.95, 0.42, 0.06);
const CRESCENT_AMBER = q3(1.05, 0.32, 0.04);
const CRESCENT_SILVER = q3(0.56, 0.72, 1.15);
const CRESCENT_RIM = q3(0.18, 0.44, 1.25);
const CRESCENT_COBALT = q3(0.1, 0.28, 1.3);
const CRESCENT_SMOKE: Rgb = hex("#b9ccf0");

// The Telescope: razor starlight ivory, deep Van Gogh royal cobalt, hammered brass orrery & celestial cyan.
const SCOPE_IVORY = q3(1.38, 1.32, 1.02);
const SCOPE_BOLT_CORE = q3(0.75, 1.18, 1.5);
const SCOPE_COBALT = q3(0.08, 0.24, 1.35);
const SCOPE_BRASS = q3(0.95, 0.42, 0.06);
const SCOPE_CYAN = q3(0.08, 0.85, 1.35);

/** Exported GRADE-calibrated linear HDR color stops for deterministic tonemap verification. */
export const SOLAR_PALETTE = {
  LAMP_IVORY,
  LAMP_GOLD,
  LAMP_AMBER,
  LAMP_EMBER,
  LAMP_CRIMSON,
  CRESCENT_GOLD,
  CRESCENT_AMBER,
  CRESCENT_SILVER,
  CRESCENT_RIM,
  CRESCENT_COBALT,
  SCOPE_IVORY,
  SCOPE_BOLT_CORE,
  SCOPE_COBALT,
  SCOPE_BRASS,
  SCOPE_CYAN,
} as const;

// ---------- Math & Geometry Constants (Zero Per-Frame Allocation Scratch) ----------

const MAX_DT = 0.1;
const MAX_ACTIVE_SHOTS = 40;
const MAX_ACTIVE_FLARES = 36;
const MAX_ACTIVE_WAVES = 4;
const MAX_ACTIVE_ARCS = 16;
const CRESCENT_BLAST_THROTTLE = 0.045;
const SCYTHE_ROLL = 0.34;
const LIGHTNING_SEGMENTS = 6;
const LIGHTNING_FLICKER_STEP = 0.055;

const UP = new THREE.Vector3(0, 1, 0);
const ALT_UP = new THREE.Vector3(1, 0, 0);
const LOCAL_Z = new THREE.Vector3(0, 0, 1);

// Pre-computed local orientation mapping geoCrescentBlade (curved XY, apex +X, thin Z)
// to bow forward along +Z with a 0.34 rad diagonal scythe slash roll.
const Q_SCYTHE_LOCAL = new THREE.Quaternion()
  .setFromAxisAngle(LOCAL_Z, Math.PI * 0.5 - SCYTHE_ROLL)
  .multiply(new THREE.Quaternion().setFromAxisAngle(UP, -Math.PI * 0.5));

const _vDir = new THREE.Vector3();
const _vRight = new THREE.Vector3();
const _vUp = new THREE.Vector3();
const _qOrient = new THREE.Quaternion();
const _qCombined = new THREE.Quaternion();
const _ptA: [number, number, number] = [0, 0, 0];
const _ptB: [number, number, number] = [0, 0, 0];
const _ptMid: [number, number, number] = [0, 0, 0];
const _arcPts: Array<[number, number, number]> = Array.from({ length: LIGHTNING_SEGMENTS + 1 }, () => [0, 0, 0]);
const ROT_ZERO = new ConstantValue(0);
const ROT_PI = new ConstantValue(Math.PI);

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const easeOutCubic = (u: number): number => 1 - (1 - clamp(u, 0, 1)) ** 3;

function toQ4(c: { x: number; y: number; z: number }, alpha = 1): ReturnType<typeof q4> {
  return q4(c.x, c.y, c.z, alpha);
}

function makeRng(seed = 9001): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function basisOf(dir: THREE.Vector3, right: THREE.Vector3, upOrtho: THREE.Vector3): void {
  const ref = Math.abs(dir.y) > 0.92 ? ALT_UP : UP;
  right.crossVectors(dir, ref).normalize();
  upOrtho.crossVectors(right, dir).normalize();
}

function aimDirection(ctx: SolarVfxContext, out: THREE.Vector3): THREE.Vector3 {
  const cp = Math.cos(ctx.pitch);
  out.set(-Math.sin(ctx.yaw) * cp, Math.sin(ctx.pitch), -Math.cos(ctx.yaw) * cp);
  if (out.lengthSq() < 1e-8) out.set(0, 0, 1);
  return out.normalize();
}

function safeRay(
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  ctx: SolarVfxContext,
  dirOut: THREE.Vector3,
): number {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  const dist = Math.hypot(dx, dy, dz);
  if (!Number.isFinite(dist) || dist < 1e-4) {
    aimDirection(ctx, dirOut);
    return 0;
  }
  dirOut.set(dx / dist, dy / dist, dz / dist);
  return dist;
}

function offsetTowardEye(
  at: readonly [number, number, number],
  eye: V3,
  distToward: number,
  liftY: number,
  out: [number, number, number],
): [number, number, number] {
  const dx = eye[0] - at[0];
  const dy = eye[1] - at[1];
  const dz = eye[2] - at[2];
  const len = Math.hypot(dx, dy, dz);
  if (!Number.isFinite(len) || len < 1e-4) {
    out[0] = at[0];
    out[1] = at[1] + liftY;
    out[2] = at[2];
    return out;
  }
  const inv = 1 / len;
  out[0] = at[0] + dx * inv * distToward;
  out[1] = at[1] + liftY + dy * inv * distToward * 0.45;
  out[2] = at[2] + dz * inv * distToward;
  return out;
}

function bezierCurve(p0: number, p1: number, p2: number, p3: number): PiecewiseBezier {
  return new PiecewiseBezier([[new Bezier(p0, p1, p2, p3), 0]]);
}

function pinnedBeamSpeed(): SpeedOverLife {
  // Keeps velocity vector strictly non-zero for StretchedBillBoard orientation while holding position stationary.
  return new SpeedOverLife(bezierCurve(0, 0, 0, 0));
}

function whiteAlphaFade(peakAlpha = 1, hold = 0.25): ColorOverLife {
  return new ColorOverLife(
    makeGradient(
      [
        [q3(1, 1, 1), 0],
        [q3(0.95, 0.95, 0.95), 0.6],
        [q3(0.75, 0.75, 0.75), 1],
      ],
      [
        [peakAlpha, 0],
        [peakAlpha, hold],
        [0, 1],
      ],
    ),
  );
}

// ---------- Internal Active Effect Trackers ----------

type SolarWeaponName = "lamplighter" | "crescent" | "telescope";

interface ActiveProjectile {
  weapon: SolarWeaponName;
  from: [number, number, number];
  to: [number, number, number];
  t: number;
  lasts: number;
  upgraded: boolean;
  hand: "right" | "left";
  phase: number;
  span: number;
  launched: boolean;
  triggerMuzzle: boolean;
  /** Primary trail / core / blade movers owned by this shot until release. */
  movers: MoverHandle[];
}

interface ActiveWave {
  from: [number, number, number];
  dir: [number, number, number];
  range: number;
  t: number;
  lasts: number;
  phase: number;
  launched: boolean;
  scytheMesh: MoverHandle | null;
  scytheAura: MoverHandle | null;
  trailCenter: MoverHandle | null;
  trailHornL: MoverHandle | null;
  trailHornR: MoverHandle | null;
  stardust: MoverHandle | null;
}

interface ActiveResonanceArc {
  from: [number, number, number];
  to: [number, number, number];
  t: number;
  lasts: number;
  seed: number;
  flickerIndex: number;
  launched: boolean;
  trail: MoverHandle | null;
}

interface ActiveFlare {
  kind: "lamp" | "crescent" | "scope" | "resonance";
  at: [number, number, number];
  t: number;
  lasts: number;
  upgraded: boolean;
  triggered: boolean;
  pendingMotes: number;
}

interface PendingMuzzleBlast {
  weapon: "crescent";
  from: [number, number, number];
  to: [number, number, number];
  upgraded: boolean;
}

// ---------- Factory ----------

export function createSolarWeaponVfx(stage: QuarksStage): SolarWeaponVfx {
  const rand = makeRng(4207);

  // Track every pool we own so `clear()` stops ONLY solar pools (never wiping other weapon/combat pools).
  const allSystemPools: SystemPool[] = [];
  const allMoverPools: MoverPool[] = [];
  const moteTrackedPools: Array<SystemPool | MoverPool> = [];

  const makePool = (
    size: number,
    factory: (a: VfxAtlas) => ParticleSystemParameters,
    trackAsMotes = false,
  ): SystemPool => {
    const pool = stage.createPool(size, factory);
    allSystemPools.push(pool);
    if (trackAsMotes) moteTrackedPools.push(pool);
    return pool;
  };

  const makeMover = (
    size: number,
    factory: (a: VfxAtlas) => ParticleSystemParameters,
    trackAsMotes = false,
  ): MoverPool => {
    const pool = stage.createMoverPool(size, factory);
    allMoverPools.push(pool);
    if (trackAsMotes) moteTrackedPools.push(pool);
    return pool;
  };

  // ============================================================================================
  // 1. THE LAMPLIGHTER POOLS (Base Lantern Bolt + Upgraded Dual-Wield Twin Gilded Infernos)
  // ============================================================================================

  // Base muzzle: blazing 4-point warm streetlamp cross-flare (saturated gold-amber rays).
  const lampMuzzleStarBase = makePool(4, (a) => ({
    duration: 0.12,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.11),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.62),
    startRotation: new IntervalValue(-0.18, 0.18),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.STAR_4),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierCurve(0.45, 1.15, 0.82, 0.05)),
      new RotationOverLife(new ConstantValue(2.4)),
      new ColorOverLife(
        makeGradient(
          [
            [LAMP_GOLD, 0],
            [LAMP_AMBER, 0.42],
            [LAMP_EMBER, 1],
          ],
          [
            [0.92, 0],
            [0.78, 0.45],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Upgraded muzzle: dramatic 8-point double-star gilded furnace flash (rich molten gold -> furnace crimson).
  const lampMuzzleStarUp = makePool(6, (a) => ({
    duration: 0.15,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.14),
    startSpeed: new ConstantValue(0),
    startSize: new IntervalValue(0.72, 0.94),
    startRotation: new IntervalValue(0, Math.PI * 0.5),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.STAR_8),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierCurve(0.52, 1.22, 0.88, 0.08)),
      new RotationOverLife(new IntervalValue(-4.2, 4.2)),
      new ColorOverLife(
        makeGradient(
          [
            [LAMP_GOLD, 0],
            [LAMP_AMBER, 0.38],
            [LAMP_CRIMSON, 1],
          ],
          [
            [0.95, 0],
            [0.82, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Muzzle swirling impasto flame crown (saturated amber-gold petals orbiting the barrel axis).
  const lampMuzzleFlame = makePool(6, (a) => ({
    duration: 0.14,
    looping: false,
    worldSpace: false,
    shape: new CircleEmitter({ radius: 0.075, thickness: 0.55 }),
    startLife: new IntervalValue(0.1, 0.14),
    startSpeed: new IntervalValue(0.55, 1.45),
    startSize: new IntervalValue(0.24, 0.36),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.FLAME_WISP),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(5), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierCurve(0.5, 1.12, 0.78, 0.05)),
      new RotationOverLife(new IntervalValue(-7.5, 7.5)),
      new OrbitOverLife(new ConstantValue(7.0), q3(0, 0, 1)),
      new ColorOverLife(
        makeGradient(
          [
            [LAMP_GOLD, 0],
            [LAMP_AMBER, 0.42],
            [LAMP_EMBER, 1],
          ],
          [
            [0.85, 0],
            [0.68, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Base muzzle ConeEmitter blast of 14 velocity-stretched golden wick sparks.
  const lampMuzzleSparksBase = makePool(
    4,
    (a) => ({
      duration: 0.24,
      looping: false,
      worldSpace: true,
      shape: new ConeEmitter({ radius: 0.03, angle: 0.44 }),
      startLife: new IntervalValue(0.14, 0.24),
      startSpeed: safeIntervalSpeed(4.5, 9.2),
      startSize: new IntervalValue(0.05, 0.085),
      startColor: new ColorRange(toQ4(LAMP_GOLD, 0.95), toQ4(LAMP_AMBER, 0.92)),
      startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(14), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new SpeedOverLife(bezierCurve(1.0, 0.68, 0.35, 0.14)),
        new ApplyForce(q3(0, 1, 0), new ConstantValue(2.6)),
        whiteAlphaFade(0.95, 0.35),
      ],
      material: a.matAdd,
      renderMode: RenderMode.StretchedBillBoard,
      rendererEmitterSettings: { speedFactor: 0.18, lengthFactor: 1.9 },
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  // Upgraded muzzle wider shower of 20 golden-crimson sparks.
  const lampMuzzleSparksUp = makePool(
    6,
    (a) => ({
      duration: 0.28,
      looping: false,
      worldSpace: true,
      shape: new ConeEmitter({ radius: 0.045, angle: 0.56 }),
      startLife: new IntervalValue(0.16, 0.28),
      startSpeed: safeIntervalSpeed(5.2, 11.2),
      startSize: new IntervalValue(0.055, 0.095),
      startColor: new ColorRange(toQ4(LAMP_GOLD, 0.95), toQ4(LAMP_CRIMSON, 0.92)),
      startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(20), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new SpeedOverLife(bezierCurve(1.0, 0.7, 0.36, 0.15)),
        new ApplyForce(q3(0, 1, 0), new ConstantValue(2.9)),
        whiteAlphaFade(0.95, 0.4),
      ],
      material: a.matAdd,
      renderMode: RenderMode.StretchedBillBoard,
      rendererEmitterSettings: { speedFactor: 0.2, lengthFactor: 2.2 },
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  // Razor-thin incandescent ivory-gold center filament (0.045m core!) for instant frame-1 snap without white blowout.
  const lampCoreFilament = makePool(8, (a) => ({
    duration: 0.09,
    looping: false,
    worldSpace: true,
    shape: new ConeEmitter({ radius: 0, angle: 0 }),
    startLife: new ConstantValue(0.085),
    startSpeed: safeConstantSpeed(1.0),
    startSize: new ConstantValue(0.052),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.BEAM_CORE),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      pinnedBeamSpeed(),
      new SizeOverLife(bezierCurve(0.95, 0.82, 0.45, 0.08)),
      new ColorOverLife(
        makeGradient(
          [
            [LAMP_IVORY, 0],
            [LAMP_GOLD, 0.42],
            [LAMP_AMBER, 1],
          ],
          [
            [0.88, 0],
            [0.72, 0.42],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.05, lengthFactor: 44 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Lush fiery street-lantern amber-orange outer flame sheath wrapping the razor core along the shot line!
  const lampFlameSheath = makePool(10, (a) => ({
    duration: 0.14,
    looping: false,
    worldSpace: true,
    shape: new ConeEmitter({ radius: 0, angle: 0 }),
    startLife: new ConstantValue(0.13),
    startSpeed: safeConstantSpeed(1.0),
    startSize: new ConstantValue(0.24),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.BEAM_CORE),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      pinnedBeamSpeed(),
      new SizeOverLife(bezierCurve(0.92, 1.08, 0.72, 0.1)),
      new ColorOverLife(
        makeGradient(
          [
            [LAMP_AMBER, 0],
            [LAMP_EMBER, 0.52],
            [LAMP_CRIMSON, 1],
          ],
          [
            [0.78, 0],
            [0.64, 0.48],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.05, lengthFactor: 11 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Base projectile comet trail: smooth taper 0.11 -> 0.01, fiery streetlamp gold -> amber-orange -> deep ember.
  const lampTrailBase = makeMover(5, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(2.0),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.11),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new WidthOverLength(bezierCurve(0.11, 0.088, 0.036, 0.01)),
      new ColorOverLife(
        makeGradient(
          [
            [LAMP_GOLD, 0],
            [LAMP_AMBER, 0.12],
            [LAMP_EMBER, 0.45],
            [LAMP_CRIMSON, 1],
          ],
          [
            [0.86, 0],
            [0.72, 0.5],
            [0.2, 1],
          ],
        ),
      ),
    ],
    material: a.matTrailAdd,
    renderMode: RenderMode.Trail,
    rendererEmitterSettings: {
      startLength: new ConstantValue(9),
      followLocalOrigin: true,
    },
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Upgraded projectile molten gold-amber plasma core ribbon (0.14 -> 0.012, rich saturated warmth).
  const lampTrailUpCore = makeMover(6, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(2.0),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.14),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new WidthOverLength(bezierCurve(0.14, 0.115, 0.048, 0.012)),
      new ColorOverLife(
        makeGradient(
          [
            [LAMP_IVORY, 0],
            [LAMP_GOLD, 0.06],
            [LAMP_AMBER, 0.28],
            [LAMP_EMBER, 1],
          ],
          [
            [0.88, 0],
            [0.78, 0.55],
            [0.24, 1],
          ],
        ),
      ),
    ],
    material: a.matTrailAdd,
    renderMode: RenderMode.Trail,
    rendererEmitterSettings: {
      startLength: new ConstantValue(10),
      followLocalOrigin: true,
    },
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Upgraded twin counter-orbiting gilded fire ribbon #1 (rich hammered streetlamp gold spiral).
  const lampTrailUpHelixGold = makeMover(6, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(2.0),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.085),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new WidthOverLength(bezierCurve(0.085, 0.07, 0.028, 0.008)),
      new ColorOverLife(
        makeGradient(
          [
            [LAMP_GOLD, 0],
            [LAMP_AMBER, 0.38],
            [LAMP_EMBER, 1],
          ],
          [
            [0.86, 0],
            [0.72, 0.52],
            [0.18, 1],
          ],
        ),
      ),
    ],
    material: a.matTrailAdd,
    renderMode: RenderMode.Trail,
    rendererEmitterSettings: {
      startLength: new ConstantValue(10),
      followLocalOrigin: true,
    },
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Upgraded twin counter-orbiting gilded fire ribbon #2 (deep furnace orange-crimson counter-spiral).
  const lampTrailUpHelixEmber = makeMover(6, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(2.0),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.082),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new WidthOverLength(bezierCurve(0.082, 0.068, 0.026, 0.008)),
      new ColorOverLife(
        makeGradient(
          [
            [LAMP_AMBER, 0],
            [LAMP_CRIMSON, 0.42],
            [LAMP_EMBER, 1],
          ],
          [
            [0.86, 0],
            [0.72, 0.52],
            [0.18, 1],
          ],
        ),
      ),
    ],
    material: a.matTrailAdd,
    renderMode: RenderMode.Trail,
    rendererEmitterSettings: {
      startLength: new ConstantValue(10),
      followLocalOrigin: true,
    },
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Blazing impasto teardrop flame head (FLAME_WISP) riding the projectile tip in rich amber-gold.
  const lampHeadFlame = makeMover(6, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new IntervalValue(0.055, 0.085),
    startSpeed: new IntervalValue(0.25, 0.75),
    startSize: new IntervalValue(0.24, 0.34),
    startRotation: new IntervalValue(-0.4, 0.4),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.FLAME_WISP),
    emissionOverTime: new ConstantValue(75),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierCurve(0.95, 0.88, 0.5, 0.08)),
      new RotationOverLife(new IntervalValue(-5, 5)),
      new ColorOverLife(
        makeGradient(
          [
            [LAMP_GOLD, 0],
            [LAMP_AMBER, 0.42],
            [LAMP_EMBER, 1],
          ],
          [
            [0.82, 0],
            [0.64, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Warm golden core glow orb (GLOW_ORB) riding the projectile head without white blowout.
  const lampHeadGlow = makeMover(6, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.06),
    startSpeed: new ConstantValue(0.05),
    startSize: new ConstantValue(0.26),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.GLOW_ORB),
    emissionOverTime: new ConstantValue(55),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierCurve(0.95, 0.8, 0.38, 0.05)),
      new ColorOverLife(
        makeGradient(
          [
            [LAMP_GOLD, 0],
            [LAMP_AMBER, 0.55],
            [LAMP_EMBER, 1],
          ],
          [
            [0.65, 0],
            [0.42, 0.55],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Dense buoyant rising streetlamp flame embers shed along flight (FLAME_WISP, ApplyForce +3.1 Y, Noise(3.2, 0.9)).
  const lampFlightEmbers = makeMover(
    6,
    (a) => ({
      duration: 1.0,
      looping: true,
      worldSpace: true,
      shape: new SphereEmitter({ radius: 0.14 }),
      startLife: new IntervalValue(0.26, 0.48),
      startSpeed: new IntervalValue(0.55, 1.55),
      startSize: new IntervalValue(0.11, 0.2),
      startRotation: new IntervalValue(-0.6, 0.6),
      startColor: new ConstantColor(q4(1, 1, 1, 1)),
      startTileIndex: new ConstantValue(Tile.FLAME_WISP),
      emissionOverTime: new ConstantValue(175),
      emissionBursts: [{ time: 0, count: new ConstantValue(5), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new ApplyForce(q3(0, 1, 0), new ConstantValue(3.1)),
        new Noise(new ConstantValue(3.2), new ConstantValue(0.9)),
        new SizeOverLife(bezierCurve(0.85, 1.05, 0.58, 0.05)),
        new ColorOverLife(
          makeGradient(
            [
              [LAMP_GOLD, 0],
              [LAMP_AMBER, 0.38],
              [LAMP_EMBER, 0.78],
              [LAMP_CRIMSON, 1],
            ],
            [
              [0.92, 0],
              [0.78, 0.55],
              [0, 1],
            ],
          ),
        ),
      ],
      material: a.matAdd,
      renderMode: RenderMode.BillBoard,
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  // Rising golden wick-spark pops seeded along the entire shot trajectory so even early frames glow with rising embers!
  const lampTrajectorySparks = makePool(
    18,
    (a) => ({
      duration: 0.34,
      looping: false,
      worldSpace: true,
      shape: new SphereEmitter({ radius: 0.14 }),
      startLife: new IntervalValue(0.2, 0.34),
      startSpeed: safeIntervalSpeed(1.2, 3.2),
      startSize: new IntervalValue(0.05, 0.088),
      startColor: new ColorRange(toQ4(LAMP_GOLD, 0.95), toQ4(LAMP_EMBER, 0.9)),
      startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(4), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new ApplyForce(q3(0, 1, 0), new ConstantValue(3.8)),
        new Noise(new ConstantValue(3.0), new ConstantValue(0.65)),
        whiteAlphaFade(0.92, 0.4),
      ],
      material: a.matAdd,
      renderMode: RenderMode.StretchedBillBoard,
      rendererEmitterSettings: { speedFactor: 0.16, lengthFactor: 1.6 },
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  // Base impact: radiant 4-point warm lantern bloom (saturated golden-amber star, readable silhouette).
  const lampImpactBloomBase = makePool(5, (a) => ({
    duration: 0.24,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.22),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.86),
    startRotation: new IntervalValue(-0.25, 0.25),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.STAR_4),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierCurve(0.38, 1.2, 0.88, 0.05)),
      new RotationOverLife(new ConstantValue(1.8)),
      new ColorOverLife(
        makeGradient(
          [
            [LAMP_GOLD, 0],
            [LAMP_AMBER, 0.42],
            [LAMP_EMBER, 1],
          ],
          [
            [0.92, 0],
            [0.75, 0.45],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Upgraded impact: incandescent 8-point gilded furnace bloom (rich amber-gold -> crimson rays).
  const lampImpactBloomUp = makePool(6, (a) => ({
    duration: 0.3,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.28),
    startSpeed: new ConstantValue(0),
    startSize: new IntervalValue(1.05, 1.28),
    startRotation: new IntervalValue(0, Math.PI * 0.5),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.STAR_8),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierCurve(0.42, 1.22, 0.9, 0.05)),
      new RotationOverLife(new IntervalValue(-3.2, 3.2)),
      new ColorOverLife(
        makeGradient(
          [
            [LAMP_GOLD, 0],
            [LAMP_AMBER, 0.38],
            [LAMP_CRIMSON, 1],
          ],
          [
            [0.92, 0],
            [0.76, 0.48],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Upgraded impact: explosive fiery amber-orange shockwave ring (SHOCK_RING).
  const lampImpactRingUp = makePool(6, (a) => ({
    duration: 0.3,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.28),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(1.45),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierCurve(0.2, 0.78, 1.05, 1.24)),
      new RotationOverLife(new ConstantValue(2.8)),
      new ColorOverLife(
        makeGradient(
          [
            [LAMP_GOLD, 0],
            [LAMP_AMBER, 0.36],
            [LAMP_CRIMSON, 1],
          ],
          [
            [0.85, 0],
            [0.62, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Base impact: SphereEmitter burst of 16 buoyant rising golden-amber sparks.
  const lampImpactSparksBase = makePool(
    5,
    (a) => ({
      duration: 0.42,
      looping: false,
      worldSpace: true,
      shape: new SphereEmitter({ radius: 0.08 }),
      startLife: new IntervalValue(0.24, 0.4),
      startSpeed: safeIntervalSpeed(2.4, 5.8),
      startSize: new IntervalValue(0.055, 0.095),
      startColor: new ColorRange(toQ4(LAMP_GOLD, 0.95), toQ4(LAMP_EMBER, 0.9)),
      startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(16), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new SpeedOverLife(bezierCurve(1.0, 0.65, 0.36, 0.16)),
        new ApplyForce(q3(0, 1, 0), new ConstantValue(2.8)),
        new Noise(new ConstantValue(2.6), new ConstantValue(0.6)),
        whiteAlphaFade(0.95, 0.4),
      ],
      material: a.matAdd,
      renderMode: RenderMode.StretchedBillBoard,
      rendererEmitterSettings: { speedFactor: 0.16, lengthFactor: 1.75 },
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  // Upgraded impact: 24 soaring golden-crimson sparks & ember plume.
  const lampImpactSparksUp = makePool(
    6,
    (a) => ({
      duration: 0.48,
      looping: false,
      worldSpace: true,
      shape: new SphereEmitter({ radius: 0.12 }),
      startLife: new IntervalValue(0.28, 0.46),
      startSpeed: safeIntervalSpeed(3.0, 7.6),
      startSize: new IntervalValue(0.065, 0.11),
      startColor: new ColorRange(toQ4(LAMP_GOLD, 0.96), toQ4(LAMP_CRIMSON, 0.92)),
      startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(24), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new SpeedOverLife(bezierCurve(1.0, 0.68, 0.38, 0.16)),
        new ApplyForce(q3(0, 1, 0), new ConstantValue(3.2)),
        new Noise(new ConstantValue(3.0), new ConstantValue(0.8)),
        whiteAlphaFade(0.95, 0.45),
      ],
      material: a.matAdd,
      renderMode: RenderMode.StretchedBillBoard,
      rendererEmitterSettings: { speedFactor: 0.18, lengthFactor: 2.0 },
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  // Impact soft golden painterly smoke wisp (matAlpha, SMOKE_DAB, drifting upward).
  const lampImpactSmoke = makePool(
    5,
    (a) => ({
      duration: 0.55,
      looping: false,
      worldSpace: true,
      shape: new SphereEmitter({ radius: 0.12 }),
      startLife: new IntervalValue(0.36, 0.54),
      startSpeed: new IntervalValue(0.45, 1.15),
      startSize: new IntervalValue(0.26, 0.44),
      startRotation: new IntervalValue(0, Math.PI * 2),
      startColor: new ConstantColor(q4(1, 1, 1, 1)),
      startTileIndex: new ConstantValue(Tile.SMOKE_DAB),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(4), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new ApplyForce(q3(0, 1, 0), new ConstantValue(1.35)),
        new SizeOverLife(bezierCurve(0.55, 1.05, 1.45, 1.75)),
        new RotationOverLife(new IntervalValue(-1.8, 1.8)),
        new ColorOverLife(
          makeGradient(
            [
              [hdr3(LAMP_SMOKE, 1.0), 0],
              [hdr3(LAMP_SMOKE, 0.78), 0.65],
              [q3(0.95, 0.36, 0.08), 1],
            ],
            [
              [0, 0],
              [0.34, 0.22],
              [0.22, 0.65],
              [0, 1],
            ],
          ),
        ),
      ],
      material: a.matAlpha,
      renderMode: RenderMode.BillBoard,
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  // ============================================================================================
  // 2. THE CRESCENT POOLS (Base 9-Pellet Scatter + Upgraded 14-Pellet Eclipse & Moon-Scythe)
  // ============================================================================================

  // Unified muzzle sculpted twin opposing crescent moon blast arcs:
  // Separated along muzzle right into distinct hammered brass-gold "(" and cool moon-silver ")"!
  const crescentMuzzleArcGold = makePool(4, (a) => ({
    duration: 0.18,
    looping: false,
    worldSpace: true,
    shape: new ConeEmitter({ radius: 0, angle: 0 }),
    startLife: new ConstantValue(0.16),
    startSpeed: new ConstantValue(1.35),
    startSize: new ConstantValue(0.46),
    startRotation: ROT_PI,
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.CRESCENT_ARC),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierCurve(0.48, 1.05, 1.15, 0.85)),
      new ColorOverLife(
        makeGradient(
          [
            [CRESCENT_GOLD, 0],
            [CRESCENT_AMBER, 0.55],
            [LAMP_EMBER, 1],
          ],
          [
            [0.88, 0],
            [0.72, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  const crescentMuzzleArcSilver = makePool(4, (a) => ({
    duration: 0.18,
    looping: false,
    worldSpace: true,
    shape: new ConeEmitter({ radius: 0, angle: 0 }),
    startLife: new ConstantValue(0.16),
    startSpeed: new ConstantValue(1.35),
    startSize: new ConstantValue(0.46),
    startRotation: ROT_ZERO,
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.CRESCENT_ARC),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierCurve(0.48, 1.05, 1.15, 0.85)),
      new ColorOverLife(
        makeGradient(
          [
            [CRESCENT_SILVER, 0],
            [CRESCENT_RIM, 0.55],
            [CRESCENT_COBALT, 1],
          ],
          [
            [0.86, 0],
            [0.7, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Muzzle wide ConeEmitter (angle: 0.65) blast of 22 silver-gold StretchedBillBoard sparks.
  const crescentMuzzleSparks = makePool(
    4,
    (a) => ({
      duration: 0.24,
      looping: false,
      worldSpace: true,
      shape: new ConeEmitter({ radius: 0.05, angle: 0.65 }),
      startLife: new IntervalValue(0.13, 0.23),
      startSpeed: safeIntervalSpeed(5.8, 12.2),
      startSize: new IntervalValue(0.05, 0.088),
      startColor: new ColorRange(toQ4(CRESCENT_GOLD, 0.94), toQ4(CRESCENT_SILVER, 0.9)),
      startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(22), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new SpeedOverLife(bezierCurve(1.0, 0.65, 0.32, 0.14)),
        whiteAlphaFade(0.92, 0.35),
      ],
      material: a.matAdd,
      renderMode: RenderMode.StretchedBillBoard,
      rendererEmitterSettings: { speedFactor: 0.2, lengthFactor: 2.0 },
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  // Muzzle pale blue-silver painterly gunsmoke cloud (matAlpha, SMOKE_DAB).
  const crescentMuzzleSmoke = makePool(
    4,
    (a) => ({
      duration: 0.46,
      looping: false,
      worldSpace: true,
      shape: new ConeEmitter({ radius: 0.08, angle: 0.58 }),
      startLife: new IntervalValue(0.28, 0.44),
      startSpeed: new IntervalValue(1.1, 2.6),
      startSize: new IntervalValue(0.32, 0.54),
      startRotation: new IntervalValue(0, Math.PI * 2),
      startColor: new ConstantColor(q4(1, 1, 1, 1)),
      startTileIndex: new ConstantValue(Tile.SMOKE_DAB),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(6), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new SpeedOverLife(bezierCurve(1.0, 0.48, 0.22, 0.08)),
        new ApplyForce(q3(0, 1, 0), new ConstantValue(0.95)),
        new SizeOverLife(bezierCurve(0.55, 1.05, 1.48, 1.78)),
        new RotationOverLife(new IntervalValue(-2.2, 2.2)),
        new ColorOverLife(
          makeGradient(
            [
              [hdr3(CRESCENT_SMOKE, 0.92), 0],
              [q3(0.38, 0.62, 1.15), 0.7],
              [q3(0.24, 0.42, 0.85), 1],
            ],
            [
              [0, 0],
              [0.32, 0.18],
              [0.18, 0.65],
              [0, 1],
            ],
          ),
        ),
      ],
      material: a.matAlpha,
      renderMode: RenderMode.BillBoard,
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  // Tumbling 3D sculpted geoCrescentBlade pellets (saturated brass-gold & cool moon-silver, crisp silhouette).
  const crescentPelletBlade = makeMover(18, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.3),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.25),
    startRotation: new EulerGenerator(
      new IntervalValue(0, Math.PI * 2),
      new IntervalValue(0, Math.PI * 2),
      new IntervalValue(0, Math.PI * 2),
    ),
    startColor: new ColorRange(toQ4(CRESCENT_GOLD, 0.95), toQ4(CRESCENT_SILVER, 0.92)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new Rotation3DOverLife(
        new EulerGenerator(new ConstantValue(16), new ConstantValue(22), new ConstantValue(11)),
      ),
      whiteAlphaFade(0.92, 0.55),
    ],
    material: a.matMeshAdd,
    instancingGeometry: a.geoCrescentBlade,
    renderMode: RenderMode.Mesh,
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Crisp narrow tapered gold-to-silver Trail ribbon wake behind each Crescent pellet (zero stacked blowout).
  const crescentPelletTrail = makeMover(18, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(1.5),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.044),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new WidthOverLength(bezierCurve(0.044, 0.034, 0.015, 0.005)),
      new ColorOverLife(
        makeGradient(
          [
            [CRESCENT_GOLD, 0],
            [CRESCENT_SILVER, 0.22],
            [CRESCENT_RIM, 1],
          ],
          [
            [0.76, 0],
            [0.56, 0.5],
            [0.12, 1],
          ],
        ),
      ),
    ],
    material: a.matTrailAdd,
    renderMode: RenderMode.Trail,
    rendererEmitterSettings: {
      startLength: new ConstantValue(6),
      followLocalOrigin: true,
    },
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Gleaming lunar crescent flare glint along pellet flight & impact.
  const crescentPelletGlint = makePool(12, (a) => ({
    duration: 0.16,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.14),
    startSpeed: new ConstantValue(0.15),
    startSize: new IntervalValue(0.22, 0.34),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.CRESCENT_ARC),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierCurve(0.5, 1.12, 0.72, 0.05)),
      new RotationOverLife(new IntervalValue(-9, 9)),
      new ColorOverLife(
        makeGradient(
          [
            [CRESCENT_GOLD, 0],
            [CRESCENT_SILVER, 0.5],
            [CRESCENT_RIM, 1],
          ],
          [
            [0.82, 0],
            [0.62, 0.45],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Impact crossed lunar slash sparks (StretchedBillBoard SPARK_STREAK).
  const crescentImpactSlash = makePool(
    12,
    (a) => ({
      duration: 0.24,
      looping: false,
      worldSpace: true,
      shape: new SphereEmitter({ radius: 0.06 }),
      startLife: new IntervalValue(0.14, 0.22),
      startSpeed: safeIntervalSpeed(3.4, 7.6),
      startSize: new IntervalValue(0.048, 0.082),
      startColor: new ColorRange(toQ4(CRESCENT_GOLD, 0.94), toQ4(CRESCENT_SILVER, 0.92)),
      startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(9), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new SpeedOverLife(bezierCurve(1.0, 0.62, 0.3, 0.12)),
        whiteAlphaFade(0.92, 0.35),
      ],
      material: a.matAdd,
      renderMode: RenderMode.StretchedBillBoard,
      rendererEmitterSettings: { speedFactor: 0.19, lengthFactor: 2.2 },
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  // Upgraded Crescent: Razor-sharp sculpted 3D geoCrescentBlade moon-scythe!
  // Low translucent alpha (0.50 -> 0.36) in hammered brass-gold + cool moon-silver so enemies stay razor-clear behind the cleave.
  // Uses ConeEmitter(0,0) instead of PointEmitter so identity startRotation is never randomized.
  const crescentScytheMesh = makeMover(3, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: false,
    shape: new ConeEmitter({ radius: 0, angle: 0 }),
    startLife: new ConstantValue(0.45),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(1.0),
    startRotation: new AxisAngleGenerator(q3(0, 0, 1), new ConstantValue(0)),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ColorOverLife(
        makeGradient(
          [
            [CRESCENT_GOLD, 0],
            [CRESCENT_SILVER, 0.5],
            [CRESCENT_RIM, 1],
          ],
          [
            [0.5, 0],
            [0.36, 0.58],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matMeshAdd,
    instancingGeometry: a.geoCrescentBlade,
    renderMode: RenderMode.Mesh,
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Upgraded Crescent: Single clean non-stacking translucent CRESCENT_ARC cool moon-silver cutting edge (alpha 0.42 -> 0.28).
  const crescentScytheAura = makeMover(3, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: false,
    shape: new ConeEmitter({ radius: 0, angle: 0 }),
    startLife: new ConstantValue(0.45),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(1.08),
    startRotation: new ConstantValue(Math.PI * 0.5 - SCYTHE_ROLL),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.CRESCENT_ARC),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ColorOverLife(
        makeGradient(
          [
            [CRESCENT_SILVER, 0],
            [CRESCENT_GOLD, 0.48],
            [CRESCENT_RIM, 1],
          ],
          [
            [0.42, 0],
            [0.28, 0.55],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Upgraded Crescent: Sleek short cool-silver spine Trail wake behind the sweeping scythe center.
  const crescentScytheTrailCenter = makeMover(3, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(1.5),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.088),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new WidthOverLength(bezierCurve(0.088, 0.068, 0.026, 0.006)),
      new ColorOverLife(
        makeGradient(
          [
            [CRESCENT_SILVER, 0],
            [CRESCENT_RIM, 0.4],
            [CRESCENT_COBALT, 1],
          ],
          [
            [0.62, 0],
            [0.45, 0.55],
            [0.1, 1],
          ],
        ),
      ),
    ],
    material: a.matTrailAdd,
    renderMode: RenderMode.Trail,
    rendererEmitterSettings: {
      startLength: new ConstantValue(6),
      followLocalOrigin: true,
    },
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Upgraded Crescent: Short, thin, gracefully curving gold-to-cobalt Trail ribbons trailing off BOTH horns!
  const crescentScytheTrailHorn = makeMover(6, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(1.5),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.072),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new WidthOverLength(bezierCurve(0.072, 0.054, 0.02, 0.005)),
      new ColorOverLife(
        makeGradient(
          [
            [CRESCENT_GOLD, 0],
            [CRESCENT_RIM, 0.35],
            [CRESCENT_COBALT, 1],
          ],
          [
            [0.74, 0],
            [0.52, 0.55],
            [0.1, 1],
          ],
        ),
      ),
    ],
    material: a.matTrailAdd,
    renderMode: RenderMode.Trail,
    rendererEmitterSettings: {
      startLength: new ConstantValue(6),
      followLocalOrigin: true,
    },
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Upgraded Crescent: Dense swirling silver-gold & lunar-blue stardust shower shed by the cleaving scythe!
  const crescentScytheStardust = makeMover(
    3,
    (a) => ({
      duration: 1.0,
      looping: true,
      worldSpace: true,
      shape: new SphereEmitter({ radius: 0.85 }),
      startLife: new IntervalValue(0.28, 0.54),
      startSpeed: new IntervalValue(0.65, 2.1),
      startSize: new IntervalValue(0.09, 0.175),
      startRotation: new IntervalValue(0, Math.PI * 2),
      startColor: new ColorRange(toQ4(CRESCENT_GOLD, 0.92), toQ4(CRESCENT_SILVER, 0.88)),
      startTileIndex: new ConstantValue(Tile.STARLIGHT_MOTE),
      emissionOverTime: new ConstantValue(210),
      emissionBursts: [{ time: 0, count: new ConstantValue(16), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new Noise(new ConstantValue(3.0), new ConstantValue(0.95)),
        new ApplyForce(q3(0, 1, 0), new ConstantValue(0.8)),
        new SizeOverLife(bezierCurve(0.75, 1.12, 0.62, 0.05)),
        whiteAlphaFade(0.88, 0.45),
      ],
      material: a.matAdd,
      renderMode: RenderMode.BillBoard,
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  // ============================================================================================
  // 3. THE TELESCOPE POOLS (Base Celestial Orrery Rail + Upgraded Singularity & Resonance Chains)
  // ============================================================================================

  // Muzzle expanding 3D geoAstrolabeRing bold golden-brass aperture (SizeOverLife ease-out + Rotation3DOverLife).
  const scopeMuzzleRing = makePool(4, (a) => ({
    duration: 0.24,
    looping: false,
    worldSpace: false,
    shape: new ConeEmitter({ radius: 0, angle: 0 }),
    startLife: new ConstantValue(0.22),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.96),
    startRotation: new AxisAngleGenerator(q3(0, 0, 1), new IntervalValue(0, Math.PI * 0.5)),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierCurve(0.36, 0.92, 1.12, 1.24)),
      new Rotation3DOverLife(new AxisAngleGenerator(q3(0, 0, 1), new ConstantValue(6.2))),
      new ColorOverLife(
        makeGradient(
          [
            [SCOPE_BRASS, 0],
            [SCOPE_BRASS, 0.55],
            [SCOPE_COBALT, 1],
          ],
          [
            [0.95, 0],
            [0.84, 0.58],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matMeshAdd,
    instancingGeometry: a.geoAstrolabeRing,
    renderMode: RenderMode.Mesh,
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Muzzle astronomical compass flash (STAR_8 — crisp ivory center + saturated cyan-cobalt corona).
  const scopeMuzzleStar = makePool(4, (a) => ({
    duration: 0.22,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.2),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.84),
    startRotation: new IntervalValue(0, Math.PI * 0.5),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.STAR_8),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierCurve(0.45, 1.15, 0.84, 0.05)),
      new RotationOverLife(new IntervalValue(-3.4, 3.4)),
      new ColorOverLife(
        makeGradient(
          [
            [SCOPE_IVORY, 0],
            [SCOPE_CYAN, 0.35],
            [SCOPE_COBALT, 1],
          ],
          [
            [0.88, 0],
            [0.7, 0.45],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Muzzle royal-cobalt & brass recoil sparks.
  const scopeMuzzleSparks = makePool(
    4,
    (a) => ({
      duration: 0.3,
      looping: false,
      worldSpace: true,
      shape: new ConeEmitter({ radius: 0.04, angle: 0.48 }),
      startLife: new IntervalValue(0.16, 0.28),
      startSpeed: safeIntervalSpeed(4.6, 9.8),
      startSize: new IntervalValue(0.05, 0.088),
      startColor: new ColorRange(toQ4(SCOPE_BRASS, 0.95), toQ4(SCOPE_COBALT, 0.95)),
      startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(16), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new SpeedOverLife(bezierCurve(1.0, 0.65, 0.34, 0.14)),
        whiteAlphaFade(0.92, 0.4),
      ],
      material: a.matAdd,
      renderMode: RenderMode.StretchedBillBoard,
      rendererEmitterSettings: { speedFactor: 0.19, lengthFactor: 2.1 },
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  // Instant frame-1 razor-crisp starlight rail core (thin ivory -> celestial cyan, never bloats white!).
  const scopeRailCore = makePool(16, (a) => ({
    duration: 0.28,
    looping: false,
    worldSpace: true,
    shape: new ConeEmitter({ radius: 0, angle: 0 }),
    startLife: new ConstantValue(0.26),
    startSpeed: safeConstantSpeed(1.0),
    startSize: new ConstantValue(0.135),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.BEAM_CORE),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      pinnedBeamSpeed(),
      new SizeOverLife(bezierCurve(1.05, 0.92, 0.58, 0.08)),
      new ColorOverLife(
        makeGradient(
          [
            [SCOPE_IVORY, 0],
            [SCOPE_CYAN, 0.32],
            [SCOPE_COBALT, 1],
          ],
          [
            [0.9, 0],
            [0.8, 0.48],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.05, lengthFactor: 24 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Deep Van Gogh royal-cobalt plasma corona sheath surrounding the Telescope rail (Base + Upgraded!).
  const scopeRailCorona = makePool(16, (a) => ({
    duration: 0.36,
    looping: false,
    worldSpace: true,
    shape: new ConeEmitter({ radius: 0, angle: 0 }),
    startLife: new ConstantValue(0.34),
    startSpeed: safeConstantSpeed(1.0),
    startSize: new ConstantValue(0.36),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.BEAM_CORE),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      pinnedBeamSpeed(),
      new SizeOverLife(bezierCurve(0.88, 1.12, 0.78, 0.1)),
      new ColorOverLife(
        makeGradient(
          [
            [SCOPE_COBALT, 0],
            [SCOPE_COBALT, 0.52],
            [SCOPE_CYAN, 1],
          ],
          [
            [0.72, 0],
            [0.58, 0.55],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.05, lengthFactor: 10.5 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Fast starlight comet Trail streak racing down the Telescope rail.
  const scopeCometTrail = makeMover(4, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(1.5),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.1),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new WidthOverLength(bezierCurve(0.1, 0.082, 0.036, 0.01)),
      new ColorOverLife(
        makeGradient(
          [
            [SCOPE_IVORY, 0],
            [SCOPE_CYAN, 0.2],
            [SCOPE_COBALT, 1],
          ],
          [
            [0.85, 0],
            [0.72, 0.55],
            [0.16, 1],
          ],
        ),
      ),
    ],
    material: a.matTrailAdd,
    renderMode: RenderMode.Trail,
    rendererEmitterSettings: {
      startLength: new ConstantValue(10),
      followLocalOrigin: true,
    },
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Helical Trail ribbon #1: Electric Van Gogh royal-cobalt spiral around the rail.
  const scopeHelixCobalt = makeMover(4, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(1.5),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.09),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new WidthOverLength(bezierCurve(0.09, 0.074, 0.032, 0.01)),
      new ColorOverLife(
        makeGradient(
          [
            [SCOPE_COBALT, 0],
            [SCOPE_CYAN, 0.45],
            [SCOPE_COBALT, 1],
          ],
          [
            [0.88, 0],
            [0.74, 0.55],
            [0.16, 1],
          ],
        ),
      ),
    ],
    material: a.matTrailAdd,
    renderMode: RenderMode.Trail,
    rendererEmitterSettings: {
      startLength: new ConstantValue(12),
      followLocalOrigin: true,
    },
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Helical Trail ribbon #2: Bold brass-orrery gold counter-spiral around the rail.
  const scopeHelixGold = makeMover(4, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(1.5),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.088),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new WidthOverLength(bezierCurve(0.088, 0.072, 0.03, 0.01)),
      new ColorOverLife(
        makeGradient(
          [
            [SCOPE_BRASS, 0],
            [LAMP_AMBER, 0.45],
            [SCOPE_BRASS, 1],
          ],
          [
            [0.88, 0],
            [0.74, 0.55],
            [0.16, 1],
          ],
        ),
      ),
    ],
    material: a.matTrailAdd,
    renderMode: RenderMode.Trail,
    rendererEmitterSettings: {
      startLength: new ConstantValue(12),
      followLocalOrigin: true,
    },
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Helical Trail ribbon #3 (Upgraded): Electric celestial-cyan 3rd orbital helix!
  const scopeHelixCyan = makeMover(4, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(1.5),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.082),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new WidthOverLength(bezierCurve(0.082, 0.068, 0.028, 0.01)),
      new ColorOverLife(
        makeGradient(
          [
            [SCOPE_CYAN, 0],
            [SCOPE_COBALT, 0.55],
            [SCOPE_COBALT, 1],
          ],
          [
            [0.86, 0],
            [0.72, 0.55],
            [0.15, 1],
          ],
        ),
      ),
    ],
    material: a.matTrailAdd,
    renderMode: RenderMode.Trail,
    rendererEmitterSettings: {
      startLength: new ConstantValue(12),
      followLocalOrigin: true,
    },
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Sculpted 3D geoAstrolabeRing outer golden-brass orrery rings (bold ~0.48–0.62m radius, never white-bleached!).
  const scopeOrreryOuterA = makePool(8, (a) => ({
    duration: 0.34,
    looping: false,
    worldSpace: false,
    shape: new ConeEmitter({ radius: 0, angle: 0 }),
    startLife: new ConstantValue(0.32),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(1.02),
    startRotation: new EulerGenerator(new ConstantValue(0.42), new ConstantValue(0), new IntervalValue(0, Math.PI)),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierCurve(0.78, 1.08, 1.22, 1.32)),
      new Rotation3DOverLife(
        new AxisAngleGenerator(q3(0.34, 0.18, 0.923).normalize(), new ConstantValue(5.2)),
      ),
      new ColorOverLife(
        makeGradient(
          [
            [SCOPE_BRASS, 0],
            [SCOPE_BRASS, 0.55],
            [LAMP_AMBER, 1],
          ],
          [
            [0.95, 0],
            [0.88, 0.65],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matMeshAdd,
    instancingGeometry: a.geoAstrolabeRing,
    renderMode: RenderMode.Mesh,
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Counter-gimbal outer golden-brass orrery rings (alternating 3D gimbal tilt/spin axis).
  const scopeOrreryOuterB = makePool(8, (a) => ({
    duration: 0.34,
    looping: false,
    worldSpace: false,
    shape: new ConeEmitter({ radius: 0, angle: 0 }),
    startLife: new ConstantValue(0.32),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(1.14),
    startRotation: new EulerGenerator(new ConstantValue(-0.4), new ConstantValue(0), new IntervalValue(0, Math.PI)),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierCurve(0.82, 1.12, 1.26, 1.36)),
      new Rotation3DOverLife(
        new AxisAngleGenerator(q3(-0.32, 0.22, -0.921).normalize(), new ConstantValue(4.8)),
      ),
      new ColorOverLife(
        makeGradient(
          [
            [SCOPE_BRASS, 0],
            [LAMP_GOLD, 0.55],
            [LAMP_AMBER, 1],
          ],
          [
            [0.95, 0],
            [0.88, 0.65],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matMeshAdd,
    instancingGeometry: a.geoAstrolabeRing,
    renderMode: RenderMode.Mesh,
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Upgraded nested inner counter-spinning deep royal-cobalt 3D geoAstrolabeRing gimbal!
  const scopeOrreryInner = makePool(10, (a) => ({
    duration: 0.38,
    looping: false,
    worldSpace: false,
    shape: new ConeEmitter({ radius: 0, angle: 0 }),
    startLife: new ConstantValue(0.36),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.8),
    startRotation: new EulerGenerator(new ConstantValue(-0.58), new ConstantValue(0.34), new IntervalValue(0, Math.PI)),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierCurve(0.74, 1.04, 1.16, 1.24)),
      new Rotation3DOverLife(
        new AxisAngleGenerator(q3(-0.48, -0.35, 0.805).normalize(), new ConstantValue(-7.6)),
      ),
      new ColorOverLife(
        makeGradient(
          [
            [SCOPE_COBALT, 0],
            [SCOPE_CYAN, 0.45],
            [SCOPE_COBALT, 1],
          ],
          [
            [0.96, 0],
            [0.88, 0.65],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matMeshAdd,
    instancingGeometry: a.geoAstrolabeRing,
    renderMode: RenderMode.Mesh,
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Orbiting golden & cyan starlight motes around each astrolabe ring (local-space OrbitOverLife + CircleEmitter!).
  const scopeOrreryMotes = makePool(
    12,
    (a) => ({
      duration: 0.36,
      looping: false,
      worldSpace: false,
      shape: new CircleEmitter({ radius: 0.52, thickness: 0.25 }),
      startLife: new IntervalValue(0.24, 0.35),
      startSpeed: new ConstantValue(0.35),
      startSize: new IntervalValue(0.1, 0.165),
      startRotation: new IntervalValue(0, Math.PI * 2),
      startColor: new ColorRange(toQ4(SCOPE_BRASS, 0.94), toQ4(SCOPE_CYAN, 0.92)),
      startTileIndex: new ConstantValue(Tile.STARLIGHT_MOTE),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(5), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new OrbitOverLife(new ConstantValue(6.8), q3(0, 0, 1)),
        new SizeOverLife(bezierCurve(0.6, 1.12, 0.72, 0.05)),
        whiteAlphaFade(0.88, 0.5),
      ],
      material: a.matAdd,
      renderMode: RenderMode.BillBoard,
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  // Pierce & Resonance Supernova: radiant cobalt-gold 8-point celestial compass starburst (STAR_8).
  const scopePierceStar = makePool(12, (a) => ({
    duration: 0.36,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.34),
    startSpeed: new ConstantValue(0),
    startSize: new IntervalValue(0.95, 1.18),
    startRotation: new IntervalValue(0, Math.PI * 0.5),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.STAR_8),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierCurve(0.42, 1.2, 0.88, 0.06)),
      new RotationOverLife(new IntervalValue(-2.8, 2.8)),
      new ColorOverLife(
        makeGradient(
          [
            [SCOPE_BRASS, 0],
            [SCOPE_CYAN, 0.38],
            [SCOPE_COBALT, 1],
          ],
          [
            [0.9, 0],
            [0.75, 0.52],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Pierce & Resonance Supernova: expanding royal-cobalt & brass shock ring (SHOCK_RING).
  const scopePierceRing = makePool(12, (a) => ({
    duration: 0.36,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.34),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(1.28),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierCurve(0.2, 0.78, 1.06, 1.24)),
      new RotationOverLife(new ConstantValue(-2.2)),
      new ColorOverLife(
        makeGradient(
          [
            [SCOPE_COBALT, 0],
            [SCOPE_CYAN, 0.42],
            [SCOPE_BRASS, 1],
          ],
          [
            [0.88, 0],
            [0.68, 0.52],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Pierce & Resonance Supernova: 18 radial starlight sparks (StretchedBillBoard).
  const scopePierceSparks = makePool(
    12,
    (a) => ({
      duration: 0.44,
      looping: false,
      worldSpace: true,
      shape: new SphereEmitter({ radius: 0.09 }),
      startLife: new IntervalValue(0.24, 0.42),
      startSpeed: safeIntervalSpeed(3.2, 8.2),
      startSize: new IntervalValue(0.052, 0.095),
      startColor: new ColorRange(toQ4(SCOPE_BRASS, 0.95), toQ4(SCOPE_COBALT, 0.96)),
      startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(18), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new SpeedOverLife(bezierCurve(1.0, 0.62, 0.3, 0.12)),
        new Noise(new ConstantValue(2.4), new ConstantValue(0.45)),
        whiteAlphaFade(0.92, 0.42),
      ],
      material: a.matAdd,
      renderMode: RenderMode.StretchedBillBoard,
      rendererEmitterSettings: { speedFactor: 0.18, lengthFactor: 2.2 },
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  // Constellation Resonance Layer A: Bold electric royal-cobalt zigzag outer corona segments!
  const scopeArcCorona = makePool(36, (a) => ({
    duration: 0.11,
    looping: false,
    worldSpace: true,
    shape: new ConeEmitter({ radius: 0, angle: 0 }),
    startLife: new ConstantValue(0.1),
    startSpeed: safeConstantSpeed(1.0),
    startSize: new ConstantValue(0.28),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.BEAM_CORE),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      pinnedBeamSpeed(),
      new SizeOverLife(bezierCurve(1.12, 1.0, 0.72, 0.14)),
      new ColorOverLife(
        makeGradient(
          [
            [SCOPE_COBALT, 0],
            [SCOPE_COBALT, 0.55],
            [SCOPE_CYAN, 1],
          ],
          [
            [0.88, 0],
            [0.74, 0.55],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.05, lengthFactor: 5.2 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Constellation Resonance Layer B: Vivid cyan-ivory inner zigzag electric bolt core!
  const scopeArcCore = makePool(36, (a) => ({
    duration: 0.11,
    looping: false,
    worldSpace: true,
    shape: new ConeEmitter({ radius: 0, angle: 0 }),
    startLife: new ConstantValue(0.095),
    startSpeed: safeConstantSpeed(1.0),
    startSize: new ConstantValue(0.115),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.BEAM_CORE),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      pinnedBeamSpeed(),
      new SizeOverLife(bezierCurve(1.08, 0.96, 0.65, 0.1)),
      new ColorOverLife(
        makeGradient(
          [
            [SCOPE_BOLT_CORE, 0],
            [SCOPE_CYAN, 0.42],
            [SCOPE_COBALT, 1],
          ],
          [
            [0.95, 0],
            [0.82, 0.55],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.05, lengthFactor: 12.2 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Constellation Resonance Layer C: Boldly scaled forked fractal LIGHTNING_BOLT plasma discharge overlay!
  const scopeArcLightning = makePool(36, (a) => ({
    duration: 0.11,
    looping: false,
    worldSpace: true,
    shape: new ConeEmitter({ radius: 0, angle: 0 }),
    startLife: new ConstantValue(0.095),
    startSpeed: safeConstantSpeed(1.0),
    startSize: new ConstantValue(0.72),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.LIGHTNING_BOLT),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      pinnedBeamSpeed(),
      new SizeOverLife(bezierCurve(1.12, 1.0, 0.72, 0.12)),
      new ColorOverLife(
        makeGradient(
          [
            [SCOPE_CYAN, 0],
            [SCOPE_BOLT_CORE, 0.3],
            [SCOPE_COBALT, 1],
          ],
          [
            [0.92, 0],
            [0.78, 0.55],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.05, lengthFactor: 2.15 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Constellation Resonance Layer D: Bold electric cyan-cobalt Trail surging swiftly along the jagged polyline!
  const scopeArcTrail = makeMover(8, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(1.2),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.145),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new WidthOverLength(bezierCurve(0.145, 0.12, 0.055, 0.015)),
      new ColorOverLife(
        makeGradient(
          [
            [SCOPE_CYAN, 0],
            [SCOPE_COBALT, 0.35],
            [SCOPE_COBALT, 1],
          ],
          [
            [0.92, 0],
            [0.78, 0.55],
            [0.15, 1],
          ],
        ),
      ),
    ],
    material: a.matTrailAdd,
    renderMode: RenderMode.Trail,
    rendererEmitterSettings: {
      startLength: new ConstantValue(11),
      followLocalOrigin: true,
    },
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Constellation Resonance: crackling mid-bolt spark pops jumping off lightning vertices.
  const scopeArcSparks = makePool(
    14,
    (a) => ({
      duration: 0.24,
      looping: false,
      worldSpace: true,
      shape: new SphereEmitter({ radius: 0.06 }),
      startLife: new IntervalValue(0.14, 0.22),
      startSpeed: safeIntervalSpeed(2.8, 6.2),
      startSize: new IntervalValue(0.05, 0.088),
      startColor: new ColorRange(toQ4(SCOPE_CYAN, 0.95), toQ4(SCOPE_BRASS, 0.92)),
      startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(6), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new SpeedOverLife(bezierCurve(1.0, 0.58, 0.28, 0.12)),
        whiteAlphaFade(0.92, 0.35),
      ],
      material: a.matAdd,
      renderMode: RenderMode.StretchedBillBoard,
      rendererEmitterSettings: { speedFactor: 0.16, lengthFactor: 2.0 },
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  // ============================================================================================
  // State Lists & Helpers
  // ============================================================================================

  let projectiles: ActiveProjectile[] = [];
  let waves: ActiveWave[] = [];
  let arcs: ActiveResonanceArc[] = [];
  let flares: ActiveFlare[] = [];
  let pendingCrescentBlasts: PendingMuzzleBlast[] = [];
  let crescentBlastCooldown = 0;

  const releaseAllMovers = (list: MoverHandle[]): void => {
    for (let i = 0; i < list.length; i++) {
      list[i].release();
    }
    list.length = 0;
  };

  const releaseWaveMovers = (wave: ActiveWave): void => {
    wave.scytheMesh?.release();
    wave.scytheAura?.release();
    wave.trailCenter?.release();
    wave.trailHornL?.release();
    wave.trailHornR?.release();
    wave.stardust?.release();
    wave.scytheMesh = null;
    wave.scytheAura = null;
    wave.trailCenter = null;
    wave.trailHornL = null;
    wave.trailHornR = null;
    wave.stardust = null;
  };

  const pushProjectile = (proj: ActiveProjectile): void => {
    if (projectiles.length >= MAX_ACTIVE_SHOTS) {
      const oldest = projectiles.shift();
      if (oldest) releaseAllMovers(oldest.movers);
    }
    projectiles.push(proj);
  };

  const pushFlare = (
    kind: ActiveFlare["kind"],
    at: V3,
    lasts: number,
    delay: number,
    upgraded: boolean,
    pendingMotes: number,
  ): void => {
    if (flares.length >= MAX_ACTIVE_FLARES) {
      flares.shift();
    }
    flares.push({
      kind,
      at: [at[0], at[1], at[2]],
      t: -delay,
      lasts,
      upgraded,
      triggered: false,
      pendingMotes,
    });
  };

  const pushWave = (from: V3, to: V3): void => {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const dz = to[2] - from[2];
    const dist = Math.hypot(dx, dy, dz);
    const dir: [number, number, number] =
      dist > 1e-4 ? [dx / dist, dy / dist, dz / dist] : [0, 0, 1];
    if (waves.length >= MAX_ACTIVE_WAVES) {
      const oldest = waves.shift();
      if (oldest) releaseWaveMovers(oldest);
    }
    waves.push({
      from: [from[0], from[1], from[2]],
      dir,
      range: clamp(dist > 1e-4 ? dist : 8, 5.2, 11.5),
      t: 0,
      lasts: 0.25,
      phase: rand() * Math.PI * 2,
      launched: false,
      scytheMesh: null,
      scytheAura: null,
      trailCenter: null,
      trailHornL: null,
      trailHornR: null,
      stardust: null,
    });
  };

  const pushArc = (from: V3, to: V3): void => {
    if (arcs.length >= MAX_ACTIVE_ARCS) {
      const oldest = arcs.shift();
      oldest?.trail?.release();
    }
    arcs.push({
      from: [from[0], from[1], from[2]],
      to: [to[0], to[1], to[2]],
      t: 0,
      lasts: 0.34,
      seed: rand() * 100,
      flickerIndex: -1,
      launched: false,
      trail: null,
    });
  };

  const originFor = (hand: "right" | "left", ctx: SolarVfxContext): V3 =>
    hand === "left" && ctx.muzzleLeft ? ctx.muzzleLeft : ctx.muzzle;

  /** Emits a sequence of seamlessly overlapping StretchedBillBoard beam segments spanning `from -> to`. */
  const emitSegmentedBeam = (
    pool: SystemPool,
    from: readonly [number, number, number],
    to: readonly [number, number, number],
    nominalSegLen: number,
    maxSegs: number,
    widthScale = 1,
  ): void => {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const dz = to[2] - from[2];
    const dist = Math.hypot(dx, dy, dz);
    if (!Number.isFinite(dist) || dist < 0.08) return;

    const segs = clamp(Math.ceil(dist / (nominalSegLen * 0.85)), 2, maxSegs);
    const segLen = dist / segs;
    const scale = clamp((segLen / nominalSegLen) * widthScale, 0.35, 1.85);
    orientAlong(from, to, _qOrient);

    for (let s = 1; s <= segs; s++) {
      const u = s / segs;
      _ptB[0] = from[0] + dx * u;
      _ptB[1] = from[1] + dy * u;
      _ptB[2] = from[2] + dz * u;
      pool.spawn(_ptB, _qOrient, scale);
    }
  };

  /** Computes the bold high-amplitude jagged 3D lightning polyline for a Constellation Resonance arc. */
  const buildLightningPolyline = (
    arc: ActiveResonanceArc,
    flickerStep: number,
    ctx: SolarVfxContext,
  ): number => {
    const dist = safeRay(arc.from, arc.to, ctx, _vDir);
    if (dist < 0.08) return 0;
    basisOf(_vDir, _vRight, _vUp);
    // Bold electric zigzag displacement (0.22–0.38m) so arcs read crisply from all studio & gameplay angles!
    const jitterAmp = clamp(dist * 0.13, 0.22, 0.38);

    _arcPts[0][0] = arc.from[0];
    _arcPts[0][1] = arc.from[1];
    _arcPts[0][2] = arc.from[2];

    for (let s = 1; s < LIGHTNING_SEGMENTS; s++) {
      const k = s / LIGHTNING_SEGMENTS;
      const env = Math.sin(k * Math.PI);
      const hA = Math.sin(arc.seed + s * 12.9898 + flickerStep * 78.233) * 43758.5453;
      const hB = Math.sin(arc.seed + s * 93.9898 + flickerStep * 41.131) * 24634.6345;
      // Alternating lateral sign boost guarantees dramatic crisp lightning kinks instead of gentle curves!
      const sign = s % 2 === 0 ? 1 : -1;
      const mag1 = 0.55 + (hA - Math.floor(hA)) * 0.45;
      const j1 = sign * mag1 * jitterAmp * env;
      const j2 = (hB - Math.floor(hB) - 0.5) * 1.6 * jitterAmp * env;

      _arcPts[s][0] = arc.from[0] + (arc.to[0] - arc.from[0]) * k + _vRight.x * j1 + _vUp.x * j2;
      _arcPts[s][1] = arc.from[1] + (arc.to[1] - arc.from[1]) * k + _vRight.y * j1 + _vUp.y * j2;
      _arcPts[s][2] = arc.from[2] + (arc.to[2] - arc.from[2]) * k + _vRight.z * j1 + _vUp.z * j2;
    }

    _arcPts[LIGHTNING_SEGMENTS][0] = arc.to[0];
    _arcPts[LIGHTNING_SEGMENTS][1] = arc.to[1];
    _arcPts[LIGHTNING_SEGMENTS][2] = arc.to[2];
    return dist;
  };

  /** Spawns layered royal-cobalt corona + cyan-ivory core + forked LIGHTNING_BOLT + sparks along `_arcPts`. */
  const emitLightningBoltSegments = (emitSparks: boolean): void => {
    for (let s = 0; s < LIGHTNING_SEGMENTS; s++) {
      const a = _arcPts[s];
      const b = _arcPts[s + 1];
      const segLen = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      if (segLen < 0.04) continue;
      orientAlong(a, b, _qOrient);

      // Layer A: Bold royal-cobalt electric corona (nominalLen = 5.25 * 0.28 ≈ 1.47m)
      scopeArcCorona.spawn(b, _qOrient, clamp(segLen / 1.4, 0.42, 1.8));
      // Layer B: Crisp cyan-ivory electric inner bolt (nominalLen = 12.25 * 0.115 ≈ 1.41m)
      scopeArcCore.spawn(b, _qOrient, clamp(segLen / 1.36, 0.42, 1.75));
      // Layer C: Forked fractal LIGHTNING_BOLT overlay (nominalLen = 2.2 * 0.72 ≈ 1.58m)
      scopeArcLightning.spawn(b, _qOrient, clamp(segLen / 1.52, 0.45, 1.75));

      if (emitSparks && s > 0 && s < LIGHTNING_SEGMENTS && s % 2 === 1) {
        scopeArcSparks.spawn(a);
      }
    }
  };

  // ============================================================================================
  // Launchers (Executed on First `update()` After Anchoring to Live Muzzle)
  // ============================================================================================

  const launchLamplighter = (proj: ActiveProjectile, ctx: SolarVfxContext): void => {
    const orig = originFor(proj.hand, ctx);
    proj.from[0] = orig[0];
    proj.from[1] = orig[1];
    proj.from[2] = orig[2];

    const far = safeRay(proj.from, proj.to, ctx, _vDir);
    _qOrient.setFromUnitVectors(LOCAL_Z, _vDir);

    // 1. Muzzle flash + impasto flame crown + ConeEmitter wick sparks.
    if (proj.upgraded) {
      lampMuzzleStarUp.spawn(proj.from, _qOrient, 1.15);
      lampMuzzleFlame.spawn(proj.from, _qOrient, 1.25);
      lampMuzzleSparksUp.spawn(proj.from, _qOrient, 1.0);
    } else {
      lampMuzzleStarBase.spawn(proj.from, _qOrient, 1.0);
      lampMuzzleFlame.spawn(proj.from, _qOrient, 0.94);
      lampMuzzleSparksBase.spawn(proj.from, _qOrient, 1.0);
    }

    // 2. Frame-1 razor-thin ivory core filament wrapped in lush fiery amber-orange outer flame sheath!
    const filamentSpan = far > 0.1 ? Math.min(far, proj.upgraded ? 4.8 : 3.8) : 2.2;
    _ptB[0] = proj.from[0] + _vDir.x * filamentSpan;
    _ptB[1] = proj.from[1] + _vDir.y * filamentSpan;
    _ptB[2] = proj.from[2] + _vDir.z * filamentSpan;
    // lampCoreFilament nominalLen = 44.05 * 0.052 ≈ 2.29m; lampFlameSheath nominalLen = 11.05 * 0.24 ≈ 2.65m
    lampCoreFilament.spawn(_ptB, _qOrient, clamp(filamentSpan / 2.25, 0.45, proj.upgraded ? 1.45 : 1.18));
    lampFlameSheath.spawn(_ptB, _qOrient, clamp(filamentSpan / 2.55, 0.48, proj.upgraded ? 1.55 : 1.25));

    // Seed rising golden wick sparks along the flight corridor so warm embers float visibly along the whole shot!
    if (far > 0.6) {
      const emberNodes = proj.upgraded ? 4 : 3;
      for (let e = 0; e < emberNodes; e++) {
        const frac = 0.22 + (0.68 * e) / Math.max(1, emberNodes - 1);
        _ptA[0] = proj.from[0] + (proj.to[0] - proj.from[0]) * frac;
        _ptA[1] = proj.from[1] + (proj.to[1] - proj.from[1]) * frac;
        _ptA[2] = proj.from[2] + (proj.to[2] - proj.from[2]) * frac;
        lampTrajectorySparks.spawn(_ptA, undefined, proj.upgraded ? 1.15 : 0.95);
      }
    }

    // 3. Acquire moving projectile trail(s), flame teardrop head, warm core glow, and dense buoyant embers!
    if (proj.upgraded) {
      const coreTrail = lampTrailUpCore.acquire(proj.from);
      const helixGold = lampTrailUpHelixGold.acquire(proj.from);
      const helixEmber = lampTrailUpHelixEmber.acquire(proj.from);
      const headFlame = lampHeadFlame.acquire(proj.from, undefined, 1.16);
      const headGlow = lampHeadGlow.acquire(proj.from, undefined, 1.12);
      const embers = lampFlightEmbers.acquire(proj.from, undefined, 1.18);
      proj.movers.push(coreTrail, helixGold, helixEmber, headFlame, headGlow, embers);
    } else {
      const coreTrail = lampTrailBase.acquire(proj.from);
      const headFlame = lampHeadFlame.acquire(proj.from, undefined, 0.96);
      const headGlow = lampHeadGlow.acquire(proj.from, undefined, 0.92);
      const embers = lampFlightEmbers.acquire(proj.from, undefined, 1.05);
      proj.movers.push(coreTrail, headFlame, headGlow, embers);
    }
  };

  const launchCrescentMuzzle = (blast: PendingMuzzleBlast, ctx: SolarVfxContext): void => {
    const orig = ctx.muzzle;
    safeRay(orig, blast.to, ctx, _vDir);
    basisOf(_vDir, _vRight, _vUp);
    _qOrient.setFromUnitVectors(LOCAL_Z, _vDir);

    const upMul = blast.upgraded ? 1.2 : 1.0;
    // Generous lateral separation (±0.35m) so opposing brass-gold "(" and moon-silver ")"
    // read unmistakably as twin opposing crescent arcs and NEVER merge into a solid white "O"!
    const sep = 0.35 * upMul;

    // Left opposing arc "(" in hammered lunar brass gold
    _ptA[0] = orig[0] - _vRight.x * sep + _vDir.x * 0.16;
    _ptA[1] = orig[1] - _vRight.y * sep + _vDir.y * 0.16;
    _ptA[2] = orig[2] - _vRight.z * sep + _vDir.z * 0.16;
    const psLeft = crescentMuzzleArcGold.spawn(_ptA, _qOrient, upMul);
    psLeft.startRotation = ROT_PI;

    // Right opposing arc ")" in cool moon-silver
    _ptB[0] = orig[0] + _vRight.x * sep + _vDir.x * 0.16;
    _ptB[1] = orig[1] + _vRight.y * sep + _vDir.y * 0.16;
    _ptB[2] = orig[2] + _vRight.z * sep + _vDir.z * 0.16;
    const psRight = crescentMuzzleArcSilver.spawn(_ptB, _qOrient, upMul);
    psRight.startRotation = ROT_ZERO;

    // Wide ConeEmitter (angle 0.65) blast of 22 silver-gold sparks + pale blue-silver gunsmoke!
    crescentMuzzleSparks.spawn(orig, _qOrient, upMul);
    crescentMuzzleSmoke.spawn(orig, _qOrient, upMul);
  };

  const launchCrescentPellet = (proj: ActiveProjectile, ctx: SolarVfxContext): void => {
    const orig = ctx.muzzle;
    proj.from[0] = orig[0];
    proj.from[1] = orig[1];
    proj.from[2] = orig[2];

    const far = safeRay(proj.from, proj.to, ctx, _vDir);
    _qOrient.setFromUnitVectors(LOCAL_Z, _vDir);

    const bladeScale = proj.upgraded ? 1.28 : 0.96;
    const blade = crescentPelletBlade.acquire(proj.from, _qOrient, bladeScale);
    const trail = crescentPelletTrail.acquire(proj.from);
    proj.movers.push(blade, trail);

    // Crisp gleaming crescent glint along mid-flight.
    if (far > 0.4) {
      _ptA[0] = proj.from[0] + _vDir.x * Math.min(far * 0.35, 1.4);
      _ptA[1] = proj.from[1] + _vDir.y * Math.min(far * 0.35, 1.4);
      _ptA[2] = proj.from[2] + _vDir.z * Math.min(far * 0.35, 1.4);
      crescentPelletGlint.spawn(_ptA, undefined, proj.upgraded ? 1.08 : 0.82);
    }
  };

  const launchTelescope = (proj: ActiveProjectile, ctx: SolarVfxContext): void => {
    const orig = ctx.muzzle;
    proj.from[0] = orig[0];
    proj.from[1] = orig[1];
    proj.from[2] = orig[2];

    const far = safeRay(proj.from, proj.to, ctx, _vDir);
    _qOrient.setFromUnitVectors(LOCAL_Z, _vDir);

    // 1. Muzzle expanding 3D brass aperture ring (+ nested royal-cobalt inner aperture when upgraded) + STAR_8 + sparks.
    scopeMuzzleRing.spawn(proj.from, _qOrient, proj.upgraded ? 1.32 : 1.06);
    if (proj.upgraded) {
      _ptA[0] = proj.from[0] + _vDir.x * 0.08;
      _ptA[1] = proj.from[1] + _vDir.y * 0.08;
      _ptA[2] = proj.from[2] + _vDir.z * 0.08;
      scopeOrreryInner.spawn(_ptA, _qOrient, 1.02);
    }
    scopeMuzzleStar.spawn(proj.from, _qOrient, proj.upgraded ? 1.2 : 0.96);
    scopeMuzzleSparks.spawn(proj.from, _qOrient, proj.upgraded ? 1.2 : 1.0);

    if (far < 0.12) return;

    // 2. Instant frame-1 razor starlight rail core + Van Gogh royal-cobalt plasma corona sheath!
    // scopeRailCore nominalLen = 24.05 * 0.135 ≈ 3.25m; scopeRailCorona nominalLen = 10.55 * 0.36 ≈ 3.80m.
    emitSegmentedBeam(scopeRailCore, proj.from, proj.to, 3.15, 8, proj.upgraded ? 1.25 : 0.96);
    emitSegmentedBeam(scopeRailCorona, proj.from, proj.to, 3.65, 7, proj.upgraded ? 1.25 : 0.92);

    // 3. Bold sculpted 3D geoAstrolabeRing golden-brass orrery rings spaced along `span` + OrbitOverLife motes!
    const ringSpan = proj.span > 0 ? Math.min(far, proj.span) : Math.min(far, 18);
    const ringCount = proj.upgraded ? 6 : 5;
    const startDist = Math.min(1.35, ringSpan * 0.18);
    const endDist = Math.max(startDist + 0.5, ringSpan - 0.6);

    for (let r = 0; r < ringCount; r++) {
      const frac = ringCount > 1 ? r / (ringCount - 1) : 0.5;
      const d = startDist + (endDist - startDist) * frac;
      if (d > far) break;
      _ptA[0] = proj.from[0] + _vDir.x * d;
      _ptA[1] = proj.from[1] + _vDir.y * d;
      _ptA[2] = proj.from[2] + _vDir.z * d;

      // Bold ~0.48–0.62m golden-brass outer radius paired with royal-cobalt counter-spinning inner gimbal!
      const baseScale = (proj.upgraded ? 1.18 : 1.02) + (r % 2) * 0.16;
      if (r % 2 === 0) {
        scopeOrreryOuterA.spawn(_ptA, _qOrient, baseScale);
      } else {
        scopeOrreryOuterB.spawn(_ptA, _qOrient, baseScale);
      }
      if (proj.upgraded) {
        scopeOrreryInner.spawn(_ptA, _qOrient, baseScale * 0.92);
      }
      scopeOrreryMotes.spawn(_ptA, _qOrient, baseScale);
    }

    // 4. Acquire hyper-velocity comet Trail + twin (or triple when upgraded) counter-rotating helical Trail ribbons!
    const comet = scopeCometTrail.acquire(proj.from);
    const helixCobalt = scopeHelixCobalt.acquire(proj.from);
    const helixGold = scopeHelixGold.acquire(proj.from);
    proj.movers.push(comet, helixCobalt, helixGold);
    if (proj.upgraded) {
      const helixCyan = scopeHelixCyan.acquire(proj.from);
      proj.movers.push(helixCyan);
    }
  };

  const launchCrescentWave = (wave: ActiveWave, ctx: SolarVfxContext): void => {
    wave.from[0] = ctx.muzzle[0];
    wave.from[1] = ctx.muzzle[1];
    wave.from[2] = ctx.muzzle[2];

    _vDir.set(wave.dir[0], wave.dir[1], wave.dir[2]);
    if (_vDir.lengthSq() < 1e-6) aimDirection(ctx, _vDir);
    else _vDir.normalize();
    wave.dir[0] = _vDir.x;
    wave.dir[1] = _vDir.y;
    wave.dir[2] = _vDir.z;

    basisOf(_vDir, _vRight, _vUp);
    _qOrient.setFromUnitVectors(LOCAL_Z, _vDir);
    _qCombined.copy(_qOrient).multiply(Q_SCYTHE_LOCAL);

    _ptA[0] = wave.from[0] + _vDir.x * 0.85;
    _ptA[1] = wave.from[1] + _vDir.y * 0.85;
    _ptA[2] = wave.from[2] + _vDir.z * 0.85;

    // Razor-sharp sculpted 3D crescent scythe (1.05m -> 2.15m) + clean translucent CRESCENT_ARC silver rim!
    wave.scytheMesh = crescentScytheMesh.acquire(_ptA, _qCombined, 1.05);
    wave.scytheAura = crescentScytheAura.acquire(_ptA, _qOrient, 1.0);
    wave.trailCenter = crescentScytheTrailCenter.acquire(_ptA);

    const cr = Math.cos(SCYTHE_ROLL);
    const sr = Math.sin(SCYTHE_ROLL);
    const initSpan = 0.54;
    _ptB[0] = _ptA[0] + (_vRight.x * cr + _vUp.x * sr) * initSpan - _vDir.x * 0.34;
    _ptB[1] = _ptA[1] + (_vRight.y * cr + _vUp.y * sr) * initSpan - _vDir.y * 0.34;
    _ptB[2] = _ptA[2] + (_vRight.z * cr + _vUp.z * sr) * initSpan - _vDir.z * 0.34;
    wave.trailHornR = crescentScytheTrailHorn.acquire(_ptB);

    _ptMid[0] = _ptA[0] - (_vRight.x * cr + _vUp.x * sr) * initSpan - _vDir.x * 0.34;
    _ptMid[1] = _ptA[1] - (_vRight.y * cr + _vUp.y * sr) * initSpan - _vDir.y * 0.34;
    _ptMid[2] = _ptA[2] - (_vRight.z * cr + _vUp.z * sr) * initSpan - _vDir.z * 0.34;
    wave.trailHornL = crescentScytheTrailHorn.acquire(_ptMid);

    wave.stardust = crescentScytheStardust.acquire(_ptA);
  };

  const triggerFlare = (fl: ActiveFlare, ctx: SolarVfxContext): void => {
    offsetTowardEye(fl.at, ctx.eye, 0.24, 0.08, _ptA);
    fl.pendingMotes = 0;

    if (fl.kind === "lamp") {
      if (fl.upgraded) {
        lampImpactBloomUp.spawn(_ptA, undefined, 1.0);
        lampImpactRingUp.spawn(_ptA, undefined, 1.0);
        lampImpactSparksUp.spawn(_ptA, undefined, 1.0);
        lampImpactSmoke.spawn(fl.at, undefined, 1.15);
      } else {
        lampImpactBloomBase.spawn(_ptA, undefined, 1.0);
        lampImpactSparksBase.spawn(_ptA, undefined, 1.0);
        lampImpactSmoke.spawn(fl.at, undefined, 0.9);
      }
    } else if (fl.kind === "crescent") {
      crescentImpactSlash.spawn(_ptA, undefined, fl.upgraded ? 1.18 : 0.95);
      crescentPelletGlint.spawn(_ptA, undefined, fl.upgraded ? 1.2 : 0.92);
    } else if (fl.kind === "scope") {
      const mul = fl.upgraded ? 1.18 : 0.95;
      scopePierceStar.spawn(_ptA, undefined, mul);
      scopePierceRing.spawn(_ptA, undefined, mul);
      scopePierceSparks.spawn(_ptA, undefined, mul);
    } else {
      // Constellation Resonance radiant cobalt-gold cosmic supernova burst at chained target!
      scopePierceStar.spawn(_ptA, undefined, 1.24);
      scopePierceRing.spawn(_ptA, undefined, 1.2);
      scopePierceSparks.spawn(_ptA, undefined, 1.18);
    }
  };

  // ============================================================================================
  // Public Interface
  // ============================================================================================

  const fire = (shot: ShotInput): void => {
    if (shot.weapon !== "lamplighter" && shot.weapon !== "crescent" && shot.weapon !== "telescope") {
      return;
    }

    const { weapon, from, to, hit, more = [], upgraded = false, hand = "right", resonance = [] } = shot;
    const baseLasts = SHOT_DURATIONS[weapon];
    const lasts = upgraded
      ? weapon === "telescope"
        ? 0.36
        : weapon === "lamplighter"
          ? 0.15
          : 0.145
      : baseLasts;
    const phase = rand() * Math.PI * 2;

    if (weapon === "lamplighter") {
      pushProjectile({
        weapon,
        from: [from[0], from[1], from[2]],
        to: [to[0], to[1], to[2]],
        t: 0,
        lasts,
        upgraded,
        hand,
        phase,
        span: 0,
        launched: false,
        triggerMuzzle: true,
        movers: [],
      });
      if (hit !== "air") {
        pushFlare("lamp", to, upgraded ? 0.34 : 0.26, 0.04, upgraded, upgraded ? 24 : 16);
      }
      return;
    }

    if (weapon === "crescent") {
      // Throttle unified muzzle blast & colossal sweeping moon-scythe so 9/14 pellets trigger ONE majestic blast.
      if (crescentBlastCooldown <= 0) {
        crescentBlastCooldown = CRESCENT_BLAST_THROTTLE;
        pendingCrescentBlasts.push({
          weapon: "crescent",
          from: [from[0], from[1], from[2]],
          to: [to[0], to[1], to[2]],
          upgraded,
        });
        if (upgraded) {
          pushWave(from, to);
        }
      }

      pushProjectile({
        weapon,
        from: [from[0], from[1], from[2]],
        to: [to[0], to[1], to[2]],
        t: 0,
        lasts,
        upgraded,
        hand,
        phase,
        span: 0,
        launched: false,
        triggerMuzzle: false,
        movers: [],
      });

      let slashCount = 0;
      const slashCap = upgraded ? 10 : 6;
      if (hit !== "air") {
        pushFlare("crescent", to, upgraded ? 0.26 : 0.18, 0.035, upgraded, 9);
        slashCount++;
      }
      for (let i = 0; i < more.length; i++) {
        const extra = more[i];
        pushProjectile({
          weapon,
          from: [from[0], from[1], from[2]],
          to: [extra.to[0], extra.to[1], extra.to[2]],
          t: 0,
          lasts,
          upgraded,
          hand,
          phase: rand() * Math.PI * 2,
          span: 0,
          launched: false,
          triggerMuzzle: false,
          movers: [],
        });
        if (extra.hit !== "air" && slashCount < slashCap) {
          pushFlare("crescent", extra.to, upgraded ? 0.26 : 0.18, 0.035, upgraded, 9);
          slashCount++;
        }
      }
      return;
    }

    // The Telescope: one commanding celestial rail to the furthest point along the piercing line.
    let farTo: V3 = to;
    let maxDist = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    let furthestHit = hit !== "air" ? maxDist : 0;
    for (let i = 0; i < more.length; i++) {
      const extra = more[i];
      const d = Math.hypot(extra.to[0] - from[0], extra.to[1] - from[1], extra.to[2] - from[2]);
      if (d > maxDist) {
        maxDist = d;
        farTo = extra.to;
      }
      if (extra.hit !== "air" && d > furthestHit) furthestHit = d;
    }
    const span = furthestHit > 0 ? clamp(furthestHit + 2.5, 6, Math.min(maxDist, 22)) : Math.min(maxDist, 18);

    pushProjectile({
      weapon,
      from: [from[0], from[1], from[2]],
      to: [farTo[0], farTo[1], farTo[2]],
      t: 0,
      lasts,
      upgraded,
      hand,
      phase,
      span,
      launched: false,
      triggerMuzzle: true,
      movers: [],
    });

    if (hit !== "air") {
      pushFlare("scope", to, upgraded ? 0.36 : 0.28, 0, upgraded, 18);
    }
    for (let i = 0; i < more.length; i++) {
      const extra = more[i];
      if (extra.hit !== "air") {
        pushFlare("scope", extra.to, upgraded ? 0.36 : 0.28, 0, upgraded, 18);
      }
    }

    const hasNearbyScopeFlare = (pt: V3): boolean => {
      for (let f = 0; f < flares.length; f++) {
        const fl = flares[f];
        if (
          (fl.kind === "scope" || fl.kind === "resonance") &&
          Math.hypot(fl.at[0] - pt[0], fl.at[1] - pt[1], fl.at[2] - pt[2]) < 0.25
        ) {
          return true;
        }
      }
      return false;
    };

    for (let i = 0; i < resonance.length; i++) {
      const link = resonance[i];
      pushArc(link.from, link.to);
      if (!hasNearbyScopeFlare(link.from)) {
        pushFlare("resonance", link.from, 0.34, 0.01, true, 18);
      }
      if (!hasNearbyScopeFlare(link.to)) {
        pushFlare("resonance", link.to, 0.34, 0.01, true, 18);
      }
    }
  };

  const update = (dt: number, ctx: SolarVfxContext): void => {
    if (!Number.isFinite(dt) || dt <= 0) return;
    const step = Math.min(dt, MAX_DT);

    if (crescentBlastCooldown > 0) {
      crescentBlastCooldown = Math.max(0, crescentBlastCooldown - step);
    }

    // 1. Flush throttled Crescent unified muzzle blasts at live muzzle.
    if (pendingCrescentBlasts.length > 0) {
      for (let i = 0; i < pendingCrescentBlasts.length; i++) {
        launchCrescentMuzzle(pendingCrescentBlasts[i], ctx);
      }
      pendingCrescentBlasts.length = 0;
    }

    // 2. Step all active projectiles (Lamplighter bolts, Crescent pellets, Telescope rails).
    let writeProj = 0;
    for (let i = 0; i < projectiles.length; i++) {
      const proj = projectiles[i];

      if (!proj.launched) {
        proj.launched = true;
        if (proj.weapon === "lamplighter") launchLamplighter(proj, ctx);
        else if (proj.weapon === "crescent") launchCrescentPellet(proj, ctx);
        else launchTelescope(proj, ctx);
      }

      proj.t += step;
      const u = clamp(proj.t / proj.lasts, 0, 1);
      const far = safeRay(proj.from, proj.to, ctx, _vDir);

      if (proj.weapon === "lamplighter") {
        const headU = clamp(u * 1.15, 0, 1);
        _ptA[0] = proj.from[0] + (proj.to[0] - proj.from[0]) * headU;
        _ptA[1] = proj.from[1] + (proj.to[1] - proj.from[1]) * headU;
        _ptA[2] = proj.from[2] + (proj.to[2] - proj.from[2]) * headU;

        if (proj.upgraded && proj.movers.length >= 6) {
          // Mover order: [0]=coreTrail, [1]=helixGold, [2]=helixEmber, [3]=headFlame, [4]=headGlow, [5]=embers
          proj.movers[0].move(_ptA);
          proj.movers[3].move(_ptA);
          proj.movers[4].move(_ptA);
          proj.movers[5].move(_ptA);

          basisOf(_vDir, _vRight, _vUp);
          const turns = clamp(far * 0.44, 1.6, 3.2) * Math.PI * 2;
          const env = Math.sin(clamp(headU, 0.05, 0.95) * Math.PI);
          // Wider orbital separation so twin gilded & crimson ribbons weave clearly outside the molten core!
          const helixR = (0.16 + u * 0.08) * (0.45 + 0.55 * env);
          const angBase = headU * turns - proj.t * 18 + proj.phase;

          // Counter-orbiting ribbon #1 (+1 angle)
          const c1 = Math.cos(angBase) * helixR;
          const s1 = Math.sin(angBase) * helixR;
          _ptB[0] = _ptA[0] + _vRight.x * c1 + _vUp.x * s1;
          _ptB[1] = _ptA[1] + _vRight.y * c1 + _vUp.y * s1;
          _ptB[2] = _ptA[2] + _vRight.z * c1 + _vUp.z * s1;
          proj.movers[1].move(_ptB);

          // Counter-orbiting ribbon #2 (-1 angle, opposite phase)
          const angOpp = -angBase + Math.PI;
          const c2 = Math.cos(angOpp) * helixR;
          const s2 = Math.sin(angOpp) * helixR;
          _ptMid[0] = _ptA[0] + _vRight.x * c2 + _vUp.x * s2;
          _ptMid[1] = _ptA[1] + _vRight.y * c2 + _vUp.y * s2;
          _ptMid[2] = _ptA[2] + _vRight.z * c2 + _vUp.z * s2;
          proj.movers[2].move(_ptMid);
        } else if (proj.movers.length >= 4) {
          // Mover order: [0]=coreTrail, [1]=headFlame, [2]=headGlow, [3]=embers
          proj.movers[0].move(_ptA);
          proj.movers[1].move(_ptA);
          proj.movers[2].move(_ptA);
          proj.movers[3].move(_ptA);
        }
      } else if (proj.weapon === "crescent") {
        const headU = clamp(u * 1.15, 0, 1);
        _ptA[0] = proj.from[0] + (proj.to[0] - proj.from[0]) * headU;
        _ptA[1] = proj.from[1] + (proj.to[1] - proj.from[1]) * headU;
        _ptA[2] = proj.from[2] + (proj.to[2] - proj.from[2]) * headU;
        const distFade = clamp(1.18 - (headU * far) / 15, 0.42, 1);
        const sc = (proj.upgraded ? 1.28 : 0.96) * distFade;

        if (proj.movers.length >= 2) {
          proj.movers[0].move(_ptA, undefined, sc);
          proj.movers[1].move(_ptA);
        }
      } else {
        // Telescope: surge comet streak & counter-rotating cobalt/gold/(cyan) helical Trail ribbons along the rail!
        const railSpan = Math.min(far, 24);
        const cometU = clamp(proj.t / Math.min(0.11, proj.lasts * 0.5), 0, 1);
        const helixU = clamp(proj.t / Math.min(0.16, proj.lasts * 0.65), 0, 1);

        if (proj.movers.length >= 3 && far > 0.12) {
          // [0] comet streak along full far distance
          _ptA[0] = proj.from[0] + _vDir.x * (far * cometU);
          _ptA[1] = proj.from[1] + _vDir.y * (far * cometU);
          _ptA[2] = proj.from[2] + _vDir.z * (far * cometU);
          proj.movers[0].move(_ptA);
          if (cometU >= 1) proj.movers[0].release();

          // [1] cobalt helix (+1), [2] gold helix (-1), [3] upgraded cyan helix (+1.25)
          basisOf(_vDir, _vRight, _vUp);
          const d = railSpan * helixU;
          const cx = proj.from[0] + _vDir.x * d;
          const cy = proj.from[1] + _vDir.y * d;
          const cz = proj.from[2] + _vDir.z * d;
          const turns = clamp(railSpan * 0.22, 1.5, 3.4) * Math.PI * 2;
          const radius = (proj.upgraded ? 0.24 : 0.16) + helixU * (proj.upgraded ? 0.12 : 0.06);

          const aCobalt = helixU * turns - proj.t * 10 + proj.phase;
          _ptB[0] = cx + (_vRight.x * Math.cos(aCobalt) + _vUp.x * Math.sin(aCobalt)) * radius;
          _ptB[1] = cy + (_vRight.y * Math.cos(aCobalt) + _vUp.y * Math.sin(aCobalt)) * radius;
          _ptB[2] = cz + (_vRight.z * Math.cos(aCobalt) + _vUp.z * Math.sin(aCobalt)) * radius;
          proj.movers[1].move(_ptB);

          const aGold = -(helixU * turns - proj.t * 10) + proj.phase + Math.PI;
          _ptMid[0] = cx + (_vRight.x * Math.cos(aGold) + _vUp.x * Math.sin(aGold)) * radius;
          _ptMid[1] = cy + (_vRight.y * Math.cos(aGold) + _vUp.y * Math.sin(aGold)) * radius;
          _ptMid[2] = cz + (_vRight.z * Math.cos(aGold) + _vUp.z * Math.sin(aGold)) * radius;
          proj.movers[2].move(_ptMid);

          if (proj.movers.length >= 4) {
            const aCyan = helixU * turns * 1.25 - proj.t * 13 + proj.phase + Math.PI * 0.5;
            const rCyan = radius * 1.18;
            _ptA[0] = cx + (_vRight.x * Math.cos(aCyan) + _vUp.x * Math.sin(aCyan)) * rCyan;
            _ptA[1] = cy + (_vRight.y * Math.cos(aCyan) + _vUp.y * Math.sin(aCyan)) * rCyan;
            _ptA[2] = cz + (_vRight.z * Math.cos(aCyan) + _vUp.z * Math.sin(aCyan)) * rCyan;
            proj.movers[3].move(_ptA);
          }

          if (helixU >= 1) {
            for (let m = 1; m < proj.movers.length; m++) proj.movers[m].release();
          }
        }
      }

      if (proj.t < proj.lasts) {
        projectiles[writeProj++] = proj;
      } else {
        releaseAllMovers(proj.movers);
      }
    }
    projectiles.length = writeProj;

    // 3. Step Upgraded Crescent razor-sharp hammered-gold & moon-silver 3D sweeping moon-scythe shockwaves!
    let writeWave = 0;
    for (let i = 0; i < waves.length; i++) {
      const wave = waves[i];
      if (!wave.launched) {
        wave.launched = true;
        launchCrescentWave(wave, ctx);
      }

      wave.t += step;
      const u = clamp(wave.t / wave.lasts, 0, 1);
      const eased = easeOutCubic(u);
      const dist = 0.85 + eased * wave.range;
      // Tight razor-sharp crescent span (1.05m -> 2.15m) so enemies stay crystal-clear behind the golden-silver slash!
      const scytheScale = 1.05 + eased * 1.1;

      _vDir.set(wave.dir[0], wave.dir[1], wave.dir[2]).normalize();
      basisOf(_vDir, _vRight, _vUp);
      _qOrient.setFromUnitVectors(LOCAL_Z, _vDir);
      _qCombined.copy(_qOrient).multiply(Q_SCYTHE_LOCAL);

      const cx = wave.from[0] + _vDir.x * dist;
      const cy = wave.from[1] + _vDir.y * dist;
      const cz = wave.from[2] + _vDir.z * dist;
      _ptA[0] = cx;
      _ptA[1] = cy;
      _ptA[2] = cz;

      wave.scytheMesh?.move(_ptA, _qCombined, scytheScale);
      wave.scytheAura?.move(_ptA, _qOrient, scytheScale * 0.94);
      wave.trailCenter?.move(_ptA);
      wave.stardust?.move(_ptA);

      // Gracefully curved horn tip trajectories (curved inward bow + gentle vertical arc, NEVER flat straight bars!).
      const cr = Math.cos(SCYTHE_ROLL);
      const sr = Math.sin(SCYTHE_ROLL);
      const arcCurve = Math.sin(u * Math.PI);
      const hornLateral = scytheScale * (0.4 + 0.08 * arcCurve);
      const hornSweepBack = scytheScale * 0.34;
      const curlUp = Math.sin(u * Math.PI * 1.35) * 0.16;

      const rx = (_vRight.x * cr + _vUp.x * sr) * hornLateral;
      const ry = (_vRight.y * cr + _vUp.y * sr) * hornLateral;
      const rz = (_vRight.z * cr + _vUp.z * sr) * hornLateral;

      _ptB[0] = cx + rx - _vDir.x * hornSweepBack + _vUp.x * curlUp;
      _ptB[1] = cy + ry - _vDir.y * hornSweepBack + _vUp.y * curlUp;
      _ptB[2] = cz + rz - _vDir.z * hornSweepBack + _vUp.z * curlUp;
      wave.trailHornR?.move(_ptB);

      _ptMid[0] = cx - rx - _vDir.x * hornSweepBack - _vUp.x * curlUp;
      _ptMid[1] = cy - ry - _vDir.y * hornSweepBack - _vUp.y * curlUp;
      _ptMid[2] = cz - rz - _vDir.z * hornSweepBack - _vUp.z * curlUp;
      wave.trailHornL?.move(_ptMid);

      if (wave.t < wave.lasts) {
        waves[writeWave++] = wave;
      } else {
        releaseWaveMovers(wave);
      }
    }
    waves.length = writeWave;

    // 4. Step Upgraded Telescope Constellation Resonance bold electric cobalt + cyan-ivory lightning chains!
    let writeArc = 0;
    for (let i = 0; i < arcs.length; i++) {
      const arc = arcs[i];
      if (!arc.launched) {
        arc.launched = true;
        arc.trail = scopeArcTrail.acquire(arc.from);
      }

      arc.t += step;
      const u = clamp(arc.t / arc.lasts, 0, 1);
      const flickerStep = Math.floor(arc.t / LIGHTNING_FLICKER_STEP);
      const dist = buildLightningPolyline(arc, flickerStep, ctx);

      if (dist > 0.08) {
        // Re-emit bold jagged royal-cobalt corona + cyan-ivory core + forked LIGHTNING_BOLT segments on every flicker!
        if (flickerStep !== arc.flickerIndex && u < 0.88) {
          arc.flickerIndex = flickerStep;
          emitLightningBoltSegments(true);
        }

        // Sweep bright electric cyan-cobalt Trail rapidly along the jagged polyline (completes in ~0.08s)!
        if (arc.trail && arc.trail.active) {
          const sweepU = clamp(arc.t / Math.min(0.085, arc.lasts * 0.35), 0, 1);
          const fSeg = sweepU * LIGHTNING_SEGMENTS;
          const idx0 = clamp(Math.floor(fSeg), 0, LIGHTNING_SEGMENTS - 1);
          const frac = fSeg - idx0;
          const p0 = _arcPts[idx0];
          const p1 = _arcPts[idx0 + 1];
          _ptA[0] = p0[0] + (p1[0] - p0[0]) * frac;
          _ptA[1] = p0[1] + (p1[1] - p0[1]) * frac;
          _ptA[2] = p0[2] + (p1[2] - p0[2]) * frac;
          arc.trail.move(_ptA);
          if (sweepU >= 1) {
            arc.trail.release();
          }
        }
      }

      if (arc.t < arc.lasts) {
        arcs[writeArc++] = arc;
      } else {
        arc.trail?.release();
        arc.trail = null;
      }
    }
    arcs.length = writeArc;

    // 5. Step impact flares (Lamplighter blooms, Crescent lunar slashes, Telescope pierces & Resonance supernovas).
    let writeFlare = 0;
    for (let i = 0; i < flares.length; i++) {
      const fl = flares[i];
      fl.t += step;
      if (fl.t >= 0 && !fl.triggered) {
        fl.triggered = true;
        triggerFlare(fl, ctx);
      }
      if (fl.t < fl.lasts) {
        flares[writeFlare++] = fl;
      }
    }
    flares.length = writeFlare;
  };

  const clear = (): void => {
    for (let i = 0; i < projectiles.length; i++) {
      releaseAllMovers(projectiles[i].movers);
    }
    for (let i = 0; i < waves.length; i++) {
      releaseWaveMovers(waves[i]);
    }
    for (let i = 0; i < arcs.length; i++) {
      arcs[i].trail?.release();
    }
    projectiles = [];
    waves = [];
    arcs = [];
    flares = [];
    pendingCrescentBlasts = [];
    crescentBlastCooldown = 0;

    for (let i = 0; i < allSystemPools.length; i++) {
      allSystemPools[i].stopAll();
    }
    for (let i = 0; i < allMoverPools.length; i++) {
      allMoverPools[i].stopAll();
    }
  };

  return {
    fire,
    update,
    clear,
    get active() {
      let liveMotes = 0;
      for (let p = 0; p < moteTrackedPools.length; p++) {
        const systems = moteTrackedPools[p].systems;
        for (let s = 0; s < systems.length; s++) {
          liveMotes += systems[s].particleNum;
        }
      }
      let pendingMotes = 0;
      for (let i = 0; i < flares.length; i++) {
        pendingMotes += flares[i].pendingMotes;
      }
      return {
        shots: projectiles.length,
        flares: flares.length,
        motes: liveMotes + pendingMotes,
      };
    },
  };
}
