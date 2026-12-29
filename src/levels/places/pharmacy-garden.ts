import { type Beat, flatGap, type Floor, type Gift, headingTo, inZone, layZone, type Orders, passes, turnTo, type Wall, type World } from "../world";
import { comes, DOOR, floor, goingTo, hang, isCalm, isOn, isShot, room, roundWall, says, type Section, standing, takeDown, those, wall } from "./pharmacy-common";
import { metres, PART } from "./pharmacy-way";

/** He collects: where the medicine grows. A house of glass with taps that let it rain, a round house where poppies breathe about a still pool, and the loft where bundles hang to dry. */

export const GARDEN_BEAT = { frozen: "frozen shut", glass: "the glass house", watering: "watering time", poppies: "the poppies breathe", bundle: "one bundle too many" } as const;
export const GLASS = {
  x0: -34, x1: -14, z0: 114, z1: 136, high: 6.5, stove: { x: -21, z: 119.6, r: 0.75 },
  /** Raised beds: from x to x, from z to z. */
  beds: [[-31, -25, 125.6, 132.6], [-19, -15.6, 121, 126.4], [-26.4, -18.4, 115, 117]],
  taps: [{ x: -14.4, y: 2.2, z: 127.8 }, { x: -33.6, y: 2.2, z: 127.4 }], high0: 0.75,
} as const;
/** One tap lets it rain for so long, and drips dry for so long after. */
export const RAIN = { lasts: 5, again: 8, clears: ["pestle-cloud", "formalin-puddle", "formalin-fluid"] } as const;
export const POPPIES = { x: -46, z: 124, r: 9, pool: 2.6, ring: 5.8, beds: [2.65, 3.35, 4.05, 4.75, 5.45], haze: 1.7, every: 4.4, warn: 0.9, lasts: 1.9, costs: 5, slows: 0.6, lulls: 0.45 } as const;
export const bedAt = (i: number, r: number = POPPIES.ring): { x: number; z: number } => ({ x: POPPIES.x + Math.sin(POPPIES.beds[i]!) * r, z: POPPIES.z + Math.cos(POPPIES.beds[i]!) * r });
export const LOFT = { x0: -53, x1: -39, z0: 134.6, z1: 146, posts: [{ x: -49.6, z: 139.4 }, { x: -42.6, z: 138 }] } as const;

export interface Garden {
  taps: { amber: number | null; wait: number }[];
  /** Seconds for which it still rains. */
  rain: number;
  clock: number;
}

const floors: readonly Floor[] = [
  floor(-14.1, -9.3, 129.9, 132.9), floor(GLASS.x0, GLASS.x1, GLASS.z0, GLASS.z1), floor(-38.8, -33.9, 117.4, 120.6),
  { shape: "ring", x: POPPIES.x, z: POPPIES.z, r0: 0, r1: POPPIES.r, y: 0 }, floor(-47.6, -44.4, 132.3, 134.7), floor(LOFT.x0, LOFT.x1, LOFT.z0, LOFT.z1), floor(-39.1, -35.9, 141, 144),
];
const walls: readonly Wall[] = [
  ...room([-14, -9.4, 129.9, 132.9], { x0: [[129.9, 132.9]], x1: [[129.9, 132.9]] }), wall(-9.4, -9.1, 129.9, 132.9, DOOR, { id: "side door" }),
  ...room([GLASS.x0, GLASS.x1, GLASS.z0, GLASS.z1], { x0: [[117.4, 120.6]], x1: [[129.9, 132.9]] }, { high: GLASS.high }), wall(-34.3, -34, 117.4, 120.6, DOOR, { id: "poppy door" }),
  ...GLASS.beds.map(([a, b, c, d]) => wall(a, b, c, d, GLASS.high0)), { shape: "post", ...GLASS.stove, low: 0, high: 2.6 },
  ...room([-38, -34.3, 117.4, 120.6], { x0: [[117.4, 120.6]], x1: [[117.4, 120.6]] }),
  ...roundWall(POPPIES, POPPIES.r, 36, [{ heading: 2.18, half: 0.19 }, { heading: 0, half: 0.18 }]), { shape: "post", x: POPPIES.x, z: POPPIES.z, r: POPPIES.pool, low: -0.4, high: 0.5 },
  wall(-49, -47.6, 132.3, 134.3), wall(-44.4, -43, 132.3, 134.3),
  ...room([LOFT.x0, LOFT.x1, LOFT.z0, LOFT.z1], { z0: [[-47.6, -44.4]], x1: [[141, 144]] }), ...LOFT.posts.map((at): Wall => ({ shape: "post", ...at, r: 0.24, low: 0, high: 5 })),
  wall(-39, -38.7, 141, 144, DOOR, { id: "loft door" }), ...room([-38.7, -36.3, 141, 144], { x0: [[141, 144]], x1: [[141, 144]] }),
];
const gifts: readonly Gift[] = [{ what: "heart", x: -15.4, y: 0, z: 115.6 }, { what: "heart", x: -49, y: 0, z: 124.6 }, { what: "star", x: -51.6, y: 0, z: 144.6 }];

