import type { FloorBox, FloorRing, Pose, Spot, Wall, WallBox } from "../ground";

/**
 * Where everything in the clock tower lies. The shaft stands on x = 0, z = 0, and places in it are told by their
 * distance from the middle and by degrees around it, which fall as he goes down: the shaft is at his right hand.
 */

export const DEG = Math.PI / 180;
export const at = (r: number, deg: number, y: number): Spot => ({ x: Math.sin(deg * DEG) * r, y, z: Math.cos(deg * DEG) * r });
/** From one place so many metres towards a heading in degrees. */
export const off = (from: Spot, deg: number, far: number): Spot => ({ x: from.x + Math.sin(deg * DEG) * far, y: from.y, z: from.z + Math.cos(deg * DEG) * far });
const degTo = (a: Spot, b: Spot): number => Math.atan2(b.x - a.x, b.z - a.z) / DEG;

// ---------- Heights and turns ----------

/** The wall of the tower: its inner face above and below `ledge`, where it grows wider. */
export const TOWER = { r: 15, foot: 16, ledge: -12.6, top: 14, low: -23 } as const;
/** Below the gallery the wall steps back into a bay with open louvres; from which to which of its sides, and up to what height. */
export const BAY = { from: -342, to: -390, high: -9.7 } as const;
export const Y = { attic: 0, landing: -3.6, gallery: -7.4, gears: -12, hanging: -14, dial: -22 } as const;
/** Degrees at which one piece of the way ends and the next begins. */
export const TURN = {
  hut: 80, grille: -61.5, head: -62, lip: -128, gap: [-140.5, -159.5], landing: -215, gallery: [-290, -365], doors: -364.6, stage: [-435, -442],
  balcony: [-293, -309], near: [-341, -347], far: [-390, -402], hatch: -401.6, foot: -487, grate: -484,
} as const;
/** How far the stair is from the middle, and the places for a fight, which reach further in. */
export const STAIR = { r0: 9, r1: 15, mid: 12 } as const;
export const WIDE = { r0: 6.5, r1: 15, mid: 11.4 } as const;
/** Where the floor of the attic has broken away before the hut, so that one looks down as one steps out: from which to which of its sides. */
export const BROKEN = { hut: 8.9, from: -2, to: -35, r0: 10.5 } as const;
/**
 * From the hut the way goes along the wall around the open shaft, on a ledge so narrow that the pendulum, where it swings
 * furthest on this side, comes up right beside it: its rod passes the edge, and its blade stays below the stones.
 */
export const LEDGE = { back: 93, from: 56, to: 4, r0: 11.9, mid: 13.2 } as const;
/** What the pendulum has cut out of the gallery, on the far side of its swing. */
export const NOTCH = { from: -321.4, to: -335.6, r0: 10.9 } as const;
/** The last stair keeps to the wall, so that the dial below it is free. */
export const LAST = { r0: 13.1, r1: 15.8, mid: 14.45 } as const;

// ---------- The pendulum ----------

/** It swings through the gap in the stair, at `deg`, once in every four beats. */
export const PENDULUM = { deg: -150, pivot: 15, far: 13, period: 4, long: Math.hypot(13, 17.6), half: { out: 1.6, up: 1.5, thick: 0.16 } } as const;

// ---------- The attic ----------

const HUT = { r: 12, hw: 2.2, hd: 2.6, door: 0.75, high: 3 } as const;
/** From the hut's own metres, x against the way and z towards the wall. */
const inHut = (x: number, z: number): Spot => {
  const middle = at(HUT.r, TURN.hut, 0);
  const [c, s] = [Math.cos(TURN.hut * DEG), Math.sin(TURN.hut * DEG)];
  return { x: middle.x + x * c + z * s, y: 0, z: middle.z - x * s + z * c };
};
const hutWall = (x: number, z: number, hw: number, hd: number, low = 0): WallBox => {
  const p = inHut(x, z);
  return { shape: "box", x: p.x, z: p.z, hw, hd, turn: TURN.hut * DEG, low, high: HUT.high, tag: "hut" };
};
export const HINGE: Pose = { ...inHut(-HUT.hw, HUT.door), turn: TURN.hut * DEG };

