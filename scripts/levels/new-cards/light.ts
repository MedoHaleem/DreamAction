import { AxisAngleGenerator, Bezier, ColorOverLife, ConstantColor, ConstantValue, IntervalValue, Noise, PiecewiseBezier, PointEmitter, RenderMode, RotationOverLife, SizeOverLife, SpeedOverLife } from "three.quarks";
import type * as THREE from "three";
import type { V3 } from "../../../src/arena/banisher";
import { ATLAS_TILES_U, ATLAS_TILES_V, Tile, type TileId } from "../../arena/vfx/atlas";
import { type GradientAlphaStop, type GradientColorStop, makeGradient, type MoverPool, q3, q4 } from "../../arena/vfx/pool";
import { createSpray, type Spray, type SprayLook } from "../../arena/vfx/spray";
import type { Kit } from "../things";

/**
 * The light of the new cards, all `three.quarks`: each look is one system in a batch the weapons already draw. Colours are linear, for the
 * picture's own grading, which turns every channel above about 1.1 pale.
 */
export const COLORS = {
  white: [1.12, 1.02, 0.78], gold: [1.05, 0.62, 0.13], amber: [0.85, 0.3, 0.04], ember: [0.3, 0.07, 0.02],
  moon: [0.98, 1.0, 0.92], silver: [0.5, 0.62, 1.0], night: [0.08, 0.12, 0.42],
  teal: [0.2, 0.92, 0.86], sea: [0.04, 0.28, 0.46], rose: [1.05, 0.42, 0.36],
  wool: [0.72, 0.74, 0.86], shade: [0.26, 0.3, 0.52],
} as const satisfies Record<string, V3>;
const C = COLORS;

export interface CardLight {
  /** Soft balls of light: warm, cool. */
  glow: Spray;
  cool: Spray;
  /** Stars of four points that twinkle and go: golden, silver, and those of the dreamcatcher. */
  star: Spray;
  silver: Spray;
  dawn: Spray;
  /** Sparks drawn out along their way, and strokes of light that keep their way. */
  spark: Spray;
  stroke: Spray;
  /** The same for what goes slowly: long all the same. */
  ribbon: Spray;
  /** Dust with a tail that hangs in the air. */
  dust: Spray;
  /** Puffs of cloud, and of steam over warm milk. */
  wool: Spray;
  steam: Spray;
  /** A ring that lies flat and runs outwards to `size` metres across: golden, silver. */
  ring: Spray;
  /** The same strokes in silver. */
  splash: Spray;
  /** A pool of lamplight that lies on the floor. */
  pool: Spray;
  halo: Spray;
  /** The tail of what flies back. */
  tails: MoverPool;
}

const curve = (a: number, b: number, c: number, d: number): PiecewiseBezier => new PiecewiseBezier([[new Bezier(a, b, c, d), 0]]);
const fades = (colors: readonly GradientColorStop[], alphas: readonly GradientAlphaStop[]): ColorOverLife => new ColorOverLife(makeGradient(colors, alphas));
const tile = (which: TileId): Pick<SprayLook, "uTileCount" | "vTileCount" | "startTileIndex"> => ({ uTileCount: ATLAS_TILES_U, vTileCount: ATLAS_TILES_V, startTileIndex: new ConstantValue(which) });
const white = (): ConstantColor => new ConstantColor(q4(1, 1, 1, 1));
/** Nearer to the eye than this, light would cover the hero and all that he fights: it gets thin. */
const NEAR = 2.6;

