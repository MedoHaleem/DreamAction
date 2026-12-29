import { type Floor, outOf, type Pose, type Spot, type Wall } from "../ground";
import { type Beat, clamp, flatGap, type Gift, layZone, type Leap, near, type Orders, passes, type PartOf, smooth, type World } from "../world";
import { deal } from "../blows";
import { block, drags, type Edges, flat, isLive, isPast, parapets, post, say, shovesOver, slope, STANDS, swap, TIPPING, walkTo } from "./rooftops-kit";
import { HOOK, onHook, upTo } from "./rooftops-way";
import { vane } from "./rooftops-wind";
import type { RoofsOwn } from "./rooftops";

/**
 * The third turn of the Loose Rooftops, where the gap opens under him: a house that turns over with him inside, cellars and houses that
 * hang head down, a pair of scales, and a crane with the piece of floor that is missing before the water tower.
 */

// ---------- Where everything is ----------

export const HOUSE: Edges = { x0: 36, x1: 50.1, z0: 134, z1: 149, y: 3 };
export const HUT = { x0: 40.8, x1: 45.2, z0: 139.2, z1: 143.6, door: 0.95, thick: 0.12, high: 2.8 } as const;
const HUT_AT = { x: 43, z: 141.4 };
export const MAIN = { from: { x: 50, y: 3, z: 141.4 }, to: { x: 61.6, y: 0, z: 141.4 }, half: 1.6 } as const;
export const PANTRY: Edges = { x0: 61.4, x1: 77.5, z0: 134.4, z1: 148.4, y: 0 };
/** Small houses that hang head down on chains: where each is, its half sizes, and which way it swings when he lands on it. */
export const HANGING = {
  "house-1": { x: 84.7, y: -1.2, z: 139, hw: 3.2, hd: 3, way: Math.PI / 2 },
  "house-2": { x: 94, y: -2.2, z: 137, hw: 3, hd: 3, way: Math.PI / 2 },
  "house-3": { x: 104, y: -3.2, z: 139.2, hw: 4, hd: 3.8, way: 0 },
  "house-4": { x: 102.6, y: -3.6, z: 149.6, hw: 3, hd: 3, way: 0 },
} as const;
export type HangingName = keyof typeof HANGING;
const HOUSES = Object.keys(HANGING) as HangingName[];
/** How far they swing, how long a swing takes, and in how many seconds half of it is gone. */
export const SWINGS = { far: 1, every: 3.4, fades: 6 } as const;
export const GALLERY: Edges = { x0: 96, x1: 106, z0: 156.2, z1: 172.2, y: -4 };
/** Doors that stand in their frames with nothing behind them. The fifth walks. */
export const DOORS = [{ x: 98.2, z: 160.6 }, { x: 103.4, z: 161.6 }, { x: 99.4, z: 165.8 }, { x: 103.8, z: 168.6 }] as const;
/** Somebody knocks at one door after another; the fifth knock comes from where no door is, and there the first of them stands up. */
export const KNOCKS = { first: 1.2, every: 1.1, fifth: { x: 101.4, z: 169.4 } } as const;
export const SCALES = { x: 101, z: 178, other: 109.6, half: 2.2, low: -4, high: 11, each: 5, fast: 2.6 } as const;
/** Ballast that hangs from his side of the scales, told from the middle of his pan. */
export const SACKS: readonly Spot[] = [{ x: 3.8, y: 2.7, z: 3.6 }, { x: 0.2, y: 3.3, z: 5.1 }, { x: -3.3, y: 2.6, z: 4.4 }];
export const SCAFFOLD: Edges = { x0: 73.1, x1: 98.85, z0: 176, z1: 180, y: 11 };
export const YARD: Edges = { x0: 56.2, x1: 73.2, z0: 171, z1: 185, y: 11 };
export const BRICKS = [{ x: 68.6, z: 174.2, hw: 1.2, hd: 0.55, high: 1.5 }, { x: 61.6, z: 183, hw: 0.55, hd: 1.2, high: 1.5 }, { x: 59, z: 178.6, hw: 0.8, hd: 0.55, high: 1.35 }] as const;
export const MIXER = { x: 70.4, z: 182.6, r: 0.9, high: 1.7 } as const;
/** The brake of the crane, and the pallet over the middle of the yard that comes down when it is shot. */
export const BRAKE = { x: 65.6, z: 177.4, y: 12.55, post: 0.16, warns: 0.9, r: 2.9, points: 55, damage: 14 } as const;
export const HOOKED = { half: TIPPING.half, y: HOOK.y } as const;
/** Seconds until the crane casts off with him, for which it turns, and for which it sets him down. */
export const RIDE = { waits: 1, turns: 21, lowers: 3.6 } as const;

const wallOf = (x: number, z: number, hw: number, hd: number, more: Partial<Wall> = {}): Wall => ({ shape: "box", tag: "hut", x, z, hw, hd, low: HOUSE.y - 0.1, high: HOUSE.y + HUT.high, ...more }) as Wall;
const hutSide = (z: number, name: string): Wall[] => {
  const wide = (HUT.x1 - HUT.x0) / 2;
  const half = (wide - HUT.door) / 2;
  return [
    ...[-1, 1].map((s) => wallOf(HUT_AT.x + s * (HUT.door + half), z, half, HUT.thick)),
    { ...wallOf(HUT_AT.x, z, HUT.door, HUT.thick), low: HOUSE.y + 2.15 }, wallOf(HUT_AT.x, z, HUT.door, HUT.thick * 0.7, { id: name, tag: "hut-door" }),
  ];
};