/** One big clock on the wall, with a little door at each of its hours. */
export const HOUSE = { deg: -50, r: 14.2, y: 2.9, dial: 1.25, doors: 1.9 } as const;
export const DOORS: readonly Spot[] = Array.from({ length: 12 }, (_, hour) => {
  const turn = (hour + 1) * 30 * DEG;
  // To his eye, who looks out at the wall, the hours go round to the right, and that is with falling degrees.
  const middle = at(HOUSE.r, HOUSE.deg, HOUSE.y + Math.cos(turn) * HOUSE.doors);
  return { ...off(middle, HOUSE.deg - 90, Math.sin(turn) * HOUSE.doors), y: middle.y };
});

// ---------- The workshop ----------

/** On the landing behind the gap, along the wall: a bench under the window, unfinished Winders on a rack, a shelf and a great key. */
export const SHOP = { bench: { deg: -182.6, r: 14.52, hw: 1.3, hd: 0.4, high: 0.95 }, rack: { deg: -172.4, r: 14.62, hw: 1.05, hd: 0.36, high: 2.45 }, shelf: { deg: -190.6 }, key: { deg: -199 } } as const;

// ---------- The wall of clocks ----------

export interface Clock extends Spot {
  /** Which way its face looks out from the wall: towards the middle of the shaft. */
  heading: number;
  deg: number;
  /** Which of the `MASTERS` it goes by, and whether it is that one itself. */
  master: number;
  leads: boolean;
  /** 0 hangs lowest; the higher it hangs, the further its bird is thrown. */
  row: number;
  /** The piece of the floor that its bird strikes. */
  patch: Spot & { hw: number; hd: number; turn: number };
}
export const COLUMNS = 10;
/** Degrees of the gallery that belong to one column of them. */
const COLUMN = 7.1;
/** The twelve that lead, by column and row, spread over the wall: the others go by the nearest of them, and fall silent with it. */
const LEADERS = [[0, 1], [1, 3], [2, 1], [3, 3], [3, 0], [4, 2], [5, 0], [5, 3], [6, 1], [7, 3], [8, 1], [9, 2]] as const;
export const MASTERS: readonly number[] = LEADERS.map(([column, row]) => column * 4 + row);
export const CLOCKS: readonly Clock[] = Array.from({ length: COLUMNS * 4 }, (_, i) => {
  const [column, row] = [Math.floor(i / 4), i % 4];
  const patchDeg = -296.55 - column * COLUMN;
  // Where the floor is cut away its four birds share what is left.
  const cut = patchDeg < NOTCH.from && patchDeg > NOTCH.to;
  const deep = (WIDE.r1 - (cut ? NOTCH.r0 : WIDE.r0)) / 4;
  const out = WIDE.r1 - deep * (row + 0.5);
  // They hang as somebody had nails for them.
  const deg = patchDeg + (row % 2 ? -1.5 : 1.3) + Math.sin(i * 7.3) * 0.7;
  const far = ([c, r]: readonly [number, number]): number => Math.hypot((c - column) * 1.8, (r - row) * 0.92);
  const master = MASTERS[LEADERS.reduce((best, one, k) => (far(one) < far(LEADERS[best]!) ? k : best), 0)]!;
  return {
    ...at(14.7, deg, Y.gallery + 2.45 + row * 0.92 + Math.sin(i * 4.1) * 0.1), heading: (deg + 180) * DEG, deg, row, master, leads: master === i,
    patch: { ...at(out, patchDeg, Y.gallery), hw: (out * COLUMN * DEG) / 2, hd: deep / 2, turn: patchDeg * DEG },
  };
});

// ---------- The wheels ----------

