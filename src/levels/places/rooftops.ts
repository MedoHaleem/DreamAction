import { meeting } from "../meets/rooftops";
import { castRay, type Floor, type FloorBox, outOf, type Pose, type Spot, type Wall } from "../ground";
import {
  type Arrival, clamp, headingTo, layZone, type Leap, type Level, moodOf, near, type Orders, passes, sees, smooth, STEP, turnTo, type World,
} from "../world";
import { barOf } from "../bars";
import { fell } from "../blows";

/**
 * The Loose Rooftops. Its own rule is the gap: everything hangs over nothing. Planks give, roofs drift past one another,
 * wind blows towards the open edge, slabs break off, and one floor tips to wherever most of them stand.
 */

// ---------- Where everything is ----------

type Side = "x0" | "x1" | "z0" | "z1";
/** Where a parapet is left out: on which side, and from where to where along it. */
type Hole = readonly [side: Side, from: number, to: number];
export interface Edges {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y: number;
}
const flat = ({ x0, x1, z0, z1, y }: Edges, more: Partial<FloorBox> = {}): FloorBox => ({ shape: "box", x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, y, ...more });
const PARAPET = { wide: 0.3, high: 0.55 };
/** Low walls along the edges of a roof, except for its holes. */
function parapets({ x0, x1, z0, z1, y }: Edges, holes: readonly Hole[] = [], more: { id?: string; mover?: string } = {}): Wall[] {
  const half = PARAPET.wide / 2;
  return (["x0", "x1", "z0", "z1"] as const).flatMap((side) => {
    const across = side[0] === "x";
    let [from, to] = across ? [z0, z1] : [x0, x1];
    const runs: [number, number][] = [];
    for (const [, a, b] of holes.filter((hole) => hole[0] === side).sort((p, q) => p[1] - q[1])) {
      if (a > from) runs.push([from, a]);
      from = Math.max(from, b);
    }
    if (from < to) runs.push([from, to]);
    const on = { x0: x0 + half, x1: x1 - half, z0: z0 + half, z1: z1 - half }[side];
    return runs.map(([a, b]): Wall => ({
      shape: "box", tag: "parapet", low: y - 0.2, high: y + PARAPET.high, ...more,
      ...(across ? { x: on, z: (a + b) / 2, hw: half, hd: (b - a) / 2 } : { x: (a + b) / 2, z: on, hw: (b - a) / 2, hd: half }),
    }));
  });
}
const block = (tag: string, x: number, z: number, hw: number, hd: number, y: number, tall: number): Wall => ({ shape: "box", tag, x, z, hw, hd, low: y - 0.1, high: y + tall });
const post = (tag: string, x: number, z: number, r: number, y: number, tall: number): Wall => ({ shape: "post", tag, x, z, r, low: y - 0.1, high: y + tall });

export const LAUNDRY: Edges = { x0: -6, x1: 6, z0: -4, z1: 13, y: 0 };
export const LINES_ROOF: Edges = { x0: -6.5, x1: 6.5, z0: 16.2, z1: 30, y: 0.4 };
export const DISHES: Edges = { x0: -4, x1: 13, z0: 33.6, z1: 51, y: 0.9 };
export const FAR_DISH: Edges = { x0: 22, x1: 30, z0: 42, z1: 52, y: 1.4 };
/** The head of a great chimney that stands free beside the dishes: whoever leaps over sees the far dish from its open side. */
export const POCKET: Edges = { x0: 16.8, x1: 20.4, z0: 36.8, z1: 40.6, y: 1.5 };
/** A chimney flank beyond the far roof, clad in polished tin. It is turned so that a shot of the Mirror from beside the star in the pocket comes back off it into the back of the dish. */
export const FLANK = { x: 30.9, z: 46.8, hw: 1.5, hd: 0.32, turn: (85 * Math.PI) / 180, low: -3, high: 5.4 } as const;
export const LOFT: Edges = { x0: 18.5, x1: 33.5, z0: 55.6, z1: 69.6, y: 2.6 };
export const TERRACE: Edges = { x0: 20.5, x1: 31.5, z0: 74.2, z1: 80.6, y: 3.2 };
export const LANDING: Edges = { x0: 17, x1: 25, z0: 128.1, z1: 132.1, y: 3.6 };
export const CORE: Edges = { x0: 11.5, x1: 15.9, z0: 143.4, z1: 147.8, y: 3.6 };
export const TIPPING = { x: 13.7, z: 155.3, half: 4.5, y: 3.8 };
/** The roof of the water tower as it is at first, how much of three of its sides breaks away, and what is left then. */
export const TOWER: Edges = { x0: 2.7, x1: 26.7, z0: 163.4, z1: 185.4, y: 4.4 };
export const RIM = 2;
export const TOP: Edges = { ...TOWER, x0: TOWER.x0 + RIM, x1: TOWER.x1 - RIM, z1: TOWER.z1 - RIM };
/** The three edges in the order in which they go: at which share of the Cistern's health, where they lie, and which way is off the roof. */
export const RIMS = [
  { id: "rim-1", mark: 0.66, edges: { ...TOWER, x1: TOP.x0 }, out: { x: -1, z: 0 } },
  { id: "rim-2", mark: 0.5, edges: { ...TOP, z0: TOP.z1, z1: TOWER.z1 }, out: { x: 0, z: 1 } },
  { id: "rim-3", mark: 0.33, edges: { ...TOWER, x0: TOP.x1 }, out: { x: 1, z: 0 } },
] as const satisfies readonly { id: string; mark: number; edges: Edges; out: { x: number; z: number } }[];
/** Seconds for which an edge still holds once it has cracked, and for which it falls. */
export const RIM_TIMES = { holds: 2.2, falls: 1.6 };
/** The third edge is what holds the house: it groans as long as that is about to go, and leans by six degrees towards the moon as it does, about its middle. */
export const LEAN = { steep: Math.tan((6 * Math.PI) / 180), about: (TOP.z0 + TOP.z1) / 2, groans: RIM_TIMES.holds + 0.3, tips: 2.8 } as const;

/** Ropes that Washing slides along, from post to post, at the height of the rope. */
export type Line = readonly [Spot, Spot];
const ROPE = 2.3;
export const SHEET_LINES: readonly Line[] = [4, 7.5, 11].map((z): Line => [{ x: -5.6, y: ROPE, z }, { x: 5.6, y: ROPE, z }]);
const webOf = (corners: readonly (readonly [number, number])[], y: number, pairs: readonly (readonly [number, number])[]): Line[] =>
  pairs.map(([a, b]): Line => [{ x: corners[a]![0], y, z: corners[a]![1] }, { x: corners[b]![0], y, z: corners[b]![1] }]);
const WEB_POSTS = [[-5.8, 18], [5.8, 18], [5.8, 28.6], [-5.8, 28.6]] as const;
export const WEB: readonly Line[] = webOf(WEB_POSTS, LINES_ROOF.y + ROPE, [[0, 2], [1, 3], [2, 3], [0, 3]]);

/** What stands about on the second roof: a glazed light over the stairs, and baskets by the posts. */
export const SKYLIGHT = { x: -3.7, z: 22.4, hw: 0.75, hd: 1.15, high: 0.8 };
export const BASKETS = [{ x: 5.2, z: 19, r: 0.36, high: 0.6 }, { x: -5.1, z: 27.6, r: 0.4, high: 0.66 }] as const;

/** The nine sheets: eight of them are walls that give way, the ninth has eyes. */
export const SHEET = { half: 0.85, low: 0.35, high: 2.25 };
export const SHEETS: readonly { id: string; x: number; z: number }[] = [[-3.9, 4], [0.8, 4], [3.6, 4], [-3, 7.5], [4.1, 7.5], [-4, 11], [-0.6, 11], [3.2, 11]].map(([x, z], i) => ({ id: `sheet-${i + 1}`, x: x!, z: z! }));
const NINTH = { x: 0.55, z: 7.5 };
/** The pigeons' pen: low wire before the loft, whose gate keeps him from the shut doors. */
export const PEN = { x0: 24, x1: 28, z: 67.2, high: 0.85 };