export const floors: readonly Floor[] = [
  flat(HOUSE, { tag: "turned", open: true }),
  slope(MAIN.from, MAIN.to, MAIN.half, { tag: "main", open: true }),
  flat(PANTRY),
  ...HOUSES.map((mover): Floor => ({ shape: "box", mover, tag: "hanging", open: true, x: 0, z: 0, hw: HANGING[mover].hw, hd: HANGING[mover].hd, y: 0 })),
  flat(GALLERY),
  ...["pan-a", "pan-b"].map((mover): Floor => ({ shape: "box", mover, tag: "pan", x: 0, z: 0, hw: SCALES.half, hd: SCALES.half, y: 0 })),
  flat(SCAFFOLD),
  flat(YARD, { tag: "yard", open: true }),
  // The ropes of the hook run down to its corners and hold whoever slides.
  { shape: "box", id: "hook", mover: "hook", tag: "hook", x: 0, z: 0, hw: HOOKED.half, hd: HOOKED.half, y: 0 },
];

export const walls: readonly Wall[] = [
  ...parapets(HOUSE, [["x0", 139.7, 143.1], ["x1", 139.7, 143.1], ["z0", -999, 999], ["z1", -999, 999]]),
  ...[HUT.x0, HUT.x1].map((x) => wallOf(x, HUT_AT.z, HUT.thick, (HUT.z1 - HUT.z0) / 2)),
  ...hutSide(HUT.z1, "hut-north"), ...hutSide(HUT.z0, "hut-south"),
  // What stands on the roof, and what stands there once it is the cellar.
  ...[block("chimney", 37.9, 136.4, 0.8, 0.6, HOUSE.y, 2.5), block("chimney", 47.7, 146.3, 0.6, 0.8, HOUSE.y, 2.5), block("vent", 47.4, 136.6, 0.7, 0.6, HOUSE.y, 1.1),
    // Fire walls on both sides of the hut: there is no way on but through it.
    block("firewall", 38.4, HUT.z0, 2.4, 0.14, HOUSE.y, 2.2), block("firewall", 47.65, HUT.z1, 2.45, 0.14, HOUSE.y, 2.2)].map((wall): Wall => ({ ...wall, id: "top" })),
  ...[post("pipe", 38.6, 146.2, 0.32, HOUSE.y, 3.2), post("boiler", 38.2, 137.4, 0.95, HOUSE.y, 2.3), block("coal", 47.5, 146.6, 1.4, 0.9, HOUSE.y, 1), post("pipe", 46.9, 134.9, 0.3, HOUSE.y, 3.2)].map((wall): Wall => ({ ...wall, id: "low" })),
  { shape: "box", id: "grille", tag: "grille", see: true, x: 50, z: 141.4, hw: 0.06, hd: 1.7, low: HOUSE.y - 0.2, high: HOUSE.y + 2.2 },
  block("cupboard", 64, 147.7, 1.6, 0.45, PANTRY.y, 2.3), block("cupboard", 74.8, 135.1, 1.5, 0.45, PANTRY.y, 2.3), block("stove", 62.3, 135.7, 0.7, 0.9, PANTRY.y, 1.5), block("shelf", 69.6, 148, 1.8, 0.3, PANTRY.y, 1.9),
  { ...block("stub", -2.7, -2.5, 0.55, 0.55, 0, 1.4), mover: "house-3" }, { ...block("stub", 2.6, 2.3, 0.55, 0.55, 0, 1.4), mover: "house-3" },
  { ...block("stub", -2, 1.9, 0.45, 0.45, 0, 1.2), mover: "house-1" }, { ...block("stub", 1.9, -1.9, 0.45, 0.45, 0, 1.2), mover: "house-2" },
  ...DOORS.map(({ x, z }) => block("door", x, z, 0.75, 0.13, GALLERY.y, 2.4)),
  ...BRICKS.map(({ x, z, hw, hd, high }) => block("bricks", x, z, hw, hd, YARD.y, high)),
  post("mixer", MIXER.x, MIXER.z, MIXER.r, YARD.y, MIXER.high),
  post("brake", BRAKE.x, BRAKE.z, BRAKE.post, YARD.y, 1.35),
  block("hoarding", 73.05, 173.2, 0.12, 2.1, YARD.y, 2.1), block("hoarding", 73.05, 182.8, 0.12, 2.1, YARD.y, 2.1), block("hoarding", 66, 184.9, 4, 0.12, YARD.y, 2.1),
];

export const movers: Record<string, Pose> = {
  ...Object.fromEntries(HOUSES.map((name): [string, Pose] => [name, { x: HANGING[name].x, y: HANGING[name].y, z: HANGING[name].z, turn: 0 }])),
  "pan-a": { x: SCALES.x, y: SCALES.low, z: SCALES.z, turn: 0 }, "pan-b": { x: SCALES.other, y: SCALES.high, z: SCALES.z, turn: 0 },
  hook: { ...onHook(HOOK.from), y: HOOK.y, turn: 0 },
};
/** Where a mover takes him along the way. */
export const rides: Readonly<Record<string, readonly Spot[]>> = {
  "pan-a": [0, 1, 2, 3, 4, 5, 6].map((i) => ({ x: SCALES.x, y: SCALES.low + 2.5 * i, z: SCALES.z })),
  hook: [...Array.from({ length: 25 }, (_, i): Spot => ({ ...onHook(HOOK.from + ((HOOK.to - HOOK.from) * i) / 24), y: HOOK.y })), { x: TIPPING.x, y: 8, z: TIPPING.z }, { x: TIPPING.x, y: 5, z: TIPPING.z }],
};