export interface Wheel extends Spot {
  /** Its teeth meet at `r`; its rim begins at `r0`. */
  r: number;
  r0: number;
  /** Degrees by which it turns at each beat. */
  beat: number;
}
const JERK = 30;
export const WHEELS = {
  a: { ...at(9, -112, Y.gears), r: 4.6, r0: 2.6, beat: -JERK },
  b: { ...at(9, -173, Y.gears), r: 4.6, r0: 2.6, beat: JERK },
  c: { ...at(8.5, -247, Y.gears), r: 6, r0: 0, beat: (-JERK * 4.6) / 6 },
} as const satisfies Record<string, Wheel>;
const { a: A, b: B, c: C } = WHEELS;
/** Headings, in degrees, from one middle to the next, and to where he steps on and off. */
export const MEET = { on: degTo(A, at(STAIR.mid, -439, 0)), ab: degTo(A, B), bc: degTo(B, C), off: degTo(C, at(11.2, -295, 0)) } as const;
/** Half of what one plate of the rim covers. There are four of them, so one comes round every three beats. */
export const PLATE = 33;
/** Where he rides, from the middle of a wheel. */
export const RIDE = 3.7;
const plates = (mover: string, wheel: Wheel, middle: number): FloorRing[] => [0, 1, 2, 3].map((i) => ({
  shape: "ring", x: 0, z: 0, r0: wheel.r0, r1: wheel.r, from: (middle + i * 90 - PLATE) * DEG, to: (middle + i * 90 + PLATE) * DEG, y: 0, mover, open: true, tag: "brass",
}));
const plank = (from: Spot, deg: number, near: number, far: number, hw: number, more: Partial<FloorBox> = {}): FloorBox => {
  const middle = off(from, deg, (near + far) / 2);
  return { shape: "box", x: middle.x, z: middle.z, hw, hd: (far - near) / 2, turn: deg * DEG, y: from.y, ...more };
};

// ---------- The hanging stair ----------

/** Boards that hang side by side, the first over the abyss and the last at the wall; three chains hold the first. */
export const BOARDS = { count: 7, r0: 6.8, r1: 15.8, wide: 9 / 7, from: -392.2, to: -344.8, sinks: 0.7, sways: 0.022 } as const;
export const CHAINS: readonly Spot[] = [-351, -368.5, -386].map((deg) => at(BOARDS.r0 + 0.1, deg, Y.hanging));
/** Where he stops to look out: a heart lies there, before the second of the louvres. */
export const WINDOW = { deg: -360, r: 14 } as const;
export const PERCHES: readonly Pose[] = [-351, -368.5, -386].map((deg) => ({ ...at(BOARDS.r0 - 0.35, deg, Y.hanging + 2), turn: deg * DEG }));

// ---------- The dial ----------

export const DIAL = { r: 13, rim: 16 } as const;
export const HANDS = { minute: { long: 12.2, wide: 0.17 }, hour: { long: 7.6, wide: 0.24 } } as const;
/** Low enough to be no wall to anybody. */
const HAND = { low: 0.04, high: 0.34 } as const;

// ---------- Floors ----------

const ring = (from: number, to: number, y: number, r0: number, r1: number, more: Partial<FloorRing> = {}): FloorRing => ({ shape: "ring", x: 0, z: 0, r0, r1, from: to * DEG, to: from * DEG, y, ...more });
/** A piece of the winding stair, from its head to its foot. */
const stair = (from: number, to: number, high: number, low: number, r0: number = STAIR.r0, r1: number = STAIR.r1, more: Partial<FloorRing> = {}): FloorRing => ring(from, to, low, r0, r1, { rise: high - low, tag: "stair", ...more });

export const TREADS = 5;
const treads = Array.from({ length: TREADS }, (_, i): FloorRing => {
  const [from, to] = [TURN.landing, TURN.gallery[0]];
  const [deg, high] = [(k: number) => from + ((to - from) * k) / TREADS, (k: number) => Y.landing + ((Y.gallery - Y.landing) * k) / TREADS];
  return stair(deg(i), deg(i + 1), high(i), high(i + 1), STAIR.r0, STAIR.r1, { id: `tread-${i}`, tag: "tread" });
});

