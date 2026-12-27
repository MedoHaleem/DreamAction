import type { Pose, Spot, WallBox } from "../ground";
import { bars, box, DEG, type GateAt, on, post, run, type Stretch, thing } from "./midnight-base";

/**
 * The third turn of the Puppet Causeway, below and behind the stage: down on a trap to the paper sea, over a toy ship and a
 * mole into the cellar where thunder is made, up a ramp behind the painted flats, and through the empty wings on to the
 * stage where he woke. The rules are in `midnight-under.ts`.
 */

export const DEEP = -7;
/** The boards behind the bell hall that sink with him. */
export const TRAP = { x: 0, z: -44.5, hw: 3, hd: 2.45, seconds: 5.5, waits: 0.8 } as const;
export function trapAt(t: number): Pose {
  const u = Math.max(0, Math.min(1, t / TRAP.seconds));
  return { x: TRAP.x, y: DEEP * u * u * (3 - 2 * u), z: TRAP.z, turn: 0 };
}

// ---------- The paper sea ----------

export const SEA = { x: 5, z: -69.4, hw: 8, hd: 17.2 } as const;
/** Rows of waves on rollers: each slides to and fro across the way and has one gap. */
export const WAVES = [
  { z: -55.6, period: 10, phase: 0.6 }, { z: -60.1, period: 9, phase: 2.6 }, { z: -64.6, period: 11, phase: 4.4 }, { z: -69.1, period: 9.4, phase: 0.2 }, { z: -73.6, period: 10.4, phase: 3.4 },
] as const;
export const WAVE = { middle: 5, wide: 4.2, half: 1.4, long: 8, high: 1.5, thick: 0.22, throws: 3.4 } as const;
export const waveAt = (i: number, time: number): Pose => {
  const { z, period, phase } = WAVES[i]!;
  return { x: WAVE.middle + Math.sin((time / period) * Math.PI * 2 + phase) * WAVE.wide, y: DEEP, z, turn: 0 };
};

// ---------- The ship, and the mole ----------

export const SHIP = { x: -0.6, z: -96, hw: 4.6, hd: 7.4, y: -5.6 } as const;
export const MAST = { x: -2.9, z: -92.4, r: 0.34 } as const;
/** The toy cannon swings to and fro about a heading; a shot at its fuse fires it. */
export const CANNON = { x: 2.3, z: -96, r: 0.85, fuse: { up: 2.3, r: 0.42, health: 8 }, looks: -90 * DEG, swings: 1.05, period: 9, loads: 3.2, reach: 9, half: 0.95, foes: 70, damage: 14, push: 9 } as const;
export const cannonAt = (time: number): number => CANNON.looks + Math.sin((time / CANNON.period) * Math.PI * 2) * CANNON.swings;
export const MOLE = { x: 8.4, z: -112.2, hw: 6.8, hd: 7.2 } as const;
export const MODEL = { x: 12.6, z: -112.4, hw: 1.5, hd: 1 } as const;

// ---------- The cellar ----------

export const CELLAR = { x: 14, z: -127.8, hw: 10.4, hd: 8.6 } as const;
/** Iron balls roll down three troughs, one after another, each after a rumble. */
export const TROUGHS = [{ z: -123.4, way: 1, at: 1.6 }, { z: -128.2, way: -1, at: 4 }, { z: -132.9, way: 1, at: 6.4 }] as const;
export const BALL = { period: 7.2, warn: 1.2, pace: 9, r: 0.85, damage: 18, foes: 34, push: 9 } as const;
export const CELLAR_POSTS = [{ x: 9, z: -125.8 }, { x: 19.4, z: -125.8 }, { x: 9, z: -130.6 }, { x: 15.6, z: -130.6 }] as const;

// ---------- Behind the scenery ----------

export const BACK = { x: 20, z: -140, hw: 2.6, hd: 3.7 } as const;
/** Goes up along x: from 18 to 1.6. */
export const RAMP = { x: 9.8, z: -141.6, hw: 2, hd: 8.2 } as const;
export const SANDBAG = { every: 1.5, warn: 1.15, r: 1.15, damage: 14 } as const;
export const LANDING = { x: -1.6, z: -142.4, hw: 3.2, hd: 2.8 } as const;
export const FLATS_AT = { x: 16, z: -149.6, hw: 21, hd: 5 } as const;
/** Painted flats in grooves: with every change of scene each slides from one of its places to the other. */
export const FLATS = [
  { z: -146.8, a: 6, b: 14.4 }, { z: -152.4, a: 17, b: 8.6 }, { z: -146.8, a: 27, b: 20.4 }, { z: -152.4, a: 23, b: 30 },
] as const;
export const SCENE = { every: 8, bell: 1, slides: 0.9, hw: 2.3, high: 4.6 } as const;
/** How often the scene has changed by then, and how far the next change is, 0 to 1. */
export function sceneAt(t: number): { nth: number; k: number } {
  const nth = Math.floor(t / SCENE.every);
  const u = Math.max(0, Math.min(1, (t - (nth + 1) * SCENE.every + SCENE.slides) / SCENE.slides));
  return { nth, k: u * u * (3 - 2 * u) };
}
export const flatAt = (i: number, t: number): Pose => {
  const { z, a, b } = FLATS[i]!;
  const { nth, k } = sceneAt(t);
  const [from, to] = nth % 2 ? [b, a] : [a, b];
  return { x: from + (to - from) * k, y: 0, z, turn: 0 };
};
export const PASSAGE = { x: 36, z: -139.8, hw: 2.6, hd: 4.8 } as const;
/** The door in the wall of the wings: shut with a painted flat until the scenery has been changed. */
export const WING_DOOR = { id: "wing-door", x: 36, z: -135.3, hw: 1.7 } as const;

