import { POSTS, TUNE } from "../../arena/fight";
import { MIDNIGHT } from "../../arena/waves";
import type { FloorBox, FloorRing, Pose, Spot, WallBox, WallPost } from "../ground";
import type { Floor, Gift, Leap, Wall } from "../world";

/**
 * Where everything on the Puppet Causeway lies. The way is a great S through a toy theatre that hangs in the night: from
 * its stage up a curved bridge to the toymaker's bench in the east, back west past the paper gallery to the carousel, over
 * the void on a wooden hand, and down the fallen dominoes into the bell hall. It ends on the arena's own clock face at
 * (0, 0, 0): pillars, cameras and the Marionette's scene are told in those metres, so between z = -30 and the dial nothing
 * that stands still may rise within four metres of x = 0. In comments z grows to the north and x to the west.
 */

export const ARENA_RADIUS = TUNE.floor;
export const ARENA_POSTS = POSTS;
export const GATE_Z = -13.8;
export const DEG = Math.PI / 180;

/** From a middle, so many metres towards a heading in degrees. */
export const round = (c: { x: number; z: number }, r: number, deg: number, y = 0): Spot => ({ x: c.x + Math.sin(deg * DEG) * r, y, z: c.z + Math.cos(deg * DEG) * r });

export const Y = { stage: 0, bench: 3, carousel: 6, quay: 3, hall: 0 } as const;
export const DOCK = { x: 33, z: -130, hw: 7.2, hd: 5 } as const;
export const STAGE = { x: 14, z: -128, hw: 12.2, hd: 9 } as const;
export const RUNWAY = { x: 14, z: -114.8, hw: 3.6, hd: 4.5 } as const;
/** The bridge: a quarter of a ring that climbs from the runway to the terrace. */
export const WALK = { x: -10, z: -111, r0: 20.6, r1: 27.4, mid: 24 } as const;
export const TERRACE = { x: -17.6, z: -87, hw: 8.4, hd: 6 } as const;
export const BENCH = { x: -36, z: -80, hw: 10.3, hd: 13 } as const;
export const GALLERY = { x: -12, z: -71, hw: 14.4, hd: 4.5 } as const;
export const STEPS = { x: 5.7, z: -71, hw: 3, hd: 3.6 } as const;
export const RING = { x: 24, z: -66, r: 14, drum: 2.4, track: 8.6, poles: 13.2 } as const;
export const PIER = { x: 24, z: -50.6, hw: 3.6, hd: 2.7 } as const;
/** The open palm that carries him, and where it takes him. */
export const HAND = { r: 4.3, from: { x: 24, y: 6, z: -43.9 }, to: { x: -26.8, y: 3, z: -52 }, lifts: 4.2, seconds: 14 } as const;
export const QUAY = { x: -35.5, z: -52, hw: 4.8, hd: 6.2 } as const;
export const HALL = { x: 0, z: -27.7, hw: 7.6, hd: 14.4 } as const;

const box = (at: { x: number; z: number; hw: number; hd: number }, y: number, more: Partial<FloorBox> = {}): FloorBox => ({ shape: "box", x: at.x, z: at.z, hw: at.hw, hd: at.hd, y, ...more });

// ---------- The dominoes ----------

/** Middle of the bend that the dominoes stand in, and the line on which they then run into the hall. */
const BEND = { x: -28.1, z: -46, r: 7.4 } as const;
export interface Domino extends Spot {
  id: string;
  /** Which way it falls. */
  turn: number;
  pips: readonly [number, number];
}
/** So long, half as wide, so thick; `each` metres from one to the next, `first` seconds until the first lies and `beat` until the next does. */
export const DOMINO = { long: 4.3, hw: 1.75, thick: 0.3, each: 3.24, first: 1.3, beat: 0.34, falls: 0.55 } as const;
const bent = BEND.r * (Math.PI / 2);
/** A place so many metres along the row. */
const alongRow = (s: number): { x: number; z: number; turn: number } => {
  if (s >= bent) return { x: BEND.x + s - bent, z: BEND.z + BEND.r, turn: Math.PI / 2 };
  const a = s / BEND.r;
  return { x: BEND.x - Math.cos(a) * BEND.r, z: BEND.z + Math.sin(a) * BEND.r, turn: a };
};
export const DOMINOES: readonly Domino[] = Array.from({ length: 10 }, (_, i) => {
  const at = alongRow(DOMINO.each * (i + 0.5));
  return { id: `domino-${i}`, x: at.x, z: at.z, y: Y.quay - 0.28 * (i + 1), turn: at.turn, pips: [(i * 5 + 3) % 7, (i * 3 + 1) % 7] as const };
});