/** The three roofs that drift: half sizes, and how high they float. */
export const ROOFS = {
  "roof-a": { hw: 2.6, hd: 2.5, y: 3.1 },
  "roof-b": { hw: 2.4, hd: 2.3, y: 2.8 },
  "roof-c": { hw: 6.5, hd: 6, y: 3.3 },
} as const;
type RoofName = keyof typeof ROOFS;
const isRoof = (name: string | undefined): name is RoofName => name !== undefined && name in ROOFS;
/** Seconds of one round of the drifting, and of the crossing on the largest roof. */
const DRIFT = 10;
const CROSSING = 4.5;
/** Seconds of the crossing until the far ropes tighten. */
export const TAUT = 2.4;
/** Where the largest one waits for him, where he fights on it, and where it lets him off. */
export const ROOF_WAITS: Pose = { x: 26, y: ROOFS["roof-c"].y, z: 109.1, turn: 0 };
export const ROOF_FIGHTS: Pose = { ...ROOF_WAITS, x: 21, z: 116 };
const LANDS: Pose = { ...ROOF_FIGHTS, z: 119 };
export const MASTS = [[-5.9, -5.4], [5.9, -5.4], [5.9, 5.4], [-5.9, 5.4]] as const;
/** The washing hangs from a second set of ropes, higher up: the empty ones below are the road that Washing takes. */
export const UPPER_ROPE = 3.25;
/** Two of its ropes come from roofs far out over the gap: along these Washing arrives. */
export const FAR_MASTS: readonly Spot[] = [{ x: 39, y: 6.6, z: 124 }, { x: 4, y: 6.6, z: 126 }];
export const CROSSING_LINES: readonly Line[] = [
  ...webOf(MASTS.map(([x, z]) => [ROOF_FIGHTS.x + x, ROOF_FIGHTS.z + z] as const), ROOF_FIGHTS.y + ROPE, [[0, 2], [1, 3], [0, 1]]),
  [FAR_MASTS[0]!, { x: ROOF_FIGHTS.x + MASTS[1][0], y: ROOF_FIGHTS.y + ROPE, z: ROOF_FIGHTS.z + MASTS[1][1] }],
  [FAR_MASTS[1]!, { x: ROOF_FIGHTS.x + MASTS[0][0], y: ROOF_FIGHTS.y + ROPE, z: ROOF_FIGHTS.z + MASTS[0][1] }],
];

/** Slabs that break off, each 2 s after he stepped on it. The sixth only leads to a star. */
export const SLAB = { half: 2.1, holds: 2, falls: 1.1, returns: 6.5, rises: 1.2 };
export const SLABS: Readonly<Record<string, Pose>> = {
  "slab-1": { x: 21, y: 3.6, z: 134.2, turn: 0 },
  "slab-2": { x: 25.2, y: 3.6, z: 134.2, turn: 0 },
  "slab-3": { x: 25.2, y: 3.4, z: 141.4, turn: 0 },
  "slab-4": { x: 25.2, y: 3.4, z: 145.6, turn: 0 },
  "slab-5": { x: 21, y: 3.5, z: 145.6, turn: 0 },
  "slab-6": { x: 29.4, y: 3.4, z: 141.4, turn: 0 },
};
/** The tipping floor is made of strips, so that it can lean both ways. */
const STRIPS = 18;
const strip = TIPPING.half / STRIPS;

/** Where a rim of the last roof tore off, pieces of its edge stand up: so long, with gaps to fall through between them. */
const STUMP = { half: 0.95, high: 0.42, in: 0.15 };
const stump = (id: string, x: number, z: number, hw: number, hd: number): Wall => ({ shape: "box", id, tag: "stump", x, z, hw, hd, low: TOWER.y - 0.3, high: TOWER.y + STUMP.high });
/** Those that will lie along the slope are told in halves, for a wall is level on top. */
const halves = (id: string, x: number, places: readonly number[]): Wall[] => places.flatMap((z) => [-1, 1].map((s) => stump(id, x, z + (s * STUMP.half) / 2, STUMP.in, STUMP.half / 2)));
const stumps: Wall[] = [
  ...halves("edge-1", TOP.x0 + STUMP.in, [165, 168.6, 172.1, 175.6, 179.1, 182.2]),
  ...[8.2, 11.7, 15.2, 18.7, 22.2].map((x) => stump("edge-2", x, TOP.z1 - STUMP.in, STUMP.half, STUMP.in)),
  ...halves("edge-3", TOP.x1 - STUMP.in, [165.4, 169, 172.4, 175.9, 179.3, 182.2]),
];
const rimOf = ({ x0, x1, z0, z1 }: Edges): Edges => ({ x0: 0, x1: x1 - x0, z0: 0, z1: z1 - z0, y: 0 });

const PLANK = { x: 17.5, z: 47.5, long: 9.4, y: DISHES.y, rise: FAR_DISH.y - DISHES.y };

const floors: Floor[] = [
  flat(LAUNDRY), flat(LINES_ROOF),
  { shape: "box", id: "plank-1", tag: "plank", x: 2, z: 31.8, hw: 1.3, hd: 2, y: LINES_ROOF.y, rise: DISHES.y - LINES_ROOF.y },
  flat(DISHES),
  // The long one is carried by a mover, because it bends under him.
  { shape: "box", id: "plank-2", mover: "plank-2", tag: "plank", open: true, x: 0, z: 0, hw: 0.7, hd: PLANK.long / 2, y: 0, rise: PLANK.rise },
  flat(FAR_DISH), flat(POCKET),
  { shape: "box", id: "plank-3", tag: "plank", x: 26.5, z: 53.8, hw: 1.3, hd: 2, y: FAR_DISH.y, rise: LOFT.y - FAR_DISH.y },
  flat(LOFT, { open: true }),
  { shape: "box", tag: "loft", x: 26, z: 71.9, hw: 1.95, hd: 2.5, y: LOFT.y, rise: TERRACE.y - LOFT.y },
  flat(TERRACE),
  ...Object.entries(ROOFS).map(([mover, { hw, hd }]): Floor => ({ shape: "box", mover, tag: "roof", open: true, x: 0, z: 0, hw, hd, y: 0 })),
  flat(LANDING),
  ...Object.keys(SLABS).map((id): Floor => ({ shape: "box", id, mover: id, tag: "slab", x: 0, z: 0, hw: SLAB.half, hd: SLAB.half, y: 0 })),
  flat(CORE),
  ...Array.from({ length: STRIPS }, (_, i): Floor => ({ shape: "box", tag: "tipping", open: true, x: TIPPING.x - TIPPING.half + strip * (2 * i + 1), z: TIPPING.z, hw: strip, hd: TIPPING.half, y: TIPPING.y })),
  { shape: "box", id: "plank-4", tag: "plank", x: 13.7, z: 161.6, hw: 1.3, hd: 2, y: TIPPING.y, rise: TOWER.y - TIPPING.y },
  flat(TOP, { tag: "tower", open: true }),
  ...RIMS.map(({ id, edges }) => flat(rimOf(edges), { id, mover: id, tag: "rim", open: true })),
];

/** Dishes that stand just outside the edges, as they are drawn: how far out, how large, and how high their middle is. Shots and the eye that follows him stop at them. */
const outside = (y: number, list: readonly (readonly [x: number, z: number, r: number, high: number])[]): Wall[] =>
  list.map(([x, z, r, high]) => ({ shape: "post", tag: "outside", x, z, r: r * 0.85, low: y + high - r * 0.85, high: y + high + r * 0.85 }));
export const DISH_WOOD = [[-4.7, 35.2, 1.2, 2], [-4.9, 38.6, 0.85, 1.2], [-4.8, 41.6, 1.5, 2.6], [-4.7, 45.8, 1, 1.4], [-4.8, 49.2, 1.3, 2.4], [-1.6, 51.7, 0.9, 1.5], [1.6, 51.9, 1.6, 2.9], [5.4, 51.7, 1, 1.4], [8.8, 51.9, 1.35, 2.3], [12, 51.7, 0.8, 1.6], [13.8, 35.4, 1.3, 2.2], [13.9, 42.2, 1.5, 2.7]] as const;

