import * as THREE from "three";
import {
  BatchedRenderer,
  ConstantValue,
  Gradient,
  IntervalValue,
  ParticleSystem,
  Quaternion as QQuat,
  RenderMode,
  Vector3 as QVec3,
  Vector4 as QVec4,
  type ParticleSystemParameters,
} from "three.quarks";
import type { V3 } from "../../../src/arena/banisher";
import { createVfxAtlas, type VfxAtlas } from "./atlas";

/**
 * High-performance `three.quarks` pooling stage & strict TS7 math/gradient helpers.
 *
 * Enforces every verified `three.quarks@0.18.0` + `three@0.188.0` invariant:
 * - Isolated `quarks.core` math classes (`QVec3`, `QVec4`, `QQuat`)
 * - Never passes `maxParticle`
 * - Always attaches `ps.emitter` to `vfxScene` BEFORE `batchRenderer.addSystem(ps)` and `update(dt)`
 * - Always forces `softParticles: false` and `autoDestroy: false`
 * - Clamps `StretchedBillBoard` start speeds >= `SAFE_MIN_SPEED` (0.05) to eliminate view-velocity NaNs
 * - Resets `emissionState.previousWorldPos` & `travelDistance` on pool reuse to prevent distance-emission spikes
 * - Flushes batch buffers immediately on `clear()` and tears down every system, batch, cloned material, and atlas on `dispose()`
 */

export { QQuat, QVec3, QVec4 };

/** Minimum safe particle speed for `RenderMode.StretchedBillBoard` to prevent `0/0` NaN in `stretched_bb_particle_vert`. */
export const SAFE_MIN_SPEED = 0.05;

const MAX_DT = 0.1;
const LOCAL_Z = new THREE.Vector3(0, 0, 1);
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();

/** Clamps a scalar speed to `>= SAFE_MIN_SPEED` (0.05) for NaN-free `StretchedBillBoard` rendering. */
export function safeSpeed(speed: number): number {
  return !Number.isFinite(speed) || speed < SAFE_MIN_SPEED ? SAFE_MIN_SPEED : speed;
}

/** Creates a `ConstantValue` speed generator guaranteed `>= SAFE_MIN_SPEED`. */
export function safeConstantSpeed(speed: number): ConstantValue {
  return new ConstantValue(safeSpeed(speed));
}

/** Creates an `IntervalValue` speed generator with both bounds guaranteed `>= SAFE_MIN_SPEED`. */
export function safeIntervalSpeed(min: number, max: number): IntervalValue {
  const lo = safeSpeed(min);
  const hi = Math.max(lo, safeSpeed(max));
  return new IntervalValue(lo, hi);
}

/** Constructs a `quarks.core` `Vector3` (`QVec3`). */
export function q3(x: number, y: number, z: number): QVec3 {
  return new QVec3(x, y, z);
}

/** Constructs a `quarks.core` `Vector4` (`QVec4`). */
export function q4(r: number, g: number, b: number, a = 1): QVec4 {
  return new QVec4(r, g, b, a);
}

/** Scales a linear `[r, g, b]` color (e.g. from `hex()`) into a linear HDR `QVec3` for `Gradient` color stops. */
export function hdr3(rgb: readonly [number, number, number], intensity = 1): QVec3 {
  return new QVec3(rgb[0] * intensity, rgb[1] * intensity, rgb[2] * intensity);
}

/** Scales a linear `[r, g, b]` color (e.g. from `hex()`) into a linear HDR `QVec4` for `ConstantColor` / `ColorRange`. */
export function hdr4(rgb: readonly [number, number, number], intensity = 1, alpha = 1): QVec4 {
  return new QVec4(rgb[0] * intensity, rgb[1] * intensity, rgb[2] * intensity, alpha);
}

export type GradientColorStop = readonly [QVec3 | readonly [number, number, number], number];
export type GradientAlphaStop = readonly [number, number];

