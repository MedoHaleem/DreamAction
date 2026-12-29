import type { Orders } from "../../arena/banisher";
import { fell } from "../blows";
import { type Beat, type Floor, type Gift, hurt, isSafe, layZone, passes, type Pose, smooth, type Spot, type Wall, type World } from "../world";
import { aboard, block, deck, post, rail, slopeX } from "./bridge-build";
import { type BridgeOwn, isOpen, ofBeat, PART, say } from "./bridge-plan";
import { at } from "./bridge-way";

/**
 * The graveyard of ships in the crook between the promenade and the town's bank: boats asleep on the mud, a steamer on her side
 * whose cargo slides, and her bow, on which ventilators stand.
 *
 * Movers: `cargo-1` to `cargo-3`, crates on chains; each goes across the hold and back along z.
 * Walls that go: `hull-net` over her stern, `bow-net` before the river bed, `false-vent`, which becomes an Ear-Horn. Zones: `cargo`, the lane of a crate.
 * It says: `cargo-creaks` before a crate slides, `cargo-lands` as it strikes the ribs.
 */

export const MUD = -1.3;
export const HOLD = { x0: 24, x1: 37.5, z0: -1.4, z1: 6.6, middle: 2.6 } as const;
export const BOW = { x0: 43.5, x1: 51.5, z0: -1.6, z1: 7.4, y: 1 } as const;
/** Where the crates hang, how far they go to each side of the middle, and their beat in seconds: each is a little later than the one before. */
export const CARGO = { xs: [28.2, 32, 35.6], reach: 2.45, every: 5.4, late: 1, creaks: 0.95, slides: 0.85, hw: 1.05, hd: 0.8, damage: 12 } as const;
/** Ribs along both sides of the hold; between two of them there is room for one man. */
export const RIBS: readonly number[] = [25.4, 26.9, 29.7, 30.5, 33.4, 34.2, 36.9];
export const VENTS: readonly { x: number; z: number }[] = [{ x: 45, z: 6 }, { x: 45.2, z: -0.4 }, { x: 47.4, z: 6.5 }, { x: 47.6, z: 0.6 }, { x: 50.2, z: -0.7 }];
export const FALSE_VENT = { x: 49.6, z: 1.7 } as const;
/** Boats on the mud, asleep: middle, half their length and beam, and which way the bow lies. */
export interface Boat {
  x: number;
  z: number;
  long: number;
  wide: number;
  turn: number;
  cabin?: boolean;
}
export const BOATS: readonly Boat[] = [
  { x: 29.4, z: 20.3, long: 2.6, wide: 0.95, turn: 0.35 }, { x: 18.6, z: 21, long: 3, wide: 1.1, turn: 2.5, cabin: true }, { x: 30.5, z: 13.6, long: 2.7, wide: 1, turn: 1.25 }, { x: 22.4, z: 11.4, long: 2.8, wide: 1, turn: 1.75 },
  { x: 19.4, z: 6, long: 2.4, wide: 0.9, turn: 1.4 }, { x: 36.6, z: 12.4, long: 3, wide: 1.15, turn: 1.9 },
];
const boats: readonly Wall[] = BOATS.flatMap(({ x, z, long, wide, turn, cabin }): Wall[] => [
  { shape: "box", x, z, hw: wide, hd: long, turn, low: MUD, high: MUD + 0.95, tag: "boat" },
  ...(cabin ? [{ shape: "box", x: x - Math.sin(turn) * 1.2, z: z - Math.cos(turn) * 1.2, hw: 0.85, hd: 0.95, turn, low: MUD, high: MUD + 2.5, tag: "boat" } satisfies Wall] : []),
]);

const cargoAt = (i: number): Pose => ({ x: CARGO.xs[i]!, y: 0, z: HOLD.middle + (i % 2 ? 1 : -1) * CARGO.reach, turn: 0 });
export const shipMovers: Readonly<Record<string, Pose>> = Object.fromEntries(CARGO.xs.map((_, i) => [`cargo-${i + 1}`, cargoAt(i)]));