const C = ROOFS["roof-c"];
const walls: Wall[] = [
  ...outside(LAUNDRY.y, [[6.6, 3.2, 0.95, 1.6], [6.5, 9.6, 0.7, 1.4], [-6.6, 6.2, 0.85, 1.7]]), ...outside(LINES_ROOF.y, [[-7.1, 19.6, 1, 1.7], [7, 26.3, 0.8, 1.5]]),
  ...outside(DISHES.y + 0.25, DISH_WOOD), ...outside(FAR_DISH.y - 0.2, [[21.2, 44, 1.1, 1.7], [30.9, 43.6, 1.7, 3], [23.4, 41.2, 0.9, 1.5]]),
  ...parapets(LAUNDRY, [["z1", -1.6, 1.6]]),
  block("stairhead", -3.9, -2.1, 1.7, 1.5, LAUNDRY.y, 2.6),
  block("crates", 4.7, -2.6, 0.9, 0.8, LAUNDRY.y, 1.2),
  post("tank", 4.9, 1.1, 0.7, LAUNDRY.y, 2.6),
  ...SHEET_LINES.flatMap(([a, b]) => [a, b].map(({ x, z }) => post("line-post", x, z, 0.08, LAUNDRY.y, ROPE + 0.1))),
  ...SHEETS.map(({ id, x, z }): Wall => ({ shape: "box", id, tag: "sheet", x, z, hw: SHEET.half, hd: 0.05, low: LAUNDRY.y + SHEET.low, high: LAUNDRY.y + SHEET.high })),
  ...parapets(LINES_ROOF, [["z0", -1.8, 1.8], ["z1", 0.7, 3.3]]),
  ...WEB_POSTS.map(([x, z]) => post("line-post", x, z, 0.09, LINES_ROOF.y, ROPE + 0.1)),
  block("skylight", SKYLIGHT.x, SKYLIGHT.z, SKYLIGHT.hw, SKYLIGHT.hd, LINES_ROOF.y, SKYLIGHT.high),
  ...BASKETS.map(({ x, z, r, high }) => post("basket", x, z, r, LINES_ROOF.y, high)),
  ...[-5.85, 5.85].map((x) => block("trough", x, 23.2, 0.3, 1, LINES_ROOF.y, 0.5)),
  ...parapets(DISHES, [["z0", 0.7, 3.3], ["x1", 37.2, 40.2], ["x1", 46.6, 48.4]]),
  block("chimney", 1.2, 38.5, 0.9, 0.6, DISHES.y, 2.7),
  post("tank", 6.4, 40.6, 1.15, DISHES.y, 3),
  block("chimney", 1.3, 43.6, 1.1, 0.6, DISHES.y, 2.7),
  block("chimney", 10.9, 45.2, 0.9, 0.6, DISHES.y, 2.7),
  ...parapets(FAR_DISH, [["x0", 46.6, 48.4], ["z1", 25.2, 27.8]]),
  block("chimney", 25, 44.6, 0.7, 0.6, FAR_DISH.y, 2.6),
  ...parapets(POCKET, [["x0", 37.2, 40.2]]),
  { ...block("chimney", 19.7, 37.4, 0.4, 0.4, POCKET.y, 2.3), turn: Math.PI / 4 } as Wall,
  { shape: "box", tag: "flank", ...FLANK },
  // The side towards which the wind blows has lost its parapet.
  ...parapets(LOFT, [["z0", 25.2, 27.8], ["z1", 24.1, 27.9], ["x0", 57.6, 60], ["x0", 61, 68.6]]),
  block("chimney", 22.6, 60.6, 0.5, 1.3, LOFT.y, 2.4),
  post("tank", 28.9, 63.6, 1.1, LOFT.y, 3),
  ...[24.05, 27.95].map((x) => block("loft", x, 72, 0.12, 2.45, LOFT.y, 3.2)),
  // The front of the loft, for shots and for the eye that follows him: nobody gets behind it on foot.
  ...[22.25, 29.75].map((x): Wall => ({ shape: "box", tag: "loft-front", x, z: 69.56, hw: 1.65, hd: 0.26, low: LOFT.y - 0.1, high: LOFT.y + 4.2 })),
  { shape: "box", tag: "loft-front", x: 26, z: 69.56, hw: 2.1, hd: 0.26, low: LOFT.y + 2.5, high: LOFT.y + 5.6 },
  { shape: "box", id: "loft-door", tag: "loft-door", x: 26, z: 69.56, hw: 1.85, hd: 0.26, low: LOFT.y - 0.1, high: LOFT.y + 2.5 },
  ...[PEN.x0, PEN.x1].map((x): Wall => ({ shape: "box", tag: "pen", see: true, x, z: (PEN.z + 69.3) / 2, hw: 0.04, hd: (69.3 - PEN.z) / 2, low: LOFT.y - 0.1, high: LOFT.y + PEN.high })),
  { shape: "box", id: "pen-gate", tag: "pen", see: true, x: 26, z: PEN.z, hw: 2, hd: 0.05, low: LOFT.y - 0.1, high: LOFT.y + PEN.high },
  ...parapets(TERRACE, [["z0", 24.1, 27.9], ["z1", 24.4, 27.6]]),
  block("bench", 21.95, 77.4, 0.35, 1.05, TERRACE.y, 0.9),
  // The largest roof is open where he comes and goes, and where a piece of its wall is missing.
  ...parapets({ x0: -C.hw, x1: C.hw, z0: -C.hd, z1: C.hd, y: 0 }, [["z0", -2.8, 2.8], ["z1", -2.8, 2.8], ["x0", -2.4, 0.6]], { mover: "roof-c" }),
  ...MASTS.map(([x, z]): Wall => ({ ...post("line-post", x, z, 0.09, 0, UPPER_ROPE + 0.1), mover: "roof-c" })),
  // While he fights there, a rope with cloths closes the way he came and the way he goes. The third gap stays.
  ...([["rope-front", -C.hd + 0.15], ["rope-back", C.hd - 0.15]] as const).map(([id, z]): Wall => ({ shape: "box", id, mover: "roof-c", tag: "rope", see: true, x: 0, z, hw: 2.8, hd: 0.08, low: -0.1, high: 0.75 })),
  { ...post("tub", 5.45, 3.3, 0.42, 0, 0.5), mover: "roof-c" }, { ...block("stool", 5.65, -3.1, 0.24, 0.24, 0, 0.46), mover: "roof-c" },
  ...([[18.5, 136.7], [27.7, 131.7], [22.7, 138.9], [27.7, 148.1], [23.5, 143.1], [18.5, 148.1], [31.9, 143.9]] as const).map(([x, z]): Wall => ({ shape: "post", tag: "pillar", x, z, r: 0.28, low: -6, high: 6.8 })),
  ...parapets(TOP, [["z0", 12.4, 15], ["x0", -999, 999], ["x1", -999, 999], ["z1", -999, 999]]),
  ...parapets(rimOf(RIMS[0].edges), [["x1", -99, 99]], { id: "rim-1", mover: "rim-1" }),
  ...parapets(rimOf(RIMS[1].edges), [["x0", -99, 99], ["x1", -99, 99], ["z0", -99, 99]], { id: "rim-2", mover: "rim-2" }),
  ...parapets(rimOf(RIMS[2].edges), [["x0", -99, 99]], { id: "rim-3", mover: "rim-3" }),
  ...stumps,
  block("vent", 6.3, 166.2, 0.8, 0.6, TOWER.y, 1.1), block("vent", 22.4, 166.4, 0.7, 0.9, TOWER.y, 1.1),
];

const movers: Record<string, Pose> = {
  "plank-2": { x: PLANK.x, y: PLANK.y, z: PLANK.z, turn: Math.PI / 2 },
  "roof-a": { x: 26, y: ROOFS["roof-a"].y, z: 86.1, turn: 0 },
  "roof-b": { x: 26, y: ROOFS["roof-b"].y, z: 98, turn: 0 },
  "roof-c": ROOF_WAITS,
  ...SLABS,
  ...Object.fromEntries(RIMS.map(({ id, edges: { x0, z0 } }): [string, Pose] => [id, { x: x0, y: TOWER.y, z: z0, turn: 0 }])),
};

/** Ways over the gap. Those of the pocket and the last three lie where they are, as the first does; the others go with the roofs. */
const leaps: Leap[] = [
  { id: "leap-lines", from: { x: 0, y: LAUNDRY.y, z: LAUNDRY.z1 }, to: { x: 0, y: LINES_ROOF.y, z: 17.4 }, wide: 1.4 },
  { id: "leap-pocket", from: { x: DISHES.x1, y: DISHES.y, z: 38.7 }, to: { x: POCKET.x0 + 1.1, y: POCKET.y, z: 38.7 }, wide: 1.3 },
  { id: "leap-pocket-back", from: { x: POCKET.x0, y: POCKET.y, z: 38.7 }, to: { x: DISHES.x1 - 1.1, y: DISHES.y, z: 38.7 }, wide: 1.3 },
  { id: "leap-a", from: { x: 26, y: TERRACE.y, z: TERRACE.z1 }, to: { x: 26, y: 3.1, z: 85 }, wide: 1.4 },
  { id: "leap-b", from: { x: 26, y: 3.1, z: 88.6 }, to: { x: 26, y: 2.8, z: 93 }, wide: 2.2 },
  { id: "leap-c", from: { x: 26, y: 2.8, z: 100 }, to: { x: 26, y: 3.3, z: 104.4 }, wide: 2.2 },
  { id: "leap-pillars", from: { x: 21, y: 3.3, z: 122 }, to: { x: 21, y: LANDING.y, z: 129.3 }, wide: 3 },
  { id: "leap-slab", from: { x: 25.2, y: 3.6, z: 136.3 }, to: { x: 25.2, y: 3.4, z: 140.5 }, wide: 1.6 },
  { id: "leap-core", from: { x: 18.9, y: 3.5, z: 145.6 }, to: { x: 14.7, y: CORE.y, z: 145.6 }, wide: 1.6 },
  { id: "leap-tipping", from: { x: 13.7, y: CORE.y, z: CORE.z1 }, to: { x: 13.7, y: TIPPING.y, z: 152.2 }, wide: 1.8 },
];

