import { meeting } from "../meets/bridge";
import type { Orders, V3 } from "../../arena/fight";
import { SPELLS } from "../../arena/spells";
import { FOES } from "../foes";
import { footing } from "../ground";
import { isAloft, weakOf } from "../hits";
import { eyeOf } from "../pilot";
import { bring } from "../play";
import { alongPath, type Arrival, clamp, flatGap, type Floor, type FloorBox, type Foe, headingTo, isClear, type Level, near, pathAt, type Spot, STEP, turnTo, type Wall, type World } from "../world";
import { BROKEN } from "../bars";
import { BASIN, BEACHED, dockFloors, dockLeaps, dockOwn, dockPath, dockWalls, moveDock, SPINE } from "./bridge-dock";
import { type BridgeOwn, CABINS, CAR, CARS, FALSE_CAR, FALSE_LAMP, GIRDER, HUB, isOpen, JAM, LAMPS, LEFT, ofBeat, say, SPAN, WATER, WAVES, WINCHES, WRECKAGE } from "./bridge-plan";
import { isSheltered, lees, moveGap, moveHut, moveSerpent, moveSpan, moveWaves } from "./bridge-river";

/** The Storm Bridge. Up to the swinging span the way goes along +z, and from there, once it has turned, along +x. */

const SUNK = -2.1;
const DRY = -1.3;
/** What the wrecks stand on, just under the water: a step up to them. */
const FOOT = -1.72;
const FAR = -1;
const Z = HUB.z;

const path: readonly Spot[] = [
  { x: 0, y: 0, z: -8 }, { x: 0, y: 0, z: 61.5 }, { x: -0.95, y: 0, z: 64.4 }, { x: -0.95, y: 0, z: 66.1 }, { x: 0, y: 0, z: 69 }, { x: 0, y: 0, z: 71.6 },
  // The hanging girder, the one that tips, and the pier behind the gap.
  { x: -0.8, y: 0, z: 75.7 }, { x: -0.8, y: 0, z: 79.3 }, { x: 0.6, y: -0.4, z: 82.4 }, { x: 0.6, y: -0.7, z: 90.8 }, { x: 0, y: 0, z: 94 },
  { x: 0, y: 0, z: Z }, { x: 21.5, y: 0, z: Z }, { x: 27, y: SUNK, z: Z },
  // From wreck to wreck.
  { x: 31.7, y: DRY, z: Z - 1 }, { x: 38.2, y: DRY, z: Z + 2 }, { x: 44, y: DRY, z: Z - 1.6 }, { x: 48, y: SUNK, z: Z }, { x: 51, y: FAR, z: Z }, ...dockPath,
];
/** Metres along the path of a place on it. */
const s = (x: number, z: number, y = 0): number => alongPath({ path } as unknown as Level, { x, y, z });
const ACROSS = s(0, 94);

const deck = (x0: number, x1: number, z0: number, z1: number, y = 0, more: Partial<FloorBox> = {}): FloorBox => ({ shape: "box", x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, y, ...more });
/** A slope that goes along +x. */
const slope = (x0: number, x1: number, wide: number, y: number, rise: number): FloorBox => ({ shape: "box", x: (x0 + x1) / 2, z: Z, hw: wide, hd: (x1 - x0) / 2, turn: Math.PI / 2, y, rise });
const TIP: FloorBox = deck(-0.3, 1.5, 81.6, 91.2, -0.4, { id: "tip", open: true, tag: "girder" });