export const floors = [
  ring(LEDGE.back, LEDGE.from, Y.attic, BROKEN.hut, WIDE.r1, { tag: "landing" }),
  ring(LEDGE.from, LEDGE.to, Y.attic, LEDGE.r0, WIDE.r1, { tag: "landing" }),
  ring(LEDGE.to, BROKEN.from, Y.attic, BROKEN.r0, WIDE.r1, { tag: "landing" }),
  ring(BROKEN.from, BROKEN.to, Y.attic, BROKEN.r0, WIDE.r1, { tag: "landing" }),
  ring(BROKEN.to, TURN.head, Y.attic, WIDE.r0, WIDE.r1, { tag: "landing" }),
  stair(TURN.head, TURN.lip, Y.attic, Y.landing),
  ring(TURN.lip, TURN.gap[0], Y.landing, STAIR.r0, STAIR.r1, { tag: "lip" }),
  ring(TURN.gap[1], TURN.landing, Y.landing, WIDE.r0, WIDE.r1, { tag: "landing" }),
  ...treads,
  ring(TURN.gallery[0], NOTCH.from, Y.gallery, WIDE.r0, WIDE.r1, { tag: "gallery" }),
  ring(NOTCH.from, NOTCH.to, Y.gallery, NOTCH.r0, WIDE.r1, { tag: "gallery" }),
  ring(NOTCH.to, TURN.gallery[1], Y.gallery, WIDE.r0, WIDE.r1, { tag: "gallery" }),
  stair(TURN.gallery[1], TURN.stage[0], Y.gallery, Y.gears),
  ring(TURN.stage[0], TURN.stage[1], Y.gears, STAIR.r0, STAIR.r1, { tag: "stage" }),
  plank(A, MEET.on, 4.52, 7, 1.4, { tag: "stage" }),
  ...plates("wheel-a", A, MEET.ab),
  ...plates("wheel-b", B, MEET.ab + 180),
  { shape: "ring", x: 0, z: 0, r0: 0, r1: C.r, y: 0, mover: "wheel-c", tag: "brass" },
  ring(TURN.balcony[0], TURN.balcony[1], Y.gears, STAIR.r0, STAIR.r1, { tag: "balcony" }),
  plank(C, MEET.off, 5.9, 9, 1.4, { mover: "drawbridge", y: 0, tag: "drawbridge" }),
  stair(TURN.balcony[1], TURN.near[0], Y.gears, Y.hanging),
  ring(TURN.near[0], TURN.near[1], Y.hanging, BOARDS.r0, BOARDS.r1, { tag: "ledge" }),
  ring(TURN.far[0], TURN.far[1], Y.hanging, BOARDS.r0, BOARDS.r1, { tag: "ledge" }),
  ...Array.from({ length: BOARDS.count }, (_, i) =>
    ring(BOARDS.to, BOARDS.from, 0, BOARDS.r0 + i * BOARDS.wide, BOARDS.r0 + (i + 1) * BOARDS.wide, { mover: `board-${i}`, tag: "board", ...(i === 0 ? { open: true } : {}) })),
  stair(TURN.far[1], TURN.foot, Y.hanging, Y.dial, LAST.r0, LAST.r1),
  { shape: "ring", x: 0, z: 0, r0: 0, r1: DIAL.rim, y: Y.dial, tag: "dial" },
] satisfies (FloorBox | FloorRing)[];

// ---------- Walls ----------

