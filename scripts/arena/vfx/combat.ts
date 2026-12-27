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
  EmitterMode,
  EulerGenerator,
  HemisphereEmitter,
  IntervalValue,
  Noise,
  PiecewiseBezier,
  PointEmitter,
  RandomColor,
  RandomQuatGenerator,
  RenderMode,
  Rotation3DOverLife,
  RotationOverLife,
  SizeOverLife,
  SpeedOverLife,
  SphereEmitter,
  WidthOverLength,
  type ParticleSystem,
  type ParticleSystemParameters,
} from "three.quarks";
import type { V3 } from "../../../src/arena/banisher";
import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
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

// ---------- Public Contract ----------

export interface RingSyncItem {
  readonly id: number | string;
  readonly pos: V3;
  readonly heading: number;
  readonly radius: number;
  readonly age: number;
}

export interface BoltSyncItem {
  readonly id: number | string;
  readonly kind: string;
  /** Foe ID that fired it; MUST be >= 0 for combat projectiles (< 0 are static shootable goals -> skipped!). */
  readonly by: number;
  readonly pos: V3;
  readonly vel: V3;
  readonly radius: number;
  readonly age: number;
  /** True when a creature-specific PaintMesh renderer already draws the bolt silhouette (we add themed wake/aura only!). */
  readonly hasCustomMesh?: boolean;
}

export interface ClusterSyncItem {
  readonly id: number | string;
  readonly pos: V3;
  readonly age: number;
}

export type ImpactBurstKind =
  | "hit"
  | "weak"
  | "stone"
  | "mirror"
  | "fall"
  | "dust"
  | "slam"
  | "bolt-pop"
  | "needle-slam"
  | "boss-snap";

export interface CombatVfx {
  /** Syncs active Phone / Level sonic rings each frame (replaces the 14 boxy ember cubes!). */
  syncRings(rings: readonly RingSyncItem[]): void;
  /** Syncs active Level enemy bolts each frame (replaces fallback 3-cube bolts + adds themed wakes to active enemy bolts where by >= 0!). */
  syncBolts(bolts: readonly BoltSyncItem[]): void;
  /** Syncs active Upgraded Favorite Toy bouncing cluster bomblets each frame (replaces spinning boxes!). */
  syncClusters(clusters: readonly ClusterSyncItem[]): void;
  /** Spawns a rich directional/radial three.quarks impact burst (hit, weak crit, stone chips, mirror shards, death dissolution, needle floor slam, bolt pop, boss shockwave!). */
  burst(pos: V3, kind: ImpactBurstKind, opts?: { dir?: V3; color?: Rgb; scale?: number; count?: number }): void;
  /** Spawns a trailing wake burst along Marionette snare/hand or boss projectile motion. */
  bossTrail(pos: V3, vel?: V3, scale?: number): void;
  /** Advances all active pools, retires gone rings/bolts/clusters smoothly via endEmit(). */
  update(dt: number): void;
  /** Immediately stops/clears all active combat VFX (on reset / studio tile switch). */
  clear(): void;
  readonly active: {
    readonly rings: number;
    readonly bolts: number;
    readonly clusters: number;
  };
}

// ---------- GRADE-Calibrated Linear Palette (shaders.ts GRADE: v=1.62*x; s=v*(1+.12v)/(1+.62v); pow(clamp(s,0,1),1/2.2)) ----------

/**
 * Primary calibrated linear RGB colors for 3D combat meshes (major channel <= ~1.1, minor channels <= ~0.25x-0.45x)
 * so post-GRADE sRGB output preserves rich ruby-amber and hammered-brass hue ratios without draining to cream/white.
 */
export const COMBAT_MESH_COLORS = {
  /** Molten ruby-amber 3D sonic ring -> post-GRADE ~(1.00, 0.56, 0.25). */
  sonicRing: [1.1, 0.2, 0.03] as const,
  /** Antique hammered-brass 3D cluster gear -> post-GRADE ~(0.95, 0.72, 0.31). */
  clusterGear: [0.88, 0.38, 0.05] as const,
} as const;

const C_GOLD = hex("#ffbe24");
const C_BRASS = hex("#e89214");
const C_AMBER = hex("#ff7c14");
const C_EMBER = hex("#ff3c10");
const C_CRIMSON = hex("#ff1824");
const C_WINE = hex("#450c2c");
const C_LAVENDER = hex("#b874ff");
const C_CYAN = hex("#2cd8ff");
const C_AQUA = hex("#2aaeff");
const C_SLATE = hex("#8e9eba");
const C_ASH = hex("#626d88");
const C_INDIGO_SMOKE = hex("#1b213b");
const C_SOOT = hex("#261c1a");
const C_SILVER = hex("#c8d6f0");
const C_WHITE: Rgb = [1, 1, 1];

// ---------- Enemy Bolt Wake Theme Classification (All 21 Bespoke Kinds) ----------

type WakeTheme = "fire" | "arcane" | "liquid" | "debris";

const BOLT_WAKE_THEMES: Readonly<Record<string, WakeTheme>> = {
  // Fire / Heat
  "lampeel-ember": "fire",
  "stoker-coal": "fire",
  "uncoupled-cinder": "fire",
  "organ-shell": "fire",
  "tallow-wax": "fire",
  "leviathan-spit": "fire",
  // Sonic / Arcane / Glass
  "earhorn-ring": "arcane",
  "scream-glass": "arcane",
  "formalin-ampoule": "arcane",
  "wrong-vial": "arcane",
  ticket: "arcane",
  // Liquid / Paint / Organic
  "blank-paint": "liquid",
  "cistern-drop": "liquid",
  "cloche-glob": "liquid",
  // Clockwork / Debris
  pill: "debris",
  "chair-splinter": "debris",
  "rocker-hook": "debris",
  "sleeper-bar": "debris",
  cork: "debris",
  "cork-back": "debris",
  "wrong-box": "debris",
  "wrong-crate": "debris",
};

const WAKE_POP_COLORS: Readonly<Record<WakeTheme, Rgb>> = {
  fire: C_EMBER,
  arcane: C_CYAN,
  liquid: C_AQUA,
  debris: C_SLATE,
};

function wakeThemeOf(kind: string): WakeTheme {
  return BOLT_WAKE_THEMES[kind] ?? "debris";
}

// ---------- Shared Scratch Math (Zero Per-Frame Allocations) ----------

const Y_AXIS = new THREE.Vector3(0, 1, 0);
const X_AXIS = new THREE.Vector3(1, 0, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);
const ZERO_V3: V3 = [0, 0, 0];

/** Rotates local +Z to world +Y (so CircleEmitter radiates in XZ ground plane and HemisphereEmitter/ConeEmitter erupt upward). */
const QUAT_UP = new THREE.Quaternion().setFromAxisAngle(X_AXIS, -Math.PI / 2);
const _quatA = new THREE.Quaternion();
const _quatB = new THREE.Quaternion();
const _quatDir = new THREE.Quaternion();
const _scratchPos: [number, number, number] = [0, 0, 0];
const _scratchDir: [number, number, number] = [0, 0, 1];

function curve(p1: number, p2: number, p3: number, p4: number): PiecewiseBezier {
  return new PiecewiseBezier([[new Bezier(p1, p2, p3, p4), 0]]);
}

function clampScale(scale: number | undefined, fallback = 1): number {
  if (scale === undefined || !Number.isFinite(scale)) return fallback;
  return Math.max(0.2, Math.min(4.0, scale));
}

function clampCount(count: number | undefined, fallback: number): number {
  if (count === undefined || !Number.isFinite(count)) return fallback;
  return Math.max(1, Math.min(64, Math.round(count)));
}

function setBurstCount(ps: ParticleSystem, count: number): void {
  const burst = ps.emissionBursts[0];
  if (burst && burst.count instanceof ConstantValue) {
    burst.count.value = count;
  }
}

function setStartTint(ps: ParticleSystem, rgb: Rgb, alpha = 1): void {
  if (ps.startColor instanceof ConstantColor) {
    ps.startColor.color.set(rgb[0], rgb[1], rgb[2], alpha);
  }
}

/** Lifts dark tint colors cleanly so additive particles remain vivid without clipping white. */
function liftedTint(rgb: Rgb): Rgb {
  const peak = Math.max(rgb[0], rgb[1], rgb[2], 0.001);
  const boost = peak < 0.55 ? 0.55 / peak : 1;
  return [
    Math.min(1.25, rgb[0] * boost),
    Math.min(1.25, rgb[1] * boost),
    Math.min(1.25, rgb[2] * boost),
  ];
}

/** Smoothly retires a single-particle persistent mesh mover by advancing its age near end-of-life before endEmit(). */
function expireSingleMover(handle: MoverHandle, fadeTailSeconds = 0): void {
  const ps = handle.system;
  for (let i = 0; i < ps.particleNum; i++) {
    const p = ps.particles[i]!;
    const targetAge = Math.max(0, p.life - fadeTailSeconds);
    if (p.age < targetAge) {
      p.age = targetAge;
    }
  }
  handle.release();
}

function orientRing(heading: number, age: number, out: THREE.Quaternion = _quatA): THREE.Quaternion {
  out.setFromAxisAngle(Y_AXIS, heading);
  // Subtle harmonic acoustic wobble perpendicular to travel axis.
  _quatB.setFromAxisAngle(X_AXIS, Math.sin(age * 19) * 0.075);
  out.multiply(_quatB);
  return out;
}

function orientVelocity(vel: V3, fallbackHeading: number, out: THREE.Quaternion = _quatA): THREE.Quaternion {
  const speedSq = vel[0] * vel[0] + vel[1] * vel[1] + vel[2] * vel[2];
  if (speedSq > 1e-6) {
    return orientAlong(ZERO_V3, vel, out);
  }
  return out.setFromAxisAngle(Y_AXIS, fallbackHeading);
}

