import type { Pose, Spot } from "../ground";
import type { Floor, Gift, Leap, Wall } from "../world";
import { ABOVE, BAR, barAt, CLOUD, cloudAt } from "./midnight-above-plan";
import { arc, type GateAt, on } from "./midnight-base";
import { DOMINOES, FLOORS, GATES, GIFTS, HAND, handAt, MOVERS, OFF, RING, WALK, WALLS } from "./midnight-plan";
import { UNDER } from "./midnight-under-plan";
import { TRACK, WEST } from "./midnight-west-plan";

/**
 * The three turns of the Puppet Causeway joined to one way of 1,050 metres. The first goes where it always went, as far as
 * the carousel; the second round the west and back over carousel, hand and dominoes to the bell hall; the third under the
 * hall, behind the stage and over the crosses, and is let down into the hall again.
 */

const TURNS = [WEST, UNDER, ABOVE] as const;
export const ALL_FLOORS: readonly Floor[] = [...FLOORS, ...TURNS.flatMap(({ floors }) => floors)];
export const ALL_WALLS: readonly Wall[] = [...WALLS, ...TURNS.flatMap(({ walls }) => walls)];
export const ALL_GATES: readonly GateAt[] = [...GATES, ...TURNS.flatMap(({ gates }) => gates)];
export const ALL_OFF: readonly string[] = [...OFF, ...TURNS.flatMap(({ off }) => off)];
export const ALL_MOVERS: Readonly<Record<string, Pose>> = Object.assign({}, MOVERS, ...TURNS.map(({ movers }) => movers));
export const ALL_LEAPS: readonly Leap[] = TURNS.flatMap(({ leaps }) => leaps);
export const ALL_GIFTS: readonly Gift[] = [...GIFTS, ...TURNS.flatMap(({ gifts }) => gifts)];

