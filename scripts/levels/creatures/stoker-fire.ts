import {
  ApplyForce, AxisAngleGenerator, Bezier, ColorOverLife, ConstantColor, ConstantValue, IntervalValue, Noise, PiecewiseBezier, PointEmitter, RenderMode, RotationOverLife, SizeOverLife, SpeedOverLife,
} from "three.quarks";
import type * as THREE from "three";
import type { V3 } from "../../../src/arena/banisher";
import { ATLAS_TILES_U, ATLAS_TILES_V, Tile } from "../../arena/vfx/atlas";
import { type GradientAlphaStop, type GradientColorStop, makeGradient, type MoverPool, q3, q4, type QuarksStage } from "../../arena/vfx/pool";
import { createSpray, type Spray, type SprayLook } from "../../arena/vfx/spray";
import type { Kit } from "../things";

/**
 * What the Stoker burns, blows off and leaves in the air, in both of its forms: `three.quarks` on the stage of the page.
 * Every look is one system in a batch that the weapons already draw, so that a fight with it costs no draw call more.
 * Flames cover what is behind them: light that is only added turns pink over the violet of the night. Only the heat in them is added.
 */

/** Linear colours for the picture's own grading, which turns every channel above about 1.1 pale: orange stays orange only below it. */
export const FIRE_COLORS = {
  core: [1.12, 0.5, 0.08],
  hot: [1.1, 0.3, 0.035],
  ember: [1.0, 0.14, 0.025],
  dying: [0.42, 0.035, 0.02],
  steam: [0.6, 0.68, 0.8],
  haze: [0.3, 0.33, 0.46],
  smoke: [0.085, 0.09, 0.16],
  soot: [0.03, 0.03, 0.06],
} as const satisfies Record<string, V3>;
const C = FIRE_COLORS;

export interface StokerFire {
  /** A tongue of flame that stands up and rises. */
  flame: Spray;
  /** Fire that is driven, for streams and jets: tongues that point back to where they come from. */
  jet: Spray;
  /** Pale heat, soft at its rim. */
  core: Spray;
  /** Sparks, drawn out along their way; they fall. */
  spark: Spray;
  steam: Spray;
  smoke: Spray;
  /** A ring that lies flat and runs outwards to `size` metres across. */
  blast: Spray;
  /** What an edge of iron leaves in the air. */
  ribbons: MoverPool;
}

const curve = (a: number, b: number, c: number, d: number): PiecewiseBezier => new PiecewiseBezier([[new Bezier(a, b, c, d), 0]]);
const fades = (colors: readonly GradientColorStop[], alphas: readonly GradientAlphaStop[]): ColorOverLife => new ColorOverLife(makeGradient(colors, alphas));
const tile = (which: number): Pick<SprayLook, "uTileCount" | "vTileCount" | "startTileIndex"> => ({ uTileCount: ATLAS_TILES_U, vTileCount: ATLAS_TILES_V, startTileIndex: new ConstantValue(which) });
const white = (alpha = 1): ConstantColor => new ConstantColor(q4(1, 1, 1, alpha));

/** Closer to the eye than this one cloud would hide the hero and all that he fights: there it is smaller, and thin. */
const NEAR = 4.5;

