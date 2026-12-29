import { meeting } from "../meets/bridge";
import type { V3 } from "../../arena/banisher";
import { footing } from "../ground";
import { isAloft } from "../hits";
import { bring } from "../play";
import { type Arrival, flatGap, type Floor, type FloorBox, isClear, type Level, near, type Spot, type Wall, type World } from "../world";
import { BROKEN } from "../bars";
import { bargeBeats, bargeFloors, bargeGifts, bargeLeaps, bargeMovers, bargesOwn, bargeWalls, moveBarges, THIRD } from "./bridge-barges";
import { bedBeats, bedFloors, bedGifts, bedOwn, bedWalls, moveBed } from "./bridge-bed";
import { block, deck, rail, slopeX } from "./bridge-build";
import { BASIN, BEACHED, dockFloors, dockLeaps, dockOwn, dockWalls, moveDock, SPINE } from "./bridge-dock";
import { girderBeats, girderFloors, girderGifts, girderLeaps, girdersOwn, girderWalls, HANGER_STOPS, moveGirders } from "./bridge-girders";
import { type BridgeOwn, CABINS, CAR, CARS, FALSE_CAR, FALSE_LAMP, GIRDER, HUB, isOpen, JAM, LAMPS, LEFT, ofBeat, PART, say, SPAN, WATER, WAVES, WINCHES, WRECKAGE } from "./bridge-plan";
import { pilot } from "./bridge-pilot";
import { closer, GUARDS, hastens, strays } from "./bridge-press";
import { moveGap, moveHut, moveSerpent, moveSpan, moveWaves } from "./bridge-river";
import { holdOwn, moveHold, shipBeats, shipFloors, shipGifts, shipMovers, shipWalls } from "./bridge-ships";
import { hallOwn, moveHall, sluiceBeats, sluiceFloors, sluiceGifts, sluiceWalls } from "./bridge-sluices";
import { moveTower, towerBeats, towerFloors, towerGifts, towerLeaps, towerOwn, towerWalls } from "./bridge-tower";
import { moveTram, STAIR_DOWN, tramBeats, tramFloors, tramGifts, tramOwn, tramWalls, YARD } from "./bridge-tram";
import { at, path } from "./bridge-way";

/**
 * The Storm Bridge. Up to the torn edge the way goes along +z over the road; from there down onto the river, through its bed and
 * round a lighthouse back onto the girders above the road; over the gap and the swinging span along +z again, under the river
 * and up beside the hut, and from there along +x. Each new stretch has a file of its own, with its floors, beats and rules.
 */

const SUNK = -2.1;
const DRY = -1.3;
/** What the wrecks stand on, just under the water: a step up to them. */
const FOOT = -1.72;
const FAR = -1;
const Z = HUB.z;

const TIP: FloorBox = deck(-0.3, 1.5, 81.6, 91.2, -0.4, { id: "tip", open: true, tag: "girder" });

const floors: readonly Floor[] = [
  deck(-7, 7, -11, 13), deck(-5, 5, 13, 72),
  deck(-2.3, 0.7, 74.8, 79.7, 0, { mover: "hanger", tag: "girder", x: 0, z: 0 }), TIP, ...bargeFloors, ...shipFloors, ...bedFloors, ...towerFloors, ...girderFloors,
  deck(-5, 5, 93.2, 104), deck(GIRDER.x0, GIRDER.x1, GIRDER.z0, GIRDER.z1, GIRDER.y, { tag: "girder" }),
  { shape: "box", x: 0, z: 0, hw: SPAN.wide, hd: SPAN.half, y: 0, mover: "span" }, { shape: "ring", x: 0, z: 0, r0: 0, r1: SPAN.drum, y: 0, mover: "span" },
  ...[0, Math.PI].map((way): Floor => ({ shape: "ring", x: 0, z: 0, r0: SPAN.drum - 0.5, r1: SPAN.rim, from: way - 0.337, to: way + 0.337, y: 0, mover: "span" })),
  deck(YARD.x0, YARD.x1, YARD.z0, YARD.z1), ...tramFloors, ...sluiceFloors,
  slopeX(21.5, 27, Z - 4.5, Z + 4.5, 0, SUNK),
  deck(27, 48, Z - 5, Z + 5, SUNK, { tag: "water" }),
  ...([[29.5, 34, Z - 2.5, Z + 0.5], [36.5, 40, Z + 0.4, Z + 3.7], [42, 46, Z - 3.2, Z - 0.2]] as const).flatMap(([x0, x1, z0, z1]) => [
    deck(x0, x1, z0, z1, DRY, { tag: "wreck" }), deck(x0 - 0.5, x1 + 0.5, z0 - 0.5, z1 + 0.5, FOOT, { tag: "water" }),
  ]),
  slopeX(48, 51, Z - 5, Z + 5, SUNK, FAR - SUNK),
  deck(51, 65.6, Z - 5.5, Z + 5.5, FAR),
  deck(65.6, 69, Z - 3.5, Z + 3.5, FAR, { id: "neck" }),
  ...dockFloors,
];