/** Builds a type-safe `three.quarks` `Gradient` from HDR `QVec3` (or `[r, g, b]`) color stops and alpha stops. */
export function makeGradient(
  colorStops: readonly GradientColorStop[],
  alphaStops: readonly GradientAlphaStop[],
): Gradient {
  const colors: Array<[QVec3, number]> = colorStops.map(([c, t]) => [
    c instanceof QVec3 ? c : new QVec3(c[0], c[1], c[2]),
    t,
  ]);
  const alphas: Array<[number, number]> = alphaStops.map(([a, t]) => [a, t]);
  return new Gradient(colors, alphas);
}

/**
 * Orients local `+Z` along `from -> to`.
 * Reuses a module-level scratch quaternion when `out` is omitted (zero per-call allocation).
 */
export function orientAlong(from: V3, to: V3, out: THREE.Quaternion = _quat): THREE.Quaternion {
  _dir.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const lenSq = _dir.lengthSq();
  if (lenSq < 1e-12) {
    return out.identity();
  }
  _dir.multiplyScalar(1 / Math.sqrt(lenSq));
  return out.setFromUnitVectors(LOCAL_Z, _dir);
}

export interface SystemPool {
  readonly size: number;
  readonly systems: readonly ParticleSystem[];
  /** Grabs the next idle (or oldest LRU) system, places it at `pos`/`quat`/`scale`, and restarts emission. */
  spawn(pos: V3, quat?: THREE.Quaternion, scale?: number): ParticleSystem;
  /** Orients local `+Z` along `from -> to` (reuses scratch quaternion — zero allocation). */
  orientAlong(from: V3, to: V3): THREE.Quaternion;
  /** Stops all systems in this pool and empties their live particles immediately. */
  stopAll(): void;
}

export interface MoverHandle {
  readonly system: ParticleSystem;
  readonly active: boolean;
  /** Moves the active emitter to `pos` (and optional `quat`/`scale`) while the projectile is flying. */
  move(pos: V3, quat?: THREE.Quaternion, scale?: number): void;
  /** Stops new emission (`endEmit()`) so trails & wakes fade out naturally before automatic pool recycling. */
  release(): void;
}

export interface MoverPool {
  readonly size: number;
  readonly systems: readonly ParticleSystem[];
  /** Acquires an idle (or LRU) continuous emitter at `pos`, starting emission immediately. */
  acquire(pos: V3, quat?: THREE.Quaternion, scale?: number): MoverHandle;
  /** Orients local `+Z` along `from -> to` (reuses scratch quaternion — zero allocation). */
  orientAlong(from: V3, to: V3): THREE.Quaternion;
  /** Stops all movers in this pool and clears live particles immediately. */
  stopAll(): void;
}

export interface QuarksStats {
  readonly systems: number;
  readonly particles: number;
  readonly batches: number;
}

export interface QuarksStage {
  readonly atlas: VfxAtlas;
  readonly scene: THREE.Scene;
  readonly batchRenderer: BatchedRenderer;
  /** Registers a `ParticleSystem` (`autoDestroy: false`, `softParticles: false`), attaches its emitter to `scene`, and parks it stopped. */
  register(params: ParticleSystemParameters): ParticleSystem;
  /** Pre-allocates a ring-buffer pool of `size` burst `ParticleSystem`s. */
  createPool(size: number, factory: (atlas: VfxAtlas) => ParticleSystemParameters): SystemPool;
  /** Pre-allocates a pool of `size` continuous moving emitters (`worldSpace: true`, `looping: true`) with natural `endEmit()` fadeout. */
  createMoverPool(size: number, factory: (atlas: VfxAtlas) => ParticleSystemParameters): MoverPool;
  /** Clamps `dt <= 0.1`, steps `batchRenderer.update(dt)`, and auto-recycles finished fading movers. */
  update(dt: number): void;
  /** Stops every registered system, zeroes live particles, and flushes GPU batch counts to 0 immediately. */
  clear(): void;
  /** Full leak-free teardown of all systems, emitters, GPU batches, cloned batch materials, `batchRenderer`, and `atlas`. */
  dispose(): void;
  /** Observable runtime counters for registered systems, live particles, and draw-call batches. */
  readonly stats: QuarksStats;
}

