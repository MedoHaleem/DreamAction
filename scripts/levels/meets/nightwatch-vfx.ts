import {
  ApplyForce,
  Bezier,
  CircleEmitter,
  ColorOverLife,
  ConeEmitter,
  ConstantColor,
  ConstantValue,
  EmitterMode,
  IntervalValue,
  Noise,
  PiecewiseBezier,
  RenderMode,
  RotationOverLife,
  SizeOverLife,
  SphereEmitter,
  type ParticleSystemParameters,
} from "three.quarks";
import type { V3 } from "../../../src/arena/banisher";
import { ATLAS_TILES_U, ATLAS_TILES_V, Tile, type VfxAtlas } from "../../arena/vfx/atlas";
import {
  makeGradient,
  orientAlong,
  q3,
  q4,
  safeIntervalSpeed,
  type QuarksStage,
  type SystemPool,
} from "../../arena/vfx/pool";

/**
 * Stage 3 Boss Cutscene `three.quarks` VFX suite (`nightwatch-vfx.ts`).
 *
 * Strictly obeys every `EFFECTS.md` hard rule:
 * - Mounted ONLY via the shared `QuarksStage` attached to `view.vfx` (never `view.scene`)
 * - Reuses `atlas.ts` shared materials (`matAdd`, `matAlpha`) so total GPU batches stay `<= 3` (combined <= 10!)
 * - Pure `quarks.core` math (`q3`, `q4`, `makeGradient`) — never `THREE.Vector*`
 * - `autoDestroy: false`, `softParticles: false`, no `maxParticle`, `StretchedBillBoard` speeds `>= 0.05`
 * - GRADE-safe linear colours (major channel `<= 1.15`, rich saturated minor channels -> zero white-cream clipping!)
 */

export interface NightwatchCutsceneVfx {
  /** Overhead iron sparks + falling moonlit dust burst when each wave of skywell shutters blasts open. */
  shatterBurst(at: V3): void;
  /** Blinding golden-amber explosion bursting out of the Watch-Lantern inside the boss's ribcage. */
  lanternIgnite(at: V3): void;
  /** Crimson-ember telekinetic spark burst flaring from a hovering shutter during the 3 puppet-string hoists. */
  shutterFlare(at: V3): void;
  /** Monstrous bellows roar shockwave ring + roaring gale of crimson-amber sparks aimed straight past the Banisher! */
  roarGale(from: V3, to: V3): void;
  /** Toggles gentle ambient moonlit dust motes drifting across the flooded shaft-well. */
  setAmbient(active: boolean): void;
  /** Clears all live particles immediately. */
  clear(): void;
}

// GRADE-safe linear colour stops (verified against GRADE: major <= 1.15, rich amber & crimson hue ratios!)
export const NIGHTWATCH_VFX_COLORS = {
  amberCore: q3(1.14, 0.38, 0.04),
  amberTail: q3(0.88, 0.18, 0.02),
  crimsonCore: q3(1.12, 0.18, 0.03),
  crimsonTail: q3(0.72, 0.06, 0.02),
  moonSilver: q3(0.46, 0.68, 1.08),
  dustSlate: q3(0.32, 0.42, 0.58),
} as const;

const uvParams = { uTileCount: ATLAS_TILES_U, vTileCount: ATLAS_TILES_V };

function makeShatterSparks(atlas: VfxAtlas): ParticleSystemParameters {
  return {
    duration: 1.4,
    looping: false,
    startLife: new IntervalValue(0.65, 1.35),
    startSpeed: safeIntervalSpeed(2.6, 7.8),
    startSize: new IntervalValue(0.08, 0.19),
    startColor: new ConstantColor(q4(1.08, 0.42, 0.08, 1)),
    worldSpace: true,
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(44), cycle: 1, interval: 0.01, probability: 1 }],
    shape: new SphereEmitter({ radius: 2.2, thickness: 0.8 }),
    material: atlas.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.24, lengthFactor: 1.4 },
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    ...uvParams,
    behaviors: [
      new ApplyForce(q3(0, -6.5, 0), new ConstantValue(1)),
      new ColorOverLife(
        makeGradient(
          [[NIGHTWATCH_VFX_COLORS.amberCore, 0], [NIGHTWATCH_VFX_COLORS.crimsonCore, 0.55], [NIGHTWATCH_VFX_COLORS.crimsonTail, 1]],
          [[0.95, 0], [0.75, 0.65], [0, 1]],
        ),
      ),
      new SizeOverLife(new PiecewiseBezier([[new Bezier(1, 0.85, 0.45, 0.05), 0]])),
    ],
  };
}

