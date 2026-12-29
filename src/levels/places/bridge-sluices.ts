import type { Orders } from "../../arena/banisher";
import { fell } from "../blows";
import { type Beat, clamp, flatGap, type Floor, type Gift, headingTo, layZone, type Wall, type World } from "../world";
import { block, deck, post, rail, slopeX } from "./bridge-build";
import { type BridgeOwn, HUB, isOpen, ofBeat, PART, say } from "./bridge-plan";
import { DEEP, DOOR } from "./bridge-tram";
import { at } from "./bridge-way";

/**
 * The sluices under the river: a hall with three wheels, a passage with five thick panes, and the stair up beside the hut.
 *
 * A wheel turns for as long as he stands before it. After each one the hall is flooded once, up to the plinth of the pumps.
 * Walls that go with the third wheel: `sluice-door`, `yard-gate` before the drowned deck, `south-gate` at the head of the stair.
 * Zones: `flush`, all of the floor but the plinth. It says: `wheel-creaks` as one begins to turn, `wheel-turned` at each,
 * `flush-comes`, `flush-strikes`, and `river-falls` with the third.
 */

export const HALL = { x0: 55.4, x1: 70, z0: 137, z1: 154, high: 5.4 } as const;
export const PLINTH = { x0: 59.6, x1: 65.4, z0: 143.4, z1: 148.6, y: DEEP + 0.55 } as const;
export const PUMPS: readonly { x: number; z: number }[] = [{ x: 61, z: 146 }, { x: 64, z: 146 }];
/** The wheels, each before its wall, and which way he looks as he turns it. */
export const WHEELS = [{ x: 57.4, z: 138.2, faces: Math.PI }, { x: 68.8, z: 139.6, faces: Math.PI / 2 }, { x: 68.8, z: 151.6, faces: Math.PI / 2 }] as const;
export const WHEEL = { near: 1.25, seconds: 4, slips: 0.12 } as const;
export const DRAINS: readonly { x: number; z: number }[] = [{ x: 58, z: 145.8 }, { x: 62.4, z: 140.2 }, { x: 67.4, z: 145.8 }, { x: 62.4, z: 151.8 }];
export const FLUSH = { warn: 2.5, lasts: 1.1, damage: 14 } as const;
export const PASSAGE = { x0: 59.5, x1: 64.5, z0: 109, z1: 137, high: 3.3 } as const;
export const TURN = { x0: 44, x1: 64.5, z0: 103.4, z1: 109 } as const;
/** Along the wall that looks out into the river; the fifth is at the corner, and behind it is its eye. */
export const PANES: readonly number[] = [133, 128, 123, 118, 112.4];
export const STAIR_UP = { x0: 22, x1: 44, z0: 104, z1: 108 } as const;