const SIDES = 30;
const around = (r: number, ends: (deg: number) => readonly [low: number, high: number]): WallBox[] => Array.from({ length: SIDES }, (_, i) => {
  const deg = (i * 360) / SIDES;
  const [low, high] = ends(deg);
  const { x, z } = at(r + 0.4, deg, 0);
  return { shape: "box", x, z, hw: (r + 0.8) * Math.tan(Math.PI / SIDES), hd: 0.4, turn: deg * DEG, low, high, tag: "tower" };
});
const inBay = (deg: number): boolean => [deg, deg - 360].some((one) => one - 360 > BAY.to && one - 360 < BAY.from);
/** A bar right across the stair, from its inner edge to the wall. */
const across = (deg: number, r0: number, r1: number, low: number, high: number, more: Partial<WallBox> = {}): WallBox => {
  const { x, z } = at((r0 + r1) / 2, deg, 0);
  return { shape: "box", x, z, hw: 0.1, hd: (r1 - r0) / 2, turn: deg * DEG, low, high, ...more };
};
/** Stone below the last stair, so that nobody walks where it is too low. */
const SKIRT = 10;
const skirt = Array.from({ length: SKIRT }, (_, i): WallBox => {
  const long = TURN.foot - TURN.far[1];
  const deg = TURN.far[1] + (long * (i + 0.5)) / SKIRT;
  const { x, z } = at(LAST.r0 + 0.16, deg, 0);
  return { shape: "box", x, z, hw: LAST.r0 * Math.tan((Math.abs(long) * DEG) / SKIRT / 2) + 0.05, hd: 0.15, turn: deg * DEG, low: Y.dial, high: Y.hanging + ((Y.dial - Y.hanging) * (i + 1)) / SKIRT, tag: "skirt" };
}).filter(({ high, low }) => high > low + 0.2);

/** What stands on the third wheel and comes round with it: spindles, as high as his shoulders. */
export const COVER: readonly { deg: number; r: number }[] = [{ deg: 20, r: 3 }, { deg: 140, r: 3 }, { deg: 260, r: 3 }];
const house = at(HOUSE.r + 0.55, HOUSE.deg, 0);

/**
 * Railings that keep him an arm's length off a wall, or his camera would have no room behind him: before the house of the
 * twelve doors, along the wall of clocks, and around the dial; and one along the ledge, where the shaft is nearest. Each by its height and its corners, `r` and degrees.
 */
export const RAILS: readonly { y: number; corners: readonly (readonly [r: number, deg: number])[] }[] = [
  { y: Y.attic, corners: [[12.1, 55.4], [12.1, 4.6]] },
  { y: Y.attic, corners: [[14.95, -37.4], [13.4, -41.4], [13.4, -61.2]] },
  { y: Y.gallery, corners: [[14.95, -290.4], [14.2, -293.2], [14.2, -363.8]] },
  { y: Y.dial, corners: [[15.95, -485.2], [15, -488], [15, -502], [14.6, -507], [14.6, -760.8]] },
];
export const RAIL = 0.95;
/** Where their posts stand, some two metres apart. */
export const postsOf = ({ y, corners }: (typeof RAILS)[number]): Spot[] => corners.flatMap(([r, deg], i) => {
  const next = corners[i + 1];
  if (!next) return [at(r, deg, y)];
  const n = Math.max(1, Math.round(Math.abs(next[1] - deg) / 8));
  return Array.from({ length: n }, (_, k) => at(r + ((next[0] - r) * k) / n, deg + ((next[1] - deg) * k) / n, y));
});
const rails = RAILS.flatMap((rail) => postsOf(rail).slice(1).map((to, i): WallBox => {
  const from = postsOf(rail)[i]!;
  return { shape: "box", x: (from.x + to.x) / 2, z: (from.z + to.z) / 2, hw: 0.05, hd: Math.hypot(to.x - from.x, to.z - from.z) / 2, turn: degTo(from, to) * DEG, low: rail.y, high: rail.y + RAIL, see: true, tag: "rail" };
}));

