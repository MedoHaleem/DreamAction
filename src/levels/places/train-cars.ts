import type { Floor, Wall } from "../world";
import { across, door, floor, roof, sides, wall, DOORWAY } from "./train-kit";
import { BURNT, CREW, FIRST, HEAPS, LANDING, OPEN_WAGON, POSTS, TANKS } from "./train-line";
import { ARM, BENCHES, BOARDS, CARS, CEILING, COAL, DECOYS, FIXED, GOODS, HALF, HATCHES, LANES, LID, ON_PLATFORM, PLANK, PLATFORM, ROOF, SHIFT, slabOf, SLIDES, TORN, VAN_DOOR } from "./train-plan";

/** Floors and walls of his own train. What has a name comes or goes with a beat (`train.ts`) or a rule. */

const RAMP = FIRST.ramp;
const slabEnd = (i: number): number => PLATFORM.from + PLATFORM.slab * i;
const { van, passengers, stairsUp, sleeperBack, sleeperFront, brake, diningRoof, stairsDown, dining, goods, tender, mail } = CARS;
const [doorFrom, doorTo] = [VAN_DOOR.z - VAN_DOOR.half, VAN_DOOR.z + VAN_DOOR.half];
const onPlatform = { mover: "platform" } as const;
const onSlab = (z: number) => ({ id: `slab ${slabOf(z)}`, ...onPlatform });
const inGoods = { mover: "goods wagon" } as const;
/** A bay of the goods wagon goes with its floor. */
const inBay = (i: number | null) => (i === null ? inGoods : { id: `board ${i}`, ...inGoods });

export const FLOORS: readonly Floor[] = [
  ...Array.from({ length: PLATFORM.count }, (_, i) => floor(PLATFORM.x, slabEnd(i), slabEnd(i + 1), PLATFORM.half, { id: `slab ${i}`, ...onPlatform, tag: "platform" })),
  floor(0, ...van, HALF), floor(0, van[1], passengers[0], DOORWAY, { tag: "gangway" }), floor(0, ...passengers, HALF),
  floor(0, ...stairsUp, 1.5, { id: "stairs", rise: ROOF, tag: "stairs" }),
  floor(0, ...sleeperBack, HALF, { y: ROOF, tag: "roof" }), floor(0, sleeperBack[1], sleeperFront[0], 1.7, { y: ROOF, tag: "gangway" }), ...[-1, 1].map((side) => floor(side * ((HALF + RAMP.half) / 2), ...sleeperFront, (HALF - RAMP.half) / 2, { y: ROOF, tag: "roof" })),
  floor(0, sleeperFront[0], RAMP.z[0], RAMP.half, { y: ROOF, tag: "roof" }), floor(0, ...RAMP.z, RAMP.half, { id: "roof piece", y: ROOF, tag: "roof" }), floor(0, RAMP.z[1], sleeperFront[1], RAMP.half, { y: ROOF, tag: "roof" }),
  floor(0, ...brake, 1.7, { y: ROOF, mover: "brake van", tag: "roof" }),
  floor((TORN.to + HALF) / 2, diningRoof[0], TORN.end, (HALF - TORN.to) / 2, { y: ROOF, tag: "roof" }), floor(0, TORN.end, diningRoof[1], HALF, { y: ROOF, tag: "roof" }),
  floor(PLANK.x, PLANK.from, PLANK.to, PLANK.half, { y: ROOF, tag: "plank" }), floor(0, ...stairsDown, 1.5, { y: ROOF, rise: -ROOF, tag: "stairs" }),
  floor(0, ...dining, HALF), floor(0, dining[1], goods[0], DOORWAY, { id: "last gangway", tag: "gangway" }),
  ...Array.from({ length: BOARDS.count }, (_, i) => floor(0, BOARDS.from + BOARDS.long * i, BOARDS.from + BOARDS.long * (i + 1), HALF, { id: `board ${i}`, ...inGoods, tag: "boards" })),
  floor(0, BOARDS.firm, goods[1], HALF, inGoods),
  floor(0, goods[1], OPEN_WAGON[0], DOORWAY, { id: "coupling", tag: "gangway" }), floor(0, ...OPEN_WAGON, HALF, { tag: "wagon" }),
  floor(0, TANKS.crew[1], tender[0], DOORWAY, { id: "crew gangway", tag: "gangway" }), floor(0, ...tender, 5),
  // Where the stairs were, once they are burnt; and first class under the roofs, with a ramp up through one of them.
  floor(0, stairsUp[0], FIRST.rooms[0], HALF, { id: "landing", tag: "landing" }), floor((HALF + LANDING.board) / 2, stairsUp[0] + 0.4, FIRST.rooms[0], (LANDING.board - HALF) / 2, { id: "landing", tag: "footboard" }),
  floor(0, ...FIRST.rooms, HALF, { tag: "first" }), floor(0, FIRST.rooms[1], FIRST.salon[0], DOORWAY, { tag: "first" }), floor(0, ...FIRST.salon, HALF, { tag: "first" }),
  floor(0, ...RAMP.z, RAMP.half, { id: "roof ramp", rise: ROOF, tag: "stairs" }),
  floor(0, ...TANKS.top, TANKS.half, { y: ROOF, tag: "tank" }), floor(0, ...TANKS.stairs, 1.5, { y: ROOF, rise: -ROOF, tag: "stairs" }), floor(0, ...TANKS.crew, HALF, { tag: "crew" }),
];

