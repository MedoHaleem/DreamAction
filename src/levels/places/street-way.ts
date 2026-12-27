import type { Floor, Spot, Wall } from "../world";
import { ALLEY, BASIN, BENCHES, block, box, CANVAS, DOGS, FLOORS, houses, put, ROWS, STREET, TERRACE, WALLS, YARD } from "./street-plan";
import { SCHOOL_FLOORS, SCHOOL_OFF, SCHOOL_WALLS, SCHOOL_WAY, YARD_DOORS } from "./street-school-plan";
import { ROW_DOORS, WEST_FLOORS, WEST_OFF, WEST_WALLS, WEST_WAY } from "./street-west-plan";

/**
 * The whole way: down the street to the small square, round through the west back to it, over the bridge and through the
 * alley to the school yard, round through the school back to that, and to the coffee house. Square and yard are walked
 * twice, so nothing may ask where he is by his place alone: `METRES` tells how far along the way each thing lies.
 */
const up = (at: Spot, y: number): Spot => ({ ...at, y });
const LEGS = {
  street: [
    put(CANVAS, 0, 0), put(CANVAS, 0, 34), put(STREET, 0, 4), put(STREET, 0, 16), put(STREET, -0.2, 21),
    ...ROWS.map(({ forth, gap }) => put(STREET, gap, forth)),
    put(STREET, 0, 51), put(STREET, -2.6, 57.4), up(put(STREET, -3.6, 60.8), -BASIN.deep), up(put(STREET, -3.9, 69.2), -BASIN.deep), put(STREET, -4, 72.7),
  ],
  /** On to the first slab of his bridge, and back from it to the door on his right. */
  taken: [put(STREET, -4, 75.6), put(STREET, -9.4, 74.5)],
  out: WEST_WAY.out,
  up: WEST_WAY.up,
  square: [put(STREET, -9.4, 60.5), put(STREET, -3, 55.4), put(STREET, 8.2, 58.4), put(STREET, 8.8, 66), put(STREET, 8.4, 72.6), put(STREET, 3, 74.6)],
  bridge: [put(STREET, -4, 74.6), put(STREET, -4, 86), put(ALLEY, 0, 3)],
  alley: [put(ALLEY, 0, 25.4)],
  yard: [put(YARD, 0, 2.2), put(YARD, 9.5, 3), up(put(YARD, 9.5, 7.7), 1.4), up(put(YARD, 7.9, 10), 1.4), up(put(YARD, 7.9, 12.3), 1.4), put(YARD, 7.9, 16.6), put(YARD, 9.6, DOGS[0]!.forth), put(YARD, -9.6, DOGS[1]!.forth), put(YARD, 3, DOGS[2]!.forth + 0.4)],
  gate: [put(YARD, 2, 30.4), put(YARD, 8.6, 29)],
  school: SCHOOL_WAY,
  leads: [up(put(YARD, 8.4, 10), 1.4), up(put(YARD, 7.9, 12.4), 1.4), put(YARD, 7.9, 16.6), put(YARD, 7, 19.2), put(YARD, -7.6, 18.7), put(YARD, -7.4, 22.9), put(YARD, 8.4, 22.8), put(YARD, 5, 27.4)],
  soles: [put(YARD, 0, 32.3)],
  terrace: [put(TERRACE, 0, 3), put(TERRACE, 0, 28)],
} satisfies Record<string, readonly Spot[]>;
export type Leg = keyof typeof LEGS;
export const WAY: readonly Spot[] = Object.values(LEGS).flat();