function makeShatterDust(atlas: VfxAtlas): ParticleSystemParameters {
  return {
    duration: 2.2,
    looping: false,
    startLife: new IntervalValue(1.1, 2.0),
    startSpeed: new IntervalValue(0.6, 2.2),
    startSize: new IntervalValue(0.65, 1.55),
    startRotation: new IntervalValue(0, Math.PI * 2),
    startColor: new ConstantColor(q4(0.36, 0.48, 0.68, 0.42)),
    worldSpace: true,
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(22), cycle: 1, interval: 0.01, probability: 1 }],
    shape: new SphereEmitter({ radius: 2.8, thickness: 1.0 }),
    material: atlas.matAlpha,
    renderMode: RenderMode.BillBoard,
    startTileIndex: new ConstantValue(Tile.SMOKE_DAB),
    ...uvParams,
    behaviors: [
      new ApplyForce(q3(0, -1.4, 0), new ConstantValue(1)),
      new RotationOverLife(new IntervalValue(-0.9, 0.9)),
      new ColorOverLife(
        makeGradient(
          [[NIGHTWATCH_VFX_COLORS.moonSilver, 0], [NIGHTWATCH_VFX_COLORS.dustSlate, 1]],
          [[0, 0], [0.42, 0.18], [0, 1]],
        ),
      ),
      new SizeOverLife(new PiecewiseBezier([[new Bezier(0.6, 1.0, 1.35, 1.65), 0]])),
    ],
  };
}

function makeLanternBurst(atlas: VfxAtlas): ParticleSystemParameters {
  return {
    duration: 1.3,
    looping: false,
    startLife: new IntervalValue(0.45, 1.15),
    startSpeed: safeIntervalSpeed(1.8, 6.2),
    startSize: new IntervalValue(0.14, 0.34),
    startColor: new ConstantColor(q4(1.14, 0.44, 0.06, 1)),
    worldSpace: true,
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(52), cycle: 1, interval: 0.01, probability: 1 }],
    shape: new SphereEmitter({ radius: 0.32, thickness: 0.9 }),
    material: atlas.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.22, lengthFactor: 1.35 },
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    ...uvParams,
    behaviors: [
      new ApplyForce(q3(0, 1.2, 0), new ConstantValue(1)),
      new ColorOverLife(
        makeGradient(
          [[NIGHTWATCH_VFX_COLORS.amberCore, 0], [NIGHTWATCH_VFX_COLORS.amberTail, 0.65], [NIGHTWATCH_VFX_COLORS.crimsonTail, 1]],
          [[1.0, 0], [0.7, 0.6], [0, 1]],
        ),
      ),
      new SizeOverLife(new PiecewiseBezier([[new Bezier(1.0, 0.9, 0.4, 0.05), 0]])),
    ],
  };
}

function makeLanternFlare(atlas: VfxAtlas): ParticleSystemParameters {
  return {
    duration: 0.75,
    looping: false,
    startLife: new IntervalValue(0.45, 0.68),
    startSpeed: new ConstantValue(0.05),
    startSize: new IntervalValue(1.4, 2.2),
    startRotation: new IntervalValue(0, Math.PI),
    startColor: new ConstantColor(q4(1.14, 0.42, 0.05, 1)),
    worldSpace: true,
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(4), cycle: 1, interval: 0.01, probability: 1 }],
    shape: new SphereEmitter({ radius: 0.08, thickness: 1 }),
    material: atlas.matAdd,
    renderMode: RenderMode.BillBoard,
    startTileIndex: new ConstantValue(Tile.STAR_4),
    ...uvParams,
    behaviors: [
      new RotationOverLife(new IntervalValue(-0.6, 0.6)),
      new ColorOverLife(
        makeGradient(
          [[NIGHTWATCH_VFX_COLORS.amberCore, 0], [NIGHTWATCH_VFX_COLORS.crimsonCore, 0.7], [NIGHTWATCH_VFX_COLORS.crimsonTail, 1]],
          [[0.95, 0], [0.65, 0.35], [0, 1]],
        ),
      ),
      new SizeOverLife(new PiecewiseBezier([[new Bezier(0.35, 1.35, 1.15, 0.25), 0]])),
    ],
  };
}

function makeRoarGale(atlas: VfxAtlas): ParticleSystemParameters {
  return {
    duration: 1.6,
    looping: false,
    startLife: new IntervalValue(0.65, 1.35),
    startSpeed: safeIntervalSpeed(8.5, 16.5),
    startSize: new IntervalValue(0.11, 0.28),
    startColor: new ConstantColor(q4(1.12, 0.24, 0.04, 1)),
    worldSpace: true,
    emissionOverTime: new ConstantValue(68),
    emissionBursts: [{ time: 0, count: new ConstantValue(48), cycle: 1, interval: 0.01, probability: 1 }],
    shape: new ConeEmitter({ radius: 0.85, angle: 0.42, thickness: 0.75, mode: EmitterMode.Random }),
    material: atlas.matAdd,
    renderMode: RenderMode.StretchedBillBoard,
    rendererEmitterSettings: { speedFactor: 0.26, lengthFactor: 1.6 },
    startTileIndex: new ConstantValue(Tile.SPARK_STREAK),
    ...uvParams,
    behaviors: [
      new Noise(new ConstantValue(1.4), new ConstantValue(1.2)),
      new ColorOverLife(
        makeGradient(
          [[NIGHTWATCH_VFX_COLORS.amberCore, 0], [NIGHTWATCH_VFX_COLORS.crimsonCore, 0.45], [NIGHTWATCH_VFX_COLORS.crimsonTail, 1]],
          [[0.95, 0], [0.75, 0.62], [0, 1]],
        ),
      ),
      new SizeOverLife(new PiecewiseBezier([[new Bezier(0.8, 1.15, 0.65, 0.08), 0]])),
    ],
  };
}

