import { BROKEN } from "../bars";
import { meeting } from "../meets/pharmacy";
import type { Arrival, Floor, Level, Spot, Wall, WallBox } from "../world";
import { carried, comes, floor, wall } from "./pharmacy-common";
import * as long from "./pharmacy-long";
import {
  AISLE, BEAT, BEHIND, BEHIND_ALIVE, BELT, BOARD, BOOTH, BOSS_AT, boxNames, CALLED, CELLAR, CLUTTER, COLD, COUNTER, DESK, DRAWER, drawerNames, FROZEN, LINE, MACHINE, MARIAM, NARROW, narrowEnd, PASSAGE, PILE, PRESS, RACK, ROPE, ROUND, ROWS, SEATS, SHAFT, SHOT, SHOTS, waiterAt,
} from "./pharmacy-rules";
import { labFrom } from "./pharmacy-tubes";
import { WATCHED_BEAT } from "./pharmacy-watched";
import { BEGINS, metres, PART, path } from "./pharmacy-way";

/**
 * The Endless Pharmacy: a small shop whose back wall slides away. He waits, he seeks, he collects: in the first turn the
 * shelves move as they like, in the second it is he who moves them, and in the third they only move when he does not look.
 */

/** One wall on each side of the way. */
const both = (x0: number, x1: number, z0: number, z1: number, high = 6, more: Partial<WallBox> = {}): Wall[] => [wall(x0, x1, z0, z1, high, more), wall(-x1, -x0, z0, z1, high, more)];
/** What is left of a wall above the shelf or door that slides into it. */
const lintel = (half: number, z0: number, z1: number): Wall => wall(-half, half, z0, z1, 6, { low: DOOR });

const DOOR = 3.6;
/** How high what lies under the hall may reach, and the ceiling of the cellar. */
const UNDER = -0.3;
const TOP = CELLAR.y + CELLAR.high;
const TAU = Math.PI * 2;
const PIECE = TAU / ROUND.pieces;
/** A round wall of straight pieces, without the one at the way in. */
const round = (r: number, thick: number, more: Partial<WallBox>, middle: { x: number; z: number }): Wall[] =>
  Array.from({ length: ROUND.pieces }, (_, i) => i).filter((i) => i !== ROUND.pieces / 2).map((i) => ({
    shape: "box", x: middle.x + Math.sin(i * PIECE) * (r + thick), z: middle.z + Math.cos(i * PIECE) * (r + thick), hw: (r + thick * 2) * Math.tan(PIECE / 2) + 0.02, hd: thick, turn: i * PIECE, low: 0, high: 6, ...more,
  }));

/** What fills the space below a ramp, from its foot to where it meets the desk: step by step, always a little lower than the ramp itself. */
const rampWalls = (foot: number, top: number): Wall[] =>
  [1, 2, 3, 4].map((i) => {
    const [a, b] = [foot + ((top - foot) * i) / 5, foot + ((top - foot) * (i + 1)) / 5];
    return wall(DESK.x0, DESK.ramp.x1, Math.min(a, b), Math.max(a, b), (DESK.y * i) / 5 - 0.04);
  });