/** The first of them while it still stands: a wall. */
export const STONE = "stone";

export const FLOORS: readonly Floor[] = [
  // The toy theatre, and the runway before its curtain.
  box(DOCK, 0, { tag: "dock" }), box(STAGE, 0, { tag: "stage" }), box(RUNWAY, 0, { tag: "runway" }),
  // The bridge under the pendulums, and the terrace at its head.
  { shape: "ring", x: WALK.x, z: WALK.z, r0: WALK.r0, r1: WALK.r1, from: 0, to: 90 * DEG, y: Y.bench, rise: -Y.bench, tag: "walk" } satisfies FloorRing,
  box(TERRACE, Y.bench, { tag: "terrace" }),
  // The toymaker's bench, the paper gallery and the steps.
  box(BENCH, Y.bench, { tag: "bench" }), box(GALLERY, Y.bench, { tag: "gallery" }), box(STEPS, Y.bench, { turn: Math.PI / 2, rise: Y.carousel - Y.bench, tag: "steps" }),
  box({ x: 10.7, z: STEPS.z, hw: 1.7, hd: 3 }, Y.carousel, { tag: "landing" }),
  // The carousel, its pier, the hand, and the quay on the other side.
  { shape: "ring", x: RING.x, z: RING.z, r0: 0, r1: RING.r, y: Y.carousel, tag: "ring" }, box(PIER, Y.carousel, { tag: "pier" }),
  { shape: "ring", x: 0, z: 0, r0: 0, r1: HAND.r, y: 0, mover: "hand", tag: "hand" }, box(QUAY, Y.quay, { tag: "quay" }),
  // Ten dominoes, once they lie.
  ...DOMINOES.map(({ id, x, y, z, turn }) => box({ x, z, hw: DOMINO.hw, hd: DOMINO.long / 2 }, y, { id, turn, tag: "domino" })),
  // The bell hall, its threshold, and the clock face.
  box(HALL, 0, { tag: "hall" }), box({ x: 0, z: -14, hw: 3.9, hd: 2.4 }, 0, { tag: "apron" }), { shape: "ring", x: 0, z: 0, y: 0, r0: 0, r1: ARENA_RADIUS, tag: "arena" },
];

// ---------- Pendulums ----------

export interface PendulumPlan {
  name: string;
  /** Under its pivot, on the floor; `turn` is the heading of the way it hangs over: it swings across that. */
  x: number;
  y: number;
  z: number;
  turn: number;
  /** Metres of the pivot above that floor, and from there to the middle of the bob. */
  pivot: number;
  length: number;
  /** Most it leans, in radians; seconds there and back; where it begins, in radians. */
  swing: number;
  period: number;
  phase: number;
  /** Half its width across the way, and half its depth along it. */
  hw: number;
  hd: number;
  damage: number;
}
const overWalk = (name: string, deg: number, phase: number): PendulumPlan => ({
  name, ...round(WALK, WALK.mid, deg, Y.bench * (1 - deg / 90)), turn: (deg - 90) * DEG, pivot: 9.2, length: 8.35, swing: 0.38, period: 3.3, phase, hw: 0.9, hd: 0.38, damage: 10,
});
export const PENDULUMS: readonly PendulumPlan[] = [
  overWalk("pendulum-0", 68, 0), overWalk("pendulum-1", 48, 2.09), overWalk("pendulum-2", 28, 4.19),
  { name: "pendulum-3", x: 0, y: 0, z: -29, turn: 0, pivot: 11.4, length: 10.55, swing: 0.62, period: 4.1, phase: 1, hw: 1.35, hd: 0.45, damage: 12 },
];
/** How far it leans at `time`, how far its bob is to the side, and where that is. */
export function pendulumAt(plan: PendulumPlan, time: number): Spot & { angle: number; aside: number } {
  const angle = Math.sin((time / plan.period) * Math.PI * 2 + plan.phase) * plan.swing;
  const aside = Math.sin(angle) * plan.length;
  return { angle, aside, x: plan.x + Math.cos(plan.turn) * aside, y: plan.y + plan.pivot - Math.cos(angle) * plan.length, z: plan.z - Math.sin(plan.turn) * aside };
}
/** A place told from a pendulum: metres across its way, and along it. */
export const underPendulum = (plan: PendulumPlan, at: { x: number; z: number }): { across: number; along: number } => {
  const [dx, dz, c, s] = [at.x - plan.x, at.z - plan.z, Math.cos(plan.turn), Math.sin(plan.turn)];
  return { across: dx * c - dz * s, along: dx * s + dz * c };
};