function makeRoarShockRing(atlas: VfxAtlas): ParticleSystemParameters {
  return {
    duration: 0.9,
    looping: false,
    startLife: new ConstantValue(0.75),
    startSpeed: new ConstantValue(0.05),
    startSize: new ConstantValue(1.4),
    startColor: new ConstantColor(q4(1.06, 0.20, 0.04, 0.55)),
    worldSpace: true,
    emissionOverTime: new ConstantValue(0),
    emissionBursts: [{ time: 0, count: new ConstantValue(2), cycle: 1, interval: 0.16, probability: 1 }],
    shape: new SphereEmitter({ radius: 0.05, thickness: 1 }),
    material: atlas.matAdd,
    renderMode: RenderMode.BillBoard,
    startTileIndex: new ConstantValue(Tile.SHOCK_RING),
    ...uvParams,
    behaviors: [
      new ColorOverLife(
        makeGradient(
          [[NIGHTWATCH_VFX_COLORS.amberCore, 0], [NIGHTWATCH_VFX_COLORS.crimsonCore, 0.55], [NIGHTWATCH_VFX_COLORS.crimsonTail, 1]],
          [[0.46, 0], [0.28, 0.45], [0, 1]],
        ),
      ),
      new SizeOverLife(new PiecewiseBezier([[new Bezier(0.8, 3.8, 7.2, 10.2), 0]])),
    ],
  };
}

function makeAmbientAsh(atlas: VfxAtlas): ParticleSystemParameters {
  return {
    duration: 4.0,
    looping: true,
    startLife: new IntervalValue(2.5, 4.5),
    startSpeed: new IntervalValue(0.18, 0.55),
    startSize: new IntervalValue(0.05, 0.13),
    startColor: new ConstantColor(q4(0.48, 0.68, 1.08, 0.55)),
    worldSpace: true,
    emissionOverTime: new ConstantValue(26),
    shape: new CircleEmitter({ radius: 11.5, thickness: 0.95, arc: Math.PI * 2 }),
    material: atlas.matAdd,
    renderMode: RenderMode.BillBoard,
    startTileIndex: new ConstantValue(Tile.STARLIGHT_MOTE),
    ...uvParams,
    behaviors: [
      new ApplyForce(q3(0, -0.35, 0), new ConstantValue(1)),
      new Noise(new ConstantValue(0.5), new ConstantValue(0.65)),
      new ColorOverLife(
        makeGradient(
          [[NIGHTWATCH_VFX_COLORS.moonSilver, 0], [NIGHTWATCH_VFX_COLORS.dustSlate, 1]],
          [[0, 0], [0.65, 0.25], [0.55, 0.78], [0, 1]],
        ),
      ),
    ],
  };
}

export function createNightwatchCutsceneVfx(stage: QuarksStage): NightwatchCutsceneVfx {
  const shatterSparks: SystemPool = stage.createPool(3, makeShatterSparks);
  const shatterDust: SystemPool = stage.createPool(3, makeShatterDust);
  const lanternBurst: SystemPool = stage.createPool(2, makeLanternBurst);
  const lanternFlare: SystemPool = stage.createPool(2, makeLanternFlare);
  const shutterBurst: SystemPool = stage.createPool(4, makeLanternBurst);
  const roarGalePool: SystemPool = stage.createPool(2, makeRoarGale);
  const roarRingPool: SystemPool = stage.createPool(2, makeRoarShockRing);

  const ambient = stage.register(makeAmbientAsh(stage.atlas));
  ambient.emitter.position.set(0, 7.2, -1.5);
  ambient.emitter.rotation.set(Math.PI / 2, 0, 0);

  let ambientOn = false;

  return {
    shatterBurst(at) {
      shatterSparks.spawn(at);
      shatterDust.spawn(at);
    },
    lanternIgnite(at) {
      lanternBurst.spawn(at);
      lanternFlare.spawn(at);
    },
    shutterFlare(at) {
      shutterBurst.spawn(at, undefined, 0.85);
    },
    roarGale(from, to) {
      roarGalePool.spawn(from, orientAlong(from, to));
      // Emit shockwave ring cleanly deep behind the boss chest (z + 2.4 m) so the roaring skull & eyes stay 100% unobstructed!
      roarRingPool.spawn([from[0], from[1] - 0.65, from[2] + 2.45]);
    },
    setAmbient(active) {
      if (active === ambientOn) return;
      ambientOn = active;
      if (active) ambient.play();
      else ambient.endEmit();
    },
    clear() {
      shatterSparks.stopAll();
      shatterDust.stopAll();
      lanternBurst.stopAll();
      lanternFlare.stopAll();
      shutterBurst.stopAll();
      roarGalePool.stopAll();
      roarRingPool.stopAll();
      ambientOn = false;
      ambient.stop();
    },
  };
}