export const shipFloors: readonly Floor[] = [
  deck(8.4, 44, -2.6, 11, MUD, { tag: "mud" }), deck(8.4, 35, 11, 16.8, MUD, { tag: "mud" }), deck(35, 39.5, 11, 15, MUD, { tag: "mud" }), deck(14, 32, 16.8, 21.4, MUD, { tag: "mud" }), deck(17.4, 30, 21.4, 25.5, MUD, { tag: "mud" }),
  slopeX(HOLD.x1, BOW.x0, 1, 4.6, MUD, BOW.y - MUD), deck(BOW.x0, BOW.x1, BOW.z0, BOW.z1, BOW.y),
];
const { x0, x1, z0, z1 } = HOLD;
export const shipWalls: readonly Wall[] = [
  // The town's bank and the wall under the promenade.
  block(8, 45, -3.2, -2.6, -3, 0.2, "quay"), block(7.4, 8.4, -11, 17, -3, -0.05, "quay"),
  ...boats,
  // The steamer: she lies on her side, open at the stern where her screw was.
  block(x0, BOW.x0, z0 - 0.5, z0, MUD, 2.6, "hull"), block(x0, BOW.x0, z1, z1 + 0.5, MUD, 2.6, "hull"),
  block(x0 - 0.25, x0 + 0.25, z0, 0.9, MUD, 2.6, "hull"), block(x0 - 0.25, x0 + 0.25, 3.9, z1, MUD, 2.6, "hull"),
  block(x1 - 0.15, x1 + 0.15, z0, 1, MUD, 2.6, "hull"), block(x1 - 0.15, x1 + 0.15, 4.6, z1, MUD, 2.6, "hull"),
  ...RIBS.flatMap((x): Wall[] => [block(x - 0.13, x + 0.13, z0, z0 + 0.6, MUD, 2.2, "rib"), block(x - 0.13, x + 0.13, z1 - 0.6, z1, MUD, 2.2, "rib")]),
  ...CARGO.xs.map((x, i): Wall => aboard(`cargo-${i + 1}`, cargoAt(i), block(x - CARGO.hw, x + CARGO.hw, cargoAt(i).z - CARGO.hd, cargoAt(i).z + CARGO.hd, MUD + 0.05, MUD + 1.6, "cargo"))),
  rail(x0, x0, 0.9, 3.9, MUD, { id: "hull-net", tag: "net", high: MUD + 2.2 }),
  // Her bow.
  rail(BOW.x0, BOW.x1, BOW.z0, BOW.z0, BOW.y), rail(BOW.x0, BOW.x1, BOW.z1, BOW.z1, BOW.y), rail(BOW.x1, BOW.x1, BOW.z0, 3.3, BOW.y), rail(BOW.x1, BOW.x1, 6.5, BOW.z1, BOW.y),
  // Until the bow is quiet: or he would lead them out onto the river bed.
  rail(BOW.x1, BOW.x1, 3.3, 6.5, BOW.y, { id: "bow-net", tag: "net", high: BOW.y + 2.2 }),
  ...VENTS.map(({ x, z }) => post(x, z, 0.42, BOW.y, BOW.y + 1.9, "vent")), post(FALSE_VENT.x, FALSE_VENT.z, 0.42, BOW.y, BOW.y + 1.9, "vent", { id: "false-vent" }),
];
/** Behind the wheelhouse whose light is on. */
export const WHEELHOUSE_STAR: Spot = { x: 16.7, y: MUD, z: 19 };
export const shipGifts: readonly Gift[] = [{ what: "star", ...WHEELHOUSE_STAR }, { what: "heart", x: 22.6, y: MUD, z: 0.2 }];

const lamp = (x: number, z: number): { x: number; y: number; z: number } => ({ x, y: 0, z });
export const shipBeats: readonly Beat[] = [
  { id: "boats-asleep", part: PART.graveyard, at: at("strand", 0.5), idea: "Boats lie on the mud in rows like beds, each with a blanket of net drawn up to its bow. In one wheelhouse the light is on: a star, for whoever goes round behind it.", says: "Wrecked hulls lie tucked in mud—check behind the lit wheelhouse.", until: { reach: at("below", -1) } },
  {
    id: "under-the-lamps", part: PART.graveyard, after: "boats-asleep", at: at("below", -1), idea: "The promenade from below: two Eels lean down over its rail and light the mud. At the foot of the wall they do not reach him, and that is where the Diver pulls him out.", says: "Hug the seawall below the eels—watch out for the diver.",
    comes: [
      { who: "lampeel", x: 6.1, z: 5.7, y: 0, own: { spots: [lamp(6.1, 5.7), lamp(6.1, -2.4)] } }, { who: "diver", x: 19.6, y: MUD, z: 1.2, after: 2 }, { who: "wellwalker", x: 13, y: MUD, z: -1.4, after: 6 }, { who: "cloche", x: 17, y: MUD, z: 4, after: 8 }, { who: "wellwalker", x: 15, y: MUD, z: 7, after: 9, left: 4 }, { who: "diver", x: 17, y: MUD, z: 2, after: 13, left: 3 },
      { who: "lampeel", x: 6.1, z: 12.4, y: 0, after: 4, own: { spots: [lamp(6.1, 12.4), lamp(6, 6.6)] } },
    ],
    until: { flag: "lamps-passed" }, then: { removes: ["hull-net"] },
  },
  { id: "cargo-slides", part: PART.graveyard, after: "under-the-lamps", at: at("hull", 1.5), idea: "A steamer lies on her side. With each wave she rolls, and three crates on chains slide across the hold; between her ribs there is room for one man.", says: "The hull rolls—tuck between her ribs when the crates slide.", until: { reach: at("bow", -4) } },
  { id: "one-listens", part: PART.graveyard, after: "cargo-slides", at: at("bow", 0.5), idea: "Six ventilators stand on the bow, bent like ears, and one of them is one: it plays his own shots back at him, the faster the more he fires.", says: "One vent is listening—pick your shots carefully or it answers.", comes: [{ who: "earhorn", x: FALSE_VENT.x, y: BOW.y, z: FALSE_VENT.z }, { who: "cloche", x: 46, y: BOW.y, z: 3, after: 5 }, { who: "wellwalker", x: 48, y: BOW.y, z: 4.4, after: 7 }, { who: "diver", x: 46, y: BOW.y, z: 5, after: 10, left: 3 }], first: { removes: ["false-vent"] }, then: { removes: ["bow-net"] } },
];