// ---------- What else moves ----------

/** The limelight: over the stage, and later over the hall. Whoever of them stands in it feels every shot twice. */
export const LIMELIGHTS = [
  { beats: ["b-limelight"], x: 13.5, y: 0, z: -127.5, wide: 7.6, deep: 4.6, r: 2.3, pace: 0.42, from: { x: 24, y: 9.5, z: -120.5 } },
  { beats: ["b-bell-hall", "b-curtain-call"], x: 0, y: 0, z: -25.5, wide: 4, deep: 5.6, r: 2.3, pace: 0.46, from: { x: -7.4, y: 8.4, z: -40 } },
] as const;
export const LIT = 2;
export const limelightAt = (i: number, time: number): Spot => {
  const { x, y, z, wide, deep, pace } = LIMELIGHTS[i]!;
  return { x: x + Math.sin(time * pace) * wide, y, z: z + Math.sin(time * pace * 1.7 + 0.8) * deep };
};

/** Jack-in-the-boxes on the bench: each strikes along its own lane, `turn` being the way it looks. */
export const JACKS = [
  { id: "jack-0", x: -44.6, z: -86.5, turn: 90 * DEG, reach: 9.5, at: 1.2 },
  { id: "jack-1", x: -36, z: -68.6, turn: 180 * DEG, reach: 9, at: 3.4 },
  { id: "jack-2", x: -44.6, z: -76, turn: 90 * DEG, reach: 9.5, at: 5.6 },
] as const;
/** The crank stands on the lid, so that it is seen from everywhere. A shot at it while the box is at work jams it for good. */
export const CRANK = { up: 2.52, r: 0.6, health: 10 } as const;
export const JACK = { r: 1.05, high: 2.1, period: 6.6, warn: 1.35, lasts: 0.3, back: 0.9, hw: 0.8, damage: 10, foes: 34, push: 9 } as const;

/** Paper screens across the gallery: only a shadow shows who stands behind them, and three volleys tear one. */
export const PAPERS = [
  { id: "paper-0", x: -19.5, z: -73.1, hw: 2.3 }, { id: "paper-1", x: -12.8, z: -68.9, hw: 2.3 }, { id: "paper-2", x: -6, z: -72.9, hw: 2.3 },
] as const;
export const PAPER = { high: 3.3, stands: 3 } as const;

/** The horses gallop on one track; inside it and outside it there is room to stand. */
export const HORSES = { count: 6, r: RING.track, pace: 0.5, warn: 1.6, reach: 0.95, damage: 10, foes: 30 } as const;
export const horseAt = (i: number, turned: number): Pose => {
  const deg = (i * 360) / HORSES.count + turned / DEG;
  return { ...round(RING, HORSES.r, deg, Y.carousel), turn: deg * DEG + Math.PI / 2 };
};