const floors: readonly Floor[] = [
  deck(-7, 7, -11, 13), deck(-5, 5, 13, 72),
  deck(-2.3, 0.7, 74.8, 79.7, 0, { mover: "hanger", tag: "girder", x: 0, z: 0 }), TIP,
  deck(-5, 5, 93.2, 104), deck(GIRDER.x0, GIRDER.x1, GIRDER.z0, GIRDER.z1, GIRDER.y, { tag: "girder" }),
  { shape: "box", x: 0, z: 0, hw: SPAN.wide, hd: SPAN.half, y: 0, mover: "span" }, { shape: "ring", x: 0, z: 0, r0: 0, r1: SPAN.drum, y: 0, mover: "span" },
  ...[0, Math.PI].map((way): Floor => ({ shape: "ring", x: 0, z: 0, r0: SPAN.drum - 0.5, r1: SPAN.rim, from: way - 0.337, to: way + 0.337, y: 0, mover: "span" })),
  deck(12, 21.5, Z - 4.5, Z + 4.5),
  slope(21.5, 27, 4.5, 0, SUNK),
  deck(27, 48, Z - 5, Z + 5, SUNK, { tag: "water" }),
  ...([[29.5, 34, Z - 2.5, Z + 0.5], [36.5, 40, Z + 0.4, Z + 3.7], [42, 46, Z - 3.2, Z - 0.2]] as const).flatMap(([x0, x1, z0, z1]) => [
    deck(x0, x1, z0, z1, DRY, { tag: "wreck" }), deck(x0 - 0.5, x1 + 0.5, z0 - 0.5, z1 + 0.5, FOOT, { tag: "water" }),
  ]),
  slope(48, 51, 5, SUNK, FAR - SUNK),
  deck(51, 65.6, Z - 5.5, Z + 5.5, FAR),
  deck(65.6, 69, Z - 3.5, Z + 3.5, FAR, { id: "neck" }),
  ...dockFloors,
];

const rail = (x0: number, x1: number, z0: number, z1: number, y = 0, more: Partial<Wall> = {}): Wall => ({ shape: "box", x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: Math.max(0.05, (x1 - x0) / 2), hd: Math.max(0.05, (z1 - z0) / 2), low: y, high: y + 1.1, see: true, tag: "rail", ...more } as Wall);
const block = (x0: number, x1: number, z0: number, z1: number, low: number, high: number, tag: string, see = false, id?: string): Wall => ({ shape: "box", x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, low, high, tag, see, id });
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
  rail(5, 5, 13, 72), rail(-5, -5, 13, 72),
  ...CARS, ...CABINS,
  { shape: "box", ...FALSE_CAR, hw: 0.72, hd: 1.1, low: 0, high: CAR.high, tag: "car", id: "false-car" },
  rail(-5, -5, 95.5, 104), rail(5, 5, 93.2, 104), rail(GIRDER.x1, GIRDER.x1, GIRDER.z0, GIRDER.z1, GIRDER.y), rail(GIRDER.x0, GIRDER.x1, GIRDER.z1, GIRDER.z1, GIRDER.y), rail(-5, -SPAN.wide, 104, 104), rail(SPAN.wide, 5, 104, 104),
  // The span carries its own, its winches, and its gates.
  ...WINCHES.map(({ a, r }): Wall => ({ shape: "post", x: Math.sin(a) * r, z: Math.cos(a) * r, r: 0.5, low: 0, high: 1.3, tag: "winch", mover: "span" })),
  ...[-1, 1].flatMap((side) => [-1, 1].map((end) => rail(side * SPAN.wide, side * SPAN.wide, end > 0 ? 6.3 : -12, end > 0 ? 12 : -6.3, 0, { mover: "span" }))),
  rail(-SPAN.wide, SPAN.wide, -11.7, -11.7, 0, { mover: "span", id: "span-near", tag: "gate" }), rail(-SPAN.wide, SPAN.wide, 11.7, 11.7, 0, { mover: "span", id: "span-far", tag: "gate" }),
  rail(12, 21.5, Z - 4.5, Z - 4.5), rail(12, 21.5, Z + 4.5, Z + 4.5),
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
];

const eel = (spots: readonly (readonly [number, number])[], y = 0, more: Partial<Arrival> = {}): Arrival => ({ who: "lampeel", x: spots[0]![0], z: spots[0]![1], y, own: { spots: spots.map(([x, z]) => ({ x, y, z })) }, ...more });

/** Nobody comes with it: it keeps the beat open until the second wave has gone over the deck and torn the girder loose. */
const SECOND_WAVE: Arrival = { who: "teeth", x: 0, z: 66, after: Infinity };