const way: Spot[] = [];
const marks: Record<string, number> = {};
let come = 0;
function go(name: string, ...spots: Spot[]): void {
  for (const [i, { x, y, z }] of spots.entries()) {
    const last = way.at(-1);
    if (last) come += Math.hypot(x - last.x, y - last.y, z - last.z);
    way.push({ x, y, z });
    if (i === 0) marks[name] = come;
  }
}
// The toys play with him.
go("start", on(38, 0, -131), on(31, 0, -128.6));
go("stage", on(25, 0, -129), on(17, 0, -128), on(14, 0, -122.5));
go("curtain", on(14, 0, -119));
go("walk", on(14, 0, -113), ...arc(WALK, WALK.mid, 90, 0, 14, 0, 3));
go("terrace", on(-13, 3, -87), on(-25, 3, -87));
go("bench", on(-27.5, 3, -87), on(-35.4, 3, -85.4), on(-36, 3, -76), on(-30, 3, -71));
go("gallery", on(-25.2, 3, -71), on(-19.5, 3, -69), on(-12.8, 3, -73), on(-6, 3, -69), on(0, 3, -71));
go("steps", on(2.1, 3, -71), on(9.3, 6, -71));
go("ring", on(12.4, 6, -70), ...arc(RING, 11.6, 255, 105, 10, 6));
// He winds the toys.
go("station", on(39.5, 6, -69.4), on(49, 6, -69));
go("train", ...arc(TRACK, TRACK.r, 0, 90, 14, 6, 2), on(84, 2, -105));
go("paint", on(84, 2, -111), on(83, 2, -124.6), on(91, 2, -125), on(96, 2, -119));
go("tins", on(101, 2, -118), on(106.6, 2, -114.4), on(107.4, 2, -106.8), on(103.4, 2, -100.2), on(102, 2, -93.4));
go("house", on(101, 2, -87), on(100, 2, -73), on(101, 2, -62), on(107.3, 2, -59.6));
go("stair", on(107.4, 2, -60.3), on(107.4, 7.6, -73.4));
go("nursery", on(107, 7.6, -76), on(103, 7.6, -82.4), on(99.4, 7.6, -77));
go("window", on(99.5, 7.6, -71), on(100, 7.6, -58));
go("works", on(100, 7.6, -51), on(98, 7.6, -43), on(74, 7.6, -41));
go("key", on(70, 7.6, -40.5), on(62, 7.6, -36), on(55.4, 7.6, -40.6));
go("ribbon", on(53.6, 7.6, -41.4), on(42, 6.6, -45.6), on(33.4, 6, -53.2));
go("again", ...arc(RING, 11.6, 38, 0, 3, 6));
go("pier", on(24, 6, -52));
export const RIDE: readonly Spot[] = Array.from({ length: 15 }, (_, i) => handAt((i / 14) * HAND.seconds));
go("hand", ...RIDE);
go("quay", on(-31.6, 3, -52), on(-35.3, 3, -50));
go("dominoes", on(-35.5, 3, -46.4), ...DOMINOES);
go("hall", on(-6.6, 0, -38.6), on(-1.5, 0, -35), on(0, 0, -39));
// Nobody holds the strings.
go("trap", on(0, 0, -44.6), on(0, -7, -44.6));
go("sea", on(1, -7, -49.4), on(8, -7, -55), on(1, -7, -61), on(9, -7, -67.5), on(5, -7, -74));
go("pits", on(4, -7, -78), on(1.4, -7, -84));
go("ship", on(0.4, -7, -86.4), on(0, -5.6, -89.4), on(-1.6, -5.6, -96), on(1, -5.6, -102.6));
go("mole", on(3, -7, -106), on(9, -7, -112), on(13, -7, -118));
go("cellar", on(14, -7, -121), on(14, -7, -129), on(20, -7, -135));
go("back", on(20.4, -7, -141.4), on(18, -7, -141.6), on(1.6, 0, -141.6), on(-1.6, 0, -142));
go("flats", on(-1.4, 0, -149), on(12, 0, -150.4), on(24, 0, -148.6), on(35.6, 0, -149));
go("hooks", on(36, 0, -143), on(36, 0, -134), on(33, 0, -128.4));
go("again-stage", on(26, 0, -127), on(16, 0, -130), on(9, 0, -125.4));
go("cloud", ...[0, 0.35, 0.7, 1].map((k) => cloudAt(k * CLOUD.seconds)));
go("above", on(4, 15, -111), on(-1, 15, -101.6));
go("knots", on(-3.4, 15, -96.4), on(-8.4, 15, -90.6), on(-8, 15, -82));
go("spool", on(-10.6, 15, -70.6), on(-15.4, 15, -64), on(-12, 15, -57.4));
go("lowered", ...[0, 0.35, 0.55, 0.75, 1].map((k) => barAt(k * BAR.seconds)));
go("call", on(-5, 0, -41.4), on(-2.4, 0, -34), on(1.6, 0, -28), on(0, 0, -23));
go("hush", on(0, 0, -20));
go("gate", on(0, 0, -14), on(0, 0, 0));
export const PATH: readonly Spot[] = way;
/** Metres along the way at which each place begins. */
export const S = marks as Readonly<Record<
  | "start" | "stage" | "curtain" | "walk" | "terrace" | "bench" | "gallery" | "steps" | "ring" | "station" | "train" | "paint" | "tins" | "house" | "stair" | "nursery" | "window" | "works" | "key" | "ribbon" | "again" | "pier" | "hand"
  | "quay" | "dominoes" | "hall" | "trap" | "sea" | "pits" | "ship" | "mole" | "cellar" | "back" | "flats" | "hooks" | "again-stage" | "cloud" | "above" | "knots" | "spool" | "lowered" | "call" | "hush" | "gate", number>>;
/** The parts by name, and where each begins. */
export const P = { theatre: 0, walk: 1, bench: 2, carousel: 3, shop: 4, house: 5, works: 6, backwards: 7, dominoes: 8, sea: 9, cellar: 10, wings: 11, crosses: 12, midnight: 13 } as const;
export const PART_AT = [
  0, S.curtain + 1.5, S.bench, S.ring + 13.6, S.paint - 1.2, S.house - 1, S.works, S.ribbon + 14, S.quay + 1, S.trap + 7, S.cellar - 1.5, S.hooks - 4, S.knots + 1, S.hush - 0.5,
] as const;