const s = (x: number, z: number): number => metres("collects", x, z);
const beats: readonly Beat[] = [
  { id: GARDEN_BEAT.frozen, part: PART.store, at: metres("store", -0.6, 129.2), after: "the press", idea: "The gate of the cold room is iced over; behind its window one drawer has a light on it, twelve metres off. A pipe with warm drops leads out at the side, under a small green cross.", says: "Frozen shut. Follow the warm pipe out through the garden.", until: { reach: metres("store", -11, 131.4) } },
  { id: GARDEN_BEAT.glass, part: PART.glass, at: s(-14.6, 131), idea: "The only place with a sky: foxglove, poppy and henbane under glass, and over the roofs the green cross, as large as a house.", says: "Foxglove and poppy, grown under glass beneath the green cross.", until: { reach: s(-21, 128.6) } },
  {
    id: GARDEN_BEAT.watering, part: PART.glass, at: s(-21.4, 128), after: GARDEN_BEAT.glass, idea: "Pestle and Formalin among the beds: powder in the air and puddles on the ground. Shot, the amber taps let it rain, and the rain washes away both.",
    says: "Shoot the amber taps—rain washes away powder and acid.", most: 6, then: { removes: ["poppy door"] }, comes: [comes("pestle", -30.6, 122.6, { own: { puffs: 2 } }), comes("formalin", -29.4, 118, { after: 1.5 }), comes("blister", -16.4, 119.4, { after: 3 }), comes("blister", -28.4, 134.4, { after: 6.5 }), comes("clacker", -16.4, 134, { after: 8 }), comes("clacker", -28.6, 119, { after: 12 })],
  },
  { id: GARDEN_BEAT.poppies, part: PART.glass, at: s(-39.4, 119.2), after: GARDEN_BEAT.watering, idea: "A round house full of poppies about a still pool. Bed after bed they open and let go a haze that makes his feet and his hands slow. Walk past those that are shut.", says: "Don't breathe the haze—slip past only while the beds are shut.", until: { reach: s(-46.8, 131.2) } },
  {
    id: GARDEN_BEAT.bundle, part: PART.glass, at: s(-46, 135.4), after: GARDEN_BEAT.poppies, idea: "Bundles hang from the rafters to dry. One of eleven has feet: the Attic-Swaddler lets itself down behind the third row and swings what it carries.", says: "Eleven drying bundles—and one of them has feet.", then: { removes: ["loft door"] },
    comes: [comes("swaddler", -49.8, 142.6), comes("queuer", -40.6, 136.2, { after: 1.5 }), comes("queuer", -51.6, 136, { after: 3.5 })],
  },
];

const create = (): Garden => ({ taps: GLASS.taps.map(() => ({ amber: null, wait: 0 })), rain: 0, clock: 0 });