const up = (x: number): number => (DEEP * (x - STAIR_UP.x0)) / (STAIR_UP.x1 - STAIR_UP.x0);
const Z = HUB.z;
const wall = (x0: number, x1: number, z0: number, z1: number, high: number): Wall => block(x0, x1, z0, z1, DEEP, DEEP + high, "sluice");
export const sluiceFloors: readonly Floor[] = [
  deck(HALL.x0, HALL.x1, HALL.z0, HALL.z1, DEEP, { tag: "hall" }), deck(PLINTH.x0, PLINTH.x1, PLINTH.z0, PLINTH.z1, PLINTH.y, { tag: "plinth" }),
  deck(PASSAGE.x0, PASSAGE.x1, PASSAGE.z0, PASSAGE.z1, DEEP, { tag: "passage" }), deck(TURN.x0, TURN.x1, TURN.z0, TURN.z1, DEEP, { tag: "passage" }),
  slopeX(STAIR_UP.x0, STAIR_UP.x1, STAIR_UP.z0, STAIR_UP.z1, 0, DEEP, { tag: "steps" }), deck(18.8, STAIR_UP.x0 + 0.05, STAIR_UP.z0, Z - 4.4, 0),
];
export const sluiceWalls: readonly Wall[] = [
  // The hall.
  wall(HALL.x0 - 0.3, HALL.x0, HALL.z0, DOOR.z0, HALL.high), wall(HALL.x0 - 0.3, HALL.x0, DOOR.z1, HALL.z1, HALL.high), wall(HALL.x1, HALL.x1 + 0.3, HALL.z0, HALL.z1, HALL.high), wall(HALL.x0, HALL.x1, HALL.z1, HALL.z1 + 0.3, HALL.high),
  wall(HALL.x0, PASSAGE.x0, HALL.z0 - 0.3, HALL.z0, HALL.high), wall(PASSAGE.x1, HALL.x1, HALL.z0 - 0.3, HALL.z0, HALL.high), block(HALL.x0, HALL.x1, HALL.z0, HALL.z1, DEEP + HALL.high, DEEP + HALL.high + 0.6, "ceiling"),
  block(PASSAGE.x0, PASSAGE.x1, HALL.z0 - 0.3, HALL.z0, DEEP + PASSAGE.high, DEEP + HALL.high, "sluice"),
  ...PUMPS.map(({ x, z }) => post(x, z, 0.72, PLINTH.y, PLINTH.y + 2.3, "pump")),
  ...WHEELS.map(({ x, z, faces }) => block(x + Math.sin(faces) * 0.75 - 0.3, x + Math.sin(faces) * 0.75 + 0.3, z + Math.cos(faces) * 0.75 - 0.3, z + Math.cos(faces) * 0.75 + 0.3, DEEP, DEEP + 1.3, "wheel", true)),
  block(PASSAGE.x0, PASSAGE.x1, HALL.z0 - 0.2, HALL.z0, DEEP, DEEP + PASSAGE.high, "door", false, "sluice-door"),
  // The passage; its panes are part of its wall.
  wall(PASSAGE.x1, PASSAGE.x1 + 0.4, TURN.z0, PASSAGE.z1, PASSAGE.high), wall(PASSAGE.x0 - 0.3, PASSAGE.x0, PASSAGE.z0, PASSAGE.z1, PASSAGE.high), wall(TURN.x0, PASSAGE.x1, TURN.z0 - 0.4, TURN.z0, PASSAGE.high), wall(TURN.x0, PASSAGE.x0, TURN.z1, TURN.z1 + 0.3, PASSAGE.high),
  wall(TURN.x0 - 0.3, TURN.x0, TURN.z0, STAIR_UP.z0, PASSAGE.high), wall(TURN.x0 - 0.3, TURN.x0, STAIR_UP.z1, TURN.z1, PASSAGE.high),
  block(PASSAGE.x0, PASSAGE.x1, TURN.z0, PASSAGE.z1, DEEP + PASSAGE.high, DEEP + PASSAGE.high + 0.5, "ceiling"), block(TURN.x0, PASSAGE.x0, TURN.z0, TURN.z1, DEEP + PASSAGE.high, DEEP + PASSAGE.high + 0.5, "ceiling"),
  // The stair up, under a ceiling as far as the river goes over it.
  block(STAIR_UP.x0, STAIR_UP.x1, STAIR_UP.z0 - 0.3, STAIR_UP.z0, DEEP, 1.1, "stair"), block(STAIR_UP.x0, STAIR_UP.x1, STAIR_UP.z1, STAIR_UP.z1 + 0.3, DEEP, 1.1, "stair"),
  ...[32, 35, 38, 41].map((x) => block(x, x + 3, STAIR_UP.z0, STAIR_UP.z1, up(x) + 2.9, Math.max(up(x) + 3.2, x < 35 ? 1.1 : -9), "ceiling")),
  rail(18.8, 18.8, STAIR_UP.z0, Z - 4.5), rail(18.8, STAIR_UP.x0, STAIR_UP.z0, STAIR_UP.z0), rail(STAIR_UP.x0, STAIR_UP.x0, STAIR_UP.z1, Z - 4.5),
  rail(18.8, 21.5, Z - 4.5, Z - 4.5, 0, { id: "south-gate", tag: "gate" }), rail(21.5, 21.5, Z - 4.5, Z + 4.5, 0, { id: "yard-gate", tag: "gate", high: 1.5 }),
  // Both stairs are a little wider than the yard: beside the gate nobody steps from one of them onto the slope.
  rail(21.5, STAIR_UP.x0, Z - 4.5, Z - 4.5), rail(21.5, 22.5, Z + 4.5, Z + 4.5),
];
export const sluiceGifts: readonly Gift[] = [{ what: "heart", x: 60.6, y: DEEP, z: 135.4 }, { what: "star", x: 63.7, y: DEEP, z: PANES[2]! }, { what: "heart", x: 46, y: DEEP, z: 107.8 }];
export const sluiceBeats: readonly Beat[] = [
  {
    id: "sluices", part: PART.wheels, at: at("door", 0.6), idea: "Now he is the one who lets the river go: three wheels in the corners of the hall, four seconds each with his back to the room. After each the hall is flooded once, up to the plinth of the pumps.", says: "Turn all three corner wheels—climb the pump plinth before each flush.", most: 6,
    comes: [
      { who: "diver", x: 66.6, y: DEEP, z: 142.6, after: 0.6 }, { who: "wellwalker", x: DRAINS[1]!.x, y: DEEP, z: DRAINS[1]!.z, after: 3 }, { who: "cloche", x: 57.6, y: DEEP, z: 152.4, after: 7 },
      { who: "cloche", x: 68, y: DEEP, z: 145, after: 12 }, { who: "lampeel", x: DRAINS[3]!.x, y: DEEP, z: DRAINS[3]!.z, after: 17, own: { spots: DRAINS.map(({ x, z }) => ({ x, y: DEEP, z })) } },
      { who: "diver", x: 60, y: DEEP, z: 141, after: 15, left: 4 }, { who: "wellwalker", x: DRAINS[0]!.x, y: DEEP, z: DRAINS[0]!.z, after: 20, left: 4 },
    ],
    until: { flag: "sluiced" }, then: { removes: ["sluice-door", "yard-gate", "south-gate"] },
  },
  { id: "one-pane", part: PART.wheels, after: "sluices", at: at("panes", -1), idea: "A passage with five thick round panes, and behind them, slowly, scale by scale, all of it. At the last pane is the eye.", says: "Only thick porthole glass separates you from what drifts outside.", until: { reach: at("up", -4) } },
  { id: "river-falls", part: PART.wheels, after: "one-pane", at: at("up", -1.5), idea: "Up towards the rain: with each landing the walls are wetter and higher than the river. On top he stands beside the hut again, and where water was there is a road with a bus on it.", says: "The floodwaters have dropped—the bridge deck lies bare again.", until: { reach: at("slope", -3) } },
];