/** Those over the houses go along with them; the others lie where they are. */
export const leaps: readonly Leap[] = [
  { id: "leap-turned", from: { x: 31.5, y: 3.4, z: 141.4 }, to: { x: 37.1, y: HOUSE.y, z: 141.4 }, wide: 1.6 },
  { id: "leap-house-1", from: { x: 77.5, y: 0, z: 141 }, to: { x: 82.6, y: -1.2, z: 139.8 }, wide: 2 },
  { id: "leap-house-2", from: { x: 87.9, y: -1.2, z: 138.2 }, to: { x: 92.1, y: -2.2, z: 137.8 }, wide: 1.9 },
  { id: "leap-house-3", from: { x: 97, y: -2.2, z: 138 }, to: { x: 101.1, y: -3.2, z: 138.4 }, wide: 1.9 },
  { id: "leap-house-4", from: { x: 102.8, y: -3.2, z: 143 }, to: { x: 102.6, y: -3.6, z: 147.7 }, wide: 1.9 },
  { id: "leap-gallery", from: { x: 102.2, y: -3.6, z: 152.6 }, to: { x: 101.6, y: GALLERY.y, z: 157.3 }, wide: 1.9 },
  { id: "leap-scales", from: { x: 101, y: GALLERY.y, z: GALLERY.z1 }, to: { x: 101, y: SCALES.low, z: 176.9 }, wide: 1.6 },
  { id: "leap-hook", from: { x: YARD.x0, y: YARD.y, z: 174.7 }, to: { x: 52, y: HOOK.y, z: 174.7 }, wide: 2 },
];

export const gifts: readonly Gift[] = [
  // From the end of the pantry on never more than fifty metres from one heart to the next.
  { what: "heart", x: 75.6, y: PANTRY.y, z: 142.6 }, { what: "star", x: 66.2, y: PANTRY.y, z: 145.4 },
  { what: "heart", x: 98, y: GALLERY.y, z: 157.8 }, { what: "heart", x: 91, y: SCAFFOLD.y, z: 178 }, { what: "star", x: 84, y: SCAFFOLD.y, z: 178 },
  { what: "heart", x: 57.4, y: YARD.y, z: 172.4 },
  // In the way of the slab that the crane swings along.
  { what: "heart", ...onHook(HOOK.from + (HOOK.to - HOOK.from) * 0.5), y: HOOK.y }, { what: "heart", x: 13.7, y: 4.1, z: 161.6 },
];
export const off = ["low", "leap-house-4", "leap-scales", "leap-hook", "tipping"] as const;

// ---------- Beats ----------

