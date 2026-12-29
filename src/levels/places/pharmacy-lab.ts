import { type Beat, type Floor, type Gift, layZone, type Orders, passes, type Wall, type World } from "../world";
import { comes, DOOR, floor, goingTo, isCalm, isDone, room, says, type Section, standing, wall } from "./pharmacy-common";
import { labFrom } from "./pharmacy-tubes";
import { metres, PART } from "./pharmacy-way";

/** The laboratory where nobody works any more: a mortar that lifts its pestle, bottles that drip row after row, and nine bells of glass on nine tables. */

export const LAB_BEAT = { mortar: "the mortar", drip: "drip by drip", jars: "nine jars" } as const;
export const MORTARS = { x0: 38, x1: 54, z0: 20, z1: 37, stands: [{ x: 41, z: 31.4, r: 0.75 }, { x: 50.8, z: 29.6, r: 0.9 }, { x: 45.4, z: 22.4, r: 0.6 }], benches: [[51.8, 54, 21, 27], [38, 39.4, 28, 35.5]] } as const;
/** Five rows of bottles across the way. They drip one after the other, against him; between two rows there is room to wait. */
export const DRIP = { x0: 28, x1: 38, z0: 20.6, z1: 27.4, rows: [36.9, 34.9, 32.9, 30.9, 28.9], half: 0.5, each: 0.9, warn: 0.8, wet: 1.2, damage: 9 } as const;
export const dripTurn = DRIP.each * DRIP.rows.length;
/** When in the turn a row begins to be marked: the last one first. */
export const dripFrom = (i: number): number => (DRIP.rows.length - 1 - i) * DRIP.each;
/** Nine tables. What is under a bell is low enough to run below their tops. */
export const JARS = { x0: 14, x1: 28, z0: 16, z1: 32, half: 0.6, top: [1, 1.12], tables: [20, 24, 28].flatMap((z) => [17.2, 21, 24.8].map((x) => ({ x, z }))), lifts: [5, 6, 2], rattles: 4 } as const;

export interface Lab {
  /** Seconds in the turn of the bottles. */
  drip: number;
  /** How far each bell is off its table, 0..1, and the seconds since it began. */
  lids: number[];
}

const floors: readonly Floor[] = [floor(MORTARS.x0, MORTARS.x1, MORTARS.z0, MORTARS.z1), floor(DRIP.x0 - 0.1, DRIP.x1 + 0.1, DRIP.z0, DRIP.z1), floor(JARS.x0, JARS.x1, JARS.z0, JARS.z1)];
const walls: readonly Wall[] = [
  ...room([MORTARS.x0, MORTARS.x1, MORTARS.z0, MORTARS.z1], { z1: [[44, 48]], x0: [[22.3, 25.7]] }),
  ...MORTARS.stands.map(({ x, z, r }): Wall => ({ shape: "post", x, z, r, low: 0, high: r * 2.1 })), ...MORTARS.benches.map(([a, b, c, d]) => wall(a, b, c, d, 1)),
  wall(38, 38.3, 22.3, 25.7, DOOR, { id: "drip door" }),
  ...room([DRIP.x0, DRIP.x1, DRIP.z0, DRIP.z1], { x0: [[22.3, 25.7]], x1: [[22.3, 25.7]] }),
  ...room([JARS.x0, JARS.x1, JARS.z0, JARS.z1], { x1: [[22.3, 25.7]], z0: [[19.4, 22.6]] }), wall(19.4, 22.6, 15.7, 16, DOOR, { id: "jar door" }),
  // He does not fit below a table; what scuttles does. Shots go through the bells on them.
  ...JARS.tables.flatMap(({ x, z }): Wall[] => [{ shape: "box", x, z, hw: JARS.half, hd: JARS.half, low: JARS.top[0], high: JARS.top[1] }, { shape: "post", x, z, r: 0.4, low: JARS.top[1], high: 1.9, see: true }]),
];
const gifts: readonly Gift[] = [{ what: "star", x: 39.4, y: 0, z: 26.6 }, { what: "heart", x: 15.2, y: 0, z: 30.6 }];