// ---------- What moves ----------

/** The wind on the loft's roof blows towards -x, in rounds of so many seconds: calm, the sign of it, the gust. */
export const WIND = { every: 5, sign: 2.8, blows: 3.8, speed: 3.7, light: { teeth: 1.25, intruder: 0.6 } as Partial<Record<string, number>>, /** It takes so many gusts to blow the loft open. */ opens: 3 };

/**
 * For whoever draws it.
 * Movers: `plank-2` (turned a quarter), `roof-a`, `roof-b`, `roof-c`, `slab-1` to `slab-6`, `rim-1` to `rim-3`.
 * Named floors: `plank-1` to `plank-4`, `slab-1` to `slab-6`, `rim-1` to `rim-3`. Named walls: `sheet-1` to `sheet-8`,
 * `loft-door`, `pen-gate`, `rope-front` and `rope-back` on `roof-c`, the parapets of the rims, and `edge-1` to
 * `edge-3`, which stand up where those have gone. The tipping floor has neither name nor mover: `own.tilt` tells its lean.
 * Nor has what is left of the last roof: `liftAt(own, z)` tells how much higher than `TOWER.y` it lies, walls and all.
 * Named leaps are ready while they are not in `w.off`; their places are in `w.level.leaps`, not in the level's own list.
 * Its events, by `what`:
 * - `sheet` parts before somebody; `plank` is laid, `plank-off` is gone (only `plank-4`, behind him), `creak`: he steps on the long one;
 * - `wind-rises` a second before the gust, `wind` as it blows; `blown`: a nightmare goes over the edge with it;
 * - `pigeons`: the loft opens; `near`: the next roof has come within reach; `casts-off` and `docks`: the largest one carries him,
 *   and on the way `taut`: ropes from far away tighten;
 * - `crack` as he steps on a slab, again 1.1 s later, and as a rim of the last roof begins to go; `breaks`; `mends`: a slab comes back;
 * - `tips`: the tipping floor leans far; `slides-off`: a nightmare falls from it; `shakes-off`: it has borne enough, and whoever is left goes;
 * - `groans`: the last roof is about to lean, `leans` as it does, `settles` as it comes to rest.
 */
export interface RoofsOwn {
  /** How far each sheet has parted, 0..1. */
  sheets: Record<string, number>;
  /** Seconds since each plank was laid, or null while it is not there. */
  laid: Record<string, number | null>;
  /** How far the long plank bends, in metres. */
  bends: number;
  wind: { t: number; on: boolean; /** 0..1: what laundry and pigeons show, a second ahead of what pushes. */ sign: number; force: number; sheltered: boolean; /** Gusts so far: each shakes the doors of the loft harder. */ gusts: number };
  /** Seconds since the loft opened, or null. */
  pigeons: number | null;
  /** Seconds that the roofs have been drifting, and that the largest one has carried him; `lands` is its last piece of way. */
  drift: number;
  carries: number | null;
  lands: number;
  /** Seconds since he stepped on each slab, or null while it is whole. */
  slabs: Record<string, number | null>;
  /** The tipping floor: metres higher for each metre to +x and to +z, and how fast that changes. */
  tilt: { x: number; z: number; vx: number; vz: number };
  /** Seconds since each piece of the last roof began to break, or null. */
  rims: Record<string, number | null>;
  /** Seconds since the last roof began to groan, or null, and how far it leans by now: metres lower for each metre towards the moon. */
  lean: { t: number | null; steep: number };
  /** What last held him that no fall may lose: one of the roofs, or the tipping floor. */
  hold: RoofName | "tipping" | null;
  /** Where he last stood before a gust, or null while the air is still. */
  calm: (Spot & { yaw: number }) | null;
  plank: boolean;
}

const say = (w: World, what: string, at: { x: number; y?: number; z: number }, loud = 1): void => void w.events.push({ kind: "own", what, x: at.x, y: at.y ?? w.hero.y, z: at.z, loud });
const swap = (w: World, id: string, there: boolean): void => void (there ? w.off.delete(id) : w.off.add(id));
const isPast = (w: World, beat: string): boolean => w.beats[beat]!.done !== null;
/** Moves him, or a nightmare, by so much a second, as a push that is renewed in every step. */
const drags = (body: { kx: number; kz: number }, vx: number, vz: number, fades: number, dt: number): void => {
  const share = (1 - 2 ** (-STEP / fades)) * (dt / STEP);
  body.kx += vx * share;
  body.kz += vz * share;
};

/** How much higher than at first the last roof lies there. */
export const liftAt = ({ lean }: Pick<RoofsOwn, "lean">, z: number): number => -lean.steep * (z - LEAN.about);
/** What belongs to that roof and has no mover of its own. */
const onTower = ({ z, mover }: Wall): boolean => mover === undefined && z > TOWER.z0;

/** Sheets give way to whoever walks through them, and fall back behind him. */
function moveSheets(w: World<RoofsOwn>, dt: number): void {
  if (w.s > 24) return;
  const near_ = [w.hero, ...w.foes.filter(({ mood }) => mood !== "rise")];
  for (const { id, x, z } of SHEETS) {
    const gap = Math.min(...near_.map((one) => Math.hypot(Math.max(0, Math.abs(one.x - x) - SHEET.half), one.z - z)));
    const parted = w.off.has(id);
    if (!parted && gap < 0.75) {
      swap(w, id, false);
      say(w, "sheet", { x, y: 1.3, z }, 0.7);
    } else if (parted && gap > 3.4) swap(w, id, true);
    w.own.sheets[id] = near(w.own.sheets[id]!, w.off.has(id) ? 1 : 0, 0.12, dt);
  }
}

function movePlanks(w: World<RoofsOwn>, dt: number): void {
  const { own, hero } = w;
  for (const id of Object.keys(own.laid)) {
    const was = own.laid[id]!;
    own.laid[id] = w.off.has(id) ? null : (was ?? 0) + dt;
    if ((was === null) === w.off.has(id)) continue;
    const floor = floors.find((one) => one.id === id)!;
    say(w, was === null ? "plank" : "plank-off", floor.mover ? PLANK : { x: floor.x, y: floor.y, z: floor.z }, 1.4);
  }
  const on = hero.on?.mover === "plank-2";
  if (on && !own.plank) say(w, "creak", hero);
  own.plank = on;
  const along = clamp((hero.x - PLANK.x) / PLANK.long + 0.5, 0, 1);
  own.bends = near(own.bends, on ? 0.24 * Math.sin(Math.PI * along) : 0, 0.07, dt);
  w.movers["plank-2"]!.now.y = PLANK.y - own.bends;
}

function moveWind(w: World<RoofsOwn>, dt: number): void {
  const { hero, own: { wind } } = w;
  wind.on = w.beats.wind!.begun !== null && !isPast(w, "wind");
  if (!wind.on) {
    [wind.sign, wind.force] = [near(wind.sign, 0, 0.4, dt), near(wind.force, 0, 0.2, dt)];
    return;
  }
  if (passes(wind.t, dt, WIND.sign)) say(w, "wind-rises", { x: 30, y: 5, z: 63 });
  if (passes(wind.t, dt, WIND.blows)) {
    wind.gusts++;
    say(w, "wind", hero, 1.4);
  }
  // The third one, or whichever finds him alone after that, bursts the doors. After a longer fight nobody waits for one more.
  const alone = w.beats.wind!.queue.length === 0 && !w.foes.some(({ beat }) => beat === "wind");
  if (alone && wind.gusts >= WIND.opens) w.flags.add("loft-opens");
  wind.t = (wind.t + dt) % WIND.every;
  wind.sign = near(wind.sign, wind.t >= WIND.sign ? 1 : 0, 0.18, dt);
  wind.force = near(wind.force, wind.t >= WIND.blows ? 1 : 0, 0.07, dt);
  const inLee = ({ x, y, z }: Spot): boolean => castRay(w, [x, y + 0.9, z], [1, 0, 0], 3.2, { floors: false }).what !== null;
  wind.sheltered = inLee(hero);
  if (wind.force < 0.05) return;
  if (!hero.leap && hero.z > LOFT.z0 && !wind.sheltered) drags(hero, -WIND.speed * wind.force, 0, 0.09, dt);
  for (const foe of w.foes) {
    const light = WIND.light[foe.who];
    if (light === undefined || foe.mood === "rise" || foe.mood === "held" || inLee(foe)) continue;
    // What is light goes over the edge with it.
    if (light > 1 && wind.force > 0.5 && foe.on && foe.x < LOFT.x0 + 0.45 && foe.z > 57.7 && foe.z < 68.4 && !(foe.z > 59.8 && foe.z < 61.2)) {
      Object.assign(foe, { x: LOFT.x0 - 0.1, on: null, vy: 2.4, kx: -9 });
      moodOf(foe, "stagger");
      say(w, "blown", foe);
    } else if (foe.on) drags(foe, -WIND.speed * wind.force * light, 0, 0.06, dt);
  }
}