export const parts: readonly PartOf[] = [
  { name: "The Turning House", at: upTo(37, 3, 141.4, 0.1), line: "Mind the ceiling." },
  { name: "Hanging Cellars", at: upTo(61.5, 0, 141.4, 0.1), plain: true, line: "Down here is up there." },
  { name: "Gallery of Doors", at: upTo(101, -4, 157.6, 0.1), line: "One of them has teeth." },
  { name: "Crane Yard", at: upTo(72.6, 11, 178, -0.4), plain: true, line: "The crane is still hard at work." },
  { name: "The Last Slab", at: upTo(13.7, 3.8, 155.3, -1.2), line: "Hold steady—not still." },
];
export const beats: readonly Beat[] = [
  { id: "missing", part: 8, at: upTo(37, 3, 141.4, 0.1), idea: "The last piece is missing: the tower close by, a hole where the way should lead to it, and the slab for it high up on the hook of the crane.", says: "The last bridge slab is missing—it hangs from the crane above.", until: { seconds: 2.5 } },
  {
    id: "breath", part: 8, after: "missing", idea: "It draws breath: Mouth-Bellows stands at the open edge and draws him towards itself and the gap behind it, round the walls of a hut.", says: "Keep the hut walls between you and its pulling breath!",
    comes: [{ who: "wheezer", x: 43, z: 147.2, y: HOUSE.y }, { who: "teeth", x: 48.6, z: 147, y: HOUSE.y, after: 2.7 }, { who: "teeth", x: 48.6, z: 145.2, y: HOUSE.y, after: 2.9 }, { who: "washing", x: 38.6, z: 137, y: HOUSE.y + 1.6, after: 4.9 }, { who: "washing", x: 48.4, z: 137, y: HOUSE.y + 1.6, after: 5.6 }, { who: "washing", x: 48.6, z: 143, y: HOUSE.y + 1.6, after: 2.3 }, { who: "teeth", x: 38, z: 145, y: HOUSE.y, after: 5 }, { who: "teeth", x: 38, z: 146.6, y: HOUSE.y, after: 5.2 }, { who: "wheezer", x: 48.4, z: 146.4, y: HOUSE.y, after: 4.1 }], most: 9, then: { removes: ["hut-north"] },
  },
  { id: "turns-over", part: 8, after: "breath", idea: "The house turns over with him in its hut: the lamp swings up to the ceiling, the moon goes past the hatch, and the far door opens on the same place, which is the cellar now.", says: "Hold fast—the entire house is flipping upside down!", until: { flag: "turned" }, then: { removes: ["hut-north", "hut-south", "top"], adds: ["low"] } },
  {
    id: "pit", part: 8, after: "turns-over", idea: "The gap that walks: a hole in this floor gets up, and whoever is pushed over its rim is gone, the jaws as well.", says: "A walking pit—shove them over its rim before it takes you!",
    comes: [{ who: "wellwalker", x: 40, z: 135.8, y: HOUSE.y }, { who: "teeth", x: 48.6, z: 144.4, y: HOUSE.y, after: 1.2 }, { who: "teeth", x: 48.4, z: 137.6, y: HOUSE.y, after: 2 }, { who: "teeth", x: 38.4, z: 140.4, y: HOUSE.y, after: 2.3 }, { who: "teeth", x: 48.8, z: 139, y: HOUSE.y, after: 2.7 }, { who: "washing", x: 48, z: 143.6, y: HOUSE.y + 1.6, after: 1.8 }, { who: "washing", x: 48, z: 137, y: HOUSE.y + 1.6, after: 3.2 }, { who: "washing", x: 39, z: 146, y: HOUSE.y + 1.6, after: 5.6 }, { who: "washing", x: 48, z: 138, y: HOUSE.y + 1.6, after: 7 }, { who: "teeth", x: 38.4, z: 143, y: HOUSE.y, after: 4.1 }, { who: "weathercock", x: 48, z: 146.4, y: HOUSE.y, after: 3.6 }, { who: "teeth", x: 47.6, z: 139, y: HOUSE.y, after: 4.3 },
      // A second hole gets up on the other side of the hut.
      { who: "wellwalker", x: 47, z: 140, y: HOUSE.y, after: 5, left: 8 }, { who: "teeth", x: 38.4, z: 140.4, y: HOUSE.y, after: 7, left: 7 }, { who: "washing", x: 48, z: 143.6, y: HOUSE.y + 1.6, after: 8, left: 6 }], most: 9,
    then: { removes: ["grille"] },
  },
  { id: "main", part: 8, after: "pit", idea: "The burst main: down the back of a water pipe, and at two cracks a jet stands across the way and drops for two seconds.", says: "Dash past the burst pipe the moment each jet drops.", until: { reach: upTo(61.5, 0, 141.4, -0.2) } },
  { id: "pantry", part: 9, at: upTo(61.5, 0, 141.4, 1.2), idea: "The pantry on its head: a laid table hangs from above, a candle burns downwards, and drops fall up to where the tower stands.", until: { seconds: 4 } },
  { id: "swing", part: 9, at: upTo(77.2, 0, 141.4, -1.5), idea: "Hanging houses: his own landing sets each one swinging, and he goes on as it swings forward or waits one swing.", says: "Your landing sets the house swinging—leap on the upswing!", until: { reach: upTo(101, -4, 157.6, -0.4) } },
  {
    id: "lodger", part: 9, at: upTo(104, -3.2, 139.4, -3), idea: "Somebody lives here: on the third house stands what was wrapped away under it, and a push sends it over the eaves.", says: "Someone was waiting under the eaves—knock it off the roof!",
    comes: [{ who: "swaddler", x: 105.6, z: 140.6, y: -3.2 }, { who: "teeth", x: 101.2, z: 141.8, y: -3.2, after: 5 }, { who: "teeth", x: 106.8, z: 136.6, y: -3.2, after: 5.5 }], then: { adds: ["leap-house-4"] },
  },
  { id: "count", part: 10, at: upTo(101, -4, 157.6, 0.4), idea: "A breath, and a sum: door after door is knocked at from behind, and a thread of light stands round it for a moment. Four doors, and five knocks: the last comes from where there is none.", says: "Count the doors—five knocks, and only four frames.", until: { seconds: KNOCKS.first + KNOCKS.every * 4 + 1.4 } },
  {
    id: "doors", part: 10, after: "count", idea: "Doors stand in their frames with nothing behind them, three are no doors and walk, and out of the paper on another something stares.", says: "Watch the frames—three of them walk, and one stares.",
    // In three turns: whoever is slow meets the next ones only when most of the last have gone.
    comes: [
      { who: "latchjaw", ...KNOCKS.fifth, y: GALLERY.y, heading: Math.PI }, { who: "eyewall", x: 103.8, z: 168, y: GALLERY.y + 0.3, heading: Math.PI, own: { hangs: true }, after: 1.5 },
      { who: "latchjaw", x: 99, z: 163, y: GALLERY.y, after: 2.5 }, { who: "teeth", x: 104.6, z: 158.4, y: GALLERY.y, after: 3.6 }, { who: "teeth", x: 97.4, z: 170.6, y: GALLERY.y, after: 3.8 },
      { who: "latchjaw", x: 98, z: 170.4, y: GALLERY.y, after: 5, left: 4 }, { who: "teeth", x: 104.6, z: 163.6, y: GALLERY.y, after: 5.6, left: 5 }, { who: "teeth", x: 97.4, z: 158.4, y: GALLERY.y, after: 5.8, left: 6 }, { who: "washing", x: 104, z: 171, y: GALLERY.y + 1.6, after: 6.5, left: 5 },
      { who: "washing", x: 98, z: 158, y: GALLERY.y + 1.6, after: 8.5, left: 4 }, { who: "latchjaw", x: 104, z: 160, y: GALLERY.y, after: 10, left: 5 },
    ], most: 8, then: { adds: ["leap-scales"] },
  },
  { id: "scales", part: 10, after: "doors", at: upTo(101, -4, 178, -1.5), idea: "The scales: he stands on one pan, three sacks of ballast hang from its side, and each that he shoots off lets it rise by five metres.", says: "Shoot the hanging ballast sacks to lift your pan!", until: { flag: "weighed" } },
  { id: "above", part: 10, after: "scales", at: upTo(101, 11, 178, 1), idea: "Above everything: along a scaffold he looks down on the water tower for the first time, and it has turned its hatch this way.", says: "Look down—the water tower has turned its hatch toward you.", until: { seconds: 5 } },
  {
    id: "yard", part: 11, at: upTo(72.6, 11, 178, 1.2), idea: "The crane yard: the arrow says where not to stand, the horn says not to shoot too much, the bellows says not to stand in the open; and a brake in the middle drops a load of bricks on whoever is there.", says: "Shoot the central brake to drop the brick pallet on them!",
    comes: [{ who: "wheezer", x: 60.4, z: 173.6, y: YARD.y }, { who: "weathercock", x: 63.4, z: 181.2, y: YARD.y, own: { wind: vane }, after: 1.5 }, { who: "earhorn", x: 58, z: 181.4, y: YARD.y, after: 1.8 }, { who: "washing", x: 71, z: 180, y: YARD.y + 2, after: 3.6 }, { who: "washing", x: 66, z: 172.6, y: YARD.y + 2, after: 5.5 }, { who: "washing", x: 59, z: 176, y: YARD.y + 2, after: 7 }, { who: "weathercock", x: 70.8, z: 179.4, y: YARD.y, own: { wind: vane }, after: 4.1 }, { who: "washing", x: 71, z: 173, y: YARD.y + 2, after: 3.2 }, { who: "washing", x: 58, z: 181, y: YARD.y + 2, after: 8 }, { who: "weathercock", x: 58, z: 178, y: YARD.y, own: { wind: vane }, after: 10, left: 4 }, { who: "chimekeeper", x: 60.4, z: 173.6, y: YARD.y, own: { first: "cogs" }, after: 7, left: 6 }], most: 9, then: { adds: ["leap-hook"] },
  },
  { id: "hook", part: 11, after: "yard", at: upTo(onHook(HOOK.from).x, HOOK.y, onHook(HOOK.from).z, -2.5), idea: "On the hook: the crane swings the slab with him on it past the red moon and close beside the head of the water tower, whose hatch turns after him.", says: "Going down—the crane swings you past the red moon.", until: { flag: "landed" }, then: { removes: ["hook"], adds: ["tipping"] } },
  {
    id: "overhead", part: 11, after: "yard", at: upTo(onHook(HOOK.from).x, HOOK.y, onHook(HOOK.from).z, 14), idea: "Passengers: two sheets come down the ropes of the hook while the slab still hangs, and it swings under every step.", says: "Watch the cables—you aren't the only passenger aboard!", most: 1,
    comes: [{ who: "washing", x: 0, z: 0, y: HOOK.y + 3 }, { who: "washing", x: 1, z: 0, y: HOOK.y + 3, after: 2 }],
  },
  { id: "hush", part: 12, after: "stand", idea: "Nothing moves: the plank lies, a heart lies on it, the lines hang straight, and one drop falls.", until: { seconds: 6 } },
];