const s = (x: number, z: number): number => metres("lab", x, z);
const beats: readonly Beat[] = [
  { id: LAB_BEAT.mortar, part: PART.lab, at: labFrom + 1, idea: "A mortar as tall as he is, among other mortars. It lifts its pestle: rings run through the floor, and where it grinds hangs powder that dulls his hands.", says: "Jump the shockwaves and stay clear of the numbing powder.", then: { removes: ["drip door"] }, comes: [comes("pestle", 45.6, 25.6, { heading: 0, own: { first: "stamp", puffs: 2 } })] },
  { id: LAB_BEAT.drip, part: PART.lab, at: s(39.6, 24), after: LAB_BEAT.mortar, idea: "Bottles hang in five rows over the way and drip in turn, row after row. What they drip on, burns; between two rows there is room to wait.", says: "Wait between the rows for each acid drip to clear.", until: { reach: s(27.6, 23.4) } },
  {
    id: LAB_BEAT.jars, part: PART.lab, at: s(26.8, 22.3), after: LAB_BEAT.drip, idea: "Nine glass bells on nine tables, something under each. One lid rattles, and another one lifts: the Silver-Cloche scuttles under the tables and spits over them.",
    says: "Listen for the rattling bell jars—something lurks underneath.", most: 6, then: { removes: ["jar door"] }, comes: [comes("cloche", 22.9, 26.2, { after: 0.8 }), comes("cloche", 15.3, 26, { after: 2 }), comes("blister", 26.4, 30.4, { after: 3.5 }), comes("cloche", 15.3, 18.2, { after: 6 }), comes("clacker", 26.4, 18.4, { after: 10 })],
  },
];

const create = (w: World): Lab => ({ drip: 0, lids: JARS.tables.map((_, i) => (isDone(w, LAB_BEAT.jars) && (JARS.lifts as readonly number[]).includes(i) ? 1 : 0)) });

function step(w: World, own: Lab, dt: number): void {
  if (w.part !== PART.lab) return;
  const { hero } = w;
  if (hero.x < DRIP.x1 + 9 && hero.x > DRIP.x0 - 3 && hero.z < 30) {
    const was = own.drip;
    own.drip = (was + dt) % dripTurn;
    DRIP.rows.forEach((x, i) => {
      const from = dripFrom(i);
      if (!passes(was, dt, from + (was > from ? dripTurn : 0)) && !(i === DRIP.rows.length - 1 && own.drip < was)) return;
      layZone(w, null, { x, y: 0, z: (DRIP.z0 + DRIP.z1) / 2 }, { kind: "drip", hw: DRIP.half, hd: (DRIP.z1 - DRIP.z0) / 2, warn: DRIP.warn, lasts: DRIP.wet, damage: DRIP.damage, every: 0.7, tall: 2.2 });
      says(w, "row drips", { x, y: 3, z: 24 }, 0.7);
    });
  }
  const { begun } = w.beats[LAB_BEAT.jars]!;
  if (begun === null) return;
  const t = w.time - begun;
  if (passes(t, 1 / 60, 0.3)) says(w, "lid rattles", { ...JARS.tables[JARS.rattles]!, y: 1.4 }, 1.2);
  const inside = w.beats[LAB_BEAT.jars]!.queue.filter(({ who }) => who === "cloche").length;
  JARS.lifts.forEach((table, i) => {
    if (inside > JARS.lifts.length - 1 - i) return;
    if (own.lids[table] === 0) says(w, "lid lifts", { ...JARS.tables[table]!, y: 1.4 }, 1.2);
    own.lids[table] = Math.min(1, own.lids[table]! + dt / 0.5);
  });
}

/** Whether a row is wet, or will be, so many seconds from now. */
export const isWet = (own: Lab, i: number, ahead: number): boolean => {
  const t = (((own.drip + ahead - dripFrom(i)) % dripTurn) + dripTurn) % dripTurn;
  return t > DRIP.warn - 0.12 && t < DRIP.warn + DRIP.wet + 0.08;
};
function pilot(w: World, own: Lab, orders: Orders): Orders | null {
  const { hero } = w;
  if (w.part !== PART.lab || !isDone(w, LAB_BEAT.mortar) || !isCalm(w) || hero.x < DRIP.x0 || hero.x > DRIP.x1 + 1.4) return null;
  // He waits before the next row until it is dry for as long as he needs.
  const i = DRIP.rows.findIndex((x) => x < hero.x + 0.35);
  if (i < 0) return null;
  const gap = hero.x - DRIP.rows[i]!;
  if (gap < DRIP.half + 0.2 && !isWet(own, i, 0.1)) return goingTo(w, orders, { x: hero.x - 2, z: 24 });
  const comesIn = (gap - DRIP.half - 0.3) / 4.4;
  const free = [0, 0.15, 0.3].every((more) => !isWet(own, i, comesIn + more));
  return free ? goingTo(w, orders, { x: hero.x - 2, z: 24 }) : gap > DRIP.half + 0.75 ? goingTo(w, orders, { x: DRIP.rows[i]! + DRIP.half + 0.5, z: 24 }) : standing(orders);
}
export const lab: Section<Lab> = { floors, walls, movers: {}, gifts, beats, create, step, pilot };