export const walls: readonly Wall[] = [
  ...rails,
  ...around(TOWER.r, (deg) => [inBay(deg) ? BAY.high : TOWER.ledge, TOWER.top]),
  ...around(TOWER.foot, (deg) => [TOWER.low, inBay(deg) ? BAY.high : TOWER.ledge]),
  // The hut, with its door.
  hutWall(HUT.hw, 0, 0.12, HUT.hd),
  hutWall(0, -HUT.hd, HUT.hw + 0.12, 0.12),
  hutWall(0, HUT.hd, HUT.hw + 0.12, 0.12),
  hutWall(-HUT.hw, (HUT.hd + HUT.door) / 2, 0.12, (HUT.hd - HUT.door) / 2),
  hutWall(-HUT.hw, -(HUT.hd + HUT.door) / 2, 0.12, (HUT.hd - HUT.door) / 2),
  hutWall(-HUT.hw, 0, 0.12, HUT.door, 2.25),
  { shape: "box", x: 0, z: -HUT.door, hw: 0.05, hd: HUT.door - 0.02, low: 0, high: 2.25, mover: "attic-door", tag: "door" },
  { shape: "box", x: house.x, z: house.z, hw: 2.25, hd: 0.3, turn: HOUSE.deg * DEG, low: 0.6, high: 6.4, tag: "house" },
  across(TURN.doors, WIDE.r0, STAIR.r0, Y.gallery, Y.gallery + 3.6, { tag: "case" }),
  // Gates, each carried by what moves it. Nobody is ever behind them. The first and the last let the camera through, as he fights with his back to them.
  across(TURN.grille, WIDE.r0, WIDE.r1, 0, 2.6, { mover: "grille", see: true, tag: "grille" }),
  { shape: "box", x: 0, z: -1.5, hw: 0.09, hd: 1.48, low: 0, high: 3.6, mover: "case-outer", tag: "case" },
  { shape: "box", x: 0, z: 1.5, hw: 0.09, hd: 1.48, low: 0, high: 3.6, mover: "case-inner", tag: "case" },
  across(TURN.hatch, LAST.r0 - 0.3, LAST.r1, 0, 3, { mover: "hatch", tag: "grille" }),
  across(TURN.grate, LAST.r0, LAST.r1, 0, 3, { mover: "grate", see: true, tag: "grille" }),
  // The pendulum's blade.
  { shape: "box", x: 0, z: 0, hw: PENDULUM.half.thick, hd: PENDULUM.half.out, low: -PENDULUM.half.up, high: PENDULUM.half.up, mover: "pendulum", tag: "blade" },
  // The third wheel.
  { shape: "post", x: 0, z: 0, r: 0.8, low: 0, high: 4, mover: "wheel-c", tag: "axle" },
  ...COVER.map(({ deg, r }): Wall => ({ shape: "post", x: Math.sin(deg * DEG) * r, z: Math.cos(deg * DEG) * r, r: 0.6, low: 0, high: 1.5, mover: "wheel-c", tag: "spindle" })),
  // The workshop.
  ...[SHOP.bench, SHOP.rack].map(({ deg, r, hw, hd, high }): Wall => ({ shape: "box", x: at(r, deg, 0).x, z: at(r, deg, 0).z, hw, hd, turn: deg * DEG, low: Y.landing, high: Y.landing + high, tag: "shop" })),
  // Below the last stair.
  ...skirt,
  across(TURN.far[1] + 0.4, LAST.r0, LAST.r1, Y.dial, Y.hanging - 0.4, { tag: "skirt" }),
  ...(["minute", "hour"] as const).map((hand): Wall => ({ shape: "box", x: 0, z: HANDS[hand].long / 2, hw: HANDS[hand].wide, hd: HANDS[hand].long / 2, ...HAND, see: true, mover: `hand-${hand}`, tag: "hand" })),
];

// ---------- The way ----------

