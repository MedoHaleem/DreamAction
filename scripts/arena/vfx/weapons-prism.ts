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
  DonutEmitter,
  EmitterMode,
  EulerGenerator,
  HemisphereEmitter,
  IntervalValue,
  Noise,
  OrbitOverLife,
  PiecewiseBezier,
  PointEmitter,
  RandomColor,
  RandomQuatGenerator,
  RecordState,
  RenderMode,
  Rotation3DOverLife,
  RotationOverLife,
  SizeOverLife,
  SpeedOverLife,
  SphereEmitter,
  TrailParticle,
  WidthOverLength,
  type ParticleSystem,
  type ParticleSystemParameters,
} from "three.quarks";
import type { V3 } from "../../../src/arena/banisher";
import {
  FLARE_DURATION,
  mirrorHelixPoint,
  nightlightFlutterPoint,
  nightlightMeteorPoint,
  SHARD_DURATION,
  SHOT_DURATIONS,
  SPLASH_DELAY,
  SPLASH_DURATION,
  toyArcPoint,
  type ShotInput,
  type SplashInput,
} from "../shots";
import { ATLAS_TILES_U, ATLAS_TILES_V, Tile, type VfxAtlas } from "./atlas";
import {
  hdr3,
  hdr4,
  makeGradient,
  orientAlong,
  q3,
  q4,
  safeIntervalSpeed,
  type MoverHandle,
  type MoverPool,
  type QuarksStage,
  type SystemPool,
} from "./pool";

/**
 * AAA `three.quarks` Weapon VFX for The Nightlight, The Favorite Toy, and The Mirror (Base + Upgraded).
 *
 * Tuned for `TownView`'s `GRADE` pass (`c *= 1.62` + highlight shoulder + sRGB gamma over Starry Night
 * indigo-cobalt): saturated linear HDR chroma prevents additive white-clipping while keeping razor-thin
 * bright cores, translucent jewel-like glass portals, rich storybook pastels, and towering 3D Supernova domes.
 *
 * Strictly batches all emitters into 7 shared GPU draw calls via `stage.atlas` shared materials & geometries:
 *   1. Additive BillBoard (4x4 atlas)
 *   2. Alpha BillBoard (4x4 atlas)
 *   3. Additive StretchedBillBoard (4x4 atlas, safeSpeed >= 0.05)
 *   4. Additive HorizontalBillBoard (4x4 atlas)
 *   5. Additive Trail (1x1 trailTex: mover trails + instant beams/helices/supernova arcs)
 *   6. Solid 3D Mesh Clockwork Gear (`matMeshSolid` + `geoClockGear` — unified single gear batch!)
 *   7. Additive 3D Mesh Mirror Prism (`matMeshAdd` + `geoMirrorPrism`)
 */

export interface PrismVfxContext {
  readonly muzzle: V3;
  readonly eye: V3;
  readonly pitch: number;
  readonly yaw: number;
  readonly floorY: number;
}

export interface PrismWeaponVfx {
  /** Handles "nightlight", "toy", and "mirror" shots (ignores others). */
  fire(shot: ShotInput): void;
  /** Handles Favorite Toy base & upgraded Clockwork Supernova splashes. */
  splash(impact: SplashInput): void;
  /** Advances moving projectiles, parabolic arcs, delayed splashes, mirror shards & halos. */
  update(dt: number, ctx: PrismVfxContext): void;
  /** Immediately stops/clears all active prism weapon effects and pooled emitters. */
  clear(): void;
  /** Current active counts (kept consistent for ShotVisuals.active reporting). */
  readonly active: {
    readonly shots: number;
    readonly splashes: number;
    readonly shards: number;
    readonly flares: number;
    readonly motes: number;
  };
}

type LinRgb = readonly [number, number, number];

// ---------- Saturated Linear HDR Palettes (Calibrated for GRADE 1.62x Over Indigo-Cobalt) ----------

// Nightlight: storybook nursery-star pastels with crisp channel separation (never clips white!).
const NIGHT_BUTTERCUP: LinRgb = [1.65, 1.28, 0.16];
const NIGHT_PEACH: LinRgb = [1.75, 0.64, 0.2];
const NIGHT_AQUA: LinRgb = [0.16, 1.42, 1.65];
const NIGHT_CORE: LinRgb = [1.95, 1.68, 0.72];
const NIGHT_TINTS: readonly LinRgb[] = [NIGHT_BUTTERCUP, NIGHT_PEACH, NIGHT_AQUA];
const AURORA_LANES = [0.25, 1.35, 2.45, 3.65, 4.75, 5.65] as const;

// Favorite Toy: rich hammered brass-gold, fiery tin-crimson, toy teal, warm ochre & painted steam.
const TOY_CREAM: LinRgb = [1.92, 1.46, 0.36];
const TOY_GOLD: LinRgb = [1.7, 1.02, 0.14];
const TOY_BRASS: LinRgb = [1.28, 0.68, 0.1];
const TOY_OCHRE: LinRgb = [1.52, 0.88, 0.14];
const TOY_CRIMSON: LinRgb = [1.82, 0.26, 0.14];
const TOY_TEAL: LinRgb = [0.16, 1.28, 1.58];
const TOY_STEAM: LinRgb = [1.05, 0.84, 0.56];
const TOY_CONFETTI_CRIMSON: LinRgb = [1.18, 0.18, 0.12];
const TOY_CONFETTI_OCHRE: LinRgb = [1.18, 0.78, 0.14];
const TOY_CONFETTI_TEAL: LinRgb = [0.14, 0.78, 1.05];
const TOY_CONFETTI_CREAM: LinRgb = [1.22, 1.04, 0.48];
const TOY_GEAR_BRASS: LinRgb = [0.92, 0.4, 0.06];
const TOY_GEAR_BRONZE: LinRgb = [0.66, 0.26, 0.04];
const TOY_GEAR_CRIMSON: LinRgb = [1.05, 0.14, 0.06];
const TOY_DOME_PALETTE: readonly LinRgb[] = [TOY_CRIMSON, TOY_GOLD, TOY_TEAL];

// Mirror: razor cool-silver core + vivid ice-cyan, rich amethyst-violet & warm pale-gold refraction.
const MIRROR_SILVER: LinRgb = [1.5, 1.78, 2.08];
const MIRROR_CYAN: LinRgb = [0.12, 1.48, 2.05];
const MIRROR_VIOLET: LinRgb = [1.05, 0.26, 2.1];
const MIRROR_PALE_GOLD: LinRgb = [1.65, 1.15, 0.28];
const MIRROR_CORE_TINTS: readonly LinRgb[] = [
  MIRROR_SILVER,
  [0.85, 1.65, 2.05],
  [1.22, 0.92, 2.05],
];

// ---------- Constants & Scratch Math (Zero Per-Frame Allocations) ----------

const MAX_SHOTS = 48;
const MAX_SPLASHES = 8;
const MAX_SHARDS = 28;
const MAX_FLARES = 32;
const MAX_FLASHES = 14;
const MAX_RIBBONS = 96;
const MAX_VERTS_PER_RIBBON = 24;

const LOCAL_Z = new THREE.Vector3(0, 0, 1);
const WORLD_UP = new THREE.Vector3(0, 1, 0);
const ALT_UP = new THREE.Vector3(1, 0, 0);
/** Rotates local +Z (HemisphereEmitter dome / DonutEmitter & CircleEmitter axis) straight up to world +Y. */
const Q_UP = new THREE.Quaternion().setFromUnitVectors(LOCAL_Z, WORLD_UP);

const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vRight = new THREE.Vector3();
const _vUp = new THREE.Vector3();
const _vP0 = new THREE.Vector3();
const _vP1 = new THREE.Vector3();
const _qTmp = new THREE.Quaternion();

const _pt0: [number, number, number] = [0, 0, 0];
const _pt1: [number, number, number] = [0, 0, 0];
const _pt2: [number, number, number] = [0, 0, 0];

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const easeOutCubic = (u: number): number => 1 - (1 - clamp(u, 0, 1)) ** 3;

function basisOf(dir: THREE.Vector3, right: THREE.Vector3, upOrtho: THREE.Vector3): void {
  const ref = Math.abs(dir.y) > 0.92 ? ALT_UP : WORLD_UP;
  right.crossVectors(dir, ref).normalize();
  upOrtho.crossVectors(right, dir).normalize();
}

function makeRng(seed = 8473): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Reusable Curve & Gradient Helpers ----------

function bezierEaseOut(start: number, end: number): PiecewiseBezier {
  const d = end - start;
  return new PiecewiseBezier([[new Bezier(start, start + d * 0.72, start + d * 0.95, end), 0]]);
}

function bezierPopFade(start: number, peak: number, end: number, peakAt = 0.2): PiecewiseBezier {
  return new PiecewiseBezier([
    [new Bezier(start, start + (peak - start) * 0.75, peak, peak), 0],
    [new Bezier(peak, peak * 0.82, peak * 0.3 + end * 0.7, end), peakAt],
  ]);
}

function bezierTaper(headWidth: number, tailWidth: number): PiecewiseBezier {
  return new PiecewiseBezier([
    [new Bezier(headWidth, headWidth * 0.84, tailWidth + (headWidth - tailWidth) * 0.24, tailWidth), 0],
  ]);
}

function bezierTwinkle(): PiecewiseBezier {
  return new PiecewiseBezier([
    [new Bezier(0.38, 1.18, 1.06, 0.72), 0],
    [new Bezier(0.72, 1.2, 0.85, 0.04), 0.45],
  ]);
}

function unitWhite(): ConstantColor {
  return new ConstantColor(q4(1, 1, 1, 1));
}

function fadeAlphaGradient(endScale = 0.85, holdEnd = 0.6, startAlpha = 1): ColorOverLife {
  return new ColorOverLife(
    makeGradient(
      [
        [q3(1, 1, 1), 0],
        [q3(endScale, endScale, endScale), 1],
      ],
      [
        [startAlpha, 0],
        [startAlpha, holdEnd],
        [0, 1],
      ],
    ),
  );
}

// ---------- Procedural Instant Ribbon Writer (Zero Extra Draw Calls — Shares TrailBatch) ----------

interface RibbonSlot {
  readonly particle: TrailParticle;
  readonly records: RecordState[];
}

interface RibbonWriter {
  readonly system: ParticleSystem;
  beginFrame(): void;
  pushPolyline(
    count: number,
    sample: (i: number, frac: number, outPos: [number, number, number], outStyle: [number, number, number, number, number]) => void,
  ): void;
  endFrame(): void;
  clear(): void;
}

function createRibbonWriter(stage: QuarksStage): RibbonWriter {
  const system = stage.register({
    duration: 10,
    looping: true,
    worldSpace: true,
    onlyUsedByOther: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(10),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.1),
    startColor: unitWhite(),
    emissionOverTime: new ConstantValue(0),
    material: stage.atlas.matTrailAdd,
    renderMode: RenderMode.Trail,
    rendererEmitterSettings: {
      startLength: new ConstantValue(MAX_VERTS_PER_RIBBON),
      followLocalOrigin: false,
    },
    uTileCount: 1,
    vTileCount: 1,
  });

  // Pre-allocate reusable TrailParticles and RecordStates to eliminate per-frame allocations.
  const slots: RibbonSlot[] = [];
  for (let i = 0; i < MAX_RIBBONS; i++) {
    const particle = new TrailParticle();
    particle.life = 10;
    particle.length = MAX_VERTS_PER_RIBBON;
    const records: RecordState[] = [];
    for (let v = 0; v < MAX_VERTS_PER_RIBBON; v++) {
      records.push(new RecordState(q3(0, 0, 0), 0.05, q4(1, 1, 1, 1)));
    }
    slots.push({ particle, records });
    system.particles.push(particle);
  }

  let cursor = 0;
  const samplePos: [number, number, number] = [0, 0, 0];
  // [r, g, b, a, width]
  const sampleStyle: [number, number, number, number, number] = [1, 1, 1, 1, 0.05];

  return {
    system,
    beginFrame() {
      cursor = 0;
    },
    pushPolyline(count, sample) {
      if (cursor >= MAX_RIBBONS) return;
      const n = Math.min(MAX_VERTS_PER_RIBBON, Math.max(2, count));
      const slot = slots[cursor++];
      const tp = slot.particle;
      tp.age = 0;
      tp.life = 10;
      tp.length = n;
      tp.previous.clear();
      const denom = n - 1;
      for (let i = 0; i < n; i++) {
        sample(i, i / denom, samplePos, sampleStyle);
        const rec = slot.records[i]!;
        rec.position.set(samplePos[0], samplePos[1], samplePos[2]);
        rec.color.set(sampleStyle[0], sampleStyle[1], sampleStyle[2], sampleStyle[3]);
        rec.size = sampleStyle[4];
        tp.previous.push(rec);
      }
      tp.position.copy(slot.records[n - 1]!.position);
    },
    endFrame() {
      for (let i = cursor; i < system.particleNum; i++) {
        slots[i]?.particle.previous.clear();
      }
      system.particleNum = cursor;
    },
    clear() {
      cursor = 0;
      for (let i = 0; i < slots.length; i++) {
        slots[i]!.particle.previous.clear();
      }
      system.particleNum = 0;
      system.stop();
    },
  };
}