function orientImpactDir(dir: V3 | undefined): THREE.Quaternion {
  if (!dir) return QUAT_UP;
  const lenSq = dir[0] * dir[0] + dir[1] * dir[1] + dir[2] * dir[2];
  if (lenSq < 1e-8) return QUAT_UP;
  return orientAlong(ZERO_V3, dir, _quatDir);
}

// ---------- Internal Trackers ----------

interface RingTrack {
  epoch: number;
  mesh: MoverHandle;
  ripple: MoverHandle;
  sparks: MoverHandle;
  trail: MoverHandle;
  lastPos: [number, number, number];
  lastRadius: number;
  lastHeading: number;
}

type BoltVisualMode =
  | "ring"
  | "horn-peal"
  | "generic-orb"
  | "wake-fire"
  | "wake-arcane"
  | "wake-liquid"
  | "wake-debris";

interface BoltTrack {
  epoch: number;
  mode: BoltVisualMode;
  popColor: Rgb;
  movers: MoverHandle[];
  lastPos: [number, number, number];
  lastRadius: number;
  lastHeading: number;
}

interface ClusterTrack {
  epoch: number;
  gear: MoverHandle;
  core: MoverHandle;
  trail: MoverHandle;
  sparks: MoverHandle;
  lastPos: [number, number, number];
}

// ---------- Factory Parameters Builders ----------

function makeTrailParams(
  atlas: VfxAtlas,
  length: number,
  headWidth: number,
  tailWidth: number,
  color: ReturnType<typeof hdr4>,
): ParticleSystemParameters {
  const mid1 = headWidth * 0.65 + tailWidth * 0.35;
  const mid2 = headWidth * 0.22 + tailWidth * 0.78;
  return {
    duration: 24.0,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(24.0),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(headWidth),
    startColor: new ConstantColor(color),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [new WidthOverLength(curve(headWidth, mid1, mid2, tailWidth))],
    material: atlas.matTrailAdd,
    renderMode: RenderMode.Trail,
    rendererEmitterSettings: {
      startLength: new ConstantValue(length),
      followLocalOrigin: true,
    },
    uTileCount: 1,
    vTileCount: 1,
  };
}

// ---------- Main CombatVfx Implementation ----------