/** The keeper's hut stands across the deck: whoever wants to go on goes through it. */
const HUT = { x0: 14, x1: 19.5, half: 2.2, door: 0.85, thick: 0.08 } as const;

const walls: readonly Wall[] = [
  // The promenade: planters, benches, lamps, and the barrier at the end of it.
  block(-6.9, -4.6, 1, 6, 0, 0.55, "planter"), block(4.9, 6.9, -1, 4, 0, 0.55, "planter"), block(4.9, 6.9, 7.5, 12, 0, 0.55, "planter"),
  rail(-7, -7, -11, 13), rail(7, 7, -11, 13), rail(-7, 7, -11, -11), rail(-7, -5, 13, 13), rail(5, 7, 13, 13),
  ...Object.values(LEFT),
  ...LAMPS.map(({ x, z }): Wall => ({ shape: "post", x, z, r: 0.12, low: 0, high: 4, see: true, tag: "lamp" })),
  { shape: "post", ...FALSE_LAMP, r: 0.16, low: 0, high: 3, see: true, tag: "lamp", id: "false-lamp" },
  rail(-5, 5, 34, 34, 0, { id: "barrier", tag: "barrier" }),
  // Between two frames the last wave tears the left railing off: there the way goes down to the river.
  rail(5, 5, 13, 68.6), rail(5, 5, 68.6, 72, 0, { id: "river-rail" }), rail(-5, -5, 13, 72),
  ...CARS, ...CABINS,
  { shape: "box", ...FALSE_CAR, hw: 0.72, hd: 1.1, low: 0, high: CAR.high, tag: "car", id: "false-car" },
  rail(-5, -5, 95.5, 104), rail(5, 5, 93.2, 104), rail(GIRDER.x1, GIRDER.x1, GIRDER.z0, GIRDER.z1, GIRDER.y), rail(GIRDER.x0, GIRDER.x1, GIRDER.z1, GIRDER.z1, GIRDER.y), rail(-5, -SPAN.wide, 104, 104), rail(SPAN.wide, 5, 104, 104),
  // The span carries its own, its winches, and its gates.
  ...WINCHES.map(({ a, r }): Wall => ({ shape: "post", x: Math.sin(a) * r, z: Math.cos(a) * r, r: 0.5, low: 0, high: 1.3, tag: "winch", mover: "span" })),
  ...[-1, 1].flatMap((side) => [-1, 1].map((end) => rail(side * SPAN.wide, side * SPAN.wide, end > 0 ? 6.3 : -12, end > 0 ? 12 : -6.3, 0, { mover: "span" }))),
  rail(-SPAN.wide, SPAN.wide, -11.7, -11.7, 0, { mover: "span", id: "span-near", tag: "gate" }), rail(-SPAN.wide, SPAN.wide, 11.7, 11.7, 0, { mover: "span", id: "span-far", tag: "gate" }),
  rail(YARD.x0, 18.8, YARD.z0, YARD.z0), rail(YARD.x0, STAIR_DOWN.x0, YARD.z1, YARD.z1),
  ...[HUT.x0, HUT.x1].flatMap((x) => [-1, 1].map((side) => {
    const [a, b] = [side * HUT.door, side * HUT.half].sort((p, q) => p - q) as [number, number];
    return block(x - HUT.thick, x + HUT.thick, Z + a, Z + b, 0, 2.8, "hut");
  })),
  block(HUT.x0, HUT.x1, Z - HUT.half - 0.08, Z - HUT.half + 0.08, 0, 2.8, "hut"),
  // To the right it has a window.
  block(HUT.x0, HUT.x1, Z + HUT.half - 0.08, Z + HUT.half + 0.08, 0, 0.95, "hut"), block(HUT.x0, HUT.x1, Z + HUT.half - 0.08, Z + HUT.half + 0.08, 0.95, 2.1, "window", true),
  block(HUT.x0, HUT.x1, Z + HUT.half - 0.08, Z + HUT.half + 0.08, 2.1, 2.8, "hut"),
  // Its ceiling, the bed, the stove and the desk under the window.
  block(HUT.x0, HUT.x1, Z - HUT.half, Z + HUT.half, 2.75, 3.4, "hut"), block(14.35, 16.25, Z - 2.15, Z - 1.3, 0, 0.55, "hut"), block(17.03, 17.67, Z - 2.15, Z - 1.5, 0, 0.8, "hut"), block(17.2, 18.8, Z + 1.48, Z + 2.15, 0, 0.78, "hut"),
  block(HUT.x1 - 0.06, HUT.x1 + 0.06, Z - HUT.door, Z + HUT.door, 0, 2.15, "hut", false, "hut-door"),
  rail(16.7, 16.7, Z - 4.5, Z - HUT.half), rail(16.7, 16.7, Z + HUT.half, Z + 4.5),
  rail(27, 48, Z - 5, Z - 5, SUNK), rail(27, 48, Z + 5, Z + 5, SUNK),
  // What stands out of the water beside the wrecks: an axle, a bow, a cab.
  ...WRECKAGE,
  rail(51, 65.6, Z - 5.5, Z - 5.5, FAR), rail(51, 65.6, Z + 5.5, Z + 5.5, FAR),
  // He is to stand with his back to it: the camera looks through it, and it opens up before him.
  { shape: "box", ...JAM, low: FAR, high: FAR + 2.6, tag: "jam", id: "jam", see: true },
  ...dockWalls,
  ...bargeWalls, ...shipWalls, ...bedWalls, ...towerWalls, ...girderWalls, ...tramWalls, ...sluiceWalls,
];