export interface HoldOwn {
  /** Seconds that the ship has rolled, and for each crate on which side it lies: -1 or 1. */
  t: number;
  sides: number[];
}
export const holdOwn = (): HoldOwn => ({ t: 0, sides: CARGO.xs.map((_, i) => (i % 2 ? 1 : -1)) });

export function moveHold(w: World<BridgeOwn>, dt: number): void {
  if (w.part !== PART.graveyard) return;
  const { hero, own: { hold } } = w;
  // The two on the promenade cannot follow him: with the Diver gone he may leave them where they are.
  if (isOpen(w, "under-the-lamps") && w.time - w.beats["under-the-lamps"]!.begun! > 4 && !ofBeat(w, "under-the-lamps").some(({ who }) => who === "diver")) {
    if (hero.x > 20 || (ofBeat(w, "under-the-lamps").length === 0 && w.beats["under-the-lamps"]!.queue.length === 0)) {
      w.beats["under-the-lamps"]!.queue.length = 0;
      for (const foe of ofBeat(w, "under-the-lamps")) fell(w, foe, false, "away");
      w.flags.add("lamps-passed");
    }
  }
  const near = hero.x > x0 - 9 && hero.x < BOW.x0 + 2 && hero.z < 9;
  const was = hold.t;
  hold.t += dt;
  CARGO.xs.forEach((x, i) => {
    const [before, now] = [was - i * CARGO.late, hold.t - i * CARGO.late].map((t) => ((t % CARGO.every) + CARGO.every) % CARGO.every) as [number, number];
    const pose = w.movers[`cargo-${i + 1}`]!.now;
    // It starts from where it came to rest.
    if (now < before) hold.sides[i] = -hold.sides[i]!;
    const side = hold.sides[i]!;
    if (now < before && near) {
      say(w, "cargo-creaks", { x, y: MUD + 1.5, z: pose.z });
      layZone(w, null, { x, y: MUD, z: HOLD.middle }, { kind: "cargo", hw: CARGO.hw, hd: (z1 - z0) / 2 - 0.65, warn: CARGO.creaks, lasts: CARGO.slides, damage: 0 });
    }
    const k = smooth(CARGO.creaks, CARGO.creaks + CARGO.slides, now);
    pose.z = HOLD.middle + side * CARGO.reach * (1 - 2 * (now >= CARGO.creaks + CARGO.slides ? 1 : k));
    if (now > CARGO.creaks && now < CARGO.creaks + CARGO.slides && Math.abs(hero.x - x) < CARGO.hw + 0.35 && Math.abs(hero.z - pose.z) < CARGO.hd + 0.6 && hero.y < 0 && !isSafe(hero) && hurt(w, CARGO.damage, { x, z: pose.z })) {
      // It throws him out of its lane, on in the way he goes.
      [hero.kx, hero.kz] = [(hero.x < x ? -1 : 1) * 6, 0];
    }
    if (passes(before, dt, CARGO.creaks + CARGO.slides) && near) say(w, "cargo-lands", { x, y: MUD + 0.6, z: HOLD.middle - side * CARGO.reach });
  });
}

/** It waits between two lanes while a crate slides, and goes through the next one just afterwards. */
export function pilotHold(w: World<BridgeOwn>, draft: Orders): Orders | null {
  const { hero } = w;
  if (w.part !== PART.graveyard || hero.x < x0 - 0.5 || hero.x > x1 || hero.y > -1 || hero.z < z0 || hero.z > z1) return null;
  const lane = w.zones.find((zone) => zone.kind === "cargo" && zone.x - hero.x > -CARGO.hw - 0.3 && zone.x - hero.x < 2.2);
  if (!lane) return null;
  const inside = Math.abs(lane.x - hero.x) < CARGO.hw + 0.35;
  // On through it when there is time, otherwise back a step.
  const yaw = Math.PI / 2;
  return { ...draft, yaw, right: 0, ahead: inside ? (lane.x - hero.x < 0.5 || lane.t < 0.3 ? 1 : -1) : 0, dodge: false, aim: false };
}