const floors: readonly Floor[] = [
  // Street and shop.
  floor(-7.2, 7.2, -10.5, 0), floor(-4.8, 4.8, 0, 9.4),
  // Waiting hall, long aisle, the aisle that narrows.
  floor(-9.4, 9.4, 9.4, AISLE.z0), floor(-5.2, 5.2, AISLE.z0, AISLE.z1), floor(-5.8, 5.8, AISLE.z1, narrowEnd + 0.2),
  // Conveyor store.
  floor(-9.4, 9.4, narrowEnd, BELT.a.z0), floor(-9.4, 9.4, BELT.a.z0, BELT.a.z1, { y: BELT.y, tag: "belt a" }), floor(-9.4, 9.4, BELT.a.z1, BELT.b.z0),
  floor(-BELT.b.half - 0.2, BELT.b.half + 0.2, BELT.b.z0, BELT.b.z1, { y: BELT.y, tag: "belt b" }), floor(-9.4, 9.4, BELT.b.z1, 137.4),
  // The desk above the belt, and its two ramps.
  floor(DESK.x0, DESK.ramp.x1, DESK.ramp.z0, DESK.z0, { rise: DESK.y }), floor(DESK.x0, DESK.x1, DESK.z0, DESK.z1, { y: DESK.y }), floor(DESK.x0, DESK.ramp.x1, DESK.z1, DESK.ramp.z1, { y: DESK.y, rise: -DESK.y }),
  // Cold room.
  floor(-4.9, 4.9, 137.4, COLD.down[0]), floor(-4.9, 4.9, COLD.down[0], COLD.down[1], { rise: COLD.y }), floor(-4.9, 4.9, COLD.down[1], 148.4, { y: COLD.y }),
  floor(-8.4, 8.4, 148.4, COLD.up[0], { y: COLD.y }), floor(-8.4, 8.4, COLD.up[0], COLD.up[1], { y: COLD.y, rise: -COLD.y }), floor(-8.4, 8.4, COLD.up[1], 165.4),
  // Round counter.
  floor(-2, 2, 165.4, 171), { shape: "ring", x: 0, z: ROUND.z, r0: SHAFT.r, r1: ROUND.drum + 0.8, y: 0, open: true }, { shape: "ring", id: "counter floor", x: 0, z: ROUND.z, r0: 0, r1: SHAFT.r, y: 0 },
  // What the counter's floor leaves of itself, the passage and the cellar with its two belts.
  floor(-SHAFT.half, SHAFT.half, SHAFT.z0, SHAFT.z1, { rise: -SHAFT.deep }), floor(-PASSAGE.half, PASSAGE.half, PASSAGE.z0, PASSAGE.foot, { y: -SHAFT.deep, rise: CELLAR.y + SHAFT.deep }), floor(-PASSAGE.half, PASSAGE.half, PASSAGE.foot, CELLAR.z0 + 0.1, { y: CELLAR.y }),
  floor(-CELLAR.half, CELLAR.half, CELLAR.z0, CELLAR.z1, { y: CELLAR.y }),
  ...([["left", 1], ["right", -1]] as const).map(([side, s]) => {
    const { from, to, z0, z1, up } = CELLAR.belts;
    return floor(Math.min(s * from, s * to), Math.max(s * from, s * to), z0, z1, { y: CELLAR.y + up, tag: `cellar belt ${side}` });
  }),
  ...long.floors,
];