function lightFire(stage: QuarksStage, view: Kit["view"]): StokerFire {
  const spray = (look: Parameters<typeof createSpray>[1], points = false): Spray => {
    const own = createSpray(stage, look);
    return {
      system: own.system,
      add(at, speed, lasts, size, roll = 0, much = 1) {
        const eye = view.shared.uEye!.value as THREE.Vector3;
        // It counts how near it comes on its way, not where it starts: what is driven at him flies at the eye too.
        const from = (after: number): number => Math.hypot(at[0] + speed[0] * after - eye.x, at[1] + speed[1] * after - eye.y, at[2] + speed[2] * after - eye.z);
        const near = Math.min(1, from(0) / NEAR, from(lasts / 2) / NEAR, from(lasts) / NEAR);
        const seen = size * (0.3 + 0.7 * near);
        const thin = Math.max(0.25, near * near);
        if (points) {
          // Where it was a moment ago, in the picture: there its tip points.
          const here = view.project(at);
          const to = view.project([at[0] - speed[0] * 0.03, at[1] - speed[1] * 0.03, at[2] - speed[2] * 0.03]);
          if (here.ahead && to.ahead) roll = Math.atan2(here.x - to.x, here.y - to.y) + spread(0.45);
        }
        own.add(at, speed, lasts, seen, roll, much * thin);
      },
    };
  };
  return {
    flame: spray((a) => ({
      ...tile(Tile.FLAME_WISP), material: a.matAlpha, renderMode: RenderMode.BillBoard, startColor: white(),
      behaviors: [
        new RotationOverLife(new IntervalValue(-0.9, 0.9)),
        new SizeOverLife(curve(0.55, 1.15, 0.95, 0.3)),
        fades([[C.core, 0], [C.hot, 0.28], [C.ember, 0.65], [C.dying, 1]], [[0, 0], [1, 0.12], [0.9, 0.6], [0, 1]]),
      ],
    })),
    jet: spray((a) => ({
      ...tile(Tile.FLAME_WISP), material: a.matAlpha, renderMode: RenderMode.BillBoard, startColor: white(),
      behaviors: [
        new RotationOverLife(new IntervalValue(-1.5, 1.5)),
        new SizeOverLife(curve(0.7, 1.15, 1.2, 0.9)),
        fades([[C.core, 0], [C.hot, 0.35], [C.ember, 0.7], [C.dying, 1]], [[0, 0], [0.95, 0.15], [0.8, 0.6], [0, 1]]),
      ],
    }), true),
    core: spray((a) => ({
      ...tile(Tile.GLOW_ORB), material: a.matAdd, renderMode: RenderMode.BillBoard, startColor: white(),
      behaviors: [
        new SizeOverLife(curve(0.7, 1.1, 1, 0.5)),
        fades([[C.core, 0], [C.hot, 0.5], [C.ember, 1]], [[0, 0], [0.42, 0.2], [0.28, 0.6], [0, 1]]),
      ],
    })),
    spark: spray((a) => ({
      ...tile(Tile.SPARK_STREAK), material: a.matAdd, renderMode: RenderMode.StretchedBillBoard, rendererEmitterSettings: { speedFactor: 0.2, lengthFactor: 1.8 }, startColor: white(),
      behaviors: [
        new ApplyForce(q3(0, -1, 0), new ConstantValue(7)),
        new Noise(new ConstantValue(2.4), new ConstantValue(0.3)),
        new SizeOverLife(curve(1, 0.9, 0.6, 0.15)),
        fades([[C.core, 0], [C.hot, 0.4], [C.ember, 1]], [[1, 0], [0.9, 0.6], [0, 1]]),
      ],
    })),
    steam: spray((a) => ({
      ...tile(Tile.SMOKE_DAB), material: a.matAlpha, renderMode: RenderMode.BillBoard, startColor: white(),
      behaviors: [
        new ApplyForce(q3(0, 1, 0), new ConstantValue(1.6)),
        new SpeedOverLife(curve(1, 0.5, 0.3, 0.22)),
        new RotationOverLife(new IntervalValue(-1.6, 1.6)),
        new SizeOverLife(curve(0.45, 1.1, 1.45, 1.7)),
        fades([[C.steam, 0], [C.steam, 0.4], [C.haze, 1]], [[0, 0], [0.38, 0.12], [0.26, 0.55], [0, 1]]),
      ],
    })),
    smoke: spray((a) => ({
      ...tile(Tile.SMOKE_DAB), material: a.matAlpha, renderMode: RenderMode.BillBoard, startColor: white(),
      behaviors: [
        new ApplyForce(q3(0, 1, 0), new ConstantValue(1.5)),
        new SpeedOverLife(curve(1, 0.65, 0.5, 0.4)),
        new RotationOverLife(new IntervalValue(-1.1, 1.1)),
        new SizeOverLife(curve(0.32, 0.7, 0.95, 1.15)),
        // Lit from below by what it comes from, then only dark.
        fades([[[0.34, 0.09, 0.05], 0], [C.smoke, 0.25], [C.soot, 1]], [[0, 0], [0.7, 0.14], [0.45, 0.6], [0, 1]]),
      ],
    })),
    blast: createSpray(stage, (a) => ({
      material: a.matMeshAdd, instancingGeometry: a.geoSonicRing, renderMode: RenderMode.Mesh, uTileCount: 1, vTileCount: 1, startColor: white(),
      startRotation: new AxisAngleGenerator(q3(1, 0, 0), new ConstantValue(Math.PI / 2)),
      behaviors: [
        new SizeOverLife(curve(0.12, 0.7, 0.95, 1)),
        fades([[C.ember, 0], [C.dying, 1]], [[0.3, 0], [0.18, 0.45], [0, 1]]),
      ],
    })),
    ribbons: stage.createMoverPool(4, (a) => ({
      duration: 24, looping: false, worldSpace: true, shape: new PointEmitter(),
      startLife: new ConstantValue(24), startSpeed: new ConstantValue(0), startSize: new ConstantValue(0.42), startColor: new ConstantColor(q4(1.08, 0.26, 0.035, 0.85)),
      emissionOverTime: new ConstantValue(0), emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [], material: a.matTrailAdd, renderMode: RenderMode.Trail, rendererEmitterSettings: { startLength: new ConstantValue(9), followLocalOrigin: true },
      uTileCount: 1, vTileCount: 1,
    })),
  };
}