/** Where the hand is so many seconds after it let go of the pier. */
export function handAt(t: number): Pose {
  const { from, to, lifts, seconds } = HAND;
  const u = Math.max(0, Math.min(1, t / seconds));
  // Softly off and softly on.
  const k = u * u * (3 - 2 * u);
  const up = Math.sin(k * Math.PI);
  return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k + up * lifts, z: from.z + (to.z - from.z) * k, turn: Math.sin(k * Math.PI * 2) * 0.12 };
}
export const MOVERS: Readonly<Record<string, Pose>> = { hand: handAt(0) };

// ---------- Walls ----------

/** Painted flats with masks: cover, all of them along x. */
export const WINGS: readonly { x: number; y: number; z: number; hw: number; hd: number; high: number }[] = [
  { x: 6.6, y: 0, z: -129.5, hw: 1.9, hd: 0.32, high: 4.4 },
  { x: -39.4, y: Y.bench, z: -81.4, hw: 1.9, hd: 0.32, high: 4.4 },
  { x: -31.6, y: Y.bench, z: -78.2, hw: 1.9, hd: 0.32, high: 4.4 },
  { x: 22, y: 0, z: -124.4, hw: 1.9, hd: 0.32, high: 4.4 },
];
/** Gilded columns of the hall and of the arch before the arena. */
export const PIERS: readonly { x: number; z: number; r: number; h: number }[] = [
  { x: -6.8, z: -36, r: 0.6, h: 6.2 }, { x: 6.8, z: -36, r: 0.6, h: 6.2 }, { x: -6.8, z: -22, r: 0.6, h: 6.2 }, { x: 6.8, z: -22, r: 0.6, h: 6.2 },
  { x: -4.2, z: -14.2, r: 0.65, h: 6.6 }, { x: 4.2, z: -14.2, r: 0.65, h: 6.6 },
];
export const POLES: readonly Spot[] = Array.from({ length: 10 }, (_, i) => round(RING, RING.poles, 18 + i * 36, Y.carousel));
/** Reels of thread, a tin of paint and a tower of blocks on the bench: the small things of a giant. */
export const REELS = [{ x: -30.2, z: -90.2, r: 0.95, high: 2.3 }, { x: -43, z: -70.6, r: 1.15, high: 1.9 }, { x: -29.4, z: -73.8, r: 0.8, high: 1.5 }] as const;

export interface GateAt {
  id: string;
  x: number;
  y: number;
  z: number;
  hw: number;
  turn: number;
}
/** Portcullises that hold a fight until it is over, and seal the arena at midnight. */
export const GATES: readonly GateAt[] = [
  { id: "gate-wings", x: 26.4, y: 0, z: -130, hw: 5.3, turn: Math.PI / 2 },
  { id: "gate-walk", x: -9.5, y: Y.bench, z: -87, hw: 3.5, turn: Math.PI / 2 },
  { id: "gate-duel", x: -25.95, y: Y.bench, z: -87, hw: 5.9, turn: Math.PI / 2 },
  { id: "gate-bench", x: -25.9, y: Y.bench, z: -71, hw: 4.4, turn: Math.PI / 2 },
  { id: "gate-paper", x: 2.2, y: Y.bench, z: -71, hw: 3.2, turn: Math.PI / 2 },
  { id: "gate-gallop", x: 24, y: Y.carousel, z: -52.5, hw: 3.5, turn: 0 },
  { id: "arena-gate", x: 0, y: 0, z: GATE_Z, hw: 4.1, turn: 0 },
];
/** Brass latches that hold the gate at the head of the bridge: every nightmare that a pendulum strikes springs one of them. */
export const LATCHES: readonly Spot[] = [-1, 1].map((side) => ({ x: -9.1, y: Y.bench + 1.9, z: -87 + side * 2.6 }));
/** Seconds until the shutter before the stage is up, the great curtain opens, and the first domino gives way to him. */
export const WAITS = { shutter: 6, curtain: 4.4, push: 3 } as const;
/** The great curtain of the theatre: it hangs until the first number is over. */
export const CURTAIN = { id: "curtain", x: STAGE.x, z: -119.1, hw: 5.2, high: 8.4 } as const;