const eel = (spots: readonly (readonly [number, number])[], y = 0, more: Partial<Arrival> = {}): Arrival => ({ who: "lampeel", x: spots[0]![0], z: spots[0]![1], y, own: { spots: spots.map(([x, z]) => ({ x, y, z })) }, ...more });

/** Nobody comes with it: it keeps the beat open until the second wave has gone over the deck and torn the girder loose. */
const SECOND_WAVE: Arrival = { who: "teeth", x: 0, z: 66, after: Infinity };

export const bridge: Level<BridgeOwn> = {
  name: "bridge",
  title: "The Storm Bridge",
  about: "An iron bridge buckling in a gale. Tonight, the river has come to claim the crossing.",
  parts: [
    { name: "Promenade", at: 0, line: "One by one, the river snuffs the streetlamps." },
    { name: "Stranded Cars", at: at("start", 43), line: "Abandoned mid-crossing. Nobody came back for them." },
    { name: "Barges", at: at("torn"), line: "The river bears your weight—for now.", plain: true },
    { name: "Ship Graveyard", at: at("strand"), line: "Beached hulls lying in the mud as if asleep." },
    { name: "Bared Riverbed", at: at("ladder", -1.6), line: "The Nile holds its breath. Run while you can.", plain: true },
    { name: "Lighthouse", at: at("rock"), line: "A single lantern still burns above the flood." },
    { name: "Gallery", at: at("gallery", -0.6), line: "A diver climbed up to snuff the beacon.", plain: true },
    { name: "Top of the Girders", at: at("wire", 0.5), line: "The same drowned road, seen from the iron ribs above." },
    { name: "Broken Gap", at: at("edge", -5.6), line: "Once, this was a single span.", plain: true },
    { name: "Swing Span", at: at("across", 12), line: "Built to pivot aside and let the river traffic through." },
    { name: "Tram Stop", at: at("yard", -0.5), line: "The last tram descended years ago.", plain: true },
    { name: "Three Wheels", at: at("door"), line: "Whoever lets the river in can also drain it away." },
    { name: "Sunken Deck", at: at("out", 5), line: "Once, the river won this stretch outright.", plain: true },
    { name: "Far Gate", at: at("gate", 18.3), line: "The opposite bank—and whatever guards it." },
  ],
  path, floors, walls,
  movers: {
    ...bargeMovers, ...shipMovers, hanger: { ...HANGER_STOPS[0]!, turn: 0 }, span: { x: HUB.x, y: 0, z: HUB.z, turn: 0 },
    "coil-1": { x: -9.5, y: WATER - 5, z: 4, turn: 0 }, "coil-2": { x: -9.9, y: WATER - 5, z: 0, turn: 0 }, "coil-3": { x: -10.3, y: WATER - 5, z: -4, turn: 0 }, head: { x: -10.5, y: WATER - 4, z: 8, turn: 0.25 },
  },
  rides: { hanger: HANGER_STOPS },
  off: ["span-near", "to-winch", "to-third", "bed", "to-scow", "to-dock", "lock-gate"],
  leaps: [
    { from: { x: -0.8, y: 0, z: 79.3 }, to: { x: 0.6, y: -0.9, z: 82.4 }, wide: 1.6 },
    { from: { x: 0.6, y: -0.8, z: 90.7 }, to: { x: 0, y: 0, z: 94 }, wide: 1.1, high: 1.2 },
    { from: { ...GIRDER.up.from, y: 0 }, to: { ...GIRDER.up.to, y: GIRDER.y }, wide: 0.9, high: 1.5 }, { from: { ...GIRDER.down.from, y: GIRDER.y }, to: { ...GIRDER.down.to, y: 0 }, wide: 0.9, high: 1.1 },
    ...dockLeaps, ...bargeLeaps, ...towerLeaps, ...girderLeaps,
  ],
  gifts: [
    { what: "star", x: 3.7, y: 0, z: 29.6 }, { what: "heart", x: -3.9, y: 0, z: 69.6 }, { what: "star", ...GIRDER.star, y: GIRDER.y }, { what: "heart", x: 17.3, y: 0, z: Z - 0.9 },
    { what: "star", x: 38.3, y: DRY, z: Z + 2.8 },
    // On the cab of the lorry, the last dry place before the gate; and behind the gate.
    { what: "heart", x: 44.4, y: DRY, z: Z - 2.4 }, { what: "heart", x: 67.4, y: FAR, z: Z + 2.4 },
    ...bargeGifts, ...shipGifts, ...bedGifts, ...towerGifts, ...girderGifts, ...tramGifts, ...sluiceGifts,
    { what: "heart", x: 88.4, y: BASIN.y, z: 136.6 }, { what: "star", x: SPINE.x, y: SPINE.y, z: 139.4 },
  ],
  meeting,
  beats: [
    { id: "goes-along", part: PART.promenade, at: 0.5, idea: "Coils rise and sink beside the bridge as he walks; lamps go out one after another as it passes.", says: "Something in the river is pacing you along the rail.", until: { reach: at("start", 28.5) } },
    {
      id: "lamp-too-many", part: PART.promenade, after: "goes-along", at: at("start", 28.5), idea: "One street lamp stands in the middle of the way, and is held by a mouth.", says: "Every lamp has gone dark—except the one in your path.",
      comes: [eel([[FALSE_LAMP.x, FALSE_LAMP.z], [-2.8, 30.5], [2.9, 28.6], [0.4, 31.6]])], first: { removes: ["false-lamp"] }, then: { removes: ["barrier"] },
    },
    { id: "one-walks", part: PART.cars, at: at("start", 47.5), idea: "One of these cars walks.", says: "One of these parked cars is still alive.", comes: [{ who: "crab", ...FALSE_CAR, heading: Math.PI + 0.5 }], first: { removes: ["false-car"] } },
    {
      id: "waves", part: PART.cars, after: "one-walks", at: at("start", 61.5), idea: "Every 6 s a wave sweeps the deck from the left; behind a car one keeps standing, in the open one is carried to the rail.", says: "Waves sweep the deck—duck behind a car to hold your footing.",
      comes: [
        { who: "teeth", x: 0.2, z: 62.5, after: 0.4 }, eel([[-2.7, 67.7], [0, 60.9], [-3.7, 57.6], [-0.3, 70.2]], 0, { after: 1.2 }),
        { who: "teeth", x: 3.7, z: 67.6, after: 2.5 }, { who: "teeth", x: -0.6, z: 67.8, after: 5 }, SECOND_WAVE,
      ],
      then: { removes: ["river-rail"] },
    },
    ...bargeBeats, ...shipBeats, ...bedBeats, ...towerBeats, ...girderBeats,
    { id: "leap", part: PART.gap, after: "rides-down", at: at("tip", -4), idea: "The deck is torn: a hanging girder, a girder that tips, and the head that rises between them.", says: "Sprint and leap—don't linger on the tipping girder.", until: { reach: at("across", 1) } },
    {
      id: "two-lamps", part: PART.gap, after: "leap", at: at("across", 1.4), idea: "Two Eels light one another: only the dark one can be hurt well. A Telephone rings in the old gantry, and as long as it rings both lamps burn.", says: "Silence the ringing phone first, then shoot the unlit eel.",
      comes: [eel([[3.2, 101.2], [3.6, 98.6], [1.6, 103]]), eel([[-3.2, 102.2], [-3.6, 99.4], [-1.7, 103.2]]), { who: "phone", x: 6.3, y: GIRDER.y, z: 99.6 }, { who: "wellwalker", x: 0, z: 103, after: 7 }, { who: "cloche", x: 2, z: 97, after: 11 }],
      // The arms of the span come down before him, so that he stays between the two, and go up when both are gone.
      first: { adds: ["span-near"] }, then: { removes: ["span-near"] },
    },
    {
      id: "turns", part: PART.span, at: at("across", 16.5), idea: "The middle span swings round with him on it, and he has to hold out until its far end meets the other bank.", says: "The span is swinging wide—hold out until it locks.", most: 6,
      comes: [{ who: "crab", x: 0, z: 121, after: 0.8 }, { who: "wheezer", x: -5, z: 118, after: 4 }, { who: "wheezer", x: 13.2, y: 0, z: Z - 3, after: 11 }, { who: "cloche", x: 4, z: 111, after: 7 }, { who: "crab", x: 0, z: 111, after: 14 }, { who: "cloche", x: 3, z: 117, after: 16 }, { who: "wheezer", x: -4, z: 114, after: 18, left: 4 }, { who: "diver", x: -3, z: 112, after: 9 }, { who: "intruder", x: 5, z: 114, after: Infinity }],
      until: { flag: "span-met" }, first: { adds: ["span-near"] }, then: { removes: ["span-far"] },
    },
    { id: "quiet", part: PART.span, after: "turns", at: at("hub", 12.5), idea: "The keeper's hut: a dry place, a lantern, rain on tin.", says: "The keeper left a lantern burning for someone.", until: { reach: at("yard", -0.8) } },
    ...tramBeats, ...sluiceBeats,
    {
      id: "under-water", part: PART.sunken, after: "river-falls", at: at("sunk", -1), most: 6, idea: "The deck lies half a metre deep: he is slower there, the wrecks are dry, and Eels come only out of the water.", says: "Deep water slows your steps—climb onto the dry wrecks.",
      comes: [
        eel([[35.4, Z - 2.8], [35, Z + 3.2], [40.9, Z - 2.6]], SUNK, { after: 0.4 }), { who: "wellwalker", x: 41, z: Z + 1, y: SUNK, after: 2.5 },
        { who: "diver", x: 40.8, y: SUNK, z: Z - 1.2, after: 2.5 }, eel([[42.6, Z + 3], [46.9, Z + 2.2], [40.6, Z - 1.9]], SUNK, { after: 5 }), { who: "earhorn", x: 52.6, y: FAR, z: Z + 2.4, after: 6 }, { who: "wellwalker", x: 44.6, y: SUNK, z: Z + 2.6, after: 9 },
        { who: "cloche", x: 36, y: SUNK, z: Z + 3, after: 7 }, { who: "diver", x: 38, y: SUNK, z: Z - 3, after: 11, left: 5 }, 
      ],
    },
    {
      id: "hammer", part: PART.sunken, after: "under-water", at: at("gate", 8.5), idea: "The gate is jammed with wrecks, and only the Crab's charge breaks it.", says: "Bait the brute into charging the jammed gate, then dodge.",
      comes: [{ who: "crab", x: 53.2, z: Z + 1.5, after: 0.2 }, { who: "cloche", x: 56.4, y: FAR, z: Z - 4, after: 4 }, { who: "cloche", x: 55, y: FAR, z: Z + 4.4, after: 8 }, { who: "diver", x: 56, y: FAR, z: Z - 3, after: 11 }], until: { flag: "hammered" }, then: { removes: ["jam"] },
    },
    { id: "beam-goes-out", part: PART.sunken, after: "hammer", at: at("gate", 14.5), idea: "Behind the broken gate it is still. The beam of the lighthouse comes over his shoulder and shows him the landing; then a coil rises between him and the lamp, and for the first time tonight it is dark.", says: "The lighthouse beam goes dark—now nothing lights your back.", until: { seconds: 9 } },
    {
      id: "leviathan", part: PART.gate, after: "beam-goes-out", at: at("gate", 22.2), idea: "Boss: the Leviathan, on a deck with water on three sides.", says: "What stalked you through the storm now rises ahead.",
      // Its places are told by the height of the deck; its body goes on down into the water.
      // The first is beside the gate and not before it, so that its head stands against the sky.
      comes: [{ who: "leviathan", x: 95.2, y: FAR, z: Z - 5.5, own: {
        water: FAR - WATER, spots: [{ x: 95.2, y: FAR, z: Z - 5.5 }, { x: 81, y: FAR, z: Z - 9.2 }, { x: 81, y: FAR, z: Z + 9.2 }],
        // Its coils hold on to the two sides of the landing that the way down does not need.
        grips: [{ x: 91.2, y: FAR, z: Z + 7, turn: Math.PI }, { x: 88.4, y: FAR, z: Z - 7, turn: 0 }], basin: BASIN,
      } }], until: { flag: BROKEN }, first: { removes: ["neck"] },
    },
    { id: "span-collapse", part: PART.gate, after: "leviathan", idea: "The landing tears apart behind him: over a sinking scow he leaps down into a drained dock, and it comes in after him.", says: "The deck is tearing apart—sprint for the scow and leap!", until: { flag: "lock-shut" } },
    { id: "leviathan-beached", part: PART.gate, after: "span-collapse", idea: "The Leviathan on dry stone, with all of its length: bait it into a bollard, and stand high when the water comes.", says: "The lock holds. Bait it into a bollard—climb high before the flood.", turns: BEACHED },
  ],
  calls: ["crab"],
  abyss: 3.4,
  rules: {
    create(w) {
      const floor = { ...TIP };
      const barges = bargesOwn();
      // Two floors of this level change by themselves, and the plan has to stay as it is.
      w.floors = w.level.floors.map((one) => (one === TIP ? floor : one === THIRD ? barges.floor : one));
      if (w.part > PART.gap) w.movers.hanger!.now.y = 0;
      if (w.part > PART.span) {
        w.movers.span!.now.turn = SPAN.turn;
        w.off.add("hut-door");
      }
      return {
        swims: 2, lampsOut: w.part > PART.promenade ? LAMPS.length : 0, wave: { phase: "calm", t: 2, front: WAVES.half, struck: 0 }, swell: 3, carried: 0, swept: new Map(),
        tip: { floor, rest: -0.4, tilt: 0.5, held: 0 }, bite: null, pair: { lit: null, t: 0 }, span: { struck: 0, t: 0, moves: false }, crab: { fast: 0, gone: 0 }, hut: 0, sweep: null, sweeps: 0, dock: dockOwn(),
        barges, hold: holdOwn(), bed: bedOwn(), tower: towerOwn(w.part), girders: girdersOwn(w.part), tram: tramOwn(), hall: hallOwn(w.part), flood: w.part === PART.tram || w.part === PART.wheels ? 1 : 0, lures: true, lost: new Map(), seen: new Set(),
      };
    },
    step(w, dt) {
      moveWaves(w, dt);
      moveBarges(w, dt);
      moveHold(w, dt);
      moveBed(w, dt);
      moveTower(w, dt);
      moveGirders(w, dt);
      if (w.part === PART.gap) moveGap(w, dt, at("across"));
      moveSpan(w, dt);
      moveHut(w, dt);
      moveTram(w, dt);
      moveHall(w, dt);
      // The river that has turned the bridge stands higher after that, until he lets it go.
      w.own.flood = near(w.own.flood, w.beats.turns!.done !== null && !w.flags.has("sluiced") ? 1 : 0, 1.6, dt);
      moveSerpent(w, dt);
      moveDock(w, dt);
      for (const foe of w.foes) foe.guard ??= GUARDS[foe.beat]?.[foe.who] ?? 1;
      if (isOpen(w, "two-lamps")) shineInTurn(w, dt);
      if (isOpen(w, "hammer")) hammer(w, dt);
      if (isOpen(w, "leviathan") && !w.own.seen.has("leviathan")) {
        w.own.seen.add("leviathan");
        say(w, "neck-gone", { x: 67.3, y: FAR, z: Z });
      }
      const { on } = w.hero;
      if (on && on.tag === "water") w.hero.slowed = Math.min(w.hero.slowed, 0.62);
      hurry(w);
      closer(w);
      strays(w, dt);
      hastens(w, dt);
      if (isOpen(w, "under-water")) {
        followOut(w);
        staysOut(w);
      }
      keepOff(w);
    },
  },
  pilot,
};