/** Half of what two spans have in common, and its middle. */
const shared = (a: number, ha: number, b: number, hb: number): { x: number; half: number } => {
  const [lo, hi] = [Math.max(a - ha, b - hb), Math.min(a + ha, b + hb)];
  return { x: (lo + hi) / 2, half: (hi - lo) / 2 };
};
/** Farthest that he leaps between two roofs, from edge to edge. */
const REACH = 4.1;

function moveRoofs(w: World<RoofsOwn>, dt: number): void {
  const { hero, own } = w;
  own.drift += dt;
  const round = (own.drift / DRIFT) * Math.PI * 2;
  const [a, b, c] = [w.movers["roof-a"]!.now, w.movers["roof-b"]!.now, w.movers["roof-c"]!.now];
  [a.x, a.y] = [26 + 4.3 * Math.sin(round), ROOFS["roof-a"].y + 0.12 * Math.sin(round * 1.5)];
  // While the first one swings out the second one comes, and while it swings back the second one goes on to the third.
  [b.x, b.y, b.z] = [26 + 2.6 * Math.sin(round), ROOFS["roof-b"].y + 0.14 * Math.cos(round), 95.8 + 2.2 * Math.cos(2 * round)];
  if (own.carries === null && hero.on?.mover === "roof-c") {
    own.carries = 0;
    say(w, "casts-off", c, 1.4);
  }
  if (own.carries !== null) {
    if (passes(own.carries, dt, TAUT)) say(w, "taut", { ...FAR_MASTS[0]! }, 1.4);
    own.carries += dt;
  }
  if (isPast(w, "washing-day")) own.lands = Math.min(1, own.lands + dt / 1.8);
  const [k, l] = [smooth(0, CROSSING, own.carries ?? 0), smooth(0, 1, own.lands)];
  c.x = ROOF_WAITS.x + (ROOF_FIGHTS.x - ROOF_WAITS.x) * k;
  c.z = ROOF_WAITS.z + (ROOF_FIGHTS.z - ROOF_WAITS.z) * k + (LANDS.z - ROOF_FIGHTS.z) * l;
  if (own.carries !== null && own.carries >= CROSSING && !w.flags.has("docked")) {
    w.flags.add("docked");
    say(w, "docks", c, 1.2);
    // The dish rises in the corner that is farthest from him.
    const [side, end] = [hero.x > c.x ? -1 : 1, hero.z > c.z ? -1 : 1];
    const day = w.beats["washing-day"]!;
    day.queue = day.queue.map((one) => (one.who === "dish" ? { ...one, x: c.x + 3.5 * side, z: c.z + 2.9 * end } : one));
  }

  const over = (id: string, from: { x: number; half: number; y: number; edge: number }, to: { x: number; half: number; y: number; edge: number }): void => {
    const leap = w.level.leaps!.find((one) => one.id === id)!;
    // Whoever is in the air already comes down where the roof is by then.
    if (hero.leap?.over.to === leap.to) {
      leap.to.y = to.y;
      leap.to.z = to.edge + 1.1;
      leap.to.x += moved(to.x, id);
      return;
    }
    const both = shared(from.x, from.half, to.x, to.half);
    // Nobody leaves the terrace before the pigeons have flown.
    const open = both.half >= 0.7 && to.edge - from.edge <= REACH && (id !== "leap-a" || isPast(w, "quiet"));
    if (open && w.off.has(id) && standsOn[id]!()) say(w, "near", { x: both.x, y: to.y, z: to.edge }, 0.8);
    swap(w, id, open);
    Object.assign(leap.from, { x: both.x, y: from.y, z: from.edge });
    Object.assign(leap.to, { x: both.x, y: to.y, z: to.edge + 1.1 });
    leap.wide = both.half;
  };
  const standsOn: Record<string, () => boolean> = {
    "leap-a": () => hero.on !== null && hero.on.mover === undefined && hero.z > TERRACE.z0 && hero.z < TERRACE.z1,
    "leap-b": () => hero.on?.mover === "roof-a", "leap-c": () => hero.on?.mover === "roof-b", "leap-pillars": () => hero.on?.mover === "roof-c",
  };
  const moved = (x: number, id: string): number => {
    const mover = { "leap-a": "roof-a", "leap-b": "roof-b", "leap-c": "roof-c" }[id];
    return mover ? x - w.movers[mover]!.was.x : 0;
  };
  const edge = (pose: Pose, name: RoofName, far: 1 | -1): { x: number; half: number; y: number; edge: number } => ({ x: pose.x, half: ROOFS[name].hw, y: pose.y, edge: pose.z + ROOFS[name].hd * far });
  over("leap-a", { x: 26, half: 1.6, y: TERRACE.y, edge: TERRACE.z1 }, edge(a, "roof-a", -1));
  over("leap-b", edge(a, "roof-a", 1), edge(b, "roof-b", -1));
  over("leap-c", edge(b, "roof-b", 1), edge(c, "roof-c", -1));
  over("leap-pillars", { ...edge(c, "roof-c", 1), half: 3.9 }, { x: 21, half: 4, y: LANDING.y, edge: LANDING.z0 });
}

function moveSlabs(w: World<RoofsOwn>, dt: number): void {
  const { hero, own } = w;
  for (const [id, home] of Object.entries(SLABS)) {
    const { now } = w.movers[id]!;
    const was = own.slabs[id]!;
    if (was === null) {
      if (hero.on?.mover !== id) continue;
      own.slabs[id] = 0;
      say(w, "crack", now);
      continue;
    }
    const t = (own.slabs[id] = was + dt);
    if (passes(was, dt, SLAB.holds * 0.55)) say(w, "crack", now, 1.3);
    if (passes(was, dt, SLAB.holds)) say(w, "breaks", now, 1.6);
    const falls = t - SLAB.holds;
    if (falls <= 0) continue;
    if (falls < SLAB.falls) {
      now.y = home.y - 5 * falls * falls;
      now.turn = 0.12 * falls * falls;
    } else if (t < SLAB.returns) swap(w, id, false);
    else {
      // The dream puts it back: he may have to come this way again.
      if (was < SLAB.returns) say(w, "mends", home, 0.7);
      swap(w, id, true);
      const k = smooth(0, SLAB.rises, t - SLAB.returns);
      [now.y, now.turn] = [home.y - 6 * (1 - k), 0.1 * (1 - k)];
      if (k >= 1) own.slabs[id] = null;
    }
  }
  const whole = (id: string): boolean => own.slabs[id] === null || own.slabs[id]! < SLAB.holds * 0.5;
  swap(w, "leap-slab", whole("slab-3"));
}

/** What each of them weighs on the tipping floor, him being 1. */
const WEIGHT: Partial<Record<string, number>> = { teeth: 0.85, washing: 0.6 };
/** A push of so many metres a second carries whoever stands so near the edge over it. */
const SHOVED = { fast: 6, far: 2.4 };
const isOver = ({ x, z }: { x: number; z: number }): boolean => Math.abs(x - TIPPING.x) < TIPPING.half && Math.abs(z - TIPPING.z) < TIPPING.half;