// ---------- What moves ----------

/** Seconds: the door falls shut, the house goes round, the far door opens. */
export const TURNS = { shuts: 0.5, from: 0.9, to: 3.5, opens: 3.9 } as const;
/** Jets of the burst main, by how far down it they are; each stands across it and then drops. */
export const JETS = { at: [{ x: 53.8, late: 0 }, { x: 58.2, late: 1.6 }], every: 4, stands: 2, damage: 8 } as const;
export interface UnderOwn {
  /** Seconds since he stood in the hut and the door fell shut, or null. */
  turns: number | null;
  /** The clock of the jets. */
  jets: number;
  /** Seconds since he landed on each hanging house, or null. */
  swings: Record<HangingName, number | null>;
  /** The sacks that still hang, by their bolts, or null once cut. */
  sacks: (number | null)[] | null;
  /** The brake: its bolt; then the seconds since it was shot; null before the yard. */
  brake: { bolt: number } | { gone: number } | null;
  /** Seconds of the ride, and those of the setting down, or null before them. */
  ride: number | null;
  lowers: number | null;
  /** How the slab on the hook leans, as the tipping floor does. */
  sway: { x: number; z: number; vx: number; vz: number };
}
export const createUnder = (w: World): UnderOwn => {
  if (isPast(w, "scales")) [w.movers["pan-a"]!.now.y, w.movers["pan-b"]!.now.y] = [SCALES.high, SCALES.low];
  return {
    turns: isPast(w, "turns-over") ? 99 : null, jets: 0, swings: { "house-1": null, "house-2": null, "house-3": null, "house-4": null },
    sacks: null, brake: null, ride: isPast(w, "hook") ? RIDE.waits + RIDE.turns : null, lowers: isPast(w, "hook") ? RIDE.lowers : null, sway: { x: 0, z: 0, vx: 0, vz: 0 },
  };
};
export const jetStands = (clock: number, late: number): boolean => (((clock - late) % JETS.every) + JETS.every) % JETS.every < JETS.stands;
export const mainAt = (x: number): number => MAIN.from.y + ((MAIN.to.y - MAIN.from.y) * (x - MAIN.from.x)) / (MAIN.to.x - MAIN.from.x);