// ---------- Internal Helpers ----------

function sanitizeParameters(params: ParticleSystemParameters): ParticleSystemParameters {
  const safe: ParticleSystemParameters = {
    ...params,
    autoDestroy: false,
    softParticles: false,
  };

  if (safe.renderMode === RenderMode.StretchedBillBoard) {
    if (safe.startSpeed === undefined) {
      safe.startSpeed = new ConstantValue(SAFE_MIN_SPEED);
    } else if (safe.startSpeed instanceof ConstantValue && safe.startSpeed.value < SAFE_MIN_SPEED) {
      safe.startSpeed = new ConstantValue(SAFE_MIN_SPEED);
    } else if (safe.startSpeed instanceof IntervalValue && (safe.startSpeed.a < SAFE_MIN_SPEED || safe.startSpeed.b < SAFE_MIN_SPEED)) {
      const a = safeSpeed(safe.startSpeed.a);
      const b = Math.max(a, safeSpeed(safe.startSpeed.b));
      safe.startSpeed = new IntervalValue(a, b);
    }
  }

  return safe;
}

function resetSystemState(ps: ParticleSystem): void {
  ps.stop();
  ps.emissionState.travelDistance = 0;
  ps.emissionState.previousWorldPos = undefined;
  for (let i = 0; i < ps.particles.length; i++) {
    ps.particles[i].reset();
  }
}

function placeEmitter(ps: ParticleSystem, pos: V3, quat?: THREE.Quaternion, scale?: number): void {
  ps.emitter.position.set(pos[0], pos[1], pos[2]);
  if (quat !== undefined) {
    ps.emitter.quaternion.copy(quat);
  } else {
    ps.emitter.quaternion.identity();
  }
  if (scale !== undefined) {
    ps.emitter.scale.setScalar(scale);
  } else {
    ps.emitter.scale.set(1, 1, 1);
  }
  ps.emitter.updateMatrixWorld(true);
}

function isBurstIdle(ps: ParticleSystem): boolean {
  if (ps.particleNum > 0) return false;
  if (ps.paused) return true;
  return !ps.looping && ps.emissionState.time >= ps.duration;
}

function disposeMaterial(mat: THREE.Material | THREE.Material[] | null | undefined): void {
  if (!mat) return;
  if (Array.isArray(mat)) {
    for (const m of mat) m.dispose();
  } else {
    mat.dispose();
  }
}

type MoverState = "idle" | "active" | "fading";

interface MoverSlot {
  readonly ps: ParticleSystem;
  state: MoverState;
  generation: number;
  stamp: number;
}

/**
 * Creates a self-contained `three.quarks` VFX stage mounted on an isolated `vfxScene` (such as `view.vfx`).
 * Never pass `view.scene` here — `view.scene` is MRT-only and disables `matrixWorldAutoUpdate`.
 */