function moveTipping(w: World<RoofsOwn>, dt: number): void {
  const { hero, own: { tilt } } = w;
  const stand = w.beats.stand!;
  const live = stand.begun !== null && stand.done === null;
  // It has stood its time: with a last jolt the slab is rid of whoever is left.
  if (stand.done !== null) for (const foe of w.foes.filter(({ beat }) => beat === "stand")) {
    say(w, "shakes-off", foe);
    fell(w, foe, false, "away");
  }
  if (live) {
    // The small ones climb up in pairs at the corner that is farthest from him: there their weight tells.
    const [side, end] = [hero.x > TIPPING.x ? -1 : 1, hero.z > TIPPING.z ? -1 : 1];
    let i = 0;
    stand.queue = stand.queue.map((one) => (one.who === "teeth" ? { ...one, x: TIPPING.x + side * 3.1, z: TIPPING.z + end * (3 - 1.7 * (i++ % 2)) } : one));
  }
  if (!live && Math.abs(tilt.x) + Math.abs(tilt.z) < 1e-4) return;
  const bodies = [{ at: hero, weight: 1 }, ...w.foes.map((foe) => ({ at: foe, weight: foe.mood === "rise" ? 0 : (WEIGHT[foe.who] ?? 0) }))].filter(({ at }) => isOver(at));
  const [mx, mz] = live ? bodies.reduce(([x, z], { at, weight }) => [x + (at.x - TIPPING.x) * weight, z + (at.z - TIPPING.z) * weight], [0, 0]) : [0, 0];
  const was = Math.hypot(tilt.x, tilt.z);
  // It leans like something heavy: late, and a little too far.
  tilt.vx += ((clamp(-mx * 0.026, -0.17, 0.17) - tilt.x) * 7 - tilt.vx * 3.4) * dt;
  tilt.vz += ((clamp(-mz * 0.026, -0.17, 0.17) - tilt.z) * 7 - tilt.vz * 3.4) * dt;
  tilt.x += tilt.vx * dt;
  tilt.z += tilt.vz * dt;
  if (was < 0.1 && Math.hypot(tilt.x, tilt.z) >= 0.1) say(w, "tips", { x: TIPPING.x, y: TIPPING.y, z: TIPPING.z }, 1.3);
  for (const floor of w.floors) {
    if (floor.tag !== "tipping" || floor.shape !== "box") continue;
    floor.y = TIPPING.y + tilt.x * (floor.x - TIPPING.x) - tilt.z * TIPPING.half;
    floor.rise = tilt.z * TIPPING.half * 2;
  }
  if (!live) return;
  if (hero.on?.tag === "tipping" && !hero.leap) drags(hero, -tilt.x * 11, -tilt.z * 11, 0.09, dt);
  for (const foe of [...w.foes]) {
    if (foe.mood === "rise" || foe.mood === "held") continue;
    const [lx, lz] = [foe.x - TIPPING.x, foe.z - TIPPING.z];
    // Whoever is pushed hard enough near the edge goes over it, the sheets as well: that is what Stand Tall is for up here.
    const push = Math.hypot(foe.kx, foe.kz);
    const lands = [lx + (foe.kx / (push || 1)) * SHOVED.far, lz + (foe.kz / (push || 1)) * SHOVED.far];
    if (push > SHOVED.fast && isOver(foe) && Math.max(...lands.map(Math.abs)) > TIPPING.half) {
      say(w, "slides-off", foe);
      if (foe.who === "teeth") {
        Object.assign(foe, { x: TIPPING.x + lands[0]!, z: TIPPING.z + lands[1]!, on: null, vy: 2.2, kx: (foe.kx / push) * 9, kz: (foe.kz / push) * 9 });
        moodOf(foe, "stagger");
      } else fell(w, foe, false, "stand");
      continue;
    }
    if (foe.who !== "teeth" || !foe.on) continue;
    const steep = Math.hypot(tilt.x, tilt.z);
    const out = Math.max(Math.abs(lx), Math.abs(lz)) > TIPPING.half - 0.4 && tilt.x * lx + tilt.z * lz < 0;
    if (out && steep > 0.13) {
      const way = Math.atan2(-tilt.x, -tilt.z);
      Object.assign(foe, { x: foe.x + Math.sin(way) * 0.6, z: foe.z + Math.cos(way) * 0.6, on: null, vy: 1.5, kx: Math.sin(way) * 7, kz: Math.cos(way) * 7 });
      moodOf(foe, "stagger");
      say(w, "slides-off", foe);
    } else drags(foe, -tilt.x * 14, -tilt.z * 14, 0.06, dt);
  }
}

/** Metres that somebody stands beyond what will be left of the roof on that side; below 0 within it. */
const offTop = ({ x, z }: { x: number; z: number }, out: { x: number; z: number }): number => (out.x < 0 ? TOP.x0 - x : out.x > 0 ? x - TOP.x1 : z - TOP.z1);
const hasGone = ({ rims }: RoofsOwn, id: string): boolean => (rims[id] ?? 0) >= RIM_TIMES.holds;
function moveRims(w: World<RoofsOwn>, dt: number): void {
  const { hero, own } = w;
  const boss = w.foes.find(({ who }) => who === "cistern");
  for (const [i, { id, mark, edges, out }] of RIMS.entries()) {
    const { now } = w.movers[id]!;
    const was = own.rims[id]!;
    if (i > 0 && was === null && (own.rims[RIMS[i - 1]!.id] ?? 0) < RIM_TIMES.holds + RIM_TIMES.falls + 1) continue;
    const { x0, x1, z0, z1 } = edges;
    const middle = { x: (x0 + x1) / 2, y: TOWER.y, z: (z0 + z1) / 2 };
    if (was === null) {
      if (!boss || boss.health > mark * barOf(boss).health) continue;
      own.rims[id] = 0;
      layZone(w, null, middle, { kind: "rim", hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, warn: RIM_TIMES.holds, lasts: 0.05, damage: 0, slows: 0.6 });
      say(w, "crack", { ...middle, x: clamp(hero.x, x0, x1), z: clamp(hero.z, z0, z1) }, 1.8);
      continue;
    }
    // Not while the giant itself stands on it: that would be the end of the fight.
    const isOn = (more: number): boolean => boss !== undefined && offTop(boss, out) > -more;
    if (boss && was < RIM_TIMES.holds && isOn(0.3)) drags(boss, -out.x * 2.5, -out.z * 2.5, 0.06, dt);
    if (was + dt >= RIM_TIMES.holds && was < RIM_TIMES.holds && isOn(0)) continue;
    const t = (own.rims[id] = was + dt);
    if (was < RIM_TIMES.holds && t >= RIM_TIMES.holds) say(w, "breaks", middle, 2);
    const falls = t - RIM_TIMES.holds;
    if (falls <= 0) continue;
    swap(w, `edge-${i + 1}`, true);
    if (falls < RIM_TIMES.falls) now.y = TOWER.y - 6 * falls * falls;
    else swap(w, id, false);
  }
}

/** The third edge was what held the house: it groans, and then it leans, and all that stands on the roof with it. */
function moveLean(w: World<RoofsOwn>, dt: number): void {
  const { hero, own: { lean } } = w;
  if (lean.t === null) {
    if (w.own.rims["rim-3"] === null) return;
    lean.t = 0;
    say(w, "groans", { x: 13.7, y: TOWER.y, z: LEAN.about }, 2);
    return;
  }
  const { groans, tips, steep } = LEAN;
  if (lean.t > groans + tips + 1) return;
  // The edge waits for the giant to step off it, and the house waits for the edge.
  if (lean.t + dt >= groans && !hasGone(w.own, "rim-3")) return;
  if (passes(lean.t, dt, groans)) say(w, "leans", { x: 13.7, y: TOWER.y, z: LEAN.about }, 2);
  if (passes(lean.t, dt, groans + tips)) say(w, "settles", { x: 13.7, y: TOWER.y, z: TOP.z1 }, 1.6);
  lean.t += dt;
  lean.steep = steep * smooth(groans, groans + tips, lean.t);
  // The house turns as one piece, so all that stands on it leans too; a wall of the rules goes along with its middle.
  const [sin, cos] = [Math.sin(Math.atan(lean.steep)), Math.cos(Math.atan(lean.steep))];
  for (const floor of w.floors) {
    if (floor.tag !== "tower" || floor.shape !== "box") continue;
    floor.hd = ((TOP.z1 - TOP.z0) / 2) * cos;
    floor.y = TOWER.y + liftAt(w.own, LEAN.about - floor.hd);
    floor.rise = -lean.steep * 2 * floor.hd;
  }
  for (const [i, wall] of w.level.walls.entries()) {
    if (!onTower(wall)) continue;
    const [far, sinks] = [wall.z - LEAN.about, (wall.z - LEAN.about) * sin];
    Object.assign(w.walls[i]!, { z: LEAN.about + far * cos + ((wall.low + wall.high) / 2 - TOWER.y) * sin, low: wall.low - sinks, high: wall.high - sinks });
  }
  // He stumbles a step or two down the slope while it moves, never near the edge, and stands firm once it rests.
  const room = clamp((TOP.z1 - 2.5 - hero.z) / 2, 0, 1);
  if (hero.on?.tag === "tower" && !hero.leap && lean.t > groans && lean.t < groans + tips) drags(hero, 0, 1.1 * room * Math.sin((Math.PI * (lean.t - groans)) / tips), 0.09, dt);
}

/** Metres that a push still carries him, for each metre a second of it. */
const RUNS_ON = 0.09 / Math.LN2;
/** A wave throws him as far as an edge that broke off, and not over it: only his own steps do that. */
function holdBack(w: World<RoofsOwn>): void {
  const { hero, own } = w;
  if (!hero.on || !w.zones.some(({ kind }) => kind.includes("wave"))) return;
  if (hasGone(own, "rim-1")) hero.kx = Math.max(hero.kx, -Math.max(0, hero.x - TOP.x0 - 0.5) / RUNS_ON);
  if (hasGone(own, "rim-2")) hero.kz = Math.min(hero.kz, Math.max(0, TOP.z1 - hero.z - 0.5) / RUNS_ON);
  if (hasGone(own, "rim-3")) hero.kx = Math.min(hero.kx, Math.max(0, TOP.x1 - hero.x - 0.5) / RUNS_ON);
}