export function lightCards({ vfx, view }: Kit): CardLight {
  const spray = (look: Parameters<typeof createSpray>[1]): Spray => {
    const own = createSpray(vfx, look);
    return {
      system: own.system,
      add(at, speed, lasts, size, roll, much = 1) {
        const eye = view.shared.uEye!.value as THREE.Vector3;
        const near = Math.min(1, Math.hypot(at[0] - eye.x, at[1] - eye.y, at[2] - eye.z) / NEAR);
        if (near > 0.2) own.add(at, speed, lasts, size * (0.4 + 0.6 * near), roll, much * near * near);
      },
    };
  };
  const orb = (inner: V3, mid: V3, outer: V3): Spray => spray((a) => ({
    ...tile(Tile.GLOW_ORB), material: a.matAdd, renderMode: RenderMode.BillBoard, startColor: white(),
    behaviors: [new SizeOverLife(curve(0.6, 1.1, 1.05, 0.7)), fades([[inner, 0], [mid, 0.45], [outer, 1]], [[0, 0], [0.5, 0.2], [0.34, 0.6], [0, 1]])],
  }));
  const twinkle = (inner: V3, outer: V3): Spray => spray((a) => ({
    ...tile(Tile.STAR_4), material: a.matAdd, renderMode: RenderMode.BillBoard, startColor: white(),
    behaviors: [
      new RotationOverLife(new IntervalValue(-2.2, 2.2)), new SpeedOverLife(curve(1, 0.7, 0.4, 0.2)), new SizeOverLife(curve(0.2, 1.3, 0.9, 0.05)),
      fades([[C.white, 0], [inner, 0.35], [outer, 1]], [[0, 0], [1, 0.15], [0.85, 0.6], [0, 1]]),
    ],
  }));
  const flat = (from: V3, to: V3): Spray => createSpray(vfx, (a) => ({
    material: a.matMeshAdd, instancingGeometry: a.geoSonicRing, renderMode: RenderMode.Mesh, uTileCount: 1, vTileCount: 1, startColor: white(),
    startRotation: new AxisAngleGenerator(q3(1, 0, 0), new ConstantValue(Math.PI / 2)),
    behaviors: [new SizeOverLife(curve(0.1, 0.75, 0.97, 1)), fades([[from, 0], [to, 1]], [[0.6, 0], [0.32, 0.5], [0, 1]])],
  }));
  return {
    glow: orb(C.white, C.gold, C.amber),
    cool: orb(C.moon, C.silver, C.night),
    star: twinkle(C.gold, C.amber),
    silver: twinkle(C.moon, C.silver),
    dawn: twinkle(C.rose, C.teal),
    spark: spray((a) => ({
      ...tile(Tile.SPARK_STREAK), material: a.matAdd, renderMode: RenderMode.StretchedBillBoard, rendererEmitterSettings: { speedFactor: 0.14, lengthFactor: 1.6 }, startColor: white(),
      behaviors: [
        new SpeedOverLife(curve(1, 0.75, 0.35, 0.12)), new SizeOverLife(curve(1, 0.95, 0.6, 0.1)),
        fades([[C.white, 0], [C.gold, 0.3], [C.amber, 1]], [[1, 0], [0.9, 0.55], [0, 1]]),
      ],
    })),
    stroke: spray((a) => ({
      // It covers: gold that is only added turns brown over the violet of the night.
      ...tile(Tile.BEAM_CORE), material: a.matAlpha, renderMode: RenderMode.StretchedBillBoard, rendererEmitterSettings: { speedFactor: 0.05, lengthFactor: 1.6 }, startColor: white(),
      behaviors: [new SizeOverLife(curve(0.7, 1.05, 1.15, 1.2)), fades([[[1.15, 0.86, 0.36], 0], [[1.12, 0.68, 0.14], 0.6], [C.gold, 1]], [[0, 0], [0.62, 0.2], [0.5, 0.65], [0, 1]])],
    })),
    ribbon: spray((a) => ({
      ...tile(Tile.BEAM_CORE), material: a.matAlpha, renderMode: RenderMode.StretchedBillBoard, rendererEmitterSettings: { speedFactor: 0.3, lengthFactor: 1.6 }, startColor: white(),
      behaviors: [new SizeOverLife(curve(0.6, 1.05, 1.1, 0.7)), fades([[[1.15, 0.9, 0.48], 0], [[1.12, 0.7, 0.18], 0.6], [C.gold, 1]], [[0, 0], [0.8, 0.25], [0.6, 0.65], [0, 1]])],
    })),
    splash: spray((a) => ({
      ...tile(Tile.BEAM_CORE), material: a.matAlpha, renderMode: RenderMode.StretchedBillBoard, rendererEmitterSettings: { speedFactor: 0.09, lengthFactor: 1.6 }, startColor: white(),
      behaviors: [new SpeedOverLife(curve(1, 0.85, 0.5, 0.2)), new SizeOverLife(curve(0.8, 1.1, 0.9, 0.3)), fades([[C.white, 0], [C.moon, 0.5], [C.silver, 1]], [[0.8, 0], [0.75, 0.5], [0, 1]])],
    })),
    dust: spray((a) => ({
      ...tile(Tile.STARLIGHT_MOTE), material: a.matAdd, renderMode: RenderMode.BillBoard, startColor: white(),
      behaviors: [
        new RotationOverLife(new IntervalValue(-1.8, 1.8)), new Noise(new ConstantValue(1.1), new ConstantValue(0.35)), new SizeOverLife(curve(0.3, 1.1, 1, 0.3)),
        fades([[C.white, 0], [C.gold, 0.4], [C.amber, 1]], [[0, 0], [0.8, 0.2], [0.6, 0.6], [0, 1]]),
      ],
    })),
    wool: spray((a) => ({
      ...tile(Tile.SMOKE_DAB), material: a.matAlpha, renderMode: RenderMode.BillBoard, startColor: white(),
      behaviors: [
        new SpeedOverLife(curve(1, 0.55, 0.3, 0.15)), new RotationOverLife(new IntervalValue(-1.4, 1.4)), new SizeOverLife(curve(0.45, 1, 1.25, 1.4)),
        fades([[C.wool, 0], [C.wool, 0.35], [C.shade, 1]], [[0, 0], [0.62, 0.12], [0.4, 0.55], [0, 1]]),
      ],
    })),
    steam: spray((a) => ({
      ...tile(Tile.SMOKE_DAB), material: a.matAlpha, renderMode: RenderMode.BillBoard, startColor: white(),
      behaviors: [
        new RotationOverLife(new IntervalValue(-0.9, 0.9)), new SizeOverLife(curve(0.4, 0.95, 1.2, 1.35)),
        fades([[C.white, 0], [[1.0, 0.86, 0.56], 0.4], [[0.72, 0.5, 0.3], 1]], [[0, 0], [0.5, 0.2], [0.32, 0.6], [0, 1]]),
      ],
    })),
    pool: spray((a) => ({
      ...tile(Tile.GLOW_ORB), material: a.matAlpha, renderMode: RenderMode.HorizontalBillBoard, startColor: white(),
      behaviors: [fades([[[1.1, 0.84, 0.42], 0], [[1.05, 0.74, 0.3], 1]], [[0, 0], [0.42, 0.3], [0.36, 0.6], [0, 1]])],
    })),
    ring: flat(C.gold, C.amber),
    halo: flat(C.silver, C.night),
    tails: vfx.createMoverPool(10, (a) => ({
      duration: 6, looping: false, worldSpace: true, shape: new PointEmitter(),
      startLife: new ConstantValue(6), startSpeed: new ConstantValue(0), startSize: new ConstantValue(0.26), startColor: new ConstantColor(q4(1.05, 0.62, 0.13, 0.9)),
      emissionOverTime: new ConstantValue(0), emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [], material: a.matTrailAdd, renderMode: RenderMode.Trail, rendererEmitterSettings: { startLength: new ConstantValue(10), followLocalOrigin: true },
      uTileCount: 1, vTileCount: 1,
    })),
  };
}