export interface HallOwn {
  /** Seconds that each wheel has been turned, up to `WHEEL.seconds`; which one he is at, or null; and seconds since the hall was last flooded, or null. */
  wheels: number[];
  at: number | null;
  flush: number | null;
}
export const hallOwn = (part: number): HallOwn => ({ wheels: WHEELS.map(() => (part > PART.wheels ? WHEEL.seconds : 0)), at: null, flush: null });
export const turnedOf = ({ wheels }: HallOwn): number => wheels.filter((t) => t >= WHEEL.seconds).length;

export function moveHall(w: World<BridgeOwn>, dt: number): void {
  const { hero, own: { hall } } = w;
  if (!isOpen(w, "sluices")) return;
  if (hall.flush !== null) {
    const was = hall.flush;
    hall.flush += dt;
    if (was < FLUSH.warn && hall.flush >= FLUSH.warn) say(w, "flush-strikes", { x: (HALL.x0 + HALL.x1) / 2, y: DEEP, z: (HALL.z0 + HALL.z1) / 2 });
    if (hall.flush >= FLUSH.warn + FLUSH.lasts) {
      hall.flush = null;
      // With the last of it the river goes, and takes along what came with it.
      if (turnedOf(hall) === WHEELS.length) {
        w.beats.sluices!.queue.length = 0;
        for (const foe of ofBeat(w, "sluices")) fell(w, foe, false, "away");
        w.flags.add("sluiced");
        say(w, "river-falls", { x: 62, y: DEEP + 2, z: HALL.z0 });
      }
    }
  }
  const held = hero.on && hero.dodging === null && hero.diving === null && hero.snared === 0 ? WHEELS.findIndex((wheel, i) => hall.wheels[i]! < WHEEL.seconds && flatGap(wheel, hero) < WHEEL.near) : -1;
  if (held >= 0 && hall.at !== held) say(w, "wheel-creaks", { ...WHEELS[held]!, y: DEEP + 1.2 });
  hall.at = held < 0 ? null : held;
  hall.wheels.forEach((t, i) => {
    if (t >= WHEEL.seconds) return;
    // Let go, it slips back a little.
    hall.wheels[i] = i === held ? t + dt : Math.max(0, t - WHEEL.slips * dt);
    if (hall.wheels[i]! < WHEEL.seconds) return;
    hall.wheels[i] = WHEEL.seconds;
    hall.flush = 0;
    say(w, "wheel-turned", { ...WHEELS[i]!, y: DEEP + 1.2 });
    say(w, "flush-comes", { x: 62.4, y: DEEP, z: 146 });
    layZone(w, null, { x: (HALL.x0 + HALL.x1) / 2, y: DEEP, z: (HALL.z0 + HALL.z1) / 2 }, { kind: "flush", hw: (HALL.x1 - HALL.x0) / 2, hd: (HALL.z1 - HALL.z0) / 2, warn: FLUSH.warn, lasts: FLUSH.lasts, damage: FLUSH.damage, tall: 0.4, push: 2 });
  });
}

/** To a wheel when nobody presses him, and up to the pumps when the water comes. */
export function pilotHall(w: World<BridgeOwn>, draft: Orders): Orders | null {
  const { hero, own: { hall } } = w;
  if (!isOpen(w, "sluices") || hero.x < HALL.x0) return null;
  const walks = (to: { x: number; z: number }, more: Partial<Orders> = {}): Orders => {
    if (flatGap(to, hero) < 0.2) return { ...draft, ahead: 0, right: 0, dodge: false, ...more };
    // Round the pumps and not against them.
    const pump = PUMPS.find((one) => flatGap(one, hero) < 1.5 && Math.abs(headingTo(hero, one) - headingTo(hero, to)) < 0.7);
    const d = headingTo(hero, to) - draft.yaw + (pump ? 0.9 : 0);
    return { ...draft, ahead: Math.cos(d), right: -Math.sin(d), aim: false, dodge: false, ...more };
  };
  if (hall.flush !== null) return walks({ x: clamp(hero.x, PLINTH.x0 + 0.5, PLINTH.x1 - 0.5), z: hero.z > 146 ? PLINTH.z1 - 0.5 : PLINTH.z0 + 0.5 });
  if (w.foes.some((foe) => foe.beat === "sluices" && flatGap(foe, hero) < 9)) return null;
  const next = WHEELS.filter((_, i) => hall.wheels[i]! < WHEEL.seconds).sort((a, b) => flatGap(a, hero) - flatGap(b, hero))[0];
  return next ? walks(next) : null;
}