const path: Spot[] = [];
/** Metres along the way, by name. */
const marks: Record<string, number> = {};
let s = 0;
function go(...spots: Spot[]): void {
  for (const spot of spots) {
    const last = path.at(-1);
    if (last) s += Math.hypot(spot.x - last.x, spot.y - last.y, spot.z - last.z);
    path.push(spot);
  }
}
const mark = (name: string): void => void (marks[name] = s);
/** Along the winding way, in corners of some six degrees. */
function wind(from: number, to: number, r: number, high: number, low = high): void {
  const n = Math.max(1, Math.round(Math.abs(to - from) / 6));
  for (let i = 0; i <= n; i++) go(at(r, from + ((to - from) * i) / n, high + ((low - high) * i) / n));
}
function rim({ x, y, z }: Wheel, from: number, to: number, r = RIDE): void {
  const n = Math.max(1, Math.round(Math.abs(to - from) / 15));
  for (let i = 0; i <= n; i++) go(off({ x, y, z }, from + ((to - from) * i) / n, r));
}
const { mid } = STAIR;
go(inHut(-0.65, 0.45), inHut(-HUT.hw - 0.8, 0.25));
wind(LEDGE.from, 10, LEDGE.mid, Y.attic);
wind(-4, -22, 11.6, Y.attic);
mark("cuckoo");
wind(-28, -34, 11.6, Y.attic);
wind(-40, TURN.head, mid, Y.attic);
wind(TURN.head - 2, TURN.head - 4, mid, Y.attic - 0.11, Y.attic - 0.22);
mark("broken");
wind(TURN.lip, TURN.gap[0], mid, Y.landing);
mark("gap");
wind(TURN.gap[1], TURN.gap[1] - 6, mid, Y.landing);
mark("over");
wind(TURN.gap[1] - 12, TURN.landing, mid, Y.landing);
mark("clocks");
wind(TURN.gallery[0], TURN.gallery[0] - 11, mid, Y.gallery);
mark("gallery");
wind(TURN.gallery[0] - 16, TURN.gallery[0] - 20, mid, Y.gallery);
wind(NOTCH.from, NOTCH.to, 12.7, Y.gallery);
wind(NOTCH.to - 6, TURN.gallery[1], mid, Y.gallery);
go(at(mid, TURN.gallery[1] - 4, Y.gallery - 0.26));
mark("gears");
wind(TURN.stage[0], TURN.stage[1] + 3, mid, Y.gears);
mark("stage");
rim(A, MEET.on, MEET.ab - 360);
mark("mesh");
rim(B, MEET.ab - 180, MEET.bc);
mark("mesh-c");
rim(C, MEET.bc - 180, MEET.bc - 172, 4.5);
mark("wheel");
rim(C, MEET.bc - 165, MEET.off, 4.5);
go(off(C, MEET.off, 6));
wind(TURN.balcony[0] - 2.5, TURN.balcony[0] - 4, 11.6, Y.gears);
mark("balcony");
wind(TURN.balcony[1] + 4, TURN.balcony[1], mid, Y.gears);
wind(TURN.near[0], TURN.near[1] + 1, 11.4, Y.hanging);
// Out to the second louvre, and from there across the boards towards the last of the chains, so that he sees who is at it.
go(at(WINDOW.r, WINDOW.deg, Y.hanging));
mark("window");
go(at(13, WINDOW.deg - 3, Y.hanging));
mark("chains");
go(at(10.4, WINDOW.deg - 11, Y.hanging), at(10.2, WINDOW.deg - 20, Y.hanging), at(12.4, TURN.far[0] - 2, Y.hanging));
wind(TURN.far[0] - 6, TURN.far[1], LAST.mid, Y.hanging);
const drop = (deg: number): number => Y.hanging + ((Y.dial - Y.hanging) * (deg - TURN.far[1])) / (TURN.foot - TURN.far[1]);
wind(TURN.far[1] - 3, TURN.far[1] - 5, LAST.mid, drop(TURN.far[1] - 3), drop(TURN.far[1] - 5));
mark("dial");
wind(TURN.foot, TURN.foot - 3, LAST.mid, Y.dial);
go(at(12, TURN.foot - 9, Y.dial));
mark("hands");
go(at(4, TURN.foot - 9, Y.dial), at(5, TURN.foot + 171, Y.dial));

export const way: readonly Spot[] = path;
export const S = marks as Readonly<Record<"cuckoo" | "broken" | "gap" | "over" | "clocks" | "gallery" | "gears" | "stage" | "mesh" | "mesh-c" | "wheel" | "balcony" | "window" | "chains" | "dial" | "hands", number>>;