/** The door from the store into the archive, and the one out to the garden. */
const ARCHIVE_DOOR = [92.9, 95.9] as const;
const GARDEN_DOOR = [129.9, 132.9] as const;
const OPENING = 3.3;
const walls: readonly Wall[] = [
  // The houses beside, the front of the shop with its door, and the shop with its counter.
  ...both(7, 7.4, -10.5, 0.2), ...both(0.85, 7.2, 0, 0.35), wall(-0.85, 0.85, 0, 0.35, 6, { low: 2.4 }), ...both(4.5, 4.8, 0.35, 8.9), wall(2.2, 3.1, 3, 6.6, 1.1), wall(-4.5, -3.7, 1.6, 7.6, 2.2),
  ...["first", "second", "back"].flatMap((name) => [carried(`${name} wall left`, 2.36, 0.22, 5.4), carried(`${name} wall right`, 2.36, 0.22, 5.4)]),
  // Waiting hall: chairs along the wall, the ticket machine, those who wait, the shelf on rails.
  wall(-9.4, -9.1, 9.5, AISLE.z0), wall(9.1, 9.4, 9.5, 14), wall(9.1, 9.4, 14, 33, 1), wall(9.1, 9.4, 14, 33, 2.15, { low: 1, see: true }), wall(9.1, 9.4, 14, 33, 6, { low: 2.15 }), wall(9.1, 9.4, 33, 34.5), wall(9.1, 9.4, 34.5, 37.5, 6, { low: OPENING }), wall(9.1, 9.4, 37.5, AISLE.z0),
  ...both(4.6, 9.4, 9.5, 9.75), wall(1.9, 9.4, 43.4, AISLE.z0), wall(-9.4, -5.2, 43.4, AISLE.z0), wall(-5.2, -2.2, 43.4, AISLE.z0, 5.4), wall(-2.2, -1.9, 43.4, AISLE.z0),
  wall(-8, -7.2, 17.4, 29, 0.85), wall(-8, -7.2, 35.4, 41, 0.85), wall(7.3, 8.1, 14, 33, 0.85), ...ROWS.map(([z0, z1]) => wall(-5.38, -3.82, z0, z1, 0.85)), { shape: "post", x: MACHINE.x, z: MACHINE.z, r: 0.22, low: 0, high: 1.15 },
  // Windows where nobody is served, and the belts that hold him until his number is called.
  ...both(BOOTH.x0, BOOTH.x1, BOOTH.z, 43.4, 1.12), wall(-9.1, 9.1, ROPE.z - 0.05, ROPE.z + 0.05, ROPE.high, { id: "queue belt", see: true }), ...ROPE.posts.map((x): Wall => ({ shape: "post", x, z: ROPE.z, r: 0.07, low: 0, high: 1, see: true })),
  ...Array.from({ length: LINE.count }, (_, i): Wall => ({ shape: "post", id: `standing ${i + 1}`, x: waiterAt(i + 1).x, z: waiterAt(i + 1).z, r: 0.3, low: 0, high: 1.8, see: true })),
  // Shots go through those who only wait: whoever aims past them means somebody else.
  ...([["called", CALLED], ["behind", BEHIND], ["frozen", FROZEN]] as const).flatMap(([name, spots]) => spots.map(({ x, z }, i): Wall => ({ shape: "post", id: `${name} ${i + 1}`, x, z, r: 0.3, low: 0, high: 1.8, see: true }))),
  ...SEATS.map(({ x, z }): Wall => ({ shape: "post", x, z, r: 0.27, low: 0, high: 1.32, see: true })), wall(8.3, 9.1, 11.2, 43, 6, { low: 2.15 }),
  ...CLUTTER.map(({ x, z, hw, hd, high, turn = 0 }): Wall => ({ shape: "box", x, z, hw, hd, turn, low: 0, high })),
  carried("rack", 0.35, RACK.hd, RACK.high), carried("hall gate", 2.05, 0.25, DOOR), lintel(1.9, 43.4, AISLE.z0),
  // Long aisle: shelves on feet, and what is behind them.
  ...both(AISLE.half, AISLE.half + AISLE.deep, AISLE.z0, AISLE.z1, AISLE.high, { low: AISLE.gap }), ...both(AISLE.half + AISLE.deep, 5.2, AISLE.z0, AISLE.z1),
  ...both(2.8, 5.8, AISLE.z1 - 0.2, AISLE.z1, 6), ...both(5.6, 5.9, AISLE.z1, narrowEnd),
  ...NARROW.middles.flatMap((_, i) => [carried(`shelf left ${i + 1}`, NARROW.hw, NARROW.long / 2 - 0.02, NARROW.high), carried(`shelf right ${i + 1}`, NARROW.hw, NARROW.long / 2 - 0.02, NARROW.high)]),
  ...SHOTS.map((_, i) => carried(`shot ${i + 1}`, SHOT.hw, SHOT.hd, SHOT.high)),
  // Conveyor store: machines beside the second belt, and the press between two thick walls.
  ...both(1.75, 9.4, narrowEnd - 0.05, narrowEnd + 0.2), wall(9.1, 9.4, narrowEnd, ARCHIVE_DOOR[0]), wall(9.1, 9.4, ...ARCHIVE_DOOR, 6, { low: OPENING }), wall(9.1, 9.4, ARCHIVE_DOOR[1], 137.4),
  wall(-9.4, -9.1, narrowEnd, GARDEN_DOOR[0]), wall(-9.4, -9.1, ...GARDEN_DOOR, 6, { low: OPENING }), wall(-9.4, -9.1, GARDEN_DOOR[1], 137.4), wall(-9.1, -BELT.b.half, BELT.b.z0, BELT.b.z1, 1.2), wall(BELT.b.half, DESK.x0, BELT.b.z0, BELT.b.z1, 1.2),
  // Under the desk and its ramps nobody goes; a rail keeps him from walking off it onto the belt.
  wall(DESK.x0, DESK.x1, DESK.z0, DESK.z1, DESK.y - 0.06), wall(DESK.x0 - 0.06, DESK.x0 + 0.06, DESK.z0, DESK.z1, DESK.y + 1, { low: DESK.y, see: true }), ...rampWalls(DESK.ramp.z0, DESK.z0), ...rampWalls(DESK.ramp.z1, DESK.z1),
  wall(DESK.ramp.x1, DESK.x1, DESK.z0 - 0.12, DESK.z0, DESK.y + 1, { low: DESK.y, see: true }), wall(DESK.ramp.x1, DESK.x1, DESK.z1, DESK.z1 + 0.12, DESK.y + 1, { low: DESK.y, see: true }),
  // Nobody walks through a box; one behind him lets the camera through, which would jump into his neck.
  ...boxNames.flatMap((name): Wall[] => [{ ...carried(name, BELT.box.half, BELT.box.half, BELT.box.high), see: true }, { ...carried(name, BELT.box.half, BELT.box.half, BELT.box.high), id: `cover ${name}` }]),
  ...both(PRESS.half, 9.1, PRESS.z0, PRESS.z1), carried("press", PRESS.half, PRESS.hd, 3), wall(7, 9.1, PRESS.z1, 136.8), wall(-9.1, -7, PRESS.z1, GARDEN_DOOR[0] - 0.2), wall(-9.1, -7, GARDEN_DOOR[1] + 0.2, 136.8), ...both(1.9, 9.1, 136.8, 137.4), carried("store gate", 2.05, 0.25, DOOR), lintel(1.9, 136.8, 137.4),
  // Cold room: her drawer, the inner door, two chests that hum.
  wall(MARIAM.x, 4.9, 137.4, 148, 6, { low: COLD.y }), wall(-4.9, -MARIAM.x, 137.4, 143.8, 6, { low: COLD.y }), wall(-4.9, -MARIAM.x, 143.8, 147, 6, { low: COLD.y + DOOR }), wall(-4.9, -MARIAM.x, 147, 148, 6, { low: COLD.y }), carried("mariam", 0.55, 0.42, 0.45, 0.75), ...both(1.4, 8.4, 147.8, 148.4, 6, { low: COLD.y }), carried("cold door", 1.5, 0.22, DOOR), wall(-1.4, 1.4, 147.8, 148.4, 6, { low: DOOR + COLD.y }),
  ...both(8.1, 8.4, 148.4, 165, 6, { low: COLD.y }), ...both(3.6, 5.4, 155.4, 156.6, 0, { low: COLD.y }), ...both(1.9, 8.4, 164.8, 165.4), carried("cold gate", 2.05, 0.25, DOOR), lintel(1.9, 164.8, 165.4),
  // Round counter: the way in, the drum, the wall that turns with its drawers, and the counter in pieces.
  ...both(1.75, 2, 165.4, 168.3), ...round(ROUND.drum, 0.3, {}, { x: 0, z: ROUND.z }), ...round(ROUND.r, 0.28, { mover: "ring" }, { x: 0, z: 0 }),
  { shape: "box", id: "ring door", mover: "ring", x: 0, z: -(ROUND.r + 0.28), hw: (ROUND.r + 0.56) * Math.tan(PIECE / 2) + 0.02, hd: 0.28, low: 0, high: 6 },
  ...drawerNames.map((name) => carried(name, DRAWER.hw, DRAWER.hd, DRAWER.high)),
  ...PILE.map(({ half, high }): Wall => ({ shape: "box", id: "pile", x: 0, z: ROUND.z, hw: half, hd: half, low: 0, high })),
  ...Array.from({ length: COUNTER.pieces }, (_, i): Wall => {
    const a = ((i + 0.5) / COUNTER.pieces) * TAU;
    return { shape: "box", id: `counter ${i + 1}`, x: Math.sin(a) * COUNTER.r, z: ROUND.z + Math.cos(a) * COUNTER.r, hw: (COUNTER.r + 0.3) * Math.tan(Math.PI / COUNTER.pieces), hd: 0.3, turn: a, low: 0, high: COUNTER.high };
  }),
  // The shaft under it, the passage, and the cellar: all of it ends below the floor of the hall.
  ...both(SHAFT.half, SHAFT.half + 0.4, SHAFT.z0 - 0.4, SHAFT.z1 + 0.4, UNDER, { low: -6 }), wall(-SHAFT.half, SHAFT.half, SHAFT.z0 - 0.4, SHAFT.z0 - 0.02, UNDER, { low: -6 }), ...both(PASSAGE.half, SHAFT.half, SHAFT.z1, SHAFT.z1 + 0.4, UNDER, { low: -6 }),
  ...both(PASSAGE.half, PASSAGE.half + 0.3, PASSAGE.z0, CELLAR.z0, UNDER, { low: -6 }),
  ...both(PASSAGE.half, CELLAR.half, CELLAR.z0 - 0.4, CELLAR.z0, TOP, { low: CELLAR.y }), wall(-PASSAGE.half, PASSAGE.half, CELLAR.z0 - 0.4, CELLAR.z0, TOP, { low: CELLAR.y + PASSAGE.high }),
  wall(-PASSAGE.half, PASSAGE.half, CELLAR.z0 - 0.3, CELLAR.z0, CELLAR.y + PASSAGE.high, { id: "cellar door", low: CELLAR.y }),
  ...both(CELLAR.half, CELLAR.half + 0.4, CELLAR.z0 - 0.4, CELLAR.z1 + 0.4, TOP, { low: CELLAR.y }), wall(-CELLAR.half, CELLAR.half, CELLAR.z1, CELLAR.z1 + 0.4, TOP, { low: CELLAR.y }),
  ...CELLAR.posts.z.flatMap((z) => [1, -1].map((s): Wall => ({ shape: "box", x: s * CELLAR.posts.x, z, hw: CELLAR.posts.half, hd: CELLAR.posts.half, turn: Math.PI / 4, low: CELLAR.y, high: TOP }))),
  ...long.walls,
];