function moveTurning(w: World<RoofsOwn>, dt: number): void {
  const { hero, own: { under } } = w;
  if (!isLive(w, "turns-over")) return;
  if (under.turns === null) {
    if (Math.abs(hero.x - HUT_AT.x) > 1.5 || Math.abs(hero.z - HUT_AT.z) > 1.5) return;
    under.turns = 0;
    swap(w, "hut-north", true);
    say(w, "door-falls", { ...HUT_AT, y: HOUSE.y + 1 }, 1.6);
    return;
  }
  const was = under.turns;
  under.turns += dt;
  if (passes(was, dt, TURNS.from)) say(w, "turns-over", { ...HUT_AT, y: HOUSE.y + 1 }, 2);
  // He is thrown about a little, and never off his feet.
  const k = (under.turns - TURNS.from) / (TURNS.to - TURNS.from);
  if (k > 0 && k < 1 && hero.on) drags(hero, 1.3 * Math.sin(k * Math.PI * 2), 0, 0.09, dt);
  if (passes(was, dt, TURNS.opens)) {
    say(w, "door-opens", { x: HUT_AT.x, y: HOUSE.y + 1, z: HUT.z0 }, 1.4);
    w.flags.add("turned");
  }
}

function moveJets(w: World<RoofsOwn>, dt: number): void {
  const { hero, own: { under } } = w;
  if (hero.x < 47 || hero.x > 66 || hero.y > 6 || !isPast(w, "pit")) return;
  const was = under.jets;
  under.jets += dt;
  for (const { x, late } of JETS.at) {
    if (!jetStands(under.jets, late) || jetStands(was, late)) continue;
    const at = { x, y: mainAt(x), z: MAIN.from.z };
    layZone(w, null, at, { kind: "jet", hw: 0.4, hd: MAIN.half, warn: 0.35, lasts: JETS.stands - 0.35, damage: JETS.damage, every: 0.9, push: 5, tall: 2 });
    say(w, "jet", at, 1.2);
  }
}

/** Farthest from edge to edge that he leaps between two houses. */
const REACH = 4;
function moveHouses(w: World<RoofsOwn>, dt: number): void {
  const { hero, own: { under } } = w;
  if (hero.x < 74 || hero.y > 6) return;
  const at = (name: HangingName): Pose => w.movers[name]!.now;
  for (const name of HOUSES) {
    const { x, y, z, way } = HANGING[name];
    const t = under.swings[name];
    if (hero.on?.mover === name) {
      if (t === null) say(w, "swings", { x, y, z }, 1.2);
      under.swings[name] = (t ?? 0) + dt;
    } else if (t !== null) under.swings[name] = t > 14 ? null : t + dt;
    const clock = under.swings[name] ?? 0;
    // Nobody waits on it for ever: when it has hung still for long, it is as if he had never landed.
    const off = SWINGS.far * Math.sin((clock / SWINGS.every) * Math.PI * 2) * 2 ** (-clock / SWINGS.fades);
    Object.assign(at(name), { x: x + Math.sin(way) * off, z: z + Math.cos(way) * off, y: y - 0.12 * Math.abs(off) });
  }
  const [a, b, c, d] = [at("house-1"), at("house-2"), at("house-3"), at("house-4")];
  const joins = (id: string, gap: number, from: Partial<Spot>, to: Partial<Spot>, may = true): void => {
    const leap = w.level.leaps!.find((one) => one.id === id)!;
    if (hero.leap?.over.to === leap.to) return void Object.assign(leap.to, to);
    swap(w, id, may && gap <= REACH);
    Object.assign(leap.from, from);
    Object.assign(leap.to, to);
  };
  joins("leap-house-1", a.x - HANGING["house-1"].hw - PANTRY.x1, {}, { x: a.x - 2.1, y: a.y });
  joins("leap-house-2", b.x - 3 - (a.x + 3.2), { x: a.x + 3.2, y: a.y }, { x: b.x - 1.9, y: b.y });
  joins("leap-house-3", c.x - 4 - (b.x + 3), { x: b.x + 3, y: b.y }, { x: c.x - 2.9, y: c.y });
  joins("leap-house-4", d.z - 3 - (c.z + 3.8), { z: c.z + 3.8, y: c.y }, { z: d.z - 1.9, y: d.y }, isPast(w, "lodger"));
  joins("leap-gallery", GALLERY.z0 - (d.z + 3), { z: d.z + 3, y: d.y }, {});
  for (const foe of [...w.foes]) if (foe.beat === "lodger") {
    foe.home = { x: c.x, y: c.y, z: c.z };
    shovesOver(w, foe, c, HANGING["house-3"].hw, HANGING["house-3"].hd);
  }
}