export const bridge: Level<BridgeOwn> = {
  name: "bridge",
  title: "The Storm Bridge",
  about: "An iron bridge in a storm. The river has come for him.",
  parts: [
    { name: "Promenade", at: 0, line: "The lamps are going out." },
    { name: "Stranded cars", at: s(0, 35), line: "Nobody came back for them." },
    { name: "Broken gap", at: s(0, 71), line: "It was one bridge once." },
    { name: "Swing span", at: s(0, 104.2), line: "Built to let ships through." },
    { name: "Sunken deck", at: s(21.7, Z), line: "Here the river won." },
    { name: "Far gate", at: s(69.3, Z, FAR), line: "The other bank, and what guards it." },
  ],
  path, floors, walls,
  movers: {
    hanger: { x: -0.8, y: 5.5, z: 77.2, turn: 0 }, span: { x: HUB.x, y: 0, z: HUB.z, turn: 0 },
    "coil-1": { x: -9.5, y: WATER - 5, z: 4, turn: 0 }, "coil-2": { x: -9.9, y: WATER - 5, z: 0, turn: 0 }, "coil-3": { x: -10.3, y: WATER - 5, z: -4, turn: 0 }, head: { x: -10.5, y: WATER - 4, z: 8, turn: 0.25 },
  },
  off: ["span-near", "to-hanger", "to-scow", "to-dock", "lock-gate"],
  leaps: [
    { id: "to-hanger", from: { x: 0, y: 0, z: 71.7 }, to: { x: -0.8, y: 0, z: 75.8 }, wide: 2.4 },
    { from: { x: -0.8, y: 0, z: 79.3 }, to: { x: 0.6, y: -0.9, z: 82.4 }, wide: 1.6 },
    { from: { x: 0.6, y: -0.8, z: 90.7 }, to: { x: 0, y: 0, z: 94 }, wide: 1.1, high: 1.2 },
    { from: { ...GIRDER.up.from, y: 0 }, to: { ...GIRDER.up.to, y: GIRDER.y }, wide: 0.9, high: 1.5 }, { from: { ...GIRDER.down.from, y: GIRDER.y }, to: { ...GIRDER.down.to, y: 0 }, wide: 0.9, high: 1.1 },
    ...dockLeaps,
  ],
  gifts: [
    { what: "star", x: 3.7, y: 0, z: 29.6 }, { what: "heart", x: -3.9, y: 0, z: 69.6 }, { what: "star", ...GIRDER.star, y: GIRDER.y }, { what: "heart", x: 17.3, y: 0, z: Z - 0.9 },
    { what: "star", x: 38.3, y: DRY, z: Z + 2.8 }, { what: "heart", x: 61.5, y: FAR, z: Z + 4.4 },
    { what: "heart", x: 88.4, y: BASIN.y, z: 136.6 }, { what: "star", x: SPINE.x, y: SPINE.y, z: 139.4 },
  ],
  meeting,
  beats: [
    { id: "goes-along", part: 0, at: 0.5, idea: "Coils rise and sink beside the bridge as he walks; lamps go out one after another as it passes.", says: "Something in the river keeps up with you.", until: { reach: s(0, 20.5) } },
    {
      id: "lamp-too-many", part: 0, after: "goes-along", at: s(0, 20.5), idea: "One street lamp stands in the middle of the way, and is held by a mouth.", says: "All the lamps are out but one.",
      comes: [eel([[FALSE_LAMP.x, FALSE_LAMP.z], [-2.8, 30.5], [2.9, 28.6], [0.4, 31.6]])], first: { removes: ["false-lamp"] }, then: { removes: ["barrier"] },
    },
    { id: "one-walks", part: 1, at: s(0, 39.5), idea: "One of these cars walks.", says: "One of these cars is not empty.", comes: [{ who: "crab", ...FALSE_CAR, heading: Math.PI + 0.5 }], first: { removes: ["false-car"] } },
    {
      id: "waves", part: 1, after: "one-walks", at: s(0, 53.5), idea: "Every 6 s a wave sweeps the deck from the left; behind a car one keeps standing, in the open one is carried to the rail.", says: "When the water draws back, get behind a car.",
      comes: [
        { who: "teeth", x: 0.2, z: 62.5, after: 0.4 }, eel([[-2.7, 67.7], [0, 60.9], [-3.7, 57.6], [-0.3, 70.2]], 0, { after: 1.2 }),
        { who: "teeth", x: 3.7, z: 67.6, after: 2.5 }, { who: "teeth", x: -0.6, z: 67.8, after: 5 }, SECOND_WAVE,
      ],
    },
    { id: "leap", part: 2, at: s(0, 71), idea: "The deck is torn: a hanging girder, a girder that tips, and the head that rises between them.", says: "Run, and you leap. Do not wait on the girder.", until: { reach: ACROSS + 1 } },
    {
      id: "two-lamps", part: 2, after: "leap", at: ACROSS + 1.4, idea: "Two Eels light one another: only one shines at a time, and only the dark one can be hurt well.", says: "Shoot the one that is dark.",
      comes: [eel([[3.2, 101.2], [3.6, 98.6], [1.6, 103]]), eel([[-3.2, 102.2], [-3.6, 99.4], [-1.7, 103.2]])],
      // The arms of the span come down before him, so that he stays between the two, and go up when both are gone.
      first: { adds: ["span-near"] }, then: { removes: ["span-near"] },
    },
    {
      id: "turns", part: 3, at: s(0, 110.5), idea: "The middle span swings round with him on it, and he has to hold out until its far end meets the other bank.", says: "The river turns the bridge. Hold out until it lands.",
      comes: [{ who: "crab", x: 0, z: 121, after: 0.8 }, { who: "intruder", x: -5, z: 118, after: 7 }, { who: "intruder", x: 5, z: 114, after: Infinity }],
      until: { flag: "span-met" }, first: { adds: ["span-near"] }, then: { removes: ["span-far"] },
    },
    { id: "quiet", part: 3, after: "turns", at: s(12.5, Z), idea: "The keeper's hut: a dry place, a lantern, rain on tin.", says: "He left the lantern on for somebody.", until: { reach: s(20.6, Z) } },
    {
      id: "under-water", part: 4, at: s(26, Z, SUNK), idea: "The deck lies half a metre deep: he is slower there, the wrecks are dry, and Eels come only out of the water.", says: "The water slows you. The wrecks are dry.",
      comes: [
        eel([[35.4, Z - 2.8], [35, Z + 3.2], [40.9, Z - 2.6]], SUNK, { after: 0.4 }), { who: "teeth", x: 35.4, z: Z + 1.4, after: 2.2 }, { who: "teeth", x: 41, z: Z + 1.5, after: 5 },
        eel([[42.6, Z + 3], [46.9, Z + 2.2], [40.6, Z - 1.9]], SUNK, { after: 7 }),
      ],
    },
    {
      id: "hammer", part: 4, after: "under-water", at: s(59.5, Z, FAR), idea: "The gate is jammed with wrecks, and only the Crab's charge breaks it.", says: "Let it charge the gate. Then step aside.",
      comes: [{ who: "crab", x: 53.2, z: Z + 1.5, after: 0.2 }], until: { flag: "hammered" }, then: { removes: ["jam"] },
    },
    {
      id: "leviathan", part: 5, at: s(73.2, Z, FAR), idea: "Boss: the Leviathan, on a deck with water on three sides.", says: "This is what followed you.",
      // Its places are told by the height of the deck; its body goes on down into the water.
      // The first is beside the gate and not before it, so that its head stands against the sky.
      comes: [{ who: "leviathan", x: 95.2, y: FAR, z: Z - 5.5, own: {
        water: FAR - WATER, spots: [{ x: 95.2, y: FAR, z: Z - 5.5 }, { x: 81, y: FAR, z: Z - 9.2 }, { x: 81, y: FAR, z: Z + 9.2 }],
        // Its coils hold on to the two sides of the landing that the way down does not need.
        grips: [{ x: 91.2, y: FAR, z: Z + 7, turn: Math.PI }, { x: 88.4, y: FAR, z: Z - 7, turn: 0 }], basin: BASIN,
      } }], until: { flag: BROKEN }, first: { removes: ["neck"] },
    },
    { id: "span-collapse", part: 5, after: "leviathan", idea: "The landing tears apart behind him: over a sinking scow he leaps down into a drained dock, and it comes in after him.", says: "The deck is going. Run for the water, and leap.", until: { flag: "lock-shut" } },
    { id: "leviathan-beached", part: 5, after: "span-collapse", idea: "The Leviathan on dry stone, with all of its length: bait it into a bollard, and stand high when the water comes.", says: "The lock holds. Now neither of you leaves.", turns: BEACHED },
  ],
  calls: ["crab"],
  abyss: 3.4,
  rules: {
    create(w) {
      const floor = { ...TIP };
      // One floor of this level changes by itself, and the plan has to stay as it is.
      w.floors = w.level.floors.map((one) => (one === TIP ? floor : one));
      if (w.part >= 2) {
        w.movers.hanger!.now.y = 0;
        w.off.delete("to-hanger");
      }
      if (w.part > 3) {
        w.movers.span!.now.turn = SPAN.turn;
        w.off.add("hut-door");
      }
      return {
        swims: 2, lampsOut: w.part > 0 ? LAMPS.length : 0, wave: { phase: "calm", t: 2, front: WAVES.half, struck: 0 }, swell: 3, carried: 0, swept: new Map(), lowers: w.part >= 2 ? 1 : 0,
        tip: { floor, rest: -0.4, tilt: 0.5, held: 0 }, bite: null, pair: { lit: null, t: 0 }, span: { struck: 0, t: 0, moves: false }, crab: { fast: 0, gone: 0 }, hut: 0, sweep: null, sweeps: 0, dock: dockOwn(), lures: true, seen: new Set(),
      };
    },
    step(w, dt) {
      moveWaves(w, dt);
      if (w.part === 1 || w.part === 2) moveGap(w, dt, ACROSS);
      moveSpan(w, dt);
      moveHut(w, dt);
      moveSerpent(w, dt);
      moveDock(w, dt);
      for (const foe of w.foes) if (foe.who === "crab" || foe.who === "lampeel") foe.guard ??= GUARDS[foe.beat] ?? 1;
      if (isOpen(w, "two-lamps")) shineInTurn(w, dt);
      if (isOpen(w, "hammer")) hammer(w, dt);
      if (isOpen(w, "leviathan") && !w.own.seen.has("leviathan")) {
        w.own.seen.add("leviathan");
        say(w, "neck-gone", { x: 67.3, y: FAR, z: Z });
      }
      const { on } = w.hero;
      if (on && on.tag === "water") w.hero.slowed = Math.min(w.hero.slowed, 0.62);
      hurry(w);
      if (isOpen(w, "under-water")) followOut(w);
      keepOff(w);
    },
  },
  pilot,
};