/** Whoever runs past the cars meets the rest of them there, and not when he already stands at the torn edge. */
function hurry(w: World<BridgeOwn>): void {
  if (!isOpen(w, "waves")) return;
  const beat = w.beats.waves!;
  if (w.own.wave.struck > 1) beat.queue = beat.queue.filter(({ after }) => after !== Infinity);
  if (w.hero.z > 60.5) beat.queue = beat.queue.map((one) => (one.after === Infinity ? one : { ...one, after: Math.min(one.after ?? 0, w.time - beat.begun!) }));
}

/** What belongs to the sunken deck comes no farther than the top of the slope: nothing waits for him behind the hut, where he would neither see nor hear it. */
const SLOPE_TOP = 21.7;
function staysOut(w: World<BridgeOwn>): void {
  for (const foe of ofBeat(w, "under-water")) if (foe.x < SLOPE_TOP) foe.x = SLOPE_TOP;
}

/** Whoever has crossed the sunken deck does not leave the eels behind: they come to its near edge, and no longer wait where he was. */
const LAST_WATER: readonly Spot[] = [{ x: 46.9, y: SUNK, z: Z + 2.2 }, { x: 47.2, y: SUNK, z: Z - 0.4 }];
function followOut(w: World<BridgeOwn>): void {
  if (w.hero.x < 50) return;
  const beat = w.beats["under-water"]!;
  beat.queue = beat.queue.map((one, i) => (one.who !== "lampeel" || one.x === 46.9 ? one : { ...one, ...LAST_WATER[i % 2]!, after: 0, own: { spots: [...LAST_WATER] } }));
  for (const foe of ofBeat(w, "under-water")) {
    const own = foe.own as { spots: Spot[]; stays: number };
    if (foe.who !== "lampeel" || own.spots[0]?.x === 46.9) continue;
    [own.spots, own.stays] = [LAST_WATER.map((at) => ({ ...at })), 0];
  }
}