/** A fall gives him back to the roof he was on, wherever that has drifted, and never into the gust that threw him off. */
function keepSteady(w: World<RoofsOwn>): void {
  const { hero, own } = w;
  own.calm = own.wind.on && own.wind.t >= WIND.sign ? (own.calm ?? { ...hero.steady }) : null;
  if (own.calm) hero.steady = { ...own.calm };
  // The last roof may have leaned since he stood there.
  if (own.lean.steep > 0) hero.steady.y = TOWER.y + liftAt(own, hero.steady.z);
  if (hero.on) own.hold = isRoof(hero.on.mover) ? hero.on.mover : hero.on.tag === "tipping" ? "tipping" : null;
  if (own.hold === null) return;
  const at = own.hold === "tipping" ? TIPPING : outOf(w.movers[own.hold]!.now, { x: 0, y: 0, z: 0 });
  hero.steady = { x: at.x, y: at.y, z: at.z, yaw: hero.steady.yaw };
}

// ---------- The machine that plays it ----------

const walkTo = (w: World, draft: Orders, to: { x: number; z: number }, stops = 0.15): Orders => {
  const { hero } = w;
  if (Math.hypot(to.x - hero.x, to.z - hero.z) < stops) return { ...draft, ahead: 0, right: 0 };
  const d = headingTo(hero, to) - draft.yaw;
  return { ...draft, ahead: Math.cos(d), right: -Math.sin(d) };
};
/** Whether what he is ordered to do leads him to +x or -x, as he looks now. */
const against = (draft: Orders, way: number): Orders => {
  const d = turnTo(draft.yaw, way);
  return { ...draft, ahead: Math.cos(d), right: -Math.sin(d), dodge: false };
};
const NEXT: Readonly<Record<string, { x: number; z: number }>> = {
  "slab-1": { x: 25.2, z: 134.6 }, "slab-2": { x: 25.2, z: 141 }, "slab-3": { x: 25.2, z: 145.6 }, "slab-4": { x: 21, z: 145.6 }, "slab-5": { x: 14, z: 145.6 },
};

/** While the first dish is hidden from him he steps round his chimney to the nearest place from where he sees it, once it holds its fire. */
function peeks(w: World<RoofsOwn>, draft: Orders): Orders {
  const { hero } = w;
  const [dish] = w.foes;
  if (!dish || dish.mood === "rise" || dish.mood === "windup" || dish.mood === "lunge" || sees(w, hero, dish, 1.5)) return draft;
  for (let far = 0.8; far < 5; far += 0.6) for (let i = 0; i < 12; i++) {
    const at = { x: hero.x + Math.sin((i * Math.PI) / 6) * far, y: hero.y, z: hero.z + Math.cos((i * Math.PI) / 6) * far };
    if (at.x > DISHES.x0 + 0.8 && at.x < DISHES.x1 - 0.8 && at.z > DISHES.z0 + 0.8 && at.z < DISHES.z1 - 0.8 && sees(w, hero, at, 0.4) && sees(w, at, dish, 1.5)) return walkTo(w, draft, at);
  }
  return draft;
}

function pilot(w: World<RoofsOwn>, draft: Orders): Orders {
  const { hero, own } = w;
  // Won: he stands and looks at it.
  if (w.won !== null) return { ...draft, ahead: 0, right: 0 };
  if (hero.leap) return draft;
  if (own.wind.on && own.wind.sign > 0.5 && !own.wind.sheltered && hero.x < 26) return against(draft, Math.PI / 2);
  const tips = own.tilt;
  if (hero.on?.tag === "tipping" && !isPast(w, "stand") && Math.max(Math.abs(hero.x - TIPPING.x), Math.abs(hero.z - TIPPING.z)) > 3.1 && Math.hypot(tips.x, tips.z) > 0.05) return walkTo(w, { ...draft, dodge: false }, TIPPING);
  // From over there the dish is seen best beside the plank, where the wall ends and a chimney is near.
  if (w.beats.plank!.begun !== null && !isPast(w, "plank") && hero.x < 14 && (hero.z < 43.8 || hero.x < 8.5)) return walkTo(w, draft, { x: 12, z: 47 });
  if (w.beats.head!.begun !== null && !isPast(w, "head")) return peeks(w, draft);
  // Off the chimney again, by the way he came.
  if (hero.on && hero.x > POCKET.x0 && hero.x < POCKET.x1 && hero.z > POCKET.z0 && hero.z < POCKET.z1) return walkTo(w, draft, { x: DISHES.x1, z: 38.7 });
  if (w.foes.length) return draft;
  // Where more are to come he waits in the middle, not at the shut door or the bare edge.
  if (own.wind.on) return walkTo(w, draft, { x: 26, z: 63 }, 0.4);
  if (hero.on?.tag === "tipping" && !isPast(w, "stand")) return walkTo(w, draft, TIPPING, 0.4);
  const on = hero.on?.mover;
  const step = on !== undefined ? NEXT[on] : undefined;
  if (step) return walkTo(w, draft, step);
  const id = on === "roof-a" ? "leap-b" : on === "roof-b" ? "leap-c" : on === "roof-c" ? "leap-pillars" : hero.z > 77.5 && hero.z < TERRACE.z1 ? "leap-a" : null;
  if (id === null || (draft.ahead === 0 && draft.right === 0)) return draft;
  if (on === "roof-c" && !isPast(w, "washing-day")) return walkTo(w, draft, w.movers[on]!.now, 0.4);
  const { from, to } = w.level.leaps!.find((leap) => leap.id === id)!;
  if (!w.off.has(id)) return walkTo(w, draft, Math.abs(hero.x - from.x) > 0.5 ? { x: from.x, z: from.z - 0.7 } : { x: hero.x, z: to.z });
  // Until it comes, he waits a little inside the edge.
  return walkTo(w, draft, { x: on === "roof-c" ? from.x : isRoof(on) ? w.movers[on]!.now.x : 26, z: from.z - 1.5 }, 0.4);
}

// ---------- The level ----------

const hung = (who: "washing", at: { x: number; z: number }, y: number, lines: readonly Line[] | null, more: Partial<Arrival> = {}): Arrival => ({ who, ...at, y: y + 0.15, ...(lines && { own: { lines } }), ...more });

const path: Spot[] = [
  { x: 2, y: 0, z: -2 }, { x: 0, y: 0, z: 3 }, { x: 0, y: 0, z: 13 }, { x: 0, y: 0.4, z: 17.4 }, { x: 0, y: 0.4, z: 25 }, { x: 2, y: 0.4, z: 29.6 },
  { x: 2, y: 0.9, z: 34.4 }, { x: 3.6, y: 0.9, z: 38.6 }, { x: 4.6, y: 0.9, z: 43.6 }, { x: 8.4, y: 0.9, z: 47.5 }, { x: 13, y: 0.9, z: 47.5 },
  { x: 22, y: 1.4, z: 47.5 }, { x: 26.5, y: 1.4, z: 49 }, { x: 26.5, y: 1.4, z: 51.8 }, { x: 26.5, y: 2.6, z: 55.8 }, { x: 26, y: 2.6, z: 62 }, { x: 26, y: 2.6, z: 69.5 },
  { x: 26, y: 3.2, z: 74.5 }, { x: 28.3, y: 3.2, z: 76.8 }, { x: 26, y: 3.2, z: 79.4 }, { x: 26, y: 3.2, z: 103.5 }, { x: 21, y: 3.3, z: 114 }, { x: 21, y: 3.6, z: 134.2 },
  { x: 25.2, y: 3.6, z: 134.2 }, { x: 25.2, y: 3.4, z: 145.6 }, { x: 13.7, y: 3.6, z: 145.6 }, { x: 13.7, y: 3.8, z: 159.7 }, { x: 13.7, y: 4.4, z: 163.6 }, { x: 13.7, y: 4.4, z: 168.4 },
];
/** Metres along the path as far as one of its corners, and some more. */
const upTo = (corner: number, more = 0): number => path.slice(1, corner + 1).reduce((s, to, i) => s + Math.hypot(to.x - path[i]!.x, to.y - path[i]!.y, to.z - path[i]!.z), 0) + more;