const isHere = (w: World, id: number): boolean => w.bolts.some((bolt) => bolt.id === id);
/** Something amber that can be shot. */
function hangs(w: World, at: Spot, kind: string, health: number, r: number): number {
  const id = w.ids++;
  w.bolts.push({ id, kind, by: -1, ...at, was: { ...at }, vx: 0, vy: 0, vz: 0, r, damage: 0, t: 0, lasts: Infinity, weight: 0, homes: 0, health, leaves: null, ghost: true, push: 0 });
  return id;
}
export const sackAt = (w: World<RoofsOwn>, i: number): Spot => {
  const { x, y, z } = SACKS[i]!;
  const { now } = w.movers["pan-a"]!;
  const { sign, force, way } = w.own.wind;
  // They sway a little, and in the wind much.
  const off = 0.12 * Math.sin(w.time * 1.4 + i) + (0.2 * sign + 0.9 * force) * Math.sin(way) * Math.sin(w.time * 2.6 + i * 1.3) ** 2;
  return { x: now.x + x + off, y: now.y + y, z: now.z + z };
};
function moveScales(w: World<RoofsOwn>, dt: number): void {
  const { hero, own: { under } } = w;
  const [a, b] = [w.movers["pan-a"]!.now, w.movers["pan-b"]!.now];
  if (isLive(w, "scales")) {
    if (!under.sacks) {
      if (hero.on?.mover !== "pan-a") return;
      under.sacks = SACKS.map((_, i) => hangs(w, sackAt(w, i), "sack", 14, 0.42));
      say(w, "pan", a);
    }
    under.sacks.forEach((id, i) => {
      if (id === null) return;
      const bolt = w.bolts.find((one) => one.id === id);
      if (bolt) return void Object.assign(bolt, sackAt(w, i));
      under.sacks![i] = null;
      say(w, "sack-falls", sackAt(w, i), 1.2);
      say(w, "pan", a, 1.3);
    });
    const to = SCALES.low + SCALES.each * under.sacks.filter((id) => id === null).length;
    a.y = Math.min(to, a.y + clamp((to - a.y) * 1.8 + 0.15, 0, SCALES.fast) * dt);
    b.y = SCALES.low + SCALES.high - a.y;
    if (a.y >= SCALES.high - 0.01) {
      a.y = SCALES.high;
      w.flags.add("weighed");
      say(w, "docks", a);
    }
  }
}

/** While he counts the doors. */
function moveKnocks(w: World<RoofsOwn>, dt: number): void {
  if (!isLive(w, "count")) return;
  const t = w.time - w.beats.count!.begun!;
  [...DOORS, KNOCKS.fifth].forEach(({ x, z }, i) => {
    if (passes(t - dt, dt, KNOCKS.first + KNOCKS.every * i)) say(w, i < DOORS.length ? "knock" : "fifth-knock", { x, y: GALLERY.y, z }, 1.4);
  });
}

function moveYard(w: World<RoofsOwn>, dt: number): void {
  const { own: { under } } = w;
  if (isLive(w, "yard") && under.brake === null) under.brake = { bolt: hangs(w, { x: BRAKE.x, y: BRAKE.y, z: BRAKE.z }, "brake", 10, 0.3) };
  const { brake } = under;
  if (!brake) return;
  if ("bolt" in brake) {
    if (isPast(w, "yard")) w.bolts = w.bolts.filter(({ id }) => id !== brake.bolt);
    if (isHere(w, brake.bolt)) return;
    under.brake = { gone: 0 };
    if (isPast(w, "yard")) return void (under.brake = { gone: 99 });
    say(w, "brake", BRAKE, 1.6);
    layZone(w, null, { x: BRAKE.x, y: YARD.y, z: BRAKE.z }, { kind: "bricks", r: BRAKE.r, warn: BRAKE.warns, lasts: 0.12, damage: BRAKE.damage, push: 5 });
    return;
  }
  const was = brake.gone;
  brake.gone += dt;
  if (!passes(was, dt, BRAKE.warns)) return;
  say(w, "bricks", { x: BRAKE.x, y: YARD.y, z: BRAKE.z }, 2);
  for (const foe of [...w.foes]) if (flatGap(foe, BRAKE) < BRAKE.r + 0.3 && Math.abs(foe.y - YARD.y) < 3) deal(w, foe, "rupture", { points: BRAKE.points });
}