const front = (z: number): number => metres("front", 0, z);
const store = (z: number): number => metres("store", 0, z);
const back = (z: number, y = 0): number => metres("back", 0, z, y);
const waits = (at: Spot, more: Partial<Arrival> = {}): Arrival => ({ who: "queuer", x: at.x, z: at.z, y: 0, ...more });

export const pharmacy: Level<long.LongOwn> = {
  name: "pharmacy",
  title: "The Endless Pharmacy",
  about: "Everyone in Mariam's night-shift pharmacy is still waiting in line. Push through the endless aisles before the shelves close in.",
  parts: [
    { name: "Street Door", at: 0, line: "Open day and night, the sign promises. It means it." },
    { name: "Waiting Hall", at: front(10.6), line: "Some of them have been waiting since spring." },
    { name: "Long Aisle", at: front(44.6), line: "Third shelf on the left, they told you.", plain: true },
    { name: "Rolling Stacks", at: BEGINS.seeks + 4.2, line: "Filed under M—and under everyone else." },
    { name: "Tube Hall", at: metres("seeks", 46, 73, 5), line: "Your prescription has gone on ahead.", plain: true },
    { name: "Laboratory", at: labFrom, line: "Compounded fresh while you wait." },
    { name: "Great Scales", at: metres("lab", 21, 14.4), line: "Weighed in the balance, and found overdue.", plain: true },
    { name: "Behind the Windows", at: metres("lab", 12.6, 6), line: "Staff only, since spring." },
    { name: "Shelf Tops", at: metres("tops", -7.6, 35.2, 5.5), line: "Kept strictly out of reach.", plain: true },
    { name: "Conveyor Store", at: BEGINS.store + 0.3, line: "Every parcel is bound for someone else." },
    { name: "Glass House", at: metres("collects", -14.4, 131.3), line: "Grown right on the premises.", plain: true },
    { name: "Watched Shelves", at: metres("collects", -37.6, 142.5), line: "Kindly refrain from staring at the stock." },
    { name: "Cold Room", at: metres("collects", -12, 154.4, -1), line: "Store below five degrees.", plain: true },
    { name: "Round Counter", at: back(166), line: "Name, please." },
  ],
  path,
  floors,
  walls,
  movers: long.movers,
  leaps: long.leaps,
  gifts: [
    { what: "star", x: -6, y: 0, z: 37.6 }, { what: "heart", x: -5, y: 0, z: 134 },
    { what: "heart", x: MARIAM.x - MARIAM.out - 0.35, y: COLD.y, z: MARIAM.z }, { what: "star", x: 7, y: DESK.y, z: 112.4 }, { what: "star", x: 0, y: 0, z: 167 }, { what: "heart", x: -9, y: 0, z: ROUND.z },
    { what: "heart", x: -0.7, y: CELLAR.y, z: PASSAGE.foot + 1.6 }, { what: "star", x: 0.7, y: CELLAR.y, z: PASSAGE.foot + 3 }, ...long.gifts,
  ],
  meeting,
  beats: [
    { id: BEAT.bell, part: PART.street, at: 0, idea: "He enters the small shop from the street, and the back wall slides away, and the one behind it, and the one behind that: it is endless.", says: "Only a moment for her tablets—until the walls slide back.", until: { flag: "back wall" } },
    {
      id: BEAT.ticket, part: PART.hall, at: front(13.6), after: BEAT.bell, idea: "Rows of still figures in line. They move only when he does not look.", says: "Take a number. They only move when you look away.",
      // The first is one of the line before him; who the others are is settled by where he looks (`flank`).
      comes: [waits(waiterAt(LINE.alive[0])), waits(waiterAt(LINE.alive[1]), { after: 2.2 }), waits(BEHIND[BEHIND_ALIVE - 1]!, { after: 7, left: 1 })],
    },
    {
      id: BEAT.serving, part: PART.hall, at: front(30), after: BEAT.ticket, idea: "The board over the hall calls a number; those with it all turn their heads to him at once, and more get up until its three relays are shorted.", says: `Now serving ${BOARD.to}—short the board's three relays!`, until: { flag: "boards shorted" },
      comes: CALLED.map((at) => waits(at, { after: BOARD.comes })),
    },
    {
      id: BEAT.under, part: PART.aisle, at: front(47), idea: "Something runs in the gap below the shelves; lines of light show where it will come out.", says: "Watch the floor light—something skitters under the shelves.",
      comes: [{ who: "blister", x: AISLE.half + AISLE.deep / 2, y: 0, z: 52, heading: -Math.PI / 2 }], until: { flag: "nothing under the shelves" },
    },
    { id: BEAT.narrow, part: PART.aisle, at: front(61), after: BEAT.under, idea: "Shelves slide together behind him and open in front of him; drawers shoot out after a rattle.", says: "Keep the aisle clear—the shelves are closing in!", until: { reach: front(narrowEnd + 0.1) } },
    ...long.beatsOf("stacks"), ...long.beatsOf("tubes"), ...long.beatsOf("lab"), ...long.beatsOf("scales"), ...long.beatsOf("tops"),
    {
      id: BEAT.belt, part: PART.store, at: store(95), idea: "Two belts carry him sideways and back; boxes come along them, as cover that travels.", says: "Ride the belts and use the sliding crates for cover.", most: 5,
      comes: [
        { who: "phoropter", x: 3.6, z: 119.6 }, { who: "formalin", x: -3.6, z: 119.6, after: 1 }, comes("clacker", 0, 119.2, { after: 2 }), comes("queuer", 0, 103.6, { after: 5 }), comes("clacker", 3.4, 119.4, { after: 7 }), comes("blister", -3.4, 119.4, { after: 10 }),
      ],
    },
    {
      id: BEAT.press, part: PART.store, at: store(117.8), after: BEAT.belt, idea: "A stamp comes down every 4 s; it wants two of the nightmares, lured under it, before it lets him by.", says: "Lure two of them beneath the heavy stamp!", until: { flag: "stamped" }, then: { removes: ["side door"] },
      comes: [waits({ x: -0.9, y: 0, z: 129.2 }, { after: 2.2 }), waits({ x: 0.9, y: 0, z: 129.2 }, { after: 6.4 }),
        // The last one comes from behind the boilers on his side: now it is he who has to go through, with it at his heels.
        waits({ x: -6.2, y: 0, z: 119.6 }, { after: 9, left: 0 })],
    },
    ...long.beatsOf("garden"), ...long.beatsOf("watched"),
    { id: BEAT.quiet, part: PART.cold, at: metres("collects", -5.4, 145.4, -1), idea: "Blue light, breath in the air, one drawer with Mariam's name.", says: "For Mariam. Never collected.", until: { flag: "her drawer" } },
    {
      id: BEAT.light, part: PART.cold, at: back(150.5, -1), after: BEAT.quiet, idea: "The room blinks: dark for 1 s in every 3, and Queuers cover ground in the dark.", says: "The bulbs are failing—watch out when the room goes dark!", most: 5,
      // Two stir as he comes in. The third still stands there when the light fails for the second time, and no longer when it is back.
      comes: [...FROZEN.map((at, i) => waits(at, { y: COLD.y, ...(i === 2 && { after: 3.7 }) })), comes("warder", 0, 151, { y: COLD.y, after: 2.5 }), comes("pestle", 0, 157, { y: COLD.y, after: 5, own: { first: "grind", puffs: 2 } }), comes("clacker", -6.6, 156, { y: COLD.y, after: 8 })],
    },
    { id: BEAT.drawers, part: PART.round, at: back(173), after: WATCHED_BEAT.name, idea: "A ring of drawers opens in turn, and Blisters come out of the open one, unless he shoots its knob.", says: "Shoot each glowing knob to slam the drawers shut!", until: { flag: "all drawers shut" } },
    { id: BEAT.boss, part: PART.round, after: BEAT.drawers, idea: "The Wrong Name, in the round hall, with the counter as cover until it breaks.", says: "That isn't the name on file. Use the counter while it lasts!", comes: [{ who: "wrongname", ...BOSS_AT, heading: Math.PI, after: 2.3 }], until: { flag: BROKEN } },
    { id: BEAT.cellar, part: PART.round, after: BEAT.boss, idea: "The counter falls in with all that lay on it; the way goes down after it, past what was put aside, and a shutter falls behind him.", says: "Follow the wreckage down into cold storage.", until: { flag: "in the cellar" } },
    { id: BEAT.dose, part: PART.round, after: BEAT.cellar, idea: "The Unclaimed Dose: without its boxes it is thin and quick, and in the dark only its bottle is seen.", says: "This dose was never claimed—track its bottle in the dark!", turns: { ...CELLAR.at, y: CELLAR.y, heading: Math.PI } },
  ],
  calls: ["blister"],
  rules: { create: long.create, step: long.step },
  pilot: long.pilot,
};