/** Nobody comes up right beside him: whoever would is given another place. */
function keepOff(w: World<BridgeOwn>): void {
  for (const { id } of w.level.beats) {
    if (!isOpen(w, id)) continue;
    const { queue } = w.beats[id]!;
    queue.forEach((one, i) => {
      if (one === SECOND_WAVE || flatGap(one, w.hero) > 4.4) return;
      const from: V3 = [w.hero.x, w.hero.y + 1.2, w.hero.z];
      const spots = (one.own?.spots as Spot[] | undefined) ?? [0, 1, 2, 3, 4, 5, 6, 7].map((n) => ({ x: w.hero.x + Math.sin(n * 0.785) * 6, y: 0, z: w.hero.z + Math.cos(n * 0.785) * 6 }));
      const free = spots.filter((at) => flatGap(at, w.hero) > 4.4 && footing(w, { x: at.x, y: w.hero.y + 0.6, z: at.z }, 0.6) !== null && isClear(w, from, [at.x, w.hero.y + 1.2, at.z])).sort((a, b) => flatGap(a, one) - flatGap(b, one))[0];
      if (free) queue[i] = { ...one, x: free.x, z: free.z };
    });
  }
}

/** Two eels take turns: the one whose lamp shines is hard to hurt, and lights the other. */
const PAIR = { shines: 3.8, worth: 0.2, dark: 0.9 } as const;
function shineInTurn(w: World<BridgeOwn>, dt: number): void {
  const { pair } = w.own;
  const all = ofBeat(w, "two-lamps");
  const eels = all.filter(({ who }) => who === "lampeel");
  // As long as it rings both lamps burn, and neither of them is hurt much.
  const rings = all.some(({ who }) => who === "phone");
  const lit = eels.find(({ id }) => id === pair.lit);
  pair.t += dt;
  const up = eels.filter((foe) => !isAloft(foe));
  // Alone, one has nobody who would light it, and stays dark.
  const next = eels.length < 2 || rings ? null : !lit ? up[0] : (pair.t >= PAIR.shines || isAloft(lit)) && up.some((foe) => foe !== lit) ? up.find((foe) => foe !== lit) : lit;
  if ((next?.id ?? null) !== pair.lit) {
    [pair.lit, pair.t] = [next?.id ?? null, 0];
    if (next) say(w, "lamp-passes", { x: next.x, y: next.y + 2.6, z: next.z });
  }
  for (const foe of eels) {
    (foe.own as { dark?: boolean }).dark = Boolean(next) && foe !== next;
    foe.guard = foe === next || rings ? PAIR.worth : PAIR.dark;
  }
}