export type Made = "house" | "shelf";
const run = (ax: number, az: number, bx: number, bz: number, low: number, high: number, tag: Made): WallBox => ({
  shape: "box", x: (ax + bx) / 2, z: (az + bz) / 2, hw: Math.hypot(bx - ax, bz - az) / 2, hd: 0.3, turn: Math.atan2(az - bz, bx - ax), low, high, tag,
});
const post = (x: number, z: number, r: number, low: number, high: number): WallPost => ({ shape: "post", x, z, r, low, high });
/** The two upright worlds: the shell of the theatre, and the shelves behind the bench. */
export const SHELL: readonly WallBox[] = [
  run(40.5, -135.3, 26, -135.3, 0, 7.5, "house"), run(26, -124.7, 40.5, -124.7, 0, 7.5, "house"), run(40.5, -124.7, 40.5, -135.3, 0, 7.5, "house"),
  run(26.4, -135.3, 26.4, -137.3, 0, 11, "house"), run(26.4, -118.8, 26.4, -124.7, 0, 11, "house"), run(26.4, -137.3, 1.6, -137.3, 0, 11, "house"), run(1.6, -137.3, 1.6, -118.8, 0, 11, "house"),
  run(1.6, -118.8, 8.8, -118.8, 0, 11, "house"), run(19.2, -118.8, 26.4, -118.8, 0, 11, "house"),
  run(-46.6, -93.3, -46.6, -66.7, 3, 9.6, "shelf"), run(-25.7, -93.3, -46.6, -93.3, 3, 9.6, "shelf"), run(-46.6, -66.7, -31, -66.7, 3, 9.6, "shelf"),
];

export const WALLS: readonly Wall[] = [
  ...SHELL,
  ...WINGS.map(({ x, y, z, hw, hd, high }): Wall => ({ shape: "box", x, z, hw, hd, low: y, high: y + high })),
  ...PIERS.map(({ x, z, r, h }) => post(x, z, r, 0, h)),
  // The two cuckoo houses beside the terrace, the reels and the boxes on the bench.
  ...REELS.map(({ x, z, r, high }) => post(x, z, r, Y.bench, Y.bench + high)),
  ...JACKS.map(({ x, z }): Wall => ({ shape: "box", x, z, hw: JACK.r, hd: JACK.r, low: Y.bench, high: Y.bench + JACK.high })),
  ...PAPERS.map(({ id, x, z, hw }): Wall => ({ id, shape: "box", x, z, hw: 0.12, hd: hw, low: Y.bench, high: Y.bench + PAPER.high })),
  // The drum of the carousel with its music, and the poles of its roof.
  post(RING.x, RING.z, RING.drum, Y.carousel, Y.carousel + 7), ...POLES.map(({ x, z }) => post(x, z, 0.2, Y.carousel, Y.carousel + 6)),
  // Four fingers and a thumb: they hold him, not his shots.
  ...[-45, -13, 13, 45, 88].map((deg): Wall => ({ ...post(Math.sin(deg * DEG) * 4.05, Math.cos(deg * DEG) * 4.05, 0.45, 0, 1.4), mover: "hand", see: true })),
  // The first domino is solid for as long as it stands; the others stand over the void.
  { id: STONE, shape: "box", x: DOMINOES[0]!.x - Math.sin(DOMINOES[0]!.turn) * (DOMINO.long / 2 - 0.1), z: DOMINOES[0]!.z - Math.cos(DOMINOES[0]!.turn) * (DOMINO.long / 2 - 0.1), hw: DOMINO.hw, hd: DOMINO.thick / 2, turn: DOMINOES[0]!.turn, low: Y.quay - 0.3, high: Y.quay + DOMINO.long },
  // The five pillars of the arena (`POSTS` in `src/arena/fight.ts`).
  ...POSTS.map(({ x, z, r, h }) => post(x, z, r, 0, h)),
  { id: CURTAIN.id, shape: "box", x: CURTAIN.x, z: CURTAIN.z, hw: CURTAIN.hw, hd: 0.25, low: 0, high: CURTAIN.high },
  // One sees and shoots through the bars.
  ...GATES.map(({ id, x, y, z, hw, turn }): Wall => ({ id, shape: "box", x, z, hw, hd: 0.4, turn, low: y, high: y + 5.4, see: true })),
];
export const OFF: readonly string[] = [...GATES.map(({ id }) => id), ...DOMINOES.map(({ id }) => id)];