/** From -much to much. */
export const spread = (much: number): number => (Math.random() - 0.5) * 2 * much;
/** How many of `each` a second come in a picture that lasts `dt`. */
export const lot = (each: number, dt: number): number => Math.floor(each * dt + Math.random());
/** A speed to any side, mostly level. */
export const anyway = (fast: number, up = 0.3): V3 => {
  const [a, v] = [Math.random() * Math.PI * 2, fast * (0.55 + 0.75 * Math.random())];
  return [Math.sin(a) * v, (up + spread(0.45)) * v, Math.cos(a) * v];
};
/** Something bursts in gold: a flash, stars and sparks, and, with a floor, a ring along it that shows how far it reached. */
export function burstsGold({ glow, star, spark, dust, ring }: CardLight, at: V3, radius: number, floor: number | null, count = 26): void {
  glow.add(at, [0, 0, 0], 0.32, radius * 1.5);
  glow.add(at, [0, 0.4, 0], 0.6, radius * 0.8);
  if (floor !== null) ring.add([at[0], floor + 0.07, at[2]], [0, 0, 0], 0.55, radius * 2);
  for (let i = 0; i < count; i++) {
    spark.add(at, anyway(radius * 3.4), 0.28 + Math.random() * 0.3, 0.12 + Math.random() * 0.08);
    if (i % 2) star.add([at[0] + spread(0.3), at[1] + spread(0.6), at[2] + spread(0.3)], anyway(radius * 1.8), 0.5 + Math.random() * 0.5, 0.26 + Math.random() * 0.3, Math.random() * 3);
    if (i % 3 === 0) dust.add([at[0] + spread(0.4), at[1] + spread(0.8), at[2] + spread(0.4)], anyway(radius * 0.8, 0.7), 0.9 + Math.random() * 0.7, 0.24);
  }
}