function moveRain(w: World, own: Garden, dt: number): void {
  const on = isOn(w, GARDEN_BEAT.watering) && those(w, GARDEN_BEAT.watering).length > 0;
  own.taps.forEach((tap, i) => {
    const at = GLASS.taps[i]!;
    if (isShot(w, tap.amber)) {
      Object.assign(tap, { amber: null, wait: RAIN.lasts + RAIN.again });
      own.rain = RAIN.lasts;
      says(w, "tap bursts", at, 1.3);
      says(w, "rain begins", { x: -24, y: 5, z: 124 }, 1.2);
      return;
    }
    tap.wait = Math.max(0, tap.wait - dt);
    if (on && tap.amber === null && tap.wait === 0) tap.amber = hang(w, "tap", at);
    else if (!on && tap.amber !== null) {
      takeDown(w, tap.amber);
      tap.amber = null;
    }
  });
  if (own.rain === 0) return;
  own.rain = Math.max(0, own.rain - dt);
  const clears: readonly string[] = RAIN.clears;
  w.zones = w.zones.filter(({ kind, x }) => !(clears.includes(kind) && x < GLASS.x1 && x > GLASS.x0));
}
/** When in the turn a bed opens: every other one at a time. */
const opensAt = (i: number): number => (i % 2) * (POPPIES.every / 2);
function movePoppies(w: World, own: Garden, dt: number): void {
  const { hero } = w;
  if (flatGap(hero, POPPIES) > POPPIES.r + 7) return;
  const was = own.clock;
  own.clock = (was + dt) % POPPIES.every;
  POPPIES.beds.forEach((_, i) => {
    const from = opensAt(i);
    if (from === 0 ? own.clock >= was : !passes(was, dt, from)) return;
    const at = { ...bedAt(i), y: 0 };
    layZone(w, null, at, { kind: "poppy", r: POPPIES.haze, warn: POPPIES.warn, lasts: POPPIES.lasts, damage: POPPIES.costs, every: 0.9, slows: POPPIES.slows, tall: 2.4 });
    says(w, "poppies open", at, 0.8);
  });
  if (w.zones.some((zone) => zone.kind === "poppy" && zone.t >= zone.warn && inZone(zone, hero, 0.1))) hero.lulled = Math.min(hero.lulled, POPPIES.lulls);
}
function step(w: World, own: Garden, dt: number): void {
  if (w.part !== PART.glass) return;
  moveRain(w, own, dt);
  movePoppies(w, own, dt);
}

/** Whether a bed lets go its haze so many seconds from now. */
const breathes = (own: Garden, i: number, ahead: number): boolean => {
  const t = (((own.clock + ahead - opensAt(i)) % POPPIES.every) + POPPIES.every) % POPPIES.every;
  return t > POPPIES.warn - 0.1 && t < POPPIES.warn + POPPIES.lasts + 0.1;
};
function pilot(w: World, own: Garden, orders: Orders): Orders | null {
  const { hero } = w;
  if (w.part !== PART.glass || !isOn(w, GARDEN_BEAT.poppies) || !isCalm(w) || flatGap(hero, POPPIES) > POPPIES.r) return null;
  // Round the pool: he waits between two beds until the next one has shut.
  const a = Math.PI + turnTo(Math.PI, headingTo(POPPIES, hero));
  const beds: readonly number[] = POPPIES.beds;
  const half = (POPPIES.haze + 0.35) / POPPIES.ring;
  const i = beds.findIndex((bed) => a < bed + half);
  if (i < 0) return null;
  const at = (heading: number): { x: number; z: number } => ({ x: POPPIES.x + Math.sin(heading) * POPPIES.ring, z: POPPIES.z + Math.cos(heading) * POPPIES.ring });
  const on = goingTo(w, orders, at(a + 0.3));
  if (a > beds[i]! - half + 0.06) return on;
  const needs = (beds[i]! + half - a) * POPPIES.ring / 4.2;
  const free = [0.2, 0.4, 0.6, 0.8, 1].every((k) => !breathes(own, i, needs * k));
  if (free) return on;
  const waits = at(beds[i]! - half - 0.02);
  return flatGap(waits, hero) > 0.2 ? goingTo(w, orders, waits) : standing(orders);
}
export const garden: Section<Garden> = { floors, walls, movers: {}, gifts, beats, create, step, pilot };