// ---------- The way ----------

const arc = (c: { x: number; z: number }, r: number, from: number, to: number, count: number, y0: number, y1 = y0): Spot[] =>
  Array.from({ length: count + 1 }, (_, i) => round(c, r, from + ((to - from) * i) / count, y0 + ((y1 - y0) * i) / count));
const way: Spot[] = [];
const marks: Record<string, number> = {};
let come = 0;
function go(name: string | null, ...spots: Spot[]): void {
  for (const [i, spot] of spots.entries()) {
    const last = way.at(-1);
    if (last) come += Math.hypot(spot.x - last.x, spot.y - last.y, spot.z - last.z);
    way.push(spot);
    if (i === 0 && name) marks[name] = come;
  }
}
const on = (x: number, y: number, z: number): Spot => ({ x, y, z });
go("start", on(38, 0, -131), on(31, 0, -128.6));
go("stage", on(25, 0, -129), on(17, 0, -128), on(14, 0, -122.5));
go("curtain", on(14, 0, -119));
go("walk", on(14, 0, -113), ...arc(WALK, WALK.mid, 90, 0, 14, 0, 3));
go("terrace", on(-13, 3, -87), on(-25, 3, -87));
go("bench", on(-27.5, 3, -87), on(-35.4, 3, -85.4), on(-36, 3, -76), on(-30, 3, -71));
go("gallery", on(-25.2, 3, -71), on(-19.5, 3, -69), on(-12.8, 3, -73), on(-6, 3, -69), on(0, 3, -71));
go("steps", on(2.1, 3, -71), on(9.3, 6, -71));
go("ring", on(12.4, 6, -70), ...arc(RING, 11.6, 262, 360, 7, 6));
go("pier", on(24, 6, -52));
export const RIDE: readonly Spot[] = Array.from({ length: 15 }, (_, i) => handAt((i / 14) * HAND.seconds));
go("hand", ...RIDE.map(({ x, y, z }) => on(x, y, z)));
go("quay", on(-31.6, 3, -52), on(-35.3, 3, -50));
go("dominoes", on(-35.5, 3, -46.4), ...DOMINOES.map(({ x, y, z }) => on(x, y, z)));
go("hall", on(-6.6, 0, -38.6), on(0, 0, -36.4), on(0, 0, -20));
go("gate", on(0, 0, -14), on(0, 0, 0));
export const PATH: readonly Spot[] = way;
/** Metres along the way at which each place begins. */
export const S = marks as Readonly<Record<"start" | "stage" | "curtain" | "walk" | "terrace" | "bench" | "gallery" | "steps" | "ring" | "pier" | "hand" | "quay" | "dominoes" | "hall" | "gate", number>>;
export const PART_AT = [0, S.curtain + 1.5, S.bench, S.steps, S.quay + 1, S.gate] as const;

export const LEAPS: readonly Leap[] = [];
export const GIFTS: readonly Gift[] = [
  { what: "star", x: 38.6, y: 0, z: -126.6 }, { what: "heart", x: 4.4, y: 0, z: -134.4 },
  { what: "star", x: -19.5, y: 3, z: -82.4 }, { what: "heart", x: -44.6, y: 3, z: -91 }, { what: "star", x: -33.5, y: 3, z: -68.5 },
  // Inside the ring of the horses: the reward for whoever goes in while they stand still.
  { what: "heart", x: 27.6, y: 6, z: -69.6 }, { what: "star", x: 20.4, y: 6, z: -62.4 },
  { what: "heart", x: -38.8, y: 3, z: -56.8 }, { what: "star", x: -31.9, y: 3, z: -47.2 },
  { what: "heart", x: 6.2, y: 0, z: -40.4 }, { what: "star", x: 5.8, y: 0, z: -15.6 },
];
export const MIDNIGHT_SPOTS = { hero: MIDNIGHT.hero, boss: MIDNIGHT.boss } as const;