export function createQuarksStage(vfxScene: THREE.Scene): QuarksStage {
  const atlas = createVfxAtlas();
  const batchRenderer = new BatchedRenderer();
  vfxScene.add(batchRenderer);

  const registered: ParticleSystem[] = [];
  const resetHooks: Array<() => void> = [];
  const moverSlotGroups: MoverSlot[][] = [];
  let disposed = false;

  const flushBatches = (): void => {
    for (let i = 0; i < batchRenderer.batches.length; i++) {
      batchRenderer.batches[i].update();
    }
  };

  const register = (params: ParticleSystemParameters): ParticleSystem => {
    const ps = new ParticleSystem(sanitizeParameters(params));
    // Gotcha #3: emitter MUST have a Scene ancestor BEFORE addSystem / update.
    vfxScene.add(ps.emitter);
    ps.emitter.updateMatrixWorld(true);
    batchRenderer.addSystem(ps);
    resetSystemState(ps);
    registered.push(ps);
    return ps;
  };

  const createPool = (size: number, factory: (a: VfxAtlas) => ParticleSystemParameters): SystemPool => {
    const count = Math.max(1, Math.floor(size));
    const systems: ParticleSystem[] = [];
    const stamps = new Int32Array(count);
    let cursor = 0;
    let tick = 0;

    for (let i = 0; i < count; i++) {
      systems.push(register(factory(atlas)));
    }

    const resetPool = (): void => {
      cursor = 0;
      tick = 0;
      stamps.fill(0);
      for (let i = 0; i < systems.length; i++) {
        resetSystemState(systems[i]);
      }
    };
    resetHooks.push(resetPool);

    return {
      size: count,
      systems,
      spawn(pos, quat, scale) {
        if (disposed) return systems[0];

        // 1. Prefer the next idle slot in ring order.
        let chosen = -1;
        for (let step = 0; step < count; step++) {
          const idx = (cursor + step) % count;
          if (isBurstIdle(systems[idx])) {
            chosen = idx;
            break;
          }
        }

        // 2. If saturated, recycle the oldest active slot (LRU).
        if (chosen < 0) {
          chosen = 0;
          let oldest = stamps[0];
          for (let i = 1; i < count; i++) {
            if (stamps[i] < oldest) {
              oldest = stamps[i];
              chosen = i;
            }
          }
        }

        const ps = systems[chosen];
        stamps[chosen] = ++tick;
        cursor = (chosen + 1) % count;

        ps.emissionState.travelDistance = 0;
        ps.emissionState.previousWorldPos = undefined;
        placeEmitter(ps, pos, quat, scale);
        ps.restart();
        ps.play();
        return ps;
      },
      orientAlong(from, to) {
        return orientAlong(from, to);
      },
      stopAll() {
        resetPool();
        if (!disposed) flushBatches();
      },
    };
  };

  const createMoverPool = (size: number, factory: (a: VfxAtlas) => ParticleSystemParameters): MoverPool => {
    const count = Math.max(1, Math.floor(size));
    const slots: MoverSlot[] = [];
    const systems: ParticleSystem[] = [];
    let tick = 0;

    for (let i = 0; i < count; i++) {
      const raw = factory(atlas);
      const ps = register({
        ...raw,
        worldSpace: raw.worldSpace ?? true,
        looping: raw.looping ?? true,
        autoDestroy: false,
      });
      systems.push(ps);
      slots.push({ ps, state: "idle", generation: 0, stamp: 0 });
    }
    moverSlotGroups.push(slots);

    const resetMovers = (): void => {
      tick = 0;
      for (let i = 0; i < slots.length; i++) {
        const slot = slots[i];
        slot.state = "idle";
        slot.generation++;
        slot.stamp = 0;
        resetSystemState(slot.ps);
      }
    };
    resetHooks.push(resetMovers);

    return {
      size: count,
      systems,
      acquire(pos, quat, scale) {
        if (disposed) {
          return {
            system: slots[0].ps,
            get active() {
              return false;
            },
            move() {},
            release() {},
          };
        }

        // 1. Prefer an idle slot.
        let chosen = slots.findIndex((s) => s.state === "idle");

        // 2. Next prefer a fading slot with fewest remaining particles (oldest on tie).
        if (chosen < 0) {
          let bestParticles = Infinity;
          let bestStamp = Infinity;
          for (let i = 0; i < slots.length; i++) {
            const s = slots[i];
            if (s.state === "fading") {
              if (s.ps.particleNum < bestParticles || (s.ps.particleNum === bestParticles && s.stamp < bestStamp)) {
                bestParticles = s.ps.particleNum;
                bestStamp = s.stamp;
                chosen = i;
              }
            }
          }
        }

        // 3. Final fallback: evict the oldest active slot (LRU).
        if (chosen < 0) {
          chosen = 0;
          let oldest = slots[0].stamp;
          for (let i = 1; i < slots.length; i++) {
            if (slots[i].stamp < oldest) {
              oldest = slots[i].stamp;
              chosen = i;
            }
          }
        }

        const slot = slots[chosen];
        slot.state = "active";
        slot.generation++;
        slot.stamp = ++tick;
        const gen = slot.generation;
        const ps = slot.ps;

        resetSystemState(ps);
        placeEmitter(ps, pos, quat, scale);
        ps.restart();
        ps.play();

        return {
          system: ps,
          get active() {
            return !disposed && slot.state === "active" && slot.generation === gen;
          },
          move(nextPos, nextQuat, nextScale) {
            if (disposed || slot.state !== "active" || slot.generation !== gen) return;
            ps.emitter.position.set(nextPos[0], nextPos[1], nextPos[2]);
            if (nextQuat !== undefined) {
              ps.emitter.quaternion.copy(nextQuat);
            }
            if (nextScale !== undefined) {
              ps.emitter.scale.setScalar(nextScale);
            }
            ps.emitter.updateMatrixWorld(true);
          },
          release() {
            if (disposed || slot.state !== "active" || slot.generation !== gen) return;
            slot.state = "fading";
            slot.generation++;
            ps.endEmit();

            // For followLocalOrigin Trails, mark active ribbon heads past life so TrailParticle.update()
            // naturally reels in & fades the ribbon tail frame-by-frame instead of sitting pinned at impact.
            if (ps.renderMode === RenderMode.Trail) {
              const trailSettings = ps.rendererEmitterSettings as { followLocalOrigin?: boolean };
              if (trailSettings.followLocalOrigin) {
                for (let i = 0; i < ps.particleNum; i++) {
                  const p = ps.particles[i];
                  if (p.age <= p.life) {
                    p.age = p.life + 1e-4;
                  }
                }
              }
            }

            if (ps.particleNum === 0) {
              slot.state = "idle";
              resetSystemState(ps);
            }
          },
        };
      },
      orientAlong(from, to) {
        return orientAlong(from, to);
      },
      stopAll() {
        resetMovers();
        if (!disposed) flushBatches();
      },
    };
  };

  const update = (dt: number): void => {
    if (disposed || !Number.isFinite(dt) || dt <= 0) return;
    const step = Math.min(dt, MAX_DT);
    batchRenderer.update(step);

    // Recycle any fading movers whose particles/trails have fully dissipated.
    for (let g = 0; g < moverSlotGroups.length; g++) {
      const group = moverSlotGroups[g];
      for (let i = 0; i < group.length; i++) {
        const slot = group[i];
        if (slot.state === "fading" && slot.ps.particleNum === 0) {
          slot.state = "idle";
          resetSystemState(slot.ps);
        }
      }
    }
  };

  const clear = (): void => {
    if (disposed) return;
    for (let i = 0; i < resetHooks.length; i++) {
      resetHooks[i]();
    }
    for (let i = 0; i < registered.length; i++) {
      resetSystemState(registered[i]);
    }
    flushBatches();
  };

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;

    for (let i = 0; i < registered.length; i++) {
      const ps = registered[i];
      ps.stop();
      ps.dispose();
      if (ps.emitter.parent) {
        ps.emitter.parent.remove(ps.emitter);
      }
    }
    registered.length = 0;
    resetHooks.length = 0;
    moverSlotGroups.length = 0;

    // Gotcha #6: BatchedRenderer has no dispose(); tear down every VFXBatch, geometry, ShaderMaterial & cloned material.
    const batches = [...batchRenderer.batches];
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      batch.dispose();
      disposeMaterial(batch.material);
      disposeMaterial(batch.settings.material);
      batchRenderer.remove(batch);
    }
    batchRenderer.batches.length = 0;
    batchRenderer.systemToBatchIndex.clear();
    vfxScene.remove(batchRenderer);

    atlas.dispose();
  };

  return {
    atlas,
    scene: vfxScene,
    batchRenderer,
    register,
    createPool,
    createMoverPool,
    update,
    clear,
    dispose,
    get stats(): QuarksStats {
      let particles = 0;
      for (let i = 0; i < registered.length; i++) {
        particles += registered[i].particleNum;
      }
      return {
        systems: registered.length,
        particles,
        batches: batchRenderer.batches.length,
      };
    },
  };
}
