import { wall } from "../../../src/levels/places/train-kit";
import { FIRST, FRONT, REAR, TWIN } from "../../../src/levels/places/train-line";
import { CARS } from "../../../src/levels/places/train-plan";
import type { Wall } from "../../../src/levels/world";

/** Where bellows are drawn between two carriages: the middle across, and from where to where. */
const FOLDS: readonly (readonly [x: number, z0: number, z1: number])[] = [
  [0, CARS.van[1], CARS.passengers[0]], [0, FIRST.rooms[1], FIRST.salon[0]], [0, CARS.dining[1], CARS.goods[0]],
  [TWIN.x, REAR.sleeper[1], REAR.mail[0]], [TWIN.x, REAR.mourning[1], REAR.sleeper[0]], [TWIN.x, FRONT.saloon[1], FRONT.deck[0]],
];
/** The rules know no walls beside a gangway, only the edge of its floor. The camera has to stay within the leather all the same: from outside it, it sees nothing but dark folds. */
export const KEEPS: readonly Wall[] = FOLDS.flatMap(([x, z0, z1]) => [
  ...[-1, 1].map((side) => wall(x + side * 1.5, (z0 + z1) / 2, 0.08, (z1 - z0) / 2, 2.7)), wall(x, (z0 + z1) / 2, 1.5, (z1 - z0) / 2, 2.8, { low: 2.5 }),
]);