/** The limelight that goes after him: half its width, metres a second, and how much harder he is struck in it. */
export const FOLLOWS = { r: 2.5, pace: 2.7, him: 2 } as const;

const GATES: readonly GateAt[] = [
  { id: "gate-ship", x: 0.2, y: DEEP, z: -86.3, hw: 2.1, turn: 0 }, { id: "gate-mole", x: 1.9, y: SHIP.y, z: -103, hw: 2.1, turn: 0 }, { id: "gate-back", x: 20, y: DEEP, z: -136.4, hw: 2.6, turn: 0 },
  { id: "gate-hooks", x: 36, y: 0, z: -144.4, hw: 2.6, turn: 0 },
];
const wave = (i: number): WallBox[] => [-1, 1].map((side) => ({
  shape: "box", x: side * (WAVE.half + WAVE.long), z: 0, hw: WAVE.long, hd: WAVE.thick, low: 0, high: WAVE.high, see: true, mover: `wave-${i}`, tag: "wave",
}));
const { x, z, hw, hd } = CELLAR;
export const UNDER: Stretch = {
  floors: [
    box({ ...TRAP, x: 0, z: 0 }, 0, { mover: "trap", tag: "trap" }), box({ x: 1.5, z: -49.6, hw: 4.5, hd: 2.9 }, DEEP, { tag: "shore" }), box(SEA, DEEP, { tag: "sea" }),
    box({ x: 0.2, z: -87.6, hw: 2, hd: 1.4 }, SHIP.y, { rise: DEEP - SHIP.y, tag: "plank" }), box(SHIP, SHIP.y, { tag: "ship" }), box({ x: 2, z: -104.6, hw: 2, hd: 1.5 }, DEEP, { rise: SHIP.y - DEEP, tag: "plank" }),
    box(MOLE, DEEP, { tag: "mole" }), box(CELLAR, DEEP, { tag: "cellar" }), box(BACK, DEEP, { tag: "cellar" }),
    box(RAMP, 0, { turn: Math.PI / 2, rise: DEEP, tag: "ramp" }), box(LANDING, 0, { tag: "back" }), box(FLATS_AT, 0, { tag: "back" }), box(PASSAGE, 0, { tag: "back" }),
  ],
  walls: [
    ...WAVES.flatMap((_, i) => wave(i)),
    post(MAST.x, MAST.z, MAST.r, SHIP.y, SHIP.y + 5), post(CANNON.x, CANNON.z, CANNON.r, SHIP.y, SHIP.y + 1.5), thing({ x: -4, z: -100.6, hw: 0.9, hd: 0.9 }, SHIP.y, 1.2),
    { ...thing(MODEL, DEEP, 2.2), see: true },
    // The cellar: in from the north, out in the south-west.
    run(x - hw, z + hd, 12.4, z + hd, DEEP, -0.8, "cellar"), run(15.6, z + hd, x + hw, z + hd, DEEP, -0.8, "cellar"), run(x - hw, z + hd, x - hw, z - hd, DEEP, -0.8, "cellar"), run(x + hw, z + hd, x + hw, z - hd, DEEP, -0.8, "cellar"),
    run(x - hw, z - hd, 17.4, z - hd, DEEP, -0.8, "cellar"), run(22.6, z - hd, x + hw, z - hd, DEEP, -0.8, "cellar"),
    ...CELLAR_POSTS.map((at) => post(at.x, at.z, 0.45, DEEP, -0.8)),
    // The back of the great cloth, and the drapes opposite.
    run(2, -144.4, 33.2, -144.4, -0.4, 7, "back"), run(-5, -155, 37, -155, -0.3, 7.6, "back"),
    ...FLATS.map((_, i): WallBox => ({ shape: "box", x: 0, z: 0, hw: SCENE.hw, hd: 0.16, low: 0, high: SCENE.high, mover: `flat-${i}`, tag: "flat" })),
    thing({ x: 2.4, z: -153.2, hw: 1.2, hd: 0.7 }, 0, 1.4), thing({ x: 33.4, z: -153.4, hw: 1.4, hd: 0.7 }, 0, 2),
    { id: WING_DOOR.id, shape: "box", x: WING_DOOR.x, z: WING_DOOR.z, hw: WING_DOOR.hw, hd: 0.3, low: 0, high: 7.5, tag: "house" },
    ...GATES.map(bars),
  ],
  movers: { trap: trapAt(0), ...Object.fromEntries(WAVES.map((_, i) => [`wave-${i}`, waveAt(i, 0)])), ...Object.fromEntries(FLATS.map((_, i) => [`flat-${i}`, flatAt(i, 0)])) },
  rides: { trap: Array.from({ length: 8 }, (_, i): Spot => on(0, -i, -44.6)) },
  gates: GATES,
  off: GATES.map(({ id }) => id),
  leaps: [],
  gifts: [
    { what: "heart", x: -1.6, y: DEEP, z: -48.4 }, { what: "star", x: 11.8, y: DEEP, z: -75.6 }, { what: "heart", x: -4, y: SHIP.y, z: -90 }, { what: "star", x: 13.6, y: DEEP, z: -108 }, { what: "heart", x: 3.4, y: DEEP, z: -116.4 },
    { what: "heart", x: 5.4, y: DEEP, z: -135 }, { what: "star", x: 23, y: DEEP, z: -121 }, { what: "star", x: -3.8, y: 0, z: -153.4 }, { what: "heart", x: 14, y: 0, z: -153.8 }, { what: "heart", x: 39, y: 0, z: -127 }, { what: "heart", x: 21.4, y: 0, z: -133.4 },
  ],
};