/** What shots are worth in each beat: what a new nightmare can do shall be seen before it falls. */
const GUARDS: Readonly<Record<string, number>> = { "lamp-too-many": 0.3, "one-walks": 0.5, waves: 0.45, turns: 0.6, "under-water": 0.75, hammer: 0.7 };

/** Whoever runs past the cars meets the rest of them there, and not when he already stands at the torn edge. */
function hurry(w: World<BridgeOwn>): void {
  if (!isOpen(w, "waves")) return;
  const beat = w.beats.waves!;
  if (w.own.wave.struck > 1) beat.queue = beat.queue.filter(({ after }) => after !== Infinity);
  if (w.hero.z > 60.5) beat.queue = beat.queue.map((one) => (one.after === Infinity ? one : { ...one, after: Math.min(one.after ?? 0, w.time - beat.begun!) }));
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
  const eels = ofBeat(w, "two-lamps");
  const lit = eels.find(({ id }) => id === pair.lit);
  pair.t += dt;
  const up = eels.filter((foe) => !isAloft(foe));
  // Alone, one has nobody who would light it, and stays dark.
  const next = eels.length < 2 ? null : !lit ? up[0] : (pair.t >= PAIR.shines || isAloft(lit)) && up.some((foe) => foe !== lit) ? up.find((foe) => foe !== lit) : lit;
  if ((next?.id ?? null) !== pair.lit) {
    [pair.lit, pair.t] = [next?.id ?? null, 0];
    if (next) say(w, "lamp-passes", { x: next.x, y: next.y + 2.6, z: next.z });
  }
  for (const foe of eels) {
    (foe.own as { dark?: boolean }).dark = Boolean(next) && foe !== next;
    foe.guard = foe === next ? PAIR.worth : PAIR.dark;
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

// ---------- Help for the machine that plays ----------

function walkTo(w: World, draft: Orders, at: { x: number; z: number }): Orders {
  if (flatGap(at, w.hero) < 0.25) return { ...draft, ahead: 0, right: 0 };
  const d = headingTo(w.hero, at) - draft.yaw;
  return { ...draft, ahead: Math.cos(d), right: -Math.sin(d), aim: false };
}
/** Turns to one of several, instead of to the nearest, and shoots once it is on it. */
function lookAt(w: World, draft: Orders, foe: Foe): Orders {
  const [x, y, z]: V3 = weakOf(w, foe);
  const { hero } = w;
  const shakes = Math.sin(w.time * 5.1) * 0.012;
  const [yaw, pitch] = [Math.atan2(x - hero.x, z - hero.z) + shakes, Math.atan2(hero.y + 1.65 - y, Math.hypot(x - hero.x, z - hero.z)) + shakes * 0.6];
  const off = turnTo(hero.yaw, yaw);
  const now = { yaw: hero.yaw + clamp(off, -5 * STEP, 5 * STEP), pitch: near(hero.pitch, pitch, 0.06) };
  const d = draft.yaw - now.yaw;
  return { ...draft, ...now, eye: eyeOf(w, now.yaw, now.pitch), fire: Math.abs(off) < 0.03 && Math.abs(pitch - now.pitch) < 0.03, ahead: draft.ahead * Math.cos(d) + draft.right * Math.sin(d), right: draft.right * Math.cos(d) - draft.ahead * Math.sin(d) };
}
function pilot(w: World<BridgeOwn>, draft: Orders): Orders {
  const { hero, own } = w;
  // It has seen the water draw back.
  if (own.wave.phase !== "calm" && hero.z > WAVES.from - 1 && hero.z < WAVES.to + 1 && w.part === 1 && !(own.wave.phase === "draw" && own.wave.t < 0.25)) {
    if (isSheltered(w, hero)) return { ...draft, ahead: 0, right: 0, dodge: false };
    const lee = lees().sort((a, b) => flatGap(a, hero) - flatGap(b, hero))[0]!;
    return walkTo(w, draft, lee);
  }
  // In the hut it stops by the stove and looks at what goes by outside.
  if (isOpen(w, "quiet") && !w.off.has("hut-door") && hero.x > 14.4) {
    const yaw = hero.yaw + clamp(turnTo(hero.yaw, own.hut > 3.4 ? Math.PI / 2 : own.hut > 1.4 ? 0.45 : 2.5), -2.2 * STEP, 2.2 * STEP);
    const at = { x: 16.6, z: Z - 0.35 };
    const d = headingTo(hero, at) - yaw;
    const goes = flatGap(at, hero) < 0.25 ? 0 : 0.45;
    return { ...draft, yaw, eye: eyeOf(w, yaw, hero.pitch), aim: false, fire: false, ahead: goes * Math.cos(d), right: -goes * Math.sin(d) };
  }
  // The crab lies behind a car: it goes and looks, instead of walking on.
  const crab = isOpen(w, "one-walks") ? ofBeat(w, "one-walks")[0] : undefined;
  if (crab && crab.mood !== "rise" && [eyeOf(w, hero.yaw, hero.pitch), [hero.x, hero.y + 1.15, hero.z] as V3].some((from) => !isClear(w, from, weakOf(w, crab))) && flatGap(crab, hero) > 4) {
    // Out of the gap between a car and the railing, or back along the road, until it sees it again.
    const on = crab.z < hero.z ? -3 : 3;
    const back = Math.abs(hero.x) > 3.2 ? { x: Math.sign(hero.x) * 4.6, z: hero.z + on } : pathAt(w.level, Math.max(s(0, 42), w.s + on));
    return { ...walkTo(w, lookAt(w, draft, crab), back), fire: false, dodge: draft.dodge };
  }
  if (isOpen(w, "two-lamps") && own.pair.lit !== null) {
    const dark = ofBeat(w, "two-lamps").find((foe) => foe.id !== own.pair.lit && !isAloft(foe));
    return dark ? lookAt(w, draft, dark) : { ...draft, fire: false };
  }
  // A star above the pier, and nobody left who would mind: up the girder, along it, and down again at its end.
  const star = w.level.gifts!.findIndex(({ y }) => y === GIRDER.y);
  const above = hero.y > GIRDER.y - 0.3 && hero.x > GIRDER.x0;
  if (w.part === 2 && !hero.leap && w.beats["two-lamps"]!.done !== null && (above || (!w.taken.has(star) && hero.lucidity < SPELLS.stars))) {
    const { up, down } = GIRDER;
    if (above) return walkTo(w, draft, !w.taken.has(star) ? GIRDER.star : hero.z > down.from.z - 0.8 && hero.x > down.from.x + 0.5 ? { x: hero.x - 2, z: down.from.z } : { x: down.to.x, z: down.from.z });
    const way = headingTo(up.from, up.to);
    const [run, off] = [flatGap(up.from, hero), Math.abs(turnTo(headingTo(hero, up.from), way))];
    // A run-up in its direction.
    const start = { x: up.from.x - Math.sin(way) * 2, z: up.from.z - Math.cos(way) * 2 };
    return walkTo(w, draft, run < 2.6 && off < 0.35 ? up.to : flatGap(start, hero) < 0.5 ? up.to : start);
  }
  if (isOpen(w, "under-water") && hero.x > 56) return draft.dodge ? draft : walkTo(w, draft, { x: 53.5, z: Z });
  // The water runs in from both walls: up onto the dry stone, or behind a bollard when that is nearer.
  const wash = w.zones.find((zone) => zone.kind === "leviathan-flood");
  if (wash && !draft.dodge && hero.on?.tag === "dock" && wash.t > 0.35) return walkTo(w, draft, { x: SPINE.x, z: clamp(hero.z, SPINE.z0 + 0.8, SPINE.z1 - 0.8) });
  if (wash && hero.on?.tag === "spine") return { ...draft, ahead: 0, right: 0, dodge: false };
  if (isOpen(w, "hammer") && !w.off.has("jam")) {
    const beast = ofBeat(w, "hammer")[0];
    const calm = { ...draft, fire: false, cast: null };
    if (draft.dodge || beast?.mood === "lunge") return calm;
    if (!beast) return walkTo(w, calm, { x: 62.5, z: Z });
    // When rounds do not help for long, it waits with its back to the gate.
    const patient = (w.time - w.beats.hammer!.begun!) % 30 < 18;
    if (hero.x > (patient ? 60 : 62) && (FOES[beast.who].danger?.(beast) != null || beast.mood === "windup")) return { ...calm, ahead: 0, right: 0 };
    // In front of the gate, with the crab on the other side of him and far enough away to charge. When it has come too near he runs a round past it.
    const gap = flatGap(beast, hero);
    if (!patient) own.lures = true;
    else if (own.lures && gap < 5 && beast.x > 57) own.lures = false;
    else if (!own.lures && (beast.x < 57 || (hero.x < 54.5 && gap < 6))) own.lures = true;
    const side = beast.z > Z ? -1 : 1;
    return walkTo(w, calm, { x: own.lures ? 62.5 : 52.6, z: Z + side * (Math.abs(beast.x - hero.x) < 3 || !own.lures ? 4.6 : 1.5) });
  }
  return draft;
}