/** What each of his fellow passengers weighs on the hook, he being 1. */
const PASSENGER = 0.6;
function moveHook(w: World<RoofsOwn>, dt: number): void {
  const { hero, own: { under } } = w;
  const { now, was } = w.movers.hook!;
  if (under.lowers !== null && under.lowers >= RIDE.lowers) return;
  if (under.ride === null) {
    if (hero.on?.mover !== "hook") return;
    under.ride = 0;
    say(w, "hook-takes", now, 1.5);
  }
  const before = under.ride;
  under.ride += dt;
  if (passes(before, dt, RIDE.waits)) say(w, "hook-goes", now, 1.5);
  // It starts and stops gently, and goes evenly in between.
  const u = clamp((under.ride - RIDE.waits) / RIDE.turns, 0, 1);
  const k = u < 0.15 ? (u * u) / 0.3 : u > 0.85 ? 0.85 - (1 - u) ** 2 / 0.3 : u - 0.075;
  Object.assign(now, onHook(HOOK.from + (HOOK.to - HOOK.from) * (k / 0.85)));
  // They come down the ropes, the first on the side that he does not look at.
  const beat = w.beats.overhead!;
  const side = Math.sin(hero.yaw) > 0 ? -1 : 1;
  beat.queue = beat.queue.map((one) => ({ ...one, x: now.x + 3.6 * side * (one.after ? -1 : 1), z: now.z - 3.2, y: now.y + 2.4 }));
  // Whatever hangs in the air above it goes along with it.
  for (const foe of w.foes) if (foe.beat === "overhead") Object.assign(foe, { x: foe.x + now.x - was.x, z: foe.z + now.z - was.z, home: { x: now.x, y: now.y, z: now.z } });
  const bodies = [{ at: hero, weight: 1 }, ...w.foes.filter((foe) => foe.beat === "overhead").map((foe) => ({ at: foe, weight: PASSENGER }))].filter(({ at }) => Math.abs(at.x - now.x) < HOOKED.half + 1 && Math.abs(at.z - now.z) < HOOKED.half + 1);
  const { sway } = under;
  const [mx, mz] = bodies.reduce(([x, z], { at, weight }) => [x + (at.x - now.x) * weight, z + (at.z - now.z) * weight], [0, 0]);
  sway.vx += ((clamp(-mx * 0.014, -0.09, 0.09) - sway.x) * 5 - sway.vx * 1.5) * dt;
  sway.vz += ((clamp(-mz * 0.014, -0.09, 0.09) - sway.z) * 5 - sway.vz * 1.5) * dt;
  [sway.x, sway.z] = [sway.x + sway.vx * dt, sway.z + sway.vz * dt];
  if (hero.on?.mover === "hook" && !hero.leap) drags(hero, -sway.x * 9, -sway.z * 9, 0.09, dt);
  if (u >= 1 && isPast(w, "overhead")) {
    const t = under.lowers ?? 0;
    if (t === 0) say(w, "hook-lowers", now, 1.5);
    under.lowers = t + dt;
    now.y = HOOK.y + (TIPPING.y - HOOK.y) * smooth(0, RIDE.lowers, under.lowers);
    if (under.lowers >= RIDE.lowers) {
      now.y = TIPPING.y;
      Object.assign(sway, { x: 0, z: 0, vx: 0, vz: 0 });
      w.flags.add("landed");
      say(w, "docks", now, 1.8);
    }
  } else now.y = near(now.y, HOOK.y - 0.25 * Math.abs(sway.x) * 4, 0.2, dt);
}

export function moveUnder(w: World<RoofsOwn>, dt: number): void {
  moveTurning(w, dt);
  moveJets(w, dt);
  moveHouses(w, dt);
  moveKnocks(w, dt);
  moveScales(w, dt);
  moveYard(w, dt);
  moveHook(w, dt);
}

// ---------- The machine that plays it ----------

export function pilotUnder(w: World<RoofsOwn>, draft: Orders): Orders | null {
  const { hero, own: { under } } = w;
  const on = hero.on?.mover;
  if (w.foes.length) return null;
  if (isLive(w, "turns-over") && under.turns !== null) return walkTo(w, draft, HUT_AT, 0.3);
  if (hero.on?.tag === "turned" && !isPast(w, "turns-over") && !isLive(w, "missing")) {
    // Round the corner of the hut to its door, and in; the end of the way lies near as well, but behind a wall.
    if (hero.z < HUT.z1 + 0.6 && hero.x < HUT.x0) return walkTo(w, draft, { x: 39.4, z: 146.3 });
    if (hero.z > HUT.z1 - 0.3) return walkTo(w, draft, Math.abs(hero.x - HUT_AT.x) > 0.5 ? { x: HUT_AT.x, z: 145.4 } : HUT_AT);
  }
  if (hero.on?.tag === "main") {
    // He stops before a jet that stands, or is about to, and runs as it drops.
    const next = JETS.at.find(({ x }) => x > hero.x - 0.3);
    if (next && next.x - hero.x < 2.4) {
      const left = (((under.jets - next.late) % JETS.every) + JETS.every) % JETS.every;
      if (left < JETS.stands + 0.1 || left > JETS.every - 0.7) return hero.x > next.x - 1.2 ? walkTo(w, draft, { x: next.x - 1.6, z: 141.4 }) : { ...draft, ...STANDS };
    }
    return walkTo(w, draft, { x: 63, z: 141.4 });
  }
  if (on !== undefined && on in HANGING) {
    const name = on as HangingName;
    const id = ({ "house-1": "leap-house-2", "house-2": "leap-house-3", "house-3": "leap-house-4", "house-4": "leap-gallery" } as const)[name];
    const { from, to } = w.level.leaps!.find((leap) => leap.id === id)!;
    const back = outOf(w.movers[name]!.now, { x: -Math.sin(HANGING[name].way), y: 0, z: -Math.cos(HANGING[name].way) });
    const along = HANGING[name].way === 0 ? Math.abs(hero.x - from.x) : Math.abs(hero.z - from.z);
    if (w.off.has(id)) return walkTo(w, draft, back, 0.4);
    // Out from behind the stub in the corner first.
    const { now } = w.movers[name]!;
    if (name === "house-3" && hero.x > now.x + 1.4) return walkTo(w, draft, hero.z > now.z + 2.8 ? { x: now.x + 1, z: hero.z } : hero.z > now.z + 1 ? { x: hero.x, z: now.z } : { x: now.x, z: now.z });
    return walkTo(w, draft, along > 1 ? { x: (from.x * 2 + back.x) / 3, z: (from.z * 2 + back.z) / 3 } : to);
  }
  if (on === "pan-a" && !isPast(w, "scales")) return walkTo(w, draft, { x: SCALES.x, z: SCALES.z }, 0.4);
  if (on === "hook") return walkTo(w, draft, w.movers.hook!.now, 0.5);
  return null;
}