export const WALLS: readonly Wall[] = [
  // On the platform: lamp posts, a bench, a cart of luggage nobody fetched, and the fence behind.
  ...ON_PLATFORM.posts.map((z): Wall => ({ shape: "post", x: -8.7, z, r: 0.14, low: 0, high: 3.6, ...onSlab(z), tag: "lamp post" })),
  ...ON_PLATFORM.benches.map((z) => wall(-8.5, z, 0.35, 1, 0.9, { ...onSlab(z), tag: "bench" })),
  ...ON_PLATFORM.carts.map(([x, z], i) => wall(x, z, i ? 0.6 : 0.5, 0.9, 1.2, { ...onSlab(z), tag: "cart" })),
  // The mail car behind the van has no door for him.
  wall(0, (mail[0] + mail[1]) / 2, HALF + 0.2, (mail[1] - mail[0]) / 2, CEILING + 0.25, { tag: "mail car" }),
  // The luggage van.
  wall(HALF + 0.1, (van[0] + van[1]) / 2, 0.1, (van[1] - van[0]) / 2, CEILING), wall(-HALF - 0.1, (van[0] + doorFrom) / 2, 0.1, (doorFrom - van[0]) / 2, CEILING),
  wall(-HALF - 0.1, (doorTo + van[1]) / 2, 0.1, (van[1] - doorTo) / 2, CEILING), wall(-HALF - 0.1, VAN_DOOR.z, 0.1, VAN_DOOR.half, CEILING, { low: 2.7 }), roof(van),
  wall(0, van[0], HALF, 0.1, CEILING), ...across(van[1]), door("van door", van[1]),
  ...DECOYS.map(([x, z, turn]) => wall(x, z, 0.5, 0.32, 0.95, { turn, tag: "trunk" })),
  // Racks above everybody's head: they stop a ball and the camera, but nobody's feet.
  ...[[HALF - 0.26, 13.4, 5.6], [HALF - 0.26, 21, 6.4], [0.26 - HALF, 13, 4.6], [0.26 - HALF, 22, 4.8]].map(([x, z, long]) => wall(x!, z!, 0.26, long! / 2, 2.85, { low: 2.34, tag: "rack" })),
  ...[-1, 1].map((side) => wall(side * (HALF - 0.26), (passengers[0] + passengers[1]) / 2, 0.26, (passengers[1] - passengers[0]) / 2 - 0.6, 3, { low: 2.62, id: "cabin", tag: "rack" })),
  // Benches back to back: a seat stops his feet, a back stops tickets.
  ...sides(passengers, { id: "cabin" }), ...across(passengers[0]), ...across(passengers[1]), door("carriage door", passengers[1]),
  ...BENCHES.at.flatMap(([x, z]) => [wall(x, z, BENCHES.half, BENCHES.seat.hd, BENCHES.seat.high, { id: "cabin", tag: "seat" }), wall(x, z, BENCHES.half, BENCHES.back.hd, BENCHES.back.high, { id: "cabin", tag: "bench" })]),
  // The roofs: lids of the hatches, and the gantries that pass on both sides.
  ...HATCHES.map(({ x, z }, i) => wall(x, z + LID.ahead, LID.half, LID.thick, ROOF + LID.high, { low: ROOF, id: `lid ${i}`, tag: "lid" })),
  ...LANES.flatMap(({ name, x }) => [`arm ${name} 0`, `arm ${name} 1`, `high arm ${name}`].flatMap((mover) => {
    const [base, tip] = mover.startsWith("high") ? [-8, 4.6] : [-8, ARM.high + 0.15];
    const side = x < 0 ? -1 : 1;
    const middle = (6.4 * side + x) / 2;
    return [
      { shape: "post", x: 6.4 * side, z: 0, r: 0.16, low: base, high: tip + 1.2, see: true, mover, tag: "mast" } as const,
      wall(middle, 0, Math.abs(6.4 * side - x) / 2 + ARM.half / 2, 0.08, tip + 0.15, { low: tip, see: true, mover, tag: "arm" }),
    ];
  })),
  // The dining carriage. What slides is carried by its own mover and has its middle there.
  wall(0, sleeperBack[0] + 0.2, HALF, 0.1, ROOF - 0.3, { id: "stair wall" }), ...sides(dining), ...across(dining[0]), ...across(dining[1]), door("dining door", dining[1]), door("stairs door", dining[0]),
  ...SLIDES.rows.map(({ name, hw, hd, high }) => wall(0, 0, hw, hd, high, { mover: name, tag: name.split(" ")[0]! })),
  ...[-1, 1].flatMap((side) => FIXED.at.map((z) => wall(side * FIXED.x, z, FIXED.hw, FIXED.hd, FIXED.high, { tag: "fixed table" }))),
  ...[-1, 1].map((side) => wall(side * 2.78, dining[1] - 0.34, 1.14, 0.25, 0.95, { tag: "sideboard" })),
  // The goods wagon, bay by bay, with wide open doors on both sides. In front it holds.
  ...Array.from({ length: BOARDS.count }, (_, i) => {
    const [z0, z1] = [BOARDS.from + BOARDS.long * i, BOARDS.from + BOARDS.long * (i + 1)];
    const isOpen = i >= BOARDS.open[0] && i <= BOARDS.open[1];
    return isOpen ? [roof([z0, z1], inBay(i))] : sides([z0, z1], inBay(i));
  }).flat(),
  ...sides([BOARDS.firm, goods[1]], inGoods), ...across(goods[0], inBay(0)), ...across(goods[1], inGoods), door("goods door", goods[1], inGoods),
  ...GOODS.crates.map(({ x, z, hw, hd, high, bay }) => wall(x, z, hw, hd, high, { ...inBay(bay), tag: "crate" })),
  wall(GOODS.bale.x, GOODS.bale.z, GOODS.bale.hw, GOODS.bale.hd, GOODS.bale.high, { ...inBay(GOODS.bale.bay), tag: "bale" }),
  ...[-1, 1].map((side) => wall(side * (HALF - 0.24), 166, 0.24, 1.3, 2.75, { low: 2.26, ...inGoods, tag: "rack" })),
  // The tender: coal along both sides, heaps to hide behind, and the back of the engine.
  ...[-1, 1].map((side) => wall(side * ((COAL.side + 5.1) / 2), (tender[0] + tender[1]) / 2, (5.1 - COAL.side) / 2, 11, COAL.sideHigh, { id: side > 0 ? "coal left" : "coal right", tag: "coal" })),
  // Over the coal nothing is drawn: it keeps the camera on his side of it.
  ...[-1, 1].map((side) => wall(side * 5.2, 178.5 + SHIFT, 0.1, 13, 5, { low: COAL.sideHigh, id: "coal air", tag: "rack" })),
  ...COAL.heaps.map(([x, z]): Wall => ({ shape: "post", x, z, r: COAL.r, low: 0, high: COAL.high, tag: "coal" })),
  wall(0, tender[1] + 0.1, 5.1, 0.1, 4.2, { tag: "engine" }),
  // The passenger carriage once it has burnt: walls to the breast, and benches heaped along them.
  ...[-1, 1].map((side) => wall(side * (HALF + 0.1), (passengers[0] + passengers[1]) / 2, 0.1, (passengers[1] - passengers[0]) / 2, BURNT.walls, { id: "burnt", tag: "burnt wall" })),
  ...HEAPS.map(([x, z, hw, hd, high]) => wall(x, z, hw, hd, high, { id: "burnt", tag: "heap" })),
  ...POSTS.map(([x, z]): Wall => ({ shape: "post", x, z, r: 0.16, low: 0, high: 3.1, id: "burnt", tag: "burnt post" })),
  ...across(FIRST.rooms[0], { id: "landing" }), wall(LANDING.trunk.x, LANDING.trunk.z, 0.65, 0.4, 0.8, { id: "landing", tag: "trunk" }),
  // First class.
  ...[FIRST.rooms, FIRST.salon].flatMap(([z0, z1]) => [-1, 1].map((side) => wall(side * (HALF + 0.1), (z0 + z1) / 2, 0.1, (z1 - z0) / 2, CEILING))),
  roof(FIRST.rooms), roof([FIRST.salon[0], RAMP.z[0]]), wall(0, (RAMP.z[0] + RAMP.z[1]) / 2, RAMP.half, (RAMP.z[1] - RAMP.z[0]) / 2, CEILING + 0.25, { low: CEILING, id: "roof piece", tag: "ceiling" }),
  ...[-1, 1].map((side) => wall(side * ((HALF + 0.2 + RAMP.half) / 2), (RAMP.z[0] + RAMP.z[1]) / 2, (HALF + 0.2 - RAMP.half) / 2, (RAMP.z[1] - RAMP.z[0]) / 2, CEILING + 0.25, { low: CEILING, tag: "ceiling" })),
  ...across(FIRST.rooms[1]), ...across(FIRST.salon[0]), wall(0, FIRST.salon[1] + 0.1, HALF + 0.2, 0.1, CEILING),
  ...[-1, 1].map((side) => wall(side * (RAMP.half + 0.1), 99.4, 0.1, 2.2, 2.1, { id: "roof ramp", tag: "banister" })),
  ...FIRST.partitions.flatMap((z) => [-1, 1].map((side) => wall(side * ((HALF + FIRST.from) / 2), z, (HALF - FIRST.from) / 2, 0.08, CEILING, { tag: "partition" }))),
  ...FIRST.sofas.map(([x, z]) => wall(x, z, 0.55, 1, 0.95, { tag: "sofa" })),
  // The tank wagons: closed in front, and domes on their backs. Then the car where he sleeps.
  wall(0, (TANKS.top[0] + TANKS.top[1]) / 2, TANKS.half, (TANKS.top[1] - TANKS.top[0]) / 2, ROOF - 0.1, { tag: "tank" }),
  ...TANKS.domes.map(([x, z]): Wall => ({ shape: "post", x, z, r: TANKS.r, low: ROOF, high: ROOF + 1.5, tag: "dome" })),
  ...sides(TANKS.crew), ...across(TANKS.crew[0]), ...across(TANKS.crew[1]), door("crew hatch", TANKS.crew[0]), door("crew door", TANKS.crew[1]),
  wall(CREW.bed.x, CREW.bed.z, 1, 2, 0.7, { tag: "bed" }), { shape: "post", x: CREW.stove.x, z: CREW.stove.z, r: 0.5, low: 0, high: 2, tag: "stove" }, wall(CREW.table.x, CREW.table.z, 0.55, 0.8, 0.8, { tag: "fixed table" }),
];