// ---------- Active Effect Trackers ----------

type PrismWeapon = "nightlight" | "toy" | "mirror";

interface ActiveBeam {
  weapon: PrismWeapon;
  from: [number, number, number];
  to: [number, number, number];
  t: number;
  lasts: number;
  fixed: boolean;
  variant: number;
  phase: number;
  upgraded: boolean;
  shattered: boolean;
  started: boolean;
  movers: MoverHandle[];
}

interface ActiveSplash {
  x: number;
  y: number;
  z: number;
  radius: number;
  t: number;
  lasts: number;
  phase: number;
  upgraded: boolean;
  fuseSpawned: boolean;
  burstSpawned: boolean;
}

interface ActiveShard {
  at: [number, number, number];
  normal: [number, number, number];
  t: number;
  lasts: number;
  upgraded: boolean;
  spawned: boolean;
}

interface ActiveFlare {
  at: [number, number, number];
  t: number;
  lasts: number;
  upgraded: boolean;
  tintIndex: number;
  spawned: boolean;
}

interface PendingMuzzle {
  weapon: PrismWeapon;
  from: [number, number, number];
  to: [number, number, number];
  variant: number;
  upgraded: boolean;
}

// ---------- Factory Implementation ----------

export function createPrismWeaponVfx(stage: QuarksStage): PrismWeaponVfx {
  const rand = makeRng(9021);
  const ribbons = createRibbonWriter(stage);

  const allPools: SystemPool[] = [];
  const allMoverPools: MoverPool[] = [];
  const moteSystems: ParticleSystem[] = [];

  const regPool = (
    size: number,
    factory: (a: VfxAtlas) => ParticleSystemParameters,
    trackMotes = false,
  ): SystemPool => {
    const pool = stage.createPool(size, factory);
    allPools.push(pool);
    if (trackMotes) moteSystems.push(...pool.systems);
    return pool;
  };

  const regMover = (
    size: number,
    factory: (a: VfxAtlas) => ParticleSystemParameters,
    trackMotes = false,
  ): MoverPool => {
    const pool = stage.createMoverPool(size, factory);
    allMoverPools.push(pool);
    if (trackMotes) moteSystems.push(...pool.systems);
    return pool;
  };

  // =========================================================================
  // 1. THE NIGHTLIGHT POOLS (Storybook Pastel Nursery-Star + Aurora Shower)
  // =========================================================================

  const nightBaseMuzzleStar: SystemPool[] = NIGHT_TINTS.map((tint) =>
    regPool(2, (a) => ({
      duration: 0.1,
      looping: false,
      worldSpace: true,
      shape: new PointEmitter(),
      startLife: new ConstantValue(0.088),
      startSpeed: new ConstantValue(0),
      startSize: new ConstantValue(0.38),
      startRotation: new IntervalValue(0, Math.PI * 2),
      startColor: unitWhite(),
      startTileIndex: new ConstantValue(Tile.STAR_4),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new RotationOverLife(new ConstantValue(10)),
        new SizeOverLife(bezierPopFade(0.55, 1.08, 0.1, 0.25)),
        new ColorOverLife(
          makeGradient(
            [
              [hdr3(tint, 1.0), 0],
              [hdr3(tint, 0.82), 0.55],
              [hdr3(tint, 0.45), 1],
            ],
            [
              [0.78, 0],
              [0.65, 0.45],
              [0, 1],
            ],
          ),
        ),
      ],
      material: a.matAdd,
      renderMode: RenderMode.BillBoard,
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    })),
  );

  const nightBaseMuzzleBokeh = regPool(4, (a) => ({
    duration: 0.12,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.1),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.34),
    startColor: new RandomColor(hdr4(NIGHT_BUTTERCUP, 0.72, 0.52), hdr4(NIGHT_AQUA, 0.72, 0.52)),
    startTileIndex: new ConstantValue(Tile.FIREFLY_BOKEH),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [new SizeOverLife(bezierEaseOut(0.45, 1.1)), fadeAlphaGradient(0.6, 0.3)],
    material: a.matAdd,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  const nightBaseHead: MoverPool[] = NIGHT_TINTS.map((tint) =>
    regMover(2, (a) => ({
      duration: 0.5,
      looping: false,
      worldSpace: false,
      shape: new PointEmitter(),
      startLife: new ConstantValue(0.095),
      startSpeed: new ConstantValue(0),
      startSize: new ConstantValue(0.34),
      startRotation: new IntervalValue(0, Math.PI * 2),
      startColor: unitWhite(),
      startTileIndex: new ConstantValue(Tile.STAR_4),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new RotationOverLife(new ConstantValue(16)),
        new SizeOverLife(bezierPopFade(0.8, 1.12, 0.25, 0.25)),
        new ColorOverLife(
          makeGradient(
            [
              [hdr3(tint, 1.05), 0],
              [hdr3(tint, 0.9), 0.55],
              [hdr3(tint, 0.65), 1],
            ],
            [
              [0.82, 0],
              [0.72, 0.65],
              [0, 1],
            ],
          ),
        ),
      ],
      material: a.matAdd,
      renderMode: RenderMode.BillBoard,
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    })),
  );

  const nightDartBokehMover = regMover(6, (a) => ({
    duration: 0.5,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.145),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.32),
    startColor: new RandomColor(hdr4(NIGHT_PEACH, 0.68, 0.44), hdr4(NIGHT_AQUA, 0.68, 0.44)),
    startTileIndex: new ConstantValue(Tile.FIREFLY_BOKEH),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [new SizeOverLife(bezierTwinkle()), fadeAlphaGradient(0.7, 0.6)],
    material: a.matAdd,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Soft translucent pastel outer aura trail (paired with slender saturated ribbon so combined sum never clips white!)
  const nightBaseTrail: MoverPool[] = NIGHT_TINTS.map((tint, idx) => {
    const nextTint = NIGHT_TINTS[(idx + 1) % NIGHT_TINTS.length]!;
    return regMover(3, (a) => ({
      duration: 1.0,
      looping: false,
      worldSpace: true,
      shape: new PointEmitter(),
      startLife: new ConstantValue(0.3),
      startSpeed: new ConstantValue(0),
      startSize: new ConstantValue(0.095),
      startColor: unitWhite(),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new WidthOverLength(bezierTaper(0.095, 0.01)),
        new ColorOverLife(
          makeGradient(
            [
              [hdr3(tint, 0.85), 0],
              [hdr3(tint, 0.72), 0.4],
              [hdr3(nextTint, 0.62), 1],
            ],
            [
              [0.44, 0],
              [0.36, 0.6],
              [0, 1],
            ],
          ),
        ),
      ],
      material: a.matTrailAdd,
      renderMode: RenderMode.Trail,
      rendererEmitterSettings: {
        startLength: new ConstantValue(7),
        followLocalOrigin: true,
      },
      uTileCount: 1,
      vTileCount: 1,
    }));
  });

  const nightBaseFireflyWake: MoverPool[] = NIGHT_TINTS.map((tint) =>
    regMover(
      2,
      (a) => ({
        duration: 1.0,
        looping: true,
        worldSpace: true,
        shape: new SphereEmitter({ radius: 0.14 }),
        startLife: new IntervalValue(0.24, 0.4),
        startSpeed: new IntervalValue(0.28, 0.72),
        startSize: new IntervalValue(0.11, 0.19),
        startColor: new ColorRange(hdr4(tint, 0.96, 0.85), hdr4(tint, 0.78, 0.72)),
        startTileIndex: new ConstantValue(Tile.FIREFLY_BOKEH),
        emissionOverTime: new ConstantValue(64),
        behaviors: [
          new Noise(new ConstantValue(4.0), new ConstantValue(0.9), new ConstantValue(0.32), new ConstantValue(0)),
          new ApplyForce(q3(0, 1, 0), new ConstantValue(0.9)),
          new SizeOverLife(bezierTwinkle()),
          fadeAlphaGradient(0.8, 0.55),
        ],
        material: a.matAdd,
        renderMode: RenderMode.BillBoard,
        uTileCount: ATLAS_TILES_U,
        vTileCount: ATLAS_TILES_V,
      }),
      true,
    ),
  );

  const nightBaseImpactStar: SystemPool[] = NIGHT_TINTS.map((tint) =>
    regPool(2, (a) => ({
      duration: 0.25,
      looping: false,
      worldSpace: true,
      shape: new PointEmitter(),
      startLife: new ConstantValue(0.22),
      startSpeed: new ConstantValue(0),
      startSize: new ConstantValue(0.48),
      startRotation: new IntervalValue(0, Math.PI * 2),
      startColor: unitWhite(),
      startTileIndex: new ConstantValue(Tile.STAR_4),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new RotationOverLife(new ConstantValue(9)),
        new SizeOverLife(bezierPopFade(0.35, 1.1, 0.05, 0.2)),
        new ColorOverLife(
          makeGradient(
            [
              [hdr3(tint, 1.05), 0],
              [hdr3(tint, 0.88), 0.5],
              [hdr3(tint, 0.5), 1],
            ],
            [
              [0.74, 0],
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
    })),
  );

  const nightBaseImpactFireflies: SystemPool[] = NIGHT_TINTS.map((tint) =>
    regPool(
      2,
      (a) => ({
        duration: 0.42,
        looping: false,
        worldSpace: true,
        shape: new SphereEmitter({ radius: 0.16 }),
        startLife: new IntervalValue(0.26, 0.42),
        startSpeed: new IntervalValue(0.7, 1.8),
        startSize: new IntervalValue(0.11, 0.18),
        startColor: new ColorRange(hdr4(tint, 0.98, 0.85), hdr4(NIGHT_CORE, 0.72, 0.72)),
        startTileIndex: new ConstantValue(Tile.FIREFLY_BOKEH),
        emissionOverTime: new ConstantValue(0),
        emissionBursts: [{ time: 0, count: new ConstantValue(6), cycle: 1, interval: 0.01, probability: 1 }],
        behaviors: [
          new Noise(new ConstantValue(4.0), new ConstantValue(0.9), new ConstantValue(0.32), new ConstantValue(0)),
          new ApplyForce(q3(0, 1, 0), new ConstantValue(0.9)),
          new SpeedOverLife(bezierEaseOut(1.0, 0.25)),
          new SizeOverLife(bezierTwinkle()),
          fadeAlphaGradient(0.75, 0.55),
        ],
        material: a.matAdd,
        renderMode: RenderMode.BillBoard,
        uTileCount: ATLAS_TILES_U,
        vTileCount: ATLAS_TILES_V,
      }),
      true,
    ),
  );

  // Upgraded Nightlight (Aurora Star-Stream / Shooting-Star Meteor Shower)
  const nightUpMuzzleStar = regPool(3, (a) => ({
    duration: 0.15,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.125),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.56),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.STAR_8),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(-9)),
      new SizeOverLife(bezierPopFade(0.5, 1.1, 0.1, 0.22)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(NIGHT_BUTTERCUP, 0.95), 0],
            [hdr3(NIGHT_PEACH, 0.92), 0.45],
            [hdr3(NIGHT_AQUA, 0.85), 1],
          ],
          [
            [0.72, 0],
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

  const nightUpMuzzleGlitter = regPool(
    3,
    (a) => ({
      duration: 0.3,
      looping: false,
      worldSpace: true,
      shape: new ConeEmitter({ radius: 0.08, angle: 0.55 }),
      startLife: new IntervalValue(0.18, 0.3),
      startSpeed: new IntervalValue(1.5, 3.4),
      startSize: new IntervalValue(0.1, 0.17),
      startRotation: new IntervalValue(0, Math.PI * 2),
      startColor: new RandomColor(hdr4(NIGHT_PEACH, 0.98, 0.82), hdr4(NIGHT_AQUA, 0.98, 0.82)),
      startTileIndex: new ConstantValue(Tile.STARLIGHT_MOTE),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(10), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new Noise(new ConstantValue(3.5), new ConstantValue(0.75), new ConstantValue(0.24), new ConstantValue(0)),
        new RotationOverLife(new IntervalValue(-10, 10)),
        new SpeedOverLife(bezierEaseOut(1.0, 0.25)),
        new SizeOverLife(bezierTwinkle()),
        fadeAlphaGradient(0.75, 0.5),
      ],
      material: a.matAdd,
      renderMode: RenderMode.BillBoard,
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  const nightUpHead = regMover(4, (a) => ({
    duration: 0.5,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.155),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.46),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.STAR_8),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(16)),
      new SizeOverLife(bezierPopFade(0.82, 1.14, 0.28, 0.25)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(NIGHT_BUTTERCUP, 1.02), 0],
            [hdr3(NIGHT_PEACH, 0.96), 0.48],
            [hdr3(NIGHT_AQUA, 0.92), 1],
          ],
          [
            [0.78, 0],
            [0.68, 0.7],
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

  // Soft translucent aurora outer glow ribbon (complements the inner saturated tri-color meteor ribbon!)
  const nightUpTrail = regMover(5, (a) => ({
    duration: 1.0,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.38),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.155),
    startColor: unitWhite(),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new WidthOverLength(bezierTaper(0.155, 0.016)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(NIGHT_BUTTERCUP, 0.85), 0],
            [hdr3(NIGHT_PEACH, 0.85), 0.45],
            [hdr3(NIGHT_AQUA, 0.85), 1],
          ],
          [
            [0.36, 0],
            [0.3, 0.65],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matTrailAdd,
    renderMode: RenderMode.Trail,
    rendererEmitterSettings: {
      startLength: new ConstantValue(14),
      followLocalOrigin: true,
    },
    uTileCount: 1,
    vTileCount: 1,
  }));

  const nightUpStardustWake = regMover(
    4,
    (a) => ({
      duration: 1.0,
      looping: true,
      worldSpace: true,
      shape: new SphereEmitter({ radius: 0.2 }),
      startLife: new IntervalValue(0.28, 0.48),
      startSpeed: new IntervalValue(0.35, 0.95),
      startSize: new IntervalValue(0.11, 0.2),
      startRotation: new IntervalValue(0, Math.PI * 2),
      startColor: unitWhite(),
      startTileIndex: new ConstantValue(Tile.STARLIGHT_MOTE),
      emissionOverTime: new ConstantValue(88),
      behaviors: [
        new Noise(new ConstantValue(4.2), new ConstantValue(1.05), new ConstantValue(0.36), new ConstantValue(0)),
        new ApplyForce(q3(0, 1, 0), new ConstantValue(0.85)),
        new RotationOverLife(new IntervalValue(-9, 9)),
        new SizeOverLife(bezierTwinkle()),
        new ColorOverLife(
          makeGradient(
            [
              [hdr3(NIGHT_BUTTERCUP, 0.98), 0],
              [hdr3(NIGHT_PEACH, 0.96), 0.48],
              [hdr3(NIGHT_AQUA, 0.96), 1],
            ],
            [
              [0.82, 0],
              [0.72, 0.55],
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

  const nightUpImpactBloom = regPool(4, (a) => ({
    duration: 0.32,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.28),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.84),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.STAR_8),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(7.5)),
      new SizeOverLife(bezierPopFade(0.32, 1.12, 0.06, 0.22)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(NIGHT_BUTTERCUP, 0.98), 0],
            [hdr3(NIGHT_PEACH, 0.95), 0.45],
            [hdr3(NIGHT_AQUA, 0.88), 1],
          ],
          [
            [0.68, 0],
            [0.56, 0.5],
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

  const nightUpImpactRing = regPool(4, (a) => ({
    duration: 0.3,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.26),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.95),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierEaseOut(0.18, 1.05)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(NIGHT_PEACH, 0.95), 0],
            [hdr3(NIGHT_AQUA, 0.92), 0.55],
            [hdr3(NIGHT_BUTTERCUP, 0.65), 1],
          ],
          [
            [0.68, 0],
            [0.52, 0.5],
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

  const nightUpImpactFireflies = regPool(
    4,
    (a) => ({
      duration: 0.56,
      looping: false,
      worldSpace: true,
      shape: new SphereEmitter({ radius: 0.2 }),
      startLife: new IntervalValue(0.32, 0.52),
      startSpeed: new IntervalValue(0.9, 2.35),
      startSize: new IntervalValue(0.12, 0.2),
      startColor: unitWhite(),
      startTileIndex: new ConstantValue(Tile.FIREFLY_BOKEH),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(12), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new Noise(new ConstantValue(4.0), new ConstantValue(0.95), new ConstantValue(0.36), new ConstantValue(0)),
        new ApplyForce(q3(0, 1, 0), new ConstantValue(1.35)),
        new SpeedOverLife(bezierEaseOut(1.0, 0.2)),
        new SizeOverLife(bezierTwinkle()),
        new ColorOverLife(
          makeGradient(
            [
              [hdr3(NIGHT_BUTTERCUP, 1.0), 0],
              [hdr3(NIGHT_PEACH, 0.96), 0.5],
              [hdr3(NIGHT_AQUA, 0.95), 1],
            ],
            [
              [0.86, 0],
              [0.75, 0.55],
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

  // =========================================================================
  // 2. THE FAVORITE TOY POOLS (Clockwork Star-Cannon + Towering Supernova)
  // =========================================================================

  const toyMuzzleSmoke = regPool(2, (a) => ({
    duration: 0.34,
    looping: false,
    worldSpace: true,
    shape: new DonutEmitter({ radius: 0.14, donutRadius: 0.04, mode: EmitterMode.Burst }),
    startLife: new IntervalValue(0.22, 0.32),
    startSpeed: new IntervalValue(0.85, 1.7),
    startSize: new IntervalValue(0.18, 0.28),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ColorRange(hdr4(TOY_STEAM, 0.9, 0.62), hdr4(TOY_CONFETTI_OCHRE, 0.85, 0.5)),
    startTileIndex: new ConstantValue(Tile.SMOKE_DAB),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(14), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new IntervalValue(-4, 4)),
      new SpeedOverLife(bezierEaseOut(1.0, 0.18)),
      new SizeOverLife(bezierEaseOut(0.45, 1.35)),
      fadeAlphaGradient(0.85, 0.35),
    ],
    material: a.matAlpha,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  const toyMuzzleRing = regPool(2, (a) => ({
    duration: 0.2,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.16),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.64),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(5)),
      new SizeOverLife(bezierEaseOut(0.2, 1.08)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_GOLD, 0.98), 0],
            [hdr3(TOY_CRIMSON, 0.92), 0.55],
            [hdr3(TOY_BRASS, 0.6), 1],
          ],
          [
            [0.82, 0],
            [0.68, 0.45],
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

  const toyMuzzleStar = regPool(2, (a) => ({
    duration: 0.18,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.14),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.5),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.STAR_8),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(-8)),
      new SizeOverLife(bezierPopFade(0.45, 1.1, 0.08, 0.22)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_CREAM, 0.95), 0],
            [hdr3(TOY_GOLD, 0.9), 0.45],
            [hdr3(TOY_CRIMSON, 0.7), 1],
          ],
          [
            [0.72, 0],
            [0.58, 0.45],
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

  const toyMuzzleSparks = regPool(2, (a) => ({
    duration: 0.26,
    looping: false,
    worldSpace: true,
    shape: new ConeEmitter({ radius: 0.08, angle: 0.55 }),
    startLife: new IntervalValue(0.14, 0.24),
    startSpeed: safeIntervalSpeed(4.2, 8.0),
    startSize: new IntervalValue(0.085, 0.145),
    startColor: new RandomColor(hdr4(TOY_GOLD, 0.98, 0.88), hdr4(TOY_CRIMSON, 0.96, 0.88)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(16), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [new ApplyForce(q3(0, -1, 0), new ConstantValue(4.5)), fadeAlphaGradient(0.75, 0.45)],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.2, lengthFactor: 1.9 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Projectile Movers (Solid Metallic 3D Brass Gear + Warm Star-Orb + Rich Brass-Crimson Comet Trail)
  const toyProjGear = regMover(3, (a) => ({
    duration: 0.5,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.17),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.46),
    startRotation: new RandomQuatGenerator(),
    startColor: unitWhite(),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new Rotation3DOverLife(new EulerGenerator(new ConstantValue(12), new ConstantValue(16), new ConstantValue(10))),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_GEAR_BRASS, 1.0), 0],
            [hdr3(TOY_GEAR_BRASS, 0.92), 0.65],
            [hdr3(TOY_GEAR_BRONZE, 1.0), 1],
          ],
          [
            [1, 0],
            [1, 0.85],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matMeshSolid,
    instancingGeometry: a.geoClockGear,
    renderMode: RenderMode.Mesh,
    uTileCount: 1,
    vTileCount: 1,
  }));

  const toyProjStar = regMover(3, (a) => ({
    duration: 0.5,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.17),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.46),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.STAR_4),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(-14)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_GOLD, 0.96), 0],
            [hdr3(TOY_CRIMSON, 0.82), 0.65],
            [hdr3(TOY_BRASS, 0.6), 1],
          ],
          [
            [0.72, 0],
            [0.62, 0.8],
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

  const toyProjGlow = regMover(3, (a) => ({
    duration: 0.5,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.17),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.56),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.GLOW_ORB),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_GOLD, 0.78), 0],
            [hdr3(TOY_CRIMSON, 0.74), 0.7],
            [hdr3(TOY_BRASS, 0.45), 1],
          ],
          [
            [0.52, 0],
            [0.44, 0.75],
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

  const toyBaseTrail = regMover(3, (a) => ({
    duration: 1.0,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.34),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.12),
    startColor: unitWhite(),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new WidthOverLength(bezierTaper(0.12, 0.012)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_GOLD, 0.92), 0],
            [hdr3(TOY_OCHRE, 0.85), 0.45],
            [hdr3(TOY_BRASS, 0.72), 1],
          ],
          [
            [0.46, 0],
            [0.38, 0.6],
            [0, 1],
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

  const toyUpTrail = regMover(3, (a) => ({
    duration: 1.0,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.42),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.19),
    startColor: unitWhite(),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new WidthOverLength(bezierTaper(0.19, 0.018)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_GOLD, 0.92), 0],
            [hdr3(TOY_CRIMSON, 0.96), 0.42],
            [hdr3(TOY_BRASS, 0.72), 1],
          ],
          [
            [0.48, 0],
            [0.4, 0.65],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matTrailAdd,
    renderMode: RenderMode.Trail,
    rendererEmitterSettings: {
      startLength: new ConstantValue(14),
      followLocalOrigin: true,
    },
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Upgraded Toy: 3 orbiting satellite 3D hammered-brass & painted-crimson clockwork cogs (unified matMeshSolid batch)
  const toyUpOrbitGears = regMover(3, (a) => ({
    duration: 0.5,
    looping: false,
    worldSpace: false,
    shape: new CircleEmitter({ radius: 0.46, thickness: 0, mode: EmitterMode.Burst }),
    startLife: new ConstantValue(0.175),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.28),
    startRotation: new RandomQuatGenerator(),
    startColor: unitWhite(),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(3), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new OrbitOverLife(new ConstantValue(13), q3(0, 0, 1)),
      new Rotation3DOverLife(new EulerGenerator(new ConstantValue(10), new ConstantValue(15), new ConstantValue(18))),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_GEAR_BRASS, 1.0), 0],
            [hdr3(TOY_GEAR_CRIMSON, 1.0), 0.55],
            [hdr3(TOY_GEAR_BRONZE, 1.0), 1],
          ],
          [
            [1, 0],
            [1, 0.82],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matMeshSolid,
    instancingGeometry: a.geoClockGear,
    renderMode: RenderMode.Mesh,
    uTileCount: 1,
    vTileCount: 1,
  }));

  const toyProjConfettiWake = regMover(
    3,
    (a) => ({
      duration: 1.0,
      looping: true,
      worldSpace: true,
      shape: new SphereEmitter({ radius: 0.16 }),
      startLife: new IntervalValue(0.34, 0.56),
      startSpeed: new IntervalValue(0.9, 2.4),
      startSize: new IntervalValue(0.11, 0.18),
      startRotation: new IntervalValue(0, Math.PI * 2),
      startColor: new RandomColor(hdr4(TOY_CONFETTI_CRIMSON, 1.0), hdr4(TOY_CONFETTI_TEAL, 1.0)),
      startTileIndex: new ConstantValue(Tile.CONFETTI_DIAMOND),
      emissionOverTime: new ConstantValue(96),
      behaviors: [
        new ApplyForce(q3(0, -1, 0), new ConstantValue(7.5)),
        new RotationOverLife(new IntervalValue(-16, 16)),
        fadeAlphaGradient(0.9, 0.65),
      ],
      material: a.matAlpha,
      renderMode: RenderMode.BillBoard,
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  const toyProjSparkWake = regMover(3, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.12 }),
    startLife: new IntervalValue(0.14, 0.24),
    startSpeed: safeIntervalSpeed(1.8, 4.0),
    startSize: new IntervalValue(0.065, 0.115),
    startColor: new ColorRange(hdr4(TOY_GOLD, 0.95, 0.85), hdr4(TOY_CRIMSON, 0.92, 0.85)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(84),
    behaviors: [new ApplyForce(q3(0, -1, 0), new ConstantValue(3.8)), fadeAlphaGradient(0.7, 0.4)],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.18, lengthFactor: 1.75 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Pre-detonation charge/fuse flash during SPLASH_DELAY (0.085s) so there is never a dead frame
  const toyFuseFlash = regPool(3, (a) => ({
    duration: 0.11,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.095),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.78),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.STAR_4),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(18)),
      new SizeOverLife(bezierEaseOut(0.28, 1.15)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_GOLD, 0.92), 0],
            [hdr3(TOY_CREAM, 1.0), 0.72],
            [hdr3(TOY_CRIMSON, 0.9), 1],
          ],
          [
            [0.65, 0],
            [0.75, 0.7],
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

  const toyFuseSparks = regPool(3, (a) => ({
    duration: 0.13,
    looping: false,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.18 }),
    startLife: new IntervalValue(0.075, 0.11),
    startSpeed: safeIntervalSpeed(2.6, 5.2),
    startSize: new IntervalValue(0.07, 0.115),
    startColor: new RandomColor(hdr4(TOY_GOLD, 0.98, 0.85), hdr4(TOY_CRIMSON, 0.95, 0.85)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(10), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [fadeAlphaGradient(0.8, 0.5)],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.2, lengthFactor: 1.8 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Base Splash Detonation (reference radius 2.6m, scaled dynamically by impact.radius / 2.6)
  const toySplashRingOuter = regPool(3, (a) => ({
    duration: 0.4,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.36),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(5.2),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(2.6)),
      new SizeOverLife(bezierEaseOut(0.14, 1.04)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_GOLD, 0.95), 0],
            [hdr3(TOY_OCHRE, 0.88), 0.4],
            [hdr3(TOY_BRASS, 0.62), 1],
          ],
          [
            [0.78, 0],
            [0.64, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.HorizontalBillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  const toySplashRingInner = regPool(3, (a) => ({
    duration: 0.36,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.32),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(3.8),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(-3.4)),
      new SizeOverLife(bezierEaseOut(0.12, 1.0)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_CRIMSON, 0.98), 0],
            [hdr3(TOY_GOLD, 0.86), 0.55],
            [hdr3(TOY_CRIMSON, 0.58), 1],
          ],
          [
            [0.76, 0],
            [0.62, 0.45],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.HorizontalBillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  const toySplashCoreStar = regPool(3, (a) => ({
    duration: 0.28,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.24),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(1.85),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.STAR_8),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(6.5)),
      new SizeOverLife(bezierPopFade(0.35, 1.1, 0.08, 0.2)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_CREAM, 0.95), 0],
            [hdr3(TOY_GOLD, 0.9), 0.45],
            [hdr3(TOY_CRIMSON, 0.62), 1],
          ],
          [
            [0.68, 0],
            [0.54, 0.45],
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

  const toySplashCoreOrb = regPool(3, (a) => ({
    duration: 0.32,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.28),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(2.2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.GLOW_ORB),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierPopFade(0.32, 1.12, 0.2, 0.22)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_GOLD, 0.8), 0],
            [hdr3(TOY_CRIMSON, 0.72), 0.55],
            [hdr3(TOY_BRASS, 0.4), 1],
          ],
          [
            [0.54, 0],
            [0.42, 0.45],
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

  const toySplashConfettiWarm = regPool(
    3,
    (a) => ({
      duration: 0.85,
      looping: false,
      worldSpace: true,
      shape: new HemisphereEmitter({ radius: 0.3, thickness: 0.4 }),
      startLife: new IntervalValue(0.46, 0.78),
      startSpeed: new IntervalValue(3.8, 7.6),
      startSize: new IntervalValue(0.16, 0.26),
      startRotation: new IntervalValue(0, Math.PI * 2),
      startColor: new RandomColor(hdr4(TOY_CONFETTI_CRIMSON, 1.05), hdr4(TOY_CONFETTI_OCHRE, 1.05)),
      startTileIndex: new ConstantValue(Tile.CONFETTI_DIAMOND),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(16), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new ApplyForce(q3(0, -1, 0), new ConstantValue(7.5)),
        new RotationOverLife(new IntervalValue(-18, 18)),
        fadeAlphaGradient(0.92, 0.68),
      ],
      material: a.matAlpha,
      renderMode: RenderMode.BillBoard,
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  const toySplashConfettiCool = regPool(
    3,
    (a) => ({
      duration: 0.85,
      looping: false,
      worldSpace: true,
      shape: new HemisphereEmitter({ radius: 0.3, thickness: 0.4 }),
      startLife: new IntervalValue(0.46, 0.78),
      startSpeed: new IntervalValue(3.6, 7.2),
      startSize: new IntervalValue(0.16, 0.26),
      startRotation: new IntervalValue(0, Math.PI * 2),
      startColor: new RandomColor(hdr4(TOY_CONFETTI_TEAL, 1.05), hdr4(TOY_CONFETTI_CREAM, 1.02)),
      startTileIndex: new ConstantValue(Tile.CONFETTI_DIAMOND),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(14), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new ApplyForce(q3(0, -1, 0), new ConstantValue(7.5)),
        new RotationOverLife(new IntervalValue(-18, 18)),
        fadeAlphaGradient(0.92, 0.68),
      ],
      material: a.matAlpha,
      renderMode: RenderMode.BillBoard,
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  const toySplashGears = regPool(3, (a) => ({
    duration: 0.75,
    looping: false,
    worldSpace: true,
    shape: new HemisphereEmitter({ radius: 0.28, thickness: 0.35 }),
    startLife: new IntervalValue(0.42, 0.68),
    startSpeed: new IntervalValue(3.0, 6.2),
    startSize: new IntervalValue(0.28, 0.46),
    startRotation: new RandomQuatGenerator(),
    startColor: new ColorRange(hdr4(TOY_GEAR_BRASS, 1.0), hdr4(TOY_GEAR_BRONZE, 1.0)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(8), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, -1, 0), new ConstantValue(7.5)),
      new Rotation3DOverLife(new EulerGenerator(new IntervalValue(-14, 14), new IntervalValue(-14, 14), new IntervalValue(-16, 16))),
      fadeAlphaGradient(0.88, 0.72),
    ],
    material: a.matMeshSolid,
    instancingGeometry: a.geoClockGear,
    renderMode: RenderMode.Mesh,
    uTileCount: 1,
    vTileCount: 1,
  }));

  const toySplashSparks = regPool(3, (a) => ({
    duration: 0.48,
    looping: false,
    worldSpace: true,
    shape: new HemisphereEmitter({ radius: 0.25, thickness: 0.35 }),
    startLife: new IntervalValue(0.26, 0.42),
    startSpeed: safeIntervalSpeed(5.6, 10.6),
    startSize: new IntervalValue(0.105, 0.175),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(16), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, -1, 0), new ConstantValue(6.5)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_GOLD, 1.02), 0],
            [hdr3(TOY_CRIMSON, 0.96), 0.5],
            [hdr3(TOY_OCHRE, 0.72), 1],
          ],
          [
            [0.92, 0],
            [0.8, 0.55],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.24, lengthFactor: 2.3 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  const toySplashSmoke = regPool(3, (a) => ({
    duration: 0.56,
    looping: false,
    worldSpace: true,
    shape: new DonutEmitter({ radius: 0.65, donutRadius: 0.18, mode: EmitterMode.Burst }),
    startLife: new IntervalValue(0.32, 0.5),
    startSpeed: new IntervalValue(1.5, 3.1),
    startSize: new IntervalValue(0.42, 0.68),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ColorRange(hdr4(TOY_STEAM, 0.85, 0.52), hdr4(TOY_CONFETTI_OCHRE, 0.78, 0.45)),
    startTileIndex: new ConstantValue(Tile.SMOKE_DAB),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(16), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, 1, 0), new ConstantValue(0.8)),
      new SpeedOverLife(bezierEaseOut(1.0, 0.16)),
      new RotationOverLife(new IntervalValue(-3.5, 3.5)),
      new SizeOverLife(bezierEaseOut(0.45, 1.45)),
      fadeAlphaGradient(0.85, 0.35),
    ],
    material: a.matAlpha,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Upgraded Clockwork Supernova Splash (colossal 3D hemispherical crimson-gold-teal spectacle!)
  const toySuperGroundOuter = regPool(2, (a) => ({
    duration: 0.56,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.52),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(9.6),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(2.4)),
      new SizeOverLife(bezierEaseOut(0.14, 1.06)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_GOLD, 0.96), 0],
            [hdr3(TOY_OCHRE, 0.9), 0.4],
            [hdr3(TOY_BRASS, 0.65), 1],
          ],
          [
            [0.74, 0],
            [0.62, 0.55],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.HorizontalBillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  const toySuperGroundInner = regPool(2, (a) => ({
    duration: 0.5,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.46),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(7.0),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(-3.2)),
      new SizeOverLife(bezierEaseOut(0.14, 1.02)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_CRIMSON, 1.02), 0],
            [hdr3(TOY_GOLD, 0.88), 0.5],
            [hdr3(TOY_CRIMSON, 0.62), 1],
          ],
          [
            [0.72, 0],
            [0.58, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.HorizontalBillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Towering crimson-gold mid-dome halo ring (spawned elevated + rises smoothly y + 0.7m -> y + 1.65m!)
  const toySuperHaloMid = regPool(2, (a) => ({
    duration: 0.54,
    looping: false,
    worldSpace: false,
    shape: new ConeEmitter({ radius: 0.001, angle: 0.001 }),
    startLife: new ConstantValue(0.5),
    startSpeed: new ConstantValue(5.4),
    startSize: new ConstantValue(7.4),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SpeedOverLife(bezierEaseOut(1.0, 0.16)),
      new RotationOverLife(new ConstantValue(-3.8)),
      new SizeOverLife(bezierEaseOut(0.28, 1.04)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_CRIMSON, 1.08), 0],
            [hdr3(TOY_GOLD, 1.02), 0.52],
            [hdr3(TOY_CRIMSON, 0.72), 1],
          ],
          [
            [0.86, 0],
            [0.74, 0.55],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.HorizontalBillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Soaring toy-teal & brass-gold upper supernova crown halo ring (y + 1.35m -> y + 2.55m!)
  const toySuperHaloCrown = regPool(2, (a) => ({
    duration: 0.56,
    looping: false,
    worldSpace: false,
    shape: new ConeEmitter({ radius: 0.001, angle: 0.001 }),
    startLife: new ConstantValue(0.52),
    startSpeed: new ConstantValue(7.4),
    startSize: new ConstantValue(5.0),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SpeedOverLife(bezierEaseOut(1.0, 0.18)),
      new RotationOverLife(new ConstantValue(4.4)),
      new SizeOverLife(bezierEaseOut(0.24, 1.0)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_TEAL, 1.12), 0],
            [hdr3(TOY_GOLD, 1.04), 0.52],
            [hdr3(TOY_TEAL, 0.72), 1],
          ],
          [
            [0.9, 0],
            [0.78, 0.55],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.HorizontalBillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // 20 tall soaring firework spark streaks bursting high (1.5m-3.2m zenith!) across full 3D hemisphere
  const toySuperFireworkRays = regPool(2, (a) => ({
    duration: 0.6,
    looping: false,
    worldSpace: true,
    shape: new HemisphereEmitter({ radius: 0.5, thickness: 0.35 }),
    startLife: new IntervalValue(0.36, 0.56),
    startSpeed: safeIntervalSpeed(10.2, 16.8),
    startSize: new IntervalValue(0.18, 0.28),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(20), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, -1, 0), new ConstantValue(11.5)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_GOLD, 1.06), 0],
            [hdr3(TOY_CRIMSON, 1.05), 0.45],
            [hdr3(TOY_TEAL, 0.96), 1],
          ],
          [
            [0.95, 0],
            [0.86, 0.62],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.38, lengthFactor: 3.6 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // 18 glittering firework star-tips bursting high across the hemispherical canopy
  const toySuperStarTips = regPool(2, (a) => ({
    duration: 0.64,
    looping: false,
    worldSpace: true,
    shape: new HemisphereEmitter({ radius: 0.55, thickness: 0.35 }),
    startLife: new IntervalValue(0.38, 0.58),
    startSpeed: new IntervalValue(8.6, 14.8),
    startSize: new IntervalValue(0.3, 0.48),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new RandomColor(hdr4(TOY_GOLD, 1.02, 0.92), hdr4(TOY_TEAL, 1.02, 0.92)),
    startTileIndex: new ConstantValue(Tile.STAR_4),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(18), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, -1, 0), new ConstantValue(10.5)),
      new RotationOverLife(new IntervalValue(-12, 12)),
      new SizeOverLife(bezierTwinkle()),
      fadeAlphaGradient(0.85, 0.58),
    ],
    material: a.matAdd,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // 44 vibrant painted toy-tin confetti (24 warm + 20 cool) launched high into the supernova dome
  const toySuperConfettiWarm = regPool(
    2,
    (a) => ({
      duration: 0.98,
      looping: false,
      worldSpace: true,
      shape: new HemisphereEmitter({ radius: 0.5, thickness: 0.45 }),
      startLife: new IntervalValue(0.56, 0.92),
      startSpeed: new IntervalValue(6.6, 12.6),
      startSize: new IntervalValue(0.2, 0.32),
      startRotation: new IntervalValue(0, Math.PI * 2),
      startColor: new RandomColor(hdr4(TOY_CONFETTI_CRIMSON, 1.08), hdr4(TOY_CONFETTI_OCHRE, 1.08)),
      startTileIndex: new ConstantValue(Tile.CONFETTI_DIAMOND),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(24), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new ApplyForce(q3(0, -1, 0), new ConstantValue(8.5)),
        new RotationOverLife(new IntervalValue(-20, 20)),
        fadeAlphaGradient(0.92, 0.72),
      ],
      material: a.matAlpha,
      renderMode: RenderMode.BillBoard,
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  const toySuperConfettiCool = regPool(
    2,
    (a) => ({
      duration: 0.98,
      looping: false,
      worldSpace: true,
      shape: new HemisphereEmitter({ radius: 0.5, thickness: 0.45 }),
      startLife: new IntervalValue(0.56, 0.92),
      startSpeed: new IntervalValue(6.4, 12.2),
      startSize: new IntervalValue(0.2, 0.32),
      startRotation: new IntervalValue(0, Math.PI * 2),
      startColor: new RandomColor(hdr4(TOY_CONFETTI_TEAL, 1.08), hdr4(TOY_CONFETTI_CREAM, 1.04)),
      startTileIndex: new ConstantValue(Tile.CONFETTI_DIAMOND),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(20), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new ApplyForce(q3(0, -1, 0), new ConstantValue(8.5)),
        new RotationOverLife(new IntervalValue(-20, 20)),
        fadeAlphaGradient(0.92, 0.72),
      ],
      material: a.matAlpha,
      renderMode: RenderMode.BillBoard,
      uTileCount: ATLAS_TILES_U,
      vTileCount: ATLAS_TILES_V,
    }),
    true,
  );

  // 14 crisp metallic 3D clockwork cogs (8 antique brass + 6 painted crimson-tin, unified matMeshSolid batch)
  const toySuperGearsSolid = regPool(2, (a) => ({
    duration: 0.9,
    looping: false,
    worldSpace: true,
    shape: new HemisphereEmitter({ radius: 0.45, thickness: 0.4 }),
    startLife: new IntervalValue(0.52, 0.84),
    startSpeed: new IntervalValue(5.8, 11.4),
    startSize: new IntervalValue(0.34, 0.56),
    startRotation: new RandomQuatGenerator(),
    startColor: new ColorRange(hdr4(TOY_GEAR_BRASS, 1.0), hdr4(TOY_GEAR_BRONZE, 1.0)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(8), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, -1, 0), new ConstantValue(8.2)),
      new Rotation3DOverLife(new EulerGenerator(new IntervalValue(-16, 16), new IntervalValue(-16, 16), new IntervalValue(-18, 18))),
      fadeAlphaGradient(0.88, 0.74),
    ],
    material: a.matMeshSolid,
    instancingGeometry: a.geoClockGear,
    renderMode: RenderMode.Mesh,
    uTileCount: 1,
    vTileCount: 1,
  }));

  const toySuperGearsGlow = regPool(2, (a) => ({
    duration: 0.86,
    looping: false,
    worldSpace: true,
    shape: new HemisphereEmitter({ radius: 0.42, thickness: 0.4 }),
    startLife: new IntervalValue(0.48, 0.78),
    startSpeed: new IntervalValue(6.2, 11.8),
    startSize: new IntervalValue(0.34, 0.54),
    startRotation: new RandomQuatGenerator(),
    startColor: new RandomColor(hdr4(TOY_GEAR_CRIMSON, 1.0), hdr4(TOY_GEAR_BRASS, 1.0)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(6), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, -1, 0), new ConstantValue(8.0)),
      new Rotation3DOverLife(new EulerGenerator(new IntervalValue(-16, 16), new IntervalValue(-16, 16), new IntervalValue(-18, 18))),
      fadeAlphaGradient(0.88, 0.72),
    ],
    material: a.matMeshSolid,
    instancingGeometry: a.geoClockGear,
    renderMode: RenderMode.Mesh,
    uTileCount: 1,
    vTileCount: 1,
  }));

  const toySuperCore = regPool(2, (a) => ({
    duration: 0.38,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.34),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(3.1),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.STAR_8),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(5.5)),
      new SizeOverLife(bezierPopFade(0.35, 1.12, 0.08, 0.2)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_CREAM, 0.96), 0],
            [hdr3(TOY_GOLD, 0.9), 0.45],
            [hdr3(TOY_CRIMSON, 0.72), 1],
          ],
          [
            [0.64, 0],
            [0.52, 0.5],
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

  const toySuperCoreOrb = regPool(2, (a) => ({
    duration: 0.42,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.38),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(3.6),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.GLOW_ORB),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(bezierPopFade(0.3, 1.12, 0.18, 0.22)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(TOY_GOLD, 0.78), 0],
            [hdr3(TOY_CRIMSON, 0.76), 0.55],
            [hdr3(TOY_BRASS, 0.42), 1],
          ],
          [
            [0.48, 0],
            [0.38, 0.45],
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

  // =========================================================================
  // 3. THE MIRROR POOLS (Translucent Jewel-Glass Portals + Rainbow Prisms)
  // =========================================================================

  const mirrorMuzzleStar = regPool(3, (a) => ({
    duration: 0.18,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.145),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.58),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.STAR_4),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(6.5)),
      new SizeOverLife(bezierPopFade(0.45, 1.1, 0.08, 0.22)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(MIRROR_SILVER, 0.85), 0],
            [hdr3(MIRROR_CYAN, 0.82), 0.48],
            [hdr3(MIRROR_VIOLET, 0.72), 1],
          ],
          [
            [0.58, 0],
            [0.48, 0.48],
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

  const mirrorMuzzleShard = regPool(3, (a) => ({
    duration: 0.18,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.155),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.48),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.PRISM_SHARD),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(-8.0)),
      new SizeOverLife(bezierPopFade(0.42, 1.06, 0.08, 0.25)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(MIRROR_CYAN, 0.82), 0],
            [hdr3(MIRROR_VIOLET, 0.82), 0.55],
            [hdr3(MIRROR_PALE_GOLD, 0.6), 1],
          ],
          [
            [0.54, 0],
            [0.44, 0.5],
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

  const mirrorUpMuzzleHex = regPool(3, (a) => ({
    duration: 0.22,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.185),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.76),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.KALEIDOSCOPE_HEX),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(7.0)),
      new SizeOverLife(bezierPopFade(0.4, 1.1, 0.1, 0.24)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(MIRROR_CYAN, 0.8), 0],
            [hdr3(MIRROR_VIOLET, 0.85), 0.5],
            [hdr3(MIRROR_PALE_GOLD, 0.82), 1],
          ],
          [
            [0.48, 0],
            [0.4, 0.5],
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

  // Glittering 3D glass prism splinters tumbling along Mirror beams (gravity -2.2)
  const mirrorBeamSplinters = regPool(
    10,
    (a) => ({
      duration: 0.62,
      looping: false,
      worldSpace: true,
      shape: new SphereEmitter({ radius: 0.26 }),
      startLife: new IntervalValue(0.32, 0.56),
      startSpeed: new IntervalValue(1.1, 2.9),
      startSize: new IntervalValue(0.13, 0.24),
      startRotation: new RandomQuatGenerator(),
      startColor: new RandomColor(hdr4(MIRROR_CYAN, 0.82, 0.82), hdr4(MIRROR_VIOLET, 0.88, 0.86)),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(5), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new ApplyForce(q3(0, -1, 0), new ConstantValue(2.2)),
        new Rotation3DOverLife(new EulerGenerator(new IntervalValue(-15, 15), new IntervalValue(-15, 15), new IntervalValue(-15, 15))),
        fadeAlphaGradient(0.8, 0.55),
      ],
      material: a.matMeshAdd,
      instancingGeometry: a.geoMirrorPrism,
      renderMode: RenderMode.Mesh,
      uTileCount: 1,
      vTileCount: 1,
    }),
    true,
  );

  // Crackling amethyst-cyan diffraction filament flashes along upgraded Mirror hops
  const mirrorUpDiffraction = regPool(8, (a) => ({
    duration: 0.24,
    looping: false,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.26 }),
    startLife: new IntervalValue(0.12, 0.2),
    startSpeed: new IntervalValue(0.4, 1.4),
    startSize: new IntervalValue(0.38, 0.62),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new RandomColor(hdr4(MIRROR_CYAN, 0.84, 0.72), hdr4(MIRROR_VIOLET, 0.9, 0.76)),
    startTileIndex: new ConstantValue(Tile.LIGHTNING_BOLT),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(4), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new IntervalValue(-10, 10)),
      new SizeOverLife(bezierPopFade(0.55, 1.1, 0.15, 0.25)),
      fadeAlphaGradient(0.75, 0.4),
    ],
    material: a.matAdd,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Bounce Vertex: Translucent gleaming 3D Mirror Crystal Shard (keeps enemy readable behind glass!)
  const mirrorBounceCrystal = regPool(10, (a) => ({
    duration: 0.44,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.34),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.58),
    startRotation: new AxisAngleGenerator(q3(0, 1, 0), new IntervalValue(0, Math.PI * 2)),
    startColor: unitWhite(),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new Rotation3DOverLife(new AxisAngleGenerator(q3(0, 1, 0), new ConstantValue(6.5))),
      new SizeOverLife(bezierPopFade(0.48, 1.05, 0.05, 0.16)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(MIRROR_CYAN, 0.72), 0],
            [hdr3(MIRROR_VIOLET, 0.76), 0.5],
            [hdr3(MIRROR_PALE_GOLD, 0.68), 1],
          ],
          [
            [0.52, 0],
            [0.46, 0.65],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matMeshAdd,
    instancingGeometry: a.geoMirrorPrism,
    renderMode: RenderMode.Mesh,
    uTileCount: 1,
    vTileCount: 1,
  }));

  const mirrorBouncePrismFlare = regPool(10, (a) => ({
    duration: 0.36,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.32),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.86),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.PRISM_SHARD),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(4.8)),
      new SizeOverLife(bezierPopFade(0.45, 1.08, 0.08, 0.18)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(MIRROR_CYAN, 0.78), 0],
            [hdr3(MIRROR_VIOLET, 0.82), 0.55],
            [hdr3(MIRROR_CYAN, 0.52), 1],
          ],
          [
            [0.52, 0],
            [0.44, 0.55],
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

  const mirrorBounceHexHalo = regPool(10, (a) => ({
    duration: 0.34,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.3),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.76),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.KALEIDOSCOPE_HEX),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(-3.8)),
      new SizeOverLife(bezierPopFade(0.4, 1.08, 0.08, 0.2)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(MIRROR_VIOLET, 0.78), 0],
            [hdr3(MIRROR_CYAN, 0.72), 0.55],
            [hdr3(MIRROR_VIOLET, 0.48), 1],
          ],
          [
            [0.48, 0],
            [0.4, 0.5],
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

  const mirrorBounceSparks = regPool(10, (a) => ({
    duration: 0.34,
    looping: false,
    worldSpace: true,
    shape: new ConeEmitter({ radius: 0.08, angle: 0.85 }),
    startLife: new IntervalValue(0.18, 0.3),
    startSpeed: safeIntervalSpeed(3.4, 7.6),
    startSize: new IntervalValue(0.08, 0.135),
    startColor: new RandomColor(hdr4(MIRROR_CYAN, 0.88, 0.82), hdr4(MIRROR_VIOLET, 0.92, 0.85)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(12), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SpeedOverLife(bezierEaseOut(1.0, 0.28)),
      fadeAlphaGradient(0.75, 0.5),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.22, lengthFactor: 2.1 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Upgraded Mirror Bounce Vertex: Translucent Jewel-Like Refracting Kaleidoscope Portal!
  const mirrorUpPortalHex = regPool(10, (a) => ({
    duration: 0.48,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.44),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(1.56),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.KALEIDOSCOPE_HEX),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(-5.5)),
      new SizeOverLife(bezierPopFade(0.46, 1.12, 0.06, 0.18)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(MIRROR_CYAN, 0.68), 0],
            [hdr3(MIRROR_VIOLET, 0.72), 0.48],
            [hdr3(MIRROR_PALE_GOLD, 0.72), 1],
          ],
          [
            [0.44, 0],
            [0.38, 0.6],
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

  // Orbiting symmetric ring of 8 sculpted 3D geoMirrorPrism crystal shards rotating around portal axis (+Z)
  const mirrorUpPortalRing = regPool(10, (a) => ({
    duration: 0.48,
    looping: false,
    worldSpace: false,
    shape: new CircleEmitter({ radius: 0.76, thickness: 0, mode: EmitterMode.Burst }),
    startLife: new ConstantValue(0.44),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.36),
    startRotation: new RandomQuatGenerator(),
    startColor: unitWhite(),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(8), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new OrbitOverLife(new ConstantValue(5.5), q3(0, 0, 1)),
      new Rotation3DOverLife(new EulerGenerator(new ConstantValue(6), new ConstantValue(9), new ConstantValue(5))),
      new SizeOverLife(bezierPopFade(0.48, 1.08, 0.06, 0.18)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(MIRROR_CYAN, 0.88), 0],
            [hdr3(MIRROR_VIOLET, 0.9), 0.48],
            [hdr3(MIRROR_PALE_GOLD, 0.9), 1],
          ],
          [
            [0.78, 0],
            [0.7, 0.68],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matMeshAdd,
    instancingGeometry: a.geoMirrorPrism,
    renderMode: RenderMode.Mesh,
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Sleek jewel-like pale-gold refraction glint (translucent so enemy silhouette stays crystal clear!)
  const mirrorUpSupernovaStar = regPool(10, (a) => ({
    duration: 0.4,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.36),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.92),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: unitWhite(),
    startTileIndex: new ConstantValue(Tile.STAR_8),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(8.0)),
      new SizeOverLife(bezierPopFade(0.42, 1.1, 0.05, 0.16)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(MIRROR_PALE_GOLD, 0.84), 0],
            [hdr3(MIRROR_VIOLET, 0.78), 0.52],
            [hdr3(MIRROR_CYAN, 0.72), 1],
          ],
          [
            [0.46, 0],
            [0.38, 0.55],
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

  const mirrorUpPrismRain = regPool(
    10,
    (a) => ({
      duration: 0.68,
      looping: false,
      worldSpace: true,
      shape: new SphereEmitter({ radius: 0.58 }),
      startLife: new IntervalValue(0.36, 0.62),
      startSpeed: new IntervalValue(1.4, 3.4),
      startSize: new IntervalValue(0.14, 0.25),
      startRotation: new RandomQuatGenerator(),
      startColor: new RandomColor(hdr4(MIRROR_VIOLET, 0.88, 0.82), hdr4(MIRROR_PALE_GOLD, 0.9, 0.84)),
      emissionOverTime: new ConstantValue(0),
      emissionBursts: [{ time: 0, count: new ConstantValue(10), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [
        new ApplyForce(q3(0, -1, 0), new ConstantValue(2.6)),
        new Rotation3DOverLife(new EulerGenerator(new IntervalValue(-14, 14), new IntervalValue(-14, 14), new IntervalValue(-14, 14))),
        fadeAlphaGradient(0.8, 0.6),
      ],
      material: a.matMeshAdd,
      instancingGeometry: a.geoMirrorPrism,
      renderMode: RenderMode.Mesh,
      uTileCount: 1,
      vTileCount: 1,
    }),
    true,
  );

  // =========================================================================
  // Runtime State & Lifecycle Helpers
  // =========================================================================

  let beams: ActiveBeam[] = [];
  let splashes: ActiveSplash[] = [];
  let shards: ActiveShard[] = [];
  let flares: ActiveFlare[] = [];
  let pendingMuzzles: PendingMuzzle[] = [];
  let nightIndex = 0;
  let lastToyUpgraded = false;

  const releaseBeamMovers = (beam: ActiveBeam): void => {
    for (let i = 0; i < beam.movers.length; i++) {
      beam.movers[i]!.release();
    }
    beam.movers.length = 0;
  };

  const pushBeam = (beam: ActiveBeam): void => {
    if (beams.length >= MAX_SHOTS) {
      const evicted = beams.shift();
      if (evicted) releaseBeamMovers(evicted);
    }
    beams.push(beam);
  };

  const pushShard = (at: V3, normal: V3, upgraded: boolean): void => {
    for (let i = 0; i < shards.length; i++) {
      const existing = shards[i]!;
      if (
        Math.hypot(existing.at[0] - at[0], existing.at[1] - at[1], existing.at[2] - at[2]) < 0.25 &&
        existing.t < 0.05
      ) {
        return;
      }
    }
    const len = Math.hypot(normal[0], normal[1], normal[2]) || 1;
    if (shards.length >= MAX_SHARDS) shards.shift();
    shards.push({
      at: [at[0], at[1], at[2]],
      normal: [normal[0] / len, normal[1] / len, normal[2] / len],
      t: 0,
      lasts: upgraded ? SHARD_DURATION * 1.35 : SHARD_DURATION,
      upgraded,
      spawned: false,
    });
  };

  const pushFlare = (at: V3, lasts: number, delay: number, upgraded: boolean, tintIndex: number): void => {
    if (flares.length >= MAX_FLARES) flares.shift();
    flares.push({
      at: [at[0], at[1], at[2]],
      t: -delay,
      lasts,
      upgraded,
      tintIndex,
      spawned: false,
    });
  };

  const spawnBeamSplintersAlong = (from: V3, to: V3, samples: number): void => {
    for (let i = 0; i < samples; i++) {
      const k = samples === 1 ? 0.5 : 0.2 + (0.65 * i) / (samples - 1);
      _pt0[0] = from[0] + (to[0] - from[0]) * k;
      _pt0[1] = from[1] + (to[1] - from[1]) * k;
      _pt0[2] = from[2] + (to[2] - from[2]) * k;
      mirrorBeamSplinters.spawn(_pt0);
    }
  };

  const fireMuzzle = (fl: PendingMuzzle, muzzle: V3): void => {
    const qAim = orientAlong(muzzle, fl.to, _qTmp);
    if (fl.weapon === "nightlight") {
      if (fl.upgraded) {
        nightUpMuzzleStar.spawn(muzzle);
        nightUpMuzzleGlitter.spawn(muzzle, qAim);
      } else {
        const tintIdx = fl.variant % NIGHT_TINTS.length;
        nightBaseMuzzleStar[tintIdx]!.spawn(muzzle);
        nightBaseMuzzleBokeh.spawn(muzzle);
      }
    } else if (fl.weapon === "toy") {
      const scale = fl.upgraded ? 1.45 : 1.0;
      toyMuzzleSmoke.spawn(muzzle, qAim, scale);
      toyMuzzleRing.spawn(muzzle, undefined, scale);
      toyMuzzleStar.spawn(muzzle, undefined, scale);
      toyMuzzleSparks.spawn(muzzle, qAim);
    } else {
      mirrorMuzzleStar.spawn(muzzle, undefined, fl.upgraded ? 1.25 : 1.0);
      mirrorMuzzleShard.spawn(muzzle, undefined, fl.upgraded ? 1.2 : 1.0);
      if (fl.upgraded) {
        mirrorUpMuzzleHex.spawn(muzzle);
      }
    }
  };

  const triggerBounceShard = (sh: ActiveShard, eye: V3): void => {
    // Offset cleanly toward the viewer / surface normal so prisms gleam sharply in front of geometry.
    _vDir.set(eye[0] - sh.at[0], eye[1] - sh.at[1], eye[2] - sh.at[2]);
    const eyeDist = _vDir.length();
    if (eyeDist > 1e-4) _vDir.multiplyScalar(1 / eyeDist);
    else _vDir.set(sh.normal[0], sh.normal[1], sh.normal[2]);

    const px = sh.upgraded ? sh.at[0] + _vDir.x * 0.42 : sh.at[0] + sh.normal[0] * 0.24;
    const py = sh.upgraded ? sh.at[1] + 0.34 + _vDir.y * 0.12 : sh.at[1] + 0.2 + sh.normal[1] * 0.14;
    const pz = sh.upgraded ? sh.at[2] + _vDir.z * 0.42 : sh.at[2] + sh.normal[2] * 0.24;
    _pt0[0] = px;
    _pt0[1] = py;
    _pt0[2] = pz;

    _pt1[0] = px + sh.normal[0];
    _pt1[1] = py + sh.normal[1];
    _pt1[2] = pz + sh.normal[2];
    const qNorm = orientAlong(_pt0, _pt1, _qTmp);

    if (sh.upgraded) {
      // Upgraded 5-Hop Kaleidoscope Sovereign: translucent jewel portal + 8 orbiting 3D crystals!
      const qFace = orientAlong(_pt0, eye, _qTmp);
      mirrorUpPortalHex.spawn(_pt0);
      mirrorUpPortalRing.spawn(_pt0, qFace);
      mirrorBounceCrystal.spawn(_pt0, undefined, 1.35);
      mirrorUpSupernovaStar.spawn(_pt0);
      mirrorUpPrismRain.spawn(_pt0);
      mirrorBounceSparks.spawn(_pt0, orientAlong(_pt0, _pt1, _qTmp));
    } else {
      // Base 2-Hop Ricochet: sculpted 3D crystal shard + translucent cyan/amethyst flare + refractive sparks!
      mirrorBounceCrystal.spawn(_pt0);
      mirrorBouncePrismFlare.spawn(_pt0);
      mirrorBounceHexHalo.spawn(_pt0);
      mirrorBounceSparks.spawn(_pt0, qNorm);
    }
  };

  const triggerToySplashDetonation = (sp: ActiveSplash, floorY: number): void => {
    const groundY = Math.max(sp.y, floorY + 0.06);
    _pt0[0] = sp.x;
    _pt0[1] = groundY;
    _pt0[2] = sp.z;

    // Slight elevated center for firework fountain origin & core flash
    _pt1[0] = sp.x;
    _pt1[1] = groundY + (sp.upgraded ? 0.35 : 0.16);
    _pt1[2] = sp.z;

    if (sp.upgraded) {
      const rScale = clamp(sp.radius / 4.4, 0.55, 2.2);
      // 1. Double concentric ground shockwave rings scaled to full impact.radius
      toySuperGroundOuter.spawn(_pt0, undefined, rScale);
      toySuperGroundInner.spawn(_pt0, undefined, rScale);
      // 2. Elevated rising crimson-gold mid-dome (y + 0.7m -> 1.65m) & teal-gold upper crown (y + 1.35m -> 2.55m)
      _pt2[0] = sp.x;
      _pt2[1] = groundY + 0.7;
      _pt2[2] = sp.z;
      toySuperHaloMid.spawn(_pt2, Q_UP, rScale);
      _pt2[1] = groundY + 1.35;
      toySuperHaloCrown.spawn(_pt2, Q_UP, rScale);
      // 3. 20 soaring hemisphere firework spark streaks + 18 glowing star tips (1.5m-3.2m zenith!)
      toySuperFireworkRays.spawn(_pt1, Q_UP);
      toySuperStarTips.spawn(_pt1, Q_UP);
      // 4. 44 painted tin confetti + 14 metallic 3D brass/crimson cogs + supernova core + smoke ring
      toySuperConfettiWarm.spawn(_pt1, Q_UP);
      toySuperConfettiCool.spawn(_pt1, Q_UP);
      toySuperGearsSolid.spawn(_pt1, Q_UP);
      toySuperGearsGlow.spawn(_pt1, Q_UP);
      toySuperCore.spawn(_pt1);
      toySuperCoreOrb.spawn(_pt1);
      toySplashSmoke.spawn(_pt0, Q_UP, 1.45 * rScale);
    } else {
      const rScale = clamp(sp.radius / 2.6, 0.45, 2.2);
      // 1. Concentric brass & crimson ground shockwave rings scaled to impact.radius
      toySplashRingOuter.spawn(_pt0, undefined, rScale);
      toySplashRingInner.spawn(_pt0, undefined, rScale);
      // 2. Bright golden-ivory detonation flash core
      toySplashCoreStar.spawn(_pt1);
      toySplashCoreOrb.spawn(_pt1);
      // 3. Radial firework fountain: 30 painted tin confetti + 8 3D brass gears + 16 sparks + smoke ring
      toySplashConfettiWarm.spawn(_pt1, Q_UP);
      toySplashConfettiCool.spawn(_pt1, Q_UP);
      toySplashGears.spawn(_pt1, Q_UP);
      toySplashSparks.spawn(_pt1, Q_UP);
      toySplashSmoke.spawn(_pt0, Q_UP, rScale);
    }
  };

  // ---------- Public API: fire() ----------

  const fire = ({ weapon, from, to, hit, more = [], bounces = [], upgraded = false }: ShotInput): void => {
    if (weapon !== "nightlight" && weapon !== "toy" && weapon !== "mirror") return;

    const baseLasts = SHOT_DURATIONS[weapon];
    const lasts = upgraded
      ? weapon === "mirror"
        ? 0.34
        : weapon === "nightlight"
          ? 0.14
          : 0.145
      : baseLasts;
    const phase = rand() * Math.PI * 2;
    const variant = weapon === "nightlight" ? nightIndex++ : 0;
    if (weapon === "toy") lastToyUpgraded = upgraded;

    pushBeam({
      weapon,
      from: [from[0], from[1], from[2]],
      to: [to[0], to[1], to[2]],
      t: 0,
      lasts,
      fixed: false,
      variant,
      phase,
      upgraded,
      shattered: false,
      started: false,
      movers: [],
    });

    for (let i = 0; i < more.length; i++) {
      const extra = more[i]!;
      pushBeam({
        weapon,
        from: [from[0], from[1], from[2]],
        to: [extra.to[0], extra.to[1], extra.to[2]],
        t: 0,
        lasts,
        fixed: false,
        variant: weapon === "nightlight" ? nightIndex++ : variant,
        phase: rand() * Math.PI * 2,
        upgraded,
        shattered: false,
        started: false,
        movers: [],
      });
    }

    if (weapon === "nightlight") {
      const flareDur = upgraded ? FLARE_DURATION * 1.08 : FLARE_DURATION * 0.85;
      if (hit !== "air") {
        pushFlare(to, flareDur, 0.04, upgraded, variant % NIGHT_TINTS.length);
      }
      for (let i = 0; i < more.length; i++) {
        const extra = more[i]!;
        if (extra.hit !== "air") {
          pushFlare(extra.to, flareDur, 0.04, upgraded, (variant + i + 1) % NIGHT_TINTS.length);
        }
      }
    } else if (weapon === "mirror") {
      const inDx = from[0] - to[0];
      const inDy = from[1] - to[1];
      const inDz = from[2] - to[2];
      const inLen = Math.hypot(inDx, inDy, inDz) || 1;
      if (hit !== "air" || bounces.length > 0) {
        let nx = inDx / inLen;
        let ny = inDy / inLen;
        let nz = inDz / inLen;
        if (bounces.length > 0) {
          const b0 = bounces[0]!;
          const outDx = b0.to[0] - b0.from[0];
          const outDy = b0.to[1] - b0.from[1];
          const outDz = b0.to[2] - b0.from[2];
          const outLen = Math.hypot(outDx, outDy, outDz) || 1;
          nx += outDx / outLen;
          ny += outDy / outLen;
          nz += outDz / outLen;
        }
        pushShard(to, [nx, ny, nz], upgraded);
      }

      for (let i = 0; i < bounces.length; i++) {
        const bounce = bounces[i]!;
        pushBeam({
          weapon: "mirror",
          from: [bounce.from[0], bounce.from[1], bounce.from[2]],
          to: [bounce.to[0], bounce.to[1], bounce.to[2]],
          t: 0,
          lasts: lasts * (1 + (i + 1) * 0.08),
          fixed: true,
          variant: i + 1,
          phase: rand() * Math.PI * 2,
          upgraded,
          shattered: false,
          started: false,
          movers: [],
        });
        const segDx = bounce.from[0] - bounce.to[0];
        const segDy = bounce.from[1] - bounce.to[1];
        const segDz = bounce.from[2] - bounce.to[2];
        const segLen = Math.hypot(segDx, segDy, segDz) || 1;
        const inv = 1 / segLen;
        pushShard(bounce.from, [segDx * inv, segDy * inv, segDz * inv], upgraded);
        pushShard(bounce.to, [segDx * inv, segDy * inv, segDz * inv], upgraded);
      }
    }

    if (pendingMuzzles.length >= MAX_FLASHES) pendingMuzzles.shift();
    pendingMuzzles.push({
      weapon,
      from: [from[0], from[1], from[2]],
      to: [to[0], to[1], to[2]],
      variant,
      upgraded,
    });
  };

  // ---------- Public API: splash() ----------

  const splash = ({ x, y, z, radius, upgraded }: SplashInput): void => {
    const safeY = Math.max(0.18, y);
    const isUp = upgraded ?? lastToyUpgraded;
    if (splashes.length >= MAX_SPLASHES) splashes.shift();
    splashes.push({
      x,
      y: safeY,
      z,
      radius: Math.max(0.5, radius),
      t: -SPLASH_DELAY,
      lasts: isUp ? SPLASH_DURATION * 1.45 : SPLASH_DURATION,
      phase: rand() * Math.PI * 2,
      upgraded: isUp,
      fuseSpawned: false,
      burstSpawned: false,
    });
  };

  // ---------- Public API: update() ----------

  const update = (dt: number, ctx: PrismVfxContext): void => {
    if (!Number.isFinite(dt) || dt < 0) return;
    const step = Math.min(dt, 0.1);

    // 1. Anchor & fire pending muzzle flashes at live ctx.muzzle.
    for (let i = 0; i < pendingMuzzles.length; i++) {
      fireMuzzle(pendingMuzzles[i]!, ctx.muzzle);
    }
    pendingMuzzles.length = 0;

    // 2. Advance beams, moving projectiles, ribbons & wakes.
    ribbons.beginFrame();

    for (let i = 0; i < beams.length; i++) {
      const beam = beams[i]!;
      if (!beam.started && !beam.fixed) {
        beam.from[0] = ctx.muzzle[0];
        beam.from[1] = ctx.muzzle[1];
        beam.from[2] = ctx.muzzle[2];
      }

      const uBefore = clamp(beam.t / beam.lasts, 0, 1);
      beam.t += step;
      const u = beam.weapon === "mirror" ? uBefore : clamp(beam.t / beam.lasts, 0, 1);

      _vA.set(beam.from[0], beam.from[1], beam.from[2]);
      _vB.set(beam.to[0], beam.to[1], beam.to[2]);
      const far = _vA.distanceTo(_vB);
      if (far < 0.08) continue;

      if (beam.weapon === "nightlight") {
        const tintIdx = beam.variant % NIGHT_TINTS.length;
        const tint = NIGHT_TINTS[tintIdx]!;
        const nextTint = NIGHT_TINTS[(tintIdx + 1) % NIGHT_TINTS.length]!;
        const headU = clamp(u * 1.15, 0, 1);
        const fade = 1 - u * 0.42;

        if (beam.upgraded) {
          const arcPhase = AURORA_LANES[beam.variant % AURORA_LANES.length]! + (beam.phase % 0.55);
          nightlightMeteorPoint(beam.from, beam.to, headU, arcPhase, _pt0);

          if (!beam.started) {
            beam.started = true;
            beam.movers.push(
              nightUpHead.acquire(_pt0),
              nightDartBokehMover.acquire(_pt0, undefined, 1.35),
              nightUpTrail.acquire(_pt0),
              nightUpStardustWake.acquire(_pt0),
            );
          } else {
            for (let m = 0; m < beam.movers.length; m++) {
              beam.movers[m]!.move(_pt0);
            }
          }

          // Vibrant storybook tri-color aurora meteor ribbon (moonlight aqua -> coral peach -> sunny buttercup)!
          const tailSpan = Math.min(0.82, 5.8 / far);
          const tailU = Math.max(0.0, headU - tailSpan);
          if (headU - tailU > 0.02) {
            const cHead = NIGHT_TINTS[tintIdx]!;
            const cMid = NIGHT_TINTS[(tintIdx + 1) % NIGHT_TINTS.length]!;
            const cTail = NIGHT_TINTS[(tintIdx + 2) % NIGHT_TINTS.length]!;
            ribbons.pushPolyline(12, (_idx, frac, outPos, outStyle) => {
              const ku = tailU + (headU - tailU) * frac;
              nightlightMeteorPoint(beam.from, beam.to, ku, arcPhase, outPos);
              const c0 = frac < 0.5 ? cTail : cMid;
              const c1 = frac < 0.5 ? cMid : cHead;
              const local = frac < 0.5 ? frac * 2 : (frac - 0.5) * 2;
              const intensity = (0.78 + frac * 0.24) * fade;
              outStyle[0] = (c0[0] + (c1[0] - c0[0]) * local) * intensity;
              outStyle[1] = (c0[1] + (c1[1] - c0[1]) * local) * intensity;
              outStyle[2] = (c0[2] + (c1[2] - c0[2]) * local) * intensity;
              outStyle[3] = clamp(0.18 + frac * 0.56, 0, 0.74) * fade;
              outStyle[4] = (0.018 + 0.068 * frac) * fade;
            });
          }
        } else {
          nightlightFlutterPoint(beam.from, beam.to, headU, beam.phase, _pt0);

          if (!beam.started) {
            beam.started = true;
            beam.movers.push(
              nightBaseHead[tintIdx]!.acquire(_pt0),
              nightDartBokehMover.acquire(_pt0),
              nightBaseTrail[tintIdx]!.acquire(_pt0),
              nightBaseFireflyWake[tintIdx]!.acquire(_pt0),
            );
          } else {
            for (let m = 0; m < beam.movers.length; m++) {
              beam.movers[m]!.move(_pt0);
            }
          }

          // Slender saturated buttercup / peach / aqua flutter dart ribbon (zero white clip!).
          const tailSpan = Math.min(0.48, 3.0 / far);
          const tailU = Math.max(0.0, headU - tailSpan);
          if (headU - tailU > 0.02) {
            ribbons.pushPolyline(7, (_idx, frac, outPos, outStyle) => {
              const ku = tailU + (headU - tailU) * frac;
              nightlightFlutterPoint(beam.from, beam.to, ku, beam.phase, outPos);
              const intensity = (0.78 + frac * 0.24) * fade;
              outStyle[0] = (nextTint[0] + (tint[0] - nextTint[0]) * frac) * intensity;
              outStyle[1] = (nextTint[1] + (tint[1] - nextTint[1]) * frac) * intensity;
              outStyle[2] = (nextTint[2] + (tint[2] - nextTint[2]) * frac) * intensity;
              outStyle[3] = (0.18 + frac * 0.56) * fade;
              outStyle[4] = (0.012 + 0.044 * frac) * fade;
            });
          }
        }
      } else if (beam.weapon === "toy") {
        const cometU = beam.upgraded ? Math.max(u, 0.16) : u;
        toyArcPoint(beam.from, beam.to, cometU, _pt0);

        // Compute tangent basis for corkscrew trail offset & orbiting satellite orientation
        const nextU = clamp(cometU + 0.04, 0, 1);
        toyArcPoint(beam.from, beam.to, nextU, _pt1);
        const qFly = orientAlong(_pt0, _pt1, _qTmp);

        _vDir.subVectors(_vB, _vA).divideScalar(far);
        basisOf(_vDir, _vRight, _vUp);
        const corkAng = beam.t * 28 + beam.phase;
        const corkR = beam.upgraded ? 0.075 : 0.055;
        _pt2[0] = _pt0[0] + (_vRight.x * Math.cos(corkAng) + _vUp.x * Math.sin(corkAng)) * corkR;
        _pt2[1] = _pt0[1] + (_vRight.y * Math.cos(corkAng) + _vUp.y * Math.sin(corkAng)) * corkR;
        _pt2[2] = _pt0[2] + (_vRight.z * Math.cos(corkAng) + _vUp.z * Math.sin(corkAng)) * corkR;

        if (!beam.started) {
          beam.started = true;
          const coreScale = beam.upgraded ? 1.32 : 1.05;
          const trailPool = beam.upgraded ? toyUpTrail : toyBaseTrail;
          beam.movers.push(
            toyProjGear.acquire(_pt0, undefined, coreScale),
            toyProjStar.acquire(_pt0, undefined, coreScale),
            toyProjGlow.acquire(_pt0, undefined, coreScale),
            trailPool.acquire(_pt2),
            toyProjConfettiWake.acquire(_pt0),
            toyProjSparkWake.acquire(_pt0),
          );
          if (beam.upgraded) {
            beam.movers.push(toyUpOrbitGears.acquire(_pt0, qFly));
          }
        } else {
          // Move core (0,1,2), corkscrew trail (3), wakes (4,5), and optional orbiting satellites (6).
          beam.movers[0]?.move(_pt0);
          beam.movers[1]?.move(_pt0);
          beam.movers[2]?.move(_pt0);
          beam.movers[3]?.move(_pt2);
          beam.movers[4]?.move(_pt0);
          beam.movers[5]?.move(_pt0);
          beam.movers[6]?.move(_pt0, qFly);
        }

        // Rich hammered brass-gold + crimson parabolic comet tail (never clips flat white!).
        const tailSpan = beam.upgraded ? 0.56 : 0.36;
        const tailU = Math.max(0.0, cometU - tailSpan);
        if (cometU - tailU > 0.02) {
          ribbons.pushPolyline(beam.upgraded ? 10 : 7, (_idx, frac, outPos, outStyle) => {
            const ku = tailU + (cometU - tailU) * frac;
            toyArcPoint(beam.from, beam.to, ku, outPos);
            const cTail = beam.upgraded ? TOY_CRIMSON : TOY_BRASS;
            const cHead = beam.upgraded ? TOY_GOLD : TOY_OCHRE;
            const intensity = (beam.upgraded ? 0.85 + frac * 0.2 : 0.78 + frac * 0.2) * (1 - u * 0.22);
            outStyle[0] = (cTail[0] + (cHead[0] - cTail[0]) * frac) * intensity;
            outStyle[1] = (cTail[1] + (cHead[1] - cTail[1]) * frac) * intensity;
            outStyle[2] = (cTail[2] + (cHead[2] - cTail[2]) * frac) * intensity;
            outStyle[3] = (0.2 + frac * 0.54) * (1 - u * 0.22);
            outStyle[4] = (beam.upgraded ? 0.022 + 0.095 * frac : 0.015 + 0.062 * frac) * (1 - u * 0.2);
          });
        }
      } else {
        // Mirror: razor-thin silver core + vivid ice-cyan / amethyst-violet / pale-gold rainbow helices!
        const fade = 1 - u * u;
        const back = Math.min(0.45, Math.max(0, (u - 0.55) / 0.45) * 0.45);
        const coreColor = MIRROR_CORE_TINTS[Math.min(beam.variant, MIRROR_CORE_TINTS.length - 1)]!;

        if (!beam.started) {
          beam.started = true;
          spawnBeamSplintersAlong(beam.from, beam.to, beam.upgraded ? 3 : 2);
          if (beam.upgraded) {
            _pt0[0] = beam.from[0] + (beam.to[0] - beam.from[0]) * 0.48;
            _pt0[1] = beam.from[1] + (beam.to[1] - beam.from[1]) * 0.48;
            _pt0[2] = beam.from[2] + (beam.to[2] - beam.from[2]) * 0.48;
            mirrorUpDiffraction.spawn(_pt0);
          }
        }

        if (!beam.shattered && u >= 0.45) {
          beam.shattered = true;
          spawnBeamSplintersAlong(beam.from, beam.to, beam.upgraded ? 2 : 1);
        }

        // 1. Razor-thin blazing cool-silver spine (~0.032m so the 3 chromatic helices pop vividly around it!)
        const coreWidth = (beam.upgraded ? 0.034 : 0.028) * (0.55 + 0.45 * fade);
        const coreIntensity = (beam.upgraded ? 0.96 : 0.9) * fade;
        ribbons.pushPolyline(10, (_idx, frac, outPos, outStyle) => {
          const ku = back + (1 - back) * frac;
          outPos[0] = beam.from[0] + (beam.to[0] - beam.from[0]) * ku;
          outPos[1] = beam.from[1] + (beam.to[1] - beam.from[1]) * ku;
          outPos[2] = beam.from[2] + (beam.to[2] - beam.from[2]) * ku;
          outStyle[0] = coreColor[0] * coreIntensity;
          outStyle[1] = coreColor[1] * coreIntensity;
          outStyle[2] = coreColor[2] * coreIntensity;
          outStyle[3] = 0.76 * fade;
          outStyle[4] = coreWidth;
        });

        // 2. Vividly separated chromatic helices via mirrorHelixPoint (2 base, 3 rainbow upgraded!)
        const turns = Math.min(3.8, Math.max(1.5, far * 0.36)) * Math.PI * 2;
        const helixR = (beam.upgraded ? 0.175 : 0.14) + u * (beam.upgraded ? 0.19 : 0.16);
        const helixW = (beam.upgraded ? 0.064 : 0.056) * (0.45 + 0.55 * fade);
        const strands: readonly (readonly [number, LinRgb, number, number])[] = beam.upgraded
          ? [
              [1, MIRROR_CYAN, 0.95, 0],
              [-1, MIRROR_VIOLET, 1.0, (Math.PI * 2) / 3],
              [1.25, MIRROR_PALE_GOLD, 0.96, (Math.PI * 4) / 3],
            ]
          : [
              [1, MIRROR_CYAN, 0.92, 0],
              [-1, MIRROR_VIOLET, 0.98, Math.PI],
            ];
        const helixPts = beam.upgraded ? 18 : 14;
        for (let s = 0; s < strands.length; s++) {
          const [sign, color, scaleMul, offset] = strands[s]!;
          const intensity = scaleMul * fade;
          ribbons.pushPolyline(helixPts, (_idx, frac, outPos, outStyle) => {
            const ku = back + (1 - back) * frac;
            const ang = sign * (ku * turns - beam.t * 16) + beam.phase + offset;
            const env = Math.sin(ku * Math.PI);
            mirrorHelixPoint(beam.from, beam.to, ku, ang, helixR * env, outPos);
            outStyle[0] = color[0] * intensity;
            outStyle[1] = color[1] * intensity;
            outStyle[2] = color[2] * intensity;
            outStyle[3] = 0.8 * fade * (0.35 + 0.65 * env);
            outStyle[4] = helixW * (0.48 + 0.52 * env);
          });
        }

        // 3. Upgraded Mirror: rich amethyst & ice-cyan forked diffraction filaments splitting off mid-beam!
        if (beam.upgraded) {
          _vDir.subVectors(_vB, _vA).divideScalar(far);
          basisOf(_vDir, _vRight, _vUp);
          for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
            const side = sideIdx === 0 ? -1 : 1;
            const forkU = 0.34 + (side > 0 ? 0.22 : 0);
            if (forkU < back) continue;
            const forkColor = side > 0 ? MIRROR_CYAN : MIRROR_VIOLET;
            const ang = beam.phase + side * 1.15;
            const spread = 0.56 + u * 0.46;
            _vP0.lerpVectors(_vA, _vB, forkU);
            _vP1
              .lerpVectors(_vA, _vB, Math.min(1, forkU + 0.34))
              .addScaledVector(_vRight, Math.cos(ang) * spread)
              .addScaledVector(_vUp, Math.sin(ang) * spread * 0.72);
            const forkIntensity = 0.96 * fade;
            ribbons.pushPolyline(5, (_idx, frac, outPos, outStyle) => {
              const kink = Math.sin(frac * Math.PI) * 0.09 * side;
              outPos[0] = _vP0.x + (_vP1.x - _vP0.x) * frac + _vRight.x * kink;
              outPos[1] = _vP0.y + (_vP1.y - _vP0.y) * frac + _vUp.y * kink;
              outPos[2] = _vP0.z + (_vP1.z - _vP0.z) * frac + _vRight.z * kink;
              outStyle[0] = forkColor[0] * forkIntensity;
              outStyle[1] = forkColor[1] * forkIntensity;
              outStyle[2] = forkColor[2] * forkIntensity;
              outStyle[3] = 0.78 * fade * (1 - frac * 0.42);
              outStyle[4] = 0.048 * (1 - frac * 0.6) * fade;
            });
          }
        }
      }
    }

    // 3. Advance Favorite Toy delayed splashes + emit colossal 3D Supernova firework meridian arcs!
    for (let i = 0; i < splashes.length; i++) {
      const sp = splashes[i]!;
      if (!sp.fuseSpawned) {
        sp.fuseSpawned = true;
        _pt0[0] = sp.x;
        _pt0[1] = Math.max(sp.y, ctx.floorY + 0.14);
        _pt0[2] = sp.z;
        toyFuseFlash.spawn(_pt0, undefined, sp.upgraded ? 1.45 : 1.0);
        toyFuseSparks.spawn(_pt0);
      }
      sp.t += step;
      if (sp.t >= 0 && !sp.burstSpawned) {
        sp.burstSpawned = true;
        triggerToySplashDetonation(sp, ctx.floorY);
      }

      // Upgraded Clockwork Supernova: 10 soaring 3D hemispherical crimson/gold/teal firework canopy arcs!
      if (sp.upgraded && sp.t >= 0 && sp.t < sp.lasts) {
        const su = clamp(sp.t / sp.lasts, 0, 1);
        const sfade = 1 - su * su;
        const groundY = Math.max(sp.y, ctx.floorY + 0.06);
        const domeReach = Math.max(2.6, sp.radius * 1.08);
        const domeApex = clamp(sp.radius * 0.85, 2.35, 3.35);
        const headP = easeOutCubic(clamp(su * 1.55 + 0.16, 0, 1));
        const tailP = Math.max(0, headP - 0.62);
        const arcCount = 10;

        for (let k = 0; k < arcCount; k++) {
          const az = sp.phase + (k / arcCount) * Math.PI * 2 + su * 0.35;
          const ca = Math.cos(az);
          const sa = Math.sin(az);
          const highTier = k % 2 === 0;
          const maxR = domeReach * (highTier ? 0.92 : 1.06);
          const maxH = domeApex * (highTier ? 1.05 : 0.76);
          const cTip = TOY_DOME_PALETTE[k % TOY_DOME_PALETTE.length]!;
          const cTail = TOY_DOME_PALETTE[(k + 1) % TOY_DOME_PALETTE.length]!;

          ribbons.pushPolyline(9, (_idx, frac, outPos, outStyle) => {
            const p = tailP + (headP - tailP) * frac;
            const radial = p * maxR;
            // Sweeping fountain parabola peaking high overhead (1.8m-3.3m) before curving down!
            const arch = Math.sin(p * Math.PI * 0.78);
            outPos[0] = sp.x + ca * radial;
            outPos[1] = groundY + 0.25 + arch * maxH;
            outPos[2] = sp.z + sa * radial;

            const intensity = (0.82 + frac * 0.28) * sfade;
            outStyle[0] = (cTail[0] + (cTip[0] - cTail[0]) * frac) * intensity;
            outStyle[1] = (cTail[1] + (cTip[1] - cTail[1]) * frac) * intensity;
            outStyle[2] = (cTail[2] + (cTip[2] - cTail[2]) * frac) * intensity;
            outStyle[3] = (0.16 + frac * 0.72) * sfade;
            outStyle[4] = (0.02 + 0.068 * frac) * sfade;
          });
        }
      }
    }

    ribbons.endFrame();

    // Expire finished beams and gracefully release their continuous movers so trails reel in cleanly.
    const nextBeams: ActiveBeam[] = [];
    for (let i = 0; i < beams.length; i++) {
      const beam = beams[i]!;
      if (beam.t < beam.lasts) {
        nextBeams.push(beam);
      } else {
        releaseBeamMovers(beam);
      }
    }
    beams = nextBeams;

    splashes = splashes.filter((sp) => sp.t < sp.lasts);

    // 4. Advance Mirror bounce vertex crystals & upgraded Kaleidoscope portals.
    for (let i = 0; i < shards.length; i++) {
      const sh = shards[i]!;
      if (!sh.spawned) {
        sh.spawned = true;
        triggerBounceShard(sh, ctx.eye);
      }
      sh.t += step;
    }
    shards = shards.filter((sh) => sh.t < sh.lasts);

    // 5. Advance Nightlight impact blooms & firefly starbursts.
    for (let i = 0; i < flares.length; i++) {
      const fl = flares[i]!;
      fl.t += step;
      if (fl.t >= 0 && !fl.spawned) {
        fl.spawned = true;
        _vDir.set(ctx.eye[0] - fl.at[0], ctx.eye[1] - fl.at[1], ctx.eye[2] - fl.at[2]);
        const d = _vDir.length();
        if (d > 1e-4) _vDir.multiplyScalar(1 / d);
        else _vDir.set(0, 0, 0);
        _pt0[0] = fl.at[0] + _vDir.x * 0.22;
        _pt0[1] = fl.at[1] + 0.08 + _vDir.y * 0.08;
        _pt0[2] = fl.at[2] + _vDir.z * 0.22;

        if (fl.upgraded) {
          nightUpImpactBloom.spawn(_pt0);
          nightUpImpactRing.spawn(_pt0);
          nightUpImpactFireflies.spawn(_pt0);
        } else {
          nightBaseImpactStar[fl.tintIndex]!.spawn(_pt0);
          nightBaseImpactFireflies[fl.tintIndex]!.spawn(_pt0);
        }
      }
    }
    flares = flares.filter((fl) => fl.t < fl.lasts);
  };

  // ---------- Public API: clear() ----------

  const clear = (): void => {
    for (let i = 0; i < beams.length; i++) {
      releaseBeamMovers(beams[i]!);
    }
    beams = [];
    splashes = [];
    shards = [];
    flares = [];
    pendingMuzzles = [];
    lastToyUpgraded = false;

    ribbons.clear();
    for (let i = 0; i < allMoverPools.length; i++) {
      allMoverPools[i]!.stopAll();
    }
    for (let i = 0; i < allPools.length; i++) {
      allPools[i]!.stopAll();
    }
  };

  const countActiveMotes = (): number => {
    let total = 0;
    for (let i = 0; i < moteSystems.length; i++) {
      total += moteSystems[i]!.particleNum;
    }
    return total;
  };

  return {
    fire,
    splash,
    update,
    clear,
    get active() {
      return {
        shots: beams.length,
        splashes: splashes.length,
        shards: shards.length,
        flares: flares.length,
        motes: countActiveMotes(),
      };
    },
  };
}