const lit = new WeakMap<QuarksStage, StokerFire>();
/** The fire of this stage: the boss, his scene and the engine behind him share it. The first to ask has to do so before the page warms up. */
export function fireOf({ vfx, view }: Pick<Kit, "vfx" | "view">): StokerFire {
  let fire = lit.get(vfx);
  if (!fire) lit.set(vfx, (fire = lightFire(vfx, view)));
  return fire;
}

/** From -much to much. */
export const spread = (much: number): number => (Math.random() - 0.5) * 2 * much;
/** How many of `each` a second come in a picture that lasts `dt`. */
export const lot = (each: number, dt: number): number => Math.floor(each * dt + Math.random());

/** A place that burns, in every picture for as long as it does: flames up to `high` metres over `wide`. */
export function burns({ flame, core, spark }: StokerFire, [x, y, z]: V3, high: number, wide: number, dt: number): void {
  for (let i = lot(13, dt); i > 0; i--) {
    const size = high * (0.8 + 0.5 * Math.random());
    flame.add([x + spread(wide * 0.3), y + size * 0.36, z + spread(wide * 0.3)], [spread(0.25), 0.7 + high * (0.5 + Math.random() * 0.7), spread(0.25)], 0.32 + Math.random() * 0.24, size, spread(0.25));
  }
  for (let i = lot(3, dt); i > 0; i--) core.add([x, y + high * 0.2, z], [0, 0.3, 0], 0.4, high * 1.3, 0, 0.5);
  for (let i = lot(1.6, dt); i > 0; i--) spark.add([x, y + high * 0.4, z], [spread(0.9), 2.2 + Math.random() * 1.6, spread(0.9)], 0.5 + Math.random() * 0.3, 0.07);
}

/** Something bursts: sparks and fire to all sides, `far` metres in the first moment. */
export function bursts({ jet, core, spark }: StokerFire, at: V3, far: number, count: number, up = 0.25): void {
  for (let i = 0; i < count; i++) {
    const [a, rise, fast] = [Math.random() * Math.PI * 2, up + (Math.random() - 0.35) * 0.9, far * (1.2 + Math.random() * 1.6)];
    const way: V3 = [Math.sin(a) * fast, rise * fast, Math.cos(a) * fast];
    spark.add(at, [way[0] * 1.6, way[1] * 1.6 + 1.5, way[2] * 1.6], 0.35 + Math.random() * 0.45, 0.1 + Math.random() * 0.07);
    if (i % 2) jet.add(at, way, 0.22 + Math.random() * 0.2, far * (0.35 + Math.random() * 0.3), Math.random() * 6);
  }
  core.add(at, [0, 0, 0], 0.24, far * 1.7);
}