/** Only something as heavy as the crab, and as fast as it charges, breaks the gate open. */
function hammer(w: World<BridgeOwn>, dt: number): void {
  const { crab } = w.own;
  const beast = ofBeat(w, "hammer").find(({ who }) => who === "crab");
  const jammed = !w.off.has("jam");
  if (!beast) {
    crab.fast = 0;
    if (!jammed) {
      w.flags.add("hammered");
      return;
    }
    if (w.beats.hammer!.queue.length > 0 || (crab.gone += dt) < 2) return;
    crab.gone = 0;
    const [x, z] = w.hero.z > Z ? [53.2, Z - 3] : [53.2, Z + 3];
    say(w, "hammer-again", { x, y: FAR, z });
    bring(w, { who: "crab", x, z }, "hammer");
    return;
  }
  crab.fast = Math.max(beast.pace.ahead, crab.fast - 60 * dt);
  // The front of the car is well ahead of its middle.
  const reaches = beast.x + 1.9 > JAM.x - JAM.hw && Math.sin(beast.heading) > 0.55 && Math.abs(beast.z - JAM.z) < JAM.hd;
  if (!jammed || crab.fast < 4 || !reaches) return;
  w.off.add("jam");
  say(w, "gate-broken", { x: JAM.x, y: FAR + 1, z: beast.z });
}