const long = (a: Spot, b: Spot): number => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
const metres: number[] = WAY.reduce<number[]>((list, at, i) => [...list, i === 0 ? 0 : list[i - 1]! + long(WAY[i - 1]!, at)], []);
const names = Object.keys(LEGS) as Leg[];
const cornerOf = (leg: Leg, corner: number): number => names.slice(0, names.indexOf(leg)).reduce((sum, one) => sum + LEGS[one].length, corner);
/** Metres along the way of a corner of one of its legs. */
export const atCorner = (leg: Leg, corner: number): number => metres[cornerOf(leg, corner)]!;
/** Metres along the way where a leg comes nearest to a place; only that leg is asked, from its first corner on, and the piece that leads there. */
export function onLeg(leg: Leg, at: Spot): number {
  let [best, least] = [atCorner(leg, 0), Infinity];
  const [from, to] = [Math.max(1, cornerOf(leg, 0)), cornerOf(leg, LEGS[leg].length - 1)];
  for (let i = from; i <= to; i++) {
    const [a, b] = [WAY[i - 1]!, WAY[i]!];
    const far = long(a, b) || 1;
    const k = Math.max(0, Math.min(1, ((at.x - a.x) * (b.x - a.x) + (at.y - a.y) * (b.y - a.y) + (at.z - a.z) * (b.z - a.z)) / (far * far)));
    const off = Math.hypot(at.x - a.x - (b.x - a.x) * k, at.y - a.y - (b.y - a.y) * k, at.z - a.z - (b.z - a.z) * k);
    if (off < least) [best, least] = [metres[i - 1]! + k * far, off];
  }
  return best;
}
export const LONG = metres.at(-1)!;

/** The houses right of the square, now with two doors in them; the bench before the second is gone. */
const isRow = (one: Wall): boolean => {
  const row = houses(STREET, -1, 12, 53, 77);
  return one.shape === "box" && one.tag === "house" && Math.abs(one.x - row.x) < 0.01 && Math.abs(one.z - row.z) < 0.01;
};
const gone = put(STREET, BENCHES[0]!.side, BENCHES[0]!.forth);
const isBench = (one: Wall): boolean => one.tag === "bench" && Math.abs(one.x - gone.x) < 0.01 && Math.abs(one.z - gone.z) < 0.01;
const isSchool = (one: Wall): boolean => one.tag === "yard" && one.high === 9;
const { out, back, half } = ROW_DOORS;
const { small, smallHalf, stoop, stoopHalf } = YARD_DOORS;
const front = (from: number, to: number, more: Partial<Wall> = {}): Wall => block(YARD, 11.2, (from + to) / 2, 0.2, (to - from) / 2, 9, { tag: "yard", ...more } as never);
export const NEXT_WALLS: readonly Wall[] = [
  ...WALLS.filter((one) => !isRow(one) && !isBench(one) && !isSchool(one)),
  houses(STREET, -1, 12, 53, back - half), houses(STREET, -1, 12, back + half, out - half), houses(STREET, -1, 12, out + half, 77),
  // Above the doors the row goes on.
  ...[back, out].map((forth): Wall => block(STREET, -13.5, forth, 1.5, half, 10, { low: 2.8, tag: "house" })),
  block(STREET, -12.1, out, 0.1, half, 2.8, { id: "row-door-out", tag: "door" }), block(STREET, -12.1, back, 0.1, half, 2.8, { id: "row-door-back", tag: "door" }),
  front(0.8, stoop - stoopHalf), front(stoop + stoopHalf, small - smallHalf), front(small + smallHalf, 32.4),
  front(stoop - stoopHalf, stoop + stoopHalf, { low: 4 }), front(small - smallHalf, small + smallHalf, { low: 2.4 }),
  front(small - smallHalf, small + smallHalf, { high: 2.4, id: "school-door", tag: "door" }), front(stoop - stoopHalf, stoop + stoopHalf, { high: 4, id: "stoop-door", tag: "door" }),
  ...WEST_WALLS, ...SCHOOL_WALLS,
];
export const NEXT_FLOORS: readonly Floor[] = [...FLOORS, ...WEST_FLOORS, ...SCHOOL_FLOORS, box(YARD, 11.1, small, 0.35, smallHalf), box(YARD, 11.1, stoop, 0.35, stoopHalf, { y: 1.4 })];
export const NEXT_OFF: readonly string[] = [...WEST_OFF, ...SCHOOL_OFF];