export const rooftops: Level<RoofsOwn> = {
  name: "rooftops",
  title: "The Loose Rooftops",
  about: "The roofs have come loose from their houses. Mind the gap.",
  parts: [
    { name: "Laundry roof", at: 0, line: "Nobody hung this out to dry." },
    { name: "Dish roof", at: upTo(6, -0.4), line: "Something up here has very good reception." },
    { name: "Pigeon loft", at: upTo(14), line: "Even the pigeons stay indoors tonight." },
    { name: "Clothes line crossing", at: upTo(17, 0.2), line: "Every roof goes its own way." },
    { name: "Bare pillars", at: upTo(21, 14.6), line: "Nobody ever finished this house." },
    { name: "Water tower", at: upTo(27, 0.2), line: "It has held its breath for years." },
  ],
  path, floors, walls, movers, leaps,
  off: ["plank-1", "plank-2", "plank-3", "plank-4", "leap-pocket", "leap-pocket-back", "leap-a", "leap-b", "leap-c", "leap-pillars", "rope-front", "rope-back", "edge-1", "edge-2", "edge-3"],
  gifts: [
    { what: "star", x: 11.4, y: DISHES.y, z: 36 },
    { what: "star", x: 19.4, y: POCKET.y, z: 39.8 },
    { what: "heart", x: 28.3, y: TERRACE.y, z: 76.8 },
    { what: "star", x: 29.9, y: 3.4, z: 141.4 },
    { what: "heart", x: 13.7, y: CORE.y, z: 145.6 },
  ],
  meeting,
  beats: [
    {
      id: "sheet", part: 0, at: 0, idea: "A sheet is not a sheet: one of nine on the lines has two hollow eyes.", says: "Eight sheets were hung out tonight. Count them.",
      comes: [hung("washing", NINTH, LAUNDRY.y, null, { heading: Math.PI, own: { hangs: true } })],
    },
    {
      id: "lines", part: 0, at: upTo(3, 0.6), after: "sheet", idea: "Along the lines: they are its road, and shot down from one it is slow on foot.", says: "The lines are its road.",
      comes: [hung("washing", { x: 3.6, z: 28.6 }, LINES_ROOF.y, WEB), hung("washing", { x: -5.8, z: 26 }, LINES_ROOF.y, WEB, { after: 1.6 }), { who: "sootling", x: 4.4, z: 23.4, y: LINES_ROOF.y, heading: Math.PI, own: { hides: true } }], then: { adds: ["plank-1"] },
    },
    {
      id: "head", part: 1, at: upTo(6, 0.4), idea: "It turns its head: a red cone sweeps the roof, and chimneys and tanks throw shadows in it.", says: "Chimneys keep secrets. Stay behind them.",
      comes: [{ who: "dish", x: 5.4, z: 48, heading: Math.PI }, { who: "rocker", x: -1.6, z: 47.5, y: DISHES.y, after: 5 }], then: { adds: ["plank-2"] },
    },
    {
      id: "plank", part: 1, at: upTo(9, -1), after: "head", idea: "The plank: nine metres without cover, and the dish on the far side can see it.", says: "Wait until it looks away. Or make it.",
      first: { adds: ["leap-pocket", "leap-pocket-back"] }, comes: [{ who: "dish", x: 28, z: 46.6, heading: -Math.PI / 2 }], then: { adds: ["plank-3"] },
    },
    {
      id: "wind", part: 2, at: upTo(14, 1.5), idea: "The wind: gusts push towards the open edge, and laundry and pigeons show them first.", says: "The laundry feels the wind before you do.", most: 3,
      // The first gust is his alone. The second takes whoever comes from the open side; the last one has the wind behind it.
      comes: [{ who: "teeth", x: 31.5, z: 60, after: 2.6 }, { who: "teeth", x: 20.6, z: 63.4, after: 4.6 }, { who: "teeth", x: 23, z: 65.6, after: 4.9 }, { who: "swaddler", x: 31.6, z: 66.2, y: LOFT.y, after: 8.4 }],
      until: { flag: "loft-opens" }, then: { removes: ["loft-door", "pen-gate"] },
    },
    { id: "quiet", part: 2, after: "wind", idea: "Quiet: the loft opens and hundreds of pigeons fly against the moon.", until: { seconds: 6 } },
    { id: "drift", part: 3, at: upTo(18), after: "wind", idea: "Drifting roofs: three small ones float past one another, and he leaps when they are near.", says: "They always come back. Leap when they do.", until: { flag: "docked" } },
    {
      id: "washing-day", part: 3, after: "drift", idea: "It throws the washing: a dish holds him in its beam while Washing comes along the lines.", says: "One looks for you. The others fetch you.",
      first: { adds: ["rope-front", "rope-back"] }, then: { removes: ["rope-front", "rope-back"] },
      comes: [
        { who: "dish", x: ROOF_FIGHTS.x + 3.6, z: ROOF_FIGHTS.z + 4, y: ROOF_FIGHTS.y, heading: Math.PI },
        { ...hung("washing", { x: 35.5, z: 121.8 }, 3.9, CROSSING_LINES), after: 1.4 },
        { ...hung("washing", { x: 6.5, z: 123 }, 3.9, CROSSING_LINES), after: 4 },
      ],
    },
    { id: "falls", part: 4, at: upTo(21, 15.4), idea: "The house falls away under him: each slab breaks off two seconds after he steps on it.", says: "Do not stop.", until: { reach: upTo(25, -0.8) } },
    {
      id: "stand", part: 4, at: upTo(25, 5.6), after: "falls", idea: "Hold the balance: for a quarter of a minute one last slab tips towards wherever most of them stand, and whoever is pushed near its edge is gone.", says: "Hold the balance. Push them off.", most: 4,
      // They climb up faster than he can shoot them; time is on his side, and so is the edge.
      comes: [
        hung("washing", { x: 22, z: 157.4 }, TIPPING.y, null), { who: "teeth", x: 10.6, z: 158.3, after: 2 }, { who: "teeth", x: 10.6, z: 156.6, after: 2 },
        hung("washing", { x: 22, z: 153.4 }, TIPPING.y, null, { after: 5 }), { who: "teeth", x: 10.6, z: 158.3, after: 6.5 }, { who: "teeth", x: 10.6, z: 156.6, after: 6.5 },
        { who: "teeth", x: 10.6, z: 158.3, after: 10.5 }, { who: "teeth", x: 10.6, z: 156.6, after: 10.5 },
      ],
      until: { seconds: 15 },
      then: { adds: ["plank-4"] },
    },
    {
      id: "cistern", part: 5, at: upTo(27, 3), idea: "The Cistern, on a great flat roof that loses its edges, with the red moon behind it.", says: "The water tower turns round.",
      first: { removes: ["plank-4"] }, comes: [{ who: "cistern", x: 13.7, z: 177, heading: Math.PI }],
    },
  ],
  abyss: 7,
  rules: {
    create(w) {
      // Leaps and strips change as they go: each world has its own.
      w.level = { ...w.level, leaps: leaps.map((leap) => ({ ...leap, from: { ...leap.from }, to: { ...leap.to } })) };
      w.floors = w.floors.map((floor) => (floor.tag === "tipping" || floor.tag === "tower" ? { ...floor } : floor));
      w.walls = w.walls.map((wall) => (onTower(wall) ? { ...wall } : wall));
      const past = isPast(w, "washing-day");
      const none = (names: readonly string[]): Record<string, null> => Object.fromEntries(names.map((name) => [name, null]));
      return {
        sheets: Object.fromEntries(SHEETS.map(({ id }) => [id, 0])),
        laid: Object.fromEntries(["plank-1", "plank-2", "plank-3", "plank-4"].map((id) => [id, w.off.has(id) ? null : 9])),
        bends: 0, wind: { t: 2.6, on: false, sign: 0, force: 0, sheltered: false, gusts: 0 }, pigeons: null, drift: 0, carries: past ? CROSSING : null, lands: past ? 1 : 0,
        slabs: none(Object.keys(SLABS)), tilt: { x: 0, z: 0, vx: 0, vz: 0 }, rims: none(RIMS.map(({ id }) => id)), lean: { t: null, steep: 0 }, hold: null, calm: null, plank: false,
      };
    },
    step(w, dt) {
      const { own } = w;
      moveSheets(w, dt);
      movePlanks(w, dt);
      moveWind(w, dt);
      if (own.pigeons !== null) own.pigeons += dt;
      else if (w.beats.quiet!.begun !== null && !isPast(w, "quiet")) {
        own.pigeons = 0;
        say(w, "pigeons", { x: 26, y: 5, z: 70 }, 2);
      }
      moveRoofs(w, dt);
      moveSlabs(w, dt);
      moveTipping(w, dt);
      moveRims(w, dt);
      moveLean(w, dt);
      holdBack(w);
      keepSteady(w);
    },
  },
  pilot,
};