export function createCombatVfx(stage: QuarksStage): CombatVfx {
  const allSystemPools: SystemPool[] = [];
  const allMoverPools: MoverPool[] = [];

  const regPool = (size: number, factory: (a: VfxAtlas) => ParticleSystemParameters): SystemPool => {
    const p = stage.createPool(size, factory);
    allSystemPools.push(p);
    return p;
  };
  const regMover = (size: number, factory: (a: VfxAtlas) => ParticleSystemParameters): MoverPool => {
    const p = stage.createMoverPool(size, factory);
    allMoverPools.push(p);
    return p;
  };

  // =========================================================================
  // 1. PHONE & EARHORN SONIC RINGS (Single crisp 3D geoSonicRing + Ripple + Vortex + Trail)
  // =========================================================================

  const sonicRingMeshPool = regMover(6, (a) => ({
    duration: 24.0,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(24.0),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(1.94),
    startRotation: new AxisAngleGenerator(q3(0, 0, 1), new IntervalValue(0, Math.PI * 2)),
    startColor: new ConstantColor(
      q4(
        COMBAT_MESH_COLORS.sonicRing[0],
        COMBAT_MESH_COLORS.sonicRing[1],
        COMBAT_MESH_COLORS.sonicRing[2],
        0.96,
      ),
    ),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new Rotation3DOverLife(new AxisAngleGenerator(q3(0, 0, 1), new ConstantValue(5.8))),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.0, 1.0, 1.0), 0],
            [q3(1.0, 0.95, 0.9), 0.992],
            [q3(0.7, 0.25, 0.1), 1],
          ],
          [
            [1.0, 0],
            [1.0, 0.993],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matMeshAdd,
    instancingGeometry: a.geoSonicRing,
    renderMode: RenderMode.Mesh,
    uTileCount: 1,
    vTileCount: 1,
  }));

  const sonicRipplePool = regMover(6, (a) => ({
    duration: 24.0,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.24),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(2.12),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    emissionOverTime: new ConstantValue(5.5),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(-4.5)),
      new SizeOverLife(curve(0.84, 1.12, 1.34, 1.48)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.08, 0.24, 0.03), 0],
            [q3(1.04, 0.14, 0.03), 0.35],
            [q3(0.95, 0.08, 0.04), 0.72],
            [q3(0.45, 0.03, 0.03), 1],
          ],
          [
            [0.18, 0],
            [0.54, 0.22],
            [0.3, 0.68],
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

  const sonicRimSparksPool = regMover(6, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new CircleEmitter({
      radius: 0.92,
      thickness: 0.2,
      mode: EmitterMode.Loop,
      speed: new ConstantValue(4.8),
    }),
    startLife: new IntervalValue(0.2, 0.38),
    startSpeed: safeIntervalSpeed(0.95, 2.2),
    startSize: new IntervalValue(0.075, 0.135),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(34),
    behaviors: [
      new Noise(new ConstantValue(3.4), new ConstantValue(0.26)),
      new SpeedOverLife(curve(1.0, 0.65, 0.38, 0.22)),
      new SizeOverLife(curve(1.0, 0.85, 0.45, 0.12)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.12, 0.32, 0.04), 0],
            [q3(1.08, 0.2, 0.03), 0.32],
            [q3(0.98, 0.1, 0.03), 0.7],
            [q3(0.62, 0.04, 0.04), 1],
          ],
          [
            [1, 0],
            [0.85, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.22, lengthFactor: 2.0 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  const sonicTrailPool = regMover(6, (a) =>
    makeTrailParams(a, 10, 0.3, 0.015, q4(1.05, 0.18, 0.03, 0.48)),
  );

  // Sonic ring shatter pop on disappearance
  const sonicShatterRingPool = regPool(4, (a) => ({
    duration: 0.34,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.32),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(1.48),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(2), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new IntervalValue(-5, 5)),
      new SizeOverLife(curve(0.45, 1.18, 1.6, 1.85)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.12, 0.26, 0.04), 0],
            [q3(1.06, 0.14, 0.03), 0.35],
            [q3(0.92, 0.06, 0.04), 0.75],
            [q3(0.42, 0.03, 0.03), 1],
          ],
          [
            [0.9, 0],
            [0.65, 0.35],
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

  const sonicShatterSparksPool = regPool(4, (a) => ({
    duration: 0.45,
    looping: false,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.18, thickness: 0.4 }),
    startLife: new IntervalValue(0.2, 0.4),
    startSpeed: safeIntervalSpeed(3.2, 6.8),
    startSize: new IntervalValue(0.08, 0.145),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(14), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SpeedOverLife(curve(1.0, 0.55, 0.3, 0.18)),
      new SizeOverLife(curve(1.0, 0.78, 0.4, 0.1)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.14, 0.34, 0.04), 0],
            [q3(1.08, 0.18, 0.03), 0.35],
            [q3(0.96, 0.08, 0.04), 0.8],
            [q3(0.48, 0.03, 0.03), 1],
          ],
          [
            [1, 0],
            [0.82, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.24, lengthFactor: 2.1 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // =========================================================================
  // 2. HORN 5-WAY FAN ("horn-peal"), FALLBACK ORBS & 21 BESPOKE BOLT WAKES
  // =========================================================================

  const hornCorePool = regMover(8, (a) => ({
    duration: 24.0,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.22),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(1.8),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.GLOW_ORB),
    emissionOverTime: new ConstantValue(6.0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(curve(0.84, 1.08, 1.02, 0.86)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.12, 0.38, 0.04), 0],
            [q3(1.06, 0.22, 0.03), 0.38],
            [q3(0.96, 0.1, 0.03), 0.78],
            [q3(0.55, 0.04, 0.04), 1],
          ],
          [
            [0.45, 0],
            [0.86, 0.22],
            [0.65, 0.72],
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

  const hornWavePool = regMover(8, (a) => ({
    duration: 24.0,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.24),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(2.05),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    emissionOverTime: new ConstantValue(5.5),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(5.5)),
      new SizeOverLife(curve(0.55, 1.12, 1.46, 1.7)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.1, 0.24, 0.03), 0],
            [q3(1.04, 0.14, 0.03), 0.4],
            [q3(0.92, 0.06, 0.04), 0.8],
            [q3(0.42, 0.03, 0.03), 1],
          ],
          [
            [0.25, 0],
            [0.68, 0.25],
            [0.36, 0.7],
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

  const hornTrailPool = regMover(8, (a) =>
    makeTrailParams(a, 10, 0.21, 0.012, q4(1.06, 0.34, 0.04, 0.72)),
  );

  const hornSparksPool = regMover(8, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.16, thickness: 0.5 }),
    startLife: new IntervalValue(0.18, 0.34),
    startSpeed: safeIntervalSpeed(1.2, 2.8),
    startSize: new IntervalValue(0.06, 0.11),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(24),
    behaviors: [
      new Noise(new ConstantValue(3.8), new ConstantValue(0.22)),
      new SpeedOverLife(curve(1.0, 0.65, 0.35, 0.2)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.14, 0.38, 0.05), 0],
            [q3(1.08, 0.22, 0.03), 0.4],
            [q3(0.96, 0.1, 0.03), 0.8],
            [q3(0.48, 0.03, 0.03), 1],
          ],
          [
            [1, 0],
            [0.8, 0.55],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.2, lengthFactor: 1.9 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Generic unclaimed fallback orb
  const orbCorePool = regMover(6, (a) => ({
    duration: 24.0,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.22),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(1.75),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.GLOW_ORB),
    emissionOverTime: new ConstantValue(6.0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(curve(0.86, 1.08, 1.0, 0.84)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.12, 0.34, 0.04), 0],
            [q3(1.06, 0.2, 0.03), 0.4],
            [q3(0.95, 0.09, 0.03), 0.8],
            [q3(0.5, 0.04, 0.03), 1],
          ],
          [
            [0.45, 0],
            [0.86, 0.25],
            [0.65, 0.72],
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

  const orbWispPool = regMover(6, (a) => ({
    duration: 24.0,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.24),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(2.1),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.FLAME_WISP),
    emissionOverTime: new ConstantValue(5.5),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new IntervalValue(-6, 6)),
      new SizeOverLife(curve(0.75, 1.1, 1.2, 0.88)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.08, 0.24, 0.03), 0],
            [q3(1.02, 0.14, 0.03), 0.5],
            [q3(0.85, 0.06, 0.03), 1],
          ],
          [
            [0.3, 0],
            [0.7, 0.3],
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

  const orbTrailPool = regMover(6, (a) =>
    makeTrailParams(a, 9, 0.18, 0.012, q4(1.05, 0.26, 0.03, 0.68)),
  );

  const orbSparksPool = regMover(6, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.14, thickness: 0.55 }),
    startLife: new IntervalValue(0.18, 0.34),
    startSpeed: safeIntervalSpeed(1.0, 2.4),
    startSize: new IntervalValue(0.055, 0.105),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(20),
    behaviors: [
      new Noise(new ConstantValue(3.4), new ConstantValue(0.22)),
      new SpeedOverLife(curve(1.0, 0.65, 0.38, 0.22)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.12, 0.32, 0.04), 0],
            [q3(1.06, 0.18, 0.03), 0.4],
            [q3(0.95, 0.08, 0.03), 0.78],
            [q3(0.48, 0.03, 0.03), 1],
          ],
          [
            [1, 0],
            [0.82, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.2, lengthFactor: 1.85 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Bespoke Wake 1: Fire / Heat (lampeel-ember, stoker-coal, organ-shell, tallow-wax, leviathan-spit)
  const wakeFireTrailPool = regMover(6, (a) =>
    makeTrailParams(a, 8, 0.12, 0.01, q4(1.06, 0.2, 0.03, 0.66)),
  );

  const wakeFireSparksPool = regMover(6, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.12, thickness: 0.6 }),
    startLife: new IntervalValue(0.22, 0.42),
    startSpeed: safeIntervalSpeed(0.7, 1.8),
    startSize: new IntervalValue(0.055, 0.105),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(20),
    behaviors: [
      new ApplyForce(q3(0, 1, 0), new ConstantValue(1.8)),
      new Noise(new ConstantValue(3.2), new ConstantValue(0.22)),
      new SpeedOverLife(curve(1.0, 0.7, 0.45, 0.25)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.12, 0.32, 0.04), 0],
            [q3(1.06, 0.18, 0.03), 0.38],
            [q3(0.95, 0.09, 0.03), 0.75],
            [q3(0.45, 0.03, 0.03), 1],
          ],
          [
            [1, 0],
            [0.82, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.18, lengthFactor: 1.7 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Bespoke Wake 2: Sonic / Arcane / Glass (earhorn-ring, scream-glass, formalin-ampoule, wrong-vial, ticket)
  const wakeArcaneTrailPool = regMover(5, (a) =>
    makeTrailParams(a, 9, 0.1, 0.008, q4(0.12, 0.72, 1.08, 0.66)),
  );

  const wakeArcaneGlintPool = regMover(5, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.14, thickness: 0.7 }),
    startLife: new IntervalValue(0.22, 0.42),
    startSpeed: new IntervalValue(0.25, 0.9),
    startSize: new IntervalValue(0.09, 0.17),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.STARLIGHT_MOTE),
    emissionOverTime: new ConstantValue(16),
    behaviors: [
      new RotationOverLife(new IntervalValue(-5, 5)),
      new Noise(new ConstantValue(3.6), new ConstantValue(0.24)),
      new SizeOverLife(curve(0.5, 1.0, 0.75, 0.1)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(0.24, 0.85, 1.12), 0],
            [q3(0.12, 0.68, 1.08), 0.35],
            [q3(0.62, 0.18, 1.08), 0.72],
            [q3(0.85, 0.38, 0.08), 1],
          ],
          [
            [0.9, 0],
            [0.8, 0.5],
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

  // Bespoke Wake 3: Liquid / Paint / Organic (blank-paint, cistern-drop, cloche-glob)
  const wakeLiquidTrailPool = regMover(5, (a) =>
    makeTrailParams(a, 8, 0.095, 0.008, q4(0.08, 0.58, 1.06, 0.6)),
  );

  const wakeLiquidDropsPool = regMover(5, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.12, thickness: 0.6 }),
    startLife: new IntervalValue(0.25, 0.48),
    startSpeed: new IntervalValue(0.35, 1.15),
    startSize: new IntervalValue(0.08, 0.15),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.FIREFLY_BOKEH),
    emissionOverTime: new ConstantValue(16),
    behaviors: [
      new ApplyForce(q3(0, -1, 0), new ConstantValue(3.8)),
      new SizeOverLife(curve(0.9, 1.0, 0.6, 0.12)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(0.22, 0.78, 1.1), 0],
            [q3(0.1, 0.56, 1.06), 0.4],
            [q3(0.08, 0.28, 0.96), 0.85],
            [q3(0.05, 0.14, 0.48), 1],
          ],
          [
            [0.88, 0],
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
  }));

  // Bespoke Wake 4: Clockwork / Debris (pill, chair-splinter, rocker-hook, sleeper-bar, cork, wrong-box, wrong-crate)
  const wakeDebrisTrailPool = regMover(6, (a) =>
    makeTrailParams(a, 7, 0.07, 0.008, hdr4(C_SILVER, 0.95, 0.4)),
  );

  const wakeDebrisMotesPool = regMover(6, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.1, thickness: 0.7 }),
    startLife: new IntervalValue(0.22, 0.4),
    startSpeed: new IntervalValue(0.2, 0.7),
    startSize: new IntervalValue(0.11, 0.2),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SMOKE_DAB),
    emissionOverTime: new ConstantValue(14),
    behaviors: [
      new RotationOverLife(new IntervalValue(-2.5, 2.5)),
      new SizeOverLife(curve(0.55, 0.95, 1.25, 1.4)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(C_SLATE, 0.88), 0],
            [hdr3(C_ASH, 0.68), 0.6],
            [hdr3(C_INDIGO_SMOKE, 0.48), 1],
          ],
          [
            [0.34, 0],
            [0.24, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAlpha,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // =========================================================================
  // 3. FAVORITE TOY UPGRADED CLUSTER BOMBLETS (Hammered-Brass 3D geoClockGear + Vivid Crimson-Amber Fuse)
  // =========================================================================

  // Single crisp spinning 3D hammered-brass cogwheel (matMeshSolid -> antique brass teeth with strong fuse contrast)
  const clusterGearPool = regMover(6, (a) => ({
    duration: 24.0,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(24.0),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.46),
    startRotation: new RandomQuatGenerator(),
    startColor: new ConstantColor(
      q4(
        COMBAT_MESH_COLORS.clusterGear[0],
        COMBAT_MESH_COLORS.clusterGear[1],
        COMBAT_MESH_COLORS.clusterGear[2],
        1,
      ),
    ),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new Rotation3DOverLife(
        new EulerGenerator(new ConstantValue(10), new ConstantValue(14), new ConstantValue(8)),
      ),
    ],
    material: a.matMeshSolid,
    instancingGeometry: a.geoClockGear,
    renderMode: RenderMode.Mesh,
    uTileCount: 1,
    vTileCount: 1,
  }));

  // Crisp bright crimson-amber fuse star centered at the hammered-brass gear hub
  const clusterCorePool = regMover(6, (a) => ({
    duration: 24.0,
    looping: false,
    worldSpace: false,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.2),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.38),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.STAR_4),
    emissionOverTime: new ConstantValue(6.5),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(12)),
      new SizeOverLife(curve(0.75, 1.2, 0.96, 0.55)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.16, 0.24, 0.03), 0],
            [q3(1.08, 0.14, 0.03), 0.45],
            [q3(0.92, 0.06, 0.03), 0.85],
            [q3(0.42, 0.03, 0.03), 1],
          ],
          [
            [0.55, 0],
            [0.92, 0.25],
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

  const clusterFuseTrailPool = regMover(6, (a) =>
    makeTrailParams(a, 9, 0.13, 0.01, q4(1.08, 0.22, 0.03, 0.78)),
  );

  const clusterFuseSparksPool = regMover(6, (a) => ({
    duration: 1.0,
    looping: true,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.06, thickness: 0.5 }),
    startLife: new IntervalValue(0.18, 0.36),
    startSpeed: safeIntervalSpeed(2.2, 4.8),
    startSize: new IntervalValue(0.065, 0.12),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(46),
    behaviors: [
      new ApplyForce(q3(0, -1, 0), new ConstantValue(8.5)),
      new SpeedOverLife(curve(1.0, 0.75, 0.45, 0.25)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.18, 0.34, 0.04), 0],
            [q3(1.1, 0.2, 0.03), 0.35],
            [q3(1.02, 0.1, 0.03), 0.75],
            [q3(0.58, 0.04, 0.03), 1],
          ],
          [
            [1, 0],
            [0.9, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.2, lengthFactor: 1.9 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // Cluster miniature firework detonation burst pools
  const clusterPopRingPool = regPool(4, (a) => ({
    duration: 0.42,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.38),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(2.0),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(3.5)),
      new SizeOverLife(curve(0.22, 0.88, 1.28, 1.45)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.12, 0.34, 0.04), 0],
            [q3(1.06, 0.18, 0.03), 0.38],
            [q3(0.96, 0.08, 0.04), 0.78],
            [q3(0.45, 0.03, 0.03), 1],
          ],
          [
            [0.92, 0],
            [0.72, 0.4],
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

  const clusterPopConfettiPool = regPool(4, (a) => ({
    duration: 0.75,
    looping: false,
    worldSpace: true,
    shape: new HemisphereEmitter({ radius: 0.14, thickness: 0.4 }),
    startLife: new IntervalValue(0.45, 0.72),
    startSpeed: new IntervalValue(2.6, 5.8),
    startSize: new IntervalValue(0.11, 0.19),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new RandomColor(hdr4(C_GOLD, 1.15, 1), hdr4(C_CRIMSON, 1.15, 1)),
    startTileIndex: new ConstantValue(Tile.CONFETTI_DIAMOND),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(18), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, -1, 0), new ConstantValue(7.8)),
      new RotationOverLife(new IntervalValue(-14, 14)),
      new Noise(new ConstantValue(3.2), new ConstantValue(0.18)),
      new SizeOverLife(curve(1.0, 1.0, 0.85, 0.15)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.05, 0.98, 0.9), 0],
            [q3(0.95, 0.88, 0.84), 0.7],
            [q3(0.75, 0.58, 0.55), 1],
          ],
          [
            [1, 0],
            [0.95, 0.65],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAlpha,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  const clusterPopSparksPool = regPool(4, (a) => ({
    duration: 0.5,
    looping: false,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.12, thickness: 0.4 }),
    startLife: new IntervalValue(0.24, 0.46),
    startSpeed: safeIntervalSpeed(3.8, 7.6),
    startSize: new IntervalValue(0.08, 0.14),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(18), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, -1, 0), new ConstantValue(8.0)),
      new SpeedOverLife(curve(1.0, 0.6, 0.35, 0.2)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.16, 0.36, 0.05), 0],
            [q3(1.08, 0.2, 0.03), 0.35],
            [q3(0.98, 0.09, 0.04), 0.75],
            [q3(0.48, 0.03, 0.03), 1],
          ],
          [
            [1, 0],
            [0.85, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.22, lengthFactor: 2.1 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // =========================================================================
  // 4. MARIONETTE BOSS NEEDLES, SNAP & TRAILS
  // =========================================================================

  const needleSparksPool = regPool(5, (a) => ({
    duration: 0.52,
    looping: false,
    worldSpace: true,
    shape: new ConeEmitter({ radius: 0.14, angle: 0.62, thickness: 0.5 }),
    startLife: new IntervalValue(0.24, 0.48),
    startSpeed: safeIntervalSpeed(4.4, 9.2),
    startSize: new IntervalValue(0.085, 0.155),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(22), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, -1, 0), new ConstantValue(11.5)),
      new SpeedOverLife(curve(1.0, 0.68, 0.42, 0.24)),
      new SizeOverLife(curve(1.0, 0.85, 0.5, 0.12)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.16, 0.28, 0.2), 0],
            [q3(1.12, 0.12, 0.14), 0.3],
            [q3(1.04, 0.34, 0.04), 0.68],
            [q3(0.55, 0.05, 0.1), 1],
          ],
          [
            [1, 0],
            [0.88, 0.55],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.26, lengthFactor: 2.4 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  const needleShockPool = regPool(5, (a) => ({
    duration: 0.45,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.42),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(1.92),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(-2.8)),
      new SizeOverLife(curve(0.18, 0.88, 1.25, 1.48)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.12, 0.12, 0.15), 0],
            [q3(1.02, 0.08, 0.14), 0.35],
            [q3(0.62, 0.05, 0.22), 0.75],
            [hdr3(C_INDIGO_SMOKE, 0.45), 1],
          ],
          [
            [0.95, 0],
            [0.76, 0.35],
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

  const needleDustPool = regPool(5, (a) => ({
    duration: 0.65,
    looping: false,
    worldSpace: true,
    shape: new CircleEmitter({ radius: 0.24, thickness: 0.5 }),
    startLife: new IntervalValue(0.36, 0.62),
    startSpeed: new IntervalValue(1.2, 2.8),
    startSize: new IntervalValue(0.32, 0.62),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SMOKE_DAB),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(10), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, 1, 0), new ConstantValue(1.1)),
      new RotationOverLife(new IntervalValue(-2.4, 2.4)),
      new SizeOverLife(curve(0.45, 1.0, 1.4, 1.65)),
      new SpeedOverLife(curve(1.0, 0.45, 0.2, 0.1)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(C_WINE, 1.0), 0],
            [hdr3(C_INDIGO_SMOKE, 0.85), 0.45],
            [hdr3(C_INDIGO_SMOKE, 0.5), 1],
          ],
          [
            [0.65, 0],
            [0.48, 0.45],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAlpha,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // boss-snap: sweeping crimson-violet arcane rupture
  const bossSnapFlashPool = regPool(2, (a) => ({
    duration: 0.42,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.36),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(2.4),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.STAR_8),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(2), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new IntervalValue(-4.5, 4.5)),
      new SizeOverLife(curve(0.35, 1.32, 1.08, 0.15)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.14, 0.12, 0.22), 0],
            [q3(0.72, 0.14, 1.12), 0.42],
            [q3(0.48, 0.06, 0.32), 0.8],
            [q3(0.28, 0.04, 0.18), 1],
          ],
          [
            [0.92, 0],
            [0.78, 0.35],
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

  const bossSnapRingPool = regPool(2, (a) => ({
    duration: 0.52,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.48),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(2.85),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(3.2)),
      new SizeOverLife(curve(0.2, 0.95, 1.38, 1.62)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.12, 0.12, 0.2), 0],
            [q3(0.68, 0.14, 1.1), 0.45],
            [q3(0.45, 0.06, 0.3), 0.85],
            [q3(0.22, 0.04, 0.15), 1],
          ],
          [
            [0.92, 0],
            [0.72, 0.4],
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

  const bossSnapSparksPool = regPool(2, (a) => ({
    duration: 0.62,
    looping: false,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.25, thickness: 0.5 }),
    startLife: new IntervalValue(0.3, 0.58),
    startSpeed: safeIntervalSpeed(4.2, 9.5),
    startSize: new IntervalValue(0.09, 0.165),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(24), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new Noise(new ConstantValue(3.8), new ConstantValue(0.34)),
      new SpeedOverLife(curve(1.0, 0.62, 0.35, 0.2)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.16, 0.14, 0.22), 0],
            [q3(0.75, 0.16, 1.14), 0.45],
            [q3(1.02, 0.32, 0.04), 0.78],
            [q3(0.42, 0.05, 0.2), 1],
          ],
          [
            [1, 0],
            [0.85, 0.55],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.25, lengthFactor: 2.3 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // bossTrail: dark-crimson & tarnished-gold trailing wisps & starlight motes
  const bossTrailWispPool = regPool(6, (a) => ({
    duration: 0.48,
    looping: false,
    worldSpace: true,
    shape: new ConeEmitter({ radius: 0.14, angle: 0.55, thickness: 0.6 }),
    startLife: new IntervalValue(0.24, 0.45),
    startSpeed: new IntervalValue(0.6, 1.9),
    startSize: new IntervalValue(0.24, 0.4),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.FLAME_WISP),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(4), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, 1, 0), new ConstantValue(1.3)),
      new Noise(new ConstantValue(3.4), new ConstantValue(0.26)),
      new RotationOverLife(new IntervalValue(-4, 4)),
      new SizeOverLife(curve(0.7, 1.1, 0.85, 0.15)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.06, 0.32, 0.04), 0],
            [q3(1.1, 0.12, 0.14), 0.38],
            [q3(0.72, 0.06, 0.1), 0.78],
            [q3(0.35, 0.04, 0.14), 1],
          ],
          [
            [0.85, 0],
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

  const bossTrailMotePool = regPool(6, (a) => ({
    duration: 0.55,
    looping: false,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.18, thickness: 0.6 }),
    startLife: new IntervalValue(0.28, 0.52),
    startSpeed: new IntervalValue(0.4, 1.4),
    startSize: new IntervalValue(0.11, 0.21),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.STARLIGHT_MOTE),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(3), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, 1, 0), new ConstantValue(1.5)),
      new Noise(new ConstantValue(4.0), new ConstantValue(0.3)),
      new RotationOverLife(new IntervalValue(-6, 6)),
      new SizeOverLife(curve(0.55, 1.02, 0.75, 0.1)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.1, 0.36, 0.04), 0],
            [q3(1.02, 0.22, 0.04), 0.42],
            [q3(0.95, 0.1, 0.14), 0.85],
            [q3(0.35, 0.04, 0.14), 1],
          ],
          [
            [0.9, 0],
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
  }));

  // =========================================================================
  // 5. UNIVERSAL COMBAT IMPACTS (weak, hit, mirror, stone, fall, slam, dust, bolt-pop)
  // =========================================================================

  // WEAK-SPOT CRIT: crisp golden-ivory STAR_8 + vivid golden SHOCK_RING + 18 high-vel golden sparks
  const weakStarPool = regPool(4, (a) => ({
    duration: 0.34,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.28),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(1.18),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.STAR_8),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(3.8)),
      new SizeOverLife(curve(0.32, 1.3, 1.0, 0.08)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.16, 0.44, 0.06), 0],
            [q3(1.08, 0.28, 0.03), 0.35],
            [q3(0.96, 0.14, 0.03), 0.75],
            [q3(0.48, 0.04, 0.03), 1],
          ],
          [
            [0.92, 0],
            [0.8, 0.32],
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

  const weakRingPool = regPool(4, (a) => ({
    duration: 0.36,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.32),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(1.38),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(-4.0)),
      new SizeOverLife(curve(0.24, 0.92, 1.3, 1.5)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.12, 0.36, 0.04), 0],
            [q3(1.04, 0.2, 0.03), 0.38],
            [q3(0.9, 0.1, 0.03), 0.8],
            [q3(0.42, 0.03, 0.03), 1],
          ],
          [
            [0.85, 0],
            [0.68, 0.35],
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

  const weakSparksDirPool = regPool(4, (a) => ({
    duration: 0.5,
    looping: false,
    worldSpace: true,
    shape: new ConeEmitter({ radius: 0.05, angle: 0.72, thickness: 0.5 }),
    startLife: new IntervalValue(0.22, 0.44),
    startSpeed: safeIntervalSpeed(4.6, 9.6),
    startSize: new IntervalValue(0.08, 0.145),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(18), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, -1, 0), new ConstantValue(9.5)),
      new SpeedOverLife(curve(1.0, 0.65, 0.38, 0.22)),
      new SizeOverLife(curve(1.0, 0.88, 0.45, 0.1)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.18, 0.46, 0.06), 0],
            [q3(1.1, 0.28, 0.03), 0.3],
            [q3(0.98, 0.14, 0.03), 0.7],
            [q3(0.55, 0.05, 0.03), 1],
          ],
          [
            [1, 0],
            [0.9, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.26, lengthFactor: 2.4 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  const weakSparksRadialPool = regPool(4, (a) => ({
    duration: 0.5,
    looping: false,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.06, thickness: 0.5 }),
    startLife: new IntervalValue(0.22, 0.44),
    startSpeed: safeIntervalSpeed(4.4, 9.2),
    startSize: new IntervalValue(0.08, 0.145),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(18), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, -1, 0), new ConstantValue(9.5)),
      new SpeedOverLife(curve(1.0, 0.65, 0.38, 0.22)),
      new SizeOverLife(curve(1.0, 0.88, 0.45, 0.1)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.18, 0.46, 0.06), 0],
            [q3(1.1, 0.28, 0.03), 0.3],
            [q3(0.98, 0.14, 0.03), 0.7],
            [q3(0.55, 0.05, 0.03), 1],
          ],
          [
            [1, 0],
            [0.9, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.26, lengthFactor: 2.4 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // HIT: crisp warm amber-gold flash + 10 directional/radial sparks (neutral HDR curve tinted via startColor)
  const hitFlashPool = regPool(5, (a) => ({
    duration: 0.24,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.2),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.76),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(C_AMBER[0], C_AMBER[1], C_AMBER[2], 1)),
    startTileIndex: new ConstantValue(Tile.STAR_4),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(5.0)),
      new SizeOverLife(curve(0.4, 1.2, 0.88, 0.08)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.15, 1.08, 1.0), 0],
            [q3(0.92, 0.84, 0.76), 0.42],
            [q3(0.48, 0.4, 0.36), 1],
          ],
          [
            [0.9, 0],
            [0.75, 0.35],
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

  const hitSparksDirPool = regPool(5, (a) => ({
    duration: 0.42,
    looping: false,
    worldSpace: true,
    shape: new ConeEmitter({ radius: 0.04, angle: 0.68, thickness: 0.5 }),
    startLife: new IntervalValue(0.18, 0.36),
    startSpeed: safeIntervalSpeed(3.2, 6.8),
    startSize: new IntervalValue(0.065, 0.12),
    startColor: new ConstantColor(q4(C_AMBER[0], C_AMBER[1], C_AMBER[2], 1)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(10), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, -1, 0), new ConstantValue(9.0)),
      new SpeedOverLife(curve(1.0, 0.62, 0.38, 0.22)),
      new SizeOverLife(curve(1.0, 0.8, 0.4, 0.1)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.18, 1.12, 1.05), 0],
            [q3(0.95, 0.86, 0.78), 0.42],
            [q3(0.48, 0.4, 0.36), 1],
          ],
          [
            [1, 0],
            [0.85, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.22, lengthFactor: 2.0 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  const hitSparksRadialPool = regPool(5, (a) => ({
    duration: 0.42,
    looping: false,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.05, thickness: 0.5 }),
    startLife: new IntervalValue(0.18, 0.36),
    startSpeed: safeIntervalSpeed(3.0, 6.5),
    startSize: new IntervalValue(0.065, 0.12),
    startColor: new ConstantColor(q4(C_AMBER[0], C_AMBER[1], C_AMBER[2], 1)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(10), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, -1, 0), new ConstantValue(9.0)),
      new SpeedOverLife(curve(1.0, 0.62, 0.38, 0.22)),
      new SizeOverLife(curve(1.0, 0.8, 0.4, 0.1)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.18, 1.12, 1.05), 0],
            [q3(0.95, 0.86, 0.78), 0.42],
            [q3(0.48, 0.4, 0.36), 1],
          ],
          [
            [1, 0],
            [0.85, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.22, lengthFactor: 2.0 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // MIRROR: glittering jewel-like cyan & amethyst 3D geoMirrorPrism crystal shards + translucent glint
  const mirrorShardsPool = regPool(4, (a) => ({
    duration: 0.62,
    looping: false,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.08, thickness: 0.5 }),
    startLife: new IntervalValue(0.32, 0.58),
    startSpeed: new IntervalValue(2.6, 6.2),
    startSize: new IntervalValue(0.14, 0.25),
    startRotation: new RandomQuatGenerator(),
    startColor: new ColorRange(hdr4(C_CYAN, 1.0, 1), hdr4(C_LAVENDER, 1.0, 1)),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(10), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, -1, 0), new ConstantValue(6.5)),
      new Rotation3DOverLife(
        new EulerGenerator(new IntervalValue(-12, 12), new IntervalValue(-12, 12), new IntervalValue(-12, 12)),
      ),
      new SizeOverLife(curve(1.0, 1.04, 0.7, 0.08)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.12, 1.14, 1.2), 0],
            [q3(0.92, 0.98, 1.12), 0.4],
            [q3(0.75, 0.62, 1.02), 0.8],
            [q3(0.35, 0.3, 0.58), 1],
          ],
          [
            [0.95, 0],
            [0.82, 0.55],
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

  const mirrorGlintPool = regPool(4, (a) => ({
    duration: 0.34,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.3),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.92),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.KALEIDOSCOPE_HEX),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(4.2)),
      new SizeOverLife(curve(0.35, 1.2, 1.02, 0.1)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(0.14, 0.78, 1.12), 0],
            [q3(0.68, 0.16, 1.1), 0.45],
            [q3(0.1, 0.32, 0.92), 0.85],
            [q3(0.06, 0.14, 0.42), 1],
          ],
          [
            [0.72, 0],
            [0.58, 0.4],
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

  const mirrorSparksPool = regPool(4, (a) => ({
    duration: 0.45,
    looping: false,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.06, thickness: 0.5 }),
    startLife: new IntervalValue(0.2, 0.4),
    startSpeed: safeIntervalSpeed(3.4, 7.2),
    startSize: new IntervalValue(0.065, 0.12),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(12), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SpeedOverLife(curve(1.0, 0.6, 0.35, 0.2)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(0.24, 0.86, 1.15), 0],
            [q3(0.12, 0.72, 1.12), 0.36],
            [q3(0.72, 0.16, 1.1), 0.78],
            [q3(0.12, 0.28, 0.62), 1],
          ],
          [
            [1, 0],
            [0.85, 0.55],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.24, lengthFactor: 2.2 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // STONE: cool slate-blue/silver chips (BillBoard matAlpha Tile.PRISM_SHARD — shares alpha sprite batch, zero extra mesh batch!)
  const stoneChipsPool = regPool(4, (a) => ({
    duration: 0.58,
    looping: false,
    worldSpace: true,
    shape: new ConeEmitter({ radius: 0.06, angle: 0.85, thickness: 0.5 }),
    startLife: new IntervalValue(0.28, 0.52),
    startSpeed: new IntervalValue(2.4, 5.4),
    startSize: new IntervalValue(0.11, 0.2),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ColorRange(hdr4(C_SLATE, 0.9, 1), hdr4(C_ASH, 0.8, 1)),
    startTileIndex: new ConstantValue(Tile.PRISM_SHARD),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(8), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, -1, 0), new ConstantValue(12.5)),
      new RotationOverLife(new IntervalValue(-14, 14)),
      new SizeOverLife(curve(1.0, 0.95, 0.7, 0.12)),
    ],
    material: a.matAlpha,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  const stoneDustPool = regPool(4, (a) => ({
    duration: 0.58,
    looping: false,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.1, thickness: 0.6 }),
    startLife: new IntervalValue(0.3, 0.55),
    startSpeed: new IntervalValue(0.6, 1.8),
    startSize: new IntervalValue(0.24, 0.46),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(C_SLATE[0], C_SLATE[1], C_SLATE[2], 1)),
    startTileIndex: new ConstantValue(Tile.SMOKE_DAB),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(6), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, 1, 0), new ConstantValue(0.7)),
      new RotationOverLife(new IntervalValue(-2.2, 2.2)),
      new SizeOverLife(curve(0.45, 1.0, 1.38, 1.6)),
      new SpeedOverLife(curve(1.0, 0.45, 0.2, 0.1)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.1, 1.1, 1.15), 0],
            [q3(0.82, 0.85, 0.92), 0.6],
            [q3(0.55, 0.6, 0.72), 1],
          ],
          [
            [0.58, 0],
            [0.42, 0.45],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAlpha,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  const stoneSparksPool = regPool(4, (a) => ({
    duration: 0.34,
    looping: false,
    worldSpace: true,
    shape: new ConeEmitter({ radius: 0.04, angle: 0.75, thickness: 0.5 }),
    startLife: new IntervalValue(0.14, 0.28),
    startSpeed: safeIntervalSpeed(2.6, 5.4),
    startSize: new IntervalValue(0.055, 0.1),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(6), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, -1, 0), new ConstantValue(10.0)),
      new SpeedOverLife(curve(1.0, 0.55, 0.32, 0.2)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.08, 0.96, 0.72), 0],
            [q3(0.75, 0.82, 0.96), 0.45],
            [q3(0.42, 0.48, 0.6), 1],
          ],
          [
            [0.92, 0],
            [0.72, 0.45],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.2, lengthFactor: 1.7 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // FALL (Nightmare Banishment): Starry Night golden dissolution (buoyant embers + starlight motes + ring + charcoal-indigo smoke)
  const fallEmbersPool = regPool(4, (a) => ({
    duration: 0.95,
    looping: false,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.42, thickness: 0.7 }),
    startLife: new IntervalValue(0.55, 0.92),
    startSpeed: new IntervalValue(1.4, 3.6),
    startSize: new IntervalValue(0.14, 0.26),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.FLAME_WISP),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(26), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, 1, 0), new ConstantValue(2.4)),
      new Noise(new ConstantValue(2.8), new ConstantValue(0.34)),
      new RotationOverLife(new IntervalValue(-4.5, 4.5)),
      new SpeedOverLife(curve(1.0, 0.65, 0.42, 0.25)),
      new SizeOverLife(curve(0.65, 1.12, 0.8, 0.08)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.16, 0.42, 0.05), 0],
            [q3(1.08, 0.26, 0.03), 0.32],
            [q3(0.96, 0.14, 0.03), 0.68],
            [q3(0.52, 0.05, 0.03), 1],
          ],
          [
            [0.95, 0],
            [0.85, 0.5],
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

  const fallMotesPool = regPool(4, (a) => ({
    duration: 1.05,
    looping: false,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.48, thickness: 0.7 }),
    startLife: new IntervalValue(0.6, 1.0),
    startSpeed: new IntervalValue(1.0, 2.8),
    startSize: new IntervalValue(0.14, 0.26),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.STARLIGHT_MOTE),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(18), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, 1, 0), new ConstantValue(2.2)),
      new Noise(new ConstantValue(3.2), new ConstantValue(0.38)),
      new RotationOverLife(new IntervalValue(-5.5, 5.5)),
      new SizeOverLife(curve(0.5, 1.08, 0.85, 0.08)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.14, 0.46, 0.08), 0],
            [q3(1.04, 0.3, 0.04), 0.42],
            [q3(0.14, 0.74, 1.08), 0.78],
            [q3(0.08, 0.26, 0.65), 1],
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
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  const fallRingPool = regPool(4, (a) => ({
    duration: 0.58,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.54),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(2.15),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(2.2)),
      new SizeOverLife(curve(0.25, 0.92, 1.3, 1.55)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.1, 0.34, 0.04), 0],
            [q3(1.04, 0.2, 0.03), 0.42],
            [q3(0.88, 0.1, 0.03), 0.8],
            [q3(0.42, 0.03, 0.03), 1],
          ],
          [
            [0.9, 0],
            [0.65, 0.4],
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

  const fallSmokePool = regPool(4, (a) => ({
    duration: 0.88,
    looping: false,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.35, thickness: 0.6 }),
    startLife: new IntervalValue(0.5, 0.85),
    startSpeed: new IntervalValue(0.7, 1.8),
    startSize: new IntervalValue(0.45, 0.82),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(1, 1, 1, 1)),
    startTileIndex: new ConstantValue(Tile.SMOKE_DAB),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(8), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, 1, 0), new ConstantValue(1.4)),
      new Noise(new ConstantValue(2.2), new ConstantValue(0.24)),
      new RotationOverLife(new IntervalValue(-1.8, 1.8)),
      new SizeOverLife(curve(0.5, 1.05, 1.45, 1.75)),
      new ColorOverLife(
        makeGradient(
          [
            [hdr3(C_SOOT, 0.85), 0],
            [hdr3(C_INDIGO_SMOKE, 0.85), 0.45],
            [hdr3(C_INDIGO_SMOKE, 0.5), 1],
          ],
          [
            [0.58, 0],
            [0.42, 0.45],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAlpha,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // SLAM & DUST: heavy ground shock ring + radial ground dust plume + flying sparks
  const slamRingPool = regPool(4, (a) => ({
    duration: 0.52,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.48),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(2.4),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(C_BRASS[0], C_BRASS[1], C_BRASS[2], 1)),
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(2.0)),
      new SizeOverLife(curve(0.18, 0.85, 1.3, 1.55)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.15, 1.08, 1.0), 0],
            [q3(0.88, 0.8, 0.74), 0.45],
            [q3(0.48, 0.42, 0.38), 1],
          ],
          [
            [0.9, 0],
            [0.65, 0.4],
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

  const slamDustPool = regPool(4, (a) => ({
    duration: 0.75,
    looping: false,
    worldSpace: true,
    shape: new CircleEmitter({ radius: 0.32, thickness: 0.5 }),
    startLife: new IntervalValue(0.42, 0.72),
    startSpeed: new IntervalValue(1.8, 4.2),
    startSize: new IntervalValue(0.36, 0.68),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(C_SLATE[0], C_SLATE[1], C_SLATE[2], 1)),
    startTileIndex: new ConstantValue(Tile.SMOKE_DAB),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(14), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, 1, 0), new ConstantValue(1.3)),
      new RotationOverLife(new IntervalValue(-2.2, 2.2)),
      new SpeedOverLife(curve(1.0, 0.42, 0.18, 0.08)),
      new SizeOverLife(curve(0.45, 1.05, 1.45, 1.75)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.05, 1.05, 1.12), 0],
            [q3(0.75, 0.78, 0.88), 0.55],
            [q3(0.45, 0.48, 0.6), 1],
          ],
          [
            [0.62, 0],
            [0.44, 0.48],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAlpha,
    renderMode: RenderMode.BillBoard,
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  const slamSparksPool = regPool(4, (a) => ({
    duration: 0.52,
    looping: false,
    worldSpace: true,
    shape: new HemisphereEmitter({ radius: 0.25, thickness: 0.5 }),
    startLife: new IntervalValue(0.24, 0.48),
    startSpeed: safeIntervalSpeed(3.4, 7.6),
    startSize: new IntervalValue(0.075, 0.14),
    startColor: new ConstantColor(q4(C_AMBER[0], C_AMBER[1], C_AMBER[2], 1)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(16), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new ApplyForce(q3(0, -1, 0), new ConstantValue(11.0)),
      new SpeedOverLife(curve(1.0, 0.62, 0.36, 0.22)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.18, 1.12, 1.04), 0],
            [q3(0.92, 0.84, 0.76), 0.45],
            [q3(0.48, 0.4, 0.36), 1],
          ],
          [
            [1, 0],
            [0.82, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.24, lengthFactor: 2.1 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // BOLT-POP: snappy fiery/arcane projectile detonation puff (tintable via opts.color)
  const boltPopFlashPool = regPool(5, (a) => ({
    duration: 0.3,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.26),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(0.95),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(C_EMBER[0], C_EMBER[1], C_EMBER[2], 1)),
    startTileIndex: new ConstantValue(Tile.GLOW_ORB),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SizeOverLife(curve(0.45, 1.28, 0.92, 0.1)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.16, 1.1, 1.02), 0],
            [q3(0.9, 0.82, 0.74), 0.45],
            [q3(0.48, 0.4, 0.36), 1],
          ],
          [
            [0.9, 0],
            [0.72, 0.38],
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

  const boltPopRingPool = regPool(5, (a) => ({
    duration: 0.34,
    looping: false,
    worldSpace: true,
    shape: new PointEmitter(),
    startLife: new ConstantValue(0.3),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(1.1),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(C_EMBER[0], C_EMBER[1], C_EMBER[2], 1)),
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new RotationOverLife(new ConstantValue(4.2)),
      new SizeOverLife(curve(0.25, 0.92, 1.28, 1.48)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.14, 1.08, 1.0), 0],
            [q3(0.88, 0.8, 0.72), 0.45],
            [q3(0.46, 0.38, 0.34), 1],
          ],
          [
            [0.88, 0],
            [0.68, 0.38],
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

  const boltPopSparksPool = regPool(5, (a) => ({
    duration: 0.42,
    looping: false,
    worldSpace: true,
    shape: new SphereEmitter({ radius: 0.08, thickness: 0.5 }),
    startLife: new IntervalValue(0.18, 0.38),
    startSpeed: safeIntervalSpeed(2.6, 6.2),
    startSize: new IntervalValue(0.065, 0.12),
    startColor: new ConstantColor(q4(C_EMBER[0], C_EMBER[1], C_EMBER[2], 1)),
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(12), cycle: 1, interval: 0.01, probability: 1 }],
    behaviors: [
      new SpeedOverLife(curve(1.0, 0.58, 0.34, 0.2)),
      new ColorOverLife(
        makeGradient(
          [
            [q3(1.18, 1.12, 1.04), 0],
            [q3(0.92, 0.84, 0.76), 0.45],
            [q3(0.48, 0.4, 0.36), 1],
          ],
          [
            [1, 0],
            [0.82, 0.5],
            [0, 1],
          ],
        ),
      ),
    ],
    material: a.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.22, lengthFactor: 2.0 },
    uTileCount: ATLAS_TILES_U,
    vTileCount: ATLAS_TILES_V,
  }));

  // =========================================================================
  // Active Entity Trackers (Zero-Alloc Epoch Diffing)
  // =========================================================================

  const activeRings = new Map<number | string, RingTrack>();
  const activeBolts = new Map<number | string, BoltTrack>();
  const activeClusters = new Map<number | string, ClusterTrack>();

  let ringEpoch = 0;
  let boltEpoch = 0;
  let clusterEpoch = 0;
  let combatClock = 0;

  const spawnSonicShatter = (pos: V3, radius: number): void => {
    const sc = clampScale(radius / 0.55, 1);
    sonicShatterRingPool.spawn(pos, undefined, sc);
    sonicShatterSparksPool.spawn(pos, undefined, sc);
  };

  const spawnClusterDetonation = (pos: V3): void => {
    clusterPopRingPool.spawn(pos, undefined, 1.0);
    clusterPopConfettiPool.spawn(pos, QUAT_UP, 1.0);
    clusterPopSparksPool.spawn(pos, undefined, 1.0);
    const star = weakStarPool.spawn(pos, undefined, 0.8);
    setStartTint(star, C_WHITE);
  };

  const acquireBoltVisuals = (
    mode: BoltVisualMode,
    pos: V3,
    quat: THREE.Quaternion,
    scale: number,
    radius: number,
  ): MoverHandle[] => {
    switch (mode) {
      case "ring":
        return [
          sonicRingMeshPool.acquire(pos, quat, scale),
          sonicRipplePool.acquire(pos, quat, scale),
          sonicRimSparksPool.acquire(pos, quat, radius),
          sonicTrailPool.acquire(pos, quat, 1),
        ];
      case "horn-peal":
        return [
          hornCorePool.acquire(pos, quat, scale),
          hornWavePool.acquire(pos, quat, scale),
          hornTrailPool.acquire(pos, quat, 1),
          hornSparksPool.acquire(pos, quat, scale),
        ];
      case "generic-orb":
        return [
          orbCorePool.acquire(pos, quat, scale),
          orbWispPool.acquire(pos, quat, scale),
          orbTrailPool.acquire(pos, quat, 1),
          orbSparksPool.acquire(pos, quat, scale),
        ];
      case "wake-fire":
        return [
          wakeFireTrailPool.acquire(pos, quat, 1),
          wakeFireSparksPool.acquire(pos, quat, scale),
        ];
      case "wake-arcane":
        return [
          wakeArcaneTrailPool.acquire(pos, quat, 1),
          wakeArcaneGlintPool.acquire(pos, quat, scale),
        ];
      case "wake-liquid":
        return [
          wakeLiquidTrailPool.acquire(pos, quat, 1),
          wakeLiquidDropsPool.acquire(pos, quat, scale),
        ];
      case "wake-debris":
        return [
          wakeDebrisTrailPool.acquire(pos, quat, 1),
          wakeDebrisMotesPool.acquire(pos, quat, scale),
        ];
    }
  };

  const releaseBoltMovers = (mode: BoltVisualMode, movers: readonly MoverHandle[]): void => {
    for (let m = 0; m < movers.length; m++) {
      if (mode === "ring" && m === 0) {
        expireSingleMover(movers[m]!, 0.08);
      } else {
        movers[m]!.release();
      }
    }
  };

  const resolveBoltVisual = (bolt: BoltSyncItem): { mode: BoltVisualMode; popColor: Rgb } => {
    if (bolt.kind === "ring") {
      return { mode: "ring", popColor: C_EMBER };
    }
    if (!bolt.hasCustomMesh) {
      if (bolt.kind === "horn-peal") {
        return { mode: "horn-peal", popColor: C_GOLD };
      }
      return { mode: "generic-orb", popColor: C_AMBER };
    }
    const theme = wakeThemeOf(bolt.kind);
    return {
      mode: `wake-${theme}` as BoltVisualMode,
      popColor: WAKE_POP_COLORS[theme],
    };
  };

  // ---------- Public Methods ----------

  const syncRings = (rings: readonly RingSyncItem[]): void => {
    ringEpoch++;
    for (let i = 0; i < rings.length; i++) {
      const ring = rings[i]!;
      const radius = Math.max(0.18, Number.isFinite(ring.radius) ? ring.radius : 0.45);
      const pulseScale = radius * (1 + 0.05 * Math.sin((ring.age + combatClock * 0.25) * 24));
      const quat = orientRing(ring.heading, ring.age);

      let track = activeRings.get(ring.id);
      if (!track) {
        track = {
          epoch: ringEpoch,
          mesh: sonicRingMeshPool.acquire(ring.pos, quat, pulseScale),
          ripple: sonicRipplePool.acquire(ring.pos, quat, pulseScale),
          sparks: sonicRimSparksPool.acquire(ring.pos, quat, radius),
          trail: sonicTrailPool.acquire(ring.pos, quat, 1),
          lastPos: [ring.pos[0], ring.pos[1], ring.pos[2]],
          lastRadius: radius,
          lastHeading: ring.heading,
        };
        activeRings.set(ring.id, track);
      } else {
        track.epoch = ringEpoch;
        track.mesh.move(ring.pos, quat, pulseScale);
        track.ripple.move(ring.pos, quat, pulseScale);
        track.sparks.move(ring.pos, quat, radius);
        track.trail.move(ring.pos, quat, 1);
        track.lastPos[0] = ring.pos[0];
        track.lastPos[1] = ring.pos[1];
        track.lastPos[2] = ring.pos[2];
        track.lastRadius = radius;
        track.lastHeading = ring.heading;
      }
    }

    for (const [id, track] of activeRings) {
      if (track.epoch !== ringEpoch) {
        expireSingleMover(track.mesh, 0.08);
        track.ripple.release();
        track.sparks.release();
        track.trail.release();
        _scratchPos[0] = track.lastPos[0];
        _scratchPos[1] = track.lastPos[1];
        _scratchPos[2] = track.lastPos[2];
        spawnSonicShatter(_scratchPos, track.lastRadius);
        activeRings.delete(id);
      }
    }
  };

  const syncBolts = (bolts: readonly BoltSyncItem[]): void => {
    boltEpoch++;
    for (let i = 0; i < bolts.length; i++) {
      const bolt = bolts[i]!;
      // CRITICAL GUARD: Static shootable goals (by < 0) are strictly ignored.
      if (bolt.by < 0) continue;

      const { mode, popColor } = resolveBoltVisual(bolt);
      const radius = Math.max(0.14, Number.isFinite(bolt.radius) ? bolt.radius : 0.28);
      const speedSq = bolt.vel[0] * bolt.vel[0] + bolt.vel[2] * bolt.vel[2];
      const existing = activeBolts.get(bolt.id);
      const heading = speedSq > 1e-6 ? Math.atan2(bolt.vel[0], bolt.vel[2]) : (existing?.lastHeading ?? 0);

      const quat =
        mode === "ring"
          ? orientRing(heading, bolt.age)
          : orientVelocity(bolt.vel, heading);
      const scale =
        mode === "ring"
          ? radius * (1 + 0.05 * Math.sin(bolt.age * 24))
          : mode === "horn-peal"
            ? Math.max(0.32, radius * 1.45) * (1 + 0.08 * Math.sin(bolt.age * 28))
            : mode === "generic-orb"
              ? Math.max(0.28, radius * 1.35)
              : Math.max(0.55, Math.min(1.6, radius * 2.1));

      if (!existing || existing.mode !== mode) {
        if (existing) {
          releaseBoltMovers(existing.mode, existing.movers);
        }
        const movers = acquireBoltVisuals(mode, bolt.pos, quat, scale, radius);
        activeBolts.set(bolt.id, {
          epoch: boltEpoch,
          mode,
          popColor,
          movers,
          lastPos: [bolt.pos[0], bolt.pos[1], bolt.pos[2]],
          lastRadius: radius,
          lastHeading: heading,
        });
      } else {
        existing.epoch = boltEpoch;
        for (let m = 0; m < existing.movers.length; m++) {
          // Trail mover uses scale 1 so WidthOverLength stays predictable in meters.
          const isTrail =
            (mode === "ring" && m === 3) ||
            (mode === "horn-peal" && m === 2) ||
            (mode === "generic-orb" && m === 2) ||
            (mode.startsWith("wake-") && m === 0);
          const moverScale = isTrail ? 1 : mode === "ring" && m === 2 ? radius : scale;
          existing.movers[m]!.move(bolt.pos, quat, moverScale);
        }
        existing.lastPos[0] = bolt.pos[0];
        existing.lastPos[1] = bolt.pos[1];
        existing.lastPos[2] = bolt.pos[2];
        existing.lastRadius = radius;
        existing.lastHeading = heading;
      }
    }

    for (const [id, track] of activeBolts) {
      if (track.epoch !== boltEpoch) {
        releaseBoltMovers(track.mode, track.movers);
        _scratchPos[0] = track.lastPos[0];
        _scratchPos[1] = track.lastPos[1];
        _scratchPos[2] = track.lastPos[2];
        if (track.mode === "ring") {
          spawnSonicShatter(_scratchPos, track.lastRadius);
        } else {
          const popScale = Math.max(0.55, Math.min(1.35, track.lastRadius * 2.1));
          burst(_scratchPos, "bolt-pop", { color: track.popColor, scale: popScale });
        }
        activeBolts.delete(id);
      }
    }
  };

  const syncClusters = (clusters: readonly ClusterSyncItem[]): void => {
    clusterEpoch++;
    for (let i = 0; i < clusters.length; i++) {
      const cluster = clusters[i]!;
      const pulse = 1 + 0.16 * Math.sin(cluster.age * 34);
      _quatA.setFromAxisAngle(Y_AXIS, cluster.age * 11);
      _quatB.setFromAxisAngle(Z_AXIS, cluster.age * 7.5);
      _quatA.multiply(_quatB);

      let track = activeClusters.get(cluster.id);
      if (!track) {
        track = {
          epoch: clusterEpoch,
          gear: clusterGearPool.acquire(cluster.pos, _quatA, pulse),
          core: clusterCorePool.acquire(cluster.pos, undefined, pulse),
          trail: clusterFuseTrailPool.acquire(cluster.pos, undefined, 1),
          sparks: clusterFuseSparksPool.acquire(cluster.pos, undefined, 1),
          lastPos: [cluster.pos[0], cluster.pos[1], cluster.pos[2]],
        };
        activeClusters.set(cluster.id, track);
      } else {
        track.epoch = clusterEpoch;
        track.gear.move(cluster.pos, _quatA, pulse);
        track.core.move(cluster.pos, undefined, pulse);
        track.trail.move(cluster.pos, undefined, 1);
        track.sparks.move(cluster.pos, undefined, 1);
        track.lastPos[0] = cluster.pos[0];
        track.lastPos[1] = cluster.pos[1];
        track.lastPos[2] = cluster.pos[2];
      }
    }

    for (const [id, track] of activeClusters) {
      if (track.epoch !== clusterEpoch) {
        expireSingleMover(track.gear, 0);
        track.core.release();
        track.trail.release();
        track.sparks.release();
        _scratchPos[0] = track.lastPos[0];
        _scratchPos[1] = track.lastPos[1];
        _scratchPos[2] = track.lastPos[2];
        spawnClusterDetonation(_scratchPos);
        activeClusters.delete(id);
      }
    }
  };

  const burst = (
    pos: V3,
    kind: ImpactBurstKind,
    opts?: { dir?: V3; color?: Rgb; scale?: number; count?: number },
  ): void => {
    const sc = clampScale(opts?.scale, 1);
    const hasDir =
      opts?.dir !== undefined &&
      opts.dir[0] * opts.dir[0] + opts.dir[1] * opts.dir[1] + opts.dir[2] * opts.dir[2] > 1e-8;
    const dirQuat = hasDir ? orientImpactDir(opts?.dir) : undefined;
    const tint = opts?.color ? liftedTint(opts.color) : null;

    switch (kind) {
      case "weak": {
        const star = weakStarPool.spawn(pos, undefined, sc);
        const ring = weakRingPool.spawn(pos, undefined, sc);
        const sparks = (hasDir ? weakSparksDirPool : weakSparksRadialPool).spawn(pos, dirQuat, sc);
        setStartTint(star, tint ?? C_WHITE);
        setStartTint(ring, tint ?? C_WHITE);
        setStartTint(sparks, tint ?? C_WHITE);
        setBurstCount(sparks, clampCount(opts?.count, 18));
        break;
      }
      case "hit": {
        const col = tint ?? C_AMBER;
        const flash = hitFlashPool.spawn(pos, undefined, sc);
        const sparks = (hasDir ? hitSparksDirPool : hitSparksRadialPool).spawn(pos, dirQuat, sc);
        setStartTint(flash, col);
        setStartTint(sparks, col);
        setBurstCount(sparks, clampCount(opts?.count, 10));
        break;
      }
      case "mirror": {
        const shards = mirrorShardsPool.spawn(pos, dirQuat, sc);
        const glint = mirrorGlintPool.spawn(pos, undefined, sc);
        const sparks = mirrorSparksPool.spawn(pos, dirQuat, sc);
        setStartTint(glint, tint ?? C_WHITE);
        setStartTint(sparks, tint ?? C_WHITE);
        setBurstCount(shards, clampCount(opts?.count ? Math.ceil(opts.count * 0.7) : undefined, 10));
        setBurstCount(sparks, clampCount(opts?.count, 12));
        break;
      }
      case "stone": {
        const coneQuat = dirQuat ?? QUAT_UP;
        const chips = stoneChipsPool.spawn(pos, coneQuat, sc);
        const dust = stoneDustPool.spawn(pos, undefined, sc);
        const sparks = stoneSparksPool.spawn(pos, coneQuat, sc);
        setStartTint(dust, opts?.color ?? C_SLATE);
        setBurstCount(chips, clampCount(opts?.count ? Math.ceil(opts.count * 0.75) : undefined, 8));
        setBurstCount(sparks, clampCount(opts?.count ? Math.ceil(opts.count * 0.5) : undefined, 6));
        break;
      }
      case "fall": {
        const embers = fallEmbersPool.spawn(pos, undefined, sc);
        const motes = fallMotesPool.spawn(pos, undefined, sc);
        const ring = fallRingPool.spawn(pos, undefined, sc);
        const smoke = fallSmokePool.spawn(pos, undefined, sc);
        setStartTint(embers, tint ?? C_WHITE);
        setStartTint(motes, tint ?? C_WHITE);
        setStartTint(ring, tint ?? C_WHITE);
        setStartTint(smoke, C_WHITE);
        setBurstCount(embers, clampCount(opts?.count, 26));
        setBurstCount(motes, clampCount(opts?.count ? Math.ceil(opts.count * 0.7) : undefined, 18));
        break;
      }
      case "slam": {
        const ring = slamRingPool.spawn(pos, undefined, sc);
        const dust = slamDustPool.spawn(pos, QUAT_UP, sc);
        const sparks = slamSparksPool.spawn(pos, QUAT_UP, sc);
        setStartTint(ring, tint ?? C_BRASS);
        setStartTint(dust, opts?.color ?? C_SLATE);
        setStartTint(sparks, tint ?? C_AMBER);
        setBurstCount(dust, 14);
        setBurstCount(sparks, clampCount(opts?.count, 16));
        break;
      }
      case "dust": {
        const ring = slamRingPool.spawn(pos, undefined, sc * 0.75);
        const dust = slamDustPool.spawn(pos, QUAT_UP, sc * 0.9);
        const sparks = slamSparksPool.spawn(pos, QUAT_UP, sc * 0.72);
        setStartTint(ring, tint ?? C_SILVER);
        setStartTint(dust, opts?.color ?? C_SLATE);
        setStartTint(sparks, tint ?? C_SLATE);
        setBurstCount(dust, clampCount(opts?.count, 12));
        setBurstCount(sparks, clampCount(opts?.count ? Math.ceil(opts.count * 0.6) : undefined, 8));
        break;
      }
      case "bolt-pop": {
        const col = tint ?? C_EMBER;
        const flash = boltPopFlashPool.spawn(pos, undefined, sc);
        const ring = boltPopRingPool.spawn(pos, undefined, sc);
        const sparks = boltPopSparksPool.spawn(pos, dirQuat, sc);
        setStartTint(flash, col);
        setStartTint(ring, col);
        setStartTint(sparks, col);
        setBurstCount(sparks, clampCount(opts?.count, 12));
        break;
      }
      case "needle-slam": {
        const sparks = needleSparksPool.spawn(pos, dirQuat ?? QUAT_UP, sc);
        const shock = needleShockPool.spawn(pos, undefined, sc);
        const dust = needleDustPool.spawn(pos, QUAT_UP, sc);
        setStartTint(sparks, tint ?? C_WHITE);
        setStartTint(shock, tint ?? C_WHITE);
        setBurstCount(sparks, clampCount(opts?.count, 22));
        setBurstCount(dust, 10);
        break;
      }
      case "boss-snap": {
        const flash = bossSnapFlashPool.spawn(pos, undefined, sc);
        const ring = bossSnapRingPool.spawn(pos, undefined, sc);
        const sparks = bossSnapSparksPool.spawn(pos, dirQuat, sc);
        const dust = needleDustPool.spawn(pos, QUAT_UP, sc * 1.1);
        setStartTint(flash, tint ?? C_WHITE);
        setStartTint(ring, tint ?? C_WHITE);
        setStartTint(sparks, tint ?? C_WHITE);
        setBurstCount(sparks, clampCount(opts?.count, 24));
        setBurstCount(dust, 8);
        break;
      }
    }
  };

  const bossTrail = (pos: V3, vel?: V3, scale = 1): void => {
    const sc = clampScale(scale, 1);
    let quat = QUAT_UP;
    if (vel) {
      const lenSq = vel[0] * vel[0] + vel[1] * vel[1] + vel[2] * vel[2];
      if (lenSq > 1e-6) {
        // Stream wisps opposite to motion direction so they trail organically behind the snare/hand.
        _scratchDir[0] = -vel[0];
        _scratchDir[1] = -vel[1] + 0.35 * Math.sqrt(lenSq);
        _scratchDir[2] = -vel[2];
        quat = orientAlong(ZERO_V3, _scratchDir, _quatDir);
      }
    }
    bossTrailWispPool.spawn(pos, quat, sc);
    bossTrailMotePool.spawn(pos, undefined, sc);
  };

  const update = (dt: number): void => {
    if (!Number.isFinite(dt) || dt <= 0) return;
    combatClock += Math.min(dt, 0.1);
  };

  const clear = (): void => {
    activeRings.clear();
    activeBolts.clear();
    activeClusters.clear();
    combatClock = 0;

    for (let i = 0; i < allMoverPools.length; i++) {
      allMoverPools[i]!.stopAll();
    }
    for (let i = 0; i < allSystemPools.length; i++) {
      allSystemPools[i]!.stopAll();
    }
  };

  return {
    syncRings,
    syncBolts,
    syncClusters,
    burst,
    bossTrail,
    update,
    clear,
    get active() {
      return {
        rings: activeRings.size,
        bolts: activeBolts.size,
        clusters: activeClusters.size,
      };
    },
  };
}
